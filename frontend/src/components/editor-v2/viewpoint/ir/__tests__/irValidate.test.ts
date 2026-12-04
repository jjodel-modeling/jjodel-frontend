/**
 * Unit tests for validateIR (authoring slice-1 enabling layer, F6).
 * Pure: no store, no React — irValidate -> irCompile is joiner-free.
 */
import { describe, it, expect } from 'vitest';
import { validateIR, VALID_LABEL_POSITIONS, VALID_PADDING_VALUES, VALID_ROUTING_VALUES, VALID_TERMINATIONS } from '../irValidate';
import { clearCompileCache, compileView, irHash, LABEL_ANCHORS } from '../irCompile';
import { defaultObjectViewIR, defaultEdgeViewIR } from '../irDefaults';
import { CONTAINER_ENDPOINT } from '../irTypes';
import type { EdgeViewIR, GraphVertexViewIR, RowViewIR, VertexViewIR } from '../irTypes';

describe('validateIR', () => {
    it('accepts a valid IR (defaultObjectViewIR)', () => {
        clearCompileCache();
        expect(validateIR('v-ok', defaultObjectViewIR())).toEqual({ ok: true });
    });

    it('rejects a forbidden PathExpr with a non-empty error message', () => {
        clearCompileCache();
        const bad: VertexViewIR = {
            irVersion: 'ir-1.2',
            kind: 'vertex',
            metaclasses: '*',
            shape: {
                form: 'rect',
                labels: [{ position: 'top', source: { from: 'path', expr: '$a?.b' } }],
            },
        };
        const r = validateIR('v-bad', bad);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error.length).toBeGreaterThan(0);
    });

    it('accepts a well-formed RowViewIR (intrinsic/literal/path template)', () => {
        clearCompileCache();
        const row: RowViewIR = {
            irVersion: 'ir-1.0', kind: 'row', metaclasses: ['Attribute'],
            template: [
                { from: 'intrinsic', prop: 'name' },
                { from: 'literal', text: ' : ' },
                { from: 'path', expr: '$type.value' },
            ],
        };
        expect(validateIR('r-ok', row)).toEqual({ ok: true });
    });

    it('rejects a RowViewIR with an empty template', () => {
        clearCompileCache();
        const row: RowViewIR = { irVersion: 'ir-1.0', kind: 'row', metaclasses: '*', template: [] };
        const r = validateIR('r-empty', row);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error.length).toBeGreaterThan(0);
    });

    it('rejects a RowViewIR whose template has a forbidden PathExpr', () => {
        clearCompileCache();
        const row: RowViewIR = {
            irVersion: 'ir-1.0', kind: 'row', metaclasses: '*',
            template: [{ from: 'path', expr: '$a?.b' }],
        };
        const r = validateIR('r-bad', row);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error.length).toBeGreaterThan(0);
    });
});

describe('validateIR — edge.routing closed vocabulary (R-B9)', () => {
    /**
     * `routing` is typed as the union, but the values this rule catches come from
     * outside the type system (a Select placeholder, an import, a direct store
     * edit), so the field is written through `unknown` here too.
     */
    const edgeWithRouting = (routing: unknown): EdgeViewIR => ({
        ...defaultEdgeViewIR(),
        metaclasses: ['Transition'],
        edge: { routing } as EdgeViewIR['edge'],
    });

    it('accepts an edge with NO routing key (absent is the Manhattan default)', () => {
        clearCompileCache();
        const ir = defaultEdgeViewIR();
        expect('routing' in ir.edge).toBe(false);
        expect(validateIR('e-routing-absent', ir)).toEqual({ ok: true });
    });

    it('accepts each of the three vocabulary values', () => {
        for (const value of VALID_ROUTING_VALUES) {
            clearCompileCache();
            expect(validateIR(`e-routing-${value}`, edgeWithRouting(value))).toEqual({ ok: true });
        }
    });

    it('rejects the empty string, naming the field and the value read', () => {
        clearCompileCache();
        const r = validateIR('e-routing-empty', edgeWithRouting(''));
        expect(r.ok).toBe(false);
        if (!r.ok) {
            expect(r.error).toContain('edge.routing');
            expect(r.error).toContain('""');
        }
    });

    it('rejects an arbitrary value, naming the field and the value read', () => {
        clearCompileCache();
        const r = validateIR('e-routing-foo', edgeWithRouting('foo'));
        expect(r.ok).toBe(false);
        if (!r.ok) {
            expect(r.error).toContain('edge.routing');
            expect(r.error).toContain('"foo"');
        }
    });
});

