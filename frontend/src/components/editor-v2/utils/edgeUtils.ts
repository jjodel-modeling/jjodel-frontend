/**
 * Edge utility functions for Manhattan routing with rounded corners
 *
 * Phase 6: Side-aware routing - the router now knows which side the edge
 * exits from and enters to, producing clean paths without U-turns.
 */

/** Pre-computed bounding rect for a node, used by tree bar clearance and crossing detection. */
export interface NodeRect {
    id: string;
    type: string;
    rect: Rect;
    parentId?: string;
}

const DETOUR_PADDING = 30; // used only for same-side and backward U-shape routing

/**
 * Sporgenza perpendicolare minima prima della prima svolta e dopo l'ultima.
 *
 * Vive qui, non in `edgeRouting.ts`, perché è il router a doverla rispettare e
 * `edgeRouting` importa da questo modulo (mai il contrario). È il contratto per
 * **entrambi** i capi, source e target, non solo per il lato source della Z: 24px
 * sono la punta della freccia (~9), il raggio del raccordo (4) e un margine. Sotto
 * quella misura la punta si sovrappone all'arco e il raccordo si stringe fino allo
 * spigolo vivo, che è il difetto misurato in produzione.
 *
 * Il contratto si ferma dove la geometria non lo consente: con un varco più stretto
 * di `2 × MIN_APPROACH_RUN` si prende metà del varco per capo, e la degradazione è
 * dichiarata — `min(MIN_APPROACH_RUN, gap/2)`.
 */
export const MIN_APPROACH_RUN = 24;

/**
 * Minimum perpendicular stub length (px) for orthogonal endpoint enforcement.
 *
 * È la stessa misura della sporgenza del router: uno stub più corto rimetterebbe la
 * curva addosso all'ancora proprio nei tracciati che `ensureOrthogonalEndpoints`
 * deve raddrizzare. Un solo valore, una sola sede.
 */
const STUB_LENGTH = MIN_APPROACH_RUN;

/**
 * Sotto questo offset fra le due ancore lo scalino di una Z si sposta **a ridosso del
 * source** invece di stare a metà strada.
 *
 * Misurato il 2026-08-27: con offset di 10px lo scalino a metà strada produce due
 * raccordi da 4px separati da 2px di retta — la S con le due curve quasi a contatto.
 * Spostare lo scalino non separa i due raccordi (ci pensa `interiorStraight` in
 * RoundingPolicy) ma li toglie di mezzo alla corsa lunga, dove si notano.
 */
const TIGHT_JOG = 16;

/**
 * Retta minima da riservare accanto ai marker, prima di qualunque raccordo.
 *
 * Con l'ultimo tratto sotto questa misura il raccordo si stringe fino a sparire: è
 * preferibile uno spigolo vivo a un arco che finisce **sull'**ultimo punto, che è ciò
 * che produce l'uncino sotto la punta della freccia (il marker è `orient="auto"` e
 * prende la tangente dall'arco). Non si applica da sola: la si chiede passando una
 * RoundingPolicy, così il connettore d'ereditarietà resta byte-identico.
 */
export const MARKER_APPROACH_RUN = 12;

export type Side = 'top' | 'right' | 'bottom' | 'left';

/**
 * Extracts the side from a handle ID (e.g., "right-0" → "right").
 */
export function getSideFromHandle(handleId: string | null | undefined): Side {
    if (!handleId) return 'right';
    const base = handleId.split('-')[0];
    if (['top', 'right', 'bottom', 'left'].includes(base)) return base as Side;
    return 'right';
}

/**
 * Removes duplicate and collinear points from a point array.
 * IMPORTANT: Always preserves the first and last points exactly as-is,
 * since they represent the source and target anchor positions on the node border.
 */
function cleanPoints(points: { x: number; y: number }[]): { x: number; y: number }[] {
    if (points.length < 2) return points;

    // Always keep the first and last points exactly as-is
    const first = points[0];
    const last = points[points.length - 1];

    // Remove consecutive duplicates from middle points only
    const deduped: { x: number; y: number }[] = [first];
    for (let i = 1; i < points.length - 1; i++) {
        const prev = deduped[deduped.length - 1];
        if (Math.abs(points[i].x - prev.x) > 0.5 || Math.abs(points[i].y - prev.y) > 0.5) {
            deduped.push(points[i]);
        }
    }
    // Always add the last point even if close to previous
    deduped.push(last);

    // Remove collinear middle points only
    if (deduped.length < 3) return deduped;

    const result: { x: number; y: number }[] = [deduped[0]];
    for (let i = 1; i < deduped.length - 1; i++) {
        const prev = result[result.length - 1];
        const curr = deduped[i];
        const next = deduped[i + 1];

        const collinearX = Math.abs(prev.x - curr.x) < 0.5 && Math.abs(curr.x - next.x) < 0.5;
        const collinearY = Math.abs(prev.y - curr.y) < 0.5 && Math.abs(curr.y - next.y) < 0.5;

        if (!collinearX && !collinearY) {
            result.push(curr);
        }
    }
    result.push(deduped[deduped.length - 1]);

    return result;
}

/**
 * Minimum-segment Manhattan router.
 *
 * Produces the minimum number of segments (1-4) based on the
 * sourceSide/targetSide pair and relative node positions.
 * No forced padding — segments go directly from border to border.
 *
 * Segment counts by case:
 * - Opposite sides, aligned:   1 segment (straight line)
 * - Opposite sides, offset:    3 segments (Z-shape)
 * - Opposite sides, backward:  5 segments (U-detour)
 * - Adjacent sides, clean:     2 segments (L-shape)
 * - Adjacent sides, backward:  3 segments (Z-fallback)
 * - Same side:                 3 segments (U-shape with detour)
 */
export function computeManhattanPath(
    _sourceX: number,
    _sourceY: number,
    sourceSide: Side,
    _targetX: number,
    _targetY: number,
    targetSide: Side,
): string {
    // Mutable copies for snap adjustments
    let sourceX = _sourceX;
    let sourceY = _sourceY;
    let targetX = _targetX;
    let targetY = _targetY;

    const SNAP = 8;

    // Self-loop: identical endpoints
    if (Math.abs(sourceX - targetX) < 1 && Math.abs(sourceY - targetY) < 1) {
        return computeSelfLoopPath(sourceX, sourceY, targetX, targetY);
    }

    // Classify side pair
    const pair = categorizeSidePair(sourceSide, targetSide);

    let points: { x: number; y: number }[];

    switch (pair) {
        case 'opposite-horizontal':
            points = routeOppositeH(sourceX, sourceY, sourceSide, targetX, targetY, SNAP);
            break;
        case 'opposite-vertical':
            points = routeOppositeV(sourceX, sourceY, sourceSide, targetX, targetY, SNAP);
            break;
        case 'same':
            points = routeSameSide(sourceX, sourceY, sourceSide, targetX, targetY);
            break;
        case 'adjacent':
            points = routeAdjacent(sourceX, sourceY, sourceSide, targetX, targetY, targetSide, SNAP);
            break;
    }

    const orthogonal = ensureOrthogonalEndpoints(points, sourceSide, targetSide);
    return pointsToPath(cleanPoints(orthogonal));
}

/**
 * Ascissa (o ordinata) dello scalino di una Z.
 *
 * Lo scalino sta sempre dentro `[from + RUN, to − RUN]`, così **entrambi** i tratti
 * terminali — non solo quello del source — valgono almeno `MIN_APPROACH_RUN`. Dentro
 * l'intervallo il punto medio resta il default; sotto la soglia `TIGHT_JOG` lo
 * scalino scende all'estremo vicino al source, che è il minimo dell'intervallo.
 *
 * Con un varco più stretto di `2 × MIN_APPROACH_RUN` l'intervallo è vuoto: si torna
 * al punto medio, cioè metà varco per capo. È la degradazione dichiarata.
 *
 * @param from   coordinata dell'ancora sorgente sull'asse dello scalino
 * @param to     coordinata dell'ancora destinazione sullo stesso asse
 * @param offset distanza fra le due ancore sull'asse perpendicolare (il jog)
 * @param ascending true quando il tracciato procede verso coordinate crescenti
 */
function tightJogBend(from: number, to: number, offset: number, ascending: boolean): number {
    const mid = (from + to) / 2;
    // Varco troppo stretto per due sporgenze piene: metà varco per capo.
    if (Math.abs(to - from) < 2 * MIN_APPROACH_RUN) return mid;
    if (offset >= TIGHT_JOG) return mid;
    return ascending ? from + MIN_APPROACH_RUN : from - MIN_APPROACH_RUN;
}

function categorizeSidePair(s: Side, t: Side): 'opposite-horizontal' | 'opposite-vertical' | 'same' | 'adjacent' {
    if (s === t) return 'same';
    if ((s === 'right' && t === 'left') || (s === 'left' && t === 'right')) return 'opposite-horizontal';
    if ((s === 'bottom' && t === 'top') || (s === 'top' && t === 'bottom')) return 'opposite-vertical';
    return 'adjacent';
}

/** Opposite horizontal: right→left or left→right */
function routeOppositeH(
    sx: number, sy: number, sSide: Side,
    tx: number, ty: number, snap: number,
): { x: number; y: number }[] {
    const goingRight = sSide === 'right';
    const targetInFront = goingRight ? (tx > sx) : (tx < sx);

    if (targetInFront) {
        // Snap: nearly aligned vertically → straight line
        if (Math.abs(ty - sy) < snap) {
            const avgY = (sy + ty) / 2;
            return [{ x: sx, y: avgY }, { x: tx, y: avgY }];
        }
        // Z-shape: 3 segments, bend at midpoint X — salvo jog ravvicinato, dove lo
        // scalino si sposta a ridosso del source (vedi TIGHT_JOG). Il clamp sul punto
        // medio fa sì che con varchi sotto i 32px il risultato resti quello di sempre.
        const midX = tightJogBend(sx, tx, Math.abs(ty - sy), goingRight);
        return [
            { x: sx, y: sy },
            { x: midX, y: sy },
            { x: midX, y: ty },
            { x: tx, y: ty },
        ];
    } else {
        // Target behind: U-detour (5 segments)
        const detourX = goingRight
            ? Math.max(sx, tx) + DETOUR_PADDING
            : Math.min(sx, tx) - DETOUR_PADDING;
        const midY = (sy + ty) / 2;
        const entryDetourX = goingRight
            ? Math.min(sx, tx) - DETOUR_PADDING
            : Math.max(sx, tx) + DETOUR_PADDING;
        return [
            { x: sx, y: sy },
            { x: detourX, y: sy },
            { x: detourX, y: midY },
            { x: entryDetourX, y: midY },
            { x: entryDetourX, y: ty },
            { x: tx, y: ty },
        ];
    }
}

/** Opposite vertical: bottom→top or top→bottom */
function routeOppositeV(
    sx: number, sy: number, sSide: Side,
    tx: number, ty: number, snap: number,
): { x: number; y: number }[] {
    const goingDown = sSide === 'bottom';
    const targetInFront = goingDown ? (ty > sy) : (ty < sy);

    if (targetInFront) {
        // Snap: nearly aligned horizontally → straight line
        if (Math.abs(tx - sx) < snap) {
            const avgX = (sx + tx) / 2;
            return [{ x: avgX, y: sy }, { x: avgX, y: ty }];
        }
        // Z-shape: 3 segments, bend at midpoint Y — stessa regola del jog ravvicinato
        // dell'omologo orizzontale.
        const midY = tightJogBend(sy, ty, Math.abs(tx - sx), goingDown);
        return [
            { x: sx, y: sy },
            { x: sx, y: midY },
            { x: tx, y: midY },
            { x: tx, y: ty },
        ];
    } else {
        // Target behind: U-detour (5 segments)
        const detourY = goingDown
            ? Math.max(sy, ty) + DETOUR_PADDING
            : Math.min(sy, ty) - DETOUR_PADDING;
        const midX = (sx + tx) / 2;
        const entryDetourY = goingDown
            ? Math.min(sy, ty) - DETOUR_PADDING
            : Math.max(sy, ty) + DETOUR_PADDING;
        return [
            { x: sx, y: sy },
            { x: sx, y: detourY },
            { x: midX, y: detourY },
            { x: midX, y: entryDetourY },
            { x: tx, y: entryDetourY },
            { x: tx, y: ty },
        ];
    }
}

/** Same side: right→right, left→left, top→top, bottom→bottom (U-shape with detour) */
function routeSameSide(
    sx: number, sy: number, side: Side,
    tx: number, ty: number,
): { x: number; y: number }[] {
    switch (side) {
        case 'right': {
            const detourX = Math.max(sx, tx) + DETOUR_PADDING;
            return [{ x: sx, y: sy }, { x: detourX, y: sy }, { x: detourX, y: ty }, { x: tx, y: ty }];
        }
        case 'left': {
            const detourX = Math.min(sx, tx) - DETOUR_PADDING;
            return [{ x: sx, y: sy }, { x: detourX, y: sy }, { x: detourX, y: ty }, { x: tx, y: ty }];
        }
        case 'bottom': {
            const detourY = Math.max(sy, ty) + DETOUR_PADDING;
            return [{ x: sx, y: sy }, { x: sx, y: detourY }, { x: tx, y: detourY }, { x: tx, y: ty }];
        }
        case 'top': {
            const detourY = Math.min(sy, ty) - DETOUR_PADDING;
            return [{ x: sx, y: sy }, { x: sx, y: detourY }, { x: tx, y: detourY }, { x: tx, y: ty }];
        }
    }
}

/** Adjacent sides: L-shape (2 segments) or Z-fallback (3 segments) */
function routeAdjacent(
    sx: number, sy: number, sSide: Side,
    tx: number, ty: number, tSide: Side,
    snap: number,
): { x: number; y: number }[] {
    const sourceHorizontal = (sSide === 'right' || sSide === 'left');

    if (sourceHorizontal) {
        // Source exits horizontally → first segment horizontal, second vertical
        const goingRight = sSide === 'right';
        const targetInDirection = goingRight ? (tx >= sx) : (tx <= sx);

        // Also check target entry direction
        const tGoingDown = tSide === 'bottom';
        const sourceInTargetDirection = tGoingDown ? (sy >= ty) : (sy <= ty);

        // Z-fallback: 3 segments with direction-aware midpoint.
        // Ensure first segment always goes in the correct outward direction
        // of the source side (right → increasing X, left → decreasing X).
        const zFallback = (): { x: number; y: number }[] => {
            const midX = goingRight
                ? Math.max((sx + tx) / 2, sx + DETOUR_PADDING)
                : Math.min((sx + tx) / 2, sx - DETOUR_PADDING);
            return [
                { x: sx, y: sy },
                { x: midX, y: sy },
                { x: midX, y: ty },
                { x: tx, y: ty },
            ];
        };

        if (targetInDirection && sourceInTargetDirection) {
            // Clean L-shape: bend at (tx, sy)
            // Snap if nearly aligned
            if (Math.abs(sy - ty) < snap) {
                const avgY = (sy + ty) / 2;
                return [{ x: sx, y: avgY }, { x: tx, y: avgY }];
            }
            if (Math.abs(sx - tx) < snap) {
                const avgX = (sx + tx) / 2;
                return [{ x: avgX, y: sy }, { x: avgX, y: ty }];
            }
            // La curva cade a `|tx - sx|` dall'ancora sorgente e a `|sy - ty|` da
            // quella di destinazione. Sotto la sporgenza minima la punta della
            // freccia finisce sul raccordo: si ripiega sulla Z, che stacca la prima
            // svolta di DETOUR_PADDING, invece di stringere la L fino allo spigolo.
            if (Math.abs(tx - sx) < MIN_APPROACH_RUN || Math.abs(sy - ty) < MIN_APPROACH_RUN) {
                return zFallback();
            }
            return [{ x: sx, y: sy }, { x: tx, y: sy }, { x: tx, y: ty }];
        }
        return zFallback();
    } else {
        // Source exits vertically → first segment vertical, second horizontal
        const goingDown = sSide === 'bottom';
        const targetInDirection = goingDown ? (ty >= sy) : (ty <= sy);

        // Check target entry direction
        const tGoingRight = tSide === 'right';
        const sourceInTargetDirection = tGoingRight ? (sx >= tx) : (sx <= tx);

        // Z-fallback: 3 segments with direction-aware midpoint.
        // Ensure first segment always goes in the correct outward direction
        // of the source side (bottom → increasing Y, top → decreasing Y).
        const zFallback = (): { x: number; y: number }[] => {
            const midY = goingDown
                ? Math.max((sy + ty) / 2, sy + DETOUR_PADDING)
                : Math.min((sy + ty) / 2, sy - DETOUR_PADDING);
            return [
                { x: sx, y: sy },
                { x: sx, y: midY },
                { x: tx, y: midY },
                { x: tx, y: ty },
            ];
        };

        if (targetInDirection && sourceInTargetDirection) {
            // Clean L-shape: bend at (sx, ty)
            if (Math.abs(sx - tx) < snap) {
                const avgX = (sx + tx) / 2;
                return [{ x: avgX, y: sy }, { x: avgX, y: ty }];
            }
            if (Math.abs(sy - ty) < snap) {
                const avgY = (sy + ty) / 2;
                return [{ x: sx, y: avgY }, { x: tx, y: avgY }];
            }
            // Simmetrica del ramo orizzontale: la curva sta a `|ty - sy|` dal source
            // e a `|sx - tx|` dal target.
            if (Math.abs(ty - sy) < MIN_APPROACH_RUN || Math.abs(sx - tx) < MIN_APPROACH_RUN) {
                return zFallback();
            }
            return [{ x: sx, y: sy }, { x: sx, y: ty }, { x: tx, y: ty }];
        }
        return zFallback();
    }
}

// ============================================
// Orthogonal endpoint enforcement
// ============================================

/** Computes a stub point offset from a handle position in the handle's exit/entry direction. */
function stubPoint(handle: { x: number; y: number }, side: Side): { x: number; y: number } {
    switch (side) {
        case 'right':  return { x: handle.x + STUB_LENGTH, y: handle.y };
        case 'left':   return { x: handle.x - STUB_LENGTH, y: handle.y };
        case 'bottom': return { x: handle.x, y: handle.y + STUB_LENGTH };
        case 'top':    return { x: handle.x, y: handle.y - STUB_LENGTH };
    }
}

/**
 * Builds a full orthogonal path between two points with mandatory stubs at both ends.
 * Used for 2-point paths where fixing one end would invalidate the other.
 */
function buildOrthogonalPath(
    first: { x: number; y: number },
    last: { x: number; y: number },
    sourceSide: Side,
    targetSide: Side,
    sourceH: boolean,
): { x: number; y: number }[] {
    const stubS = stubPoint(first, sourceSide);
    const stubT = stubPoint(last, targetSide);

    const result: { x: number; y: number }[] = [first, stubS];

    // Connect stubs with a Manhattan L-turn if they're not on the same axis
    if (Math.abs(stubS.x - stubT.x) > 0.5 && Math.abs(stubS.y - stubT.y) > 0.5) {
        // Choose corner that avoids creating spikes at endpoints:
        // After horizontal stub → go vertical; after vertical stub → go horizontal.
        if (sourceH) {
            result.push({ x: stubS.x, y: stubT.y });
        } else {
            result.push({ x: stubT.x, y: stubS.y });
        }
    }

    result.push(stubT, last);
    return result;
}

/**
 * Ensures the first and last segments of a Manhattan path are perpendicular
 * to the source/target node sides they connect to.
 *
 * - Top/bottom handles → first/last segment must be vertical
 * - Left/right handles → first/last segment must be horizontal
 *
 * For paths that already have correct alignment, returns the original points unchanged.
 * For paths that need fixing, inserts stub + connector points to enforce orthogonality.
 * The collinear point removal in cleanPoints() naturally merges redundant segments.
 */
