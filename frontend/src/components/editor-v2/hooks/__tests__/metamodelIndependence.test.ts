import { describe, expect, it } from 'vitest';
import {
    creationOptions, instanceRows, linkOptions, linkPlan, linkRecord, ontoReadView, readOntoBindings, readOntoParameters, synthesisPlan,
    syncSlotsPlan, valueKindsOf, type DGet, type SynthesisPlan,
} from '../instantiate';
import { detectInstantiationProblems, type InstantiationFinding, type InstantiationFindingKind } from '../../problems/instantiationToProblems';
import { checkBindings, type BindingVerdict } from '../../../../model/ontological/bindingCheck';
import { recordFor, slotDiff } from '../../../../model/ontological/bindingReader';
import type { OntoBinding, OntoValueKind } from '../../../../model/ontological/bindingCodec';
import { SKETCH_TYPE, type MetamodelSketch } from '../../../../model/simulation/profileBinder';

// Decision 9 of P-2026-11-28-1200: the services of the instantiation STC read the metamodel only through the binding.
// One library is written into two metamodels bound to the one catalog: the UML subset of the other service tests, and
// a metamodel shaped otherwise. Its instances are typed through `Individual.concept`; a feature's type is
// `Attribute.range`, owned by the feature class itself and not by an abstract supertype; the features are held by the
// abstract `Structured`, a superclass of the classifiers' metaclass, not by that metaclass; a generalization is a
// direct reference `Concept.supers`, with no Generalization object; there is no multiplicity or visibility; the value
// classes are not typed elements. Both carry their value kinds in the service parameters. What the services give on
// the second must be what they give on UML up to the renaming the two bindings induce, role by role.
//
// Only `name : EString` keeps its name: it is the identity slot of a Jjodel instance (frontend/src/model/CLAUDE.md
// §3.12), a platform convention and not a UML one (discovery P-2026-11-28-1010 §6.3, item 2).

type Rec = Record<string, any>;
type Db = Record<string, Rec>;
type Literal = 'Boolean' | 'String' | 'Integer' | 'Instance';

interface Writer {
    val(objectId: string, feature: string, values: unknown[]): string;
    obj(id: string, metaclass: string, father?: string): void;
}

/** One metamodel bound to the catalog, and the metaclasses the library's objects are made of. */
interface Dialect {
    db: Db;
    object: OntoBinding;
    link: OntoBinding;
    kinds: OntoValueKind[];
    defaultFeatureType: { metaclass: string; name: string };
    /** The identity attribute. */
    name: string;
    entity: string;
    primitive: string;
    choice: string;
    option: string;
    relation: string;
    feature: string;
    instance: string;
    slot: string;
    /** Writes «`specific` specializes `general`» in the shape of this metamodel. */
    generalize(w: Writer, specific: string, general: string): void;
}

function metamodel() {
    const db: Db = {};
    for (const p of ['EString', 'EBoolean', 'EInt']) db[p] = { className: 'DClass', id: p, name: p };
    const cls = (id: string, ext: string[] = [], abstract = false) =>
        (db[id] = { className: 'DClass', id, name: id, extends: ext, abstract, attributes: [], references: [] });
    const ref = (owner: string, name: string, type: string, composition = false) => {
        const id = `r_${owner}_${name}`;
        db[id] = { className: 'DReference', id, name, father: owner, type, composition };
        db[owner].references.push(id);
    };
    const attr = (owner: string, name: string, type: string) => {
        const id = `a_${owner}_${name}`;
        db[id] = { className: 'DAttribute', id, name, father: owner, type };
        db[owner].attributes.push(id);
    };
    return { db, cls, ref, attr };
}

/** The UML subset of `instantiate.test.ts` and `instantiationToProblems.test.ts`, its value kinds as parameters. */
function umlDialect(): Dialect {
    const { db, cls, ref, attr } = metamodel();
    cls('NamedElement', [], true); attr('NamedElement', 'name', 'EString');
    cls('Classifier', ['NamedElement'], true); attr('Classifier', 'isAbstract', 'EBoolean');
    cls('Class', ['Classifier']); cls('DataType', ['Classifier']);
    cls('PrimitiveType', ['DataType']); cls('Enumeration', ['DataType']); cls('Association', ['Classifier']);
    cls('Generalization');
    cls('TypedElement', ['NamedElement'], true); cls('MultiplicityElement', [], true);
    cls('Property', ['TypedElement', 'MultiplicityElement']); attr('Property', 'defaultValue', 'EString');
    cls('InstanceSpecification', ['NamedElement']); cls('EnumerationLiteral', ['InstanceSpecification']);
    cls('Slot'); cls('ValueSpecification', ['TypedElement'], true);
    cls('LiteralBoolean', ['ValueSpecification']); attr('LiteralBoolean', 'value', 'EBoolean');
    cls('LiteralString', ['ValueSpecification']); attr('LiteralString', 'value', 'EString');
    cls('LiteralInteger', ['ValueSpecification']); attr('LiteralInteger', 'value', 'EInt');
    cls('InstanceValue', ['ValueSpecification']);
    ref('Classifier', 'generalizations', 'Generalization', true); ref('Generalization', 'general', 'Classifier');
    ref('Class', 'ownedAttributes', 'Property', true); ref('Association', 'memberEnds', 'Property');
    ref('TypedElement', 'type', 'Classifier');
    ref('InstanceSpecification', 'classifier', 'Classifier'); ref('InstanceSpecification', 'slots', 'Slot', true);
    ref('Slot', 'definingFeature', 'Property'); ref('Slot', 'values', 'ValueSpecification', true);
    ref('InstanceValue', 'instance', 'InstanceSpecification');
    const shared = { typeReference: 'r_InstanceSpecification_classifier', slotContainer: 'r_InstanceSpecification_slots',
        definingFeature: 'r_Slot_definingFeature', valueHolder: 'r_Slot_values' };
    return {
        db,
        object: { name: 'object', ...shared, featureContainer: 'r_Class_ownedAttributes',
            generalization: { via: 'r_Classifier_generalizations', general: 'r_Generalization_general' },
            abstractFlag: 'a_Classifier_isAbstract', featureType: 'r_TypedElement_type', defaultValue: 'a_Property_defaultValue' },
        link: { name: 'link', ...shared, featureContainer: 'r_Association_memberEnds' },
        kinds: [
            { when: 'primitive:Boolean', create: 'LiteralBoolean', field: 'a_LiteralBoolean_value' },
            { when: 'primitive:String', create: 'LiteralString', field: 'a_LiteralString_value' },
            { when: 'primitive:Integer', create: 'LiteralInteger', field: 'a_LiteralInteger_value' },
            { when: 'instance', create: 'InstanceValue', field: 'r_InstanceValue_instance' },
        ],
        defaultFeatureType: { metaclass: 'PrimitiveType', name: 'String' },
        name: 'a_NamedElement_name',
        entity: 'Class', primitive: 'PrimitiveType', choice: 'Enumeration', option: 'EnumerationLiteral', relation: 'Association',
        feature: 'Property', instance: 'InstanceSpecification', slot: 'Slot',
        generalize: (w, specific, general) => {
            const id = `gen_${specific}`;
            w.obj(id, 'Generalization', w.val(specific, 'r_Classifier_generalizations', [id]));
            w.val(id, 'r_Generalization_general', [general]);
        },
    };
}

