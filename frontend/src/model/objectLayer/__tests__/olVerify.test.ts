/**
 * olVerify: an OL program plus user specs to the `.smv` the bridge checks, and nuXmv's output back to one verdict
 * per user property (P-2026-12-06-2350, lane L-A; report docs/discovery/discovery_2026-12-06_run_debug_verify.md
 * §0 point 3, §3.3). The outputs under `fixtures/olverify/` were recorded from nuXmv 2.2.0 through
 * `tools/nuxmv-bridge/bridge.mjs` on the `.smv` this module builds; no nuXmv runs here.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../codegen/textual/style';
import { parseText } from '../../../codegen/textual/parser';
import { compileOpsem, opsemPositionName } from '../../opsem/opsemCompile';
import { opsemPropContext, opsemProperty, reachQuery } from '../../opsem/opsemProps';
import { tiny, tinyFile } from '../../opsem/__tests__/tinyFixture';
import { parseCounterexample } from '../counterexample';
import { exportOlSmv } from '../olSmvExport';
import type { OlProgram, OlSpec } from '../olTypes';
import { olVerdicts, olVerifyModel } from '../olVerify';

const TINY2 = join(__dirname, '../../opsem/__tests__/fixtures/tiny2');
const OUT = join(__dirname, 'fixtures', 'olverify');
const out = (name: string): string => readFileSync(join(OUT, name), 'utf8');

const inv = inverseEbnf(readFileSync(join(TINY2, 'tiny2.ebnf'), 'utf8'));
const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);

interface Case { readonly program: OlProgram; readonly specs: OlSpec[]; readonly o: string; readonly ifLit?: string }

const must = <T>(r: { ok: true; spec: T } | { ok: false; message: string }): T => {
    if (!r.ok) throw new Error(r.message);
    return r.spec;
};

/** gcd2 or gcd2_free with the two properties of the acceptance: F (done and a == b), and b == 0 reached at the If. */
function gcd2Case(name: string): Case {
    const parsed = parseText(readFileSync(join(TINY2, name), 'utf8'), grammar);
    const c = compileOpsem(readFileSync(join(TINY2, 'tiny2.opsem'), 'utf8'), inv.metamodel, parsed.objects);
    if (!c.ok || !c.program || !c.trace) throw new Error(JSON.stringify(c.diagnostics));
    const ctx = opsemPropContext(c.trace);
    const ifId = parsed.objects.find(o => o.cls === 'If')!.id;
    const specs = [must(opsemProperty('F (done and a == b)', 'ltl', ctx)), must(reachQuery(ifId, 'b == 0', ctx))];
    return { program: c.program, specs, o: c.trace.object.name, ifLit: opsemPositionName(ifId) };
}

/** overflow (form 1): halts when n would leave 0..3, so `INVARSPEC !halted` is false before the user's specs. */
function overflowCase(): Case {
    const t = tiny();
    const c = compileOpsem(tinyFile('tiny.opsem'), t.mm, t.parse(tinyFile('overflow.tiny')));
    if (!c.ok || !c.program || !c.trace) throw new Error(JSON.stringify(c.diagnostics));
    const ctx = opsemPropContext(c.trace);
    return { program: c.program, specs: [must(opsemProperty('n <= 2', 'invariant', ctx)), must(opsemProperty('n >= 0', 'invariant', ctx))], o: c.trace.object.name };
}

const model = (c: Case) => {
    const m = olVerifyModel(c.program, c.specs);
    if (!m.ok) throw new Error(JSON.stringify(m.defects));
    return m;
};

const gcd2 = gcd2Case('gcd2.tiny');
const free = gcd2Case('gcd2_free.tiny');
const overflow = overflowCase();

