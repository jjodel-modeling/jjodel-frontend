/**
 * Edge lanes — separazione dei corridoi condivisi da archi diversi.
 *
 * `applyBundleSpread` distanzia i corridoi degli archi che collegano la **stessa
 * coppia di nodi**, con una funzione continua della posizione dell'ancora. Fra coppie
 * diverse non c'era nulla: misurato il 2026-08-27 sul canvas, 44 coppie di segmenti
 * paralleli sotto gli 8px su 95 segmenti, con minimi a 0,00px
 * (`discovery_2026-08-27_2_dense_diagram_routing.md` §4).
 *
 * Questo modulo assegna a ciascun arco un **unico scostamento** del suo corridoio
 * centrale, calcolato guardando tutti gli archi insieme. Due vincoli lo governano:
 *
 * - **Il tratto d'approccio non si tocca.** I primi e gli ultimi `LANE_APPROACH_RUN`
 *   px di ogni arco escono perpendicolari dall'ancora: spostarli staccherebbe la
 *   linea dal punto d'aggancio. Entrano quindi come **ostacoli fissi**, e sono i
 *   corridoi a scansarli.
 * - **L'ordine è deterministico.** Prima la posizione fisica sull'asse trasversale —
 *   la stessa grandezza su cui `computeSidePositions` ordina le ancore, cosi' i
 *   corridoi si annidano invece di incrociarsi — e a parità l'id dell'arco. Nessuno
 *   dei due dipende dall'ordine di rendering, quindi il tracciato non salta fra un
 *   render e l'altro.
 *
 * Puro: niente React, niente ReactFlow, niente DOM.
 */

import { applyWaypoints, avoidNodeRects, computeManhattanPath, getNodeRect, getSideFromHandle, MIN_APPROACH_RUN, parsePathPoints, treeConnectorPolylines, type NodeRect } from './edgeUtils';
import { computeHandlePositionForNode } from './handlePosition';
import { applyBundleSpread } from '../edges/bundleSpread';
import type { NodePosition } from './portDistribution';

export interface Point {
    x: number;
    y: number;
}

/**
 * Distanza minima fra due segmenti paralleli di archi diversi: e' il criterio.
 *
 * Era 8 fino al 2026-12-11: due corridoi a 8px si leggono come una linea sola
 * (scena Petri, P-2026-12-11-1050). 16 e' la misura scelta nella discovery
 * `discovery_2026-12-11_lane_gap_nesting.md`, con griglie e scene 2010/2250 non peggiori.
 */
export const LANE_MIN_GAP = 16;

/**
 * Passo con cui i pioli della scala si posano: un pixel sopra il criterio.
 *
 * Il criterio chiede `>= LANE_MIN_GAP`, non `>`, e la geometria su cui la scala si calcola e'
 * ricostruita, non letta dal DOM: un residuo sub-pixel basta a far scendere una
 * coppia sotto soglia (misurato: 7,86px). Stesso rimedio, e stessa ragione, di
 * `AVOID_LANE` in `avoidNodeRects`.
 */
const LANE_STEP = LANE_MIN_GAP + 1;

/**
 * Traslazione massima della scala intera per rispettare i limiti dei terminali
 * (P-2026-12-11-1050). Oltre questa misura la scala si allontanerebbe troppo dai
 * tracciati e si torna al clamp per piolo. 9px: il valore misurato nella discovery
 * `discovery_2026-12-11_lane_gap_nesting.md`, senza peggiorare griglie e scene.
 */
const LANE_LADDER_SHIFT_MAX = 9;

/**
 * Lunghezza del tratto d'approccio protetto a ciascun capo. È la sporgenza minima del
 * router, **importata** e non ricopiata: era un 16 letterale accanto a un commento che
 * diceva «coincide con `MIN_APPROACH_RUN`», e ha smesso di coincidere il 2026-08-29,
 * quando quella costante è salita a 24. È il tratto che deve restare perpendicolare
 * all'ancora e che nessun altro segmento può occupare — e, dal 2026-08-29, nemmeno un
 * segmento dello stesso arco (vedi `minOffset`/`maxOffset` in `LaneSegment`).
 */
export const LANE_APPROACH_RUN = MIN_APPROACH_RUN;

/**
 * Sovrapposizione minima, lungo l'asse del segmento, perché due segmenti paralleli
 * contino come «nello stesso corridoio». Sotto questa misura si sfiorano soltanto.
 */
const LANE_MIN_OVERLAP = 8;