/** A metamodel with no UML name and another shape (see the head of the file). */
function conceptDialect(): Dialect {
    const { db, cls, ref, attr } = metamodel();
    cls('Named', [], true); attr('Named', 'name', 'EString');
    cls('Concept', ['Named'], true); attr('Concept', 'virtual', 'EBoolean'); ref('Concept', 'supers', 'Concept');
    cls('Structured', ['Concept'], true); ref('Structured', 'members', 'Attribute', true);
    cls('Entity', ['Structured']);
    cls('Datatype', ['Concept'], true); cls('Primitive', ['Datatype']); cls('Choice', ['Datatype']);
    cls('Relation', ['Concept']); ref('Relation', 'ends', 'Attribute');
    cls('Attribute', ['Named']); ref('Attribute', 'range', 'Concept'); attr('Attribute', 'initial', 'EString');
    cls('Individual', ['Named']); ref('Individual', 'concept', 'Concept'); ref('Individual', 'facts', 'Fact', true);
    cls('Option', ['Individual']);
    cls('Fact'); ref('Fact', 'about', 'Attribute'); ref('Fact', 'holds', 'Datum', true);
    cls('Datum', [], true);
    cls('Flag', ['Datum']); attr('Flag', 'bit', 'EBoolean');
    cls('Text', ['Datum']); attr('Text', 'chars', 'EString');
    cls('Count', ['Datum']); attr('Count', 'digits', 'EInt');
    cls('Pointer', ['Datum']); ref('Pointer', 'target', 'Individual');
    const shared = { typeReference: 'r_Individual_concept', slotContainer: 'r_Individual_facts',
        definingFeature: 'r_Fact_about', valueHolder: 'r_Fact_holds' };
    return {
        db,
        object: { name: 'object', ...shared, featureContainer: 'r_Structured_members', generalization: { direct: 'r_Concept_supers' },
            abstractFlag: 'a_Concept_virtual', featureType: 'r_Attribute_range', defaultValue: 'a_Attribute_initial' },
        link: { name: 'link', ...shared, featureContainer: 'r_Relation_ends' },
        kinds: [
            { when: 'primitive:Boolean', create: 'Flag', field: 'a_Flag_bit' },
            { when: 'primitive:String', create: 'Text', field: 'a_Text_chars' },
            { when: 'primitive:Integer', create: 'Count', field: 'a_Count_digits' },
            { when: 'instance', create: 'Pointer', field: 'r_Pointer_target' },
        ],
        defaultFeatureType: { metaclass: 'Primitive', name: 'String' },
        name: 'a_Named_name',
        entity: 'Entity', primitive: 'Primitive', choice: 'Choice', option: 'Option', relation: 'Relation',
        feature: 'Attribute', instance: 'Individual', slot: 'Fact',
        generalize: (w, specific, general) => { w.val(specific, 'r_Concept_supers', [general]); },
    };
}

function conforms(db: Db, metaclass: string, superId: string): boolean {
    const seen = new Set<string>();
    const stack = [metaclass];
    while (stack.length > 0) {
        const c = stack.pop()!;
        if (c === superId) return true;
        if (seen.has(c)) continue;
        seen.add(c);
        stack.push(...(db[c]?.extends ?? []));
    }
    return false;
}

/** The feature named `name` of the class `classId` or of one of its ancestors. */
function featureIn(db: Db, classId: string, name: string): string | undefined {
    const seen = new Set<string>();
    const stack = [classId];
    while (stack.length > 0) {
        const c = stack.pop()!;
        if (seen.has(c)) continue;
        seen.add(c);
        for (const f of [...(db[c]?.attributes ?? []), ...(db[c]?.references ?? [])]) if (db[f]?.name === name) return f;
        stack.push(...(db[c]?.extends ?? []));
    }
    return undefined;
}

/**
 * The library of the service tests written into `d`, the same M1 ids in every metamodel: an abstract Publication
 * { title, year } specialized by Book { isbn, genre } and Magazine { issue }, a Library, a Member whose `active` defaults
 * to true, an association Holdings, a Genre with the literal fiction, and the instances dune, mag1, alice and cityLib.
 */
