/**
 * olToSmv — an `OlProgram` as nuXmv text, the back end of the object layer
 * (docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md §4, §10).
 *
 * The program is flattened by `olFlatten.ts`, then printed:
 * - one flat `VAR` per (object, state attribute) (§4.2, R-OL-8), plus the
 *   absorbing `halted` (§10.2);
 * - inputs and operation parameters as `IVAR`s (R-OL-8);
 * - Interleave (§4.3, §4.4, §10.1): `IVAR sel` over the instances plus `idle`,
 *   `IVAR ev` over the events plus `eps` when the program declares events,
 *   `en_<object>_<operation>` per instance (accepting the event, any-of, or
 *   `eps` when untriggered, and the guard), `any_enabled`, and `TRANS` as a case
 *   over `sel` with explicit frame conditions; `idle` covers discard,
 *   quiescence and the stutter after a halt;
 * - Sync (§4.5): `ASSIGN next(v) := case … esac` per state variable, and for
 *   each pair of writers of one target within one object the obligation
 *   `INVARSPEC !(en_a & en_b)` (`LTLSPEC G` when the guards read an input,
 *   which `INVARSPEC` cannot);
 * - a step that would assign a range attribute outside its domain sets
 *   `halted` and keeps every variable (§10.2, §10.3); the over-bound value is
 *   only tested, never assigned; `INVARSPEC !halted` is emitted in addition;
 * - an operation marked `halt` sets `halted` on every firing and keeps every
 *   variable, and one with `haltWhen` (A1, R-OL-11) on every firing whose
 *   pre-state satisfies it, through the same per-instance halting condition;
 *   an object's comment for an instance is printed before its enabledness;
 * - a `haltUnless` predicate (A2, R-OL-11) is checked on the post-state of a
 *   fired step: each state variable is replaced by its next value, the guarded
 *   value of the branch under Interleave, the `case` without its stop branch
 *   under Sync (gated by some enabledness, so a stutter never halts);
 * - a state variable without an initial value has no `INIT` conjunct and
 *   starts anywhere in its domain (R-OL-20);
 * - `terminatedWhen` (R-OL-21) is the last `DEFINE`, `terminated`, which
 *   tells termination from deadlock; absent, nothing is printed;
 * - the user properties with the same naming (§4.6).
 *
 * Every identifier and constant it emits is checked against every other:
 * the naming rule `<object>_<attribute>` is not injective by itself, so a
 * collision is a defect, and the inverse is the table `names` returned with the
 * text. Pure; a program with defects is refused (front end A, §10.2).
 */

import type { JjelExpression } from '../../jjel/types/ast';
import { SmvTranslationDefect } from '../simulation/bvToSmv';
import { olFlatten, olLeafOf } from './olFlatten';
import type { OlFlatOperation, OlFlatProgram, OlWrite } from './olFlatten';
import { olAssignable, olExprToSmv, olSmvType, olTypeText, smvInputName, smvParamName, smvStateName } from './olExprToSmv';
import type { OlSmvText } from './olExprToSmv';
import type { OlDefect, OlFormula, OlProgram, OlType } from './olTypes';

/** What a name of the `.smv` stands for: the inverse of the naming rule. */
export type OlSmvName =
    | { readonly kind: 'state'; readonly object: string; readonly attribute: string }
    | { readonly kind: 'input'; readonly name: string }
    | { readonly kind: 'param'; readonly object: string; readonly operation: string; readonly param: string }
    | { readonly kind: 'instance'; readonly object: string; readonly operation: string }
    | { readonly kind: 'enabled'; readonly object: string; readonly operation: string }
    | { readonly kind: 'halt'; readonly object: string | null; readonly operation: string | null }
    | { readonly kind: 'event'; readonly name: string }
    | { readonly kind: 'literal'; readonly name: string }
    | { readonly kind: 'fixed'; readonly name: 'sel' | 'ev' | 'eps' | 'idle' | 'halted' | 'any_enabled' | 'terminated' };

export type OlSmvResult =
    | { readonly ok: true; readonly smv: string; readonly names: ReadonlyMap<string, OlSmvName> }
    | { readonly ok: false; readonly defects: readonly OlDefect[] };

