/**
 * Fold parity (R-OL-7): `olFold` against the fold of the JS printer
 * (`codegen/target/js/printer.ts`, `printGuard`), on every guard and action
 * value of the two lecture examples and on expressions that exercise the rules
 * the examples do not reach. The comparison is by value: the printer's code and
 * the fold's residual, rendered in the printer's runtime, are run on the same
 * states and must give the same value or both throw. `state` returns a marker
 * leaf, so a derived read stays a read here (front end C inlines it; that is
 * tested in fromCompiledNet.test.ts).
 */

import { describe, expect, it } from 'vitest';
import { compileModelRun } from '../../../codegen/target/js/access';
import type { ModelRun } from '../../../codegen/target/js/access';
import { loadExample, recordOf } from '../../../codegen/oracle/__tests__/exampleFixture';
import { simulate } from '../../../codegen/oracle/oracle';
import { JS_RUNTIME, printGuard } from '../../../codegen/target/js/printer';
import type { JsState } from '../../../codegen/target/js/printer';
import type { JjelExpression } from '../../../jjel/types/ast';
import { actionSiteKey } from '../../simulation/actionEvaluator';
import { buildGuardContext } from '../../simulation/guardContext';
import type { NetTransition } from '../../simulation/netTypes';
import { OlFoldError, olFold } from '../olFold';
import type { OlFoldContext } from '../olFold';
import { expr } from './fixtures/olFixture';

type ExampleName = 'turnstile' | 'petri-producer-consumer';

interface Marker { readonly type: 'Marker'; readonly element: string; readonly attr: string }

const BINARY: Record<string, string> = {
    '+': '$add', '-': '$sub', '*': '$mul', '/': '$div', '%': '$mod',
    '==': '$eq', '!=': '$ne', '<': '$lt', '>': '$gt', '<=': '$le', '>=': '$ge',
    and: '$and', or: '$or',
};

/** The fold's residual in the printer's runtime syntax. */
function render(e: JjelExpression | Marker, places: ReadonlySet<string>): string {
    const r = (x: JjelExpression) => render(x, places);
    switch (e.type) {
        case 'Marker': {
            if (e.attr === 'tokens' || e.attr === 'marked') {
                if (!places.has(e.element)) return `$fail(${JSON.stringify(`'${e.attr}' is not a state attribute`)})`;
                return `${e.attr === 'marked' ? '$marked' : '$tokens'}(state, ${JSON.stringify(e.element)})`;
            }
            return `$read(state, ${JSON.stringify(e.element)}, ${JSON.stringify(e.attr)})`;
        }
        case 'Literal':
            if (typeof e.value === 'string') return JSON.stringify(e.value);
            return typeof e.value === 'number' && e.value < 0 ? `(${e.value})` : String(e.value);
        case 'Binary':
            if (e.operator === 'and' || e.operator === 'or') return `${BINARY[e.operator]}(${r(e.left)}, () => ${r(e.right)})`;
            return `${BINARY[e.operator]}(${r(e.left)}, ${r(e.right)})`;
        case 'Unary':
            return e.operator === 'not' ? `$not(${r(e.operand)})` : `$neg(${r(e.operand)})`;
        case 'IfThenElse':
            return `($truthy(${r(e.condition)}) ? ${r(e.thenBranch)} : ${e.elseBranch ? r(e.elseBranch) : 'null'})`;
        case 'Implies':
            return `(!$truthy(${r(e.left)}) || $truthy(${r(e.right)}))`;
        default:
            throw new Error(`render: ${e.type}`);
    }
}

type Outcome = { readonly value: unknown } | { readonly throws: true };

function execute(code: string, state: JsState, event: string | null): Outcome {
    const f = new Function('state', '$event', `${JS_RUNTIME}\nconst event = $event;\nreturn (${code});`) as (s: JsState, e: string | null) => unknown;
    try {
        return { value: f(state, event) };
    } catch {
        return { throws: true };
    }
}