/**
 * Approach run, in px, a segment keeps from its anchor when it runs beside a tree segment
 * (P-2026-12-13-1345). A tree's gap is often too narrow for LANE_APPROACH_RUN on both ends
 * and LANE_MIN_GAP from the bar (discovery_2026-12-13_tree_corridor_overlaps.md §3.2).
 */
export const LANE_TREE_APPROACH_RUN = 8;

/**
 * Quanto l'ancora resa sta **fuori** dal bordo del nodo.
 *
 * `computeHandlePositionForNode` restituisce il punto sul bordo; React Flow consegna
 * all'arco il centro dell'handle, che il pool disegna appena fuori. Misurato il
 * 2026-08-27 su tutti e diciotto gli archi della scena densa: `bottom +4`, `top -4`,
 * `left -4`, `right +4`, senza eccezioni. Senza questo scarto la polilinea
 * ricostruita puo' avere una forma diversa da quella resa, e gli indici di segmento
 * finirebbero su un altro segmento.
 */
const ANCHOR_OUTSET = 4;

/** Sposta il punto d'ancoraggio fuori dal bordo, come lo rende il pool di handle. */
function outset(p: Point, side: 'top' | 'right' | 'bottom' | 'left'): Point {
    switch (side) {
        case 'top': return { x: p.x, y: p.y - ANCHOR_OUTSET };
        case 'bottom': return { x: p.x, y: p.y + ANCHOR_OUTSET };
        case 'left': return { x: p.x - ANCHOR_OUTSET, y: p.y };
        case 'right': return { x: p.x + ANCHOR_OUTSET, y: p.y };
    }
}

/** Un segmento in gioco per l'assegnazione delle corsie. */
export interface LaneSegment {
    edgeId: string;
    /** Indice del segmento nella polilinea dell'arco. -1 per gli ostacoli troncati. */
    segmentIndex: number;
    /** true = il segmento corre orizzontale. */
    horizontal: boolean;
    /** Coordinata sull'asse perpendicolare: `y` se orizzontale, `x` se verticale. */
    at: number;
    /** Estremi lungo il proprio asse, ordinati. */
    from: number;
    to: number;
    /** Un ostacolo non si sposta: è un tratto d'approccio, incollato alla sua ancora. */
    fixed: boolean;
    /**
     * Scostamenti estremi ammessi, quando il segmento confina con un tratto terminale.
     *
     * Spostare un segmento interno lo fa scorrere **lungo** l'asse del terminale che
     * gli sta accanto, quindi ne accorcia o allunga la sporgenza. `conflicts` esclude
     * per costruzione le coppie dello stesso arco, cosí l'approccio di un arco non
     * protegge mai i propri segmenti: questi due limiti sono quella protezione.
     * Assenti sui segmenti che non toccano un terminale.
     */
    minOffset?: number;
    maxOffset?: number;
    /**
     * Verso in cui l'arco piega a ciascun capo del segmento, sull'asse perpendicolare:
     * -1, 0 o +1. `turnLo` al capo `from`, `turnHi` al capo `to`. Servono solo
     * all'annidamento dentro un corridoio; assenti sugli ostacoli.
     */
    turnLo?: number;
    turnHi?: number;
    /** A segment of a drawn inheritance tree (bar, trunk or branch): fixed, never shifted. */
    tree?: boolean;
    /**
     * The whole extent of a terminal along its axis (P-2026-12-15-1032), where `from`/`to` keep
     * only its first LANE_APPROACH_RUN. Corridor grouping reads `from`/`to`; the ladder beside a
     * tree and its price read `reach`, so a rung clears the whole terminal.
     */
    reach?: { from: number; to: number };
}

/** Polilinea di un arco, come la catena automatica la produce. */
export interface LaneEdge {
    id: string;
    points: Point[];
    /**
     * A drawn inheritance tree, not an edge (P-2026-12-13-1345): every segment is a fixed
     * occupant the edges keep clear of, and none is ever shifted.
     */
    tree?: boolean;
}

/** Lo scostamento di un segmento, nella forma che `applyWaypoints` sa applicare. */
export interface LaneOffset {
    segmentIndex: number;
    offset: number;
}

/** A node body, as `laneEdgesFromLayout` and `computeLaneShifts` receive it. */
export type LaneRect = { x: number; y: number; width: number; height: number };

/**
 * Gap, in px, a lane shift keeps from a body beside the segment. 0.5 leaves every scene of
 * at most 10 nodes unchanged; 8 moved one of them (discovery_2026-12-11_avoid_above_cap.md §3.4).
 */
const LANE_BODY_CLEARANCE = 0.5;

