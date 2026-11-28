/**
 * Unit tests for the IR interpreter core (spec v1.2):
 * - PathExpr compile + forbidden constructs
 * - Predicate / Conditional semantics on the draw ReadCtx
 * - dependency set extraction
 * - resolution ordering: priority > specificity (exact > inherited > wildcard) > declaration order
 * - default views (Fase 2a)
 *
 * All fixtures are plain D-layer shapes (idlookup records); no store, no React.
 */
import { describe, it, expect } from 'vitest';
import { compileView, compileEdgeView, compileRowView, clearCompileCache, irHash, resolveLabelAnchor, resolveTextStyle } from '../irCompile';
import { getIREdgeAnchorOverride, hydrateIREdgeAnchorOverrides, irEdgeLayoutFromOverride, setIREdgeAnchorOverride } from '../irEdgeInteraction';
import { getCollapsedSet, hydrateCollapsed } from '../irCollapseState';
import { makeDrawReadCtx, classAncestryNames, navigateRefHop } from '../irReadCtx';
import { getIRIndex, pinAccepts, resolveIRView, resolveRowView } from '../irResolveCore';
import { defaultEdgeViewIR, defaultObjectViewIR, defaultRowViewIR, isMigratedDefaultView, IR_DEFAULT_OBJECT_VIEW_ID, structuralHash, withMigratedHash } from '../irDefaults';
import {
    buildContainmentModel,
    computeHidden,
    computeRowHiddenChildren,
    computeViewHidden,
    containmentChildren,
    decorateEdges,
    decorateNodes,
    liftEndpoint,
    resolveChildrenChannel,
    resolveVisualParents,
    rowRenderedChildren,
} from '../irContainment';
import { assignGeometricHandles, decorateReferenceEdges, synthesizeObjectAsEdges } from '../irEdgeViews';
import { applyIRPaletteFilter, deriveDroppableChildMetaclasses, deriveIRInteraction, matchConnectRules } from '../irInteraction';
import type { AnyViewIR, EdgeViewIR, GraphVertexViewIR, RowViewIR, VertexViewIR } from '../irTypes';
import { applyPresetToShape, NOTATION_CATALOG } from '../notationCatalog';
import { validateIR } from '../irValidate';
import { CONTAINER_ENDPOINT } from '../irTypes';
import { resolveCompiledCornerRadius, resolveCornerRadius } from '../shapeRegistry';

/** Build a minimal D-layer world: metamodel classes + objects with slots. */
function world() {
    const idlookup: Record<string, any> = {
        // M2
        C_Named: { id: 'C_Named', name: 'Named', extends: [] },
        C_State: { id: 'C_State', name: 'State', extends: ['C_Named'] },
        C_Final: { id: 'C_Final', name: 'FinalState', extends: ['C_State'] },
        A_name: { id: 'A_name', name: 'name' },
        A_isInitial: { id: 'A_isInitial', name: 'isInitial' },
        A_tags: { id: 'A_tags', name: 'tags' },
        // M1: s1 (State, isInitial=true), s2 (FinalState, isInitial=false), s3 (State, no slots)
        s1: { id: 's1', name: 'obj_s1', instanceof: 'C_State', features: ['v1n', 'v1i', 'v1t'] },
        v1n: { id: 'v1n', instanceof: 'A_name', values: ['idle'] },
        v1i: { id: 'v1i', instanceof: 'A_isInitial', values: [true] },
        v1t: { id: 'v1t', instanceof: 'A_tags', values: ['a', 'b'] },
        s2: { id: 's2', name: 'obj_s2', instanceof: 'C_Final', features: ['v2n', 'v2i'] },
        v2n: { id: 'v2n', instanceof: 'A_name', values: ['done'] },
        v2i: { id: 'v2i', instanceof: 'A_isInitial', values: [false] },
        s3: { id: 's3', name: 'obj_s3', instanceof: 'C_State', features: [] },
    };
    return { idlookup, ctx: makeDrawReadCtx(idlookup) };
}

function vertexIR(over: Partial<VertexViewIR>): VertexViewIR {
    return {
        irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['State'],
        shape: { form: 'rect' }, ...over,
    } as VertexViewIR;
}

describe('irReadCtx (draw backend)', () => {
    it('reads single values, multi values, name and metaclass', () => {
        const { ctx } = world();
        expect(ctx.getValue('s1', 'name')).toBe('idle');
        expect(ctx.getValues('s1', 'tags')).toEqual(['a', 'b']);
        expect(ctx.getValue('s1', 'missing')).toBeUndefined();
        expect(ctx.getName('s1')).toBe('idle');   // identity slot wins over D-layer name
        expect(ctx.getName('s3')).toBe('obj_s3'); // no name slot → D-layer name
        expect(ctx.getMetaclassName('s2')).toBe('FinalState');
    });
    it('isKindOf walks the extends chain transitively', () => {
        const { ctx } = world();
        expect(ctx.isKindOf('s2', 'FinalState')).toBe(true);
        expect(ctx.isKindOf('s2', 'State')).toBe(true);
        expect(ctx.isKindOf('s2', 'Named')).toBe(true);
        expect(ctx.isKindOf('s1', 'FinalState')).toBe(false);
    });
    it('classAncestryNames is cycle-safe', () => {
        const idlookup: Record<string, any> = {
            A: { id: 'A', name: 'A', extends: ['B'] },
            B: { id: 'B', name: 'B', extends: ['A'] },
        };
        expect(classAncestryNames(idlookup, 'A')).toEqual(['A', 'B']);
    });
});

describe('irCompile', () => {
    it('compiles labels from paths, literals and intrinsics', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('v_lab', vertexIR({
            shape: {
                form: 'rect',
                labels: [
                    { position: 'center', source: { from: 'path', expr: '$name.value' } },
                    { position: 'bottom', source: { from: 'literal', text: 'fixed' } },
                    { position: 'top', source: { from: 'intrinsic', prop: 'qualifiedName' } },
                ],
            },
        }));
        expect(cv.labels[0].text(ctx, 's1')).toBe('idle');
        expect(cv.labels[1].text(ctx, 's1')).toBe('fixed');
        expect(cv.labels[2].text(ctx, 's1')).toBe('idle : State');
        expect(cv.dependencySet).toContain('name');
    });
    it('compiles the three border axes one by one, per instance (slice 2, D1)', () => {
        clearCompileCache();
        const { ctx } = world();
        // A scalar border: every accessor answers the authored value for every object,
        // which is what a view saved before slice 2 has to keep doing.
        const scalar = compileView('v_border_scalar', vertexIR({
            shape: { form: 'rect', border: { color: '#334155', width: 2, style: 'dashed' } },
        }));
        expect(scalar.borderColor!(ctx, 's1')).toBe('#334155');
        expect(scalar.borderWidth!(ctx, 's1')).toBe(2);
        expect(scalar.borderStyle!(ctx, 's1')).toBe('dashed');

        // One conditional axis: it resolves per instance, and the two axes the view does
        // not declare stay null, so the renderer keeps the CSS box for those alone.
        const perAxis = compileView('v_border_cond', vertexIR({
            shape: {
                form: 'rect',
                border: {
                    width: { rules: [{ when: { op: 'isKind', class: 'FinalState' }, then: 4 }], default: 1 },
                },
            },
        }));
        expect(perAxis.borderWidth!(ctx, 's2')).toBe(4);
        expect(perAxis.borderWidth!(ctx, 's1')).toBe(1);
        expect(perAxis.borderColor).toBeNull();
        expect(perAxis.borderStyle).toBeNull();
    });
    // Corner radius as a Conditional (R-IRN-35). The renderer (IRNodeContent) is not
    // importable in this bench, so what is executed is the chain it runs: compileView,
    // resolveCompiledCornerRadius on the read context, resolveCornerRadius on the form.
    describe('cornerRadius as a Conditional (R-IRN-35)', () => {
        const BOX = { w: 160, h: 64 };
        const DIAMOND_BOX = { w: 100, h: 60 };
        const radiusView = (id: string, shape: Partial<VertexViewIR['shape']>) => {
            clearCompileCache();
            return compileView(id, vertexIR({ shape: { form: 'rect', ...shape } }));
        };

        it('a literal 8 compiles to a resolved 8, painted on a box and on a diamond', () => {
            const { ctx } = world();
            const box = radiusView('v_cr_literal_rect', { cornerRadius: 8 });
            expect(box.cornerRadius).not.toBeNull();
            expect(box.cornerRadius!(ctx, 's1')).toBe(8);
            const r = resolveCompiledCornerRadius(box, ctx, 's1');
            expect(r).toBe(8);
            expect(resolveCornerRadius('rect', r, BOX)).toEqual({ kind: 'css', px: 8 });
            const diamond = radiusView('v_cr_literal_diamond', { form: 'diamond', cornerRadius: 8 });
            const rd = resolveCompiledCornerRadius(diamond, ctx, 's1');
            expect(rd).toBe(8);
            expect(resolveCornerRadius('diamond', rd, DIAMOND_BOX)).toEqual({ kind: 'path', r: 8, ...DIAMOND_BOX });
        });

        it('absent compiles to null and renders the base radius, never a written one', () => {
            const { ctx } = world();
            const cv = radiusView('v_cr_absent', {});
            expect(cv.cornerRadius).toBeNull();
            const r = resolveCompiledCornerRadius(cv, ctx, 's1');
            expect(r).toBeUndefined();
            for (const form of ['rect', 'rounded', 'diamond'] as const) {
                expect(resolveCornerRadius(form, r, BOX), form).toEqual({ kind: 'none' });
            }
        });

        it('one rule resolves per instance, and no matching branch leaves the base radius', () => {
            const { ctx } = world();
            const withDefault = radiusView('v_cr_rule_default', {
                cornerRadius: { rules: [{ when: { op: 'isKind', class: 'FinalState' }, then: 12 }], default: 4 },
            });
            expect(resolveCompiledCornerRadius(withDefault, ctx, 's2')).toBe(12);
            expect(resolveCompiledCornerRadius(withDefault, ctx, 's1')).toBe(4);
            // No default and no else: the fallback is NOT emitted, so an unmatched
            // instance keeps the form's own radius instead of a sharp corner.
            const noDefault = radiusView('v_cr_rule_nodefault', {
                cornerRadius: { rules: [{ when: { op: 'isKind', class: 'FinalState' }, then: 12 }] },
            });
            expect(resolveCompiledCornerRadius(noDefault, ctx, 's2')).toBe(12);
            expect(resolveCompiledCornerRadius(noDefault, ctx, 's1')).toBeUndefined();
            expect(resolveCornerRadius('rect', resolveCompiledCornerRadius(noDefault, ctx, 's1'), BOX)).toEqual({ kind: 'none' });
            const oneRule = radiusView('v_cr_when_else', {
                cornerRadius: { when: { op: 'isKind', class: 'FinalState' }, then: 12 },
            });
            expect(resolveCompiledCornerRadius(oneRule, ctx, 's2')).toBe(12);
            expect(resolveCompiledCornerRadius(oneRule, ctx, 's1')).toBeUndefined();
        });

        it('a conditional radius extends the dependency set with the predicate of its rules', () => {
            const cv = radiusView('v_cr_deps', {
                cornerRadius: { rules: [{ when: { op: 'eq', left: '$isInitial.value', right: { kind: 'boolean', value: true } }, then: 12 }], default: 4 },
            });
            expect(cv.dependencySet).toContain('isInitial');
        });

        it('0 is honoured, not treated as absent', () => {
            const { ctx } = world();
            const literal = radiusView('v_cr_zero', { cornerRadius: 0 });
            expect(literal.cornerRadius).not.toBeNull();
            expect(literal.cornerRadius!(ctx, 's1')).toBe(0);
            const r = resolveCompiledCornerRadius(literal, ctx, 's1');
            expect(r).toBe(0);
            expect(resolveCornerRadius('rect', r, BOX)).toEqual({ kind: 'css', px: 0 });
            const ruled = radiusView('v_cr_zero_rule', {
                cornerRadius: { rules: [{ when: { op: 'isKind', class: 'FinalState' }, then: 0 }], default: 8 },
            });
            expect(resolveCompiledCornerRadius(ruled, ctx, 's2')).toBe(0);
            expect(resolveCornerRadius('rounded', resolveCompiledCornerRadius(ruled, ctx, 's2'), BOX)).toEqual({ kind: 'css', px: 0 });
            expect(resolveCompiledCornerRadius(ruled, ctx, 's1')).toBe(8);
        });
    });
    it('rejects forbidden PathExpr constructs by skipping compile (throw)', () => {
        expect(() => compileView('v_bad', vertexIR({
            shape: { form: 'rect', labels: [{ position: 'top', source: { from: 'path', expr: '$a?.value' } }] },
        }))).toThrow();
        expect(() => compileView('v_bad2', vertexIR({
            shape: { form: 'rect', labels: [{ position: 'top', source: { from: 'path', expr: '$a.value ? 1 : 2' } }] },
        }))).toThrow();
    });
    it('evaluates predicates: eq / not / exists / empty / isKind', () => {
        clearCompileCache();
        const { ctx } = world();
        const eq = compileView('v_eq', vertexIR({
            predicate: { op: 'eq', left: '$isInitial.value', right: { kind: 'boolean', value: true } },
        }));
        expect(eq.predicate(ctx, 's1')).toBe(true);
        expect(eq.predicate(ctx, 's2')).toBe(false);

        const ex = compileView('v_ex', vertexIR({ predicate: { op: 'exists', path: '$name.value' } }));
        expect(ex.predicate(ctx, 's1')).toBe(true);
        expect(ex.predicate(ctx, 's3')).toBe(false);

        const em = compileView('v_em', vertexIR({ predicate: { op: 'empty', path: '$tags.values' } }));
        expect(em.predicate(ctx, 's3')).toBe(true);
        expect(em.predicate(ctx, 's1')).toBe(false);

        const ik = compileView('v_ik', vertexIR({ predicate: { op: 'isKind', class: 'FinalState' } }));
        expect(ik.predicate(ctx, 's2')).toBe(true);
        expect(ik.predicate(ctx, 's1')).toBe(false);
    });
    it('resolves Conditional single-rule and cascade forms', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('v_cond', vertexIR({
            shape: {
                form: {
                    rules: [
                        { when: { op: 'eq', left: '$isInitial.value', right: { kind: 'boolean', value: true } }, then: 'ellipse' },
                        { when: { op: 'isKind', class: 'FinalState' }, then: 'rounded' },
                    ],
                    default: 'rect',
                },
            },
        }));
        expect(cv.form(ctx, 's1')).toBe('ellipse');
        expect(cv.form(ctx, 's2')).toBe('rounded');
        expect(cv.form(ctx, 's3')).toBe('rect');
    });
    it('extracts the dependency set from predicates and labels', () => {
        clearCompileCache();
        const cv = compileView('v_deps', vertexIR({
            predicate: { op: 'eq', left: '$isInitial.value', right: { kind: 'boolean', value: true } },
            shape: { form: 'rect', labels: [{ position: 'top', source: { from: 'path', expr: '$name.value' } }] },
        }));
        expect(new Set(cv.dependencySet)).toEqual(new Set(['isInitial', 'name']));
    });
});

/**
 * Multi-hop cross-object navigation (spec v1.2 sez. 9). The render accessor and the
 * cross-dep concretization both navigate non-terminal hops through navigateRefHop /
 * ReadCtx.getRef with DRAW semantics (pointer id), so a reference hop resolves the
 * same on both backends. Under lproxy, `.value` on a reference yields a name/proxy
 * (not a pointer id): the discriminating tests below SIMULATE that backend by
 * overriding getValue on a draw ctx — the real lproxy backend imports the joiner and
 * cannot load in node unit tests (same reason the endpoint test "accepts proxy-object
 * endpoints" simulates it). A plain draw ctx would NOT catch the bug (draw already
 * navigates by id today), so these tests exercise the lproxy-like semantics.
 */
describe('IR multi-hop cross-object navigation (spec v1.2 sez. 9)', () => {
    /** tr1 (Transition) --src--> st1 (State){ name='Idle', isInitial=true }; --many--> [st1, st2]; --none--> []. */
    function crossWorld() {
        const idlookup: Record<string, any> = {
            C_State: { id: 'C_State', name: 'State', extends: [] },
            C_Trans: { id: 'C_Trans', name: 'Transition', extends: [] },
            A_name: { id: 'A_name', name: 'name' },
            A_isInitial: { id: 'A_isInitial', name: 'isInitial' },
            R_src: { id: 'R_src', name: 'src', className: 'DReference', composition: false },
            R_many: { id: 'R_many', name: 'many', className: 'DReference', composition: false },
            R_none: { id: 'R_none', name: 'none', className: 'DReference', composition: false },
            st1: { id: 'st1', name: 'S1', instanceof: 'C_State', features: ['vn', 'vi'] },
            vn: { id: 'vn', instanceof: 'A_name', values: ['Idle'] },
            vi: { id: 'vi', instanceof: 'A_isInitial', values: [true] },
            st2: { id: 'st2', name: 'S2', instanceof: 'C_State', features: [] },
            tr1: { id: 'tr1', name: 'go', instanceof: 'C_Trans', features: ['v_src', 'v_many', 'v_none'] },
            v_src: { id: 'v_src', instanceof: 'R_src', values: ['st1'] },
            v_many: { id: 'v_many', instanceof: 'R_many', values: ['st1', 'st2'] },
            v_none: { id: 'v_none', instanceof: 'R_none', values: [] },
        };
        return idlookup;
    }
    /** Draw ctx with getValue overridden to mimic lproxy: a reference slot's `.value`
     *  comes back as a proxy object (with .id), NOT the pointer string. getRef stays
     *  delegated to draw (exactly makeLproxyReadCtx's contract). */
    function lproxyLike(idlookup: Record<string, any>) {
        const base = makeDrawReadCtx(idlookup);
        return {
            ...base,
            getValue: (elementId: string, featureName: string) => {
                const v = base.getValue(elementId, featureName);
                return typeof v === 'string' && idlookup[v] ? { id: v, __mockProxy: true } : v;
            },
        };
    }

    it('navigateRefHop resolves a reference to the target pointer id (draw semantics)', () => {
        const idlookup = crossWorld();
        expect(navigateRefHop(idlookup, 'tr1', 'src', 'value')).toBe('st1');
        expect(navigateRefHop(idlookup, 'tr1', 'many', 0)).toBe('st1');
        expect(navigateRefHop(idlookup, 'tr1', 'many', 1)).toBe('st2');
        expect(navigateRefHop(idlookup, 'tr1', 'many', 'values')).toBeNull(); // whole-array intermediate hop dead-ends
        expect(navigateRefHop(idlookup, 'tr1', 'none', 'value')).toBeNull();  // empty reference
        expect(navigateRefHop(idlookup, 'tr1', 'missing', 'value')).toBeNull(); // absent feature
    });
    it('getRef returns the pointer id on both backends: draw AND lproxy-like (not the proxy .value)', () => {
        const idlookup = crossWorld();
        const draw = makeDrawReadCtx(idlookup);
        expect(draw.getRef('tr1', 'src', 'value')).toBe('st1');
        expect(draw.getRef('tr1', 'none', 'value')).toBeNull();
        const lp = lproxyLike(idlookup);
        expect(lp.getValue('tr1', 'src')).toEqual({ id: 'st1', __mockProxy: true }); // lproxy lies here...
        expect(lp.getRef('tr1', 'src', 'value')).toBe('st1');                         // ...but getRef gives the id
    });
    it('renders a multi-hop label on the lproxy-like backend (was empty before the fix)', () => {
        clearCompileCache();
        const ctx = lproxyLike(crossWorld());
        const cv = compileView('V_cross_lab', vertexIR({
            shape: { form: 'rect', labels: [{ position: 'center', source: { from: 'path', expr: '$src.value.$name.value' } }] },
        }));
        expect(cv.labels[0].text(ctx as any, 'tr1')).toBe('Idle'); // tr1 --src--> st1, read name
    });
    it('evaluates a multi-hop predicate on the lproxy-like backend (F4: multi-hop predicates were undefined before)', () => {
        clearCompileCache();
        const ctx = lproxyLike(crossWorld());
        const cv = compileView('V_cross_pred', vertexIR({
            predicate: { op: 'eq', left: '$src.value.$isInitial.value', right: { kind: 'boolean', value: true } },
        }));
        expect(cv.predicate(ctx as any, 'tr1')).toBe(true);
    });
    it('a multi-hop label over an empty reference degrades to undefined, not a crash', () => {
        clearCompileCache();
        const ctx = lproxyLike(crossWorld());
        const cv = compileView('V_cross_none', vertexIR({
            shape: { form: 'rect', labels: [{ position: 'center', source: { from: 'path', expr: '$none.value.$name.value' } }] },
        }));
        expect(cv.labels[0].text(ctx as any, 'tr1')).toBeUndefined();
    });
    it('single-hop labels are unchanged (never enter the navigation branch)', () => {
        clearCompileCache();
        const idlookup = crossWorld();
        const draw = makeDrawReadCtx(idlookup);
        const ctx = lproxyLike(idlookup);
        const cv = compileView('V_single', vertexIR({
            shape: { form: 'rect', labels: [{ position: 'center', source: { from: 'path', expr: '$name.value' } }] },
        }));
        expect(cv.labels[0].text(draw, 'st1')).toBe('Idle');
        expect(cv.labels[0].text(ctx as any, 'st1')).toBe('Idle'); // lproxy-like identical for a single-hop attribute
    });
});

