/**
 * simOlRuns — the registry of the operational-semantics runs, by their net (lane L2, P-2026-12-05-0426; report
 * docs/discovery/discovery_2026-12-05_opsem_panel.md), the twin of `simDcnRuns.ts`.
 *
 * Set by `startOlRun` (simBridge.ts) and read by the bridge's readers (`runStatus`, `runCandidates`,
 * `candidateLabel`) and by the panel's At chip and Watch rows. Module singleton, weak on the net: a run dropped
 * takes its entry. Types only from the opsem core and the OL nucleus: both load behind the codegen build flag
 * (R-GEN-2), the panel hands them to the bridge.
 */

import type { OlFreeVariable, OlNucleus } from '../../../model/objectLayer/olNucleus';
import type { OpsemTrace } from '../../../model/opsem/opsemCompile';
import type { Domain, SimState, SimValue } from '../../../model/simulation/netTypes';
import { uniform } from '../../../model/simulation/simRandom';
import type { InputValue, SimMarkingChip, SimWatchRow } from './simBridge';
import type { InputRow } from './simInputs';

/** The key of the metamodel's `_state` that holds the semantics text (R-OPS-10, keyed like `textSyntax`). */
export const TEXTUAL_SEMANTICS_KEY = 'textSemantics';

/** At most this many Watch rows, as the face's pins (MAX_SIM_PINS). */
const OL_WATCH_ROWS = 4;

/** What the readers of an OL run need beyond its net. */
export interface OlRunText {
    readonly nucleus: OlNucleus;
    /** Where the OL names come from: positions, variables and operations to their M1 objects. */
    readonly trace: OpsemTrace;
    /** M1 id to the name of its class, for the objects the semantics was compiled on. */
    readonly classOf: ReadonlyMap<string, string>;
    /** The values the variables without an initial value took at Reset, in the nucleus's order (step 0 inputs). */
    readonly initial: readonly InputValue[];
}

const olRuns = new WeakMap<object, OlRunText>();

/** Records the OL part of the run of `net`. */
export function registerOlRun(net: object, run: OlRunText): void {
    olRuns.set(net, run);
}

/** The OL part of the run of `net`, `undefined` for a Petri or a DCN run. */
export function olRunOf(net: object): OlRunText | undefined {
    return olRuns.get(net);
}

/** A value of `domain` for the draw `r` in [0, 1): what Random gives a variable without an initial value. */
export function drawDomainValue(domain: Domain, r: number): SimValue {
    switch (domain.kind) {
        case 'boolean': return r < 0.5;
        case 'range': return domain.min + Math.floor(r * (domain.max - domain.min + 1));
        case 'enum': return domain.literals[Math.floor(r * domain.literals.length)];
        case 'word': return 0;
    }
}

/** The value of draw `i` of the run seeded `seed` in `domain`. */
export function drawInitial(domain: Domain, seed: number, i: number): SimValue {
    return drawDomainValue(domain, uniform(seed, i));
}

/** The rows of the «Initial values» dialog: one per free variable, named by its attribute. */
export function olInitialRows(free: readonly OlFreeVariable[]): InputRow[] {
    return free.map(v => ({ key: `${v.object}:${v.attribute}`, element: v.object, attr: v.attribute, label: v.attribute, domain: v.domain }));
}

/** The initial values as the Reset line's title lists them: `a = 3, even = true`. */
export function initialText(values: readonly InputValue[]): string {
    return values.map(v => `${v.attr} = ${String(v.value)}`).join(', ');
}

/** The value of `pc` of the run's object in `state`, `null` when the program has none. */
function pcOf(text: OlRunText, state: SimState): string | null {
    const v = state.attrs.get(text.trace.object.name)?.get('pc');
    return typeof v === 'string' ? v : null;
}

/**
 * A position as the panel names it: the class of its M1 object, lower case, and its index among the positions of that
 * class in preorder (`while #1`); `done` at the end; the literal itself when the trace does not know it.
 */