describe('validateIR — edge endpoints (R-B13, first endpoint rule)', () => {
    /**
     * Endpoints are typed `PathExpr`, and the values this rule exists to catch come
     * from outside the type system (a hand-written ir, an import, a direct store
     * edit), so the pair is written through `unknown` like `routing` above.
     */
    const edgeWithEndpoints = (source: unknown, target: unknown): EdgeViewIR => ({
        ...defaultEdgeViewIR(),
        metaclasses: ['Transition'],
        edge: { source, target } as EdgeViewIR['edge'],
    });

    it('accepts the reserved container token on source, on target, and on both', () => {
        for (const [i, pair] of ([
            [CONTAINER_ENDPOINT, '$next.value'],
            ['$from.value', CONTAINER_ENDPOINT],
            [CONTAINER_ENDPOINT, CONTAINER_ENDPOINT],
        ] as const).entries()) {
            clearCompileCache();
            expect(validateIR(`e-container-${i}`, edgeWithEndpoints(pair[0], pair[1])))
                .toEqual({ ok: true });
        }
    });

    it('accepts an indexed array read (values[N]) on either end', () => {
        clearCompileCache();
        expect(validateIR('e-indexed', edgeWithEndpoints('$next.values[0]', '$prev.values[1]')))
            .toEqual({ ok: true });
    });

    it('rejects a whole-array read on the source, naming the field and the value', () => {
        clearCompileCache();
        const r = validateIR('e-src-values', edgeWithEndpoints('$next.values', '$prev.value'));
        expect(r.ok).toBe(false);
        if (!r.ok) {
            expect(r.error).toContain('edge.source');
            expect(r.error).toContain('"$next.values"');
        }
    });

    it('rejects a whole-array read on the target', () => {
        clearCompileCache();
        const r = validateIR('e-tgt-values', edgeWithEndpoints('$prev.value', '$next.values'));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error).toContain('edge.target');
    });

    it('accepts an edge with NO endpoint keys (reference-as-edge substrate)', () => {
        clearCompileCache();
        const ir = defaultEdgeViewIR();
        expect('source' in ir.edge).toBe(false);
        expect(validateIR('e-no-endpoints', ir)).toEqual({ ok: true });
    });
});

describe('validateIR: shape.padding closed vocabulary (asse padding, 2026-08-25)', () => {
    /**
     * Padding is typed as the union, but the values this rule catches come from outside
     * the type system (the empty option of the shared Select, an import, a direct store
     * edit), so the field is written through `unknown` here too, like `routing`.
     */
    const vertexWithPadding = (padding: unknown): VertexViewIR => ({
        ...defaultObjectViewIR(),
        shape: { ...defaultObjectViewIR().shape, padding } as VertexViewIR['shape'],
    });

    it('accepts a vertex with NO padding key (absent is the normal default)', () => {
        clearCompileCache();
        const ir = defaultObjectViewIR();
        expect('padding' in ir.shape).toBe(false);
        expect(validateIR('v-padding-absent', ir)).toEqual({ ok: true });
    });

    it('accepts each of the three vocabulary values', () => {
        for (const value of VALID_PADDING_VALUES) {
            clearCompileCache();
            expect(validateIR(`v-padding-${value}`, vertexWithPadding(value))).toEqual({ ok: true });
        }
    });

    it('rejects a value outside the vocabulary, naming the field and the value read', () => {
        clearCompileCache();
        const r = validateIR('v-padding-huge', vertexWithPadding('huge'));
        expect(r.ok).toBe(false);
        if (!r.ok) {
            expect(r.error).toContain('shape.padding');
            expect(r.error).toContain('"huge"');
        }
    });

    it('rejects the empty string, which is what the shared Select placeholder would write', () => {
        clearCompileCache();
        const r = validateIR('v-padding-empty', vertexWithPadding(''));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error).toContain('shape.padding');
    });

    it('applies to graphVertex too, not only to vertex', () => {
        clearCompileCache();
        const outOfVocabulary: unknown = 'huge';
        const gv: GraphVertexViewIR = {
            irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Package'],
            shape: { form: 'rect', padding: outOfVocabulary } as GraphVertexViewIR['shape'],
            containment: {},
        };
        const r = validateIR('gv-padding-huge', gv);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error).toContain('shape.padding');
    });
});

describe('validateIR: shape.cornerRadius numeric guard (slice 3, D5)', () => {
    /** Written through `unknown` for the same reason as padding above. */
    const vertexWithRadius = (cornerRadius: unknown): VertexViewIR => ({
        ...defaultObjectViewIR(),
        shape: { ...defaultObjectViewIR().shape, cornerRadius } as VertexViewIR['shape'],
    });

    it('accepts a vertex with NO cornerRadius key (absent is the form base radius)', () => {
        clearCompileCache();
        // The object seed writes `cornerRadius: 8` since 400095370 (R-IRN-35 keeps it), so
        // the absent case is built by dropping the key from the seed and not read from it.
        const { cornerRadius: _seeded, ...shape } = defaultObjectViewIR().shape;
        const ir = { ...defaultObjectViewIR(), shape };
        expect('cornerRadius' in ir.shape).toBe(false);
        expect(validateIR('v-radius-absent', ir)).toEqual({ ok: true });
    });

    it('accepts 0, integers and fractions, and values above the render clamp', () => {
        for (const value of [0, 6, 2.5, 400]) {
            clearCompileCache();
            expect(validateIR(`v-radius-${value}`, vertexWithRadius(value))).toEqual({ ok: true });
        }
    });

    it('rejects a negative, a non-finite and a non-number value, naming the field and the value read', () => {
        for (const [value, printed] of [[-1, '-1'], [NaN, 'NaN'], [Infinity, 'Infinity'], ['6', '"6"'], [null, 'null']] as const) {
            clearCompileCache();
            const r = validateIR(`v-radius-bad-${printed}`, vertexWithRadius(value));
            expect(r.ok, printed).toBe(false);
            if (!r.ok) {
                expect(r.error).toContain('shape.cornerRadius');
                expect(r.error).toContain(`read ${printed}`);
            }
        }
    });

    it('accepts the conditional forms as it does the border axes: no value guard on the branches (R-IRN-35)', () => {
        const rules = { rules: [{ when: { op: 'isKind', class: 'FinalState' }, then: 12 }], default: 4 };
        const whenElse = { when: { op: 'isKind', class: 'FinalState' }, then: 12, else: 4 };
        const emptyRules = { rules: [] };
        for (const [name, value] of [['rules', rules], ['when/else', whenElse], ['empty rules', emptyRules]] as const) {
            clearCompileCache();
            expect(validateIR(`v-radius-cond-${name}`, vertexWithRadius(value)), name).toEqual({ ok: true });
        }
        // The predicate is still checked, by the walk that already covers the border axes.
        clearCompileCache();
        const badOp = { rules: [{ when: { op: 'nope', class: 'FinalState' }, then: 12 }] };
        const r = validateIR('v-radius-cond-bad-op', vertexWithRadius(badOp));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error).toContain('unknown predicate operator "nope"');
    });

    it('a conditional radius is not held to the literal numeric guard on its branches', () => {
        clearCompileCache();
        // Same permissiveness as the border axes, whose branch values are never checked.
        expect(validateIR('v-radius-cond-nan-branch', vertexWithRadius({ rules: [], default: -3 })), 'negative default, read as absent by the render').toEqual({ ok: true });
    });

    it('applies to graphVertex too, not only to vertex', () => {
        clearCompileCache();
        const negative: unknown = -4;
        const gv: GraphVertexViewIR = {
            irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Package'],
            shape: { form: 'rect', cornerRadius: negative } as GraphVertexViewIR['shape'],
            containment: {},
        };
        const r = validateIR('gv-radius-negative', gv);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error).toContain('shape.cornerRadius');
    });
});