/** Build a fake DState slice for getIRIndex. */
function stateWith(views: { id: string; ir: VertexViewIR }[], extraLookup: Record<string, any>) {
    const idlookup: Record<string, any> = { ...extraLookup };
    const viewelements: string[] = [];
    for (const v of views) {
        idlookup[v.id] = { id: v.id, viewpoint: 'VP', ir: v.ir };
        viewelements.push(v.id);
    }
    return { viewpoint: 'VP', viewelements, idlookup };
}

describe('irResolveCore ordering (spec v1.2 sez. 2)', () => {
    it('priority beats specificity; specificity breaks ties; declaration order last', () => {
        const { idlookup } = world();
        const state = stateWith([
            { id: 'V_wild', ir: vertexIR({ metaclasses: '*', priority: 0 }) },
            { id: 'V_state_a', ir: vertexIR({ metaclasses: ['State'], priority: 0 }) },
            { id: 'V_state_b', ir: vertexIR({ metaclasses: ['State'], priority: 0 }) },
            { id: 'V_final_low', ir: vertexIR({ metaclasses: ['FinalState'], priority: 0 }) },
            { id: 'V_named_hi', ir: vertexIR({ metaclasses: ['Named'], priority: 10 }) },
        ], idlookup);
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_order_1')!;
        expect(index).not.toBeNull();

        // s2 is FinalState: priority 10 on inherited Named beats exact FinalState at 0
        expect(resolveIRView('s2', 'C_Final', index, ctx, state.idlookup)!.viewId).toBe('V_named_hi');
        // remove the priority view: exact beats inherited
        const state2 = stateWith([
            { id: 'V_state_a', ir: vertexIR({ metaclasses: ['State'], priority: 0 }) },
            { id: 'V_final_low', ir: vertexIR({ metaclasses: ['FinalState'], priority: 0 }) },
        ], idlookup);
        const index2 = getIRIndex(state2, 'sig_order_2')!;
        expect(resolveIRView('s2', 'C_Final', index2, ctx, state2.idlookup)!.viewId).toBe('V_final_low');
        // two exact matches: declaration order wins
        const state3 = stateWith([
            { id: 'V_state_a', ir: vertexIR({ metaclasses: ['State'] }) },
            { id: 'V_state_b', ir: vertexIR({ metaclasses: ['State'] }) },
        ], idlookup);
        const index3 = getIRIndex(state3, 'sig_order_3')!;
        expect(resolveIRView('s1', 'C_State', index3, ctx, state3.idlookup)!.viewId).toBe('V_state_a');
    });
    it('wildcard applies when nothing else matches; predicate gates candidates', () => {
        const { idlookup } = world();
        const state = stateWith([
            { id: 'V_flag', ir: vertexIR({ metaclasses: ['State'], priority: 5,
                predicate: { op: 'eq', left: '$isInitial.value', right: { kind: 'boolean', value: true } } }) },
            { id: 'V_wild', ir: vertexIR({ metaclasses: '*' }) },
        ], idlookup);
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_wild_1')!;
        // s1: predicate true → flag view; s3: predicate false → wildcard
        expect(resolveIRView('s1', 'C_State', index, ctx, state.idlookup)!.viewId).toBe('V_flag');
        expect(resolveIRView('s3', 'C_State', index, ctx, state.idlookup)!.viewId).toBe('V_wild');
    });
    it('a malformed ir never takes the index down', () => {
        const { idlookup } = world();
        const state = stateWith([
            { id: 'V_broken', ir: vertexIR({ shape: { form: 'rect', labels: [{ position: 'top', source: { from: 'path', expr: '$x ?? 1' } }] } }) },
            { id: 'V_ok', ir: vertexIR({ metaclasses: ['State'] }) },
        ], idlookup);
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_broken_1')!;
        expect(index.viewIds).toEqual(['V_ok']);
        expect(resolveIRView('s1', 'C_State', index, ctx, state.idlookup)!.viewId).toBe('V_ok');
    });
});

function rowIR(over: Partial<RowViewIR>): RowViewIR {
    return {
        irVersion: 'ir-1.0', kind: 'row', metaclasses: ['State'],
        template: [{ from: 'intrinsic', prop: 'name' }], ...over,
    } as RowViewIR;
}

describe('irResolveCore row context (Fase R1)', () => {
    /** DState slice over the world() metamodel, sharing viewpoint 'VP', mixing ir kinds. */
    function stateWithIrs(irs: { id: string; ir: any }[]) {
        const { idlookup } = world();
        const lookup: Record<string, any> = { ...idlookup };
        const viewelements: string[] = [];
        for (const v of irs) { lookup[v.id] = { id: v.id, viewpoint: 'VP', ir: v.ir }; viewelements.push(v.id); }
        return { viewpoint: 'VP', viewelements, idlookup: lookup };
    }

    it('routes row views into the row buckets, never into vertex buckets (and vice versa)', () => {
        const state = stateWithIrs([
            { id: 'V_row_state', ir: rowIR({ metaclasses: ['State'] }) },
            { id: 'V_row_wild', ir: rowIR({ metaclasses: '*' }) },
            { id: 'V_vertex', ir: vertexIR({ metaclasses: ['State'] }) },
        ]);
        const index = getIRIndex(state, 'sig_row_buckets')!;
        expect(index.rowByMetaclass.get('State')!.map(e => e.compiled.viewId)).toEqual(['V_row_state']);
        expect(index.rowWildcard.map(e => e.compiled.viewId)).toEqual(['V_row_wild']);
        expect(index.byMetaclass.get('State')!.map(e => e.compiled.viewId)).toEqual(['V_vertex']);
        // cross-context isolation: no row id leaks into vertex buckets, no vertex into row
        expect(index.byMetaclass.get('State')!.some(e => e.compiled.viewId.startsWith('V_row'))).toBe(false);
        expect(index.rowByMetaclass.get('State')!.some(e => e.compiled.viewId === 'V_vertex')).toBe(false);
        // a row resolves only via resolveRowView, a vertex only via resolveIRView
        const ctx = makeDrawReadCtx(state.idlookup);
        expect(resolveRowView('s1', 'C_State', index, ctx, state.idlookup)!.viewId).toBe('V_row_state');
        expect(resolveIRView('s1', 'C_State', index, ctx, state.idlookup)!.viewId).toBe('V_vertex');
    });

    it('ignores an unknown kind without throwing (gate drops it silently)', () => {
        const state = stateWithIrs([
            { id: 'V_banana', ir: { irVersion: 'ir-1.0', kind: 'banana', metaclasses: ['State'] } },
            { id: 'V_row', ir: rowIR({ metaclasses: ['State'] }) },
        ]);
        const index = getIRIndex(state, 'sig_row_unknown')!;
        expect(index.viewIds).toEqual(['V_row']);   // banana dropped, no throw
        expect(index.rowByMetaclass.get('State')!.map(e => e.compiled.viewId)).toEqual(['V_row']);
    });

    it('resolves rows with the vertex cascade: exact > inherited > wildcard', () => {
        const state = stateWithIrs([
            { id: 'V_row_named', ir: rowIR({ metaclasses: ['Named'] }) },
            { id: 'V_row_final', ir: rowIR({ metaclasses: ['FinalState'] }) },
            { id: 'V_row_wild', ir: rowIR({ metaclasses: '*' }) },
        ]);
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_row_cascade')!;
        expect(resolveRowView('s2', 'C_Final', index, ctx, state.idlookup)!.viewId).toBe('V_row_final'); // exact
        expect(resolveRowView('s1', 'C_State', index, ctx, state.idlookup)!.viewId).toBe('V_row_named'); // inherited beats wildcard
    });

    it('priority beats specificity; declaration order breaks total ties; false predicate falls through', () => {
        const s1 = stateWithIrs([
            { id: 'V_row_named_hi', ir: rowIR({ metaclasses: ['Named'], priority: 10 }) },
            { id: 'V_row_final_lo', ir: rowIR({ metaclasses: ['FinalState'], priority: 0 }) },
        ]);
        const i1 = getIRIndex(s1, 'sig_row_prio')!;
        // s2 FinalState: inherited Named at priority 10 beats exact FinalState at 0
        expect(resolveRowView('s2', 'C_Final', i1, makeDrawReadCtx(s1.idlookup), s1.idlookup)!.viewId).toBe('V_row_named_hi');

        const s2 = stateWithIrs([
            { id: 'V_row_a', ir: rowIR({ metaclasses: ['State'] }) },
            { id: 'V_row_b', ir: rowIR({ metaclasses: ['State'] }) },
        ]);
        const i2 = getIRIndex(s2, 'sig_row_declorder')!;
        expect(resolveRowView('s1', 'C_State', i2, makeDrawReadCtx(s2.idlookup), s2.idlookup)!.viewId).toBe('V_row_a');

        const s3 = stateWithIrs([
            { id: 'V_row_gated', ir: rowIR({ metaclasses: ['State'], priority: 5,
                predicate: { op: 'eq', left: '$isInitial.value', right: { kind: 'boolean', value: true } } }) },
            { id: 'V_row_fallback', ir: rowIR({ metaclasses: '*' }) },
        ]);
        const i3 = getIRIndex(s3, 'sig_row_pred')!;
        const ctx3 = makeDrawReadCtx(s3.idlookup);
        expect(resolveRowView('s1', 'C_State', i3, ctx3, s3.idlookup)!.viewId).toBe('V_row_gated');    // predicate true
        expect(resolveRowView('s3', 'C_State', i3, ctx3, s3.idlookup)!.viewId).toBe('V_row_fallback'); // predicate false → wildcard
    });

    it('returns null when the viewpoint has no row view for the object (vertex-only)', () => {
        const state = stateWithIrs([{ id: 'V_vertex_only', ir: vertexIR({ metaclasses: ['State'] }) }]);
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_row_none')!;
        expect(resolveRowView('s1', 'C_State', index, ctx, state.idlookup)).toBeNull();
    });
});

/**
 * Two metamodels, both declaring `State`: the case the index cannot tell apart on
 * its own, since its buckets are keyed by name. `A_State` also has a subclass, to
 * check that pinning does not break inheritance.
 */
function homonymWorld() {
    const idlookup: Record<string, any> = {
        A_State: { id: 'A_State', name: 'State', extends: [] },
        A_Sub: { id: 'A_Sub', name: 'SubState', extends: ['A_State'] },
        B_State: { id: 'B_State', name: 'State', extends: [] },
        a1: { id: 'a1', name: 'obj_a1', instanceof: 'A_State', features: [] },
        b1: { id: 'b1', name: 'obj_b1', instanceof: 'B_State', features: [] },
        asub: { id: 'asub', name: 'obj_asub', instanceof: 'A_Sub', features: [] },
    };
    return { idlookup, ctx: makeDrawReadCtx(idlookup) };
}

describe('pinAccepts — string pin, array pin (R-MCID-1, 2026-09-19)', () => {
    it('no pin map, or no pin for that name: accepts any class (legacy, by name)', () => {
        expect(pinAccepts({}, 'State', 'A_State')).toBe(true);
        expect(pinAccepts({ pins: {} }, 'State', 'A_State')).toBe(true);
        expect(pinAccepts({ pins: { Machine: 'A_Machine' } }, 'State', 'A_State')).toBe(true);
    });

    it('a string pin accepts its own id only', () => {
        expect(pinAccepts({ pins: { State: 'A_State' } }, 'State', 'A_State')).toBe(true);
        expect(pinAccepts({ pins: { State: 'A_State' } }, 'State', 'B_State')).toBe(false);
    });

    it('an array pin accepts every id it holds and nothing else', () => {
        const entry = { pins: { State: ['A_State', 'B_State'] } };
        expect(pinAccepts(entry, 'State', 'A_State')).toBe(true);
        expect(pinAccepts(entry, 'State', 'B_State')).toBe(true);
        expect(pinAccepts(entry, 'State', 'C_State')).toBe(false);
    });

    it('an array pin is read per name: another name is not constrained by it', () => {
        expect(pinAccepts({ pins: { State: ['A_State', 'B_State'] } }, 'Machine', 'X')).toBe(true);
    });

    it('an empty array pin accepts nothing (hand-written ir; the UI never writes one)', () => {
        expect(pinAccepts({ pins: { State: [] } }, 'State', 'A_State')).toBe(false);
    });
});

describe('irResolveCore metaclass identity (pin-aware matching, 2026-08-13)', () => {
    it('a pinned view applies to its own metamodel only', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_a', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: 'A_State' } }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_pin_1')!;
        expect(resolveIRView('a1', 'A_State', index, ctx, state.idlookup)!.viewId).toBe('V_a');
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)).toBeNull();
    });

    it('an unpinned view still matches by name, in both metamodels', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_any', ir: vertexIR({ metaclasses: ['State'] }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_pin_2')!;
        expect(resolveIRView('a1', 'A_State', index, ctx, state.idlookup)!.viewId).toBe('V_any');
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_any');
    });

    it('each metamodel gets its own view when both are pinned', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_a', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: 'A_State' } }) },
            { id: 'V_b', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: 'B_State' } }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_pin_3')!;
        expect(resolveIRView('a1', 'A_State', index, ctx, state.idlookup)!.viewId).toBe('V_a');
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_b');
    });

    it('pinning does not break inheritance: the subclass still matches', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_a', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: 'A_State' } }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_pin_4')!;
        // asub is an A_Sub, which reaches the `State` bucket through its A_State ancestor.
        expect(resolveIRView('asub', 'A_Sub', index, ctx, state.idlookup)!.viewId).toBe('V_a');
    });

    it('a pin never overrides the wildcard fallback', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_a', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: 'A_State' } }) },
            { id: 'V_wild', ir: vertexIR({ metaclasses: '*' }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_pin_5')!;
        // b1 is refused by the pinned view and lands on the wildcard, not on nothing.
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_wild');
    });

    it('row views obey the same pin', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_row_a', ir: rowIR({ metaclasses: ['State'], authoringMetaclassPins: { State: 'A_State' } }) as any },
        ], idlookup);
        const index = getIRIndex(state, 'sig_pin_6')!;
        expect(resolveRowView('a1', 'A_State', index, ctx, state.idlookup)!.viewId).toBe('V_row_a');
        expect(resolveRowView('b1', 'B_State', index, ctx, state.idlookup)).toBeNull();
    });
});

/**
 * R-MCID-1 (2026-09-19): a view may list two metaclasses that share a name and
 * come from different metamodels. The resolver index stays keyed by name; the
 * identity is the pin, a class id or an array of class ids. Fixture: the
 * two-metamodel `homonymWorld()` above (`A_State` with its subclass `A_Sub`, and
 * `B_State`), plus a third homonym `C_State` where a case needs one the view
 * does NOT list.
 */
describe('irResolveCore metaclass identity — several identities under one name (R-MCID-1, 2026-09-19)', () => {
    function threeMetamodelWorld() {
        const w = homonymWorld();
        w.idlookup.C_State = { id: 'C_State', name: 'State', extends: [] };
        w.idlookup.c1 = { id: 'c1', name: 'obj_c1', instanceof: 'C_State', features: [] };
        return w;
    }

    it('pinned to both: the view matches the instances of both metamodels', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_both', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: ['A_State', 'B_State'] } }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_mcid_1')!;
        expect(resolveIRView('a1', 'A_State', index, ctx, state.idlookup)!.viewId).toBe('V_both');
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_both');
    });

    it('pinned to both: a class the array does not list is refused, and lands on the wildcard', () => {
        const { idlookup, ctx } = threeMetamodelWorld();
        const state = stateWith([
            { id: 'V_both', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: ['A_State', 'B_State'] } }) },
            { id: 'V_wild', ir: vertexIR({ metaclasses: '*' }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_mcid_2')!;
        expect(resolveIRView('c1', 'C_State', index, ctx, state.idlookup)!.viewId).toBe('V_wild');
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_both');
    });

    it('pinned to both: inheritance is untouched, the subclass of one listed class still matches', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_both', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: ['A_State', 'B_State'] } }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_mcid_3')!;
        expect(resolveIRView('asub', 'A_Sub', index, ctx, state.idlookup)!.viewId).toBe('V_both');
    });

    it('pinned to one (the plain string): only that metamodel matches', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_b', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: 'B_State' } }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_mcid_4')!;
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_b');
        expect(resolveIRView('a1', 'A_State', index, ctx, state.idlookup)).toBeNull();
    });

    it('pinned to one through a one-element array (hand-written): same answer as the string', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_b', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: ['B_State'] } }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_mcid_5')!;
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_b');
        expect(resolveIRView('a1', 'A_State', index, ctx, state.idlookup)).toBeNull();
    });

    it('unpinned (legacy): matches both metamodels by name', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_any', ir: vertexIR({ metaclasses: ['State'] }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_mcid_6')!;
        expect(resolveIRView('a1', 'A_State', index, ctx, state.idlookup)!.viewId).toBe('V_any');
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_any');
    });

    it('a both-pinned view and a one-pinned view coexist: priority decides where they overlap', () => {
        const { idlookup, ctx } = homonymWorld();
        const state = stateWith([
            { id: 'V_both', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: ['A_State', 'B_State'] }, priority: 0 }) },
            { id: 'V_b_hi', ir: vertexIR({ metaclasses: ['State'], authoringMetaclassPins: { State: 'B_State' }, priority: 5 }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_mcid_7')!;
        expect(resolveIRView('a1', 'A_State', index, ctx, state.idlookup)!.viewId).toBe('V_both');
        expect(resolveIRView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_b_hi');
    });

    it('row views obey the array pin too', () => {
        const { idlookup, ctx } = threeMetamodelWorld();
        const state = stateWith([
            { id: 'V_row_both', ir: rowIR({ metaclasses: ['State'], authoringMetaclassPins: { State: ['A_State', 'B_State'] } }) as any },
        ], idlookup);
        const index = getIRIndex(state, 'sig_mcid_8')!;
        expect(resolveRowView('a1', 'A_State', index, ctx, state.idlookup)!.viewId).toBe('V_row_both');
        expect(resolveRowView('b1', 'B_State', index, ctx, state.idlookup)!.viewId).toBe('V_row_both');
        expect(resolveRowView('c1', 'C_State', index, ctx, state.idlookup)).toBeNull();
    });
});

/**
 * Containment world: Region contains States (composition ref), transitions
 * between states as edges.
 *   r1 (Region) ⊃ { s_a, s_b }   r2 (Region) ⊃ { s_c }
 *   edges: s_a→s_b (internal), s_a→s_c (cross-region), ext→s_b (from outside)
 */
function containmentWorld() {
    const idlookup: Record<string, any> = {
        C_Region: { id: 'C_Region', name: 'Region', extends: [] },
        C_State: { id: 'C_State', name: 'State', extends: [] },
        R_states: { id: 'R_states', name: 'states', className: 'DReference', composition: true },
        R_next: { id: 'R_next', name: 'next', className: 'DReference', composition: false },
        r1: { id: 'r1', name: 'region1', instanceof: 'C_Region', features: ['vr1'] },
        vr1: { id: 'vr1', instanceof: 'R_states', values: ['s_a', 's_b'] },
        r2: { id: 'r2', name: 'region2', instanceof: 'C_Region', features: ['vr2'] },
        vr2: { id: 'vr2', instanceof: 'R_states', values: ['s_c'] },
        s_a: { id: 's_a', name: 'A', instanceof: 'C_State', features: [] },
        s_b: { id: 's_b', name: 'B', instanceof: 'C_State', features: [] },
        s_c: { id: 's_c', name: 'C', instanceof: 'C_State', features: [] },
        ext: { id: 'ext', name: 'EXT', instanceof: 'C_State', features: [] },
        // vertices (vertexId → { model: objectId })
        Vr1: { id: 'Vr1', model: 'r1' }, Vr2: { id: 'Vr2', model: 'r2' },
        Va: { id: 'Va', model: 's_a' }, Vb: { id: 'Vb', model: 's_b' },
        Vc: { id: 'Vc', model: 's_c' }, Vx: { id: 'Vx', model: 'ext' },
    };
    const nodes: any[] = ['Vr1', 'Vr2', 'Va', 'Vb', 'Vc', 'Vx'].map(id => ({
        id, type: 'objectNode', position: { x: 0, y: 0 }, data: {},
    }));
    const edges: any[] = [
        { id: 'e_ab', source: 'Va', target: 'Vb' },
        { id: 'e_ac', source: 'Va', target: 'Vc' },
        { id: 'e_xb', source: 'Vx', target: 'Vb' },
    ];
    const regionView: GraphVertexViewIR = {
        irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Region'],
        shape: { form: 'rect' },
        containment: { collapsible: true },
    };
    const state = { viewpoint: 'VP', viewelements: ['V_region'], idlookup: { ...idlookup, V_region: { id: 'V_region', viewpoint: 'VP', ir: regionView } } };
    const ctx = makeDrawReadCtx(state.idlookup);
    const index = getIRIndex(state, 'sig_cont_' + Math.abs(JSON.stringify(idlookup).length))!;
    const model = buildContainmentModel(nodes as any, state.idlookup, index, ctx);
    return { idlookup: state.idlookup, nodes, edges, model };
}

