/**
 * olVerify: an OL program and the user's specs as the `.smv` a checker runs, and nuXmv's output read back as one
 * verdict per user spec (P-2026-12-06-2350, lane L-A of docs/discovery/discovery_2026-12-06_run_debug_verify.md
 * §5; the defect of its §0 point 3).
 *
 * The `.smv` is «Export to nuXmv…»'s (`exportOlSmv`, name header included) with the user specs after the program's
 * own. `olToSmv` prints `INVARSPEC !halted` first, then the W6 obligations, then the properties, so the user specs
 * are the last spec lines of the file. nuXmv runs `check_invar`, then `check_ltlspec`, then `check_ctlspec`, each
 * in file order, and prints `-- invariant … is` for the first and `-- specification … is` for the other two: the
 * plan lists the verdicts in that order, and the output is read verdict by verdict against it, never «the first
 * false verdict» (`parseCounterexample`, which the paste dialog keeps). A false verdict carries the trace that
 * follows it (`parseSmvTrace`); a CTL verdict may have none (report §6 R7).
 *
 * Pure: no runtime import beyond the back end; nuXmv is run by `tools/nuxmv-bridge/bridge.mjs`, with the checks
 * `checks` names, in the order above.
 */

import { parseSmvTrace } from './counterexample';
import type { SmvTrace } from './counterexample';
import { exportOlSmv } from './olSmvExport';
import type { OlSmvName } from './olToSmv';
import type { OlDefect, OlProgram, OlSpec } from './olTypes';

/** One nuXmv check command: `check_invar`, `check_ltlspec`, `check_ctlspec`. */
export type OlCheck = 'invar' | 'ltl' | 'ctl';

/** The order nuXmv runs them in, which the bridge keeps whatever order it is asked in. */
export const OL_CHECK_ORDER: readonly OlCheck[] = ['invar', 'ltl', 'ctl'];

/** Where a spec line of the file comes from. */
export type OlSpecSource = 'halted' | 'obligation' | 'program' | 'user';

/** One verdict nuXmv will print: its kind, its source, and for a user spec its index in the given list (else -1). */
export interface OlPlannedVerdict {
    readonly kind: OlCheck;
    readonly source: OlSpecSource;
    readonly index: number;
}

export type OlVerifyModel =
    | {
        readonly ok: true;
        readonly smv: string;
        readonly names: ReadonlyMap<string, OlSmvName>;
        /** The kinds the file holds, in `OL_CHECK_ORDER`: what the bridge is asked to run. */
        readonly checks: readonly OlCheck[];
        readonly plan: readonly OlPlannedVerdict[];
    }
    | { readonly ok: false; readonly defects: readonly OlDefect[] };

const SPEC_LINE = /^(INVARSPEC|LTLSPEC|CTLSPEC) /;
const KIND_OF: Record<string, OlCheck> = { INVARSPEC: 'invar', LTLSPEC: 'ltl', CTLSPEC: 'ctl' };

/** The `.smv` of `program` with `specs` after its own properties, the checks it needs, and the verdicts expected. */
export function olVerifyModel(program: OlProgram, specs: readonly OlSpec[]): OlVerifyModel {
    const own = program.properties ?? [];
    const r = exportOlSmv({ ...program, properties: [...own, ...specs] });
    if (!r.ok) return r;
    const lines = r.smv.split('\n').filter(l => SPEC_LINE.test(l));
    const users = lines.length - specs.length;
    const programs = users - own.length;
    const inFile: OlPlannedVerdict[] = lines.map((l, i) => ({
        kind: KIND_OF[SPEC_LINE.exec(l)![1]],
        source: i === 0 ? 'halted' : i < programs ? 'obligation' : i < users ? 'program' : 'user',
        index: i >= users ? i - users : -1,
    }));
    const checks = OL_CHECK_ORDER.filter(k => inFile.some(p => p.kind === k));
    const plan = checks.flatMap(k => inFile.filter(p => p.kind === k));
    return { ok: true, smv: r.smv, names: r.names, checks, plan };
}

/** One verdict as read: the plan's entry, whether it holds, nuXmv's text of the formula, its trace when false. */
export interface OlVerdict extends OlPlannedVerdict {
    readonly holds: boolean;
    readonly nuxmv: string;
    readonly trace: SmvTrace | null;
}

export type OlVerdicts =
    | {
        readonly ok: true;
        /** The user specs' verdicts, by their index. */
        readonly properties: readonly OlVerdict[];
        /** `!halted`, the obligations and the program's own properties, in plan order. */
        readonly others: readonly OlVerdict[];
    }
    | { readonly ok: false; readonly message: string };

const VERDICT = /^-- (invariant|specification) (.*?) is (true|false)\s*$/;

/** nuXmv's standard output for a `.smv` of `olVerifyModel`, verdict by verdict against its `plan`. */
export function olVerdicts(stdout: string, plan: readonly OlPlannedVerdict[]): OlVerdicts {
    const lines = stdout.replace(/\r\n?/g, '\n').split('\n');
    const read: OlVerdict[] = [];
    for (let i = 0; i < lines.length; i++) {
        const m = VERDICT.exec(lines[i]);
        if (!m) continue;
        const planned = plan[read.length];
        if (!planned) return { ok: false, message: `nuXmv printed more verdicts than the ${plan.length} expected.` };
        if ((m[1] === 'invariant') !== (planned.kind === 'invar')) {
            return { ok: false, message: `verdict ${read.length + 1} is an ${m[1]}, where the file has a ${planned.kind} spec.` };
        }
        const holds = m[3] === 'true';
        let trace: SmvTrace | null = null;
        if (!holds) {
            const r = parseSmvTrace(lines, i + 1);
            trace = r.trace.states.length > 0 ? r.trace : null;
            i = r.next - 1;
        }
        read.push({ ...planned, holds, nuxmv: m[2].trim(), trace });
    }
    if (read.length < plan.length) return { ok: false, message: `nuXmv printed ${read.length} verdicts for the ${plan.length} expected.` };
    const properties = read.filter(v => v.source === 'user').sort((a, b) => a.index - b.index);
    return { ok: true, properties, others: read.filter(v => v.source !== 'user') };
}