export function olPositionLabel(text: Pick<OlRunText, 'trace' | 'classOf'>, literal: string): string {
    // P-2026-12-18-0816 (R-OPS-75): the position after a part, made by the compiler, reads as its construct's label and
    // the slot, `for #1 · after body`; never its literal.
    const after = text.trace.connectors?.get(literal);
    if (after) return `${olObjectLabel(text, after.id)} · after ${after.slot}`;
    if (!text.trace.positions.has(literal)) return literal;
    const id = text.trace.positions.get(literal);
    if (id === null || id === undefined) return 'done';
    const cls = text.classOf.get(id);
    if (!cls) return literal;
    let index = 0;
    for (const other of text.trace.positions.values()) {
        if (other !== null && text.classOf.get(other) === cls) index++;
        if (other === id) break;
    }
    return `${cls.toLowerCase()} #${index}`;
}

/**
 * A value of σ as the inspector shows it (P-2026-12-06-2336): `pc` of the run's object is named as the At chip names
 * it (`while #1`, `done`); `null` for any other row, and outside an OL run, so the caller keeps its own text.
 */
export function olValueText(text: OlRunText | undefined, element: string, attr: string, value: SimValue | null): string | null {
    if (!text || attr !== 'pc' || element !== text.trace.object.name || typeof value !== 'string') return null;
    return olPositionLabel(text, value);
}

/**
 * The statements of the program, a reach query's choices (P-2026-12-07-0045): the M1 id of each position, in pc order,
 * labelled as the At chip labels it (`if #1`), never by the raw id.
 */
export function olStatementOptions(text: Pick<OlRunText, 'trace' | 'classOf'>): { readonly id: string; readonly label: string }[] {
    const out: { id: string; label: string }[] = [];
    for (const [literal, id] of text.trace.positions) if (id !== null && !out.some(s => s.id === id)) out.push({ id, label: olPositionLabel(text, literal) });
    return out;
}

/** A line breakpoint's text, `at("<M1 id>")` alone: the twin of `LINE_BREAKPOINT` in codegen/textual/ui/textDebug.ts. */
const LINE_BREAKPOINT = /^\s*at\(\s*"((?:[^"\\]|\\.)*)"\s*\)\s*$/;

/**
 * The condition Debug reads a breakpoint `text` with (P-2026-12-18-1350): a breakpoint on a statement, `at("<id>")`
 * alone, holds at its own position or at one of the positions after its parts (`for #1 · after body`), so a breakpoint
 * on a For stops at its entry and after every turn of the body, as before R-OPS-85. Any other text, and a statement
 * with no position after a part, is returned as it is, byte for byte. Reach queries and Verify keep `at(id)` alone.
 */
export function olBreakpointCondition(trace: Pick<OpsemTrace, 'connectors'>, text: string): string {
    if (!trace.connectors || trace.connectors.size === 0) return text;
    const m = LINE_BREAKPOINT.exec(text);
    if (!m) return text;
    let id: string;
    try {
        id = JSON.parse(`"${m[1]}"`) as string;
    } catch {
        return text;
    }
    const after: string[] = [];
    for (const [literal, a] of trace.connectors) if (a.id === id) after.push(literal);
    return after.length === 0 ? text : [text.trim(), ...after.map(l => `pc == ${JSON.stringify(l)}`)].join(' or ');
}

/** A reach query as the panel says it: the statement's label, then `when` and the condition when there is one. */
export function olReachText(label: string, condition: string | null): string {
    const c = condition?.trim() ?? '';
    return c === '' ? label : `${label} when ${c}`;
}

/** The label of the position of M1 object `id`, as `olPositionLabel`. */
function labelOfId(text: OlRunText, id: string): string {
    return olObjectLabel(text, id);
}

/** `labelOfId` on the trace alone: the label of the position of `id`, its class lower case when it has none. */
function olObjectLabel(text: Pick<OlRunText, 'trace' | 'classOf'>, id: string): string {
    for (const [literal, pos] of text.trace.positions) if (pos === id) return olPositionLabel(text, literal);
    const cls = text.classOf.get(id);
    return cls ? cls.toLowerCase() : id;
}

/** The M1 object a pc literal stands for: a position's own, or the construct of a position after one of its parts. */
function olObjectOf(text: Pick<OlRunText, 'trace'>, literal: string): string | null {
    return text.trace.connectors?.get(literal)?.id ?? text.trace.positions.get(literal) ?? null;
}

