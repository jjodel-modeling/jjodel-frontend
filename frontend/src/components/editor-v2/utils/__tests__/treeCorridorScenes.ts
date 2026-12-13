// Scenes of the overlap audit (P-2026-12-13-1345): the Tiny metamodel of the 2026-12-13 report,
// the scenes of the 2010, 2250, 1050 and 1935 reports, the x-table and the grids. Geometry only.
import { getBaseSide, type NodePosition } from '../portDistribution';
import { chooseEdgeSides } from '../edgeRouting';
import { computeGeometricAnchorsForAllEdges } from '../../hooks/useAutoAnchor';
import { distributeWithApproachSwitch } from '../approachSideSwitch';

export type Pt = { x: number; y: number };
export type Ed = { id: string; source: string; target: string; type: string; sourceHandle: string; targetHandle: string };
export type Pos = Map<string, NodePosition>;
type Box = { x: number; y: number; width: number; height: number };
export const R = (x: number, y: number, w: number, h: number): NodePosition => ({ centerX: x + w / 2, centerY: y + h / 2, width: w, height: h });
export const rectOf = (p: NodePosition): Box => ({ x: p.centerX - p.width! / 2, y: p.centerY - p.height! / 2, width: p.width!, height: p.height! });
export const rectsOf = (pos: Pos) => [...pos.values()].filter(p => p.width && p.height).map(rectOf);
export const S = (id: string, source: string, target: string, sh = 'bottom', th = 'top', type = 'reference'): Ed => ({ id, source, target, type, sourceHandle: sh, targetHandle: th });
export const FSM_EDGES: Ed[] = [
    S('FSM.ownedState', 'FSM', 'State'), S('FSM.initialState', 'FSM', 'State'),
    S('FSM.currentState', 'FSM', 'State'), S('FSM.finalState', 'FSM', 'State'),
    S('FSM.transition', 'FSM', 'Transition'),
    S('State.outgoingTransition', 'State', 'Transition'), S('State.incomingTransition', 'State', 'Transition'),
    S('State.owningFSM', 'State', 'FSM'),
    S('Transition.source', 'Transition', 'State'), S('Transition.target', 'Transition', 'State'),
];
/** Load sides: 'choose' = chooseEdgeSides per edge; 'auto' = computeGeometricAnchorsForAllEdges. */
export function loadSides(edges: Ed[], pos: Pos, how: 'choose' | 'auto'): Ed[] {
    if (how === 'choose') return edges.map(e => {
        if (e.source === e.target) return e;
        const c = chooseEdgeSides(rectOf(pos.get(e.source)!), rectOf(pos.get(e.target)!));
        return { ...e, sourceHandle: c.sourceSide, targetHandle: c.targetSide };
    });
    const nodeRects = new Map([...pos.entries()].map(([id, p]) => [id, { ...rectOf(p), centerX: p.centerX, centerY: p.centerY }]));
    const s = computeGeometricAnchorsForAllEdges(edges.map(e => ({ id: e.id, source: e.source, target: e.target, type: e.type })) as any, nodeRects as any);
    return edges.map(e => {
        const h = s.get(e.id) as { sourceHandle: string; targetHandle: string } | undefined;
        return h ? { ...e, sourceHandle: getBaseSide(h.sourceHandle), targetHandle: getBaseSide(h.targetHandle) } : e;
    });
}

export const applyHandles = (edges: Ed[], h: Map<string, { sourceHandle: string; targetHandle: string }>) =>
    edges.map(e => { const x = h.get(e.id); return x ? { ...e, ...x } : e; });

/** Real distribution: computePortDistribution then the shipped switch (distributeWithApproachSwitch). */
export function distReal(edges: Ed[], pos: Pos): Ed[] {
    return applyHandles(edges, distributeWithApproachSwitch(edges as any, [...pos.keys()], pos).edgeHandles as any);
}
export function crossings(a: Pt[], b: Pt[]): number {
    let n = 0;
    for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
        const [a0, a1, b0, b1] = [a[i - 1], a[i], b[j - 1], b[j]];
        const aH = Math.abs(a0.y - a1.y) < 0.5, bH = Math.abs(b0.y - b1.y) < 0.5;
        if (aH === bH) continue;
        const h = aH ? [a0, a1] : [b0, b1], v = aH ? [b0, b1] : [a0, a1];
        const x = v[0].x, y = h[0].y;
        if (x > Math.min(h[0].x, h[1].x) + 0.5 && x < Math.max(h[0].x, h[1].x) - 0.5 &&
            y > Math.min(v[0].y, v[1].y) + 0.5 && y < Math.max(v[0].y, v[1].y) - 0.5) n++;
    }
    return n;
}

