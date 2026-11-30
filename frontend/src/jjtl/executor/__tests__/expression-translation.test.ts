import { describe, it, expect, vi } from 'vitest';

/**
 * Expression and Action values translated along the trace (R-DCN-45, P-2026-11-28-2325).
 *
 * A binding into a target feature typed `Expression` or `Action` parses its text,
 * and after pass 2 the term is translated: element names to the names of their
 * images, `self` kept when the text is a slot of the matched element, places
 * through the map of `translate(term, map)`. A name with no image, or more than
 * one, fails the run. The fixture is that of the discovery report, §8.
 *
 * The `joiner` barrel is mocked as in bind-resolved-target.test.ts.
 */
vi.mock('../../../joiner', () => ({
    U: {
        asNumber: (val: any, returnInvalid: any = 0, returnNAN: any = NaN): number => {
            if (isNaN(val)) return returnNAN;
            if (typeof val === 'number') return val;
            const v = +val;
            if (isNaN(v)) return returnInvalid;
            return v;
        },
    },
}));

import { JjtlLexer } from '../../lexer/lexer';
import { JjtlParser } from '../../parser/parser';
import { execute } from '../executor';
import type { TransformationAST } from '../../types/ast';

type Attr = { name: string; type?: { name: string }; upperBound?: number };
const str = (name: string): Attr => ({ name, type: { name: 'EString' }, upperBound: 1 });
const exprAttr = (name: string): Attr => ({ name, type: { name: 'Expression' }, upperBound: 1 });
const actions = (name: string): Attr => ({ name, type: { name: 'Action' }, upperBound: -1 });

function cls(name: string, attrs: Attr[]) {
    return { className: 'DClass', name, attributes: attrs, allAttributes: attrs, references: [], allReferences: [] };
}

const TARGET = {
    classes: [
        cls('Unit', [str('name'), exprAttr('guard'), actions('effect'), str('label')]),
        cls('Piece', [str('name')]),
    ],
};

/** A source model: machines with their texts, parts p1 and p2, and the spare q9 that no rule maps. */
function source(machines: { name: string; guard?: string; effect?: string[]; label?: string }[]) {
    return [
        ...machines.map((m, i) => ({ id: `M${i}`, className: 'Machine', __type: 'Machine', ...m })),
        { id: 'P1', name: 'p1', className: 'Part', __type: 'Part' },
        { id: 'P2', name: 'p2', className: 'Part', __type: 'Part' },
        { id: 'Q9', name: 'q9', className: 'Spare', __type: 'Spare' },
    ];
}

const PART = `
Part -> Piece {
    name := name + '_p'
}`;

function machineRule(body: string): string {
    return `
Machine m -> Unit {
    name := name + '_u'
${body}
}`;
}

function parseJjtl(body: string): TransformationAST {
    const text = 'transformation T\nfrom S\nto Tg\n\n' + body.trim();
    const { tokens, errors: lexErrors } = new JjtlLexer(text).tokenize();
    expect(lexErrors).toEqual([]);
    const { ast, errors } = new JjtlParser(tokens, text).parse();
    expect(errors).toEqual([]);
    return ast!;
}

async function run(rules: string, src: any[]) {
    return execute(parseJjtl(rules), src, TARGET);
}

async function units(rules: string, src: any[]) {
    const r = await run(rules, src);
    expect(r.errors).toEqual([]);
    expect(r.success).toBe(true);
    return { units: r.targetModel!.instances.get('Unit')!, result: r };
}

async function failure(rules: string, src: any[]): Promise<string> {
    const r = await run(rules, src);
    expect(r.success).toBe(false);
    expect(r.targetModel).toBeUndefined();
    return r.errors.join('\n');
}

