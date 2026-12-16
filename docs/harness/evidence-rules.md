# Evidence rules — visual bugs, searches, probes, tests

Moved verbatim out of the root `CLAUDE.md` (§5, whole) on 2026-12-15 (P-2026-12-15-2345 Phase 2, RC-69). The root file keeps a short summary under the same
heading; this file is the full text, and `docs/PROTOCOL.md` P12 cites it. Section numbers are
kept, so a citation of `CLAUDE.md 5` or `CLAUDE.md §5` in a test or a report resolves here.

---

## 5. Visual bugs: specify before diagnosing

Check `git log -1 --format='%ai %h %s' -- <file>` if recency matters.

When a bug is reported via screenshot or visual description (e.g. "the edges cross", "the labels overlap", "the node is misaligned"), the first step is **always** to extract a formal specification from the reporter before choosing a diagnostic path. A word like "cross", "overlap", "wrong position" covers multiple distinct failure modes; each maps to a different module and a different fix.

**Required before diagnostic work starts**
1. **What is observed**: describe what is currently rendered. Use concrete numbers (coordinates, sizes, indices) wherever the DOM/Redux state can supply them — never rely solely on the screenshot.
2. **What is expected**: describe the target rendering with the same level of precision. Distinguish *aesthetic* preferences ("could be cleaner") from *correctness* failures ("element A is below element B but should be above").
3. **Acceptance criterion**: a single sentence that can be mechanically checked. Examples: "two anchors on the left side with distinct Y coordinates, the source above the target", "edge labels do not overlap edge paths within ±5px".

If the reporter cannot provide (1) and (2) at this level of precision, **ask before searching the codebase**. Discovery without a formal acceptance criterion produces hypotheses that match the analyst's preconceptions, not the bug.

**Sub-rule: verify consumers before assuming an output is load-bearing**

When the diagnostic hypothesis points at "module X produces value Y, and Y looks wrong", **verify that Y is actually consumed downstream** before fixing it. A non-trivial fraction of analytics-shaped code in this codebase has outputs that are computed and then discarded by the consumer (dead writes). Modifying a dead output produces no observable effect and burns hours of debugging.

Minimum verification: a global `grep` for the name of the output field, traced to every consumer site, with a confirmation that the consumer actually reads the field (not just receives the containing object). Where uncertain, add a temporary `console.log` to confirm the consumer path before writing the fix.

**Sub-rule: do not validate sorts by reading the comparator**

A comparator that "looks correct" by inspection can still produce inverted output when chained with downstream code that reinterprets the order (e.g. a positioner that maps index 0 to the bottom instead of the top). The only valid validation of a sort is **executing it on real input** and comparing the output to the acceptance criterion, ideally as a unit test.

Discovery sessions on sorting bugs must include at least one end-to-end trace from input to rendered output, with concrete numbers at each step. Reading the comparator code in isolation is necessary but not sufficient.

**Sub-rule: do not trust fixtures from memory across sessions**

When a previous session's discovery describes a specific bad state ("the two anchors collide at coordinate (X, Y)"), that description is a hypothesis about a past version of the code, not a fact about the current version. Before building a fix on top of it, **reproduce the bad state on the current code**: run the scenario, capture the DOM/Redux state, confirm the numbers match. If the bad state cannot be reproduced, the underlying bug may have changed or never existed in the form described.

**Sub-rule: an assertion of absence requires proof that the search ran**

"Nothing found" and "the command never ran" produce identical output. A glob that failed to expand, a path that does not exist, a filter that excluded the answer, a read that stopped short of the relevant line: each returns a silence that reads exactly like a negative result.

Before writing "X does not exist", "X is not used anywhere", or "X is not loaded", do one of:
- check the exit status of the command that produced the silence, or
- run a **positive control** on the same command: search for something you know is present. If the control comes back empty, the search is broken, not the subject.