describe('irContainment (Fase 2b)', () => {
    it('builds the containment model from composition references', () => {
        const { idlookup, model } = containmentWorld();
        expect(containmentChildren(idlookup, 'r1')).toEqual(['s_a', 's_b']);
        expect(model.containers.has('r1')).toBe(true);
        expect(model.containers.has('r2')).toBe(true);
        expect(model.containers.has('s_a')).toBe(false);
        expect(model.parentOf.get('s_c')).toBe('r2');
    });
    it('computeHidden hides whole subtrees of collapsed containers only', () => {
        const { model } = containmentWorld();
        expect(computeHidden(model, new Set()).size).toBe(0);
        const hidden = computeHidden(model, new Set(['r1']));
        expect(hidden).toEqual(new Set(['s_a', 's_b']));
    });
    it('liftEndpoint returns self when visible, nearest rendered ancestor when hidden', () => {
        const { model } = containmentWorld();
        const hidden = computeHidden(model, new Set(['r1']));
        expect(liftEndpoint('s_c', model, hidden)).toBe('s_c');
        expect(liftEndpoint('s_a', model, hidden)).toBe('r1');
    });
    it('decorateNodes hides collapsed subtrees; decorateEdges lifts and suppresses', () => {
        const { nodes, edges, model } = containmentWorld();
        const hidden = computeHidden(model, new Set(['r1']));
        const dn = decorateNodes(nodes as any, model, hidden);
        const hiddenIds = dn.filter(n => n.hidden).map(n => n.id).sort();
        expect(hiddenIds).toEqual(['Va', 'Vb']);

        const de = decorateEdges(edges as any, model, hidden);
        const ids = de.map(e => e.id).sort();
        // e_ab internal to collapsed r1 → suppressed
        expect(ids).not.toContain('e_ab');
        // e_ac lifts source to region1's vertex
        const lifted = de.find(e => e.id === 'e_ac__irlift')!;
        expect(lifted.source).toBe('Vr1');
        expect(lifted.target).toBe('Vc');
        expect((lifted.data as any).irLifted).toBe(true);
        // e_xb lifts target to region1's vertex
        const liftedXb = de.find(e => e.id === 'e_xb__irlift')!;
        expect(liftedXb.source).toBe('Vx');
        expect(liftedXb.target).toBe('Vr1');
    });
    it('is a pass-through when nothing is collapsed', () => {
        const { nodes, edges, model } = containmentWorld();
        const hidden = computeHidden(model, new Set());
        expect(decorateNodes(nodes as any, model, hidden)).toBe(nodes);
        expect(decorateEdges(edges as any, model, hidden)).toBe(edges);
    });
});

/**
 * Edge-view world (Fase 2c): StateMachine with object-as-edge Transitions.
 *   states s1, s2; transition t1 { src -> s1, tgt -> s2 }
 *   M1 reference edges from t1's refs: t1→s1, t1→s2; plus a plain next edge s1→s2.
 */
function edgeWorld() {
    const idlookup: Record<string, any> = {
        C_State: { id: 'C_State', name: 'State', extends: [] },
        C_Trans: { id: 'C_Trans', name: 'Transition', extends: [] },
        R_src: { id: 'R_src', name: 'src', className: 'DReference', composition: false },
        R_tgt: { id: 'R_tgt', name: 'tgt', className: 'DReference', composition: false },
        R_next: { id: 'R_next', name: 'next', className: 'DReference', composition: false },
        s1: { id: 's1', name: 'S1', instanceof: 'C_State', features: ['v_next'] },
        v_next: { id: 'v_next', instanceof: 'R_next', values: ['s2'] },
        s2: { id: 's2', name: 'S2', instanceof: 'C_State', features: [] },
        t1: { id: 't1', name: 'go', instanceof: 'C_Trans', features: ['v_src', 'v_tgt'] },
        v_src: { id: 'v_src', instanceof: 'R_src', values: ['s1'] },
        v_tgt: { id: 'v_tgt', instanceof: 'R_tgt', values: ['s2'] },
        V1: { id: 'V1', model: 's1' }, V2: { id: 'V2', model: 's2' }, Vt: { id: 'Vt', model: 't1' },
    };
    const nodes: any[] = ['V1', 'V2', 'Vt'].map(id => ({ id, type: 'objectNode', position: { x: 0, y: 0 }, data: {} }));
    const edges: any[] = [
        { id: 'e_t_s1', source: 'Vt', target: 'V1', type: 'instanceRef', data: { referenceName: 'src' } },
        { id: 'e_t_s2', source: 'Vt', target: 'V2', type: 'instanceRef', data: { referenceName: 'tgt' } },
        { id: 'e_next', source: 'V1', target: 'V2', type: 'instanceRef', data: { referenceName: 'next' } },
    ];
    return { idlookup, nodes, edges };
}

describe('irEdgeViews (Fase 2c)', () => {
    it('styles reference-as-edge M1 edges (color, dash, label, markers)', () => {
        const { idlookup, edges } = edgeWorld();
        const nextView: EdgeViewIR = {
            irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['State'], reference: 'next',
            edge: {
                line: { color: '#0ea5e9', width: 2, style: 'dashed' },
                terminations: { targetEnd: 'closedArrow' },
                labels: { center: { from: 'literal', text: 'next' } },
            },
        };
        const state = { viewpoint: 'VP', viewelements: ['V_next'], idlookup: { ...idlookup, V_next: { id: 'V_next', viewpoint: 'VP', ir: nextView } } };
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_edge_1')!;
        const objByVertex = new Map([['V1', 's1'], ['V2', 's2'], ['Vt', 't1']]);
        const de = decorateReferenceEdges(edges as any, objByVertex, index, ctx, state.idlookup);
        const next = de.find(e => e.id === 'e_next')!;
        // E0 (D1): style is emitted in domain vocabulary onto e.data (consumed by UnifiedEdge),
        // no longer on e.style / RF markers.
        expect((next.data as any).irStroke).toBe('#0ea5e9');
        expect((next.data as any).irStrokeWidth).toBe(2);
        expect((next.data as any).irStrokeDasharray).toBe('6 4');
        expect((next.data as any).irTargetTermination).toBe('closedArrow');
        expect(next.label).toBe('next');
        expect((next.data as any).irEdgeViewId).toBe('V_next');
        // src/tgt edges do not match (reference name differs)
        expect((de.find(e => e.id === 'e_t_s1') as any).data.irEdgeViewId).toBeUndefined();
    });
    it('synthesizes object-as-edge, hides the object node, suppresses its ref edges', () => {
        const { idlookup, nodes, edges } = edgeWorld();
        const transView: EdgeViewIR = {
            irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Transition'],
            edge: {
                source: '$src.value', target: '$tgt.value',
                line: { color: '#334155' },
                labels: { center: { from: 'intrinsic', prop: 'name' } },
            },
        };
        const state = { viewpoint: 'VP', viewelements: ['V_trans'], idlookup: { ...idlookup, V_trans: { id: 'V_trans', viewpoint: 'VP', ir: transView } } };
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_edge_2')!;
        const objByVertex = new Map([['V1', 's1'], ['V2', 's2'], ['Vt', 't1']]);
        const vertexByObj = new Map([['s1', 'V1'], ['s2', 'V2'], ['t1', 'Vt']]);
        const res = synthesizeObjectAsEdges(nodes as any, edges as any, objByVertex, vertexByObj, index, ctx, state.idlookup);
        expect(res.edgeObjects).toEqual(new Set(['t1']));
        const vt = res.nodes.find(n => n.id === 'Vt')!;
        expect(vt.hidden).toBe(true);
        const ids = res.edges.map(e => e.id);
        expect(ids).not.toContain('e_t_s1');
        expect(ids).not.toContain('e_t_s2');
        expect(ids).toContain('e_next');
        const syn = res.edges.find(e => e.id === 'irobj_t1')!;
        expect(syn.source).toBe('V1');
        expect(syn.target).toBe('V2');
        expect(syn.label).toBe('go');
        expect((syn.data as any).irObjectAsEdge).toBe(true);
    });
    it('accepts proxy-object endpoints (lproxy backend resolves reference slots to objects)', () => {
        const { idlookup, nodes, edges } = edgeWorld();
        const transView: EdgeViewIR = {
            irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Transition'],
            edge: { source: '$src.value', target: '$tgt.value' },
        };
        const state = { viewpoint: 'VP', viewelements: ['V_transP'], idlookup: { ...idlookup, V_transP: { id: 'V_transP', viewpoint: 'VP', ir: transView } } as Record<string, any> };
        const base = makeDrawReadCtx(state.idlookup);
        // Simulate the lproxy backend: reference slot values come back as proxy objects with .id
        const proxyCtx = {
            ...base,
            getValue: (elementId: string, featureName: string) => {
                const v = base.getValue(elementId, featureName);
                return typeof v === 'string' && state.idlookup[v] ? { id: v, __mockProxy: true } : v;
            },
        };
        const index = getIRIndex(state, 'sig_edge_proxy')!;
        const objByVertex = new Map([['V1', 's1'], ['V2', 's2'], ['Vt', 't1']]);
        const vertexByObj = new Map([['s1', 'V1'], ['s2', 'V2'], ['t1', 'Vt']]);
        const res = synthesizeObjectAsEdges(nodes as any, edges as any, objByVertex, vertexByObj, index, proxyCtx as any, state.idlookup);
        expect(res.edgeObjects).toEqual(new Set(['t1']));
        const syn = res.edges.find(e => e.id === 'irobj_t1')!;
        expect(syn.source).toBe('V1');
        expect(syn.target).toBe('V2');
    });
    it('assigns geometric handles: dominant axis sides, free index per (node, side, role)', () => {
        const nodesById = new Map<string, any>([
            ['A', { id: 'A', position: { x: 0, y: 0 }, measured: { width: 100, height: 50 } }],
            ['B', { id: 'B', position: { x: 400, y: 0 }, measured: { width: 100, height: 50 } }],
            ['C', { id: 'C', position: { x: 0, y: 400 }, measured: { width: 100, height: 50 } }],
        ]);
        const e1 = assignGeometricHandles({ id: 'e1', source: 'A', target: 'B' } as any, nodesById, []);
        expect(e1.sourceHandle).toBe('right-0');
        expect(e1.targetHandle).toBe('left-0');
        const e2 = assignGeometricHandles({ id: 'e2', source: 'A', target: 'C' } as any, nodesById, [e1]);
        expect(e2.sourceHandle).toBe('bottom-0');
        expect(e2.targetHandle).toBe('top-0');
        // same side reused → next free index
        const e3 = assignGeometricHandles({ id: 'e3', source: 'A', target: 'B' } as any, nodesById, [e1, e2]);
        expect(e3.sourceHandle).toBe('right-1');
        expect(e3.targetHandle).toBe('left-1');
    });
    it('synthetic edges carry geometric handles', () => {
        const { idlookup, nodes, edges } = edgeWorld();
        // spread the endpoint nodes horizontally so sides are deterministic
        (nodes as any[]).find(n => n.id === 'V1').position = { x: 0, y: 0 };
        (nodes as any[]).find(n => n.id === 'V2').position = { x: 500, y: 0 };
        const transView: EdgeViewIR = {
            irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Transition'],
            edge: { source: '$src.value', target: '$tgt.value' },
        };
        const state = { viewpoint: 'VP', viewelements: ['V_transH'], idlookup: { ...idlookup, V_transH: { id: 'V_transH', viewpoint: 'VP', ir: transView } } as Record<string, any> };
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_edge_handles')!;
        const objByVertex = new Map([['V1', 's1'], ['V2', 's2'], ['Vt', 't1']]);
        const vertexByObj = new Map([['s1', 'V1'], ['s2', 'V2'], ['t1', 'Vt']]);
        const res = synthesizeObjectAsEdges(nodes as any, edges as any, objByVertex, vertexByObj, index, ctx, state.idlookup);
        const syn = res.edges.find(e => e.id === 'irobj_t1')!;
        expect(syn.sourceHandle).toBe('right-0');
        expect(syn.targetHandle).toBe('left-0');
    });
    it('unresolvable endpoint keeps the object rendered as a node (explicit fallback)', () => {
        const { idlookup, nodes, edges } = edgeWorld();
        // break the tgt slot
        idlookup.v_tgt = { id: 'v_tgt', instanceof: 'R_tgt', values: [] };
        const transView: EdgeViewIR = {
            irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Transition'],
            edge: { source: '$src.value', target: '$tgt.value' },
        };
        const state = { viewpoint: 'VP', viewelements: ['V_trans2'], idlookup: { ...idlookup, V_trans2: { id: 'V_trans2', viewpoint: 'VP', ir: transView } } };
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_edge_3')!;
        const objByVertex = new Map([['V1', 's1'], ['V2', 's2'], ['Vt', 't1']]);
        const vertexByObj = new Map([['s1', 'V1'], ['s2', 'V2'], ['t1', 'Vt']]);
        const res = synthesizeObjectAsEdges(nodes as any, edges as any, objByVertex, vertexByObj, index, ctx, state.idlookup);
        expect(res.edgeObjects.size).toBe(0);
        expect(res.nodes).toBe(nodes);
        expect(res.edges).toBe(edges);
    });
});

/**
 * Container-endpoint world (R-B13/R-B14): the NESTED containment form measured on
 * the test project — the Transition is created through the containment slot editor,
 * so it has `father = DValue`, is absent from DModel.objects and therefore has no
 * DVertex and no RF node. It is reachable only through the container's composition
 * slot, which is why the walk reads slots and never `father`.
 *   s1 (State) ⊃ t1 (Transition), t1.next → s2 (State)
 *   canvas: V1 (s1) and V2 (s2) only, spread horizontally; no node and no edge for t1.
 */
function containerWorld() {
    const idlookup: Record<string, any> = {
        C_State: { id: 'C_State', name: 'State', extends: [] },
        C_Trans: { id: 'C_Trans', name: 'Transition', extends: [] },
        R_transitions: { id: 'R_transitions', name: 'transitions', className: 'DReference', composition: true },
        R_next: { id: 'R_next', name: 'next', className: 'DReference', composition: false },
        s1: { id: 's1', name: 'S1', instanceof: 'C_State', features: ['v_trans'] },
        v_trans: { id: 'v_trans', instanceof: 'R_transitions', values: ['t1'] },
        s2: { id: 's2', name: 'S2', instanceof: 'C_State', features: [] },
        t1: { id: 't1', name: 'go', instanceof: 'C_Trans', features: ['v_next'] },
        v_next: { id: 'v_next', instanceof: 'R_next', values: ['s2'] },
        V1: { id: 'V1', model: 's1' }, V2: { id: 'V2', model: 's2' },
    };
    const nodes: any[] = ['V1', 'V2'].map((id, i) => ({
        id, type: 'objectNode', position: { x: i * 500, y: 0 }, data: {},
    }));
    return { idlookup, nodes, edges: [] as any[] };
}