export type Scene = { name: string; pos: Pos; edges: Ed[]; pair?: [string, string]; side?: [string, string] };
const half = (x: number, y: number, w: number, h: number) => R(x / 2, y / 2, w / 2, h / 2);
const fsmShot = (tr: string): Ed[] => FSM_EDGES.map(e => e.id === 'FSM.transition' ? { ...e, sourceHandle: 'right', targetHandle: tr } : e.id === 'State.owningFSM' ? { ...e, sourceHandle: 'top', targetHandle: 'bottom' } : e.source === 'Transition' ? { ...e, sourceHandle: 'top', targetHandle: 'bottom' } : e);

export function scenes(): Scene[] {
    const out: Scene[] = [];
    out.push({ name: 'img1', pos: new Map([['FSM', half(66, 78, 277, 158)], ['State', half(102, 563, 278, 170)], ['Transition', half(138, 1043, 277, 210)]]), edges: fsmShot('top'), side: ['Transition', 'top'] });
    out.push({ name: 'img2', pos: new Map([['FSM', half(66, 78, 277, 158)], ['State', half(102, 563, 278, 170)], ['Transition', half(102, 1010, 278, 210)]]), edges: fsmShot('right'), side: ['Transition', 'right'] });
    // Item 2, Automaton: alphabet (Automaton.bottom -> AlphabetSymbol.top, high run), symbol (Transition.bottom -> AlphabetSymbol.top, low run).
    out.push({
        name: 'automaton',
        pos: new Map([['Automaton', R(-40, 40, 139, 88)], ['State', R(60, 200, 139, 70)], ['Transition', R(-24, 300, 139, 92)], ['AlphabetSymbol', R(146, 420, 139, 80)]]),
        edges: [S('Automaton.alphabet', 'Automaton', 'AlphabetSymbol'), S('Transition.symbol', 'Transition', 'AlphabetSymbol'),
            S('Automaton.states', 'Automaton', 'State', 'bottom', 'top'), S('Automaton.transitions', 'Automaton', 'Transition', 'left', 'left')],
        pair: ['Automaton.alphabet', 'Transition.symbol'], side: ['AlphabetSymbol', 'top'],
    });
    // Item 3, Statemachine: states and signals leave Statemachine.right and turn down.
    out.push({
        name: 'statemachine',
        pos: new Map([['Statemachine', R(20, 25, 139, 60)], ['State', R(130, 190, 139, 80)], ['Signal', R(230, 200, 139, 100)]]),
        edges: [S('Statemachine.states', 'Statemachine', 'State', 'right', 'top'), S('Statemachine.signals', 'Statemachine', 'Signal', 'right', 'top')],
        pair: ['Statemachine.states', 'Statemachine.signals'], side: ['Statemachine', 'right'],
    });
    // Item 4, Petri net: input (PTArc.left -> Place.top, from the far right), output (TPArc.left -> Place.right).
    out.push({
        name: 'petri',
        pos: new Map([['Place', half(113, 580, 277, 120)], ['TPArc', R(418, 20, 139, 100)], ['PTArc', R(600, 220, 139, 83)], ['PetriNet', R(30, 120, 139, 90)]]),
        edges: [S('PTArc.input', 'PTArc', 'Place', 'left', 'top'), S('TPArc.output', 'TPArc', 'Place', 'left', 'right'), S('PetriNet.places', 'PetriNet', 'Place', 'bottom', 'top')],
        pair: ['PTArc.input', 'TPArc.output'], side: ['Place', 'top'],
    });
    // P-2026-12-10-2250 scene 2: AssociationStateState / Transition, a pair of opposite edges.
    out.push({
        name: 'ass',
        pos: new Map([['AssociationStateState', half(247, 1640, 313, 65)], ['Transition', half(215, 362, 278, 65)]]),
        edges: [S('AssociationStateState.transition', 'AssociationStateState', 'Transition', 'top', 'right'),
            S('Transition.associationStateState', 'Transition', 'AssociationStateState', 'bottom', 'right')],
        pair: ['AssociationStateState.transition', 'Transition.associationStateState'], side: ['AssociationStateState', 'top'],
    });
    // Variant with a node between them, so the routes turn near the nodes and run on a right corridor (screenshot shape).
    out.push({
        name: 'ass2',
        pos: new Map([['AssociationStateState', half(247, 1640, 313, 65)], ['Transition', half(215, 362, 278, 65)], ['Middle', half(200, 700, 516, 700)]]),
        edges: [S('AssociationStateState.transition', 'AssociationStateState', 'Transition', 'top', 'right'),
            S('Transition.associationStateState', 'Transition', 'AssociationStateState', 'bottom', 'right')],
        pair: ['AssociationStateState.transition', 'Transition.associationStateState'], side: ['AssociationStateState', 'top'],
    });
    // Same as ass2 with ids that sort associationStateState first: lanes put transition outer, as in the screenshot.
    out.push({
        name: 'ass3',
        pos: new Map([['AssociationStateState', half(247, 1640, 313, 65)], ['Transition', half(215, 362, 278, 65)], ['Middle', half(200, 700, 516, 700)]]),
        edges: [S('e2.transition', 'AssociationStateState', 'Transition', 'top', 'right'),
            S('e1.associationStateState', 'Transition', 'AssociationStateState', 'bottom', 'right')],
        pair: ['e2.transition', 'e1.associationStateState'], side: ['AssociationStateState', 'top'],
    });
    return out;
}

