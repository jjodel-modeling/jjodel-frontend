/**
 * P-2026-12-12-1438, slice S8a of the fragment form (discovery_2026-12-12_jjsem_fragment_form.md §7.2, §7.3): every edit
 * of a fragment card is a text patch on the semantics text. Each case applies the patch to `tiny2.frag.opsem` or
 * `tiny3.frag.opsem` as read from the fixtures and checks: the patched text parses; the parsed spec differs from the
 * original only in the edited part (spans and positions removed); the text outside the replaced ranges is the original
 * byte for byte; comments and blank lines survive.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../../../codegen/textual/ebnfInverse';
import { lintOpsem } from '../opsemCompile';
import { parseOpsem } from '../opsemParse';
import {
    opsemPatchAddStep, opsemPatchAddWiring, opsemPatchApply, opsemPatchDelete, opsemPatchRetarget, opsemPatchSetEffects,
    opsemPatchSetGuard,
} from '../opsemPatch';
import type { OpsemPatchAddress, OpsemPatchReplacement, OpsemPatchResult } from '../opsemPatch';
import type { OpsemDecl, OpsemSpec } from '../opsemTypes';

const FIX = join(__dirname, 'fixtures');
const file = (name: string): string => readFileSync(join(FIX, name), 'utf8');
const T2 = file('tiny2/tiny2.frag.opsem');
const T3 = file('tiny3/tiny3.frag.opsem');
const MM2 = inverseEbnf(file('tiny2/tiny2.ebnf')).metamodel;

type Fragment = Extract<OpsemDecl, { k: 'fragment' }>;
const spec = (text: string): OpsemSpec => {
    const r = parseOpsem(text);
    expect(r.errors).toEqual([]);
    return r.spec;
};
const fragments = (text: string): Fragment[] => spec(text).decls.filter((d): d is Fragment => d.k === 'fragment');

const POSITION_KEYS = new Set(['span', 'head', 'close', 'at', 'guardSpan', 'effectsSpan', 'testSpan']);
/** A deep copy with every span and position removed. */
function strip(x: unknown): any {
    if (Array.isArray(x)) return x.map(strip);
    if (x && typeof x === 'object') {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(x)) if (!POSITION_KEYS.has(k)) out[k] = strip(v);
        return out;
    }
    return x;
}

/** The replacements of an operation that must succeed. */
function ok(r: OpsemPatchResult): readonly OpsemPatchReplacement[] {
    if (!r.ok) throw new Error(`refused: ${r.reason}`);
    return r.replacements;
}
function applied(text: string, reps: readonly OpsemPatchReplacement[]): string {
    const r = opsemPatchApply(text, reps);
    if (!r.ok) throw new Error(`not applied: ${r.reason}`);
    return r.text;
}
const refused = (r: OpsemPatchResult): string => {
    if (r.ok) throw new Error('expected a refusal');
    return r.reason;
};

/** The original text with the replaced ranges cut out, and the patched text with the replacement texts cut out. */
function outside(text: string, out: string, reps: readonly OpsemPatchReplacement[]): { before: string; after: string } {
    const sorted = [...reps].sort((a, b) => a.start - b.start);
    let before = '', after = '', cur = 0, shift = 0;
    for (const r of sorted) {
        before += text.slice(cur, r.start);
        after += out.slice(cur + shift, r.start + shift);
        shift += r.text.length - (r.end - r.start);
        cur = r.end;
    }
    before += text.slice(cur);
    after += out.slice(cur + shift);
    return { before, after };
}

const comments = (text: string): string[] => text.match(/--[^\n]*/g) ?? [];
const blankLines = (text: string): number => text.split('\n').filter(l => l.trim() === '').length;

/** The item `itemText` as the parser reads it inside a fragment whose binder is `binder`, positions removed. */
function itemFrom(binder: string, itemText: string): unknown {
    const f = fragments(`fragment X ${binder} {\n${itemText}\n}`)[0];
    expect(f.items).toHaveLength(1);
    return strip(f.items[0]);
}

