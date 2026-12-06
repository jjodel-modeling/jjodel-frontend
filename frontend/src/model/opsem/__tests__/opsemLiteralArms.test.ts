/**
 * P-2026-12-06-1940: a `case` arm may be a quoted literal (`case op of "+": ... ; "-": ...`), matched against a string
 * subject (an operator attribute) at compile time. Additive: a text without `"` parses as before.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseOpsem } from '../opsemParse';
import type { OpsemDecl, OpsemExpr } from '../opsemTypes';

const caseOf = (d: OpsemDecl | undefined): Extract<OpsemExpr, { k: 'case' }> => {
    const body = (d as { body?: OpsemExpr } | undefined)?.body;
    if (body?.k !== 'case') throw new Error('not a case');
    return body;
};

describe('JjSem literal case arms', () => {
    it('reads quoted literal arms, with no class', () => {
        const r = parseOpsem('eval B = case op of "+": 1 ; "==": 2 ; else: 3\n');
        expect(r.errors).toEqual([]);
        const c = caseOf(r.spec.decls[0]);
        expect(c.arms.map(a => [a.cls, a.lit])).toEqual([['', '+'], ['', '==']]);
        expect(c.otherwise).toBeDefined();
    });

    it('mixes class and literal arms', () => {
        const r = parseOpsem('attr f(Stmt s) = case s.owner of Program: done ; "x": done\n');
        expect(r.errors).toEqual([]);
        expect(caseOf(r.spec.decls[0]).arms.map(a => a.lit ?? a.cls)).toEqual(['Program', 'x']);
    });

    it('parses form 1 tiny.opsem as before: no literal arm, no error', () => {
        const r = parseOpsem(readFileSync(join(__dirname, 'fixtures', 'tiny', 'tiny.opsem'), 'utf8'));
        expect(r.errors).toEqual([]);
        const arms = r.spec.decls.flatMap(d => { const b = (d as { body?: OpsemExpr }).body; return b?.k === 'case' ? b.arms : []; });
        expect(arms.length).toBeGreaterThan(0);
        expect(arms.every(a => a.lit === undefined && a.cls !== '')).toBe(true);
    });
});
