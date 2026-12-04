/**
 * Action substitution and renaming of free names (P-2026-11-28-2325), the two
 * pieces the JjTL translation of `Expression` and `Action` values adds to the
 * transform module. Every call goes through `pure`: its inputs are deep-equal
 * before and after.
 */

import { describe, it, expect } from 'vitest';
import { JjelExpression } from '../../types';
import { parseAction } from '../../parser';
import {
    printJjel, printAction, SubstitutionMap, slotPlace, statePlace, substituteAction, renameFree,
} from '..';
import { expr, action, snapshot } from './helpers';

function pure<T>(inputs: unknown[], f: () => T): T {
    const before = inputs.map(snapshot);
    try {
        return f();
    } finally {
        inputs.forEach((x, i) => expect(snapshot(x)).toEqual(before[i]));
    }
}

function substAct(text: string, map: SubstitutionMap, targets?: SubstitutionMap): string {
    const a = action(text);
    return printAction(pure([a], () => substituteAction(a, map, targets)));
}

function rename(text: string, renames: ReadonlyMap<string, string | JjelExpression> | ((n: string) => string | JjelExpression | undefined)): string {
    const e = expr(text);
    return printJjel(pure([e], () => renameFree(e, renames)));
}

describe('substituteAction', () => {
    const battery = new SubstitutionMap([[slotPlace('battery'), expr('model.[d1_battery]')]]);

    it('rewrites a written slot into the state access of its replacement, and the value with it', () => {
        const out = substAct('self.battery := self.battery - 1', battery);
        expect(out).toBe('model.[d1_battery] := model.[d1_battery] - 1');
        const back = parseAction(out);
        expect(back.errors).toEqual([]);
        expect(back.action!.target.type).toBe('StateAccess');
    });

    it('rewrites a written slot into a slot target when the replacement is a member access', () => {
        const map = new SubstitutionMap([[slotPlace('battery'), expr('self.charge')]]);
        const a = pure([], () => substituteAction(action('self.battery := 0'), map));
        expect(a.target.type).toBe('SlotTarget');
        expect(printAction(a)).toBe('self.charge := 0');
    });

    it('rewrites a written state place', () => {
        const map = new SubstitutionMap([[statePlace('p1', 'level'), expr('model.[lvl]')]]);
        expect(substAct('p1.[level] := p1.[level] + 1', map)).toBe('model.[lvl] := model.[lvl] + 1');
    });

    it('keeps the target when the targets map does not hold its place, and still substitutes the value', () => {
        expect(substAct('self.battery := self.battery - 1', battery, new SubstitutionMap()))
            .toBe('self.battery := model.[d1_battery] - 1');
    });

    it('substitutes the receiver of a target that is not a place', () => {
        const map = new SubstitutionMap([[slotPlace('wau'), expr('w1')]]);
        expect(substAct('self.wau.speed := 0', map)).toBe('w1.speed := 0');
    });

    it('refuses a written place whose replacement is not a place', () => {
        const map = new SubstitutionMap([[slotPlace('battery'), expr('1 + 2')]]);
        expect(() => substituteAction(action('self.battery := 0'), map)).toThrow(/is not a place/);
    });

    it('throws on capture in the value, as substitute does', () => {
        const map = new SubstitutionMap([[slotPlace('f'), expr('s')]]);
        expect(() => substituteAction(action('self.g := self.xs.all(s => self.f > s)'), map)).toThrow(/capture 's'/);
    });
});

describe('renameFree', () => {
    it('renames bare names and state-access roots', () => {
        expect(rename('p1.[level] > 0 and event == coin', new Map([['p1', 'p1_p'], ['coin', 'coin_e']])))
            .toBe('p1_p.[level] > 0 and event == coin_e');
    });

    it('is simultaneous: a swap does not collapse', () => {
        expect(rename('a + b', new Map([['a', 'b'], ['b', 'a']]))).toBe('b + a');
    });

    it('replaces a name by an expression', () => {
        expect(rename('self.battery > 0', new Map([['self', expr('d1')]]))).toBe('d1.battery > 0');
    });

    it('leaves a name bound by a lambda, forall or exists', () => {
        const m = new Map([['s', 'zz'], ['xs', 'ys']]);
        expect(rename('xs.all(s => s > 0)', m)).toBe('ys.all(s => s > 0)');
        expect(rename('exists s in xs such that s > 0', m)).toBe('exists s in ys such that s > 0');
    });

    it('does not rename a function callee, a type name or a classifier', () => {
        expect(rename('size(x) > 0 and x is Foo and self.in(V::D)', new Map([['size', 'q'], ['Foo', 'q'], ['V', 'q'], ['D', 'q'], ['x', 'y']])))
            .toBe('size(y) > 0 and y is Foo and self.in(V::D)');
    });

    it('calls a function once per free occurrence, in order', () => {
        const seen: string[] = [];
        rename('a + self.b + xs.all(a => a)', n => { seen.push(n); return undefined; });
        expect(seen).toEqual(['a', 'self', 'xs']);
    });

    it('refuses a replacement that a binder would capture', () => {
        expect(() => renameFree(expr('xs.all(s => p > s)'), new Map([['p', 's']]))).toThrow(/capture 's'/);
    });

    it('refuses a replacement inside the body of with ... do', () => {
        expect(() => renameFree(expr('with c do p'), new Map([['p', 'q']]))).toThrow(/with \.\.\. do/);
        expect(rename('with p do x', new Map([['p', 'q']]))).toBe('with q do x');
    });

    it('keeps the tree when nothing is renamed', () => {
        const e = expr('a + b');
        const out: JjelExpression = renameFree(e, new Map());
        expect(out).not.toBe(e);
        expect(printJjel(out)).toBe('a + b');
    });
});