const axis = (a: Point, b: Point) => ({
    horizontal: Math.abs(b.y - a.y) < Math.abs(b.x - a.x),
    length: Math.abs(b.x - a.x) + Math.abs(b.y - a.y),
});

/**
 * I segmenti che partecipano.
 *
 * **Mobili**: tutti i segmenti *interni*, quelli che non toccano un'ancora. Spostarli
 * perpendicolarmente allunga o accorcia i vicini e lascia i due capi dove sono — è la
 * stessa operazione che il trascinamento di una maniglia compie.
 *
 * **Fissi**: i due tratti d'approccio di ogni arco, troncati a `LANE_APPROACH_RUN`; il
 * tratto intero sta in `reach` (P-2026-12-15-1032).
 * Escono perpendicolari dall'ancora e non si toccano: sono gli altri a scansarli. Un
 * arco a due soli segmenti (una L) contribuisce quindi solo ostacoli.
 */
export function collectLaneSegments(edges: LaneEdge[], rects?: LaneRect[]): LaneSegment[] {
    const out: LaneSegment[] = [];
    // Tree occupants first (P-2026-12-13-1345): the whole drawn tree, every segment fixed.
    for (const e of edges) {
        if (!e.tree) continue;
        for (let i = 1; i < e.points.length; i++) {
            const a = e.points[i - 1], b = e.points[i];
            const { horizontal, length } = axis(a, b);
            if (length < 1) continue;
            out.push({
                edgeId: e.id, segmentIndex: -1, horizontal, at: horizontal ? a.y : a.x,
                from: horizontal ? Math.min(a.x, b.x) : Math.min(a.y, b.y),
                to: horizontal ? Math.max(a.x, b.x) : Math.max(a.y, b.y),
                fixed: true, tree: true,
            });
        }
    }
    const treeSegs = out.slice();
    for (const e of edges) {
        if (e.tree) continue;
        const pts = e.points;
        if (pts.length < 2) continue;
        const nSeg = pts.length - 1;

        for (const end of ['start', 'end'] as const) {
            const a = end === 'start' ? pts[0] : pts[pts.length - 1];
            const b = end === 'start' ? pts[1] : pts[pts.length - 2];
            const { horizontal, length } = axis(a, b);
            if (length < 1) continue;
            const run = Math.min(LANE_APPROACH_RUN, length);
            const along = horizontal
                ? [a.x, a.x + Math.sign(b.x - a.x) * run]
                : [a.y, a.y + Math.sign(b.y - a.y) * run];
            // The whole final segment (P-2026-12-15-1032): beside a tree a rung settled 4.5 px
            // from the part of a terminal past its first LANE_APPROACH_RUN.
            const whole = horizontal ? [a.x, b.x] : [a.y, b.y];
            out.push({
                edgeId: e.id,
                segmentIndex: -1,
                horizontal,
                at: horizontal ? a.y : a.x,
                from: Math.min(along[0], along[1]),
                to: Math.max(along[0], along[1]),
                fixed: true,
                reach: { from: Math.min(whole[0], whole[1]), to: Math.max(whole[0], whole[1]) },
            });
        }

        for (let i = 1; i < nSeg - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            const { horizontal, length } = axis(a, b);
            if (length < 1) continue;
            const at = horizontal ? a.y : a.x;

            // Limiti dai terminali adiacenti. Il segmento 1 condivide `pts[1]` col
            // terminale d'ingresso, l'ultimo mobile condivide `pts[nSeg-1]` con quello
            // d'uscita: scorrendo, ne cambiano la lunghezza. La soglia è
            // `min(MIN_APPROACH_RUN, corsa attuale)` — un terminale già corto non si
            // accorcia oltre, ma non gli si chiede di crescere.
            let minOffset = -Infinity;
            let maxOffset = Infinity;
            // Beside a tree segment the approach run may shrink to LANE_TREE_APPROACH_RUN,
            // so the segment can leave the tree's corridor (P-2026-12-13-1345).
            const lo0 = horizontal ? Math.min(a.x, b.x) : Math.min(a.y, b.y);
            const hi0 = horizontal ? Math.max(a.x, b.x) : Math.max(a.y, b.y);
            const nearTree = treeSegs.some((t) => t.horizontal === horizontal && Math.abs(t.at - at) < LANE_MIN_GAP
                && Math.min(t.to, hi0) - Math.max(t.from, lo0) >= LANE_MIN_OVERLAP);
            const limit = (anchor: Point, joint: Point) => {
                const coord = horizontal ? 'y' as const : 'x' as const;
                const run = Math.abs(joint[coord] - anchor[coord]);
                if (run < 0.5) return;
                const floor = Math.min(nearTree ? LANE_TREE_APPROACH_RUN : LANE_APPROACH_RUN, run);
                // `at` deve restare dalla parte in cui sta ora, ad almeno `floor`.
                if (joint[coord] > anchor[coord]) minOffset = Math.max(minOffset, anchor[coord] + floor - at);
                else maxOffset = Math.min(maxOffset, anchor[coord] - floor - at);
            };
            if (i === 1) limit(pts[0], pts[1]);
            if (i === nSeg - 2) limit(pts[nSeg], pts[nSeg - 1]);

            // Limits from the bodies beside the segment (P-2026-12-11-1935): a shift stops
            // LANE_BODY_CLEARANCE short of a body whose span overlaps the segment's, so the
            // lanes never move a detour back into a node. A body the segment already runs
            // through sets no limit.
            if (rects) {
                const lo = horizontal ? Math.min(a.x, b.x) : Math.min(a.y, b.y);
                const hi = horizontal ? Math.max(a.x, b.x) : Math.max(a.y, b.y);
                for (const r of rects) {
                    const [near, far, a0, a1] = horizontal
                        ? [r.y, r.y + r.height, r.x, r.x + r.width]
                        : [r.x, r.x + r.width, r.y, r.y + r.height];
                    if (a1 <= lo || a0 >= hi) continue;
                    if (at > near && at < far) continue;
                    if (near >= at) maxOffset = Math.min(maxOffset, Math.max(0, near - LANE_BODY_CLEARANCE - at));
                    else minOffset = Math.max(minOffset, Math.min(0, far + LANE_BODY_CLEARANCE - at));
                }
            }

            // Verso della piega ai due capi: dove va l'arco prima di `a` e dopo `b`.
            const cross = horizontal ? 'y' as const : 'x' as const;
            const along = horizontal ? 'x' as const : 'y' as const;
            const turnA = Math.sign(pts[i - 1][cross] - a[cross]);
            const turnB = Math.sign(pts[i + 2][cross] - b[cross]);
            const [turnLo, turnHi] = a[along] <= b[along] ? [turnA, turnB] : [turnB, turnA];

            out.push({
                edgeId: e.id,
                segmentIndex: i,
                horizontal,
                at,
                from: horizontal ? Math.min(a.x, b.x) : Math.min(a.y, b.y),
                to: horizontal ? Math.max(a.x, b.x) : Math.max(a.y, b.y),
                fixed: false,
                minOffset,
                maxOffset,
                turnLo,
                turnHi,
            });
        }
    }
    return out;
}

