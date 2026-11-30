// Node style and color set of the abstract syntax (P-2026-11-30-1205): validation
// of the two global keys and the root classes they produce.
import { describe, it, expect } from 'vitest';
import {
    NODE_STYLES,
    COLOR_SETS,
    DEFAULT_NODE_STYLE,
    DEFAULT_COLOR_SET,
    readNodeStyle,
    readColorSet,
    abstractSyntaxLookClasses,
} from '../types';

describe('abstract syntax look: ids', () => {
    it('lists three styles and three sets', () => {
        expect([...NODE_STYLES]).toEqual(['bar', 'ink', 'solid']);
        expect([...COLOR_SETS]).toEqual(['blue', 'slate', 'high-contrast']);
    });

    it('defaults to the pair Accent bar plus Blue', () => {
        expect(DEFAULT_NODE_STYLE).toBe('bar');
        expect(DEFAULT_COLOR_SET).toBe('blue');
    });
});

describe('readNodeStyle', () => {
    it('accepts each known style', () => {
        for (const s of NODE_STYLES) expect(readNodeStyle(s)).toBe(s);
    });

    it('falls back to the default on an unknown, empty or missing value', () => {
        expect(readNodeStyle('outlined')).toBe('bar');
        expect(readNodeStyle('')).toBe('bar');
        expect(readNodeStyle(null)).toBe('bar');
        expect(readNodeStyle(undefined)).toBe('bar');
        expect(readNodeStyle('BAR')).toBe('bar');
        expect(readNodeStyle(' ink')).toBe('bar');
    });

    it('does not accept a set id as a style', () => {
        expect(readNodeStyle('blue')).toBe('bar');
    });
});

describe('readColorSet', () => {
    it('accepts each known set', () => {
        for (const s of COLOR_SETS) expect(readColorSet(s)).toBe(s);
    });

    it('falls back to the default on an unknown, empty or missing value', () => {
        expect(readColorSet('sapphire')).toBe('blue');
        expect(readColorSet('')).toBe('blue');
        expect(readColorSet(null)).toBe('blue');
        expect(readColorSet(undefined)).toBe('blue');
        expect(readColorSet('constructor')).toBe('blue');
    });

    it('does not accept a style id as a set', () => {
        expect(readColorSet('solid')).toBe('blue');
    });
});

describe('abstractSyntaxLookClasses', () => {
    it('emits both classes under the default scheme', () => {
        expect(abstractSyntaxLookClasses('default', 'bar', 'blue')).toBe(' nodestyle-bar colorset-blue');
        expect(abstractSyntaxLookClasses('default', 'solid', 'high-contrast')).toBe(' nodestyle-solid colorset-high-contrast');
    });

    it('emits nothing under any other scheme, built-in or custom', () => {
        for (const scheme of ['monochrome', 'sapphire', 'amethyst', 'jade', 'terracotta', 'crimson', 'high-contrast', 'print', 'custom-1234']) {
            expect(abstractSyntaxLookClasses(scheme, 'bar', 'blue')).toBe('');
        }
    });
});