/** containerWorld + one edge view on Transition: index, ctx and containment model. */
function containerSetup(edge: EdgeViewIR['edge'], sig: string, tweak?: (idlookup: Record<string, any>) => void) {
    const { idlookup, nodes, edges } = containerWorld();
    tweak?.(idlookup);
    const view: EdgeViewIR = { irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Transition'], edge };
    const state = { viewpoint: 'VP', viewelements: ['V_cont'], idlookup: { ...idlookup, V_cont: { id: 'V_cont', viewpoint: 'VP', ir: view } } };
    const ctx = makeDrawReadCtx(state.idlookup);
    const index = getIRIndex(state, sig)!;
    const model = buildContainmentModel(nodes as any, state.idlookup, index, ctx);
    const synth = () => synthesizeObjectAsEdges(
        nodes as any, edges as any, model.objByVertex, model.vertexByObj, index, ctx, state.idlookup,
        undefined, model.containerOf, model.walkedObjects,
    );
    return { state, ctx, index, model, nodes, edges, synth };
}

describe('container endpoint (R-B13 / R-B14)', () => {
    it('compiles the token without parsing it as a PathExpr, and keeps the view object-as-edge', () => {
        const ir: EdgeViewIR = {
            irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Transition'],
            edge: { source: CONTAINER_ENDPOINT, target: '$next.value' },
        };
        // No throw: the permissive compile (R-B15) is what keeps the WHOLE view alive.
        const cv = compileEdgeView('V_cont_compile', ir);
        expect(cv.isObjectAsEdge).toBe(true);
        expect(cv.sourceIsContainer).toBe(true);
        expect(cv.targetIsContainer).toBe(false);
        expect(cv.sourceExpr).toBeNull();
        expect(typeof cv.targetExpr).toBe('function');
        // The token is not a feature: it adds nothing to the dependency set.
        expect(cv.dependencySet).toEqual(['next']);
    });
    it('synthesizes the edge of a NESTED object that has no vertex (form (b))', () => {
        const { model, nodes, synth } = containerSetup(
            { source: CONTAINER_ENDPOINT, target: '$next.value', labels: { center: { from: 'intrinsic', prop: 'name' } } },
            'sig_container_b',
        );
        // The complete walk sees the nested object; parentOf (graphVertex-filtered,
        // no such view here) does not — the two maps are deliberately distinct.
        expect(model.containerOf!.get('t1')).toBe('s1');
        expect(model.walkedObjects!.has('t1')).toBe(true);
        expect(model.parentOf.size).toBe(0);

        const res = synth();
        expect(res.edgeObjects).toEqual(new Set(['t1']));
        expect(res.edges.length).toBe(1);
        const syn = res.edges.find(e => e.id === 'irobj_t1')!;
        expect(syn.source).toBe('V1');       // the container's vertex
        expect(syn.target).toBe('V2');       // $next.value
        expect(syn.label).toBe('go');
        expect(syn.sourceHandle).toBe('right-0');
        // Nothing to hide and nothing to suppress: the object never had a node.
        expect(res.nodes.length).toBe(nodes.length);
        expect(res.nodes.some(n => n.hidden)).toBe(false);
        // R-B16, declared behavior: firstFeatureOf('container') is null.
        expect((syn.data as any).irSourceFeature).toBeNull();
        expect((syn.data as any).irTargetFeature).toBe('next');
    });
    it('container on both endpoints is a self-loop on the container vertex', () => {
        const { synth } = containerSetup(
            { source: CONTAINER_ENDPOINT, target: CONTAINER_ENDPOINT }, 'sig_container_self');
        const res = synth();
        expect(res.edgeObjects).toEqual(new Set(['t1']));
        const syn = res.edges.find(e => e.id === 'irobj_t1')!;
        expect(syn.source).toBe('V1');
        expect(syn.target).toBe('V1');
        expect((syn.data as any).irSourceFeature).toBeNull();
        expect((syn.data as any).irTargetFeature).toBeNull();
    });
    it('an unresolvable endpoint on a vertex-less object yields no edge and no throw', () => {
        const { nodes, edges, synth } = containerSetup(
            { source: CONTAINER_ENDPOINT, target: '$next.value' }, 'sig_container_dead',
            l => { l.v_next = { id: 'v_next', instanceof: 'R_next', values: [] }; });
        const res = synth();
        // Invisible as it is today: no node to fall back to (deroga to spec sez. 10).
        expect(res.edgeObjects.size).toBe(0);
        expect(res.nodes).toBe(nodes);
        expect(res.edges).toBe(edges);
    });
    it('a lone container endpoint stays a reference-as-edge view (unchanged behavior)', () => {
        const ir: EdgeViewIR = {
            irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Transition'],
            edge: { source: CONTAINER_ENDPOINT },
        };
        const cv = compileEdgeView('V_cont_lone', ir);
        expect(cv.isObjectAsEdge).toBe(false);
        expect(cv.sourceIsContainer).toBe(true);
        const { idlookup } = containerWorld();
        const state = { viewpoint: 'VP', viewelements: ['V_lone'], idlookup: { ...idlookup, V_lone: { id: 'V_lone', viewpoint: 'VP', ir } } };
        const index = getIRIndex(state, 'sig_container_lone')!;
        expect(index.objectAsEdgeByMetaclass.size).toBe(0);
        expect(index.edgeByMetaclass.get('Transition')?.length).toBe(1);
    });
});

describe('irInteraction (Fase 3)', () => {
    it('derives palette, connect rules and drop containers from the index', () => {
        const { idlookup } = edgeWorld();
        const stateViews = {
            viewpoint: 'VP',
            viewelements: ['V_state', 'V_region', 'V_trans'],
            idlookup: {
                ...idlookup,
                C_Region: { id: 'C_Region', name: 'Region', extends: [] },
                V_state: { id: 'V_state', viewpoint: 'VP', ir: { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['State'], shape: { form: 'rect' } } },
                V_region: { id: 'V_region', viewpoint: 'VP', ir: { irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Region'], shape: { form: 'rect' }, containment: {} } },
                V_trans: { id: 'V_trans', viewpoint: 'VP', ir: { irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Transition'], edge: { source: '$src.value', target: '$tgt.value' } } },
            },
        };
        const index = getIRIndex(stateViews, 'sig_plan_1')!;
        const plan = deriveIRInteraction(index);
        expect(new Set(plan.paletteMetaclasses!)).toEqual(new Set(['State', 'Region', 'Transition']));
        expect(plan.dropContainers).toEqual(['Region']);
        expect(plan.connectRules).toEqual([
            { edgeMetaclass: 'Transition', sourceFeature: 'src', targetFeature: 'tgt' },
        ]);
    });
    it('a wildcard node view lifts the restriction even alongside dedicated views', () => {
        const { idlookup } = world();
        const state = stateWith([
            { id: 'V_def', ir: defaultObjectViewIR() },
            { id: 'V_state', ir: vertexIR({ metaclasses: ['State'] }) },
        ], idlookup);
        const index = getIRIndex(state, 'sig_plan_3')!;
        // The wildcard renders every metaclass, so restricting to 'State' would hide
        // classes the viewpoint does render.
        expect(deriveIRInteraction(index).paletteMetaclasses).toBeNull();
    });
    it('wildcard-only viewpoints impose no palette restriction', () => {
        const { idlookup } = world();
        const state = stateWith([{ id: 'V_def', ir: defaultObjectViewIR() }], idlookup);
        const index = getIRIndex(state, 'sig_plan_2')!;
        const plan = deriveIRInteraction(index);
        expect(plan.paletteMetaclasses).toBeNull();
        expect(plan.connectRules).toEqual([]);
    });
});

describe('matchConnectRules (wiring connect gesture, discovery 2026-07-20)', () => {
    // Minimal MetaclassInfo-shaped fixtures (only the fields the matcher reads).
    const ref = (name: string, targetClassId: string) =>
        ({ id: `R_${name}`, name, targetClassId, targetClassName: '', containment: false }) as any;
    const cls = (id: string, name: string, opts: { isAbstract?: boolean; references?: any[]; concreteSubclasses?: any[] } = {}) =>
        ({ id, name, isAbstract: !!opts.isAbstract, attributes: [], references: opts.references ?? [], concreteSubclasses: opts.concreteSubclasses ?? [] }) as any;

    const state = cls('C_State', 'State');
    const finalState = cls('C_Final', 'FinalState');
    const abstractNode = cls('C_Node', 'Node', { isAbstract: true, concreteSubclasses: [state, finalState] });
    const transition = cls('C_Trans', 'Transition', {
        references: [ref('src', 'C_Node'), ref('tgt', 'C_Node')],
    });
    const allClasses = [state, finalState, abstractNode, transition];
    const planWith = (rules: any[]) => ({ paletteMetaclasses: null, connectRules: rules, dropContainers: [] });
    const rule = { edgeMetaclass: 'Transition', sourceFeature: 'src', targetFeature: 'tgt' };

    it('matches when both endpoints conform via concrete descendants of the declared target', () => {
        const out = matchConnectRules(planWith([rule]), 'C_State', 'C_Final', allClasses);
        expect(out).toHaveLength(1);
        expect(out[0].edgeClass.name).toBe('Transition');
        expect(out[0].sourceRef.name).toBe('src');
        expect(out[0].targetRef.name).toBe('tgt');
    });
    it('matches on direct target id and rejects a non-conforming endpoint', () => {
        const directRule = { edgeMetaclass: 'Transition', sourceFeature: 'src', targetFeature: 'tgt' };
        const trans2 = cls('C_Trans2', 'Transition', { references: [ref('src', 'C_State'), ref('tgt', 'C_State')] });
        const world = [state, finalState, trans2];
        expect(matchConnectRules(planWith([directRule]), 'C_State', 'C_State', world)).toHaveLength(1);
        expect(matchConnectRules(planWith([directRule]), 'C_State', 'C_Final', world)).toHaveLength(0);
    });
    it('skips malformed rules: unknown metaclass, missing feature, null features, abstract edge class', () => {
        const rules = [
            { edgeMetaclass: 'Ghost', sourceFeature: 'src', targetFeature: 'tgt' },
            { edgeMetaclass: 'Transition', sourceFeature: 'nope', targetFeature: 'tgt' },
            { edgeMetaclass: 'Transition', sourceFeature: null, targetFeature: 'tgt' },
            { edgeMetaclass: 'Node', sourceFeature: 'src', targetFeature: 'tgt' },
        ];
        expect(matchConnectRules(planWith(rules), 'C_State', 'C_State', allClasses)).toHaveLength(0);
    });
    it('null plan or empty rules → empty result', () => {
        expect(matchConnectRules(null, 'C_State', 'C_State', allClasses)).toEqual([]);
        expect(matchConnectRules(planWith([]), 'C_State', 'C_State', allClasses)).toEqual([]);
    });
});

describe('deriveDroppableChildMetaclasses (palette extension D4, discovery 2026-07-20)', () => {
    const cref = (name: string, targetClassId: string, containment: boolean) =>
        ({ id: `R_${name}`, name, targetClassId, targetClassName: '', containment }) as any;
    const mcls = (id: string, name: string, opts: { isAbstract?: boolean; references?: any[]; concreteSubclasses?: any[] } = {}) =>
        ({ id, name, isAbstract: !!opts.isAbstract, attributes: [], references: opts.references ?? [], concreteSubclasses: opts.concreteSubclasses ?? [] }) as any;

    const state = mcls('C_State', 'State');
    const finalState = mcls('C_Final', 'FinalState');
    const abstractNode = mcls('C_Node', 'Node', { isAbstract: true, concreteSubclasses: [state, finalState] });
    const transition = mcls('C_Trans', 'Transition');
    const machine = mcls('C_Machine', 'Machine', {
        references: [cref('states', 'C_Node', true), cref('transitions', 'C_Trans', true), cref('linked', 'C_State', false)],
    });
    const allClasses = [state, finalState, abstractNode, transition, machine];
    const planWith = (dropContainers: string[]) => ({ paletteMetaclasses: null, connectRules: [], dropContainers });

    it('collects concrete targets and descendants of containment refs, skipping abstract and non-containment', () => {
        const out = deriveDroppableChildMetaclasses(planWith(['Machine']), allClasses);
        expect(out).toEqual(new Set(['State', 'FinalState', 'Transition']));
    });
    it('unknown container or empty dropContainers → empty set', () => {
        expect(deriveDroppableChildMetaclasses(planWith(['Ghost']), allClasses).size).toBe(0);
        expect(deriveDroppableChildMetaclasses(planWith([]), allClasses).size).toBe(0);
        expect(deriveDroppableChildMetaclasses(null, allClasses).size).toBe(0);
    });
});

describe('applyIRPaletteFilter (palette fallback, spec v1.2 sez. 6)', () => {
    const rootable = [{ name: 'State' }, { name: 'Region' }];
    const planFor = (metaclasses: string[]) => ({
        paletteMetaclasses: metaclasses,
        connectRules: [],
        dropContainers: [],
    });

    it('non-empty intersection stays filtered, no fallback', () => {
        const res = applyIRPaletteFilter(rootable, planFor(['State', 'Transition']));
        expect(res.classes).toEqual([{ name: 'State' }]);
        expect(res.fallback).toBe(false);
    });
    it('the filtered-out rootable classes are reported, not dropped', () => {
        const res = applyIRPaletteFilter(rootable, planFor(['State', 'Transition']));
        expect(res.undeclared).toEqual([{ name: 'Region' }]);
    });
    it('empty intersection falls back to the full rootable palette with notice flag', () => {
        const res = applyIRPaletteFilter(rootable, planFor(['Transition']));
        expect(res.classes).toEqual(rootable);
        expect(res.fallback).toBe(true);
        // Every rootable class is already in `classes`: nothing left to report.
        expect(res.undeclared).toEqual([]);
    });
    it('null plan or null paletteMetaclasses is a pass-through without fallback', () => {
        expect(applyIRPaletteFilter(rootable, null)).toEqual({ classes: rootable, fallback: false, undeclared: [] });
        const noRestriction = { paletteMetaclasses: null, connectRules: [], dropContainers: [] };
        expect(applyIRPaletteFilter(rootable, noRestriction)).toEqual({ classes: rootable, fallback: false, undeclared: [] });
    });
    it('no rootable classes at all → empty palette, no fallback notice', () => {
        const res = applyIRPaletteFilter([], planFor(['Transition']));
        expect(res.classes).toEqual([]);
        expect(res.fallback).toBe(false);
        expect(res.undeclared).toEqual([]);
    });
});

describe('irDefaults (Fase 2a)', () => {
    it('default object view compiles, matches any object via wildcard, renders qualified name', () => {
        clearCompileCache();
        const { idlookup } = world();
        const state = stateWith([{ id: 'V_def', ir: defaultObjectViewIR() }], idlookup);
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_def_1')!;
        const cv = resolveIRView('s1', 'C_State', index, ctx, state.idlookup)!;
        expect(cv.viewId).toBe('V_def');
        expect(cv.labels[0].text(ctx, 's1')).toBe('idle : State');
        expect(cv.fieldCompartments[0].source).toBe('attributes');
    });
    it('any metaclass-declared view beats the default at equal priority', () => {
        const { idlookup } = world();
        const state = stateWith([
            { id: 'V_def', ir: defaultObjectViewIR() },
            { id: 'V_custom', ir: vertexIR({ metaclasses: ['Named'] }) },
        ], idlookup);
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_def_2')!;
        expect(resolveIRView('s1', 'C_State', index, ctx, state.idlookup)!.viewId).toBe('V_custom');
    });
});

// Frozen shape of defaultObjectViewIR() from fb876efaa (P-2026-09-22-2105, the fill)
// until P-2026-09-24-1455 closed the list: the last shape the migration wrote
// unstamped. Hardcoded, never built from defaultObjectViewIR(): the closed list no
// longer reads the live factory, and only a literal stays put when the factory
// changes. It is the input of every unstamped delegation test below, so none of them
// turns red on a factory change (P-2026-09-24-1455). While the factory still returns
// this shape, a list that read it instead of the literal passes these tests too; the
// mutation bench of P-2026-09-24-1455 records it.
const SNAPSHOT_2026_09_22 = {
    irVersion: 'ir-1.2' as const,
    kind: 'vertex' as const,
    metaclasses: '*' as const,
    priority: 0,
    exclusive: true,
    label: 'Object (IR default)',
    shape: {
        form: 'rect' as const,
        fill: 'var(--color-inode-surface)',
        cornerRadius: 8,
        border: { color: 'var(--color-inode-border)', width: 1, style: 'solid' as const },
        labels: [
            {
                position: 'top' as const,
                source: { from: 'intrinsic' as const, prop: 'qualifiedName' },
                style: { fontSize: 14, color: 'var(--color-inode-name)', underline: true },
            },
        ],
    },
    fieldCompartments: [
        {
            id: 'attributes',
            source: { from: 'attributes' as const },
            rowFormat: { segments: [{ kind: 'name' as const }, { kind: 'literal' as const, text: ' = ' }, { kind: 'value' as const }] },
            separator: true,
        },
    ],
};

describe('isMigratedDefaultView (delegation, spec v1.2 sez. 11)', () => {
    it('marker + factory-identical structure → delegated to native rendering', () => {
        clearCompileCache();
        const ir = { ...SNAPSHOT_2026_09_22, migratedFrom: 'classic-default' } as unknown as VertexViewIR;
        const cv = compileView('V_mig_eq', ir);
        expect(isMigratedDefaultView(cv)).toBe(true);
    });
    it('marker + permuted key order → still delegated (canonical comparison)', () => {
        // Persistence round-trips may reorder keys; equality must not depend on it.
        const base = SNAPSHOT_2026_09_22;
        const permuted = {
            migratedFrom: 'classic-default',
            fieldCompartments: base.fieldCompartments,
            shape: base.shape,
            label: base.label,
            exclusive: base.exclusive,
            priority: base.priority,
            metaclasses: base.metaclasses,
            kind: base.kind,
            irVersion: base.irVersion,
        } as unknown as VertexViewIR;
        const cv = compileView('V_mig_perm', permuted);
        expect(isMigratedDefaultView(cv)).toBe(true);
    });
    it('marker + edited structure (label position changed) → interpreter, no delegation', () => {
        const edited = { ...SNAPSHOT_2026_09_22, migratedFrom: 'classic-default' } as unknown as VertexViewIR;
        edited.shape = {
            ...edited.shape,
            labels: [{ position: 'center', source: { from: 'intrinsic', prop: 'qualifiedName' } }],
        };
        const cv = compileView('V_mig_edit', edited);
        expect(isMigratedDefaultView(cv)).toBe(false);
    });
    it('factory-identical structure without marker → interpreter, no delegation', () => {
        const cv = compileView('V_nomark', SNAPSHOT_2026_09_22 as unknown as VertexViewIR);
        expect(isMigratedDefaultView(cv)).toBe(false);
    });
    it('IR_DEFAULT_OBJECT_VIEW_ID (built-in default wildcard) → delegated regardless of marker', () => {
        const cv = compileView(IR_DEFAULT_OBJECT_VIEW_ID, SNAPSHOT_2026_09_22 as unknown as VertexViewIR);
        expect(isMigratedDefaultView(cv)).toBe(true);
    });
    it('marker + authoringMetaclassPins → STILL delegated (the pin is not identity)', () => {
        // Task 1.3: the pin is authoring metadata the resolver never reads. Were it
        // part of the comparison, writing it would silently move every migrated
        // default view off native rendering — a diffuse change with no visible cause.
        const pinned = {
            ...SNAPSHOT_2026_09_22,
            migratedFrom: 'classic-default',
            authoringMetaclassPins: { State: 'ptr_B_State' },
        } as unknown as VertexViewIR;
        const cv = compileView('V_mig_pinned', pinned);
        expect(isMigratedDefaultView(cv)).toBe(true);
    });
    it('two migrated defaults differing ONLY by the pin compare equal', () => {
        // The exclusion is inside isMigratedDefaultView (canonicalize is private and
        // stays a pure key-sort), so equality is observable only through it.
        const a = {
            ...SNAPSHOT_2026_09_22,
            migratedFrom: 'classic-default',
            authoringMetaclassPins: { State: 'ptr_A_State' },
        } as unknown as VertexViewIR;
        const b = {
            ...SNAPSHOT_2026_09_22,
            migratedFrom: 'classic-default',
            authoringMetaclassPins: { State: 'ptr_B_State' },
        } as unknown as VertexViewIR;
        expect(isMigratedDefaultView(compileView('V_pin_a', a))).toBe(true);
        expect(isMigratedDefaultView(compileView('V_pin_b', b))).toBe(true);
    });
    it('marker + pin + a real edit → interpreter, no delegation (the pin does not mask edits)', () => {
        // Guard against over-excluding: the pin must not make an edited view look
        // like the factory.
        const edited = {
            ...SNAPSHOT_2026_09_22,
            migratedFrom: 'classic-default',
            authoringMetaclassPins: { State: 'ptr_B_State' },
            priority: 7,
        } as unknown as VertexViewIR;
        const cv = compileView('V_mig_pin_edit', edited);
        expect(isMigratedDefaultView(cv)).toBe(false);
    });
});

describe('isMigratedDefaultView — legacy factory snapshot (R-IRN-33 regression)', () => {
    // Frozen shape of defaultObjectViewIR() as it stood from 637a5e238 (2026-07-18,
    // the migration that first persisted it) through 400095370^ (2026-09-19,
    // immediately before the parity batch added cornerRadius/border/label
    // color+underline). Duplicated here on purpose, NOT imported from irDefaults.ts's
    // own LEGACY_OBJECT_VIEW_SNAPSHOT: if that constant were ever edited to match a
    // NEW live factory (defeating its own point), a test that imports it would still
    // pass. Pinning the literal here is what makes the test fail in that case.
    const LEGACY_SNAPSHOT = {
        irVersion: 'ir-1.2' as const,
        kind: 'vertex' as const,
        metaclasses: '*' as const,
        priority: 0,
        exclusive: true,
        label: 'Object (IR default)',
        shape: {
            form: 'rect' as const,
            labels: [
                { position: 'top' as const, source: { from: 'intrinsic' as const, prop: 'qualifiedName' } },
            ],
        },
        fieldCompartments: [
            {
                id: 'attributes',
                source: { from: 'attributes' as const },
                rowFormat: { segments: [{ kind: 'name' as const }, { kind: 'literal' as const, text: ' = ' }, { kind: 'value' as const }] },
                separator: true,
            },
        ],
    };

    it('a project migrated before the parity batch still delegates to native rendering', () => {
        const ir = { ...LEGACY_SNAPSHOT, migratedFrom: 'classic-default' } as unknown as VertexViewIR;
        const cv = compileView('V_legacy_untouched', ir);
        expect(isMigratedDefaultView(cv)).toBe(true);
    });
    // Frozen shape of defaultObjectViewIR() as it stood from 400095370 (2026-09-19,
    // the parity batch that added cornerRadius/border/label color+underline) through
    // immediately before P-2026-09-22-2105 added shape.fill. Duplicated here for the
    // SAME reason LEGACY_SNAPSHOT above is: not imported from irDefaults.ts's own
    // LEGACY_OBJECT_VIEW_SNAPSHOT_2026_09_18, so an edit to that constant to match a
    // NEW live factory cannot silently defeat this test. This is a THIRD copy of the
    // default object-view shape (LEGACY_SNAPSHOT above, LEGACY_OBJECT_VIEW_SNAPSHOT_
    // 2026_09_18 in irDefaults.ts, and this one) — the measured cost of the
    // isMigratedDefaultView identity-by-structural-equality debt (R-IRN-33's "Debito",
    // still open) surfacing a second time in one prompt.
    const SNAPSHOT_2026_09_18 = {
        irVersion: 'ir-1.2' as const,
        kind: 'vertex' as const,
        metaclasses: '*' as const,
        priority: 0,
        exclusive: true,
        label: 'Object (IR default)',
        shape: {
            form: 'rect' as const,
            cornerRadius: 8,
            border: { color: 'var(--color-inode-border)', width: 1, style: 'solid' as const },
            labels: [
                {
                    position: 'top' as const,
                    source: { from: 'intrinsic' as const, prop: 'qualifiedName' },
                    style: { fontSize: 14, color: 'var(--color-inode-name)', underline: true },
                },
            ],
        },
        fieldCompartments: [
            {
                id: 'attributes',
                source: { from: 'attributes' as const },
                rowFormat: { segments: [{ kind: 'name' as const }, { kind: 'literal' as const, text: ' = ' }, { kind: 'value' as const }] },
                separator: true,
            },
        ],
    };
    it('a view migrated between the parity batch and the fill (09-18 shape) still delegates to native rendering', () => {
        const ir = { ...SNAPSHOT_2026_09_18, migratedFrom: 'classic-default' } as unknown as VertexViewIR;
        const cv = compileView('V_09_18_untouched', ir);
        expect(isMigratedDefaultView(cv)).toBe(true);
    });
    // Frozen shape of defaultObjectViewIR() at 400095370 alone (2026-09-19 00:51 to
    // 01:02): the 09-18 shape without the label colour, which 6ee6efcd5 added eleven
    // minutes later. Duplicated here, not imported, for the same reason as the two
    // literals above (P-2026-09-24-1455).
    const SNAPSHOT_400095370 = {
        irVersion: 'ir-1.2' as const,
        kind: 'vertex' as const,
        metaclasses: '*' as const,
        priority: 0,
        exclusive: true,
        label: 'Object (IR default)',
        shape: {
            form: 'rect' as const,
            cornerRadius: 8,
            border: { color: 'var(--color-inode-border)', width: 1, style: 'solid' as const },
            labels: [
                {
                    position: 'top' as const,
                    source: { from: 'intrinsic' as const, prop: 'qualifiedName' },
                    style: { fontSize: 14, underline: true },
                },
            ],
        },
        fieldCompartments: [
            {
                id: 'attributes',
                source: { from: 'attributes' as const },
                rowFormat: { segments: [{ kind: 'name' as const }, { kind: 'literal' as const, text: ' = ' }, { kind: 'value' as const }] },
                separator: true,
            },
        ],
    };
    it('a view migrated at 400095370 (no label colour) delegates to native rendering', () => {
        const ir = { ...SNAPSHOT_400095370, migratedFrom: 'classic-default' } as unknown as VertexViewIR;
        const cv = compileView('V_400095370_untouched', ir);
        expect(isMigratedDefaultView(cv)).toBe(true);
    });
    it('an unstamped view in the 09-22 shape delegates by its frozen literal, whatever the live factory returns', () => {
        const ir = { ...SNAPSHOT_2026_09_22, migratedFrom: 'classic-default' } as unknown as VertexViewIR;
        const cv = compileView('V_09_22_untouched', ir);
        expect(isMigratedDefaultView(cv)).toBe(true);
    });
    it('a freshly migrated view (current factory shape) still delegates to native rendering', () => {
        // What VersionFixer 2.225 -> 2.226 writes since P-2026-09-24-1455: stamped.
        const ir = withMigratedHash({ ...defaultObjectViewIR(), migratedFrom: 'classic-default' }) as unknown as VertexViewIR;
        const cv = compileView('V_current_untouched', ir);
        expect(isMigratedDefaultView(cv)).toBe(true);
    });
    it('a legacy-shaped view the user then edited is NOT mistaken for untouched', () => {
        const edited = { ...LEGACY_SNAPSHOT, migratedFrom: 'classic-default' } as unknown as VertexViewIR;
        edited.shape = {
            ...edited.shape,
            labels: [{ position: 'center', source: { from: 'intrinsic', prop: 'qualifiedName' } }],
        };
        const cv = compileView('V_legacy_edited', edited);
        expect(isMigratedDefaultView(cv)).toBe(false);
    });
});

describe('isMigratedDefaultView — migratedHash stamp (P-2026-09-24-1455)', () => {
    // Every stamped input goes through withMigratedHash, the helper VersionFixer
    // 2.225 -> 2.226 calls, and through a JSON round trip, which is what a save and a
    // reload do to it. VersionFixer itself does not import in this bench (joiner).
    const persisted = <T>(x: T): T => JSON.parse(JSON.stringify(x));
    const migrated = (): VertexViewIR =>
        persisted(withMigratedHash({ ...defaultObjectViewIR(), migratedFrom: 'classic-default' })) as unknown as VertexViewIR;
    const withBorderColor = (ir: VertexViewIR, color: string): VertexViewIR =>
        ({ ...ir, shape: { ...ir.shape, border: { ...ir.shape.border, color } } }) as unknown as VertexViewIR;

    it('a stamped, untouched view delegates (the stamp stays out of the hash it is compared against)', () => {
        const ir = migrated();
        // Control: the input really is stamped, so the verdict comes from the stamp.
        expect(typeof (ir as unknown as { migratedHash?: unknown }).migratedHash).toBe('string');
        expect(isMigratedDefaultView(compileView('V_stamp_untouched', ir))).toBe(true);
    });
    it('a stamped view whose border colour was edited goes to the interpreter (the stamp is compared, not trusted)', () => {
        const edited = withBorderColor(migrated(), '#ff0000');
        expect(isMigratedDefaultView(compileView('V_stamp_edited', edited))).toBe(false);
    });
    it('a stamped view edited and then reverted by hand delegates again (decided by the current ir, not by its history)', () => {
        const born = migrated();
        const edited = withBorderColor(born, '#ff0000');
        const reverted = withBorderColor(edited, 'var(--color-inode-border)');
        // One view, three successive irs, as the canvas sees them. The compile cache is
        // cleared each time so the reverted ir is compiled as itself, not served as the
        // born one from the cache.
        clearCompileCache();
        expect(isMigratedDefaultView(compileView('V_stamp_revert', born))).toBe(true);
        clearCompileCache();
        expect(isMigratedDefaultView(compileView('V_stamp_revert', edited))).toBe(false);
        clearCompileCache();
        expect(isMigratedDefaultView(compileView('V_stamp_revert', reverted))).toBe(true);
    });
    it('a view stamped under a changed factory delegates (the stamp decides, not the live factory nor the frozen list)', () => {
        // The factory mutated in the test: what a future defaultObjectViewIR() would
        // return, today's shape with one axis changed. It matches neither the live
        // factory nor any frozen shape, so only its stamp can make it delegate.
        const future = defaultObjectViewIR();
        future.shape = { ...future.shape, cornerRadius: 6 };
        const ir = persisted(withMigratedHash({ ...future, migratedFrom: 'classic-default' })) as unknown as VertexViewIR;
        expect(isMigratedDefaultView(compileView('V_stamp_future', ir))).toBe(true);
        // Control: the same ir without its stamp is not recognized.
        const { migratedHash: _stamp, ...unstamped } = ir as unknown as Record<string, unknown>;
        expect(isMigratedDefaultView(compileView('V_stamp_future_ctrl', unstamped as unknown as VertexViewIR))).toBe(false);
    });
    it('a stamp without the migration marker does not delegate (the marker gates the stamp too)', () => {
        const { migratedFrom: _marker, ...noMarker } = migrated() as unknown as Record<string, unknown>;
        expect(isMigratedDefaultView(compileView('V_stamp_nomark', noMarker as unknown as VertexViewIR))).toBe(false);
    });
    it('a pin written after the stamp keeps it delegating, and does not mask a real edit', () => {
        const pinned = { ...migrated(), authoringMetaclassPins: { State: 'ptr_State' } } as unknown as VertexViewIR;
        expect(isMigratedDefaultView(compileView('V_stamp_pin', pinned))).toBe(true);
        const pinnedEdited = { ...pinned, priority: 7 } as VertexViewIR;
        expect(isMigratedDefaultView(compileView('V_stamp_pin_edit', pinnedEdited))).toBe(false);
    });
});

describe('structuralHash ignores ir.generated (slice D, P-2026-09-30-0255, R-IRN-33)', () => {
    // `generated` is the provenance a derivation writes on its views (irTypes.ts): it describes the ir,
    // as `migratedFrom` does, and is not part of it. The derivation stamps `generated.hash` with this
    // function, so a stamped view must hash to its stamp.
    const GEN = { by: 'derive-2', notation: 'stateMachine', role: 'node', hash: '123' };
    const persisted = <T>(x: T): T => JSON.parse(JSON.stringify(x));

    it('a view with and without generated hash alike, whatever generated holds', () => {
        const ir = defaultObjectViewIR();
        expect(structuralHash({ ...ir, generated: GEN })).toBe(structuralHash(ir));
        expect(structuralHash({ ...ir, generated: { ...GEN, hash: 'other', role: undefined } })).toBe(structuralHash(ir));
        const edge = defaultEdgeViewIR();
        expect(structuralHash({ ...edge, generated: GEN })).toBe(structuralHash(edge));
    });

    it('does not mask a real edit: the control moves the hash', () => {
        const ir = defaultObjectViewIR();
        expect(structuralHash({ ...ir, generated: GEN, priority: 7 })).not.toBe(structuralHash({ ...ir, generated: GEN }));
    });

    it('is the stamp withMigratedHash writes: generated does not enter it', () => {
        const ir = { ...defaultObjectViewIR(), migratedFrom: 'classic-default' };
        expect(withMigratedHash({ ...ir, generated: GEN }).migratedHash).toBe(withMigratedHash(ir).migratedHash);
    });

    it('a stamped migrated default that later carries generated still delegates, and an edit still does not', () => {
        const ir = persisted(withMigratedHash({ ...defaultObjectViewIR(), migratedFrom: 'classic-default' }));
        const tagged = { ...ir, generated: GEN } as unknown as VertexViewIR;
        expect(isMigratedDefaultView(compileView('V_gen_stamp', tagged))).toBe(true);
        expect(isMigratedDefaultView(compileView('V_gen_stamp_edit', { ...tagged, priority: 7 } as VertexViewIR))).toBe(false);
    });

    it('irHash is unchanged for an ir without the key, and moves with it (the compile cache keeps them apart)', () => {
        const ir = defaultObjectViewIR();
        expect(irHash(persisted(ir))).toBe(irHash(ir));
        expect(irHash({ ...ir, generated: GEN } as VertexViewIR)).not.toBe(irHash(ir));
    });
});

describe('layout persistence (discovery 2026-07-19)', () => {
    const edgeIR = (over: Partial<EdgeViewIR['edge']>): EdgeViewIR => ({
        irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['Transition'],
        edge: { source: '$src.value', target: '$tgt.value', ...over },
    });
    it('compileEdgeView: persistWaypoints defaults to true when absent', () => {
        const cv = compileEdgeView('V_pw_default', edgeIR({}));
        expect(cv.persistWaypoints).toBe(true);
    });
    it('compileEdgeView: persistWaypoints false compiles the opt-out', () => {
        const cv = compileEdgeView('V_pw_false', edgeIR({ persistWaypoints: false }));
        expect(cv.persistWaypoints).toBe(false);
    });
    it('irEdgeLayoutFromOverride: explicit handle wins over the side pin and its session-relative index is stripped', () => {
        const layout = irEdgeLayoutFromOverride({
            sourceHandle: 'right-2', sourceSide: 'left', targetSide: 'top',
        });
        expect(layout).toEqual({ sourceSide: 'right', targetSide: 'top' });
    });
    it('irEdgeLayoutFromOverride: filters malformed waypoints; null when nothing persistable remains', () => {
        const layout = irEdgeLayoutFromOverride({
            waypoints: [{ segmentIndex: 1, offset: 24 }, { bogus: true }, null] as unknown[],
        });
        expect(layout).toEqual({ waypoints: [{ segmentIndex: 1, offset: 24 }] });
        expect(irEdgeLayoutFromOverride({})).toBeNull();
        expect(irEdgeLayoutFromOverride({ sourceHandle: 'nonsense' })).toBeNull();
    });
    it('hydration precedence: session override wins, missing keys are seeded', () => {
        setIREdgeAnchorOverride('hydr_objA', { sourceSide: 'left' });
        hydrateIREdgeAnchorOverrides([
            ['hydr_objA', { sourceSide: 'right', waypoints: [{ segmentIndex: 0, offset: 10 }] }],
            ['hydr_objB', { targetSide: 'bottom' }],
        ]);
        expect(getIREdgeAnchorOverride('hydr_objA')).toEqual({ sourceSide: 'left' });
        expect(getIREdgeAnchorOverride('hydr_objB')).toEqual({ targetSide: 'bottom' });
    });
    it('hydrateCollapsed: additive seed, idempotent on already-collapsed ids', () => {
        hydrateCollapsed(['hydr_cont1']);
        hydrateCollapsed(['hydr_cont1', 'hydr_cont2']);
        expect(getCollapsedSet().has('hydr_cont1')).toBe(true);
        expect(getCollapsedSet().has('hydr_cont2')).toBe(true);
    });
});

describe('rowRenderedChildren + children compartment (Fase R2)', () => {
    /** Class/Feature/Attribute/Operation metamodel; Person owns [name, surname (Attribute), greet (Operation)]. */
    function classWorld() {
        const idlookup: Record<string, any> = {
            C_Named: { id: 'C_Named', name: 'NamedElement', extends: [] },
            C_Class: { id: 'C_Class', name: 'Class', extends: ['C_Named'] },
            C_Feature: { id: 'C_Feature', name: 'Feature', extends: ['C_Named'] },
            C_Attr: { id: 'C_Attr', name: 'Attribute', extends: ['C_Feature'] },
            C_Op: { id: 'C_Op', name: 'Operation', extends: ['C_Feature'] },
            R_owned: { id: 'R_owned', name: 'ownedFeatures', className: 'DReference', composition: true },
            person: { id: 'person', name: 'Person', instanceof: 'C_Class', features: ['v_owned'] },
            v_owned: { id: 'v_owned', instanceof: 'R_owned', values: ['a_name', 'a_surname', 'op_greet'] },
            a_name: { id: 'a_name', name: 'name', instanceof: 'C_Attr', features: [] },
            a_surname: { id: 'a_surname', name: 'surname', instanceof: 'C_Attr', features: [] },
            op_greet: { id: 'op_greet', name: 'greet', instanceof: 'C_Op', features: [] },
        };
        return { idlookup, ctx: makeDrawReadCtx(idlookup) };
    }
    const classIR = (compartments: any[]): VertexViewIR => ({
        irVersion: 'ir-1.0', kind: 'vertex', metaclasses: ['Class'],
        shape: { form: 'rect' }, fieldCompartments: compartments,
    });

    it('returns [] for a view without a children compartment', () => {
        clearCompileCache();
        const { idlookup, ctx } = classWorld();
        const cv = compileView('v_slot', classIR([{ id: 'a', source: { from: 'attributes' }, rowFormat: { segments: [{ kind: 'name' }] } }]));
        expect(rowRenderedChildren(cv, ctx, 'person', idlookup)).toEqual([]);
    });

    it('no filter → all containment children in slot order; childFilter undefined', () => {
        clearCompileCache();
        const { idlookup, ctx } = classWorld();
        const cv = compileView('v_all', classIR([{ id: 'f', source: { from: 'children' }, rowFormat: { segments: [] } }]));
        expect(cv.fieldCompartments[0].source).toBe('children');
        expect(cv.fieldCompartments[0].childFilter).toBeUndefined();
        expect(rowRenderedChildren(cv, ctx, 'person', idlookup)).toEqual(['a_name', 'a_surname', 'op_greet']);
    });

    it('isKind filter on the subtype includes only matching children (Operation excluded)', () => {
        clearCompileCache();
        const { idlookup, ctx } = classWorld();
        const cv = compileView('v_attr', classIR([
            { id: 'f', source: { from: 'children', filter: { op: 'isKind', class: 'Attribute' } }, rowFormat: { segments: [] } },
        ]));
        expect(typeof cv.fieldCompartments[0].childFilter).toBe('function');
        expect(rowRenderedChildren(cv, ctx, 'person', idlookup)).toEqual(['a_name', 'a_surname']);
    });

    it('isKind filter on a superclass includes subtypes (Attribute AND Operation are Features)', () => {
        clearCompileCache();
        const { idlookup, ctx } = classWorld();
        const cv = compileView('v_feat', classIR([
            { id: 'f', source: { from: 'children', filter: { op: 'isKind', class: 'Feature' } }, rowFormat: { segments: [] } },
        ]));
        expect(rowRenderedChildren(cv, ctx, 'person', idlookup)).toEqual(['a_name', 'a_surname', 'op_greet']);
    });

    it('two children compartments union without duplicates, first-occurrence (containment) order', () => {
        clearCompileCache();
        const { idlookup, ctx } = classWorld();
        const cv = compileView('v_two', classIR([
            { id: 'attrs', source: { from: 'children', filter: { op: 'isKind', class: 'Attribute' } }, rowFormat: { segments: [] } },
            { id: 'ops', source: { from: 'children', filter: { op: 'isKind', class: 'Operation' } }, rowFormat: { segments: [] } },
        ]));
        expect(rowRenderedChildren(cv, ctx, 'person', idlookup)).toEqual(['a_name', 'a_surname', 'op_greet']);
    });

    it('empty rowFormat.segments compiles for a children compartment (no throw)', () => {
        clearCompileCache();
        expect(() => compileView('v_empty', classIR([{ id: 'f', source: { from: 'children' }, rowFormat: { segments: [] } }]))).not.toThrow();
    });

    it('fallback: a child with no matching row view resolves null → default row view renders the name', () => {
        clearCompileCache();
        const { idlookup, ctx } = classWorld();
        const state = { viewpoint: 'VP', viewelements: ['V_row_attr'], idlookup: {
            ...idlookup,
            V_row_attr: { id: 'V_row_attr', viewpoint: 'VP', ir: { irVersion: 'ir-1.0', kind: 'row', metaclasses: ['Attribute'], template: [{ from: 'intrinsic', prop: 'name' }] } },
        } };
        const index = getIRIndex(state, 'sig_r2_fallback')!;
        expect(resolveRowView('a_name', 'C_Attr', index, ctx, state.idlookup)!.viewId).toBe('V_row_attr'); // exact row view
        expect(resolveRowView('op_greet', 'C_Op', index, ctx, state.idlookup)).toBeNull();                 // no match → caller falls back
        const def = compileRowView('def_row', defaultRowViewIR());
        expect(def.template).toHaveLength(1);
        expect(def.template[0](ctx, 'op_greet')).toBe('greet'); // intrinsic name fallback
    });
});

describe('compile di shape.padding (asse padding, 2026-08-25)', () => {
    it('assente => compiled.padding vale il default normal', () => {
        clearCompileCache();
        const cv = compileView('v_pad_absent', vertexIR({}));
        expect(cv.padding).toBe('normal');
    });

    it('autorato => il preset arriva alla compile verbatim', () => {
        clearCompileCache();
        const cv = compileView('v_pad_large', vertexIR({ shape: { form: 'rect', padding: 'large' } }));
        expect(cv.padding).toBe('large');
    });

    it('normal esplicito compila come l assenza (stessa resa, chiave inutile)', () => {
        clearCompileCache();
        const cv = compileView('v_pad_normal', vertexIR({ shape: { form: 'rect', padding: 'normal' } }));
        expect(cv.padding).toBe('normal');
    });

    it('e scalare: non entra nel dependencySet e non tocca gli altri assi', () => {
        clearCompileCache();
        const cv = compileView('v_pad_small', vertexIR({ shape: { form: 'diamond', padding: 'small', marker: 'x' } }));
        expect(cv.padding).toBe('small');
        expect(cv.dependencySet).toEqual([]);
        expect(cv.marker).not.toBeNull();
    });
});

describe('compile di shape.text (radice della cascata tipografica, 2026-08-25)', () => {
    it('assente => compiled.text undefined (nessun override sulla radice)', () => {
        clearCompileCache();
        const cv = compileView('v_text_absent', vertexIR({}));
        expect(cv.text).toBeUndefined();
    });

    it('assi scalari => valori risolti per ogni istanza', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('v_text_scalar', vertexIR({
            shape: { form: 'rect', text: { fontSize: 16, fontFamily: 'mono' } },
        }));
        expect(cv.text).toBeDefined();
        expect(cv.text!.fontSize!(ctx, 's1')).toBe(16);
        expect(cv.text!.fontFamily!(ctx, 's1')).toBe('mono');
        // Un asse non autorato resta undefined: la superficie eredita il default CSS.
        expect(cv.text!.fontWeight).toBeUndefined();
        expect(cv.text!.color).toBeUndefined();
    });

    it('asse condizionale => valore per istanza, e il predicato entra nel dependencySet', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('v_text_cond', vertexIR({
            shape: {
                form: 'rect',
                text: { fontSize: { when: { op: 'exists', path: '$isInitial.value' }, then: 18 } },
            },
        }));
        expect(cv.dependencySet).toContain('isInitial');
        expect(cv.text!.fontSize!(ctx, 's1')).toBe(18); // slot valorizzato
        expect(cv.text!.fontSize!(ctx, 's3')).toBe(0);  // nessuno slot => 0, cioe' nessun override
    });

    it('convive con lo stile della label senza confondersi con esso', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('v_text_both', vertexIR({
            shape: {
                form: 'rect',
                text: { fontSize: 16 },
                labels: [{ position: 'top', source: { from: 'intrinsic', prop: 'name' }, style: { fontSize: 20 } }],
            },
        }));
        expect(cv.text!.fontSize!(ctx, 's1')).toBe(16);
        expect(cv.labels[0].style!.fontSize!(ctx, 's1')).toBe(20);
    });
});

describe('compile di TS2, stile tipografico delle righe (2026-08-25)', () => {
    it('rowFormat.style assente => rowStyle undefined', () => {
        clearCompileCache();
        const cv = compileView('v_rowstyle_absent', vertexIR({
            fieldCompartments: [{ id: 'attrs', source: { from: 'attributes' }, rowFormat: { segments: [{ kind: 'name' }] } }],
        }));
        expect(cv.fieldCompartments[0].rowStyle).toBeUndefined();
    });

    it('rowFormat.style scalare => assi risolti sul compartimento', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('v_rowstyle_scalar', vertexIR({
            fieldCompartments: [{
                id: 'attrs',
                source: { from: 'attributes' },
                rowFormat: { segments: [{ kind: 'name' }], style: { fontSize: 11, fontStyle: 'italic' } },
            }],
        }));
        const rs = cv.fieldCompartments[0].rowStyle;
        expect(rs).toBeDefined();
        expect(rs!.fontSize!(ctx, 's1')).toBe(11);
        expect(rs!.fontStyle!(ctx, 's1')).toBe('italic');
        expect(rs!.color).toBeUndefined();
    });

    it('asse condizionale in rowFormat.style => il predicato entra nel dependencySet della view ospite', () => {
        clearCompileCache();
        const cv = compileView('v_rowstyle_cond', vertexIR({
            fieldCompartments: [{
                id: 'attrs',
                source: { from: 'attributes' },
                rowFormat: {
                    segments: [{ kind: 'name' }],
                    style: { color: { when: { op: 'exists', path: '$note.value' }, then: '#b91c1c' } },
                },
            }],
        }));
        expect(cv.dependencySet).toContain('note');
    });

    it('RowViewIR.style => compilato sulla row view, assente => undefined', () => {
        clearCompileCache();
        const { ctx } = world();
        const bold = compileRowView('r_bold', rowIR({ style: { fontWeight: 'bold' } }));
        expect(bold.style!.fontWeight!(ctx, 's1')).toBe('bold');
        const plain = compileRowView('r_plain', rowIR({}));
        expect(plain.style).toBeUndefined();
    });

    it('asse condizionale in RowViewIR.style => il predicato entra nel dependencySet della row view', () => {
        clearCompileCache();
        const { ctx } = world();
        const cr = compileRowView('r_cond', rowIR({
            style: { fontWeight: { when: { op: 'eq', left: '$isInitial.value', right: { kind: 'boolean', value: true } }, then: 'bold' } },
        }));
        expect(cr.dependencySet).toContain('isInitial');
        expect(cr.style!.fontWeight!(ctx, 's1')).toBe('bold'); // isInitial true
        expect(cr.style!.fontWeight!(ctx, 's2')).toBe('');     // isInitial false => nessun override
    });

    it('lo stile di riga entra in irHash: due IR che differiscono solo per esso non condividono la cache', () => {
        const withStyle = vertexIR({
            fieldCompartments: [{
                id: 'attrs', source: { from: 'attributes' },
                rowFormat: { segments: [{ kind: 'name' }], style: { fontSize: 11 } },
            }],
        });
        const without = vertexIR({
            fieldCompartments: [{
                id: 'attrs', source: { from: 'attributes' },
                rowFormat: { segments: [{ kind: 'name' }] },
            }],
        });
        expect(irHash(withStyle)).not.toBe(irHash(without));
        // Stessa view id, due ir diversi: la seconda compile non riusa la prima.
        clearCompileCache();
        expect(compileView('v_same_id', withStyle).fieldCompartments[0].rowStyle).toBeDefined();
        expect(compileView('v_same_id', without).fieldCompartments[0].rowStyle).toBeUndefined();
    });
});

describe('defaultSize round-trip (P-2026-09-29-1230)', () => {
    const persisted = <T>(x: T): T => JSON.parse(JSON.stringify(x));

    it('survives a save (JSON round trip) and reaches compiled.ir verbatim', () => {
        clearCompileCache();
        const ir = persisted(vertexIR({ defaultSize: { width: 120, height: 60 } }));
        expect(ir.defaultSize).toEqual({ width: 120, height: 60 });
        expect((compileView('v_dsize_rt', ir).ir as VertexViewIR).defaultSize).toEqual({ width: 120, height: 60 });
    });

    it('keeps a single axis as a single axis: the other is not materialized', () => {
        const ir = persisted(vertexIR({ defaultSize: { width: 120 } }));
        expect(ir.defaultSize).toEqual({ width: 120 });
        expect('height' in (ir.defaultSize as object)).toBe(false);
    });

    it('moves the irHash, so an edit recompiles instead of hitting the cache', () => {
        const a = vertexIR({ defaultSize: { width: 120, height: 60 } });
        const b = vertexIR({ defaultSize: { width: 200, height: 60 } });
        expect(irHash(a)).not.toBe(irHash(vertexIR({})));
        expect(irHash(a)).not.toBe(irHash(b));
    });

    it('a view whose default was set and then dropped hashes as one that never had it', () => {
        const { defaultSize: _dropped, ...rest } = vertexIR({ defaultSize: { width: 120, height: 60 } });
        expect('defaultSize' in rest).toBe(false);
        expect(irHash(rest as VertexViewIR)).toBe(irHash(vertexIR({})));
    });
});

describe('outside label: compile per position and anchor (P-2026-09-29-1245)', () => {
    const persisted = <T>(x: T): T => JSON.parse(JSON.stringify(x));
    /** One literal label at `position`, the anchor written only when given. */
    const withLabel = (position: string, anchor?: unknown): VertexViewIR => vertexIR({
        shape: {
            form: 'circle',
            labels: [{ position, ...(anchor !== undefined ? { anchor } : {}), source: { from: 'literal', text: 'p1' } }],
        } as unknown as VertexViewIR['shape'],
    });

    it('an inside position compiles as before: the position verbatim and no anchor key at all', () => {
        for (const position of ['top', 'center', 'inside', 'bottom']) {
            clearCompileCache();
            const l = compileView(`v_lout_${position}`, withLabel(position)).labels[0];
            expect(l.position, position).toBe(position);
            expect(Object.keys(l).sort(), position).toEqual(['editsName', 'position', 'style', 'text', 'visible']);
        }
    });

    it('an inside position drops a stray anchor: only outside carries one', () => {
        clearCompileCache();
        expect('anchor' in compileView('v_lout_stray', withLabel('top', 'e')).labels[0]).toBe(false);
    });

    it('outside with no anchor compiles below (s)', () => {
        clearCompileCache();
        const l = compileView('v_lout_default', withLabel('outside')).labels[0];
        expect(l.position).toBe('outside');
        expect(l.anchor).toBe('s');
    });

    it('outside with each anchor compiles that anchor, and the text is untouched', () => {
        for (const anchor of ['n', 'e', 's', 'w']) {
            clearCompileCache();
            const l = compileView(`v_lout_${anchor}`, withLabel('outside', anchor)).labels[0];
            expect(l.anchor, anchor).toBe(anchor);
            expect(l.text(makeDrawReadCtx({}), 'x'), anchor).toBe('p1');
        }
    });

    it('the render is permissive: an unknown anchor draws below instead of dropping the label (R-B9-bis)', () => {
        for (const bad of ['nw', 'north', '', null, 3]) {
            clearCompileCache();
            expect(compileView(`v_lout_bad_${String(bad)}`, withLabel('outside', bad)).labels[0].anchor, String(bad)).toBe('s');
            expect(resolveLabelAnchor(bad), String(bad)).toBe('s');
        }
        expect(resolveLabelAnchor(undefined)).toBe('s');
        expect(resolveLabelAnchor('w')).toBe('w');
    });

    it('survives a save (JSON round trip) byte-identical, and each anchor moves the irHash', () => {
        const ir = withLabel('outside', 'e');
        const saved = persisted(ir);
        expect(JSON.stringify(saved)).toBe(JSON.stringify(ir));
        clearCompileCache();
        expect(compileView('v_lout_rt', saved).labels[0].anchor).toBe('e');
        const hashes = new Set(['n', 'e', 's', 'w'].map(a => irHash(withLabel('outside', a))));
        expect(hashes.size).toBe(4);
        // Below written explicitly and below by absence render the same, but are two IRs.
        expect(irHash(withLabel('outside', 's'))).not.toBe(irHash(withLabel('outside')));
    });
});

// ---------------------------------------------------------------------------
// Slice C2 (P-2026-09-30-0150, R-VP-20): five optional keys, persisted for good (R-B9)
// ---------------------------------------------------------------------------

/** Every fixture view the lane can build without the store, by name: the three factory defaults and each
 *  catalogue preset applied to a bare vertex, as the Symbol Editor applies it. */
function c2FixtureViews(): Record<string, AnyViewIR> {
    const out: Record<string, AnyViewIR> = {
        defaultObjectViewIR: defaultObjectViewIR(), defaultRowViewIR: defaultRowViewIR(), defaultEdgeViewIR: defaultEdgeViewIR(),
    };
    for (const p of NOTATION_CATALOG) out[`preset:${p.id}`] = vertexIR({ shape: applyPresetToShape({ form: 'rect' }, p) });
    return out;
}
/** The irHash of every fixture view, measured on the C1 tip (3ec98d486, code as ddfb24dc1) before C2. */
const C2_FIXTURE_HASHES: Record<string, string> = {
    'defaultObjectViewIR': '-314148633',
    'defaultRowViewIR': '-1158849889',
    'defaultEdgeViewIR': '-732930928',
    'preset:base-rect': '482407916',
    'preset:base-rounded': '-524465073',
    'preset:base-stadium': '1124639029',
    'preset:base-ellipse': '-383863476',
    'preset:base-circle': '-1907700816',
    'preset:base-diamond': '-112831686',
    'preset:base-parallelogram': '-647933567',
    'preset:base-hexagon': '1615947368',
    'preset:base-cylinder': '2044353656',
    'preset:bpmn-start-event': '-1907700816',
    'preset:bpmn-intermediate-event': '130830642',
    'preset:bpmn-end-event': '647571570',
    'preset:bpmn-message-event': '-531433890',
    'preset:bpmn-timer-event': '-2001644148',
    'preset:bpmn-signal-event': '-1399481450',
    'preset:bpmn-error-event': '-857205372',
    'preset:bpmn-exclusive-gateway': '969879586',
    'preset:bpmn-parallel-gateway': '2047479502',
    'preset:bpmn-inclusive-gateway': '1855780860',
    'preset:bpmn-complex-gateway': '1170747920',
    'preset:bpmn-task': '-524465073',
    'preset:bpmn-service-task': '-1079518146',
    'preset:bpmn-user-task': '-2050309930',
    'preset:bpmn-script-task': '1731101310',
    'preset:bpmn-loop-task': '1490739353',
    'preset:bpmn-multi-instance-task': '916731623',
    'preset:uml-state': '-524465073',
    'preset:uml-initial-state': '2065333181',
    'preset:uml-final-state': '-672891225',
    'preset:uml-shallow-history': '230321746',
    'preset:uml-deep-history': '2055229405',
    'preset:uml-choice': '-112831686',
    'preset:uml-flow-final': '1072773208',
    'preset:uml-fork-join': '-216406663',
    'preset:uml-use-case': '-383863476',
    'preset:flow-process': '482407916',
    'preset:flow-decision': '-112831686',
    'preset:petri-place': '-1907700816',
    'preset:petri-marked-place': '-672891225',
    'preset:petri-transition': '-216406663',
    'preset:er-entity': '482407916',
    'preset:er-weak-entity': '1695007470',
    'preset:er-relationship': '-112831686',
    'preset:er-identifying-relationship': '-768030212',
    'preset:er-attribute': '-383863476',
    'preset:er-derived-attribute': '-1591158502',
    'preset:er-multivalued-attribute': '-1122144690',
    'preset:goal-goal': '1124639029',
    'preset:goal-softgoal': '1895274005',
    'preset:goal-task': '1615947368',
    'preset:goal-resource': '482407916',
    'preset:goal-actor': '-1907700816',
    'preset:goal-agent': '391996245',
    'preset:goal-role': '-1373657129',
    'preset:goal-belief': '-383863476',
    'preset:goal-obstacle': '-647933567',
};
/** The compiled shape of the defaults, key by key, measured on the C1 tip before C2. */
const C2_COMPILED_KEYS: Record<string, string[]> = {
    view: ['badges', 'borderColor', 'borderStyle', 'borderWidth', 'containment', 'cornerRadius', 'crossPaths', 'dependencySet', 'fieldCompartments', 'fill', 'form', 'formSpec', 'ir', 'kind', 'labels', 'marker', 'padding', 'predicate', 'priority', 'text', 'viewId'],
    compartment: ['id', 'rowStyle', 'segments', 'separator', 'source', 'visible'],
    label: ['editsName', 'position', 'style', 'text', 'visible'],
    labelStyle: ['color', 'fontSize', 'underline'],
    edge: ['crossPaths', 'dependencySet', 'ir', 'isObjectAsEdge', 'labelPlacement', 'labelText', 'lineColor', 'lineStyle', 'lineWidth', 'persistWaypoints', 'predicate', 'priority', 'reference', 'routing', 'sourceExpr', 'sourceIsContainer', 'targetExpr', 'targetIsContainer', 'terminations', 'viewId'],
    row: ['crossPaths', 'dependencySet', 'ir', 'kind', 'predicate', 'priority', 'style', 'template', 'viewId', 'visible'],
};

describe('C2 keys absent: an IR without them is the IR it was (R-VP-20, R-IRN-32)', () => {
    it('irHash of every fixture view is the one measured on the C1 tip', () => {
        const got = Object.fromEntries(Object.entries(c2FixtureViews()).map(([k, v]) => [k, irHash(v)]));
        expect(Object.keys(got).length).toBeGreaterThan(10);
        expect(got).toEqual(C2_FIXTURE_HASHES);
    });

    it('the compiled defaults carry no new field: the key lists measured on the C1 tip', () => {
        clearCompileCache();
        const v = compileView('c2_keys_v', defaultObjectViewIR());
        const e = compileEdgeView('c2_keys_e', { ...defaultEdgeViewIR(), edge: { labels: { center: { from: 'literal', text: 'x' } } } });
        const r = compileRowView('c2_keys_r', defaultRowViewIR());
        const got: Record<string, string[]> = {
            view: Object.keys(v).sort(),
            compartment: Object.keys(v.fieldCompartments[0]).sort(),
            label: Object.keys(v.labels[0]).sort(),
            labelStyle: Object.keys(v.labels[0].style!).sort(),
            edge: Object.keys(e).sort(),
            row: Object.keys(r).sort(),
        };
        expect(got).toEqual(C2_COMPILED_KEYS);
    });
});

/** A vertex carrying the three vertex keys, and an edge carrying the two edge keys. */
function c2Vertex(): VertexViewIR {
    return vertexIR({
        shape: {
            form: 'rounded',
            text: { textTransform: 'lowercase' },
            labels: [{ position: 'top', source: { from: 'literal', text: 'State' }, style: { fontSize: 10, letterSpacing: 0.08, textTransform: 'uppercase' } }],
        },
        fieldCompartments: [{
            id: 'attributes', source: { from: 'attributes', exclude: ['name'] },
            rowFormat: { segments: [{ kind: 'literal', text: 'attr ', style: { color: 'var(--color-inode-quiet)' } }, { kind: 'name' }, { kind: 'literal', text: ' = ' }, { kind: 'value' }] },
            separator: true,
        }],
    });
}
function c2Edge(over: Partial<EdgeViewIR['edge']> = {}): EdgeViewIR {
    return {
        irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['State'], reference: 'next',
        edge: {
            labels: {
                template: [{ from: 'literal', text: 'to ' }, { from: 'intrinsic', prop: 'name' }],
                style: { fontSize: 12, fontWeight: 'medium', color: 'var(--color-inode-quiet)', letterSpacing: 0.02 },
            },
            ...over,
        },
    };
}

describe('C2 keys present: persisted, validated, hashed apart (R-VP-20)', () => {
    it('survive a save (JSON round trip) byte-identical, validate, and compile the same', () => {
        for (const ir of [c2Vertex(), c2Edge()] as AnyViewIR[]) {
            const saved = JSON.parse(JSON.stringify(ir));
            expect(JSON.stringify(saved)).toBe(JSON.stringify(ir));
            expect(irHash(saved)).toBe(irHash(ir));
            clearCompileCache();
            expect(validateIR(`c2_rt_${ir.kind}`, saved)).toEqual({ ok: true });
        }
    });

    it('each key moves the irHash, so an edit recompiles instead of hitting the cache', () => {
        const base = vertexIR({ shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'literal', text: 'S' } }] } });
        const variants: VertexViewIR[] = [
            vertexIR({ shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'literal', text: 'S' }, style: { letterSpacing: 0.08 } }] } }),
            vertexIR({ shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'literal', text: 'S' }, style: { textTransform: 'uppercase' } }] } }),
            vertexIR({ ...base, fieldCompartments: [{ id: 'a', source: { from: 'attributes', exclude: ['name'] }, rowFormat: { segments: [{ kind: 'name' }] } }] }),
            vertexIR({ ...base, fieldCompartments: [{ id: 'a', source: { from: 'attributes' }, rowFormat: { segments: [{ kind: 'literal', text: 'a', style: { fontSize: 9 } }] } }] }),
        ];
        const hashes = new Set([base, ...variants].map(v => irHash(v)));
        expect(hashes.size).toBe(5);
        const e0 = c2Edge({ labels: { center: { from: 'literal', text: 'x' } } });
        const e1 = c2Edge({ labels: { center: { from: 'literal', text: 'x' }, template: [{ from: 'literal', text: 'x' }] } });
        const e2 = c2Edge({ labels: { center: { from: 'literal', text: 'x' }, style: {} } });
        expect(new Set([e0, e1, e2].map(irHash)).size).toBe(3);
    });
});

