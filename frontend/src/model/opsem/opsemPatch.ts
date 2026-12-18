/**
 * opsemPatch: the edits of a fragment card as text patches on the semantics text (slice S8a,
 * discovery_2026-12-12_jjsem_fragment_form.md §7.2, §7.3; R-OPS-30: the text is the source, an edit is a text patch).
 *
 * Every operation takes the text, its parsed spec (`parseOpsem(text).spec`), an address and the new parts as text, and
 * returns the replacements to make, computed from the spans of the parsed nodes and the text around them (line bounds,
 * indentation). Nothing is printed again from the parsed form: what is not replaced stays byte for byte, comments and
 * blank lines included. The operations do not check the meaning of the parts (a slot that names no feature, an
 * expression that does not type): that is the lint's job after the patch. They refuse a part that would not parse as
 * what it stands for, by parsing it inside a one-line probe fragment. Pure (P-2026-12-12-1438).
 */

import { parseOpsem } from './opsemParse';
import type { OpsemDecl, OpsemFragBranch, OpsemFragItem, OpsemSpan, OpsemSpec } from './opsemTypes';

/** One replacement on the semantics text: the offsets of `OpsemSpan` (0-based, `end` exclusive); `start === end` inserts. */
export interface OpsemPatchReplacement {
    readonly start: number;
    readonly end: number;
    readonly text: string;
}

/** What an operation gives back: the replacements, or a refusal with its reason in words. */
export type OpsemPatchResult =
    | { readonly ok: true; readonly replacements: readonly OpsemPatchReplacement[] }
    | { readonly ok: false; readonly reason: string };

/** An item of a fragment: the fragment by class name, the item by its 0-based position, and a test's branch where it applies. */
export interface OpsemPatchAddress {
    readonly fragment: string;
    readonly item: number;
    readonly branch?: boolean;
}

export type OpsemPatchApplied =
    | { readonly ok: true; readonly text: string }
    | { readonly ok: false; readonly reason: string };

type Fragment = Extract<OpsemDecl, { k: 'fragment' }>;
type Arc = Extract<OpsemFragItem, { k: 'arc' }>;

const refuse = (reason: string): OpsemPatchResult => ({ ok: false, reason });
const done = (...replacements: OpsemPatchReplacement[]): OpsemPatchResult => ({
    ok: true, replacements: [...replacements].sort((a, b) => a.start - b.start),
});

/**
 * Applies `replacements` to `text`, from the last to the first. Refuses a replacement outside the text, two that
 * overlap, and two insertions at the same offset (their order would be a guess).
 */
export function opsemPatchApply(text: string, replacements: readonly OpsemPatchReplacement[]): OpsemPatchApplied {
    for (const r of replacements) {
        if (!(r.start >= 0 && r.start <= r.end && r.end <= text.length)) {
            return { ok: false, reason: `the replacement ${r.start}..${r.end} is not inside the text (0..${text.length})` };
        }
    }
    const sorted = [...replacements].sort((a, b) => a.start - b.start || a.end - b.end);
    for (let i = 1; i < sorted.length; i++) {
        const a = sorted[i - 1], b = sorted[i];
        if (b.start < a.end) return { ok: false, reason: `the replacements ${a.start}..${a.end} and ${b.start}..${b.end} overlap` };
        if (a.start === a.end && b.start === b.end && a.start === b.start) {
            return { ok: false, reason: `two insertions at the same offset ${a.start}` };
        }
    }
    let out = text;
    for (let i = sorted.length - 1; i >= 0; i--) {
        const r = sorted[i];
        out = out.slice(0, r.start) + r.text + out.slice(r.end);
    }
    return { ok: true, text: out };
}

// ── lookups ──────────────────────────────────────────────────────────────────

function fragmentOf(spec: OpsemSpec, cls: string): Fragment | string {
    const found = spec.decls.filter((d): d is Fragment => d.k === 'fragment' && d.cls === cls);
    if (found.length === 0) return `no fragment for the class ${cls}`;
    if (found.length > 1) return `${found.length} fragments for the class ${cls}: the address is ambiguous`;
    return found[0];
}

