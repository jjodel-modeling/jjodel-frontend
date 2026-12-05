/**
 * opsemSmv: the `.smv` of a compiled semantics, through the object layer's back end (`olToSmv`), with the free state
 * variables left unconstrained in `INIT` (memo D3a). Pure.
 */

import { smvStateName } from '../objectLayer/olExprToSmv';
import { olToSmv } from '../objectLayer/olToSmv';
import type { OlSmvResult } from '../objectLayer/olToSmv';
import type { OpsemCompileResult } from './opsemCompile';

/**
 * R-OPS-9, provisional and isolated here: until R-OL-20 lets an `OlAttribute` start unconstrained, the compiler gives
 * a free variable a placeholder initial value and this pass drops its conjunct `<object>_<attribute> = <placeholder>`
 * from the one `INIT` line `olToSmv` prints (`olToSmv.ts`, conjuncts joined by ' & ', each `name = literal`). Delete
 * this function, and its call, when R-OL-20 lands.
 */
export function dropFreeInitials(smv: string, object: string, free: readonly string[]): string {
    if (free.length === 0) return smv;
    const lines = smv.split('\n');
    const i = lines.indexOf('INIT');
    if (i < 0 || i + 1 >= lines.length) throw new Error('opsemToSmv: no INIT line in the back end output');
    const m = /^(\s*)(.*);$/.exec(lines[i + 1]);
    if (!m) throw new Error(`opsemToSmv: the INIT line is not one conjunction: '${lines[i + 1]}'`);
    const prefixes = free.map(a => `${smvStateName(object, a)} = `);
    const conjuncts = m[2].split(' & ');
    const kept = conjuncts.filter(c => !prefixes.some(p => c.startsWith(p)));
    if (conjuncts.length - kept.length !== free.length) throw new Error('opsemToSmv: a free variable has no conjunct in INIT');
    lines[i + 1] = `${m[1]}${kept.length > 0 ? kept.join(' & ') : 'TRUE'};`;
    return lines.join('\n');
}

/** The `.smv` of a successful compilation, or the back end's defects. */
export function opsemToSmv(r: OpsemCompileResult): OlSmvResult {
    if (!r.ok || !r.program || !r.trace) return { ok: false, defects: [{ code: 'opsem', message: 'the semantics did not compile' }] };
    const s = olToSmv(r.program);
    if (!s.ok) return s;
    return { ...s, smv: dropFreeInitials(s.smv, r.trace.object.name, r.free) };
}