function library(d: Dialect) {
    const { db, object: o } = d;
    const get = (id: string) => db[id];
    db.MM = { className: 'DModel', id: 'MM', isMetamodel: true, _state: {
        ontoBindings: JSON.stringify({ v: 1, bindings: [d.object, d.link] }),
        ontoParameters: JSON.stringify({ v: 1, valueKinds: d.kinds, defaultFeatureType: d.defaultFeatureType }),
    } };
    db.M1 = { className: 'DModel', id: 'M1', isMetamodel: false, instanceof: 'MM', objects: [] };

    const val = (objectId: string, feature: string, values: unknown[]) => {
        const vid = `${objectId}.${feature}`;
        if (!db[vid]) { db[vid] = { className: 'DValue', id: vid, father: objectId, instanceof: feature, values: [] }; db[objectId].features.push(vid); }
        db[vid].values.push(...values);
        return vid;
    };
    const obj = (id: string, metaclass: string, father = 'M1') => {
        db[id] = { className: 'DObject', id, name: id, instanceof: metaclass, father, features: [] };
        if (father === 'M1') db.M1.objects.push(id);
        if (conforms(db, metaclass, db[d.name].father)) val(id, d.name, [id]);
    };
    const classifier = (id: string, metaclass: string, abstract = false) => { obj(id, metaclass); val(id, o.abstractFlag as string, [abstract]); };
    const prop = (owner: string, name: string, type: string, dflt?: string) => {
        const id = `p_${owner}_${name}`;
        obj(id, d.feature, val(owner, o.featureContainer!, [id]));
        db[id].name = name;
        val(id, o.featureType as string, [type]);
        if (dflt !== undefined) val(id, o.defaultValue as string, [dflt]);
    };
    const general = (specific: string, gen: string) => d.generalize({ val, obj }, specific, gen);
    const kindOf = (lit: Literal) => d.kinds.find(k => k.when === (lit === 'Instance' ? 'instance' : `primitive:${lit}`))!;
    let n = 0;
    const value = (slotId: string, lit: Literal, v?: unknown) => {
        const kind = kindOf(lit);
        const vid = `${slotId}_v${n++}`;
        obj(vid, kind.create, val(slotId, o.valueHolder!, [vid]));
        if (v !== undefined) val(vid, kind.field, [v]);
        return vid;
    };
    const slot = (inst: string, feature: string, lit?: Literal, v?: unknown, id = `${inst}_${db[feature]?.name ?? feature}`) => {
        obj(id, d.slot, val(inst, o.slotContainer!, [id]));
        val(id, o.definingFeature!, [feature]);
        val(id, o.valueHolder!, []);
        if (lit) value(id, lit, v);
        return id;
    };
    const instance = (id: string, cl: string, slots: Array<[string, Literal?, unknown?]>) => {
        obj(id, d.instance);
        val(id, o.typeReference, [cl]);
        val(id, o.slotContainer!, []);
        for (const [feature, lit, v] of slots) slot(id, feature, lit, v);
    };
    const defaultOf = (feature: string, raw: string) => { val(feature, o.defaultValue as string, [raw]); };
    /** The feature deleted from its owner, its slots left pointing at nothing (as the delete leaves them, R1). */
    const dropFeature = (owner: string, feature: string, slots: string[]) => {
        delete db[feature];
        const holder = db[`${owner}.${o.featureContainer}`];
        holder.values = holder.values.filter((v: unknown) => v !== feature);
        for (const s of slots) db[`${s}.${o.definingFeature}`].values = [];
    };

    for (const p of ['String', 'Integer', 'Boolean']) classifier(p, d.primitive);
    classifier('Genre', d.choice);
    obj('fiction', d.option); val('fiction', o.typeReference, ['Genre']);
    classifier('Publication', d.entity, true); prop('Publication', 'title', 'String'); prop('Publication', 'year', 'Integer');
    classifier('Book', d.entity); prop('Book', 'isbn', 'String'); prop('Book', 'genre', 'Genre'); general('Book', 'Publication');
    classifier('Magazine', d.entity); prop('Magazine', 'issue', 'Integer'); general('Magazine', 'Publication');
    classifier('Library', d.entity); prop('Library', 'name', 'String');
    classifier('Member', d.entity); prop('Member', 'name', 'String'); prop('Member', 'active', 'Boolean', 'true');
    classifier('Holdings', d.relation);
    instance('dune', 'Book', [['p_Publication_title', 'String', 'Dune'], ['p_Publication_year', 'Integer', 1965],
        ['p_Book_isbn', 'String', '978-0441013593'], ['p_Book_genre', 'Instance', 'fiction']]);
    instance('mag1', 'Magazine', [['p_Publication_title', 'String', 'Wired'], ['p_Publication_year'], ['p_Magazine_issue', 'Integer', 3]]);
    instance('alice', 'Member', [['p_Member_name', 'String', 'Alice'], ['p_Member_active', 'Boolean', true]]);
    instance('cityLib', 'Library', [['p_Library_name', 'String', 'City']]);
    return { get, object: o, prop, general, value, slot, defaultOf, dropFeature };
}

type Library = ReturnType<typeof library>;

/**
 * The renaming the two bindings induce: each element UML binds to a role, to the element the other binds to it; the
 * class roles the plans name (the instance class, the slot class); each value kind's class and field, by `when`.
 */
function induced(u: Dialect, a: Dialect): Map<string, string> {
    const r = new Map<string, string>();
    const pair = (x: unknown, y: unknown) => { if (typeof x === 'string' && typeof y === 'string') r.set(x, y); };
    for (const role of Object.keys(u.object)) pair(u.object[role], a.object[role]);
    pair(u.link.featureContainer, a.link.featureContainer);
    pair(u.db[u.object.typeReference].father, a.db[a.object.typeReference].father);
    pair(u.db[u.object.slotContainer!].type, a.db[a.object.slotContainer!].type);
    for (const k of u.kinds) {
        const m = a.kinds.find(x => x.when === k.when)!;
        pair(k.create, m.create);
        pair(k.field, m.field);
    }
    return r;
}