describe('validateIR: defaultSize numeric guard (P-2026-09-29-1230)', () => {
    /** Written through `unknown` for the same reason as the radius above. */
    const vertexWithDefaultSize = (defaultSize: unknown): VertexViewIR =>
        ({ ...defaultObjectViewIR(), defaultSize } as VertexViewIR);

    it('accepts a vertex with NO defaultSize key (unset: size derived from content)', () => {
        clearCompileCache();
        const ir = defaultObjectViewIR();
        expect('defaultSize' in ir).toBe(false);
        expect(validateIR('v-dsize-absent', ir)).toEqual({ ok: true });
    });

    it('accepts both axes set, one axis set, and an empty object', () => {
        for (const [name, value] of [
            ['both', { width: 120, height: 60 }],
            ['width only', { width: 120 }],
            ['height only', { height: 60 }],
            ['fractional', { width: 120.5 }],
            ['empty', {}],
        ] as const) {
            clearCompileCache();
            expect(validateIR(`v-dsize-${name}`, vertexWithDefaultSize(value)), name).toEqual({ ok: true });
        }
    });

    it('does not clamp: a value below the render floor is valid (the floor depends on the form)', () => {
        clearCompileCache();
        expect(validateIR('v-dsize-tiny', vertexWithDefaultSize({ width: 3, height: 2 }))).toEqual({ ok: true });
    });

    it('rejects zero, a negative, a non-finite and a non-number axis, naming the axis and the value read', () => {
        for (const [axis, value, printed] of [
            ['width', 0, '0'], ['height', -5, '-5'], ['width', NaN, 'NaN'],
            ['height', Infinity, 'Infinity'], ['width', '120', '"120"'], ['height', null, 'null'],
        ] as const) {
            clearCompileCache();
            const r = validateIR(`v-dsize-bad-${axis}-${printed}`, vertexWithDefaultSize({ [axis]: value }));
            expect(r.ok, `${axis} ${printed}`).toBe(false);
            if (!r.ok) {
                expect(r.error).toContain(`defaultSize.${axis}`);
                expect(r.error).toContain(`read ${printed}`);
            }
        }
    });

    it('rejects a defaultSize that is not an object', () => {
        for (const [value, printed] of [[120, '120'], ['120x60', '"120x60"'], [null, 'null'], [[120, 60], '[120,60]']] as const) {
            clearCompileCache();
            const r = validateIR(`v-dsize-shape-${printed}`, vertexWithDefaultSize(value));
            expect(r.ok, printed).toBe(false);
            if (!r.ok) {
                expect(r.error).toContain('defaultSize must be an object');
                expect(r.error).toContain(`read ${printed}`);
            }
        }
    });
});


