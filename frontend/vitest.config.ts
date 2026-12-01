import { defineConfig } from 'vitest/config';
import path from 'path';

const __dirname = import.meta.dirname

export default defineConfig({
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            'src': path.resolve(__dirname, './src'),
        },
    },
    test: {
        environment: 'node',
        globals: true,
        include: ['src/**/__tests__/**/*.test.ts', 'scripts/gates/__tests__/**/*.test.ts', 'scripts/hooks/__tests__/**/*.test.ts'],
        testTimeout: 15000,
        // Wall-clock budgets run in `npm run test:perf`, outside the merge gate (P-2026-12-01-2220).
        tags: [{ name: 'perf', description: 'wall-clock budget, run by npm run test:perf' }],
        // @ts-expect-error vitest 4.1 types tagsFilter as a CLI option only; the run honours it here (measured).
        tagsFilter: ['!perf'],
    },
});
