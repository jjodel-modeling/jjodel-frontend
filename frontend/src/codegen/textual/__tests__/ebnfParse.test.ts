/**
 * EBNF import, lane c1 (P-2026-12-04-0125; R-TXT-60, R-TXT-64, R-TXT-65): the parser of the printed dialect reads every
 * grammar the textual fixtures print with no issue, its AST prints back to the same text, the comments of the fixed
 * vocabulary become attachments, and each refusal is a located issue, never a throw.
 */

import { describe, it, expect } from 'vitest';
import type { ElementIds, SyntaxAnnotations } from '../annotations';
import { resolveAnnotations, withStyleOptions } from '../annotations';
import { deriveBaseGrammar } from '../baseGrammar';
import type { ConcreteGrammar } from '../concreteGrammar';
import { concreteGrammarEbnf, deriveConcreteGrammar } from '../concreteGrammar';
import type { EbnfComment, EbnfNode, EbnfRule } from '../ebnfParse';
import { ebnfAttachment, ebnfNodeText, ebnfText, isEbnfRule, parseEbnf } from '../ebnfParse';
import type { TextMetamodel } from '../metamodel';
import { classFeatures } from '../metamodel';
import { CLIKE_STYLE, INDENT_STYLE, PASCAL_STYLE } from '../style';
import { arithGrammar, boolGrammar, BOOL_CLIKE, BOOL_PASCAL } from './boolCorpus';
import { BOX, CASES, DIAMOND, GARAGE, grammarOf, INNER, NON_DIAMOND } from './corpus';
import { portGrammar, PORT_PASCAL } from './portCorpus';
import { FIXTURE, metamodelOf } from './spec';

const spaces = (s: string): string => s.replace(/ +/g, ' ');

// The bounds of textual.test.ts (R-TXT-62), copied: importing a test file would run its tests here.
const BOUNDS: Readonly<Record<string, { lower: number; upper: number }>> = {
    'Named.name': { lower: 1, upper: 1 }, 'Named.doc': { lower: 1, upper: 1 }, 'Sys.main': { lower: 1, upper: 1 },
    'Sys.parts': { lower: 1, upper: -1 }, 'Part.peers': { lower: 0, upper: 3 }, 'Sys.width': { lower: 0, upper: 1 },
    'Sys.tags': { lower: 0, upper: -1 }, 'Link.from': { lower: 0, upper: 1 },
};
const bounded = (mm: TextMetamodel): TextMetamodel => ({
    ...mm,
    classes: mm.classes.map(c => ({
        ...c,
        attributes: c.attributes?.map(a => ({ ...a, ...BOUNDS[`${c.name}.${a.name}`] })),
        references: c.references?.map(r => ({ ...r, ...BOUNDS[`${c.name}.${r.name}`] })),
    })),
});

// The ArbiterSpec fixture of annotations.test.ts, copied for the same reason: a name pattern with an optional part.
const ARBITER_MM: TextMetamodel = {
    classes: [
        {
            name: 'Arbiter',
            attributes: [{ name: 'name', type: 'EString' }, { name: 'policy', type: 'Policy' }],
            references: [
                { name: 'requesters', type: 'Requester', containment: true, many: true },
                { name: 'requirements', type: 'Requirement', containment: true, many: true },
            ],
        },
        { name: 'Requester', attributes: [{ name: 'name', type: 'EString' }, { name: 'priority', type: 'EInt' }] },
        {
            name: 'Requirement',
            attributes: [{ name: 'name', type: 'EString' }, { name: 'kind', type: 'RequirementKind' }, { name: 'requester', type: 'EString' }, { name: 'bound', type: 'EInt' }],
        },
    ],
    enumerations: [
        { name: 'Policy', literals: ['FIXED', 'ROUND_ROBIN'] },
        { name: 'RequirementKind', literals: ['MUTEX', 'NO_SPURIOUS_GRANT', 'PRIORITY', 'BOUNDED_WAIT'] },
    ],
};
const ARBITER_ANNOTATIONS: SyntaxAnnotations = {
    v: 1,
    style: { classCase: 'lower', literalCase: 'lower', blankBeforeContainment: true },
    roots: 'uncontained',
    classes: {
        'c:Requester': { layout: 'line' },
        'c:Requirement': { keyword: 'require', layout: 'line', name: { keyword: 'as', default: '{kind}(_{requester})?' } },
    },
    features: {
        'f:Arbiter.requesters': { inline: true },
        'f:Arbiter.requirements': { inline: true },
        'f:Requirement.kind': { keyword: '' },
        'f:Requirement.requester': { keyword: 'for', value: 'name' },
        'f:Requirement.bound': { keyword: 'within' },
    },
};
function arbiterGrammar(): ConcreteGrammar {
    const features: Record<string, { owner: string; name: string; lower?: number }> = {};
    for (const c of ARBITER_MM.classes) {
        for (const f of classFeatures(ARBITER_MM, c)) if (f.owner === c.name) features[`f:${f.owner}.${f.name}`] = { owner: f.owner, name: f.name, lower: f.owner === 'Requester' && f.name === 'name' ? 1 : 0 };
    }
    const ids: ElementIds = {
        classes: Object.fromEntries(ARBITER_MM.classes.map(c => [`c:${c.name}`, c.name])),
        features,
        enums: Object.fromEntries(ARBITER_MM.enumerations.map(e => [`e:${e.name}`, e.name])),
    };
    const resolved = resolveAnnotations(ARBITER_ANNOTATIONS, ids, ARBITER_MM);
    return deriveConcreteGrammar(deriveBaseGrammar(ARBITER_MM), withStyleOptions(CLIKE_STYLE, resolved), resolved);
}

