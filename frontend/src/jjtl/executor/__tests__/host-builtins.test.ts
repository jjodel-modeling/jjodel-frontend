import { describe, it, expect, vi } from 'vitest';

/**
 * Host builtins (SPEC §7.2, P-2026-11-30-1321): a host hands the executor synchronous JjEL
 * functions by name through `new JjtlExecutor(ast, { hostBuiltins })`. They are callable from
 * a binding and from a helper; their result binds into an attribute and, through `translate`,
 * into an `Expression` feature; a name the transformation already owns is refused; a host
 * builtin that throws stops the mapping as any builtin does (R-FA-11, R-FA-13); with no host
 * builtins a run is the run of before.
 *
 * The `joiner` barrel is mocked as in builtin-error.test.ts: `executor.ts` imports it for
 * `U.asNumber` alone, which drags in monaco and fails under `environment: 'node'`.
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
import { JjtlExecutor, execute, type JjtlExecutorOptions } from '../executor';
import { createFunction, type JjelValue } from '../../../jjel';
import type { TransformationAST } from '../../types/ast';
import { MATCHED_KEYS, RELATIONAL, SHOP } from '../../__tests__/fixtures/class2relational';

type Attr = { name: string; type?: { name: string }; upperBound?: number };
const str = (name: string): Attr => ({ name, type: { name: 'EString' }, upperBound: 1 });
const exprAttr = (name: string): Attr => ({ name, type: { name: 'Expression' }, upperBound: 1 });

function cls(name: string, attrs: Attr[]) {
    return { className: 'DClass', name, attributes: attrs, allAttributes: attrs, references: [], allReferences: [] };
}

const TARGET = {
    classes: [
        cls('Unit', [str('name'), exprAttr('guard'), str('label')]),
        cls('Piece', [str('name')]),
    ],
};

const SOURCE = [
    { id: 'M1', name: 'd1', className: 'Machine', __type: 'Machine' },
    { id: 'P1', name: 'p1', className: 'Part', __type: 'Part' },
];

const PART = `
Part -> Piece {
    name := name + '_p'
}`;

const ORIGIN = " (rule 'Machine -> Unit', source element 'd1')";

/** `tag(x)`: 'h_' + x. `guardOf(x)`: a term over `self` and the part `p1`. `boom(x)`: throws. */
const HOST: JjtlExecutorOptions = {
    hostBuiltins: {
        tag: createFunction(['x'], (args: JjelValue[]) => 'h_' + String(args[0])),
        guardOf: createFunction(['x'], (args: JjelValue[]) => `self.[${String(args[0])}] > 0 and p1.[x]`),
        boom: createFunction(['x'], () => { throw new Error('planner refused'); }),
    },
};

function parseJjtl(body: string, withSource = true): TransformationAST {
    const text = 'transformation T\nfrom S\nto Tg\n\n' + body.trim();
    const { tokens, errors: lexErrors } = new JjtlLexer(text).tokenize();
    expect(lexErrors).toEqual([]);
    const { ast, errors } = new JjtlParser(tokens, withSource ? text : undefined).parse();
    expect(errors).toEqual([]);
    return ast!;
}

async function run(body: string, options: JjtlExecutorOptions = HOST, withSource = true) {
    return new JjtlExecutor(parseJjtl(body, withSource), options).execute(SOURCE, TARGET);
}

async function unit(body: string, withSource = true) {
    const r = await run(body, HOST, withSource);
    expect(r.errors).toEqual([]);
    expect(r.success).toBe(true);
    return r.targetModel!.instances.get('Unit')![0];
}

describe.each([true, false])('host builtins (parser given the source text: %s)', withSource => {
    it('is called from a binding, its result bound into an attribute', async () => {
        const u = await unit(`
Machine m -> Unit {
    name := tag(name)
}`, withSource);
        expect(u.name).toBe('h_d1');
    });

    it('is called from a helper', async () => {
        const u = await unit(`
helper wrap(s: String) -> String {
    tag(s) + '!'
}

Machine m -> Unit {
    name := wrap(name)
}`, withSource);
        expect(u.name).toBe('h_d1!');
    });

    it('a throwing host builtin stops the mapping, located, as any builtin does', async () => {
        const r = await run(`
Machine m -> Unit {
    name := boom(name)
}`, HOST, withSource);
        expect(r.success).toBe(false);
        expect(r.targetModel).toBeUndefined();
        expect(r.errors).toHaveLength(1);
        expect(r.errors[0]).toMatch(/^Failed to map \(creation\) -> name: Builtin 'boom' failed in expression at line 6, column \d+/);
        expect(r.errors[0]).toContain(`${ORIGIN}: planner refused`);
    });
});

describe('host builtins into an Expression feature', () => {
    it('its term, bound through translate, is translated along the trace', async () => {
        const u = await unit(`
Machine m -> Unit {
    name := name + '_u'
    guard := translate(guardOf(name), { 'self': m })
}` + PART);
        expect(u.guard).toBe('d1_u.[d1] > 0 and p1_p.[x]');
    });
});

describe('host builtin names', () => {
    const clash = (name: string): JjtlExecutorOptions => ({
        hostBuiltins: { [name]: createFunction(['x'], () => 'host') },
    });
    const message = (name: string) => `Host builtin '${name}' has the name of a builtin, a helper or a called rule.`;
    const body = `
helper wrap(s: String) -> String {
    s + '!'
}

rule mkPiece(p) -> Piece {
    name := 'x'
}

Machine m -> Unit {
    name := wrap(name)
}`;

    it.each(['range', 'resolve', 'translate', 'envValue', 'wrap', 'mkPiece'])('%s is refused, not shadowed, and the run stops', async name => {
        const r = await run(body, clash(name));
        expect(r.success).toBe(false);
        expect(r.targetModel).toBeUndefined();
        expect(r.errors).toEqual([message(name)]);
    });
});

describe('no host builtins', () => {
    /** Class names, then per class the names of its instances, then the run's messages. */
    function shape(result: any) {
        const instances = [...(result.targetModel?.instances ?? new Map()).entries()]
            .map(([k, list]: [string, any[]]) => `${k}: ${list.map(o => o.name ?? '?').join(', ')}`);
        return { success: result.success, instances, roots: result.targetModel?.roots.length,
            errors: result.errors, warnings: result.warnings, links: result.traceModel?.links.length };
    }

    it('gives the run of before on the Class2Relational fixture', async () => {
        const parse = () => {
            const { tokens } = new JjtlLexer(MATCHED_KEYS).tokenize();
            return new JjtlParser(tokens, MATCHED_KEYS).parse().ast!;
        };
        const before = shape(await execute(parse(), SHOP, RELATIONAL));
        expect(before.success).toBe(true);
        expect(before.instances.length).toBeGreaterThan(0);
        expect(shape(await new JjtlExecutor(parse()).execute(SHOP, RELATIONAL))).toEqual(before);
        expect(shape(await new JjtlExecutor(parse(), {}).execute(SHOP, RELATIONAL))).toEqual(before);
        expect(shape(await new JjtlExecutor(parse(), { hostBuiltins: {} }).execute(SHOP, RELATIONAL))).toEqual(before);
    });
});
