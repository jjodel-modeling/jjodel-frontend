# Discovery: the profile «Operational semantics» (shape `opsem`, zero roles)

Prompt: P-2026-12-05-0229 · Chat: C-2026-12-05-0140 · Branch: `sim-opsem-profile` · Phase 1 (read-only), Phase 2 in cascade.
Depends: `docs/discovery/discovery_2026-12-05_opsem_simulator.md` (branch `opsem-sim-discovery`, `1baf47e22`) §3.3, §3.6 item 1, §4 lane L3.

Ownership: the simulator front (R-SIM) has an owner chat; Alfonso suspended that rule for tonight (2026-12-05 02:07),
delegated the UI choices, and chat C-2026-12-05-0140 adopted every `Recommended:` of the report above.

## 0. Objective

Add a fourth `ProfileShape` `opsem` with one system profile «Operational semantics» that binds no role; a fourth card in
the first-open picker of «Simulation roles» and a no-role body; the codec accepts the shape; Reset refuses an `opsem`
profile with «Operational semantics runs are not available yet.»; one provisional R-SIM row.

## 1. Hypotheses under test

- H1. The shape is a closed union read through exhaustive maps only in the four DOVE files. **Falsified**: two maps
  outside DOVE are typed over the unions (§3.5).
- H2. No new role group is needed. **Holds**: the profile binds no role, the closure is empty (§3.1).
- H3. With an `opsem` profile stored, the existing dispatch already refuses, so only the reason has to change. **Holds**:
  every role `off` means `runBag` drops every key, both STC readers return `null`, and the refused path reads «The
  simulation roles are incomplete.» (§3.4); the new reason needs a check before the dispatch.
- H4. The event name `jjodel:open-semantics` is unused. **Holds** (§3.3).

## 2. Files read

- `frontend/src/model/simulation/simProfiles.ts` (whole)
- `frontend/src/model/simulation/profileCodec.ts` (whole)
- `frontend/src/model/simulation/roleCatalog.ts` (groups, :52, :72-153)
- `frontend/src/components/editor-v2/sim/SimRolesModal.tsx` (:1-150, :545-684, :866-1178)
- `frontend/src/components/editor-v2/sim/simBridge.ts` (:195-222, :738-760)
- `frontend/src/components/editor-v2/sim/simRolesDraft.ts` (:85-100), `simRoleStatus.ts` (:264-271, :369-373)
- `frontend/src/model/simulation/profileBinder.ts` (:387-415)
- `frontend/src/components/editor-v2/viewpoint/derive/viewpointDerivation.ts` (:86-96, :145-160, :269, :385)
- `frontend/src/components/editor-v2/viewpoint/derive/notations.ts` (:195-214)
- `frontend/src/events/registry.ts` (:95-116)
- Tests: `src/model/simulation/__tests__/simProfiles.test.ts` (:20-169, :329-443), `profileCodec.test.ts` (:44-75),
  `simVariables.test.ts` (:300-325), `halting.test.ts` (:288, :311, :341), `src/components/editor-v2/sim/__tests__/simLabels.test.ts`
  (:25-40), `simBridge.test.ts` (:50-176)
- `frontend/scripts/probe/sim-coverage-polish.ts` (:1-200, the flow that opens the roles dialog)
- `docs/decisions.md` (:2735-2752, the R-SIM rows of 2026-11-29 and 2026-12-04)

## 3. Findings

### 3.1 The shape and the system profile

- `simProfiles.ts:19` `export type ProfileShape = 'controlFlow' | 'petri' | 'dcn';` grows by `'opsem'`.
- `simProfiles.ts:35-38` `SYSTEM_PROFILE_IDS` grows by `'operationalSemantics'` at the end, so the existing order is kept.
- `simProfiles.ts:68-72` `CLOSURE` gets `opsem: []`; `:80-84` `OTHER_SHAPE_GROUP` gets `opsem: ['controlFlow', 'petri', 'dcn']`
  (the groups of the other shapes, read by the validator only for active roles: with every role off it reports nothing);
  `:87-91` `SHAPE_NAME` gets `opsem: 'operational-semantics'`.
