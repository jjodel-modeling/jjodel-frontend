# Discovery: Pascal-0 with separators and else, run in the app (P-2026-12-16-2040)

Session d487e845-3643-4ccf-abc8-30951a57a8fd and its context-ceiling continuation. Worktree `~/jjodel-w-pascal0app`,
branch `jjsem-pascal0-app`, base `43b80f57ecce4f5436e9a241e3058bb4e9ac004a`. Probe:
`frontend/scripts/probe/pascal0-app-probe.ts`, run with
`node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/pascal0-app-probe.ts --port 3742 --id P-2026-12-16-2040`,
log `~/.jjodel-lanes/P-2026-12-16-2040/probe-pascal0-app-probe.log`, five runs, the last at 21:45-21:49.

## 0. Answer in brief

**Done.** Item 1 (fixtures) is done and committed in `9f1925ca6`. `pascal0.test.ts` passes 13/13, nuXmv included. The
grammar writes `;` as a separator and has `if e then s [else s]`, and `goldbach.pas` uses `else`. A test checks the
nearest `else`.

**Not done.** Item 2 stopped at Run. Item 3 stopped at the same point: the downloaded file loads in a second profile,
and its Run stops in the same way. The 90-minute limit ran out before I found the cause, so this is a hard stop.

What works in the app, driven by clicks and typing (`ui`) unless marked `internal`:

| Step | Path | Result |
|---|---|---|
| New Project «Pascal-0», Create Your First Metamodel | ui | created |
| Tools › Import from EBNF…, `pascal0.ebnf` pasted, Import | ui | «63 of 63 line(s) applied, 0 failed, 4680 ms», «The metamodel prints the same EBNF, up to spaces.», no issue |
| Simulation profile «Operational semantics» | **internal** (`state = { simEnabled: true, simProfile: 'operationalSemantics' }`) | stored; the probe drives no UI path for it |
| Language chip › Semantics, `pascal0.frag.opsem` pasted, Save | ui | stored, «0 errors, 0 warnings»; the Fragments view draws Block, Compound, If, While |
| Megamodel row «New model from text», `goldbach.pas` pasted, Create model | ui | «112 objects», model created |
| The same for `divzero.pas` | ui | **not created**: the probe pasted into the goldbach New-model tab, which was still open (a probe defect, not an app defect) |
| Goldbach canvas › Simulation pill › Run › Run | ui | **the status stays «Not started» for 120 s after Run**. The probe compiled the semantics on the model's 112 objects the way Reset does (`compileOpsem` on `textInputOf`), with `ok: true` and no diagnostic. The cause is open: see F4 |
| File › Download Project | ui | suggested name `Pascal-0.jjodel` |
| Profile B: dashboard Import, the dialog's file input | ui | imported as **«Pascal-0 copy»**, the semantics (2099 chars) and goldbach are in it, Run stops in the same way |

What a user would stumble on:
- An `else` that may be absent cannot be written as a fragment (F1).
- The imported project gets a « copy» name even in an empty profile (F2).
- After the EBNF import the metamodel is still named `metamodel_1` (F3).
- Run does not start on Goldbach, with no error shown (F4, still open).
- A Tip popover sits over the bottom-left corner and covers the Simulation panel in the crops (F5).

Findings:

| Id | Severity | Finding |
|---|---|---|
| F1 | medium | The fragment form cannot express an optional `else` (language gap) |
| F2 | low | Import of a `.jjodel` into an empty profile names the project «Pascal-0 copy» |
| F3 | low | The EBNF import keeps the metamodel name `metamodel_1`; the tabs read `metamodel_1`, not Pascal-0 |
| F4 | medium | Run opens an «Initial values» dialog (Choices default Ask) for every variable, an internal `v_limit_Pointer…__USER__…` among them; the run waits on it (cause found 22:00, §2 F4 addendum) |
| F5 | low | The Tip popover covers the Simulation panel at the bottom left of a 1600x1000 viewport |

How Alfonso opens the file in his app (once F4 is resolved and the file is committed):
1. Open the dashboard (All projects).
2. Press «Import» at the top right, then «browse your computer».
3. Choose `frontend/scripts/probe/fixtures/Pascal-0.jjodel`. The project shows up as «Pascal-0 copy» (F2).
4. Open the project, then open `goldbach` in the Megamodel bar.
5. Open the Simulation pill on the canvas, choose Run, then press Run.

The file is **not committed** in this task. It has no divzero model, and the Run it holds has not reached the end. The
current download is at `~/.jjodel-lanes/P-2026-12-16-2040/shots/Pascal-0.jjodel`. Its intended place is
`frontend/scripts/probe/fixtures/`, where the other probe projects live.

## 1. Fixtures (item 1, committed 9f1925ca6)

- Grammar: `Block ::= "begin" stmts+=Stmt_ {";" stmts+=Stmt_} "end"`, and `Compound` the same with the list optional
  (`edge.pas` has `begin end`). `If ... ["else" else=Stmt_]`. Repeat uses the separator. Assign has no `;`. `Stmt_`
  stays before `Type_`, because the first-use order matters: swapping them gives a `roundtrip` import issue at line 17.
- `goldbach.pas` uses `if r = 0 then prime := false else d := d + 1` twice, and `found := prime`. The values are
  unchanged (k 15, n 30, p 8, q 23, d 5, r 3, prime, found, ok true). The test's independent interpreter checked them;
  it reads `else` too, with nearest-if by recursive descent. Steps go from 864 to 825 (`GOLDBACH_STEPS`, with the reason).