function ensureOrthogonalEndpoints(
    points: { x: number; y: number }[],
    sourceSide: Side,
    targetSide: Side,
): { x: number; y: number }[] {
    if (points.length < 2) return points;

    const first = points[0];
    const last = points[points.length - 1];
    const sourceH = sourceSide === 'left' || sourceSide === 'right';
    const targetH = targetSide === 'left' || targetSide === 'right';

    // Check if first segment is already perpendicular to source side
    const second = points[1];
    const startOK = sourceH
        ? Math.abs(first.y - second.y) <= 0.5
        : Math.abs(first.x - second.x) <= 0.5;

    // Check if last segment is already perpendicular to target side
    const prev = points[points.length - 2];
    const endOK = targetH
        ? Math.abs(last.y - prev.y) <= 0.5
        : Math.abs(last.x - prev.x) <= 0.5;

    if (startOK && endOK) return points;

    // For 2-point paths, rebuild entirely with stubs to avoid order-dependency issues
    // (fixing one end of a 2-point path changes the other end's segment)
    if (points.length === 2) {
        return buildOrthogonalPath(first, last, sourceSide, targetSide, sourceH);
    }

    // For 3+ point paths, fix each end independently.
    // Fix end FIRST (inserts near the end), then fix start (inserts near the start).
    // Since they operate on opposite ends of the array, they don't interfere.
    const result = points.map(p => ({ ...p }));

    if (!endOK) {
        const n = result.length;
        const stub = stubPoint(last, targetSide);
        const connector = targetH
            ? { x: stub.x, y: result[n - 2].y }
            : { x: result[n - 2].x, y: stub.y };
        result.splice(n - 1, 0, connector, stub);
    }

    if (!startOK) {
        const stub = stubPoint(first, sourceSide);
        const connector = sourceH
            ? { x: stub.x, y: result[1].y }
            : { x: result[1].x, y: stub.y };
        result.splice(1, 0, stub, connector);
    }

    return result;
}

// ============================================
// OBSTACLE AVOIDANCE (disabled — Phase 7 will replace with A* grid router)
// Functions kept for future reference.
// ============================================

interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * Gets the bounding rectangle for a node, using absolute position if available.
 */
export function getNodeRect(node: any): Rect {
    // Prefer absolute position (handles nested nodes in groups/packages)
    const pos = node.internals?.positionAbsolute ?? node.positionAbsolute ?? node.position;
    return {
        x: pos.x,
        y: pos.y,
        width: node.measured?.width ?? node.width ?? 180,
        height: node.measured?.height ?? node.height ?? 80,
    };
}

/**
 * Checks if a horizontal or vertical segment intersects a rectangle.
 * Only checks axis-aligned segments (Manhattan routing).
 */
function segmentHitsRect(
    x1: number, y1: number,
    x2: number, y2: number,
    rect: Rect,
    margin: number
): boolean {
    const rLeft = rect.x - margin;
    const rRight = rect.x + rect.width + margin;
    const rTop = rect.y - margin;
    const rBottom = rect.y + rect.height + margin;

    if (Math.abs(y1 - y2) < 1) {
        // Horizontal segment
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        return y1 >= rTop && y1 <= rBottom && maxX > rLeft && minX < rRight;
    }

    if (Math.abs(x1 - x2) < 1) {
        // Vertical segment
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);
        return x1 >= rLeft && x1 <= rRight && maxY > rTop && minY < rBottom;
    }

    return false;
}

/**
 * Politica di arrotondamento opzionale, condivisa da `roundManhattanPath` e
 * `buildFinalPath`.
 *
 * Assente (o coi campi a zero) le due funzioni si comportano **esattamente** come
 * prima: è così che il connettore d'ereditarietà, unico altro consumatore, resta
 * byte-identico senza essere toccato.
 */
export interface RoundingPolicy {
    /**
     * Px di retta da riservare accanto ai due capi, prima di qualunque raccordo.
     *
     * Senza questo vincolo il raccordo terminale può consumare **tutto** il segmento
     * finale (`maxR = len`, non `len/2` come per gli interni): l'arco finisce
     * sull'ultimo punto, la `L` successiva è di lunghezza zero e il marker, che è
     * `orient="auto"`, prende la tangente dall'arco. È l'uncino sotto la freccia.
     */
    approachRun?: number;
    /**
     * Frazione di un segmento **interno** che deve restare dritta fra i due raccordi
     * che lo delimitano. 0.5 vuol dire: ogni raccordo si prende al più un quarto del
     * segmento, e metà resta retta.
     *
     * Senza, i due raccordi di un segmento corto si toccano — la S con le due curve
     * a contatto. Non morde sopra `4 × radius` (16px con raggio 4): lì il raggio
     * pieno sta già dentro il quarto disponibile.
     */
    interiorStraight?: number;
}

/**
 * Tetto del raggio su un segmento che confina con un capo del tracciato.
 * Mai oltre metà del segmento (come per gli interni), e mai tanto da mangiare la
 * retta d'approccio richiesta.
 */
function terminalRadiusCap(len: number, approachRun: number): number {
    return Math.max(0, Math.min(len / 2, len - approachRun));
}

/** Tetto del raggio su un segmento interno, secondo la frazione di retta richiesta. */
function interiorRadiusCap(len: number, interiorStraight: number): number {
    return interiorStraight > 0 ? (len * (1 - interiorStraight)) / 2 : len / 2;
}

/**
 * Takes a Manhattan path with straight L segments and adds rounded
 * arcs at every 90-degree corner.
 *
 * @param path - SVG path like "M x y L x y L x y ..."
 * @param radius - Arc radius (default 8px)
 * @param policy - Vincoli opzionali su retta d'approccio e segmenti interni.
 *   Omesso = comportamento storico, byte per byte.
 * @returns SVG path with rounded arcs
 */
