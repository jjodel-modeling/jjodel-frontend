/**
 * P-2026-12-18-0816 (R-OPS-75), point 4: where the simulation shows a position (At chip and its title, inspector and
 * counterexample values, the run's step labels, the Text tab's current line), the position after a part reads as its
 * construct and the slot, `for #1 · after body`, and stands for the construct's line. Pascal-0's For, from the fixture.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../../codegen/textual/style';
import { parseText } from '../../../../codegen/textual/parser';
import { olNucleus } from '../../../../model/objectLayer/olNucleus';
import { compileOpsem } from '../../../../model/opsem/opsemCompile';
import type { SimState } from '../../../../model/simulation/netTypes';
import { olAtChips, olAtTitle, olCandidateLabel, olPositionLabel, olStatementOptions, olTextMarks, olValueText } from '../simOlRuns';
import type { OlRunText } from '../simOlRuns';

const DIR = join(__dirname, '../../../../model/opsem/__tests__/fixtures/pascal0');
const inv = inverseEbnf(readFileSync(join(DIR, 'pascal0.ebnf'), 'utf8'));
const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
const SEMANTICS = readFileSync(join(DIR, 'pascal0.frag.opsem'), 'utf8');
const TEXT = 'program t; var i: 0..3; j: 0..3; x: 0..9; begin x := 0; for i := 1 to 3 do for j := i to 3 do x := x + 1 end.';

function runText(): { text: OlRunText; states: SimState[]; ops: string[] } {
    const objects = parseText(TEXT, grammar).objects;
    const c = compileOpsem(SEMANTICS, inv.metamodel, objects);
    if (!c.ok || !c.program || !c.trace) throw new Error(JSON.stringify(c.diagnostics));
    const nr = olNucleus(c.program, { choose: () => 0, compiledExpressions: true });
    if (!nr.ok) throw new Error('nucleus');
    const n = nr.nucleus;
    const text: OlRunText = { nucleus: n, trace: c.trace, classOf: new Map(objects.map(o => [o.id, o.cls])), initial: [] };
    const states: SimState[] = [n.initial];
    const ops: string[] = [];
    let cfg = { state: n.initial, event: null as string | null };
    for (let k = 0; k < 500; k++) {
        const cs = n.candidates(cfg, n.guards).candidates;
        if (cs.length === 0) break;
        const t = cs[0].transition;
        ops.push(t);
        const out = n.step(cfg, t, n.guards, n.actions);
        if (out.kind !== 'fired') throw new Error(out.kind);
        cfg = { state: out.next.state, event: null };
        states.push(cfg.state);
    }
    return { text, states, ops };
}

describe('the position after a part in the simulation (P-2026-12-18-0816)', () => {
    const { text, states, ops } = runText();
    const fors = [...text.classOf].filter(([, cls]) => cls === 'For').map(([id]) => id);
    const connectors = [...text.trace.connectors!];
    const pcOf = (s: SimState): string => String(s.attrs.get(text.trace.object.name)!.get('pc'));

    it('reads as the construct and the slot, one per For, never as its literal or the core form', () => {
        expect(connectors.map(([lit]) => olPositionLabel(text, lit))).toEqual(['for #1 · after body', 'for #2 · after body']);
        expect(connectors.map(([, a]) => a.id)).toEqual(fors);
        // The construct's own position keeps its label.
        const own = [...text.trace.positions].find(([, id]) => id === fors[0])![0];
        expect(olPositionLabel(text, own)).toBe('for #1');
    });

    it('the At chip, its title, the inspector, the step labels and the Text tab, on a state resting after a body', () => {
        const k = states.findIndex(s => text.trace.connectors!.has(pcOf(s)));
        expect(k).toBeGreaterThan(0);
        const s = states[k];
        const lit = pcOf(s);
        const owner = text.trace.connectors!.get(lit)!.id;
        expect(olAtChips(text, s)).toEqual([{ place: owner, name: 'for #2 · after body', tokens: 1, text: 'for #2 · after body' }]);
        expect(olAtTitle(text, s)).toBe(`At for #2 · after body (${lit})`);
        expect(olValueText(text, text.trace.object.name, 'pc', lit)).toBe('for #2 · after body');
        // The Text tab marks the line of the For.
        expect(olTextMarks(text, s, states[k - 1]).current).toBe(owner);
        // The step out of it is named by the For, as every rule of the For is.
        expect(olCandidateLabel(text, ops[k])).toMatch(/^for #2: rule \d+$/);
    });

    it('a reach query offers the statements only: no position after a part among its choices', () => {
        const options = olStatementOptions(text);
        expect(options.map(o => o.label)).not.toContain('for #1 · after body');
        expect(options.filter(o => o.label.startsWith('for'))).toEqual([{ id: fors[0], label: 'for #1' }, { id: fors[1], label: 'for #2' }]);
    });

    it('no label of the run shows the core form after:f(x)', () => {
        const labels = [
            ...states.flatMap(s => [olAtTitle(text, s) ?? '', ...olAtChips(text, s).map(c => `${c.name} ${c.text}`)]),
            ...ops.map(t => olCandidateLabel(text, t)),
        ];
        for (const l of labels) expect(l).not.toMatch(/after:/);
    });
});
