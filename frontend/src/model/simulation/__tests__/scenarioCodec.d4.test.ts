/**
 * The two optional scenario fields of D4 (P-2026-12-05-0450): `initial` and `loop` round-trip, a record without them
 * reads and writes as before, and a malformed one is a defect of its scenario alone.
 */

import { describe, expect, it } from 'vitest';
import { decodeScenarios, encodeScenarios } from '../scenarioCodec';
import type { ScenarioRecord } from '../scenarioCodec';

const STEPS = [
    { event: null, selector: 'ol:gcd.r2_t8', kind: 'fired' as const },
    { event: null, selector: 'ol:gcd.r4_t13', kind: 'fired' as const },
];
const OLD = '{"v":1,"scenarios":[{"name":"a","steps":[{"event":null,"selector":"t1","kind":"fired"}],"expect":"x > 0"},{"name":"b","steps":[]}]}';

describe('scenarioCodec: initial and loop (D4)', () => {
    it('round-trip, in the fixed order after expect', () => {
        const s: ScenarioRecord = {
            name: 'cex',
            steps: STEPS,
            expect: 'true',
            initial: [{ element: 'gcd', attr: 'a', value: 1 }, { element: 'gcd', attr: 'even', value: false }, { element: 'gcd', attr: 'pc', value: 's_t8' }],
            loop: 0,
        };
        const raw = encodeScenarios([s]);
        expect(raw).toBe('{"v":1,"scenarios":[{"name":"cex","steps":[{"event":null,"selector":"ol:gcd.r2_t8","kind":"fired"},{"event":null,"selector":"ol:gcd.r4_t13","kind":"fired"}],'
            + '"expect":"true","initial":[{"element":"gcd","attr":"a","value":1},{"element":"gcd","attr":"even","value":false},{"element":"gcd","attr":"pc","value":"s_t8"}],"loop":0}]}');
        expect(decodeScenarios(raw)).toEqual({ scenarios: [s], defects: [], readable: true });
        expect(decodeScenarios(encodeScenarios([{ name: 'l', steps: STEPS, loop: 2 }])).scenarios).toEqual([{ name: 'l', steps: STEPS, loop: 2 }]);
        expect(decodeScenarios(encodeScenarios([{ name: 'i', steps: [], initial: [] }])).scenarios).toEqual([{ name: 'i', steps: [], initial: [] }]);
    });

    it('an old record decodes unchanged, without the two keys, and encodes to the same string', () => {
        const d = decodeScenarios(OLD);
        expect(d.defects).toEqual([]);
        for (const s of d.scenarios) expect(Object.keys(s).filter(k => k === 'initial' || k === 'loop')).toEqual([]);
        expect(encodeScenarios(d.scenarios)).toBe(OLD);
    });

    it('a malformed initial or loop is a defect of its scenario; the others decode', () => {
        const bad = (extra: string): string => `{"v":1,"scenarios":[{"name":"x","steps":[{"event":null,"selector":"t","kind":"fired"}],${extra}},{"name":"ok","steps":[]}]}`;
        const cases: Array<[string, string]> = [
            ['"initial":{}', 'x: the initial values are not a list.'],
            ['"initial":[{"element":"o","attr":"a"}]', 'x: an initial value is not an element, a name and a value.'],
            ['"initial":[{"element":"o","attr":"a","value":null}]', 'x: an initial value is not an element, a name and a value.'],
            ['"loop":2', 'x: the loop is not a configuration of the scenario.'],
            ['"loop":-1', 'x: the loop is not a configuration of the scenario.'],
            ['"loop":0.5', 'x: the loop is not a configuration of the scenario.'],
            ['"loop":"0"', 'x: the loop is not a configuration of the scenario.'],
        ];
        for (const [extra, message] of cases) {
            const d = decodeScenarios(bad(extra));
            expect(d.defects, extra).toEqual([{ index: 0, name: 'x', message }]);
            expect(d.scenarios.map(s => s.name)).toEqual(['ok']);
        }
        expect(decodeScenarios(bad('"loop":1')).scenarios[0]).toEqual({ name: 'x', steps: [{ event: null, selector: 't', kind: 'fired' }], loop: 1 });
        expect(decodeScenarios(bad('"loop":0')).scenarios[0].loop).toBe(0);
    });
});