/** The outputs of the UML services carried into the other metamodel's names. UML class ids are their names. */
function renamer(u: Dialect, a: Dialect) {
    const r = induced(u, a);
    const cls = (name: string): string => { const t = r.get(name); return t !== undefined ? a.db[t].name : name; };
    const key = (classId: string, name: string): string => {
        const id = featureIn(u.db, classId, name);
        const t = id !== undefined ? r.get(id) : undefined;
        return t !== undefined ? a.db[t].name : name;
    };
    const seed = <T,>(classId: string, s: Record<string, T>): Record<string, T> =>
        Object.fromEntries(Object.entries(s).map(([k, v]) => [key(classId, k), v]));
    const plan = (p: SynthesisPlan): SynthesisPlan => ({
        ...p,
        instanceMetaclass: cls(p.instanceMetaclass),
        instanceSeed: seed(p.instanceMetaclass, p.instanceSeed),
        slotKey: p.slotKey !== null ? key(p.instanceMetaclass, p.slotKey) : null,
        slotMetaclass: p.slotMetaclass !== null ? cls(p.slotMetaclass) : null,
        valueKey: p.valueKey !== null && p.slotMetaclass !== null ? key(p.slotMetaclass, p.valueKey) : p.valueKey,
        slots: p.slots.map(s => ({
            ...s,
            seed: seed(p.slotMetaclass!, s.seed),
            value: s.value !== null ? { metaclass: cls(s.value.metaclass), seed: seed(s.value.metaclass, s.value.seed) } : null,
        })),
    });
    const finding = (f: InstantiationFinding): InstantiationFinding => f.kind !== 'value-type' ? f
        : { ...f, description: f.description.replace(/holds a (\S+)$/, (_, m: string) => `holds a ${cls(m)}`) };
    return { plan, finding };
}

/** The sketch of a metamodel's D records, the M3 data types as the sketch's type pointers. */
function sketchOf(db: Db): MetamodelSketch {
    const m3: Record<string, string> = { EString: SKETCH_TYPE.string, EBoolean: SKETCH_TYPE.boolean, EInt: SKETCH_TYPE.int };
    const recs = Object.values(db);
    return {
        classes: recs.filter(x => x.className === 'DClass' && !(x.id in m3))
            .map(x => ({ id: x.id, name: x.name, abstract: x.abstract === true, supers: x.extends ?? [] })),
        attributes: recs.filter(x => x.className === 'DAttribute').map(x => ({ id: x.id, name: x.name, owner: x.father, type: m3[x.type] ?? x.type })),
        references: recs.filter(x => x.className === 'DReference')
            .map(x => ({ id: x.id, name: x.name, owner: x.father, type: x.type, composition: x.composition === true, aggregation: false })),
    };
}

/** Both metamodels, the library in each, and the renaming between them. */
function both() {
    const u = umlDialect();
    const a = conceptDialect();
    return { u, a, lu: library(u), la: library(a), rn: renamer(u, a) };
}

const asPlan = (p: SynthesisPlan | { error: string }): SynthesisPlan => {
    if ('error' in p) throw new Error(p.error);
    return p;
};

