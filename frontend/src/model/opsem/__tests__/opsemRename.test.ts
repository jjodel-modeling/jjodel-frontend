/**
 * R-TXT-126 (P-2026-12-15-1355): a renamed feature carries its JjSem references with it (opsemRename.ts). On the tiny2 and
 * tiny3 fixtures: a reference rewritten only when it resolves to the renamed feature, by its declaring class; the
 * rewritten text checks clean against the renamed metamodel and compiles gcd2 as the original does.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../codegen/textual/concreteGrammar';
import { namedIds } from '../../../codegen/textual/ebnfInverse';
import { styleOf } from '../../../codegen/textual/style';
import { parseText } from '../../../codegen/textual/parser';
import type { TextMetamodel } from '../../../codegen/textual/metamodel';
import { checkOpsem } from '../opsemCheck';
import { compileOpsem } from '../opsemCompile';
import { parseOpsem } from '../opsemParse';
import { renameOpsemFeatures } from '../opsemRename';
import type { OpsemFeatureRename } from '../opsemRename';

const FIX = join(__dirname, 'fixtures');
const file = (dir: string, name: string): string => readFileSync(join(FIX, dir, name), 'utf8');
const TINY2 = file('tiny2', 'tiny2.ebnf');
const TINY3 = file('tiny3', 'tiny3.ebnf');
const inverses = new Map<string, ReturnType<typeof inverseEbnf>>();
const inv = (text: string): ReturnType<typeof inverseEbnf> => {
    let r = inverses.get(text);
    if (!r) inverses.set(text, (r = inverseEbnf(text)));
    return r;
};
const mmOf = (text: string): TextMetamodel => inv(text).metamodel;
const errorsOf = (sem: string, mm: TextMetamodel): string[] => {
    const p = parseOpsem(sem);
    return [...p.errors, ...checkOpsem(p.spec, mm)].filter(d => d.severity === 'error').map(d => `${d.line}:${d.col} ${d.message}`);
};

const WHILE_COND: OpsemFeatureRename = { owner: 'While', from: 'cond', to: 'test' };
const BLOCK_STMTS: OpsemFeatureRename = { owner: 'Block', from: 'stmts', to: 'statements' };
/** tiny2.ebnf with While.cond renamed to `test` and Block.stmts to `statements`. */
const TINY2_RENAMED = TINY2.replace(/^(While .*)cond=/m, '$1test=').replace('{stmts+=Stmt_}', '{statements+=Stmt_}');