/**
 * Applies the operation and checks the three properties of the slice: the result parses; the parsed spec equals the
 * original but for the items of `cls`, which become `items(original items)`; the text outside the replaced ranges is
 * unchanged. Comments and blank lines are kept unless `dropsLines`.
 */
function check(text: string, r: OpsemPatchResult, cls: string, items: (old: unknown[]) => unknown[], dropsLines = false): string {
    const reps = ok(r);
    const out = applied(text, reps);
    const a = strip(spec(text)), b = strip(spec(out));
    const expected = { decls: a.decls.map((d: any) => (d.k === 'fragment' && d.cls === cls ? { ...d, items: items(d.items) } : d)) };
    expect(b).toEqual(expected);
    const o = outside(text, out, reps);
    expect(o.after).toBe(o.before);
    if (!dropsLines) {
        expect(comments(out)).toEqual(comments(text));
        expect(blankLines(out)).toBeGreaterThanOrEqual(blankLines(text));
    }
    return out;
}
const replaceAt = (i: number, item: unknown) => (old: unknown[]): unknown[] => old.map((x, k) => (k === i ? item : x));
const without = (i: number) => (old: unknown[]): unknown[] => old.filter((_, k) => k !== i);
const plus = (item: unknown) => (old: unknown[]): unknown[] => [...old, item];

const noSyntaxError = (text: string): void => {
    expect(lintOpsem(text, MM2).diagnostics.filter(d => d.code === 'syntax')).toEqual([]);
};

const ONE_LINE = 'control Stmt\nfragment A a { a -> final }\n';

describe('opsemPatchApply', () => {
    it('applies from the last to the first, so offsets refer to the original text', () => {
        expect(applied('abcdef', [{ start: 0, end: 1, text: 'XY' }, { start: 3, end: 5, text: '' }, { start: 6, end: 6, text: '!' }])).toBe('XYbcf!');
    });

    it('refuses an overlapping list, two insertions at one offset, and a range outside the text', () => {
        const r = opsemPatchApply('abcdef', [{ start: 1, end: 4, text: 'x' }, { start: 3, end: 5, text: 'y' }]);
        expect(r).toEqual({ ok: false, reason: 'the replacements 1..4 and 3..5 overlap' });
        expect(opsemPatchApply('abc', [{ start: 1, end: 1, text: 'x' }, { start: 1, end: 1, text: 'y' }]).ok).toBe(false);
        expect(opsemPatchApply('abc', [{ start: 2, end: 9, text: 'x' }]).ok).toBe(false);
        expect(applied('abc', [{ start: 1, end: 1, text: 'x' }, { start: 1, end: 2, text: 'y' }])).toBe('axyc');
    });
});

describe('operation 1: add a step', () => {
    it('inserts the step on a line of its own above the }, indented as the previous item', () => {
        const out = check(T2, opsemPatchAddStep(T2, spec(T2), 'Block', 'done'), 'Block', plus(itemFrom('k', 'k -> done')));
        expect(out).toContain('  final(k.stmts) -> final\n  k -> done\n}');
        noSyntaxError(out);
    });

    it('writes the guard after the target and the effects after the guard', () => {
        const r = opsemPatchAddStep(T2, spec(T2), 'Assign', 'final', 'eval(a.value) < 3', 'a.target.[value] := 0');
        const out = check(T2, r, 'Assign', plus(itemFrom('a', 'a -> final [eval(a.value) < 3] / a.target.[value] := 0')));
        expect(out).toContain('\n  a -> final [eval(a.value) < 3] / a.target.[value] := 0\n}');
    });

    it('adding a step to every fragment and deleting it gives the original text back', () => {
        for (const text of [T2, T3]) {
            for (const f of fragments(text)) {
                const out = applied(text, ok(opsemPatchAddStep(text, spec(text), f.cls, 'done')));
                const back = applied(out, ok(opsemPatchDelete(out, spec(out), { fragment: f.cls, item: f.items.length })));
                expect(back).toBe(text);
            }
        }
    });

    it('goes in an empty fragment indented by two spaces', () => {
        const text = 'control Stmt\nfragment A a {\n}\n';
        expect(applied(text, ok(opsemPatchAddStep(text, spec(text), 'A', 'final')))).toBe('control Stmt\nfragment A a {\n  a -> final\n}\n');
    });
});

