/**
 * «Import from EBNF», lane d (P-2026-12-04-1145; R-TXT-60, R-TXT-63 Q3, R-TXT-67): the JjScript M2 script that builds
 * the inverse's metamodel (ebnfInverse.ts `inverseEbnf`) in an empty metamodel, and the inverse's record keyed by the
 * ids the script's elements got. docs/discovery/discovery_2026-12-04_ebnf_import_command.md §2 holds the line forms.
 *
 * Pure: no store, no UI. The command that runs the script is ui/openTextualTab.tsx `importEbnf`.
 */

import { tokenize } from '../../jjscript/parser/lexer';
import { JJSCRIPT_PRIMITIVE_TYPE_NAMES } from '../../jjscript/types';
import type { ElementIds, SyntaxAnnotations } from './annotations';
import type { TextMetamodel } from './metamodel';

/** A name the script cannot spell, found before anything runs. */
export interface ScriptIssue {
    /** The element, `C`, `C.f`, `E` or `E.L`. */
    readonly element: string;
    readonly message: string;
}

export interface MetamodelScript {
    /** One JjScript command per line, in the order they run. */
    readonly lines: readonly string[];
    readonly issues: readonly ScriptIssue[];
}

/**
 * The names a `type` clause reads as a primitive, lowercase: the parser's aliases (`jjscript/types.ts` `TYPE_ALIASES`)
 * and the executor's attribute table (`jjscript/executor/commands/create.ts` `PRIMITIVE_ATTRIBUTE_TYPES`, not importable
 * here: that file reaches the store). A class or an enumeration so named cannot be a feature's type in the script.
 */
const PRIMITIVE_SPELLINGS: ReadonlySet<string> = new Set([
    ...JJSCRIPT_PRIMITIVE_TYPE_NAMES,
    'estring', 'str', 'echar', 'char', 'eint', 'int', 'integer', 'eshort', 'short', 'elong', 'long', 'ebyte', 'byte',
    'eboolean', 'boolean', 'bool', 'edate', 'date', 'edouble', 'double', 'efloat', 'float', 'evoid', 'void',
    'expression', 'action',
]);

/** The one token kind `name` lexes as, or null when it is not one token spelled as written. */
function tokenKind(name: string): string | null {
    try {
        const tokens = tokenize(name).filter(t => t.type !== 'EOF' && t.type !== 'NEWLINE');
        return tokens.length === 1 && tokens[0].value === name ? tokens[0].type : null;
    } catch {
        return null;
    }
}

/**
 * Why the script cannot spell `name`, or null. A classifier's name is addressed by later lines (`in`, `type`,
 * `extends`): it must lex as an identifier and not be read as a primitive. A feature's or a literal's name is only
 * declared: a keyword is accepted there (parser.ts `expectIdentifierOrQualified`), a command word or a boolean is not.
 */
export function unscriptableName(name: string, role: 'classifier' | 'member'): string | null {
    const kind = tokenKind(name);
    if (role === 'classifier') {
        if (kind !== 'IDENTIFIER') return `the name ${name} is a JjScript word or not an identifier, so a script line cannot address it`;
        if (PRIMITIVE_SPELLINGS.has(name.toLowerCase())) return `the name ${name} is read as a primitive type by JjScript`;
        return null;
    }
    return kind === 'IDENTIFIER' || kind === 'KEYWORD' ? null : `the name ${name} is a JjScript command word or not an identifier`;
}

/** `[l..u]`, the upper `*` when unbounded. */
const multiplicity = (lower: number, upper: number): string => `[${lower}..${upper < 0 ? '*' : upper}]`;

/** The declared bounds of a feature, the missing ones as the inverse omits them (`ebnfInverse.ts` `boundsFields`). */
const bounds = (f: { readonly lower?: number; readonly upper?: number; readonly many?: boolean }): string =>
    multiplicity(f.lower ?? 0, f.upper ?? (f.many ? -1 : 1));

/**
 * The script of `mm`: the enumerations and their literals, the classes in the metamodel's order (abstract, with their
 * supertypes on the line when every one of them is already made, else as `C extends S` lines after every class, in
 * declaration order), then each class's attributes and references with their bounds. With an issue no line is given.
 */
