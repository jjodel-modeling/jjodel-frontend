/**
 * netTypes — the data of the Petri core of the simulator (step 3a, R-SIM-21..33).
 *
 * Pure types: no React, no store, no L proxies, no JjEL (R-SIM-14). The core
 * sits beside the committed step (`step.ts`, `types.ts`) and is not wired yet:
 * the panel and the run-state move onto it in 3b, which deletes the old step
 * (R-SIM-33). Evidence and the compilation table:
 * docs/discovery/discovery_2026-09-25_sim_step3_petri_core.md §5.
 *
 * The configuration is (σ, e) (spec §2): σ holds the marking, a natural 0..k
 * per place (R-SIM-23), and the declared state attributes (R-SIM-19); e is the
 * input event of the next step, or `null` for ε. The model M is not here: the
 * net is compiled from it once, and the snapshot of step 2 carries it to the
 * guards (`guardContext.ts`).
 */

import type { SimModelView } from './types';
import type { SimStateReader } from './guardContext';
import type { GuardOutcome } from './guardEvaluator';
import type { JjelBitVector } from '../../jjel/evaluator/context';

// ── σ (R-SIM-19, R-SIM-23) ──────────────────────────────────────────────────

/** A state attribute value. An enumeration literal is its name; a `word` attribute holds a bit-vector (R-BV-7). */
export type SimValue = boolean | number | string | JjelBitVector;

/** The finite domain of a semantic attribute (spec §3.2). */
export type Domain =
    | { readonly kind: 'boolean' }
    | { readonly kind: 'range'; readonly min: number; readonly max: number }
    | { readonly kind: 'enum'; readonly literals: readonly string[] }
    /**
     * A bit-vector (R-BV-7): its width is the value of the feature `widthFeature` (a pointer) of each element,
     * an integer from 1 to 128 read from the frozen M at Reset into `CompiledNet.widths`, so two elements of
     * one metaclass may have different widths; constant for the run. Never an input (R-BV-8).
     */
    | { readonly kind: 'word'; readonly widthFeature: string; readonly signed: boolean };

/**
 * A state attribute, declared in the STC per metaclass (R-SIM-19). `marked`
 * and `tokens` are reserved names (R-SIM-30). `metaclass` is `null` for a
 * global attribute, which lives on the model element (`model.[x]`, R-SIM-18).
 * Stored or derived (lane C2, R-SIM-72): exactly one of `initial` and
 * `equation`; a derived attribute is read-only, recomputed on every σ. An input
 * (R-SIM-88) has neither: the environment chooses its value for the step that
 * reads it, so it is never in σ and never assigned (nuXmv's IVAR).
 */
export interface StateAttributeDecl {
    readonly name: string;
    /** DClass id: every instance that is a kind of it carries the attribute; `null`: global. */
    readonly metaclass: string | null;
    readonly space: 'semantic' | 'presentation';
    /** Required when semantic; presentation has no finite domain (R-SIM-18). */
    readonly domain: Domain | null;
    /** A stored attribute's value in the initial σ. */
    readonly initial?: SimValue;
    /** A derived attribute's JjEL equation, `self` its owner (R-SIM-73, R-SIM-75). */
    readonly equation?: string;
    /** An input variable (R-SIM-88): semantic, no initial, no equation; asked by the bridge at the press that reads it. */
    readonly input?: true;
    /**
     * The M1 id of the one instance that carries the attribute, when the declaration is per instance rather than per
     * metaclass (the DCN nucleus, R-DCN-3: a slot of that instance); `metaclass` is then the instance's metaclass.
     */
    readonly instance?: string;
    /**
     * The M1 id of the `Variable` instance that declares this global (R-SIM-148, `modelGlobals`): the element that
     * names its `twice` and `two-spaces` defects in the place of the model.
     */
    readonly variable?: string;
}

/**
 * What makes a declaration wrong (R-SIM-68, R-SIM-71): the key or a record as
 * stored (`key`, `record`, from the codec), or what the compiler finds.
 */