function itemOf(spec: OpsemSpec, at: OpsemPatchAddress): { frag: Fragment; item: OpsemFragItem } | string {
    const frag = fragmentOf(spec, at.fragment);
    if (typeof frag === 'string') return frag;
    if (!Number.isInteger(at.item) || at.item < 0 || at.item >= frag.items.length) {
        return `the item index ${at.item} is out of range: the fragment ${frag.cls} has ${frag.items.length} item(s)`;
    }
    return { frag, item: frag.items[at.item] };
}

const isStep = (item: OpsemFragItem): item is Arc => item.k === 'arc' && item.source.k === 'binder';

/** The arc or the branch an address names, for the edits that act on a target and its effects. */
function arcOrBranchOf(spec: OpsemSpec, at: OpsemPatchAddress): { frag: Fragment; item: OpsemFragItem; part: Arc | OpsemFragBranch } | string {
    const found = itemOf(spec, at);
    if (typeof found === 'string') return found;
    const { item } = found;
    if (item.k === 'test') {
        if (at.branch === undefined) return `the item ${at.item} of ${at.fragment} is a test: name its branch, true or false`;
        return { ...found, part: item.branches[at.branch ? 'true' : 'false'] };
    }
    if (at.branch !== undefined) return `the item ${at.item} of ${at.fragment} is an arc: it has no branch`;
    return { ...found, part: item };
}

// ── text around a span ───────────────────────────────────────────────────────

const lineStart = (text: string, offset: number): number => text.lastIndexOf('\n', offset - 1) + 1;
const lineEnd = (text: string, offset: number): number => {
    const n = text.indexOf('\n', offset);
    return n < 0 ? text.length : n;
};
const blank = (s: string): boolean => /^[ \t\r]*$/.test(s);

/** The start of the white space that runs back from `offset`, never before `floor`; stops at a comment or any other text. */
function whiteBefore(text: string, offset: number, floor: number): number {
    let i = offset;
    while (i > floor && /\s/.test(text[i - 1])) i--;
    return i;
}

/** The offset past the `;` that may close an item at `end`, on the same line, or `end` when there is none. */
function pastSemicolon(text: string, end: number): number {
    let i = end;
    while (text[i] === ' ' || text[i] === '\t') i++;
    return text[i] === ';' ? i + 1 : end;
}

// ── probes: does a part parse as what it stands for ─────────────────────────

/** Parses `probe` alone and returns its only fragment's only item, or the reason it does not parse as one. */
function probeItem(probe: string, what: string, part: string): OpsemFragItem | string {
    const { spec, errors } = parseOpsem(probe);
    const frag = spec.decls[0];
    if (errors.length > 0 || spec.decls.length !== 1 || frag.k !== 'fragment' || frag.items.length !== 1) {
        return `'${part}' does not read as ${what}${errors.length > 0 ? `: ${errors[0].message}` : ''}`;
    }
    return frag.items[0];
}

const PROBE_BINDER = 'z';
const probeFragment = (items: string): string => `fragment Z ${PROBE_BINDER} { ${items} }`;

/** A target: the binder or an exit, a slot `x.f`, `final`, `done`, or `{ e }`. */
function checkTarget(target: string): string | undefined {
    if (target === '') return 'an empty target';
    const item = probeItem(probeFragment(`${PROBE_BINDER} -> ${target}`), 'a target', target);
    if (typeof item === 'string') return item;
    if (item.k !== 'arc' || item.guard || item.effects.length > 0) return `'${target}' does not read as a target`;
    return undefined;
}

function checkGuard(guard: string): string | undefined {
    if (guard === '') return 'an empty guard: to remove the guard pass no guard';
    const item = probeItem(probeFragment(`${PROBE_BINDER} -> final [${guard}]`), 'a guard', guard);
    if (typeof item === 'string') return item;
    if (item.k !== 'arc' || !item.guard || item.effects.length > 0) return `'${guard}' does not read as a guard`;
    return undefined;
}