// R-TXT-68: one metamodel per failure kind of docs/discovery/discovery_2026-12-04_ebnf_import.md Q4 (L3).
/** Kind 1: an abstract class with one concrete heir, whose choice collapses to the heir. */
const SINGLE_HEIR_MM: TextMetamodel = {
    classes: [
        { name: 'Box', attributes: [{ name: 'name', type: 'EString' }], references: [{ name: 'item', type: 'Shape', containment: true }] },
        { name: 'Shape', isAbstract: true, attributes: [{ name: 'color', type: 'EString' }] },
        { name: 'Circle', supers: ['Shape'], attributes: [{ name: 'r', type: 'EInt' }] },
    ],
    enumerations: [],
};
/** Kind 2: a concrete superclass no feature types, whose choice is never printed (the `State` of TS and DemoESM). */
const UNTYPED_SUPER_MM: TextMetamodel = {
    classes: [
        { name: 'State', attributes: [{ name: 'name', type: 'EString' }] },
        { name: 'Initial', supers: ['State'] },
        { name: 'Terminal', supers: ['State'], attributes: [{ name: 'final', type: 'EBoolean' }] },
    ],
    enumerations: [],
};
/** Kind 3: abstract classes with no concrete heir; one with two supertypes, a reference declared before an attribute. */
const NO_HEIRS_MM: TextMetamodel = {
    classes: [
        { name: 'Root', isAbstract: true, attributes: [{ name: 'id', type: 'EInt' }] },
        { name: 'Mixin', isAbstract: true },
        { name: 'Thing', isAbstract: true, supers: ['Root', 'Mixin'], references: [{ name: 'next', type: 'Thing' }], attributes: [{ name: 'tag', type: 'EString' }] },
        { name: 'Holder', references: [{ name: 'items', type: 'Item', containment: true, many: true }] },
        { name: 'Item', isAbstract: true },
        { name: 'A', supers: ['Item'] },
        { name: 'B', supers: ['Item'] },
    ],
    enumerations: [],
};
const hierarchyEbnf = (mm: TextMetamodel): string => concreteGrammarEbnf(deriveConcreteGrammar(deriveBaseGrammar(mm), CLIKE_STYLE));