describe('default context: a slot copied from the matched element', () => {
    it('translates element names to the names of their images and keeps self', async () => {
        const { units: [u], result } = await units(machineRule('    guard := guard\n    effect := effect') + PART, source([
            { name: 'm1', guard: 'p1.[level] > 0 and self.[on]', effect: ['p1.[level] := p1.[level] - 1'] },
        ]));
        expect(u.guard).toBe('p1_p.[level] > 0 and self.[on]');
        expect(u.effect).toEqual(['p1_p.[level] := p1_p.[level] - 1']);
        const link = result.traceModel!.links.find(l => l.rule === 'Machine -> Unit')!;
        const guard = link.bindings.find(b => b.targetAttribute === 'guard')!;
        expect(guard.targetValue).toBe('p1_p.[level] > 0 and self.[on]');
        expect(guard.invertible).toBe(false);
        expect(link.bindings.find(b => b.targetAttribute === 'effect')!.targetValue).toEqual(['p1_p.[level] := p1_p.[level] - 1']);
    });

    it('keeps the order of an Action list', async () => {
        const { units: [u] } = await units(machineRule('    effect := effect') + PART, source([
            { name: 'm1', effect: ['p2.[level] := 0', 'model.[n] := model.[n] + 1', 'p1.[level] := p2.[level]'] },
        ]));
        expect(u.effect).toEqual(['p2_p.[level] := 0', 'model.[n] := model.[n] + 1', 'p1_p.[level] := p2_p.[level]']);
    });

    it('keeps the names that denote no source element: model, event, a lambda variable, a free name', async () => {
        const { units: [u] } = await units(machineRule('    guard := guard') + PART, source([
            { name: 'm1', guard: 'model.[coins] >= 2 and event == coin and xs.all(p1 => p1 > 0)' },
        ]));
        expect(u.guard).toBe('model.[coins] >= 2 and event == coin and xs.all(p1 => p1 > 0)');
    });

    it('also translates through the legacy arrow and alias.f', async () => {
        const { units: [u] } = await units(machineRule('    guard -> guard') + PART, source([{ name: 'm1', guard: 'p1.[level] > 0' }]));
        expect(u.guard).toBe('p1_p.[level] > 0');
        const { units: [w] } = await units(machineRule('    guard := m.guard') + PART, source([{ name: 'm1', guard: 'self.[on] and p2.[x]' }]));
        expect(w.guard).toBe('self.[on] and p2_p.[x]');
    });

    it('leaves an EString feature as it is', async () => {
        const { units: [u] } = await units(machineRule('    label := label') + PART, source([{ name: 'm1', label: 'q9.[level] +' }]));
        expect(u.label).toBe('q9.[level] +');
    });
});

describe('defects fail the run', () => {
    it('a name whose element no rule maps', async () => {
        const errors = await failure(machineRule('    guard := guard') + PART, source([
            { name: 'm1', guard: 'p1.[level] > 0' }, { name: 'm2', guard: 'q9.[level] > 0' },
        ]));
        expect(errors).toMatch(/rule 'Machine -> Unit', binding 'guard' \(line \d+:\d+\) of 'm2': 'q9' has no image: no rule maps it/);
        expect(errors).not.toMatch(/'m1'/);
    });

    it('a name with two images', async () => {
        const second = `
Part -> Unit {
    name := name + '_x'
}`;
        const errors = await failure(machineRule('    guard := guard') + PART + second, source([{ name: 'm1', guard: 'p1.[level] > 0' }]));
        expect(errors).toMatch(/'p1' has 2 images: 'p1_p' \(Piece, rule '[^']+'\), 'p1_x' \(Unit, rule '[^']+'\)/);
    });

    it('an image whose name another target shares', async () => {
        const errors = await failure(machineRule('    guard := guard') + `
Part -> Piece {
    name := 'same'
}`, source([{ name: 'm1', guard: 'p1.[level] > 0' }]));
        expect(errors).toMatch(/the image of 'p1' is named 'same', a name 2 target elements share/);
    });

    it('a text that does not parse', async () => {
        const errors = await failure(machineRule('    guard := guard') + PART, source([{ name: 'm1', guard: 'a +' }]));
        expect(errors).toMatch(/binding 'guard' .*of 'm1': 'a \+' does not parse as an Expression/);
    });

    it('a list into a single-valued Expression', async () => {
        const errors = await failure(machineRule('    guard := effect') + PART, source([{ name: 'm1', effect: ['p1.[l] := 0'] }]));
        expect(errors).toMatch(/a list is bound to the single-valued Expression feature 'guard'/);
    });

    it('self in a value that is not a slot of the matched element', async () => {
        const errors = await failure(machineRule(`    guard := 'self.[on] and p1.[x]'`) + PART, source([{ name: 'm1' }]));
        expect(errors).toMatch(/'self' has no image: the bound value is not a slot of the matched element/);
    });

    it('a slot of self that the target class lacks', async () => {
        const errors = await failure(machineRule('    guard := guard') + PART, source([{ name: 'm1', guard: 'self.level > 0' }]));
        expect(errors).toMatch(/'self.level' has no image: the target class 'Unit' has no feature 'level'/);
    });
});