describe('validateIR: label position and anchor vocabulary (P-2026-09-29-1245)', () => {
    /** Written through `unknown`: the values under test sit outside the declared union. */
    const vertexWithLabels = (labels: unknown[]): VertexViewIR => ({
        ...defaultObjectViewIR(),
        shape: { form: 'rect', labels } as unknown as VertexViewIR['shape'],
    });
    const lit = (text: string) => ({ from: 'literal', text });

    it('the vocabularies are exactly the four inside positions plus outside and header (R-GV-5), and the four compass anchors', () => {
        expect(Object.keys(VALID_LABEL_POSITIONS).sort()).toEqual(['bottom', 'center', 'header', 'inside', 'outside', 'top']);
        expect(Object.keys(LABEL_ANCHORS).sort()).toEqual(['e', 'n', 's', 'w']);
    });

    it('still accepts each of the four inside positions, with no anchor', () => {
        for (const position of ['top', 'center', 'inside', 'bottom']) {
            clearCompileCache();
            expect(validateIR(`v-lpos-${position}`, vertexWithLabels([{ position, source: lit('x') }])), position).toEqual({ ok: true });
        }
    });

    it('accepts outside with no anchor (below) and with each of n, e, s, w', () => {
        clearCompileCache();
        expect(validateIR('v-lpos-outside', vertexWithLabels([{ position: 'outside', source: lit('x') }]))).toEqual({ ok: true });
        for (const anchor of ['n', 'e', 's', 'w']) {
            clearCompileCache();
            expect(validateIR(`v-lpos-outside-${anchor}`, vertexWithLabels([{ position: 'outside', anchor, source: lit('x') }])), anchor)
                .toEqual({ ok: true });
        }
    });

    it('rejects a position outside the vocabulary, naming the label index and the value read', () => {
        for (const [position, printed] of [['left', '"left"'], ['outside-top', '"outside-top"'], ['', '""'], [undefined, 'undefined']] as const) {
            clearCompileCache();
            const r = validateIR(`v-lpos-bad-${printed}`, vertexWithLabels([{ position: 'top', source: lit('a') }, { position, source: lit('b') }]));
            expect(r.ok, printed).toBe(false);
            if (!r.ok) {
                expect(r.error).toContain('shape.labels[1].position');
                expect(r.error).toContain(`read ${printed}`);
            }
        }
    });

    it('rejects an anchor outside the vocabulary, on an outside label and on an inside one', () => {
        for (const [position, anchor, printed] of [
            ['outside', 'nw', '"nw"'], ['outside', 'north', '"north"'], ['outside', '', '""'],
            ['outside', null, 'null'], ['outside', 1, '1'], ['top', 'x', '"x"'],
        ] as const) {
            clearCompileCache();
            const r = validateIR(`v-lanchor-bad-${position}-${printed}`, vertexWithLabels([{ position, anchor, source: lit('a') }]));
            expect(r.ok, `${position} ${printed}`).toBe(false);
            if (!r.ok) {
                expect(r.error).toContain('shape.labels[0].anchor');
                expect(r.error).toContain(`read ${printed}`);
            }
        }
    });

    it('applies to a graphVertex as well', () => {
        clearCompileCache();
        const gv = {
            irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Pkg'],
            shape: { form: 'rect', labels: [{ position: 'aside', source: lit('p') }] },
        } as unknown as GraphVertexViewIR;
        const r = validateIR('gv-lpos-bad', gv);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error).toContain('shape.labels[0].position');
        clearCompileCache();
        const ok = { ...gv, shape: { form: 'rect', labels: [{ position: 'outside', anchor: 'e', source: lit('p') }] } } as unknown as GraphVertexViewIR;
        expect(validateIR('gv-lpos-ok', ok)).toEqual({ ok: true });
    });
});

/**
 * FormSpec (Slice 1a, 2026-08-26).
 *
 * The whole point of these cases is that validateIR needed NO change to accept `form`:
 * the validator is permissive towards keys it does not know, and the compile-as-validator
 * ignores what it does not read. What it is NOT permissive about is a string `op`
 * anywhere in the ir, because findUnknownPredicateOp walks the whole tree generically —
 * hence the last case, which is the trap FormSpec's doc-comment warns against.
 */
describe('validateIR — form (additive optional field)', () => {
    const withForm = (form: unknown): VertexViewIR => ({
        irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['State'],
        shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'intrinsic', prop: 'name' } }] },
        fieldCompartments: [{
            id: 'attributes', title: 'Identity',
            source: { from: 'attributes' },
            rowFormat: { segments: [{ kind: 'name' }, { kind: 'literal', text: ' = ' }, { kind: 'value' }] },
        }],
        form: form as VertexViewIR['form'],
    });

    it('accepts a view with every FormSpec field populated, and a compartment title', () => {
        clearCompileCache();
        const r = validateIR('v-form-full', withForm({
            theme: 'plain',
            labelPlacement: 'above',
            widgets: { entryAction: 'textarea', timeout: 'number', kind: 'select' },
            features: { outgoing: 'list', substates: 'inline', tags: 'hidden' },
            basic: ['name', 'kind', 'outgoing'],
        }));
        expect(r).toEqual({ ok: true });
    });

    it('accepts a view with no form at all (every saved view today)', () => {
        clearCompileCache();
        const noForm: VertexViewIR = {
            irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['State'], shape: { form: 'rect' },
        };
        expect(validateIR('v-no-form', noForm)).toEqual({ ok: true });
    });

    it('accepts `order`, `labels`, `hidden` and a `hosts.manager` override (R-VP-8, R-VP-12)', () => {
        clearCompileCache();
        const r = validateIR('v-form-hosts', withForm({
            widgets: { entryAction: 'textarea' },
            order: ['kind', 'name'],
            labels: { entryAction: 'On entry' },
            hidden: ['timeout'],
            hosts: { manager: { widgets: { kind: 'text' }, hidden: ['tags'], order: ['name'] } },
        }));
        expect(r).toEqual({ ok: true });
    });

    it('rejects a string `op` nested inside `hosts.manager.widgets`, same scan, same depth rule', () => {
        clearCompileCache();
        const r = validateIR('v-form-hosts-op', withForm({ hosts: { manager: { widgets: { op: 'text' } } } }));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error).toContain('unknown predicate operator');
    });

    it('rejects a form carrying a string `op`, which the predicate scan reads as an operator', () => {
        clearCompileCache();
        const r = validateIR('v-form-op', withForm({ theme: 'plain', widgets: { op: 'text' }, filter: { op: 'contains' } }));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error).toContain('unknown predicate operator');
    });
});