describe('the instantiation services on two metamodels bound to one catalog (decision 9)', () => {
    it('both bindings check, with the same warnings and the same checkability, role by role', () => {
        const { u, a } = both();
        const brief = (v: BindingVerdict) => ({
            ok: v.ok,
            defects: v.defects.map(f => `${f.binding}:${f.role}`),
            warnings: (v.warnings ?? []).map(f => `${f.binding}:${f.role}`),
            status: v.checkability?.status,
            shapes: v.checkability?.records.map(x => `${x.binding}:${x.shape}`),
        });
        const uml = brief(checkBindings([u.object, u.link], sketchOf(u.db)));
        expect(uml.ok).toBe(true);
        expect(uml.warnings).toContain('object:featureContainer');
        expect(brief(checkBindings([a.object, a.link], sketchOf(a.db)))).toEqual(uml);
    });

    it('the value kinds of both fixtures, judged from the parameters, give the same verdict up to the renaming (P-2026-11-28-2352)', () => {
        const { u, a } = both();
        const brief = (v: BindingVerdict) => ({
            ok: v.ok,
            findings: [...v.defects, ...(v.warnings ?? [])].map(f => `${f.binding}:${f.role}:${f.grade}`),
            status: v.checkability?.status,
        });
        const verdict = (d: Dialect, kinds: OntoValueKind[]) => brief(checkBindings([d.object, d.link], sketchOf(d.db), { v: 1, valueKinds: kinds }));
        const uml = verdict(u, u.kinds);
        expect(uml.ok).toBe(true);
        expect(uml.findings.filter(f => f.includes(':valueKinds:'))).toEqual([]);
        expect(verdict(a, a.kinds)).toEqual(uml);
        // A broken table, the same on both: the String kind holds its value in the Integer class's field, and a second
        // Boolean kind. Two incompatible findings on the kinds, on both metamodels.
        const broken = (d: Dialect): OntoValueKind[] => {
            const k = (when: string) => d.kinds.find(x => x.when === when)!;
            return [k('primitive:Boolean'), { ...k('primitive:String'), field: k('primitive:Integer').field }, k('primitive:Integer'), k('instance'),
                { ...k('primitive:Integer'), when: 'primitive:Boolean' }];
        };
        const bad = verdict(u, broken(u));
        expect(bad.ok).toBe(false);
        expect(bad.findings.filter(f => f.includes(':valueKinds:'))).toEqual(['object:valueKinds:incompatible', 'object:valueKinds:incompatible']);
        expect(verdict(a, broken(a))).toEqual(bad);
    });

    it('the payload is written by the name of the kind\'s field, not by its id (P-2026-11-28-2352, Step 2, pinned)', () => {
        // The Integer kind names the String class's `value`: the plan seeds `value` on a LiteralInteger, the feature of
        // that class with the same name, typed by the field the kind names. The checker reports the kind.
        const u = umlDialect();
        u.kinds = u.kinds.map(k => (k.when === 'primitive:Integer' ? { ...k, field: 'a_LiteralString_value' } : k));
        const lu = library(u);
        lu.defaultOf('p_Publication_year', '2026');
        const book = asPlan(synthesisPlan(lu.get, lu.object, 'Book'));
        expect(book.slots.map(s => s.value).filter(v => v !== null && v.metaclass === 'LiteralInteger')).toEqual([{ metaclass: 'LiteralInteger', seed: { value: '2026' } }]);
        const v = checkBindings([u.object, u.link], sketchOf(u.db), { v: 1, valueKinds: u.kinds });
        expect(v.defects.map(f => `${f.binding}:${f.role}`)).toEqual(['object:valueKinds']);
    });

    it('every message the checker gives on both fixtures names elements, never an id (P-2026-11-29-1146)', () => {
        // Every part of both records bound in turn to every element of the sketch, and to one that is not there; the
        // value kinds broken one part at a time. The ids of these fixtures (`r_Owner_name`, `a_Owner_name`) are not
        // their names, so an id in a message shows. UML gets `Enumeration.ownedLiterals`, the type reference of the
        // screenshot of 2026-11-29 11:44.
        const ID = /Pointer\d|_USER_|\bid\b|\b[ra]_[A-Z]\w*_\w+|\bgone\b/;
        expect(['r_Class_ownedAttributes', 'a_Named_name', 'Pointer1795948634038_USER_86']
            .every(s => ID.test(s))).toBe(true);
        for (const d of [umlDialect(), conceptDialect()]) {
            const base = sketchOf(d.db);
            const sketch: MetamodelSketch = d.entity !== 'Class' ? base : { ...base, references: [...base.references,
                { id: 'r_Enumeration_ownedLiterals', name: 'ownedLiterals', owner: 'Enumeration', type: 'EnumerationLiteral', composition: true, aggregation: false }] };
            const elements = [...sketch.classes, ...sketch.references, ...sketch.attributes].map(x => x.id).concat('gone');
            const messages: string[] = [];
            const collect = (records: OntoBinding[], kinds: OntoValueKind[] = d.kinds) => {
                const v = checkBindings(records, sketch, { v: 1, valueKinds: kinds });
                messages.push(...[...v.defects, ...(v.warnings ?? [])].map(f => f.message));
            };
            for (const [i, rec] of [d.object, d.link].entries()) {
                const put = (changed: OntoBinding) => collect(i === 0 ? [changed, d.link] : [d.object, changed]);
                for (const e of elements) {
                    for (const role of ['typeReference', 'featureContainer', 'slotContainer', 'definingFeature', 'valueHolder', 'abstractFlag',
                        'featureType', 'defaultValue', 'potency', 'featurePotency']) put({ ...rec, [role]: e });
                    const g = rec.generalization as Record<string, string> | undefined;
                    if (g?.direct !== undefined) put({ ...rec, generalization: { direct: e } });
                    if (g?.via !== undefined) { put({ ...rec, generalization: { ...g, via: e } as OntoBinding['generalization'] }); put({ ...rec, generalization: { ...g, general: e } as OntoBinding['generalization'] }); }
                    put({ ...rec, featureSources: [{ path: [rec.featureContainer!, e] }, { path: [e] }] });
                }
            }
            for (const e of elements) {
                d.kinds.forEach((k, j) => {
                    collect([d.object, d.link], d.kinds.map((x, n) => (n === j ? { ...k, create: e } : x)));
                    collect([d.object, d.link], d.kinds.map((x, n) => (n === j ? { ...k, field: e } : x)));
                });
            }
            collect([d.object, d.link], [...d.kinds, { ...d.kinds[0], create: d.kinds[1].create }]);
            expect(messages.length, d.entity).toBeGreaterThan(1000);
            expect(messages.filter(m => ID.test(m)), d.entity).toEqual([]);
        }
    });

    it('creationOptions: the same classifiers', () => {
        const { lu, la } = both();
        const uml = creationOptions(lu.get, lu.object, 'M1');
        expect(uml.map(x => x.id)).toEqual(['Book', 'Library', 'Magazine', 'Member']);
        expect(creationOptions(la.get, la.object, 'M1')).toEqual(uml);
    });

    it('synthesisPlan: the same plans up to the renaming, the values of the defaults included', () => {
        const { lu, la, rn } = both();
        for (const l of [lu, la]) { l.defaultOf('p_Publication_year', '2026'); l.defaultOf('p_Book_genre', 'fiction'); }
        for (const c of ['Book', 'Magazine', 'Library', 'Member', 'Publication']) {
            const uml = asPlan(synthesisPlan(lu.get, lu.object, c));
            expect(asPlan(synthesisPlan(la.get, la.object, c)), c).toEqual(rn.plan(uml));
        }
        const book = asPlan(synthesisPlan(la.get, la.object, 'Book'));
        expect(book.instanceSeed).toEqual({ concept: 'Book', name: 'book1' });
        expect([book.slotKey, book.slotMetaclass, book.valueKey]).toEqual(['facts', 'Fact', 'holds']);
        expect(book.slots.map(s => s.value)).toEqual([
            null, { metaclass: 'Pointer', seed: { target: 'fiction' } }, null, { metaclass: 'Count', seed: { digits: 2026 } },
        ]);
        expect(asPlan(synthesisPlan(la.get, la.object, 'Member')).slots[1].value).toEqual({ metaclass: 'Flag', seed: { bit: true } });
    });

    const SCENARIOS: Array<[string, (l: Library) => void, InstantiationFindingKind[]]> = [
        ['a clean library', () => undefined, []],
        ['a slot of a feature outside the closure', l => { l.slot('dune', 'p_Member_name'); }, ['orphan']],
        ['a feature added to Book', l => l.prop('Book', 'pages', 'Integer'), ['missing']],
        ['a second title slot', l => { l.slot('dune', 'p_Publication_title', 'String', 'Dune II', 'dune_title2'); }, ['duplicate']],
        ['an Integer feature holding a String value', l => { l.value('dune_year', 'String', '1965'); }, ['value-type']],
        ['instance values of the wrong classifier', l => {
            l.value('dune_genre', 'Instance', 'alice');
            l.prop('Library', 'featured', 'Publication');
            l.value(l.slot('cityLib', 'p_Library_featured', 'Instance', 'dune'), 'Instance', 'alice');
        }, ['value-type', 'value-type']],
        ['a generalization cycle', l => l.general('Publication', 'Book'), ['cycle', 'missing']],
        ['a feature deleted under its slot', l => l.dropFeature('Magazine', 'p_Magazine_issue', ['mag1_issue']), ['orphan']],
    ];

    it.each(SCENARIOS)('instantiationToProblems, %s: the same findings up to the renaming', (_, mutate, kinds) => {
        const { lu, la, rn } = both();
        mutate(lu);
        mutate(la);
        const uml = detectInstantiationProblems(lu.get, 'M1');
        expect(uml.map(f => f.kind)).toEqual(kinds);
        expect(detectInstantiationProblems(la.get, 'M1')).toEqual(uml.map(rn.finding));
    });

    it('instantiationToProblems names the value classes of the other metamodel', () => {
        const { la } = both();
        la.value('dune_year', 'String', '1965');
        expect(detectInstantiationProblems(la.get, 'M1').map(f => f.description)).toEqual(['year : Integer holds a Text']);
    });
});

