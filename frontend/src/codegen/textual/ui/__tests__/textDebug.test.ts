/**
 * textDebug (P-2026-12-07-0045, lane L-C of docs/discovery/discovery_2026-12-06_run_debug_verify.md §5): the Text tab's
 * gutter breakpoints and reach queries, pure. A line names the statement whose span starts on it (the control class of
 * the semantics, its subclasses included); a line breakpoint is the watch `at("<M1 id>")` of kind breakpoint, toggled
 * in the model's watch list; a statement is labelled as the At chip labels it (`if #1`). Tiny form 2, `gcd2`.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../annotations';
import { deriveBaseGrammar } from '../../baseGrammar';
import { deriveConcreteGrammar } from '../../concreteGrammar';
import { styleOf } from '../../style';
import { parseText } from '../../parser';
import type { WatchRecord } from '../../../../model/simulation/watchCodec';
import {
    breakpointLines, controlClassOf, lineBreakpointId, lineOfOffset, statementAtLine, statementIdsOf, statementLabel,
    toggleLineBreakpoint,
} from '../textDebug';

const TINY2 = join(__dirname, '../../../../model/opsem/__tests__/fixtures/tiny2');
const tiny2 = (name: string): string => readFileSync(join(TINY2, name), 'utf8');

const inv = inverseEbnf(tiny2('tiny2.ebnf'));
const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
const TEXT = tiny2('gcd2.tiny');
const parsed = parseText(TEXT, grammar);
const idOf = (cls: string, k = 0): string => parsed.objects.filter(o => o.cls === cls)[k].id;
const STATEMENTS = statementIdsOf(inv.metamodel, parsed.objects, 'Stmt');

describe('controlClassOf: the control class the semantics declares', () => {
    it('reads `control Stmt` of tiny2.opsem', () => {
        expect(controlClassOf(tiny2('tiny2.opsem'))).toBe('Stmt');
    });
    it('is null without a semantics, or without a control declaration', () => {
        expect(controlClassOf('')).toBeNull();
        expect(controlClassOf('-- nothing but a comment\n')).toBeNull();
    });
});

describe('statementIdsOf: the objects whose class is the control class or a subclass of it', () => {
    it('holds the while, the if, both assignments and the blocks, never a declaration or the program', () => {
        expect(parsed.objects.length).toBeGreaterThan(0);
        expect(STATEMENTS.has(idOf('While'))).toBe(true);
        expect(STATEMENTS.has(idOf('If'))).toBe(true);
        expect(STATEMENTS.has(idOf('Assign', 0))).toBe(true);
        expect(STATEMENTS.has(idOf('Assign', 1))).toBe(true);
        expect(STATEMENTS.has(idOf('Decl'))).toBe(false);
        expect(STATEMENTS.has(idOf('Program'))).toBe(false);
    });
    it('is empty for a control class the metamodel does not have', () => {
        expect(statementIdsOf(inv.metamodel, parsed.objects, 'Nope').size).toBe(0);
    });
});

describe('statementAtLine: the statement whose span starts on the line', () => {
    it('line 7 is the if, line 5 the while (the outermost of those starting there)', () => {
        expect(statementAtLine(TEXT, parsed.spans, 7, STATEMENTS)).toBe(idOf('If'));
        expect(statementAtLine(TEXT, parsed.spans, 5, STATEMENTS)).toBe(idOf('While'));
    });
    it('line 8 is the then block, the first statement starting there, not the assignment inside it', () => {
        const id = statementAtLine(TEXT, parsed.spans, 8, STATEMENTS);
        expect(parsed.objects.find(o => o.id === id)?.cls).toBe('Block');
        expect(id).not.toBe(idOf('Assign', 0));
    });
    it('a declaration line, the program line and a line past the end name no statement', () => {
        expect(statementAtLine(TEXT, parsed.spans, 2, STATEMENTS)).toBeNull();
        expect(statementAtLine(TEXT, parsed.spans, 1, STATEMENTS)).toBeNull();
        expect(statementAtLine(TEXT, parsed.spans, 99, STATEMENTS)).toBeNull();
    });
    it('two statements starting at the same offset: the outermost (mutant: the innermost on a tie)', () => {
        const text = 'x\nabcdef\n';
        const spans = [{ id: 'inner', start: 2, end: 4 }, { id: 'outer', start: 2, end: 8 }] as unknown as Parameters<typeof statementAtLine>[1];
        expect(statementAtLine(text, spans, 2, new Set(['inner', 'outer']))).toBe('outer');
    });
    it('lineOfOffset counts from 1', () => {
        expect(lineOfOffset(TEXT, 0)).toBe(1);
        expect(lineOfOffset(TEXT, TEXT.indexOf('if'))).toBe(7);
    });
});

describe('statementLabel: as the At chip names it, the class lower case and its index in text order', () => {
    it('if #1, while #1, assign #2', () => {
        const classOf = new Map(parsed.objects.map(o => [o.id, o.cls]));
        expect(statementLabel(idOf('If'), parsed.spans, STATEMENTS, classOf)).toBe('if #1');
        expect(statementLabel(idOf('While'), parsed.spans, STATEMENTS, classOf)).toBe('while #1');
        expect(statementLabel(idOf('Assign', 1), parsed.spans, STATEMENTS, classOf)).toBe('assign #2');
    });
    it('the id itself for an object that is not a statement', () => {
        const classOf = new Map(parsed.objects.map(o => [o.id, o.cls]));
        expect(statementLabel(idOf('Decl'), parsed.spans, STATEMENTS, classOf)).toBe(idOf('Decl'));
    });
});

describe('line breakpoints in the watch list', () => {
    const INV: WatchRecord = { name: 'positive', kind: 'invariant', text: 'a > 0' };
    const COND: WatchRecord = { name: 'cond', kind: 'breakpoint', text: 'at("X") and b == 0' };

    it('lineBreakpointId reads `at("<id>")` of a breakpoint only', () => {
        expect(lineBreakpointId({ name: 'n', kind: 'breakpoint', text: 'at("Pointer_1")' })).toBe('Pointer_1');
        expect(lineBreakpointId({ name: 'n', kind: 'breakpoint', text: ' at( "Pointer_1" ) ' })).toBe('Pointer_1');
        expect(lineBreakpointId({ name: 'n', kind: 'invariant', text: 'at("Pointer_1")' })).toBeNull();
        expect(lineBreakpointId(COND)).toBeNull();
    });

    it('toggle on adds a breakpoint after the others, named by the label, the others kept', () => {
        const next = toggleLineBreakpoint([INV, COND], 'Pointer_1', 'if #1');
        expect(next).toEqual([INV, COND, { name: 'break if #1', kind: 'breakpoint', text: 'at("Pointer_1")' }]);
    });

    it('a name taken gets a number', () => {
        const taken: WatchRecord = { name: 'break if #1', kind: 'invariant', text: 'true' };
        const next = toggleLineBreakpoint([taken], 'Pointer_1', 'if #1');
        expect(next[1].name).toBe('break if #1 (2)');
    });

    it('toggle off removes every line breakpoint on that statement, nothing else', () => {
        const on = toggleLineBreakpoint([INV, COND], 'Pointer_1', 'if #1');
        expect(toggleLineBreakpoint(on, 'Pointer_1', 'if #1')).toEqual([INV, COND]);
        const renamed: WatchRecord = { name: 'mine', kind: 'breakpoint', text: 'at("Pointer_1")' };
        expect(toggleLineBreakpoint([renamed, INV], 'Pointer_1', 'if #1')).toEqual([INV]);
    });
    it('toggle off removes both of two line breakpoints on the statement, whatever their names (mutant: only the first)', () => {
        const a: WatchRecord = { name: 'mine', kind: 'breakpoint', text: 'at("Pointer_1")' };
        const b: WatchRecord = { name: 'break if #1', kind: 'breakpoint', text: 'at("Pointer_1")' };
        expect(toggleLineBreakpoint([a, INV, b], 'Pointer_1', 'if #1')).toEqual([INV]);
    });

    it('breakpointLines: the line of each line breakpoint whose statement a span carries', () => {
        const ifId = idOf('If');
        const watches = toggleLineBreakpoint(toggleLineBreakpoint([INV], ifId, 'if #1'), 'gone', 'x');
        expect(breakpointLines(TEXT, parsed.spans, watches)).toEqual([{ id: ifId, line: 7 }]);
    });
});