export type DeclarationDefectCode =
    | 'key' | 'record' | 'initial' | 'no-domain' | 'bounds' | 'reserved' | 'metaclass' | 'two-spaces' | 'twice'
    // lane C2 (R-SIM-73..75): both or neither of initial and equation; an equation that does not parse, that the
    // subset checker rejects, that reads `event`, or that sits on a cycle; a derived value that fails at Reset.
    | 'exclusive' | 'parse' | 'subset' | 'event' | 'cycle' | 'derived'
    // R-SIM-88: an input on presentation, or an equation that reads an input.
    | 'input'
    // R-BV-7: a `word` element whose width feature has no integer value from 1 to 128.
    | 'width'
    // R-SIM-149: a halting place marked in σ0, a defect of the declaration; Reset never halts.
    | 'halting-initial';

/** A defect of the declarations, reported at Reset; never an element of the net. */
export interface DeclarationDefect {
    /** The position of the record (codec) or of the declaration (compiler); `null` for the key. */
    readonly index: number | null;
    /** The declared name, when readable. */
    readonly name: string | null;
    readonly code: DeclarationDefectCode;
    /** Short, with no id in it: `initial 7 outside 0..3`, `not JSON`. */
    readonly message: string;
    /** For `two-spaces` and `twice`: the element where the two declarations meet; for `derived`, where the value failed. */
    readonly element?: string;
}

/** The values of the derived attributes on one σ, by space, as `attrs` and `presentation` hold the stored ones. */
export interface DerivedValues {
    readonly attrs: ReadonlyMap<string, ReadonlyMap<string, SimValue>>;
    readonly presentation: ReadonlyMap<string, ReadonlyMap<string, SimValue>>;
}

/**
 * A read of an input declaration (R-SIM-88), folded to the element it reads:
 * what the environment is asked before a step whose guards or actions read it.
 */
export interface InputRead {
    readonly element: string;
    readonly attr: string;
    readonly domain: Domain;
}

/** σ, owned by the engine. The marking maps a place to 1..k; an absent place holds 0. */
export interface SimState {
    readonly marking: ReadonlyMap<string, number>;
    /** Element id (the model id for a global) → attribute → value. */
    readonly attrs: ReadonlyMap<string, ReadonlyMap<string, SimValue>>;
    readonly presentation: ReadonlyMap<string, ReadonlyMap<string, SimValue>>;
    /**
     * The derived attributes, read-only (R-SIM-73): built from this σ by the
     * `DerivedOracle`, never copied from another σ. Absent when none is declared.
     */
    readonly derived?: DerivedValues;
}

/** (σ, e). `event` is an event instance id, or `null` for ε; every step consumes it. */
export interface NetConfiguration {
    readonly state: SimState;
    readonly event: string | null;
}

/** The read-only accessor of σ (R-SIM-30): step 2's reader plus the count. */
export interface SimStateAccess extends SimStateReader {
    tokens(elementId: string): number;
}

// ── the STC and the view the compiler reads ─────────────────────────────────

/**
 * The STC of the Petri core, from the flat `sim*` keys (R-SIM-2, R-SIM-32).
 * Every role is a pointer. The shape is `petri` exactly when `simArc` is set
 * (R-SIM-31); `bound` is k, default 1 (R-SIM-23); `terminal` is optional
 * (R-SIM-28). The event role is all or nothing, as in `stcFromRoles`.
 */