describe('translate(term, map)', () => {
    const battery = `    guard := translate(guard, { 'self.battery': 'model.[' + name + '_battery]' })`;

    it('maps a place to a term, once per owner', async () => {
        const { units: us } = await units(machineRule(battery) + PART, source([
            { name: 'd1', guard: 'self.battery == 0 and p1.[x]' }, { name: 'd2', guard: 'self.battery == 0' },
        ]));
        expect(us.map(u => u.guard)).toEqual(['model.[d1_battery] == 0 and p1_p.[x]', 'model.[d2_battery] == 0']);
    });

    it('rewrites a written slot of an Action and its reads', async () => {
        const rule = machineRule(`    effect := translate(effect, { 'self.battery': 'model.[' + name + '_battery]' })`);
        const { units: [u] } = await units(rule + PART, source([{ name: 'd1', effect: ['self.battery := self.battery - 1'] }]));
        expect(u.effect).toEqual(['model.[d1_battery] := model.[d1_battery] - 1']);
    });

    it('does not rename the names of an inserted term', async () => {
        const rule = machineRule(`    guard := translate(guard, { 'self.battery': 'p1.[charge]' })`);
        const { units: [u] } = await units(rule + PART, source([{ name: 'd1', guard: 'self.battery > p1.[charge]' }]));
        expect(u.guard).toBe('p1.[charge] > p1_p.[charge]');
    });

    it('maps self to the image of a source element', async () => {
        const rule = machineRule(`    guard := translate(guard, { 'self': m })`);
        const { units: [u] } = await units(rule + PART, source([{ name: 'd1', guard: 'self.[on]' }]));
        expect(u.guard).toBe('d1_u.[on]');
    });

    it('a bare self key gives the same result as the quoted one', async () => {
        const src = () => source([{ name: 'd1', guard: 'self.[on] and p1.[x]' }]);
        const quoted = await units(machineRule(`    guard := translate(guard, { 'self': m })`) + PART, src());
        const bare = await units(machineRule(`    guard := translate(guard, { self: m })`) + PART, src());
        expect(bare.units.map(u => u.guard)).toEqual(quoted.units.map(u => u.guard));
        expect(bare.units[0].guard).toBe('d1_u.[on] and p1_p.[x]');
    });

    it('a slot the map does not hold is a defect', async () => {
        const errors = await failure(machineRule(battery) + PART, source([{ name: 'd1', guard: 'self.battery == 0 and self.distance > 1' }]));
        expect(errors).toMatch(/of 'd1': 'self.distance' is read and has no entry in the translate map/);
        expect(errors).not.toMatch(/'self.battery' is read/);
    });

    it('a navigation through an unmapped slot is a defect', async () => {
        const errors = await failure(machineRule(battery) + PART, source([{ name: 'd1', guard: 'self.sensors.first().speed > 0' }]));
        expect(errors).toMatch(/'self.sensors' is read and has no entry in the translate map/);
    });

    it('self left in the term with no self entry is a defect', async () => {
        const errors = await failure(machineRule(battery) + PART, source([{ name: 'd1', guard: 'self.[on]' }]));
        expect(errors).toMatch(/'self' has no image: the translate map binds no 'self'/);
    });

    it('bound to a feature that is not a term, it is an error', async () => {
        const errors = await failure(machineRule(`    label := translate(label, {})`) + PART, source([{ name: 'd1', label: 'x' }]));
        expect(errors).toMatch(/translate\(\.\.\.\) is bound to 'label', which is not typed Expression or Action/);
    });
});

describe('a term bound inside a forall creation', () => {
    const FLOW = {
        classes: [
            { ...cls('Unit', [str('name')]), references: [], allReferences: [{ name: 'steps', composition: true, type: { name: 'Step' } }] },
            cls('Step', [str('name'), exprAttr('guard')]),
            cls('Piece', [str('name')]),
        ],
    };

    // A forall-created object records no trace binding of its own: its trace is the
    // binding of the enclosing feature, whose targetValue holds the created objects.
    it('translates the slot copied from each element, in the object and in the feature binding', async () => {
        const rules = `
Machine m -> Unit {
    name := name + '_u'
    -> steps {
        forall s in steps -> Step {
            name := s.name
            guard := s.guard
        }
    }
}` + PART;
        const src = [
            { id: 'M0', name: 'm1', className: 'Machine', __type: 'Machine', steps: [{ __ref: 'S1' }, { __ref: 'S2' }] },
            { id: 'S1', name: 's1', className: 'Stage', __type: 'Stage', guard: 'p1.[level] > 0' },
            { id: 'S2', name: 's2', className: 'Stage', __type: 'Stage', guard: 'p2.[level] == p1.[level]' },
            { id: 'P1', name: 'p1', className: 'Part', __type: 'Part' },
            { id: 'P2', name: 'p2', className: 'Part', __type: 'Part' },
        ];
        const r = await execute(parseJjtl(rules), src, FLOW);
        expect(r.errors).toEqual([]);
        expect(r.success).toBe(true);
        const unit = r.targetModel!.instances.get('Unit')![0];
        const expected = ['p1_p.[level] > 0', 'p2_p.[level] == p1_p.[level]'];
        expect(unit.steps.map((s: any) => s.guard)).toEqual(expected);
        const link = r.traceModel!.links.find(l => l.rule === 'Machine -> Unit')!;
        expect(link.bindings.map(b => b.targetAttribute)).toEqual(['name', 'steps']);
        const steps = link.bindings.find(b => b.targetAttribute === 'steps')!;
        expect(steps.targetValue.map((s: any) => s.guard)).toEqual(expected);
    });
});
