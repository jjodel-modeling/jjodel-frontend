import { defineConfig, configDefaults } from 'vitest/config';
import path from 'path';

const __dirname = import.meta.dirname

const INCLUDE = ['src/**/__tests__/**/*.test.ts', 'scripts/gates/__tests__/**/*.test.ts', 'scripts/hooks/__tests__/**/*.test.ts'];
// Wall-clock budgets live in `*.perf.test.ts` files: `npm run test:perf` (vitest `--mode perf`) runs only them, the
// default `vitest run` that the gates use leaves them out (P-2026-12-01-2220, P-2026-12-02-0916).
const PERF = '**/*.perf.test.ts';

export default defineConfig(({ mode }) => ({
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            'src': path.resolve(__dirname, './src'),
        },
    },
    test: {
        environment: 'node',
        globals: true,
        include: mode === 'perf' ? INCLUDE.map(g => g.replace(/\*\.test\.ts$/, '*.perf.test.ts')) : INCLUDE,
        exclude: mode === 'perf' ? configDefaults.exclude : [...configDefaults.exclude, PERF],
        testTimeout: 15000,
    },
}));