describe('C2 compile and resolve: letterSpacing and textTransform (R-VP-20 (1))', () => {
    it('a declared axis resolves to CSS: letter-spacing in em, text-transform verbatim', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('c2_ls', c2Vertex());
        expect(cv.labels[0].style!.letterSpacing!(ctx, 's1')).toBe(0.08);
        expect(cv.labels[0].style!.textTransform!(ctx, 's1')).toBe('uppercase');
        expect(resolveTextStyle(cv.labels[0].style, ctx, 's1')).toEqual({ fontSize: '10px', letterSpacing: '0.08em', textTransform: 'uppercase' });
        // On the node root too: the cascade carries it to every surface (irStyle.ts inherit).
        expect(resolveTextStyle(cv.text, ctx, 's1')).toEqual({ textTransform: 'lowercase' });
    });

    it('absent: no compiled axis and no CSS property', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('c2_ls_absent', vertexIR({ shape: { form: 'rect', labels: [{ position: 'top', source: { from: 'literal', text: 'S' }, style: { fontSize: 10 } }] } }));
        expect('letterSpacing' in cv.labels[0].style!).toBe(false);
        expect('textTransform' in cv.labels[0].style!).toBe(false);
        expect(resolveTextStyle(cv.labels[0].style, ctx, 's1')).toEqual({ fontSize: '10px' });
    });

    it('zero and a negative spacing are authored values and are emitted', () => {
        clearCompileCache();
        const { ctx } = world();
        for (const [n, css] of [[0, '0em'], [-0.02, '-0.02em']] as [number, string][]) {
            const cv = compileView(`c2_ls_${n}`, vertexIR({ shape: { form: 'rect', text: { letterSpacing: n } } }));
            expect(resolveTextStyle(cv.text, ctx, 's1'), String(n)).toEqual({ letterSpacing: css });
        }
    });

    it('the render is permissive: a value outside the vocabulary is not emitted, the view still compiles (R-B9-bis)', () => {
        clearCompileCache();
        const { ctx } = world();
        for (const bad of [{ letterSpacing: '0.08' }, { letterSpacing: Number.NaN }, { letterSpacing: Infinity }, { textTransform: 'capitalize' }, { textTransform: 7 }]) {
            const cv = compileView(`c2_bad_${JSON.stringify(bad)}`, vertexIR({ shape: { form: 'rect', text: bad as never } }));
            expect(resolveTextStyle(cv.text, ctx, 's1'), JSON.stringify(bad)).toBeUndefined();
        }
    });
});