const PRINTED: readonly (readonly [string, () => string])[] = [
    ['the §A.2 fixture, C-like', () => concreteGrammarEbnf(grammarOf(FIXTURE))],
    ['the §A.2 fixture, Indentation', () => concreteGrammarEbnf(grammarOf(FIXTURE, INDENT_STYLE))],
    ['the §A.2 fixture, Pascal', () => concreteGrammarEbnf(grammarOf(FIXTURE, PASCAL_STYLE))],
    ['the §A.2 fixture with bounds (R-TXT-62)', () => concreteGrammarEbnf(deriveConcreteGrammar(deriveBaseGrammar(bounded(metamodelOf(FIXTURE))), CLIKE_STYLE))],
    ['GARAGE', () => concreteGrammarEbnf(grammarOf(GARAGE))],
    ['BOX', () => concreteGrammarEbnf(grammarOf(BOX))],
    ['CASES', () => concreteGrammarEbnf(grammarOf(CASES))],
    ['INNER', () => concreteGrammarEbnf(grammarOf(INNER))],
    ['DIAMOND', () => concreteGrammarEbnf(grammarOf(DIAMOND))],
    ['NON_DIAMOND', () => concreteGrammarEbnf(grammarOf(NON_DIAMOND))],
    ['BOOL, C-like operators and call forms', () => concreteGrammarEbnf(boolGrammar(BOOL_CLIKE))],
    ['BOOL, Pascal', () => concreteGrammarEbnf(boolGrammar(BOOL_PASCAL))],
    ['ARITH, binary left and prefix', () => concreteGrammarEbnf(arithGrammar())],
    ['PORT, an inline child and a block alternative', () => concreteGrammarEbnf(portGrammar())],
    ['PORT, Pascal', () => concreteGrammarEbnf(portGrammar(PORT_PASCAL))],
    ['ARBITER, a name pattern', () => concreteGrammarEbnf(arbiterGrammar())],
    ['an abstract class with one heir (R-TXT-68)', () => hierarchyEbnf(SINGLE_HEIR_MM)],
    ['a concrete superclass no feature types (R-TXT-68)', () => hierarchyEbnf(UNTYPED_SUPER_MM)],
    ['abstract classes with no heir (R-TXT-68)', () => hierarchyEbnf(NO_HEIRS_MM)],
];

const rulesOf = (text: string): Map<string, EbnfRule> => new Map(parseEbnf(text).rules.map(r => [r.name, r]));

/** Every node of a subtree, depth first. */
function nodes(n: EbnfNode): EbnfNode[] {
    const kids = n.t === 'seq' ? n.items : n.t === 'alt' ? n.alts : n.t === 'list' ? [n.open, n.item, n.separator, n.again, n.close]
        : n.t === 'opt' || n.t === 'star' || n.t === 'group' || n.t === 'assign' ? [n.item] : [];
    return [n, ...kids.flatMap(nodes)];
}
const assignOf = (r: EbnfRule | undefined, feat: string): EbnfNode | undefined => (r ? nodes(r.body).find(n => n.t === 'assign' && n.feat === feat) : undefined);

describe('the printed fixtures parse and print back (A1 at the text level)', () => {
    it.each(PRINTED)('%s: no issue, the AST prints the input up to runs of spaces (kills: a dropped comment, a lost group, a lost line)', (_, ebnf) => {
        const text = ebnf();
        const { rules, issues, items } = parseEbnf(text);
        expect(issues).toEqual([]);
        expect(rules.length).toBe(text.split(' ;').length - 1);
        expect(spaces(ebnfText(items ?? []))).toBe(spaces(text));
    });

    it('the print back is byte for byte, padding and the bars of the expression rules included', () => {
        for (const [, ebnf] of PRINTED) expect(ebnfText(parseEbnf(ebnf()).items ?? [])).toBe(ebnf());
    });

    it('every node\'s span slices its own text (kills: spans off by the quotes or by the comment)', () => {
        for (const [, ebnf] of PRINTED) {
            const text = ebnf();
            const parsed = parseEbnf(text);
            for (const c of [...parsed.rules.flatMap(r => r.comments ?? []), ...(parsed.items ?? []).filter(x => !isEbnfRule(x)) as EbnfComment[]]) {
                expect(text.slice(c.span.start, c.span.end)).toBe(`(*${c.text}*)`);
            }
            for (const r of parsed.rules) {
                expect(text.slice(r.nameSpan.start, r.nameSpan.end)).toBe(r.name);
                expect(text.slice(r.span.start, r.span.end).endsWith(' ;')).toBe(true);
                for (const n of nodes(r.body)) {
                    const core = ebnfNodeText({ ...n, comments: undefined } as EbnfNode);
                    if (n.t === 'list') expect(text.slice(n.span.start, n.span.end)).toBe(core);
                    else if (n.t !== 'seq' && n.t !== 'alt') expect(spaces(text.slice(n.span.start, n.span.end))).toBe(spaces(core));
                    for (const c of n.comments ?? []) expect(text.slice(c.span.start, c.span.end)).toBe(`(*${c.text}*)`);
                }
            }
        }
    });
});

