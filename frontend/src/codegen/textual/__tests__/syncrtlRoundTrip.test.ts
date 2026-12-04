/**
 * R-HWF-8 (P-2026-12-05-0018): the q4 measure of docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md §6.2 as a
 * regression test. The SyncRTL example on the trunk (frontend/public/examples/syncrtl/: the metamodel and the models
 * arb3 and battery-alu) is printed with the best record of the probe, the print is read back, and the parsed model
 * must equal the printed one. Before the fix a case's `else` came back as an extra arm and a keyword class ending in
 * an expression swallowed what followed it.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import type { ElementIds, SyntaxAnnotations } from '../annotations';
import type { TextMetamodel, TextObject } from '../metamodel';
import { textualNotation } from '../syntaxRecord';
import { printTextModel } from '../printer';
import { parseText, isApplicableParse } from '../parser';
import { checkStyle } from '../styleCheck';

const PUBLIC = (path: string) => new URL(`../../../../public/examples/syncrtl/${path}`, import.meta.url);

/** SyncRTL from its Ecore (the builder of the q4 probe, with the attribute types kept for the XMI reader). */
export function syncRtl(): { mm: TextMetamodel; ids: ElementIds } {
    const s = readFileSync(PUBLIC('SyncRTL.ecore'), 'utf8');
    const classes: any[] = [];
    const enumerations: any[] = [];
    const ids = { classes: {} as Record<string, string>, features: {} as Record<string, any>, enums: {} as Record<string, string> };
    const re = /<eClassifiers xsi:type="ecore:(EClass|EEnum)" name="(\w+)"([^>]*?)(\/>|>([\s\S]*?)<\/eClassifiers>)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(s))) {
        const [, kind, name, attrs, , body = ''] = m;
        if (kind === 'EEnum') { enumerations.push({ name, literals: [...body.matchAll(/eLiterals name="(\w+)"/g)].map(x => x[1]) }); ids.enums[`E_${name}`] = name; continue; }
        const supers = /eSuperTypes="([^"]+)"/.exec(attrs)?.[1].split(' ').map(x => x.replace('#//', ''));
        const attributes: any[] = [];
        const references: any[] = [];
        for (const f of body.matchAll(/<eStructuralFeatures xsi:type="ecore:(EAttribute|EReference)" name="(\w+)"([^>]*)>/g)) {
            const [, k, n, a] = f;
            const type = /eType="[^"]*?(\w+)"/.exec(a)![1];
            const many = a.includes('upperBound="-1"');
            const lower = a.includes('lowerBound="1"') ? 1 : 0;
            if (k === 'EAttribute') attributes.push({ name: n, type, many });
            else references.push({ name: n, type, many, containment: a.includes('containment="true"') });
            ids.features[`F_${name}_${n}`] = { owner: name, name: n, lower };
        }
        classes.push({ name, isAbstract: attrs.includes('abstract="true"'), supers, attributes, references });
        ids.classes[`C_${name}`] = name;
    }
    return { mm: { classes, enumerations }, ids };
}