// ── The write-back read back (P-2026-11-28-1652) ────────────────────────────────────────────────────────────────────
//
// The law of an editing service: reading the model after the edit gives what the edit asked for. The tests above
// compare the plans; these apply them and read the result back through the services' own reading, on both metamodels.

/** Raw writes over a dialect's records, the shapes of `library`, with no identity slot written unasked. */
function writer(db: Db) {
    const val = (objectId: string, feature: string, values: unknown[]) => {
        const vid = `${objectId}.${feature}`;
        if (!db[vid]) { db[vid] = { className: 'DValue', id: vid, father: objectId, instanceof: feature, values: [] }; db[objectId].features.push(vid); }
        db[vid].values.push(...values);
        return vid;
    };
    const obj = (id: string, metaclass: string, father: string) => {
        db[id] = { className: 'DObject', id, instanceof: metaclass, father, features: [] };
        if (db[father]?.className === 'DModel') db[father].objects.push(id);
    };
    return { val, obj };
}

const classNamed = (db: Db, name: string): string => {
    const id = Object.values(db).find(r => r.className === 'DClass' && r.name === name)?.id;
    if (id === undefined) throw new Error(`no metaclass ${name}`);
    return id;
};

/**
 * THE TEST'S HELPER, NOT THE EDITOR'S. The editor writes a plan through `synthesize` and `createSlots`
 * (`instantiate.ts:1458`, `:1415`) into `createInstance` (`createAdapter.ts:491`), which calls `addObject` on the L
 * proxies of the live store: a pure test cannot run it (report `discovery_2026-11-28_instantiation_write_back_tests.md`
 * §3). This follows the plan field by field, as those calls do: one object of `instanceMetaclass` at the model root
 * seeded with `instanceSeed` (`name` as `DObject.name` and the identity slot, as `createInstance` routes it); one object
 * of `slotMetaclass` per planned slot, held through `slotKey`, seeded with its `seed`; one object of `value.metaclass`
 * with `value.seed`, held through `valueKey`. Only the seeded keys are written. Fresh ids are `${prefix}0`, `${prefix}1`...
 */
function applyPlan(db: Db, p: SynthesisPlan, prefix: string): string {
    const w = writer(db);
    let n = 0;
    const make = (metaclassName: string, father: string, seed: Record<string, unknown>) => {
        const metaclass = classNamed(db, metaclassName);
        const id = `${prefix}${n++}`;
        w.obj(id, metaclass, father);
        for (const [key, v] of Object.entries(seed)) {
            const feature = featureIn(db, metaclass, key);
            if (feature === undefined) throw new Error(`${metaclassName} has no ${key}`);
            if (key === 'name') db[id].name = v;
            w.val(id, feature, [v]);
        }
        return { id, metaclass };
    };
    const inst = make(p.instanceMetaclass, p.modelId, p.instanceSeed);
    if (p.slotKey === null || p.slotMetaclass === null) return inst.id;
    const container = featureIn(db, inst.metaclass, p.slotKey)!;
    const slots = w.val(inst.id, container, []);
    for (const s of p.slots) {
        const slot = make(p.slotMetaclass, slots, s.seed);
        db[slots].values.push(slot.id);
        if (s.value === null || p.valueKey === null) continue;
        const holder = w.val(slot.id, featureIn(db, slot.metaclass, p.valueKey)!, []);
        db[holder].values.push(make(s.value.metaclass, holder, s.value.seed).id);
    }
    return inst.id;
}

/** The instance `id` as the services read it: its classifier, its name, and per slot the feature's name and its values. */
function readBack(get: DGet, record: OntoBinding, id: string) {
    const view = ontoReadView(get);
    const kinds = valueKindsOf(readOntoParameters(get, 'M1'), record);
    const valueOf = (v: string) => {
        const k = kinds.find(x => x.create === view.metaclassOf(v));
        if (!k) return `?${v}`;
        return k.when === 'instance' ? view.referenceTargets(v, k.field)[0] : view.attributeValue(v, k.field);
    };
    return {
        classifier: view.referenceTargets(id, record.typeReference)[0],
        name: get(id)?.name,
        slots: view.referenceTargets(id, record.slotContainer!).map(s => [
            get(view.referenceTargets(s, record.definingFeature!)[0])?.name,
            view.referenceTargets(s, record.valueHolder!).map(valueOf),
        ]),
    };
}

/** The M2 ids of UML carried to the other metamodel: the renaming the bindings induce, and the identity attribute. */
function renameOf(u: Dialect, a: Dialect): (id: string) => string {
    const r = induced(u, a);
    r.set(u.name, a.name);
    return id => r.get(id) ?? id;
}

/** The records `applyPlan` made under `prefix`, the fresh ids as `#n` (the bijection), the M2 ids through `rename`. */
function madeRecords(db: Db, prefix: string, rename: (id: string) => string = id => id) {
    const canon = (v: unknown) => (typeof v === 'string' && v.startsWith(prefix) ? `#${v.slice(prefix.length)}` : v);
    return Object.values(db).filter(r => r.className === 'DObject' && String(r.id).startsWith(prefix)).map(r => ({
        id: canon(r.id),
        metaclass: rename(r.instanceof),
        name: r.name,
        owner: db[r.father]?.className === 'DValue' ? [canon(db[r.father].father), rename(db[r.father].instanceof)] : r.father,
        features: (r.features as string[]).map(vid => [rename(db[vid].instanceof), db[vid].values.map(canon)]),
    }));
}

const ok = <T,>(p: T | { error: string }): T => {
    if (p !== null && typeof p === 'object' && 'error' in p) throw new Error((p as { error: string }).error);
    return p as T;
};