A positive control is only a control if it has signal, and it must run through the same tool as the search it validates. In Claude Code's shell `grep` is a function wrapping `ugrep --ignore-files` (confirm with `type grep`), so a recursive search from the repo root silently skips every gitignored path — `node_modules` included — while an explicitly named path inside one is still searched. Measured 2026-08-11 that a repo-root markdown search returns hundreds of lines with none from `node_modules`, and that `--exclude-dir=node_modules` changes nothing — full account in `docs/discovery/discovery_2026-08-11_ugrep_wrapper_ignore_files.md`. A search that cannot reach its subject returns the same silence as a subject that is not there. The same applies to partial reads: a count taken over lines 1-62 of a 157-line file is a count over that window, and must be reported as such or not reported at all. Measured 2026-08-13 that a truncated typecheck read understated the error count against the declared baseline — full account in `docs/discovery/discovery_2026-08-13_arco3_fase1_griglia_84.md`. The window set the number, not the subject. The rule above was already written when this happened, which is the point: a rule that fires only when someone remembers it is not operational. Take counts on complete output, with the exit status recorded.

The same discipline applies to visual verification, twice over. First, a screenshot is evidence only of the state it contains: before writing "X does not render", build the state where X would render if the claim were false. A colour rule that only distinguishes two kinds proves nothing on a screen showing one of them.

Second, a computed style is a measure of the rendering only when the element you measured is the one that paints. Measured 2026-08-12 that the tree glyph's colour rule paints a `<span>` while a global rule paints the `<i>` inside it, so removing every entity rule changes the computed colour and zero pixels — full account in `docs/discovery/discovery_2026-08-12_harness_visivo_e_scala_entity_nel_tree.md`. When a style and a pixel disagree, the pixel is the measurement.

**Sub-rule: the interactive `grep` is not the system `grep`**

In an interactive shell here, `grep` resolves to a wrapper around `ugrep --ignore-files`. Two consequences, both measured:

- Gitignored paths are skipped by default. `--exclude-dir=node_modules` is a no-op, and a search for something that lives under an ignored path returns a silence that is not evidence.
- `--include=<glob>` does not filter. ugrep reads it as a file name and warns. Searches written that way are wider than declared, not narrower.

`command grep` bypasses the wrapper and resolves to BSD grep 2.6.0-FreeBSD, which honours both flags. Use it when those flags carry the meaning of the search. Do not go looking for GNU grep: it is not installed here.

A search scope written into a prompt is a claim about what the command does. If the command does something else, the scope was never enforced.

**Sub-rule: a test that asserts on source text must prove itself on a mutation bench**

A test that greps the source of a file instead of executing it pins the shape of the code, not what the code does. Write one only when a mutation bench has been run on the commented-out variant and shows that the test dies with it. Measured across lanes A2 to A4 (2026-09-12 and 2026-09-13): source-text tests survived an inverted tie-break, a dropped guard, and a lookup that mutated its input, all of them invisible to a regex over the body.

When the behaviour cannot be executed because the file does not import in the bench (`window is not defined`, through the `joiner` barrel and monaco), state the gap in the log entry. Do not fill it with a source-text test. The fix is to move the pure logic into a module the bench can import; `frontend/src/model/nameLookup.ts` is the worked example.

**Sub-rule: a test is judged by the mutations it kills, not by the line it seems to be about**

A test that survives a mutation has answered one question, not two. Before deleting it, measure which OTHER mutations die by its hand. A property that no mutation can distinguish through the output — a type sentinel, for example — is declared intent: it will never be covered, and no test can be written that covers it, so surviving its removal is not a verdict on the test. The same test can still be the only guard on a different mutation, and deleting it for failing the first question throws away the answer to the second.

Measured 2026-09-16 on `symbolRecognition.ts` that dropping the `scalarOf` sentinel leaves the file green while dropping the axis's `default` read is caught only by the two conditional border-axis tests — full account in `docs/discovery/discovery_2026-09-16_symbolrecognition_scalarof_mutation_bench.md`.

The name of the test declares the mutation that kills it; the bench that establishes it goes in the commit message (§21.2).
