/**
 * A custom palette as a color set (P-2026-11-30-1750): two ramps derived from the seed, primary on the seed's hue and
 * accent on the opposite hue, with the lightness and saturation profile of the Blue primary ramp (_as-ramps.scss), the
 * shared slate neutral, and a contrast floor on step 700. Every assertion runs the derivation on a seed.
 */

import { describe, it, expect } from 'vitest';
import {
    AS_RAMP_STEPS,
    AS_NEUTRAL_RAMP,
    contrastRatio,
    deriveColorSetRamps,
    deriveColorSetSwatches,
    hexToHsl,
    hslToHex,
    relativeLuminance,
} from '../derivePalette';

/** The Blue primary ramp of styles/tokens/_as-ramps.scss, copied by value. */
const BLUE_PRIMARY: Record<number, string> = {
    50: '#f2f6fb', 100: '#e4edf7', 200: '#cddcec', 300: '#a9c1dc', 400: '#7ba3cc',
    500: '#5588bb', 600: '#3d6fa8', 700: '#2f5887', 800: '#264769', 900: '#1c3550',
};

const hueDistance = (a: number, b: number): number => {
    const d = Math.abs(((a - b) % 360 + 360) % 360);
    return Math.min(d, 360 - d);
};

const TWELVE_SEEDS = Array.from({ length: 12 }, (_, i) => hslToHex(i * 30, 70, 50));

describe('deriveColorSetRamps: the Blue seed reproduces Blue', () => {
    const ramps = deriveColorSetRamps('#3d6fa8');

    it('every primary step is within 6 degrees of hue and 4 points of lightness of the Blue ramp', () => {
        for (const step of AS_RAMP_STEPS) {
            const [h, , l] = hexToHsl(ramps.primary[step]);
            const [bh, , bl] = hexToHsl(BLUE_PRIMARY[step]);
            expect(hueDistance(h, bh), `hue at ${step}`).toBeLessThanOrEqual(6);
            expect(Math.abs(l - bl), `lightness at ${step}`).toBeLessThanOrEqual(4);
        }
    });

    it('the accent hue at step 600 is the seed hue plus 180', () => {
        const [seedHue] = hexToHsl('#3d6fa8');
        const [accentHue] = hexToHsl(ramps.accent[600]);
        expect(hueDistance(accentHue, seedHue + 180)).toBeLessThanOrEqual(2);
    });

    it('the neutral ramp is the shared slate', () => {
        expect(ramps.neutral).toEqual(AS_NEUTRAL_RAMP);
        expect(AS_NEUTRAL_RAMP[50]).toBe('#f8fafc');
        expect(AS_NEUTRAL_RAMP[900]).toBe('#0f172a');
    });

    it('declares the ten steps of every role as hex', () => {
        for (const role of [ramps.primary, ramps.accent, ramps.neutral]) {
            expect(Object.keys(role).map(Number)).toEqual([...AS_RAMP_STEPS]);
            for (const step of AS_RAMP_STEPS) expect(role[step]).toMatch(/^#[0-9a-f]{6}$/);
        }
    });
});

describe('deriveColorSetRamps: twelve seeds around the wheel', () => {
    it('step 700 of primary and accent reaches 4.5:1 against white and against its own step 50', () => {
        for (const seed of TWELVE_SEEDS) {
            const { primary, accent } = deriveColorSetRamps(seed);
            for (const [name, ramp] of [['primary', primary], ['accent', accent]] as const) {
                expect(contrastRatio(ramp[700], '#ffffff'), `${seed} ${name} 700 on white`).toBeGreaterThanOrEqual(4.5);
                expect(contrastRatio(ramp[700], ramp[50]), `${seed} ${name} 700 on 50`).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it('steps darken monotonically from 50 to 900, 800 and 900 at least as dark as 700', () => {
        for (const seed of [...TWELVE_SEEDS, '#3d6fa8', '#ffeb3b', '#8bc34a']) {
            const { primary, accent } = deriveColorSetRamps(seed);
            for (const ramp of [primary, accent]) {
                const lum = AS_RAMP_STEPS.map(s => relativeLuminance(ramp[s]));
                for (let i = 1; i < lum.length; i++) expect(lum[i], `${seed} step ${AS_RAMP_STEPS[i]}`).toBeLessThan(lum[i - 1]);
            }
        }
    });

    it('the primary hue follows the seed and the accent hue is opposite, at step 600', () => {
        for (const seed of TWELVE_SEEDS) {
            const [seedHue] = hexToHsl(seed);
            const { primary, accent } = deriveColorSetRamps(seed);
            expect(hueDistance(hexToHsl(primary[600])[0], seedHue), seed).toBeLessThanOrEqual(3);
            expect(hueDistance(hexToHsl(accent[600])[0], seedHue + 180), seed).toBeLessThanOrEqual(3);
        }
    });

    it('ignores the seed lightness: a light and a dark seed of one hue and saturation give one ramp', () => {
        expect(deriveColorSetRamps(hslToHex(120, 60, 20))).toEqual(deriveColorSetRamps(hslToHex(120, 60, 80)));
    });
});

describe('deriveColorSetSwatches', () => {
    it('draws the four menu swatches from the ramps: primary-600, primary-200, accent-600, neutral-500', () => {
        const ramps = deriveColorSetRamps('#3d6fa8');
        expect(deriveColorSetSwatches('#3d6fa8')).toEqual([ramps.primary[600], ramps.primary[200], ramps.accent[600], ramps.neutral[500]]);
    });
});

describe('contrastRatio', () => {
    it('reads 21 for black on white and 1 for a color on itself', () => {
        expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
        expect(contrastRatio('#3d6fa8', '#3d6fa8')).toBeCloseTo(1, 5);
    });
});