/** Due segmenti si contendono lo stesso corridoio? */
function conflicts(a: LaneSegment, b: LaneSegment): boolean {
    if (a.horizontal !== b.horizontal) return false;
    if (a.edgeId === b.edgeId) return false;
    if (Math.abs(a.at - b.at) >= LANE_MIN_GAP) return false;
    return Math.min(a.to, b.to) - Math.max(a.from, b.from) >= LANE_MIN_OVERLAP;
}

/** Componenti connesse della relazione «si contendono il corridoio». */
function corridors(segments: LaneSegment[]): LaneSegment[][] {
    const parent = segments.map((_, i) => i);
    const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < segments.length; i++) {
        for (let j = i + 1; j < segments.length; j++) {
            if (conflicts(segments[i], segments[j])) parent[find(i)] = find(j);
        }
    }
    const groups = new Map<number, LaneSegment[]>();
    for (let i = 0; i < segments.length; i++) {
        const root = find(i);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root)!.push(segments[i]);
    }
    return Array.from(groups.values()).filter((g) => g.length > 1);
}

/**
 * The price of placing `movable[k]` at `pos[k]` (P-2026-12-15-1032), against the other segments at
 * their positions before the lanes. `tight` counts the pairs closer than LANE_MIN_GAP that the move
 * creates; `crossings` the crossings it adds minus those it removes, on the moved segment and on
 * the two neighbours it stretches or shortens (a neighbour leaves each end towards `turnLo` /
 * `turnHi`).
 */
