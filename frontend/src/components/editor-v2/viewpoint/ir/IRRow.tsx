/**
 * IRRow — renders a single containment child as an inline text row (Fase R2).
 *
 * Read-only (spec R2 P2: no selection, no inline editing — nothing but rendering).
 * The child's row view is resolved for its own concrete metaclass (resolveRowView, R1)
 * with the built-in defaultRowViewIR fallback; the component owns a per-child
 * subscription (useIRRowView) so it re-renders on a change to the CHILD without
 * touching the host node. Same `.ir-row` class as the slot-mode rows for visual
 * consistency (no new style).
 */
import { useIRRowView } from './irResolve';
import { resolveTextStyle } from './IRNodeContent';
import { wrapMaxWidth } from './irCompile';

export interface IRRowProps {
    /** DObject id of the containment child rendered by this row. */
    childObjectId: string;
    /** S3b: why the child is an orphan slot (its feature is gone, or out of the closure); present, it marks the row. */
    orphan?: string;
    /** R-GV-20: the wrap width of the host compartment's `rowFormat.style`; the row view's own `wrap` wins. */
    wrapMaxWidth?: number;
    /** R-GV-23: the host compartment's `rowFormat.gap` in px; the row view's own `gap` wins. */
    segmentGap?: number;
}

function IRRow({ childObjectId, orphan, wrapMaxWidth: hostWrap, segmentGap: hostGap }: IRRowProps) {
    const res = useIRRowView(childObjectId);
    if (!res) return null;
    const { compiled, objectId, readCtx } = res;
    if (!compiled.visible(readCtx, objectId)) return null;
    // Row style (ir-1.3 TS2) inline on the row itself: it wins over the host
    // compartment's rowFormat.style and the host node's shape.text, both of which
    // reach here by inheritance. R-GV-20: the wrap width, own over the host's, as a class and a max-width.
    // R-GV-23: the gap between the segments, own over the host's, as a class and an inline gap.
    const wrapW = wrapMaxWidth(compiled.style) ?? hostWrap;
    const gapPx = compiled.segmentGap ?? hostGap;
    const textStyle = resolveTextStyle(compiled.style, readCtx, objectId);
    const className = `${orphan !== undefined ? 'ir-row ir-row--orphan' : 'ir-row'}${wrapW !== undefined ? ' ir-row--wrap' : ''}${gapPx !== undefined ? ' ir-row--gap' : ''}`;
    return (
        <div
            className={className}
            style={wrapW !== undefined || gapPx !== undefined
                ? { ...textStyle, ...(wrapW !== undefined ? { maxWidth: `${wrapW}px` } : {}), ...(gapPx !== undefined ? { gap: `${gapPx}px` } : {}) }
                : textStyle}
            title={orphan}
        >
            {orphan !== undefined && <span className="ir-row__orphan-marker" aria-label={orphan}>!</span>}
            {compiled.template.map((seg, i) => {
                const v = seg(readCtx, objectId);
                return <span key={i}>{v == null ? '' : String(v)}</span>;
            })}
        </div>
    );
}

export default IRRow;
