/**
 * olSmvExport — the `.smv` of an OL program as «Export to nuXmv…» downloads it (memo D4, lane L6a,
 * P-2026-12-05-0450): the back end's text (`olToSmv.ts`) after a comment header that holds its name table, so a later
 * load can map the trace's names back (`readOlSmvNames`, `counterexample.ts`). The header is two `--` lines, a
 * comment to nuXmv. Pure.
 */

import { OL_SMV_NAMES_HEADER } from './counterexample';
import { olToSmv } from './olToSmv';
import type { OlSmvResult } from './olToSmv';
import type { OlProgram } from './olTypes';

/** The `.smv` of `program` with the name table as its header; the back end's defects when it refuses the program. */
export function exportOlSmv(program: OlProgram): OlSmvResult {
    const r = olToSmv(program);
    if (!r.ok) return r;
    const table = JSON.stringify([...r.names].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    return { ok: true, smv: `${OL_SMV_NAMES_HEADER}\n-- ${table}\n${r.smv}`, names: r.names };
}