export interface NetStc {
    readonly shape: 'control-flow' | 'petri';
    readonly bound: number;
    readonly node?: string;
    readonly transition?: string;
    /** The metaclass rule: one token on each instance (the boolean kind). */
    readonly initial?: string;
    /** The integer feature of the initial marking (the natural kind, R-SIM-9, R-SIM-28). */
    readonly initialMarking?: string;
    readonly terminal?: string;
    /** R-SIM-53: the metaclass whose marked instance terminates the run, other tokens aside. */
    readonly activityFinal?: string;
    /** R-SIM-149: the metaclass whose marked instance stops the run as an error, σ kept as before the step. */
    readonly halting?: string;
    readonly ownedTransitions?: string;
    readonly source?: string;
    readonly nextState?: string;
    readonly fork?: string;
    readonly join?: string;
    readonly guard?: string;
    /** The `Action [0..*]` features by site role (R-SIM-52, R-SIM-69): the transition's own, a place's entry, its exit. */
    readonly action?: string;
    readonly entry?: string;
    readonly exit?: string;
    /**
     * R-SIM-90: every attribute bound to Guard, Action, Entry and Exit, in bag order; the field
     * above is the first of the list. Absent when the role is unbound. A hand-built STC may carry
     * the first alone, so the readers go through `featuresOf` (netCompile.ts).
     */
    readonly guards?: readonly string[];
    readonly actions?: readonly string[];
    readonly entries?: readonly string[];
    readonly exits?: readonly string[];
    readonly arc?: string;
    readonly arcSource?: string;
    readonly arcTarget?: string;
    readonly arcWeight?: string;
    readonly inhibitorArc?: string;
    readonly event?: string;
    readonly trigger?: string;
    readonly eventIdentifier?: string;
    /** R-SIM-50: the metaclass whose marked instance makes the configuration accepting; the run goes on. */
    readonly accepting?: string;
    /** R-SIM-51: the attribute of a node read on frozen M as the output of the marked state (Moore). */
    readonly stateOutput?: string;
    /** R-SIM-51: the attribute of a transition read on frozen M as the output of its firing (Mealy). */
    readonly transitionOutput?: string;
}

/**
 * The read interface of the compiler: the committed view plus two readers by
 * feature POINTER, never by name (the 3b adapter implements them with
 * `objectSlots.ts` over the raw lookup). Both answer `[]` for an unset or
 * missing slot, without `null` entries.
 */
export interface NetModelView extends SimModelView {
    references(objectId: string, featureId: string): string[];
    values(objectId: string, featureId: string): unknown[];
}

// ── the compiled net ────────────────────────────────────────────────────────

/** An arc of a transition: a place and a natural weight ≥ 1 (R-SIM-23). */
export interface Arc {
    readonly place: string;
    readonly weight: number;
}

/**
 * Where the actions of a step come from (R-SIM-17): the exit of each place of
 * the preset, the transition's own elements (edges, the Petri transition), the
 * entry of each place of the postset. One parallel assignment for them all.
 */
export interface ActionSite {
    readonly element: string;
    readonly role: 'exit' | 'transition' | 'entry';
}

/**
 * A transition of the net (R-SIM-21). A control-flow edge is one, a fork or a
 * join node fuses its edges into one (R-SIM-22, R-SIM-31), a Petri transition
 * is one.
 */
export interface NetTransition {
    /** The edge id; a fused fork/join: the node id, or `node#edge` when the node has several. */
    readonly id: string;
    /** The M elements compiled into it, in order: for the label and the canvas (3c). */
    readonly origin: readonly string[];
    /** One arc per place, weights summed. */
    readonly preset: readonly Arc[];
    readonly postset: readonly Arc[];
    /** Guard conjuncts `tokens(place) < weight` (R-SIM-24, R-SIM-30). */
    readonly inhibitors: readonly Arc[];
    /** Event instance ids; `[]`: accepted by ε only (R-SIM-16). */
    readonly triggers: readonly string[];
    /** The elements whose guard applies, conjoined; `[]`: no guard, true (R-SIM-17). */
    readonly guardSites: readonly string[];
    /**
     * An explicit `else`: its guard is not (g1 or … or gn) over these siblings (R-SIM-25, R-SIM-31),
     * conjoined with its remaining `guardSites`, a fused transition's other edges (G7).
     */
    readonly elseOf: readonly string[] | null;
    readonly actionSites: readonly ActionSite[];
}

export type NetDefectCode =
    | 'no-target' | 'no-source' | 'not-a-place' | 'pseudo-chain' | 'pseudo-open'
    | 'bad-arc' | 'bad-weight' | 'else-twice' | 'else-position' | 'initial-over-bound';

/** A compile defect (R-SIM-31): the element never becomes a candidate, and the reason is kept. */
export interface NetDefect {
    readonly element: string;
    readonly code: NetDefectCode;
    readonly message: string;
}

