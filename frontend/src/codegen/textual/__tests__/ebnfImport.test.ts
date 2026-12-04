/**
 * «Import from EBNF», lane d (P-2026-12-04-1145): the JjScript M2 script of ebnfImport.ts `metamodelScript`, read back.
 *
 * For every fixture of ebnfFixtures.ts, with no record and with its records, under the three catalog styles: the input
 * is the fixture's EBNF, the inverse gives a metamodel and a record, the script builds the metamodel. The script is read
 * back line by line through the JjScript parser and interpreted with the executor's rules (a `type` clause is a
 * primitive first, then a classifier; the bounds are the `[l..u]` written; synthetic ids in creation order, as the
 * store gives real ones), the record is keyed by those ids (`recordWithIds`), stored and read as the app stores it
 * (`encodeSyntax`, `decodeSyntax`), and the EBNF printed by the Text tab's path (`textualNotation`) equals the input up to
 * runs of spaces.
 */

import { describe, expect, it } from 'vitest';
import { parse } from '../../../jjscript/parser/parser';
import type { CreateArgs, ExtendsArgs, Multiplicity } from '../../../jjscript/types';
import type { ElementIds } from '../annotations';
import { concreteGrammarEbnf } from '../concreteGrammar';
import { forwardEbnf, inverseEbnf, spaces } from '../ebnfInverse';
import { firstDifference, metamodelScript, recordWithIds, unscriptableName } from '../ebnfImport';
import type { TextAttribute, TextClass, TextMetamodel, TextReference } from '../metamodel';
import { decodeSyntax, encodeSyntax, textualNotation } from '../syntaxRecord';
import { fixtures, underStyles } from './ebnfFixtures';

/** The executor's primitive table (jjscript/executor/commands/create.ts `PRIMITIVE_ATTRIBUTE_TYPES`, which reaches the store). */
const PRIMITIVE: Record<string, string> = {
    estring: 'EString', string: 'EString', str: 'EString', echar: 'EChar', char: 'EChar', eint: 'EInt', int: 'EInt', integer: 'EInt',
    eshort: 'EShort', short: 'EShort', elong: 'ELong', long: 'ELong', ebyte: 'EByte', byte: 'EByte', eboolean: 'EBoolean',
    boolean: 'EBoolean', bool: 'EBoolean', edate: 'EDate', date: 'EDate', edouble: 'EDouble', double: 'EDouble', efloat: 'EFloat',
    float: 'EFloat', evoid: 'EVoid', void: 'EVoid', expression: 'Expression', action: 'Action',
};

const last = (q: { segments: string[] } | undefined): string => (q ? q.segments[q.segments.length - 1] : '');

type MutableClass = { -readonly [K in keyof TextClass]: TextClass[K] } & { supers: string[]; attributes: TextAttribute[]; references: TextReference[] };

/** The metamodel and the ids the script builds, read with the executor's rules; a line that does not parse throws. */
function runScript(lines: readonly string[]): { mm: TextMetamodel; ids: ElementIds } {
    const classes: MutableClass[] = [];
    const enumerations: { name: string; literals: string[] }[] = [];
    const ids = { classes: {} as Record<string, string>, features: {} as Record<string, { owner: string; name: string; lower?: number }>, enums: {} as Record<string, string> };
    let n = 0;
    const cls = (name: string): MutableClass => {
        const c = classes.find(k => k.name === name);
        if (!c) throw new Error(`no class ${name}`);
        return c;
    };
    const bounds = (m: Multiplicity | undefined): { lower: number; upper: number; many: boolean } => {
        if (!m) throw new Error('a feature line without bounds');
        const upper = m.upper === '*' ? -1 : Number(m.upper);
        return { lower: m.lower, upper, many: upper < 0 || upper > 1 };
    };
    for (const line of lines) {
        const r = parse(line);
        if (!r.success || !r.ast) throw new Error(`${line}: ${JSON.stringify(r.errors)}`);
        const args = r.ast.args;
        if (args.command === 'extends') {
            const e = args as ExtendsArgs;
            cls(last(e.childClass)).supers.push(last(e.parentClass));
            continue;
        }
        if (args.command !== 'create') throw new Error(`${line}: not a create`);
        const a = args as CreateArgs;
        const id = `id${++n}`;
        const o = a.options ?? {};
        switch (a.elementType) {
            case 'enum':
            case 'enumeration':
                enumerations.push({ name: a.name, literals: [] });
                ids.enums[id] = a.name;
                break;
            case 'literal': {
                const e = enumerations.find(k => k.name === last(a.parent));
                if (!e) throw new Error(`${line}: no enumeration`);
                e.literals.push(a.name);
                break;
            }
            case 'class':
            case 'abstract class': {
                const supers = o.superClasses ?? (o.superClass ? [o.superClass] : []);
                classes.push({ name: a.name, isAbstract: a.elementType === 'abstract class' || !!o.abstract, supers: supers.map(last), attributes: [], references: [] });
                ids.classes[id] = a.name;
                break;
            }
            case 'attribute':
            case 'reference':
            case 'containment': {
                const owner = cls(last(a.parent));
                const t = o.type as any;
                const spelled: string = t?.kind === 'primitive' ? t.type : (t?.name?.raw ?? last(t?.name));
                const b = bounds(o.multiplicity);
                if (a.elementType === 'attribute') {
                    const type = PRIMITIVE[spelled.toLowerCase()] ?? spelled;
                    owner.attributes.push({ name: a.name, type, ...b });
                } else {
                    owner.references.push({ name: a.name, type: spelled, containment: a.elementType === 'containment' || !!o.containment, ...b });
                }
                ids.features[id] = { owner: owner.name, name: a.name, lower: b.lower };
                break;
            }
            default:
                throw new Error(`${line}: element ${a.elementType}`);
        }
    }
    return { mm: { classes, enumerations }, ids };
}