function ladderCost(movable: LaneSegment[], pos: number[], segments: LaneSegment[]): { tight: number; crossings: number } {
    const own = new Set(movable);
    let tight = 0, crossings = 0;
    movable.forEach((s, k) => {
        const y = pos[k];
        const d = y - s.at;
        if (Math.abs(d) < 0.01) return;
        const [lo, hi] = d > 0 ? [s.at, y] : [y, s.at];
        for (const seg of segments) {
            if (seg.edgeId === s.edgeId || own.has(seg)) continue;
            const o = { at: seg.at, ...(seg.reach ?? { from: seg.from, to: seg.to }) };
            if (seg.horizontal === s.horizontal) {
                const span = Math.min(s.to, o.to) - Math.max(s.from, o.from);
                if (span >= LANE_MIN_OVERLAP && Math.abs(y - o.at) < LANE_MIN_GAP && Math.abs(s.at - o.at) >= LANE_MIN_GAP) tight++;
                // A neighbour crosses `o` where the stretch [lo, hi] at the joint meets it.
                if (o.at > lo && o.at < hi) {
                    for (const [c, turn] of [[s.from, s.turnLo ?? 0], [s.to, s.turnHi ?? 0]] as const) {
                        if (c > o.from && c < o.to) crossings += turn !== 0 && Math.sign(d) === turn ? -1 : 1;
                    }
                }
            } else if (o.at > s.from && o.at < s.to) {
                const was = s.at > o.from && s.at < o.to;
                const now = y > o.from && y < o.to;
                crossings += Number(now) - Number(was);
            }
        }
    });
    return { tight, crossings };
}

/**
 * Lo scostamento del corridoio centrale, per arco.
 *
 * Ogni corridoio conteso diventa una scala di pioli distanti `LANE_MIN_GAP`, centrata
 * sulla media delle posizioni dei suoi membri spostabili e ordinata per posizione
 * fisica poi per id. Se un piolo cade addosso a un ostacolo, **tutta la scala** trasla
 * dal lato più vicino che li libera tutti: traslare in blocco conserva la spaziatura
 * interna e l'annidamento.
 *
 * Limite dichiarato: quando nessuna traslazione libera gli ostacoli — corridoio
 * saturo fra due approcci — la scala resta dov'è. Si degrada al tracciato di prima
 * invece di produrne uno peggiore, che è la stessa politica di `avoidNodeRects`.
 */
