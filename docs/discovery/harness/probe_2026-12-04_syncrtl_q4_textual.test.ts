/**
 * Probe P-2026-12-04-1748, question 4: the SyncRTL grammar Jjodel derives today, unannotated and with the best record
 * this probe can write, against micron-proto docs/syncrtl-text.md. The record lives here only (no product code).
 *
 * Path run: the metamodel read from SyncRTL.ecore (the builder of probe_2026-11-04_textual_c_notation.test.ts
 * `syncRtl()`), `textualNotation` (the shared path of the Text tab, the EBNF view and New model from text), the EBNF
 * printed by `concreteGrammarEbnf`, then `printTextModel` on arb3_rr and the ALU battery model, `parseText` of the
 * print, and the reprint of the parse.
 *
 * Run from frontend/:
 *   PROTO=/Users/alfonso/Downloads/micron-proto node scripts/run-quiet.mjs q4 -- node node_modules/vitest/vitest.mjs run \
 *     --root ../docs/discovery/harness --globals --environment node probe_2026-12-04_syncrtl_q4
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { ElementIds, SyntaxAnnotations } from '../../../frontend/src/codegen/textual/annotations';
import type { TextMetamodel, TextObject } from '../../../frontend/src/codegen/textual/metamodel';
import { concreteGrammarEbnf } from '../../../frontend/src/codegen/textual/concreteGrammar';
import { textualNotation } from '../../../frontend/src/codegen/textual/syntaxRecord';
import { printTextModel } from '../../../frontend/src/codegen/textual/printer';
import { parseText, isApplicableParse } from '../../../frontend/src/codegen/textual/parser';

const PROTO = process.env.PROTO ?? '/Users/alfonso/Downloads/micron-proto';
const LOG = new URL('./probe_2026-12-04_syncrtl_q4_textual.out.txt', import.meta.url);
const lines: string[] = [];
const log = (s: string) => lines.push(s);

/** SyncRTL from its Ecore: the builder of probe_2026-11-04_textual_c_notation.test.ts, unchanged. */
function syncRtl(): { mm: TextMetamodel; ids: ElementIds } {
    const s = readFileSync(`${PROTO}/metamodels/SyncRTL.ecore`, 'utf8');
    const classes: any[] = [];
    const enumerations: any[] = [];
    const ids = { classes: {} as Record<string, string>, features: {} as Record<string, any>, enums: {} as Record<string, string> };
    const re = /<eClassifiers xsi:type="ecore:(EClass|EEnum)" name="(\w+)"([^>]*?)(\/>|>([\s\S]*?)<\/eClassifiers>)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(s))) {
        const [, kind, name, attrs, , body = ''] = m;
        if (kind === 'EEnum') { enumerations.push({ name, literals: [...body.matchAll(/eLiterals name="(\w+)"/g)].map(x => x[1]) }); ids.enums[`E_${name}`] = name; continue; }
        const supers = /eSuperTypes="([^"]+)"/.exec(attrs)?.[1].split(' ').map(x => x.replace('#//', ''));
        const attributes: any[] = [];
        const references: any[] = [];
        for (const f of body.matchAll(/<eStructuralFeatures xsi:type="ecore:(EAttribute|EReference)" name="(\w+)"([^>]*)>/g)) {
            const [, k, n, a] = f;
            const type = /eType="[^"]*?(\w+)"/.exec(a)![1];
            const many = a.includes('upperBound="-1"');
            const lower = a.includes('lowerBound="1"') ? 1 : 0;
            if (k === 'EAttribute') attributes.push({ name: n, type, many });
            else references.push({ name: n, type, many, containment: a.includes('containment="true"') });
            ids.features[`F_${name}_${n}`] = { owner: name, name: n, lower };
        }
        classes.push({ name, isAbstract: attrs.includes('abstract="true"'), supers, attributes, references });
        ids.classes[`C_${name}`] = name;
    }
    return { mm: { classes, enumerations }, ids };
}

/** A SyncRTL model from its JSON (nested objects): ids `o1`, `o2`, ... in document order; enum values as literal names. */
function loadSync(path: string): TextObject[] {
    const out: TextObject[] = [];
    let n = 0;
    const walk = (e: any): string => {
        const id = `o${++n}`;
        const slots: Record<string, unknown> = {};
        out.push({ id, cls: e.__type, slots });
        for (const [k, v] of Object.entries(e)) {
            if (k.startsWith('__') || k === 'className') continue;
            if (Array.isArray(v)) slots[k] = v.map(x => (x && typeof x === 'object' ? walk(x) : x));
            else if (v && typeof v === 'object') slots[k] = walk(v);
            else slots[k] = v;
        }
        return id;
    };
    walk(JSON.parse(readFileSync(path, 'utf8')));
    return out;
}