- `simProfiles.ts:146-157` `systemProfileOf`: a first branch `row.shape === 'opsem'` gives every role an exported
  `OPSEM_OFF = { mode: 'off', reason: 'Defined by the operational semantics' }`, as `DCN_OFF` (`:135`) is exported.
- No group is needed in `roleCatalog.ts` (H2).

### 3.2 The codec

- `profileCodec.ts:32` `const SHAPES: readonly string[] = ['controlFlow', 'petri', 'dcn'] satisfies ProfileShape[];` grows
  by `'opsem'`. A system id decodes through `systemProfile` (`:134`), so the stored value `operationalSemantics` decodes
  with no other change.
- `LATE_ROLES` (`:61-67`): the dcn row applies to `shape !== 'dcn'`, so it would fill `DCN_OFF` into an `opsem` user
  profile missing a dcn role. No `opsem` profile was stored before tonight, and the encoder leaves out a mode only when
  it equals the fill-in exactly, which `OPSEM_OFF` never does: a user copy of «Operational semantics» round-trips. Left
  unchanged (rule 6).
- Existing profiles and their stored records: the decode path for the three old shapes is untouched.

### 3.3 The dialog

- `SimRolesModal.tsx:115-126` `KINDS` gets the fourth card: `shape: 'opsem'`, title «Operational semantics», icon
  `bi-code-square`, description «Rules over the language's constructs, written as text.», presets `['operationalSemantics']`.
- `:128-132` `SHAPE_LABEL` is `Record<ProfileShape, …>`: gets `opsem: { icon: 'bi-code-square', label: 'Operational semantics' }`.
- `:135` `HEADER_PROFILE_IDS` gets `'operationalSemantics'`, so the header select names the profile after Continue.
- `:1172` `{firstOpen ? picker : roles}`: with `profile.shape === 'opsem'` a third body replaces `roles`: one line «This
  profile binds no roles: the semantics is the text of the Semantics mode.», a button «Edit semantics…», and the
  roles footer (Reset, Cancel, Apply) so the choice can be written. Apply writes `simProfile = 'operationalSemantics'`
  through the unchanged `draftPatch` (`writeProfile` is true when a preset is picked, `:599`); the binder proposes
  nothing because no role is `edit` (`profileBinder.ts:408-412`).
- Event: `command grep -rln "jjodel:open-semantics" frontend/src docs` lists only the prompt file
  `docs/prompts/claude_2026-12-05_0229_prompt_sim_opsem_profile.md`, which is also the positive control that the search ran.
  Rule 25 forbids a hardcoded `'jjodel:...'` string in new code: the name goes in `events/registry.ts` as
  `JjodelEvents.OPEN_SEMANTICS`, detail `{ metamodelId: string }`. Nothing listens yet (the Semantics mode is lane L4).
- `SimRolesModal.scss`: the line reuses `sim-roles-modal__note`; the button reuses `sim-roles-modal__btn--outline`. A
  small layout block for the body may be needed (tokens only, rule 28).

### 3.4 Reset

`simBridge.ts:750-756`:

```
const raw = configModelId ? lookup[configModelId]?._state : undefined;
...
const bag = raw ? runBag(raw, lookup) : undefined;
const stc = netStcFromRoles(bag);
if (!stc) return (dcnStcFromRoles(bag) ? startDcnRun(...) : null)
    ?? { kind: 'refused', reason: 'The simulation roles are incomplete.' };
```

`runBag` (`:200-207`) deletes the key of every `off` role, so an `opsem` profile reaches the refused line with the wrong
reason. Change: right after `raw`, `if (raw && storedProfile(raw).profile.shape === 'opsem') return { kind: 'refused',
reason: 'Operational semantics runs are not available yet.' };`. `storedProfile` is already imported (`:126`). The
dispatch to `startOlRun` is lane L2.

### 3.5 Exhaustive maps outside DOVE (H1 falsified)

- `viewpoint/derive/viewpointDerivation.ts:150` `const ROLE_PRESET: { readonly [S in ProfileShape]: … }` with `dcn: {}`
  («The dcn shape draws no vertex role yet»). Without `opsem: {}` the typecheck fails.
