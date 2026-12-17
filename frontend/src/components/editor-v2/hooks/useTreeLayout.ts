import { useMemo, useEffect, useCallback, useSyncExternalStore } from 'react';
import { useStore, useEdges, useStoreApi, type Node, type ReactFlowState } from '@xyflow/react';
import {
    computeTreeConnectorPath,
    registerEdgePath,
    unregisterEdgePath,
    getEdgeCrossings,
    subscribeEdgePaths,
    getEdgePathsVersion,
    buildFinalPath,
    roundManhattanPath,
    parsePathPoints,
    parsePathSubPaths,
    pointsToPath,
    treeBusCornerRadius,
    treeBranchAnchor,
    treeBranchHandleAnchor,
    treeChildBox,
    type NodeRect,
    type TreeBranch,
    type TreeHandleBound,
} from '../utils/edgeUtils';
import { occupiesCanvas } from '../sim/simHideEvents';

// Stable empty array returned by the nodes selector for non-inheritance edges,
// so their subscription never fires (Object.is-equal on every store notification).
const EMPTY_NODES: Node[] = [];

export interface TreeGeometry {
    trunkPath: string;
    barAndBranchesPath: string;
    branchPaths: Map<string, string>;
    /** Where the trunk meets the bar — null with no bar, and null when the trunk
     *  lands on an end of the bar, where nothing else meets it */
    junction?: { x: number; y: number } | null;
    /** Radius of the trunk's own elbow, > 0 only when the trunk lands on a bar end */
    trunkElbowRadius?: number;
}

export interface TreeLayoutResult {
    /** Whether this edge is part of a multi-inheritance group */
    isGrouped: boolean;
    /** Whether this edge is the primary renderer in its group */
    isPrimary: boolean;
    /** Whether any edge in the group is selected */
    anyInGroupSelected: boolean;
    /** Tree geometry (trunk, bar, branches) — null if not grouped */
    treeGeometry: TreeGeometry | null;
    /** Final trunk path with bridge arcs at crossings */
    trunkPathFinal: string;
    /** Final bar+branches path with bridge arcs at crossings */
    barBranchesPathFinal: string;
    /** Group ID for crossing exclusion — shared by all edges and segments in the same tree.
     *  Inheritance edges should pass this when registering their individual paths. */
    treeGroupId: string | undefined;
}

/**
 * Hook that handles inheritance tree grouping, geometry, path registration,
 * and obstacle management for grouped inheritance edges.
 *
 * Extracted from InheritanceEdge to be used by UnifiedEdge.
 */