export function roundManhattanPath(path: string, radius: number = 4, policy?: RoundingPolicy): string {
    const approachRun = policy?.approachRun ?? 0;
    const interiorStraight = policy?.interiorStraight ?? 0;

    // Parse points from path
    let points: { x: number; y: number }[] = [];
    const commands = path.match(/[ML]\s*[-\d.]+\s+[-\d.]+/g);
    if (!commands) return path;

    for (const cmd of commands) {
        const nums = cmd.match(/[-\d.]+/g);
        if (nums && nums.length >= 2) {
            points.push({ x: parseFloat(nums[0]), y: parseFloat(nums[1]) });
        }
    }

    if (points.length < 3) return path;

    // Pre-processing: remove degenerate (near-zero-length) segments that cause
    // the radius to collapse to 0. Always keep first and last points.
    const cleaned: { x: number; y: number }[] = [points[0]];
    for (let i = 1; i < points.length - 1; i++) {
        const prev = cleaned[cleaned.length - 1];
        const dist = Math.abs(points[i].x - prev.x) + Math.abs(points[i].y - prev.y);
        if (dist >= 1) {
            cleaned.push(points[i]);
        }
    }
    cleaned.push(points[points.length - 1]);
    points = cleaned;

    if (points.length < 3) return pointsToPath(points);

    let d = `M ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length - 1; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const next = points[i + 1];

        // Segment directions
        const dx1 = curr.x - prev.x;
        const dy1 = curr.y - prev.y;
        const dx2 = next.x - curr.x;
        const dy2 = next.y - curr.y;

        // Segment lengths
        const len1 = Math.abs(dx1) + Math.abs(dy1);
        const len2 = Math.abs(dx2) + Math.abs(dy2);

        // Radius cannot exceed half of interior segments, but for the first/last
        // corner we allow the full length of the endpoint segment so the arc
        // doesn't shorten the segment toward the marker.
        // Con una RoundingPolicy i due tetti diventano espliciti: retta riservata
        // accanto ai capi, frazione dritta sugli interni. Senza, le due espressioni
        // sono quelle di sempre.
        const maxR1 = (i === 1)
            ? (approachRun > 0 ? terminalRadiusCap(len1, approachRun) : len1)
            : interiorRadiusCap(len1, interiorStraight);
        const maxR2 = (i === points.length - 2)
            ? (approachRun > 0 ? terminalRadiusCap(len2, approachRun) : len2)
            : interiorRadiusCap(len2, interiorStraight);
        const r = Math.min(radius, maxR1, maxR2);

        if (r < 0.5) {
            // Segment too short for any visible arc
            d += ` L ${curr.x} ${curr.y}`;
            continue;
        }

        // Point before corner (on incoming line)
        const beforeX = curr.x - Math.sign(dx1) * (dx1 !== 0 ? r : 0);
        const beforeY = curr.y - Math.sign(dy1) * (dy1 !== 0 ? r : 0);

        // Point after corner (on outgoing line)
        const afterX = curr.x + Math.sign(dx2) * (dx2 !== 0 ? r : 0);
        const afterY = curr.y + Math.sign(dy2) * (dy2 !== 0 ? r : 0);

        // Determine sweep direction
        const cross = dx1 * dy2 - dy1 * dx2;
        const sweep = cross > 0 ? 1 : 0;

        d += ` L ${beforeX} ${beforeY}`;
        d += ` A ${r} ${r} 0 0 ${sweep} ${afterX} ${afterY}`;
    }

    // Last point
    const last = points[points.length - 1];
    d += ` L ${last.x} ${last.y}`;

    return d;
}

/**
 * Computes a compact self-loop path (Bezier curve) for edges where source === target.
 * The loop exits from the right side and curves back to the top.
 *
 * @param sourceX - Source handle X position
 * @param sourceY - Source handle Y position
 * @param targetX - Target handle X position
 * @param targetY - Target handle Y position
 * @returns SVG path with cubic Bezier curve
 */
export function computeSelfLoopPath(
    sourceX: number,
    sourceY: number,
    targetX: number,
    targetY: number,
): string {
    // Compact loop size
    const size = 30;

    // Control point 1: out to the right from source
    const cp1X = sourceX + size;
    const cp1Y = sourceY - size * 0.5;

    // Control point 2: above the target, coming from the right
    const cp2X = targetX + size * 0.5;
    const cp2Y = targetY - size;

    return `M ${sourceX} ${sourceY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${targetX} ${targetY}`;
}

// Corner-loop geometry for self-references (source === target).
const SELF_LOOP_INSET = 16;        // endpoint distance from the corner, along each side
const SELF_LOOP_SIZE = 24;         // loop protrusion beyond the node border
const SELF_LOOP_RING_STEP = 14;    // inset/size increment for concentric (nested) loops
const SELF_LOOP_LABEL_OFFSET = 10; // diagonal offset of the label from the outer corner
const SELF_LOOP_CARD_OFFSET = 14;  // perpendicular offset of cardinality from the entry segment
const SELF_LOOP_CARD_T = 0.28;     // fraction along the entry segment (p4→p3), near the arrow tip

type SelfLoopCorner = 'TR' | 'BR' | 'BL' | 'TL';

// Corner assignment order, driven by the self-loop ordinal among its siblings.
const SELF_LOOP_CORNER_ORDER: SelfLoopCorner[] = ['TR', 'BR', 'BL', 'TL'];

/**
 * Builds an orthogonal self-loop ("corner loop") that hugs a node corner,
 * rounded with the same rounding as the Manhattan routing.
 *
 * @param rect    node bounding box (from getNodeRect)
 * @param ordinal index of this self-loop among the siblings of the same source
 *                node (deterministic, ordered by edge id)
 * @returns rounded SVG path, a label point at the loop's outer corner, and a
 *          cardinality point near the arrow tip on the inner side of the entry
 */
export function computeSelfLoopCornerPath(
    rect: Rect,
    ordinal: number,
): { path: string; labelPoint: { x: number; y: number }; cardinalityPoint: { x: number; y: number } } {
    const corner = SELF_LOOP_CORNER_ORDER[ordinal % 4];
    const ring = Math.floor(ordinal / 4);

    let inset = SELF_LOOP_INSET + ring * SELF_LOOP_RING_STEP;
    const size = SELF_LOOP_SIZE + ring * SELF_LOOP_RING_STEP;

    // Defensive guard (high rings / small nodes): the endpoint must stay on the side.
    const maxInset = Math.min(rect.width, rect.height) / 2 - 4;
    if (inset > maxInset) inset = Math.max(4, maxInset);

    const left = rect.x;
    const right = rect.x + rect.width;
    const top = rect.y;
    const bottom = rect.y + rect.height;

    // 5 points: P0 = exit (on the first side), P4 = entry with arrow (on the second
    // side). P2 = outer corner of the loop (used for the label).
    let p0: { x: number; y: number };
    let p1: { x: number; y: number };
    let p2: { x: number; y: number };
    let p3: { x: number; y: number };
    let p4: { x: number; y: number };
    let sign: { x: number; y: number };
    switch (corner) {
        case 'TR': // top + right sides
            p0 = { x: right - inset, y: top };
            p1 = { x: right - inset, y: top - size };
            p2 = { x: right + size,  y: top - size };
            p3 = { x: right + size,  y: top + inset };
            p4 = { x: right,         y: top + inset };
            sign = { x: 1, y: -1 };
            break;
        case 'BR': // bottom + right sides
            p0 = { x: right - inset, y: bottom };
            p1 = { x: right - inset, y: bottom + size };
            p2 = { x: right + size,  y: bottom + size };
            p3 = { x: right + size,  y: bottom - inset };
            p4 = { x: right,         y: bottom - inset };
            sign = { x: 1, y: 1 };
            break;
        case 'BL': // bottom + left sides
            p0 = { x: left + inset, y: bottom };
            p1 = { x: left + inset, y: bottom + size };
            p2 = { x: left - size,  y: bottom + size };
            p3 = { x: left - size,  y: bottom - inset };
            p4 = { x: left,         y: bottom - inset };
            sign = { x: -1, y: 1 };
            break;
        case 'TL': // top + left sides
        default:
            p0 = { x: left + inset, y: top };
            p1 = { x: left + inset, y: top - size };
            p2 = { x: left - size,  y: top - size };
            p3 = { x: left - size,  y: top + inset };
            p4 = { x: left,         y: top + inset };
            sign = { x: -1, y: -1 };
            break;
    }

    // Raw orthogonal polyline, then the same rounding as the other edges.
    const raw = `M ${p0.x} ${p0.y} L ${p1.x} ${p1.y} L ${p2.x} ${p2.y} L ${p3.x} ${p3.y} L ${p4.x} ${p4.y}`;
    const path = roundManhattanPath(raw, 4);

    const labelPoint = {
        x: p2.x + sign.x * SELF_LOOP_LABEL_OFFSET,
        y: p2.y + sign.y * SELF_LOOP_LABEL_OFFSET,
    };

    // Cardinality sits near the arrow tip (p4), on the INNER side of the entry
    // segment — opposite the label, which lives at the outer corner. Top corners
    // push it down, bottom corners push it up, always away from the label.
    const isTopCorner = corner === 'TR' || corner === 'TL';
    const cardinalityPoint = {
        x: p4.x + (p3.x - p4.x) * SELF_LOOP_CARD_T,
        y: p4.y + (isTopCorner ? SELF_LOOP_CARD_OFFSET : -SELF_LOOP_CARD_OFFSET),
    };

    return { path, labelPoint, cardinalityPoint };
}

/**
 * Parses points from an SVG path string.
 */
export function parsePathPoints(path: string): { x: number; y: number }[] {
    const points: { x: number; y: number }[] = [];
    const commands = path.match(/[ML]\s*[-\d.]+\s+[-\d.]+/g);
    if (!commands) return points;

    for (const cmd of commands) {
        const nums = cmd.match(/[-\d.]+/g);
        if (nums && nums.length >= 2) {
            points.push({ x: parseFloat(nums[0]), y: parseFloat(nums[1]) });
        }
    }
    return points;
}

/**
 * Splits a multi-move SVG path into separate continuous point arrays.
 * Each M command starts a new sub-path. Only sub-paths with 2+ points are returned.
 */
export function parsePathSubPaths(path: string): { x: number; y: number }[][] {
    if (!path) return [];

    const subPaths: { x: number; y: number }[][] = [];
    const commands = path.match(/[ML]\s*[-\d.]+\s+[-\d.]+/g);
    if (!commands) return [];

    let current: { x: number; y: number }[] = [];

    for (const cmd of commands) {
        const nums = cmd.match(/[-\d.]+/g);
        if (!nums || nums.length < 2) continue;

        const point = { x: parseFloat(nums[0]), y: parseFloat(nums[1]) };

        if (cmd.trimStart().startsWith('M')) {
            if (current.length >= 2) {
                subPaths.push(current);
            }
            current = [point];
        } else {
            current.push(point);
        }
    }

    if (current.length >= 2) {
        subPaths.push(current);
    }

    return subPaths;
}

/**
 * Finds the position for an edge label: the arc-length midpoint of the path
 * (the point at 50% of the total path length). Stable for any polyline,
 * independent of how the orthogonal routing splits it into segments.
 *
 * Also reports the orientation of the segment the midpoint lands on, so callers
 * can nudge the label perpendicular to the line.
 *
 * @param path - SVG path ("M x y L x y L x y ...")
 * @param arcOffset - Signed shift (px) of the anchor along the path: positive
 *   slides toward the target, negative toward the source. Used to de-overlap
 *   bundled parallel edges. Default 0 = exact arc-length midpoint.
 * @returns { x, y, isHorizontal } - Coordinates + orientation of the host segment
 */
export function computeLabelPosition(
    path: string,
    arcOffset: number = 0,
): { x: number; y: number; isHorizontal: boolean } {
    const points = parsePathPoints(path);
    if (points.length < 2) return { x: 0, y: 0, isHorizontal: true };

    const segLen: number[] = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
        const dx = points[i + 1].x - points[i].x;
        const dy = points[i + 1].y - points[i].y;
        const len = Math.sqrt(dx * dx + dy * dy);
        segLen.push(len);
        total += len;
    }
    if (total === 0) return { x: points[0].x, y: points[0].y, isHorizontal: true };

    // Slide the anchor along the path; clamp inside [margin, total - margin] so
    // the role never rides onto an endpoint.
    const margin = Math.min(12, total / 2);
    let remaining = Math.max(margin, Math.min(total - margin, total / 2 + arcOffset));
    for (let i = 0; i < segLen.length; i++) {
        if (remaining <= segLen[i] || i === segLen.length - 1) {
            const p1 = points[i];
            const p2 = points[i + 1];
            const t = segLen[i] === 0 ? 0 : Math.min(1, remaining / segLen[i]);
            const isHorizontal = Math.abs(p2.y - p1.y) < Math.abs(p2.x - p1.x);
            return { x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t, isHorizontal };
        }
        remaining -= segLen[i];
    }
    const mid = points[Math.floor(points.length / 2)];
    return { x: mid.x, y: mid.y, isHorizontal: true };
}

/** Distanza minima della label dagli estremi del segmento che la ospita. */
const LABEL_SEGMENT_MARGIN = 12;

/**
 * Ancora della label sul **punto medio del segmento più lungo** del tracciato.
 *
 * Differisce da `computeLabelPosition`, che prende il punto a metà lunghezza d'arco:
 * su una polilinea a due segmenti i due criteri quasi sempre coincidono, ma su una
 * U-detour a cinque segmenti il punto a metà arco cade sul tratto centrale corto,
 * dove la label non ci sta. Il segmento più lungo è, per definizione, quello che la
 * ospita meglio.
 *
 * A pari lunghezza vince il primo segmento incontrato: l'ordine è deterministico.
 *
 * L'ancora sta **sempre dentro il bounding box del tracciato**, perché sta su un suo
 * segmento; il margine la tiene anche lontana dagli spigoli, così lo scostamento
 * perpendicolare a valle non la porta sopra il raccordo.
 *
 * @param path  tracciato SVG ("M x y L x y ...")
 * @param slide scostamento con segno lungo il segmento ospite: positivo verso la fine
 *   del segmento. Serve a sfalsare le label degli archi in fascio. 0 = punto medio.
 */
export function computeLabelAnchor(
    path: string,
    slide: number = 0,
): { x: number; y: number; isHorizontal: boolean } {
    const points = parsePathPoints(path);
    if (points.length < 2) return { x: 0, y: 0, isHorizontal: true };

    let hostIndex = 0;
    let hostLength = -1;
    for (let i = 0; i < points.length - 1; i++) {
        const len = Math.abs(points[i + 1].x - points[i].x) + Math.abs(points[i + 1].y - points[i].y);
        if (len > hostLength) {
            hostLength = len;
            hostIndex = i;
        }
    }

    const p1 = points[hostIndex];
    const p2 = points[hostIndex + 1];
    if (hostLength <= 0) return { x: p1.x, y: p1.y, isHorizontal: true };

    const isHorizontal = Math.abs(p2.y - p1.y) < Math.abs(p2.x - p1.x);
    const margin = Math.min(LABEL_SEGMENT_MARGIN, hostLength / 2);
    const at = Math.max(margin, Math.min(hostLength - margin, hostLength / 2 + slide));
    const t = at / hostLength;
    return { x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t, isHorizontal };
}

/**
 * Da che parte arriva il tracciato all'ultimo punto, sull'asse **parallelo** al lato
 * d'ingresso. L'ultimo segmento è perpendicolare al lato, quindi il penultimo punto
 * condivide la coordinata con l'ancora: si risale finché non cambia.
 *
 * Ritorna 0 quando il tracciato non dice nulla (retta perfettamente perpendicolare).
 */
export function approachDirection(points: { x: number; y: number }[], axis: 'x' | 'y'): number {
    if (points.length < 2) return 0;
    const end = points[points.length - 1][axis];
    for (let i = points.length - 2; i >= 0; i--) {
        const delta = points[i][axis] - end;
        if (Math.abs(delta) > 0.5) return Math.sign(delta);
    }
    return 0;
}

/**
 * Finds the position for cardinality (near the target).
 * Uses the last segment of the path, offset from the target.
 *
 * @param path - SVG path
 * @param offset - Distance from target (default 25px)
 * @returns { x, y } - Coordinates for cardinality
 */
export function computeCardinalityPosition(
    path: string,
    offset: number = 20
): { x: number; y: number } {
    const points = parsePathPoints(path);
    if (points.length < 2) return { x: 0, y: 0 };

    const last = points[points.length - 1];
    const prev = points[points.length - 2];

    const dx = last.x - prev.x;
    const dy = last.y - prev.y;
    const len = Math.sqrt(dx * dx + dy * dy);

    if (len === 0) return last;

    return {
        x: last.x - (dx / len) * offset,
        y: last.y - (dy / len) * offset,
    };
}

// Distance from the target node border to the cardinality, just outside the box.
export const CARD_BOX_GAP = 8;
// Lateral offset placing the cardinality beside the entry edge (not on top of it).
export const CARD_LINE_GAP = 4;

/**
 * CSS transform anchoring the cardinality just outside the target box at the entry
 * handle. `depthShift` pushes it further out along the entry axis (0 here; 2c uses
 * it for the de-overlap stagger).
 *
 * The cardinality is also shifted laterally so it sits *beside* the entry edge,
 * never on top of it: top → right, bottom → left (vertical edges); right → up,
 * left → down (horizontal edges).
 *
 * `mirror` (slice E, P-2026-09-30-1810) takes the other side of the line, at the same
 * depth: the role name of an end, the multiplicity keeping the side above. Absent or
 * false, the anchor of before.
 */
export function computeCardinalityAnchor(
    targetX: number,
    targetY: number,
    targetSide: Side,
    boxGap: number,
    depthShift: number = 0,
    pathPoints?: { x: number; y: number }[],
    mirror: boolean = false,
): string {
    const gap = boxGap + depthShift;
    const vertical = targetSide === 'top' || targetSide === 'bottom';

    // Verso laterale storico, per lato: top → destra, bottom → sinistra,
    // right → su, left → giù. Resta il default quando il tracciato non è noto o
    // arriva perfettamente perpendicolare.
    const fallback = targetSide === 'top' || targetSide === 'left' ? 1 : -1;
    // Col tracciato in mano si sceglie il fianco **opposto** a quello da cui arriva:
    // è la parte che non collide con la linea.
    const from = pathPoints ? approachDirection(pathPoints, vertical ? 'x' : 'y') : 0;
    const side = from === 0 ? fallback : -from;
    const lateral = mirror ? -side : side;

    // La percentuale di translate segue il verso laterale, altrimenti la scatola
    // scavalcherebbe la linea invece di affiancarla.
    if (vertical) {
        const y = targetSide === 'top' ? targetY - gap : targetY + gap;
        const yPct = targetSide === 'top' ? '-100%' : '0%';
        const xPct = lateral > 0 ? '0%' : '-100%';
        return `translate(${xPct}, ${yPct}) translate(${targetX + lateral * CARD_LINE_GAP}px, ${y}px)`;
    }
    const x = targetSide === 'left' ? targetX - gap : targetX + gap;
    const xPct = targetSide === 'left' ? '-100%' : '0%';
    const yPct = lateral > 0 ? '0%' : '-100%';
    return `translate(${xPct}, ${yPct}) translate(${x}px, ${targetY + lateral * CARD_LINE_GAP}px)`;
}

// === Waypoint Types ===
export interface EdgeWaypoint {
    segmentIndex: number;
    offset: number;
}

export interface SegmentInfo {
    index: number;
    midX: number;
    midY: number;
    isHorizontal: boolean;
}

/**
 * Extracts segment information from a path for waypoint rendering.
 */
export function getPathSegments(path: string): SegmentInfo[] {
    const points = parsePathPoints(path);
    const segments: SegmentInfo[] = [];

    for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        const isH = Math.abs(p2.y - p1.y) < 1;

        segments.push({
            index: i,
            midX: (p1.x + p2.x) / 2,
            midY: (p1.y + p2.y) / 2,
            isHorizontal: isH,
        });
    }

    return segments;
}

/**
 * Applies waypoint offsets to path points.
 *
 * @param points - Array of path points
 * @param waypoints - Array of waypoint offsets
 * @returns Adjusted points with waypoint offsets applied
 */
export function applyWaypoints(
    points: { x: number; y: number }[],
    waypoints: EdgeWaypoint[]
): { x: number; y: number }[] {
    return applyWaypointsWithMap(points, waypoints).points;
}

/**
 * Come `applyWaypoints`, ma ritorna anche la **corrispondenza fra i segmenti in
 * ingresso e quelli in uscita**.
 *
 * Serve alle maniglie. Una maniglia appartiene a un segmento della polilinea che il
 * router ha prodotto — quello che l'indice del waypoint identifica — ma va disegnata
 * dove quel segmento si trova **dopo** la trasformazione. Senza la mappa i due
 * riferimenti divergono appena un waypoint terminale inserisce un punto, e la
 * maniglia finisce a governare un segmento diverso da quello che tocca.
 *
 * `segmentMap[i]` e' l'indice, nella polilinea in uscita, del segmento che in
 * ingresso stava alla posizione `i`. Vale -1 se quel segmento e' degenerato.
 */
export function applyWaypointsWithMap(
    points: { x: number; y: number }[],
    waypoints: EdgeWaypoint[]
): { points: { x: number; y: number }[]; segmentMap: number[] } {
    const identity = () => points.slice(0, Math.max(0, points.length - 1)).map((_, i) => i);
    if (!waypoints || waypoints.length === 0 || points.length < 2) {
        return { points, segmentMap: identity() };
    }

    const nSeg = points.length - 1;
    const offsets = new Map<number, number>();
    for (const wp of waypoints) {
        if (wp.segmentIndex < 0 || wp.segmentIndex >= nSeg) continue;
        if (wp.offset !== 0) offsets.set(wp.segmentIndex, wp.offset);
    }
    if (offsets.size === 0) return { points, segmentMap: identity() };

    const adjusted = points.map((p) => ({ ...p }));
    const horizontal = (i: number) => Math.abs(points[i + 1].y - points[i].y) < 1;

    // 1. Ogni segmento con un waypoint si sposta perpendicolarmente, muovendo
    //    entrambi i suoi estremi: e' il comportamento di sempre, invariato.
    for (const [i, offset] of offsets) {
        const isH = horizontal(i);
        for (const k of [i, i + 1]) {
            if (isH) adjusted[k].y += offset;
            else adjusted[k].x += offset;
        }
    }

    // 2. I segmenti terminali sono l'aggiunta del 2026-08-27 (decisione B). L'ancora
    //    non si muove — spostarla la staccherebbe dal punto d'aggancio — e il tratto
    //    perpendicolare che ne esce va conservato, altrimenti l'arco lascerebbe il
    //    nodo dal verso sbagliato. Il tracciato ci arriva quindi con una gomitata:
    //    la L diventa una Z, e nessun waypoint viene perso per strada.
    const head: { x: number; y: number }[] = [];
    const tail: { x: number; y: number }[] = [];
    let startShift = 0;

    const startOffset = offsets.get(0);
    if (startOffset !== undefined) {
        const isH = horizontal(0);
        const a = points[0];
        const run = isH ? Math.abs(points[1].x - a.x) : Math.abs(points[1].y - a.y);
        const k = Math.min(MIN_APPROACH_RUN, run / 2);
        const heel = isH
            ? { x: a.x + Math.sign(points[1].x - a.x) * k, y: a.y }
            : { x: a.x, y: a.y + Math.sign(points[1].y - a.y) * k };
        head.push({ ...a }, heel, isH ? { x: heel.x, y: heel.y + startOffset } : { x: heel.x + startOffset, y: heel.y });
        startShift = 2;
        adjusted[0] = head[head.length - 1];
    }

    const endOffset = offsets.get(nSeg - 1);
    if (endOffset !== undefined) {
        const isH = horizontal(nSeg - 1);
        const b = points[nSeg];
        const run = isH ? Math.abs(b.x - points[nSeg - 1].x) : Math.abs(b.y - points[nSeg - 1].y);
        const k = Math.min(MIN_APPROACH_RUN, run / 2);
        const toe = isH
            ? { x: b.x + Math.sign(points[nSeg - 1].x - b.x) * k, y: b.y }
            : { x: b.x, y: b.y + Math.sign(points[nSeg - 1].y - b.y) * k };
        tail.push(isH ? { x: toe.x, y: toe.y + endOffset } : { x: toe.x + endOffset, y: toe.y }, toe, { ...b });
        adjusted[nSeg] = tail[0];
    }

    const body = adjusted.slice(startOffset !== undefined ? 1 : 0, endOffset !== undefined ? nSeg : nSeg + 1);
    const out = [...head, ...body, ...tail];
    const segmentMap = Array.from({ length: nSeg }, (_, i) => i + startShift);
    return { points: out, segmentMap };
}

/**
 * Given a node center and the midpoint of a dragged first/last segment,
 * infers which anchor side the edge should use.
 *
 * The direction from node center to segment midpoint determines the side:
 * predominant horizontal → right/left, predominant vertical → bottom/top.
 */
export function inferAnchorSideFromSegment(
    nodeCenterX: number,
    nodeCenterY: number,
    segmentMidX: number,
    segmentMidY: number,
): Side {
    const dx = segmentMidX - nodeCenterX;
    const dy = segmentMidY - nodeCenterY;

    if (Math.abs(dx) >= Math.abs(dy)) {
        return dx >= 0 ? 'right' : 'left';
    } else {
        return dy >= 0 ? 'bottom' : 'top';
    }
}

/**
 * Projects a point onto the closest point on the perimeter of a rectangle.
 * Used by EndpointHandles to constrain drag to the node boundary.
 *
 * Uses closest-point-on-boundary (not ray-from-center) so the handle follows the
 * perimeter freely as the user drags around the node — all 4 sides are reachable.
 */
export function projectToPerimeter(
    mouseX: number,
    mouseY: number,
    rect: { x: number; y: number; width: number; height: number },
): { x: number; y: number; side: Side } {
    const left = rect.x;
    const right = rect.x + rect.width;
    const top = rect.y;
    const bottom = rect.y + rect.height;

    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

    // Candidate closest point on each side (clamped to side extent)
    const candidates: { x: number; y: number; side: Side; dist: number }[] = [
        { x: clamp(mouseX, left, right), y: top, side: 'top',
          dist: Math.hypot(clamp(mouseX, left, right) - mouseX, top - mouseY) },
        { x: clamp(mouseX, left, right), y: bottom, side: 'bottom',
          dist: Math.hypot(clamp(mouseX, left, right) - mouseX, bottom - mouseY) },
        { x: left, y: clamp(mouseY, top, bottom), side: 'left',
          dist: Math.hypot(left - mouseX, clamp(mouseY, top, bottom) - mouseY) },
        { x: right, y: clamp(mouseY, top, bottom), side: 'right',
          dist: Math.hypot(right - mouseX, clamp(mouseY, top, bottom) - mouseY) },
    ];

    candidates.sort((a, b) => a.dist - b.dist);
    return { x: candidates[0].x, y: candidates[0].y, side: candidates[0].side };
}

/**
 * Converts an array of points to an SVG path string.
 */
export function pointsToPath(points: { x: number; y: number }[]): string {
    if (points.length === 0) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
        d += ` L ${points[i].x} ${points[i].y}`;
    }
    return d;
}

// ============================================
// Port Distribution — delegates to shared portDistribution.ts
// ============================================

import { computePortDistribution, type NodePosition } from './portDistribution';
import { distributeWithApproachSwitch } from './approachSideSwitch';

/**
 * Wrapper: computes distributed (indexed) handle IDs for edges.
 * Delegates to the shared computePortDistribution which is also used by DynamicHandles.
 */
export function computeDistributedHandles(
    edges: { id: string; source: string; target: string; type?: string; sourceHandle?: string | null; targetHandle?: string | null }[],
    nodePositions?: Map<string, NodePosition>,
): Map<string, { sourceHandle: string; targetHandle: string }> {
    const nodeIdSet = new Set<string>();
    for (const e of edges) {
        nodeIdSet.add(e.source);
        nodeIdSet.add(e.target);
    }
    const { edgeHandles } = distributeWithApproachSwitch(edges, Array.from(nodeIdSet), nodePositions);
    return edgeHandles;
}

// ============================================
// Tree Connector — shared rendering for inheritance fan-in
// ============================================

export interface TreeBranch {
    /** Center X of child node's top (or bottom) handle */
    childX: number;
    /** Y coordinate of child node's source handle */
    childY: number;
    /** Y of the child's bottom edge. Read only for a child not below the parent's
     *  handle: the bus then runs under it (see TREE_BUS_DROP). */
    childBottom?: number;
    /** Edge ID for this branch */
    edgeId: string;
    /** Node ID of the child. Read only by the detour: a branch never avoids its own box. */
    childId?: string;
    /** Xs of the other edge ends on the child's branch side, at `childY`. Read only by the
     *  detour: with a column on each side it takes the one whose jog crosses fewer of them
     *  (P-2026-12-17-0820). */
    ports?: number[];
}

export interface TreeChildBox {
    /** Absolute X of the child's left edge (positionAbsolute, not the parent-relative position). */
    x: number;
    /** Absolute Y of the child's top edge. */
    y: number;
    /** Measured width — the rendered one, never a placeholder. */
    width: number;
    /** Measured height. */
    height: number;
}

/** Last-resort size, for a child the canvas has not measured yet. */
export const TREE_CHILD_FALLBACK_SIZE = { width: 180, height: 80 };

/**
 * The box a branch is anchored on, resolved from what the canvas knows about the
 * child, in this order: measured size, declared size, fallback.
 *
 * It always returns a box, and that is the contract: every child of the tree gets
 * a branch to the bus whatever the canvas knows about it. Returning nothing for an
 * unmeasured child drops it from the connector — its branch is not drawn AND the
 * bus stops at the remaining children — which is a worse failure than a branch
 * momentarily anchored on a fallback width and corrected on the next measure.
 */
export function treeChildBox(input: {
    x: number;
    y: number;
    measuredWidth?: number;
    measuredHeight?: number;
    declaredWidth?: number | null;
    declaredHeight?: number | null;
}): TreeChildBox {
    return {
        x: input.x,
        y: input.y,
        width: input.measuredWidth ?? input.declaredWidth ?? TREE_CHILD_FALLBACK_SIZE.width,
        height: input.measuredHeight ?? input.declaredHeight ?? TREE_CHILD_FALLBACK_SIZE.height,
    };
}

/**
 * Where a child's branch leaves its box: the centre of the side that faces the
 * parent. Centre of the SIDE, so the branch reads as the axis of the node, and it
 * has to come from the measured width — a fixed default puts the line off-centre
 * on every node that is not exactly that wide.
 */
export function treeBranchAnchor(box: TreeChildBox, side: string): { x: number; y: number } {
    return {
        x: box.x + box.width / 2,
        y: side === 'top' ? box.y : box.y + box.height,
    };
}

/**
 * Whether an inheritance edge joins its parent's tree, with the same test as the group
 * filter of `useTreeLayout` (hooks/useTreeLayout.ts:91-98): an anchor pinned to a side
 * other than the child's top or the parent's bottom keeps the edge out of the tree.
 * The lanes pass reads it to rebuild the same groups (P-2026-12-13-1345).
 */
export function isTreeGroupMember(edge: { type?: string | null; data?: unknown }): boolean {
    if (edge.type !== 'inheritance') return false;
    const data = edge.data as { sourceAnchor?: { mode?: string; side?: string }; targetAnchor?: { mode?: string; side?: string } } | undefined;
    if (data?.sourceAnchor?.mode === 'pinned' && data.sourceAnchor.side !== 'top') return false;
    if (data?.targetAnchor?.mode === 'pinned' && data.targetAnchor.side !== 'bottom') return false;
    return true;
}

/**
 * The drawn tree of every parent with two or more grouped inheritance edges, as
 * polylines in canvas coordinates: the trunk and each sub-path of bar and branches,
 * all from `computeTreeConnectorPath` with the arguments `useTreeLayout` passes it
 * (no bar obstacles, the parent and its children excluded, detours around `rects`).
 * Anchors come from `anchorOf`, so the caller decides how a handle is placed.
 * Groups are sorted by edge id and the first one is the primary, as in `useTreeLayout`.
 */
export function treeConnectorPolylines<E extends { id: string; source: string; target: string; type?: string | null; data?: unknown }>(
    edges: E[],
    anchorOf: (edge: E, role: 'source' | 'target') => { x: number; y: number } | undefined,
    childBottomOf: (nodeId: string) => number | undefined,
    rects: NodeRect[],
): { parentId: string; edgeIds: string[]; polylines: { x: number; y: number }[][] }[] {
    const groups = new Map<string, E[]>();
    for (const e of edges) {
        if (!isTreeGroupMember(e)) continue;
        const g = groups.get(e.target);
        if (g) g.push(e); else groups.set(e.target, [e]);
    }
    const out: { parentId: string; edgeIds: string[]; polylines: { x: number; y: number }[][] }[] = [];
    for (const [parentId, group] of groups) {
        if (group.length < 2) continue;
        group.sort((a, b) => a.id.localeCompare(b.id));
        const parent = anchorOf(group[0], 'target');
        if (!parent) continue;
        const branches: TreeBranch[] = [];
        for (const e of group) {
            const a = anchorOf(e, 'source');
            if (!a) continue;
            // The other edge ends on the child's branch side, as useTreeLayout collects them.
            const ports: number[] = [];
            for (const o of edges) {
                if (o.id === e.id) continue;
                for (const role of ['source', 'target'] as const) {
                    if ((role === 'source' ? o.source : o.target) !== e.source) continue;
                    const q = anchorOf(o, role);
                    if (q && Math.abs(q.y - a.y) < 1) ports.push(q.x);
                }
            }
            branches.push({ childX: a.x, childY: a.y, childBottom: childBottomOf(e.source), edgeId: e.id, childId: e.source, ports });
        }
        const exclude = new Set<string>([parentId, ...group.map(e => e.source)]);
        const geo = computeTreeConnectorPath(parent.x, parent.y, branches, [], exclude, { detour: { rects, parentId } });
        const polylines = [parsePathPoints(geo.trunkPath), ...parsePathSubPaths(geo.barAndBranchesPath)].filter(p => p.length >= 2);
        out.push({ parentId, edgeIds: group.map(e => e.id), polylines });
    }
    return out;
}

/** A handle bound as React Flow measures it (`internals.handleBounds`): relative to its node. */
export interface TreeHandleBound {
    id?: string | null;
    position?: string;
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * Where React Flow draws the edge end of a handle: the point `getHandlePosition` of
 * `@xyflow/system` returns, the node's absolute position plus the bound, then the
 * middle of the bound's side that faces out. This is the distributed handle the dot
 * is drawn at (P-2026-12-10-1610). Undefined when nothing is measured yet: no
 * position, no bounds, no handle id, or no bound with that id. The caller then falls
 * back to `treeBranchAnchor`.
 */
export function treeBranchHandleAnchor(
    positionAbsolute: { x: number; y: number } | undefined,
    bounds: TreeHandleBound[] | null | undefined,
    handleId: string | null | undefined,
): { x: number; y: number } | undefined {
    if (!positionAbsolute || !bounds || !handleId) return undefined;
    const b = bounds.find(h => h.id === handleId);
    if (!b) return undefined;
    const x = positionAbsolute.x + b.x;
    const y = positionAbsolute.y + b.y;
    switch (b.position) {
        case 'top': return { x: x + b.width / 2, y };
        case 'bottom': return { x: x + b.width / 2, y: y + b.height };
        case 'left': return { x, y: y + b.height / 2 };
        case 'right': return { x: x + b.width, y: y + b.height / 2 };
        default: return { x: x + b.width / 2, y: y + b.height / 2 };
    }
}

/** Clearance a detoured branch keeps from the boxes it goes around. */
export const TREE_DETOUR_CLEARANCE = 8;

export interface TreeDetourOptions {
    /** Boxes a branch goes around: every node but its own child, the parent and packages. */
    rects: NodeRect[];
    parentId: string;
}

/**
 * Column a branch reaches the bar on when a box sits on its vertical between the
 * bar and the child. The branch runs up to a jog halfway between the child and the
 * lowest such box, across to a clear column beside it, and up to the bar. With a
 * column on each side it takes the one whose jog crosses fewer of the child's other
 * edge ends (`ports`), and the nearer one on a tie (P-2026-12-17-0820: on gcd2 the
 * nearer column put If's branch jog across `else`'s end and pushed `else` past `then`).
 * Undefined when the branch stays straight: nothing in the way, no room for the
 * jog, or no reachable column on either side.
 */
function treeDetourColumn(
    child: TreeBranch,
    barY: number,
    detour: TreeDetourOptions,
): { col: number; jogY: number } | undefined {
    const M = TREE_DETOUR_CLEARANCE;
    const cx = child.childX;
    const cy = child.childY;
    if (!(cy > barY)) return undefined;
    const obstacles = detour.rects.filter(r =>
        r.id !== child.childId && r.id !== detour.parentId && r.type !== 'packageNode');
    if (obstacles.length === 0) return undefined;

    const hitV = (x: number, y1: number, y2: number): NodeRect | undefined => {
        const lo = Math.min(y1, y2), hi = Math.max(y1, y2);
        return obstacles.find(o => x > o.rect.x - M && x < o.rect.x + o.rect.width + M
            && hi > o.rect.y - M && lo < o.rect.y + o.rect.height + M);
    };
    const hitH = (y: number, x1: number, x2: number): boolean => {
        const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
        return obstacles.some(o => y > o.rect.y - M && y < o.rect.y + o.rect.height + M
            && hi > o.rect.x - M && lo < o.rect.x + o.rect.width + M);
    };

    // The blocker is the lowest box on the vertical; on a tie, the leftmost.
    let blocker: NodeRect | undefined;
    for (const o of obstacles) {
        if (!(cx > o.rect.x - M && cx < o.rect.x + o.rect.width + M
            && cy > o.rect.y - M && barY < o.rect.y + o.rect.height + M)) continue;
        if (!blocker) { blocker = o; continue; }
        const ob = o.rect.y + o.rect.height;
        const bb = blocker.rect.y + blocker.rect.height;
        if (ob > bb || (ob === bb && o.rect.x < blocker.rect.x)) blocker = o;
    }
    if (!blocker) return undefined;
    const blockerBottom = blocker.rect.y + blocker.rect.height;
    if (blockerBottom + M >= cy) return undefined;
    const jogY = (cy + blockerBottom) / 2;

    const sweep = (dir: 1 | -1): number | undefined => {
        let col = dir > 0 ? blocker!.rect.x + blocker!.rect.width + M : blocker!.rect.x - M;
        for (let n = 0; n <= obstacles.length; n++) {
            const hit = hitV(col, barY, jogY);
            if (!hit) return hitH(jogY, cx, col) ? undefined : col;
            col = dir > 0 ? hit.rect.x + hit.rect.width + M : hit.rect.x - M;
        }
        return undefined;
    };
    const right = sweep(1);
    const left = sweep(-1);
    if (right === undefined && left === undefined) return undefined;
    if (right === undefined || left === undefined) return { col: right ?? left!, jogY };
    const crossed = (c: number) => (child.ports ?? []).filter(p => p > Math.min(cx, c) && p < Math.max(cx, c)).length;
    const cl = crossed(left), cr = crossed(right);
    const col = cl !== cr ? (cl < cr ? left : right)
        : Math.abs(left - cx) < Math.abs(right - cx) ? left : right;
    return { col, jogY };
}

export interface TreeConnectorGeometry {
    /** Path from bar up to parent — gets markerEnd triangle */
    trunkPath: string;
    /** Horizontal bar + vertical branches to children — no marker */
    barAndBranchesPath: string;
    /** Per-edge hit-test paths (edgeId → L-shaped route from trunk junction to child) */
    branchPaths: Map<string, string>;
    /** Where the trunk meets the bar — null when there is no bar (single child), and
     *  null when the trunk lands on an END of the bar, where nothing else meets it. */
    junction?: { x: number; y: number } | null;
    /** Radius of the trunk's own elbow, > 0 only when the trunk lands on a bar end. */
    trunkElbowRadius?: number;
}

/** Corner radius of the two outer elbows, where the bus turns toward the trunk. */
export const TREE_BUS_CORNER_RADIUS = 4;

/**
 * How far the bus runs under the parent's handle, and under the bottom of every child
 * that is not below that handle, when the children do not sit below the parent.
 */
export const TREE_BUS_DROP = 16;

/**
 * Radius to round one bus sub-path with: the nominal one, clamped to half of its
 * shortest segment.
 *
 * The clamp is the point. `roundManhattanPath` lets the first and last corner of a
 * path consume its whole end segment, which turns a branch shorter than the radius
 * into one arc; half the segment always leaves a straight piece on both sides of
 * the elbow. Two-point sub-paths — every interior child — have no corner and get 0,
 * which keeps their T-junction square.
 */
export function treeBusCornerRadius(points: { x: number; y: number }[]): number {
    if (points.length < 3) return 0;
    let shortest = Infinity;
    for (let i = 0; i < points.length - 1; i++) {
        const len = Math.abs(points[i + 1].x - points[i].x) + Math.abs(points[i + 1].y - points[i].y);
        if (len < shortest) shortest = len;
    }
    return Math.min(TREE_BUS_CORNER_RADIUS, shortest / 2);
}

/** Under this distance a child counts as collinear with the trunk (sharp T-junction). */
const TRUNK_COLLINEAR_EPS = 0.5;

/**
 * Computes the geometry of a tree connector for inheritance edges.
 *
 * Layout (parent above children — standard UML):
 *   parentX, parentY (bottom center of parent)
 *        │  trunk
 *    ╭───┴───╮  bar (horizontal, at barY) — rounded at its two ends only
 *    │   │   │  branches (vertical, to child tops)
 *   C1  C2  C3
 *
 * Three invariants the emitted paths carry:
 *   1. The trunk is ONE straight segment from the bar to the parent handle, at
 *      the same X as the branch of a child sitting on it — no gap and no elbow
 *      at the junction, so the two verticals read as a single line.
 *   2. The bar spans the children, from the first landing point to the last. It
 *      grows past them only to reach the trunk when the parent sits outside that
 *      span, the one case where stopping at the children would leave the trunk
 *      disconnected.
 *   3. Only the two ends of the bar are elbows, and each is emitted as an L
 *      sub-path (child vertical → bar toward the trunk), so the corner rounding
 *      applied downstream rounds those two and nothing else: an interior child
 *      is a bare vertical, two points, no corner to round. The one exception is
 *      a detoured branch (`options.detour`): its sub-path carries the three
 *      corners of the jog (up, across to the clear column, up to the bar) ahead
 *      of the bar, and those are rounded too.
 *
 * @param parentX - X of the parent's target handle (bottom center)
 * @param parentY - Y of the parent's target handle (bottom edge)
 * @param branches - Array of child positions and edge IDs
 */
export function computeTreeConnectorPath(
    parentX: number,
    parentY: number,
    branches: TreeBranch[],
    obstacleRects?: NodeRect[],
    excludeIds?: Set<string>,
    options?: { detour?: TreeDetourOptions },
): TreeConnectorGeometry {
    const empty: TreeConnectorGeometry = {
        trunkPath: '',
        barAndBranchesPath: '',
        branchPaths: new Map(),
        junction: null,
    };

    if (branches.length === 0) return empty;

    const sorted = [...branches].sort((a, b) => a.childX - b.childX);

    // barY = midpoint between parent handle and closest child handle, when the children
    // sit below the parent. When one sits beside it or above (the default placement puts
    // a class and its subclasses on one row), that midpoint lies above the parent's bottom
    // handle: the trunk reached the handle moving down, and the triangle turned away from
    // the parent with its base under the box (measured 2026-09-29, R-VP-18). The bus then
    // drops under the parent and under those children, and their branches run down
    // through their own boxes, which paint over them.
    const closestChildY = Math.min(...sorted.map(b => b.childY));
    const notBelow = sorted.filter(b => b.childY <= parentY);
    const defaultBarY = notBelow.length === 0
        ? parentY + (closestChildY - parentY) / 2
        : Math.max(parentY, ...notBelow.map(b => (Number.isFinite(b.childBottom) ? b.childBottom as number : b.childY))) + TREE_BUS_DROP;

    // Single child: straight line (no bar needed)
    if (sorted.length === 1) {
        const child = sorted[0];
        // Path from child to parent (markerEnd at parent)
        const trunkPath = `M ${child.childX} ${child.childY} L ${parentX} ${parentY}`;
        const branchPaths = new Map<string, string>();
        branchPaths.set(child.edgeId, trunkPath);
        return { trunkPath, barAndBranchesPath: '', branchPaths, junction: null };
    }

    // Multi-child: trunk + bar + branches
    // Extend bar to include parentX if it falls outside the child range
    const barLeftX = Math.min(sorted[0].childX, parentX);
    const barRightX = Math.max(sorted[sorted.length - 1].childX, parentX);

    // ── Obstacle-aware barY search ──────────────────────────────
    const barY = findClearBarY(
        defaultBarY, parentX, parentY, sorted,
        barLeftX, barRightX, closestChildY,
        obstacleRects, excludeIds,
    );

    // Detours (P-2026-12-10-1610): a branch whose vertical crosses another box lands
    // on the bar at a clear column beside it. The bus is laid out on the landing xs;
    // without a detour the landing x is the child's x and nothing below changes.
    const detours = new Map<TreeBranch, { col: number; jogY: number }>();
    if (options?.detour) {
        for (const b of sorted) {
            const d = treeDetourColumn(b, barY, options.detour);
            if (d) detours.set(b, d);
        }
    }
    const landX = (b: TreeBranch) => detours.get(b)?.col ?? b.childX;
    if (detours.size > 0) sorted.sort((a, b) => landX(a) - landX(b));
    const leftX = landX(sorted[0]);
    const rightX = landX(sorted[sorted.length - 1]);

    // Where the trunk lands on the bar decides whether that point is a junction or
    // just a corner. With the parent outside the child span the trunk arrives at an
    // END of the bar and only two segments meet there: it gets the elbow the outer
    // children get, and no dot. A trunk that lands on a child's branch instead is a
    // three-way junction — branch down, bar inward, trunk up — so that child keeps
    // its square T and the dot stays.
    const trunkPastLeftEnd = parentX < leftX - TRUNK_COLLINEAR_EPS;
    const trunkPastRightEnd = parentX > rightX + TRUNK_COLLINEAR_EPS;
    const trunkAtBarEnd = trunkPastLeftEnd || trunkPastRightEnd;

    // Clamped like every other elbow: never more than half the segments it joins,
    // so a bar that barely reaches the trunk keeps a straight piece on both sides.
    const barBeyondChildren = trunkPastLeftEnd ? leftX - parentX : trunkPastRightEnd ? parentX - rightX : 0;
    const trunkElbowRadius = trunkAtBarEnd
        ? Math.min(TREE_BUS_CORNER_RADIUS, barBeyondChildren / 2, Math.abs(barY - parentY) / 2)
        : 0;

    // Where the children's half of the bar stops: short of the trunk by the elbow,
    // which the trunk path draws itself.
    const barJoinX = trunkPastLeftEnd ? parentX + trunkElbowRadius
        : trunkPastRightEnd ? parentX - trunkElbowRadius
        : parentX;

    // Trunk: bar → parent, full length (markerEnd lands on the parent end). With an
    // elbow it carries the corner itself, so it starts on the bar and turns up.
    const trunkPath = trunkElbowRadius > 0
        ? `M ${barJoinX} ${barY} L ${parentX} ${barY} L ${parentX} ${parentY}`
        : `M ${parentX} ${barY} L ${parentX} ${parentY}`;

    // Branches. The bar is not a segment of its own: the child at each end of
    // the bus draws its own half, from its landing point to the trunk. The two
    // halves meet at the junction, so the horizontal is stroked exactly once
    // and a translucent stroke never builds up.
    const lastIdx = sorted.length - 1;
    const subPaths: string[] = [];
    const branchPaths = new Map<string, string>();

    for (let i = 0; i < sorted.length; i++) {
        const child = sorted[i];
        // A child terminates the bus only if it is the outermost one AND the
        // trunk lies on its inner side. When the parent sits outside the child
        // span, that end of the bar is the trunk itself and the child there is
        // an ordinary T-junction.
        const x = landX(child);
        const endsBusOnLeft = i === 0 && x < parentX - TRUNK_COLLINEAR_EPS;
        const endsBusOnRight = i === lastIdx && x > parentX + TRUNK_COLLINEAR_EPS;
        const d = detours.get(child);
        // A detoured child reaches its landing x through the jog: up, across, up.
        const start = d
            ? `M ${child.childX} ${child.childY} L ${child.childX} ${d.jogY} L ${d.col} ${d.jogY} L ${d.col} ${barY}`
            : `M ${child.childX} ${child.childY} L ${child.childX} ${barY}`;

        subPaths.push(
            endsBusOnLeft || endsBusOnRight
                // Outer child: vertical, then elbow toward the trunk (3 points, 1 corner)
                ? `${start} L ${barJoinX} ${barY}`
                // Interior child, the trunk-collinear one included: sharp T (2 points)
                : start
        );

        // Hit-test path: full route from parent for better click area
        const hitPath = d
            ? `M ${parentX} ${parentY} L ${parentX} ${barY} L ${d.col} ${barY} L ${d.col} ${d.jogY} L ${child.childX} ${d.jogY} L ${child.childX} ${child.childY}`
            : `M ${parentX} ${parentY} L ${parentX} ${barY} L ${child.childX} ${barY} L ${child.childX} ${child.childY}`;
        branchPaths.set(child.edgeId, hitPath);
    }

    return {
        trunkPath,
        barAndBranchesPath: subPaths.join(' '),
        branchPaths,
        junction: trunkAtBarEnd ? null : { x: parentX, y: barY },
        trunkElbowRadius,
    };
}

// ── Helper: find a barY that avoids obstacle nodes ────────────────

const BAR_OBSTACLE_MARGIN = 8; // px margin around obstacles when checking bar clearance
const BAR_Y_SEARCH_STEP = 10;  // px step when searching for clear barY

/**
 * Check if a candidate barY produces a tree layout (bar + trunk + branches)
 * that doesn't intersect any obstacle node rects (excluding tree members).
 */
function isBarYClear(
    barY: number,
    parentX: number,
    parentY: number,
    sorted: TreeBranch[],
    barLeftX: number,
    barRightX: number,
    obstacles: NodeRect[],
    excludeIds: Set<string>,
): boolean {
    for (const obs of obstacles) {
        if (excludeIds.has(obs.id)) continue;
        // Skip package containers — they're not real obstacles
        if (obs.type === 'packageNode') continue;

        const r = obs.rect;

        // Check horizontal bar segment
        if (segmentHitsRect(barLeftX, barY, barRightX, barY, r, BAR_OBSTACLE_MARGIN)) {
            return false;
        }

        // Check trunk segment (bar up to parent)
        if (segmentHitsRect(parentX, barY, parentX, parentY, r, BAR_OBSTACLE_MARGIN)) {
            return false;
        }

        // Check each vertical branch (bar down to child)
        for (const child of sorted) {
            if (segmentHitsRect(child.childX, barY, child.childX, child.childY, r, BAR_OBSTACLE_MARGIN)) {
                return false;
            }
        }
    }
    return true;
}

/**
 * Find a clear barY position for the inheritance tree bar.
 * Starts from the default midpoint and searches outward (alternating above/below)
 * within the parent-to-children range. Falls back to default if no clear position found.
 */
function findClearBarY(
    defaultBarY: number,
    parentX: number,
    parentY: number,
    sorted: TreeBranch[],
    barLeftX: number,
    barRightX: number,
    closestChildY: number,
    obstacleRects?: NodeRect[],
    excludeIds?: Set<string>,
): number {
    // No obstacles to check — use default
    if (!obstacleRects || obstacleRects.length === 0 || !excludeIds) {
        return defaultBarY;
    }

    // Check if default is already clear
    if (isBarYClear(defaultBarY, parentX, parentY, sorted, barLeftX, barRightX, obstacleRects, excludeIds)) {
        return defaultBarY;
    }

    // Search outward from default barY, alternating above and below
    // Stay within the parent-to-children vertical range (with some margin)
    const minY = parentY + 15;  // don't place bar too close to parent
    const maxY = closestChildY - 15; // don't place bar too close to children
    const maxOffset = Math.abs(closestChildY - parentY);

    for (let offset = BAR_Y_SEARCH_STEP; offset <= maxOffset; offset += BAR_Y_SEARCH_STEP) {
        // Try above default
        const above = defaultBarY - offset;
        if (above >= minY && isBarYClear(above, parentX, parentY, sorted, barLeftX, barRightX, obstacleRects, excludeIds)) {
            return above;
        }

        // Try below default
        const below = defaultBarY + offset;
        if (below <= maxY && isBarYClear(below, parentX, parentY, sorted, barLeftX, barRightX, obstacleRects, excludeIds)) {
            return below;
        }
    }

    // No clear position found — fall back to default
    return defaultBarY;
}

// ============================================
// Edge Crossing Detection — Bridge/Jump Arc Support
// ============================================

export interface CrossingPoint {
    x: number;
    y: number;
    segmentIndex: number;
}

interface EdgePathEntry {
    points: { x: number; y: number }[];
    sourceNode: string;
    targetNode: string;
    /** Optional group ID for tree exclusion. All entries sharing the same
     *  treeGroupId are considered part of the same visual structure —
     *  crossings between them are suppressed (no bridge arcs). */
    treeGroupId?: string;
}

/** Module-level registry of computed edge paths for crossing detection. */
const edgePathRegistry = new Map<string, EdgePathEntry>();

// Version of the registry (P-2026-10-02-1450, T9). A path registers in an effect,
// after the render in which the other edges computed their crossings from the
// previous paths: without a signal those crossings stayed stale until the edges array
// changed again, which the sync loop T9 removed used to do on every frame. The version
// moves once per burst, in a task of its own, and only when the burst changed the
// registry: an edge whose effect re-runs on every render unregisters and registers
// the same path again, and a version moved by each call made the edges re-render each
// other without end ("Maximum update depth exceeded", measured on two demo scenes).
let edgePathsVersion = 0;
const edgePathListeners = new Set<() => void>();
/** Entries removed in the current burst, as they were: a re-registration with the
 *  same content cancels the removal. */
const edgePathsRemoved = new Map<string, EdgePathEntry>();
let edgePathsChanged = false;
let edgePathsFlushPending = false;

function sameEdgePathEntry(a: EdgePathEntry, b: EdgePathEntry): boolean {
    if (a.sourceNode !== b.sourceNode || a.targetNode !== b.targetNode || a.treeGroupId !== b.treeGroupId) return false;
    if (a.points === b.points) return true;
    if (a.points.length !== b.points.length) return false;
    for (let i = 0; i < a.points.length; i++) {
        if (a.points[i].x !== b.points[i].x || a.points[i].y !== b.points[i].y) return false;
    }
    return true;
}

function flushEdgePaths(): void {
    edgePathsFlushPending = false;
    const changed = edgePathsChanged || edgePathsRemoved.size > 0;
    edgePathsChanged = false;
    edgePathsRemoved.clear();
    if (!changed) return;
    edgePathsVersion++;
    for (const listener of Array.from(edgePathListeners)) listener();
}

function scheduleEdgePathsFlush(): void {
    if (edgePathsFlushPending) return;
    edgePathsFlushPending = true;
    setTimeout(flushEdgePaths, 0);
}

/** Subscribe to changes of the path registry (for `useSyncExternalStore`). */
export function subscribeEdgePaths(listener: () => void): () => void {
    edgePathListeners.add(listener);
    return () => { edgePathListeners.delete(listener); };
}

/** Read-only view of the path registry, for the label placement (P-2026-12-17-0100, utils/edgeLabelPlacement.ts). */
export function getEdgePathRegistry(): ReadonlyMap<string, EdgePathEntry> {
    return edgePathRegistry;
}

/** Current version of the path registry: moves once after each burst that changed a registered path. */
export function getEdgePathsVersion(): number {
    return edgePathsVersion;
}

/** Register an edge's computed path segments for crossing detection by other edges.
 *  @param treeGroupId - Optional group ID; entries with the same group skip crossing detection. */
export function registerEdgePath(
    edgeId: string,
    points: { x: number; y: number }[],
    sourceNode: string,
    targetNode: string,
    treeGroupId?: string,
): void {
    const next = { points, sourceNode, targetNode, treeGroupId };
    const prev = edgePathRegistry.get(edgeId) ?? edgePathsRemoved.get(edgeId);
    edgePathRegistry.set(edgeId, next);
    edgePathsRemoved.delete(edgeId);
    if (!prev || !sameEdgePathEntry(prev, next)) {
        edgePathsChanged = true;
        scheduleEdgePathsFlush();
    }
}

/** Unregister an edge's path (call on unmount). */
export function unregisterEdgePath(edgeId: string): void {
    const prev = edgePathRegistry.get(edgeId);
    if (!prev) return;
    edgePathRegistry.delete(edgeId);
    if (!edgePathsRemoved.has(edgeId)) edgePathsRemoved.set(edgeId, prev);
    scheduleEdgePathsFlush();
}

/**
 * Finds crossing points where horizontal segments of this edge
 * intersect vertical segments of other registered edges.
 *
 * Only H×V crossings: the horizontal edge draws the bridge arc to hop
 * over the vertical edge. The vertical edge passes underneath unchanged.
 *
 * @param activeNodeIds - Optional Set of node IDs belonging to the currently
 * rendered React Flow canvas. When provided, registry entries whose source OR
 * target is NOT in this set are ignored — this scopes detection to the active
 * metamodel/model tab so phantom jumps from edges of other canvases (they share
 * the module-level `edgePathRegistry`) never appear. Pass the result of
 * `new Set(useNodes().map(n => n.id))` from inside a React Flow edge/hook.
 * Omitted → no filter (legacy behaviour, all registered edges considered).
 */
export function getEdgeCrossings(
    edgeId: string,
    myPoints: { x: number; y: number }[],
    activeNodeIds?: Set<string>,
    nodeRects?: NodeRect[],
): CrossingPoint[] {
    if (myPoints.length < 2) return [];

    const crossings: CrossingPoint[] = [];
    const ENDPOINT_THRESHOLD = 12;
    /** Minimum distance from individual segment endpoints to accept a crossing. */
    const SEG_INTERIOR_MARGIN = 6;
    /** Margin around node rects where crossings are suppressed. */
    const NODE_CROSSING_MARGIN = 15;

    const myStart = myPoints[0];
    const myEnd = myPoints[myPoints.length - 1];

    // Look up my own registry entry to get treeGroupId
    const myEntry = edgePathRegistry.get(edgeId);
    const myGroupId = myEntry?.treeGroupId;

    for (const [otherId, entry] of edgePathRegistry) {
        if (otherId === edgeId) continue;

        // Canvas-scope filter: the registry is module-level and shared across every
        // React Flow instance mounted in the app (e.g. metamodel_1 and metamodel_2 tabs).
        // Without this, an edge on the hidden tab would still contribute crossings to
        // the visible tab. Both endpoints must belong to the active canvas.
        // Tree-segment entries (registered by useTreeLayout with the same source/target
        // as the parent tree's inheritance edge) pass through this test for free since
        // they reuse those node IDs.
        if (activeNodeIds && (!activeNodeIds.has(entry.sourceNode) || !activeNodeIds.has(entry.targetNode))) continue;

        // Skip entries in the same tree group (inheritance edges + their
        // tree segments all share the same treeGroupId = parent node ID).
        if (myGroupId && entry.treeGroupId && myGroupId === entry.treeGroupId) continue;

        const otherPoints = entry.points;
        if (otherPoints.length < 2) continue;

        const otherStart = otherPoints[0];
        const otherEnd = otherPoints[otherPoints.length - 1];

        for (let i = 0; i < myPoints.length - 1; i++) {
            const myP1 = myPoints[i];
            const myP2 = myPoints[i + 1];

            // Only process horizontal segments of this edge
            if (Math.abs(myP2.y - myP1.y) >= 1) continue;

            const myY = (myP1.y + myP2.y) / 2;
            const myMinX = Math.min(myP1.x, myP2.x);
            const myMaxX = Math.max(myP1.x, myP2.x);

            for (let j = 0; j < otherPoints.length - 1; j++) {
                const oP1 = otherPoints[j];
                const oP2 = otherPoints[j + 1];

                // Only crosses with vertical segments of the other edge
                if (Math.abs(oP2.x - oP1.x) >= 1) continue;

                const oX = (oP1.x + oP2.x) / 2;
                const oMinY = Math.min(oP1.y, oP2.y);
                const oMaxY = Math.max(oP1.y, oP2.y);

                // Strict interior crossing — increased margin to avoid
                // false positives on short connector segments
                if (oX > myMinX + SEG_INTERIOR_MARGIN && oX < myMaxX - SEG_INTERIOR_MARGIN &&
                    myY > oMinY + SEG_INTERIOR_MARGIN && myY < oMaxY - SEG_INTERIOR_MARGIN) {

                    const cx = oX;
                    const cy = myY;

                    // Skip crossings near any edge endpoint
                    if (Math.hypot(cx - myStart.x, cy - myStart.y) < ENDPOINT_THRESHOLD ||
                        Math.hypot(cx - myEnd.x, cy - myEnd.y) < ENDPOINT_THRESHOLD ||
                        Math.hypot(cx - otherStart.x, cy - otherStart.y) < ENDPOINT_THRESHOLD ||
                        Math.hypot(cx - otherEnd.x, cy - otherEnd.y) < ENDPOINT_THRESHOLD) {
                        continue;
                    }

                    // FIX 3a: Skip crossings inside or very near any node
                    // (edges naturally converge near nodes — bridges there are spurious)
                    // Package nodes are excluded — they are containers, not real obstacles.
                    if (nodeRects) {
                        let nearNode = false;
                        for (const nr of nodeRects) {
                            // Skip package containers — they wrap the whole diagram
                            if (nr.type === 'packageNode') continue;
                            const r = nr.rect;
                            if (cx >= r.x - NODE_CROSSING_MARGIN &&
                                cx <= r.x + r.width + NODE_CROSSING_MARGIN &&
                                cy >= r.y - NODE_CROSSING_MARGIN &&
                                cy <= r.y + r.height + NODE_CROSSING_MARGIN) {
                                nearNode = true;
                                break;
                            }
                        }
                        if (nearNode) continue;
                    }

                    crossings.push({ x: cx, y: cy, segmentIndex: i });
                }
            }
        }
    }

    return crossings;
}

/**
 * Builds the final SVG path with rounded corners AND bridge arcs at crossings.
 * When no crossings are provided, produces the same output as roundManhattanPath.
 */
export function buildFinalPath(
    inputPoints: { x: number; y: number }[],
    crossings: CrossingPoint[],
    cornerRadius: number = 4,
    bridgeRadius: number = 6,
    policy?: RoundingPolicy,
): string {
    if (inputPoints.length < 2) return '';

    const approachRun = policy?.approachRun ?? 0;
    const interiorStraight = policy?.interiorStraight ?? 0;

    // Clean degenerate segments (same as roundManhattanPath)
    let points: { x: number; y: number }[] = [inputPoints[0]];
    for (let i = 1; i < inputPoints.length - 1; i++) {
        const prev = points[points.length - 1];
        const dist = Math.abs(inputPoints[i].x - prev.x) + Math.abs(inputPoints[i].y - prev.y);
        if (dist >= 1) points.push(inputPoints[i]);
    }
    points.push(inputPoints[inputPoints.length - 1]);

    if (points.length < 2) return `M ${inputPoints[0].x} ${inputPoints[0].y}`;

    // Single segment (no corners to round)
    if (points.length === 2) {
        let d = `M ${points[0].x} ${points[0].y}`;
        const segCrossings = filterCrossingsForSegment(
            crossings.filter(c => c.segmentIndex === 0),
            points[0], points[1], bridgeRadius,
        );
        d += emitLineWithBridges(points[0].x, points[0].y, points[1].x, points[1].y, segCrossings, bridgeRadius);
        return d;
    }

    // Group crossings by segment index
    const crossingMap = new Map<number, CrossingPoint[]>();
    for (const c of crossings) {
        if (!crossingMap.has(c.segmentIndex)) crossingMap.set(c.segmentIndex, []);
        crossingMap.get(c.segmentIndex)!.push(c);
    }

    let d = `M ${points[0].x} ${points[0].y}`;
    let prevX = points[0].x;
    let prevY = points[0].y;

    for (let i = 1; i < points.length - 1; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const next = points[i + 1];

        const dx1 = curr.x - prev.x;
        const dy1 = curr.y - prev.y;
        const dx2 = next.x - curr.x;
        const dy2 = next.y - curr.y;

        const len1 = Math.abs(dx1) + Math.abs(dy1);
        const len2 = Math.abs(dx2) + Math.abs(dy2);

        // Stessa politica di roundManhattanPath: senza `policy` le due espressioni
        // restano quelle storiche. La duplicazione fra le due funzioni è preesistente
        // (i due rami del rendering, con e senza archi-ponte) e non si unifica qui.
        const maxR1 = (i === 1)
            ? (approachRun > 0 ? terminalRadiusCap(len1, approachRun) : len1)
            : interiorRadiusCap(len1, interiorStraight);
        const maxR2 = (i === points.length - 2)
            ? (approachRun > 0 ? terminalRadiusCap(len2, approachRun) : len2)
            : interiorRadiusCap(len2, interiorStraight);
        const r = Math.min(cornerRadius, maxR1, maxR2);

        if (r < 0.5) {
            const segIdx = i - 1;
            const segCrossings = filterCrossingsForSegment(
                crossingMap.get(segIdx) || [],
                { x: prevX, y: prevY }, curr, bridgeRadius,
            );
            d += emitLineWithBridges(prevX, prevY, curr.x, curr.y, segCrossings, bridgeRadius);
            prevX = curr.x;
            prevY = curr.y;
            continue;
        }

        const beforeX = curr.x - Math.sign(dx1) * (dx1 !== 0 ? r : 0);
        const beforeY = curr.y - Math.sign(dy1) * (dy1 !== 0 ? r : 0);
        const afterX = curr.x + Math.sign(dx2) * (dx2 !== 0 ? r : 0);
        const afterY = curr.y + Math.sign(dy2) * (dy2 !== 0 ? r : 0);

        const cross = dx1 * dy2 - dy1 * dx2;
        const sweep = cross > 0 ? 1 : 0;

        // Emit segment from prev to before-corner, with bridges
        const segIdx = i - 1;
        const segCrossings = filterCrossingsForSegment(
            crossingMap.get(segIdx) || [],
            { x: prevX, y: prevY }, { x: beforeX, y: beforeY }, bridgeRadius,
        );
        d += emitLineWithBridges(prevX, prevY, beforeX, beforeY, segCrossings, bridgeRadius);

        // Corner arc
        d += ` A ${r} ${r} 0 0 ${sweep} ${afterX} ${afterY}`;

        prevX = afterX;
        prevY = afterY;
    }

    // Last segment
    const lastSegIdx = points.length - 2;
    const last = points[points.length - 1];
    const lastCrossings = filterCrossingsForSegment(
        crossingMap.get(lastSegIdx) || [],
        { x: prevX, y: prevY }, last, bridgeRadius,
    );
    d += emitLineWithBridges(prevX, prevY, last.x, last.y, lastCrossings, bridgeRadius);

    return d;
}

/**
 * Filters crossings to those that fit within the visible portion of a horizontal segment,
 * ensuring enough space for the bridge arc (bridgeRadius on each side).
 */
function filterCrossingsForSegment(
    crossings: CrossingPoint[],
    start: { x: number; y: number },
    end: { x: number; y: number },
    bridgeRadius: number,
): CrossingPoint[] {
    if (crossings.length === 0) return crossings;

    // Only horizontal segments get bridges
    if (Math.abs(end.y - start.y) >= 1) return [];

    const minX = Math.min(start.x, end.x) + bridgeRadius + 1;
    const maxX = Math.max(start.x, end.x) - bridgeRadius - 1;

    return crossings.filter(c => c.x >= minX && c.x <= maxX);
}

/**
 * Emits an SVG line segment (L command) with optional bridge arcs at crossing points.
 * Bridges are semicircular arcs that bulge upward (negative Y in SVG coords).
 * Only horizontal segments get bridges.
 */
function emitLineWithBridges(
    startX: number, startY: number,
    endX: number, endY: number,
    crossings: CrossingPoint[],
    bridgeRadius: number,
): string {
    if (crossings.length === 0) {
        return ` L ${endX} ${endY}`;
    }

    // Only horizontal segments get bridges
    if (Math.abs(endY - startY) >= 1) {
        return ` L ${endX} ${endY}`;
    }

    const goingRight = endX > startX;
    const y = startY;
    const r = bridgeRadius;

    // Sort crossings in order of travel
    const sorted = [...crossings].sort((a, b) => goingRight ? a.x - b.x : b.x - a.x);

    // Filter out crossings too close to each other
    const filtered: CrossingPoint[] = [];
    for (const c of sorted) {
        if (filtered.length === 0 || Math.abs(c.x - filtered[filtered.length - 1].x) >= 2 * r + 2) {
            filtered.push(c);
        }
    }

    let d = '';
    for (const c of filtered) {
        const beforeX = goingRight ? c.x - r : c.x + r;
        const afterX = goingRight ? c.x + r : c.x - r;
        // sweep=1 for left-to-right (clockwise = upward), sweep=0 for right-to-left
        const sweep = goingRight ? 1 : 0;

        d += ` L ${beforeX} ${y}`;
        d += ` A ${r} ${r} 0 0 ${sweep} ${afterX} ${y}`;
    }
    d += ` L ${endX} ${endY}`;

    return d;
}

// ═══════════════════════════════════════════════════════════════
// Anti-collisione dei nodi — passaggio A VALLE del router
// ═══════════════════════════════════════════════════════════════
//
// Fase B del punto 1 canvas (2026-08-25). Il router resta intatto: la polilinea
// viene prodotta come sempre, poi si verifica il criterio contro i rettangoli dei
// nodi e si ri-instrada SOLO se violato. Un caso sano non attraversa nemmeno
// questo codice e resta byte-identico — e' la ragione della forma a valle.
//
// Misura che l'ha motivata (discovery_2026-08-25_routing_faseA.md): tre modi di
// attraversare un corpo, in tre rami diversi del router. La U verticale col
// padding fisso da 30px; la stessa U orizzontale che, quando sy === ty, ha tutti i
// punti collineari e collassa in una retta; lo Z sano, cieco a un terzo nodo nel
// corridoio. Correggere ramo per ramo voleva dire toccare tre volte anche i casi
// che funzionano.
//
// Politica del corridoio occupato (decisa il 2026-08-25): si aggira dal lato con
// piu' spazio libero, con 8px di clearance; se dopo UN solo ri-instradamento il
// criterio e' ancora violato (corridoio saturo, nodi impilati) si tiene il path
// originale. Degradare al comportamento di oggi e' accettabile, un path peggiore o
// un ciclo di tentativi no.

/** Clearance minima richiesta dal criterio F2. */
export const AVOID_CLEARANCE = 8;
/** Finestra esente alle due estremita': lo stub perpendicolare esce dal proprio nodo. */
const AVOID_STUB = 8;
/**
 * Lunghezze provate per lo stub costruito dal ri-instradamento, dalla migliore in giu'.
 *
 * Il ri-instradamento **ricostruisce** i due tratti terminali, quindi e' qui che il
 * contratto di `MIN_APPROACH_RUN` va onorato una seconda volta: il router puo' aver
 * dato 300px di approccio e l'evitamento li riduce alla lunghezza dello stub. Misurato
 * il 2026-08-29 sulla scena densa: dodici archi su diciotto passano di qui, e tutti e
 * dodici uscivano con il terminale a **esattamente 12px**, il vecchio valore fisso.
 *
 * La degradazione a gradini invece della rinuncia: quando 24px cadono dentro un corpo
 * si prova la meta', che e' il valore storico. Se non passa nemmeno quello si torna
 * `null` come prima — l'alternativa sarebbe deviare verso un ostacolo.
 */
const AVOID_STUB_OUT_STEPS: readonly number[] = [MIN_APPROACH_RUN, MIN_APPROACH_RUN / 2];
/** Le corsie si posano a clearance + 1: il criterio chiede >= 8, non > 8. */
const AVOID_LANE = AVOID_CLEARANCE + 1;
/** Margine di rilevazione: mezzo pixel sotto la clearance, cosi' una corsia posata
 *  esattamente a distanza di sicurezza non si auto-denuncia al ricontrollo. */
const AVOID_DETECT = AVOID_CLEARANCE - 0.5;
/** Costo di una svolta, in pixel equivalenti: preferisce percorsi con meno spigoli. */
const AVOID_BEND_COST = 40;
/** Sotto questa distanza da un ostacolo una corsia e' "stretta" e costa di piu'. */
const AVOID_TIGHT_LANE = 24;
const AVOID_TIGHT_PENALTY = 0.6;
/** Up to this many obstacles the Dijkstra routes; above it, A* on a local set (`routeAboveCap`). */
const AVOID_MAX_RECTS = 10;

type Pt = { x: number; y: number };

/** Taglia `cut` pixel di lunghezza da ciascuna estremita' della polilinea. */
function trimPolyline(points: Pt[], cut: number): Pt[] {
    if (points.length < 2) return points;
    const total = points.reduce((acc, p, i) => i === 0 ? 0 : acc + Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y), 0);
    if (total <= cut * 2) return [];
    const walk = (pts: Pt[], from: number): Pt[] => {
        // consuma `from` px dall'inizio di pts
        const out: Pt[] = [];
        let left = from;
        for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1], b = pts[i];
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            if (left <= 0) { out.push(a); continue; }
            if (len <= left) { left -= len; continue; }
            const t = left / len;
            out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
            left = 0;
        }
        out.push(pts[pts.length - 1]);
        return out;
    };
    const head = walk(points, cut);
    const tail = walk([...head].reverse(), cut);
    return tail.reverse();
}

/**
 * I rettangoli attraversati dalla polilinea, esclusa la finestra di stub alle due
 * estremita'. Lista vuota = il criterio e' rispettato.
 */
export function pathBlockingRects(points: Pt[], rects: Rect[]): Rect[] {
    const body = trimPolyline(points, AVOID_STUB);
    if (body.length < 2) return [];
    const hit: Rect[] = [];
    for (const r of rects) {
        for (let i = 1; i < body.length; i++) {
            if (segmentHitsRect(body[i - 1].x, body[i - 1].y, body[i].x, body[i].y, r, AVOID_DETECT)) {
                hit.push(r);
                break;
            }
        }
    }
    return hit;
}

/** Direzione unitaria assiale del primo segmento non degenere a partire da `from`. */
function axisDirection(points: Pt[], from: 'start' | 'end'): Pt | null {
    const pts = from === 'start' ? points : [...points].reverse();
    for (let i = 1; i < pts.length; i++) {
        const dx = pts[i].x - pts[0].x;
        const dy = pts[i].y - pts[0].y;
        if (Math.abs(dx) > 1) return { x: Math.sign(dx), y: 0 };
        if (Math.abs(dy) > 1) return { x: 0, y: Math.sign(dy) };
    }
    return null;
}

function insideRects(p: Pt, rects: Rect[], margin: number): boolean {
    return rects.some((r) =>
        p.x > r.x - margin && p.x < r.x + r.width + margin &&
        p.y > r.y - margin && p.y < r.y + r.height + margin);
}

/** Distanza minima di un segmento assiale dai rettangoli (0 se lo tocca). */
function segmentClearance(a: Pt, b: Pt, rects: Rect[]): number {
    let best = Infinity;
    for (const r of rects) {
        const dxs = [r.x - Math.max(a.x, b.x), Math.min(a.x, b.x) - (r.x + r.width), 0];
        const dys = [r.y - Math.max(a.y, b.y), Math.min(a.y, b.y) - (r.y + r.height), 0];
        const dx = Math.max(...dxs);
        const dy = Math.max(...dys);
        best = Math.min(best, Math.hypot(dx, dy));
    }
    return best;
}

/**
 * Ri-instradamento ortogonale attorno agli ostacoli, su una griglia di corsie.
 *
 * Le ascisse e le ordinate candidate sono quelle degli stub e dei bordi degli
 * ostacoli scostati di una clearance: e' la griglia minima che contiene un
 * percorso ottimo ortogonale attorno a rettangoli assiali. Su quella griglia gira
 * un Dijkstra il cui costo somma lunghezza, una penale per ogni svolta e una
 * penale per le corsie strette — quest'ultima e' la forma generale della politica
 * «si aggira dal lato con piu' spazio libero», valida anche quando gli ostacoli
 * sono piu' di uno.
 *
 * Ritorna null quando non c'e' percorso, o quando lo stub stesso nasce dentro un
 * corpo (ancoraggio sepolto: nessun tracciato potrebbe rispettare il criterio).
 */
function routeAroundRects(points: Pt[], rects: Rect[]): Pt[] | null {
    const S = points[0];
    const T = points[points.length - 1];
    const dS = axisDirection(points, 'start');
    const dT = axisDirection(points, 'end');
    if (!dS || !dT) return null;

    // Lo stub piu' lungo che non nasca dentro un corpo, un capo alla volta: i due lati
    // possono degradare in modo diverso, ed e' giusto che il capo libero tenga i 24px
    // anche quando l'altro non ci sta.
    const stubOut = (P: Pt, d: Pt): number | null => {
        for (const k of AVOID_STUB_OUT_STEPS) {
            if (!insideRects({ x: P.x + d.x * k, y: P.y + d.y * k }, rects, AVOID_DETECT)) return k;
        }
        return null;
    };
    const kS = stubOut(S, dS);
    const kT = stubOut(T, dT);
    if (kS === null || kT === null) return null;

    const S1 = { x: S.x + dS.x * kS, y: S.y + dS.y * kS };
    const T1 = { x: T.x + dT.x * kT, y: T.y + dT.y * kT };

    // Le corsie degli **ostacoli** si arrotondano al mezzo pixel; le coordinate degli
    // **stub** no, entrano esatte.
    //
    // Prima entravano anche loro nell'arrotondamento, e le ancore hanno coordinate
    // frazionarie per costruzione — `(k+1)/(N+1)` dell'altezza del nodo, vedi
    // `handlePosition.computeHandlePositionForNode`. Il tracciato partiva quindi da
    // `y = 430.3333` e la prima corsia stava a `430.5`, mentre `cleanPoints` rimetteva
    // l'estremo vero: restava un segmento di 12px inclinato di 0,17px. Misurato il
    // 2026-08-27 sul canvas, 5 archi su 18 (report
    // `discovery_2026-08-27_2_dense_diagram_routing.md` §2).
    const lane = (n: number) => Math.round(n * 2) / 2;
    const sortUniq = (v: number[]) => Array.from(new Set(v)).sort((a, b) => a - b);
    const obstacleXs = rects.flatMap((r) => [lane(r.x - AVOID_LANE), lane(r.x + r.width + AVOID_LANE)]);
    const obstacleYs = rects.flatMap((r) => [lane(r.y - AVOID_LANE), lane(r.y + r.height + AVOID_LANE)]);
    const xs = sortUniq([S1.x, T1.x, ...obstacleXs]);
    const ys = sortUniq([S1.y, T1.y, ...obstacleYs]);
    const nx = xs.length, ny = ys.length;
    const idx = (i: number, j: number) => i * ny + j;
    const at = (i: number, j: number): Pt => ({ x: xs[i], y: ys[j] });

    const si = xs.indexOf(S1.x), sj = ys.indexOf(S1.y);
    const ti = xs.indexOf(T1.x), tj = ys.indexOf(T1.y);
    if (si < 0 || sj < 0 || ti < 0 || tj < 0) return null;

    // Stato = (nodo, direzione d'arrivo): serve a far pagare le svolte.
    const DIRS = 3; // 0 = nessuna, 1 = orizzontale, 2 = verticale
    const dist = new Float64Array(nx * ny * DIRS).fill(Infinity);
    const prev = new Int32Array(nx * ny * DIRS).fill(-1);
    const state = (n: number, d: number) => n * DIRS + d;
    const startState = state(idx(si, sj), 0);
    dist[startState] = 0;

    // Coda a estrazione lineare: la griglia e' minuscola (poche decine di nodi).
    const visited = new Uint8Array(nx * ny * DIRS);
    const total = nx * ny * DIRS;
    let goal = -1;
    for (;;) {
        let best = -1, bestD = Infinity;
        for (let s = 0; s < total; s++) if (!visited[s] && dist[s] < bestD) { bestD = dist[s]; best = s; }
        if (best < 0) break;
        visited[best] = 1;
        const node = Math.floor(best / DIRS);
        const dir = best % DIRS;
        if (node === idx(ti, tj)) { goal = best; break; }
        const i = Math.floor(node / ny), j = node % ny;
        const from = at(i, j);
        const neighbours: Array<[number, number, number]> = [
            [i - 1, j, 1], [i + 1, j, 1], [i, j - 1, 2], [i, j + 1, 2],
        ];
        for (const [ni2, nj2, ndir] of neighbours) {
            if (ni2 < 0 || ni2 >= nx || nj2 < 0 || nj2 >= ny) continue;
            const to = at(ni2, nj2);
            if (rects.some((r) => segmentHitsRect(from.x, from.y, to.x, to.y, r, AVOID_DETECT))) continue;
            const len = Math.hypot(to.x - from.x, to.y - from.y);
            const tight = segmentClearance(from, to, rects) < AVOID_TIGHT_LANE ? AVOID_TIGHT_PENALTY : 0;
            const bend = dir !== 0 && dir !== ndir ? AVOID_BEND_COST : 0;
            const cost = len * (1 + tight) + bend;
            const ns = state(idx(ni2, nj2), ndir);
            if (dist[best] + cost < dist[ns]) { dist[ns] = dist[best] + cost; prev[ns] = best; }
        }
    }
    if (goal < 0) return null;

    const back: Pt[] = [];
    for (let s = goal; s >= 0; s = prev[s]) {
        const node = Math.floor(s / DIRS);
        back.push(at(Math.floor(node / ny), node % ny));
        if (s === startState) break;
    }
    back.reverse();
    return cleanPoints([S, ...back, T]);
}

/**
 * Scarto massimo, in px, che `snapAxial` considera errore di quantizzazione e non
 * una svolta vera. Un segmento con uno scarto sotto questa misura su un asse viene
 * appiattito sull'altro.
 */
const SNAP_AXIAL_TOL = 1;

/**
 * Appiattisce sugli assi una polilinea che dovrebbe essere ortogonale, **senza mai
 * muovere i due estremi**: sono i punti d'aggancio veri, e spostarli staccherebbe
 * l'arco dall'ancora.
 *
 * Serve da cintura al criterio del prompt — «ogni segmento deve avere x1 === x2
 * oppure y1 === y2» — dopo il ri-instradamento. Con la griglia delle corsie che
 * ormai tiene esatte le coordinate degli stub questa passata dovrebbe essere un
 * no-op; resta perche' un no-op verificabile vale piu' di un invariante sperato, e
 * perche' torna **lo stesso riferimento** quando non c'e' nulla da correggere.
 *
 * Il primo segmento si allinea al primo punto, l'ultimo all'ultimo: i due estremi
 * restano quelli ricevuti, carattere per carattere.
 */
export function snapAxial(points: Pt[], tol: number = SNAP_AXIAL_TOL): Pt[] {
    if (points.length < 2) return points;
    const needs = (a: Pt, b: Pt) => {
        const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
        return dx > 0 && dy > 0 && Math.min(dx, dy) <= tol;
    };
    let dirty = false;
    for (let i = 1; i < points.length && !dirty; i++) dirty = needs(points[i - 1], points[i]);
    if (!dirty) return points;

    const out = points.map((p) => ({ ...p }));
    // In avanti fino al penultimo: ogni punto si allinea al precedente.
    for (let i = 1; i < out.length - 1; i++) {
        const a = out[i - 1], b = out[i];
        const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
        if (dx > 0 && dy > 0 && Math.min(dx, dy) <= tol) {
            if (dx < dy) b.x = a.x; else b.y = a.y;
        }
    }
    // L'ultimo segmento si allinea all'ULTIMO punto, che non si tocca.
    const n = out.length;
    const last = out[n - 1], prev = out[n - 2];
    const dx = Math.abs(last.x - prev.x), dy = Math.abs(last.y - prev.y);
    if (dx > 0 && dy > 0 && Math.min(dx, dy) <= tol) {
        if (dx < dy) prev.x = last.x; else prev.y = last.y;
    }
    return out;
}

// ── Above AVOID_MAX_RECTS: A* on a local obstacle set, memoized (P-2026-12-11-1935) ──
//
// Up to AVOID_MAX_RECTS rects `routeAroundRects` (the Dijkstra) stays the router, so every
// scene of at most 10 nodes keeps its routes byte for byte. Above it the Dijkstra cost
// 375..489 ms per pass on a 40-node grid: its minimum is a linear scan over every state and
// every relaxation tests every rect (discovery_2026-12-11_avoid_above_cap.md §3.2). The
// three pieces below bring that pass to about 13 ms cold and 5 ms warm (§3.3).

/** Rects farther than this from the route's bounding box are left out of its search. */
const AVOID_LOCAL_PAD = 96;
/** Rounds of widening when the local route hits a rect outside the local set. */
const AVOID_LOCAL_ROUNDS = 4;
/** The memo is cleared whole when it grows past this many entries. */
const AVOID_MEMO_MAX = 4096;

/**
 * The same search as `routeAroundRects` (same grid, same costs, same stubs), with a binary
 * heap, a Manhattan heuristic to the target stub and each grid edge's cost computed once.
 * The heuristic never overestimates (a step costs at least its length), so the route cost
 * is the Dijkstra's; ties may break differently, which is why it serves only above the cap.
 */
function routeAroundRectsAStar(points: Pt[], rects: Rect[]): Pt[] | null {
    const S = points[0];
    const T = points[points.length - 1];
    const dS = axisDirection(points, 'start');
    const dT = axisDirection(points, 'end');
    if (!dS || !dT) return null;
    const stubOut = (P: Pt, d: Pt): number | null => {
        for (const k of AVOID_STUB_OUT_STEPS) {
            if (!insideRects({ x: P.x + d.x * k, y: P.y + d.y * k }, rects, AVOID_DETECT)) return k;
        }
        return null;
    };
    const kS = stubOut(S, dS);
    const kT = stubOut(T, dT);
    if (kS === null || kT === null) return null;
    const S1 = { x: S.x + dS.x * kS, y: S.y + dS.y * kS };
    const T1 = { x: T.x + dT.x * kT, y: T.y + dT.y * kT };

    const lane = (n: number) => Math.round(n * 2) / 2;
    const sortUniq = (v: number[]) => Array.from(new Set(v)).sort((a, b) => a - b);
    const xs = sortUniq([S1.x, T1.x, ...rects.flatMap((r) => [lane(r.x - AVOID_LANE), lane(r.x + r.width + AVOID_LANE)])]);
    const ys = sortUniq([S1.y, T1.y, ...rects.flatMap((r) => [lane(r.y - AVOID_LANE), lane(r.y + r.height + AVOID_LANE)])]);
    const nx = xs.length, ny = ys.length;
    const si = xs.indexOf(S1.x), sj = ys.indexOf(S1.y);
    const ti = xs.indexOf(T1.x), tj = ys.indexOf(T1.y);
    if (si < 0 || sj < 0 || ti < 0 || tj < 0) return null;

    // Cost of a grid edge, -1 when blocked. Horizontal edge (i,j)-(i+1,j) at i*ny+j in
    // `costH`, vertical edge (i,j)-(i,j+1) at i*ny+j in `costV`; NaN = not computed yet.
    const costH = new Float64Array(nx * ny).fill(NaN);
    const costV = new Float64Array(nx * ny).fill(NaN);
    const edgeCost = (i: number, j: number, i2: number, j2: number): number => {
        const horizontal = j === j2;
        const a = Math.min(i, i2), b = Math.min(j, j2);
        const memo = horizontal ? costH : costV;
        const k = a * ny + b;
        if (!Number.isNaN(memo[k])) return memo[k];
        const from = { x: xs[a], y: ys[b] };
        const to = horizontal ? { x: xs[a + 1], y: ys[b] } : { x: xs[a], y: ys[b + 1] };
        let v: number;
        if (rects.some((r) => segmentHitsRect(from.x, from.y, to.x, to.y, r, AVOID_DETECT))) v = -1;
        else {
            const tight = segmentClearance(from, to, rects) < AVOID_TIGHT_LANE ? AVOID_TIGHT_PENALTY : 0;
            v = Math.hypot(to.x - from.x, to.y - from.y) * (1 + tight);
        }
        memo[k] = v;
        return v;
    };

    const DIRS = 3; // 0 = nessuna, 1 = orizzontale, 2 = verticale
    const total = nx * ny * DIRS;
    const dist = new Float64Array(total).fill(Infinity);
    const prev = new Int32Array(total).fill(-1);
    const done = new Uint8Array(total);
    const h = (i: number, j: number) => Math.abs(xs[i] - xs[ti]) + Math.abs(ys[j] - ys[tj]);

    // Binary min-heap of (f, state); equal f breaks on the lower state, so the order is fixed.
    const hf: number[] = [];
    const hs: number[] = [];
    const less = (a: number, b: number) => hf[a] < hf[b] || (hf[a] === hf[b] && hs[a] < hs[b]);
    const swap = (a: number, b: number) => {
        const f = hf[a]; hf[a] = hf[b]; hf[b] = f;
        const s = hs[a]; hs[a] = hs[b]; hs[b] = s;
    };
    const push = (f: number, s: number) => {
        let n = hf.length;
        hf.push(f); hs.push(s);
        while (n > 0) {
            const p = (n - 1) >> 1;
            if (!less(n, p)) break;
            swap(n, p);
            n = p;
        }
    };
    const pop = (): number => {
        const top = hs[0];
        const lf = hf.pop()!, ls = hs.pop()!;
        if (hf.length) {
            hf[0] = lf; hs[0] = ls;
            let n = 0;
            for (;;) {
                const l = 2 * n + 1, r = l + 1;
                let m = n;
                if (l < hf.length && less(l, m)) m = l;
                if (r < hf.length && less(r, m)) m = r;
                if (m === n) break;
                swap(m, n);
                n = m;
            }
        }
        return top;
    };

    const startState = (si * ny + sj) * DIRS;
    dist[startState] = 0;
    push(h(si, sj), startState);
    let goal = -1;
    while (hf.length) {
        const best = pop();
        if (done[best]) continue;
        done[best] = 1;
        const node = (best / DIRS) | 0;
        const dir = best % DIRS;
        const i = (node / ny) | 0, j = node % ny;
        if (i === ti && j === tj) { goal = best; break; }
        const neighbours: Array<[number, number, number]> = [
            [i - 1, j, 1], [i + 1, j, 1], [i, j - 1, 2], [i, j + 1, 2],
        ];
        for (const [i2, j2, ndir] of neighbours) {
            if (i2 < 0 || i2 >= nx || j2 < 0 || j2 >= ny) continue;
            const c = edgeCost(i, j, i2, j2);
            if (c < 0) continue;
            const ns = (i2 * ny + j2) * DIRS + ndir;
            const d = dist[best] + c + (dir !== 0 && dir !== ndir ? AVOID_BEND_COST : 0);
            if (d < dist[ns]) { dist[ns] = d; prev[ns] = best; push(d + h(i2, j2), ns); }
        }
    }
    if (goal < 0) return null;

    const back: Pt[] = [];
    for (let s = goal; s >= 0; s = prev[s]) {
        const node = (s / DIRS) | 0;
        back.push({ x: xs[(node / ny) | 0], y: ys[node % ny] });
        if (s === startState) break;
    }
    back.reverse();
    return cleanPoints([S, ...back, T]);
}

/** Region [x0, y0, x1, y1]: a bounding box widened by `pad`. */
type Region = [number, number, number, number];

function regionOf(pts: Pt[], pad: number): Region {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
        if (p.x < x0) x0 = p.x;
        if (p.y < y0) y0 = p.y;
        if (p.x > x1) x1 = p.x;
        if (p.y > y1) y1 = p.y;
    }
    return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}

const rectInRegion = (r: Rect, g: Region) => r.x < g[2] && r.x + r.width > g[0] && r.y < g[3] && r.y + r.height > g[1];

/** The rects, in their order, that overlap at least one region. */
function rectsInRegions(rects: Rect[], regions: Region[]): Rect[] {
    return rects.filter((r) => regions.some((g) => rectInRegion(r, g)));
}

const rectsKey = (rects: Rect[]) => rects.map((r) => `${r.x},${r.y},${r.width},${r.height}`).join(';');

/**
 * Memo of `routeAboveCap`. An entry records every region the computation read and the rects
 * inside them; it is used only while those rects are unchanged, so a hit returns what a fresh
 * computation would. Module state, like the lane registry; deterministic either way.
 */
const aboveCapMemo = new Map<string, { regions: Region[]; key: string; out: Pt[] | null }>();

/**
 * Route above the cap on a local set: the rects within AVOID_LOCAL_PAD of the route's
 * bounding box, widened when the result hits a rect outside it. A rect that can change the
 * search lies inside a region this function reads (the start box, or the padded box of a
 * route it produced), which is what makes the memo's region check sufficient.
 */
function routeAboveCap(points: Pt[], rects: Rect[]): Pt[] | null {
    const start = regionOf(points, AVOID_LOCAL_PAD);
    let set = rects.filter((r) => rectInRegion(r, start));
    const memoKey = points.map((p) => `${p.x},${p.y}`).join(' ') + '|' + rectsKey(set);
    const hit = aboveCapMemo.get(memoKey);
    if (hit && rectsKey(rectsInRegions(rects, hit.regions)) === hit.key) {
        return hit.out && hit.out.map((p) => ({ ...p }));
    }

    const regions: Region[] = [start];
    let out: Pt[] | null = null;
    for (let round = 0; round < AVOID_LOCAL_ROUNDS; round++) {
        const routed = routeAroundRectsAStar(points, set);
        if (!routed || routed.length < 2) break;
        const snapped = snapAxial(routed);
        const around = regionOf(snapped, AVOID_LOCAL_PAD);
        regions.push(around);
        const blocking = pathBlockingRects(snapped, rects);
        if (blocking.length === 0) { out = routed; break; }
        const wider = new Set<Rect>([...set, ...blocking, ...rects.filter((r) => rectInRegion(r, around))]);
        if (wider.size === set.length) break;
        set = rects.filter((r) => wider.has(r));
    }

    if (aboveCapMemo.size >= AVOID_MEMO_MAX) aboveCapMemo.clear();
    aboveCapMemo.set(memoKey, { regions, key: rectsKey(rectsInRegions(rects, regions)), out });
    return out && out.map((p) => ({ ...p }));
}

/** Test hooks only (avoidAboveCap.test.ts): the two searches and the memo. */
export const __avoidAboveCapForTests = {
    dijkstra: routeAroundRects,
    aStar: routeAroundRectsAStar,
    clearMemo: () => aboveCapMemo.clear(),
    memoSize: () => aboveCapMemo.size,
};

/**
 * Il passaggio a valle: polilinea invariata se il criterio e' rispettato, altrimenti
 * un solo tentativo di ri-instradamento. Se anche quello viola, torna l'originale.
 *
 * Ritorna **lo stesso riferimento** quando non c'e' nulla da fare: e' cosi' che i
 * casi sani restano byte-identici e le memo a valle non si invalidano.
 *
 * Up to AVOID_MAX_RECTS rects the router is the Dijkstra on every rect; above it, A* on a
 * local set with a memo (`routeAboveCap`). Both results pass the same final check on every
 * rect.
 */
export function avoidNodeRects(points: Pt[], rects: Rect[]): Pt[] {
    if (points.length < 2 || rects.length === 0) return points;
    if (pathBlockingRects(points, rects).length === 0) return points;
    const rerouted = rects.length > AVOID_MAX_RECTS ? routeAboveCap(points, rects) : routeAroundRects(points, rects);
    if (!rerouted || rerouted.length < 2) return points;
    const snapped = snapAxial(rerouted);
    if (pathBlockingRects(snapped, rects).length > 0) return points;
    return snapped;
}

// ═══════════════════════════════════════════════════════════════
// Arc edges (R-VP-22, P-2026-09-30-0355): `edge.curve: 'arc'`
// ═══════════════════════════════════════════════════════════════
//
// An arc edge is drawn between the CENTRES of its two handles, which DynamicHandles places on the
// node's outline, and not between the points xyflow passes (the handle's outer edge, 4 px past the
// border): so the arrow tip sits on the outline and on the anchor the node shows on hover. No
// router runs, so no snap moves the tip off it (C3, cause 3). Pure: UnifiedEdge gathers the points.

type Point = { x: number; y: number };

/** The bow of an opposite pair: control point off the chord's midpoint, as a share of the chord. */
export const ARC_BOW_RATIO = 0.23;
export const ARC_BOW_MIN = 24;
export const ARC_BOW_MAX = 96;
/** Distance of an arc's label from its apex, outwards; of a loop's label above its top. */
export const ARC_LABEL_GAP = 10;
/** Height of a self-loop's control points above its ends, and their outward spread. */
export const ARC_LOOP_HEIGHT = 64;
export const ARC_LOOP_SPREAD = 16;
/** Half the span of a self-loop drawn at the top centre, when its handles are not on top. */
export const ARC_LOOP_HALF_SPAN = 18;

export interface ArcEdgeGeometry {
    d: string;
    start: Point;
    end: Point;
    /** The label's anchor. */
    label: Point;
    /** True on a straight arc edge: the label takes the classic perpendicular nudge; false where `label` already stands off the line. */
    nudge: boolean;
    /** Dominant axis of the chord, for that nudge. */
    isHorizontal: boolean;
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const pt = (p: Point) => `${r2(p.x)} ${r2(p.y)}`;

/**
 * Centre of the handle `handleId` of `type` on an internal node (React Flow's `internals.handleBounds`,
 * relative to `internals.positionAbsolute`), or null when the node or the handle is not measured yet.
 */
export function handleCenterOf(node: any, handleId: string | null | undefined, type: 'source' | 'target'): Point | null {
    const bounds = node?.internals?.handleBounds?.[type];
    const pos = node?.internals?.positionAbsolute;
    if (!handleId || !Array.isArray(bounds) || !pos) return null;
    const h = bounds.find((b: any) => b?.id === handleId);
    if (!h) return null;
    return { x: pos.x + h.x + h.width / 2, y: pos.y + h.y + h.height / 2 };
}

/** The chord of an arc between its two ends; `id`, its edge's, orders a fan (P-2026-10-03-1304). */
export interface ArcChord {
    start: Point;
    end: Point;
    id?: string;
}

/**
 * What else an arc reads (P-2026-10-03-1304, docs/discovery/discovery_2026-10-03_derived_notations_edges.md §3.5,
 * §3.8): its own id, the arcs between the same two nodes in its own direction, and the boxes of the other nodes,
 * which a single arc's chord must not cross. Absent: the arc of R-VP-22, as before.
 */
export interface ArcContext {
    id?: string;
    same?: ReadonlyArray<ArcChord>;
    obstacles?: ReadonlyArray<{ x: number; y: number; width: number; height: number }>;
    /** The drawn curves of the other arcs, sampled (`sampleArcPath`): a single arc bowing round a box crosses none. */
    avoid?: ReadonlyArray<ReadonlyArray<Point>>;
    /** The label boxes of the other arcs: the curve and its own label keep off them. */
    avoidBoxes?: ReadonlyArray<{ x: number; y: number; width: number; height: number }>;
    /** This arc's own label, to keep it off the boxes above when the arc bows. */
    labelSize?: { width: number; height: number };
}

/** What a single arc keeps between itself and a box it bows round, and the most it bows to do so. */
export const ARC_CLEARANCE = 12;
export const ARC_CLEAR_MAX = 240;

type ArcBox = { x: number; y: number; width: number; height: number };

/** Whether the segment from `s` to `e` enters the box (Liang-Barsky). */
function segmentEntersBox(s: Point, e: Point, r: ArcBox): boolean {
    const dx = e.x - s.x, dy = e.y - s.y;
    const p = [-dx, dx, -dy, dy];
    const q = [s.x - r.x, r.x + r.width - s.x, s.y - r.y, r.y + r.height - s.y];
    let t0 = 0, t1 = 1;
    for (let i = 0; i < 4; i++) {
        if (p[i] === 0) {
            if (q[i] < 0) return false;
            continue;
        }
        const t = q[i] / p[i];
        if (p[i] < 0) {
            if (t > t1) return false;
            if (t > t0) t0 = t;
        } else {
            if (t < t0) return false;
            if (t < t1) t1 = t;
        }
    }
    return t1 - t0 > 1e-6;
}

/**
 * What a bow needs on each side (1: the chord's left normal, -1: its right) to take the quadratic from `s` to `e`
 * round every box its chord enters, with ARC_CLEARANCE to spare: for each box, its farthest corner on that side, reached
 * where the box's span on the chord comes nearest an end (the curve stands 2t(1-t) of its bow off the chord at t).
 * Null when the chord enters no box.
 */
function boxNeed(s: Point, e: Point, boxes: ReadonlyArray<ArcBox>): Map<number, number> | null {
    const dx = e.x - s.x, dy = e.y - s.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) return null;
    const u = { x: dx / len, y: dy / len };
    const n = { x: dy / len, y: -dx / len };
    const hit = boxes.filter(r => segmentEntersBox(s, e, r));
    if (hit.length === 0) return null;
    const need = new Map<number, number>([[1, 0], [-1, 0]]);
    for (const r of hit) {
        const corners = [[r.x, r.y], [r.x + r.width, r.y], [r.x, r.y + r.height], [r.x + r.width, r.y + r.height]];
        const ts = corners.map(([x, y]) => Math.min(0.98, Math.max(0.02, ((x - s.x) * u.x + (y - s.y) * u.y) / len)));
        const os = corners.map(([x, y]) => (x - s.x) * n.x + (y - s.y) * n.y);
        const t0 = Math.min(...ts), t1 = Math.max(...ts);
        const tm = Math.abs(t0 - 0.5) > Math.abs(t1 - 0.5) ? t0 : t1;
        const factor = 2 * tm * (1 - tm);
        for (const side of [1, -1]) {
            const depth = Math.max(0, ...os.map(o => side * o)) + ARC_CLEARANCE;
            need.set(side, Math.max(need.get(side) as number, depth / factor));
        }
    }
    return need;
}

/** The step of the bow search, in px of bow. */
const ARC_BOW_STEP = 4;
/** A crossing this close to the arc's own ends is its meeting with an edge at the same node, not a crossing. */
const ARC_END_SLACK = 6;

function properCross(a: Point, b: Point, c: Point, d: Point): Point | null {
    const r = { x: b.x - a.x, y: b.y - a.y }, q = { x: d.x - c.x, y: d.y - c.y };
    const den = r.x * q.y - r.y * q.x;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((c.x - a.x) * q.y - (c.y - a.y) * q.x) / den;
    const v = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
    return t > 0 && t < 1 && v > 0 && v < 1 ? { x: a.x + t * r.x, y: a.y + t * r.y } : null;
}

/**
 * The bow of a single arc whose chord enters a box (P-2026-10-03-1304, Q5): on the side the boxes ask less of first,
 * the smallest bow from what they ask, in steps of ARC_BOW_STEP up to ARC_CLEAR_MAX, whose curve enters no box,
 * crosses none of the `avoid` curves away from its own ends, and keeps itself and its own label off `labelBoxes` (its
 * label off the boxes too). When no bow does, the first that drops the labels; then the one that only clears the boxes;
 * null when the chord enters no box, or nothing clears them within ARC_CLEAR_MAX.
 */
function searchBow(s: Point, e: Point, boxes: ReadonlyArray<ArcBox>, avoid: ReadonlyArray<ReadonlyArray<Point>>, labelBoxes: ReadonlyArray<ArcBox> = [], labelSize?: { width: number; height: number }): number | null {
    const need = boxNeed(s, e, boxes);
    if (!need) return null;
    const dx = e.x - s.x, dy = e.y - s.y;
    const len = Math.hypot(dx, dy);
    const n = { x: dy / len, y: -dx / len };
    const mid = { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 };
    const curve = (b: number): Point[] => {
        const c = { x: mid.x + n.x * b, y: mid.y + n.y * b };
        const out: Point[] = [];
        for (let i = 0; i <= 48; i++) {
            const t = i / 48;
            out.push({ x: (1 - t) ** 2 * s.x + 2 * t * (1 - t) * c.x + t ** 2 * e.x, y: (1 - t) ** 2 * s.y + 2 * t * (1 - t) * c.y + t ** 2 * e.y });
        }
        return out;
    };
    const clearOfBoxes = (pts: Point[]) => !pts.some(p => boxes.some(r => p.x > r.x && p.x < r.x + r.width && p.y > r.y && p.y < r.y + r.height));
    const clearOfCurves = (pts: Point[]) => {
        for (const other of avoid) {
            for (let i = 1; i < pts.length; i++) {
                for (let j = 1; j < other.length; j++) {
                    const x = properCross(pts[i - 1], pts[i], other[j - 1], other[j]);
                    if (x && Math.hypot(x.x - s.x, x.y - s.y) > ARC_END_SLACK && Math.hypot(x.x - e.x, x.y - e.y) > ARC_END_SLACK) return false;
                }
            }
        }
        return true;
    };
    const inBox = (p: Point, r: ArcBox) => p.x > r.x && p.x < r.x + r.width && p.y > r.y && p.y < r.y + r.height;
    const overlaps = (a: ArcBox, r: ArcBox) => a.x < r.x + r.width && r.x < a.x + a.width && a.y < r.y + r.height && r.y < a.y + a.height;
    // The label where bowedArc puts it, ARC_LABEL_GAP past the apex, outwards.
    const ownLabel = (b: number): ArcBox | null => {
        if (!labelSize) return null;
        const g = ARC_LABEL_GAP * Math.sign(b);
        const x = mid.x + n.x * (b / 2 + g), y = mid.y + n.y * (b / 2 + g);
        return { x: x - labelSize.width / 2, y: y - labelSize.height / 2, width: labelSize.width, height: labelSize.height };
    };
    const clearOfLabels = (pts: Point[], b: number) => {
        if (pts.some(p => labelBoxes.some(r => inBox(p, r)))) return false;
        const own = ownLabel(b);
        return !own || (!labelBoxes.some(r => overlaps(own, r)) && !boxes.some(r => overlaps(own, r)));
    };
    const sides = (need.get(1) as number) <= (need.get(-1) as number) ? [1, -1] : [-1, 1];
    for (const side of sides) {
        for (let h = Math.max(need.get(side) as number, ARC_BOW_MIN); h <= ARC_CLEAR_MAX; h += ARC_BOW_STEP) {
            const pts = curve(side * h);
            if (clearOfBoxes(pts) && clearOfCurves(pts) && clearOfLabels(pts, side * h)) return side * h;
        }
    }
    // Then the curves without the labels, then the boxes alone.
    for (const side of sides) {
        for (let h = Math.max(need.get(side) as number, ARC_BOW_MIN); h <= ARC_CLEAR_MAX; h += ARC_BOW_STEP) {
            const pts = curve(side * h);
            if (clearOfBoxes(pts) && clearOfCurves(pts)) return side * h;
        }
    }
    for (const side of sides) {
        const h = need.get(side) as number;
        if (h <= ARC_CLEAR_MAX && clearOfBoxes(curve(side * h))) return side * h;
    }
    return null;
}

/**
 * Points along an arc's `d` as the arc helpers write it (`M L`, `M Q`, `M C`), `n` steps: the curve another arc
 * must not cross (P-2026-10-03-1304). Any other path gives its first point only.
 */
export function sampleArcPath(d: string, n = 32): Point[] {
    const v = (d.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number);
    const cmd = (d.match(/[LQC]/) ?? [])[0];
    const P = (i: number) => ({ x: v[i], y: v[i + 1] });
    if (v.length < 2) return [];
    const at = (t: number): Point => {
        if (cmd === 'L') { const [a, b] = [P(0), P(2)]; return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }; }
        if (cmd === 'Q') { const [a, c, b] = [P(0), P(2), P(4)]; return { x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * c.x + t ** 2 * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * c.y + t ** 2 * b.y }; }
        if (cmd === 'C') {
            const [a, c1, c2, b] = [P(0), P(2), P(4), P(6)];
            const k = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3];
            return { x: k[0] * a.x + k[1] * c1.x + k[2] * c2.x + k[3] * b.x, y: k[0] * a.y + k[1] * c1.y + k[2] * c2.y + k[3] * b.y };
        }
        return P(0);
    };
    if (!cmd) return [P(0)];
    const out: Point[] = [];
    for (let i = 0; i <= n; i++) out.push(at(i / n));
    return out;
}

/** The quadratic of a bow `b` on the chord's left normal, its label `ARC_LABEL_GAP` past the apex, outwards. */
function bowedArc(start: Point, end: Point, normal: Point, b: number, isHorizontal: boolean): ArcEdgeGeometry {
    const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
    const c = { x: mid.x + normal.x * b, y: mid.y + normal.y * b };
    const apex = { x: (start.x + 2 * c.x + end.x) / 4, y: (start.y + 2 * c.y + end.y) / 4 };
    const s = Math.sign(b);
    const label = { x: apex.x + normal.x * s * ARC_LABEL_GAP, y: apex.y + normal.y * s * ARC_LABEL_GAP };
    return { d: `M ${pt(start)} Q ${pt(c)} ${pt(end)}`, start, end, label, nudge: false, isHorizontal };
}

/**
 * An arc alone between its two nodes (P-2026-10-03-1304): a chord that enters another node's box bows round it,
 * crossing none of the `avoid` curves and keeping its curve and label off `avoidBoxes` where it can (`searchBow`);
 * otherwise the straight line of R-VP-22, from handle centre to handle centre.
 */
function singleArcGeometry(start: Point, end: Point, ctx: ArcContext): ArcEdgeGeometry {
    const b = searchBow(start, end, ctx.obstacles ?? [], ctx.avoid ?? [], ctx.avoidBoxes ?? [], ctx.labelSize);
    if (b !== null) {
        const dx = end.x - start.x, dy = end.y - start.y;
        const len = Math.hypot(dx, dy);
        return bowedArc(start, end, { x: dy / len, y: -dx / len }, b, Math.abs(dx) >= Math.abs(dy));
    }
    const isHorizontal = Math.abs(end.x - start.x) >= Math.abs(end.y - start.y);
    return { d: `M ${pt(start)} L ${pt(end)}`, start, end, label: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }, nudge: true, isHorizontal };
}

/**
 * The fan of n arcs between one pair of nodes (P-2026-10-03-1304): every member sorts the same chords the same way,
 * by their midpoints along the left normal of the lowest id's chord (an id that is absent, this arc's own first), ties
 * by id, and the k-th bows by ((n-1)/2 - k)/((n-1)/2) of its own height on that normal: the outer two by the full
 * height, the middle one of an odd fan straight. The chords keep the order of their slots (computeSidePositions orders
 * a side by edge id when the opposite node is the same), so no two cross.
 */
function fanArcGeometry(start: Point, end: Point, opposite: ReadonlyArray<ArcChord>, same: ReadonlyArray<ArcChord>, id: string | undefined): ArcEdgeGeometry {
    const self = { start, end, id };
    const chords: ArcChord[] = [self, ...opposite, ...same];
    const byId = (a: ArcChord, b: ArcChord) => (a.id === b.id ? 0 : a.id === undefined ? 1 : b.id === undefined ? -1 : a.id < b.id ? -1 : 1);
    const ref = [...chords].sort(byId)[0];
    const rl = Math.hypot(ref.end.x - ref.start.x, ref.end.y - ref.start.y) || 1;
    const rn = { x: (ref.end.y - ref.start.y) / rl, y: -(ref.end.x - ref.start.x) / rl };
    const midOf = (c: ArcChord) => ({ x: (c.start.x + c.end.x) / 2, y: (c.start.y + c.end.y) / 2 });
    const mean = chords.reduce((acc, c) => ({ x: acc.x + midOf(c).x / chords.length, y: acc.y + midOf(c).y / chords.length }), { x: 0, y: 0 });
    const keyed = chords.map(c => ({ c, p: (midOf(c).x - mean.x) * rn.x + (midOf(c).y - mean.y) * rn.y }));
    keyed.sort((a, b) => (Math.abs(a.p - b.p) >= 0.5 ? b.p - a.p : byId(a.c, b.c)));
    const rank = keyed.findIndex(k => k.c === self);
    const half = (chords.length - 1) / 2;
    const f = (half - rank) / half;
    const dx = end.x - start.x, dy = end.y - start.y;
    const isHorizontal = Math.abs(dx) >= Math.abs(dy);
    if (Math.abs(f) < 1e-9) {
        return { d: `M ${pt(start)} L ${pt(end)}`, start, end, label: midOf(self), nudge: true, isHorizontal };
    }
    const h = Math.min(ARC_BOW_MAX, Math.max(ARC_BOW_MIN, ARC_BOW_RATIO * Math.hypot(dx, dy)));
    return bowedArc(start, end, rn, f * h, isHorizontal);
}

/**
 * An arc edge from `start` to `end`. With no opposite edge: a straight line, its label at the
 * midpoint. With one or more (their chords in `opposite`, each from its own start to its own end):
 * a quadratic whose control point stands off the midpoint on the side AWAY from the mean midpoint
 * of the opposite chords, so the two arcs bow apart whichever slot each one got; on coincident
 * chords, to the left of the direction of travel, which is opposite for the two directions. The
 * label stands `ARC_LABEL_GAP` past the apex, outwards.
 * P-2026-10-03-1304: the single arc bows round the boxes in `ctx.obstacles`
 * (`singleArcGeometry`); three or more arcs between one pair, or two the same way (`ctx.same`), fan
 * out (`fanArcGeometry`); the pair above is unchanged.
 */
export function computeArcEdgeGeometry(start: Point, end: Point, opposite: ReadonlyArray<ArcChord>, ctx: ArcContext = {}): ArcEdgeGeometry {
    const dx = end.x - start.x, dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
    const isHorizontal = Math.abs(dx) >= Math.abs(dy);
    if (len < 1) {
        return { d: `M ${pt(start)} L ${pt(end)}`, start, end, label: mid, nudge: true, isHorizontal };
    }
    const same = ctx.same ?? [];
    // P-2026-10-03-1304: alone between its two nodes, bowed clear of the boxes on its chord.
    if (opposite.length === 0 && same.length === 0) return singleArcGeometry(start, end, ctx);
    // Three or more between one pair, or two the same way: the fan.
    if (opposite.length + same.length > 1 || same.length > 0) return fanArcGeometry(start, end, opposite, same, ctx.id);
    // The pair of R-VP-22, as before.
    // Left of the direction of travel, in screen coordinates (y down).
    const n = { x: dy / len, y: -dx / len };
    const other = opposite.reduce((acc, o) => ({ x: acc.x + (o.start.x + o.end.x) / 2 / opposite.length, y: acc.y + (o.start.y + o.end.y) / 2 / opposite.length }), { x: 0, y: 0 });
    const away = (mid.x - other.x) * n.x + (mid.y - other.y) * n.y;
    const side = Math.abs(away) < 0.5 ? 1 : Math.sign(away);
    const h = Math.min(ARC_BOW_MAX, Math.max(ARC_BOW_MIN, ARC_BOW_RATIO * len));
    const c = { x: mid.x + n.x * side * h, y: mid.y + n.y * side * h };
    const apex = { x: (start.x + 2 * c.x + end.x) / 4, y: (start.y + 2 * c.y + end.y) / 4 };
    const label = { x: apex.x + n.x * side * ARC_LABEL_GAP, y: apex.y + n.y * side * ARC_LABEL_GAP };
    return { d: `M ${pt(start)} Q ${pt(c)} ${pt(end)}`, start, end, label, nudge: false, isHorizontal };
}

/**
 * A self-loop over the top edge: a cubic from `start` to `end`, both on that edge, its control
 * points `ARC_LOOP_HEIGHT` above them and spread outwards, so the loop leaves upwards and the
 * arrow enters the top edge from above. The label stands `ARC_LABEL_GAP` above the loop's top.
 */
export function computeArcSelfLoopGeometry(start: Point, end: Point): ArcEdgeGeometry {
    const s = end.x >= start.x ? 1 : -1;
    const c1 = { x: start.x - s * ARC_LOOP_SPREAD, y: start.y - ARC_LOOP_HEIGHT };
    const c2 = { x: end.x + s * ARC_LOOP_SPREAD, y: end.y - ARC_LOOP_HEIGHT };
    const top = { x: (start.x + 3 * c1.x + 3 * c2.x + end.x) / 8, y: (start.y + 3 * c1.y + 3 * c2.y + end.y) / 8 };
    return {
        d: `M ${pt(start)} C ${pt(c1)}, ${pt(c2)}, ${pt(end)}`,
        start, end, label: { x: top.x, y: top.y - ARC_LABEL_GAP }, nudge: false, isHorizontal: true,
    };
}

// ═══════════════════════════════════════════════════════════════
// ELK route ends on a diamond (P-2026-10-03-1304, Q4 (b))
// ═══════════════════════════════════════════════════════════════
//
// ELK lays a diamond out as its box, so two routes may end side by side at the tip, off the outline. Each end takes a
// vertex instead: the end nearest a side's vertex keeps it, another end on that side moves to the free adjacent vertex
// its route turns towards, and with none free it stays on its side, moved onto the outline. Pure: UnifiedEdge gathers
// the ends of the routes in the store and refits its own route with refitRouteEnd.

/** An ELK route's end on a diamond: `route` runs from that end outwards. */
export interface DiamondEnd {
    key: string;
    side: Side;
    point: Point;
    route: ReadonlyArray<Point>;
}

const SIDE_NORMAL: Record<Side, Point> = { top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
/** How far a route leaves a vertex along its side's normal before it turns. */
export const DIAMOND_STUB = 16;

function diamondVertex(r: ArcBox, side: Side): Point {
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    return side === 'top' ? { x: cx, y: r.y } : side === 'bottom' ? { x: cx, y: r.y + r.height }
        : side === 'left' ? { x: r.x, y: cy } : { x: r.x + r.width, y: cy };
}

/** `p` on the diamond's edge of `side`'s half, at the same coordinate along the side. */
function onDiamondOutline(p: Point, r: ArcBox, side: Side): Point {
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2, hw = r.width / 2, hh = r.height / 2;
    if (side === 'top' || side === 'bottom') {
        const x = Math.min(r.x + r.width, Math.max(r.x, p.x));
        const dy = hh * (1 - Math.abs(x - cx) / hw);
        return { x, y: side === 'top' ? cy - dy : cy + dy };
    }
    const y = Math.min(r.y + r.height, Math.max(r.y, p.y));
    const dx = hw * (1 - Math.abs(y - cy) / hh);
    return { x: side === 'left' ? cx - dx : cx + dx, y };
}

/** Each end of `ends` on the diamond `rect`, by key: the vertex it takes and its side (see above). */
export function spreadDiamondEnds(rect: ArcBox, ends: ReadonlyArray<DiamondEnd>): Map<string, { point: Point; side: Side }> {
    const out = new Map<string, { point: Point; side: Side }>();
    const taken = new Set<Side>(ends.map(e => e.side));
    for (const side of ['top', 'right', 'bottom', 'left'] as Side[]) {
        const v = diamondVertex(rect, side);
        const list = ends.filter(e => e.side === side)
            .sort((a, b) => (Math.hypot(a.point.x - v.x, a.point.y - v.y) - Math.hypot(b.point.x - v.x, b.point.y - v.y)) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
        if (list.length === 0) continue;
        out.set(list[0].key, { point: v, side });
        const across = side === 'top' || side === 'bottom';
        for (const e of list.slice(1)) {
            // Where the route turns: its first point off the end's own line, along the side.
            const turn = e.route.find(p => (across ? Math.abs(p.x - e.point.x) : Math.abs(p.y - e.point.y)) > 1);
            const along = turn ? (across ? turn.x - v.x : turn.y - v.y) : 0;
            const prefs: Side[] = across ? (along < 0 ? ['left', 'right'] : ['right', 'left']) : (along < 0 ? ['top', 'bottom'] : ['bottom', 'top']);
            const free = prefs.find(p => !taken.has(p));
            if (free) {
                taken.add(free);
                out.set(e.key, { point: diamondVertex(rect, free), side: free });
            } else {
                out.set(e.key, { point: onDiamondOutline(e.point, rect, side), side });
            }
        }
    }
    return out;
}

/** The points without repeats and without a middle point on a straight run. */
function simplifyOrthogonal(pts: Point[]): Point[] {
    const out: Point[] = [];
    for (const p of pts) {
        const q = out[out.length - 1];
        if (q && Math.abs(q.x - p.x) < 0.01 && Math.abs(q.y - p.y) < 0.01) continue;
        out.push(p);
        while (out.length >= 3) {
            const [a, b, c] = out.slice(-3);
            const sameX = Math.abs(a.x - b.x) < 0.01 && Math.abs(b.x - c.x) < 0.01;
            const sameY = Math.abs(a.y - b.y) < 0.01 && Math.abs(b.y - c.y) < 0.01;
            if (!sameX && !sameY) break;
            out.splice(out.length - 2, 1);
        }
    }
    return out;
}

/**
 * An orthogonal route with one end moved to `point` on `side` of its node (`at` says which end). On the side the
 * last leg already enters, the leg slides across; a lone leg slides whole when its other end can move to the same
 * coordinate within `otherSpan` (that end's side, corners kept clear), else it gets a jog. On another side the route leaves the vertex
 * along that side's normal: as far as the run it already makes there when that run lies beyond DIAMOND_STUB, else
 * DIAMOND_STUB, then joins the route with one turn.
 */
export function refitRouteEnd(points: ReadonlyArray<Point>, at: 'start' | 'end', point: Point, side: Side, otherSpan?: readonly [number, number]): Point[] {
    const pts = (at === 'start' ? [...points].reverse() : [...points]).map(p => ({ ...p }));
    const n = pts.length;
    if (n < 2) {
        const lone = [...pts, point];
        return at === 'start' ? lone.reverse() : lone;
    }
    const vertical = side === 'top' || side === 'bottom';
    const last = pts[n - 1], prev = pts[n - 2];
    const lastLegVertical = Math.abs(prev.x - last.x) < 0.01;
    const nrm = SIDE_NORMAL[side];
    const fromOutside = (prev.x - point.x) * nrm.x + (prev.y - point.y) * nrm.y > 0;
    let out: Point[];
    if (vertical === lastLegVertical && fromOutside) {
        const c = vertical ? point.x : point.y;
        if (n === 2 && otherSpan && c >= otherSpan[0] - 0.01 && c <= otherSpan[1] + 0.01) {
            out = vertical ? [{ x: c, y: prev.y }, point] : [{ x: prev.x, y: c }, point];
        } else if (n === 2) {
            const mid = vertical ? (prev.y + point.y) / 2 : (prev.x + point.x) / 2;
            out = vertical
                ? [prev, { x: prev.x, y: mid }, { x: point.x, y: mid }, point]
                : [prev, { x: mid, y: prev.y }, { x: mid, y: point.y }, point];
        } else {
            pts[n - 1] = point;
            if (vertical) pts[n - 2].x = point.x; else pts[n - 2].y = point.y;
            out = pts;
        }
    } else {
        const head = pts.slice(0, n - 1);
        const a = head[head.length - 1];
        const b = head.length >= 2 ? head[head.length - 2] : null;
        const beyond = (p: Point) => (p.x - point.x) * nrm.x + (p.y - point.y) * nrm.y;
        // The route already runs along the normal past the stub (b to a): leave the vertex straight to b's line.
        const parallel = b && (vertical ? Math.abs(b.x - a.x) < 0.01 : Math.abs(b.y - a.y) < 0.01);
        if (b && parallel && beyond(b) >= DIAMOND_STUB) {
            const t = vertical ? { x: point.x, y: b.y } : { x: b.x, y: point.y };
            out = [...head.slice(0, -1), t, point];
        } else {
            const t = { x: point.x + nrm.x * DIAMOND_STUB, y: point.y + nrm.y * DIAMOND_STUB };
            const corner = vertical ? { x: a.x, y: t.y } : { x: t.x, y: a.y };
            out = [...head, corner, t, point];
        }
    }
    const simple = simplifyOrthogonal(out);
    return at === 'start' ? simple.reverse() : simple;
}

/** The ends of a self-loop drawn at the centre of the top edge of `rect`, when its handles are not both on top. */
export function topLoopEnds(rect: Rect): { start: Point; end: Point } {
    const cx = rect.x + rect.width / 2;
    return { start: { x: cx - ARC_LOOP_HALF_SPAN, y: rect.y }, end: { x: cx + ARC_LOOP_HALF_SPAN, y: rect.y } };
}

// ═══════════════════════════════════════════════════════════════
// Edge ends (slice E, P-2026-09-30-1810): the line stops at the glyph's back
// ═══════════════════════════════════════════════════════════════
//
// The drawn `d` is cut at each end by the glyph's back (edgeEndGlyphs `back`), on the first and on
// the last drawing command: a line exactly, a quadratic (the arc) or a cubic (the bezier, the loop)
// split by de Casteljau at the parameter whose arc length matches. Every builder in use writes
// absolute M, L, Q, C and A commands (roundManhattanPath, buildFinalPath, the arc helpers, xyflow's
// straight and bezier paths): anything else is left as drawn, as is an end whose command is an A.
// Pure: UnifiedEdge calls it on the path it would draw, only for an end that has a glyph.

/** Where an end was cut: the new end point, the original end (the tip), the length cut, the angle at to tip. */
export interface TrimmedEnd {
    at: Point;
    tip: Point;
    length: number;
    /** Degrees, the direction from `at` to `tip`, two decimals. */
    angle: number;
}

export interface TrimmedPath {
    d: string;
    start: TrimmedEnd | null;
    end: TrimmedEnd | null;
}

/** Below this the rest of a command is not kept: a cut never reaches a command's other end. */
const TRIM_KEEP = 0.5;
const TRIM_SAMPLES = 32;

interface PathCommand { cmd: string; args: number[] }

function parseAbsolutePath(d: string): PathCommand[] | null {
    const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi);
    if (!tokens || tokens[0] !== 'M') return null;
    const arity: Record<string, number> = { M: 2, L: 2, Q: 4, C: 6, A: 7 };
    const out: PathCommand[] = [];
    let i = 0;
    while (i < tokens.length) {
        const cmd = tokens[i++];
        const n = arity[cmd];
        if (n === undefined) return null;
        const args = tokens.slice(i, i + n).map(Number);
        if (args.length !== n || args.some(v => !Number.isFinite(v))) return null;
        i += n;
        out.push({ cmd, args });
    }
    return out.length >= 2 ? out : null;
}

/** The control polygon of a drawing command from `from`: its points, the end last. */
const polygonOf = (from: Point, c: PathCommand): Point[] => {
    const pts: Point[] = [from];
    for (let k = 0; k < c.args.length; k += 2) pts.push({ x: c.args[k], y: c.args[k + 1] });
    return pts;
};

/** de Casteljau: the point at `t` and the two halves' control polygons. */
function splitPolygon(p: Point[], t: number): { left: Point[]; right: Point[] } {
    const left: Point[] = [p[0]];
    const right: Point[] = [p[p.length - 1]];
    let q = p;
    while (q.length > 1) {
        q = q.slice(1).map((v, k) => ({ x: q[k].x + (v.x - q[k].x) * t, y: q[k].y + (v.y - q[k].y) * t }));
        left.push(q[0]);
        right.unshift(q[q.length - 1]);
    }
    return { left, right };
}

const pointAt = (p: Point[], t: number): Point => splitPolygon(p, t).left[p.length - 1];

/** Cumulative arc lengths at TRIM_SAMPLES + 1 parameters, from t = 0. */
function arcTable(p: Point[]): number[] {
    const table = [0];
    let prev = p[0];
    for (let k = 1; k <= TRIM_SAMPLES; k++) {
        const c = p.length === 2 ? { x: p[0].x + (p[1].x - p[0].x) * k / TRIM_SAMPLES, y: p[0].y + (p[1].y - p[0].y) * k / TRIM_SAMPLES } : pointAt(p, k / TRIM_SAMPLES);
        table.push(table[k - 1] + Math.hypot(c.x - prev.x, c.y - prev.y));
        prev = c;
    }
    return table;
}

/** The parameter at arc length `s` from t = 0, by the table. */
function paramAt(table: number[], s: number): number {
    for (let k = 1; k < table.length; k++) {
        if (table[k] >= s) {
            const seg = table[k] - table[k - 1];
            return (k - 1 + (seg > 0 ? (s - table[k - 1]) / seg : 0)) / TRIM_SAMPLES;
        }
    }
    return 1;
}

const angleOf = (at: Point, tip: Point) => r2(Math.atan2(tip.y - at.y, tip.x - at.x) * 180 / Math.PI);

/**
 * Cut `length` off the end of a drawing command (from `from`): the new command, or null when it cannot be
 * cut (an arc, a degenerate command). The cut is at most the command's length less TRIM_KEEP.
 */
function cutEnd(from: Point, c: PathCommand, length: number): { cmd: PathCommand; cut: TrimmedEnd } | null {
    if (c.cmd !== 'L' && c.cmd !== 'Q' && c.cmd !== 'C') return null;
    const p = polygonOf(from, c);
    const table = arcTable(p);
    const total = table[table.length - 1];
    const a = Math.min(length, total - TRIM_KEEP);
    if (!(a > 0)) return null;
    const t = c.cmd === 'L' ? 1 - a / total : paramAt(table, total - a);
    const left = c.cmd === 'L' ? [p[0], { x: p[0].x + (p[1].x - p[0].x) * t, y: p[0].y + (p[1].y - p[0].y) * t }] : splitPolygon(p, t).left;
    const kept = left.slice(1).map(q => ({ x: r2(q.x), y: r2(q.y) }));
    const at = kept[kept.length - 1];
    const tip = p[p.length - 1];
    return { cmd: { cmd: c.cmd, args: kept.flatMap(q => [q.x, q.y]) }, cut: { at, tip, length: r2(a), angle: angleOf(at, tip) } };
}

/** Cut `length` off the start of a drawing command (from `from`): the new start point and command, or null. */
function cutStart(from: Point, c: PathCommand, length: number): { start: Point; cmd: PathCommand; cut: TrimmedEnd } | null {
    if (c.cmd !== 'L' && c.cmd !== 'Q' && c.cmd !== 'C') return null;
    const p = polygonOf(from, c);
    const table = arcTable(p);
    const total = table[table.length - 1];
    const a = Math.min(length, total - TRIM_KEEP);
    if (!(a > 0)) return null;
    const t = c.cmd === 'L' ? a / total : paramAt(table, a);
    const right = c.cmd === 'L' ? [{ x: p[0].x + (p[1].x - p[0].x) * t, y: p[0].y + (p[1].y - p[0].y) * t }, p[1]] : splitPolygon(p, t).right;
    const kept = right.map((q, k) => (k === right.length - 1 ? q : { x: r2(q.x), y: r2(q.y) }));
    const at = kept[0];
    return { start: at, cmd: { cmd: c.cmd, args: kept.slice(1).flatMap(q => [q.x, q.y]) }, cut: { at, tip: from, length: r2(a), angle: angleOf(at, from) } };
}

/**
 * The drawn path `d` with `startTrim` px cut off its start and `endTrim` px off its end, and where each end
 * was cut (null where nothing was). Both trims 0: `d` itself, byte for byte. A path this cannot read is
 * returned as drawn, with no cut.
 */
export function trimPathEnds(d: string, startTrim: number, endTrim: number): TrimmedPath {
    if (!(startTrim > 0) && !(endTrim > 0)) return { d, start: null, end: null };
    const cmds = parseAbsolutePath(d);
    if (!cmds || cmds.slice(1).some(c => c.cmd === 'M')) return { d, start: null, end: null };
    const startOf = (k: number): Point => {
        const a = cmds[k - 1].args;
        return { x: a[a.length - 2], y: a[a.length - 1] };
    };
    let end: TrimmedEnd | null = null;
    let start: TrimmedEnd | null = null;
    const lastIdx = cmds.length - 1;
    if (endTrim > 0) {
        const r = cutEnd(startOf(lastIdx), cmds[lastIdx], endTrim);
        if (r) { cmds[lastIdx] = r.cmd; end = r.cut; }
    }
    if (startTrim > 0) {
        const r = cutStart(startOf(1), cmds[1], startTrim);
        if (r) { cmds[0] = { cmd: 'M', args: [r.start.x, r.start.y] }; cmds[1] = r.cmd; start = r.cut; }
    }
    if (!start && !end) return { d, start: null, end: null };
    return { d: cmds.map(c => `${c.cmd} ${c.args.join(' ')}`).join(' '), start, end };
}