export function assignLanes(segments: LaneSegment[]): Map<string, LaneOffset[]> {
    const shifts = new Map<string, LaneOffset[]>();
    const push = (edgeId: string, o: LaneOffset) => {
        const list = shifts.get(edgeId);
        if (list) list.push(o); else shifts.set(edgeId, [o]);
    };

    const allFixed = segments.filter((s) => s.fixed);
    for (const group of corridors(segments)) {
        const movable = group.filter((s) => !s.fixed);
        if (movable.length === 0) continue;
        const fixed = group.filter((s) => s.fixed);

        // Ordine deterministico: posizione fisica, poi id, poi indice di segmento.
        // Nessuno dei tre dipende dall'ordine di rendering.
        movable.sort((a, b) => (a.at !== b.at ? a.at - b.at
            : a.edgeId !== b.edgeId ? (a.edgeId < b.edgeId ? -1 : 1)
            : a.segmentIndex - b.segmentIndex));

        // Annidamento (P-2026-12-11-1050): chi piega via prima sta dentro, chi prosegue
        // sta fuori, cosí le pieghe non attraversano il corridoio del vicino. `vote(x, y)`
        // > 0 dice che `x` vuole stare dopo `y`: un capo di `x` che cade dentro `y` piega
        // verso +1. Scambi adiacenti solo quando i due voti concordano; l'ordine di
        // partenza e' deterministico, quindi lo e' anche quello d'arrivo.
        const inside = (v: number, o: LaneSegment) => v > o.from + 0.5 && v < o.to - 0.5;
        const vote = (x: LaneSegment, y: LaneSegment) => {
            let v = 0;
            if (inside(x.from, y)) v += x.turnLo ?? 0;
            if (inside(x.to, y)) v += x.turnHi ?? 0;
            if (inside(y.from, x)) v -= y.turnLo ?? 0;
            if (inside(y.to, x)) v -= y.turnHi ?? 0;
            return Math.sign(v);
        };
        for (let pass = 0; pass < movable.length; pass++) {
            let moved = false;
            for (let i = 0; i + 1 < movable.length; i++) {
                if (vote(movable[i], movable[i + 1]) > 0 && vote(movable[i + 1], movable[i]) < 0) {
                    [movable[i], movable[i + 1]] = [movable[i + 1], movable[i]];
                    moved = true;
                }
            }
            if (!moved) break;
        }

        const centre = movable.reduce((acc, s) => acc + s.at, 0) / movable.length;
        const span = (movable.length - 1) * LANE_STEP;
        const ladder = movable.map((_, k) => centre - span / 2 + k * LANE_STEP);

        const overlaps = (a: LaneSegment, b: { from: number; to: number }) =>
            Math.min(a.to, b.to) - Math.max(a.from, b.from) >= LANE_MIN_OVERLAP;
        const blocked = (delta: number) => ladder.some((rung, k) =>
            fixed.some((f) => Math.abs(rung + delta - f.at) < LANE_MIN_GAP && overlaps(movable[k], f)));

        // La scala intera trasla dentro l'intersezione dei limiti di tutti i pioli
        // (`minOffset`/`maxOffset`), cosí nessun piolo viene schiacciato sul vicino dal
        // clamp qui sotto. Solo se l'intersezione esiste e la traslazione necessaria non
        // supera `LANE_LADDER_SHIFT_MAX`; altrimenti si resta al comportamento di prima (base 0,
        // clamp per piolo).
        let lo = -Infinity, hi = Infinity;
        movable.forEach((s, k) => {
            lo = Math.max(lo, (s.minOffset ?? -Infinity) + s.at - ladder[k]);
            hi = Math.min(hi, (s.maxOffset ?? Infinity) + s.at - ladder[k]);
        });
        const base0 = lo <= hi ? Math.min(Math.max(0, lo), hi) : 0;
        const feasible = lo <= hi && Math.abs(base0) <= LANE_LADDER_SHIFT_MAX;
        const base = feasible ? base0 : 0;
        const inRange = (d: number) => !feasible || (d >= lo - 1e-6 && d <= hi + 1e-6);

        let delta = base;
        // Beside a tree (P-2026-12-13-1345) the rungs skip the fixed occupants one by one
        // instead of moving as a block: a bar spans the whole corridor, so no block shift
        // clears it. Each rung climbs from its lower bound to the first position clear of
        // every fixed occupant it overlaps, and the next rung starts LANE_STEP above it.
        // When a rung runs past its upper bound the corridor keeps the block placement.
        //
        // A rung clears every fixed occupant of its orientation, not only those of its group
        // (P-2026-12-15-1032): groups are formed once, on the positions before the lanes, so a
        // terminal 21 px from the tree is outside the group and a rung could land 4.5 px from it.
        // The ladder is built twice, climbing from below and descending from above, and the
        // side with no new pair under LANE_MIN_GAP and fewer crossings wins; ties keep the climb.
        if (fixed.some((f) => f.tree) && blocked(base)) {
            const clash = (y: number, s: LaneSegment) => allFixed.some((f) => f.horizontal === s.horizontal
                && f.edgeId !== s.edgeId && Math.abs(y - f.at) < LANE_MIN_GAP && overlaps(s, f.reach ?? f));
            const minAt = (s: LaneSegment) => s.at + (s.minOffset ?? -Infinity);
            const maxAt = (s: LaneSegment) => s.at + (s.maxOffset ?? Infinity);
            const climb = (): number[] | null => {
                const lo0 = Math.min(...movable.map(minAt));
                if (!Number.isFinite(lo0)) return null;
                const pos: number[] = [];
                let y = Math.max(lo0, centre - span / 2 - LANE_STEP * fixed.length);
                for (const s of movable) {
                    y = Math.max(y, minAt(s));
                    for (let guard = 0; clash(y, s) && guard < 64; guard++) y += 1;
                    if (y > maxAt(s) + 1e-6) return null;
                    pos.push(y);
                    y += LANE_STEP;
                }
                return pos;
            };
            const descend = (): number[] | null => {
                const hi0 = Math.max(...movable.map(maxAt));
                if (!Number.isFinite(hi0)) return null;
                const pos: number[] = new Array(movable.length);
                let y = Math.min(hi0, centre + span / 2 + LANE_STEP * fixed.length);
                for (let k = movable.length - 1; k >= 0; k--) {
                    const s = movable[k];
                    y = Math.min(y, maxAt(s));
                    for (let guard = 0; clash(y, s) && guard < 64; guard++) y -= 1;
                    if (y < minAt(s) - 1e-6) return null;
                    pos[k] = y;
                    y -= LANE_STEP;
                }
                return pos;
            };
            const options = [climb(), descend()]
                .filter((p): p is number[] => p !== null)
                .map((pos) => ({ pos, ...ladderCost(movable, pos, segments) }));
            const kept = options.filter((o) => o.tight === 0);
            kept.sort((a, b) => a.crossings - b.crossings);
            const best = kept[0];
            if (best) {
                movable.forEach((s, k) => {
                    const offset = best.pos[k] - s.at;
                    if (Math.abs(offset) > 0.01) push(s.edgeId, { segmentIndex: s.segmentIndex, offset });
                });
                continue;
            }
        }
        if (blocked(base)) {
            // Si prova a scostare tutta la scala, un passo alla volta e alternando i
            // due versi: vince il primo che libera, cioe' il piu' vicino.
            const tries: number[] = [];
            for (let k = 1; k <= fixed.length + movable.length + 1; k++) {
                tries.push(base + k * LANE_STEP, base - k * LANE_STEP);
            }
            const found = tries.find((d) => inRange(d) && !blocked(d));
            if (found !== undefined) delta = found;
        }

        movable.forEach((s, k) => {
            const raw = ladder[k] + delta - s.at;
            // Il piolo cede al terminale: la scala è un'euristica di leggibilità, la
            // sporgenza d'approccio è un contratto. Un piolo bloccato può ritrovarsi
            // accanto al vicino, e quella coppia torna a contendersi il corridoio.
            const offset = Math.min(Math.max(raw, s.minOffset ?? -Infinity), s.maxOffset ?? Infinity);
            if (Math.abs(offset) > 0.01) push(s.edgeId, { segmentIndex: s.segmentIndex, offset });
        });
    }

    return shifts;
}