describe('the AST mirrors the grammar\'s shapes', () => {
    const fixture = rulesOf(concreteGrammarEbnf(grammarOf(FIXTURE), { explicit: true }));

    it('terminals, REF, rule names, = and += (kills: REF read as a rule, a terminal read as a rule)', () => {
        const sys = fixture.get('Sys');
        expect(assignOf(sys, 'name')).toMatchObject({ t: 'assign', op: '=', item: { t: 'tok', terminal: 'NAME' } });
        expect(assignOf(sys, 'mode')).toMatchObject({ op: '=', item: { t: 'rule', name: 'Mode' } });
        expect(assignOf(sys, 'parts')).toMatchObject({ op: '+=', item: { t: 'rule', name: 'Part' } });
        expect(assignOf(sys, 'main')).toMatchObject({ op: '=', item: { t: 'xref' } });
        expect(fixture.get('Model')?.body).toMatchObject({ t: 'star', item: { t: 'alt', alts: [{ t: 'rule', name: 'Sys' }, { t: 'rule', name: 'Part' }, { t: 'rule', name: 'Link' }] } });
        expect(fixture.get('Mode')?.body).toMatchObject({ t: 'alt', alts: [{ t: 'quoted', text: 'FAST' }, { t: 'quoted', text: 'Fast' }, { t: 'quoted', text: 'slow' }] });
    });

    it('the list shape, with its comment once after it (kills: list read as a plain group)', () => {
        const peers = nodes(fixture.get('Part')!.body).find(n => n.t === 'list');
        expect(peers).toMatchObject({ t: 'list', open: { text: '[' }, separator: { text: ',' }, close: { text: ']' }, item: { t: 'assign', feat: 'peers', op: '+=', item: { t: 'xref' } } });
        expect(peers?.comments?.map(c => c.attachment)).toEqual([{ k: 'feature', type: 'Part' }]);
        const pascal = rulesOf(concreteGrammarEbnf(grammarOf(FIXTURE, PASCAL_STYLE)));
        expect(nodes(pascal.get('Sys')!.body).filter(n => n.t === 'list').map(n => n.t === 'list' && [n.open.text, n.separator.text, n.close.text])).toEqual([['(', ',', ')'], ['(', ',', ')']]);
    });

    it('a group that is not a list stays a group', () => {
        const r = parseEbnf('A ::= ("x" | "y") "z" ;\nB ::= ("[" [a+=INT {"," b+=INT}] "]") ;');
        expect(r.issues).toEqual([]);
        expect(r.rules[0].body).toMatchObject({ t: 'seq', items: [{ t: 'group', item: { t: 'alt' } }, { t: 'quoted', text: 'z' }] });
        expect(r.rules[1].body.t).toBe('group');
    });

    it('typed references and bounds (R-TXT-61, R-TXT-62) attach to the assignment they follow', () => {
        // The bracketed print (R-TXT-119), the form before R-TXT-118: a required part still carries its bounds comment.
        const g = deriveConcreteGrammar(deriveBaseGrammar(bounded(metamodelOf(FIXTURE))), CLIKE_STYLE);
        const b = rulesOf(concreteGrammarEbnf(g, { bracketed: true, explicit: true }));
        const at = (rule: string, feat: string) => assignOf(b.get(rule), feat)?.comments?.map(c => c.attachment);
        expect(at('Sys', 'name')).toEqual([{ k: 'feature', bounds: { lower: 1, upper: 1 } }]);
        expect(at('Sys', 'parts')).toEqual([{ k: 'feature', bounds: { lower: 1, upper: -1 } }]);
        expect(at('Sys', 'main')).toEqual([{ k: 'feature', type: 'Part', bounds: { lower: 1, upper: 1 } }]);
        expect(at('Sys', 'width')).toBeUndefined();
        expect(at('Link', 'from')).toEqual([{ k: 'feature', type: 'Part' }]);
        const peers = nodes(b.get('Part')!.body).find(n => n.t === 'list');
        expect(peers?.comments?.map(c => c.attachment)).toEqual([{ k: 'feature', type: 'Part', bounds: { lower: 0, upper: 3 } }]);
    });

    it('in the default print a required single part carries no bounds comment, nor a 1..* repetition printed as one or more (R-TXT-118)', () => {
        const d = rulesOf(concreteGrammarEbnf(deriveConcreteGrammar(deriveBaseGrammar(bounded(metamodelOf(FIXTURE))), CLIKE_STYLE), { explicit: true }));
        const at = (rule: string, feat: string) => assignOf(d.get(rule), feat)?.comments?.map(c => c.attachment);
        expect(at('Sys', 'name')).toBeUndefined();
        expect(at('Sys', 'main')).toEqual([{ k: 'feature', type: 'Part' }]);
        // Slice 3 (P-2026-12-13-0608): `"parts" "{" parts+=Part {parts+=Part} "}"`, the form says one or more.
        expect(at('Sys', 'parts')).toBeUndefined();
        expect(at('Sys', 'width')).toBeUndefined();
    });

    it('an expression rule: multi-line, operator and call-form comments on their alternative (kills: on the last operand)', () => {
        const expr = rulesOf(concreteGrammarEbnf(arithGrammar())).get('Expr_')!;
        expect(expr.multiline).toBe(true);
        expect(expr.body.t).toBe('alt');
        const alts = expr.body.t === 'alt' ? expr.body.alts : [];
        expect(alts.map(a => a.comments?.map(c => c.attachment) ?? [])).toEqual([
            [{ k: 'operator', cls: 'Imp', fixity: 'binary', assoc: 'right', precedence: 1 }],
            [{ k: 'operator', cls: 'Or', fixity: 'nary', precedence: 2 }],
            [{ k: 'operator', cls: 'And', fixity: 'nary', precedence: 3 }],
            [{ k: 'operator', cls: 'Not', fixity: 'prefix', precedence: 4 }],
            [{ k: 'operator', cls: 'Add', fixity: 'binary', assoc: 'left', precedence: 5 }],
            [{ k: 'operator', cls: 'Sub', fixity: 'binary', assoc: 'left', precedence: 5 }],
            [{ k: 'operator', cls: 'Neg', fixity: 'prefix', precedence: 9 }],
            [{ k: 'call', cls: 'Or' }],
            [{ k: 'call', cls: 'And' }],
            [], [], [],
        ]);
        for (const a of alts) if (a.t === 'seq') expect(a.items.every(x => !x.comments)).toBe(true);
        expect(rulesOf(concreteGrammarEbnf(grammarOf(FIXTURE))).get('Sys')!.multiline).toBe(false);
    });

    it('the else-name pattern attaches to the optional name (R-TXT-41)', () => {
        const req = rulesOf(concreteGrammarEbnf(arbiterGrammar())).get('Requirement')!;
        const opt = req.body.t === 'seq' ? req.body.items[req.body.items.length - 1] : undefined;
        expect(opt?.t).toBe('opt');
        expect(opt?.comments?.map(c => c.attachment)).toEqual([{ k: 'elseName', pattern: '{kind}(_{requester})?' }]);
    });

    it('a comment outside the vocabulary is kept as text', () => {
        expect(ebnfAttachment(' anything else here ')).toEqual({ k: 'text' });
        expect(ebnfAttachment('Part')).toEqual({ k: 'text' });
        expect(ebnfAttachment(' Part 1..x ')).toEqual({ k: 'text' });
        const r = parseEbnf('A ::= x=INT (* a note *) ;');
        expect(r.issues).toEqual([]);
        expect(r.rules[0].body.comments).toEqual([{ text: ' a note ', span: { start: 12, end: 24 }, attachment: { k: 'text' } }]);
    });
});

