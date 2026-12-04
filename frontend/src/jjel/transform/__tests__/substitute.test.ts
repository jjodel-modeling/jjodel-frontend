/**
 * Substitution, weakest precondition, reads and writes (P-2026-11-28-1630, COME 3-6).
 * Every call goes through `pure`, which asserts that its inputs are deep-equal before and after.
 */

import { describe, it, expect } from 'vitest';
import { JjelAction, JjelExpression } from '../../types';
import {
    printJjel, substitute, SubstitutionMap, slotPlace, statePlace, readsOf, writesOf, weakestPrecondition, JjelPlace,
} from '..';
import { expr, action, id, num, snapshot } from './helpers';
import { INVARIANTS, BODIES } from './droneTexts';

/** `f()`, asserting that every value of `inputs` is deep-equal before and after the call (COME 6). */
function pure<T>(inputs: unknown[], f: () => T): T {
    const before = inputs.map(snapshot);
    try {
        return f();
    } finally {
        inputs.forEach((x, i) => expect(snapshot(x)).toEqual(before[i]));
    }
}

const body = (texts: readonly string[]): JjelAction[] => texts.map(action);

function subst(text: string, pairs: [JjelPlace, JjelExpression][]): string {
    const e = expr(text);
    const map = new SubstitutionMap(pairs);
    const values = pairs.map(p => p[1]);
    return printJjel(pure([e, ...values], () => substitute(e, map)));
}

function wp(bodyTexts: readonly string[], cond: string): string {
    const b = body(bodyTexts);
    const c = expr(cond);
    return printJjel(pure([b, c], () => weakestPrecondition(b, c)));
}

function reads(text: string): JjelPlace[] {
    const e = expr(text);
    return pure([e], () => readsOf(e));
}

function writes(bodyTexts: readonly string[]): JjelPlace[] {
    const b = body(bodyTexts);
    return pure([b], () => writesOf(b));
}

/** Every node object reachable from `x`. */
function nodes(x: unknown, out: Set<object> = new Set()): Set<object> {
    if (x !== null && typeof x === 'object') {
        out.add(x);
        for (const v of Object.values(x)) nodes(v, out);
    }
    return out;
}

describe('substitute', () => {
    it('replaces self.speed by 1 in the Flying invariant', () => {
        expect(subst(INVARIANTS.Flying, [[slotPlace('speed'), num(1)]])).toBe('self.battery > 0 and 1 > 0');
    });

    it('leaves a name bound by a lambda untouched, and replaces it where it is free', () => {
        expect(subst('xs.all(s => s.speed > 0)', [[slotPlace('speed'), num(1)]])).toBe('xs.all(s => s.speed > 0)');
        expect(subst('xs.all(s => s.[speed] > 0) and s.[speed] > 0', [[statePlace('s', 'speed'), num(1)]]))
            .toBe('xs.all(s => s.[speed] > 0) and 1 > 0');
    });

    it('does not replace under a lambda, forall or exists that rebinds self', () => {
        const m: [JjelPlace, JjelExpression][] = [[slotPlace('speed'), num(1)]];
        expect(subst('xs.all(self => self.speed > 0)', m)).toBe('xs.all(self => self.speed > 0)');
        expect(subst('forall self in xs : self.speed', m)).toBe('forall self in xs : self.speed');
        expect(subst('exists self in xs such that self.speed > 0', m)).toBe('exists self in xs such that self.speed > 0');
    });

    it('replaces in the collection of exists, which is outside its binder', () => {
        expect(subst('exists self in self.speed such that self.speed > 0', [[slotPlace('speed'), id('ys')]]))
            .toBe('exists self in ys such that self.speed > 0');
    });

    it('refuses a capture, naming the variable', () => {
        const m: [JjelPlace, JjelExpression][] = [[slotPlace('speed'), id('s')]];
        expect(() => subst('xs.all(s => self.speed > 0)', m)).toThrow(/capture 's'/);
        expect(() => subst('forall s in xs : self.speed', m)).toThrow(/capture 's'/);
        expect(() => subst('exists s in xs such that self.speed > 0', m)).toThrow(/capture 's'/);
        expect(subst('xs.all(t => self.speed > 0)', m)).toBe('xs.all(t => s > 0)');
    });

    it('refuses a replacement with a free name inside with ... do, accepts a closed one', () => {
        expect(() => subst('with self.wau do self.speed', [[slotPlace('speed'), id('s')]])).toThrow(/with \.\.\. do/);
        expect(subst('with self.wau do self.speed', [[slotPlace('speed'), num(1)]])).toBe('with self.wau do 1');
    });

    it('substitutes simultaneously, never twice', () => {
        expect(subst('self.x < self.y', [[slotPlace('x'), expr('self.y')], [slotPlace('y'), expr('self.x')]]))
            .toBe('self.y < self.x');
    });

    it('reads self?.f as the slot f and inserts the parentheses the replacement needs', () => {
        expect(subst('self?.battery * 2', [[slotPlace('battery'), expr('self.battery - 1')]])).toBe('(self.battery - 1) * 2');
    });

    it('shares no node with its input or with the values of the map', () => {
        const e = expr(INVARIANTS.Flying);
        const v = expr('self.speed + 1');
        const r = substitute(e, new SubstitutionMap([[slotPlace('speed'), v]]));
        const shared = [...nodes(r)].filter(n => nodes(e).has(n) || nodes(v).has(n));
        expect(shared).toEqual([]);
    });

    it('keeps a slot and a state access of the same name apart', () => {
        expect(subst('self.x + self.[x]', [[slotPlace('x'), num(1)]])).toBe('1 + self.[x]');
        expect(subst('self.x + self.[x]', [[statePlace('self', 'x'), num(2)]])).toBe('self.x + 2');
    });
});