function checkEffects(effects: string): string | undefined {
    if (effects === '') return 'an empty effect list: to remove the effects pass no effects';
    const item = probeItem(probeFragment(`${PROBE_BINDER} -> final / ${effects}`), 'an effect list', effects);
    if (typeof item === 'string') return item;
    if (item.k !== 'arc' || item.guard || item.effects.length === 0) return `'${effects}' does not read as an effect list`;
    return undefined;
}

/** A slot `x.f`, as a wiring or a catch names it. */
function checkSlot(slot: string): string | undefined {
    if (slot === '') return 'an empty slot';
    const item = probeItem(probeFragment(`final(${slot}) -> final`), 'a slot x.f', slot);
    return typeof item === 'string' ? item : undefined;
}

// ── insertion of an item ─────────────────────────────────────────────────────

/**
 * The replacement that adds `item` at the end of `frag`. When the `}` stands first on its line, the item goes on a line
 * of its own just above it, indented as the previous item (two spaces in an empty fragment). When the `}` shares its line
 * with the items (`fragment A a { a -> final }`), the item goes on that line after the last one, separated by ` ; ` unless
 * a `;` already closes it: `{ a -> final ; NEW }`; in an empty one-line fragment, `{ NEW }`.
 */
function insertItem(text: string, frag: Fragment, item: string): OpsemPatchReplacement {
    const close = frag.close.start;
    const closeLine = lineStart(text, close);
    const last = frag.items[frag.items.length - 1];
    if (blank(text.slice(closeLine, close))) {
        let indent = '  ';
        if (last) {
            const before = text.slice(lineStart(text, last.span.start), last.span.start);
            if (blank(before)) indent = before;
        }
        return { start: closeLine, end: closeLine, text: `${indent}${item}\n` };
    }
    if (!last) {
        const spaced = /\s/.test(text[close - 1] ?? '');
        return { start: close, end: close, text: `${spaced ? '' : ' '}${item} ` };
    }
    const semi = pastSemicolon(text, last.span.end);
    if (semi > last.span.end) return { start: semi, end: semi, text: ` ${item}` };
    return { start: last.span.end, end: last.span.end, text: ` ; ${item}` };
}

/** Operation 1: adds a step `x -> T [g] / e` at the end of the fragment of `cls`; `x` is its binder. */
export function opsemPatchAddStep(text: string, spec: OpsemSpec, cls: string, target: string, guard?: string, effects?: string): OpsemPatchResult {
    const frag = fragmentOf(spec, cls);
    if (typeof frag === 'string') return refuse(frag);
    const t = target.trim();
    const bad = checkTarget(t) ?? (guard !== undefined ? checkGuard(guard.trim()) : undefined) ?? (effects !== undefined ? checkEffects(effects.trim()) : undefined);
    if (bad) return refuse(bad);
    const g = guard !== undefined ? ` [${guard.trim()}]` : '';
    const e = effects !== undefined ? ` / ${effects.trim()}` : '';
    return done(insertItem(text, frag, `${frag.binder} -> ${t}${g}${e}`));
}

/**
 * Operation 2: adds a wiring arc `final(x.f) -> T` at the end of the fragment of `cls`; with `guard`, `final(x.f) -> T [g]`
 * (P-2026-12-18-1555: an arc more out of the connector of `x.f`, `else` included).
 */
export function opsemPatchAddWiring(text: string, spec: OpsemSpec, cls: string, slot: string, target: string, guard?: string): OpsemPatchResult {
    const frag = fragmentOf(spec, cls);
    if (typeof frag === 'string') return refuse(frag);
    const s = slot.trim(), t = target.trim();
    const bad = checkSlot(s) ?? checkTarget(t) ?? (guard !== undefined ? checkGuard(guard.trim()) : undefined);
    if (bad) return refuse(bad);
    const g = guard !== undefined ? ` [${guard.trim()}]` : '';
    return done(insertItem(text, frag, `final(${s}) -> ${t}${g}`));
}