/**
 * The best record found: keywords of syncrtl-text.md where an annotation can carry them, nuXmv operators with the
 * precedences of its «Rules» section, loosest first (`->` 1, `|` 2, `&` 3, `==` `<=` 4, `+` `-` 5, `!` 6).
 */
const op = (symbol: string, precedence: number, extra: Record<string, unknown> = {}) => ({ operator: { symbol, precedence, ...extra } });
const RECORD: SyntaxAnnotations = {
    v: 1,
    language: 'SyncRTL',
    roots: 'uncontained',
    classes: {
        C_Module: { keyword: 'module' },
        C_Port: { keyword: '', layout: 'line' },
        C_Register: { keyword: '', layout: 'line' },
        C_Wire: { keyword: '', layout: 'line' },
        C_Property: { keyword: '', layout: 'line' },
        C_Bool: { keyword: 'bool', layout: 'line' },
        C_Word: { keyword: 'word', layout: 'call' },
        C_Array: { keyword: 'array', layout: 'line' },
        C_Ref: { keyword: '', layout: 'line' },
        C_Const: { keyword: '', layout: 'line' },
        C_Implies: op('->', 1, { assoc: 'right' }),
        C_Disj: op('|', 2, { call: 'or' }),
        C_Conj: op('&', 3, { call: 'and' }),
        C_Eq: op('==', 4),
        C_Le: op('<=', 4),
        C_Add: op('+', 5, { assoc: 'left' }),
        C_Sub: op('-', 5, { assoc: 'left' }),
        C_BitAnd: op('bitand', 5),
        C_BitOr: op('bitor', 5),
        C_BitXor: op('bitxor', 5),
        C_Shl: op('shl', 5),
        C_Shr: op('shr', 5),
        C_Sra: op('sra', 5),
        C_Index: op('at', 7),
        C_Concat: op(',', 0, { call: 'concat' }),
        C_Neg: op('!', 6),
        C_Globally: op('G', 6),
        C_Next: op('X', 6),
        C_Prev: op('Y', 6),
        C_Ite: { keyword: 'ite', layout: 'line' },
        C_Case: { keyword: 'case' },
        C_Arm: { keyword: '', layout: 'line' },
        C_Slice: { keyword: 'slice', layout: 'line' },
        C_Extend: { keyword: 'ext', layout: 'line' },
        C_Update: { keyword: 'update', layout: 'line' },
    },
    features: {
        F_Named_origin: { keyword: 'origin' },
        F_Module_inputs: { itemKeyword: 'input' },
        F_Module_outputs: { itemKeyword: 'output' },
        F_Module_regs: { itemKeyword: 'reg' },
        F_Module_wires: { itemKeyword: 'wire' },
        F_Module_properties: { itemKeyword: 'property' },
        F_Port_type: { keyword: ':', inline: true },
        F_Port_driver: { keyword: '=', inline: true },
        F_Register_type: { keyword: ':', inline: true },
        F_Register_reset: { keyword: 'reset', inline: true },
        F_Register_next: { keyword: 'next', inline: true },
        F_Wire_type: { keyword: ':', inline: true },
        F_Wire_expr: { keyword: '=', inline: true },
        F_Property_kind: { keyword: '' },
        F_Property_expr: { keyword: '=', inline: true },
        F_Array_elem: { keyword: 'of', inline: true },
        F_Const_value: { keyword: '' },
        F_Const_type: { keyword: ':', inline: true },
        F_Ite_cond: { keyword: '', inline: true },
        F_Ite_ifTrue: { keyword: '?', inline: true },
        F_Ite_ifFalse: { keyword: ':', inline: true },
        F_Case_arms: { inline: true },
        F_Case_otherwise: { keyword: 'else', inline: true },
        F_Arm_cond: { keyword: '', inline: true },
        F_Arm_value: { keyword: ':', inline: true },
        F_Slice_op: { keyword: '', inline: true },
        F_Extend_op: { keyword: '', inline: true },
        F_Update_array: { keyword: '', inline: true },
        F_Update_index: { keyword: ',', inline: true },
        F_Update_value: { keyword: ',', inline: true },
    },
};