describe('weakestPrecondition', () => {
    it('wp(drain, inv_Empty)', () => {
        expect(wp(BODIES.drain, INVARIANTS.Empty)).toBe('self.battery - 1 == 0');
    });

    it('wp(takeOff, inv_Flying)', () => {
        expect(wp(BODIES.takeOff, INVARIANTS.Flying)).toBe('self.battery > 0 and 1 > 0');
    });

    it('reads the body as a parallel assignment: the swap', () => {
        expect(wp(['self.x := self.y', 'self.y := self.x'], 'self.x < self.y')).toBe('self.y < self.x');
    });

    it('substitutes a state access of self', () => {
        expect(wp(['self.[x] := self.[x] + 1'], 'self.[x] > 0')).toBe('self.[x] + 1 > 0');
    });

    it('refuses a double assignment', () => {
        expect(() => wp(['self.x := 1', 'self.x := 2'], 'self.x > 0'))
            .toThrow('weakestPrecondition: self.x is assigned twice in one body');
        expect(() => writes(['self.[x] := 1', 'self.[x] := 2'])).toThrow(/self\.\[x\] is assigned twice/);
    });

    it('refuses a receiver other than self, with the text of the target', () => {
        expect(() => wp(['self.wau.speed := 0'], 'self.speed > 0')).toThrow(/'self\.wau\.speed'/);
        expect(() => wp(['p.[visits] := 1'], 'self.speed > 0')).toThrow(/'p\.\[visits\]'/);
        expect(() => wp(['model.[i] := 1'], 'self.speed > 0')).toThrow(/'model\.\[i\]'/);
    });
});

describe('readsOf and writesOf', () => {
    it('writesOf(drain) is battery and distance', () => {
        expect(writes(BODIES.drain)).toEqual([slotPlace('battery'), slotPlace('distance')]);
    });

    it('readsOf(inv_Charging) is distance, speed and battery', () => {
        expect(reads(INVARIANTS.Charging)).toEqual([slotPlace('distance'), slotPlace('speed'), slotPlace('battery')]);
    });

    it('readsOf(Alert Safe) is the one slot ownedSensors', () => {
        expect(reads(INVARIANTS.Safe)).toEqual([slotPlace('ownedSensors')]);
    });

    it('does not read a slot of a rebound self', () => {
        expect(reads('xs.all(self => self.f) and self.g')).toEqual([slotPlace('g')]);
    });

    it('reads state accesses on any free root', () => {
        expect(reads('self.[visits] > model.[i] and self.[visits] > 0'))
            .toEqual([statePlace('self', 'visits'), statePlace('model', 'i')]);
    });

    it('reads the first slot of a path', () => {
        expect(reads('self.wau.speed > 0')).toEqual([slotPlace('wau')]);
    });

    it('writesOf every drone body', () => {
        expect(writes(BODIES.charge)).toEqual([slotPlace('battery')]);
        expect(writes(BODIES.takeOff)).toEqual([slotPlace('speed')]);
        expect(writes(BODIES.rampUp)).toEqual([slotPlace('speed'), slotPlace('power')]);
        expect(writes(BODIES.rampDown)).toEqual([slotPlace('speed'), slotPlace('power')]);
        expect(writes(BODIES.injectFailure)).toEqual([slotPlace('status')]);
        expect(writes(BODIES.reset)).toEqual([slotPlace('status')]);
    });
});
