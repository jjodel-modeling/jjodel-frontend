/**
 * P-2026-12-18-1350: a breakpoint on a statement holds at its own position and at the positions after its parts, so a
 * breakpoint on Pascal-0's For stops at its entry and after every turn of its body, as it did before R-OPS-85 with the
 * old For (the body's final back on the For itself, rebuilt inline as in opsemPartExit.test.ts). While, Repeat and If
 * have no position after a part: their breakpoint reads `at("<id>")` as before, byte for byte. Reach queries and
 * Verify keep `at(id)` alone.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../../codegen/textual/style';
import { parseText } from '../../../../codegen/textual/parser';
import { breakpointText, toggleLineBreakpoint } from '../../../../codegen/textual/ui/textDebug';
import type { TextObject } from '../../../../codegen/textual/metamodel';
import { compileOpsem } from '../../../../model/opsem/opsemCompile';
import { evalOpsemWatch, opsemPropContext, opsemProperty, reachQuery } from '../../../../model/opsem/opsemProps';
import { olNucleus } from '../../../../model/objectLayer/olNucleus';
import { olVerdicts, olVerifyModel } from '../../../../model/objectLayer/olVerify';
import { encodeWatches } from '../../../../model/simulation/watchCodec';
import type { WatchRecord } from '../../../../model/simulation/watchCodec';
import { olReachRequest, olVerifyRequest, playPress, startRun } from '../simBridge';
import type { OlCheckDeps } from '../simBridge';
import { getSimRun, setSimPolicy, simClear, simReset } from '../simRunState';
import { olBreakpointCondition, olRunOf, TEXTUAL_SEMANTICS_KEY } from '../simOlRuns';

const DIR = join(__dirname, '../../../../model/opsem/__tests__/fixtures/pascal0');
const read = (name: string): string => readFileSync(join(DIR, name), 'utf8');
const inv = inverseEbnf(read('pascal0.ebnf'));
const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);

const SEMANTICS = read('pascal0.frag.opsem');
/** The For of 6f9f39384, before R-OPS-85, as opsemPartExit.test.ts rebuilds it. */
const NEW_FOR = `  f -> test eval(f.from) <= eval(f.to) {
    true  -> f.body / f.var.[value] := eval(f.from), f.[limit] := eval(f.to)
    false -> final
  }
  final(f.body) -> f.body [f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  final(f.body) -> final [else]
`;
const OLD_FOR = `  f -> f.body [!f.[active] & eval(f.from) <= eval(f.to)] / f.var.[value] := eval(f.from), f.[limit] := eval(f.to), f.[active] := true
  f -> final  [!f.[active] & eval(f.from) > eval(f.to)]
  f -> f.body [f.[active] & f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  f -> final  [f.[active] & f.var.[value] >= f.[limit]] / f.[active] := false
  final(f.body) -> f
`;
const LIMIT_DECL = 'state For f .[limit] : domain(f.var.type)\n  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi\n';
const OLD_SEMANTICS = SEMANTICS.replace(NEW_FOR, OLD_FOR).replace(LIMIT_DECL, `${LIMIT_DECL}state For f .[active] : bool init false\n`);

const CHECK: OlCheckDeps = {
    context: opsemPropContext, property: opsemProperty, reach: reachQuery, watch: evalOpsemWatch,
    verifyModel: olVerifyModel, verdicts: olVerdicts,
};

const GOLDBACH = read('goldbach.pas');
const NESTED = 'program t; var i: 0..3; j: 0..3; x: 0..9; begin x := 0; for i := 1 to 3 do for j := i to 3 do x := x + 1 end.';

function objectsOf(text: string): readonly TextObject[] {
    const r = parseText(text, grammar);
    if (r.errors.length > 0 || r.objects.length === 0) throw new Error(`parse: ${JSON.stringify(r.errors.slice(0, 2))}`);
    return r.objects;
}

const idsOf = (objects: readonly TextObject[], cls: string): string[] => objects.filter(o => o.cls === cls).map(o => o.id);