describe('operation 2: add a wiring arc', () => {
    it('inserts final(x.f) -> T, and deleting it gives the original back; lint finds no syntax error', () => {
        const out = check(T2, opsemPatchAddWiring(T2, spec(T2), 'While', 'w.cond', 'final'), 'While', plus(itemFrom('w', 'final(w.cond) -> final')));
        expect(out).toContain('  final(w.body) -> w\n  final(w.cond) -> final\n}');
        noSyntaxError(out);
        const back = applied(out, ok(opsemPatchDelete(out, spec(out), { fragment: 'While', item: 2 })));
        expect(back).toBe(T2);
        noSyntaxError(back);
    });

    it('refuses a slot that is not x.f', () => {
        expect(refused(opsemPatchAddWiring(T2, spec(T2), 'While', 'w', 'final'))).toMatch(/does not read as a slot/);
    });
});

describe('operation 3: retarget', () => {
    it('retarget and retarget back gives the original text, for every item and branch of tiny3', () => {
        let count = 0;
        for (const f of fragments(T3)) {
            f.items.forEach((item, i) => {
                const addrs: OpsemPatchAddress[] = item.k === 'test'
                    ? [{ fragment: f.cls, item: i, branch: true }, { fragment: f.cls, item: i, branch: false }]
                    : [{ fragment: f.cls, item: i }];
                for (const at of addrs) {
                    const target = item.k === 'test' ? item.branches[at.branch ? 'true' : 'false'].target : item.target;
                    const original = T3.slice(target.span.start, target.span.end);
                    const there = applied(T3, ok(opsemPatchRetarget(T3, spec(T3), at, '{ x.y }')));
                    expect(parseOpsem(there).errors).toEqual([]);
                    expect(applied(there, ok(opsemPatchRetarget(there, spec(there), at, original)))).toBe(T3);
                    count++;
                }
            });
        }
        expect(count).toBe(16);
    });

    it('replaces only the target of an arc and of a branch', () => {
        const out = check(T2, opsemPatchRetarget(T2, spec(T2), { fragment: 'Assign', item: 0 }, 'done'), 'Assign',
            replaceAt(0, itemFrom('a', 'a -> done / a.target.[value] := eval(a.value)')));
        noSyntaxError(out);
        const out2 = check(T2, opsemPatchRetarget(T2, spec(T2), { fragment: 'While', item: 0, branch: false }, 'done'), 'While',
            replaceAt(0, itemFrom('w', 'w -> test eval(w.cond) { true -> w.body false -> done }')));
        expect(out2).toContain('    false -> done\n');
        noSyntaxError(out2);
    });

    it('takes every kind of target: binder, slot, final, done, an exit, { e }', () => {
        for (const t of ['b', 'b.x', 'final', 'done', 'brk', '{ initial(b.x) }']) {
            const out = check(T3, opsemPatchRetarget(T3, spec(T3), { fragment: 'Break', item: 0 }, t), 'Break', replaceAt(0, itemFrom('b', `b -> ${t}`)));
            expect(out).toContain(`  b -> ${t}                       -- a step`);
        }
    });

    it('refuses an empty target, a keyword, a target with a guard, a test without its branch, a branch on an arc', () => {
        const s = spec(T2);
        expect(refused(opsemPatchRetarget(T2, s, { fragment: 'Assign', item: 0 }, '  '))).toBe('an empty target');
        expect(refused(opsemPatchRetarget(T2, s, { fragment: 'Assign', item: 0 }, 'initial'))).toMatch(/does not read as a target/);
        expect(refused(opsemPatchRetarget(T2, s, { fragment: 'Assign', item: 0 }, 'final [true]'))).toMatch(/does not read as a target/);
        expect(refused(opsemPatchRetarget(T2, s, { fragment: 'Assign', item: 0 }, '{ a.x'))).toMatch(/does not read as a target/);
        expect(refused(opsemPatchRetarget(T2, s, { fragment: 'While', item: 0 }, 'done'))).toBe('the item 0 of While is a test: name its branch, true or false');
        expect(refused(opsemPatchRetarget(T2, s, { fragment: 'Assign', item: 0, branch: true }, 'done'))).toBe('the item 0 of Assign is an arc: it has no branch');
    });
});