/** The keywords of the nuXmv input language that a generated name must avoid. */
const KEYWORDS = new Set([
    'MODULE', 'DEFINE', 'MDEFINE', 'CONSTANTS', 'VAR', 'IVAR', 'FROZENVAR', 'INIT', 'TRANS', 'INVAR', 'SPEC', 'CTLSPEC',
    'LTLSPEC', 'PSLSPEC', 'COMPUTE', 'NAME', 'INVARSPEC', 'FAIRNESS', 'JUSTICE', 'COMPASSION', 'ISA', 'ASSIGN',
    'CONSTRAINT', 'SIMPWFF', 'CTLWFF', 'LTLWFF', 'PSLWFF', 'COMPWFF', 'IN', 'MIN', 'MAX', 'MIRROR', 'PRED',
    'PREDICATES', 'process', 'array', 'of', 'boolean', 'integer', 'real', 'word', 'word1', 'bool', 'signed',
    'unsigned', 'extend', 'resize', 'sizeof', 'uwconst', 'swconst', 'EX', 'AX', 'EF', 'AF', 'EG', 'AG', 'E', 'F',
    'O', 'G', 'H', 'X', 'Y', 'Z', 'A', 'U', 'S', 'V', 'T', 'BU', 'EBF', 'ABF', 'EBG', 'ABG', 'case', 'esac', 'mod',
    'next', 'init', 'union', 'in', 'xor', 'xnor', 'self', 'TRUE', 'FALSE', 'count', 'abs', 'max', 'min', 'toint',
    'floor', 'typeof', 'READ', 'WRITE', 'CONSTARRAY', 'time', 'clock', 'FUN', 'ITYPE',
]);

const HALTED = 'halted';
const TERMINATED = 'terminated';

class Namespace {
    readonly names = new Map<string, OlSmvName>();
    private readonly constants = new Map<string, OlSmvName>();
    constructor(private readonly defects: OlDefect[]) {}

    /** A variable or a `DEFINE`: unique among all names and constants. */
    identifier(name: string, meaning: OlSmvName): void {
        if (KEYWORDS.has(name)) this.defects.push({ code: 'name-keyword', message: `'${name}' is a nuXmv keyword` });
        const clash = this.names.get(name) ?? this.constants.get(name);
        if (clash) this.defects.push({ code: 'name-collision', message: `'${name}' names both ${show(clash)} and ${show(meaning)}` });
        this.names.set(name, meaning);
    }

    /** A symbolic constant: may repeat across enumerations, never equal to a variable. */
    constant(name: string, meaning: OlSmvName): void {
        if (KEYWORDS.has(name)) this.defects.push({ code: 'name-keyword', message: `'${name}' is a nuXmv keyword` });
        const clash = this.names.get(name);
        if (clash) this.defects.push({ code: 'name-collision', message: `'${name}' names both ${show(clash)} and ${show(meaning)}` });
        const prev = this.constants.get(name);
        if (prev && prev.kind === 'instance' && meaning.kind === 'instance') {
            this.defects.push({ code: 'name-collision', message: `'${name}' names both ${show(prev)} and ${show(meaning)}` });
        }
        if (!prev) this.constants.set(name, meaning);
    }

    all(): ReadonlyMap<string, OlSmvName> {
        return new Map([...this.constants, ...this.names]);
    }
}

function show(n: OlSmvName): string {
    switch (n.kind) {
        case 'state': return `the state attribute ${n.object}.${n.attribute}`;
        case 'input': return `the input ${n.name}`;
        case 'param': return `the parameter ${n.param} of ${n.object}.${n.operation}`;
        case 'instance': return `the instance ${n.object}.${n.operation}`;
        case 'enabled': return `the enabledness of ${n.object}.${n.operation}`;
        case 'halt': return n.object ? `the halting condition of ${n.object}.${n.operation}` : 'the halting condition';
        case 'event': return `the event ${n.name}`;
        case 'literal': return `the literal ${n.name}`;
        case 'fixed': return `the generated ${n.name}`;
    }
}

const instanceName = (op: OlFlatOperation): string => `${op.object}_${op.operation}`;
const enabledName = (op: OlFlatOperation): string => `en_${instanceName(op)}`;
const haltName = (op: OlFlatOperation): string => `halt_${instanceName(op)}`;
const writeKey = (w: { object: string; attribute: string }): string => `${w.object}.${w.attribute}`;