/** Operation 3: replaces the target of an arc, or of a test's branch, with `target`. */
export function opsemPatchRetarget(text: string, spec: OpsemSpec, at: OpsemPatchAddress, target: string): OpsemPatchResult {
    const found = arcOrBranchOf(spec, at);
    if (typeof found === 'string') return refuse(found);
    const t = target.trim();
    const bad = checkTarget(t);
    if (bad) return refuse(bad);
    const span = found.part.target.span;
    return done({ start: span.start, end: span.end, text: t });
}

/**
 * Operation 4: deletes an item. When nothing but white space shares its lines, the lines go with it. Otherwise only its
 * own text goes (its `;` and the blanks after them included), so a trailing comment or a neighbour on the line stays; the
 * last item of a one-line fragment takes the ` ; ` before it, so `{ a ; b }` becomes `{ a }`.
 */
export function opsemPatchDelete(text: string, spec: OpsemSpec, at: OpsemPatchAddress): OpsemPatchResult {
    if (at.branch !== undefined) return refuse('a branch is not deleted alone: delete the test, or retarget the branch');
    const found = itemOf(spec, at);
    if (typeof found === 'string') return refuse(found);
    const { span } = found.item;
    const first = lineStart(text, span.start);
    const semi = pastSemicolon(text, span.end);
    const last = lineEnd(text, semi);
    if (blank(text.slice(first, span.start)) && blank(text.slice(semi, last))) {
        return done({ start: first, end: Math.min(last + 1, text.length), text: '' });
    }
    let end = semi;
    while (text[end] === ' ' || text[end] === '\t') end++;
    let start = span.start;
    if (semi === span.end) {
        // No `;` of its own: a `;` before it on the line belongs to the previous item, and goes with this one.
        let i = span.start;
        while (i > first && (text[i - 1] === ' ' || text[i - 1] === '\t')) i--;
        if (text[i - 1] === ';' && i - 1 >= first) {
            start = whiteBefore(text, i - 1, first);
            end = span.end;
        }
    }
    return done({ start, end, text: '' });
}

/**
 * The step an address names for a guard or its effects, or the reason the item takes none. P-2026-12-18-1555: an arc out
 * of a part, `final(x.f) -> T`, takes them as a step does.
 */
function stepOf(spec: OpsemSpec, at: OpsemPatchAddress, what: 'a guard' | 'an effect'): Arc | string {
    if (at.branch !== undefined && what === 'a guard') return 'a branch of a test takes no guard';
    const found = itemOf(spec, at);
    if (typeof found === 'string') return found;
    const { item } = found;
    if (item.k === 'test') {
        return what === 'a guard'
            ? `the item ${at.item} of ${at.fragment} is a test, which takes no guard`
            : `the item ${at.item} of ${at.fragment} is a test: its effects sit on its branches, name a branch`;
    }
    if (item.source.k !== 'binder' && item.source.k !== 'final') return `${what} on a structural arc: the item ${at.item} of ${at.fragment} starts from ${item.source.k === 'initial' ? "'initial'" : 'a named exit'}`;
    return item;
}

/** Operation 5: sets, replaces (`guard` given) or removes (`guard` undefined) the guard of a step. */
export function opsemPatchSetGuard(text: string, spec: OpsemSpec, at: OpsemPatchAddress, guard: string | undefined): OpsemPatchResult {
    const step = stepOf(spec, at, 'a guard');
    if (typeof step === 'string') return refuse(step);
    if (guard === undefined) {
        if (!step.guardSpan) return refuse(`the step ${at.item} of ${at.fragment} has no guard to remove`);
        return done({ start: whiteBefore(text, step.guardSpan.start, step.target.span.end), end: step.guardSpan.end, text: '' });
    }
    const g = guard.trim();
    const bad = checkGuard(g);
    if (bad) return refuse(bad);
    if (step.guardSpan) return done({ start: step.guardSpan.start, end: step.guardSpan.end, text: `[${g}]` });
    const end = step.target.span.end;
    return done({ start: end, end, text: ` [${g}]` });
}