describe('compileView — form passthrough', () => {
    const view = (theme: string): VertexViewIR => ({
        irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['State'],
        shape: { form: 'rect' },
        form: { theme } as VertexViewIR['form'],
    });

    it('returns the authored FormSpec verbatim on formSpec, and null when absent', () => {
        clearCompileCache();
        const withIt = compileView('v-form-pass', view('card'));
        expect(withIt.formSpec).toEqual({ theme: 'card' });
        // `form` on CompiledView is the compiled SHAPE form and must be untouched by this.
        expect(typeof withIt.form).toBe('function');

        clearCompileCache();
        const without = compileView('v-form-none', {
            irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['State'], shape: { form: 'rect' },
        });
        expect(without.formSpec).toBeNull();
    });

    it('does not add the form to the dependency set or to the cross paths', () => {
        clearCompileCache();
        const c = compileView('v-form-deps', view('plain'));
        expect(c.dependencySet).toEqual([]);
        expect(c.crossPaths).toEqual([]);
        expect(c.channels).toBeUndefined();
    });

    it('changes irHash, so a form edit cannot return a stale compile from the cache', () => {
        const a = irHash(view('plain'));
        const b = irHash(view('card'));
        expect(a).not.toBe(b);

        // And the cache keyed on it hands back the new value for the same view id.
        clearCompileCache();
        expect(compileView('v-form-cache', view('plain')).formSpec).toEqual({ theme: 'plain' });
        expect(compileView('v-form-cache', view('card')).formSpec).toEqual({ theme: 'card' });
    });
});

// ---------------------------------------------------------------------------
// Slice C2 (P-2026-09-30-0150, R-VP-20): the five keys, accepted when well typed, refused otherwise
// ---------------------------------------------------------------------------

describe('validateIR — C2 keys (R-VP-20)', () => {
    const vertex = (over: Partial<VertexViewIR>): VertexViewIR => ({
        irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['State'], shape: { form: 'rounded' }, ...over,
    } as VertexViewIR);
    const labelled = (style: unknown): VertexViewIR => vertex({
        shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'literal', text: 'State' }, style: style as never }] },
    });
    const compartment = (source: unknown, segments: unknown[] = [{ kind: 'name' }], style?: unknown): VertexViewIR => vertex({
        fieldCompartments: [{ id: 'a', source: source as never, rowFormat: { segments: segments as never, ...(style !== undefined ? { style: style as never } : {}) } }],
    });
    const edge = (labels: unknown): EdgeViewIR => ({
        irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Arc'], edge: { source: '$src.value', target: '$tgt.value', labels: labels as never },
    });
    const row = (style: unknown): RowViewIR => ({ irVersion: 'ir-1.0', kind: 'row', metaclasses: ['A'], template: [{ from: 'intrinsic', prop: 'name' }], style: style as never });
    const ok = (id: string, ir: unknown) => { clearCompileCache(); expect(validateIR(id, ir as never), id).toEqual({ ok: true }); };
    const refused = (id: string, ir: unknown, match: RegExp) => {
        clearCompileCache();
        const r = validateIR(id, ir as never);
        expect(r.ok, id).toBe(false);
        if (!r.ok) expect(r.error, id).toMatch(match);
    };

    it('accepts letterSpacing and textTransform on every TextStyle surface', () => {
        const style = { letterSpacing: 0.08, textTransform: 'uppercase' };
        ok('c2v-label', labelled(style));
        ok('c2v-shape-text', vertex({ shape: { form: 'rounded', text: { letterSpacing: -0.02, textTransform: 'none' } } }));
        ok('c2v-rowformat', compartment({ from: 'attributes' }, [{ kind: 'name' }], { letterSpacing: 0, textTransform: 'lowercase' }));
        ok('c2v-row', row(style));
        ok('c2v-edge-style', edge({ center: { from: 'literal', text: 'x' }, style }));
    });

    it('refuses a letterSpacing that is not a finite number, wherever the TextStyle is', () => {
        for (const bad of ['0.08', null, true, Infinity, { when: { op: 'literal', value: true }, then: 0.1 }]) {
            refused(`c2v-ls-label-${String(bad)}`, labelled({ letterSpacing: bad }), /shape\.labels\[0\]\.style\.letterSpacing/);
            refused(`c2v-ls-row-${String(bad)}`, row({ letterSpacing: bad }), /style\.letterSpacing/);
            refused(`c2v-ls-edge-${String(bad)}`, edge({ center: { from: 'literal', text: 'x' }, style: { letterSpacing: bad } }), /edge\.labels\.style\.letterSpacing/);
        }
        refused('c2v-ls-text', vertex({ shape: { form: 'rounded', text: { letterSpacing: '1em' as never } } }), /shape\.text\.letterSpacing/);
        refused('c2v-ls-rowformat', compartment({ from: 'attributes' }, [{ kind: 'name' }], { letterSpacing: 'x' }), /fieldCompartments\[0\]\.rowFormat\.style\.letterSpacing/);
    });

    it('refuses a textTransform outside uppercase | lowercase | none', () => {
        for (const bad of ['capitalize', 'UPPERCASE', '', 1]) {
            refused(`c2v-tt-${String(bad)}`, labelled({ textTransform: bad }), /textTransform must be one of uppercase \| lowercase \| none/);
        }
        refused('c2v-tt-segment', compartment({ from: 'attributes' }, [{ kind: 'literal', text: 'a', style: { textTransform: 'small-caps' } }]), /segments\[0\]\.style\.textTransform/);
    });

    it('accepts exclude on the attributes source, an array of feature names (empty included)', () => {
        ok('c2v-ex', compartment({ from: 'attributes', exclude: ['name'] }));
        ok('c2v-ex-two', compartment({ from: 'attributes', exclude: ['name', 'id'] }));
        ok('c2v-ex-empty', compartment({ from: 'attributes', exclude: [] }));
    });

    it('refuses an exclude that is not an array of strings, or on another source', () => {
        for (const bad of ['name', [1], [null], { name: true }, [['name']]]) {
            refused(`c2v-ex-${JSON.stringify(bad)}`, compartment({ from: 'attributes', exclude: bad }), /fieldCompartments\[0\]\.source\.exclude must be an array of feature names/);
        }
        refused('c2v-ex-refs', compartment({ from: 'references', exclude: ['next'] }), /exclude applies to the attributes source only/);
        refused('c2v-ex-children', compartment({ from: 'children', exclude: ['x'] }), /exclude applies to the attributes source only/);
    });

    it('accepts a style on a literal segment, and refuses one that is not a TextStyle object', () => {
        ok('c2v-seg', compartment({ from: 'attributes' }, [{ kind: 'literal', text: 'attr ', style: { color: 'var(--color-inode-quiet)', fontSize: 10 } }, { kind: 'name' }]));
        for (const bad of ['grey', 3, [], null]) {
            refused(`c2v-seg-${JSON.stringify(bad)}`, compartment({ from: 'attributes' }, [{ kind: 'literal', text: 'a', style: bad }]), /fieldCompartments\[0\]\.rowFormat\.segments\[0\]\.style must be a TextStyle object/);
        }
    });

    it('accepts a label template of TextSources, and refuses a template that is not one', () => {
        ok('c2v-tpl', edge({ template: [{ from: 'literal', text: 'weight = ' }, { from: 'path', expr: '$weight.value' }] }));
        ok('c2v-tpl-center', edge({ center: { from: 'literal', text: 'x' }, template: [{ from: 'intrinsic', prop: 'name' }] }));
        for (const bad of [{}, 'weight', [], [42], [{ from: 'bogus' }], [{ text: 'x' }]]) {
            refused(`c2v-tpl-${JSON.stringify(bad)}`, edge({ template: bad }), /edge\.labels\.template must be a non-empty array of text sources/);
        }
        // A forbidden PathExpr inside a segment is refused by the compile-as-validator.
        refused('c2v-tpl-path', edge({ template: [{ from: 'path', expr: '$a?.b' }] }), /./);
    });

    it('accepts a label style (the halo label), empty included, and refuses one that is not an object', () => {
        ok('c2v-lstyle', edge({ center: { from: 'literal', text: 'x' }, style: { fontSize: 12, fontWeight: 'medium', color: 'var(--color-inode-quiet)' } }));
        ok('c2v-lstyle-empty', edge({ center: { from: 'literal', text: 'x' }, style: {} }));
        for (const bad of ['halo', true, [], null]) {
            refused(`c2v-lstyle-${JSON.stringify(bad)}`, edge({ center: { from: 'literal', text: 'x' }, style: bad }), /edge\.labels\.style must be a TextStyle object/);
        }
    });

    it('an IR without the keys validates exactly as before', () => {
        ok('c2v-default-object', defaultObjectViewIR());
        ok('c2v-default-edge', defaultEdgeViewIR());
        ok('c2v-label-no-axes', labelled({ fontSize: 10, fontWeight: 'semibold' }));
    });
});

