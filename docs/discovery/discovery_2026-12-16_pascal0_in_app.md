# Discovery: Pascal-0 with separators and else, run in the app (P-2026-12-16-2040)

Phase 1: session d487e845-3643-4ccf-abc8-30951a57a8fd and its context-ceiling continuation (stopped at the 90-minute
limit). Phase 2: session 2d3ab422-c4a2-41a0-9621-48b719c0684c, 22:12-22:45. Worktree `~/jjodel-w-pascal0app`, branch
`jjsem-pascal0-app`, base `43b80f57ecce4f5436e9a241e3058bb4e9ac004a`. Probe:
`frontend/scripts/probe/pascal0-app-probe.ts`, run with
`node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/pascal0-app-probe.ts --port 3742 --id P-2026-12-16-2040`,
log `~/.jjodel-lanes/P-2026-12-16-2040/probe-pascal0-app-probe.log`. The run this report reads is the last one in the
log, 22:24-22:28, with 1 FAIL: the element screenshot of the run-end panel timed out. The crop was cut from the full
screenshot of the same moment instead.

## 0. Answer in brief

**Done.** Items 1, 2 and 3 are done.

- **Item 1, the fixtures.** Committed in `9f1925ca6`. `pascal0.test.ts` passes 13/13, nuXmv included.
- **Item 2, Goldbach in the app.** The run ends at **step 825**, status «Terminated», `pc` done. The text beside the
  panel shows the nine values inline: k 15, n 30, p 8, q 23, d 5, r 3, prime, found and ok true. Its Watch shows n, p,
  q and d.
  - Wall time from the dialog's Reset to «Terminated» is under one second: 673 ms measured. On screen the run looks
    instant.
  - Two runs: one with every initial value at its lowest, one with Random. Both end with the same nine values in the same
    825 steps, so the end does not depend on the initial values.
  - divzero halts at **step 5**.
- **Item 3, the file.** The app exports `Pascal-0.jjodel` with both models. A second fresh profile imports it and runs
  Goldbach to the same end: 825 steps, 786 ms, the nine values. The file is committed as
  `frontend/scripts/probe/fixtures/Pascal-0.jjodel`, beside the other probe projects.

**Why Run seemed stuck in Phase 1 (F4).** Run did not fail. Under the default Choices «Ask», Run first opens an
«Initial values» dialog with ten rows and waits on it. The Phase 1 probe never answered it.

**Fill the dialog or choose Random?** Random is easier: one choice in the panel's Choices select, before Run, and no
dialog. Filling means 6 numbers and 3 boolean chips (plus a hidden tenth row) for values the program overwrites anyway.
A user would not find Random from the dialog: the dialog says only «Reset reads these values.» and offers Cancel and
Reset. It does not mention Choices or Random.

What works in the app, driven by clicks and typing (`ui`) unless marked `internal`:

| Step | Path | Result |
|---|---|---|
| New Project «Pascal-0», Create Your First Metamodel | ui | created |
| Tools › Import from EBNF…, `pascal0.ebnf` pasted, Import | ui | «63 of 63 line(s) applied, 0 failed, 4706 ms», «The metamodel prints the same EBNF, up to spaces.» |
| Simulation profile «Operational semantics» | ui in part, then **internal** | the Properties «Simulation» toggle was clicked and turned on; no pill appeared on the metamodel canvas within 8 s, so the profile was written internally (§2 F8) |
| Language chip › Semantics, `pascal0.frag.opsem` pasted, Save | ui | stored; the Fragments view draws Block, Compound, If, While |
| «New model from text», `goldbach.pas` pasted, Create model | ui | 112 objects; the probe waits until the creation settles (F6) |
| The same for `divzero.pas`, in its own tab | **internal** `openNewModelTab` | 26 objects; with goldbach's tab gone the Megamodel row icon was not found by the probe |
| goldbach canvas › Simulation pill › Run › Run, «Initial values» filled, Reset | ui (the canvas opened with `DockManager.open2`) | Terminated, step 825, 673 ms |
| The same with Choices on Random (a mouse click on the select, then the option) | ui | no dialog, Terminated, step 825, the same nine values |
| divzero › Run, Choices Random | ui | Halted, step 5 |
| File › Download Project | ui | `Pascal-0.jjodel`, 218936 bytes, both models |
| Profile B: dashboard Import, the dialog's file input | ui | «Pascal-0 copy» (F2), the semantics (2099 chars), goldbach and divzero; Goldbach run as above: Terminated, 825 steps |

