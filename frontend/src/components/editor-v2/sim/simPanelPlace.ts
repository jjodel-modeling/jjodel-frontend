/**
 * Where the Simulation panel sits (P-2026-12-06-2336, item 3; the chat's option (d)). Pure, so the bench imports it:
 * SimulationPanel itself does not import in node.
 *
 * The panel lives in the dock's stacking context, so it cannot rise above the Properties+Tree rail
 * (`--jj-canvas-right-inset`); it has to fit left of it. Its slot beside the palette clears the palette and the
 * minimized Jodie button (simulation-panel.scss `.sim-panel`). When the box does not fit there, the panel moves over
 * the palette, into the 16px slot a pane without the palette uses, and its width is held to the visible canvas.
 */

/** `.sim-panel`'s `left`: 200px palette + 16px Jodie offset + 48px Jodie width + 16px gutter. */
export const SIM_BESIDE_LEFT = 200 + 16 + 48 + 16;
/** `.sim-panel--over-palette` and `.editor-v2--off-palette > .sim-panel`: 16px in from the pane. */
export const SIM_PALETTE_LEFT = 16;
/** `.sim-panel--open`'s `width`. */
export const SIM_OPEN_WIDTH = 288;
/** The gap kept between the box and the rail. */
export const SIM_GUTTER = 16;

export interface SimPanelPlace {
    /** The box moves over the palette (`sim-panel--over-palette`). */
    overPalette: boolean;
    /** An inline `max-width` in px, or `null` when the box fits as it is. */
    maxWidth: number | null;
}

/**
 * The panel's place in a frame `frameWidth` px wide, of which the rail covers `railInset` px on the right, for a box
 * `boxWidth` px wide. `offPalette`: the pane hosts no palette, the box is already in the 16px slot.
 */
export function simPanelPlace(frameWidth: number, railInset: number, boxWidth: number, offPalette: boolean): SimPanelPlace {
    const visible = frameWidth - railInset;
    const overPalette = !offPalette && SIM_BESIDE_LEFT + boxWidth + SIM_GUTTER > visible;
    if (!offPalette && !overPalette) return { overPalette, maxWidth: null };
    const room = Math.max(0, visible - SIM_PALETTE_LEFT - SIM_GUTTER);
    return { overPalette, maxWidth: boxWidth > room ? room : null };
}