/**
 * Scorciatoia: dalle polilinee agli scostamenti, in un passo solo. With `rects`, the node
 * bodies bound each movable segment's shift (see `collectLaneSegments`); without, unchanged.
 */
export function computeLaneShifts(edges: LaneEdge[], rects?: LaneRect[]): Map<string, LaneOffset[]> {
    return assignLanes(collectLaneSegments(edges, rects));
}

/**
 * Applica gli scostamenti di corsia a una polilinea.
 *
 * Delega ad `applyWaypoints`: spostare un segmento interno perpendicolarmente e' la
 * stessa identica operazione, e riusarla garantisce che corsia automatica e
 * trascinamento manuale non possano divergere. Senza scostamenti torna i punti
 * ricevuti **per riferimento**, cosi' una scena senza corsie contese resta
 * byte-identica.
 */
export function applyLaneShifts(points: Point[], offsets: LaneOffset[] | undefined): Point[] {
    if (!offsets || offsets.length === 0) return points;
    return applyWaypoints(points, offsets);
}

// ── Ricostruzione della geometria ─────────────────────────────────────────────

/** Arco come lo vede la distribuzione: id, capi, handle gia' assegnati. */
export interface LaneInputEdge {
    id: string;
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
    type?: string | null;
    /** The edge's data, read only for the pinned anchors that keep an edge out of a tree. */
    data?: unknown;
}

/**
 * Le polilinee su cui assegnare le corsie, ricostruite dalla stessa catena che
 * `UnifiedEdge` percorre: ancore da `computeHandlePositionForNode`, tracciato da
 * `computeManhattanPath`, ventaglio da `applyBundleSpread`, evitamento dei corpi da
 * `avoidNodeRects`.
 *
 * L'evitamento **deve** starci: e' li' che nascono i tracciati lunghi, ed e' fra i
 * loro segmenti interni che si misurano quasi tutti i corridoi contesi. Fermarsi
 * prima darebbe indici di segmento riferiti a una polilinea che non e' quella
 * disegnata.
 *
 * Si ferma invece **prima dei waypoint**, che sono l'ultima parola dell'utente
 * (R-B10) e che `UnifiedEdge` applica dopo le corsie: gli indici restano quindi
 * quelli della polilinea automatica, la stessa che le maniglie usano.
 */