/** A SyncRTL model from its XMI: ids `o1`, `o2`, ... in document order; attribute values typed by the metamodel. */
export function loadXmi(mm: TextMetamodel, file: string): TextObject[] {
    const s = readFileSync(PUBLIC(file), 'utf8');
    const byName = new Map(mm.classes.map(c => [c.name, c]));
    const lineage = (name: string): any[] => { const c = byName.get(name) as any; return c ? [...(c.supers ?? []).flatMap(lineage), c] : []; };
    const feature = (cls: string, name: string): any => lineage(cls).flatMap(c => [...(c.attributes ?? []), ...(c.references ?? [])]).find(f => f.name === name);
    const out: TextObject[] = [];
    const stack: { id: string; cls: string; slots: Record<string, unknown> }[] = [];
    let n = 0;
    for (const t of s.matchAll(/<(\/?)([\w:]+)((?:\s+[\w:]+="[^"]*")*)\s*(\/?)>/g)) {
        const [, close, tag, attrText, selfClose] = t;
        if (tag.startsWith('?')) continue;
        if (close) { stack.pop(); continue; }
        const attrs = Object.fromEntries([...attrText.matchAll(/([\w:]+)="([^"]*)"/g)].map(a => [a[1], a[2]]));
        const parent = stack[stack.length - 1];
        const ref = parent ? feature(parent.cls, tag) : undefined;
        const cls = attrs['xsi:type']?.split(':').pop() ?? (parent ? ref.type : tag);
        const id = `o${++n}`;
        const slots: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(attrs)) {
            if (k.includes(':') || k === 'xmlns') continue;
            const f = feature(cls, k);
            slots[k] = f?.type === 'EInt' || f?.type === 'ELong' ? Number(v) : f?.type === 'EBoolean' ? v === 'true' : v;
        }
        const obj = { id, cls, slots };
        out.push(obj);
        if (parent) {
            if (ref.many) parent.slots[tag] = [...((parent.slots[tag] as string[] | undefined) ?? []), id];
            else parent.slots[tag] = id;
        }
        if (!selfClose) stack.push(obj);
    }
    return out;
}

/** The model as a tree from its roots, ids replaced by the contents: two models are equal when their trees are. */
export function canonical(objects: readonly TextObject[]): unknown[] {
    const byId = new Map(objects.map(o => [o.id, o]));
    const contained = new Set<string>();
    for (const o of objects) for (const v of Object.values(o.slots)) for (const x of Array.isArray(v) ? v : [v]) if (typeof x === 'string' && byId.has(x)) contained.add(x);
    const tree = (o: TextObject): unknown => ({
        cls: o.cls,
        ...Object.fromEntries(Object.entries(o.slots)
            .filter(([, v]) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0))
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => [k, Array.isArray(v) ? v.map(x => (typeof x === 'string' && byId.has(x) ? tree(byId.get(x)!) : x)) : typeof v === 'string' && byId.has(v) ? tree(byId.get(v)!) : v])),
    });
    return objects.filter(o => !contained.has(o.id)).map(tree);
}