/** Operation 6: sets, replaces (`effects` given, without the `/`) or removes the effects of a step or of a branch. */
export function opsemPatchSetEffects(text: string, spec: OpsemSpec, at: OpsemPatchAddress, effects: string | undefined): OpsemPatchResult {
    let part: Arc | OpsemFragBranch;
    let anchor: number;
    if (at.branch === undefined) {
        const step = stepOf(spec, at, 'an effect');
        if (typeof step === 'string') return refuse(step);
        part = step;
        anchor = (step.guardSpan ?? step.target.span).end;
    } else {
        const found = arcOrBranchOf(spec, at);
        if (typeof found === 'string') return refuse(found);
        part = found.part;
        anchor = part.target.span.end;
    }
    const span: OpsemSpan | undefined = part.effectsSpan;
    if (effects === undefined) {
        if (!span) return refuse(`the ${at.branch === undefined ? 'step' : 'branch'} has no effects to remove`);
        return done({ start: whiteBefore(text, span.start, anchor), end: span.end, text: '' });
    }
    const e = effects.trim();
    const bad = checkEffects(e);
    if (bad) return refuse(bad);
    if (span) return done({ start: span.start, end: span.end, text: `/ ${e}` });
    return done({ start: anchor, end: anchor, text: ` / ${e}` });
}

/**
 * P-2026-12-16-2202: sets, replaces (`fallback` given, without `??`) or removes the fallback `?? T` of the slot an arc or
 * a branch goes to, one patch, so one undo step. Only a slot target takes one; a replaced fallback goes whole, its chain
 * included.
 */
export function opsemPatchSetFallback(text: string, spec: OpsemSpec, at: OpsemPatchAddress, fallback: string | undefined): OpsemPatchResult {
    const found = arcOrBranchOf(spec, at);
    if (typeof found === 'string') return refuse(found);
    const target = found.part.target;
    if (target.k !== 'slot') return refuse(`the target '${text.slice(target.span.start, target.span.end)}' is no slot x.f: only a slot can be absent`);
    if (fallback === undefined) {
        if (!target.fallbackSpan) return refuse(`the target ${target.slot.binder}.${target.slot.feature} has no fallback to remove`);
        return done({ start: whiteBefore(text, target.fallbackSpan.start, target.slot.span.end), end: target.fallbackSpan.end, text: '' });
    }
    const f = fallback.trim();
    const bad = checkTarget(f);
    if (bad) return refuse(bad);
    if (target.fallbackSpan) return done({ start: target.fallbackSpan.start, end: target.fallbackSpan.end, text: `?? ${f}` });
    const end = target.slot.span.end;
    return done({ start: end, end, text: ` ?? ${f}` });
}

/** An exit name, as `raises` declares it: one identifier that is not a keyword. */
function checkExitName(name: string): string | undefined {
    if (name === '') return 'an empty exit name';
    const { spec, errors } = parseOpsem(`fragment Z ${PROBE_BINDER} raises ${name} { }`);
    const frag = spec.decls[0];
    if (errors.length > 0 || frag?.k !== 'fragment' || frag.raises.length !== 1 || frag.raises[0] !== name) return `'${name}' does not read as an exit name`;
    return undefined;
}

/** A test expression, as `x -> test e { ... }` reads it. */
function checkTestExpr(expr: string): string | undefined {
    if (expr === '') return 'an empty test expression';
    const item = probeItem(probeFragment(`${PROBE_BINDER} -> test ${expr} { true -> final false -> final }`), 'a test expression', expr);
    if (typeof item === 'string') return item;
    return item.k === 'test' ? undefined : `'${expr}' does not read as a test expression`;
}

/**
 * Operation 7: turns a step into a test, `x -> test e { true -> T1 ; false -> T2 }`, on one line. The replacement runs
 * from the step's target to its end, so the step's guard and effects go with it (a test takes no guard; its effects sit
 * on the branches): the caller moves them first if it wants them kept.
 */
