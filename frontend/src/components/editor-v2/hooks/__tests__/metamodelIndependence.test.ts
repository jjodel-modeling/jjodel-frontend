import { describe, expect, it } from 'vitest';
import { creationOptions, synthesisPlan, type SynthesisPlan } from '../instantiate';
import { detectInstantiationProblems, type InstantiationFinding, type InstantiationFindingKind } from '../../problems/instantiationToProblems';
import { checkBindings, type BindingVerdict } from '../../../../model/ontological/bindingCheck';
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