/** The same record with the two round-trip faults of the first one closed: a class that ends in an expression gets a closing token. */
const paren = { layout: 'block' as const, blockOpen: ['('], blockClose: [')'] };
const BRACKETED: SyntaxAnnotations = {
    ...RECORD,
    classes: {
        ...RECORD.classes,
        C_Ite: { keyword: 'ite', ...paren },
        C_Slice: { keyword: 'slice', ...paren },
        C_Extend: { keyword: 'ext', ...paren },
        C_Update: { keyword: 'update', ...paren },
    },
    features: { ...RECORD.features, F_Case_otherwise: { keyword: 'else' } },
};

function attempt(label: string, mm: TextMetamodel, ids: ElementIds, record: SyntaxAnnotations | null, models: [string, string][]): void {
    log(`## ${label}`);
    let n;
    try {
        n = textualNotation(mm, { record, issues: [] } as any, ids);
    } catch (e) {
        log(`derive threw: ${(e as Error).message}`);
        return;
    }
    log(`issues (${n.issues.length}):`);
    for (const i of n.issues) log(`  ${i.level} ${i.where}: ${i.message}`);
    let ebnf = '';
    try { ebnf = concreteGrammarEbnf(n.grammar); } catch (e) { log(`EBNF threw: ${(e as Error).message}`); }
    log('EBNF:');
    for (const l of ebnf.split('\n')) log(`  ${l}`);
    for (const [name, path] of models) {
        const objects = loadSync(path);
        let p;
        try { p = printTextModel(n.grammar, objects); } catch (e) { log(`${name}: print threw ${(e as Error).message}`); continue; }
        const text = p.text;
        log(`### ${name}: ${objects.length} objects, print ${text.length} chars, ${text.split('\n').length} lines, unprinted ${p.unprinted.length}`);
        for (const l of text.split('\n').slice(0, 40)) log(`  | ${l}`);
        const parsed = parseText(text, n.grammar);
        log(`parse: applicable=${isApplicableParse(parsed)} objects=${parsed.objects.length} errors=${parsed.errors.length} recovered=${parsed.recovered.length}`);
        for (const e of parsed.errors.slice(0, 5)) log(`  error: ${JSON.stringify(e).slice(0, 300)}`);
        const hist = (os: readonly TextObject[]) => os.reduce((h: Record<string, number>, o) => ({ ...h, [o.cls]: (h[o.cls] ?? 0) + 1 }), {});
        const h0 = hist(objects);
        const h1 = hist(parsed.objects);
        const delta = [...new Set([...Object.keys(h0), ...Object.keys(h1)])].filter(c => h0[c] !== h1[c]).map(c => `${c} ${h0[c] ?? 0} -> ${h1[c] ?? 0}`);
        log(`class counts that differ, model -> parse of its print: ${JSON.stringify(delta)}`);
        if (isApplicableParse(parsed)) {
            const again = printTextModel(n.grammar, parsed.objects).text;
            log(`reprint of the parse equals the print: ${again === text}`);
        }
    }
}

describe('SyncRTL textual grammar derived on the trunk', () => {
    it('runs and writes its findings', () => {
        const { mm, ids } = syncRtl();
        const models: [string, string][] = [
            ['arb3_rr', `${PROTO}/out/arb3_rr-syncrtl.json`],
            ['battery-alu', `${PROTO}/out/battery/battery-alu.json`],
            ['battery-regfile', `${PROTO}/out/battery/battery-regfile.json`],
        ];
        log(`metamodel: ${mm.classes.length} classes, ${mm.enumerations.length} enumerations, ${Object.keys(ids.features).length} features`);
        attempt('Unannotated (no record)', mm, ids, null, models.slice(0, 1));
        log('');
        attempt('Best record', mm, ids, RECORD, models);
        log('');
        attempt('Best record, bracketed variant (trailing-expression classes as blocks in parentheses, else as a keyword)', mm, ids, BRACKETED, models);
        log('');
        log(`expected text (micron-proto out/arb3_rr.rtl), first 40 lines:`);
        for (const l of readFileSync(`${PROTO}/out/arb3_rr.rtl`, 'utf8').split('\n').slice(0, 40)) log(`  | ${l}`);
        writeFileSync(LOG, lines.join('\n') + '\n');
    });
});