/** A transition of an OL run as the choice list and «Last step» name it: its position, then its rule (`while #1: rule 2`). */
export function olCandidateLabel(text: OlRunText, transitionId: string): string {
    const instance = text.nucleus.instances.get(transitionId);
    if (!instance) return transitionId === 'ol-sync' ? 'step' : transitionId;
    const op = text.trace.operations.get(instance.operation);
    if (!op) return instance.operation;
    return `${labelOfId(text, op.id)}: rule ${op.rule}`;
}

/** The At chip: the position `pc` names in `state`, one chip; none when the program has no `pc`. */
export function olAtChips(text: OlRunText, state: SimState): SimMarkingChip[] {
    const pc = pcOf(text, state);
    if (pc === null) return [];
    const label = olPositionLabel(text, pc);
    const id = olObjectOf(text, pc);
    return [{ place: id ?? pc, name: label, tokens: 1, text: label }];
}

/** The At line, the chip's title: the label, then the literal it stands for. */
export function olAtTitle(text: OlRunText, state: SimState): string | null {
    const pc = pcOf(text, state);
    return pc === null ? null : `At ${olPositionLabel(text, pc)} (${pc})`;
}

/** One variable as the Text tab shows it after its declaration (lane L5, P-2026-12-05-0522). */
export interface OlTextValue {
    /** The M1 id of the variable's declaration. */
    readonly id: string;
    readonly attr: string;
    readonly value: SimValue | null;
    /** The step that led to `state` wrote a different value; false at step 0. */
    readonly changed: boolean;
}

/** What an OL run shows on the text of its model: the statement `pc` names, and the variables. */
export interface OlTextMarks {
    /** The M1 id of the current statement; `null` at `done` or without a `pc`. */
    readonly current: string | null;
    readonly values: readonly OlTextValue[];
}

/** The marks of an OL run on `state`, after the step from `prev` (`null` at step 0): every variable, never `pc`. */
export function olTextMarks(text: OlRunText, state: SimState, prev: SimState | null): OlTextMarks {
    const pc = pcOf(text, state);
    // After a part, the Text tab marks the line of the construct (P-2026-12-18-0816).
    const current = pc === null ? null : olObjectOf(text, pc);
    const object = text.trace.object.name;
    const values: OlTextValue[] = [];
    for (const [attr, v] of text.trace.vars) {
        const value = state.attrs.get(object)?.get(attr) ?? null;
        const old = prev === null ? value : prev.attrs.get(object)?.get(attr) ?? null;
        values.push({ id: v.id, attr, value, changed: old !== value });
    }
    return { current, values };
}

/**
 * The Watch rows of an OL run on `state`, after the step from `prev` (`null` at step 0): the variables of the
 * semantics, never `pc` (the At chip shows it). The pins that name a variable choose and order them; with none, every
 * variable in the trace's order. Four rows at most.
 */
export function olWatchRows(
    text: OlRunText, state: SimState, prev: SimState | null, pins: readonly { readonly name: string }[] | null,
): SimWatchRow[] {
    const object = text.trace.object.name;
    // The OL attribute is the variable's name (`a`); the trace's `state` is the semantic field it stands for (`value`).
    const vars = [...text.trace.vars.keys()];
    const pinned = (pins ?? []).map(p => vars.find(attr => attr === p.name)).filter((v): v is string => v !== undefined);
    const chosen = pinned.length > 0 ? pinned : vars;
    const out: SimWatchRow[] = [];
    for (const attr of chosen.slice(0, OL_WATCH_ROWS)) {
        const name = attr;
        const decl = text.nucleus.net.declared.get(object)?.get(attr);
        const value = state.attrs.get(object)?.get(attr) ?? null;
        const old = prev === null ? value : prev.attrs.get(object)?.get(attr) ?? null;
        out.push({
            element: object, attr, name, space: 'semantic', kind: 'VAR', domain: decl?.domain ?? null, value,
            before: old === value ? null : old, changed: old !== value,
        });
    }
    return out;
}