What divzero's panel says, word for word:
- the halt line: «Halted: ol:main.z_Pointer1797456386810__USER__870 halts.»;
- the status: «Halted · step 5 · ε: z_Pointer1797456386810__USER__870 halted the run»;
- Watch: b 0, c 3, a 7; At: «assign #5».

Nothing in that text says «division by zero» (F7).

What a user would stumble on:
- Run asks for the initial values of ten variables the program assigns before reading them. One of them is named
  `v_limit_Pointer…__USER__…` (F4).
- Creating a second model from text before the first has finished applying its lines silently breaks the first (F6).
- The halt on zero names an internal pointer, not the cause (F7).
- The «Operational semantics» profile has no path a user finds after the «Simulation» toggle (F8).
- An `else` that may be absent cannot be written as a fragment (F1).
- The imported project is named « copy» (F2), and the metamodel stays `metamodel_1` (F3).

Findings:

| Id | Severity | Finding |
|---|---|---|
| F6 | high | A second «New model from text» while the first is still applying loses lines of the first: goldbach got 111 objects, «missing» targets, and «5 line(s) of the text did not run»; its Run then says «The semantics has 35 errors» |
| F4 | medium | Under Ask, Run opens «Initial values» for every variable without an `init`, even when the program writes it before reading it; the For loop's hidden limit shows as `v_limit_Pointer…__USER__…` |
| F7 | medium | The opsem halt line names the transition by its internal id (`ol:main.z_Pointer…`), not by its position or its cause |
| F1 | medium | The fragment form cannot express an optional `else` (language gap) |
| F8 | low | After Properties › Simulation, the metamodel canvas showed no Simulation pill within 8 s, so the profile could not be chosen by clicks in the probe |
| F2 | low | Import of a `.jjodel` into an empty profile names the project «Pascal-0 copy» |
| F3 | low | The EBNF import keeps the metamodel name `metamodel_1` |
| F5 | low | The Tip card covers the Simulation pill at the bottom left of the canvas |

### How Alfonso opens the file in his app

The probe's profile B did each of these steps on 2026-12-16 22:27, with two exceptions: it opened the project through
its URL and goldbach's canvas through `DockManager.open2`, not through the clicks of steps 4 and 5.
1. Open the dashboard (All projects).
2. Press «Import» at the top right, then «browse your computer».
3. Choose `frontend/scripts/probe/fixtures/Pascal-0.jjodel`. The project shows up as «Pascal-0 copy» (F2).
4. Open the project, then open `goldbach` in the Megamodel bar on the right.
5. Click the Simulation pill at the bottom left of the canvas. If a Tip card covers it, press «Turn off tips» on the card.
6. Choose «Run» in the panel's top row. Then do one of these:
   - set Choices to «Random» and press Run;
   - or press Run, fill the ten rows of «Initial values» (any value in each range, true or false for each boolean),
     and press Reset.
7. The run ends in under a second. The panel reads «Terminated · step 825». The text beside it shows n 30, p 8, q 23,
   d 5, r 3, prime, found and ok true, and k 15.
8. For the halt, open `divzero` and do the same. The panel reads «Halted · step 5».

## 1. Fixtures (item 1, committed 9f1925ca6)

- Grammar: `Block ::= "begin" stmts+=Stmt_ {";" stmts+=Stmt_} "end"`, and `Compound` the same with the list optional
  (`edge.pas` has `begin end`). `If ... ["else" else=Stmt_]`. Repeat uses the separator. Assign has no `;`. `Stmt_`
  stays before `Type_`, because the first-use order matters: swapping them gives a `roundtrip` import issue at line 17.
- `goldbach.pas` uses `if r = 0 then prime := false else d := d + 1` twice, and `found := prime`. The values are
  unchanged (k 15, n 30, p 8, q 23, d 5, r 3, prime, found, ok true). The test's independent interpreter checked them;
  it reads `else` too, with nearest-if by recursive descent. Steps go from 864 to 825 (`GOLDBACH_STEPS`, with the
  reason). The app's run counts the same 825.