const withDefaults = (l: Library) => { l.defaultOf('p_Publication_year', '2026'); l.defaultOf('p_Book_genre', 'fiction'); };

/** The two member ends of an association, in the link record's feature container, typed through the feature type. */
function ends(d: Dialect, association: string, list: Array<[string, string]>) {
    const w = writer(d.db);
    for (const [name, type] of list) {
        const id = `p_${association}_${name}`;
        w.obj(id, d.feature, w.val(association, d.link.featureContainer!, [id]));
        d.db[id].name = name;
        w.val(id, d.object.featureType as string, [type]);
    }
}

type Side = [Dialect, Library, string];
const sidesOf = (x: ReturnType<typeof both>): Side[] => [[x.u, x.lu, 'u#'], [x.a, x.la, 'a#']];

describe('the write-back read back on two metamodels (P-2026-11-28-1652)', () => {
    it('slot synthesis: the plan of Book, applied, reads back as a Book with its four slots, two values and no finding', () => {
        const x = both();
        for (const [d, l, prefix] of sidesOf(x)) {
            withDefaults(l);
            expect(detectInstantiationProblems(l.get, 'M1'), prefix).toEqual([]);
            const book = applyPlan(d.db, asPlan(synthesisPlan(l.get, l.object, 'Book')), prefix);
            expect(detectInstantiationProblems(l.get, 'M1'), prefix).toEqual([]);
            expect(ok(syncSlotsPlan(l.get, l.object, book)).slots, prefix).toEqual([]);
            expect(instanceRows(l.get, book, null), prefix).toEqual({ ghosts: [], orphans: {}, hidden: [] });
            expect(readBack(l.get, l.object, book), prefix).toEqual({
                classifier: 'Book', name: 'book1',
                slots: [['isbn', []], ['genre', ['fiction']], ['title', []], ['year', [2026]]],
            });
        }
        const made = madeRecords(x.u.db, 'u#', renameOf(x.u, x.a));
        expect(made.map(r => r.id)).toEqual(['#0', '#1', '#2', '#3', '#4', '#5', '#6']);
        expect(madeRecords(x.a.db, 'a#')).toEqual(made);
    });

    it('link creation: the plan of Holdings between cityLib and dune, applied, reads back as a link of its two ends', () => {
        const x = both();
        const plans: SynthesisPlan[] = [];
        for (const [d, l, prefix] of sidesOf(x)) {
            ends(d, 'Holdings', [['library', 'Library'], ['holdings', 'Publication']]);
            const link = linkRecord(l.get, 'M1')!;
            const options = linkOptions(l.get, 'dune', 'cityLib');
            expect(options, prefix).toEqual([{ id: 'Holdings', name: 'Holdings', ends: ['cityLib', 'dune'] }]);
            const plan = ok(linkPlan(l.get, link, 'Holdings', options[0].ends));
            plans.push(plan);
            const id = applyPlan(d.db, plan, prefix);
            const view = ontoReadView(l.get);
            expect(recordFor(view, readOntoBindings(l.get, 'M1'), id)?.name, prefix).toBe('link');
            expect(slotDiff(view, link, id), prefix).toEqual({ missing: [], orphans: [], cycles: [] });
            expect(ok(syncSlotsPlan(l.get, link, id)).slots, prefix).toEqual([]);
            expect(readBack(l.get, link, id), prefix).toEqual({
                classifier: 'Holdings', name: 'holdings1', slots: [['library', ['cityLib']], ['holdings', ['dune']]],
            });
            // A link is judged by no object-record rule (decision D4) and draws no rows (S4): both say so.
            expect(detectInstantiationProblems(l.get, 'M1'), prefix).toEqual([]);
            expect(instanceRows(l.get, id, null), prefix).toBeNull();
        }
        expect(plans[1]).toEqual(x.rn.plan(plans[0]));
        const made = madeRecords(x.u.db, 'u#', renameOf(x.u, x.a));
        expect(made).toHaveLength(5);
        expect(madeRecords(x.a.db, 'a#')).toEqual(made);
    });

    const CLASSIFIERS = ['Book', 'Magazine', 'Library', 'Member', 'Publication'];
    const outputs = (l: Library) => ({
        options: creationOptions(l.get, l.object, 'M1'),
        plans: CLASSIFIERS.map(c => synthesisPlan(l.get, l.object, c)),
        findings: detectInstantiationProblems(l.get, 'M1'),
    });
    const FINDING_SCENARIOS: Array<[string, (l: Library) => void, InstantiationFindingKind[]]> = [
        ['a clean library', () => undefined, []],
        ['an orphan, a missing feature, a duplicate and a wrong value', l => {
            l.slot('dune', 'p_Member_name');
            l.prop('Book', 'pages', 'Integer');
            l.slot('dune', 'p_Publication_title', 'String', 'Dune II', 'dune_title2');
            l.value('mag1_year', 'String', '1965');
        }, ['missing', 'orphan', 'duplicate', 'value-type']],
    ];

    /**
     * What no role reads, written on one side: M2 attributes the binding does not name (UML: `lower`, `upper` on
     * MultiplicityElement and `visibility` on NamedElement; the other: the same names on its feature and named classes)
     * and `note` on the instance metaclass, their values on every M1 object that has them, and a metaclass `Comment` no
     * role reaches with one object at the root. `step` 0 writes them, 1 changes every value.
     */
    function outsideReduct(d: Dialect, step: 0 | 1) {
        const { db } = d;
        const w = writer(db);
        const named = db[d.name].father;
        const multiplicity = db.MultiplicityElement ? 'MultiplicityElement' : d.feature;
        const attrs: Array<[string, string, string, unknown[]]> = [
            [multiplicity, 'lower', 'EInt', [0, 1]], [multiplicity, 'upper', 'EInt', [1, -1]],
            [named, 'visibility', 'EString', ['public', 'private']], [d.instance, 'note', 'EString', ['n', 'm']],
        ];
        if (step === 0) {
            db.Comment = { className: 'DClass', id: 'Comment', name: 'Comment', extends: [], abstract: false, attributes: [], references: [] };
            attrs.push(['Comment', 'body', 'EString', []]);
            for (const [owner, name, type] of attrs) {
                const id = `a_${owner}_${name}`;
                db[id] = { className: 'DAttribute', id, name, father: owner, type };
                db[owner].attributes.push(id);
            }
            w.obj('remark', 'Comment', 'M1');
            w.val('remark', 'a_Comment_body', ['first']);
        } else {
            db['remark.a_Comment_body'].values = ['second'];
        }
        for (const r of Object.values(db).filter(x => x.className === 'DObject' && x.id !== 'remark')) {
            for (const [owner, name, , values] of attrs) {
                if (values.length === 0 || !conforms(db, r.instanceof, owner)) continue;
                const vid = `${r.id}.a_${owner}_${name}`;
                if (db[vid]) db[vid].values = [values[step]];
                else w.val(r.id, `a_${owner}_${name}`, [values[step]]);
            }
        }
    }

    it.each(FINDING_SCENARIOS)('a feature outside the reduct, %s: the three services give what they gave before', (_, mutate, kinds) => {
        for (const side of ['u', 'a'] as const) {
            const x = both();
            const d = side === 'u' ? x.u : x.a;
            const l = side === 'u' ? x.lu : x.la;
            withDefaults(l);
            mutate(l);
            const before = outputs(l);
            expect(before.findings.map(f => f.kind), side).toEqual(kinds);
            outsideReduct(d, 0);
            expect(d.db['p_Book_isbn.a_' + (side === 'u' ? 'MultiplicityElement' : d.feature) + '_lower'].values, side).toEqual([0]);
            expect(outputs(l), side).toEqual(before);
            outsideReduct(d, 1);
            expect(d.db['p_Book_isbn.a_' + (side === 'u' ? 'MultiplicityElement' : d.feature) + '_lower'].values, side).toEqual([1]);
            expect(outputs(l), side).toEqual(before);
        }
    });

    /** Two classifiers, two instances, two features and two slots, each pair's ids swapped; the names stay. */
    const SIGMA = new Map<string, string>([
        ['Book', 'Magazine'], ['Magazine', 'Book'], ['dune', 'mag1'], ['mag1', 'dune'],
        ['p_Book_isbn', 'p_Magazine_issue'], ['p_Magazine_issue', 'p_Book_isbn'], ['dune_title', 'mag1_issue'], ['mag1_issue', 'dune_title'],
    ]);
    const sigma = (v: unknown) => (typeof v === 'string' ? SIGMA.get(v) ?? v : v);

    /** The records with the M1 ids moved by `SIGMA`: ids, fathers, the model's roots and the values of references only. */
    function permuted(db: Db): Db {
        const out: Db = {};
        for (const r of Object.values(db)) {
            const c: Rec = { ...r, id: sigma(r.id) };
            if (r.className === 'DObject' || r.className === 'DValue') c.father = sigma(r.father);
            if (r.className === 'DValue' && db[r.instanceof]?.className === 'DReference') c.values = r.values.map(sigma);
            if (r.className === 'DModel' && Array.isArray(r.objects)) c.objects = r.objects.map(sigma);
            out[c.id] = c;
        }
        return out;
    }
    const carried = (o: ReturnType<typeof outputs>): ReturnType<typeof outputs> => ({
        options: o.options.map(x => ({ ...x, id: sigma(x.id) as string })),
        plans: o.plans.map(p => ('error' in p ? p : {
            ...p,
            classifier: sigma(p.classifier) as string,
            instanceSeed: Object.fromEntries(Object.entries(p.instanceSeed).map(([k, v]) => [k, k === 'name' ? v : sigma(v)])) as Record<string, string>,
            slots: p.slots.map(s => ({
                feature: sigma(s.feature) as string,
                seed: Object.fromEntries(Object.entries(s.seed).map(([k, v]) => [k, sigma(v)])) as Record<string, string>,
                value: s.value && { ...s.value, seed: Object.fromEntries(Object.entries(s.value.seed).map(([k, v]) => [k, sigma(v)])) as Record<string, string | number | boolean> },
            })),
            cycles: p.cycles.map(c => c.map(sigma) as string[]),
        })),
        findings: o.findings.map(f => ({
            ...f,
            key: f.key.split(/([:,])/).map(sigma).join(''),
            instance: sigma(f.instance) as string | null,
            anchors: f.anchors.map(sigma) as string[],
            related: f.related.map(sigma) as string[],
        })),
    });

    it.each(FINDING_SCENARIOS)('identities, %s: with the ids permuted the outputs are the old ones carried through the bijection', (_, mutate) => {
        for (const side of ['u', 'a'] as const) {
            const x = both();
            const l = side === 'u' ? x.lu : x.la;
            withDefaults(l);
            mutate(l);
            const before = outputs(l);
            const db = permuted((side === 'u' ? x.u : x.a).db);
            expect(db.Magazine.name, side).toBe('Book');
            const get = (id: string) => db[id];
            const after = {
                options: creationOptions(get, l.object, 'M1'),
                plans: CLASSIFIERS.map(c => synthesisPlan(get, l.object, sigma(c) as string)),
                findings: detectInstantiationProblems(get, 'M1'),
            };
            expect(after, side).toEqual(carried(before));
            expect(after, side).not.toEqual(before);
        }
    });

    it('an edit the write-back refuses: both sides refuse it with the same error', () => {
        const x = both();
        const refusals = sidesOf(x).map(([d, l]) => {
            const link = linkRecord(l.get, 'M1')!;
            const none = linkPlan(l.get, link, 'Holdings', ['cityLib', 'dune']);
            ends(d, 'Holdings', [['library', 'Library']]);
            const one = linkPlan(l.get, link, 'Holdings', ['cityLib', 'dune']);
            return { none, one, nowhere: synthesisPlan(l.get, l.object, 'nowhere') };
        });
        expect(refusals[0]).toEqual({
            none: { error: 'a link needs two ends and a value holder' },
            one: { error: 'a link needs two ends and a value holder' },
            nowhere: { error: 'the classifier is in no model' },
        });
        expect(refusals[1]).toEqual(refusals[0]);
    });
});
