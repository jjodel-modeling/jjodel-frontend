/**
 * opsemSmv: the `.smv` of a compiled semantics, through the object layer's back end (`olToSmv`). A free state
 * variable has no value in the program, so the back end leaves it unconstrained in `INIT` (R-OL-20, memo D3a). Pure.
 */

import { olToSmv } from '../objectLayer/olToSmv';
import type { OlSmvResult } from '../objectLayer/olToSmv';
import type { OpsemCompileResult } from './opsemCompile';

/** The `.smv` of a successful compilation, or the back end's defects. */
export function opsemToSmv(r: OpsemCompileResult): OlSmvResult {
    if (!r.ok || !r.program || !r.trace) return { ok: false, defects: [{ code: 'opsem', message: 'the semantics did not compile' }] };
    return olToSmv(r.program);
}