- `nearest.pas` gives x 2, y 3: the `else` goes to the nearest `if`, in the model and in the run.
- Mutant `pc := final(i)` (the else ignored): 3 tests kill it (nearest, the goldbach values, nuXmv). Reverted.
- Gates: src/model/opsem 13 files, 385/385. src/codegen/textual has 7 reds: the 5 known `requiredRepeats`, plus
  `cascade.test.ts` and `ebnfDelta.test.ts`, which time out at 15 s under load and pass 40/40 alone. typecheck exit 0.

## 2. Findings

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

### F2. Import names the project « copy» in an empty profile (low)

Profile B had zero projects (`localStorage.projects` empty). Importing `Pascal-0.jjodel` from the dashboard dialog
created «Pascal-0 copy». Root cause not located within the time limit: the name comes from the import path
`ProjectsApi.importFromText`, called through `importJjodelFiles` (`api/persistance/jjodelImport.ts`,
`pages/AllProjects.tsx:72`). It probably renames whenever the project id is known, not when the name collides.

Smallest reproduction: fresh profile, Import, any downloaded `.jjodel`.

Proposed fix: add « copy» only when a project with the same name exists.

### F3. The EBNF import keeps the name `metamodel_1` (low)

The grammar has no name the import could take. A user who builds «Pascal-0» sees `metamodel_1` in the tab, the
language chip and the New-model title. This is a cosmetic gap. Proposed fix: offer the project name, or the start
rule's name, as the metamodel name in the import dialog.

### F4. Run leaves «Not started» on a model that compiles (high, cause open)

On goldbach, in profile A and in profile B alike, these were all true:
- the opsem face of the Simulation panel shows Run | Debug | Verify;
- Run mode shows the Run button;
- clicking it leaves the status at «Not started» for 120 s;
- the status line carries no reason;
- `getSimRun(modelId)` is `null`.

The same compile that Reset runs (`compileOpsem` on `textInputOf(buildEvalContext(evalContextFor(...)))`) returns
`ok: true` with no diagnostic on the 112 objects.

In earlier runs, when the semantics was absent or the model was empty, the status line said why («The semantics has 1
error: open the Semantics mode.»). This time it says nothing.

Not yet ruled out:
- (a) a modal asks for the initial values of free variables (D3a, `olFreeInitials`): the Pascal-0 variables are
  declared without an initial value, and the probe does not look for that modal;
- (b) the Run click lands while the Tip popover (F5) covers the panel. The click is a DOM `click()`, so (b) is unlikely;
- (c) a refusal path in `startRun` (`SimulationPanel.tsx:792`) that sets no line.

Next step: a full-page screenshot right after Run, and a look for a dialog.

**Addendum, 21:56-22:02 (two more probe runs).** The cause is (a). Three seconds after Run, a `sim-roles-modal
sim-input-dialog` is open: «Initial values. Reset reads these values.» It asks for n, p, q, d, r, prime, found, ok, k,
and a variable named `v_limit_Pointer1797454676046__USER__185`, then offers Cancel and Reset. The panel's Choices are
«Ask | Random», with Ask the default. The run waits on the dialog, so it is not a refused run. There are two defects
for the user:
- every Pascal-0 variable is assigned before it is read, yet Ask asks for all of them;
- the hidden limit of the `for` loop is shown under an internal pointer name.

Proposed fix:
- show the dialog only for variables that are read before they are written, or default Choices to Random when every
  variable is written first;
- name the loop limit after its loop (`k limit`).

The probe's click on Random did not land, because Random is not a `<button>`. The run to the end is still unmeasured.
The ticket in `docs/log-inbox/object-layer.md` was written before this addendum and reads «cause open».

### F5. The Tip popover covers the Simulation panel (low)

At 1600x1000 the Tip popover («Before a script changes anything…») sits over the bottom-left corner of the canvas,
where the Simulation pill is. The element screenshot of the panel shows only the Tip. Proposed fix: anchor the Tip
away from the canvas pill, or make the pill lift above it.

## 3. Probe defects fixed along the way (not app defects)

- The Semantics editor's host is `.textual-tab__semantics-editor`, not `.textual-tab__editor`.
- The New-model editor's host is `.textual-tab__body`. Pasting earlier went into the still-open Semantics tab, which
  created empty models («the start class Block has 0 instances, not one»).
- The language chip row needs a real click. Its rows read «Metamodel derived, EBNF primary, Semantics derived, Default
  generator, Export to nuXmv…».
- The model's Simulation panel is the one with the Run | Debug | Verify modes. The metamodel's roles face has none.
- Profile B's file input sits inside the dashboard's Import dialog.
- Open: the divzero paste needs the newest New-model tab, not the first match.

## 4. Crops (docs/discovery/crops/, all at most 1600 px wide)

`pascal0_app_grammar.png` (dialog with the grammar), `pascal0_app_grammar_imported.png` (after Import),
`pascal0_app_semantics.png` (Semantics, Text view), `pascal0_app_fragments.png` (Fragments view, looked at),
`pascal0_app_program.png` (goldbach in the New-model tab, «112 objects», looked at). Missing: `pascal0_app_run_end.png`
and `pascal0_app_halt_zero.png` (F4).