function runOf(name: ExampleName): { run: ModelRun; states: JsState[] } {
    const ex = loadExample(name);
    const r = compileModelRun(ex.lookup, 'M', recordOf(ex.lookup, 'M'));
    if (r.kind !== 'ok') throw new Error(r.reason);
    const sim = simulate(r.run, ex.scenario);
    const seen = new Map<string, JsState>();
    const add = (s: JsState) => seen.set(JSON.stringify(s), s);
    for (const step of sim.trace) {
        const o = step.observed;
        if (!o) continue;
        const base: JsState = { marking: { ...o.marking }, attrs: structuredClone(o.attrs), derived: structuredClone(o.derived) };
        add(base);
        // Perturbations, so that every branch of a guard is taken somewhere.
        for (const p of Object.keys(base.marking)) for (const d of [-1, 1]) {
            const n = base.marking[p] + d;
            if (n >= 0) add({ ...base, marking: { ...base.marking, [p]: n } });
        }
        for (const rec of ['attrs', 'derived'] as const) for (const [id, attrs] of Object.entries(base[rec] ?? {})) for (const [a, v] of Object.entries(attrs)) {
            const alts = typeof v === 'boolean' ? [!v] : typeof v === 'number' ? [v - 1, v + 1] : [];
            for (const alt of alts) add({ ...base, [rec]: { ...base[rec], [id]: { ...attrs, [a]: alt } } });
        }
    }
    return { run: r.run, states: [...seen.values()] };
}

function foldContext(scope: OlFoldContext['scope'], eventKnown: boolean, reads?: Marker[]): OlFoldContext {
    return {
        scope, eventKnown,
        state: (element, attr) => {
            const m: Marker = { type: 'Marker', element, attr };
            reads?.push(m);
            return m as unknown as JjelExpression;
        },
        literal: v => v,
    };
}

interface Site { readonly label: string; readonly element: string; readonly t: NetTransition; readonly e: JjelExpression }

function sitesOf(run: ModelRun): Site[] {
    const out: Site[] = [];
    for (const t of run.net.transitions) {
        for (const site of t.guardSites) for (const g of run.guards.get(site) ?? []) {
            if (g.expr) out.push({ label: `guard ${g.source}`, element: site, t, e: g.expr });
        }
        for (const site of t.actionSites) for (const c of run.actions.get(actionSiteKey(site)) ?? []) {
            if (c.action) out.push({ label: `action ${c.source}`, element: site.element, t, e: c.action.value });
        }
    }
    return out;
}

/** The disagreements of `olFold` with `printGuard` on `e` at `site`, over `states`; `null` when the fold refuses. */
function disagreements(run: ModelRun, site: Site, states: readonly JsState[]): string[] | null {
    const places = new Set(run.net.places);
    const printed = printGuard(site.e, { snapshot: run.snapshot, site: site.element, places, declared: run.net.declared });
    if (!printed.ok) throw new Error(`${site.label}: printer refuses: ${printed.refusals.map(x => x.message).join('; ')}`);
    const event = site.t.triggers.length === 1 ? site.t.triggers[0] : null;
    const scope = buildGuardContext(run.snapshot, { transitionId: site.element }, { event });
    if (scope === null) throw new Error(`${site.label}: no scope`);
    let folded: string;
    try {
        folded = render(olFold(site.e, foldContext(scope, site.t.triggers.length <= 1)), places);
    } catch (err) {
        if (err instanceof OlFoldError && err.kind === 'run') folded = '$fail("run")';
        else if (err instanceof OlFoldError) return null;
        else throw err;
    }
    const events = site.t.triggers.length === 0 ? [null] : site.t.triggers;
    const out: string[] = [];
    for (const s of states) for (const ev of events) {
        if (site.t.triggers.length > 1 && ev !== event) continue;
        const a = execute(printed.code, s, ev);
        const b = execute(folded, s, ev);
        if (JSON.stringify(a) !== JSON.stringify(b)) out.push(`${JSON.stringify(s)} event=${ev}: printer ${JSON.stringify(a)}, fold ${JSON.stringify(b)} (${folded})`);
    }
    return out;
}

