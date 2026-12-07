/**
 * textDebug — the Text tab's line breakpoints and reach queries, pure (P-2026-12-07-0045, lane L-C of
 * docs/discovery/discovery_2026-12-06_run_debug_verify.md §5; R-SIM-137, R-SIM-156).
 *
 * A line of the text names a statement when the span of one starts on it: an object whose class is the control class
 * of the semantics (`control Stmt`) or a subclass of it, the classes `opsemCompile` makes positions of. Of those
 * starting on the line, the first, the outermost on a tie: the line the run lights when it is there. Spans are the
 * carried ones (R-TXT-22), so the id survives edits (R-OPS-7).
 *
 * A line breakpoint is a watch of kind `breakpoint` whose text is `at("<M1 id>")` alone (report §4), stored in the
 * model's `runWatches` with the others (watchCodec.ts); toggling it on the same statement removes every such watch,
 * whatever its name. Its name is the statement's label when it was set (`break if #1`): display only, the id is what
 * the run reads (report R4).
 *
 * The label is the At chip's (`simOlRuns.ts` `olPositionLabel`): the class lower case and its index among the
 * statements of that class, here in text order, which is the preorder the compiler numbers in.
 */

import { parseOpsem } from '../../../model/opsem/opsemParse';
import type { WatchRecord } from '../../../model/simulation/watchCodec';
import type { TextMetamodel, TextObject } from '../metamodel';
import type { ObjectSpan } from '../printer';

/** The control class the semantics declares, `null` without a semantics or a `control` declaration. */
export function controlClassOf(semantics: string): string | null {
    if (semantics.trim() === '') return null;
    for (const d of parseOpsem(semantics).spec.decls) if (d.k === 'control') return d.cls;
    return null;
}

/** The ids of the objects whose class is `control` or a subclass of it. */
export function statementIdsOf(mm: TextMetamodel, objects: readonly TextObject[], control: string): Set<string> {
    const supers = new Map(mm.classes.map(c => [c.name, c.supers ?? []]));
    const memo = new Map<string, boolean>();
    const isA = (cls: string, seen: Set<string> = new Set()): boolean => {
        if (cls === control) return true;
        const known = memo.get(cls);
        if (known !== undefined) return known;
        if (seen.has(cls)) return false;
        seen.add(cls);
        const r = (supers.get(cls) ?? []).some(s => isA(s, seen));
        memo.set(cls, r);
        return r;
    };
    return new Set(objects.filter(o => isA(o.cls)).map(o => o.id));
}

/** The 1-based line of `offset` in `text`. */
export function lineOfOffset(text: string, offset: number): number {
    let line = 1;
    const end = Math.min(offset, text.length);
    for (let i = 0; i < end; i++) if (text.charCodeAt(i) === 10) line++;
    return line;
}

/** The first span of each id, by start. */
function firstSpans(spans: readonly ObjectSpan[]): Map<string, ObjectSpan> {
    const byId = new Map<string, ObjectSpan>();
    for (const s of spans) {
        if (s.end <= s.start) continue;
        const had = byId.get(s.id);
        if (!had || s.start < had.start) byId.set(s.id, s);
    }
    return byId;
}

/** The statements in text order: by start, the outermost first on a tie. */
function statementsInOrder(spans: readonly ObjectSpan[], statements: ReadonlySet<string>): ObjectSpan[] {
    return [...firstSpans(spans).values()].filter(s => statements.has(s.id)).sort((a, b) => a.start - b.start || b.end - a.end);
}

/** The statement whose span starts on 1-based `line`, the first there; `null` when none does. */
export function statementAtLine(text: string, spans: readonly ObjectSpan[], line: number, statements: ReadonlySet<string>): string | null {
    for (const s of statementsInOrder(spans, statements)) if (lineOfOffset(text, s.start) === line) return s.id;
    return null;
}

/** The statement `id` as the At chip names it (`if #1`); the id itself when it is not a statement a span carries. */
export function statementLabel(
    id: string, spans: readonly ObjectSpan[], statements: ReadonlySet<string>, classOf: ReadonlyMap<string, string>,
): string {
    const cls = classOf.get(id);
    if (!cls || !statements.has(id)) return id;
    let index = 0;
    for (const s of statementsInOrder(spans, statements)) {
        if (classOf.get(s.id) === cls) index++;
        if (s.id === id) return `${cls.toLowerCase()} #${index}`;
    }
    return id;
}

/** The text of the line breakpoint on statement `id`. */
export function breakpointText(id: string): string {
    return `at(${JSON.stringify(id)})`;
}

const LINE_BREAKPOINT = /^\s*at\(\s*"((?:[^"\\]|\\.)*)"\s*\)\s*$/;

/** The statement of a line breakpoint: a `breakpoint` whose text is `at("<id>")` alone; `null` for any other watch. */
export function lineBreakpointId(w: WatchRecord): string | null {
    if (w.kind !== 'breakpoint') return null;
    const m = LINE_BREAKPOINT.exec(w.text);
    if (!m) return null;
    try {
        return JSON.parse(`"${m[1]}"`) as string;
    } catch {
        return null;
    }
}

/**
 * The watch list after a click on the line of statement `id`: without a line breakpoint on it, one more at the end,
 * named `break <label>` (numbered when the name is taken); with one, every line breakpoint on it removed. The other
 * watches stay as they are, in order.
 */
export function toggleLineBreakpoint(watches: readonly WatchRecord[], id: string, label: string): WatchRecord[] {
    if (watches.some(w => lineBreakpointId(w) === id)) return watches.filter(w => lineBreakpointId(w) !== id);
    const base = `break ${label}`;
    const taken = new Set(watches.map(w => w.name));
    let name = base;
    for (let n = 2; taken.has(name); n++) name = `${base} (${n})`;
    return [...watches, { name, kind: 'breakpoint', text: breakpointText(id) }];
}

/** The 1-based line of each line breakpoint whose statement a span carries, in the order of the watches. */
export function breakpointLines(text: string, spans: readonly ObjectSpan[], watches: readonly WatchRecord[]): { readonly id: string; readonly line: number }[] {
    const byId = firstSpans(spans);
    const out: { id: string; line: number }[] = [];
    for (const w of watches) {
        const id = lineBreakpointId(w);
        const s = id === null ? undefined : byId.get(id);
        if (id !== null && s && !out.some(o => o.id === id)) out.push({ id, line: lineOfOffset(text, s.start) });
    }
    return out;
}

/**
 * The spans a run or the gutter may read: the carried ones while the editor holds the text the model prints (the
 * agreement), none while an edit is pending, stale or refused. A pending text's spans come from a match the model never
 * took (a reorder pairs `var a` with object b), so a run painted on them names the wrong objects (P-2026-12-07-0045).
 */
export function agreedSpans<S>(text: string, agreed: string | undefined, spans: readonly S[]): readonly S[] {
    return agreed !== undefined && text === agreed ? spans : [];
}