/** The §11 x-table of discovery_2026-12-10_port_approach_order.md: FSM fixture of P-2026-12-10-1325, Transition at T.x. */
export const X_TABLE = [100, 140, 170, 200, 220, 230, 236, 240, 260, 300];
export function xScene(tx: number): Scene {
    return { name: `x${tx}`, pos: new Map([['FSM', R(120, 40, 186, 110)], ['State', R(150, 270, 256, 110)], ['Transition', R(tx, 500, 200, 70)]]), edges: FSM_EDGES };
}
export function grid(n: number, cols: number, seed: number): Scene {
    const pos: Pos = new Map();
    for (let i = 0; i < n; i++) pos.set(`N${i}`, R(80 + (i % cols) * 260, 60 + Math.floor(i / cols) * 200, 160, 80));
    let r = seed;
    const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
    const edges: Ed[] = [];
    for (let k = 0; k < n * 3; k++) {
        const a = Math.floor(rnd() * n), b = Math.floor(rnd() * n);
        if (a === b) continue;
        const pa = pos.get(`N${a}`)!, pb = pos.get(`N${b}`)!;
        const dx = pb.centerX - pa.centerX, dy = pb.centerY - pa.centerY;
        const [sh, th] = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? ['right', 'left'] : ['left', 'right']) : (dy > 0 ? ['bottom', 'top'] : ['top', 'bottom']);
        edges.push(S(`e${k}`, `N${a}`, `N${b}`, sh, th));
    }
    return { name: `grid${n}`, pos, edges };
}



/** Left column as in the screenshot; the rest of a typical Petri metamodel to the right. extra = filler classes. */
export function petriScene(name: string, extra: number, ids: 'plain' | 'swapped' = 'plain'): Scene {
    const pos: Pos = new Map([
        ['PetriNet', half(140, 68, 190, 117)],
        ['ArcPT', half(188, 1028, 190, 122)],
        ['Transition', half(188, 1460, 190, 115)],
        ['ArcTP', half(188, 1925, 190, 115)],
        ['Place', half(620, 1240, 190, 115)],
        ['Arc', half(620, 1700, 190, 100)],
        ['Token', half(620, 800, 190, 90)],
        ['NamedElement', half(620, 300, 190, 90)],
    ]);
    for (let i = 0; i < extra; i++) pos.set(`Extra${i}`, half(1000 + (i % 2) * 300, 200 + Math.floor(i / 2) * 260, 190, 90));
    const tid = ids === 'plain' ? 'PetriNet.transition' : 'a.transition';
    const aid = ids === 'plain' ? 'PetriNet.arcTP' : 'z.arcTP';
    const edges: Ed[] = [
        S(tid, 'PetriNet', 'Transition', 'bottom', 'left'),
        S(aid, 'PetriNet', 'ArcTP', 'bottom', 'left'),
        S('PetriNet.arcPT', 'PetriNet', 'ArcPT', 'bottom', 'top'),
        S('PetriNet.places', 'PetriNet', 'Place', 'right', 'top'),
        S('ArcPT.source', 'ArcPT', 'Place', 'right', 'left'),
        S('ArcPT.target', 'ArcPT', 'Transition', 'bottom', 'top'),
        S('ArcTP.source', 'ArcTP', 'Transition', 'top', 'bottom'),
        S('ArcTP.target', 'ArcTP', 'Place', 'right', 'left'),
        S('Place.tokens', 'Place', 'Token', 'top', 'bottom'),
        S('ArcPT.ext', 'ArcPT', 'Arc', 'right', 'left', 'inheritance'),
        S('ArcTP.ext', 'ArcTP', 'Arc', 'right', 'left', 'inheritance'),
    ];
    return { name, pos, edges, pair: [tid, aid] };
}


