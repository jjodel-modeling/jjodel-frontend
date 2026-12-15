# log-inbox — lane «staging-concurrency»

Entries written by the staging-concurrency lane while sessions share this tree (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-15 — ci: concurrency groups on the two staging deploy workflows
**Prompt**: two merges into staging 24 s apart (#239, #241) made the older Azure deploy finish last and overwrite beta.jjodel.io; add a `concurrency` group to the two staging workflows so an older run can never finish after a newer one
**Files touched**: `.github/workflows/docker-staging.yml`, `.github/workflows/staging_test-jjodel(staging).yml` (962e76581: workflow-level `concurrency`, group `${{ github.workflow }}-${{ github.ref }}`, `cancel-in-progress: true`), this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown — CI-only change: YAML parsed (ruby YAML, keys read back), actionlint not installed; exercised only by the next push to staging
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Workflow level, not on the Azure deploy job: a job-level group orders deploys by when each build finished, not push order, which reproduces the race. Artifacts are run-scoped, so cancelling a build mid-upload is harmless. A workflow_dispatch from another ref deploys to the same slot but falls in a different group: not covered.
**Prompt document name**: — (session brief: concurrency groups for the staging deploy workflows)