export function opsemPatchToTest(text: string, spec: OpsemSpec, at: OpsemPatchAddress, test: string, whenTrue: string, whenFalse: string): OpsemPatchResult {
    if (at.branch !== undefined) return refuse('a branch of a test does not become a test');
    const found = itemOf(spec, at);
    if (typeof found === 'string') return refuse(found);
    const { item } = found;
    if (!isStep(item)) return refuse(`the item ${at.item} of ${at.fragment} is not a step`);
    const e = test.trim(), t1 = whenTrue.trim(), t2 = whenFalse.trim();
    const bad = checkTestExpr(e) ?? checkTarget(t1) ?? checkTarget(t2);
    if (bad) return refuse(bad);
    return done({ start: item.target.span.start, end: item.span.end, text: `test ${e} { true -> ${t1} ; false -> ${t2} }` });
}

/** Operation 8: replaces the expression of a test. */
export function opsemPatchSetTest(text: string, spec: OpsemSpec, at: OpsemPatchAddress, test: string): OpsemPatchResult {
    const found = itemOf(spec, at);
    if (typeof found === 'string') return refuse(found);
    const { item } = found;
    if (item.k !== 'test') return refuse(`the item ${at.item} of ${at.fragment} is not a test`);
    const e = test.trim();
    const bad = checkTestExpr(e);
    if (bad) return refuse(bad);
    return done({ start: item.testSpan.start, end: item.testSpan.end, text: e });
}

/** Operation 9: adds a catch `E(x.f) -> T` at the end of the fragment of `cls`; some fragment must raise `E`. */
export function opsemPatchAddCatch(text: string, spec: OpsemSpec, cls: string, exit: string, slot: string, target: string): OpsemPatchResult {
    const frag = fragmentOf(spec, cls);
    if (typeof frag === 'string') return refuse(frag);
    const x = exit.trim(), s = slot.trim(), t = target.trim();
    const bad = checkExitName(x) ?? checkSlot(s) ?? checkTarget(t);
    if (bad) return refuse(bad);
    if (!spec.decls.some(d => d.k === 'fragment' && d.raises.includes(x))) {
        return refuse(`the exit ${x} is raised by no fragment: raise it from a step first`);
    }
    return done(insertItem(text, frag, `${x}(${s}) -> ${t}`));
}

/**
 * Operation 10: raises the exit `E` from a step (or a test's branch): retargets it to `E`, and adds `E` to the `raises`
 * of its fragment when the head does not have it: ` raises E` after the binder, or `, E` after the last raised exit.
 */
export function opsemPatchRaise(text: string, spec: OpsemSpec, at: OpsemPatchAddress, exit: string): OpsemPatchResult {
    const found = arcOrBranchOf(spec, at);
    if (typeof found === 'string') return refuse(found);
    const { frag, item, part } = found;
    if (item.source.k !== 'binder') return refuse(`the item ${at.item} of ${at.fragment} is not a step: only a step raises an exit`);
    const x = exit.trim();
    const bad = checkExitName(x);
    if (bad) return refuse(bad);
    if (x === frag.binder) return refuse(`the exit cannot be named ${x}: it is the binder of ${frag.cls}`);
    const retarget: OpsemPatchReplacement = { start: part.target.span.start, end: part.target.span.end, text: x };
    if (frag.raises.includes(x)) return done(retarget);
    const end = frag.head.end;
    return done({ start: end, end, text: frag.raises.length === 0 ? ` raises ${x}` : `, ${x}` }, retarget);
}

/**
 * Operation 11: adds an empty fragment `fragment C x {` / `}` for a class that has none: after the last fragment, past
 * the end of the line of its `}` (a comment there stays with it), behind a blank line; at the end of a text that has no
 * fragment.
 */
export function opsemPatchAddFragment(text: string, spec: OpsemSpec, cls: string, binder: string): OpsemPatchResult {
    const c = cls.trim(), b = binder.trim();
    const probe = parseOpsem(`fragment ${c} ${b} { }`);
    const head = probe.spec.decls[0];
    if (probe.errors.length > 0 || head?.k !== 'fragment' || head.cls !== c || head.binder !== b) {
        return refuse(`'fragment ${c} ${b}' does not read as the head of a fragment`);
    }
    const frags = spec.decls.filter((d): d is Fragment => d.k === 'fragment');
    if (frags.some(f => f.cls === c)) return refuse(`the class ${c} has a fragment already`);
    const block = `fragment ${c} ${b} {\n}`;
    if (frags.length > 0) {
        const at = lineEnd(text, Math.max(...frags.map(f => f.span.end)));
        return done({ start: at, end: at, text: `\n\n${block}` });
    }
    if (text.length === 0) return done({ start: 0, end: 0, text: `${block}\n` });
    const nl = text.endsWith('\n');
    return done({ start: text.length, end: text.length, text: `${nl ? '\n' : '\n\n'}${block}${nl ? '\n' : ''}` });
}