describe('renameOpsemFeatures', () => {
    it('While.cond: the two `w.cond` are rewritten, the `i.cond` of If are not (kills: matching by name alone)', () => {
        const sem = file('tiny2', 'tiny2.opsem');
        const r = renameOpsemFeatures(sem, mmOf(TINY2), [WHILE_COND]);
        expect(r.text).toBe(sem.replace(/w\.cond/g, 'w.test'));
        expect(r.text).toMatch(/i\.cond/);
        expect(r.rewrites.map(w => [w.line, w.after])).toEqual([
            [18, 'rule While w:  pc = w &  eval(w.test)  -> pc := w.body'],
            [19, 'rule While w:  pc = w & !eval(w.test)  -> pc := next(w)'],
        ]);
        expect(r.skipped).toEqual([]);
    }, 60_000);

    it.each([['tiny2.opsem'], ['tiny2.frag.opsem'], ['tiny2.owner.opsem']])('Block.stmts in %s: expressions, fragment slots and the owner slot', name => {
        const sem = file('tiny2', name);
        const r = renameOpsemFeatures(sem, mmOf(TINY2), [BLOCK_STMTS]);
        expect(r.text).toBe(sem.replace(/k\.stmts/g, 'k.statements').replace('Block k . stmts s', 'Block k . statements s'));
        expect(r.rewrites.length).toBeGreaterThan(0);
    }, 60_000);

    it('the rewritten texts check clean against the renamed metamodel, as the originals against theirs', () => {
        for (const name of ['tiny2.opsem', 'tiny2.frag.opsem', 'tiny2.owner.opsem']) {
            const sem = file('tiny2', name);
            const before = errorsOf(sem, mmOf(TINY2));
            const r = renameOpsemFeatures(sem, mmOf(TINY2), [WHILE_COND, BLOCK_STMTS]);
            expect(errorsOf(r.text, mmOf(TINY2_RENAMED))).toEqual(before);
            // The checker reads no fragment (opsemTypes.ts): there the slots are pinned by the text test above.
            if (!name.includes('frag')) expect(errorsOf(sem, mmOf(TINY2_RENAMED)).length).toBeGreaterThan(before.length);
        }
    }, 60_000);

    it('IntLit.value: the bare `value` of its eval and `v.init.value` are rewritten; Assign.value and the state [value] are not', () => {
        const sem = file('tiny2', 'tiny2.opsem');
        const r = renameOpsemFeatures(sem, mmOf(TINY2), [{ owner: 'IntLit', from: 'value', to: 'val' }]);
        expect(r.rewrites.map(w => w.after)).toEqual([
            'state Decl v .[value] : domain(v.type) init v.init.val',
            'eval VarRef = var.[value]               eval IntLit = val',
        ]);
        expect(r.text).toMatch(/eval\(a\.value\)/);
        expect(r.text).toMatch(/a\.target\.\[value\]/);
    }, 60_000);

    it('a reference whose class reaches the renamed feature and a same-named one not renamed is left and listed', () => {
        const sem = 'control Stmt\nstart Program p = p.body\nattr probe(Stmt s) = s.cond\n';
        const r = renameOpsemFeatures(sem, mmOf(TINY2), [WHILE_COND]);
        expect(r.text).toBe(sem);
        expect(r.skipped.map(s => [s.line, s.name, [...s.owners].sort()])).toEqual([[3, 'cond', ['If', 'While']]]);
    }, 60_000);

    it('both renamed to one name, the shared reference is rewritten', () => {
        const sem = 'attr probe(Stmt s) = s.cond\n';
        const r = renameOpsemFeatures(sem, mmOf(TINY2), [WHILE_COND, { owner: 'If', from: 'cond', to: 'test' }]);
        expect(r.text).toBe('attr probe(Stmt s) = s.test\n');
    }, 60_000);

    it('tiny3: While.cond and Block.stmts, the text checks clean against the renamed metamodel', () => {
        const renamed = TINY3.replace(/^(While .*)cond=/m, '$1test=').replace('{stmts+=Stmt_}', '{statements+=Stmt_}');
        for (const name of ['tiny3.opsem', 'tiny3.frag.opsem']) {
            const sem = file('tiny3', name);
            const r = renameOpsemFeatures(sem, mmOf(TINY3), [WHILE_COND, BLOCK_STMTS]);
            expect(r.rewrites.length).toBeGreaterThan(0);
            expect(errorsOf(r.text, mmOf(renamed))).toEqual(errorsOf(sem, mmOf(TINY3)));
        }
    }, 60_000);

    it('gcd2 compiles under the rewritten tiny2.opsem and the renamed metamodel as under the originals', () => {
        const compile = (ebnf: string, sem: string) => {
            const i = inv(ebnf);
            const resolved = resolveAnnotations(i.record, namedIds(i.metamodel), i.metamodel);
            const grammar = deriveConcreteGrammar(deriveBaseGrammar(i.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
            const parsed = parseText(file('tiny2', 'gcd2.tiny'), grammar);
            expect(parsed.errors).toEqual([]);
            return compileOpsem(sem, i.metamodel, parsed.objects);
        };
        const sem = file('tiny2', 'tiny2.opsem');
        const original = compile(TINY2, sem);
        const rewritten = compile(TINY2_RENAMED, renameOpsemFeatures(sem, mmOf(TINY2), [WHILE_COND, BLOCK_STMTS]).text);
        expect(original.ok).toBe(true);
        expect(rewritten.ok).toBe(true);
        expect(rewritten.diagnostics).toEqual(original.diagnostics);
        expect(JSON.stringify(rewritten.program)).toBe(JSON.stringify(original.program));
    }, 120_000);

    it('no rename, or an empty text, is the text unchanged', () => {
        expect(renameOpsemFeatures('control Stmt\n', mmOf(TINY2), []).text).toBe('control Stmt\n');
        expect(renameOpsemFeatures('', mmOf(TINY2), [WHILE_COND]).rewrites).toEqual([]);
    }, 60_000);
});

describe('renameOpsemFeatures: a fallback x.f ?? T (P-2026-12-16-2202)', () => {
    it('If.else and If.then: the slot of the choice and a slot in its fallback are both rewritten', () => {
        const P0 = file('pascal0', 'pascal0.ebnf');
        const sem = file('pascal0', 'pascal0.frag.opsem').replace('false -> i.else ?? final', 'false -> i.else ?? i.then ?? final');
        const r = renameOpsemFeatures(sem, mmOf(P0), [{ owner: 'If', from: 'else', to: 'otherwise' }, { owner: 'If', from: 'then', to: 'yes' }]);
        expect(r.text).toContain('false -> i.otherwise ?? i.yes ?? final');
        expect(r.text).toContain('final(i.otherwise) -> final');
        expect(r.text).toContain('true  -> i.yes');
        expect(r.skipped).toEqual([]);
    }, 60_000);
});

