#!/usr/bin/env node
/**
 * P-2026-12-13-0115: writes the hand `.smv` of bench B next to this script. The models are in the style of memo §7
 * (`frontend/src/model/opsem/__tests__/fixtures/tiny/memo7.smv`): one `ASSIGN` per variable, `case` on the program
 * counter, the branch condition on the arithmetic cases so that nuXmv's range check sees no out-of-range value in an
 * unreachable state (the fix the oracle applies to memo §7, `tiny.oracle.test.ts` MEMO7). Observable variables carry
 * the names the generated model gives them (`<program>_<var>`, `<program>_pc` with `done`), so the same INVARSPECs
 * read both sides. No `halted`, no `sel`: none of these programs leaves its range, and a sequential program needs no
 * scheduler. The two INVARSPECs per program (one holds, one fails) are `props()` in `nuxmv.mjs`, appended there.
 *
 * Usage: node docs/discovery/bench_jjsem/hand/gen_hand.mjs
 */

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

const count = n => `-- hand model of count${n} (P-2026-12-13-0115): while (i < ${n}) i := i + 1
MODULE main
VAR
  count_pc : {s1, s2, done};
  count_i  : 0..${n};
ASSIGN
  init(count_pc) := s1;
  init(count_i)  := 0;
  next(count_pc) := case
    count_pc = s1 & count_i < ${n} : s2;
    count_pc = s1                  : done;
    count_pc = s2                  : s1;
    TRUE                           : done;
  esac;
  next(count_i) := case count_pc = s2 & count_i < ${n} : count_i + 1; TRUE : count_i; esac;
`;

const gcd = (a, b, hi) => `-- hand model of gcd(${a}, ${b}) over 0..${hi} (P-2026-12-13-0115), memo section 7 with the branch conditions
MODULE main
VAR
  gcd_pc : {s1, s2, s3, s4, done};
  gcd_a  : 0..${hi};
  gcd_b  : 0..${hi};
ASSIGN
  init(gcd_pc) := s1;
  init(gcd_a)  := ${a};
  init(gcd_b)  := ${b};
  next(gcd_pc) := case
    gcd_pc = s1 & gcd_a != gcd_b : s2;
    gcd_pc = s1                  : done;
    gcd_pc = s2 & gcd_a > gcd_b  : s3;
    gcd_pc = s2                  : s4;
    gcd_pc = s3 | gcd_pc = s4    : s1;
    TRUE                         : done;
  esac;
  next(gcd_a) := case gcd_pc = s3 & gcd_a > gcd_b : gcd_a - gcd_b; TRUE : gcd_a; esac;
  next(gcd_b) := case gcd_pc = s4 & gcd_a <= gcd_b : gcd_b - gcd_a; TRUE : gcd_b; esac;
`;

for (const n of [10, 100, 1000]) writeFileSync(join(HERE, `count${n}.smv`), count(n));
for (const [a, b, hi] of [[12, 8, 15], [15, 1, 15], [240, 18, 255], [255, 1, 255], [1000, 1, 1023]]) {
    writeFileSync(join(HERE, `gcd_${a}_${b}_w${hi}.smv`), gcd(a, b, hi));
}
