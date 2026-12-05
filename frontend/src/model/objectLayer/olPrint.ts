/**
 * olPrint — a read-only textual dump of an `OlProgram`, for debugging the
 * translator and reading test failures
 * (docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md §9.1).
 *
 * The notation is that of the note's examples. It is not a concrete syntax:
 * nothing parses it back. Pure.
 */

import type { JjelExpression } from '../../jjel/types/ast';
import { olLeafOf } from './olFlatten';
import type { OlAction, OlClass, OlFeature, OlFormula, OlObject, OlOperation, OlProgram, OlType } from './olTypes';

function typeText(t: OlType): string {
    switch (t.kind) {
        case 'boolean': return 'boolean';
        case 'range': return `${t.lo}..${t.hi}`;
        case 'word': return `${t.signed ? 'signed' : 'unsigned'} word[${t.width}]`;
        case 'enum': return `{${t.literals.join(', ')}}`;
    }
}

const args = (xs: readonly JjelExpression[]): string => xs.map(olPrintExpression).join(', ');

/** A JjEL expression as text, close to its source; a residual leaf prints as the source form it stands for. */
export function olPrintExpression(e: JjelExpression): string {
    const l = olLeafOf(e);
    if (l) {
        switch (l.leaf) {
            case 'state': return `${l.object}.[${l.attribute}]`;
            case 'input': return `input.${l.name}`;
            case 'param': return `${l.object}.${l.operation}(${l.name})`;
            case 'object': return l.object ?? 'null';
            case 'objects': return `{${l.objects.join(', ')}}`;
        }
    }
    switch (e.type) {
        case 'Literal': return typeof e.value === 'string' ? `'${e.value}'` : String(e.value);
        case 'Identifier': return e.name;
        case 'Binary': return `(${olPrintExpression(e.left)} ${e.operator} ${olPrintExpression(e.right)})`;
        case 'Unary': return e.operator === 'not' ? `not ${olPrintExpression(e.operand)}` : `-${olPrintExpression(e.operand)}`;
        case 'MemberAccess': return `${olPrintExpression(e.object)}.${e.property}`;
        case 'NullSafeMemberAccess': return `${olPrintExpression(e.object)}?.${e.property}`;
        case 'StateAccess': return `${olPrintExpression(e.object)}.[${e.attribute}]`;
        case 'MethodCall': return `${olPrintExpression(e.object)}.${e.method}(${args(e.args)})`;
        case 'NullSafeMethodCall': return `${olPrintExpression(e.object)}?.${e.method}(${args(e.args)})`;
        case 'FunctionCall': return `${e.name}(${args(e.args)})`;
        case 'IfThenElse': return `(if ${olPrintExpression(e.condition)} then ${olPrintExpression(e.thenBranch)}${e.elseBranch ? ` else ${olPrintExpression(e.elseBranch)}` : ''})`;
        case 'Implies': return `(${olPrintExpression(e.left)} implies ${olPrintExpression(e.right)})`;
        case 'Lambda': return `${e.params.length === 1 ? e.params[0] : `(${e.params.join(', ')})`} => ${olPrintExpression(e.body)}`;
        case 'Exists': return `(exists ${e.variable} in ${olPrintExpression(e.collection)} such that ${olPrintExpression(e.predicate)})`;
        case 'ForAll': return `(forall ${e.variable} in ${olPrintExpression(e.collection)}${e.filter ? ` such that ${olPrintExpression(e.filter)}` : ''}${e.projection ? ` : ${olPrintExpression(e.projection)}` : ''})`;
        case 'ArrayLiteral': return `[${args(e.elements)}]`;
        case 'IndexAccess': return `${olPrintExpression(e.object)}[${olPrintExpression(e.index)}]`;
        case 'NullCoalesce': return `(${olPrintExpression(e.left)} ?? ${olPrintExpression(e.right)})`;
        default: return `<${e.type}>`;
    }
}

function actionText(a: OlAction): string {
    if (a.kind === 'assign') return `${olPrintExpression(a.target)} ${a.op} ${olPrintExpression(a.value)}`;
    return `for ${a.variable} in ${olPrintExpression(a.collection)} : ${a.body.map(actionText).join(', ')}`;
}

function featureText(f: OlFeature): string {
    if (f.kind === 'reference') return `frozen ${f.name} : ${f.target}[${f.lower}..${f.upper < 0 ? '*' : f.upper}]`;
    const init = f.defaultValue ? ` = ${olPrintExpression(f.defaultValue)}` : '';
    return `${f.isFrozen ? 'frozen' : 'state'} ${f.name} : ${typeText(f.type)}${init}`;
}

function operationLines(op: OlOperation): string[] {
    const head = [`op ${op.name}`];
    if (op.params?.length) head.push(`(${op.params.map(p => `${p.name} : ${typeText(p.type)}`).join(', ')})`);
    if (op.replaces) head.push('replaces');
    if (op.triggers?.length) head.push(`on ${op.triggers.join(', ')}`);
    const out = [head.join(' ')];
    if (op.pre) out.push(`  when ${olPrintExpression(op.pre)}`);
    if (op.haltWhen) out.push(`  halt when ${olPrintExpression(op.haltWhen)}`);
    out.push(`  do   ${op.body.length > 0 ? op.body.map(actionText).join(',\n       ') : 'skip'}`);
    return out;
}

function classLines(c: OlClass): string[] {
    const supers = c.supers?.length ? ` extends ${c.supers.join(', ')}` : '';
    const out = [`${c.isAbstract ? 'abstract ' : ''}class ${c.name}${supers} {`];
    for (const f of c.features ?? []) out.push(`  ${featureText(f)};`);
    for (const op of c.operations ?? []) out.push(...operationLines(op).map(x => `  ${x.replace(/\n/g, '\n  ')}`));
    out.push('}');
    return out;
}

function objectText(o: OlObject): string {
    const vs = (o.values ?? []).map(v => `${v.feature} = ${v.objects ? `{${v.objects.join(', ')}}` : v.expr ? olPrintExpression(v.expr) : '?'}`);
    return `object ${o.name} : ${o.class}${vs.length ? ` { ${vs.join('; ')} }` : ''}`;
}

export function olPrintFormula(f: OlFormula): string {
    switch (f.kind) {
        case 'atom': return olPrintExpression(f.expr);
        case 'halted': return 'halted';
        case 'and': case 'or': case 'implies': case 'U': return `(${olPrintFormula(f.left)} ${f.kind} ${olPrintFormula(f.right)})`;
        default: return `${f.kind} ${olPrintFormula(f.arg)}`;
    }
}

/** The whole program, one declaration per line. */
export function olPrint(p: OlProgram): string {
    const out = [`program ${p.name} step ${p.stepMode ?? 'interleave'}`];
    if (p.events?.length) out.push(`events ${p.events.map(e => e.name).join(', ')}`);
    for (const i of p.inputs ?? []) out.push(`input ${i.name} : ${typeText(i.type)}`);
    for (const c of p.classes) out.push(...classLines(c));
    for (const o of p.objects) out.push(objectText(o));
    for (const e of p.haltUnless ?? []) out.push(`halt unless ${olPrintExpression(e)}`);
    if (p.terminatedWhen) out.push(`terminated when ${olPrintExpression(p.terminatedWhen)}`);
    for (const s of p.properties ?? []) out.push(`${s.kind} ${olPrintFormula(s.formula)}`);
    return `${out.join('\n')}\n`;
}
