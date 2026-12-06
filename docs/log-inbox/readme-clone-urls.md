# log-inbox — lane «readme-clone-urls»

Entries written by the readme-clone-urls lane on its own branch (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---


## 2026-12-06 — docs: README clone URLs on jjodel-frontend, dead npm run dev dropped (P-2026-12-06-2315)
**Prompt**: `P-2026-12-06-2315`: README points to MDEGroup/jjodel and lists `npm run dev` (needs `docker-compose.dev.yml`, absent). Fix the two clone URLs and their `cd`, the issues link, drop the `npm run dev` line, say the Compose file is user-created, narrow the Compose prerequisite. `frontend/package.json` untouched.
**Files touched**: `README.md` (`dbef608e3`); `docs/log-inbox/readme-clone-urls.md` (this entry, new file).
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. The entry is in a new lane inbox, not in `docs/claude-code-log.md` as the prompt scope listed: the lane skill and P13 forbid lanes touching the active log.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Pre-check disagreed with the prompt: `git ls-remote MDEGroup/jjodel.git HEAD` succeeds with the same sha as jjodel-frontend (`cb1e0ec08`); the old URL answers a 301 to jjodel-modeling/jjodel-frontend. It is a stale URL working through a GitHub redirect, not a dead link; Alfonso ratified proceeding. Gate grep `MDEGroup\|npm run dev` on README.md: empty. No `docker-compose*.yml` in the tree.
**Prompt document name**: 2026-12-06 23:15
