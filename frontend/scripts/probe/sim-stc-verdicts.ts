/**
 * sim-stc-verdicts probe (P-2026-11-28-2355, the STC paper facts and the two verdict rules of request 5;
 * docs/discovery/discovery_2026-11-28_sim_stc_paper_facts.md).
 *
 * Node only: no dev server, no browser, no port. Hand-built metamodels and models in the raw D-layer shape that
 * `objectSlots.ts` and `isKindOf.ts` read (as netCompile.test.ts builds them), with a sketch of the same metamodel for
 * `bindingVerdicts`. The bag goes through `runBag` (simBridge.ts, the run's own reader), `netStcFromRoles` and
 * `compileNet`; a step is `candidates`/`step` of netStep.ts with an oracle where every guard holds and no action
 * assigns. The four demo scenes are the committed fixtures `fixtures/scene_*.jjodel`, configured as the
 * sim-verif-bench configures them.
 *
 * Questions, printed as MEAS lines and PASS/FAIL checks:
 *   R5  for every role of SUBCLASS_OF and VALUES_OF (bindingCompat.ts): today's verdict of a class or a type unrelated
 *       to the target that shares a concrete descendant with it, and, with that binding forced in the bag, what the
 *       engine does with an instance that is not of the target class; beside it the same question for today's `warn`
 *       case (a superclass, a wider type), the treatment R-SIM-89 asks the new warning to match.
 *   R5D on the four demo metamodels, the candidates the paper's rule would move from incompatible to warn.
 *   F1..F7  the seven facts of «Request 4, extended».
 *   N   the numbers the paper prints: roles, shapes, system profiles.
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/sim-stc-verdicts.ts
 */
import { readFileSync } from 'node:fs';
import lz from 'async-lz-string';
import { runBag } from '../../src/components/editor-v2/sim/simBridge.ts';
import { profileBindings, profilePatch } from '../../src/components/editor-v2/sim/simRoleStatus.ts';
import { sketchOfMetamodel } from '../../src/components/editor-v2/sim/metamodelSketch.ts';
import { boundEstimate } from '../../src/components/editor-v2/sim/modelMarkings.ts';
import { bindingVerdicts } from '../../src/model/simulation/bindingCompat.ts';
import type { BindingVerdicts } from '../../src/model/simulation/bindingCompat.ts';
import { SKETCH_TYPE } from '../../src/model/simulation/profileBinder.ts';
import type { MetamodelSketch } from '../../src/model/simulation/profileBinder.ts';
import { encodeProfile } from '../../src/model/simulation/profileCodec.ts';
import { OTHER_SHAPE_GROUP, SYSTEM_PROFILES, systemProfile, validateProfile } from '../../src/model/simulation/simProfiles.ts';
import type { SimProfile } from '../../src/model/simulation/simProfiles.ts';
import { ROLE_CATALOG, ROLE_IDS } from '../../src/model/simulation/roleCatalog.ts';
import type { RoleId } from '../../src/model/simulation/roleCatalog.ts';
import { compileNet, netStcFromRoles } from '../../src/model/simulation/netCompile.ts';
import { candidates, step } from '../../src/model/simulation/netStep.ts';
import { isKindOf } from '../../src/model/simulation/isKindOf.ts';
import { objectReferences, objectSlotValues } from '../../src/model/simulation/objectSlots.ts';
import { compileGuard } from '../../src/model/simulation/guardEvaluator.ts';
import { compileAction } from '../../src/model/simulation/actionEvaluator.ts';
import { decodeStateAttributes, mergeDeclarations } from '../../src/model/simulation/stateAttributesCodec.ts';
import type { ActionOracle, CompiledNet, GuardOracle, NetModelView } from '../../src/model/simulation/netTypes.ts';

const decompressFromUTF16: (s: string) => Promise<string> = (lz as any).decompressFromUTF16 ?? (lz as any).default?.decompressFromUTF16;

let failures = 0;
const check = (label: string, ok: boolean, detail = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};
const note = (label: string, d: unknown): void => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);

// ── metamodels and models in the raw shape ──────────────────────────────────────────────────────────────────────

interface MM {
    classes: Record<string, { supers?: string[]; abstract?: boolean }>;
    refs: Record<string, { owner: string; type: string; comp?: boolean }>;
    attrs: Record<string, { owner: string; type: string }>;
}
type Objs = Record<string, { cls: string; slots?: Record<string, unknown[]> }>;

function sketchOf(mm: MM): MetamodelSketch {
    return {
        classes: Object.entries(mm.classes).map(([id, c]) => ({ id, name: id, abstract: !!c.abstract, supers: c.supers ?? [] })),
        references: Object.entries(mm.refs).map(([id, r]) => ({ id, name: id.split('.')[1], owner: r.owner, type: r.type, composition: !!r.comp, aggregation: false })),
        attributes: Object.entries(mm.attrs).map(([id, a]) => ({ id, name: id.split('.')[1], owner: a.owner, type: a.type })),
    };
}

function lookupOf(mm: MM, objs: Objs): Record<string, any> {
    const lookup: Record<string, any> = {};
    for (const [id, c] of Object.entries(mm.classes)) lookup[id] = { className: 'DClass', extends: c.supers ?? [], abstract: !!c.abstract };
    for (const [id, r] of Object.entries(mm.refs)) lookup[id] = { className: 'DReference', type: r.type };
    for (const [id, a] of Object.entries(mm.attrs)) lookup[id] = { className: 'DAttribute', type: a.type };
    for (const [id, o] of Object.entries(objs)) {
        const features: string[] = [];
        for (const [f, values] of Object.entries(o.slots ?? {})) {
            const vid = `v_${id}_${f}`;
            features.push(vid);
            lookup[vid] = { className: 'DValue', instanceof: f, values };
        }
        lookup[id] = { className: 'DObject', instanceof: o.cls, features, name: id };
    }
    return lookup;
}