function traceOf(semantics: string, objects: readonly TextObject[]) {
    const c = compileOpsem(semantics, inv.metamodel, objects);
    if (!c.ok || !c.trace) throw new Error(JSON.stringify(c.diagnostics));
    return c.trace;
}

/** Reset `text` under `semantics` with `watches`, then Play until it ends: the steps where a breakpoint stopped it. */
function stopsOf(semantics: string, text: string, watches: readonly WatchRecord[]): { steps: number[]; pcs: string[]; end: string | null } {
    const objects = objectsOf(text);
    const lookup: Record<string, any> = {
        MM: { id: 'MM', className: 'DModel', name: 'Pascal0', _state: { simProfile: 'operationalSemantics', [TEXTUAL_SEMANTICS_KEY]: semantics } },
        M: { id: 'M', className: 'DModel', name: 'p', instanceof: 'MM', _state: { runWatches: encodeWatches(watches, []) } },
    };
    const deps = { compile: compileOpsem, textInput: () => ({ metamodel: inv.metamodel, objects }), nucleus: olNucleus, check: CHECK };
    const r = startRun(lookup, 'M', 'MM', 'P', () => ({}), 7, { deps });
    if (r.kind !== 'started') throw new Error(`refused: ${r.reason}`);
    simReset('M', r.run);
    setSimPolicy('M', { choices: 'ask', k: 5000 });
    const steps: number[] = [];
    const pcs: string[] = [];
    for (let presses = 0; presses < 5000; presses++) {
        const tick = playPress('M', lookup, 0);
        if (tick.stop === 'watch') {
            const run = getSimRun('M')!;
            steps.push(run.trace!.length);
            pcs.push(String(run.config.state.attrs.get(olRunOf(run.net)!.trace.object.name)!.get('pc')));
            continue;
        }
        if (tick.stop !== null) return { steps, pcs, end: tick.stop };
    }
    return { steps, pcs, end: null };
}

const breakOn = (id: string, name = 'b'): WatchRecord => ({ name, kind: 'breakpoint', text: breakpointText(id) });

afterEach(() => { simClear('M'); setSimPolicy('M', { choices: 'ask', k: 100 }); });