describe('operation 4: delete', () => {
    it('an item alone on its line: the line goes', () => {
        const out = check(T2, opsemPatchDelete(T2, spec(T2), { fragment: 'Block', item: 0 }), 'Block', without(0));
        expect(out).toBe(T2.replace('  k -> k.stmts\n', ''));
        noSyntaxError(out);
    });

    it('an item with a trailing comment: the comment stays on its line', () => {
        const out = check(T3, opsemPatchDelete(T3, spec(T3), { fragment: 'While', item: 2 }), 'While', without(2));
        expect(out).toBe(T3.replace('  break(w.body)    -> final        -- catch', '  -- catch'));
        const out2 = check(T3, opsemPatchDelete(T3, spec(T3), { fragment: 'Break', item: 0 }), 'Break', without(0));
        expect(out2).toContain('fragment Break b raises break {\n  -- a step: pc leaves b through the exit \'break\'\n}');
    });

    it('the multi-line test item of While: all its lines go', () => {
        const out = check(T2, opsemPatchDelete(T2, spec(T2), { fragment: 'While', item: 0 }), 'While', without(0), true);
        expect(out).toContain('fragment While w {\n  final(w.body) -> w\n}');
        expect(comments(out)).toEqual(comments(T2));
    });

    it('the last item of a fragment: the fragment stays, valid and empty', () => {
        const out = check(T2, opsemPatchDelete(T2, spec(T2), { fragment: 'Assign', item: 0 }), 'Assign', () => [], true);
        expect(out).toContain('fragment Assign a {\n}');
        expect(fragments(out).find(f => f.cls === 'Assign')!.items).toEqual([]);
    });

    it('refuses a branch address and an index out of range', () => {
        expect(refused(opsemPatchDelete(T2, spec(T2), { fragment: 'While', item: 0, branch: true }))).toMatch(/branch is not deleted alone/);
        expect(refused(opsemPatchDelete(T2, spec(T2), { fragment: 'While', item: 2 }))).toBe('the item index 2 is out of range: the fragment While has 2 item(s)');
        expect(refused(opsemPatchDelete(T2, spec(T2), { fragment: 'Loop', item: 0 }))).toBe('no fragment for the class Loop');
    });
});