/**
 * The fixtures (and record) with a name JjScript cannot spell, and the elements refused: a create line takes an identifier or a
 * keyword as its name (parser.ts `expectIdentifierOrQualified`), never a command word, and a `type` clause reads a
 * primitive alias before any classifier. The command refuses these before running anything, so they are pinned here.
 */
const REFUSED: Record<string, readonly string[]> = {
    'portCorpus PORT / none': ['Bool'],
    'portCorpus PORT / PORT_CLIKE': ['Bool'],
    'portCorpus PORT / PORT_PASCAL': ['Bool'],
    'annotations CORE / CORE_ANNOTATIONS': ['Mnemonic.add'],
};

describe('Import from EBNF: the script, read back', () => {
    it('rebuilds every fixture, with and without its records, under the three catalog styles', { timeout: 180_000 }, async () => {
        const misses: string[] = [];
        const sizes: Record<string, number> = {};
        let n = 0;
        let built = 0;
        for (const f of await fixtures()) {
            for (const [rn, r] of [['none', null] as const, ...f.records]) {
                for (const [sn, rec] of underStyles(r)) {
                    const input = forwardEbnf(f.mm, rec);
                    const inv = inverseEbnf(input);
                    const script = metamodelScript(inv.metamodel);
                    n++;
                    sizes[f.name] = Math.max(sizes[f.name] ?? 0, script.lines.length);
                    const refused = script.issues.map(i => i.element);
                    if (JSON.stringify(refused) !== JSON.stringify(REFUSED[`${f.name} / ${rn}`] ?? [])) misses.push(`${f.name} / ${rn} / ${sn}: ${JSON.stringify(script.issues)}`);
                    if (script.issues.length) { expect(script.lines).toEqual([]); continue; }
                    built++;
                    const run = runScript(script.lines);
                    const decoded = decodeSyntax(encodeSyntax(recordWithIds(inv.record, run.ids)));
                    const back = concreteGrammarEbnf(textualNotation(run.mm, decoded, run.ids).grammar);
                    if (spaces(back) !== spaces(input)) misses.push(`${f.name} / ${rn} / ${sn} at ${JSON.stringify(firstDifference(back, input))}\n--- input\n${input}\n--- back\n${back}\n--- script\n${script.lines.join('\n')}`);
                }
            }
        }
        // The script sizes, for the timing of the command (20 ms a line): printed once, read in the lane's log entry.
        console.info(`[ebnfImport.test] script lines per fixture ${JSON.stringify(sizes)}`);
        expect(misses.join('\n\n')).toBe('');
        expect(n).toBeGreaterThanOrEqual(80);
        // PORT: 3 records x 4 styles, CORE_ANNOTATIONS: 1 x 4.
        expect(built).toBe(n - 16);
    });

    it('puts a supertype made later on a line of its own, after every class', () => {
        const mm: TextMetamodel = {
            classes: [
                { name: 'B', supers: ['A'], attributes: [], references: [] },
                { name: 'A', isAbstract: true, attributes: [], references: [] },
                { name: 'C', supers: ['A'], attributes: [], references: [] },
            ],
            enumerations: [],
        };
        const { lines, issues } = metamodelScript(mm);
        expect(issues).toEqual([]);
        expect(lines).toEqual(['create class B', 'create abstract class A', 'create class C extends A', 'B extends A']);
        expect(runScript(lines).mm.classes.map(c => [c.name, c.supers])).toEqual([['B', ['A']], ['A', []], ['C', ['A']]]);
    });

    it('writes the bounds of every feature, the missing ones as the inverse omits them', () => {
        const mm: TextMetamodel = {
            classes: [{ name: 'C', attributes: [{ name: 'a', type: 'EString' }, { name: 'b', type: 'EInt', many: true }, { name: 'c', type: 'EInt', lower: 1, upper: 3 }], references: [{ name: 'r', type: 'C', containment: true, many: true, lower: 2 }] }],
            enumerations: [],
        };
        expect(metamodelScript(mm).lines).toEqual([
            'create class C',
            'create attribute a in C type EString [0..1]',
            'create attribute b in C type EInt [0..*]',
            'create attribute c in C type EInt [1..3]',
            'create containment r in C type C [2..*]',
        ]);
    });
});

describe('Import from EBNF: names the script cannot spell', () => {
    it('refuses a classifier named as a primitive or a JjScript word, and accepts a keyword as a feature name', () => {
        expect(unscriptableName('String', 'classifier')).toMatch(/primitive/);
        expect(unscriptableName('true', 'classifier')).not.toBeNull();
        expect(unscriptableName('list', 'member')).not.toBeNull();
        expect(unscriptableName('true', 'member')).not.toBeNull();
        expect(unscriptableName('type', 'member')).toBeNull();
        expect(unscriptableName('Person', 'classifier')).toBeNull();
    });

    it('gives no line when a name is refused, and names the element', () => {
        const r = metamodelScript({ classes: [{ name: 'String', attributes: [{ name: 'list', type: 'EString' }] }], enumerations: [] });
        expect(r.lines).toEqual([]);
        expect(r.issues.map(i => i.element)).toEqual(['String', 'String.list']);
    });
});

describe('Import from EBNF: firstDifference', () => {
    it('is null up to runs of white space, else the line and column of the first difference', () => {
        expect(firstDifference('a ::=  b ;\n', 'a ::= b ;')).toBeNull();
        expect(firstDifference('a ::= b ;\nc ::= d ;', 'a ::= b ;\nc ::= e ;')).toEqual({ line: 2, column: 7 });
    });
});