/**
 * Operation 12 (P-2026-12-12-2014, report discovery_2026-12-12_jjsem_fragment_editing_ui.md §4.4, Q4): adds `initial -> T`
 * at the end of the fragment of `cls`, as the other insertions do: the start of a frame, or the entry of a position.
 * Refused when the fragment has an `initial` item already: that one is retargeted instead.
 */
export function opsemPatchAddInitial(text: string, spec: OpsemSpec, cls: string, target: string): OpsemPatchResult {
    const frag = fragmentOf(spec, cls);
    if (typeof frag === 'string') return refuse(frag);
    const at = frag.items.findIndex(i => i.k === 'arc' && i.source.k === 'initial');
    if (at >= 0) return refuse(`the fragment ${cls} has an initial arc already, item ${at}: retarget it`);
    const t = target.trim();
    const bad = checkTarget(t);
    if (bad) return refuse(bad);
    return done(insertItem(text, frag, `initial -> ${t}`));
}

// ── composition ──────────────────────────────────────────────────────────────

/** A step of a composed patch: an operation on the current text and its parsed spec. */
export type OpsemPatchStep = (text: string, spec: OpsemSpec) => OpsemPatchResult;

/**
 * A sequence of operations as one patch (report §4.4): each step runs on the text the previous ones left and on its fresh
 * parse, through `opsemPatchApply`; the result is one replacement, the text between the common prefix and the common
 * suffix of the old and the new text (none when they are equal). Refused as a whole, with that step's reason, when a step
 * refuses; refused when a step leaves a text that does not parse for the next.
 */
export function opsemPatchCompose(text: string, steps: readonly OpsemPatchStep[]): OpsemPatchResult {
    let cur = text;
    for (const [i, step] of steps.entries()) {
        const parsed = parseOpsem(cur);
        if (parsed.errors.length > 0) return refuse(`the text does not parse before step ${i + 1}: ${parsed.errors[0].message}`);
        const r = step(cur, parsed.spec);
        if (!r.ok) return r;
        const a = opsemPatchApply(cur, r.replacements);
        if (!a.ok) return refuse(a.reason);
        cur = a.text;
    }
    if (cur === text) return done();
    const max = Math.min(text.length, cur.length);
    let p = 0;
    while (p < max && text[p] === cur[p]) p++;
    let s = 0;
    while (s < max - p && text[text.length - 1 - s] === cur[cur.length - 1 - s]) s++;
    return done({ start: p, end: text.length - s, text: cur.slice(p, cur.length - s) });
}

/**
 * A step becomes a test as R-OPS-39 wants it, in one patch: refused while the step has a guard; both branches go to the
 * step's current target and its effects are copied into both. Operation 7 then operation 6 on each branch, composed.
 */
export function opsemPatchStepToTest(text: string, spec: OpsemSpec, at: OpsemPatchAddress, test: string): OpsemPatchResult {
    if (at.branch !== undefined) return refuse('a branch of a test does not become a test');
    const found = itemOf(spec, at);
    if (typeof found === 'string') return refuse(found);
    const { item } = found;
    if (!isStep(item)) return refuse(`the item ${at.item} of ${at.fragment} is not a step`);
    if (item.guardSpan) return refuse(`the step ${at.item} of ${at.fragment} has a guard: remove it first, a test takes none`);
    const target = text.slice(item.target.span.start, item.target.span.end);
    const effects = item.effectsSpan ? text.slice(item.effectsSpan.start, item.effectsSpan.end).replace(/^\/\s*/, '') : undefined;
    const steps: OpsemPatchStep[] = [(t, s) => opsemPatchToTest(t, s, at, test, target, target)];
    if (effects !== undefined) {
        for (const branch of [true, false]) steps.push((t, s) => opsemPatchSetEffects(t, s, { ...at, branch }, effects));
    }
    return opsemPatchCompose(text, steps);
}