describe('olFold: parity with the JS printer on the lecture examples', () => {
    for (const name of ['petri-producer-consumer', 'turnstile'] as const) {
        it(`${name}: every guard and action value folds to the printer's value on every sampled state`, () => {
            const { run, states } = runOf(name);
            const sites = sitesOf(run);
            expect(sites.length).toBeGreaterThan(0);
            expect(states.length).toBeGreaterThan(1);
            for (const site of sites) {
                const d = disagreements(run, site, states);
                expect(d, `${site.label} refused by the fold`).not.toBeNull();
                expect(d, site.label).toEqual([]);
            }
        });
    }
});

describe('olFold: the rules the examples do not reach', () => {
    const { run } = runOf('turnstile');
    const t = run.net.transitions[0];
    const scope = buildGuardContext(run.snapshot, { transitionId: t.id }, { event: null });
    if (scope === null) throw new Error('no scope');
    const fold = (source: string, reads?: Marker[]) => olFold(expr(source), foldContext(scope, true, reads));
    const states: JsState[] = [true, false].flatMap(a => [0, 2].map(n => ({ marking: {}, attrs: { [t.id]: { a, n } } })));
    const agree = (source: string) => {
        const site: Site = { label: source, element: t.id, t: { ...t, triggers: [] }, e: expr(source) };
        return disagreements(run, site, states);
    };

    it('and/or decide on a constant left without reading the right', () => {
        const reads: Marker[] = [];
        expect(fold('false and self.[a]', reads)).toEqual({ type: 'Literal', value: false, dataType: 'EBoolean' });
        expect(fold('true or self.[a]', reads)).toEqual({ type: 'Literal', value: true, dataType: 'EBoolean' });
        expect(reads).toEqual([]);
        expect(agree('false and self.[a]')).toEqual([]);
        expect(agree('true or self.[a]')).toEqual([]);
    });

    it('a constant left that does not decide yields the right', () => {
        expect(render(fold('true and self.[a]'), new Set())).toBe(`$read(state, ${JSON.stringify(t.id)}, "a")`);
        expect(agree('false or self.[a]')).toEqual([]);
    });

    it('a failure every σ meets is `run`; one reached only under a condition is `untranslatable`', () => {
        const kind = (source: string) => {
            try { fold(source); return 'ok'; } catch (err) { return err instanceof OlFoldError ? err.kind : 'other'; }
        };
        expect(kind('noSuchName > 1')).toBe('run');
        expect(kind('self.[a] and noSuchName')).toBe('untranslatable');
        expect(kind('self.[a] or noSuchName')).toBe('untranslatable');
        expect(kind('self.[a] implies noSuchName')).toBe('untranslatable');
        expect(kind('noSuchName and self.[a]')).toBe('run');
    });

    it('exists over an empty collection is false; over a collection, a disjunction', () => {
        expect(fold('exists x in [] such that self.[a]')).toEqual({ type: 'Literal', value: false, dataType: 'EBoolean' });
        expect(agree('exists x in [] such that self.[a]')).toEqual([]);
        expect(agree('exists x in [1, 2] such that self.[n] == x')).toEqual([]);
        expect(agree('[1, 2].all(x => self.[n] >= x)')).toEqual([]);
        expect(agree('[1, 2].any(x => self.[n] == x)')).toEqual([]);
        expect(agree('[1, 2].none(x => self.[n] == x)')).toEqual([]);
    });

    it('if and implies fold on a constant condition, keep both branches otherwise', () => {
        expect(agree('if self.[a] then self.[n] + 1 else 0')).toEqual([]);
        expect(agree('if 1 > 2 then 0 else self.[n]')).toEqual([]);
        expect(agree('(1 > 2) implies self.[a]')).toEqual([]);
        expect(agree('not (self.[n] > 1) and self.[a]')).toEqual([]);
        expect(fold('not (false and self.[a])')).toEqual({ type: 'Literal', value: true, dataType: 'EBoolean' });
        expect(agree('not (false and self.[a])')).toEqual([]);
    });
});