export interface CompiledNet {
    readonly modelId: string;
    readonly places: ReadonlySet<string>;
    /** In compile order. A defective transition is not here, only in `defects`. */
    readonly transitions: readonly NetTransition[];
    /** k (R-SIM-23). */
    readonly bound: number;
    /** F, the places that are a kind of `simTerminal`; `null` when the role is unset (R-SIM-27, R-SIM-28). */
    readonly final: ReadonlySet<string> | null;
    /** The places that are a kind of `simActivityFinal` (R-SIM-53); absent or `null` when the role is unset. */
    readonly activityFinal?: ReadonlySet<string> | null;
    /** The places that are a kind of `simHalting` (R-SIM-149), apart from F; absent or `null` when the role is unset. */
    readonly halting?: ReadonlySet<string> | null;
    /** The places that are a kind of `simAccepting` (R-SIM-50), never merged into F; absent or `null` when the role is unset. */
    readonly accepting?: ReadonlySet<string> | null;
    /**
     * The role-bound outputs (R-SIM-51), read once at Reset: a place's `simStateOutput` values, a transition's
     * `simTransitionOutput` values on its own elements; no entry without a value; absent or `null` without the role.
     */
    readonly stateOutputs?: ReadonlyMap<string, readonly SimValue[]> | null;
    readonly transitionOutputs?: ReadonlyMap<string, readonly SimValue[]> | null;
    readonly hasEventRole: boolean;
    readonly attributes: readonly StateAttributeDecl[];
    /**
     * Element → attribute → its declaration: what an assignment may target, and in which domain.
     * A declaration with an `equation` is derived, never a target (R-SIM-75).
     */
    readonly declared: ReadonlyMap<string, ReadonlyMap<string, StateAttributeDecl>>;
    /** Element → attribute → the width of its `word` declaration, resolved at Reset (R-BV-7); absent when none. */
    readonly widths?: ReadonlyMap<string, ReadonlyMap<string, number>>;
    readonly initial: SimState;
    readonly defects: readonly NetDefect[];
    /** The declarations that are wrong (R-SIM-71); each still applies where it can, the first of a name winning. */
    readonly declarationDefects?: readonly DeclarationDefect[];
}

// ── the step's oracles: the core stays pure (R-SIM-14) ──────────────────────

/** The guard of one site, evaluated read-only on σ and the frozen M (the 3b bridge wires `guardEvaluator.ts`). */
export type GuardOracle = (site: string, event: string | null, state: SimStateAccess) => GuardOutcome;

export interface SimAssignment {
    readonly element: string;
    readonly attr: string;
    readonly value: SimValue;
}

export type ActionOutcome =
    | { readonly kind: 'ok'; readonly assignments: readonly SimAssignment[] }
    | { readonly kind: 'defect'; readonly detail: string };

/** The actions of one site. Every right-hand side is evaluated on σ, the state BEFORE the step (spec §4.4). */
export type ActionOracle = (site: ActionSite, event: string | null, state: SimStateAccess) => ActionOutcome;

/** A derived attribute of one element that has no value on a σ: its equation threw, or returned no `SimValue`. */
export interface DerivedFailure {
    readonly element: string;
    readonly attr: string;
    /** A presentation failure never stops the semantics (R-SIM-74). */
    readonly space: 'semantic' | 'presentation';
    readonly detail: string;
}

/**
 * Every derived attribute evaluated on `state`, in dependency order, into a
 * fresh `DerivedValues` (R-SIM-73); what gave no value is left out and listed.
 * The domain is the core's to check, as for an assignment.
 */
export type DerivedOracle = (state: SimState) => { readonly derived: DerivedValues; readonly failures: readonly DerivedFailure[] };

// ── candidates, label, outcome, status (spec §4.2-§4.5) ─────────────────────

export interface Candidate {
    readonly transition: string;
    /** Firing it would put `value` tokens on `place`, above k: choosing it halts (R-SIM-23). */
    readonly unsafe: { readonly place: string; readonly value: number } | null;
}