describe('inheritance comments (R-TXT-68): the comment carries what the rules lose', () => {
    const lines = (text: string): string[] => text.split('\n').map(spaces);
    const extendsOf = (text: string): Record<string, unknown> =>
        Object.fromEntries(parseEbnf(text).rules.flatMap(r => (r.comments ? [[r.name, r.comments.map(c => c.attachment)]] : [])));
    const abstractsOf = (text: string): unknown[] => (parseEbnf(text).items ?? []).flatMap(x => (isEbnfRule(x) ? [] : [x.attachment]));

    it('the §A.2 fixture: Sys and Part extend Named, and Named, typed by no feature, gets its line', () => {
        const text = concreteGrammarEbnf(grammarOf(FIXTURE));
        expect(extendsOf(text)).toEqual({ Sys: [{ k: 'extends', supers: ['Named'] }], Part: [{ k: 'extends', supers: ['Named'] }] });
        expect(abstractsOf(text)).toEqual([{ k: 'abstract', cls: 'Named', supers: [], own: ['name', 'doc'] }]);
    });

    it('kind 1, a single heir: the choice collapses to Circle, the comments keep Shape and its feature (kills: no line for a collapsed choice)', () => {
        const text = hierarchyEbnf(SINGLE_HEIR_MM);
        expect(text).not.toContain('Shape_');
        expect(lines(text).filter(l => l.includes('Circle ::=') || l.startsWith('(*'))).toEqual([
            'Circle ::= "Circle" "{" ["color" color=STRING] ["r" r=INT] "}" ; (* extends Shape *)',
            '(* abstract Shape : color *)',
        ]);
        expect(extendsOf(text)).toEqual({ Circle: [{ k: 'extends', supers: ['Shape'] }] });
        expect(abstractsOf(text)).toEqual([{ k: 'abstract', cls: 'Shape', supers: [], own: ['color'] }]);
    });

    it('kind 2, a concrete superclass no feature types: each heir names it, and no abstract line (kills: supers kept only when abstract)', () => {
        const text = hierarchyEbnf(UNTYPED_SUPER_MM);
        expect(text).not.toContain('State_');
        expect(lines(text).filter(l => l.includes('(*'))).toEqual([
            'Initial ::= "Initial" [name=NAME] "{" "}" ; (* extends State *)',
            'Terminal ::= "Terminal" [name=NAME] "{" ["final" final=BOOL] "}" ; (* extends State *)',
        ]);
        expect(extendsOf(text)).toEqual({ Initial: [{ k: 'extends', supers: ['State'] }], Terminal: [{ k: 'extends', supers: ['State'] }] });
        expect(abstractsOf(text)).toEqual([]);
    });

    it('kind 3, abstract classes with no heir: one line each, metamodel order, after the object rules and before the choices (kills: own features out of R-TXT-1 order)', () => {
        const ls = hierarchyEbnf(NO_HEIRS_MM).split('\n').map(spaces);
        const at = (prefix: string): number => ls.findIndex(l => l.startsWith(prefix));
        expect(ls.filter(l => l.startsWith('(*'))).toEqual([
            '(* abstract Root : id *)',
            '(* abstract Mixin *)',
            '(* abstract Thing extends Root, Mixin : tag next *)',
        ]);
        expect(at('(* abstract Root')).toBe(at('B ::=') + 1);
        expect(at('Item_ ::=')).toBe(at('(* abstract Thing') + 1);
        expect(abstractsOf(hierarchyEbnf(NO_HEIRS_MM))).toEqual([
            { k: 'abstract', cls: 'Root', supers: [], own: ['id'] },
            { k: 'abstract', cls: 'Mixin', supers: [], own: [] },
            { k: 'abstract', cls: 'Thing', supers: ['Root', 'Mixin'], own: ['tag', 'next'] },
        ]);
    });

    it('the payloads: the two forms, and the existing feature forms keep their meaning', () => {
        expect(ebnfAttachment(' extends A, B ')).toEqual({ k: 'extends', supers: ['A', 'B'] });
        expect(ebnfAttachment(' abstract C extends S : f1 f2 ')).toEqual({ k: 'abstract', cls: 'C', supers: ['S'], own: ['f1', 'f2'] });
        expect(ebnfAttachment(' abstract C ')).toEqual({ k: 'abstract', cls: 'C', supers: [], own: [] });
        expect(ebnfAttachment(' extends ')).toEqual({ k: 'feature', type: 'extends' });
        expect(ebnfAttachment(' extends 1 ')).toEqual({ k: 'feature', type: 'extends', bounds: { lower: 1, upper: 1 } });
        expect(ebnfAttachment(' extends A,B ')).toEqual({ k: 'text' });
    });

    it('a comment after `;` belongs to the rule; any other top-level comment is still refused; a refused rule takes its comment with it', () => {
        const r = parseEbnf('A ::= "a" ; (* a note *)\n(* not abstract *)\nB ::= "b" ;');
        expect(r.rules[0].comments?.map(c => c.attachment)).toEqual([{ k: 'text' }]);
        expect(r.issues.map(i => [i.code, i.line, i.message])).toEqual([['syntax', 2, 'a comment outside a rule body']]);
        expect(parseEbnf('A ::= "a" ] ; (* extends S *)\nB ::= "b" ;').issues).toHaveLength(1);
    });
});

