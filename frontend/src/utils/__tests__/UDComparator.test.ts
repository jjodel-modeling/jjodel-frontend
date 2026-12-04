import { test, expect } from 'vitest';
import { runTests } from '../UDComparatorDiagnostics';

export { runTests, runBenchmark, runTests as default } from '../UDComparatorDiagnostics';

test('the console runner reports no failed case', () => {
    expect(runTests().failed).toBe(0);
});
