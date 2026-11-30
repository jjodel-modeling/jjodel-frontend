/**
 * qualifyBareNames (R-DCN-54, P-2026-11-29-1810): bare feature names to `self.`.
 * One test per rule of the module comment, each named by the mutation it kills.
 * Every call goes through `pure`: its inputs are deep-equal before and after.
 */

import { describe, it, expect } from 'vitest';
import { printJjel, printAction, qualifyBareNames } from '..';
import type { BareNameScope } from '..';
import { expr, action, snapshot } from './helpers';

const DRONE: BareNameScope = {
    features: new Set(['battery', 'speed', 'distance', 'wau', 'ownedSensors', 'opposite', 'color']),
    bound: new Set(),
    elements: new Set(['SensorStatus', 'Temp', 'dji', 'battery']),
};

function pure<T>(inputs: unknown[], f: () => T): T {
    const before = inputs.map(snapshot);
    try {
        return f();
    } finally {
        inputs.forEach((x, i) => expect(snapshot(x)).toEqual(before[i]));
    }
}

function q(text: string, scope: BareNameScope = DRONE): { text: string; unresolved: readonly string[] } {
    const e = expr(text);
    const out = pure([e], () => qualifyBareNames(e, scope));
    return { text: printJjel(out.ast), unresolved: out.unresolved };
}

function qa(text: string, scope: BareNameScope = DRONE): { text: string; unresolved: readonly string[] } {
    const a = action(text);
    const out = pure([a], () => qualifyBareNames(a, scope));
    return { text: printAction(out.ast), unresolved: out.unresolved };
}

describe('qualifyBareNames on expressions', () => {
    it('qualifies a bare feature name (kills: dropping the features rule)', () => {
        expect(q('battery == 0')).toEqual({ text: 'self.battery == 0', unresolved: [] });
        expect(q('speed > 0 and distance < 10').text).toBe('self.speed > 0 and self.distance < 10');
    });

    it('leaves the self. form as it is', () => {
        expect(q('self.battery == 0')).toEqual({ text: 'self.battery == 0', unresolved: [] });
    });

    it('a feature beats a unique element of the same name (kills: elements checked before features)', () => {
        expect(DRONE.elements!.has('battery')).toBe(true);
        expect(q('battery').text).toBe('self.battery');
    });

    it('never touches a member after a dot (kills: qualifying member names)', () => {
        expect(q('opposite.color == color').text).toBe('self.opposite.color == self.color');
        expect(q('self.ownedSensors.first(s => s.speed > 3).speed').text).toBe('self.ownedSensors.first(s => s.speed > 3).speed');
    });

    it('a lambda, forall or exists variable beats a slot of its name (kills: dropping the binder rule)', () => {
        expect(q('exists battery in [5] such that battery == 5')).toEqual({ text: 'exists battery in [5] such that battery == 5', unresolved: [] });
        expect(q('ownedSensors.all(speed => speed > battery)').text).toBe('self.ownedSensors.all(speed => speed > self.battery)');
        expect(q('forall speed in [1] : speed').text).toBe('forall speed in [1] : speed');
    });

    it('the binder holds only under it: the collection of a quantifier is qualified', () => {
        expect(q('exists battery in battery such that battery == 5').text).toBe('exists battery in self.battery such that battery == 5');
    });

    it('an argument beats a slot of its name (kills: dropping the scope.bound rule)', () => {
        const scope = { ...DRONE, bound: new Set(['speed', 'd']) };
        expect(q('speed > battery and d > 0', scope)).toEqual({ text: 'speed > self.battery and d > 0', unresolved: [] });
    });

    it('a reserved root beats a slot of its name (kills: dropping the reserved rule)', () => {
        const scope = { ...DRONE, features: new Set([...DRONE.features, 'self', 'event', 'model', 'node', 'tokens']) };
        expect(q('event == null and model != null and self.battery > 0 and tokens == 0', scope))
            .toEqual({ text: 'event == null and model != null and self.battery > 0 and tokens == 0', unresolved: [] });
    });

    it('a builtin beats a slot of its name (kills: dropping the builtins rule)', () => {
        const scope = { ...DRONE, features: new Set([...DRONE.features, 'now']), builtins: new Set(['now']) };
        expect(q('now', scope)).toEqual({ text: 'now', unresolved: [] });
        expect(q('now', { ...scope, builtins: undefined }).text).toBe('self.now');
    });

    it('a unique element name is left as written and not reported (kills: dropping the elements rule)', () => {
        expect(q('self.status == SensorStatus.Fault')).toEqual({ text: 'self.status == SensorStatus.Fault', unresolved: [] });
        expect(q('Temp.in(Alert::Safe) and dji.battery > 0')).toEqual({ text: 'Temp.in(Alert::Safe) and dji.battery > 0', unresolved: [] });
    });

    it('reports a name that resolves to nothing, each once, in order (kills: silent fall-through)', () => {
        expect(q('batery == 0 or vmx > batery or speed > 0')).toEqual({ text: 'batery == 0 or vmx > batery or self.speed > 0', unresolved: ['batery', 'vmx'] });
        expect(q('SensorStatus.Fault', { ...DRONE, elements: undefined }).unresolved).toEqual(['SensorStatus']);
    });

    it('a rebound self makes the rewrite captured: left and reported (kills: qualifying under a self binder)', () => {
        expect(q('ownedSensors.all(self => battery > 0)')).toEqual({ text: 'self.ownedSensors.all(self => battery > 0)', unresolved: ['battery'] });
    });

    it('the body of with ... do is not walked, its context is', () => {
        expect(q('with wau do speed > battery')).toEqual({ text: 'with self.wau do speed > battery', unresolved: [] });
    });

    it('leaves callees, object keys, types and classification names alone', () => {
        expect(q('bits(8, battery)').text).toBe('bits(8, self.battery)');
        expect(q('{ battery: speed }.battery').text).toBe('{battery: self.speed}.battery');
        expect(q('wau is Drone and self.in(Mode::Flying)')).toEqual({ text: 'self.wau is Drone and self.in(Mode::Flying)', unresolved: [] });
    });

    it('walks every kind of node that holds a subexpression', () => {
        expect(q('if battery > 0 then [speed, -distance] else (wau ?? opposite)[0]').text)
            .toBe('if self.battery > 0 then [self.speed, -self.distance] else (self.wau ?? self.opposite)[0]');
        expect(q('not (battery > 0) implies speed.[x] == distance').text)
            .toBe('not (self.battery > 0) implies self.speed.[x] == self.distance');
    });

    it('the rewritten node keeps the location of the bare identifier', () => {
        const e = expr('battery == 0');
        const out = qualifyBareNames(e, DRONE).ast;
        const left = (out as any).left;
        expect(left.type).toBe('MemberAccess');
        expect(left.location).toEqual((e as any).left.location);
        expect(left.object.location).toEqual((e as any).left.location);
    });
});

describe('qualifyBareNames on actions', () => {
    it('qualifies the value and the receiver of the target', () => {
        expect(qa('self.battery := battery - 1')).toEqual({ text: 'self.battery := self.battery - 1', unresolved: [] });
        expect(qa('wau.speed := speed + 1').text).toBe('self.wau.speed := self.speed + 1');
        expect(qa('self.[visits] := self.[visits] + 1').text).toBe('self.[visits] := self.[visits] + 1');
    });

    it('reports an unresolved name of the value (kills: the value not walked)', () => {
        expect(qa('self.battery := batery - 1').unresolved).toEqual(['batery']);
    });
});
