/**
 * The Tiny fixture of P-2026-12-05-0215: the grammar imported with «Import from EBNF» (`inverseEbnf`), the concrete
 * grammar built as `forwardEbnf` builds it (`ebnfInverse.ts`), and a program parsed into `TextObject`s by `parseText`.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inverseEbnf, namedIds } from '../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../codegen/textual/style';
import { parseText } from '../../../codegen/textual/parser';
import type { TextMetamodel, TextObject } from '../../../codegen/textual/metamodel';

export const TINY_DIR = join(__dirname, 'fixtures', 'tiny');
export const tinyFile = (name: string): string => readFileSync(join(TINY_DIR, name), 'utf8');

export interface TinyLanguage {
    readonly mm: TextMetamodel;
    readonly parse: (program: string) => readonly TextObject[];
}

let cached: TinyLanguage | undefined;

export function tiny(): TinyLanguage {
    if (cached) return cached;
    const inv = inverseEbnf(tinyFile('tiny.ebnf'));
    if (inv.issues.length > 0) throw new Error(`tiny.ebnf: ${JSON.stringify(inv.issues)}`);
    const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
    const g = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
    const parse = (program: string): readonly TextObject[] => {
        const r = parseText(program, g);
        if (r.errors.length > 0) throw new Error(`tiny program: ${JSON.stringify(r.errors)}`);
        return r.objects;
    };
    cached = { mm: inv.metamodel, parse };
    return cached;
}
