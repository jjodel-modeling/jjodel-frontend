/**
 * JjEL transformations (R-DCN-46, P-2026-11-28-1630): a printer whose output
 * parses back to the same AST, substitution of places, the weakest
 * precondition of a condition across an action body, and the places an
 * expression reads or a body writes; an action's substitution and the renaming
 * of free names (P-2026-11-28-2325); the qualification of bare feature names
 * to `self.` (R-DCN-54, P-2026-11-29-1810).
 */

export { printJjel, printAction, JjelPrintError, JJEL_PRINT_PRECEDENCE, JJEL_PRINT_LEVELS } from './print';
export type { JjelPrintedInfix, JjelPrintPrecedence } from './print';
export { SubstitutionMap, substitute, readsOf, cloneJjel, slotPlace, statePlace, placeText, samePlace, substituteAction, renameFree } from './substitute';
export type { JjelPlace, JjelRenaming } from './substitute';
export { weakestPrecondition, writesOf } from './wp';
export { qualifyBareNames } from './qualify';
export type { BareNameScope, QualifiedBareNames } from './qualify';