describe('C2 compile: the attributes exclude and the literal segment style (R-VP-20 (2), (3))', () => {
    it('exclude is compiled onto the attributes compartment, verbatim', () => {
        clearCompileCache();
        const fc = compileView('c2_ex', c2Vertex()).fieldCompartments[0];
        expect(fc.source).toBe('attributes');
        expect(fc.exclude).toEqual(['name']);
    });

    it('absent, or on another source, no exclude key is compiled', () => {
        clearCompileCache();
        expect('exclude' in compileView('c2_ex_absent', defaultObjectViewIR()).fieldCompartments[0]).toBe(false);
        const refs = vertexIR({ fieldCompartments: [{ id: 'r', source: { from: 'references', exclude: ['next'] } as never, rowFormat: { segments: [{ kind: 'name' }] } }] });
        expect('exclude' in compileView('c2_ex_refs', refs).fieldCompartments[0]).toBe(false);
    });

    it('a literal segment style is compiled at its index; the other segments have none', () => {
        clearCompileCache();
        const { ctx } = world();
        const fc = compileView('c2_seg', c2Vertex()).fieldCompartments[0];
        expect(fc.segmentStyles).toHaveLength(4);
        expect(resolveTextStyle(fc.segmentStyles![0], ctx, 's1')).toEqual({ color: 'var(--color-inode-quiet)' });
        expect(fc.segmentStyles!.slice(1)).toEqual([undefined, undefined, undefined]);
        // The segments themselves are passed through unchanged.
        expect(fc.segments[0]).toEqual({ kind: 'literal', text: 'attr ', style: { color: 'var(--color-inode-quiet)' } });
    });

    it('no literal style, no segmentStyles key', () => {
        clearCompileCache();
        expect('segmentStyles' in compileView('c2_seg_absent', defaultObjectViewIR()).fieldCompartments[0]).toBe(false);
    });

    it('a conditional axis in a segment style extends the view\'s dependency set', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('c2_seg_cond', vertexIR({
            fieldCompartments: [{
                id: 'a', source: { from: 'attributes' },
                rowFormat: { segments: [{ kind: 'literal', text: 'x', style: { color: { when: { op: 'exists', path: '$isInitial.value' }, then: 'red' } } }] },
            }],
        }));
        expect(cv.dependencySet).toContain('isInitial');
        expect(resolveTextStyle(cv.fieldCompartments[0].segmentStyles![0], ctx, 's1')).toEqual({ color: 'red' });
        expect(resolveTextStyle(cv.fieldCompartments[0].segmentStyles![0], ctx, 's3')).toBeUndefined();
    });
});

describe('C2 compile: the edge label template and style (R-VP-20 (4), (5))', () => {
    it('the template is the centre label, segments concatenated, and wins over center', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileEdgeView('c2_tpl', c2Edge({ labels: { center: { from: 'literal', text: 'center' }, template: [{ from: 'literal', text: 'weight = ' }, { from: 'path', expr: '$tags.values[1]' }] } }));
        expect(cv.labelText!(ctx, 's1')).toBe('weight = b');
        expect(cv.dependencySet).toContain('tags');
    });

    it('an empty value draws nothing and takes its caption, the literal right before it; the other literals stay', () => {
        clearCompileCache();
        const { ctx } = world();
        const tpl = compileEdgeView('c2_tpl_empty', c2Edge({ labels: { template: [{ from: 'literal', text: 'weight = ' }, { from: 'path', expr: '$isInitial.value' }] } }));
        expect(tpl.labelText!(ctx, 's3')).toBe('');
        expect(tpl.labelText!(ctx, 's2')).toBe('weight = false');
        const stereo = compileEdgeView('c2_tpl_stereo', c2Edge({ labels: { template: [{ from: 'literal', text: '«Inhibitor»' }, { from: 'literal', text: ' weight = ' }, { from: 'path', expr: '$isInitial.value' }] } }));
        expect(stereo.labelText!(ctx, 's3')).toBe('«Inhibitor»');
        expect(stereo.labelText!(ctx, 's2')).toBe('«Inhibitor» weight = false');
        // A literal after a value is not a caption: it stays when the value is empty.
        const after = compileEdgeView('c2_tpl_after', c2Edge({ labels: { template: [{ from: 'path', expr: '$isInitial.value' }, { from: 'literal', text: ' ok' }] } }));
        expect(after.labelText!(ctx, 's3')).toBe(' ok');
    });

    it('a template of literals only always draws', () => {
        clearCompileCache();
        const { ctx } = world();
        const lit = compileEdgeView('c2_tpl_lit', c2Edge({ labels: { template: [{ from: 'literal', text: '«Dependency»' }] } }));
        expect(lit.labelText!(ctx, 's3')).toBe('«Dependency»');
    });

    it('an empty or malformed template falls back to center, permissively (R-B9-bis)', () => {
        clearCompileCache();
        const { ctx } = world();
        for (const bad of [[], {}, 'x']) {
            const cv = compileEdgeView(`c2_tpl_bad_${JSON.stringify(bad)}`, c2Edge({ labels: { center: { from: 'literal', text: 'center' }, template: bad as never } }));
            expect(cv.labelText!(ctx, 's1'), JSON.stringify(bad)).toBe('center');
        }
    });

    it('absent: the centre label as before, and no labelStyle key', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileEdgeView('c2_tpl_absent', c2Edge({ labels: { center: { from: 'intrinsic', prop: 'name' } } }));
        // The intrinsic name reads the identity slot first (model/CLAUDE.md §3.12): `idle`.
        expect(cv.labelText!(ctx, 's1')).toBe('idle');
        expect('labelStyle' in cv).toBe(false);
    });

    it('the label style is compiled, and resolves to CSS', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileEdgeView('c2_lstyle', c2Edge());
        expect(resolveTextStyle(cv.labelStyle, ctx, 's1')).toEqual({ fontSize: '12px', fontWeight: 500, color: 'var(--color-inode-quiet)', letterSpacing: '0.02em' });
    });

    it('irEdgeViews carries the resolved style on data.irLabelStyle, and the template text on the label', () => {
        const { idlookup, edges } = edgeWorld();
        const state = { viewpoint: 'VP', viewelements: ['V_c2'], idlookup: { ...idlookup, V_c2: { id: 'V_c2', viewpoint: 'VP', ir: c2Edge() } } };
        const ctx = makeDrawReadCtx(state.idlookup);
        const index = getIRIndex(state, 'sig_edge_c2')!;
        const de = decorateReferenceEdges(edges as any, new Map([['V1', 's1'], ['V2', 's2'], ['Vt', 't1']]), index, ctx, state.idlookup);
        const next = de.find(e => e.id === 'e_next')!;
        expect(next.label).toBe('to S1');
        expect((next.data as any).irLabelText).toBe('to S1');
        expect((next.data as any).irLabelStyle).toEqual({ fontSize: '12px', fontWeight: 500, color: 'var(--color-inode-quiet)', letterSpacing: '0.02em' });
    });

    it('irEdgeViews: a declared empty style is still the halo label ({}); no style, no irLabelStyle key at all', () => {
        const { idlookup, edges } = edgeWorld();
        const views = { V_c2a: c2Edge({ labels: { center: { from: 'literal', text: 'n' }, style: {} } }), V_c2b: c2Edge({ labels: { center: { from: 'literal', text: 'n' } } }) };
        for (const [vid, ir] of Object.entries(views)) {
            const state = { viewpoint: 'VP', viewelements: [vid], idlookup: { ...idlookup, [vid]: { id: vid, viewpoint: 'VP', ir } } };
            const ctx = makeDrawReadCtx(state.idlookup);
            const de = decorateReferenceEdges(edges as any, new Map([['V1', 's1'], ['V2', 's2'], ['Vt', 't1']]), getIRIndex(state, `sig_${vid}`)!, ctx, state.idlookup);
            const data = de.find(e => e.id === 'e_next')!.data as any;
            if (vid === 'V_c2a') expect(data.irLabelStyle).toEqual({});
            else expect('irLabelStyle' in data).toBe(false);
        }
    });
});