function viewOf(lookup: Record<string, any>): NetModelView {
    return {
        exists: id => !!lookup[id],
        isInstanceOf: (id, classId) => isKindOf(lookup, id, classId),
        outgoingTransitions: () => [],
        transitionTarget: () => null,
        references: (o, f) => objectReferences(lookup, o, f),
        values: (o, f) => objectSlotValues(lookup, o, f),
    };
}

const TRUE: GuardOracle = () => ({ kind: 'true' });
const NONE: ActionOracle = () => ({ kind: 'ok', assignments: [] });

const markingText = (m: ReadonlyMap<string, number>): string => [...m].sort().map(([p, n]) => `${p}:${n}`).join(',') || '∅';
const setText = (s: ReadonlySet<string> | null | undefined): string => (s ? [...s].sort().join(',') || '∅' : 'null');

/** The bag as the run reads it, the net, the candidates at σ0, the first firing. */
function run(mm: MM, objs: Objs, bag: Record<string, unknown>, raw = false) {
    const lookup = lookupOf(mm, objs);
    const read = raw ? bag : runBag(bag, lookup);
    const stc = netStcFromRoles(read);
    if (!stc) return { stc: null as null, net: null as CompiledNet | null, text: 'no STC' };
    const net = compileNet(stc, viewOf(lookup), 'M', Object.keys(objs));
    const cs = candidates(net, { state: net.initial, event: null }, TRUE);
    let fired = 'no candidate';
    if (cs.candidates.length > 0) {
        const out = step(net, { state: net.initial, event: null }, cs.candidates[0].transition, TRUE, NONE);
        fired = out.kind === 'inadmissible' ? 'inadmissible' : `${cs.candidates[0].transition} ${out.kind} → ${markingText(out.next.state.marking)}`;
    }
    const text = {
        places: setText(net.places), σ0: markingText(net.initial.marking),
        transitions: net.transitions.map(t => `${t.id}(${t.preset.map(a => a.place).join('+')}→${t.postset.map(a => a.place).join('+')}${t.inhibitors.length ? ` ⊸${t.inhibitors.map(a => a.place).join('+')}` : ''})`),
        defects: net.defects.map(d => `${d.code}@${d.element}`),
        final: setText(net.final), accepting: setText(net.accepting), activityFinal: setText(net.activityFinal),
        terminatedAtσ0: cs.terminated, candidates: cs.candidates.map(c => c.transition), fired,
    };
    return { stc, net, text };
}

function verdictOf(profile: SimProfile, bag: Record<string, unknown>, mm: MM, role: RoleId): string {
    const v: BindingVerdicts = bindingVerdicts(profile, bag, sketchOf(mm));
    const c = v[role]?.current;
    return c ? `${c.verdict}${c.why ? ` («${c.why}»)` : ''}` : 'not judged';
}

const P = (id: string): SimProfile => systemProfile(id) as SimProfile;
const withProfile = (id: string, bag: Record<string, unknown>) => ({ simProfile: encodeProfile(P(id)), ...bag });

// ── R5: the control-flow metamodel ──────────────────────────────────────────────────────────────────────────────
// X, Y and Z are unrelated to Node and to Tr; XN, YN, YNI, ZN are Nodes that are also X, Y, Z; ZT a Tr that is also Z.
// Element is a superclass of Node, TrBase of Tr, Root of both: the targets of today's `warn` cases.

const CF: MM = {
    classes: {
        Root: {}, Element: { supers: ['Root'] }, Node: { supers: ['Element'] }, NInit: { supers: ['Node'] },
        TrBase: { supers: ['Root'] }, Tr: { supers: ['TrBase'] },
        X: {}, XN: { supers: ['Node', 'X'] },
        Y: {}, YN: { supers: ['Node', 'Y'] }, YNI: { supers: ['YN', 'NInit'] },
        Z: {}, ZT: { supers: ['Tr', 'Z'] }, ZN: { supers: ['Node', 'Z'] },
    },
    refs: {
        'Node.out': { owner: 'Node', type: 'Tr', comp: true }, 'Node.outZ': { owner: 'Node', type: 'Z', comp: true },
        'Node.outB': { owner: 'Node', type: 'TrBase', comp: true }, 'Node.outR': { owner: 'Node', type: 'Root', comp: true },
        'Tr.next': { owner: 'Tr', type: 'Node' }, 'Tr.nextY': { owner: 'Tr', type: 'Y' }, 'Tr.nextE': { owner: 'Tr', type: 'Element' },
        'Tr.src': { owner: 'Tr', type: 'Node' }, 'Tr.srcY': { owner: 'Tr', type: 'Y' }, 'Tr.srcE': { owner: 'Tr', type: 'Element' },
    },
    attrs: { 'Node.m': { owner: 'Node', type: SKETCH_TYPE.int } },
};
const CF_BAG = { simNode: 'Node', simTransition: 'Tr', simOwnedTransitions: 'Node.out', simNextState: 'Tr.next', simInitial: 'NInit' };

// a, e: Nodes; b: an XN (a Node that is also X); c: an X that is not a Node; d: an Element that is not a Node.
const CLASS_OBJS: Objs = {
    a: { cls: 'NInit', slots: { 'Node.out': ['tab'] } }, b: { cls: 'XN', slots: { 'Node.out': ['tbe'] } },
    c: { cls: 'X' }, d: { cls: 'Element' }, e: { cls: 'Node' },
    tab: { cls: 'Tr', slots: { 'Tr.next': ['b'] } }, tbe: { cls: 'Tr', slots: { 'Tr.next': ['e'] } },
};
// The same model with one reference value outside its declared type: an edge of a into c (X), and one into d (Element).
const NONCONFORMANT: Objs = {
    ...CLASS_OBJS,
    a: { cls: 'NInit', slots: { 'Node.out': ['tab', 'tac', 'tad'] } },
    tac: { cls: 'Tr', slots: { 'Tr.next': ['c'] } }, tad: { cls: 'Tr', slots: { 'Tr.next': ['d'] } },
};

