/**
 * olTypes — OL-Core, the kernel of the object layer as a TypeScript IR
 * (docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md §9.2, amended by §10).
 *
 * There is no concrete syntax and no metamodel (Q10): front ends build these
 * values, the back end (`olToSmv.ts`) prints them as nuXmv, `olPrint.ts` dumps
 * them for debugging. Elements refer to each other by name. Guards, right-hand
 * sides and targets are JjEL ASTs: state attributes are read and written as
 * `x.[a]`, frozen features as `x.f`, inputs as `input.x`, parameters by name.
 * Pure types; no behaviour.
 */

import type { JjelExpression } from '../../jjel/types/ast';

/** R-OL-1: the program declares its step; Interleave by default. */
export type OlStepMode = 'interleave' | 'sync';

export type OlType =
    | { readonly kind: 'boolean' }
    | { readonly kind: 'enum'; readonly literals: readonly string[] }
    | { readonly kind: 'range'; readonly lo: number; readonly hi: number }
    | { readonly kind: 'word'; readonly width: number; readonly signed: boolean };

export interface OlProgram {
    readonly name: string;
    readonly stepMode?: OlStepMode;
    readonly classes: readonly OlClass[];
    readonly objects: readonly OlObject[];
    /** Environment inputs, one `IVAR` each, read as `input.<name>`. */
    readonly inputs?: readonly OlInput[];
    /** R-OL-3: the events of the `ev` input; empty means the alphabet is {ε}. */
    readonly events?: readonly OlEvent[];
    readonly properties?: readonly OlSpec[];
    /**
     * A2 (R-OL-11): predicates over object names, checked on the post-state of
     * every fired step; the step halts (and keeps every variable) when one is
     * false. A stutter or an idle step is never checked.
     */
    readonly haltUnless?: readonly JjelExpression[];
    /**
     * R-OL-21: a predicate over object names that tells termination from
     * deadlock, printed as `DEFINE terminated`; `halted` stays the defect flag.
     */
    readonly terminatedWhen?: JjelExpression;
}

export interface OlClass {
    readonly name: string;
    readonly isAbstract?: boolean;
    /** Names of the superclasses. */
    readonly supers?: readonly string[];
    readonly features?: readonly OlFeature[];
    readonly operations?: readonly OlOperation[];
}

export type OlFeature = OlAttribute | OlReference;

export interface OlAttribute {
    readonly kind: 'attribute';
    readonly name: string;
    readonly type: OlType;
    /** A frozen feature (fixed by the model) or a state attribute (§3.2). */
    readonly isFrozen: boolean;
    readonly defaultValue?: JjelExpression;
}

/** Always frozen (§3.3, Q12). `upper` -1 is unbounded. */
export interface OlReference {
    readonly kind: 'reference';
    readonly name: string;
    /** Name of the target class. */
    readonly target: string;
    readonly lower: number;
    readonly upper: number;
}

/** An operation parameter (R-OL-8): one `IVAR` per instance, read by its name. */
export interface OlParameter {
    readonly name: string;
    readonly type: OlType;
}

export interface OlOperation {
    readonly name: string;
    /** Absent means `true`. */
    readonly pre?: JjelExpression;
    /** One parallel assignment. */
    readonly body: readonly OlAction[];
    /** R-OL-2: `false` extends the inherited operation as a guarded contribution. */
    readonly replaces?: boolean;
    /** R-OL-3: event names, any-of; empty means ε. */
    readonly triggers?: readonly string[];
    readonly params?: readonly OlParameter[];
    /**
     * The explicit halt: every firing of an instance sets `halted` and keeps
     * every variable, whatever the body writes. Allowed on the operation an
     * instance takes its guard from, not on an extending contribution.
     */
    readonly halt?: boolean;
    /**
     * A1 (R-OL-11): a condition on the pre-state; a firing for which it holds
     * halts and keeps every variable. `halt: true` is `haltWhen: true`. Same
     * placement rule as `halt`.
     */
    readonly haltWhen?: JjelExpression;
}

/** `<target> := <value>` or, R-OL-4, `<target> += <value>`. The target is a `StateAccess`. */
export interface OlAssign {
    readonly kind: 'assign';
    readonly op: ':=' | '+=';
    readonly target: JjelExpression;
    readonly value: JjelExpression;
}

/** `for <variable> in <collection> : <body>`, over a frozen collection, unrolled (§3.5). */
export interface OlForEach {
    readonly kind: 'forEach';
    readonly variable: string;
    readonly collection: JjelExpression;
    readonly body: readonly OlAction[];
}

export type OlAction = OlAssign | OlForEach;

export interface OlObject {
    readonly name: string;
    /** Name of its class. */
    readonly class: string;
    /** Frozen values and initial state. */
    readonly values?: readonly OlValue[];
    /** A comment per operation instance, by operation name, printed before its enabledness. */
    readonly comments?: Readonly<Record<string, string>>;
}

/** An attribute value (`expr`, a literal) or a reference value (`objects`, by name). */
export interface OlValue {
    readonly feature: string;
    readonly expr?: JjelExpression;
    readonly objects?: readonly string[];
}

export interface OlInput {
    readonly name: string;
    readonly type: OlType;
}

export interface OlEvent {
    readonly name: string;
}

export type OlSpecKind = 'invar' | 'ltl' | 'ctl';

export interface OlSpec {
    readonly kind: OlSpecKind;
    readonly formula: OlFormula;
}

/**
 * A property over object-layer names (§4.6). JjEL has no temporal operator, so
 * the temporal skeleton is a tree of its own; its atoms are JjEL expressions in
 * which an object name denotes that object.
 */
export type OlFormula =
    | { readonly kind: 'atom'; readonly expr: JjelExpression }
    /** R-OL-18: the back end's `halted`, which no object name reaches. */
    | { readonly kind: 'halted' }
    | { readonly kind: 'not' | 'G' | 'F' | 'X' | 'AG' | 'AF' | 'AX' | 'EG' | 'EF' | 'EX'; readonly arg: OlFormula }
    | { readonly kind: 'and' | 'or' | 'implies' | 'U'; readonly left: OlFormula; readonly right: OlFormula };

/** A translation defect: the program is refused (front end A, §10.2). */
export interface OlDefect {
    readonly code: string;
    readonly message: string;
}
