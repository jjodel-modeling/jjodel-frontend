/**
 * Weakest precondition of a condition across an action body (R-DCN-46,
 * P-2026-11-28-1630). The body is one parallel assignment read on the
 * pre-state (R-SIM-17): one map from all its assignments, one substitution.
 *
 * The targets are those of the DCN action mode on `self`: `self.f := e` and
 * `self.[x] := e` (`parseAction(source, { dcn: true })`). Any other receiver,
 * and a place assigned twice, is an error.
 */

import { JjelAction, JjelExpression } from '../types';
import { printAction } from './print';
import { JjelPlace, SubstitutionMap, slotPlace, statePlace, placeText, substitute } from './substitute';

/** The place an action writes; throws, with the target's text, on a receiver other than `self`. */
function placeWritten(a: JjelAction): JjelPlace {
    const t = a.target;
    if (t.object.type === 'Identifier' && t.object.name === 'self') {
        if (t.type === 'SlotTarget') return slotPlace(t.attribute);
        if (t.type === 'StateAccess') return statePlace('self', t.attribute);
    }
    const text = printAction(a);
    throw new Error(`weakestPrecondition: the target of '${text.slice(0, text.indexOf(' := '))}' is not 'self.f' or 'self.[x]'`);
}

/** The parallel assignment of `body` as one map; throws on a place assigned twice. */
function assignmentOf(body: readonly JjelAction[]): SubstitutionMap {
    const map = new SubstitutionMap();
    for (const a of body) {
        const p = placeWritten(a);
        if (map.has(p)) throw new Error(`weakestPrecondition: ${placeText(p)} is assigned twice in one body`);
        map.set(p, a.value);
    }
    return map;
}

/** The places `body` writes, in the order of the body; the same errors as `weakestPrecondition`. */
export function writesOf(body: readonly JjelAction[]): JjelPlace[] {
    return assignmentOf(body).places();
}

/** `cond` on the post-state of `body`, as a condition on its pre-state. */
export function weakestPrecondition(body: readonly JjelAction[], cond: JjelExpression): JjelExpression {
    return substitute(cond, assignmentOf(body));
}
