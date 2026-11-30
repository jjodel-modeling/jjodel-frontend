// ============================================================
// derivePalette — seed-driven canvas palette derivation
//
// A user palette is defined by a single seed hex color. From it we
// derive the same ~12 CSS custom properties (× light/dark theme) that
// the curated palettes in `_color-schemes.scss` hardcode, plus the
// light-only per-node-type text re-overrides.
//
// The HSL formulas below were fitted to the 5 curated palettes so that
// a blue seed reproduces "Sapphire" closely; every seed yields an
// internally-consistent palette. Pure functions of the seed — no drift.
// ============================================================

type HSL = [number, number, number];

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const wrap = (h: number): number => ((h % 360) + 360) % 360;

/** Parse a #rgb / #rrggbb hex into HSL (h 0-360, s/l 0-100, integer-rounded). */
export function hexToHsl(hex: string): HSL {
    let h = hex.replace('#', '').trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    const l = (max + min) / 2;
    let hue = 0;
    let sat = 0;
    if (d !== 0) {
        sat = d / (1 - Math.abs(2 * l - 1));
        switch (max) {
            case r: hue = ((g - b) / d) % 6; break;
            case g: hue = (b - r) / d + 2; break;
            default: hue = (r - g) / d + 4; break;
        }
        hue *= 60;
        if (hue < 0) hue += 360;
    }
    return [Math.round(hue), Math.round(sat * 100), Math.round(l * 100)];
}

const hsl = (h: number, s: number, l: number): string => `hsl(${Math.round(wrap(h))}, ${Math.round(s)}%, ${Math.round(l)}%)`;
// TODO: cleanup — no caller since the dark set went (D-UI-15, P-2026-10-10-0910).
const hsla = (h: number, s: number, l: number, a: number): string => `hsla(${Math.round(wrap(h))}, ${Math.round(s)}%, ${Math.round(l)}%, ${a})`;

/** The CSS custom properties a palette controls, grouped for the injector. */
export interface DerivedPaletteVars {
    /** Root vars for `.theme-light`. */
    light: Record<string, string>;
    /** Light-only `.mm-class.abstract` re-overrides. */
    lightAbstract: Record<string, string>;
    /** Light-only `.mm-enum` re-override. */
    lightEnum: Record<string, string>;
    /** Light-only `.mm-package` re-override. */
    lightPackage: Record<string, string>;
}

/**
 * Derive the full set of canvas vars (both themes) from a seed hex.
 * Mirrors the structure of the curated palette blocks 1:1.
 */
// TODO: cleanup, no caller since a custom palette is a color set (P-2026-11-30-1750); kept until the deletion lane.
export function derivePaletteVars(seed: string): DerivedPaletteVars {
    const [h, s] = hexToHsl(seed);
    const sC = clamp(s, 55, 95);   // saturated channel (accents / borders)
    const eH = wrap(h - 14);       // enum sibling hue

    const classBgLight = hsl(h, 85, 92);

    const light: Record<string, string> = {
        '--class-header-bg': classBgLight,
        '--class-abstract-header-bg': hsl(h, 30, 95),
        '--enum-header-bg': hsl(eH, 88, 93),
        '--package-header-bg': hsl(h, 35, 97),
        '--object-header-bg': classBgLight,
        '--orphan-border-color': hsl(h, sC, 47),
        '--orphan-header-bg': hsl(h, 18, 90),
        '--node-header-text': hsl(h, 55, 26),
        '--stereotype-color': hsl(h, 25, 38),
        '--field-type-color': hsl(h, sC, 45),
        '--enum-accent': hsl(eH, 85, 42),
        '--package-accent': hsl(h, sC, 41),
    };

    const lightAbstract: Record<string, string> = {
        '--node-header-text': hsl(h, 12, 35),
        '--stereotype-color': hsl(h, 10, 45),
    };
    const lightEnum: Record<string, string> = {
        '--node-header-text': hsl(eH, 80, 27),
    };
    const lightPackage: Record<string, string> = {
        '--package-header-text': hsl(h, 30, 28),
    };

    return { light, lightAbstract, lightEnum, lightPackage };
}

/**
 * Derive the 4 menu-preview swatches for a seed, in the same order the
 * curated `PALETTE_OPTIONS` use: [class, abstract, enum, package].
 * Mirrors the curated swatch logic (saturated color / light slate /
 * sibling color / dark slate) so custom rows read consistently next to
 * the built-ins. Kept separate from `derivePaletteVars` on purpose: the
 * light header fills (L 91-97%) are near-white and illegible at swatch
 * size, so the menu shows saturated representatives instead.
 */