interface ClassCase { role: RoleId; key: string; profile: string }
const CLASS_CASES: ClassCase[] = [
    { role: 'initial', key: 'simInitial', profile: 'flowchart' },
    { role: 'terminal', key: 'simTerminal', profile: 'flowchart' },
    { role: 'accepting', key: 'simAccepting', profile: 'nfa' },
    { role: 'activityFinal', key: 'simActivityFinal', profile: 'flowchart' },
    { role: 'fork', key: 'simFork', profile: 'flowchart' },
    { role: 'join', key: 'simJoin', profile: 'flowchart' },
];

console.log('── R5 subclass test (SUBCLASS_OF), control flow ──');
for (const c of CLASS_CASES) {
    for (const [label, value] of [['ok: XN, a proper kind of Node', 'XN'], ['mixin: X, unrelated to Node, common concrete XN', 'X'], ['today warn: Element, a superclass of Node', 'Element']] as const) {
        const bag = withProfile(c.profile, { ...CF_BAG, [c.key]: value });
        note(`R5 ${c.role} := ${label} verdict`, verdictOf(P(c.profile), bag, CF, c.role));
        note(`R5 ${c.role} := ${value} run`, run(CF, CLASS_OBJS, bag).text);
        if (c.role === 'fork' || c.role === 'join' || c.role === 'terminal') note(`R5 ${c.role} := ${value} run, non-conformant M1 (tac→c, tad→d)`, run(CF, NONCONFORMANT, bag).text);
    }
}
{
    // The checks that pin the readings above.
    const mixInit = run(CF, CLASS_OBJS, withProfile('flowchart', { ...CF_BAG, simInitial: 'X' })).net!;
    check('R5 initial := X: the X that is not a Node gets no token and no defect', !mixInit.initial.marking.has('c') && mixInit.initial.marking.get('b') === 1 && mixInit.defects.length === 0);
    const mixFork = run(CF, CLASS_OBJS, withProfile('flowchart', { ...CF_BAG, simFork: 'X' })).net!;
    check('R5 fork := X, conformant M1: the isolated X is neither a place nor a transition, no defect', !mixFork.places.has('c') && !mixFork.transitions.some(t => t.origin.includes('c')) && mixFork.defects.length === 0);
    const ncFork = run(CF, NONCONFORMANT, withProfile('flowchart', { ...CF_BAG, simFork: 'X' })).net!;
    const ncOk = run(CF, NONCONFORMANT, withProfile('flowchart', { ...CF_BAG, simFork: 'XN' })).net!;
    check('R5 fork := X, non-conformant M1: the edge into the X is pseudo-open where XN gives not-a-place', ncFork.defects.some(d => d.code === 'pseudo-open' && d.element === 'c') && ncOk.defects.some(d => d.code === 'not-a-place' && d.element === 'tac'));
    // Corrected after the first run: the expectation was a pseudo-open on d, measured is the whole net collapsing.
    const warnFork = run(CF, CLASS_OBJS, withProfile('flowchart', { ...CF_BAG, simFork: 'Element' })).net!;
    check('R5 fork := Element (today warn): every Node is a fork, every edge is pseudo-chain, the net has no place and no transition', warnFork.places.size === 0 && warnFork.transitions.length === 0 && warnFork.defects.length > 0 && warnFork.defects.every(d => d.code === 'pseudo-chain'));
}

// ── R5: the Petri metamodel, Inhibitor arc ──────────────────────────────────────────────────────────────────────
const PN: MM = {
    classes: {
        Vertex: { abstract: true }, Pl: { supers: ['Vertex'] }, Tn: { supers: ['Vertex'] },
        ArcBase: {}, Arc: { supers: ['ArcBase'] }, X: {}, XA: { supers: ['Arc', 'X'] },
    },
    refs: { 'Arc.src': { owner: 'Arc', type: 'Vertex' }, 'Arc.tgt': { owner: 'Arc', type: 'Vertex' } },
    attrs: { 'Arc.w': { owner: 'Arc', type: SKETCH_TYPE.int }, 'Pl.m': { owner: 'Pl', type: SKETCH_TYPE.int } },
};
const PN_BAG = {
    simNode: 'Pl', simTransition: 'Tn', simArc: 'Arc', simArcSource: 'Arc.src', simArcTarget: 'Arc.tgt',
    simInitialMarking: 'Pl.m', simArcWeight: 'Arc.w', simBound: '1',
};
// p3 holds a token and an XA arc runs p3 → t1; x is an X that is not an Arc; ab an ArcBase that is not an Arc.
const PN_OBJS: Objs = {
    p1: { cls: 'Pl', slots: { 'Pl.m': [1] } }, p2: { cls: 'Pl', slots: { 'Pl.m': [0] } }, p3: { cls: 'Pl', slots: { 'Pl.m': [1] } },
    t1: { cls: 'Tn' },
    a1: { cls: 'Arc', slots: { 'Arc.src': ['p1'], 'Arc.tgt': ['t1'] } }, a2: { cls: 'Arc', slots: { 'Arc.src': ['t1'], 'Arc.tgt': ['p2'] } },
    ia: { cls: 'XA', slots: { 'Arc.src': ['p3'], 'Arc.tgt': ['t1'] } },
    x: { cls: 'X' }, ab: { cls: 'ArcBase' },
};
console.log('── R5 subclass test (SUBCLASS_OF), Petri: Inhibitor arc ──');
for (const [label, value] of [['ok: XA, a proper kind of Arc', 'XA'], ['mixin: X, unrelated to Arc, common concrete XA', 'X'], ['today warn: ArcBase, a superclass of Arc', 'ArcBase']] as const) {
    const bag = withProfile('petri', { ...PN_BAG, simInhibitorArc: value });
    note(`R5 inhibitorArc := ${label} verdict`, verdictOf(P('petri'), bag, PN, 'inhibitorArc'));
    note(`R5 inhibitorArc := ${value} run`, run(PN, PN_OBJS, bag).text);
}
{
    const mix = run(PN, PN_OBJS, withProfile('petri', { ...PN_BAG, simInhibitorArc: 'X' })).net!;
    check('R5 inhibitorArc := X: the X that is not an Arc is read as an arc and is the compile defect bad-arc', mix.defects.some(d => d.code === 'bad-arc' && d.element === 'x'));
    const warn = run(PN, PN_OBJS, withProfile('petri', { ...PN_BAG, simInhibitorArc: 'ArcBase' })).net!;
    check('R5 inhibitorArc := ArcBase (today warn): the ArcBase that is not an Arc is bad-arc too', warn.defects.some(d => d.code === 'bad-arc' && d.element === 'ab'));
}