describe('refusals are located issues, never throws (R-TXT-64, R-TXT-65, A3)', () => {
    const only = (text: string) => {
        const r = parseEbnf(text);
        expect(r.issues).toHaveLength(1);
        const [i] = r.issues;
        return { code: i.code, line: i.line, column: i.column, rules: r.rules.map(x => x.name) };
    };

    it('two rules of one name: at the second, citing the first', () => {
        const r = parseEbnf('Model ::= {Model} ;\nModel ::= "Model" [n=INT] ;');
        expect(r.issues.map(i => [i.code, i.line, i.column])).toEqual([['duplicate-rule', 2, 1]]);
        expect(r.issues[0].message).toContain('line 1');
    });

    it('a literal holding a quote, an empty literal, an unterminated literal: at its opening quote, the next rule still read', () => {
        expect(only('A ::= "a"b" x=INT ;\nB ::= "b" ;')).toEqual({ code: 'literal', line: 1, column: 7, rules: ['B'] });
        expect(only('A ::= l=INT """" ;\nB ::= "b" ;')).toEqual({ code: 'literal', line: 1, column: 13, rules: ['B'] });
        expect(only('A ::= "x"" ;\nB ::= "b" ;')).toEqual({ code: 'literal', line: 1, column: 7, rules: ['B'] });
        expect(only('A ::= "" ;\nB ::= "b" ;')).toEqual({ code: 'literal', line: 1, column: 7, rules: ['B'] });
        expect(only('A ::= "b" ;\nB ::= "open ;\nC ::= "c" ;')).toEqual({ code: 'literal', line: 2, column: 7, rules: ['A', 'C'] });
    });

    it('a comment payload holding `*)`: at the comment, the next rule still read', () => {
        expect(only('Requirement ::= "require" ["as" name=NAME] (* else name = {kind}*) *) ;\nB ::= "b" ;')).toEqual({ code: 'comment', line: 1, column: 44, rules: ['B'] });
        expect(parseEbnf('A ::= x=INT (* open').issues.map(i => [i.code, i.column])).toEqual([['comment', 13]]);
    });

    it('in an expression rule, the error on a middle line skips that rule only', () => {
        const text = 'E_ ::= l=E_ "+" r=E_ (* Add, binary, left, precedence 1 *)\n    | "x"y" (* Add, call form *)\n    | "(" E_ ")" ;\nB  ::= "b" ;';
        expect(only(text)).toEqual({ code: 'literal', line: 2, column: 7, rules: ['B'] });
    });

    it('`?=`, a rule named like a terminal, a stray token, a missing `;`', () => {
        expect(only('A ::= ["on" on?=BOOL] ;\nB ::= "b" ;')).toMatchObject({ code: 'syntax', line: 1, column: 15, rules: ['B'] });
        expect(only('NAME ::= "n" ;')).toMatchObject({ code: 'terminal-rule', line: 1, column: 1 });
        expect(only('REF ::= "n" ;')).toMatchObject({ code: 'terminal-rule', line: 1, column: 1 });
        expect(only('A ::= "a" ] ;\nB ::= "b" ;')).toMatchObject({ code: 'syntax', line: 1, column: 11, rules: ['B'] });
        expect(only('A ::= "a"\nB ::= "b" ;\nC ::= "c" ;')).toMatchObject({ code: 'syntax', line: 2, column: 1, rules: ['C'] });
        expect(only('A ::= f= ;')).toMatchObject({ code: 'syntax', line: 1, column: 10 });
    });

    it('never throws, whatever the text', () => {
        const samples = ['', '::=', '(*', '*)', '"', 'A', 'A ::=', 'A ::= [', 'A ::= (* x *) ;', '(* c *) A ::= "a" ;', 'A ::= {[(|)]} ;', '⇥ ::= x ;', 'A ::= a+=+= ;'];
        for (const s of samples) expect(() => parseEbnf(s)).not.toThrow();
        const fixture = concreteGrammarEbnf(grammarOf(GARAGE));
        for (let cut = 0; cut < fixture.length; cut += 7) {
            const r = parseEbnf(fixture.slice(0, cut) + fixture.slice(cut + 3));
            for (const i of r.issues) expect(i.line).toBeGreaterThan(0);
        }
    });
});