const K = (id: string, a: string, b: string): Ed => ({ ...S(id, a, b, 'top', 'bottom'), keep: true } as Ed);
const I = (child: string, parent: string): Ed => S(`inh.${child}`, child, parent, 'top', 'bottom', 'inheritance');

const EXPR_POS: [string, ReturnType<typeof R>][] = [
    ['Expr', R(560, 60, 200, 90)],
    ['UnaryExpr', R(100, 220, 150, 80)],
    ['IntLit', R(300, 220, 140, 70)],
    ['VarRef', R(470, 220, 140, 70)],
    ['BinaryExpr', R(753, 220, 220, 90)],
];
const EXPR_EDGES: Ed[] = [
    I('UnaryExpr', 'Expr'), I('IntLit', 'Expr'), I('VarRef', 'Expr'), I('BinaryExpr', 'Expr'),
    K('UnaryExpr.operand', 'UnaryExpr', 'Expr'), K('BinaryExpr.left', 'BinaryExpr', 'Expr'), K('BinaryExpr.right', 'BinaryExpr', 'Expr'),
];
const STMT_POS: [string, ReturnType<typeof R>][] = [
    ['Stmt', R(420, 510, 180, 80)],
    ['If', R(60, 670, 180, 90)],
    ['While', R(320, 670, 160, 80)],
    ['Skip', R(520, 670, 120, 60)],
    ['Assign', R(680, 670, 160, 80)],
];
const STMT_EDGES: Ed[] = [
    I('If', 'Stmt'), I('While', 'Stmt'), I('Skip', 'Stmt'), I('Assign', 'Stmt'),
    K('If.then', 'If', 'Stmt'), K('If.else', 'If', 'Stmt'), K('While.body', 'While', 'Stmt'),
];
const REST_POS: [string, ReturnType<typeof R>][] = [
    ['Model', R(1080, 60, 140, 60)],
    ['Program', R(1080, 320, 160, 80)],
    ['Var', R(1080, 660, 150, 90)],
    ['Type', R(1300, 660, 110, 70)],
];
const REST_EDGES: Ed[] = [
    S('Model.programs', 'Model', 'Program'), S('Program.vars', 'Program', 'Var'), S('Program.body', 'Program', 'Stmt'),
    S('Assign.target', 'Assign', 'Var'), S('Assign.value', 'Assign', 'Expr'), S('If.cond', 'If', 'Expr'),
    S('While.cond', 'While', 'Expr'), S('VarRef.var', 'VarRef', 'Var'),
];

/** Expr tree alone (5 nodes), Stmt tree alone (5 nodes, shifted up), the whole canvas (14 nodes). */
export function tinyScenes(): Scene[] {
    const stmtOnly: Pos = new Map(STMT_POS.map(([k, p]) => [k, { ...p, centerY: p.centerY - 400 }]));
    return [
        { name: 'tinyExpr', pos: new Map(EXPR_POS), edges: EXPR_EDGES },
        { name: 'tinyStmt', pos: stmtOnly, edges: STMT_EDGES },
        { name: 'tiny', pos: new Map([...EXPR_POS, ...STMT_POS, ...REST_POS]), edges: [...EXPR_EDGES, ...STMT_EDGES, ...REST_EDGES] },
    ];
}


function mm(n: number, seed = 5): Scene {
    const pos: Pos = new Map();
    for (let i = 0; i < n; i++) pos.set(`C${i}`, R(60 + (i % 6) * 240, 60 + Math.floor(i / 6) * 220, 150, 60 + (i * 37) % 70));
    let r = seed; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
    const edges: Ed[] = [];
    for (let k = 0; k < Math.round(n * 1.5); k++) {
        const a = Math.floor(rnd() * n); let b = a + 1 + Math.floor(rnd() * 8); if (b >= n) b = Math.floor(rnd() * a);
        if (a === b) continue;
        const pa = pos.get(`C${a}`)!, pb = pos.get(`C${b}`)!;
        const dx = pb.centerX - pa.centerX, dy = pb.centerY - pa.centerY;
        const [sh, th] = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? ['right', 'left'] : ['left', 'right']) : (dy > 0 ? ['bottom', 'top'] : ['top', 'bottom']);
        edges.push(S(`m${k}`, `C${a}`, `C${b}`, sh, th));
    }
    return { name: `mm${n}`, pos, edges };
}
/** Every scene of the audit, in the order of the report. */
export function allScenes(): Scene[] {
    return [...tinyScenes(), ...scenes(), petriScene('p8', 0), petriScene('p8sw', 0, 'swapped'), petriScene('p12sw', 4, 'swapped'),
        ...X_TABLE.map(xScene), grid(10, 4, 7), grid(20, 5, 3), mm(30), mm(40), grid(40, 8, 11)];
}