// ── R5: the reference-type test (VALUES_OF) ─────────────────────────────────────────────────────────────────────
console.log('── R5 reference-type test (VALUES_OF) ──');
{
    // Next state: t1 into b (a YN, a Node), t2 into y (a Y that is not a Node).
    const objs = (f: string, good: string, other: string, otherCls: string): Objs => ({
        a: { cls: 'NInit', slots: { 'Node.out': ['t1', 't2'] } }, [good]: { cls: good === 'b' ? 'YN' : 'Node' }, [other]: { cls: otherCls },
        t1: { cls: 'Tr', slots: { [f]: [good] } }, t2: { cls: 'Tr', slots: { [f]: [other] } },
    });
    for (const [label, f, o] of [['ok: Tr.next (Node)', 'Tr.next', objs('Tr.next', 'b', 'e', 'Node')],
        ['mixin: Tr.nextY (Y, unrelated to Node, common concrete YN)', 'Tr.nextY', objs('Tr.nextY', 'b', 'y', 'Y')],
        ['today warn: Tr.nextE (Element, wider than Node)', 'Tr.nextE', objs('Tr.nextE', 'b', 'd', 'Element')]] as const) {
        const bag = withProfile('flowchart', { ...CF_BAG, simNextState: f });
        note(`R5 nextState := ${label} verdict`, verdictOf(P('flowchart'), bag, CF, 'nextState'));
        note(`R5 nextState := ${f} run`, run(CF, o, bag).text);
    }
    const mix = run(CF, objs('Tr.nextY', 'b', 'y', 'Y'), withProfile('flowchart', { ...CF_BAG, simNextState: 'Tr.nextY' })).net!;
    check('R5 nextState := Tr.nextY: the edge into a Y that is not a Node is not-a-place, the edge into the YN compiles', mix.defects.some(d => d.code === 'not-a-place' && d.element === 't2') && mix.transitions.some(t => t.id === 't1'));
}
{
    // Source, without Owned transitions: t1 from b (a YNI: a Node, initial, also Y), t2 from y (a Y that is not a Node).
    const objs = (f: string, other: string, otherCls: string): Objs => ({
        a: { cls: 'Node' }, b: { cls: 'YNI' }, [other]: { cls: otherCls },
        t1: { cls: 'Tr', slots: { [f]: ['b'], 'Tr.next': ['a'] } }, t2: { cls: 'Tr', slots: { [f]: [other], 'Tr.next': ['a'] } },
    });
    const { simOwnedTransitions: _drop, ...noOwned } = CF_BAG;
    for (const [label, f, o] of [['ok: Tr.src (Node)', 'Tr.src', objs('Tr.src', 'e', 'Node')],
        ['mixin: Tr.srcY (Y, unrelated to Node, common concrete YN)', 'Tr.srcY', objs('Tr.srcY', 'y', 'Y')],
        ['today warn: Tr.srcE (Element, wider than Node)', 'Tr.srcE', objs('Tr.srcE', 'd', 'Element')]] as const) {
        const bag = withProfile('flowchart', { ...noOwned, simSource: f });
        note(`R5 source := ${label} verdict`, verdictOf(P('flowchart'), bag, CF, 'source'));
        note(`R5 source := ${f} run`, run(CF, o, bag).text);
    }
    const mix = run(CF, objs('Tr.srcY', 'y', 'Y'), withProfile('flowchart', { ...noOwned, simSource: 'Tr.srcY' })).net!;
    check('R5 source := Tr.srcY: the edge from a Y that is not a Node is not-a-place, the edge from the YNI fires', mix.defects.some(d => d.code === 'not-a-place' && d.element === 't2') && mix.transitions.some(t => t.id === 't1'));
}
{
    // Owned transitions: a owns zt (a ZT: a Tr), z (a Z, not a Tr) and zn (a ZN: a Node, also Z, not a Tr).
    const mixObjs: Objs = {
        a: { cls: 'NInit', slots: { 'Node.outZ': ['zt', 'z', 'zn'] } }, b: { cls: 'Node' },
        zt: { cls: 'ZT', slots: { 'Tr.next': ['b'] } }, z: { cls: 'Z' }, zn: { cls: 'ZN' },
    };
    const warnB: Objs = {
        a: { cls: 'NInit', slots: { 'Node.outB': ['tb', 'tbase'] } }, b: { cls: 'Node' },
        tb: { cls: 'Tr', slots: { 'Tr.next': ['b'] } }, tbase: { cls: 'TrBase' },
    };
    const warnR: Objs = {
        a: { cls: 'NInit', slots: { 'Node.outR': ['tr', 'en'] } }, b: { cls: 'Node' },
        tr: { cls: 'Tr', slots: { 'Tr.next': ['b'] } }, en: { cls: 'Node' },
    };
    const okObjs: Objs = { a: { cls: 'NInit', slots: { 'Node.out': ['t1'] } }, b: { cls: 'Node' }, t1: { cls: 'Tr', slots: { 'Tr.next': ['b'] } } };
    for (const [label, f, o] of [['ok: Node.out (Tr)', 'Node.out', okObjs],
        ['mixin: Node.outZ (Z, unrelated to Tr, common concrete ZT)', 'Node.outZ', mixObjs],
        ['today warn: Node.outB (TrBase, wider than Tr)', 'Node.outB', warnB],
        ['today warn: Node.outR (Root, wider than Tr and than Node)', 'Node.outR', warnR]] as const) {
        const bag = withProfile('flowchart', { ...CF_BAG, simOwnedTransitions: f });
        note(`R5 ownedTransitions := ${label} verdict`, verdictOf(P('flowchart'), bag, CF, 'ownedTransitions'));
        note(`R5 ownedTransitions := ${f} run`, run(CF, o, bag).text);
    }
    const mix = run(CF, mixObjs, withProfile('flowchart', { ...CF_BAG, simOwnedTransitions: 'Node.outZ' })).net!;
    check('R5 ownedTransitions := Node.outZ: an owned Z that is not a Tr is an edge with no target (no-target)', mix.defects.some(d => d.code === 'no-target' && d.element === 'z'));
    check('R5 ownedTransitions := Node.outZ: an owned ZN (a Node) is taken as an edge and is no longer a place', !mix.places.has('zn') && mix.defects.some(d => d.code === 'no-target' && d.element === 'zn'));
    const wr = run(CF, warnR, withProfile('flowchart', { ...CF_BAG, simOwnedTransitions: 'Node.outR' })).net!;
    check('R5 ownedTransitions := Node.outR (today warn): an owned Node is taken as an edge too', !wr.places.has('en') && wr.defects.some(d => d.code === 'no-target' && d.element === 'en'));
}

