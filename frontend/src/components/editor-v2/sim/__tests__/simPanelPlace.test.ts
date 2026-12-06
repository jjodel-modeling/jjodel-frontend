import { describe, expect, it } from 'vitest';
import { SIM_BESIDE_LEFT, SIM_GUTTER, SIM_PALETTE_LEFT, simPanelPlace } from '../simPanelPlace';

// P-2026-12-06-2336, item 3: the Simulation panel beside the palette when it fits left of the rail, over the palette
// otherwise, its width held to the visible canvas. The numbers are the probe's (1600 and 1280 px windows, Text tab open).
describe('simPanelPlace', () => {
    it('the slot beside the palette is the one the stylesheet sets', () => {
        expect(SIM_BESIDE_LEFT).toBe(200 + 16 + 48 + 16);
        expect(SIM_PALETTE_LEFT).toBe(16);
        expect(SIM_GUTTER).toBe(16);
    });

    it('stays beside the palette, unclamped, when the box fits left of the rail', () => {
        expect(simPanelPlace(2000, 408, 288, false)).toEqual({ overPalette: false, maxWidth: null });
    });

    it('fits exactly: slot + box + gutter equal to the visible width stays beside', () => {
        expect(simPanelPlace(280 + 288 + 16 + 100, 100, 288, false)).toEqual({ overPalette: false, maxWidth: null });
        expect(simPanelPlace(280 + 288 + 16 + 99, 100, 288, false)).toEqual({ overPalette: true, maxWidth: null });
    });

    it('moves over the palette at 1600 px (frame 888, rail 408), still at full width', () => {
        expect(simPanelPlace(888, 408, 288, false)).toEqual({ overPalette: true, maxWidth: null });
    });

    it('moves over the palette at 1280 px (frame 639, rail 408) and holds the width to the visible canvas', () => {
        expect(simPanelPlace(639, 408, 288, false)).toEqual({ overPalette: true, maxWidth: 639 - 408 - 32 });
    });

    it('the rail counts: the same frame with no rail keeps the panel beside', () => {
        expect(simPanelPlace(639, 0, 288, false)).toEqual({ overPalette: false, maxWidth: null });
    });

    it('a pane off the palette is already in the 16px slot: clamp only', () => {
        expect(simPanelPlace(400, 0, 288, true)).toEqual({ overPalette: false, maxWidth: null });
        expect(simPanelPlace(300, 0, 288, true)).toEqual({ overPalette: false, maxWidth: 300 - 32 });
    });

    it('never a negative width', () => {
        expect(simPanelPlace(100, 400, 288, false)).toEqual({ overPalette: true, maxWidth: 0 });
    });
});