describe('validateIR — edge.terminations closed vocabulary (R-VP-24, P-2026-09-30-1521)', () => {
    /** Written through `unknown`, as routing: the values this rule catches come from outside the type. */
    const ended = (terminations: unknown): EdgeViewIR => ({
        ...defaultEdgeViewIR(),
        metaclasses: ['InhibitorArc'],
        edge: { terminations } as EdgeViewIR['edge'],
    });

    it('the vocabulary is the union: the six ends of before, hollowCircle, the seven of slice E, and hollowTriangleBar (R-DCN-44)', () => {
        expect(Object.keys(VALID_TERMINATIONS)).toEqual(['none', 'openArrow', 'closedArrow', 'hollowTriangle', 'filledDiamond', 'hollowDiamond', 'hollowCircle',
            'filledCircle', 'bar', 'cross', 'erZeroOrOne', 'erExactlyOne', 'erZeroOrMany', 'erOneOrMany', 'hollowTriangleBar']);
    });

    it('accepts hollowCircle at either end, and every other end of the vocabulary', () => {
        for (const t of Object.keys(VALID_TERMINATIONS)) {
            clearCompileCache();
            expect(validateIR(`e-end-${t}-target`, ended({ sourceEnd: 'none', targetEnd: t })), t).toEqual({ ok: true });
            expect(validateIR(`e-end-${t}-source`, ended({ sourceEnd: t })), t).toEqual({ ok: true });
        }
    });

    it('accepts no terminations key, and an object missing either end (the compile\'s defaults)', () => {
        clearCompileCache();
        expect('terminations' in defaultEdgeViewIR().edge).toBe(false);
        expect(validateIR('e-end-absent', defaultEdgeViewIR())).toEqual({ ok: true });
        expect(validateIR('e-end-empty', ended({}))).toEqual({ ok: true });
    });

    it('rejects an end outside the vocabulary, naming the end and the value read', () => {
        for (const [end, value] of [['targetEnd', 'hollowcircle'], ['sourceEnd', 'circle'], ['targetEnd', ''], ['targetEnd', 0], ['sourceEnd', null]] as const) {
            clearCompileCache();
            const r = validateIR(`e-end-bad-${end}-${String(value)}`, ended({ [end]: value }));
            expect(r.ok, `${end} ${String(value)}`).toBe(false);
            if (!r.ok) {
                expect(r.error).toContain(`edge.terminations.${end}`);
                expect(r.error).toContain(JSON.stringify(value));
            }
        }
    });

    it('hollowTriangleBar (R-DCN-44): accepted at the static class end, plain or conditional; its near spellings refused', () => {
        clearCompileCache();
        expect(validateIR('e-end-tbar-plain', ended({ sourceEnd: 'hollowTriangleBar', targetEnd: 'none' }))).toEqual({ ok: true });
        clearCompileCache();
        expect(validateIR('e-end-tbar-cond', ended({ sourceEnd: { when: { op: 'exists', path: '$name.value' }, then: 'hollowTriangleBar', else: 'hollowTriangle' } }))).toEqual({ ok: true });
        for (const value of ['hollowtrianglebar', 'hollowTriangle-bar', 'triangleBar']) {
            clearCompileCache();
            const r = validateIR(`e-end-tbar-bad-${value}`, ended({ sourceEnd: value }));
            expect(r.ok, value).toBe(false);
        }
    });
});