/** Whether a resolved expression reads an `IVAR` (an input or a parameter). */
function readsInput(e: unknown): boolean {
    if (typeof e !== 'object' || e === null) return false;
    const l = olLeafOf(e as JjelExpression);
    if (l) return l.leaf === 'input' || l.leaf === 'param';
    return Object.values(e).some(readsInput);
}

function tr(e: JjelExpression, where: string): OlSmvText {
    try {
        return olExprToSmv(e);
    } catch (err) {
        if (err instanceof SmvTranslationDefect) throw new SmvTranslationDefect(`${where}: ${err.message}`);
        throw err;
    }
}

function boolText(e: JjelExpression, where: string): string {
    const x = tr(e, where);
    if (x.type.kind !== 'boolean') throw new SmvTranslationDefect(`${where} needs a boolean`);
    return x.text;
}

/** A conjunction or disjunction of texts, `TRUE` / `FALSE` when empty. */
const conj = (xs: readonly string[]): string => (xs.length === 0 ? 'TRUE' : xs.join(' & '));
const disj = (xs: readonly string[]): string => (xs.length === 0 ? 'FALSE' : xs.join(' | '));
const paren = (x: string): string => (/^[A-Za-z0-9_]+$/.test(x) || (x.startsWith('(') && x.endsWith(')')) ? x : `(${x})`);
/** `x` parenthesized unless it is one token or one balanced parenthesis: safe for any text, unlike `paren`. */
function wrap(x: string): string {
    if (/^[A-Za-z0-9_]+$/.test(x)) return x;
    let depth = 0;
    for (let i = 0; i < x.length; i++) {
        if (x[i] === '(') depth++;
        else if (x[i] === ')' && --depth === 0) return i === x.length - 1 ? x : `(${x})`;
    }
    return `(${x})`;
}

/**
 * A2: `text` with every identifier in `post` replaced by its value, in one
 * simultaneous pass. Sound because the namespace keeps every variable name
 * distinct from every other identifier and constant.
 */