// ── create fragments (P-2026-12-16-1112) ─────────────────────────────────────

/** What Create fragments writes (R-OPS-55): `control K` and `start F f` when given, and an empty fragment per class. */
export interface OpsemPatchCreatePlan {
    readonly control?: string;
    readonly start?: { readonly cls: string; readonly binder: string };
    readonly fragments: readonly { readonly cls: string; readonly binder: string }[];
}

/**
 * The binder Create fragments gives the fragment of `cls` (R-OPS-55): the lower-case initial of the class, as Add fragment
 * writes it; `x`, then `x1`, `x2`, ... when the head of a fragment refuses it or it is in `avoid` (the exits raised).
 */
export function opsemPatchFragmentBinder(cls: string, avoid: readonly string[] = []): string {
    const ok = (b: string): boolean => {
        if (avoid.includes(b)) return false;
        const probe = parseOpsem(`fragment ${cls} ${b} { }`);
        const head = probe.spec.decls[0];
        return probe.errors.length === 0 && head?.k === 'fragment' && head.cls === cls && head.binder === b;
    };
    const initial = cls.charAt(0).toLowerCase();
    if (ok(initial)) return initial;
    for (let i = 0; i < 100; i++) if (ok(i === 0 ? 'x' : `x${i}`)) return i === 0 ? 'x' : `x${i}`;
    return 'x';
}

/**
 * The declarations `lines` on lines of their own: after the line of the `control` declaration when there is one, else
 * before the first declaration (a comment above it stays above), else at the end of the text.
 */
function insertHeads(text: string, spec: OpsemSpec, lines: readonly string[]): OpsemPatchResult {
    if (lines.length === 0) return done();
    const block = lines.join('\n');
    const control = spec.decls.find(d => d.k === 'control');
    if (control) {
        const at = lineEnd(text, control.at.offset);
        return done({ start: at, end: at, text: `\n${block}` });
    }
    if (spec.decls.length > 0) {
        const at = lineStart(text, Math.min(...spec.decls.map(d => d.at.offset)));
        return done({ start: at, end: at, text: `${block}\n` });
    }
    const nl = text.length === 0 || text.endsWith('\n');
    return done({ start: text.length, end: text.length, text: `${nl ? '' : '\n'}${block}\n` });
}

/**
 * Operation 13, Create fragments (P-2026-12-16-1112, R-OPS-55): `control K` and `start F f` when the plan gives them, on
 * lines of their own (`insertHeads`), then an empty fragment for each class of the plan, in its order, after the existing
 * text (operation 11). One patch, so one undo step. Refused when there is nothing to write, when a declaration the plan
 * gives is there already, and when a class has a fragment already.
 */
export function opsemPatchCreateFragments(text: string, spec: OpsemSpec, plan: OpsemPatchCreatePlan): OpsemPatchResult {
    if (plan.control === undefined && plan.start === undefined && plan.fragments.length === 0) {
        return refuse('every control class and frame has a fragment or rules already');
    }
    if (plan.control !== undefined && spec.decls.some(d => d.k === 'control')) return refuse('the semantics declares its control class already');
    if (plan.start !== undefined && spec.decls.some(d => d.k === 'start')) return refuse('the semantics declares its start already');
    const heads = [
        ...(plan.control !== undefined ? [`control ${plan.control}`] : []),
        ...(plan.start !== undefined ? [`start ${plan.start.cls} ${plan.start.binder}`] : []),
    ];
    const steps: OpsemPatchStep[] = [(t, s) => insertHeads(t, s, heads)];
    for (const f of plan.fragments) steps.push((t, s) => opsemPatchAddFragment(t, s, f.cls, f.binder));
    return opsemPatchCompose(text, steps);
}