- `viewpoint/derive/notations.ts:200` `const PROFILE_NOTATION: Readonly<Record<SystemProfileId, DerivedNotationId>>` with
  `dynamicClassification: 'generic'`. Without `operationalSemantics: 'generic'` the typecheck fails.

Both are type-completion lines with the behaviour the dcn entries already have (no vertex role, the Generic notation).
`viewpoint/derive/` is not in the §3.1 critical-zone table (only `viewpoint/authoring/` and `viewpoint/ir/` are).

### 3.6 Where counts are pinned in tests

- `simProfiles.test.ts:37-49` `TABLE: Record<SystemProfileId, …>`: a row for `operationalSemantics` (type-required).
- `simProfiles.test.ts:70-72`: the id list pinned, grows by one; the title «the eight of R-SIM-54 and Dynamic
  classification» names the new one.
- `simProfiles.test.ts:88-97`: closure by shape, `opsem` → `[]`.
- `simProfiles.test.ts:119-130`: the off reasons by shape, `opsem` → `OPSEM_OFF` for every role.
- `simProfiles.test.ts:148-159`: `requiredRoles` cases, one row `['operationalSemantics', []]`.
- `simProfiles.test.ts:396-420`: «the eight existing profiles … dcn group» filters `shape !== 'dcn'`; the new profile has
  its dcn roles at `OPSEM_OFF`, not `DCN_OFF`: the filter becomes the eight by `BASE_HASH` id (what the describe title
  says), not a count.
- `simLabels.test.ts:25-39`: `EXPECTED` keyed by every system profile, pinned by set equality: `operationalSemantics: 'Configuration'`.
- Unaffected, measured by reading: `halting.test.ts:288` (halting off in every profile but ESM: holds), `simVariables.test.ts:308`
  (variable roles off outside Flowchart and ESM: holds), `profileCodec.test.ts:50` (every system profile as a base
  re-encodes: holds and now covers `opsem`).

## 4. Risks

- R1. Two type-completion lines in `viewpoint/derive/` and one registry constant are outside DOVE (rule 1, rule 20 for
  the view layer). Without them the typecheck gate fails or rule 25 is broken.
- R2. The panel's own select (`simRoleStatus.ts` `PANEL_PROFILE_IDS`) is not in DOVE and does not offer the new profile;
  it shows a stored `opsem` profile as it shows a user profile. Not changed here.
- R3. The new card makes the picker four cards wide; the grid of `sim-roles-modal__kinds` may wrap. Checked in the crop.

## 5. Questions

- Q1. The two typecheck-required lines in `viewpointDerivation.ts` and `notations.ts`, outside DOVE.
  Recommended: add them (`opsem: {}`, `operationalSemantics: 'generic'`) as the dcn entries are, and report the scope
  expansion; they are what P2 calls strictly necessary, and the alternative is a red typecheck gate.
- Q2. The event name under rule 25.
  Recommended: `JjodelEvents.OPEN_SEMANTICS = 'jjodel:open-semantics'` in `events/registry.ts`, reported as a scope
  expansion; a hardcoded string in the modal would break a non-negotiable rule.
- Q3. `OTHER_SHAPE_GROUP.opsem`.
  Recommended: `['controlFlow', 'petri', 'dcn']`, the groups of the other shapes, as the prompt words it.
- Q4. The R-SIM number. `command grep -n "R-SIM-15[2-9]" docs/decisions.md` and `git log --all -S "R-SIM-152"` return nothing.
  Recommended: R-SIM-152, provisional, in a new section after R-SIM-151.

## 6. Phase 2 plan

Files: `simProfiles.ts`, `profileCodec.ts`, `SimRolesModal.tsx` (+ `.scss` if a layout block is needed), `simBridge.ts`,
`events/registry.ts`, `viewpointDerivation.ts`, `notations.ts`, the tests of §3.6 plus one codec and one bridge test,
`docs/decisions.md`. The crops in `docs/discovery/crops/` come from a gitignored probe `frontend/scripts/probe/_tmp_sim-opsem-profile.ts`
(not committed: a probe file is outside DOVE).