/** What the evaluation of one structurally enabled transition said. */
export type Evaluation =
    | GuardOutcome
    | { readonly kind: 'inhibited'; readonly place: string }
    | { readonly kind: 'else'; readonly outcome: GuardOutcome };

export interface CandidateSet {
    readonly event: string | null;
    /** A terminated configuration has no candidate by definition (R-SIM-27). */
    readonly terminated: boolean;
    readonly candidates: readonly Candidate[];
    readonly evaluated: ReadonlyArray<{ readonly transition: string; readonly outcome: Evaluation }>;
}

/** The label of a step (spec §4.5): the inputs, every guard evaluated, and what the step did. */
export interface NetLabel {
    readonly event: string | null;
    readonly selector: string | null;
    readonly candidates: readonly string[];
    readonly evaluated: CandidateSet['evaluated'];
    readonly consumed: readonly Arc[];
    readonly produced: readonly Arc[];
    readonly assignments: readonly SimAssignment[];
}

/** Why a run stops (R-SIM-23, spec §3.2, R-SIM-17); the status stays `Halted` until Reset (R-SIM-29). */
export type HaltReason =
    | { readonly kind: 'unsafe'; readonly place: string; readonly value: number; readonly bound: number }
    | { readonly kind: 'domain'; readonly element: string; readonly attr: string; readonly value: SimValue }
    | { readonly kind: 'double-assignment'; readonly element: string; readonly attr: string }
    | { readonly kind: 'action-defect'; readonly site: ActionSite; readonly detail: string }
    /** An action of `site` assigned an attribute `element` does not declare (R-SIM-70): ids, for the caller to name. */
    | { readonly kind: 'undeclared'; readonly site: ActionSite; readonly element: string; readonly attr: string }
    /** A semantic derived attribute of `element` failed on σ′ (R-SIM-73). */
    | { readonly kind: 'derived'; readonly element: string; readonly attr: string; readonly detail: string }
    /** An action of `site` assigned a derived attribute (R-SIM-75), or an input (`input`, R-SIM-88). */
    | { readonly kind: 'read-only'; readonly site: ActionSite; readonly element: string; readonly attr: string; readonly input?: true }
    /**
     * DCN (spec §6, R-DCN-2): after the step the instance `element` falls in no class of the complete viewpoint
     * `viewpoint`, a name; `detail` when an invariant of the viewpoint gave no verdict.
     */
    | { readonly kind: 'unclassified'; readonly element: string; readonly viewpoint: string; readonly detail?: string }
    /** DCN (spec §6): after the step `element` falls in every class of `classes`, two or more, of the non-overlapping `viewpoint`. */
    | { readonly kind: 'ambiguous'; readonly element: string; readonly viewpoint: string; readonly classes: readonly string[] }
    /** R-SIM-149: the step's post-marking marks `place`, a halting place; σ and the marking are kept as before the step. */
    | { readonly kind: 'halting'; readonly place: string }
    /**
     * OL-Core (`olNucleus.ts`, R-OL-11, R-OL-22): the instance `transition` is a `halt` operation, or its
     * `haltWhen` held on σ; or (`transition` null) the post-state broke the `haltUnless` predicate `index`.
     */
    | { readonly kind: 'ol-halt'; readonly cause: 'halt' | 'haltWhen' | 'haltUnless'; readonly transition: string | null; readonly index?: number };

/**
 * The outcome of a step. `halted` leaves σ as it was and consumes the event;
 * `inadmissible` is a selector the step refuses, with nothing consumed.
 */
export type StepOutcome =
    | { readonly kind: 'fired'; readonly next: NetConfiguration; readonly label: NetLabel }
    | { readonly kind: 'discard' | 'quiescence'; readonly next: NetConfiguration; readonly label: NetLabel }
    | { readonly kind: 'halted'; readonly reason: HaltReason; readonly next: NetConfiguration; readonly label: NetLabel }
    | { readonly kind: 'inadmissible'; readonly label: NetLabel };

/** The five statuses of a run (R-SIM-29). */
export type NetRunStatus = 'Not started' | 'Running' | 'Terminated' | 'Deadlock' | 'Halted';