- `nearest.pas` gives x 2, y 3: the `else` goes to the nearest `if`, in the model and in the run.
- Mutant `pc := final(i)` (the else ignored): 3 tests kill it (nearest, the goldbach values, nuXmv). Reverted.
- Gates, Phase 1: src/model/opsem 13 files, 385/385. src/codegen/textual has 7 reds: the 5 known `requiredRepeats`,
  plus `cascade.test.ts` and `ebnfDelta.test.ts`, which time out at 15 s under load and pass 40/40 alone. Phase 2
  changed no fixture and no product code; src/model/opsem again 385/385, typecheck 0 errors, check:scripts PASS.

## 2. Findings

### F6. A second model from text while the first is still applying breaks the first (high)

The creation of a model from text applies its lines over many seconds after the model exists: goldbach's lookup grew
for 38.7 s. In an earlier Phase 2 run the probe opened divzero's New-model tab and created it 4 s after goldbach
appeared. Then:
- goldbach had 111 instances, not 112;
- several `Assign.target` and `VarRef.var` slots read «missing»;
- a toast said «New model from text — goldbach: 5 line(s) of the text did not run.»;
- goldbach's Run said «Run not started. The semantics has 35 errors: open the Semantics mode.»;
- the compile on its objects reported «'domain' of a null value: Pointer…_USER_959 has no domain».

Waiting until the lookup stops growing before the second creation removes all of it: the run behind this report.

Root cause: not located within the time limit. The creation runs as one step through `applyAsOneStep`
(`codegen/textual/ui/openTextualTab.tsx` ~372). A second creation started meanwhile interleaves with it, and lines of
the first fail.

Smallest reproduction: create goldbach from text, then at once «New model from text» again and create divzero.

Proposed fix: keep «Create model» disabled while another creation of the project is still applying, or queue it. Say
it in the New-model tab («goldbach is still being created»).

### F4. «Initial values» asks for variables the program writes first (medium)

Cause: with the default Choices «Ask», `resetRun('ask')` opens the dialog whenever `olFreeInitials` finds a variable
without an initial value (`components/editor-v2/sim/SimulationPanel.tsx:781-789`). Run waits for the dialog's Reset
(`runAfterInitials`, `SimulationPanel.tsx:1767-1772`), then runs to the end. «Free» means «declared with no `init`», not
«read before written».

For goldbach the dialog has ten rows:
- n 4..30, p 2..16, q 2..28, d 2..6, r 0..28, k 2..15;
- prime, found and ok as true/false chips;
- `v_limit_Pointer1797456305017__USER__188` 2..15.

The last row is the For loop's limit. It is declared as `state For f .[limit] : domain(f.var.type)` in
`pascal0.frag.opsem:6` without an `init`, and the run names it after the For object's pointer.

Every Pascal-0 variable is assigned before it is read. The two runs, one with the lowest values and one Random, end in
the same state.

Answering the dialog works. Filled with the lowest values and false (crop `pascal0_app_initial_values.png`), Reset ran to
«Terminated» in 673 ms. Random needs no dialog. A user finds Random only in the panel's Choices select, not from the
dialog.

Smallest reproduction: any Pascal-0 model, Choices on Ask, Run.

Proposed fix, two parts:
- skip the dialog (draw, or start from the lowest values) for variables that every path writes before it reads them,
  or offer «Random for all» in the dialog itself;
- name an object-state variable after its object as the At chip names it (`for #1 limit`), not after its pointer.

### F7. The halt line names an internal id (medium)

divzero's panel says «Halted: ol:main.z_Pointer1797456386810__USER__870 halts.» and, in its status,
«ε: z_Pointer1797456386810__USER__870 halted the run».

Root cause: `components/editor-v2/sim/simBridge.ts:1289` writes `reason.transition` raw for `ol-halt`.

Smallest reproduction: `divzero.pas` run in the app.