// ── R5D: the four demo metamodels, the candidates the paper's rule would move ───────────────────────────────────
console.log('── R5D the four demo metamodels ──');
{
    type Lookup = Record<string, any>;
    const SCENES = [['scene_1_DemoPEST.jjodel', 'stateMachine'], ['scene_2_DemoPetri.jjodel', 'petri'], ['scene_3_DemoESM.jjodel', 'extendedStateMachine'], ['scene_4_DemoFlowB.jjodel', 'flowchart']];
    const SUB: Partial<Record<RoleId, 'simNode' | 'simArc'>> = { initial: 'simNode', terminal: 'simNode', accepting: 'simNode', activityFinal: 'simNode', fork: 'simNode', join: 'simNode', inhibitorArc: 'simArc' };
    const VAL: Partial<Record<RoleId, 'simNode' | 'simTransition'>> = { ownedTransitions: 'simTransition', source: 'simNode', nextState: 'simNode' };
    let moved = 0;
    for (const [file, preset] of SCENES) {
        const project = JSON.parse(readFileSync(new URL(`./fixtures/${file}`, import.meta.url), 'utf8'));
        const state = JSON.parse(await decompressFromUTF16(project.state));
        const lookup: Lookup = state.idlookup ?? state;
        const mmId: string = project.metamodels[0];
        const mm = lookup[mmId];
        mm._state = { ...(mm._state ?? {}) };
        const profile = P(preset);
        const sketch = sketchOfMetamodel(lookup, mmId);
        const bindings = profileBindings(profile, sketch, mm._state)!;
        const classIds = Object.keys(lookup).filter(id => lookup[id]?.className === 'DClass' && !lookup[id].abstract);
        const first = profilePatch(profile, mm._state, bindings, lookup, classIds);
        if (first.kind !== 'write') throw new Error(`${file}: refused`);
        let bag: Record<string, unknown> = { ...mm._state, ...first.patch };
        const again = profilePatch(profile, mm._state, bindings, lookup, classIds, boundEstimate(lookup, mmId, bag));
        if (again.kind === 'write') bag = { ...mm._state, ...again.patch };
        const v = bindingVerdicts(profile, bag, sketch);
        const cls = new Map(sketch.classes.map(c => [c.id, c]));
        const lineage = (id: string): string[] => {
            const out: string[] = [];
            const q = [id];
            while (q.length) { const c = q.shift()!; if (out.includes(c)) continue; out.push(c); q.push(...(cls.get(c)?.supers ?? [])); }
            return out;
        };
        const isKind = (a: string, b: string) => lineage(a).includes(b);
        const common = (a: string, b: string) => sketch.classes.some(c => !c.abstract && isKind(c.id, a) && isKind(c.id, b));
        const would: string[] = [];
        let judged = 0;
        for (const [role, key] of [...Object.entries(SUB), ...Object.entries(VAL)] as Array<[RoleId, string]>) {
            const compat = v[role];
            const ctx = bag[key];
            if (!compat || typeof ctx !== 'string') continue;
            for (const c of compat.candidates) {
                judged++;
                if (c.verdict !== 'incompatible') continue;
                const target = role in SUB ? c.id : sketch.references.find(r => r.id === c.id)?.type;
                if (!target || !cls.has(target)) continue;
                const parts = c.why.split('; ');
                const only = parts.every(p => p.includes(' is not a kind of ') || p.includes(' does not lead to '));
                if (only && !isKind(target, ctx) && !isKind(ctx, target) && common(target, ctx)) would.push(`${role}: ${c.id}`);
            }
        }
        moved += would.length;
        note(`R5D ${file} (${preset}) candidates judged by the two tests`, { judged, wouldMoveToWarn: would });
    }
    check('R5D: on the four demo metamodels no candidate of the two tests would move', moved === 0, `${moved} would move`);
}