export function useTreeLayout(
    edgeId: string,
    source: string,
    target: string,
    sourceX: number,
    sourceY: number,
    targetX: number,
    targetY: number,
    sourceSide: string,
    selected: boolean | undefined,
    isInheritance: boolean,
): TreeLayoutResult {
    // Nodes subscription gated on isInheritance: tree geometry consumes allNodes
    // only for grouped inheritance edges. Every other edge gets the stable
    // EMPTY_NODES constant and never re-renders on node changes (leva 2,
    // discovery 2026-07-20_trickle_leve_2_3). All consumers below are gated on
    // isGrouped, which is always false when isInheritance is false.
    const allNodes = useStore(
        useCallback((s: ReactFlowState) => (isInheritance ? (s.nodes as Node[]) : EMPTY_NODES), [isInheritance])
    );
    const allEdges = useEdges();
    const storeApi = useStoreApi();

    // Tree group detection — find all inheritance edges targeting the same parent
    const group = useMemo(() => {
        if (!isInheritance) return [];
        return allEdges
            .filter(e => {
                if (e.type !== 'inheritance' || e.target !== target) return false;
                // Exclude edges with anchors pinned to non-standard sides from tree grouping
                const srcAnchor = (e.data as any)?.sourceAnchor;
                if (srcAnchor?.mode === 'pinned' && srcAnchor.side !== 'top') return false;
                const tgtAnchor = (e.data as any)?.targetAnchor;
                if (tgtAnchor?.mode === 'pinned' && tgtAnchor.side !== 'bottom') return false;
                return true;
            })
            .sort((a, b) => a.id.localeCompare(b.id));
    }, [allEdges, target, isInheritance]);

    const isPrimary = group.length > 0 && group[0].id === edgeId;
    const isGrouped = group.length > 1;

    // Unified selection: highlight whole tree when any edge in the group is selected
    const anyInGroupSelected = useMemo(() => {
        if (!isGrouped) return !!selected;
        return group.some(e => e.selected);
    }, [isGrouped, group, selected]);

    // Build set of node IDs to exclude from obstacle checks (parent + all children in tree)
    const treeExcludeIds = useMemo(() => {
        if (!isGrouped) return new Set<string>();
        const ids = new Set<string>();
        ids.add(target); // parent node
        for (const edge of group) {
            ids.add(edge.source); // child nodes
        }
        return ids;
    }, [isGrouped, group, target]);

    // Measured source handles of the group (P-2026-12-10-1610). updateNodeInternals
    // stores new handleBounds without touching s.nodes, so allNodes alone would miss a
    // handle that moved along its side; this key re-runs the geometry when one does.
    const handleKey = useStore(
        useCallback((s: ReactFlowState) => {
            if (!isInheritance || group.length < 2) return '';
            let key = '';
            for (const e of group) {
                const bounds = (s.nodeLookup.get(e.source) as any)?.internals?.handleBounds?.source as TreeHandleBound[] | null | undefined;
                const h = bounds?.find(b => b.id === e.sourceHandle);
                key += h ? `${e.id}:${h.x},${h.y},${h.width},${h.height};` : `${e.id}:-;`;
            }
            return key;
        }, [isInheritance, group])
    );

    // Tree connector geometry
    const treeGeometry = useMemo((): TreeGeometry | null => {
        if (!isGrouped) return null;

        const branches: TreeBranch[] = [];

        // Sizes come from the subscribed `nodes` array, positions from nodeLookup:
        //   - allNodes is what re-runs this memo, so reading the size there keeps the
        //     value and the trigger on the same snapshot — a size read only from the
        //     imperative lookup can be newer than the render that asked for it;
        //   - positionAbsolute is the coordinate the paths are drawn in, while
        //     node.position is relative to the parent and is wrong for every node
        //     inside a package container.
        const nodeMap = new Map(allNodes.map(n => [n.id, n]));
        const lookup = storeApi.getState().nodeLookup;

        for (const edge of group) {
            const node = nodeMap.get(edge.source) ?? (lookup.get(edge.source) as any);
            // Only a child that is not on this canvas at all has nothing to connect to.
            if (!node) continue;

            const internals = lookup.get(edge.source) as any;
            const p = internals?.internals?.positionAbsolute ?? node.position ?? { x: 0, y: 0 };

            // treeChildBox always answers: an unmeasured child still gets its branch,
            // anchored on the fallback width and corrected as soon as the measure
            // arrives. Dropping it here would take the branch away AND shrink the bus
            // to the children that remain.
            const box = treeChildBox({
                x: p.x,
                y: p.y,
                measuredWidth: node.measured?.width,
                measuredHeight: node.measured?.height,
                declaredWidth: (node as any).width,
                declaredHeight: (node as any).height,
            });
            // The branch starts where the dot of its handle is drawn (P-2026-12-10-1610);
            // the centre of the side only while that handle is not measured yet.
            const anchor = treeBranchHandleAnchor(
                internals?.internals?.positionAbsolute,
                internals?.internals?.handleBounds?.source,
                edge.sourceHandle,
            ) ?? treeBranchAnchor(box, sourceSide);

            // The other edge ends on the child's branch side: the detour takes the column
            // whose jog crosses fewer of them (P-2026-12-17-0820).
            const ports: number[] = [];
            for (const o of allEdges) {
                if (o.id === edge.id) continue;
                for (const role of ['source', 'target'] as const) {
                    if ((role === 'source' ? o.source : o.target) !== edge.source) continue;
                    const q = treeBranchHandleAnchor(
                        internals?.internals?.positionAbsolute,
                        internals?.internals?.handleBounds?.[role],
                        role === 'source' ? o.sourceHandle : o.targetHandle,
                    );
                    if (q && Math.abs(q.y - anchor.y) < 1) ports.push(q.x);
                }
            }
            branches.push({ childX: anchor.x, childY: anchor.y, childBottom: box.y + box.height, edgeId: edge.id, childId: edge.source, ports });
        }

        // Boxes a branch goes around. Only the detours read them: the bar search
        // keeps its empty obstacle list, so the bar stays where it was.
        const rects: NodeRect[] = [];
        for (const n of allNodes) {
            if (!occupiesCanvas(n)) continue;
            const w = n.measured?.width ?? (n as any).width ?? 0;
            const h = n.measured?.height ?? (n as any).height ?? 0;
            if (!w || !h) continue;
            const pa = (lookup.get(n.id) as any)?.internals?.positionAbsolute ?? n.position;
            rects.push({ id: n.id, type: n.type ?? '', rect: { x: pa.x, y: pa.y, width: w, height: h } });
        }

        return computeTreeConnectorPath(targetX, targetY, branches, [], treeExcludeIds, { detour: { rects, parentId: target } });
        // allNodes and handleKey are the reactivity sources (moves, measures, handle
        // bounds), not values read here; allEdges is read for the ports.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isGrouped, group, allNodes, allEdges, handleKey, storeApi, targetX, targetY, sourceSide, treeExcludeIds, target]);

    // Register tree geometry paths for crossing detection.
    // All segments use treeGroupId = target (parent node ID) so that
    // crossings between the tree and its member inheritance edges are suppressed.
    const treeGroupId = `tree_${target}`;

    useEffect(() => {
        if (!isPrimary || !isGrouped || !treeGeometry) return;

        const treeIds: string[] = [];

        const trunkPts = parsePathPoints(treeGeometry.trunkPath);
        if (trunkPts.length >= 2) {
            const tid = `${edgeId}__trunk`;
            registerEdgePath(tid, trunkPts, source, target, treeGroupId);
            treeIds.push(tid);
        }

        if (treeGeometry.barAndBranchesPath) {
            const subPaths = parsePathSubPaths(treeGeometry.barAndBranchesPath);
            subPaths.forEach((pts, idx) => {
                if (pts.length >= 2) {
                    const sid = `${edgeId}__tree_${idx}`;
                    registerEdgePath(sid, pts, source, target, treeGroupId);
                    treeIds.push(sid);
                }
            });
        }

        return () => { treeIds.forEach(tid => unregisterEdgePath(tid)); };
    }, [edgeId, isPrimary, isGrouped, treeGeometry, source, target, treeGroupId]);

    // Active-canvas filter for crossing detection (see getEdgeCrossings docs).
    const activeNodeIds = useMemo(() => new Set(allNodes.map(n => n.id)), [allNodes]);
    // Paths register in effects, after these crossings were computed: re-read them
    // when the registry changes, as UnifiedEdge does (P-2026-10-02-1450, T9).
    const edgePathsVersion = useSyncExternalStore(subscribeEdgePaths, getEdgePathsVersion, getEdgePathsVersion);

    // Compute crossings for tree segments so they also get bridge arcs
    const trunkPathFinal = useMemo(() => {
        if (!isPrimary || !isGrouped || !treeGeometry) return '';
        const trunkPts = parsePathPoints(treeGeometry.trunkPath);
        if (trunkPts.length < 2) return treeGeometry.trunkPath;
        // The radius comes from the geometry: it is 0 unless the trunk lands on an
        // end of the bar, and there it is already clamped to the segments it joins.
        // A straight trunk is two points, which both helpers leave alone.
        const elbow = treeGeometry.trunkElbowRadius ?? 0;
        const trunkCrossings = getEdgeCrossings(`${edgeId}__trunk`, trunkPts, activeNodeIds, []);
        if (trunkCrossings.length > 0) {
            return buildFinalPath(trunkPts, trunkCrossings, elbow, 6);
        }
        return roundManhattanPath(treeGeometry.trunkPath, elbow);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [edgeId, isPrimary, isGrouped, treeGeometry, activeNodeIds, allEdges, edgePathsVersion]);

    const barBranchesPathFinal = useMemo(() => {
        if (!isPrimary || !isGrouped || !treeGeometry?.barAndBranchesPath) return treeGeometry?.barAndBranchesPath || '';
        const subPaths = parsePathSubPaths(treeGeometry.barAndBranchesPath);
        const finalParts: string[] = [];
        for (let idx = 0; idx < subPaths.length; idx++) {
            const pts = subPaths[idx];
            if (pts.length < 2) {
                finalParts.push(pointsToPath(pts));
                continue;
            }
            // Per sub-path: the radius applies to the ONE corner an outer child's
            // L carries, clamped to half its shortest segment. An interior child is
            // a two-point vertical and gets 0 — its T-junction stays square.
            const radius = treeBusCornerRadius(pts);
            const segCrossings = getEdgeCrossings(`${edgeId}__tree_${idx}`, pts, activeNodeIds, []);
            if (segCrossings.length > 0) {
                finalParts.push(buildFinalPath(pts, segCrossings, radius, 6));
            } else {
                finalParts.push(roundManhattanPath(pointsToPath(pts), radius));
            }
        }
        return finalParts.join(' ');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [edgeId, isPrimary, isGrouped, treeGeometry, allNodes, allEdges, edgePathsVersion]);

    return {
        isGrouped,
        isPrimary,
        anyInGroupSelected,
        treeGeometry,
        trunkPathFinal,
        barBranchesPathFinal,
        treeGroupId: isInheritance ? treeGroupId : undefined,
    };
}
