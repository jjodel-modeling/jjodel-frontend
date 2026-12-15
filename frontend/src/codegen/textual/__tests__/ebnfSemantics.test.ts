/**
 * R-TXT-126 (P-2026-12-15-1355): the Apply plan carries the delta's feature renames into the JjSem text (ebnfSemantics.ts).
 * The whole plan as `planEbnf` runs it: the inverse of the applied and the edited text, the rename anchors, the delta, then
 * the JjSem rewrite against the metamodel before the edit.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../ebnfInverse';
import { renameAnchors } from '../ebnfAnchors';
import { ebnfDelta } from '../ebnfDelta';
import { opsemRenamesOf, semanticsPlan } from '../ebnfSemantics';
import { parseOpsem } from '../../../model/opsem/opsemParse';
import { checkOpsem } from '../../../model/opsem/opsemCheck';

const FIX = join(__dirname, '../../../model/opsem/__tests__/fixtures');
const file = (dir: string, name: string): string => readFileSync(join(FIX, dir, name), 'utf8');
const TINY2 = file('tiny2', 'tiny2.ebnf');
const SEM = file('tiny2', 'tiny2.opsem');

const plan = (base: string, text: string, sem: string) => {
    const before = inverseEbnf(base);
    const after = inverseEbnf(text);
    const anchors = renameAnchors({ text: base, occurrences: before.occurrences }, { text, occurrences: after.occurrences });
    const delta = ebnfDelta(before.metamodel, after.metamodel, anchors);
    return { delta, after, sem: semanticsPlan(sem, before.metamodel, delta) };
};

/** tiny2 with Block.stmts defaulted: `{Stmt_}` names `stmts` (R-TXT-123). */
const BASE = TINY2.replace('{stmts+=Stmt_}', '{Stmt_}');
/** The defaulted feature written out under a new name, and While.cond renamed. */
const EDITED = BASE.replace('{Stmt_}', '{statements+=Stmt_}').replace(/^(While .*)cond=/m, '$1test=');

describe('semanticsPlan', () => {
    it('a defaulted and an explicit feature renamed: both carried into tiny2.opsem, If.cond left (kills: the rename filter)', () => {
        const { delta, after, sem } = plan(BASE, EDITED, SEM);
        expect(opsemRenamesOf(delta)).toEqual(expect.arrayContaining([
            { owner: 'Block', from: 'stmts', to: 'statements' },
            { owner: 'While', from: 'cond', to: 'test' },
        ]));
        expect(sem).not.toBeNull();
        expect(sem!.text).toBe(SEM.replace('k.stmts', 'k.statements').replace(/w\.cond/g, 'w.test'));
        expect(sem!.rewrites.map(w => w.line)).toEqual([16, 18, 19]);
        expect(sem!.skipped).toEqual([]);
        // The rewritten text checks clean against the metamodel the edited text describes.
        const p = parseOpsem(sem!.text);
        expect([...p.errors, ...checkOpsem(p.spec, after.metamodel)].filter(d => d.severity === 'error')).toEqual([]);
    }, 60_000);

    it('no feature renamed, or no JjSem text: null, the text is left alone', () => {
        expect(plan(TINY2, TINY2, SEM).sem).toBeNull();
        expect(plan(BASE, EDITED, '').sem).toBeNull();
    }, 60_000);
});