/**
 * R-GV invariant (P-2026-10-10-0105 S1): a graphVertex view that declares none of the R-GV keys compiles and
 * builds its containment model exactly as before the slice. Written and run green on the code BEFORE the slice
 * (HEAD b7d131729), then kept green after it: the literals below are what that code produced.
 */
describe('graphVertex without R-GV keys: compile and containment unchanged (R-GV invariant)', () => {
    const COMPILED_KEYS = ['badges', 'borderColor', 'borderStyle', 'borderWidth', 'containment', 'cornerRadius',
        'crossPaths', 'dependencySet', 'fieldCompartments', 'fill', 'form', 'formSpec', 'ir', 'kind', 'labels',
        'marker', 'padding', 'predicate', 'priority', 'text', 'viewId'];
    const CONTAINMENT_KEYS = ['childFilter', 'collapsedBadge', 'collapsedFill', 'collapsedForm', 'collapsible'];
    const fixtures: Array<[string, GraphVertexViewIR]> = [
        ['gv_region', { irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Region'], shape: { form: 'rect' }, containment: { collapsible: true } }],
        ['gv_collapsed', {
            irVersion: '1.2', kind: 'graphVertex', metaclasses: ['B'],
            shape: { form: 'rounded', fill: '#ffffff', labels: [{ position: 'center', source: { from: 'intrinsic', prop: 'name' } }] },
            containment: { collapsible: true, collapsed: { form: 'cylinder', fill: '#eeeeee', badge: { icon: 'x', position: 'tr', visible: true } } },
        }],
        ['gv_package', {
            irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Package'],
            shape: { form: 'rect', labels: [{ position: 'top', source: { from: 'path', expr: '$name.value' } }] },
            containment: { childFilter: { op: 'isKind', class: 'State' } },
        }],
        ['gv_bare', { irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Pkg'], shape: { form: 'rect' } } as unknown as GraphVertexViewIR],
    ];

    it('compiles to the same key lists, dependency set and containment values', () => {
        clearCompileCache();
        const { ctx } = world();
        for (const [id, ir] of fixtures) {
            const cv = compileView(id, ir);
            expect(Object.keys(cv).sort(), id).toEqual(COMPILED_KEYS);
            expect(Object.keys(cv.containment!).sort(), id).toEqual(CONTAINMENT_KEYS);
            expect(cv.visible, id).toBeUndefined();
            expect(cv.crossPaths, id).toEqual([]);
            expect(cv.labels.map(l => Object.keys(l).sort()), id).toEqual((ir.shape.labels ?? []).map(() => ['editsName', 'position', 'style', 'text', 'visible']));
        }
        const [region, collapsed, pkg, bare] = fixtures.map(([id, ir]) => compileView(id, ir));
        expect(region.dependencySet).toEqual([]);
        expect(pkg.dependencySet).toEqual(['name']);
        expect(region.containment!.collapsible).toBe(true);
        expect(bare.containment!.collapsible).toBe(true);
        expect(region.containment!.collapsedForm).toBeNull();
        expect(collapsed.containment!.collapsedForm!(ctx, 's1')).toBe('cylinder');
        expect(collapsed.containment!.collapsedFill!(ctx, 's1')).toBe('#eeeeee');
        expect(collapsed.containment!.collapsedBadge!.icon(ctx, 's1')).toBe('x');
        expect(pkg.containment!.childFilter(ctx, 's1')).toBe(true);
        expect(pkg.containment!.childFilter(ctx, 's2')).toBe(true);   // FinalState is a State
        expect(region.containment!.childFilter(ctx, 's1')).toBe(true);
    });

    it('builds the same containment model on the composition world', () => {
        const { model } = containmentWorld();
        expect([...model.containers.keys()]).toEqual(['r1', 'r2']);
        expect([...model.containers.values()]).toEqual([
            { objectId: 'r1', vertexId: 'Vr1', collapsible: true },
            { objectId: 'r2', vertexId: 'Vr2', collapsible: true },
        ]);
        expect([...model.childrenOf.entries()]).toEqual([['r1', ['s_a', 's_b']], ['r2', ['s_c']]]);
        expect([...model.parentOf.entries()]).toEqual([['s_a', 'r1'], ['s_b', 'r1'], ['s_c', 'r2']]);
        expect([...model.containerOf!.entries()]).toEqual([['s_a', 'r1'], ['s_b', 'r1'], ['s_c', 'r2']]);
        expect([...model.objByVertex.entries()]).toEqual([['Vr1', 'r1'], ['Vr2', 'r2'], ['Va', 's_a'], ['Vb', 's_b'], ['Vc', 's_c'], ['Vx', 'ext']]);
    });
});

/** The OMG BPMN 2.0 views of the discovery report §G2 and the spec addendum 2026-10-10 §10 (R-GV, S1 fixture). */
const BPMN_VIEWS: Record<string, AnyViewIR> = {
    V_process: { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['Process'], exclusive: true, label: 'Process (not drawn)', visible: false, shape: { form: 'rect' } },
    V_laneset: { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['LaneSet'], exclusive: true, label: 'LaneSet (not drawn)', visible: false, shape: { form: 'rect' } },
    V_pool_lanes: {
        irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Participant'], exclusive: true, label: 'Pool with lanes', priority: 1,
        predicate: { op: 'not', arg: { op: 'empty', path: '$processRef.value.$laneSets.values' } },
        shape: { form: 'rect', fill: '#ffffff', border: { width: 1.5 },
            labels: [{ position: 'header', orientation: 'vertical', source: { from: 'intrinsic', prop: 'name' } }] },
        containment: {
            children: '$processRef.value.$laneSets.values[0].$lanes.values',
            childFilter: { op: 'isKind', class: 'Lane' },
            layout: { mode: 'partitions', axis: 'vertical', header: { side: 'w', size: 30 } },
            membership: { mode: 'forbid' }, edges: 'hide', collapsible: false,
        },
    },
    V_pool_free: {
        irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Participant'], exclusive: true, label: 'Pool without lanes',
        shape: { form: 'rect', fill: '#ffffff', border: { width: 1.5 },
            labels: [{ position: 'header', orientation: 'vertical', source: { from: 'intrinsic', prop: 'name' } }] },
        containment: {
            children: '$processRef.value.$flowElements.values',
            childFilter: { op: 'isKind', class: 'FlowNode' },
            layout: { mode: 'free', header: { side: 'w', size: 30 } },
            membership: { mode: 'reparent' }, edges: 'hide', collapsible: true,
        },
    },
    V_lane: {
        irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Lane'], exclusive: true, label: 'Lane',
        shape: { form: 'rect', fill: '#ffffff', border: { width: 1 },
            labels: [{ position: 'header', orientation: 'vertical', source: { from: 'intrinsic', prop: 'name' } }] },
        containment: {
            children: '$flowNodeRefs.values',
            childFilter: { op: 'isKind', class: 'FlowNode' },
            layout: { mode: 'free', header: { side: 'w', size: 30 } },
            membership: { mode: 'reference', create: { ownerKind: 'Process', feature: 'flowElements' } },
            edges: 'hide', collapsible: false,
        },
    },
    V_lane_sub: {
        irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Lane'], exclusive: true, label: 'Lane with sub-lanes', priority: 1,
        predicate: { op: 'exists', path: '$childLaneSet.value' },
        shape: { form: 'rect', fill: '#ffffff', border: { width: 1 },
            labels: [{ position: 'header', orientation: 'vertical', source: { from: 'intrinsic', prop: 'name' } }] },
        containment: {
            children: '$childLaneSet.value.$lanes.values',
            childFilter: { op: 'isKind', class: 'Lane' },
            layout: { mode: 'partitions', axis: 'vertical', header: { side: 'w', size: 30 } },
            membership: { mode: 'forbid' }, edges: 'hide', collapsible: false,
        },
    },
    V_task: { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['Task'], exclusive: true, label: 'Task',
        shape: { form: 'rounded', labels: [{ position: 'center', source: { from: 'intrinsic', prop: 'name' } }] } },
    V_start: { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['StartEvent'], exclusive: true, label: 'Start event',
        defaultSize: { width: 36, height: 36 },
        shape: { form: 'circle', border: { width: 1.5 }, labels: [{ position: 'outside', anchor: 's', source: { from: 'intrinsic', prop: 'name' } }] } },
    V_end: { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['EndEvent'], exclusive: true, label: 'End event',
        defaultSize: { width: 36, height: 36 },
        shape: { form: 'circle', border: { width: 3 }, labels: [{ position: 'outside', anchor: 's', source: { from: 'intrinsic', prop: 'name' } }] } },
    V_xor: { irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['ExclusiveGateway'], exclusive: true, label: 'Exclusive gateway',
        defaultSize: { width: 50, height: 50 },
        shape: { form: 'diamond', marker: 'x', labels: [{ position: 'outside', anchor: 'n', source: { from: 'intrinsic', prop: 'name' } }] } },
    V_seqflow: { irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['SequenceFlow'], exclusive: true, label: 'Sequence flow',
        edge: { source: '$sourceRef.value', target: '$targetRef.value', line: { style: 'solid', width: 1.5 },
            terminations: { targetEnd: 'closedArrow' }, routing: 'orthogonal', labels: { center: { from: 'intrinsic', prop: 'name' } } } },
    V_msgflow: { irVersion: 'ir-1.2', kind: 'edge', metaclasses: ['MessageFlow'], exclusive: true, label: 'Message flow',
        edge: { source: '$sourceRef.value', target: '$targetRef.value', line: { style: 'dashed', width: 1 },
            terminations: { sourceEnd: 'hollowCircle', targetEnd: 'openArrow' }, routing: 'orthogonal', labels: { center: { from: 'intrinsic', prop: 'name' } } } },
};

/**
 * BPMN world in the root form (R-GV-10): every object has a vertex. One pool, one process, one LaneSet with lanes
 * L1 and L2. L1 lists t1 and g1, L2 lists t2 and t1 (t1 is claimed twice); t3 is in no lane; sf1 is a SequenceFlow;
 * `nested` sits in flowElements with no vertex. `nodeOrder` is the canvas order.
 */
function bpmnWorld(sig: string, opts: { nodeOrder?: string[]; extraViews?: Record<string, AnyViewIR>; patch?: Record<string, any> } = {}) {
    const cls = (id: string, name: string, ext: string[] = []) => ({ id, name, extends: ext });
    const ref = (id: string, name: string, composition: boolean) => ({ id, name, className: 'DReference', composition });
    const obj = (id: string, c: string, features: string[] = []) => ({ id, name: id, instanceof: c, features });
    const slot = (id: string, r: string, values: unknown[]) => ({ id, instanceof: r, values });
    const idlookup: Record<string, any> = {
        C_Participant: cls('C_Participant', 'Participant'), C_Process: cls('C_Process', 'Process'),
        C_LaneSet: cls('C_LaneSet', 'LaneSet'), C_Lane: cls('C_Lane', 'Lane'),
        C_FlowElement: cls('C_FlowElement', 'FlowElement'), C_FlowNode: cls('C_FlowNode', 'FlowNode', ['C_FlowElement']),
        C_Task: cls('C_Task', 'Task', ['C_FlowNode']), C_Xor: cls('C_Xor', 'ExclusiveGateway', ['C_FlowNode']),
        C_SeqFlow: cls('C_SeqFlow', 'SequenceFlow', ['C_FlowElement']),
        R_processRef: ref('R_processRef', 'processRef', false), R_flowElements: ref('R_flowElements', 'flowElements', true),
        R_laneSets: ref('R_laneSets', 'laneSets', true), R_lanes: ref('R_lanes', 'lanes', true),
        R_flowNodeRefs: ref('R_flowNodeRefs', 'flowNodeRefs', false), R_childLaneSet: ref('R_childLaneSet', 'childLaneSet', true),
        pool: obj('pool', 'C_Participant', ['s_pool_proc']), s_pool_proc: slot('s_pool_proc', 'R_processRef', ['proc']),
        proc: obj('proc', 'C_Process', ['s_proc_fe', 's_proc_ls']),
        s_proc_fe: slot('s_proc_fe', 'R_flowElements', ['t1', 't2', 't3', 'g1', 'sf1', 'nested']),
        s_proc_ls: slot('s_proc_ls', 'R_laneSets', ['ls']),
        ls: obj('ls', 'C_LaneSet', ['s_ls_lanes']), s_ls_lanes: slot('s_ls_lanes', 'R_lanes', ['L1', 'L2']),
        L1: obj('L1', 'C_Lane', ['s_L1_refs']), s_L1_refs: slot('s_L1_refs', 'R_flowNodeRefs', ['t1', 'g1']),
        L2: obj('L2', 'C_Lane', ['s_L2_refs']), s_L2_refs: slot('s_L2_refs', 'R_flowNodeRefs', ['t2', 't1']),
        t1: obj('t1', 'C_Task'), t2: obj('t2', 'C_Task'), t3: obj('t3', 'C_Task'), g1: obj('g1', 'C_Xor'),
        sf1: obj('sf1', 'C_SeqFlow'), nested: obj('nested', 'C_Task'),
        ...(opts.patch ?? {}),
    };
    const objects = ['pool', 'proc', 'ls', 'L1', 'L2', 't1', 't2', 't3', 'g1', 'sf1'];
    for (const o of objects) idlookup['V' + o] = { id: 'V' + o, model: o };
    const order = opts.nodeOrder ?? objects;
    const nodes: any[] = order.map(o => ({ id: 'V' + o, type: 'objectNode', position: { x: 0, y: 0 }, data: {} }));
    const views = { ...BPMN_VIEWS, ...(opts.extraViews ?? {}) };
    for (const [vid, ir] of Object.entries(views)) idlookup[vid] = { id: vid, viewpoint: 'VP', ir };
    const state = { viewpoint: 'VP', viewelements: Object.keys(views), idlookup };
    const ctx = makeDrawReadCtx(idlookup);
    const index = getIRIndex(state, sig)!;
    const model = buildContainmentModel(nodes as any, idlookup, index, ctx);
    return { idlookup, ctx, index, model, nodes };
}

describe('R-GV keys compile (spec addendum 2026-10-10 §2)', () => {
    const gv = (containment: any, extra: any = {}): GraphVertexViewIR => ({
        irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Lane'], shape: { form: 'rect' }, containment, ...extra,
    });
    it('compiles a declared channel into steps and adds its features to the dependency set', () => {
        clearCompileCache();
        const cv = compileView('gv_ch', gv({ children: '$processRef.value.$laneSets.values[0].$lanes.values' }));
        expect(cv.containment!.channel).toEqual({
            expr: '$processRef.value.$laneSets.values[0].$lanes.values',
            steps: [{ feature: 'processRef', take: 'value' }, { feature: 'laneSets', take: 0 }, { feature: 'lanes', take: 'values' }],
        });
        expect(cv.dependencySet).toEqual(['processRef', 'laneSets', 'lanes']);
        expect(cv.crossPaths.length).toBe(1);
    });
    it('throws on a channel that is not a PathExpr, as a bad label path does', () => {
        clearCompileCache();
        expect(() => compileView('gv_bad', gv({ children: 'container' }))).toThrow(/invalid PathExpr step/);
        expect(() => compileView('gv_bad2', gv({ children: '$a.value?.$b' }))).toThrow(/forbidden construct/);
    });
    it('ignores an empty or non-string channel (absent)', () => {
        clearCompileCache();
        expect('channel' in compileView('gv_e1', gv({ children: '' })).containment!).toBe(false);
        expect('channel' in compileView('gv_e2', gv({ children: 3 })).containment!).toBe(false);
    });
    it('normalizes layout permissively and keeps declared values', () => {
        clearCompileCache();
        expect(compileView('gv_l1', gv({ layout: { mode: 'partitions', axis: 'horizontal', header: { side: 'n', size: 28 }, padding: 6 } })).containment!.layout)
            .toEqual({ mode: 'partitions', axis: 'horizontal', header: { side: 'n', size: 28 }, padding: 6 });
        expect(compileView('gv_l2', gv({ layout: { mode: 'grid', axis: 'diagonal', header: { side: 'e', size: 10 }, padding: -1 } })).containment!.layout)
            .toEqual({ mode: 'free', axis: 'vertical', header: null, padding: 0 });
        expect(compileView('gv_l3', gv({ layout: { mode: 'free', header: { side: 'w', size: 0 } } })).containment!.layout!.header).toBeNull();
        expect(compileView('gv_l4', gv({ layout: { mode: 'free', header: { side: 'w', size: Infinity } } })).containment!.layout!.header).toBeNull();
        expect(compileView('gv_l5', gv({ layout: 'partitions' })).containment!.layout).toBeUndefined();
    });
    it('keeps frame only as self on free and separator only as dashed on partitions, else leaves the key out (S2b)', () => {
        clearCompileCache();
        expect(compileView('gv_f1', gv({ layout: { mode: 'free', frame: 'self', padding: 16 } })).containment!.layout)
            .toEqual({ mode: 'free', axis: 'vertical', header: null, padding: 16, frame: 'self' });
        expect(compileView('gv_f2', gv({ layout: { mode: 'free', frame: 'hull' } })).containment!.layout).toEqual({ mode: 'free', axis: 'vertical', header: null, padding: 0 });
        expect(compileView('gv_f3', gv({ layout: { mode: 'partitions', frame: 'self' } })).containment!.layout!.frame).toBeUndefined();
        expect(compileView('gv_f4', gv({ layout: { mode: 'free', frame: 'other' } })).containment!.layout!.frame).toBeUndefined();
        expect(compileView('gv_s1', gv({ layout: { mode: 'partitions', separator: 'dashed' } })).containment!.layout)
            .toEqual({ mode: 'partitions', axis: 'vertical', header: null, padding: 0, separator: 'dashed' });
        expect(compileView('gv_s2', gv({ layout: { mode: 'partitions', separator: 'solid' } })).containment!.layout!.separator).toBeUndefined();
        expect(compileView('gv_s3', gv({ layout: { mode: 'free', separator: 'dashed' } })).containment!.layout!.separator).toBeUndefined();
    });
    it('keeps content only as above on vertical partitions, else leaves the key out (R-GV-19)', () => {
        clearCompileCache();
        expect(compileView('gv_c1', gv({ layout: { mode: 'partitions', content: 'above' } })).containment!.layout)
            .toEqual({ mode: 'partitions', axis: 'vertical', header: null, padding: 0, content: 'above' });
        expect(compileView('gv_c2', gv({ layout: { mode: 'partitions', axis: 'horizontal', content: 'above' } })).containment!.layout!.content).toBeUndefined();
        expect(compileView('gv_c3', gv({ layout: { mode: 'free', content: 'above' } })).containment!.layout!.content).toBeUndefined();
        expect(compileView('gv_c4', gv({ layout: { mode: 'partitions', content: 'below' } })).containment!.layout!.content).toBeUndefined();
    });
    it('normalizes membership permissively and keeps a well-formed create', () => {
        clearCompileCache();
        expect(compileView('gv_m1', gv({ membership: { mode: 'reference', create: { ownerKind: 'Process', feature: 'flowElements' } } })).containment!.membership)
            .toEqual({ mode: 'reference', create: { ownerKind: 'Process', feature: 'flowElements' } });
        expect(compileView('gv_m2', gv({ membership: { mode: 'teleport', create: { ownerKind: '', feature: 'x' } } })).containment!.membership)
            .toEqual({ mode: 'none' });
        expect(compileView('gv_m3', gv({ membership: { mode: 'forbid', create: { ownerKind: 'P' } } })).containment!.membership)
            .toEqual({ mode: 'forbid' });
        expect(compileView('gv_m4', gv({ membership: null })).containment!.membership).toBeUndefined();
    });
    it('keeps a known edges value only', () => {
        clearCompileCache();
        expect(compileView('gv_x1', gv({ edges: 'hide' })).containment!.edges).toBe('hide');
        expect(compileView('gv_x2', gv({ edges: 'show' })).containment!.edges).toBe('show');
        expect('edges' in compileView('gv_x3', gv({ edges: 'none' })).containment!).toBe(false);
    });
    it('compiles visible on a graphVertex (R-GV-9)', () => {
        clearCompileCache();
        const { ctx } = world();
        const cv = compileView('gv_vis', gv({}, { visible: false }));
        expect(cv.visible!(ctx, 's1')).toBe(false);
        const cond = compileView('gv_vis2', gv({}, { visible: { when: { op: 'eq', left: '$isInitial.value', right: { kind: 'boolean', value: true } }, then: true, else: false } }));
        expect(cond.visible!(ctx, 's1')).toBe(true);
        expect(cond.visible!(ctx, 's2')).toBe(false);
        expect(cond.dependencySet).toEqual(['isInitial']);
    });
    it('sets a header label orientation only when known and on a header label', () => {
        clearCompileCache();
        const shape = (labels: any[]) => ({ irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Lane'], shape: { form: 'rect', labels }, containment: { layout: { mode: 'free', header: { side: 'w', size: 30 } } } }) as GraphVertexViewIR;
        const lit = { from: 'literal', text: 'L' } as const;
        const cv = compileView('gv_o', shape([
            { position: 'header', orientation: 'vertical', source: lit },
            { position: 'header', source: lit },
            { position: 'header', orientation: 'sideways', source: lit },
            { position: 'top', orientation: 'vertical', source: lit },
        ]));
        expect(cv.labels.map(l => l.orientation)).toEqual(['vertical', undefined, undefined, undefined]);
        expect('orientation' in cv.labels[1]).toBe(false);
        expect(cv.labels[0].position).toBe('header');
    });
});

describe('R-GV children channel and single visual parent (irContainment)', () => {
    it('resolves the pool channel through processRef, laneSets[0] and lanes, and the lanes through flowNodeRefs', () => {
        const { model } = bpmnWorld('sig_gv_bpmn_1');
        expect([...model.containers.keys()]).toEqual(['pool', 'L1', 'L2']);
        expect(model.childrenOf.get('pool')).toEqual(['L1', 'L2']);
        expect(model.parentOf.get('L1')).toBe('pool');
        expect(model.parentOf.get('L2')).toBe('pool');
    });
    it('records what a single-hop channel slot holds before the filter (S3), and nothing for a multi-hop one', () => {
        const patch = { s_L1_refs: { id: 's_L1_refs', instanceof: 'R_flowNodeRefs', values: ['t1', 'g1', 'sf1'] } };
        const { model } = bpmnWorld('sig_gv_ch_values', { patch });
        expect(model.childrenOf.get('L1')).toEqual(['t1', 'g1']);
        expect([...(model.containers.get('L1')!.channelValues ?? [])]).toEqual(['t1', 'g1', 'sf1']);
        expect(model.containers.get('pool')!.channelValues).toBeUndefined();
    });
    it('gives a twice-claimed node to the first claimant in canvas order when the depths tie', () => {
        const a = bpmnWorld('sig_gv_bpmn_2a').model;
        expect(a.parentOf.get('t1')).toBe('L1');
        expect(a.childrenOf.get('L1')).toEqual(['t1', 'g1']);
        expect(a.childrenOf.get('L2')).toEqual(['t2']);
        expect([...a.multiClaimed!.entries()]).toEqual([['t1', ['L1', 'L2']]]);
        const b = bpmnWorld('sig_gv_bpmn_2b', { nodeOrder: ['pool', 'proc', 'ls', 'L2', 'L1', 't1', 't2', 't3', 'g1', 'sf1'] }).model;
        expect(b.parentOf.get('t1')).toBe('L2');
        expect(b.childrenOf.get('L2')).toEqual(['t2', 't1']);
        expect(b.childrenOf.get('L1')).toEqual(['g1']);
        expect([...b.multiClaimed!.entries()]).toEqual([['t1', ['L2', 'L1']]]);
    });
    it('gives a node to the innermost claimant whatever the canvas order (a parent lane and its sub-lane)', () => {
        // Lp lists t1 in flowNodeRefs and owns a childLaneSet whose lane S1 lists t1 too. Lp's view is the leaf view
        // here (V_lane_sub is dropped), so both Lp and S1 claim t1: S1 is deeper and wins, even before Lp on canvas.
        const patch = {
            s_ls_lanes: { id: 's_ls_lanes', instanceof: 'R_lanes', values: ['Lp'] },
            Lp: { id: 'Lp', name: 'Lp', instanceof: 'C_Lane', features: ['s_Lp_refs', 's_Lp_cls'] },
            s_Lp_refs: { id: 's_Lp_refs', instanceof: 'R_flowNodeRefs', values: ['t1', 'S1'] },
            s_Lp_cls: { id: 's_Lp_cls', instanceof: 'R_childLaneSet', values: ['cls'] },
            cls: { id: 'cls', name: 'cls', instanceof: 'C_LaneSet', features: ['s_cls_lanes'] },
            s_cls_lanes: { id: 's_cls_lanes', instanceof: 'R_lanes', values: ['S1'] },
            S1: { id: 'S1', name: 'S1', instanceof: 'C_Lane', features: ['s_S1_refs'] },
            s_S1_refs: { id: 's_S1_refs', instanceof: 'R_flowNodeRefs', values: ['t1'] },
            VLp: { id: 'VLp', model: 'Lp' }, VS1: { id: 'VS1', model: 'S1' },
        };
        const extraViews = { V_lane: { ...(BPMN_VIEWS.V_lane as GraphVertexViewIR), containment: { ...(BPMN_VIEWS.V_lane as GraphVertexViewIR).containment, childFilter: undefined } } } as Record<string, AnyViewIR>;
        const views = { ...BPMN_VIEWS, ...extraViews };
        delete (views as any).V_lane_sub;
        const run = (sig: string, order: string[]) => {
            const idlookup: Record<string, any> = { ...bpmnWorld(sig + '_base').idlookup, ...patch };
            for (const k of Object.keys(idlookup)) if (idlookup[k]?.viewpoint === 'VP') delete idlookup[k];
            for (const [vid, ir] of Object.entries(views)) idlookup[vid] = { id: vid, viewpoint: 'VP', ir };
            const state = { viewpoint: 'VP', viewelements: Object.keys(views), idlookup };
            const nodes = order.map(o => ({ id: 'V' + o, type: 'objectNode', position: { x: 0, y: 0 }, data: {} }));
            return buildContainmentModel(nodes as any, idlookup, getIRIndex(state, sig)!, makeDrawReadCtx(idlookup));
        };
        for (const [sig, order] of [['sig_gv_inner_a', ['pool', 'Lp', 'S1', 't1']], ['sig_gv_inner_b', ['S1', 't1', 'Lp', 'pool']]] as const) {
            const m = run(sig, [...order]);
            expect(m.parentOf.get('Lp'), sig).toBe('pool');
            expect(m.parentOf.get('S1'), sig).toBe('Lp');
            expect(m.parentOf.get('t1'), sig).toBe('S1');
            expect(m.multiClaimed!.get('t1'), sig).toEqual(order.indexOf('Lp') < order.indexOf('S1') ? ['Lp', 'S1'] : ['S1', 'Lp']);
        }
    });
    it('a container listing itself or a node twice claims it once, and does not lose its rank', () => {
        // The pool claims no lane here, so L1 and L2 are both roots (depth 0). L1 lists itself and t1 twice; L2 lists
        // t1. A self-claim must not make L1 a claimed container (it would drop to depth -1 and lose t1 to L2).
        const patch = {
            s_ls_lanes: { id: 's_ls_lanes', instanceof: 'R_lanes', values: [] },
            s_L1_refs: { id: 's_L1_refs', instanceof: 'R_flowNodeRefs', values: ['L1', 't1', 't1', 'g1'] },
            s_L2_refs: { id: 's_L2_refs', instanceof: 'R_flowNodeRefs', values: ['t1'] },
        };
        const extraViews = { V_lane: { ...(BPMN_VIEWS.V_lane as GraphVertexViewIR), containment: { children: '$flowNodeRefs.values' } } } as Record<string, AnyViewIR>;
        const { model } = bpmnWorld('sig_gv_self_dup', { patch, extraViews });
        expect(model.parentOf.get('t1')).toBe('L1');
        expect(model.parentOf.has('L1')).toBe(false);
        expect(model.childrenOf.get('L1')).toEqual(['t1', 'g1']);
        expect([...model.multiClaimed!.entries()]).toEqual([['t1', ['L1', 'L2']]]);
    });
    it('lists unclaimed flow nodes: in the process, with a node, passing the lane filter, in no lane', () => {
        const { model } = bpmnWorld('sig_gv_bpmn_3');
        // t3 is in no lane; sf1 fails isKind FlowNode; nested has no vertex; t1, t2, g1 are claimed.
        expect([...model.unclaimed!]).toEqual(['t3']);
    });
    it('exposes the slots every declared channel reads, hops included', () => {
        const { model } = bpmnWorld('sig_gv_bpmn_4');
        expect([...model.channelSlots!].sort()).toEqual(['s_L1_refs', 's_L2_refs', 's_ls_lanes', 's_pool_proc', 's_proc_ls'].sort());
    });
    it('a default composition channel contributes no unclaimed even where its child is listed by another owner', () => {
        // Malformed on purpose: s_a sits in r1's composition slot and in the slot of `owner`, a plain object walked
        // first, whose slot also lists s_x. A declared channel would report s_x; the default channel of r1 must not.
        const base = containmentWorld().idlookup;
        const idlookup: Record<string, any> = {
            ...base,
            C_Owner: { id: 'C_Owner', name: 'Owner', extends: [] },
            owner: { id: 'owner', name: 'owner', instanceof: 'C_Owner', features: ['vo'] },
            vo: { id: 'vo', instanceof: 'R_states', values: ['s_a', 's_x'] },
            s_x: { id: 's_x', name: 'X', instanceof: 'C_State', features: [] },
            Vo: { id: 'Vo', model: 'owner' }, Vsx: { id: 'Vsx', model: 's_x' },
        };
        const nodes = ['Vo', 'Vr1', 'Vr2', 'Va', 'Vb', 'Vc', 'Vsx'].map(id => ({ id, type: 'objectNode', position: { x: 0, y: 0 }, data: {} }));
        const state = { viewpoint: 'VP', viewelements: ['V_region'], idlookup };
        const m = buildContainmentModel(nodes as any, idlookup, getIRIndex(state, 'sig_gv_default_unclaimed')!, makeDrawReadCtx(idlookup));
        expect(m.containerOf!.get('s_a')).toBe('owner');
        expect(m.unclaimed!.size).toBe(0);
    });
    it('a default composition channel contributes no unclaimed and no slots', () => {
        const { model } = containmentWorld();
        expect(model.unclaimed!.size).toBe(0);
        expect(model.channelSlots!.size).toBe(0);
        expect(model.multiClaimed!.size).toBe(0);
    });
    it('breaks a claim cycle: one link is left out, and computeHidden and liftEndpoint terminate', () => {
        // L1 lists L2, L2 lists L1 (a malformed reference channel): no root reaches them; the second link is refused.
        const patch = {
            s_L1_refs: { id: 's_L1_refs', instanceof: 'R_flowNodeRefs', values: ['L2', 't1'] },
            s_L2_refs: { id: 's_L2_refs', instanceof: 'R_flowNodeRefs', values: ['L1'] },
            s_ls_lanes: { id: 's_ls_lanes', instanceof: 'R_lanes', values: [] },
        };
        const extraViews = { V_lane: { ...(BPMN_VIEWS.V_lane as GraphVertexViewIR), containment: { children: '$flowNodeRefs.values' } } } as Record<string, AnyViewIR>;
        const { model } = bpmnWorld('sig_gv_cycle', { patch, extraViews });
        const links = ['L1', 'L2'].filter(l => model.parentOf.has(l));
        expect(links).toEqual(['L2']);
        expect(model.parentOf.get('L2')).toBe('L1');
        expect(model.parentOf.get('t1')).toBe('L1');
        const hidden = computeHidden(model, new Set(['L1']));
        expect([...hidden].sort()).toEqual(['L2', 't1']);
        expect(liftEndpoint('t1', model, hidden)).toBe('L1');
    });
    it('a claimant on a cycle (depth -1) loses to a root claimant even when it comes first on canvas', () => {
        // Lc1 and Lc2 claim each other (no root reaches them) and Lc1 also lists t1; the root lane Lr lists t1 too.
        const patch = {
            s_ls_lanes: { id: 's_ls_lanes', instanceof: 'R_lanes', values: [] },
            L1: { id: 'L1', name: 'L1', instanceof: 'C_Lane', features: ['s_L1_refs'] },
            s_L1_refs: { id: 's_L1_refs', instanceof: 'R_flowNodeRefs', values: ['L2', 't1'] },
            s_L2_refs: { id: 's_L2_refs', instanceof: 'R_flowNodeRefs', values: ['L1'] },
            Lr: { id: 'Lr', name: 'Lr', instanceof: 'C_Lane', features: ['s_Lr_refs'] },
            s_Lr_refs: { id: 's_Lr_refs', instanceof: 'R_flowNodeRefs', values: ['t1'] },
            VLr: { id: 'VLr', model: 'Lr' },
        };
        const extraViews = { V_lane: { ...(BPMN_VIEWS.V_lane as GraphVertexViewIR), containment: { children: '$flowNodeRefs.values' } } } as Record<string, AnyViewIR>;
        const { model } = bpmnWorld('sig_gv_cycle_rank', { patch, extraViews, nodeOrder: ['L1', 'L2', 'Lr', 't1', 'pool'] });
        expect(model.parentOf.get('t1')).toBe('Lr');
        expect(model.multiClaimed!.get('t1')).toEqual(['L1', 'Lr']);
    });
});

describe('resolveChildrenChannel (R-GV-1)', () => {
    const steps = (expr: string) => {
        clearCompileCache();
        return compileView('ch_' + expr, { irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['X'], shape: { form: 'rect' }, containment: { children: expr } }).containment!.channel!.steps;
    };
    it('reads the whole terminal list, the first value, or values[N]', () => {
        const { idlookup } = bpmnWorld('sig_gv_ch_1');
        expect(resolveChildrenChannel(idlookup, 'L2', steps('$flowNodeRefs.values')).childIds).toEqual(['t2', 't1']);
        expect(resolveChildrenChannel(idlookup, 'L2', steps('$flowNodeRefs.value')).childIds).toEqual(['t2']);
        expect(resolveChildrenChannel(idlookup, 'L2', steps('$flowNodeRefs.values[1]')).childIds).toEqual(['t1']);
        expect(resolveChildrenChannel(idlookup, 'L2', steps('$flowNodeRefs.values[0]')).childIds).toEqual(['t2']);
        expect(resolveChildrenChannel(idlookup, 'L2', steps('$flowNodeRefs.values[5]')).childIds).toEqual([]);
    });
    it('navigates a hop by its index, and dead-ends on a whole-list hop', () => {
        const patch = {
            s_proc_ls: { id: 's_proc_ls', instanceof: 'R_laneSets', values: ['ls', 'ls2'] },
            ls2: { id: 'ls2', name: 'ls2', instanceof: 'C_LaneSet', features: ['s_ls2_lanes'] },
            s_ls2_lanes: { id: 's_ls2_lanes', instanceof: 'R_lanes', values: ['L2'] },
        };
        const { idlookup } = bpmnWorld('sig_gv_ch_2', { patch });
        expect(resolveChildrenChannel(idlookup, 'pool', steps('$processRef.value.$laneSets.values[1].$lanes.values'))).toEqual({
            childIds: ['L2'], slotIds: ['s_pool_proc', 's_proc_ls', 's_ls2_lanes'],
        });
        expect(resolveChildrenChannel(idlookup, 'pool', steps('$processRef.value.$laneSets.value.$lanes.values')).childIds).toEqual(['L1', 'L2']);
        // A whole-list hop cannot navigate: no children, and the slots read up to the dead end are still reported.
        expect(resolveChildrenChannel(idlookup, 'pool', steps('$processRef.value.$laneSets.values.$lanes.values'))).toEqual({
            childIds: [], slotIds: ['s_pool_proc', 's_proc_ls'],
        });
    });
    it('drops values that are not elements, and reads a proxy-shaped value by its id', () => {
        const patch = { s_L1_refs: { id: 's_L1_refs', instanceof: 'R_flowNodeRefs', values: ['t1', 'ghost', null, 7, { id: 'g1' }] } };
        const { idlookup } = bpmnWorld('sig_gv_ch_3', { patch });
        expect(resolveChildrenChannel(idlookup, 'L1', steps('$flowNodeRefs.values')).childIds).toEqual(['t1', 'g1']);
    });
    it('stops at a dead end instead of reading on from the object it stopped on', () => {
        const { idlookup } = bpmnWorld('sig_gv_ch_5');
        // proc's laneSets cannot be navigated as a whole list; proc also has flowElements, which must not be read.
        expect(resolveChildrenChannel(idlookup, 'proc', steps('$laneSets.values.$flowElements.values'))).toEqual({
            childIds: [], slotIds: ['s_proc_ls'],
        });
    });
    it('reads nothing from a missing slot', () => {
        const { idlookup } = bpmnWorld('sig_gv_ch_4');
        expect(resolveChildrenChannel(idlookup, 't1', steps('$flowNodeRefs.values'))).toEqual({ childIds: [], slotIds: [] });
        expect(resolveChildrenChannel(idlookup, 'pool', steps('$nope.value.$lanes.values'))).toEqual({ childIds: [], slotIds: [] });
    });
});

describe('resolveVisualParents (R-GV-2), pure', () => {
    it('sets no parent for an unclaimed container and keeps a parent map that is a forest', () => {
        const { parentOf, multiClaimed } = resolveVisualParents([
            { containerId: 'A', children: ['B', 'x'], order: 0 },
            { containerId: 'B', children: ['x', 'y'], order: 1 },
            { containerId: 'C', children: ['y'], order: 2 },
        ]);
        expect([...parentOf.entries()]).toEqual([['B', 'A'], ['x', 'B'], ['y', 'B']]);
        expect([...multiClaimed.entries()]).toEqual([['x', ['A', 'B']], ['y', ['B', 'C']]]);
    });
    it('refuses a self-closing link', () => {
        const { parentOf } = resolveVisualParents([{ containerId: 'A', children: ['A'], order: 0 }]);
        expect(parentOf.size).toBe(0);
    });
});

describe('the §G2 BPMN views compile and validate clean (R-GV, spec addendum §10)', () => {
    it('every view validates with no error and no warning', () => {
        for (const [vid, ir] of Object.entries(BPMN_VIEWS)) {
            clearCompileCache();
            expect(validateIR(vid, ir), vid).toEqual({ ok: true });
        }
    });
    it('the pool and lane views resolve by predicate and priority (D-b, R-GV-12)', () => {
        const { index, ctx, idlookup } = bpmnWorld('sig_gv_bpmn_5');
        expect(resolveIRView('pool', 'C_Participant', index, ctx, idlookup)!.viewId).toBe('V_pool_lanes');
        expect(resolveIRView('L1', 'C_Lane', index, ctx, idlookup)!.viewId).toBe('V_lane');
        const noLanes = bpmnWorld('sig_gv_bpmn_6', { patch: { s_proc_ls: { id: 's_proc_ls', instanceof: 'R_laneSets', values: [] } } });
        expect(resolveIRView('pool', 'C_Participant', noLanes.index, noLanes.ctx, noLanes.idlookup)!.viewId).toBe('V_pool_free');
        // `nested` has no vertex and is claimed all the same, as a composition channel lists vertex-less children
        // today: the hull draws only children with a node (IRContainmentHulls maps through vertexByObj).
        expect(noLanes.model.childrenOf.get('pool')).toEqual(['t1', 't2', 't3', 'g1', 'nested']);
    });
});

describe('D-c: a row of a graphVertex leaves its containment channel (R-GV-3, S2)', () => {
    it('the row wins: hidden as a node, and out of the container it would have been drawn in', () => {
        const base: Record<string, any> = containmentWorld().idlookup;
        // s_a is a Special State: the row compartment takes it, the channel keeps the plain ones.
        const idlookup: Record<string, any> = {
            ...base,
            C_Special: { id: 'C_Special', name: 'Special', extends: ['C_State'] },
            s_a: { ...base.s_a, instanceof: 'C_Special' },
        };
        const regionView: GraphVertexViewIR = {
            irVersion: 'ir-1.2', kind: 'graphVertex', metaclasses: ['Region'], shape: { form: 'rect' },
            fieldCompartments: [{ id: 'rows', source: { from: 'children', filter: { op: 'isKind', class: 'Special' } }, rowFormat: { segments: [] } }],
            containment: { collapsible: true },
        };
        idlookup.V_region = { id: 'V_region', viewpoint: 'VP', ir: regionView };
        const state = { viewpoint: 'VP', viewelements: ['V_region'], idlookup };
        const ctx = makeDrawReadCtx(idlookup);
        const index = getIRIndex(state, 'sig_gv_dc_rows')!;
        const nodes: any[] = ['Vr1', 'Vr2', 'Va', 'Vb', 'Vc', 'Vx'].map(id => ({ id, type: 'objectNode', position: { x: 0, y: 0 }, data: {} }));
        const model = buildContainmentModel(nodes, idlookup, index, ctx);
        expect(model.childrenOf.get('r1')).toEqual(['s_b']);
        expect(model.parentOf.has('s_a')).toBe(false);
        expect(model.childrenOf.get('r2')).toEqual(['s_c']);
        expect([...computeRowHiddenChildren(nodes, idlookup, index, ctx)]).toEqual(['s_a']);
    });
});

describe('graphVertex visible: false is honoured by the containment pass (R-GV-9, S2)', () => {
    it('hides the lanes whose view says so, and nothing else', () => {
        const extraViews = { V_lane: { ...(BPMN_VIEWS.V_lane as GraphVertexViewIR), visible: false } } as Record<string, AnyViewIR>;
        const { model, nodes, index, ctx, idlookup } = bpmnWorld('sig_gv_visible', { extraViews });
        const hidden = computeViewHidden(nodes, model.objByVertex, index, ctx, idlookup);
        expect([...hidden].sort()).toEqual(['L1', 'L2', 'ls', 'proc']);
    });
});
