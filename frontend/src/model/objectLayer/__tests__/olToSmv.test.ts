/**
 * The `.smv` back end of the object layer on fixtures (front end A).
 * The goldens are regenerated with OL_WRITE_GOLDENS=1 and checked by hand in
 * nuXmv (docs/discovery/discovery_2026-11-27_object_layer_backend_slice1.md).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { olToSmv } from '../olToSmv';
import type { OlSmvResult } from '../olToSmv';
import { olExprToSmv } from '../olExprToSmv';
import { olPrint } from '../olPrint';
import type { OlClass, OlProgram } from '../olTypes';
import { act, atom, expr, forEach, G, range, ref, state, word8 } from './fixtures/olFixture';
import { petri, PILOTS } from './fixtures/pilots';

function smv(p: OlProgram): string {
    const r = olToSmv(p);
    if (!r.ok) throw new Error(r.defects.map(d => `${d.code}: ${d.message}`).join('\n'));
    return r.smv;
}

function defects(r: OlSmvResult): string[] {
    return r.ok ? [] : r.defects.map(d => d.code);
}

const goldenUrl = (name: string): URL => new URL(`./fixtures/${name}.smv`, import.meta.url);

describe('olToSmv: the four pilot goldens', () => {
    for (const [file, program] of PILOTS) {
        it(`${file}.smv`, () => {
            const text = smv(program);
            if (process.env.OL_WRITE_GOLDENS) writeFileSync(goldenUrl(file), text);
            expect(text).toBe(readFileSync(goldenUrl(file), 'utf8'));
        });
    }
});

describe('olToSmv: naming and its inverse', () => {
    it('maps every declared identifier back to its object-layer meaning', () => {
        const r = olToSmv(petri);
        if (!r.ok) throw new Error('petri refused');
        expect(r.names.get('p1_tokens')).toEqual({ kind: 'state', object: 'p1', attribute: 'tokens' });
        expect(r.names.get('t2_fire')).toEqual({ kind: 'instance', object: 't2', operation: 'fire' });
        expect(r.names.get('en_t1_fire')).toEqual({ kind: 'enabled', object: 't1', operation: 'fire' });
        const declared = [...r.smv.matchAll(/^ {2}([A-Za-z_][A-Za-z0-9_]*) :=? /gm)].map(m => m[1]);
        expect(declared.length).toBeGreaterThan(5);
        for (const n of declared) expect(r.names.has(n), n).toBe(true);
    });

    it('refuses two pairs that print to one name', () => {
        const p: OlProgram = {
            name: 'clash',
            classes: [
                { name: 'A', features: [state('c', { kind: 'boolean' }, 'false')] },
                { name: 'B', features: [state('b_c', { kind: 'boolean' }, 'false')] },
            ],
            objects: [{ name: 'a_b', class: 'A' }, { name: 'a', class: 'B' }],
        };
        expect(defects(olToSmv(p))).toContain('name-collision');
    });

    it('refuses a name that is a nuXmv keyword', () => {
        const p: OlProgram = {
            name: 'kw',
            classes: [{ name: 'K', features: [state('m', { kind: 'enum', literals: ['case', 'other'] }, "'other'")] }],
            objects: [{ name: 'k', class: 'K' }],
        };
        expect(defects(olToSmv(p))).toContain('name-keyword');
    });
});

describe('olToSmv: halted (§10.2, §10.3)', () => {
    it('keeps the bound out of the enabledness and routes it to halted', () => {
        const text = smv(petri);
        expect(text).toContain('en_t1_fire := (p1_tokens > 0);');
        expect(text).toContain('halt_t1_fire := !((p1_tokens - 1) in 0..3) | !((p2_tokens + 1) in 0..3);');
        expect(text).toContain('next(p2_tokens) = (halt_t1_fire ? p2_tokens : (p2_tokens + 1))');
        expect(text).toContain('INVARSPEC !halted;');
    });

    it('lets the idle branch stutter after a halt', () => {
        expect(smv(petri)).toContain('    sel = idle :\n      (halted | !any_enabled)\n      & next(halted) = halted');
    });

    it('needs no halting condition when no write can leave its domain', () => {
        const text = smv(PILOTS[1][1]);
        expect(text).not.toContain('halt_');
        expect(text).toContain('next(halted) = FALSE');
    });

    it('sums the += of a place in pre and post into its net effect (R-OL-4)', () => {
        const p: OlProgram = {
            ...petri,
            name: 'selfloop',
            objects: [
                { name: 'p', class: 'Place', values: [{ feature: 'tokens', expr: expr('1') }] },
                { name: 't', class: 'Transition', values: [{ feature: 'pre', objects: ['p'] }, { feature: 'post', objects: ['p'] }] },
            ],
            properties: [],
        };
        expect(smv(p)).toContain('next(p_tokens) = (halt_t_fire ? p_tokens : (p_tokens - 1 + 1))');
    });
});

describe('olToSmv: extension as a guarded contribution (R-OL-2)', () => {
    it('writes the extension target only under its own guard (mutation: extension write unguarded)', () => {
        const p: OlProgram = {
            name: 'ext',
            classes: [
                { name: 'Base', features: [state('x', range(0, 9), '0'), state('y', range(0, 9), '0')], operations: [{ name: 'go', pre: expr('self.[x] < 9'), body: [act('self.[x] := self.[x] + 1')] }] },
                { name: 'Ext', supers: ['Base'], operations: [{ name: 'go', pre: expr('self.[y] == 0'), body: [act('self.[y] := 1')] }] },
            ],
            objects: [{ name: 'e', class: 'Ext' }],
        };
        const text = smv(p);
        expect(text).toContain('en_e_go := (e_x < 9);');
        expect(text).toContain('next(e_y) = (halt_e_go ? e_y : ((e_y = 0) ? 1 : e_y))');
    });
});

describe('olToSmv: events (§10.1, R-OL-3)', () => {
    const lamp: OlProgram = {
        name: 'lamp',
        events: [{ name: 'press' }, { name: 'reset' }],
        classes: [{
            name: 'Lamp',
            features: [state('on', { kind: 'boolean' }, 'false')],
            operations: [
                { name: 'toggle', triggers: ['press'], body: [act('self.[on] := not self.[on]')] },
                { name: 'clear', triggers: ['press', 'reset'], pre: expr('self.[on]'), body: [act('self.[on] := false')] },
                { name: 'drift', body: [] },
            ],
        }],
        objects: [{ name: 'l', class: 'Lamp' }],
    };

    it('declares ev over the events plus eps, and enables per event', () => {
        const text = smv(lamp);
        expect(text).toContain('  ev : {eps, press, reset};');
        expect(text).toContain('en_l_toggle := ev = press;');
        expect(text).toContain('en_l_clear := (ev = press | ev = reset) & l_on;');
        expect(text).toContain('en_l_drift := ev = eps;');
    });

    it('has no ev when the program declares no event', () => {
        expect(smv(petri)).not.toMatch(/\bev\b/);
    });

    it('refuses a trigger that is not an event', () => {
        const p: OlProgram = { ...lamp, events: [{ name: 'press' }] };
        expect(defects(olToSmv(p))).toContain('unknown-event');
    });
});

describe('olToSmv: parameters and inputs as IVARs (R-OL-8)', () => {
    it('declares one IVAR per parameter of each instance', () => {
        const p: OlProgram = {
            name: 'params',
            classes: [{
                name: 'Acc',
                features: [state('x', range(0, 5), '0')],
                operations: [{ name: 'add', params: [{ name: 'k', type: range(0, 2) }], body: [act('self.[x] += k')] }],
            }],
            objects: [{ name: 'a', class: 'Acc' }, { name: 'b', class: 'Acc' }],
        };
        const text = smv(p);
        expect(text).toContain('  a_add_k : 0..2;');
        expect(text).toContain('  b_add_k : 0..2;');
        expect(text).toContain('halt_a_add := !((a_x + a_add_k) in 0..5);');
    });
});

describe('olToSmv: Sync (§4.5, R-OL-1)', () => {
    const twoOps = (events: boolean): OlProgram => ({
        name: 'two_ops',
        stepMode: 'sync',
        ...(events ? { events: [{ name: 'go' }] } : {}),
        classes: [{
            name: 'R',
            features: [state('v', range(0, 3), '0')],
            operations: [
                { name: 'up', pre: expr('self.[v] < 3'), body: [act('self.[v] := self.[v] + 1')] },
                { name: 'down', pre: expr('self.[v] == 3'), body: [act('self.[v] := 0')] },
            ],
        }],
        objects: [{ name: 'r', class: 'R' }],
    });

    it('assigns each variable through a case over its writers, with halted first', () => {
        const text = smv(twoOps(false));
        expect(text).toContain('  next(r_v) :=\n    case\n      halted | halting : r_v;\n      en_r_up : (r_v + 1);\n      en_r_down : 0;\n      TRUE : r_v;\n    esac;');
        expect(text).toContain('  next(halted) := halted | halting;');
        expect(text).not.toContain('IVAR');
    });

    it('emits the W6 obligation of two writers within one object as an INVARSPEC', () => {
        expect(smv(twoOps(false))).toContain('INVARSPEC !(en_r_up & en_r_down);');
    });

    it('emits the obligation as LTLSPEC G when the guards read an input', () => {
        expect(smv(twoOps(true))).toContain('LTLSPEC G !(en_r_up & en_r_down);');
    });
});

describe('olExprToSmv: what bvToSmv has no form for (R-OL-7)', () => {
    const c: OlClass = {
        name: 'C',
        features: [state('m', { kind: 'enum', literals: ['a', 'b'] }, "'a'"), state('w', word8, 'bits(8, 0)'), state('f', { kind: 'boolean' }, 'false')],
        operations: [],
    };
    const guardOf = (source: string): string => {
        const p: OlProgram = { name: 'e', classes: [{ ...c, operations: [{ name: 'op', pre: expr(source), body: [] }] }], objects: [{ name: 'o', class: 'C' }] };
        const text = smv(p);
        return /en_o_op := (.*);/.exec(text)![1];
    };

    it('prints enumerations, conditionals and implication', () => {
        expect(guardOf("self.[m] == 'b'")).toBe('(o_m = b)');
        expect(guardOf("(if self.[f] then 'a' else 'b') != self.[m]")).toBe('((o_f ? a : b) != o_m)');
        expect(guardOf('self.[f] implies self.[w] > bits(8, 3)')).toBe('(o_f -> (o_w > 0ud8_3))');
    });

    it('delegates bit-vector methods to bvToSmv', () => {
        expect(guardOf('self.[w].bit(0) == bits(1, 1)')).toBe('(o_w[0:0] = 0ud1_1)');
    });

    it('refuses arithmetic on an enumeration and a literal outside it', () => {
        expect(() => guardOf("self.[m] + 1 == 2")).toThrow(/enumeration/);
        expect(() => guardOf("self.[m] == 'z'")).toThrow(/compares/);
        expect(() => olExprToSmv(expr("'not a literal'"))).toThrow(/enumeration literal/);
    });
});

describe('olPrint', () => {
    it('dumps a program in the notation of the note', () => {
        const text = olPrint(petri);
        expect(text).toContain('class Transition {');
        expect(text).toContain('  frozen pre : Place[0..*];');
        expect(text).toContain('    when self.pre.all(p => (p.[tokens] > 0))');
        expect(text).toContain('for p in self.pre : p.[tokens] += -1');
        expect(text).toContain('object t1 : Transition { pre = {p1}; post = {p2} }');
        expect(text).toContain('ltl G F (p2.[tokens] == 1)');
    });

    it('is total over the fixtures of this file', () => {
        const p: OlProgram = {
            name: 'all',
            events: [{ name: 'e' }],
            inputs: [{ name: 'i', type: word8 }],
            classes: [{ name: 'K', isAbstract: true, features: [ref('r', 'K', 0, 1)], operations: [{ name: 'o', replaces: true, triggers: ['e'], body: [forEach('x', 'self.r', [])] }] }],
            objects: [],
            properties: [{ kind: 'ltl', formula: G(atom('true')) }],
        };
        expect(olPrint(p)).toContain('op o replaces on e');
    });
});