export function laneEdgesFromLayout(
    edges: LaneInputEdge[],
    positions: Map<string, NodePosition>,
    rects: Array<{ x: number; y: number; width: number; height: number }>,
    treeRects?: NodeRect[],
): LaneEdge[] {
    const out: LaneEdge[] = [];
    // With `treeRects` (P-2026-12-13-1345) the inheritance edges of a tree are not lane
    // edges: they are drawn as one tree, whose trunk, bar and branches enter as fixed
    // occupants. `treeRects` are the boxes the branch detours go around, with ids and types.
    const grouped = new Set<string>();
    if (treeRects) {
        const anchorOf = (e: LaneInputEdge, role: 'source' | 'target'): Point | undefined => {
            const nodeId = role === 'source' ? e.source : e.target;
            const handle = role === 'source' ? e.sourceHandle : e.targetHandle;
            const n = positions.get(nodeId);
            const w = n?.width ?? 0, h = n?.height ?? 0;
            if (!n || !handle || !(w > 0 && h > 0)) return undefined;
            const p = computeHandlePositionForNode({
                edges, nodePositions: positions, nodeId, nodeX: n.centerX - w / 2, nodeY: n.centerY - h / 2,
                nodeWidth: w, nodeHeight: h, handleId: handle, role,
            });
            return outset(p, getSideFromHandle(handle));
        };
        const childBottomOf = (id: string) => {
            const n = positions.get(id);
            return n && n.height ? n.centerY + n.height / 2 : undefined;
        };
        for (const t of treeConnectorPolylines(edges, anchorOf, childBottomOf, treeRects)) {
            t.edgeIds.forEach((id) => grouped.add(id));
            for (const points of t.polylines) out.push({ id: `tree_${t.parentId}`, points, tree: true });
        }
    }
    for (const e of edges) {
        if (grouped.has(e.id)) continue;
        const s = positions.get(e.source);
        const t = positions.get(e.target);
        if (!s || !t || !e.sourceHandle || !e.targetHandle) continue;
        if (e.source === e.target) continue;         // self-loop: geometria propria
        const sw = s.width ?? 0, sh = s.height ?? 0;
        const tw = t.width ?? 0, th = t.height ?? 0;
        if (!(sw > 0 && sh > 0 && tw > 0 && th > 0)) continue;

        const common = { edges, nodePositions: positions };
        const sp = computeHandlePositionForNode({
            ...common, nodeId: e.source, nodeX: s.centerX - sw / 2, nodeY: s.centerY - sh / 2,
            nodeWidth: sw, nodeHeight: sh, handleId: e.sourceHandle, role: 'source',
        });
        const tp = computeHandlePositionForNode({
            ...common, nodeId: e.target, nodeX: t.centerX - tw / 2, nodeY: t.centerY - th / 2,
            nodeWidth: tw, nodeHeight: th, handleId: e.targetHandle, role: 'target',
        });
        const ss = getSideFromHandle(e.sourceHandle);
        const ts = getSideFromHandle(e.targetHandle);
        const spOut = outset(sp, ss);
        const tpOut = outset(tp, ts);
        const raw = parsePathPoints(computeManhattanPath(spOut.x, spOut.y, ss, tpOut.x, tpOut.y, ts));
        const spread = e.type === 'inheritance'
            ? raw
            : applyBundleSpread(raw, { x: (s.centerX + t.centerX) / 2, y: (s.centerY + t.centerY) / 2 });
        const routed = e.type === 'inheritance' ? spread : avoidNodeRects(spread, rects as any);
        out.push({ id: e.id, points: routed });
    }
    return out;
}

// ── Registro degli scostamenti ────────────────────────────────────────────────
//
// Gli scostamenti NON viaggiano su `edge.data`. Misurato il 2026-08-27: la sincro
// ricostruisce l'arco da JjOM e preserva **solo** gli handle
// (`useJjomSync.ts:1411-1415`, «Preserve handles from applyDistribution»), quindi
// qualunque campo scritto in `data` da `applyDistribution` viene sostituito al primo
// giro di sincro. Sul canvas M1 la prova e' diretta: le chiavi dell'arco reso sono
// `["referenceName","referenceId"]` e nient'altro.
//
// Il registro a livello di modulo e' lo stesso schema che il codebase usa gia' per i
// tracciati e gli incroci (`registerEdgePath` / `getEdgeCrossings` in `edgeUtils`):
// scritto da chi vede tutti gli archi, letto in render dentro una memo che dipende
// dall'array degli archi. Resta fuori dalla critical zone (CLAUDE.md §3.1).

const laneRegistry = new Map<string, LaneOffset[]>();
/** Cambia a ogni riscrittura: e' la chiave con cui una memo si accorge del giro nuovo. */
let laneRevision = 0;

/** Sostituisce l'intero registro. Ritorna la nuova revisione. */
export function setLaneShifts(shifts: Map<string, LaneOffset[]>): number {
    laneRegistry.clear();
    for (const [id, offsets] of shifts) laneRegistry.set(id, offsets);
    return ++laneRevision;
}

/** Gli scostamenti di un arco, o `undefined` se non ne ha. */
export function getLaneShifts(edgeId: string): LaneOffset[] | undefined {
    return laneRegistry.get(edgeId);
}

/** La revisione corrente del registro. */
export function laneShiftsRevision(): number {
    return laneRevision;
}

/** Svuota il registro. Usato dai test per isolare una prova dall'altra. */
export function clearLaneShifts(): void {
    laneRegistry.clear();
}