Proposed fix: name the position as the At chip does (`olPositionLabel`, «assign #5»), and the cause when the rule
carries one. For example: «Halted at assign #5: the divisor is 0».

### F1. The fragment form has no optional-slot target (medium)

A fragment cannot send control to `i.else` when the 0..1 slot may be empty. Every form tried fails:
- `false -> i.else` compiles to `initial(null)` and fails with «no equation of 'initial' for a null value»
  (`opsemCompile.ts` ~408-414).
- `i.else ?? final` is a syntax error: a branch target is the binder, `x.f`, `final`, `done`, an exit, or `{ e }`
  (`opsemParse.ts:317`).
- A `{ e }` target is refused as `unsupported` (`opsemDesugar.ts:505`).
- A fragment plus a hand rule on the same class is refused (`fragment-style`).
- `else+=Stmt_` gives a `roundtrip` import issue.

Smallest reproduction: `pascal0.frag.opsem` with `If` written as a fragment `false -> i.else`, compiled on `goldbach.pas`.

Workaround in the fixture: `If` is written as two rules, with `case i.else of Stmt s: initial(s) ; else: final(i)`.

Proposed fix: in the desugarer, compile a slot target `x.f` on a 0..1 feature to `case x.f of K s: initial(s) ; else:
<target of final(x.f)>`, as the empty alternative of a block target already does. Alternatively, accept `{ e }` targets.

### F8. No Simulation pill on the metamodel canvas after the «Simulation» toggle (low, not confirmed by a user)

The probe selected the metamodel and clicked Properties › Semantic type class › «Simulation». The toggle turned on
(screenshot `~/.jjodel-lanes/P-2026-12-16-2040/shots/profile_ui_before_apply.png`). The metamodel canvas then had no
`.sim-panel` within 8 s, so neither its Profile select nor «Configure…» was reachable. The rule
`simPillVisible` (`components/editor-v2/sim/simRoleStatus.ts:322`) should show it in Advanced mode, which the probe
uses. The probe did not reopen the tab, so a stale canvas is not ruled out.

The clicks a user makes, from the code:
1. Properties › «Simulation» on.
2. The metamodel canvas's Simulation pill.
3. Profile select «Operational semantics» (the panel's select lists it), then Apply. Alternatively «Configure…» › the
   header's «Simulation profile» select › Apply.

The probe wrote `state = { simEnabled: true, simProfile: 'operationalSemantics' }` instead. The models' panels then
offered Run | Debug | Verify.

### F2. Import names the project « copy» in an empty profile (low)

Profile B had zero projects. Importing `Pascal-0.jjodel` from the dashboard dialog created «Pascal-0 copy». The name
comes from the import path `ProjectsApi.importFromText`, called through `importJjodelFiles`
(`api/persistance/jjodelImport.ts`, `pages/AllProjects.tsx:72`); the renaming line was not located.

Smallest reproduction: fresh profile, Import, any downloaded `.jjodel`.

Proposed fix: add « copy» only when a project with the same name exists.

### F3. The EBNF import keeps the name `metamodel_1` (low)

The grammar has no name the import could take. A user who builds «Pascal-0» sees `metamodel_1` in the tab, the
language chip and the New-model title. Proposed fix: offer the project name, or the start rule's name, as the
metamodel name in the import dialog.

### F5. The Tip card covers the Simulation pill (low)

At 1600x1000 the Tip card («Before a script changes anything…», `components/NotificationWidget/NotificationWidget.tsx`)
sits over the bottom-left corner of the canvas, where the Simulation pill is. Its «Turn off tips» button removes it.
The crops of Phase 2 were taken with it off. Proposed fix: anchor the card away from the canvas pill.

### Also seen

The Text tab of goldbach lists LL(1) warnings for the derived textual syntax, for example «syntax: not LL(1): "if" can
start two alternatives». They are visible in `pascal0_app_run_end.png`. The text parses and prints back the same model
(item 1), so they did not block anything. Not ticketed.

## 3. Probe defects fixed along the way (not app defects)

- The Semantics editor's host is `.textual-tab__semantics-editor`, not `.textual-tab__editor`.
- The New-model editor's host is `.textual-tab__body`.
- The language chip row needs a real click.
- The model's Simulation panel is the one with the Run | Debug | Verify modes.
- Profile B's file input sits inside the dashboard's Import dialog.
- Choices is a `<select>`, not a button: Phase 1's click on a «Random» button found nothing.
- The probe waits until a model's creation stops growing the lookup before the next step (F6).

## 4. Crops (docs/discovery/crops/, all at most 1600 px wide)

Phase 1: `pascal0_app_grammar.png`, `pascal0_app_grammar_imported.png`, `pascal0_app_semantics.png`,
`pascal0_app_fragments.png`, `pascal0_app_program.png`.

Phase 2, each looked at before the commit:
- `pascal0_app_initial_values.png` (424x451): the dialog filled with 4, 2, 2, 2, 0 and false, Reset enabled.
- `pascal0_app_run_end.png` (710x920): goldbach's Text tab with the nine values inline, and the panel «Terminated ·
  step 825» with Watch n 30, p 8, q 23, d 5.
- `pascal0_app_halt_zero.png` (288x378): divzero's panel, «Halted · step 5», Watch b 0, c 3, a 7, At assign #5.
