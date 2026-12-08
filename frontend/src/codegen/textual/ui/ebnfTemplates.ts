/**
 * The templates of «New EBNF» (R-TXT-90, P-2026-12-08-2230): an expression grammar and Tiny form 2, kept as files next to
 * the opsem fixtures and read as raw text by the bundler, so the template and the fixture the tests read are one file.
 */

import EXPR from '../../../model/opsem/__tests__/fixtures/expr/expr.ebnf?raw';
import TINY2 from '../../../model/opsem/__tests__/fixtures/tiny2/tiny2.ebnf?raw';

export interface EbnfTemplate {
    readonly id: string;
    readonly label: string;
    readonly text: string;
}

export const EBNF_TEMPLATES: readonly EbnfTemplate[] = [
    { id: 'expr', label: 'Expression grammar', text: EXPR },
    { id: 'tiny2', label: 'Tiny (form 2)', text: TINY2 },
];
