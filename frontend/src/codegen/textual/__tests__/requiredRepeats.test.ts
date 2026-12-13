/**
 * R-TXT-118 slice 2 (P-2026-12-13-0458): in the EBNF dialect one or more is written `f+=X {f+=X}`, with a separator
 * `f+=X {"," f+=X}`, and the import reads it as one feature of bounds 1..*. A repetition whose value differs, or a repeat
 * that is not adjacent, stays two features. Reading only: the printer is unchanged in this slice.
 */

import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../ebnfInverse';

const featuresOf = (inv: ReturnType<typeof inverseEbnf>, cls: string) => {
    const c = inv.metamodel.classes.find(x => x.name === cls)!;
    return [...(c.attributes ?? []), ...(c.references ?? [])];
};

/** `name[lower..upper]` of each feature of `cls` named `feat`, the upper -1 as `*`. */
const boundsOf = (text: string, cls: string, feat: string): string[] =>
    featuresOf(inverseEbnf(text), cls).filter(f => f.name === feat).map(f => {
        const many = !!(f as { many?: boolean }).many;
        const upper = f.upper ?? (many ? -1 : 1);
        return `${f.type}[${f.lower ?? 0}..${upper === -1 ? '*' : upper}]`;
    });

describe('R-TXT-118 slice 2: what is not fused', () => {
    it('a repetition whose value differs, `f+=X {f+=Y}`, stays two features', () => {
        const text = 'Model ::= {A} ;\nA ::= "a" "{" ps+=P {ps+=Q} "}" ;\nP ::= "p" ;\nQ ::= "q" ;\n';
        expect(boundsOf(text, 'A', 'ps')).toEqual(['P[1..1]', 'Q[0..*]']);
    });

    it('a repeat that is not adjacent, `f+=X "k" {f+=X}`, stays two features', () => {
        const text = 'Model ::= {A} ;\nA ::= "a" "{" ps+=P "k" {ps+=P} "}" ;\nP ::= "p" ;\n';
        expect(boundsOf(text, 'A', 'ps')).toEqual(['P[1..1]', 'P[0..*]']);
    });

    it('a repetition of an attribute with another terminal stays two features', () => {
        const text = 'Model ::= {A} ;\nA ::= "a" "(" vs+=INT {"," vs+=FLOAT} ")" ;\n';
        expect(boundsOf(text, 'A', 'vs')).toEqual(['EInt[1..1]', 'EFloat[0..*]']);
    });
});