/** The best record of the q4 probe, unchanged. */
const op = (symbol: string, precedence: number, extra: Record<string, unknown> = {}) => ({ operator: { symbol, precedence, ...extra } });
export const RECORD: SyntaxAnnotations = {
    v: 1,
    language: 'SyncRTL',
    roots: 'uncontained',
    classes: {
        C_Module: { keyword: 'module' },
        C_Port: { keyword: '', layout: 'line' },
        C_Register: { keyword: '', layout: 'line' },
        C_Wire: { keyword: '', layout: 'line' },
        C_Property: { keyword: '', layout: 'line' },
        C_Bool: { keyword: 'bool', layout: 'line' },
        C_Word: { keyword: 'word', layout: 'call' },
        C_Array: { keyword: 'array', layout: 'line' },
        C_Ref: { keyword: '', layout: 'line' },
        C_Const: { keyword: '', layout: 'line' },
        C_Implies: op('->', 1, { assoc: 'right' }),
        C_Disj: op('|', 2, { call: 'or' }),
        C_Conj: op('&', 3, { call: 'and' }),
        C_Eq: op('==', 4),
        C_Le: op('<=', 4),
        C_Add: op('+', 5, { assoc: 'left' }),
        C_Sub: op('-', 5, { assoc: 'left' }),
        C_BitAnd: op('bitand', 5),
        C_BitOr: op('bitor', 5),
        C_BitXor: op('bitxor', 5),
        C_Shl: op('shl', 5),
        C_Shr: op('shr', 5),
        C_Sra: op('sra', 5),
        C_Index: op('at', 7),
        C_Concat: op(',', 0, { call: 'concat' }),
        C_Neg: op('!', 6),
        C_Globally: op('G', 6),
        C_Next: op('X', 6),
        C_Prev: op('Y', 6),
        C_Ite: { keyword: 'ite', layout: 'line' },
        C_Case: { keyword: 'case' },
        C_Arm: { keyword: '', layout: 'line' },
        C_Slice: { keyword: 'slice', layout: 'line' },
        C_Extend: { keyword: 'ext', layout: 'line' },
        C_Update: { keyword: 'update', layout: 'line' },
    },
    features: {
        F_Named_origin: { keyword: 'origin' },
        F_Module_inputs: { itemKeyword: 'input' },
        F_Module_outputs: { itemKeyword: 'output' },
        F_Module_regs: { itemKeyword: 'reg' },
        F_Module_wires: { itemKeyword: 'wire' },
        F_Module_properties: { itemKeyword: 'property' },
        F_Port_type: { keyword: ':', inline: true },
        F_Port_driver: { keyword: '=', inline: true },
        F_Register_type: { keyword: ':', inline: true },
        F_Register_reset: { keyword: 'reset', inline: true },
        F_Register_next: { keyword: 'next', inline: true },
        F_Wire_type: { keyword: ':', inline: true },
        F_Wire_expr: { keyword: '=', inline: true },
        F_Property_kind: { keyword: '' },
        F_Property_expr: { keyword: '=', inline: true },
        F_Array_elem: { keyword: 'of', inline: true },
        F_Const_value: { keyword: '' },
        F_Const_type: { keyword: ':', inline: true },
        F_Ite_cond: { keyword: '', inline: true },
        F_Ite_ifTrue: { keyword: '?', inline: true },
        F_Ite_ifFalse: { keyword: ':', inline: true },
        F_Case_arms: { inline: true },
        F_Case_otherwise: { keyword: 'else', inline: true },
        F_Arm_cond: { keyword: '', inline: true },
        F_Arm_value: { keyword: ':', inline: true },
        F_Slice_op: { keyword: '', inline: true },
        F_Extend_op: { keyword: '', inline: true },
        F_Update_array: { keyword: '', inline: true },
        F_Update_index: { keyword: ',', inline: true },
        F_Update_value: { keyword: ',', inline: true },
    },
};

describe('SyncRTL read-back with the best record (R-HWF-8)', () => {
    const { mm, ids } = syncRtl();
    const notation = textualNotation(mm, { record: RECORD, issues: [] } as any, ids);

    it.each(['arb3', 'battery-alu'])('prints %s, reads the print back, and the model is unchanged (mutant: the else read as an arm, a trailing expression swallowing the rest)', model => {
        const objects = loadXmi(mm, `${model === 'arb3' ? 'arb3-syncrtl' : model}.xmi`);
        const text = printTextModel(notation.grammar, objects).text;
        const parsed = parseText(text, notation.grammar);
        expect(parsed.errors).toEqual([]);
        expect(isApplicableParse(parsed)).toBe(true);
        expect(canonical(parsed.objects)).toEqual(canonical(objects));
    });
});

describe('SyncRTL grammar check (R-HWF-8)', () => {
    const { mm, ids } = syncRtl();
    const g = textualNotation(mm, { record: RECORD, issues: [] } as any, ids).grammar;

    it('the case\'s arms and its else start apart: no first/follow conflict on the case (mutant: the inline keyword dropped, two conflicts on Case.arms)', () => {
        // The third error on Case.arms, "the repeated part can be empty", is the record's: every feature of Arm is optional.
        expect(checkStyle(g).filter(f => f.level === 'error' && /\bCase\b/.test(f.where) && f.message.includes('can both start'))).toEqual([]);
    });

    it('a primary ending in an expression is a notice located on its class (mutant: no detection)', () => {
        const found = checkStyle(g).filter(f => f.level === 'notice' && f.rule === 'operator-follow').map(f => f.where);
        expect(found).toEqual(expect.arrayContaining(['class Slice', 'class Extend']));
        expect(found).not.toContain('class Const');
    });
});