describe('a one-line fragment', () => {
    it('insertion goes on the line after the last item, behind a ;, and deleting it gives the original back', () => {
        const out = applied(ONE_LINE, ok(opsemPatchAddStep(ONE_LINE, spec(ONE_LINE), 'A', 'done')));
        expect(out).toBe('control Stmt\nfragment A a { a -> final ; a -> done }\n');
        expect(strip(fragments(out)[0].items)).toEqual([itemFrom('a', 'a -> final'), itemFrom('a', 'a -> done')]);
        expect(applied(out, ok(opsemPatchDelete(out, spec(out), { fragment: 'A', item: 1 })))).toBe(ONE_LINE);
        expect(applied(out, ok(opsemPatchDelete(out, spec(out), { fragment: 'A', item: 0 })))).toBe('control Stmt\nfragment A a { a -> done }\n');
    });

    it('insertion after an item closed by its own ;, and in an empty one-line fragment', () => {
        const semi = 'fragment A a { a -> final; }';
        expect(applied(semi, ok(opsemPatchAddStep(semi, spec(semi), 'A', 'done')))).toBe('fragment A a { a -> final; a -> done }');
        for (const empty of ['fragment A a { }', 'fragment A a {}']) {
            const out = applied(empty, ok(opsemPatchAddStep(empty, spec(empty), 'A', 'done')));
            expect(out).toBe('fragment A a { a -> done }');
            expect(parseOpsem(out).errors).toEqual([]);
        }
    });

    it('deletion of the only item, and retarget', () => {
        expect(applied(ONE_LINE, ok(opsemPatchDelete(ONE_LINE, spec(ONE_LINE), { fragment: 'A', item: 0 })))).toBe('control Stmt\nfragment A a { }\n');
        expect(applied(ONE_LINE, ok(opsemPatchRetarget(ONE_LINE, spec(ONE_LINE), { fragment: 'A', item: 0 }, 'done')))).toBe('control Stmt\nfragment A a { a -> done }\n');
    });
});

describe('operation 5: the guard of a step', () => {
    it('set inserts [g] after the target; remove gives the original back', () => {
        const out = check(T2, opsemPatchSetGuard(T2, spec(T2), { fragment: 'Assign', item: 0 }, 'eval(a.value) < 3'), 'Assign',
            replaceAt(0, itemFrom('a', 'a -> final [eval(a.value) < 3] / a.target.[value] := eval(a.value)')));
        expect(out).toContain('  a -> final [eval(a.value) < 3] / a.target');
        noSyntaxError(out);
        const back = check(out, opsemPatchSetGuard(out, spec(out), { fragment: 'Assign', item: 0 }, undefined), 'Assign',
            replaceAt(0, itemFrom('a', 'a -> final / a.target.[value] := eval(a.value)')));
        expect(back).toBe(T2);
    });

    it('replace swaps the brackets only, and keeps a trailing comment', () => {
        const once = applied(T3, ok(opsemPatchSetGuard(T3, spec(T3), { fragment: 'Break', item: 0 }, 'true')));
        expect(once).toContain('  b -> break [true]                       -- a step');
        const out = check(once, opsemPatchSetGuard(once, spec(once), { fragment: 'Break', item: 0 }, '!true'), 'Break', replaceAt(0, itemFrom('b', 'b -> break [!true]')));
        expect(out).toContain('  b -> break [!true]                       -- a step');
        expect(applied(out, ok(opsemPatchSetGuard(out, spec(out), { fragment: 'Break', item: 0 }, undefined)))).toBe(T3);
    });

    it('refuses a guard on a structural arc, on a test, an empty or unbalanced guard, and a removal with none', () => {
        const s = spec(T2);
        expect(refused(opsemPatchSetGuard(T2, s, { fragment: 'Program', item: 0 }, 'true'))).toBe("a guard on a structural arc: the item 0 of Program starts from 'initial'");
        expect(refused(opsemPatchSetGuard(T2, s, { fragment: 'While', item: 1 }, 'true'))).toBe("a guard on a structural arc: the item 1 of While starts from 'final(...)'");
        expect(refused(opsemPatchSetGuard(T2, s, { fragment: 'While', item: 0 }, 'true'))).toBe('the item 0 of While is a test, which takes no guard');
        expect(refused(opsemPatchSetGuard(T2, s, { fragment: 'Assign', item: 0 }, ''))).toBe('an empty guard: to remove the guard pass no guard');
        expect(refused(opsemPatchSetGuard(T2, s, { fragment: 'Assign', item: 0 }, 'a < (b'))).toMatch(/does not read as a guard/);
        expect(refused(opsemPatchSetGuard(T2, s, { fragment: 'Assign', item: 0 }, 'a] [b'))).toMatch(/does not read as a guard/);
        expect(refused(opsemPatchSetGuard(T2, s, { fragment: 'Assign', item: 0 }, 'a -- b'))).toMatch(/does not read as a guard/);
        expect(refused(opsemPatchSetGuard(T2, s, { fragment: 'Assign', item: 0 }, undefined))).toBe('the step 0 of Assign has no guard to remove');
    });
});