// TODO: cleanup, no caller since the swatches come from the ramps (deriveColorSetSwatches, P-2026-11-30-1750).
export function derivePaletteSwatches(seed: string): [string, string, string, string] {
    const [h, s] = hexToHsl(seed);
    const sC = clamp(s, 55, 95);
    const eH = wrap(h - 14);
    return [
        hsl(h, sC, 50),   // class
        hsl(h, 16, 70),   // abstract (light slate tint)
        hsl(eH, 85, 52),  // enum (sibling color)
        hsl(h, 20, 40),   // package (dark slate tint)
    ];
}

// ============================================================
// A custom palette as a color set (P-2026-11-30-1750)
//
// The seed gives the hue and the saturation; its lightness is ignored. The
// primary ramp sits on the seed's hue, the accent ramp on the opposite hue
// (seed hue + 180, the relation of blue and amber in the Blue set), both with
// the lightness and saturation profile of the Blue primary ramp of
// `styles/tokens/_as-ramps.scss`, so that a blue seed reproduces Blue. The
// neutral ramp is the shared slate. Step 700, read by the attribute type, is
// darkened until it reaches 4.5:1 against white and against step 50 of its
// ramp; 800 and 900 keep their ratio to it.
// ============================================================

export const AS_RAMP_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
export type AsRampStep = typeof AS_RAMP_STEPS[number];
export type AsRamp = Record<AsRampStep, string>;

/** `$as-neutral` of `styles/tokens/_as-ramps.scss`, by value: the custom block declares it like every set. */
export const AS_NEUTRAL_RAMP: AsRamp = {
    50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8',
    500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b', 900: '#0f172a',
};

// Fitted to the Blue primary ramp: HSL lightness per step, and saturation per step relative to step 600 (46.7%).
const RAMP_LIGHTNESS = [96.7, 93.1, 86.5, 76.3, 64.1, 53.3, 44.9, 35.7, 28.0, 21.2];
const RAMP_SATURATION = [1.13, 1.16, 0.96, 0.90, 0.95, 0.92, 1.00, 1.04, 1.00, 1.03];
const STEP_700 = 7;
const CONTRAST_FLOOR = 4.5;

/** HSL (h 0-360, s/l 0-100) to #rrggbb. */
export function hslToHex(h: number, s: number, l: number): string {
    const sat = clamp(s, 0, 100) / 100;
    const lig = clamp(l, 0, 100) / 100;
    const a = sat * Math.min(lig, 1 - lig);
    const f = (n: number): string => {
        const k = (n + wrap(h) / 30) % 12;
        const c = lig - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(c * 255).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

/** WCAG relative luminance of a #rrggbb color. */
export function relativeLuminance(hex: string): number {
    const h = hex.replace('#', '');
    const ch = (i: number): number => {
        const c = parseInt(h.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * ch(0) + 0.7152 * ch(2) + 0.0722 * ch(4);
}

/** WCAG contrast ratio of two #rrggbb colors, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
    const la = relativeLuminance(a);
    const lb = relativeLuminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function deriveRamp(hue: number, sat: number): AsRamp {
    const satAt = (i: number): number => clamp(sat * RAMP_SATURATION[i], 0, 100);
    const lightness = [...RAMP_LIGHTNESS];
    const step50 = hslToHex(hue, satAt(0), lightness[0]);
    const at700 = (l: number): string => hslToHex(hue, satAt(STEP_700), l);
    let l700 = lightness[STEP_700];
    while (l700 > 1 && (contrastRatio(at700(l700), '#ffffff') < CONTRAST_FLOOR || contrastRatio(at700(l700), step50) < CONTRAST_FLOOR)) {
        l700 -= 0.5;
    }
    const scale = l700 / lightness[STEP_700];
    for (let i = STEP_700; i < lightness.length; i++) lightness[i] *= scale;
    const ramp = {} as AsRamp;
    AS_RAMP_STEPS.forEach((step, i) => { ramp[step] = hslToHex(hue, satAt(i), lightness[i]); });
    return ramp;
}

/** The three ramps of a custom palette's color set, as #rrggbb, steps 50 to 900. */
export function deriveColorSetRamps(seed: string): { primary: AsRamp; accent: AsRamp; neutral: AsRamp } {
    const [h, s] = hexToHsl(seed);
    return { primary: deriveRamp(h, s), accent: deriveRamp(wrap(h + 180), s), neutral: { ...AS_NEUTRAL_RAMP } };
}

/** The four menu swatches of a custom palette, from its ramps: primary-600, primary-200, accent-600, neutral-500. */
export function deriveColorSetSwatches(seed: string): [string, string, string, string] {
    const { primary, accent, neutral } = deriveColorSetRamps(seed);
    return [primary[600], primary[200], accent[600], neutral[500]];
}