export function metamodelScript(mm: TextMetamodel): MetamodelScript {
    const issues: ScriptIssue[] = [];
    const check = (element: string, name: string, role: 'classifier' | 'member'): void => {
        const why = unscriptableName(name, role);
        if (why) issues.push({ element, message: why });
    };
    for (const e of mm.enumerations) {
        check(e.name, e.name, 'classifier');
        for (const l of e.literals) check(`${e.name}.${l}`, l, 'member');
    }
    for (const c of mm.classes) {
        check(c.name, c.name, 'classifier');
        for (const f of [...(c.attributes ?? []), ...(c.references ?? [])]) check(`${c.name}.${f.name}`, f.name, 'member');
    }
    if (issues.length) return { lines: [], issues };

    const lines: string[] = [];
    for (const e of mm.enumerations) {
        lines.push(`create enum ${e.name}`);
        for (const l of e.literals) lines.push(`create literal ${l} in ${e.name}`);
    }
    const made = new Set<string>();
    const deferred: string[] = [];
    for (const c of mm.classes) {
        const supers = c.supers ?? [];
        const inline = supers.every(s => made.has(s));
        const head = `create ${c.isAbstract ? 'abstract class' : 'class'} ${c.name}`;
        lines.push(inline && supers.length ? `${head} ${supers.map(s => `extends ${s}`).join(' ')}` : head);
        if (!inline) for (const s of supers) deferred.push(`${c.name} extends ${s}`);
        made.add(c.name);
    }
    lines.push(...deferred);
    for (const c of mm.classes) {
        for (const a of c.attributes ?? []) lines.push(`create attribute ${a.name} in ${c.name} type ${a.type} ${bounds(a)}`);
        for (const r of c.references ?? []) lines.push(`create ${r.containment ? 'containment' : 'reference'} ${r.name} in ${c.name} type ${r.type} ${bounds(r)}`);
    }
    return { lines, issues };
}

/**
 * The inverse's record, keyed by names (`C`, `Owner.f`, `E`), keyed by the ids of `ids` instead: classes, features and
 * their `groupBy`, enumerations, a list of roots. A name no id carries is kept as it is, and resolution reports it.
 */
export function recordWithIds(record: SyntaxAnnotations, ids: ElementIds): SyntaxAnnotations {
    const invert = (m: Readonly<Record<string, string>>): Map<string, string> => new Map(Object.entries(m).map(([id, name]) => [name, id]));
    const classes = invert(ids.classes);
    const enums = invert(ids.enums);
    const features = new Map(Object.entries(ids.features).map(([id, f]) => [`${f.owner}.${f.name}`, id]));
    const cls = (n: string): string => classes.get(n) ?? n;
    const feat = (n: string): string => features.get(n) ?? n;
    const out: { -readonly [K in keyof SyntaxAnnotations]: SyntaxAnnotations[K] } = { ...record };
    if (record.classes) out.classes = Object.fromEntries(Object.entries(record.classes).map(([k, v]) => [cls(k), v]));
    if (record.features) out.features = Object.fromEntries(Object.entries(record.features).map(([k, v]) => [feat(k), v.groupBy ? { ...v, groupBy: feat(v.groupBy) } : v]));
    if (record.enums) out.enums = Object.fromEntries(Object.entries(record.enums).map(([k, v]) => [enums.get(k) ?? k, v]));
    if (Array.isArray(record.roots)) out.roots = record.roots.map(cls);
    return out;
}

/** What the command reports: the run, and the EBNF the metamodel prints afterwards. */
export interface EbnfImportResult {
    /** False when nothing ran: `message` says why. */
    readonly ran: boolean;
    readonly message: string;
    readonly lines: number;
    readonly applied: number;
    readonly failed: number;
    /** Wall-clock milliseconds of the whole command, the undo group included. */
    readonly ms: number;
    /** The EBNF the Text tab derives from the built metamodel and its stored record; null when it cannot be derived. */
    readonly ebnf: string | null;
    /** Where `ebnf` first differs from the input up to runs of spaces; null when equal. */
    readonly difference: { line: number; column: number } | null;
}

/** The first place two texts differ once runs of white space are one space, as line and column of `a`; null when equal. */
export function firstDifference(a: string, b: string): { line: number; column: number } | null {
    const norm = (s: string): { text: string; at: number[] } => {
        let text = '';
        const at: number[] = [];
        let space = false;
        for (let i = 0; i < s.length; i++) {
            if (/\s/.test(s[i])) { space = text.length > 0; continue; }
            if (space) { text += ' '; at.push(i); space = false; }
            text += s[i];
            at.push(i);
        }
        return { text, at };
    };
    const x = norm(a);
    const y = norm(b);
    if (x.text === y.text) return null;
    let i = 0;
    while (i < x.text.length && i < y.text.length && x.text[i] === y.text[i]) i++;
    const offset = i < x.at.length ? x.at[i] : a.length;
    const before = a.slice(0, offset);
    const line = before.split('\n').length;
    return { line, column: offset - before.lastIndexOf('\n') };
}