describe('operation 6: the effects of a step or a branch', () => {
    it('set inserts / e after the target, remove gives the original back', () => {
        const out = check(T2, opsemPatchSetEffects(T2, spec(T2), { fragment: 'Block', item: 0 }, 'k.[value] := 1, k.[n] := 2'), 'Block',
            replaceAt(0, itemFrom('k', 'k -> k.stmts / k.[value] := 1, k.[n] := 2')));
        expect(out).toContain('  k -> k.stmts / k.[value] := 1, k.[n] := 2\n');
        expect(applied(out, ok(opsemPatchSetEffects(out, spec(out), { fragment: 'Block', item: 0 }, undefined)))).toBe(T2);
    });

    it('set after a guard; replace; remove', () => {
        const guarded = applied(T2, ok(opsemPatchSetGuard(T2, spec(T2), { fragment: 'Block', item: 0 }, 'true')));
        const out = applied(guarded, ok(opsemPatchSetEffects(guarded, spec(guarded), { fragment: 'Block', item: 0 }, 'k.[n] := 1')));
        expect(out).toContain('  k -> k.stmts [true] / k.[n] := 1\n');
        const rep = check(T2, opsemPatchSetEffects(T2, spec(T2), { fragment: 'Assign', item: 0 }, 'a.target.[value] := 0'), 'Assign',
            replaceAt(0, itemFrom('a', 'a -> final / a.target.[value] := 0')));
        expect(rep).toContain('  a -> final / a.target.[value] := 0\n');
        noSyntaxError(rep);
        const rem = check(T2, opsemPatchSetEffects(T2, spec(T2), { fragment: 'Assign', item: 0 }, undefined), 'Assign', replaceAt(0, itemFrom('a', 'a -> final')));
        expect(rem).toContain('fragment Assign a {\n  a -> final\n}');
        noSyntaxError(rem);
    });

    it('on a branch of a test, and back', () => {
        const at = { fragment: 'While', item: 0, branch: true };
        const out = check(T2, opsemPatchSetEffects(T2, spec(T2), at, 'w.[n] := 1'), 'While',
            replaceAt(0, itemFrom('w', 'w -> test eval(w.cond) { true -> w.body / w.[n] := 1 false -> final }')));
        expect(out).toContain('    true  -> w.body / w.[n] := 1\n');
        expect(applied(out, ok(opsemPatchSetEffects(out, spec(out), at, undefined)))).toBe(T2);
    });

    it('refuses an effect on a structural arc, on a test without its branch, a pc effect, a removal with none', () => {
        const s = spec(T2);
        expect(refused(opsemPatchSetEffects(T2, s, { fragment: 'Block', item: 1 }, 'k.[n] := 1'))).toBe("an effect on a structural arc: the item 1 of Block starts from 'final(...)'");
        expect(refused(opsemPatchSetEffects(T2, s, { fragment: 'While', item: 0 }, 'w.[n] := 1'))).toBe('the item 0 of While is a test: its effects sit on its branches, name a branch');
        expect(refused(opsemPatchSetEffects(T2, s, { fragment: 'Block', item: 0 }, 'pc := k'))).toMatch(/does not read as an effect list/);
        expect(refused(opsemPatchSetEffects(T2, s, { fragment: 'Block', item: 0 }, undefined))).toBe('the step has no effects to remove');
        expect(refused(opsemPatchSetEffects(T2, s, { fragment: 'While', item: 0, branch: false }, undefined))).toBe('the branch has no effects to remove');
    });
});