describe('olVerifyModel: the .smv, the checks, the verdicts expected', () => {
    it('the .smv is the export of the program with the user specs after its own, name header included (mutant: specs before the program\'s)', () => {
        const m = model(gcd2);
        const e = exportOlSmv({ ...gcd2.program, properties: gcd2.specs });
        if (!e.ok) throw new Error('export refused');
        expect(m.smv).toBe(e.smv);
        expect(m.smv.startsWith('-- jjodel-ol-names v1\n')).toBe(true);
    });

    it('the checks are the kinds in the file, in nuXmv order; the plan lists the verdicts by kind in file order, !halted first (mutant: the plan in file order across kinds)', () => {
        const m = model(gcd2);
        expect(m.checks).toEqual(['invar', 'ltl']);
        expect(m.plan.map(p => [p.kind, p.source, p.index])).toEqual([['invar', 'halted', -1], ['invar', 'user', 1], ['ltl', 'user', 0]]);
    });

    it('a program the back end refuses is refused with its defects (mutant: a refused program exported)', () => {
        const bad = olVerifyModel(gcd2.program, [{ kind: 'invar', formula: { kind: 'G', arg: { kind: 'halted' } } }]);
        expect(bad.ok).toBe(false);
    });
});

describe('olVerdicts: one verdict per user property, by kind in file order (report §0 point 3)', () => {
    it('gcd2: F (done and a == b) holds and b == 0 is unreachable at the If (mutant: true read as false)', () => {
        const v = olVerdicts(out('gcd2.out'), model(gcd2).plan);
        if (!v.ok) throw new Error(v.message);
        expect(v.properties.map(p => [p.index, p.kind, p.holds, p.trace])).toEqual([[0, 'ltl', true, null], [1, 'invar', true, null]]);
        expect(v.others).toEqual([expect.objectContaining({ source: 'halted', holds: true })]);
    });

    it('gcd2_free: the LTL property fails with a lasso, and the reach query is a witness ending at the If with b = 0 (mutant: the verdicts zipped in file order across kinds)', () => {
        const v = olVerdicts(out('gcd2_free.out'), model(free).plan);
        if (!v.ok) throw new Error(v.message);
        const [ltl, reach] = v.properties;
        expect([ltl.index, ltl.kind, ltl.holds, reach.index, reach.kind, reach.holds]).toEqual([0, 'ltl', false, 1, 'invar', false]);
        expect(ltl.trace?.loop).not.toBeNull();
        const last = reach.trace!.states[reach.trace!.states.length - 1];
        expect([last[`${free.o}_pc`], last[`${free.o}_b`]]).toEqual([free.ifLit, '0']);
    });

    it('overflow: !halted fails first, and the user invariant gets its own trace, not the halting one (the defect of the first false verdict; mutant: the first false trace reused)', () => {
        const text = out('overflow.out');
        const v = olVerdicts(text, model(overflow).plan);
        if (!v.ok) throw new Error(v.message);
        expect(v.others.map(o => [o.source, o.holds])).toEqual([['halted', false]]);
        expect(v.properties.map(p => [p.index, p.holds])).toEqual([[0, false], [1, true]]);
        const mine = v.properties[0].trace!;
        const end = mine.states[mine.states.length - 1];
        expect([end[`${overflow.o}_n`], end.halted]).toEqual(['3', 'FALSE']);
        // The paste dialog's reading, unchanged, takes the first false verdict: the halting trace.
        const first = parseCounterexample(text);
        if (!first.ok) throw new Error(first.message);
        expect(first.trace.states[first.trace.states.length - 1].halted).toBe('TRUE');
    });

    it('fewer verdicts than the plan (a timeout, a crash) is refused, not padded (mutant: the missing ones read as true)', () => {
        const text = out('gcd2.out');
        const cut = text.slice(0, text.indexOf('-- specification'));
        const v = olVerdicts(cut, model(gcd2).plan);
        expect(v.ok).toBe(false);
    });

    it('a verdict of the wrong word for its place is refused (mutant: the word not checked)', () => {
        const swapped = out('gcd2.out').replace(/^-- invariant /gm, '-- specification ');
        expect(olVerdicts(swapped, model(gcd2).plan).ok).toBe(false);
    });
});