describe('a breakpoint on a For stops at every turn (P-2026-12-18-1350)', () => {
    const objects = objectsOf(GOLDBACH);
    const trace = traceOf(SEMANTICS, objects);
    const [forId] = idsOf(objects, 'For');

    it('the condition of a For breakpoint adds the position after its body; any other text is returned as is', () => {
        const after = [...trace.connectors!].filter(([, a]) => a.id === forId).map(([lit]) => lit);
        expect(after).toHaveLength(1);
        expect(olBreakpointCondition(trace, breakpointText(forId))).toBe(`at(${JSON.stringify(forId)}) or pc == ${JSON.stringify(after[0])}`);
        // A conditional breakpoint, an invariant's text, a trace without connectors: untouched.
        expect(olBreakpointCondition(trace, `at("${forId}") and k == 3`)).toBe(`at("${forId}") and k == 3`);
        expect(olBreakpointCondition({}, breakpointText(forId))).toBe(breakpointText(forId));
    });

    it('While, Repeat and If have no position after a part: their condition is at("<id>"), byte for byte', () => {
        const others = ['While', 'Repeat', 'If'].flatMap(cls => idsOf(objects, cls));
        expect(others.length).toBeGreaterThanOrEqual(5);
        for (const id of others) expect(olBreakpointCondition(trace, breakpointText(id))).toBe(breakpointText(id));
    });

    it('goldbach: the For stops at its entry and after each of its 14 turns, as the old For did (mutant: connectors ignored)', () => {
        const now = stopsOf(SEMANTICS, GOLDBACH, [breakOn(forId)]);
        const old = stopsOf(OLD_SEMANTICS, GOLDBACH, [breakOn(forId)]);
        expect(now.end).toBe('Terminated');
        expect(old.end).toBe('Terminated');
        expect(old.steps).toHaveLength(15);
        expect(now.steps).toHaveLength(old.steps.length);
        expect(now.steps).toEqual(old.steps);
        // The first stop is the entry, the others rest after the body.
        const own = [...trace.positions].find(([, id]) => id === forId)![0];
        expect(now.pcs[0]).toBe(own);
        expect(new Set(now.pcs.slice(1)).size).toBe(1);
        expect(trace.connectors!.get(now.pcs[1])?.id).toBe(forId);
    });

    it('goldbach: a breakpoint on each While, Repeat and If stops where it did with the old For', () => {
        for (const cls of ['While', 'Repeat', 'If']) {
            for (const id of idsOf(objects, cls)) {
                const now = stopsOf(SEMANTICS, GOLDBACH, [breakOn(id)]);
                const old = stopsOf(OLD_SEMANTICS, GOLDBACH, [breakOn(id)]);
                expect(now.steps.length, `${cls} ${id}`).toBeGreaterThan(0);
                expect(now.steps, `${cls} ${id}`).toEqual(old.steps);
            }
        }
    });

    it('nested For: the inner end and the outer connector are two stops, one step apart; never two stops on one step', () => {
        const nested = objectsOf(NESTED);
        const t = traceOf(SEMANTICS, nested);
        const [outer, inner] = idsOf(nested, 'For');
        const r = stopsOf(SEMANTICS, NESTED, [breakOn(outer, 'outer'), breakOn(inner, 'inner')]);
        expect(r.end).toBe('Terminated');
        // Each stop is its own step.
        expect(new Set(r.steps).size).toBe(r.steps.length);
        const owner = (pc: string): string | undefined => t.connectors!.get(pc)?.id ?? t.positions.get(pc) ?? undefined;
        const pairs = r.pcs.map((pc, k) => [owner(pc), k] as const);
        // Outer entry, inner entry, then per outer turn the inner's own turns; the inner's last rest is followed one
        // step later by the outer's rest after its body.
        const handoffs = pairs.filter(([o, k]) => o === inner && k + 1 < r.pcs.length && t.connectors!.get(r.pcs[k + 1])?.id === outer && t.connectors!.has(r.pcs[k]));
        expect(handoffs).toHaveLength(3);
        for (const [, k] of handoffs) expect(r.steps[k + 1] - r.steps[k]).toBe(1);
        // Stops: outer 1 + 3 turns; inner 3 entries + (3 + 2 + 1) turns.
        expect(pairs.filter(([o]) => o === outer)).toHaveLength(4);
        expect(pairs.filter(([o]) => o === inner)).toHaveLength(9);
    });

    it('a gutter toggle still stores at("<id>") alone, by statement (saved breakpoints keep working)', () => {
        expect(toggleLineBreakpoint([], forId, 'for #1')).toEqual([{ name: 'break for #1', kind: 'breakpoint', text: `at(${JSON.stringify(forId)})` }]);
    });

    it('Verify and reach keep at(id) alone: the For own position, not the position after its body', () => {
        const c = compileOpsem(SEMANTICS, inv.metamodel, objects);
        const own = [...trace.positions].find(([, id]) => id === forId)![0];
        const after = [...trace.connectors!].find(([, a]) => a.id === forId)![0];
        const reach = olReachRequest(c.program!, trace, forId, null, CHECK);
        expect(reach.ok).toBe(true);
        const ctx = opsemPropContext(trace);
        const atOnly = (text: string, pc: string) => evalOpsemWatch(text, ctx, { read: a => (a === 'pc' ? pc : 0) as any });
        expect(atOnly(breakpointText(forId), own)).toEqual({ ok: true, value: true });
        expect(atOnly(breakpointText(forId), after)).toEqual({ ok: true, value: false });
        const req = olVerifyRequest(c.program!, trace, encodeWatches([{ name: 'inv', kind: 'invariant', text: `not ${breakpointText(forId)}` }, breakOn(forId)], []), CHECK);
        expect(req.ok).toBe(true);
        if (req.ok) expect(req.rows.map(r => r.name)).toEqual(['inv']);
    });
});