describe('validateIR: R-GV keys of a graphVertex (spec addendum 2026-10-10 §2)', () => {
    const gv = (containment: any, extra: any = {}): GraphVertexViewIR => ({
        irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Lane'], shape: { form: 'rect' }, containment, ...extra,
    } as GraphVertexViewIR);
    const check = (id: string, ir: GraphVertexViewIR | VertexViewIR) => { clearCompileCache(); return validateIR(id, ir); };
    const errorOf = (id: string, ir: GraphVertexViewIR | VertexViewIR) => { const r = check(id, ir); return r.ok ? null : r.error; };

    it('accepts a declared channel, single- or multi-hop, and refuses the four malformed ones', () => {
        expect(check('c_ok1', gv({ children: '$flowNodeRefs.values' }))).toEqual({ ok: true });
        expect(check('c_ok2', gv({ children: '$processRef.value.$laneSets.values[0].$lanes.values' }))).toEqual({ ok: true });
        expect(errorOf('c_e1', gv({ children: '' }))).toContain('containment.children must be a non-empty PathExpr');
        expect(errorOf('c_e2', gv({ children: 4 }))).toContain('containment.children must be a non-empty PathExpr');
        expect(errorOf('c_e3', gv({ children: CONTAINER_ENDPOINT }))).toContain('edge endpoint only (R-B13)');
        expect(errorOf('c_e4', gv({ children: '$a.value?.$b' }))).toContain('forbidden construct');
        expect(errorOf('c_e5', gv({ children: '$processRef.value.$laneSets.values.$lanes.values' }))).toContain('hop 2 ($laneSets) reads .values');
    });
    it('checks the layout vocabulary, the axis on partitions only, the header and the padding', () => {
        expect(check('l_ok1', gv({ layout: { mode: 'partitions', axis: 'horizontal', header: { side: 'n', size: 24 }, padding: 0 } }))).toEqual({ ok: true });
        expect(check('l_ok2', gv({ layout: { mode: 'free', header: { side: 'w', size: 30 } } }))).toEqual({ ok: true });
        expect(errorOf('l_e1', gv({ layout: 'partitions' }))).toContain('containment.layout must be an object');
        expect(errorOf('l_e2', gv({ layout: { mode: 'grid' } }))).toContain('containment.layout.mode must be one of free | partitions');
        expect(errorOf('l_e3', gv({ layout: { mode: 'free', axis: 'vertical' } }))).toContain('axis applies to partitions only');
        expect(errorOf('l_e4', gv({ layout: { mode: 'partitions', axis: 'diagonal' } }))).toContain('containment.layout.axis must be one of');
        expect(errorOf('l_e5', gv({ layout: { mode: 'free', header: { side: 'e', size: 30 } } }))).toContain('containment.layout.header must be');
        expect(errorOf('l_e6', gv({ layout: { mode: 'free', header: { side: 'w', size: 0 } } }))).toContain('containment.layout.header must be');
        expect(errorOf('l_e7', gv({ layout: { mode: 'free', header: { side: 'w', size: Number.NaN } } }))).toContain('containment.layout.header must be');
        expect(errorOf('l_e8', gv({ layout: { mode: 'free', padding: -2 } }))).toContain('containment.layout.padding must be a finite number >= 0');
    });
    it('checks frame on free only and separator on partitions only, each in its vocabulary (S2b)', () => {
        expect(check('f_ok1', gv({ layout: { mode: 'free', frame: 'self', padding: 16, header: { side: 'n', size: 28 } } }))).toEqual({ ok: true });
        expect(check('f_ok2', gv({ layout: { mode: 'free', frame: 'hull' } }))).toEqual({ ok: true });
        expect(check('f_ok3', gv({ layout: { mode: 'partitions', separator: 'dashed' } }))).toEqual({ ok: true });
        expect(check('f_ok4', gv({ layout: { mode: 'partitions', separator: 'solid' } }))).toEqual({ ok: true });
        expect(errorOf('f_e1', gv({ layout: { mode: 'partitions', frame: 'self' } }))).toContain('containment.layout.frame applies to free only');
        expect(errorOf('f_e2', gv({ layout: { mode: 'free', frame: 'box' } }))).toContain('containment.layout.frame must be one of hull | self');
        expect(errorOf('f_e3', gv({ layout: { mode: 'free', separator: 'dashed' } }))).toContain('containment.layout.separator applies to partitions only');
        expect(errorOf('f_e4', gv({ layout: { mode: 'partitions', separator: 'dotted' } }))).toContain('containment.layout.separator must be one of solid | dashed');
    });
    it('checks content on vertical partitions only, in its vocabulary (R-GV-19)', () => {
        expect(check('c_ok1', gv({ layout: { mode: 'partitions', content: 'above' } }))).toEqual({ ok: true });
        expect(check('c_ok2', gv({ layout: { mode: 'partitions', axis: 'vertical', separator: 'dashed', content: 'above' } }))).toEqual({ ok: true });
        expect(errorOf('c_e1', gv({ layout: { mode: 'free', content: 'above' } }))).toContain('containment.layout.content applies to partitions only');
        expect(errorOf('c_e2', gv({ layout: { mode: 'partitions', axis: 'horizontal', content: 'above' } }))).toContain("containment.layout.content 'above' needs a vertical stack");
        expect(errorOf('c_e3', gv({ layout: { mode: 'partitions', content: 'below' } }))).toContain('containment.layout.content must be one of above');
    });
    it('checks the membership vocabulary, the channel a reference needs, and create', () => {
        expect(check('m_ok1', gv({ children: '$flowNodeRefs.values', membership: { mode: 'reference', create: { ownerKind: 'Process', feature: 'flowElements' } } }))).toEqual({ ok: true });
        expect(check('m_ok2', gv({ membership: { mode: 'reparent' } }))).toEqual({ ok: true });
        expect(check('m_ok3', gv({ membership: { mode: 'forbid' } }))).toEqual({ ok: true });
        expect(errorOf('m_e1', gv({ membership: 'forbid' }))).toContain('containment.membership must be an object');
        expect(errorOf('m_e2', gv({ membership: { mode: 'move' } }))).toContain('containment.membership.mode must be one of none | forbid | reference | reparent');
        expect(errorOf('m_e3', gv({ membership: { mode: 'reference' } }))).toContain("'reference' edits the channel's list: declare containment.children");
        expect(errorOf('m_e4', gv({ membership: { mode: 'reparent', create: { ownerKind: 'P', feature: 'f' } } }))).toContain('create applies to the reference mode only');
        expect(errorOf('m_e5', gv({ children: '$r.values', membership: { mode: 'reference', create: { ownerKind: '', feature: 'f' } } }))).toContain('containment.membership.create must be');
        expect(errorOf('m_e6', gv({ children: '$r.values', membership: { mode: 'reference', create: { ownerKind: 'P', feature: '1f' } } }))).toContain('containment.membership.create must be');
    });
    it('checks edges and resizable, and leaves the vertex kind without a resizable rule', () => {
        expect(check('x_ok', gv({ edges: 'hide' }, { resizable: true }))).toEqual({ ok: true });
        expect(errorOf('x_e1', gv({ edges: 'none' }))).toContain('containment.edges must be one of show | hide');
        expect(errorOf('x_e2', gv({}, { resizable: 'yes' }))).toContain('resizable must be a boolean');
        const vertex = { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['X'], shape: { form: 'rect' }, resizable: 'yes' } as unknown as VertexViewIR;
        expect(check('x_v', vertex)).toEqual({ ok: true });
    });
    it('accepts a header label only on a graphVertex with a band, and its orientation only on it', () => {
        const lbl = (extra: any) => [{ position: 'header', source: { from: 'literal', text: 'L' }, ...extra }];
        const banded = (labels: any[]) => gv({ layout: { mode: 'free', header: { side: 'w', size: 30 } } }, { shape: { form: 'rect', labels } });
        expect(check('h_ok', banded(lbl({ orientation: 'vertical' })))).toEqual({ ok: true });
        expect(errorOf('h_e1', gv({}, { shape: { form: 'rect', labels: lbl({}) } }))).toContain("position 'header' needs a graphVertex with containment.layout.header");
        const vertex = { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['X'], shape: { form: 'rect', labels: lbl({}) } } as unknown as VertexViewIR;
        expect(errorOf('h_e2', vertex)).toContain("position 'header' needs a graphVertex");
        expect(errorOf('h_e3', banded([{ position: 'top', orientation: 'vertical', source: { from: 'literal', text: 'L' } }]))).toContain('orientation applies to a header label only');
        expect(errorOf('h_e4', banded(lbl({ orientation: 'sideways' })))).toContain('orientation must be one of horizontal | vertical');
    });
    it('warns, without refusing, on a children compartment over the default channel (D-c, R-GV-3)', () => {
        const rows = [{ id: 'kids', source: { from: 'children' }, rowFormat: { segments: [] } }];
        const r = check('w_1', gv({}, { fieldCompartments: rows }));
        expect(r.ok).toBe(true);
        expect(r.ok && r.warnings).toEqual([expect.stringContaining('the rows win')]);
        expect(check('w_2', gv({ children: '$flowNodeRefs.values' }, { fieldCompartments: rows }))).toEqual({ ok: true });
        expect(check('w_3', gv({}, { fieldCompartments: [{ id: 'a', source: { from: 'attributes' }, rowFormat: { segments: [] } }] }))).toEqual({ ok: true });
        const vertex = { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['X'], shape: { form: 'rect' }, fieldCompartments: rows } as unknown as VertexViewIR;
        expect(check('w_4', vertex)).toEqual({ ok: true });
    });
});