// ── F1: the bound ───────────────────────────────────────────────────────────────────────────────────────────────
console.log('── F1..F7 the seven facts ──');
{
    const base = { simInitial: 'NInit', simOwnedTransitions: 'Node.out', simNextState: 'Tr.next' };
    const cases: Array<[string, unknown]> = [['absent', undefined], ['""', ''], ['1', '1'], ['" 3 "', ' 3 '], ['3 (number)', 3], ['0', '0'], ['-1', '-1'], ['1.5', '1.5'], ['2.0 (number)', 2.0], ['2.5 (number)', 2.5], ['abc', 'abc']];
    const out = cases.map(([l, v]) => `${l} → ${(() => { const s = netStcFromRoles({ ...base, ...(v === undefined ? {} : { simBound: v }) }); return s ? `k=${s.bound}` : 'no STC'; })()}`);
    note('F1 simBound', out);
    check('F1 the bound is 1 when unset; 0, -1, 1.5, 2.5 and abc give no STC', out.join('|') === 'absent → k=1|"" → k=1|1 → k=1|" 3 " → k=3|3 (number) → k=3|0 → no STC|-1 → no STC|1.5 → no STC|2.0 (number) → k=2|2.5 (number) → no STC|abc → no STC');
}
// ── F2: the initial marking ─────────────────────────────────────────────────────────────────────────────────────
{
    const objs: Objs = {
        a: { cls: 'NInit', slots: { 'Node.out': ['t1'] } }, b: { cls: 'Node', slots: { 'Node.m': [2] } }, c: { cls: 'Node', slots: { 'Node.m': ['1'] } },
        d: { cls: 'Node', slots: { 'Node.m': [1] } }, e: { cls: 'Node', slots: { 'Node.m': [1.5] } },
        t1: { cls: 'Tr', slots: { 'Tr.next': ['b'] } },
    };
    const both = run(CF, objs, { ...CF_BAG, simInitialMarking: 'Node.m' }, true).net!;
    note('F2 Initial and Initial marking both set, k=1', { σ0: markingText(both.initial.marking), defects: both.defects.map(d => `${d.code}@${d.element}: ${d.message}`) });
    check('F2 with Initial marking set, Initial is not read: the NInit with no value starts empty', !both.initial.marking.has('a') && both.initial.marking.get('d') === 1);
    check('F2 2 over k=1, the string "1" and 1.5 are initial-over-bound and start empty', ['b', 'c', 'e'].every(p => !both.initial.marking.has(p) && both.defects.some(d => d.code === 'initial-over-bound' && d.element === p)));
    const only = run(CF, objs, CF_BAG, true).net!;
    check('F2 without Initial marking: one token on each instance of Initial', markingText(only.initial.marking) === 'a:1');
}
// ── F3: compile defects ─────────────────────────────────────────────────────────────────────────────────────────
{
    const CFG: MM = {
        classes: { Node: {}, NInit: { supers: ['Node'] }, F: { supers: ['Node'] }, J: { supers: ['Node'] }, Tr: {} },
        refs: { 'Node.out': { owner: 'Node', type: 'Tr', comp: true }, 'Tr.next': { owner: 'Tr', type: 'Node' } },
        attrs: { 'Tr.g': { owner: 'Tr', type: SKETCH_TYPE.string } },
    };
    const bag = { simNode: 'Node', simTransition: 'Tr', simOwnedTransitions: 'Node.out', simNextState: 'Tr.next', simInitial: 'NInit', simFork: 'F', simJoin: 'J', simGuard: 'Tr.g' };
    // The control in every model: k → m, a plain edge that must compile.
    const ctl: Objs = { k: { cls: 'NInit', slots: { 'Node.out': ['tk'] } }, m: { cls: 'Node' }, tk: { cls: 'Tr', slots: { 'Tr.next': ['m'] } } };
    const tr = (next: string, g?: string) => ({ cls: 'Tr', slots: { 'Tr.next': [next], ...(g ? { 'Tr.g': [g] } : {}) } });
    const models: Array<[string, Objs]> = [
        ['else-twice', { ...ctl, a: { cls: 'NInit', slots: { 'Node.out': ['e1', 'e2', 'e3'] } }, b: { cls: 'Node' }, c: { cls: 'Node' }, e1: tr('b', 'else'), e2: tr('c', 'else'), e3: tr('b', 'true') }],
        ['else-position', { ...ctl, a: { cls: 'NInit', slots: { 'Node.out': ['e0'] } }, f: { cls: 'F', slots: { 'Node.out': ['e1', 'e2'] } }, b: { cls: 'Node' }, c: { cls: 'Node' }, e0: tr('f'), e1: tr('b', 'else'), e2: tr('c') }],
        ['pseudo-chain', { ...ctl, a: { cls: 'NInit', slots: { 'Node.out': ['e0'] } }, f: { cls: 'F', slots: { 'Node.out': ['e1'] } }, j: { cls: 'J', slots: { 'Node.out': ['e2'] } }, b: { cls: 'Node' }, e0: tr('f'), e1: tr('j'), e2: tr('b') }],
        ['pseudo-open', { ...ctl, a: { cls: 'NInit', slots: { 'Node.out': ['e0'] } }, f: { cls: 'F' }, e0: tr('f') }],
    ];
    for (const [code, objs] of models) {
        const r = run(CFG, objs, bag, true);
        note(`F3 ${code}`, { defects: r.text === 'no STC' ? 'no STC' : (r.text as any).defects, transitions: (r.text as any).transitions });
        check(`F3 ${code}: the defect is listed and the control edge still compiles`, !!r.net && r.net.defects.some(d => d.code === code) && r.net.transitions.some(t => t.id === 'tk'));
    }
    const pseudoChain = run(CFG, models[2][1], bag, true).net!;
    check('F3 pseudo-chain: the chained edge goes, and both fork and join it left behind become pseudo-open', pseudoChain.defects.filter(d => d.code === 'pseudo-open').length === 2);
    const elsePos = run(CFG, models[1][1], bag, true).net!;
    check('F3 else-position: the whole fork goes, its other edges with it (no transition carries e0 or e2)', !elsePos.transitions.some(t => t.origin.includes('e0') || t.origin.includes('e2')));
    const elseTwice = run(CFG, models[0][1], bag, true).net!;
    check('F3 else-twice: both else edges go, the sibling stays', elseTwice.defects.filter(d => d.code === 'else-twice').length === 2 && elseTwice.transitions.some(t => t.id === 'e3') && !elseTwice.transitions.some(t => t.id === 'e1' || t.id === 'e2'));
    // bad-weight: p1 has no token, its arc into t1 has weight 0.
    const objs: Objs = {
        p1: { cls: 'Pl', slots: { 'Pl.m': [0] } }, p2: { cls: 'Pl', slots: { 'Pl.m': [0] } }, t1: { cls: 'Tn' },
        a1: { cls: 'Arc', slots: { 'Arc.src': ['p1'], 'Arc.tgt': ['t1'], 'Arc.w': [0] } }, a2: { cls: 'Arc', slots: { 'Arc.src': ['t1'], 'Arc.tgt': ['p2'] } },
    };
    const r = run(PN, objs, PN_BAG, true);
    note('F3 bad-weight', r.text);
    check('F3 bad-weight: the arc goes, its transition stays with a smaller preset, and fires from an empty p1', r.net!.defects.some(d => d.code === 'bad-weight' && d.element === 'a1') && (r.text as any).fired === 't1 fired → p2:1');
}
// ── F4: guards and actions that do not parse or lie outside the core ────────────────────────────────────────────
{
    const g = (t: string) => { const c = compileGuard(t); return c.defect ? `${c.defect.reason}: ${c.defect.detail}` : 'no defect'; };
    const a = (t: string) => { const c = compileAction(t); return c?.defect ?? 'no defect'; };
    const guards = { 'x ==': g('x =='), 'now() == 1': g('now() == 1'), 'node.[x] == 1': g('node.[x] == 1'), 'self.[x] == 1': g('self.[x] == 1') };
    const actions = { 'model.[x] :=': a('model.[x] :='), 'model.[x] := now()': a('model.[x] := now()'), 'model.[x] := node.[y]': a('model.[x] := node.[y]'), 'model.[x] := if true then 1': a('model.[x] := if true then 1') };
    note('F4 guards', guards);
    note('F4 actions', actions);
    check('F4 a guard that does not parse, or with a subset error, is a compiled defect', guards['x =='].startsWith('parse-error') && guards['now() == 1'].startsWith('subset') && guards['node.[x] == 1'].startsWith('subset'));
    check('F4 an action carries a compiled defect only when it does not parse or reads node (E-NODE); E-CALL and E-NOELSE do not', actions['model.[x] :='] !== 'no defect' && actions['model.[x] := node.[y]'].startsWith('E-NODE') && actions['model.[x] := now()'] === 'no defect' && actions['model.[x] := if true then 1'] === 'no defect');
}
// ── F5: the outputs of a fused transition ───────────────────────────────────────────────────────────────────────
{
    const M5: MM = {
        classes: { Node: {}, NInit: { supers: ['Node'] }, F: { supers: ['Node'] }, J: { supers: ['Node'] }, Tr: {} },
        refs: { 'Node.out': { owner: 'Node', type: 'Tr', comp: true }, 'Tr.next': { owner: 'Tr', type: 'Node' } },
        attrs: { 'Tr.o': { owner: 'Tr', type: SKETCH_TYPE.string } },
    };
    const tr = (next: string, o: unknown[]) => ({ cls: 'Tr', slots: { 'Tr.next': [next], 'Tr.o': o } });
    const objs: Objs = {
        a: { cls: 'NInit', slots: { 'Node.out': ['e0'] } }, f: { cls: 'F', slots: { 'Node.out': ['e2', 'e1'] } },
        b: { cls: 'Node', slots: { 'Node.out': ['e3'] } }, c: { cls: 'Node', slots: { 'Node.out': ['e4'] } }, j: { cls: 'J', slots: { 'Node.out': ['e5'] } },
        e0: tr('f', ['in']), e1: tr('b', ['x']), e2: tr('c', ['x', 'y']), e3: tr('j', ['p']), e4: tr('j', ['q']), e5: tr('a', ['out']),
    };
    const r = run(M5, objs, { simNode: 'Node', simTransition: 'Tr', simOwnedTransitions: 'Node.out', simNextState: 'Tr.next', simInitial: 'NInit', simFork: 'F', simJoin: 'J', simTransitionOutput: 'Tr.o' }, true);
    const outs = Object.fromEntries([...(r.net!.transitionOutputs ?? new Map())].map(([k, v]) => [k, v]));
    note('F5 fused transitions and their outputs', { transitions: r.net!.transitions.map(t => `${t.id} origin ${t.origin.join(',')}`), outputs: outs });
    check('F5 fork: the edge in first, then the edges out in the order the owner lists them; duplicates kept', JSON.stringify(outs.f) === JSON.stringify(['in', 'x', 'y', 'x']));
    check('F5 join: the edges in, then the edge out', JSON.stringify(outs.j) === JSON.stringify(['p', 'q', 'out']));
}
// ── F6: the declarations, metamodel and model ───────────────────────────────────────────────────────────────────
{
    const rec = (name: string, initial: string, space = 'semantic') => ({ name, metaclass: null, space, domain: space === 'semantic' ? { kind: 'range', min: 0, max: 3 } : null, initial });
    const enc = (attrs: unknown[]) => JSON.stringify({ v: 1, attrs });
    const view = viewOf({});
    const caseOf = (mmRecs: unknown[], mRecs: unknown[]) => {
        const merged = mergeDeclarations(decodeStateAttributes(enc(mmRecs)), decodeStateAttributes(enc(mRecs)));
        const net = compileNet({ shape: 'control-flow', bound: 1, initial: 'NInit', ownedTransitions: 'Node.out', nextState: 'Tr.next' }, view, 'M', [], merged.decls);
        return {
            merged: merged.decls.map(d => `${d.name}=${String(d.initial)}`), mergeDefects: merged.defects.map(d => d.code),
            compileDefects: (net.declarationDefects ?? []).map(d => `${d.code}@${d.element}`), coins: net.initial.attrs.get('M')?.get('coins') ?? net.initial.presentation.get('M')?.get('coins'),
        };
    };
    const over = caseOf([rec('coins', '0')], [rec('coins', '2')]);
    const twoModel = caseOf([], [rec('coins', '1'), rec('coins', '2')]);
    const twoMeta = caseOf([rec('coins', '1'), rec('coins', '2')], []);
    const spaces = caseOf([rec('coins', '1')], [rec('coins', '2', 'presentation')]);
    note('F6 a model global over a metamodel global', over);
    note('F6 two model globals of one name', twoModel);
    note('F6 two metamodel globals of one name', twoMeta);
    note('F6 a model presentation global over a metamodel semantic one', spaces);
    check('F6 the model global replaces the metamodel one by name, no defect', over.merged.join() === 'coins=2' && over.mergeDefects.length === 0 && over.compileDefects.length === 0 && over.coins === 2);
    check('F6 two model globals: the merge keeps both, the compiler keeps the first and lists the second as twice', twoModel.merged.length === 2 && twoModel.mergeDefects.length === 0 && twoModel.compileDefects.join() === 'twice@M' && twoModel.coins === 1);
    check('F6 two metamodel globals: the first holds, the second is twice', twoMeta.compileDefects.join() === 'twice@M' && twoMeta.coins === 1);
    check('F6 a model global of another space replaces the metamodel one with no two-spaces defect', spaces.compileDefects.length === 0 && spaces.merged.join() === 'coins=2');
}
// ── F7: the sources of a transition ─────────────────────────────────────────────────────────────────────────────
{
    const objs: Objs = {
        a: { cls: 'NInit', slots: { 'Node.out': ['e1', 'e2'] } }, b: { cls: 'NInit' }, c: { cls: 'Node' },
        e1: { cls: 'Tr', slots: { 'Tr.next': ['c'] } }, e2: { cls: 'Tr', slots: { 'Tr.src': ['b'], 'Tr.next': ['c'] } }, e3: { cls: 'Tr', slots: { 'Tr.src': ['b'], 'Tr.next': ['a'] } },
    };
    const r = run(CF, objs, { ...CF_BAG, simSource: 'Tr.src' }, true).net!;
    const pre = Object.fromEntries(r.transitions.map(t => [t.id, t.preset.map(x => x.place).join('+')]));
    note('F7 Source and Owned transitions both bound: presets', pre);
    check('F7 per edge: an edge with no Source value takes its owner, a Source value wins over the owner, an unowned edge with a Source compiles', pre.e1 === 'a' && pre.e2 === 'b' && pre.e3 === 'b');
    const fc = P('flowchart');
    const off = (role: RoleId): SimProfile => ({ ...fc, system: false, name: 'Copy', modes: { ...fc.modes, [role]: { mode: 'off', reason: 'probe' } } });
    const both: SimProfile = { ...off('source'), modes: { ...off('source').modes, ownedTransitions: { mode: 'off', reason: 'probe' } } };
    const v = { sourceOff: validateProfile(off('source')).map(d => d.code), ownedOff: validateProfile(off('ownedTransitions')).map(d => d.code), bothOff: validateProfile(both).map(d => d.code) };
    note('F7 validateProfile on a copy of Flowchart', v);
    check('F7 Source off alone is valid, Owned transitions off alone is valid, both off is closureRoleOff', v.sourceOff.length === 0 && v.ownedOff.length === 0 && v.bothOff.join() === 'closureRoleOff');
    note('F7 the modes of Source and Owned transitions in the control-flow system profiles', SYSTEM_PROFILES.filter(p => p.shape === 'controlFlow').map(p => `${p.id}: source ${p.modes.source.mode}, ownedTransitions ${p.modes.ownedTransitions.mode}`));
}

// ── N: the numbers ──────────────────────────────────────────────────────────────────────────────────────────────
console.log('── N the numbers ──');
{
    const groups = new Map<string, number>();
    for (const d of ROLE_CATALOG) groups.set(d.group, (groups.get(d.group) ?? 0) + 1);
    const nonDcn = ROLE_CATALOG.filter(d => d.group !== 'dcn').length;
    note('N roles', { all: ROLE_IDS.length, catalog: ROLE_CATALOG.length, withoutDcn: nonDcn, byGroup: Object.fromEntries(groups) });
    note('N shapes', Object.keys(OTHER_SHAPE_GROUP));
    note('N system profiles', SYSTEM_PROFILES.map(p => `${p.id} (${p.shape})`));
    check('N the paper\'s 28 roles are the catalog without the dcn group', nonDcn === 28, `${nonDcn}`);
    check('N the paper\'s eight profiles are the system profiles without Dynamic classification', SYSTEM_PROFILES.filter(p => p.shape !== 'dcn').length === 8);
}

console.log(failures === 0 ? 'ALL GREEN' : `${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