function substitute(text: string, post: ReadonlyMap<string, string>): string {
    return text.replace(/(?<![A-Za-z0-9_$#.])[A-Za-z_][A-Za-z0-9_$#]*/g, t => post.get(t) ?? t);
}

/** The value a write gives its target: the right-hand side of `:=`, or the target plus the sum of the `+=` terms. */
function writtenValue(w: OlWrite, where: string): string {
    const target = smvStateName(w.object, w.attribute);
    const targetType = olSmvType(w.type);
    const check = (x: OlSmvText): OlSmvText => {
        if (!olAssignable(x.type, targetType)) throw new SmvTranslationDefect(`${where}: the value does not fit ${writeKey(w)} : ${olTypeText(w.type)}`);
        return x;
    };
    if (w.op === ':=') return check(tr(w.values[0], where)).text;
    if (w.type.kind !== 'range' && w.type.kind !== 'word') throw new SmvTranslationDefect(`${where}: += on ${writeKey(w)} needs a range or a word`);
    let text = target;
    for (const v of w.values) {
        // `x += -k` prints as a subtraction.
        if (v.type === 'Unary' && v.operator === '-') text += ` - ${paren(check(tr(v.operand, where)).text)}`;
        else text += ` + ${paren(check(tr(v, where)).text)}`;
    }
    return `(${text})`;
}

/** The condition under which a write leaves the domain of its target, or `null` when it cannot. */
function outOfDomain(w: OlWrite, value: string): string | null {
    if (w.type.kind !== 'range') return null;
    if (/^-?\d+$/.test(value) && Number(value) >= w.type.lo && Number(value) <= w.type.hi) return null;
    return `!(${value} in ${w.type.lo}..${w.type.hi})`;
}

/** The value of a target under a write's own guard: `(G ? e : v)`. */
function guarded(w: OlWrite, value: string, where: string): string {
    if (!w.guard) return value;
    return `(${boolText(w.guard, where)} ? ${value} : ${smvStateName(w.object, w.attribute)})`;
}

function initialText(v: OlFlatProgram['stateVars'][number], initial: JjelExpression): string {
    const where = `initial value of ${v.object}.${v.attribute}`;
    const x = tr(initial, where);
    if (!olAssignable(x.type, olSmvType(v.type))) throw new SmvTranslationDefect(`${where} does not fit ${olTypeText(v.type)}`);
    if (v.type.kind === 'range') {
        const n = Number(x.text);
        if (!/^-?\d+$/.test(x.text) || n < v.type.lo || n > v.type.hi) throw new SmvTranslationDefect(`${where} must be a literal in ${v.type.lo}..${v.type.hi}`);
    }
    return `${smvStateName(v.object, v.attribute)} = ${x.text}`;
}

function formulaText(f: OlFormula, where: string): string {
    switch (f.kind) {
        case 'atom': return boolText(f.expr, where);
        case 'halted': return HALTED;
        case 'not': return `!${paren(formulaText(f.arg, where))}`;
        case 'and': return `(${formulaText(f.left, where)} & ${formulaText(f.right, where)})`;
        case 'or': return `(${formulaText(f.left, where)} | ${formulaText(f.right, where)})`;
        case 'implies': return `(${formulaText(f.left, where)} -> ${formulaText(f.right, where)})`;
        case 'U': return `(${formulaText(f.left, where)} U ${formulaText(f.right, where)})`;
        default: return `${f.kind} ${paren(formulaText(f.arg, where))}`;
    }
}

const TEMPORAL = new Set(['G', 'F', 'X', 'U', 'AG', 'AF', 'AX', 'EG', 'EF', 'EX']);

function temporalKinds(f: OlFormula): string[] {
    switch (f.kind) {
        case 'atom': case 'halted': return [];
        case 'and': case 'or': case 'implies': case 'U': return [...(f.kind === 'U' ? ['U'] : []), ...temporalKinds(f.left), ...temporalKinds(f.right)];
        default: return [...(TEMPORAL.has(f.kind) ? [f.kind] : []), ...temporalKinds(f.arg)];
    }
}

/** What the flattening does not carry, per operation instance: the explicit halt and the comment. */
interface OlInstanceExtra {
    readonly halt: boolean;
    readonly comment: string | null;
}

/**
 * The halt flag of the operation an instance takes its guard from, and the
 * comment its object gives it. A halt on an extending contribution (a class
 * below the declaring one in the instance's hierarchy) is a defect.
 */
function instanceExtras(program: OlProgram, flat: OlFlatProgram, defects: OlDefect[]): ReadonlyMap<string, OlInstanceExtra> {
    const classes = new Map(program.classes.map(c => [c.name, c]));
    const objects = new Map(program.objects.map(o => [o.name, o]));
    const haltsIn = (cls: string, operation: string): boolean => classes.get(cls)?.operations?.find(x => x.name === operation)?.halt === true;
    const haltsWhenIn = (cls: string, operation: string): boolean => classes.get(cls)?.operations?.find(x => x.name === operation)?.haltWhen !== undefined;
    const ancestors = (cls: string, out: Set<string> = new Set()): Set<string> => {
        if (out.has(cls)) return out;
        out.add(cls);
        for (const s of classes.get(cls)?.supers ?? []) ancestors(s, out);
        return out;
    };
    const out = new Map<string, OlInstanceExtra>();
    for (const op of flat.operations) {
        const object = objects.get(op.object);
        for (const c of ancestors(object?.class ?? op.declaredBy)) {
            if (c !== op.declaredBy && ancestors(c).has(op.declaredBy) && (haltsIn(c, op.operation) || haltsWhenIn(c, op.operation))) {
                defects.push({ code: 'halt-extension', message: `${op.object}.${op.operation}: the halt of ${c} is on an extending contribution; write replaces` });
            }
        }
        out.set(instanceName(op), { halt: haltsIn(op.declaredBy, op.operation), comment: object?.comments?.[op.operation] ?? null });
    }
    return out;
}

function print(p: OlFlatProgram, defects: OlDefect[], extras: ReadonlyMap<string, OlInstanceExtra>): { smv: string; names: ReadonlyMap<string, OlSmvName> } | null {
    const ns = new Namespace(defects);
    const interleave = p.stepMode === 'interleave';
    const hasEvents = p.events.length > 0;
    const lines: string[] = [];
    const attempt = (f: () => void): void => {
        try {
            f();
        } catch (err) {
            if (err instanceof SmvTranslationDefect) defects.push({ code: 'expression', message: err.message });
            else throw err;
        }
    };

    // Names first: every collision is reported before any text.
    if (interleave) ns.identifier('sel', { kind: 'fixed', name: 'sel' });
    if (hasEvents) ns.identifier('ev', { kind: 'fixed', name: 'ev' });
    ns.identifier(HALTED, { kind: 'fixed', name: 'halted' });
    if (interleave) ns.identifier('any_enabled', { kind: 'fixed', name: 'any_enabled' });
    if (p.terminatedWhen) ns.identifier(TERMINATED, { kind: 'fixed', name: 'terminated' });
    if (interleave) ns.constant('idle', { kind: 'fixed', name: 'idle' });
    if (hasEvents) ns.constant('eps', { kind: 'fixed', name: 'eps' });
    for (const e of p.events) ns.constant(e, { kind: 'event', name: e });
    for (const i of p.inputs) ns.identifier(smvInputName(i.name), { kind: 'input', name: i.name });
    for (const v of p.stateVars) ns.identifier(smvStateName(v.object, v.attribute), { kind: 'state', object: v.object, attribute: v.attribute });
    const literals = (t: OlType): readonly string[] => (t.kind === 'enum' ? t.literals : []);
    for (const t of [...p.stateVars.map(v => v.type), ...p.inputs.map(i => i.type), ...p.operations.flatMap(o => o.params.map(x => x.type))]) {
        for (const l of literals(t)) ns.constant(l, { kind: 'literal', name: l });
    }
    for (const op of p.operations) {
        ns.identifier(enabledName(op), { kind: 'enabled', object: op.object, operation: op.operation });
        if (interleave) ns.constant(instanceName(op), { kind: 'instance', object: op.object, operation: op.operation });
        for (const x of op.params) ns.identifier(smvParamName(op.object, op.operation, x.name), { kind: 'param', object: op.object, operation: op.operation, param: x.name });
    }

    // A2: the post-state predicates, as text over the state variables.
    const unless: string[] = [];
    for (const [i, e] of (p.haltUnless ?? []).entries()) attempt(() => unless.push(boolText(e, `haltUnless ${i + 1}`)));

    // Values of every write, and the halting condition of every step.
    const values = new Map<OlFlatOperation, Map<string, string>>();
    const halts = new Map<OlFlatOperation, string[]>();
    for (const op of p.operations) {
        const where = `${op.object}.${op.operation}`;
        const vs = new Map<string, string>();
        const hs: string[] = [];
        attempt(() => {
            for (const w of op.writes) {
                const v = writtenValue(w, where);
                vs.set(writeKey(w), v);
                const out = outOfDomain(w, v);
                if (out) hs.push(w.guard ? `(${boolText(w.guard, where)} & ${out})` : out);
            }
        });
        // A1: a pre-state condition, after the domain halts.
        if (op.haltWhen) attempt(() => hs.push(boolText(op.haltWhen!, `haltWhen of ${where}`)));
        // A2 under Interleave: the branch's post value of every variable it writes.
        if (interleave && unless.length > 0) {
            attempt(() => {
                const post = new Map<string, string>();
                for (const w of op.writes) post.set(smvStateName(w.object, w.attribute), wrap(guarded(w, vs.get(writeKey(w))!, where)));
                for (const u of unless) hs.push(`!${wrap(substitute(u, post))}`);
            });
        }
        // The explicit halt: every firing halts, so the condition is constant.
        if (extras.get(instanceName(op))?.halt) hs.splice(0, hs.length, 'TRUE');
        values.set(op, vs);
        halts.set(op, hs);
        if (interleave && hs.length > 0) ns.identifier(haltName(op), { kind: 'halt', object: op.object, operation: op.operation });
    }
    const syncHalts = interleave ? [] : p.operations.flatMap(op => (halts.get(op) ?? []).map(h => `(${enabledName(op)} & ${h})`));
    // The branches of `next(v)` under Sync, stop branch apart; A2 reads them as the post value.
    const syncBranches = (v: OlFlatProgram['stateVars'][number]): string[] => {
        const name = smvStateName(v.object, v.attribute);
        const branches: string[] = [];
        for (const op of p.operations) {
            const w = op.writes.find(x => x.object === v.object && x.attribute === v.attribute);
            if (!w) continue;
            const value = values.get(op)!.get(writeKey(w))!;
            const cond = w.guard ? `${enabledName(op)} & ${boolText(w.guard, `${op.object}.${op.operation}`)}` : enabledName(op);
            branches.push(`${cond} : ${value};`);
        }
        branches.push(`TRUE : ${name};`);
        return branches;
    };
    if (!interleave && unless.length > 0 && defects.length === 0) {
        attempt(() => {
            const post = new Map<string, string>();
            for (const v of p.stateVars) {
                const bs = syncBranches(v);
                if (bs.length > 1) post.set(smvStateName(v.object, v.attribute), `(case ${bs.join(' ')} esac)`);
            }
            const fired = wrap(disj(p.operations.map(enabledName)));
            for (const u of unless) syncHalts.push(`(${fired} & !${wrap(substitute(u, post))})`);
        });
    }
    if (!interleave && syncHalts.length > 0) ns.identifier('halting', { kind: 'halt', object: null, operation: null });

    // Enabledness.
    const enabled = new Map<OlFlatOperation, string>();
    for (const op of p.operations) {
        attempt(() => {
            const parts: string[] = [];
            if (hasEvents) {
                if (op.triggers.length === 0) parts.push('ev = eps');
                else if (op.triggers.length === 1) parts.push(`ev = ${op.triggers[0]}`);
                else parts.push(`(${op.triggers.map(t => `ev = ${t}`).join(' | ')})`);
            }
            const pre = boolText(op.pre, `guard of ${op.object}.${op.operation}`);
            if (pre !== 'TRUE' || parts.length === 0) parts.push(pre);
            enabled.set(op, conj(parts));
        });
    }

    const inits: string[] = [];
    // R-OL-20: a variable without an initial value adds no conjunct.
    for (const v of p.stateVars) { const init = v.initial; if (init) attempt(() => inits.push(initialText(v, init))); }

    // R-OL-21: the termination predicate.
    const terminated: string[] = [];
    if (p.terminatedWhen) attempt(() => terminated.push(boolText(p.terminatedWhen!, 'terminatedWhen')));

    const specs: string[] = [];
    for (const [i, s] of p.properties.entries()) {
        attempt(() => {
            const where = `property ${i + 1}`;
            const kinds = temporalKinds(s.formula);
            const text = formulaText(s.formula, where);
            if (s.kind === 'invar') {
                if (kinds.length > 0) throw new SmvTranslationDefect(`${where}: an invariant has no temporal operator`);
                specs.push(`INVARSPEC ${text};`);
            } else if (s.kind === 'ltl') {
                if (kinds.some(k => k.length === 2)) throw new SmvTranslationDefect(`${where}: a CTL operator in an LTL property`);
                specs.push(`LTLSPEC ${text};`);
            } else {
                if (kinds.some(k => k.length === 1 && k !== 'U')) throw new SmvTranslationDefect(`${where}: an LTL operator in a CTL property`);
                specs.push(`CTLSPEC ${text};`);
            }
        });
    }

    if (defects.length > 0) return null;

    // Text.
    lines.push(`-- OL-Core program ${p.name}, step mode ${p.stepMode}. Generated by olToSmv; do not edit.`);
    lines.push('MODULE main');
    const ivars: string[] = [];
    if (interleave) ivars.push(`sel : {${[...p.operations.map(instanceName), 'idle'].join(', ')}};`);
    if (hasEvents) ivars.push(`ev : {${['eps', ...p.events].join(', ')}};`);
    for (const i of p.inputs) ivars.push(`${smvInputName(i.name)} : ${olTypeText(i.type)};`);
    for (const op of p.operations) for (const x of op.params) ivars.push(`${smvParamName(op.object, op.operation, x.name)} : ${olTypeText(x.type)};`);
    if (ivars.length > 0) lines.push('IVAR', ...ivars.map(x => `  ${x}`));
    lines.push('VAR');
    for (const v of p.stateVars) lines.push(`  ${smvStateName(v.object, v.attribute)} : ${olTypeText(v.type)};`);
    lines.push(`  ${HALTED} : boolean;`);

    const defines: string[] = [];
    for (const op of p.operations) {
        const comment = extras.get(instanceName(op))?.comment;
        if (comment) defines.push(`-- ${comment.replace(/\s+/g, ' ').trim()}`);
        defines.push(`${enabledName(op)} := ${enabled.get(op)};`);
    }
    if (interleave) defines.push(`any_enabled := ${disj(p.operations.map(enabledName))};`);
    if (interleave) for (const op of p.operations) { const hs = halts.get(op)!; if (hs.length > 0) defines.push(`${haltName(op)} := ${disj(hs)};`); }
    if (!interleave && syncHalts.length > 0) defines.push(`halting := ${disj(syncHalts)};`);
    for (const t of terminated) defines.push(`${TERMINATED} := ${t};`);
    lines.push('DEFINE', ...defines.map(x => `  ${x}`));

    lines.push('INIT', `  ${conj([...inits, `!${HALTED}`])};`);

    if (interleave) {
        lines.push('TRANS', '  case');
        for (const op of p.operations) {
            const vs = values.get(op)!;
            const halting = (halts.get(op) ?? []).length > 0;
            const h = haltName(op);
            const parts = [`!${HALTED}`, enabledName(op), halting ? `next(${HALTED}) = ${h}` : `next(${HALTED}) = FALSE`];
            for (const v of p.stateVars) {
                const name = smvStateName(v.object, v.attribute);
                const w = op.writes.find(x => x.object === v.object && x.attribute === v.attribute);
                if (!w) { parts.push(`next(${name}) = ${name}`); continue; }
                const value = guarded(w, vs.get(writeKey(w))!, `${op.object}.${op.operation}`);
                parts.push(`next(${name}) = ${halting ? `(${h} ? ${name} : ${value})` : value}`);
            }
            lines.push(`    sel = ${instanceName(op)} :`, `      ${parts.join('\n      & ')};`);
        }
        const idle = [`(${HALTED} | !any_enabled)`, `next(${HALTED}) = ${HALTED}`, ...p.stateVars.map(v => { const n = smvStateName(v.object, v.attribute); return `next(${n}) = ${n}`; })];
        lines.push('    sel = idle :', `      ${idle.join('\n      & ')};`, '  esac;');
    } else {
        const stop = syncHalts.length > 0 ? `${HALTED} | halting` : HALTED;
        lines.push('ASSIGN');
        for (const v of p.stateVars) {
            const name = smvStateName(v.object, v.attribute);
            const branches = [`${stop} : ${name};`, ...syncBranches(v)];
            lines.push(`  next(${name}) :=`, '    case', ...branches.map(b => `      ${b}`), '    esac;');
        }
        lines.push(`  next(${HALTED}) := ${stop};`);
    }

    lines.push(`INVARSPEC !${HALTED};`);
    for (const b of p.obligations) {
        const a = p.operations.find(o => o.object === b.object && o.operation === b.first)!;
        const c = p.operations.find(o => o.object === b.object && o.operation === b.second)!;
        const input = hasEvents || readsInput(a.pre) || readsInput(c.pre);
        lines.push(`-- W6 obligation (R-OL-1): ${b.object}.${b.first} and ${b.object}.${b.second} both write ${b.target}`);
        lines.push(input ? `LTLSPEC G !(${enabledName(a)} & ${enabledName(c)});` : `INVARSPEC !(${enabledName(a)} & ${enabledName(c)});`);
    }
    lines.push(...specs);
    return { smv: `${lines.join('\n')}\n`, names: ns.all() };
}

/** The `.smv` text of `program`, with the inverse map of its names; or the defects that refuse it. */
export function olToSmv(program: OlProgram): OlSmvResult {
    const flat = olFlatten(program);
    if (!flat.ok) return flat;
    const defects: OlDefect[] = [];
    const extras = instanceExtras(program, flat.program, defects);
    const out = print(flat.program, defects, extras);
    if (!out) return { ok: false, defects };
    return { ok: true, smv: out.smv, names: out.names };
}
