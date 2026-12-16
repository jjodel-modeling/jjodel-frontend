/**
 * lane-run.mjs: the chat's launcher for Claude Code lanes (P16, RC-20).
 *
 * Starts a lane from its committed prompt file, resumes it with a message, and
 * reports its state. It pushes only from the worker of a green direct merge
 * (RC-57, PUSH_POLICY), and, as RC-62 tried and RC-71 made permanent, from resolve
 * of a direct merge whose one red gate was vitest, from the after-exit of a GO on a
 * session merge and from the GO that closes a resolved merge (RC-70);
 * never from inside a session and never --force. What it keeps lives in
 * ~/.jjodel-lanes/<Prompt-ID>/; it writes in a repo only where a command below
 * says so (merge, with --launch, moves the prompt it rendered into the tree and
 * commits it alone).
 *
 *   start <worktree> <prompt-file> [--critical-zone-goahead <Prompt-ID>] [--tier heavy|light] [--no-draw "<reason>"] [--auto] [--request <file>] [--effort <level>] [--max-load <n>] [--wait <seconds>]
 *                runs `claude -p` in <worktree> with the prompt file on stdin
 *                (the path as given, absolute or relative to the caller's
 *                directory, then relative to the worktree; refused, naming both,
 *                when neither exists), detached,
 *                the stream-json on log.jsonl; prints the log path, then the
 *                session id of the first event that carries one, which it also
 *                writes to session.txt; the prompt path goes to prompt.txt.
 *                Every run, start or resume, first copies its input into the
 *                lane folder as input-<n>.md, <n> the run's number.
 *                Refused, before anything runs, when the prompt header has no
 *                `Prompt-ID: P-YYYY-MM-DD-HHmm`, and when the lane already has a
 *                session.
 *                --auto (RC-36, the lanes of auto-intake.mjs): refused with
 *                --critical-zone-goahead and unless the prompt reads `Status: da
 *                eseguire` (a dry render is not launchable). The session runs
 *                with GH_TOKEN and GITHUB_TOKEN removed, GH_CONFIG_DIR set to the
 *                empty folder gh-empty/ of the lane folder (gh reads the keyring
 *                otherwise), and `--disallowedTools WebFetch,WebSearch
 *                --strict-mcp-config` (no web tools, no MCP server: measured in
 *                the report of P-2026-10-03-1705, section 7). auto.json in the
 *                lane folder records the flags, that folder and the time; a
 *                resume of the lane re-applies them and never passes a go-ahead.
 *                --request <file> (RC-43, P13): the words of the request the
 *                prompt answers, which are never committed; copied into the lane
 *                folder as request.md before the session starts, refused, naming
 *                the path, when the file is missing or empty. A prompt whose
 *                header has no `Request:` line, started without --request, gets
 *                one warning line and runs; a merge prompt gets none. A
 *                `Request:` line that is neither an https:// URL nor `none (…)`,
 *                without --request and without a claude.ai `Claude-Session:`
 *                trailer on the commit that added the prompt, is refused before
 *                anything is written: the lane board could not link the lane to
 *                its chat (P-2026-10-19-2105).
 *                Effort (AM-7): every run passes `--effort <level>`; heavy runs
 *                xhigh with --critical-zone-goahead, a CLAUDE.md 3.2 file named
 *                in DOVE, or `visual bug` on its Lane line, high otherwise; light
 *                runs high; --effort (start, resume, merge --launch, chain)
 *                overrides it. runs.jsonl in the lane folder gets one line per
 *                launch, {at, kind: start|resume|merge|chain, session, tier,
 *                requestedModel, effort, reason, injectedBytes, logFrom, errFrom}, which
 *                status completes once with effectiveModel (the `init` of its
 *                part of the log), outcome and exit (docs/harness/gates.md).
 *                Injection (AM-5): before the draw and before anything is
 *                written, start reads the worktree's docs/decisions.md and appends
 *                to the input, after the prompt and before the reminder, `##
 *                Decisions in scope` (the rows of `npm run decisions -- <IDs>
 *                --no-related`, the related rows at depth one, the IDs `not
 *                found`) and `## Log entries in scope` (the headers of `npm run
 *                log:find -- --prompt <Depends> --front <Front> --limit 10`, the
 *                Depends entries in full, dropped above 40,000 characters). The
 *                IDs are the prompt's tokens the register has, and the
 *                `<SERIES>-<n>` tokens of its series. A CLI failure other than
 *                an ID not found refuses the start.
 *                Load (RC-57): the command start, after its refusals and before
 *                anything is written, defers with exit 4 and the one line
 *                `deferred: load <x> above <limit>` on stderr when the 1-minute
 *                load average is above 20 (--max-load <n> overrides; the env
 *                LANE_RUN_LOADAVG stubs the reading); the same start can be
 *                retried. Merges, chains and resumes are not gated by load.
 *                Net of our own suite (RC-67): while a live suite of lane-run
 *                holds the suite slot the limit is 90 (above one suite's ~63,
 *                below two); otherwise it is the limit plus the share the last
 *                suite still holds (its load at the end, at most 63, decayed
 *                with the average's 60 s time constant, from
 *                locks/suite.last.json). A deferral appends one line to
 *                board/deferred-starts.jsonl (at, prompt, load, limit, reason,
 *                slot, residual).
 *                Go-ahead by default (RC-57): without --critical-zone-goahead,
 *                a prompt whose DOVE names a CLAUDE.md 3.2 file and that
 *                demands the Layer Impact Report gets its own Prompt-ID as the
 *                RC-30 go-ahead, printed `goahead: <id> (...)` and written to
 *                goahead.txt; DOVE naming one without the report prints
 *                `goahead: none: ...`. Never for --auto (RC-36) or a merge
 *                prompt; tier and effort read the explicit flag alone. resume
 *                of a lane with no goahead.txt runs the same rule on its prompt.
 *                Trunk lock (RC-62): when <worktree> has the trunk checked out
 *                (alfonso-frontend-jjtl, the receiver of `merge --into`), start,
 *                resume (GO included) and resume --fresh take the tree lock of
 *                merge before they write anything, busy and --wait <seconds> as
 *                merge; the launched run holds it and it reads released once
 *                exit.txt is written (after-exit removes it). A lane in its own
 *                worktree takes none. The start of a merge --launch does not
 *                claim again: the merge hands it its lock. start (the CLI) and
 *                merge print one `hooks: check failed (<state>)` line when `install-hooks
 *                --check` fails; they do not refuse. launch sets
 *                LANE_RUN_LOCK_HOLDER=<Prompt-ID> for every session and worker,
 *                the identity the pre-commit hook reads.
 *   install-hooks [--check]
 *                installs, or with --check verifies (exit 1 unless ok), the RC-56
 *                pre-commit hook in the hooks folder of the repository of the
 *                current directory (`git rev-parse --git-path hooks`: the common
 *                git dir, so every worktree; core.hooksPath honoured): a sh shim
 *                `pre-commit` carrying the `jjodel-lane-lock pre-commit` marker,
 *                and jjodel-pre-commit.mjs, a copy of hooks/git/pre-commit.mjs.
 *                Idempotent; refused, naming the file, when a pre-commit hook
 *                without the marker is there (it is never overwritten). The hook
 *                refuses a commit in a tree whose lock is held by a live holder
 *                unless LANE_RUN_LOCK_HOLDER (else the lane of JJODEL_LANE_LOG) is
 *                the holder, with one line naming holder, since when and what to
 *                do; `git commit --no-verify` is the human override. It fails
 *                open (no node, a crash). Other hooks there are not touched.
 *                Every lock wait and busy refusal, lane-run's and the hook's, is
 *                one line of ~/.jjodel-lanes/board/lock-events.jsonl: at, tree,
 *                holder, asker, kind (wait, refused, hook-refused), seconds.
 *   resume <Prompt-ID> <message-file> | --text "<message>" | - [--effort <level>] [--wait <seconds>]
 *                `claude -p --resume <session id>` with the message on stdin, in
 *                the worktree recorded at start: a resume runs in the caller's
 *                directory otherwise (discovery report of P-2026-09-26-1640,
 *                section 5). An inline message (--text, or - for stdin) is first
 *                written to msg-<n>.md in the lane folder, so the log stays
 *                reproducible. Appends to the same log. Refused without
 *                session.txt or worktree.txt, and while a run is live. A lane
 *                started with --auto is resumed with the flags and environment
 *                of --auto (its auto.json), and without a go-ahead.
 *                Phase 2 always fresh (RC-60, RC-52's option): when the latest run
 *                exited 0 on `Outcome: hard-stop` and wrote a docs/discovery report
 *                that is committed and clean at HEAD, resume starts a new session
 *                (no --resume, the effective model of that run) whose input is the
 *                prompt, the committed report and the message; runs.jsonl records a
 *                `fresh` line. A GO (go) keeps the session.
 *   handoff <Prompt-ID>
 *                validates the seven handoff sections after a context stop and seals
 *                them against the session, prompt, authorization and working files.
 *                `## Read windows` (RC-60) holds one line per file the next session
 *                needs, `- <path> lines <a>-<b>[, <c>-<d>] blob <git hash-object>`,
 *                or one `none: <reason>`; a missing or malformed section, or a blob
 *                that is not the file as it is, refuses the seal with the reason.
 *   resume --fresh <Prompt-ID> [--wait <seconds>]
 *                starts a new session from the sealed handoff, retaining the old
 *                run, effective model, tier and effort. Refuses stale handoffs, and
 *                a lane that already ran three fresh continuations (RC-60). Its
 *                input tells the session to read the Read windows, not whole files.
 *   after-exit <Prompt-ID>
 *                run by the launch wrapper, not by hand (RC-60): when a run exits
 *                and the lane folder holds ceiling-stop.json, the wrapper writes
 *                after-exit.pending, then the exit code, then calls this. A run
 *                stopped at its ceiling continues as resume --fresh would, sealing
 *                an attributed handoff itself, trigger `after-exit` in runs.jsonl;
 *                the fourth ceiling writes ceiling-blocked.json and status reads
 *                `Outcome: blocked`; a refusal goes to continuation-refused.json and
 *                the lane stays at its hard stop. Output in after-exit.log.
 *                RC-67: a refused seal names each failed condition of six
 *                (session, head, base, fresh, untracked, diff) with the values
 *                compared, in the message and in `checks` of
 *                continuation-refused.json. The lane's new files (untracked, not
 *                ignored, regular, inside the worktree) do not refuse: path and
 *                blob go to handoff-new.json, their content to handoff-new.diff,
 *                the fresh input lists them; they are never staged. A symlink or
 *                path leaving the tree, or an ignored file the Read windows
 *                name, still fails `untracked` by name.
 *                LANE_RUN_AFTER_EXIT=0 in the launching environment turns it off.
 *   objective link|accept|reopen|show <objective> ...
 *                explicit lineage and acceptance; see lane-objective.mjs for options.
 *                start also accepts --objective <ID> [--objective-kind discovery|implementation].
 *   go <Prompt-ID> --smoke "<what the chat verified>" [--step <n>] [--front <inbox>]
 *                resumes with the standard GO: `[<Prompt-ID>] GO.`, the smoke
 *                sentence, and step <n> of the prompt's COME (of its `### Steps`
 *                when it has one), or the closure commit when --step is absent.
 *                On a direct merge (merge --direct) there is no session: go
 *                writes the closure itself, one docs commit that flips the merge
 *                prompt's Status (the smoke sentence in parentheses) and appends
 *                the P9 entry, generated from git and result.json, to the one
 *                inbox the branch adds headings to (--front <name> when it
 *                writes several); refused on a blocked merge and on a second go.
 *                A blocked merge whose commit stands and that holds resolved.txt
 *                is closed all the same (P-2026-12-16-0100, amending RC-62): the
 *                Status carries ` · resolved: <the line of resolved.txt>`, the
 *                entry reads `Regressions: unknown.` and its Notes open with the
 *                red gates and the resolution; after the closure commit go pushes
 *                as resolve would (vitest the one red gate, never from a session,
 *                no cap since RC-71), records the push as `go-resolved`, and
 *                writes push.txt and result.json `push`; any other red prints
 *                `push: none: ...`. Since RC-73 it pushes only when the closure
 *                sits on the tip the merge left, the guard of go-direct below.
 *                Without resolved.txt the refusal is unchanged.
 *                After the closure of a direct merge whose gates were all green
 *                (its own push went through, or failed and was resolved), go
 *                pushes the receiving branch alone (RC-72): the plan of direct.json
 *                (PUSH_POLICY refusals, --no-push), never from a session, and only
 *                when the closure sits on the tip the worker left (the merge, or
 *                its rotation commit), else `push: none: ...`; recorded as
 *                `go-direct`, written to push.txt and result.json `closurePush`.
 *                On a merge lane that ran as a session (merge.json of merge
 *                --launch, else a prompt titled `# Prompt: merge X into Y` or `X
 *                takes the trunk` with `Lane: full (merge`), go plans the push now
 *                (pushPlan: the trunk and the merged branch, PUSH_POLICY refusals,
 *                --no-push of the merge) into go-push.json and the wrapper hands
 *                the exit to after-exit, which pushes once the run ended on
 *                `Outcome: done`, after the closure commit, and writes push.txt
 *                and push.json (RC-62). A refused GO plans nothing. Since RC-73
 *                go plans it only when the tree still sits on the tip the session
 *                left at its hard stop (exit-head.txt, the HEAD the launch wrapper
 *                records at every exit), else one `push: none: ...` line names
 *                the foreign tip and nothing is planned; a lane whose last run
 *                predates RC-73 has no exit-head.txt and pushes as before, saying so.
 *                Every push of go carries the merge's own commits and nothing else.
 *                Push record (RC-62, permanent by RC-71): these paths and resolve's
 *                append every push to ~/.jjodel-lanes/board/push-trial.json, a
 *                log with no cap; an unreadable or unwritable record never blocks
 *                the push, which adds a `record: not written` line. Inside a Claude
 *                Code session they never push (RC-19).
 *   status <Prompt-ID> [--limit <minutes>]
 *                running, exited or blocked (running past the limit, 90 minutes
 *                by default); the exit code; the last `Outcome:` line of the
 *                assistant text in the log, a suffix after the word tolerated,
 *                `unparsed: <line>` when that line names no outcome, `none` while
 *                the lane runs (the line belongs to an earlier turn); the line is
 *                read from the latest run's part of the log only (logFrom of the
 *                last runs.jsonl line), and an exited latest run without one reads
 *                `limit` when its last result or its stderr tail carries the
 *                usage-limit message, `died` on any other non-zero exit, else
 *                `none` (issue #181); the elapsed
 *                time of the last run; the runs.jsonl lines (`runs: none`
 *                without the file): its count, the effort and the requested and
 *                effective models of the last run, completed first. Once the lane has exited, a warning line
 *                for each discovery report it wrote (its log's Write and Edit
 *                calls, else the commits carrying its Prompt-ID) whose brief, `## 0.
 *                Answer in brief`, is missing, not the first section, or above 40
 *                lines (P16). Once the lane has exited on `done` or `hard-stop`, a
 *                warning line when its prompt (prompt.txt, else the docs/prompts
 *                file whose header holds its id) still reads `Status: da eseguire`:
 *                the closure commit owes the flip (P16, RC-17).
 *                A lane that exited blocked and holds resolved.txt (written by
 *                resolve) prints `outcome: resolved`, then `recorded: <the Outcome
 *                line>` and `resolved: <the line of resolved.txt>` (P-2026-10-05-1720).
 *   status --all [--limit <minutes>]
 *                every lane folder of ~/.jjodel-lanes in one table (id, state,
 *                outcome, elapsed), newest Prompt-ID first; a chain is one row,
 *                its position in the outcome column, its lanes not listed apart.
 *                The outcome of a lane that exited blocked and holds resolved.txt
 *                reads `resolved`; any other outcome ignores the file.
 *                Then one line per held tree lock (see merge): `lock: <tree>
 *                <owner Prompt-ID> chat <id> <age> min`; a stale or released lock
 *                is not listed, and status never breaks one.
 *   resolve <Prompt-ID> --why "<text>" [--by <name>]
 *                writes resolved.txt in the lane folder, one line: date and time
 *                (LANE_RUN_NOW honoured), who (--by, else $USER), why. Refused
 *                unless the lane has exited with `Outcome: blocked`, and when the
 *                file already exists: a resolution is written once. Then projects
 *                the lane's card (track, RC-44), which reads a resolved lane as a
 *                done one, and prints its `card:` line.
 *                On a direct merge (direct.json) whose merge commit stands and
 *                whose one red gate was vitest, it then pushes as the green path
 *                would (pushAfterMerge on direct.json's plan: same refs, same
 *                refusals for main, release and auto/ branches, the merge's
 *                --no-push honoured), writes push.txt and result.json `push`, and
 *                records the push (RC-62, RC-71); any other red gate pushes nothing and
 *                prints `push: none: ...`.
 *   status <chain-id>
 *                a chain: state (running, done, stopped, lost when its
 *                supervisor died), position, lanes, the merge after, where it
 *                stopped and why.
 *   wait <Prompt-ID> | --any <id,id,...> [--max <seconds>]
 *                (a chain id waits for the chain) polls every 2 s until the lane,
 *                or any of the lanes, no longer runs (exit 0, its status printed) or the deadline passes (exit
 *                0, the line `timeout: <ids> still running after <max> s`: an
 *                osascript `do shell script` drops the output of a non-zero
 *                exit). --max defaults to 170 and is refused above it: the chat's
 *                shell call ends near 180 s.
 *                --continue-on-ceiling, with one lane, opts into at most one fresh
 *                continuation. It requires a seal or an attributed current handoff
 *                with a matching binary diff and no untracked file other than the
 *                lane's new files (RC-67, as after-exit). A generic stop
 *                or an incomplete handoff never launches work. status is unchanged.
 *                Since RC-60 the wrapper continues by itself (after-exit); a lane
 *                whose after-exit.pending is younger than a fresh launch's wait
 *                reads as running, so a wait returns after the continuation.
 *   probe <worktree> <probe.ts> --port <n> [--config <vite config>] [--id <Prompt-ID>]
 *                refused on port 3001 and on a port in use (lsof). Starts
 *                `npx vite --config <cfg> --port <n> --strictPort` in
 *                <worktree>/frontend, detached, waits up to 60 s for a 200 on /,
 *                runs `npx tsx <probe.ts>` there (PROBE_URL and PROBE_PORT in its
 *                environment) with both streams on probe-<name>.log in the lane
 *                folder (probe-<date> without --id), then EXIT=<code> and
 *                end=<time>; stops the process group it started, and only that,
 *                and exits with the probe's code. The default config is
 *                frontend/scripts/smoke/_tmp_lane_vite_<port>.config.ts, written
 *                when absent in the shape of the chat's _tmp_chat_vite configs.
 *   merge <branch> --into <trunk> [--at <rev>] [--chat <id> [--chat-url <https url>]] [--launch [--governance-goahead]] [--effort <level>] [--wait <seconds>]
 *                (--direct also takes [--rerun-max-load <n>] [--rerun-wait <minutes>], RC-61, and [--no-suite-cache], RC-63)
 *   merge --trunk-into <branch> [--from <trunk>] [--at <rev>] [--chat <id> [--chat-url <https url>]] [--launch [--governance-goahead]] [--effort <level>] [--wait <seconds>]
 *                run from the worktree of the side that receives the merge (the
 *                trunk; the branch for --trunk-into, RC-14).
 *                One merge at a time on a receiving tree (P-2026-12-13-1020):
 *                every merge, plain, --launch, --direct, --into or --trunk-into,
 *                first takes the tree lock, an atomic mkdir of
 *                ~/.jjodel-lanes/locks/<sha256 of the tree path, 16 hex>.lock/
 *                holding owner.json (tree, pid, Prompt-ID, chat, command, start
 *                time, token). It is refused, before anything is written (the
 *                parked prompt, the prompt commit, the tag, the lane folder), with
 *                exit 3 instead of 2 (busy, retry later) and a message naming the
 *                owner or the running lanes with their chat and Prompt-ID, while
 *                another owner holds the lock or a lane runs in the tree
 *                (runningIn). --wait <seconds> checks again every 15 s up to the
 *                limit, then proceeds or refuses; no wait by default. The lock is
 *                released when the command ends without launching; a launched
 *                direct worker or merge session takes it over and it goes when
 *                that lane exits: the worker removes it after result.json, on a
 *                red gate too; a session's lock reads released once exit.txt is
 *                written. A lock whose owner pid is dead and whose lane, if any,
 *                is not running is stale: the next merge breaks it with a `lock:
 *                broke the stale lock` line naming whose it was. resolve and the
 *                read-only commands are never blocked by it; start, resume and go
 *                are, in the trunk tree only (RC-62, see start). Measures the merge
 *                base, `git merge-tree` conflicts, the files changed on each side
 *                and on both, the governance files changed on the branch, the
 *                commits of each side, the prompt files the branch adds and their
 *                Status, the worktrees of the two branches, and the decision rows
 *                and inbox headings each side adds (the probes). Renders
 *                lane-templates/merge-into-trunk.md (trunk-into-branch.md) with a
 *                fresh Prompt-ID, P-<today>-<HHmm>, into ~/.jjodel-lanes/pending/
 *                (a prompt file enters the tree only in the run that commits it),
 *                refused when a prompt of that minute exists there or in
 *                docs/prompts/. --at measures the trunk at <rev> instead of its
 *                tip; --from names the trunk of the mirror (default
 *                alfonso-frontend-jjtl). --launch moves the prompt into
 *                docs/prompts/, commits it alone (`Model:` trailer from
 *                JJODEL_MODEL_TRAILER, else `Model: chat via lane-run`) and starts
 *                it; it is refused, the prompt left in pending/ with the findings
 *                in its COSA, on a conflict outside docs/decisions.md and
 *                docs/log-inbox/*.md, on a governance file changed on the branch
 *                and, into the trunk, on a code file changed on both sides or a
 *                branch prompt not flipped. Not launched or refused, it prints a
 *                `by hand:` line: the cp, add, commit and start of that launch.
 *                --governance-goahead, Alfonso's yes (RC-26), lets --launch past a
 *                governance file changed on the branch and nothing else; the
 *                Findings and the commit body record it. Not needed (RC-57),
 *                --launch and --direct alike, when every branch commit touching
 *                a governance file names a Prompt-ID that a docs/decisions.md
 *                row cites, the row's header reading `decided by Alfonso` or
 *                `ratified by Alfonso` (rows read at both tips); printed
 *                `governance: changed on the branch: ...; cited by <row> (RC-57)`. Without --launch it
 *                reaches only the commit of the `by hand:` line. With --chat the
 *                prompt's Request: starts with the chat's URL: --chat-url, else
 *                the newest docs/prompts/ file with that Chat: and an https://
 *                Request:, else the Claude-Session: trailer of the newest commit
 *                that added such a prompt; else `Request: none (…)` and a
 *                warning line. Never a reason to fail the merge.
 *   merge ... --direct [--no-push] [--launch]
 *                the same measurement, and when every precondition holds (no
 *                conflict outside the union files, each union hunk a pure
 *                insertion, governance unchanged on the branch, no code file
 *                changed on both sides, every branch prompt at Status: eseguito,
 *                every probe once on the resolved merge, the receiving tree
 *                clean, no MERGE_HEAD, no lane running in it (a running lane now
 *                refuses the merge first, see the tree lock above), the incoming
 *                side's worktree at its tip when it changes test files) the
 *                script merges without a session: it commits the prompt alone,
 *                tags pre-<branch> on the trunk tip (into the trunk, RC-31;
 *                pre-<branch>-<Prompt-ID> when taken), and starts a detached
 *                worker (direct-run) that runs the gates of the template on the
 *                receiving tip, merges --no-ff, resolves the union files, commits
 *                with the template's subject and a measured body, runs the gates
 *                on the merge, and writes result.json, a synthetic `Outcome:
 *                hard-stop` (or `blocked` on a red gate, the merge commit left in
 *                place) in log.jsonl and exit.txt, so status and wait read it as
 *                a lane. Before its first gate the worker checks
 *                frontend/node_modules in every tree it runs a gate in (the
 *                receiving tree, the incoming side's when it counts tests there):
 *                missing, it is linked to the shared one (the receiving tree's
 *                own link, else the main worktree's) and the link removed after
 *                the gates (P14); a directory or a link elsewhere is left alone;
 *                both are named in result.json and the merge commit body.
 *                Every gate green and the merge commit changing
 *                frontend/scripts/lane-board/, the worker restarts the launchd
 *                agent io.jjodel.lane-board when its plist runs this tree's board
 *                (launchctl kickstart -k, then up to 30 s for 4700/api to answer
 *                200) and records `board` in result.json: restarted, not-running-here,
 *                no-agent or failed; never a reason to fail the merge.
 *                Against the receiving tip (RC-59): vitest passes when its red
 *                files after the merge (a failed test or red at import) are
 *                among the receiving tip's, measured before the merge and
 *                before the incoming side's run replaces any entry; check:docs
 *                when its `FAIL  Check <id>` ids are among the tip's (a red it
 *                names no check for is red); result.json `reds` holds the
 *                inherited and the new of both. Scope (RC-59): a merge whose
 *                files (base..incoming tip) touch nothing under frontend/
 *                outside frontend/scripts/ runs, before and after, only the
 *                tracked frontend/scripts test files (no *.perf.test.ts):
 *                result.json `scope: scripts`, else `full`; the other gates
 *                are unchanged.
 *                Rerun (RC-57): vitest the only red gate, its new red files run
 *                alone once (same engine, same npm); each present, no failure,
 *                not red at import, as many tests as expected turns the gate
 *                green, the files in result.json `rerun`, the summary and the go
 *                closure's Notes; otherwise the red stays.
 *                Load-deferred rerun (RC-61): when the 1-minute load average at
 *                the start or the end of the after-suite was above 20, the worker
 *                first waits, still holding the RC-56 tree lock, for it to fall
 *                to --rerun-max-load (8), reading it once a minute for at most
 *                --rerun-wait minutes (20); a wait that runs out reruns nothing
 *                and the merge stays blocked. RC-67: it waits holding the suite
 *                slot and ends when the other load is gone: no lane gate (vitest,
 *                tsc, vite build, by ps; LANE_RUN_GATE_COUNT stubs the count)
 *                running, and the load minus the share the last suite still
 *                holds at most --rerun-max-load. result.json `rerun` holds files,
 *                deferred, maxLoad, waitMinutes, load (afterStart, afterEnd,
 *                atRerun, last, residual), gates, waitedSeconds, lock, slot and
 *                outcome (green, red, wait ran out); `load` the readings of the
 *                before- and after-suite; `failures` each failing test of before,
 *                after and rerun classed timeout or assertion, information only.
 *                Suite slot (RC-67): one suite of lane-run at a time on this Mac.
 *                The before-, incoming- and after-suites (either scope; the
 *                scripts-scope suite measured at ~18 on its own), a fenced run
 *                and a rerun of more than 5 files, or deferred by load, take
 *                ~/.jjodel-lanes/locks/suite.slot (owner.json, the tree lock's
 *                stale rule), after the RC-56 tree lock and never before it, and
 *                its holder takes no tree lock: the two cannot deadlock. A taken
 *                slot is polled every 15 s; the wait goes to result.json
 *                `slot.waits` and board/lock-events.jsonl (kind suite-wait).
 *                Suites a session runs through run-quiet do not take it.
 *                Before-suite cache (RC-63): the key is a hash, from git objects
 *                of the receiving tip, of every root entry and of docs/ minus
 *                docs/prompts/, docs/claude-code-log.md, its archive and
 *                docs/sessioni/, with the scope, the tree path and branch, the
 *                day, node, vitest and the nuXmv binary, the vitest config blob
 *                and the hash of the environment knobs tests read. A complete
 *                record in ~/.jjodel-lanes/board/suite-cache/<key>.json replaces
 *                the before-suite (copied as vitest-before.json); a miss runs it
 *                and writes the record unless the load at its start or end was
 *                above 20 (`not-written: load`). A tree that is not its commit
 *                (or holds an ignored test file) runs live, `off: <reason>`. One
 *                hit in 4 (in 10 after 20 agreeing checks; LANE_RUN_SUITE_CHECK_DRAW
 *                =always|never fixes it) runs live anyway and appends to
 *                checks.jsonl: agree, differ at load <= 20 (record deleted, one
 *                warning line) or inconclusive; the live result is used. Records
 *                older than 14 days go at write time. --no-suite-cache (with
 *                --direct) forces a live run. result.json `before` holds cache,
 *                key, written, load (start, end) and, on a hit, from, at, check.
 *                RC-64: the after-suite of a direct merge, complete and at load
 *                <= 20, writes a record under the merge commit's key whatever the
 *                gate says (result.json `afterRecord`), with the rerun's files
 *                green alone at load <= 20 folded in. docs/log-inbox is fenced:
 *                keyed apart with its readers (SUITE_CACHE_FENCES), so a tip that
 *                differs from a record only there is a partial hit that runs the
 *                readers live (`before.cache: 'partial'`, `fenced`, `ran`; more
 *                than 10 readers is a miss). Records are named by the base key.
 *                Rotation (RC-57): every gate green, into the trunk, the merge
 *                commit's docs/claude-code-log.md above 40 entries, the worker
 *                runs `npm run log:rotate -- --fold --rotate --write` and commits
 *                the log files alone (`docs: rotate the prompt log at merge`),
 *                then check:addonly and check:docs on it; a refusal or a red
 *                check undoes it, leaves the merge and is reported (result.json
 *                `rotation`).
 *                Push (RC-57): every gate green, the worker runs `git push origin
 *                <b>` for the receiving branch and, into the trunk, the merged
 *                branch, each through PUSH_POLICY (the trunk or a lane branch;
 *                never main, master, release*, auto/*), decided in the foreground
 *                (`push:` line) and written to push.txt: `pushed <b> <remote sha>`,
 *                `skipped: --no-push`, `skipped: no remote origin`, `refused (exit
 *                2): <reason>` (a branch outside the policy, or lane-run run inside
 *                a Claude Code session: CLAUDECODE=1 or JJODEL_LANE_LOG), or
 *                `failed (exit <n>): git push origin <b>: ...`, which turns the
 *                outcome blocked, the merge left in place, never forced.
 *                A failed precondition falls back, saying why: the
 *                rendered prompt is launched with --launch, parked without.
 *   chain <worktree> <prompt-1> [<prompt-2> ...] [--merge-after [--into <trunk>]] [--limit <minutes>] [--chat <id>] [--tier heavy|light] [--no-draw "<reason>"] [--request <file>] [--effort <level>]
 *                validates every prompt (a header Prompt-ID, no id twice, no lane
 *                folder yet; one in the tree committed, one outside it not yet in
 *                docs/prompts/), writes ~/.jjodel-lanes/chain-<first Prompt-ID>/
 *                chain.json and starts a detached supervisor (chain-run, nohup)
 *                that runs the lanes one after the other in <worktree>: a prompt
 *                outside the tree is committed alone at its launch (its copy in
 *                pending/ removed), and the next lane starts only on `Outcome:
 *                done` with exit 0. Any other outcome, a non-zero exit, a lane
 *                past the limit (90 minutes by default, the lane left running),
 *                tracked changes before the next commit, or a stop request stops
 *                the chain, chain.json naming the lane and the reason, the rest
 *                left queued and parked. --merge-after ends a finished chain with
 *                `merge <branch> --into <trunk> --direct` run in the trunk's
 *                worktree (default alfonso-frontend-jjtl); a fallback is parked,
 *                never launched.
 *                --request <file> (RC-43): the request every lane of the chain
 *                answers; refused as start refuses it (missing, empty, no value)
 *                before the chain folder is written, kept there as request.md,
 *                and passed as --request <chain folder>/request.md to the start
 *                of every lane, the first included. The merge of --merge-after
 *                gets none (RC-43 exempts merge prompts).
 *   chain --stop <chain-id>
 *                the chain stops after its running lane, which runs to its end.
 *   monitor [--port <n>] [--no-open]
 *                refused on port 3001 and on a port in use (lsof). Starts
 *                gates/trace-monitor.ts detached on 127.0.0.1:<n> (3008 by
 *                default): the lanes of ~/.jjodel-lanes and the trace graph of
 *                this repo, live over Server-Sent Events, a notification when a
 *                lane stops (P-2026-09-27-1030). Waits for its /health, prints the
 *                URL, the pid and the log (~/.jjodel-lanes/_monitor/), and opens
 *                the page as an app window unless --no-open.
 *   exec [--engine <path>] -- <command> [<arg>...]
 *                runs <command> on the tree's engine (P-2026-12-13-1651): the
 *                lane board's agent, the dev server on 3001, a gate run by hand.
 *                Prints `engine: ...` on stderr, puts the engine's directory
 *                first on the PATH (`node` is the engine itself), then execs the
 *                command (same pid) on a node with process.execve, else spawns
 *                it, forwards TERM, INT, HUP and QUIT, and exits with its code.
 *   track <Prompt-ID> | --sync [--dry-run]
 *                the lane's card on the board of docs/harness/fronts.json (RC-44,
 *                lane-tracking.mjs): an issue of the board's repo whose title
 *                opens with the Prompt-ID, its Project Status, waiting labels and
 *                the front's milestone, projected from the lane's own state.
 *                --sync, run from any worktree of the repo, reconciles every
 *                prompt committed on a branch and every lane folder at or after
 *                FRONT_FROM: it creates the missing cards (Ready for a prompt not
 *                started), heals the misses of a fail-open call, and closes the
 *                milestone of a front the registry marks closed. --dry-run
 *                prints the gh writes it would make and makes none.
 *                Tracking runs only when ~/.jjodel-lanes/_tracking/config.json
 *                exists (its `gh` names the binary; LANE_TRACK_GH overrides it).
 *                start and resume (In progress), status <id> and so wait (the
 *                observed exit), resolve, the chain supervisor and go on a direct merge
 *                (the lanes it merged) each project the card and print one
 *                `card:` line: the issue URL and column, or why there is none.
 *                It fails open (RC-15): a gh error, a missing project scope or
 *                no network is that one line and the card file's `error`, and
 *                the command goes on. start refuses a prompt at or after
 *                FRONT_FROM whose `Front:` line is missing, unknown or closed
 *                (P13), before anything runs.
 *
 *   cache-check <Prompt-ID> [--collect]
 *                the sampling check of the discovery cache (P-2026-12-13-1856,
 *                report docs/discovery/discovery_2026-12-13_discovery_cache.md
 *                §6.5). start injects a third block, `## Findings in scope`,
 *                when the worktree has docs/discovery/index/: the findings of
 *                npm run findings, verified (reusable, every blob equal) or
 *                stale, one of whose rests_on or depends_on paths the prompt's
 *                DOVE or RIFERIMENTI names, as a path or as a directory that
 *                contains it (P-2026-12-16-0100, amending RC-58): a sentence
 *                that forbids (No, Not, Nothing, Never, Do not, without an
 *                except) selects nothing, nor does a whole tree (a directory of
 *                at most two segments, `docs/`, `frontend/src/`). The block is capped at
 *                CACHE_CAP (4000) bytes, most recent reports first, what is left
 *                out named in one line; start prints `findings: N injected, B
 *                bytes[, M left out ...]` and runs.jsonl records `findings:
 *                {injected, bytes, withheld}`. One start in
 *                4 with verified findings is drawn (LANE_RUN_CACHE_DRAW=
 *                always|never fixes it): the block is withheld and kept in
 *                cache-check.json, pending; an undrawn start records it as
 *                injected. cache-check sends the drawn lane the block with
 *                the request of one `confirms|contradicts|unread: <id>` line
 *                per finding; --collect, after its exit, records the answers
 *                and appends one ticket per contradiction to
 *                docs/log-inbox/harness.md of its worktree, not committed.
 *                Phase 1 is never skipped (skip: never).
 *   ticket --front <slug> --priority high|medium|low --found <Prompt-ID> [--detail <path>] [--inbox <name>] --title "<one line>" --body-file <file>
 *                files a ticket (P-2026-10-11-1017): appends its block, in the
 *                P9 ticket format dated today, to docs/log-inbox/<inbox>.md of
 *                the caller's worktree (<inbox> defaults to the front's slug;
 *                a new inbox gets the usual head), and does not commit it;
 *                then its card, labels `ticket` and `priority:<p>`, the front's
 *                milestone, column Backlog. A block of the same title already
 *                in that inbox is not written again: the card follows it, so a
 *                rerun retries the card. The card is keyed by 8 hex of
 *                sha1(<inbox> + "\n" + <title>), recorded in
 *                ~/.jjodel-lanes/_tracking/tickets/<key>.json, healed by the
 *                `- ticket-key: <key>` line of its body, never created twice;
 *                the five ticket labels are created on the board's repo on
 *                first use. Fails open like track: a GitHub failure is the
 *                `card:` line, and the inbox block is written all the same.
 *   ticket --backfill [--plan <file>] [--from <ref>] [--dry-run]
 *                one card per ticket block of docs/log-inbox/*.md at <ref>
 *                (default alfonso-frontend-jjtl), one line each, then a count.
 *                The front is the `Front:` line of the prompt its Found in
 *                names, if that is an open front, else by the inbox's name.
 *                The plan file holds `<key> skip|close|backlog [front <slug>]`
 *                lines (close: Done, issue closed); it is checked whole, and
 *                refused on a key no block has, before any gh call.
 *
 * Every run passes `--output-format stream-json --verbose` (stream-json under -p
 * requires --verbose) and `--permission-mode bypassPermissions` (RC-19: a -p
 * session in default mode cannot commit). The model follows the activity
 * (RC-32, amending RC-16): a heavy lane passes no --model and runs the pin of
 * .claude/settings.json; a light lane passes --model LIGHT_MODEL. start picks the
 * tier from the prompt's header and DOVE and from the command, never from free
 * text (tierRule, below; heavy when in doubt), prints it, and writes it to
 * tier.txt; --tier heavy|light on start, merge --launch and chain overrides it,
 * light refused where the rule forces heavy. A merge that falls back to a
 * session runs heavy: RC-68 closed the RC-59 light-tier trial, not measured
 * (0 draws, conflict merges start with `start`), and board/tier-trial.json is
 * no longer written. DOVE is the `## DOVE` section, or
 * without one every paragraph that opens with `DOVE:` or `DOVE.` (bold or not).
 * The tier rule reads the paths the DOVE writes, not those it mentions
 * (doveWrites, P-2026-12-16-0100, amending RC-32): a sentence that opens on No,
 * Not, Nothing, Never or Do not without an except/but/unless, or on Read without
 * a write verb, writes nothing; any other sentence counts as a write (heavy when
 * in doubt). The draw eligibility and the findings injection read doveTargets.
 * The draw (RC-45, P-2026-10-10-1757): a lane is eligible when the rule does not
 * force heavy, its Lane word is `fast`, its DOVE names a path outside docs/, and
 * the window is open (fewer than 40 lines in ~/.jjodel-lanes/rc45-draws.jsonl,
 * the local date not after 2026-11-08). start draws its tier with
 * crypto.randomInt(2), after every other refusal, under a lock beside the ledger,
 * appends {promptId, tier, at, by: "lane-run", n} (n the count after the append)
 * and writes tier.txt as `<tier> (<model>): drawn (RC-45), <n>/40`. A lane is
 * drawn once: the ledger's entry for its Prompt-ID, else its Lane line's `tier
 * drawn (RC-45): heavy|light`, is its tier whatever the eligibility (a Lane-line
 * draw missing from the ledger is appended there, `by` saying so); the two
 * disagreeing, a Lane line naming no tier, or a light draw where the rule forces
 * heavy are refused. On an eligible lane --tier is refused unless --no-draw
 * "<reason>" skips the draw, which tier.txt records as `; not drawn (RC-45):
 * <reason>` after the rule's reason; on a drawn lane --tier is accepted only
 * equal to the draw, and --no-draw is refused. A light draw with no light model
 * is refused, the draw kept. Every start prints one `draw:` line. A chain checks
 * every lane the same way before it runs and passes --no-draw on; each lane
 * draws at its own start. The ledger follows HOME, as the lane folders do; no
 * variable forces a draw. A resume passes no --model: the
 * session keeps its own (measured, report of P-2026-09-27-2330, 7.1). `claude` is
 * looked up on the PATH, then in
 * ~/.local/bin. One engine (P-2026-12-13-1301): start, resume, handoff, go,
 * merge, probe, chain and the two workers run under the node the tree's .nvmrc
 * declares, by major, looked up in the nvm versions ($NVM_DIR, else ~/.nvm),
 * newest first, then Homebrew's node@<major> and node, then the PATH; a lane-run
 * on another major re-execs under it once, and refuses when none is installed.
 * --engine <path> overrides the lookup. The engine is printed in one line
 * `engine: node vX.Y.Z (<path>)` (the workers excepted), written to the lane's
 * engine.txt at every launch, shown by status <id>, put first on every child's
 * PATH (sessions, workers, gates) and passed to descendants in LANE_RUN_ENGINE,
 * so a worker or a lane-run inside a session keeps it, override included.
 * LANE_RUN_NVMRC stands in for the .nvmrc and LANE_RUN_HOMEBREW for the
 * Homebrew prefixes (the tests); LANE_RUN_EXEC_SPAWN=1 makes exec spawn on a
 * node that has process.execve (the tests).
 * LANE_RUN_NOW=YYYY-MM-DDTHH:mm stands in for the clock (the tests), and
 * LANE_RUN_NPM for the npm of the gates (else the one beside the engine), and
 * LANE_RUN_LIGHT_MODEL for LIGHT_MODEL (empty or `null`: no light model), and
 * LANE_RUN_GATES for the gates/ folder of the two CLIs of the injection, and
 * LANE_RUN_BOARD_PLIST, LANE_RUN_LAUNCHCTL, LANE_RUN_BOARD_URL and
 * LANE_RUN_BOARD_WAIT_MS for the lane board's agent after a direct merge. The
 * light model is otherwise env.JJODEL_LIGHT_MODEL of the worktree's
 * .claude/settings.json (AM-1), else LIGHT_MODEL, which a light start names in
 * one line; the requested model of a heavy run is that file's `model`.
 * Compact profile (RC-65), off by default, one machine, not versioned:
 * ~/.jjodel-lanes/compact.json holds `disableSynced` (synced plugin names,
 * `lane` refused), passed as `--settings {"enabledPlugins":{"<name>@synced":
 * false}}`, `batchReads` (boolean), one `--append-system-prompt` sentence, and
 * `disableConnectors` (boolean, P-2026-12-16-0100), which adds
 * `"disableClaudeAiConnectors": true` to the same --settings object (the only
 * key there when disableSynced is empty); the lane's `compact` carries it only
 * when true. Any other key makes the file invalid. All three apply
 * on the four Claude launches. Sticky per lane: start (merge sessions
 * included) takes the file's profile; resume, go, resume --fresh, after-exit
 * and the fresh Phase 2 inherit the `compact` of the lane's last runs.jsonl
 * line, none there meaning none now, so editing the file never changes a lane
 * already started. Off always wins: a missing, unreadable or invalid file, or
 * LANE_RUN_COMPACT=0, gives the original arguments, and that lane stays off.
 *
 * Plain ES module, nothing outside node:*, like the hooks beside it.
 * Exit codes: 0 done, 1 the launched session failed to start (a probe's
 * server failed to serve), 2 refused; probe exits with the probe's own code.
 *
 * Run by: node <tree>/frontend/scripts/lane-run.mjs <command> ... [--engine <path>]
 * (any node: the engine of the tree takes over, see above)
 */

import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomInt } from 'node:crypto';
import {
    accessSync, appendFileSync, chmodSync, closeSync, constants, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync,
    readlinkSync, realpathSync, renameSync, rmdirSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { get as httpGet } from 'node:http';
import { constants as osConstants, homedir, loadavg, tmpdir } from 'node:os';
import { basename, delimiter, dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CRITICAL_FILES } from './hooks/critical-zone.mjs';
import { measureFile, thresholds } from './hooks/context-ceiling.mjs';
import { HOOK_MARK, REFUSED_EXIT, appendLockEvent, askerOf } from './hooks/git/pre-commit.mjs';
import { laneObjective, linkLane, objectiveCommand, objectiveId, readObjective } from './lane-objective.mjs';
import {
    FRONT_FROM, closeFrontMilestones, frontProblem, inFrontScope, isGoMessage, loadBoard, loadFronts, promptLink, promptWorktree, trackLane, trackingConfig, trackingDir,
    FRONTS_FILE, frontOfInbox, parseFrontLine, parseTicketBlocks, parseTicketPlan, ticketBlock, ticketKey, ticketProblem, trackTicket,
} from './lane-tracking.mjs';

// Model by activity (RC-32). heavy: the pin of .claude/settings.json, no --model (RC-16).
// light: LIGHT_MODEL, set by the owner chat under RC-32; null runs every lane heavy.
const LIGHT_MODEL = 'claude-sonnet-5-5';
const TIERS = ['heavy', 'light'];
// RC-45: the tier of an eligible lane is drawn until RC45_MAX draws or the end of RC45_LAST_DAY, local time.
const RC45_MAX = 40;
const RC45_LAST_DAY = '2026-11-08';
const RC45_LOCK_WAIT_MS = 10000;
const RC45_LOCK_STALE_MS = 30000;

const DEFAULT_LIMIT_MINUTES = 90;
const START_WAIT_MS = 120000;
const POLL_MS = 100;
const PROMPT_ID = /^P-\d{4}-\d{2}-\d{2}-\d{4}$/;
const HEADER_PROMPT_ID = /^Prompt-ID: (P-\d{4}-\d{2}-\d{2}-\d{4})\s*$/;
const OUTCOME = /^Outcome:\s*(done|hard-stop|question|blocked)\b/;
// A run that ended on the account's usage limit (issue #181): «You've hit your session limit», «… weekly limit».
const USAGE_LIMIT = /hit your [\w -]*limit|usage limit reached/i;
const FLAGS = ['--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions'];
// RC-36: what --auto adds to every run of an automatic lane, start and resume alike.
const AUTO_FLAGS = ['--disallowedTools', 'WebFetch,WebSearch', '--strict-mcp-config'];
const SELF = fileURLToPath(import.meta.url);
// The tree of this script: its docs/harness/fronts.json is the registry start enforces and the cards read (RC-44).
const REPO = resolve(dirname(SELF), '..', '..');
const TEMPLATES = join(dirname(SELF), 'lane-templates');
const DEFAULT_TRUNK = 'alfonso-frontend-jjtl';
const GOVERNANCE = ['CLAUDE.md', 'AGENTS.md', 'docs/PROTOCOL.md', '.claude/settings.json'];
// RC-57: the branches a green direct merge pushes to origin, in one place. The trunk, or a lane
// branch (one lowercase segment, no slash); never main, master, release*, auto/* (RC-37), whatever
// the other two say. Anything else is refused with its reason in push.txt.
const PUSH_POLICY = {
    trunk: DEFAULT_TRUNK,
    lane: /^[a-z0-9][a-z0-9._-]*$/,
    never: [/^main$/, /^master$/, /^release/, /^auto\//],
};
// RC-57: start defers above this 1-minute load average (--max-load <n> overrides; LANE_RUN_LOADAVG stubs the reading).
const MAX_LOAD = 20;
// RC-61: a direct merge's vitest rerun deferred by load waits for the 1-minute load average to fall to
// this (--rerun-max-load), for at most this many minutes (--rerun-wait), reading it once a poll
// (LANE_RUN_RERUN_POLL_MS stubs the poll; LANE_RUN_LOADAVG the reading, `a,b,c` one value a reading).
const LOAD_RERUN_MAX = 8;
const LOAD_RERUN_WAIT = 20;
const LOAD_RERUN_POLL_MS = 60000;
// RC-61: vitest's own testTimeout when frontend/vitest.config.ts sets none.
const VITEST_TIMEOUT_DEFAULT = 5000;
// RC-57: a direct merge rotates the prompt log when the active log holds more entries than this (P9).
const ROTATE_ABOVE = 40;
const LOG_ENTRY = /^## (\d{4}-\d{2}-\d{2})(?: \d{2}:\d{2})? — /;
const LISTED_MAX = 40;
const SUBJECT_MAX = 72;
const WAIT_MAX_S = 170;
const WAIT_POLL_MS = 2000;
const PROBE_SERVE_MS = 60000;
const PROBE_STOP_MS = 5000;
const PROBE_POLL_MS = 250;

// RC-20/RC-21 (CLAUDE.md 21.2, docs/PROTOCOL.md P16): the reminder closingInput
// appends to every text a lane reads on stdin, so the last thing a session reads
// before acting is the closing contract. Amended 2026-09-28 (P-2026-09-28-1545)
// after three lane sessions closed without it: the rule has to travel with every
// input, not wait to be read.
const CLOSE_REMINDER =
    '---\n' +
    'Close your final message (hard stop, question, closing report) with one line `Outcome: done | hard-stop | question | blocked`: exactly one of those four words, nothing else on that line (RC-20). A question with a recommendation also carries one line `Recommended: <one line>` (RC-21). The `**Outcome**` field of a log entry is not this line.\n';

/** `text` with CLOSE_REMINDER appended once; unchanged if it already ends with it. */
function withCloseReminder(text) {
    if (text.trimEnd().endsWith(CLOSE_REMINDER.trimEnd())) return text;
    return (text.endsWith('\n') ? text : text + '\n') + '\n' + CLOSE_REMINDER;
}

// The detached run: claude with the input file on stdin, stdout appended to the
// log, then its exit code written atomically, so status never reads half a file.
// After the provider exits (RC-60): when the lane folder holds a ceiling record, the wrapper marks the
// transition (after-exit.pending, read by wait), writes the exit code, and hands the lane to
// `lane-run after-exit <id>`, which starts the sealed fresh continuation itself. No record, no node.
// RC-73: before the exit code, the HEAD of the run's tree (its cwd) goes to exit-head.txt: the tip
// a session left at its hard stop, which the GO of a session merge pushes over and nothing else.
const WRAPPER =
    'input="$1"; log="$2"; err="$3"; code="$4"; anode="$5"; aself="$6"; aid="$7"; shift 7\n' +
    'nohup "$@" < "$input" >> "$log" 2>> "$err"\n' +
    'rc=$?; dir=$(dirname "$code")\n' +
    'if git rev-parse -q --verify HEAD > "$dir/exit-head.txt.tmp" 2>/dev/null; then mv "$dir/exit-head.txt.tmp" "$dir/exit-head.txt"; else rm -f "$dir/exit-head.txt.tmp"; fi\n' +
    'after=; if [ -n "$aid" ] && { [ -f "$dir/ceiling-stop.json" ] || [ -f "$dir/go-push.json" ]; }; then after=1; : > "$dir/after-exit.pending"; fi\n' +
    'echo $rc > "$code.tmp" && mv "$code.tmp" "$code"\n' +
    'if [ -n "$after" ]; then "$anode" "$aself" after-exit "$aid" >> "$dir/after-exit.log" 2>&1; rm -f "$dir/after-exit.pending"; fi\n';

class Refusal extends Error {}
/** RC-57: a start deferred on load, exit 4, its one line printed bare; nothing was written, the same start can be retried. */
class Deferred extends Refusal {}

function refuse(message) {
    throw new Refusal(message);
}

const lanesRoot = () => process.env.JJODEL_LANES || join(homedir(), '.jjodel-lanes');

// One node engine for lanes and gates (P-2026-12-13-1301). The engine of the tree
// is the major of its .nvmrc, mapped to an installed binary by engineCandidates;
// --engine <path> overrides it. A command that runs children (ENGINE_COMMANDS)
// whose own node is not the engine re-execs under it once (LANE_RUN_ENGINE_HOP)
// and hands it to every descendant in LANE_RUN_ENGINE, so a worker, a chain's
// merge or a lane-run inside a session keeps it, override included.
const ENGINE_COMMANDS = ['start', 'resume', 'handoff', 'go', 'merge', 'probe', 'direct-run', 'chain', 'chain-run', 'after-exit'];
// The workers print events only on stdout: no engine line.
const ENGINE_WORKERS = ['direct-run', 'chain-run'];
// What runs the children of this process: the running node until engineSetup settles it.
let ENGINE = { path: process.execPath, version: process.version, override: false, declared: null };

const majorOf = (v) => {
    const m = /^v?(\d+)(?:\.|$)/.exec(String(v).trim());
    return m ? Number(m[1]) : null;
};

const cmpVersion = (a, b) => {
    const x = String(a).replace(/^v/, '').split('.').map(Number);
    const y = String(b).replace(/^v/, '').split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
};

/** The .nvmrc of this script's tree (LANE_RUN_NVMRC stands in for its path): its text, null without one or for an alias such as `lts/*`. */
function declaredEngine() {
    const text = readTrim(process.env.LANE_RUN_NVMRC || join(REPO, '.nvmrc'));
    return majorOf(text) === null ? null : text;
}

const nvmVersionsDir = () => join(process.env.NVM_DIR || join(homedir(), '.nvm'), 'versions', 'node');
const homebrewPrefixes = () => (process.env.LANE_RUN_HOMEBREW ?? '/opt/homebrew:/usr/local').split(delimiter).filter(Boolean);

/**
 * The binaries that may be node <major>, in lookup order: the nvm versions of
 * that major ($NVM_DIR, else ~/.nvm), newest first; Homebrew's node@<major>, then
 * its node (LANE_RUN_HOMEBREW, a PATH-like list of prefixes, else /opt/homebrew
 * and /usr/local); then every node on the PATH. findEngine keeps the first whose
 * --version has the major.
 */
function engineCandidates(major) {
    const out = [];
    let versions = [];
    try {
        versions = readdirSync(nvmVersionsDir()).filter((d) => majorOf(d) === major);
    } catch {
        versions = [];
    }
    versions.sort((a, b) => cmpVersion(b, a));
    for (const d of versions) out.push(join(nvmVersionsDir(), d, 'bin', 'node'));
    for (const p of homebrewPrefixes()) out.push(join(p, 'opt', 'node@' + major, 'bin', 'node'));
    for (const p of homebrewPrefixes()) out.push(join(p, 'opt', 'node', 'bin', 'node'));
    for (const d of (process.env.PATH || '').split(delimiter)) if (d) out.push(join(d, 'node'));
    return [...new Set(out)];
}

/** `<bin> --version` (vX.Y.Z), or null when it is not an executable that answers it. */
function engineVersion(bin) {
    if (!isExecutable(bin)) return null;
    const r = spawnSync(bin, ['--version'], { encoding: 'utf8', timeout: 10000 });
    const v = r.status === 0 ? String(r.stdout || '').trim().split(/\s+/)[0] : '';
    return /^v\d+\.\d+\.\d+/.test(v) ? v : null;
}

function findEngine(major) {
    for (const bin of engineCandidates(major)) {
        const version = engineVersion(bin);
        if (version && majorOf(version) === major) return { path: bin, version };
    }
    return null;
}

function sameBinary(a, b) {
    try {
        return realpathSync(a) === realpathSync(b);
    } catch {
        return resolve(a) === resolve(b);
    }
}

/** The engine as status, engine.txt and the start line print it. */
function engineLine() {
    const e = ENGINE;
    const tail = e.override ? '; --engine override' + (e.declared ? ', .nvmrc ' + e.declared : '') : e.declared ? '' : '; no .nvmrc, the running node';
    return 'node ' + e.version + ' (' + e.path + ')' + tail;
}

/**
 * The engine this process should run its children on: `--engine <flag>`, else an
 * inherited LANE_RUN_ENGINE, else the `declared` .nvmrc major when the running node
 * has another, else the running node. { path, version (null when inherited without
 * one), override }; refuses an --engine that is no node and a declared major not installed.
 */
function wantedEngine(flag, declared) {
    const env = process.env;
    if (flag !== null) {
        const path = resolve(flag);
        const version = engineVersion(path);
        if (!version) refuse('--engine ' + flag + ': not an executable node that answers --version');
        return { path, version, override: true };
    }
    if (env.LANE_RUN_ENGINE) {
        return { path: env.LANE_RUN_ENGINE, version: env.LANE_RUN_ENGINE_VERSION || null, override: env.LANE_RUN_ENGINE_OVERRIDE === '1' };
    }
    if (declared !== null && majorOf(process.version) !== majorOf(declared)) {
        const found = findEngine(majorOf(declared));
        if (!found) {
            refuse('node ' + majorOf(declared) + ' (.nvmrc ' + declared + ') is not installed: looked in ' + nvmVersionsDir() + ', ' +
                homebrewPrefixes().map((p) => join(p, 'opt', 'node@' + majorOf(declared))).join(', ') + ', Homebrew node and the PATH; install it or pass --engine <path>');
        }
        return { ...found, override: false };
    }
    return { path: process.execPath, version: process.version, override: false };
}

/**
 * `--engine <path>` taken out of argv; for a command of ENGINE_COMMANDS, ENGINE
 * settled (the flag, else an inherited LANE_RUN_ENGINE, else the .nvmrc major
 * when the running node has another, else the running node), handed to the
 * descendants in LANE_RUN_ENGINE, and one `engine:` line printed. launch, probe
 * and chain put its directory first on the PATH of what they spawn; the gates of
 * the worker inherit that PATH. Returns { argv }, or { code } after a re-exec under the engine.
 */
function engineSetup(argv) {
    const rest = [...argv];
    // exec reads its own --engine, before its `--`: what follows belongs to the command it runs.
    if (rest[0] === 'exec') return { argv: rest };
    const at = rest.indexOf('--engine');
    let flag = null;
    if (at !== -1) {
        flag = rest[at + 1];
        if (!flag || flag.startsWith('--')) refuse('--engine needs the path of a node binary');
        rest.splice(at, 2);
    }
    if (!ENGINE_COMMANDS.includes(rest[0])) {
        if (flag !== null) refuse('--engine applies to ' + ENGINE_COMMANDS.filter((c) => !ENGINE_WORKERS.includes(c)).join(', ') + ' only');
        return { argv: rest };
    }
    const env = process.env;
    const hop = env.LANE_RUN_ENGINE_HOP === '1';
    delete env.LANE_RUN_ENGINE_HOP;
    const declared = declaredEngine();
    const want = wantedEngine(flag, declared);
    if (!hop && !sameBinary(want.path, process.execPath)) {
        /** @type {Record<string, string | undefined>} */
        const childEnv = { ...env, LANE_RUN_ENGINE: want.path, LANE_RUN_ENGINE_HOP: '1' };
        if (want.version) childEnv.LANE_RUN_ENGINE_VERSION = want.version;
        else delete childEnv.LANE_RUN_ENGINE_VERSION;
        if (want.override) childEnv.LANE_RUN_ENGINE_OVERRIDE = '1';
        else delete childEnv.LANE_RUN_ENGINE_OVERRIDE;
        const r = spawnSync(want.path, [SELF, ...rest], { stdio: 'inherit', env: childEnv });
        if (r.error) refuse('the engine ' + want.path + ' did not start: ' + r.error.message);
        return { code: r.status === null ? 1 : r.status };
    }
    // After a hop the binary may be a wrapper of another node: the version found by the lookup is the engine's.
    const version = hop && want.version ? want.version : sameBinary(want.path, process.execPath) ? process.version : want.version;
    ENGINE = { path: want.path, version, override: want.override, declared };
    env.LANE_RUN_ENGINE = ENGINE.path;
    env.LANE_RUN_ENGINE_VERSION = ENGINE.version;
    if (ENGINE.override) env.LANE_RUN_ENGINE_OVERRIDE = '1';
    else delete env.LANE_RUN_ENGINE_OVERRIDE;
    // process.env.PATH stays as it came, for the lookups of this process (onPath); each spawn puts the engine first.
    if (!ENGINE_WORKERS.includes(rest[0])) console.log('engine: ' + engineLine());
    return { argv: rest };
}

// exec forwards these to the command it spawned when the running node cannot execve.
const EXEC_SIGNALS = ['SIGTERM', 'SIGINT', 'SIGHUP', 'SIGQUIT'];

/**
 * exec [--engine <path>] -- <command> [<arg>...] (P-2026-12-13-1651): any process
 * on the tree's engine, for what lane-run does not launch itself (the lane board's
 * agent, the dev server on 3001, a gate the chat runs by hand). The engine is the
 * one wantedEngine resolves, printed as `engine: ...` on stderr (stdout is the
 * command's); its directory goes first on the PATH and LANE_RUN_ENGINE is handed
 * down, as for a session. `node` is the engine binary itself; another bare name
 * is looked up on that PATH. On a node with process.execve the command replaces
 * this process (same pid, what launchd and a kill by pid expect); else it is
 * spawned, the signals above are forwarded, and its exit code is this one's
 * (128 + the signal number when a signal ended it). Refused (exit 2) before the
 * command starts: no `--`, no command, a bad --engine, an engine not installed,
 * a command not found.
 */
async function execCommand(args) {
    const usage = 'usage: lane-run exec [--engine <path>] -- <command> [<arg>...]';
    const sep = args.indexOf('--');
    if (sep === -1 || sep === args.length - 1) refuse(usage);
    const opts = args.slice(0, sep);
    let flag = null;
    if (opts.length > 0) {
        if (opts.length !== 2 || opts[0] !== '--engine' || !opts[1] || opts[1].startsWith('--')) refuse(usage);
        flag = opts[1];
    }
    const [command, ...commandArgs] = args.slice(sep + 1);
    const declared = declaredEngine();
    const want = wantedEngine(flag, declared);
    const version = want.version || engineVersion(want.path);
    if (!version) refuse('the engine ' + want.path + ' is not an executable node that answers --version');
    ENGINE = { path: want.path, version, override: want.override, declared };
    const env = { ...process.env };
    delete env.LANE_RUN_ENGINE_HOP;
    env.PATH = dirname(ENGINE.path) + delimiter + (env.PATH || '');
    env.LANE_RUN_ENGINE = ENGINE.path;
    env.LANE_RUN_ENGINE_VERSION = ENGINE.version;
    if (ENGINE.override) env.LANE_RUN_ENGINE_OVERRIDE = '1';
    else delete env.LANE_RUN_ENGINE_OVERRIDE;
    let file;
    if (command === 'node') file = ENGINE.path;
    else if (command.includes('/')) file = resolve(command);
    else file = env.PATH.split(delimiter).filter(Boolean).map((d) => join(d, command)).find(isExecutable) ?? null;
    if (!file || !isExecutable(file)) refuse(command + ': not an executable on the PATH with the engine first');
    console.error('engine: ' + engineLine());
    // LANE_RUN_EXEC_SPAWN=1 takes the spawn path on a node that has execve (the tests).
    if (typeof process.execve === 'function' && process.env.LANE_RUN_EXEC_SPAWN !== '1') {
        delete env.LANE_RUN_EXEC_SPAWN;
        process.execve(file, [command, ...commandArgs], env);
    }
    delete env.LANE_RUN_EXEC_SPAWN;
    return new Promise((done) => {
        const child = spawn(file, commandArgs, { stdio: 'inherit', env, argv0: command });
        const forward = (signal) => {
            try {
                child.kill(signal);
            } catch {
                // the child is already gone: its exit settles the code
            }
        };
        for (const s of EXEC_SIGNALS) process.on(s, forward);
        child.on('error', (err) => {
            console.error('lane-run: ' + command + ' did not start: ' + err.message);
            done(126);
        });
        child.on('exit', (code, signal) => done(code !== null ? code : 128 + (osConstants.signals[signal] || 0)));
    });
}

function laneFiles(id) {
    const dir = join(lanesRoot(), id);
    return {
        dir,
        log: join(dir, 'log.jsonl'),
        err: join(dir, 'stderr.log'),
        session: join(dir, 'session.txt'),
        worktree: join(dir, 'worktree.txt'),
        pid: join(dir, 'pid.txt'),
        started: join(dir, 'started.txt'),
        exit: join(dir, 'exit.txt'),
        exitHead: join(dir, 'exit-head.txt'),
        goahead: join(dir, 'goahead.txt'),
        prompt: join(dir, 'prompt.txt'),
        tier: join(dir, 'tier.txt'),
        auto: join(dir, 'auto.json'),
        request: join(dir, 'request.md'),
        resolved: join(dir, 'resolved.txt'),
        runs: join(dir, 'runs.jsonl'),
        engine: join(dir, 'engine.txt'),
    };
}

function checkId(id) {
    if (typeof id !== 'string' || !PROMPT_ID.test(id)) refuse('not a Prompt-ID (P-YYYY-MM-DD-HHmm): ' + id);
    return id;
}

/** The Prompt-ID of the header: the lines before the first `## ` heading. */
function headerPromptId(text) {
    for (const line of text.split('\n')) {
        if (line.startsWith('## ')) break;
        const m = HEADER_PROMPT_ID.exec(line);
        if (m) return m[1];
    }
    return null;
}

function isExecutable(path) {
    try {
        accessSync(path, constants.X_OK);
        return statSync(path).isFile();
    } catch {
        return false;
    }
}

function findClaude() {
    for (const d of (process.env.PATH || '').split(delimiter)) {
        if (d && isExecutable(join(d, 'claude'))) return join(d, 'claude');
    }
    const fallback = join(homedir(), '.local', 'bin', 'claude');
    if (isExecutable(fallback)) return fallback;
    refuse('claude is neither on the PATH nor in ~/.local/bin');
}

function readTrim(path) {
    return existsSync(path) ? readFileSync(path, 'utf8').trim() : '';
}

function isAlive(pid) {
    if (!Number.isInteger(pid) || pid <= 0) return false;
    try {
        process.kill(pid, 0);
        return true;
    } catch (err) {
        return err.code === 'EPERM';
    }
}

/** A run is live while its exit code is not written and its wrapper still exists. */
function isRunning(f) {
    return !existsSync(f.exit) && isAlive(Number(readTrim(f.pid)));
}

/**
 * A verbatim copy of what a run reads on stdin, input-<n>.md in the lane folder,
 * <n> the run's number: the stream never echoes its input (discovery report of
 * P-2026-09-27-1030, 2.3), and a message file is rewritten by the chat for the
 * next lane. Nothing for the /dev/null of a direct run.
 */
function keepInput(f, input) {
    if (!existsSync(input) || !statSync(input).isFile()) return;
    let n = 0;
    for (const name of readdirSync(f.dir)) {
        const m = /^input-(\d+)\.md$/.exec(name);
        if (m) n = Math.max(n, Number(m[1]));
    }
    writeFileSync(join(f.dir, 'input-' + (n + 1) + '.md'), readFileSync(input));
}

/**
 * The file `launch` feeds on stdin: `input` unchanged for a non-file (the
 * /dev/null of a direct-run merge), else its text with CLOSE_REMINDER appended,
 * written to a scratch file in the lane folder so the worktree's prompt file and
 * any message file the chat passed are never written to. `extra`, the blocks a
 * start injects (AM-5), goes after the text and before the reminder, which
 * stays the last thing the session reads: a reminder the text ends with moves
 * below the blocks.
 */
function closingInput(f, input, extra = '') {
    if (!existsSync(input) || !statSync(input).isFile()) return input;
    let text = readFileSync(input, 'utf8');
    if (extra) {
        const end = text.trimEnd();
        const body = end.endsWith(CLOSE_REMINDER.trimEnd()) ? end.slice(0, end.length - CLOSE_REMINDER.trimEnd().length) : text;
        text = body.replace(/\s*$/, '\n') + '\n' + extra;
    }
    const withReminder = withCloseReminder(text);
    if (withReminder === text) return input;
    const path = join(f.dir, 'stdin.md');
    writeFileSync(path, withReminder);
    return path;
}

function launch(f, claude, cwd, input, args, goAhead = null, auto = null, extra = '') {
    if (existsSync(f.exit)) unlinkSync(f.exit);
    if (existsSync(f.exitHead)) unlinkSync(f.exitHead);
    const stdin = closingInput(f, input, extra);
    keepInput(f, stdin);
    const env = { ...process.env, PATH: dirname(ENGINE.path) + delimiter + (process.env.PATH || '') };
    writeFileSync(f.engine, engineLine() + '\n');
    env.JJODEL_LANE_LOG = f.log;
    env.JJODEL_LANE_LOG_FROM = String(existsSync(f.log) ? statSync(f.log).size : 0);
    env.JJODEL_LANES_DIR = lanesRoot();
    // RC-62: the Prompt-ID the pre-commit hook of the RC-56 lock knows the run by.
    env.LANE_RUN_LOCK_HOLDER = basename(f.dir);
    if (goAhead) env.JJODEL_CRITICAL_ZONE_GOAHEAD = goAhead;
    else delete env.JJODEL_CRITICAL_ZONE_GOAHEAD;
    // An automatic lane (RC-36) runs without GitHub credentials: the variables go, and gh finds no hosts.yml.
    if (auto) {
        delete env.GH_TOKEN;
        delete env.GITHUB_TOKEN;
        env.GH_CONFIG_DIR = auto.ghConfigDir;
    }
    // LANE_RUN_AFTER_EXIT=0 turns the automatic continuation off for this launch (RC-60).
    const after = process.env.LANE_RUN_AFTER_EXIT === '0' ? ['', '', ''] : [ENGINE.path, SELF, basename(f.dir)];
    const child = spawn('/bin/sh', ['-c', WRAPPER, 'lane-run', stdin, f.log, f.err, f.exit, ...after, claude, ...args], {
        cwd,
        env,
        detached: true,
        stdio: 'ignore',
    });
    child.unref();
    writeFileSync(f.pid, String(child.pid) + '\n');
    writeFileSync(f.started, String(Date.now()) + '\n');
    handSessionTree(basename(f.dir));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Parsed events of the log from a byte offset on; a partial last line is skipped. */
function events(path, from = 0) {
    if (!existsSync(path)) return [];
    const text = readFileSync(path).subarray(from).toString('utf8');
    const out = [];
    for (const line of text.split('\n')) {
        if (line.trim() === '') continue;
        try {
            out.push(JSON.parse(line));
        } catch {
            // a line still being written
        }
    }
    return out;
}

function firstSessionId(path, from) {
    for (const e of events(path, from)) {
        if (e && typeof e.session_id === 'string' && e.session_id !== '') return e.session_id;
    }
    return null;
}

/** `--critical-zone-goahead <Prompt-ID>` (RC-30): the lane may edit the critical zone; the value must be the lane's own Prompt-ID. */
function goAheadOption(rest, id) {
    const at = rest.indexOf('--critical-zone-goahead');
    if (at === -1) return null;
    const v = rest[at + 1];
    if (!v || !PROMPT_ID.test(v)) refuse('--critical-zone-goahead needs the Prompt-ID of this lane');
    if (id && v !== id) refuse('--critical-zone-goahead ' + v + ' is not the Prompt-ID of this lane (' + id + ')');
    return v;
}

/**
 * RC-57: the go-ahead of RC-30 by default. A prompt whose DOVE names a file of CLAUDE.md 3.2 and
 * that demands the Layer Impact Report gets its own Prompt-ID; null when DOVE names none. Never
 * asked for an --auto lane (RC-36) or a merge prompt: the callers skip it.
 */
function defaultGoAhead(text, id) {
    const { dove } = promptParts(text);
    const named = SECTION_32_NAMES.find((n) => (dove || '').includes(n));
    if (!named) return null;
    if (!/Layer Impact Report/.test(text)) return { goAhead: null, line: 'goahead: none: DOVE names ' + named + ' but the prompt does not demand the Layer Impact Report' };
    return { goAhead: id, line: 'goahead: ' + id + ' (DOVE names ' + named + ', the prompt demands the Layer Impact Report; RC-57)' };
}

/**
 * RC-57, RC-67: the 1-minute load average start is admitted under; LANE_RUN_LOADAVG stubs the
 * reading. Our own suite does not count against it: while a suite of lane-run holds the slot the
 * limit is LOAD_CEILING, and after it the share the last suite left (suiteResidual) is added to
 * --max-load (MAX_LOAD). A deferral is one line of board/deferred-starts.jsonl.
 */
function admitLoad(rest, id = null) {
    const given = option(rest, '--max-load');
    if (given !== null && !(Number(given) > 0)) refuse('--max-load takes a positive number: ' + given);
    const base = given === null ? MAX_LOAD : Number(given);
    const stub = (process.env.LANE_RUN_LOADAVG || '').trim();
    const load = stub !== '' ? Number(stub) : loadavg()[0];
    if (!Number.isFinite(load)) return;
    const holder = suiteSlotHolder();
    const residual = holder ? 0 : suiteResidual();
    const limit = holder ? Math.max(base, LOAD_CEILING) : Math.round((base + residual) * 100) / 100;
    if (load <= limit) return;
    const why = holder ? ' (the ceiling while the suite of ' + (holder.promptId || 'unknown') + ' holds the slot)' : residual > 0 ? ' (' + base + ' plus ' + residual + ' left by the last suite)' : '';
    try {
        mkdirSync(join(lanesRoot(), 'board'), { recursive: true });
        appendFileSync(join(lanesRoot(), 'board', 'deferred-starts.jsonl'), JSON.stringify({
            at: new Date().toISOString(), prompt: id, load: Math.round(load * 100) / 100, limit,
            reason: holder ? 'ceiling, slot held' : residual > 0 ? 'above max-load plus residual' : 'above max-load',
            slot: holder ? holder.promptId || 'unknown' : null, residual,
        }) + '\n');
    } catch {
        // the record fails open: a deferral is never turned into another error
    }
    throw new Deferred('deferred: load ' + load.toFixed(2) + ' above ' + limit + why);
}

/** The auto.json of a lane started with --auto (RC-36), its gh-empty/ folder made sure of; null for any other lane. */
function readAuto(f) {
    if (!existsSync(f.auto)) return null;
    let a;
    try {
        a = JSON.parse(readFileSync(f.auto, 'utf8'));
    } catch {
        refuse(f.auto + ' does not parse: an automatic lane is not resumed without its flags');
    }
    const ghConfigDir = a && typeof a.ghConfigDir === 'string' && a.ghConfigDir !== '' ? a.ghConfigDir : join(f.dir, 'gh-empty');
    mkdirSync(ghConfigDir, { recursive: true });
    return { ...a, ghConfigDir };
}

/** `--request <file>` (RC-43): the file holding the words of the request, refused when missing or empty; null when the flag is absent. */
function requestOption(rest) {
    const v = option(rest, '--request');
    if (v === null) return null;
    const path = resolve(v);
    if (!existsSync(path) || !statSync(path).isFile()) refuse('--request: no request file: ' + path);
    if (readFileSync(path, 'utf8').trim() === '') refuse('--request: the request file is empty: ' + path);
    return path;
}

/** The `Claude-Session:` trailer of the commit that added the prompt file (the oldest adding commit, as the lane board reads it); '' outside a repo or without one. */
function addedSession(promptFile) {
    const r = git(dirname(promptFile), ['log', '--all', '--diff-filter=A', '--format=%x1e%B', '--', basename(promptFile)], [0, 128]);
    if (r.status !== 0) return '';
    const added = r.out.split('\x1e').filter((x) => x.trim() !== '').pop() || '';
    return (added.match(/^Claude-Session:[ \t]*(\S+)/m) || [])[1] || '';
}

/** P13, RC-43: the lane board links a lane to its chat through a URL Request:, --request, or the prompt commit's claude.ai Claude-Session: trailer; `Request: none (…)` declares there is none. */
function chatLinked(header, request, promptFile) {
    if (request) return true;
    const value = (/^Request:[ \t]*(\S.*)$/m.exec(header) || [])[1] || '';
    if (/^https:\/\//.test(value) || /^none\b/.test(value)) return true;
    return /^https:\/\/claude\.ai\//.test(addedSession(promptFile));
}

// ── the model tier (RC-32) ───────────────────────────────────────────────────

/** The names that put a prompt in the critical zone: the six files of CLAUDE.md 3.2 (the hook's list) and rule 14's two. */
const CRITICAL_NAMES = [...CRITICAL_FILES.map((p) => basename(p)), 'DV.tsx', 'defaultViewTemplate.ts'];

/** The header of a prompt (the lines before its first `## `) and its DOVE section, else its inline DOVE; null when it has neither. */
function promptParts(text) {
    const lines = text.split('\n');
    const first = lines.findIndex((l) => l.startsWith('## '));
    const header = (first === -1 ? lines : lines.slice(0, first)).join('\n');
    const s = lines.findIndex((l) => /^## DOVE\b/.test(l));
    if (s === -1) return { header, dove: inlineDove(lines) };
    const e = lines.findIndex((l, i) => i > s && l.startsWith('## '));
    return { header, dove: lines.slice(s + 1, e === -1 ? lines.length : e).join('\n') };
}

/**
 * The DOVE of a prompt with no `## DOVE` section (report of P-2026-10-10-1757,
 * 3.3): every paragraph that opens with `DOVE:` or `DOVE.`, bold or not, up to
 * its blank line or the next heading; null when there is none.
 */
function inlineDove(lines) {
    const paragraphs = [];
    for (let i = 0; i < lines.length; i++) {
        if (!/^(\*\*)?DOVE(\*\*)?[.:](\*\*)?(\s|$)/.test(lines[i])) continue;
        let j = i + 1;
        while (j < lines.length && lines[j].trim() !== '' && !lines[j].startsWith('#')) j++;
        paragraphs.push(lines.slice(i, j).join('\n'));
        i = j - 1;
    }
    return paragraphs.length ? paragraphs.join('\n') : null;
}

/**
 * The paths DOVE writes, read strictly (answer 9 of the report of
 * P-2026-09-27-2330): backticked paths of the tree, under frontend/, docs/,
 * scripts/ or .claude/, or a governance file; a gitignored probe (`_tmp_`) and a
 * path outside the tree (`~/...`) are not writes.
 */
function doveTargets(dove) {
    return [...dove.matchAll(/`([^`\s]+)`/g)].map((m) => m[1])
        .filter((p) => /^(frontend|docs|scripts|\.claude)\//.test(p) || GOVERNANCE.includes(p))
        .filter((p) => !p.includes('_tmp_'));
}

// A sentence of DOVE that only forbids or only reads (P-2026-12-16-0100): it opens on «No» («No
// edit to»), «Not», «Nothing», «Never» or «Do not», and carries no «except», «but» or
// «unless» that could turn part of it into a write; or it opens on «Read» and names no write verb.
const DOVE_FORBIDS = /^\W*(?:no|not|nothing|never|do not|don't)\b/i;
const DOVE_EXCEPT = /\b(?:except|but|unless|apart from)\b/i;
const DOVE_READS = /^\W*read(?:-only)?\b/i;
const DOVE_WRITE_VERB = /\b(?:write|writes|edit|edits|change|changes|create|creates|add|adds|modify|modifies|update|updates|delete|deletes|move|moves|commit|commits)\b/i;

/**
 * The paths DOVE writes, not the ones it mentions (P-2026-12-16-0100): doveTargets minus a path
 * named only in sentences that forbid or read it. A sentence the rule cannot tell counts as a
 * write, so the reading stays heavy when in doubt.
 */
function doveWrites(dove) {
    const sentences = dove.replace(/\s+/g, ' ').split(/(?<=[.;])\s+/);
    const writes = new Set();
    for (const s of sentences) {
        const t = s.trim();
        if ((DOVE_FORBIDS.test(t) && !DOVE_EXCEPT.test(t)) || (DOVE_READS.test(t) && !DOVE_WRITE_VERB.test(t))) continue;
        for (const p of doveTargets(s)) writes.add(p);
    }
    return doveTargets(dove).filter((p) => writes.has(p));
}

/**
 * The rule of RC-32: the tier a prompt runs, whether the rule forces it, and
 * why, with the model and the effort of that tier (withRouting; chooseTier and
 * the draw may change the tier, and start computes the effort of the tier it
 * runs), from the header, DOVE and the command, never from free text. A merge
 * session runs heavy (RC-68 closed the RC-59 light-tier trial). Forced
 * heavy: the critical-zone go-ahead, the governance go-ahead,
 * a critical-zone name in the header or DOVE, a governance file in DOVE,
 * `Lane: full`, a discovery whose DOVE writes outside docs/. Light: `Lane: fast`
 * or `Lane: discovery` whose DOVE writes docs/ only. Heavy when in doubt.
 */
function tierRule(text, ctx) {
    const { header, dove } = promptParts(text);
    const lane = (/^Lane:\s*([A-Za-z-]+)/m.exec(header) || [])[1] || '';
    const targets = dove === null ? [] : doveWrites(dove);
    const docsOnly = targets.length > 0 && targets.every((p) => p.startsWith('docs/'));
    const forced = (reason) => withRouting({ tier: 'heavy', forced: true, reason }, text, ctx);
    if (ctx.goahead) return forced('--critical-zone-goahead');
    // RC-68: the light-tier trial of RC-59 (3) is closed, not measured; a merge session runs heavy.
    if (ctx.merge) return forced(MERGE_TIER_REASON);
    if (ctx.governanceGoahead) return forced('--governance-goahead');
    const cz = CRITICAL_NAMES.find((n) => header.includes(n) || (dove || '').includes(n));
    if (cz) return forced('names ' + cz);
    const gov = targets.find((p) => GOVERNANCE.includes(p));
    if (gov) return forced('DOVE writes ' + gov);
    if (lane === 'full') return forced('Lane: full');
    if (lane === 'discovery' && targets.length > 0 && !docsOnly) return forced('Lane: discovery writes outside docs/');
    if ((lane === 'fast' || lane === 'discovery') && docsOnly) return withRouting({ tier: 'light', forced: false, reason: 'Lane: ' + lane + ', DOVE writes docs only' }, text, ctx);
    return withRouting({
        tier: 'heavy', forced: false,
        reason: 'in doubt: ' + (lane ? 'Lane: ' + lane : 'no Lane line') + (dove === null ? ', no DOVE' : targets.length ? ', DOVE writes outside docs/' : ', DOVE names no path'),
    }, text, ctx);
}

/** A verdict of the rule with the model and the effort of its tier (AM-1, AM-7). */
function withRouting(rule, text, ctx) {
    return { ...rule, model: rule.tier === 'light' ? lightModel() : pinModel(), effort: laneEffort(text, ctx, rule.tier).effort };
}

// ── effort and model per launch (AM-1, AM-7) ─────────────────────────────────

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
/** The six files of CLAUDE.md 3.2 by name: one of them in DOVE runs a heavy lane at xhigh (AM-7). */
const SECTION_32_NAMES = CRITICAL_FILES.map((p) => basename(p));

// The tree whose .claude/settings.json the launch reads (the pin, env.JJODEL_LIGHT_MODEL): the worktree
// the lane runs in, set by start and chain before the tier is chosen; one command per process.
let settingsTree = REPO;

/** `<settingsTree>/.claude/settings.json`, parsed; {} when it is missing or does not parse. */
function laneSettings() {
    const path = join(settingsTree, '.claude', 'settings.json');
    try {
        const s = JSON.parse(readFileSync(path, 'utf8'));
        return s && typeof s === 'object' ? s : {};
    } catch {
        return {};
    }
}

/** The pin a heavy lane runs: the `model` of the settings, null when there is none (the run passes no --model all the same, RC-16). */
function pinModel() {
    const m = laneSettings().model;
    return typeof m === 'string' && m.trim() !== '' ? m.trim() : null;
}

/**
 * The effort of a launch (AM-7): heavy runs xhigh for the critical zone (the
 * go-ahead, a CLAUDE.md 3.2 file named in DOVE) and for a visual bug (its Lane
 * line), high otherwise; light runs high. --effort overrides it at the call site.
 */
function laneEffort(text, ctx, tier) {
    if (tier !== 'heavy') return { effort: 'high', why: 'light' };
    const { header, dove } = promptParts(text);
    if (ctx.goahead) return { effort: 'xhigh', why: '--critical-zone-goahead' };
    const cz = SECTION_32_NAMES.find((n) => (dove || '').includes(n));
    if (cz) return { effort: 'xhigh', why: 'DOVE names ' + cz };
    if (/^Lane:.*\bvisual bug\b/im.test(header)) return { effort: 'xhigh', why: 'Lane: visual bug' };
    return { effort: 'high', why: 'heavy' };
}

/** `--effort <level>`: one of EFFORTS, refused otherwise; null when the flag is absent. */
function effortOption(rest) {
    const v = option(rest, '--effort');
    if (v !== null && !EFFORTS.includes(v)) refuse('--effort takes ' + EFFORTS.join(', ') + ': ' + v);
    return v;
}

/**
 * The light model and where it comes from: LANE_RUN_LIGHT_MODEL when set (the
 * tests), else env.JJODEL_LIGHT_MODEL of the settings (AM-1), else LIGHT_MODEL;
 * the model null when empty or `null`.
 */
function lightModelChoice() {
    const env = laneSettings().env;
    const fromSettings = env && typeof env.JJODEL_LIGHT_MODEL === 'string' ? env.JJODEL_LIGHT_MODEL.trim() : null;
    let raw = LIGHT_MODEL;
    let source = 'constant';
    if ('LANE_RUN_LIGHT_MODEL' in process.env) {
        raw = process.env.LANE_RUN_LIGHT_MODEL.trim();
        source = 'LANE_RUN_LIGHT_MODEL';
    } else if (fromSettings !== null) {
        raw = fromSettings;
        source = 'settings';
    }
    return { model: raw && raw !== 'null' ? raw : null, source };
}

/** The light model (lightModelChoice); null when none is set. */
function lightModel() {
    return lightModelChoice().model;
}

/** The tier a lane runs: the rule, or --tier where the rule does not force; the model it passes, and the line printed and kept in tier.txt. */
function chooseTier(text, ctx = {}, requested = null) {
    const rule = tierRule(text, ctx);
    const light = lightModel();
    let t;
    if (requested === 'heavy') t = { tier: 'heavy', reason: '--tier heavy' };
    else if (requested === 'light') {
        if (rule.forced) refuse('--tier light refused: the rule forces heavy (' + rule.reason + ')');
        if (!light) refuse('--tier light: no light model is set (LIGHT_MODEL, RC-32)');
        t = { tier: 'light', reason: '--tier light (the rule: ' + rule.reason + ')' };
    } else if (rule.tier === 'light' && !light) t = { tier: 'heavy', reason: 'no light model set (' + rule.reason + ')' };
    else t = { tier: rule.tier, reason: rule.reason };
    if (t.tier === 'light' && !/^claude-[a-z0-9][a-z0-9.-]*$/.test(light)) refuse('the light model id is malformed: "' + light + '"');
    t.model = t.tier === 'light' ? light : null;
    t.line = t.tier + ' (' + (t.model || 'settings pin') + '): ' + t.reason;
    return t;
}

function tierOption(rest) {
    const v = option(rest, '--tier');
    if (v !== null && !TIERS.includes(v)) refuse('--tier takes heavy or light: ' + v);
    return v;
}

// RC-68 (amends RC-59 (3)): the light-tier trial of merge sessions is closed with 0 draws, conflict
// merges start with `start`; a merge session runs heavy and board/tier-trial.json is never written.
const MERGE_TIER_REASON = 'a merge session runs heavy (RC-68: the RC-59 light-tier trial closed, not measured)';

// ── the tier draw (RC-45) ────────────────────────────────────────────────────

const rc45Ledger = () => join(lanesRoot(), 'rc45-draws.jsonl');
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** `--no-draw "<reason>"` (RC-45): the reason, refused when blank; null when the flag is absent. */
function noDrawOption(rest) {
    const v = option(rest, '--no-draw');
    if (v !== null && v.trim() === '') refuse('--no-draw needs a reason: --no-draw "<reason>" (RC-45)');
    return v === null ? null : v.trim();
}

/** The draws of the ledger, one JSON object a line; refused, naming the line, when one does not parse: the count and the reuse read it. */
function readLedger() {
    const path = rc45Ledger();
    if (!existsSync(path)) return [];
    const rows = [];
    readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
        if (line.trim() === '') return;
        let d = null;
        try {
            d = JSON.parse(line);
        } catch {
            // refused below
        }
        if (!d || typeof d.promptId !== 'string' || !TIERS.includes(d.tier)) refuse(path + ':' + (i + 1) + ' is not a draw {promptId, tier, at, by, n}: fix the line by hand (RC-45)');
        rows.push(d);
    });
    return rows;
}

/** Why the draw window is closed (RC-45), null while it is open. */
function drawWindowClosed(rows) {
    if (rows.length >= RC45_MAX) return 'the RC-45 window is closed: ' + rows.length + ' draws in the ledger, ' + RC45_MAX + ' at most';
    if (stamp(clock()).date > RC45_LAST_DAY) return 'the RC-45 window is closed: the draw ended on ' + RC45_LAST_DAY;
    return null;
}

/** The prompt's own eligibility for the draw, the window apart: the rule does not force heavy, `Lane: fast`, DOVE names a path outside docs/. */
function drawEligibility(text, rule) {
    if (rule.forced) return { eligible: false, why: 'the rule forces heavy (' + rule.reason + ')' };
    const { header, dove } = promptParts(text);
    const lane = (/^Lane:\s*([A-Za-z-]+)/m.exec(header) || [])[1] || '';
    if (lane !== 'fast') return { eligible: false, why: lane ? 'Lane: ' + lane : 'no Lane line' };
    const targets = dove === null ? [] : doveTargets(dove);
    if (dove === null) return { eligible: false, why: 'no DOVE' };
    if (!targets.some((p) => !p.startsWith('docs/'))) return { eligible: false, why: targets.length ? 'DOVE writes docs only' : 'DOVE names no path' };
    return { eligible: true, why: 'Lane: fast, DOVE writes outside docs/' };
}

/** The draw of the Lane line, `tier drawn (RC-45): heavy|light`; null without one, refused when it names no tier. */
function laneLineDraw(header) {
    const line = (/^Lane:.*$/m.exec(header) || [''])[0];
    if (!/tier drawn \(RC-45\)/i.test(line)) return null;
    const m = /tier drawn \(RC-45\)\s*:\s*(heavy|light)\b/i.exec(line);
    if (!m) refuse('the Lane line says `tier drawn (RC-45)` and names no tier, heavy or light: ' + line);
    return m[1].toLowerCase();
}

/** A local timestamp with its offset, as the ledger keeps it: 2026-10-10T17:52:42+0200. */
function ledgerTime(d) {
    const off = -d.getTimezoneOffset();
    const a = Math.abs(off);
    return stamp(d).date + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()) + (off < 0 ? '-' : '+') + pad2(Math.floor(a / 60)) + pad2(a % 60);
}

/** fn() under the mkdir lock beside the ledger, so two starts never both read the same count (the withLock of lane-tracking.mjs). */
function withLedgerLock(fn) {
    mkdirSync(lanesRoot(), { recursive: true });
    const lock = rc45Ledger() + '.lock';
    const end = Date.now() + RC45_LOCK_WAIT_MS;
    for (;;) {
        try {
            mkdirSync(lock);
            break;
        } catch (err) {
            if (!err || err.code !== 'EEXIST') throw err;
        }
        let age;
        try {
            age = Date.now() - statSync(lock).mtimeMs;
        } catch {
            continue;
        }
        if (age > RC45_LOCK_STALE_MS) {
            try {
                rmdirSync(lock);
            } catch {
                // another start broke it first
            }
            continue;
        }
        if (Date.now() >= end) refuse('the RC-45 ledger is locked by another lane-run: ' + lock);
        sleepSync(100);
    }
    try {
        return fn();
    } finally {
        try {
            rmdirSync(lock);
        } catch {
            // already gone
        }
    }
}

/** A light draw cannot run without a light model, and never falls back to heavy (RC-45): refused, the draw kept. */
function refuseNoLight(id, source) {
    refuse(id + ' is drawn light (' + source + ') and no light model is set (LIGHT_MODEL, LANE_RUN_LIGHT_MODEL): set one and start again; the draw stands in ' + rc45Ledger() + ' (RC-45)');
}

/** The tier line of a drawn lane, refused for light without a light model (the draw stays) or with a malformed one. */
function drawnLine(id, tier, n, source) {
    const light = lightModel();
    if (tier === 'light' && !light) refuseNoLight(id, source);
    if (tier === 'light' && !/^claude-[a-z0-9][a-z0-9.-]*$/.test(light)) refuse('the light model id is malformed: "' + light + '"');
    const model = tier === 'light' ? light : null;
    const reason = 'drawn (RC-45), ' + n + '/' + RC45_MAX;
    return { tier, reason, model, line: tier + ' (' + (model || 'settings pin') + '): ' + reason, draw: tier + ', ' + source };
}

/**
 * The tier of a lane under RC-32 and RC-45, decided before anything is written,
 * every refusal of the draw made here: an earlier draw (the ledger's, else the
 * Lane line's), a draw to make, or the rule and --tier of chooseTier. A merge
 * session never reads the ledger. settleTier makes the draw.
 */
function planTier(text, ctx = {}, requested = null, noDraw = null) {
    const id = headerPromptId(text);
    const rule = tierRule(text, ctx);
    const ruled = (draw, note = null) => {
        const t = chooseTier(text, ctx, requested);
        if (note) {
            t.reason += '; not drawn (RC-45): ' + note;
            t.line += '; not drawn (RC-45): ' + note;
        }
        return { kind: 'rule', ...t, draw };
    };
    if (ctx.merge) return ruled('not eligible: ' + rule.reason);
    const rows = readLedger();
    const mine = rows.filter((d) => d.promptId === id);
    if (mine.some((d) => d.tier !== mine[0].tier)) refuse('the ledger ' + rc45Ledger() + ' holds two different draws for ' + id + ': fix it by hand (RC-45)');
    const ledgered = mine[0] || null;
    const header = laneLineDraw(promptParts(text).header);
    if (ledgered && header && ledgered.tier !== header) {
        refuse(id + ': the Lane line says tier drawn (RC-45): ' + header + ', the ledger ' + rc45Ledger() + ' holds ' + ledgered.tier + ' (by ' + ledgered.by + '): one of them is wrong, fix it by hand (RC-45)');
    }
    const drawn = ledgered ? ledgered.tier : header;
    if (drawn) {
        const source = ledgered ? 'from the ledger (by ' + ledgered.by + ')' : 'from the Lane line';
        if (noDraw !== null) refuse(id + ' is already drawn ' + drawn + ' (' + source + '): --no-draw cannot undo a draw (RC-45)');
        if (requested && requested !== drawn) refuse('--tier ' + requested + ' refused: ' + id + ' is drawn ' + drawn + ' (' + source + '), and a drawn lane keeps its tier (RC-45)');
        if (drawn === 'light' && rule.forced) refuse(id + ' is drawn light (' + source + ') but the rule forces heavy (' + rule.reason + '): fix the prompt or the draw by hand (RC-45)');
        if (drawn === 'light' && !lightModel()) refuseNoLight(id, source);
        return { kind: 'drawn', id, tier: drawn, record: !ledgered, n: ledgered ? ledgered.n : null, source };
    }
    const e = drawEligibility(text, rule);
    const closed = e.eligible ? drawWindowClosed(rows) : null;
    if (!e.eligible || closed) return ruled('not eligible: ' + (closed || e.why) + (noDraw !== null ? '; --no-draw has nothing to skip' : ''));
    if (noDraw !== null) return ruled('skipped by --no-draw: ' + noDraw, noDraw);
    if (requested) {
        refuse('--tier ' + requested + ' refused: ' + id + ' is eligible for the RC-45 draw (' + e.why + '); start it without --tier, or skip the draw with --no-draw "<reason>"');
    }
    return { kind: 'draw', id, text, ctx };
}

/**
 * The tier line of a plan, made once start has passed every other refusal: a
 * draw is appended under the ledger's lock (the Prompt-ID and the window read
 * again there), a Lane-line draw missing from the ledger is recorded, an earlier
 * draw is reused. A light draw without a light model is refused after it is kept.
 */
function settleTier(plan) {
    if (plan.kind === 'rule') return plan;
    if (plan.kind === 'drawn' && !plan.record) return drawnLine(plan.id, plan.tier, plan.n, plan.source);
    let entry = null;
    let fresh = false;
    let closed = null;
    withLedgerLock(() => {
        const rows = readLedger();
        const mine = rows.find((d) => d.promptId === plan.id);
        if (mine) {
            entry = mine;
            return;
        }
        if (plan.kind === 'draw') closed = drawWindowClosed(rows);
        if (closed) return;
        entry = {
            promptId: plan.id,
            tier: plan.kind === 'draw' ? TIERS[randomInt(2)] : plan.tier,
            at: ledgerTime(clock()),
            by: plan.kind === 'draw' ? 'lane-run' : 'lane-run: recorded from the Lane line, not drawn here',
            n: rows.length + 1,
        };
        appendFileSync(rc45Ledger(), JSON.stringify(entry) + '\n');
        fresh = true;
    });
    if (closed) return { kind: 'rule', ...chooseTier(plan.text, plan.ctx, null), draw: 'not eligible: ' + closed };
    if (plan.kind === 'drawn' && entry.tier !== plan.tier) refuse(plan.id + ': the Lane line says tier drawn (RC-45): ' + plan.tier + ', the ledger now holds ' + entry.tier + ' (RC-45)');
    const source = !fresh ? 'from the ledger (by ' + entry.by + ')' : plan.kind === 'draw' ? 'drawn (RC-45) now, ' + entry.n + '/' + RC45_MAX : plan.source + ', recorded in the ledger';
    return drawnLine(plan.id, entry.tier, entry.n, source);
}

// ── runs.jsonl: one line per launch (AM-7) ───────────────────────────────────

/** The lines of runs.jsonl as written, and the last one parsed (null when it does not parse); null when the file is absent. */
function readRuns(f) {
    if (!existsSync(f.runs)) return null;
    const lines = readFileSync(f.runs, 'utf8').split('\n').filter((l) => l.trim() !== '');
    let last = null;
    try {
        last = lines.length ? JSON.parse(lines[lines.length - 1]) : null;
    } catch {
        last = null;
    }
    return { lines, last: last && typeof last === 'object' ? last : null };
}

/**
 * The last line of runs.jsonl, completed once its run has exited: the model of
 * the first `init` event of its part of the log (from logFrom), its last
 * `Outcome:` word, its exit code, and the session when the line had none. Written
 * back once, atomically: a line that holds `exit` is never written again.
 */
function completeRun(f) {
    const runs = readRuns(f);
    if (!runs || !runs.last) return null;
    const run = runs.last;
    if ('exit' in run || !existsSync(f.exit)) return run;
    const from = Number.isInteger(run.logFrom) ? run.logFrom : 0;
    const init = events(f.log, from).find((e) => e && e.type === 'system' && e.subtype === 'init' && typeof e.model === 'string');
    const line = lastOutcome(f.log, from);
    const m = line === null ? null : OUTCOME.exec(line);
    run.session = run.session || (run.kind === 'fresh' ? firstSessionId(f.log, from) : readTrim(f.session)) || null;
    run.effectiveModel = init ? init.model : null;
    run.outcome = line === null ? 'none' : m ? m[1] : 'unparsed';
    run.exit = readTrim(f.exit) || null;
    const tmp = f.runs + '.tmp';
    writeFileSync(tmp, [...runs.lines.slice(0, -1), JSON.stringify(run)].join('\n') + '\n');
    renameSync(tmp, f.runs);
    return run;
}

// Opt in per machine with <lanesRoot>/compact.json (RC-65). Only synced plugin
// names and two booleans are accepted, never arbitrary settings or prompts.
const COMPACT_KEYS = ['batchReads', 'disableConnectors', 'disableSynced'];

/**
 * A compact profile checked and normalised; throws on anything else. Null when it asks for nothing.
 * `disableConnectors` (P-2026-12-16-0100) is recorded only when true, so a profile without it keeps
 * the shape of before.
 */
function compactShape(profile) {
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) throw new Error('expected an object');
    const { disableSynced = [], batchReads = false, disableConnectors = false } = profile;
    if (typeof batchReads !== 'boolean' || typeof disableConnectors !== 'boolean' || !Array.isArray(disableSynced) || disableSynced.length > 64 ||
        !disableSynced.every((x) => typeof x === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(x) && x !== 'lane') ||
        Object.keys(profile).some((k) => !COMPACT_KEYS.includes(k))) {
        throw new Error('expected disableSynced (plugin names excluding lane), batchReads (boolean) and/or disableConnectors (boolean)');
    }
    if (!disableSynced.length && !batchReads && !disableConnectors) return null;
    return { disableSynced: [...new Set(disableSynced)], batchReads, ...(disableConnectors ? { disableConnectors: true } : {}) };
}

// The machine switch, read once per invocation: the profile of compact.json, or null when the
// file is missing, unreadable or invalid, or LANE_RUN_COMPACT=0. Off always wins.
let compactSwitch;
function compactFile() {
    if (compactSwitch !== undefined) return compactSwitch;
    compactSwitch = null;
    const file = join(lanesRoot(), 'compact.json');
    if (process.env.LANE_RUN_COMPACT === '0' || !existsSync(file)) return null;
    try {
        compactSwitch = compactShape(JSON.parse(readFileSync(file, 'utf8')));
    } catch (error) {
        console.error('lane-run: ignoring ' + file + ': ' + error.message);
    }
    return compactSwitch;
}

/**
 * The compact profile of one launch, resolved once and passed both to claudeFlags and to
 * appendRun. Sticky per lane: `start` takes the file's profile; every other launch (resume,
 * go, resume --fresh, after-exit, the fresh Phase 2) inherits the `compact` of the lane's
 * last runs.jsonl line, none there meaning none now, and only while the switch is on.
 */
function laneCompact(f, how) {
    const on = compactFile();
    if (!on) return null;
    if (how === 'start') return on;
    const last = readRuns(f)?.last;
    if (!last || last.compact === undefined || last.compact === null) return null;
    try {
        return compactShape(last.compact);
    } catch (error) {
        console.error('lane-run: ignoring the compact of the last run of ' + f.runs + ': ' + error.message);
        return null;
    }
}

function claudeFlags(profile) {
    if (!profile) return FLAGS;
    const flags = [...FLAGS];
    const settings = {};
    if (profile.disableSynced.length) settings.enabledPlugins = Object.fromEntries(profile.disableSynced.map((name) => [name + '@synced', false]));
    // The claude.ai connectors block (report of P-2026-12-15-2345 §5): about 6.2k tokens re-sent by every call.
    if (profile.disableConnectors) settings.disableClaudeAiConnectors = true;
    if (Object.keys(settings).length) flags.push('--settings', JSON.stringify(settings));
    if (profile.batchReads) {
        flags.push('--append-system-prompt', 'Group independent searches and bounded reads in one turn. Reuse unchanged windows already in context. Keep dependent checks sequential and verify every required result.');
    }
    return flags;
}

function appendRun(f, run, profile = null) {
    if (profile) run.compact = profile;
    appendFileSync(f.runs, JSON.stringify(run) + '\n');
}

// ── the reads injected at start (AM-5) ───────────────────────────────────────

// Above this many characters the --full bodies of the log block are dropped; the decisions stay.
const INJECT_MAX = 40000;
const DECISIONS_HEADING = '## Decisions in scope (injected by lane-run, AM-5)';
const LOG_HEADING = '## Log entries in scope (injected by lane-run, AM-5)';
const LOG_LIMIT = '10';
// A token that may name a decision, with the date of a dated sigla after it. Which tokens are
// IDs is the register's to say, through decisions-query.ts (findRows, seriesOf), not this pattern's.
const ID_TOKEN = /(?<![A-Za-z0-9-])([A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+)(?![A-Za-z0-9-])(?:\s*\((\d{4}-\d{2}-\d{2})\))?/g;

/** The gates/ folder of the two CLIs: LANE_RUN_GATES (the tests), else the one beside this script. */
const gatesDir = () => (process.env.LANE_RUN_GATES ? resolve(process.env.LANE_RUN_GATES) : join(dirname(SELF), 'gates'));

/** A gate CLI run the way its npm script runs it, from the worktree. */
function gateCli(name, args, cwd) {
    const r = spawnSync(ENGINE.path, ['--disable-warning=ExperimentalWarning', '--experimental-strip-types', join(gatesDir(), name), ...args], {
        cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    });
    return { status: r.status, out: r.stdout || '', err: (r.stderr || '') + (r.error ? r.error.message : '') };
}

/** Fail closed (AM-5): a lane must not start half-briefed. */
function injectionFailed(what, detail) {
    refuse('the injection (AM-5) failed, the lane is not started: ' + what + (detail ? ': ' + detail.trim().split('\n').slice(0, 3).join(' | ') : ''));
}

/**
 * The decision IDs the prompt cites, in order, each once: every token that is a
 * row ID of the worktree's register, and every `<SERIES>-<n>` token of a series
 * the register has (an ID it does not have, listed as `not found`). A dated
 * sigla keeps its date. null when the worktree has no docs/decisions.md.
 */
async function citedDecisions(worktree, text) {
    const file = join(worktree, 'docs', 'decisions.md');
    if (!existsSync(file)) return null;
    // decisions-query.ts is TypeScript: it is loaded in a child node with the flag, as gateCli
    // runs the gates, so the scan works whatever flags this script's own node was started with.
    const scan = `import { readFileSync } from 'node:fs';
const { url, file, text, re } = JSON.parse(readFileSync(0, 'utf8'));
const q = await import(url);
const reg = q.loadRegister(readFileSync(file, 'utf8'));
const series = new Set(reg.rows.map((r) => q.seriesOf(r.id)));
const ids = [];
for (const [, id, date] of text.matchAll(new RegExp(re, 'g'))) {
    const known = q.findRows(reg, id).length > 0;
    if (!known && !(/-\\d+(?:-bis)?$/.test(id) && series.has(q.seriesOf(id)))) continue;
    const arg = known && date ? id + ' (' + date + ')' : id;
    if (!ids.includes(arg)) ids.push(arg);
}
process.stdout.write(JSON.stringify(ids));
`;
    const input = JSON.stringify({ url: pathToFileURL(join(dirname(SELF), 'gates', 'decisions-query.ts')).href, file, text, re: ID_TOKEN.source });
    const r = spawnSync(ENGINE.path, ['--disable-warning=ExperimentalWarning', '--experimental-strip-types', '--input-type=module', '-e', scan], {
        input, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    });
    let ids = null;
    try {
        ids = r.status === 0 ? JSON.parse(r.stdout) : null;
    } catch {
        ids = null;
    }
    if (!Array.isArray(ids)) injectionFailed('the register ' + file + ' was not read', (r.stderr || '') + (r.error ? r.error.message : '') || 'exit ' + r.status);
    return ids;
}

/** The `not found: <ID>` lines of a decisions run, or null when its stderr holds anything else. */
function notFoundLines(err) {
    const lines = err.split('\n').filter((l) => l.trim() !== '');
    const missing = lines.filter((l) => l.startsWith('not found: ')).map((l) => l.slice('not found: '.length).trim());
    return missing.length === lines.length ? missing : null;
}

/** The decisions block: the rows of `npm run decisions -- <IDs> --no-related`, the related rows at depth one, each once, and the IDs not found. */
async function decisionsBlock(worktree, text) {
    const out = [DECISIONS_HEADING, ''];
    const ids = await citedDecisions(worktree, text);
    if (ids === null) return { text: [...out, 'none: no docs/decisions.md in ' + worktree].join('\n') + '\n', rows: 0, missing: [] };
    if (!ids.length) return { text: [...out, 'none: the prompt cites no ID of the register'].join('\n') + '\n', rows: 0, missing: [] };
    const r = gateCli('decisions-query.ts', ['--root', worktree, ...ids, '--no-related'], worktree);
    const missing = notFoundLines(r.err);
    // Exit 1 with only `not found:` lines: an ID the register does not have; the launch proceeds.
    if (!(r.status === 0 || (r.status === 1 && missing !== null && missing.length > 0))) injectionFailed('npm run decisions exited ' + r.status, r.err);
    out.push('Query: `npm run decisions -- ' + ids.join(' ') + ' --no-related`', '', r.out.trimEnd() || 'none: no row printed');
    const found = ids.filter((x) => !(missing || []).includes(x));
    let rows = 0;
    if (found.length) {
        const j = gateCli('decisions-query.ts', ['--root', worktree, ...found, '--json'], worktree);
        let results = null;
        try {
            results = j.status === 0 ? JSON.parse(j.out) : null;
        } catch {
            results = null;
        }
        if (!Array.isArray(results)) injectionFailed('npm run decisions --json exited ' + j.status, j.err);
        rows = results.length;
        const seen = new Set(results.map((x) => x.id));
        const related = [];
        for (const x of results) {
            for (const rel of x.related) {
                if (seen.has(rel.id)) continue;
                seen.add(rel.id);
                related.push('-- ' + rel.relation + ' of ' + x.id + ': ' + rel.id + '\n' + rel.row);
            }
        }
        out.push('', '### Related rows, depth one', '', related.length ? related.join('\n\n') : 'none');
    }
    if (missing && missing.length) out.push('', 'not found: ' + missing.join(', '));
    return { text: out.join('\n') + '\n', rows, missing: missing || [] };
}

/** A log:find run: its output, '' on no hit (exit 1, nothing on stderr); any other exit stops the launch. */
function logFind(worktree, args) {
    const r = gateCli('log-find.ts', ['--root', worktree, ...args], worktree);
    if (r.status === 0) return r.out.trimEnd();
    if (r.status === 1 && r.err.trim() === '') return '';
    injectionFailed('npm run log:find exited ' + r.status, r.err);
}

/** The log block: the headers of the entries of the `Depends:` Prompt-IDs and the `Front:`, then those of `Depends:` in full (`full` false drops them). */
function logBlock(worktree, text) {
    const head = [LOG_HEADING, ''];
    const dep = /^Depends:(.*)$/m.exec(promptParts(text).header);
    const depends = dep ? [...new Set(dep[1].match(/P-\d{4}-\d{2}-\d{2}-\d{4}/g) || [])] : [];
    const front = parseFrontLine(text);
    if (!depends.length && !front) return { head: [...head, 'none: the prompt names no `Depends:` Prompt-ID and no `Front:`'].join('\n') + '\n', full: '', entries: 0 };
    const criteria = [...depends.flatMap((d) => ['--prompt', d]), ...(front ? ['--front', front] : [])];
    const q = [...criteria, '--limit', LOG_LIMIT];
    const headers = logFind(worktree, q);
    head.push('Query: `npm run log:find -- ' + q.join(' ') + '`', '', headers || 'none: no entry matches');
    const entries = headers.split('\n').filter((l) => /^\S+:\d+ /.test(l)).length;
    let full = '';
    if (depends.length) {
        const fq = [...depends.flatMap((d) => ['--prompt', d]), '--full', '--limit', LOG_LIMIT];
        const body = logFind(worktree, fq);
        full = ['', '### The entries of `Depends:` ' + depends.join(', ') + ', in full', '', 'Query: `npm run log:find -- ' + fq.join(' ') + '`', '', body || 'none: no entry matches'].join('\n') + '\n';
    }
    return { head: head.join('\n') + '\n', full, entries };
}

/**
 * The two blocks start appends to the lane input (AM-5), the decisions first;
 * above INJECT_MAX characters the --full bodies of the log block are dropped.
 * Any CLI failure but an ID not found refuses the start.
 */
async function injection(worktree, text, ctx = {}) {
    const d = await decisionsBlock(worktree, text);
    const l = logBlock(worktree, text);
    // The discovery cache (P-2026-12-13-1856): a third block, withheld from a lane drawn for the check.
    const c = ctx.merge ? null : cacheBlock(worktree, text);
    const drawn = Boolean(c && c.verified.length && cacheDraw());
    let cacheText = c && !drawn ? c.text : '';
    const tail = () => (cacheText ? '\n' + cacheText : '');
    let all = d.text + '\n' + l.head + l.full + tail();
    let trimmed = false;
    if (all.length > INJECT_MAX && l.full) {
        all = d.text + '\n' + l.head + '\n(the full text of the `Depends:` entries is dropped: the injection was above ' + INJECT_MAX + ' characters)\n' + tail();
        trimmed = true;
    }
    if (all.length > INJECT_MAX && cacheText && cacheText !== c.idsText) {
        const head = all.slice(0, all.length - tail().length);
        cacheText = c.idsText;
        all = head + tail();
        trimmed = true;
    }
    const cache = c ? { verified: c.verified, stale: c.stale, drawn, block: c.text } : null;
    // P-2026-12-16-0100: what the findings block put in the input, and what its cap left out.
    const findings = c ? { injected: cacheText ? c.injected : 0, bytes: Buffer.byteLength(cacheText), withheld: c.withheld.length } : null;
    return { text: all, bytes: Buffer.byteLength(all), rows: d.rows, missing: d.missing, entries: l.entries, trimmed, cache, findings };
}

// ── the discovery cache (P-2026-12-13-1856) ──────────────────────────────────

// Report docs/discovery/discovery_2026-12-13_discovery_cache.md §6: findings keyed by
// blob sha in docs/discovery/index/, served as verified context, never a Phase 1 skip.
const CACHE_HEADING = '## Findings in scope (injected by lane-run, discovery cache)';
const CACHE_INDEX = join('docs', 'discovery', 'index');
// One lane in CACHE_RATE with verified findings in scope runs blind, for the check (§6.5).
const CACHE_RATE = 4;
const CACHE_ID = /^P-\d{4}-\d{2}-\d{2}-\d{4}#F\d+$/;
const CACHE_CHECK_ASK = [
    'Cache check (P-2026-12-13-1856, §6.5 of docs/discovery/discovery_2026-12-13_discovery_cache.md): your Phase 1',
    'ran without the findings below, drawn one lane in ' + CACHE_RATE + '. For each finding, write one line, nothing',
    'else on it: `confirms: <id>` when your Phase 1 read its window and agrees, `contradicts: <id> <one-line reason,',
    'with the file:line of your report>` when it read the window and disagrees, `unread: <id>` when it did not read',
    'the window. Change no file and commit nothing.',
].join('\n');

// P-2026-12-16-0100 (amends RC-58): the injected block's bytes, most recent reports first.
const CACHE_CAP = 4000;
const TREE_PATH = /(?:^|[\s`(\[])((?:frontend|docs|scripts|backend|\.claude)\/[A-Za-z0-9_./@-]*[A-Za-z0-9_/@-])/g;

/** A section of a prompt by its `## ` heading, '' when it has none. */
function promptSection(text, name) {
    const lines = text.split('\n');
    const s = lines.findIndex((l) => new RegExp('^## ' + name + '\\b').test(l));
    if (s === -1) return '';
    const e = lines.findIndex((l, i) => i > s && l.startsWith('## '));
    return lines.slice(s + 1, e === -1 ? lines.length : e).join('\n');
}

/** A directory that names a whole tree, `docs/` or `frontend/src/`: two segments or fewer. */
const wholeTree = (p) => p.endsWith('/') && p.split('/').filter(Boolean).length <= 2;

/**
 * The paths a prompt puts in scope of the findings (P-2026-12-16-0100, amends RC-58): the paths
 * its DOVE and RIFERIMENTI name, as files or as directories that contain them; a path named only
 * in a sentence that forbids (DOVE_FORBIDS) and a directory naming a whole tree do not select.
 */
function cachePaths(text) {
    const dove = promptParts(text).dove || '';
    const scope = dove + '\n' + promptSection(text, 'RIFERIMENTI');
    const out = new Set();
    for (const sentence of scope.replace(/\s+/g, ' ').split(/(?<=[.;])\s+/)) {
        const t = sentence.trim();
        if (DOVE_FORBIDS.test(t) && !DOVE_EXCEPT.test(t)) continue;
        const named = [...doveTargets(t), ...[...t.matchAll(TREE_PATH)].map((m) => m[1])];
        for (const p of named) if (!wholeTree(p)) out.add(p.replace(/[.,;:]+$/, ''));
    }
    return [...out];
}

const FINDING_ID = /^- (?:\*\*)?(P-\d{4}-\d{2}-\d{2}-\d{4}#F\d+)/;

/** The block with only the finding lines of `keep`, its section counts and `none` kept true. */
function keepFindings(block, keep) {
    const out = block.split('\n').filter((line) => {
        const id = (FINDING_ID.exec(line) || [])[1];
        return !id || keep.has(id);
    });
    // Recount each section and mark an emptied one.
    for (let i = 0; i < out.length; i++) {
        const m = /^### (Verified|Stale) \(\d+\)$/.exec(out[i]);
        if (!m) continue;
        let n = 0;
        let j = i + 1;
        while (j < out.length && !out[j].startsWith('### ') && !out[j].startsWith('not reusable')) {
            if (FINDING_ID.test(out[j])) n++;
            j++;
        }
        out[i] = '### ' + m[1] + ' (' + n + ')';
        if (n === 0 && !out.slice(i + 1, j).some((l) => l === 'none')) out.splice(i + 2, 0, 'none');
    }
    return out.join('\n');
}

/**
 * The cap of the block (P-2026-12-16-0100): the finding lines of the most recent reports first,
 * while the block and the one line naming what was left out fit in CACHE_CAP bytes.
 */
function capFindings(block) {
    const ids = block.split('\n').map((l) => (FINDING_ID.exec(l) || [])[1]).filter(Boolean);
    if (Buffer.byteLength(block) <= CACHE_CAP) return { text: block, kept: ids, withheld: [], note: '' };
    const order = [...ids].sort((a, b) => (a.split('#')[0] < b.split('#')[0] ? 1 : a.split('#')[0] > b.split('#')[0] ? -1 : ids.indexOf(a) - ids.indexOf(b)));
    const render = (n) => {
        const keep = new Set(order.slice(0, n));
        const withheld = ids.filter((x) => !keep.has(x));
        const note = withheld.length ? '\nleft out by the ' + CACHE_CAP + '-byte cap, older reports: ' + withheld.join(', ') + '\n' : '';
        return { text: keepFindings(block, keep).replace(/\n*$/, '\n') + note, kept: ids.filter((x) => keep.has(x)), withheld, note };
    };
    let n = 0;
    while (n < order.length && Buffer.byteLength(render(n + 1).text) <= CACHE_CAP) n++;
    return render(n);
}

/** The findings block of a start: null when the worktree has no docs/discovery/index (the cache is not set up there). */
function cacheBlock(worktree, text) {
    if (!existsSync(join(worktree, CACHE_INDEX))) return null;
    const paths = cachePaths(text);
    if (!paths.length) {
        const none = CACHE_HEADING + '\n\nnone: the prompt\'s DOVE and RIFERIMENTI name no path of the tree narrower than a whole tree\n';
        return { text: none, idsText: none, verified: [], stale: [], injected: 0, withheld: [] };
    }
    const r = gateCli('findings-index.ts', ['--root', worktree, '--inject', '--json', '--paths', ...paths], worktree);
    let j = null;
    try {
        j = r.status === 0 ? JSON.parse(r.out) : null;
    } catch {
        j = null;
    }
    if (!j || j.absent || typeof j.block !== 'string' || !Array.isArray(j.verified)) injectionFailed('npm run findings --inject exited ' + r.status, r.err || r.out);
    const cap = capFindings(j.block);
    const kept = new Set(cap.kept);
    const idsText = cap.withheld.length ? keepFindings(j.idsBlock || j.block, kept).replace(/\n*$/, '\n') + cap.note : j.idsBlock || j.block;
    return {
        text: cap.text, idsText, verified: j.verified.filter((x) => kept.has(x)), stale: (j.stale || []).filter((x) => kept.has(x)),
        injected: cap.kept.length, withheld: cap.withheld,
    };
}

/** The draw of the check, one in CACHE_RATE; LANE_RUN_CACHE_DRAW=always|never fixes it (the tests). */
function cacheDraw() {
    const fixed = process.env.LANE_RUN_CACHE_DRAW;
    if (fixed === 'always') return true;
    if (fixed === 'never') return false;
    return randomInt(CACHE_RATE) === 0;
}

const cacheCheckFile = (f) => join(f.dir, 'cache-check.json');

/** The record of a start with verified findings in scope: drawn (the block withheld, pending) or injected. */
function writeCacheCheck(f, id, cache) {
    const record = {
        promptId: id, at: ledgerTime(clock()), rate: '1/' + CACHE_RATE, drawn: cache.drawn, verified: cache.verified, stale: cache.stale,
        status: cache.drawn ? 'pending' : 'injected', ...(cache.drawn ? { block: cache.block } : {}), results: [],
    };
    writeFileSync(cacheCheckFile(f), JSON.stringify(record, null, 2) + '\n');
}

function readCacheCheck(f, id) {
    const file = cacheCheckFile(f);
    if (!existsSync(file)) refuse(id + ' has no cache-check.json: it was not started with verified findings in scope');
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
        refuse(file + ' does not parse: fix it by hand');
    }
    return null;
}

/** cache-check <Prompt-ID> [--collect]: send the withheld block to a drawn lane, or read its answers. */
async function cacheCheck(idArg, rest) {
    const id = checkId(idArg);
    const f = laneFiles(id);
    const c = readCacheCheck(f, id);
    if (!c.drawn) refuse(id + ' was not drawn for the cache check: its findings were injected at start');
    if (rest.includes('--collect')) return cacheCollect(id, f, c);
    if (c.status !== 'pending') refuse(id + ': the cache check is ' + c.status + ', not pending');
    const from = existsSync(f.log) ? statSync(f.log).size : 0;
    const code = await resume(id, ['--text', CACHE_CHECK_ASK + '\n\n' + c.block]);
    if (code !== 0) return code;
    writeFileSync(cacheCheckFile(f), JSON.stringify({ ...c, status: 'sent', sentAt: ledgerTime(clock()), logFrom: from }, null, 2) + '\n');
    console.log('cache check: sent; when the lane exits run `lane-run cache-check ' + id + ' --collect`');
    return 0;
}

/** The answers of a drawn lane: confirms, contradicts, unread per verified id; a contradiction writes a ticket in docs/log-inbox/harness.md. */
function cacheCollect(id, f, c) {
    if (c.status !== 'sent') refuse(id + ': the cache check is ' + c.status + ', not sent');
    if (isRunning(f)) refuse(id + ' is still running: collect after its exit');
    const results = [];
    for (const e of events(f.log, c.logFrom || 0)) {
        if (!e || e.type !== 'assistant' || !e.message || !Array.isArray(e.message.content)) continue;
        for (const b of e.message.content) {
            if (!b || b.type !== 'text' || typeof b.text !== 'string') continue;
            for (const line of b.text.split('\n')) {
                const m = /^\s*(?:[-*]\s*)?`?(confirms|contradicts|unread):\s*(P-\d{4}-\d{2}-\d{2}-\d{4}#F\d+)`?\s*(.*)$/.exec(line);
                if (!m || !CACHE_ID.test(m[2]) || !c.verified.includes(m[2]) || results.some((r) => r.id === m[2])) continue;
                results.push({ id: m[2], verdict: m[1], why: m[3].trim() });
            }
        }
    }
    const missing = c.verified.filter((x) => !results.some((r) => r.id === x));
    const contradicts = results.filter((r) => r.verdict === 'contradicts');
    const worktree = readTrim(f.worktree);
    const tickets = contradicts.map((r) => cacheTicket(worktree, id, r));
    writeFileSync(cacheCheckFile(f), JSON.stringify({ ...c, status: 'checked', checkedAt: ledgerTime(clock()), results, missing, tickets }, null, 2) + '\n');
    const count = (v) => results.filter((r) => r.verdict === v).length;
    console.log('cache check: ' + count('confirms') + ' confirms, ' + contradicts.length + ' contradicts, ' + count('unread') + ' unread, ' + missing.length + ' unanswered');
    for (const t of tickets) console.log('ticket: ' + t);
    return 0;
}

/** One ticket per contradiction, appended to docs/log-inbox/harness.md of the lane's worktree, not committed (as ticket does). */
function cacheTicket(worktree, id, r) {
    const rel = 'docs/log-inbox/harness.md';
    const path = join(worktree, rel);
    const fields = {
        title: 'Discovery cache: ' + r.id + ' contradicted by ' + id,
        ticket: 'The sampling check of the discovery cache found ' + r.id + ' contradicted by the blind Phase 1 of ' + id + ': ' + (r.why || 'no reason given') + '. The finding stays in docs/discovery/index/ until its report is corrected.',
        priority: 'medium', found: id, detail: null,
    };
    const why = ticketProblem(fields);
    if (why) refuse('the cache ticket for ' + r.id + ' is refused: ' + why);
    const current = existsSync(path) ? readFileSync(path, 'utf8') : '';
    if (parseTicketBlocks(current).some((b) => b.title === fields.title)) return rel + ' already holds «' + fields.title + '»';
    const text = current === '' ? inboxPreamble('harness') : current;
    const sep = text.endsWith('\n\n') ? '' : text.endsWith('\n') ? '\n' : '\n\n';
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text + sep + ticketBlock({ ...fields, date: stamp(clock()).date }));
    return rel + ' «' + fields.title + '», not committed';
}

async function start(worktreeArg, promptArg, rest = [], ctx = {}) {
    if (!worktreeArg || !promptArg) refuse('usage: lane-run start <worktree> <prompt-file> [--critical-zone-goahead <Prompt-ID>] [--tier heavy|light] [--no-draw "<reason>"] [--auto] [--request <file>] [--effort <level>] [--max-load <n>]');
    const worktree = resolve(worktreeArg);
    if (!existsSync(worktree) || !statSync(worktree).isDirectory()) refuse('not a directory: ' + worktree);
    settingsTree = worktree;
    const effortOverride = effortOption(rest);
    // As given (absolute, or relative to the caller's directory), then relative to the worktree.
    const tried = [...new Set([resolve(promptArg), resolve(worktree, promptArg)])];
    const promptFile = tried.find((p) => existsSync(p) && statSync(p).isFile());
    if (!promptFile) refuse('no prompt file: tried ' + tried.join(' and '));
    const text = readFileSync(promptFile, 'utf8');
    const id = headerPromptId(text);
    if (!id) refuse('the prompt header has no "Prompt-ID: P-YYYY-MM-DD-HHmm" line: ' + promptFile);
    const auto = rest.includes('--auto');
    if (auto && rest.includes('--critical-zone-goahead')) refuse('--auto refuses --critical-zone-goahead: an automatic lane never edits the critical zone (RC-36)');
    if (auto && headerStatus(text) !== 'da eseguire') refuse('--auto starts only a prompt that reads `Status: da eseguire`: ' + promptFile + ' reads `Status: ' + headerStatus(text) + '`');
    const explicitGoAhead = goAheadOption(rest, id);
    // RC-57: without the flag, the go-ahead by default; the tier and the effort read the flag alone, as before.
    const byDefault = explicitGoAhead || auto || ctx.merge ? null : defaultGoAhead(text, id);
    const goAhead = explicitGoAhead || (byDefault && byDefault.goAhead) || null;
    // RC-45: every refusal of the draw here; the draw itself only once every other refusal has passed (settleTier).
    const plan = planTier(text, { ...ctx, goahead: Boolean(explicitGoAhead) }, tierOption(rest), noDrawOption(rest));
    const request = requestOption(rest);
    // RC-43: a prompt names its request; the merge prompts lane-run renders are exempt (their Lane line, also on a launch by hand).
    const { header } = promptParts(text);
    const objective = option(rest, '--objective') || (/^Objective:\s*(\S+)\s*$/m.exec(header) || [])[1] || null;
    if (objective) objectiveId(objective);
    const objectiveKind = option(rest, '--objective-kind') || (/^Lane:\s*discovery\b/m.test(header) ? 'discovery' : 'implementation');
    if (objective && !['discovery', 'implementation'].includes(objectiveKind)) refuse('--objective-kind on start is discovery or implementation; use objective link for a continuation/correction');
    if (objective) {
        if (readObjective(lanesRoot(), objective).state === 'accepted') refuse('reopen the accepted objective before starting more work');
        const held = laneObjective(lanesRoot(), id);
        if (held && (held.objective !== objective || held.kind !== objectiveKind)) refuse('lane already has another objective link');
    }
    const exempt = ctx.merge || /^Lane:\s*full \(merge\b/m.test(header);
    const unnamed = !request && !/^Request:[ \t]*\S/m.test(header) && !exempt;
    // A prompt with a Request: line the board cannot follow back to its chat is refused; one without the line keeps the warning above.
    if (!exempt && !unnamed && !chatLinked(header, request, promptFile)) refuse(promptFile + ': the lane cannot be linked to its chat: start the Request: line with the chat URL, or commit the prompt with the Claude-Session: trailer (P13, RC-43)');
    // RC-44: a prompt in the front rule's scope names an open front of the registry; Check E is the backstop.
    if (!ctx.merge && inFrontScope(text, id)) {
        let fronts;
        try {
            fronts = loadFronts(REPO);
        } catch (err) {
            refuse('the front of ' + id + ' cannot be checked: ' + err.message);
        }
        const why = frontProblem(text, id, fronts);
        if (why) refuse(promptFile + ': ' + why + ' (P13, RC-44)');
    }

    const claude = findClaude();
    const f = laneFiles(id);
    if (existsSync(f.session)) refuse(id + ' already has a session (' + readTrim(f.session) + '): use resume');
    if (isRunning(f)) refuse(id + ' is running');
    // RC-57: the command start (not a merge, not a chain) is admitted on load, before anything is written.
    if (ctx.cli) admitLoad(rest, id);
    // AM-5: the cited decisions and log entries, read before the draw and before anything is written (fail closed).
    const injected = await injection(worktree, text, ctx);
    // RC-62: a session in the trunk tree takes the RC-56 lock before the draw; a merge's session has its merge's lock.
    if (!ctx.merge) await claimSessionTree(id, worktree, (/^Chat: (\S+)/m.exec(header) || [])[1], 'lane-run start', waitOption(rest));
    if (ctx.cli) hookWarning(worktree);
    const tier = settleTier(plan);
    // AM-7: the effort of the tier the lane runs, --effort over it.
    const routed = laneEffort(text, { ...ctx, goahead: Boolean(explicitGoAhead) }, tier.tier);
    const effort = effortOverride || routed.effort;
    const effortWhy = effortOverride ? '--effort' : routed.why;
    const light = tier.tier === 'light' ? lightModelChoice() : null;
    mkdirSync(f.dir, { recursive: true });
    writeFileSync(f.worktree, worktree + '\n');
    writeFileSync(f.prompt, promptFile + '\n');
    if (objective) linkLane(lanesRoot(), { objective, lane: id, kind: objectiveKind, actor: 'lane-run start', evidence: promptFile });
    if (request) copyFileSync(request, f.request);
    closeSync(openSync(f.log, 'a'));
    const from = statSync(f.log).size;
    const errFrom = existsSync(f.err) ? statSync(f.err).size : 0;

    if (goAhead) writeFileSync(f.goahead, goAhead + '\n');
    writeFileSync(f.tier, tier.line + '\n');
    let autoRun = null;
    if (auto) {
        autoRun = { flags: AUTO_FLAGS, ghConfigDir: join(f.dir, 'gh-empty'), at: clock().getTime(), prompt: promptFile };
        mkdirSync(autoRun.ghConfigDir, { recursive: true });
        writeFileSync(f.auto, JSON.stringify(autoRun, null, 2) + '\n');
    }
    // A start after a failed one (no session) completes the earlier run's line before its exit.txt goes.
    completeRun(f);
    const compact = laneCompact(f, 'start');
    const args = ['-p', ...claudeFlags(compact), ...(autoRun ? AUTO_FLAGS : []), '--effort', effort, ...(tier.model ? ['--model', tier.model] : [])];
    launch(f, claude, worktree, promptFile, args, goAhead, autoRun, injected.text);
    appendRun(f, {
        at: ledgerTime(clock()), kind: ctx.merge ? 'merge' : ctx.kind === 'chain' ? 'chain' : 'start', session: null, tier: tier.tier,
        requestedModel: tier.model || pinModel(), effort, reason: tier.reason + '; effort: ' + effortWhy, injectedBytes: injected.bytes,
        ...(injected.findings ? { findings: injected.findings } : {}), logFrom: from, errFrom,
    }, compact);
    console.log('prompt: ' + promptFile);
    console.log('tier: ' + tier.line);
    console.log('draw: ' + tier.draw);
    console.log('effort: ' + effort + ' (' + effortWhy + ')');
    if (byDefault) console.log(byDefault.line);
    if (light && light.source === 'constant') console.log('light model: constant (settings env not set, B7)');
    console.log('injected: ' + injected.bytes + ' bytes (' + injected.rows + ' decision rows' + (injected.missing.length ? ', not found: ' + injected.missing.join(', ') : '') + '; ' + injected.entries + ' log entries)');
    if (injected.trimmed) console.log('injected: trimmed to headers');
    if (injected.cache) {
        const c = injected.cache;
        if (c.verified.length) writeCacheCheck(f, id, c);
        const check = !c.verified.length ? '' : c.drawn
            ? '; drawn for the check (1 in ' + CACHE_RATE + '): the block is withheld, run `lane-run cache-check ' + id + '` after the report commit'
            : '; injected, not drawn (1 in ' + CACHE_RATE + ')';
        console.log('cache: ' + c.verified.length + ' verified, ' + c.stale.length + ' stale' + check);
        const fi = injected.findings;
        console.log('findings: ' + fi.injected + ' injected, ' + fi.bytes + ' bytes' + (fi.withheld ? ', ' + fi.withheld + ' left out by the ' + CACHE_CAP + '-byte cap' : ''));
    }
    if (request) console.log('request: ' + f.request);
    if (unnamed) console.log('warning: ' + promptFile + ': no `Request:` line in the header and no --request; the request is not recorded (P13, RC-43)');
    if (autoRun) console.log('auto: ' + AUTO_FLAGS.join(' ') + '; GH_TOKEN and GITHUB_TOKEN removed; GH_CONFIG_DIR ' + autoRun.ghConfigDir);
    console.log('log: ' + f.log);
    trackCard(id, { launched: true });

    const end = Date.now() + START_WAIT_MS;
    while (Date.now() < end) {
        const session = firstSessionId(f.log, from);
        if (session) {
            writeFileSync(f.session, session + '\n');
            console.log('session: ' + session);
            return 0;
        }
        if (existsSync(f.exit)) {
            await sleep(POLL_MS);
            const late = firstSessionId(f.log, from);
            if (late) {
                writeFileSync(f.session, late + '\n');
                console.log('session: ' + late);
                return 0;
            }
            console.error('lane-run: claude exited with ' + readTrim(f.exit) + ' before any session event. stderr:');
            console.error(readTrim(f.err));
            return 1;
        }
        await sleep(POLL_MS);
    }
    console.error('lane-run: no session event after ' + START_WAIT_MS / 1000 + ' s; see lane-run status ' + id);
    return 1;
}

/** The next msg-<n>.md of the lane folder, holding the text: an inline message is kept before it runs. */
function writeMessage(f, text) {
    let n = 0;
    for (const name of readdirSync(f.dir)) {
        const m = /^msg-(\d+)\.md$/.exec(name);
        if (m) n = Math.max(n, Number(m[1]));
    }
    const path = join(f.dir, 'msg-' + (n + 1) + '.md');
    writeFileSync(path, text.endsWith('\n') ? text : text + '\n');
    return path;
}

async function resume(idArg, rest, opts = {}) {
    const id = checkId(idArg);
    if (!existsSync(laneFiles(id).session)) refuse(id + ' has no session.txt: start the lane first');
    return withLaneLock(laneFiles(id), () => resumeLocked(id, rest, opts));
}

async function resumeLocked(idArg, rest, opts = {}) {
    const id = checkId(idArg);
    const [messageArg] = rest;
    if (!messageArg) refuse('usage: lane-run resume <Prompt-ID> <message-file> | --text "<message>" | -');
    let text = null;
    if (messageArg === '--text') text = rest[1] ?? '';
    else if (messageArg === '-') text = readFileSync(0, 'utf8');
    if (text !== null && text.trim() === '') refuse('the message is empty');
    const f = laneFiles(id);
    if (existsSync(join(f.dir, 'fresh-pending.json'))) refuse('a fresh launch is pending; inspect it and retry resume --fresh, never the old session');
    const session = readTrim(f.session);
    if (!session) refuse(id + ' has no session.txt: start the lane first');
    const worktree = readTrim(f.worktree);
    if (!worktree) refuse(id + ' has no worktree.txt: the lane directory is incomplete');
    if (isRunning(f)) refuse(id + ' is still running: wait for its exit before resuming');
    const context = measureFile(f.log, session);
    if (context !== null && context >= thresholds(process.env).soft) refuse('session reached its context ceiling; use handoff ' + id + ' then resume --fresh ' + id);
    if (text === null && !existsSync(resolve(messageArg))) refuse('no message file: ' + resolve(messageArg));
    const effortOverride = effortOption(rest.slice(text === null || messageArg === '-' ? 1 : 2));
    const claude = findClaude();
    // RC-62: a resume (a GO included) in the trunk tree takes the RC-56 lock before it writes anything.
    await claimSessionTree(id, worktree, laneChat(id), opts.go ? 'lane-run go' : 'lane-run resume', waitOption(rest.slice(text === null || messageArg === '-' ? 1 : 2)));
    // AM-7: --effort, else the effort of the lane's last run, else the rule on its prompt and tier.txt.
    const prior = completeRun(f);
    const tierName = readTrim(f.tier).split(' ')[0];
    let effort = effortOverride;
    let effortWhy = '--effort';
    if (!effort && prior && EFFORTS.includes(prior.effort)) {
        effort = prior.effort;
        effortWhy = 'the last run of runs.jsonl';
    }
    if (!effort) {
        const p = findLanePrompt(f, id);
        const r = p && TIERS.includes(tierName) ? laneEffort(readFileSync(p, 'utf8'), { goahead: existsSync(f.goahead) }, tierName) : { effort: 'high', why: 'heavy' };
        effort = r.effort;
        effortWhy = r.why + ', no runs.jsonl';
    }
    let message;
    if (text !== null) {
        message = writeMessage(f, text);
        console.log('message: ' + message);
    } else {
        message = resolve(messageArg);
    }

    // An automatic lane keeps the flags and environment of --auto and never gets a go-ahead (RC-36).
    const autoRun = readAuto(f);
    // RC-57: a lane started before the default go-ahead holds no goahead.txt: the rule runs on its prompt, once.
    if (!autoRun && !existsSync(f.goahead)) {
        const p = findLanePrompt(f, id);
        const promptText = p ? readFileSync(p, 'utf8') : '';
        const byDefault = p && !/^Lane:\s*full \(merge\b/m.test(promptParts(promptText).header) ? defaultGoAhead(promptText, id) : null;
        if (byDefault && byDefault.goAhead) writeFileSync(f.goahead, byDefault.goAhead + '\n');
        if (byDefault) console.log(byDefault.line);
    }
    const goAhead = !autoRun && existsSync(f.goahead) ? readTrim(f.goahead) : null;
    // RC-60 (RC-52's option): after a Phase 1 hard stop the Phase 2 message opens a fresh session; a GO keeps its session.
    const reports = opts.go ? [] : phaseOneReports(f, worktree);
    // RC-65: the profile the lane started with, resolved before the first appendRun of this invocation.
    const compact = laneCompact(f, 'inherit');
    if (reports.length) return phaseTwoFresh(f, id, { claude, worktree, message, effort, effortWhy, tierName, autoRun, goAhead, session, reports, compact });
    const from = existsSync(f.log) ? statSync(f.log).size : 0;
    const errFrom = existsSync(f.err) ? statSync(f.err).size : 0;
    launch(f, claude, worktree, message, ['-p', '--resume', session, ...claudeFlags(compact), ...(autoRun ? AUTO_FLAGS : []), '--effort', effort], goAhead || null, autoRun);
    appendRun(f, {
        at: ledgerTime(clock()), kind: 'resume', session, tier: TIERS.includes(tierName) ? tierName : null,
        requestedModel: null, effort, reason: 'resume passes no --model, the session keeps its own; effort: ' + effortWhy, logFrom: from, errFrom,
    }, compact);
    console.log('effort: ' + effort + ' (' + effortWhy + ')');
    console.log('log: ' + f.log);
    console.log('session: ' + session);
    trackCard(id, { launched: true });
    return 0;
}

// Fresh continuation uses the same Prompt-ID, a different provider session, and append-only run history.
// Commands: handoff <id> seals a completed six-section handoff; resume --fresh <id> consumes that seal.
// wait <id> --continue-on-ceiling opts into at most one eligible continuation during that wait.
async function withLaneLock(f, action) {
    if (!existsSync(f.dir)) refuse('no lane ' + basename(f.dir));
    const lock = join(f.dir, 'continuation.lock');
    try { mkdirSync(lock); } catch (err) {
        if (err.code === 'EEXIST') refuse('lane transition is busy; retry after the other caller exits');
        throw err;
    }
    try { return await action(); } finally { rmdirSync(lock); }
}

const hash = value => createHash('sha256').update(value).digest('hex');
const HANDOFF_SECTIONS = ['Task', 'Scope', 'Decisions taken', 'Evidence', 'Current diff', 'Remaining checks', 'Read windows'];
// RC-60: at most this many fresh continuations per lane; the next ceiling exits blocked.
const MAX_CEILING_CONTINUATIONS = 3;
const CEILING_REASON = 'context-ceiling continuation';
// A `## Read windows` line (RC-60): `- <path> lines <a>-<b>[, <c>-<d>] blob <sha>`, or one `none: <reason>`.
const READ_WINDOW = /^-\s+(\S+)\s+lines\s+(\d+-\d+(?:\s*,\s*\d+-\d+)*)\s+blob\s+([0-9a-f]{40}|[0-9a-f]{64})\s*$/;

/** The section body of a handoff, or null. */
function handoffSection(text, name) {
    const part = new RegExp('^## ' + name + '\\s*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))', 'm').exec(text);
    return part ? part[1] : null;
}

/** The parsed `## Read windows` of a handoff: { none } or { windows: [{ path, ranges, blob }] }; refuses a malformed line with its reason. */
function readWindows(text) {
    const lines = (handoffSection(text, 'Read windows') || '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 1 && /^none:\s*\S/.test(lines[0])) return { none: lines[0] };
    const windows = [];
    for (const line of lines) {
        const m = READ_WINDOW.exec(line);
        if (!m) refuse('handoff Read windows line is not `- <path> lines <a>-<b> blob <git hash-object sha>` (or one `none: <reason>`): ' + line);
        const ranges = m[2].split(',').map((r) => r.trim().split('-').map(Number));
        if (ranges.some(([a, b]) => a < 1 || b < a)) refuse('handoff Read windows range is not 1 <= a <= b: ' + line);
        if (m[1].startsWith('/') || m[1].split('/').includes('..')) refuse('handoff Read windows path must be relative to the worktree: ' + line);
        windows.push({ path: m[1], ranges, blob: m[3] });
    }
    return { windows };
}

/** Refuses a Read window whose blob is not the file as it is now in the worktree. */
function checkWindowBlobs(tree, text) {
    const parsed = readWindows(text);
    for (const w of parsed.windows || []) {
        const file = join(tree, w.path);
        if (!existsSync(file) || !statSync(file).isFile()) refuse('handoff Read windows names a file that does not exist: ' + w.path);
        const blob = git(tree, ['hash-object', '--', w.path]).out.trim();
        if (blob !== w.blob) refuse('handoff Read windows blob is stale for ' + w.path + ': handoff ' + w.blob + ', file ' + blob + '; rerun git hash-object');
    }
}

/** The session handoff-state.json was sealed for, or null. */
function sealedSession(f) {
    try { return JSON.parse(readFileSync(join(f.dir, 'handoff-state.json'), 'utf8')).session || null; } catch { return null; }
}

/** The fresh continuations a lane has run, counted on runs.jsonl. */
function ceilingContinuations(f) {
    const runs = readRuns(f);
    if (!runs) return 0;
    return runs.lines.filter((line) => { try { return JSON.parse(line).reason === CEILING_REASON; } catch { return false; } }).length;
}

/** ceiling-blocked.json when it belongs to the latest run of the current session, else null (RC-60). */
function ceilingBlocked(f) {
    try {
        const b = JSON.parse(readFileSync(join(f.dir, 'ceiling-blocked.json'), 'utf8'));
        return b.schema === 1 && b.session === readTrim(f.session) && b.logFrom === latestRunFrom(f).log ? b : null;
    } catch { return null; }
}

function handoffBody(f) {
    const path = join(f.dir, 'handoff.md');
    const text = readTrim(path);
    if (!text || text.length > 32768 || /\bMECHANICAL-INCOMPLETE\b/.test(text)) refuse('handoff is missing, incomplete or above 32 KiB');
    for (const name of HANDOFF_SECTIONS) {
        const part = handoffSection(text, name);
        if (part === null || !part.trim()) {
            refuse('handoff needs a nonempty section: ' + name + (name === 'Read windows' ? ' (RC-60: one line per file the next session needs, `- <path> lines <a>-<b> blob <git hash-object sha>`, or `none: <reason>`)' : ''));
        }
    }
    readWindows(text);
    if (!existsSync(join(f.dir, 'handoff.diff'))) refuse('handoff.diff is missing');
    return text;
}

function workState(tree) {
    const head = git(tree, ['rev-parse', 'HEAD']).out.trim();
    const h = createHash('sha256');
    const add = value => { const b = Buffer.from(value); h.update(String(b.length) + ':'); h.update(b); };
    add(head);
    add(git(tree, ['status', '--porcelain=v1', '-z', '--untracked-files=all']).out);
    add(git(tree, ['diff', '--binary', 'HEAD']).out);
    add(git(tree, ['diff', '--cached', '--binary']).out);
    for (const path of git(tree, ['ls-files', '--others', '--exclude-standard', '-z']).out.split('\0').filter(Boolean)) {
        const file = join(tree, path);
        const st = lstatSync(file);
        if (!st.isFile() && !st.isSymbolicLink()) refuse('cannot fingerprint untracked path: ' + path);
        add(path); add(st.isSymbolicLink() ? readlinkSync(file) : readFileSync(file));
    }
    return { head, fingerprint: h.digest('hex') };
}

function stoppedAtCeiling(f, session) {
    const state = laneState(f, DEFAULT_LIMIT_MINUTES);
    if (!state.exited || state.minutes >= DEFAULT_LIMIT_MINUTES || isRunning(f) || readTrim(f.exit) !== '0' || !/^Outcome:\s*hard-stop\b/.test(state.outcome || '')) return false;
    let evidence;
    try { evidence = JSON.parse(readFileSync(join(f.dir, 'ceiling-stop.json'), 'utf8')); } catch { return false; }
    const from = latestRunFrom(f).log;
    return evidence.schema === 1 && evidence.session === session && evidence.logFrom === from &&
        Number.isFinite(evidence.context) && evidence.context >= thresholds(process.env).soft &&
        Number.isFinite(Date.parse(evidence.at)) && Date.parse(evidence.at) >= Number(readTrim(f.started));
}

/**
 * The six conditions of an automatic seal (RC-60, named since P-2026-12-15-1630): session, head,
 * base, fresh, untracked, diff. Each failure carries its name and the values compared. Untracked
 * files that git does not ignore, regular and inside the worktree, are the lane's new files: they
 * pass and are returned for the record; a symlink or a path leaving the tree, or an ignored file the
 * Read windows name (the handoff diff cannot carry it), fails `untracked` by name.
 */
function automaticHandoffChecks(f, tree, text, session, state) {
    const field = (name) => (new RegExp('^' + name + ': ([^\\n]+)$', 'm').exec(text) || [])[1];
    const base = field('Base') || state.head;
    const evidence = JSON.parse(readFileSync(join(f.dir, 'ceiling-stop.json'), 'utf8'));
    const failed = [];
    const fail = (name, detail) => failed.push({ name, detail });
    if (field('Session') !== session) fail('session', 'handoff Session ' + (field('Session') || 'missing') + ', current session ' + session);
    if (field('Head') !== state.head) fail('head', 'handoff Head ' + (field('Head') || 'missing') + ', worktree HEAD ' + state.head);
    if (!/^[a-f0-9]{40,64}$/.test(base)) fail('base', 'handoff Base ' + base + ' is not a full commit sha');
    const written = statSync(join(f.dir, 'handoff.md')).mtimeMs;
    if (written < Date.parse(evidence.at)) fail('fresh', 'handoff.md written ' + new Date(written).toISOString() + ', before the ceiling stop at ' + evidence.at);
    const root = realpathSync(tree);
    const newFiles = [];
    const others = [];
    for (const path of git(tree, ['ls-files', '--others', '--exclude-standard', '-z']).out.split('\0').filter(Boolean)) {
        const file = join(tree, path);
        const st = lstatSync(file);
        let real = null;
        try { real = realpathSync(file); } catch { /* a dangling link */ }
        const inside = real !== null && (real === root || real.startsWith(root + '/'));
        if (st.isFile() && inside) newFiles.push(path);
        else others.push(path + (st.isSymbolicLink() ? ' (symlink to ' + (real || readlinkSync(file)) + (inside ? ')' : ', outside the tree)') : ' (not a regular file)'));
    }
    for (const w of readWindows(text).windows || []) {
        if (git(tree, ['check-ignore', '-q', '--', w.path], [0, 1]).status === 0) others.push(w.path + ' (ignored, named by the Read windows)');
    }
    if (others.length) fail('untracked', others.slice(0, 10).join(', '));
    // With no valid Base the diff is not compared: `base` has already failed, by its own name.
    if (/^[a-f0-9]{40,64}$/.test(base)) {
        const want = git(tree, ['diff', '--binary', base], [0, 128]);
        const have = readFileSync(join(f.dir, 'handoff.diff'), 'utf8');
        if (want.status !== 0) fail('diff', 'git diff --binary ' + base + ' failed: Base is not a commit of the worktree');
        else if (have !== want.out) fail('diff', 'handoff.diff ' + hash(have).slice(0, 12) + ' (' + have.length + ' bytes), git diff --binary ' + base.slice(0, 12) + ' ' + hash(want.out).slice(0, 12) + ' (' + want.out.length + ' bytes)');
    }
    return { failed, newFiles };
}

/**
 * The lane's new files at an automatic seal: path and blob in handoff-new.json, their content as a
 * binary diff against nothing in handoff-new.diff, beside handoff.diff; never staged or committed.
 * Both go when there is none, so a later seal never carries an earlier one's record.
 */
function recordNewFiles(f, tree, paths) {
    const json = join(f.dir, 'handoff-new.json');
    const diff = join(f.dir, 'handoff-new.diff');
    if (!paths.length) {
        rmSync(json, { force: true });
        rmSync(diff, { force: true });
        return null;
    }
    const files = paths.map((path) => ({ path, blob: git(tree, ['hash-object', '--', path]).out.trim() }));
    const text = paths.map((path) => git(tree, ['diff', '--no-index', '--binary', '--', '/dev/null', path], [0, 1]).out).join('');
    writeFileSync(diff, text);
    writeFileSync(json, JSON.stringify({ schema: 1, files }, null, 1) + '\n');
    return { files, diff: hash(text) };
}

async function sealHandoff(idArg, automatic = false) {
    const id = checkId(idArg);
    const f = laneFiles(id);
    const seal = () => {
        const session = readTrim(f.session);
        if (!stoppedAtCeiling(f, session)) refuse('handoff requires an exited context-ceiling hard stop for the current session');
        const tree = readTrim(f.worktree);
        const state = workState(tree);
        const prompt = findLanePrompt(f, id);
        if (!prompt) refuse('original prompt is missing');
        if (!existsSync(join(f.dir, 'handoff.md'))) {
            const sections = HANDOFF_SECTIONS.map(name => '## ' + name + '\n\n' + (name === 'Task' ? 'Original prompt: ' + prompt : name === 'Current diff' ? 'See handoff.diff; HEAD ' + state.head : name === 'Read windows' ? 'none: not recorded (mechanical handoff); replace with the windows the next session needs' : 'Unknown: complete from verified evidence.'));
            writeFileSync(join(f.dir, 'handoff.md'), '# MECHANICAL-INCOMPLETE\n\n' + sections.join('\n\n') + '\n');
            writeFileSync(join(f.dir, 'handoff.diff'), git(tree, ['diff', '--binary', 'HEAD']).out);
            refuse('mechanical handoff saved; complete its unknown sections, remove MECHANICAL-INCOMPLETE and run handoff again');
        }
        const text = handoffBody(f);
        checkWindowBlobs(tree, text);
        let newFiles = null;
        if (automatic) {
            const checked = automaticHandoffChecks(f, tree, text, session, state);
            if (checked.failed.length) {
                const err = new Refusal('automatic handoff refused, failed: ' + checked.failed.map((c) => c.name + ' (' + c.detail + ')').join('; ') + '; inspect and seal manually');
                err.checks = checked.failed;
                throw err;
            }
            newFiles = recordNewFiles(f, tree, checked.newFiles);
        }
        const seal = { schema: 1, session, logFrom: latestRunFrom(f).log, worktree: realpathSync(tree), ...state, ...(newFiles ? { newFiles } : {}),
            handoff: hash(text), diff: hash(readFileSync(join(f.dir, 'handoff.diff'))), prompt: hash(readFileSync(prompt)),
            authorization: hash(readTrim(f.goahead) + '\n' + readTrim(f.auto)), at: new Date().toISOString() };
        const path = join(f.dir, 'handoff-state.json');
        writeFileSync(path + '.tmp', JSON.stringify(seal) + '\n');
        renameSync(path + '.tmp', path);
        console.log('handoff sealed for ' + session + ': ' + path);
        return 0;
    };
    // The automatic caller already holds the transition lock through launch.
    return automatic ? seal() : withLaneLock(f, seal);
}

async function freshResume(idArg, expected = null, trigger = 'wait', waitSeconds = 0) {
    const id = checkId(idArg);
    const f = laneFiles(id);
    return withLaneLock(f, async () => {
        if (isRunning(f)) refuse(id + ' is still running');
        const session = readTrim(f.session);
        if (!session || (expected !== null && session !== expected)) refuse('session changed since this wait began');
        const pendingPath = join(f.dir, 'fresh-pending.json');
        const pending = existsSync(pendingPath) ? JSON.parse(readFileSync(pendingPath, 'utf8')) : null;
        if (expected !== null && pending) refuse('automatic continuation will not retry a failed fresh launch');
        if (!pending && ceilingContinuations(f) >= MAX_CEILING_CONTINUATIONS) refuse('the lane already ran ' + MAX_CEILING_CONTINUATIONS + ' fresh continuations, the most RC-60 allows; this ceiling is blocked');
        if (!pending && !stoppedAtCeiling(f, session)) refuse('fresh continuation requires a context-ceiling hard stop, not a question or approval stop');
        if (pending && pending.previousSession !== session) refuse('pending fresh launch belongs to another session');
        const tree = readTrim(f.worktree);
        // A chained continuation (RC-60) finds the seal of the previous session: the automatic path seals again.
        if (expected !== null && !pending && sealedSession(f) !== session) await sealHandoff(id, true);
        const body = handoffBody(f);
        if (expected !== null && !/^Continuation: context-ceiling\s*$/m.test(body)) refuse('automatic continuation requires an explicit context-ceiling handoff, not an approval stop');
        if (expected !== null && /^Unknown: complete from verified evidence\.$/m.test(body)) refuse('mechanical handoff still has unknown sections; automatic continuation refused');
        let seal;
        try { seal = JSON.parse(readFileSync(join(f.dir, 'handoff-state.json'), 'utf8')); } catch { refuse('run handoff ' + id + ' to validate and seal the handoff first'); }
        const state = workState(tree);
        const prompt = findLanePrompt(f, id);
        if (!prompt || seal.schema !== 1 || seal.session !== session || seal.worktree !== realpathSync(tree) ||
            seal.logFrom !== (pending ? pending.sourceLogFrom : latestRunFrom(f).log) || seal.fingerprint !== state.fingerprint || seal.head !== state.head ||
            seal.handoff !== hash(body) || seal.diff !== hash(readFileSync(join(f.dir, 'handoff.diff'))) || seal.prompt !== hash(readFileSync(prompt)) ||
            seal.authorization !== hash(readTrim(f.goahead) + '\n' + readTrim(f.auto))) refuse('handoff seal is stale or belongs to another session/worktree; inspect and seal again');
        const prior = completeRun(f);
        const source = pending || prior;
        const tier = readTrim(f.tier).split(' ')[0];
        const model = source?.effectiveModel;
        const effort = source?.effort;
        if (!TIERS.includes(tier) || !model || !EFFORTS.includes(effort)) refuse('fresh continuation needs the recorded effective model, tier and effort');
        const claude = findClaude();
        const auto = readAuto(f);
        const goahead = !auto && existsSync(f.goahead) ? readTrim(f.goahead) : null;
        const link = laneObjective(lanesRoot(), id);
        const from = existsSync(f.log) ? statSync(f.log).size : 0;
        const errFrom = existsSync(f.err) ? statSync(f.err).size : 0;
        const input = writeMessage(f, '[' + id + '] Continue only the same task after its context ceiling.\n\n' +
            readFileSync(prompt, 'utf8') + '\n\n## Verified handoff\n\n' + body + '\n\nFull diff: ' + join(f.dir, 'handoff.diff') + '\n\n' +
            'Read windows (RC-60): read the windows the handoff lists with Read offset and limit, not the whole files. ' +
            'A file whose `git hash-object` differs from the listed blob has changed since the handoff: read it whole.\n' +
            (seal.newFiles ? '\nNew files of the lane, untracked and not committed (in the worktree; content in ' + join(f.dir, 'handoff-new.diff') + '): ' +
                seal.newFiles.files.map((x) => x.path + ' blob ' + x.blob).join(', ') + '.\n' : ''));
        // RC-62: a continuation in the trunk tree takes the RC-56 lock, as start and resume do.
        await claimSessionTree(id, tree, laneChat(id), 'lane-run resume --fresh', waitSeconds);
        // The pending record prevents a failed new launch from silently resuming the old exhausted session.
        writeFileSync(pendingPath, JSON.stringify({ previousSession: session, sourceLogFrom: seal.logFrom, effectiveModel: model, effort, tier }) + '\n');
        if (existsSync(f.exit)) unlinkSync(f.exit);
        // RC-65: resolved before this invocation's appendRun, which precedes the launch here.
        const compact = laneCompact(f, 'inherit');
        appendRun(f, { at: ledgerTime(clock()), kind: 'fresh', session: null, previousSession: session, tier,
            requestedModel: model, effort, reason: CEILING_REASON, trigger: expected === null ? 'manual' : trigger, objective: link?.objective || null, logFrom: from, errFrom }, compact);
        launch(f, claude, tree, input, ['-p', ...claudeFlags(compact), ...(auto ? AUTO_FLAGS : []), '--model', model, '--effort', effort], goahead, auto);
        const end = Date.now() + START_WAIT_MS;
        while (Date.now() < end) {
            const next = events(f.log, from).find(e => e.type === 'system' && e.subtype === 'init' && typeof e.session_id === 'string')?.session_id;
            if (next) {
                if (next === session) refuse('provider reused the old session ID; pending launch retained for inspection');
                writeFileSync(f.session + '.tmp', next + '\n');
                renameSync(f.session + '.tmp', f.session);
                unlinkSync(pendingPath);
                console.log('fresh session: ' + next + ' (previous ' + session + ')');
                trackCard(id, { launched: true });
                return 0;
            }
            if (existsSync(f.exit)) {
                console.error('fresh launch exited before reporting a session; old pointer and pending record retained');
                return 1;
            }
            await sleep(POLL_MS);
        }
        console.error('fresh launch did not report a session in time; inspect the pending launch before retrying');
        return 1;
    });
}

// Above this many characters a committed Phase 1 report is named, not inlined, in the Phase 2 input.
const REPORT_INLINE_MAX = 60000;
const PHASE_TWO_REASON = 'phase 2 fresh after the Phase 1 hard stop (RC-52, RC-60)';

/**
 * The Phase 1 reports of a lane whose latest run exited 0 on `Outcome: hard-stop` (RC-60): the
 * docs/discovery reports that run wrote (its part of the log) and that are committed, tracked and
 * clean at HEAD. Paths relative to the worktree; empty when the stop is anything else.
 */
function phaseOneReports(f, tree) {
    const state = laneState(f, DEFAULT_LIMIT_MINUTES);
    if (!state.exited || readTrim(f.exit) !== '0' || !/^Outcome:\s*hard-stop\b/.test(state.outcome || '')) return [];
    const out = new Set();
    for (const e of events(f.log, latestRunFrom(f).log)) {
        if (!e || e.type !== 'assistant' || !e.message || !Array.isArray(e.message.content)) continue;
        for (const b of e.message.content) {
            const p = b && b.type === 'tool_use' && (b.name === 'Write' || b.name === 'Edit') && b.input ? b.input.file_path : null;
            if (typeof p === 'string' && REPORT_FILE.test(p)) out.add(relative(tree, p.startsWith('/') ? p : join(tree, p)));
        }
    }
    return [...out].filter((rel) => !rel.startsWith('..') &&
        git(tree, ['ls-files', '--error-unmatch', '--', rel], [0, 1]).status === 0 &&
        git(tree, ['diff', '--quiet', 'HEAD', '--', rel], [0, 1]).status === 0);
}

/** Phase 2 as a new session: the prompt, the committed Phase 1 report and the Phase 2 message; the Phase 1 session is not resumed. */
async function phaseTwoFresh(f, id, o) {
    const prior = completeRun(f);
    const model = prior?.effectiveModel;
    if (!model) refuse('Phase 2 starts fresh (RC-52, RC-60) and needs the effective model of the Phase 1 run; runs.jsonl records none');
    const prompt = findLanePrompt(f, id);
    if (!prompt) refuse('original prompt is missing');
    const reports = o.reports.map((rel) => {
        const text = git(o.worktree, ['show', 'HEAD:' + rel]).out;
        return '### ' + rel + '\n\n' + (text.length > REPORT_INLINE_MAX ? '(' + text.length + ' characters, above ' + REPORT_INLINE_MAX + ': read it from the tree at HEAD)\n' : text);
    });
    const input = writeMessage(f, '[' + id + '] Phase 2 in a fresh session (RC-52, RC-60): the Phase 1 session stopped at its hard stop and is not resumed. ' +
        'Its committed report is the discovery: do not redo it, read only what the Phase 2 work needs.\n\n' +
        readFileSync(prompt, 'utf8') + '\n\n## Phase 1 report (committed)\n\n' + reports.join('\n\n') + '\n\n## Phase 2 message\n\n' + readFileSync(o.message, 'utf8'));
    const from = existsSync(f.log) ? statSync(f.log).size : 0;
    const errFrom = existsSync(f.err) ? statSync(f.err).size : 0;
    launch(f, o.claude, o.worktree, input, ['-p', ...claudeFlags(o.compact), ...(o.autoRun ? AUTO_FLAGS : []), '--model', model, '--effort', o.effort], o.goAhead || null, o.autoRun);
    appendRun(f, {
        at: ledgerTime(clock()), kind: 'fresh', session: null, previousSession: o.session, tier: TIERS.includes(o.tierName) ? o.tierName : null,
        requestedModel: model, effort: o.effort, reason: PHASE_TWO_REASON + '; effort: ' + o.effortWhy, logFrom: from, errFrom,
    }, o.compact);
    console.log('phase 2: fresh session from ' + o.reports.join(', ') + ' (previous ' + o.session + ')');
    const end = Date.now() + START_WAIT_MS;
    while (Date.now() < end) {
        const next = events(f.log, from).find((e) => e.type === 'system' && e.subtype === 'init' && typeof e.session_id === 'string')?.session_id;
        if (next) {
            if (next === o.session) refuse('provider reused the Phase 1 session ID');
            writeFileSync(f.session + '.tmp', next + '\n');
            renameSync(f.session + '.tmp', f.session);
            console.log('session: ' + next);
            console.log('log: ' + f.log);
            trackCard(id, { launched: true });
            return 0;
        }
        if (existsSync(f.exit)) {
            console.error('phase 2 launch exited before reporting a session; session.txt still names the Phase 1 session');
            return 1;
        }
        await sleep(POLL_MS);
    }
    console.error('phase 2 launch did not report a session in time; session.txt still names the Phase 1 session');
    return 1;
}

/**
 * `after-exit <id>`, run by the launch wrapper once the provider has exited and the lane folder holds a
 * ceiling record (RC-60). A run that did not stop at its ceiling: nothing. The fourth ceiling: writes
 * ceiling-blocked.json, which status reads as `Outcome: blocked`. Otherwise the automatic fresh
 * continuation of freshResume; a refusal is kept in continuation-refused.json and the lane stays at its
 * hard stop for the chat.
 */
async function afterExit(idArg) {
    const id = checkId(idArg);
    const f = laneFiles(id);
    // RC-62: the RC-56 lock a session run held in the trunk tree goes with its exit; then the push a GO planned.
    releaseLaneTree(id);
    goPushAfterExit(id, f);
    const session = readTrim(f.session);
    if (!session || !stoppedAtCeiling(f, session)) return 0;
    const at = new Date().toISOString();
    const n = ceilingContinuations(f);
    if (n >= MAX_CEILING_CONTINUATIONS) {
        writeFileSync(join(f.dir, 'ceiling-blocked.json'), JSON.stringify({ schema: 1, session, logFrom: latestRunFrom(f).log, continuations: n, at }) + '\n');
        console.log(at + ' ' + id + ': ceiling ' + (n + 1) + ' after ' + n + ' fresh continuations: blocked (RC-60)');
        trackCard(id);
        return 0;
    }
    try {
        return await freshResume(id, session, 'after-exit');
    } catch (err) {
        if (!(err instanceof Refusal)) throw err;
        writeFileSync(join(f.dir, 'continuation-refused.json'), JSON.stringify({ schema: 1, session, logFrom: latestRunFrom(f).log, reason: err.message, ...(err.checks ? { checks: err.checks } : {}), at }) + '\n');
        console.log(at + ' ' + id + ': automatic continuation refused: ' + err.message);
        return 2;
    }
}

/** The last line of the assistant text that starts with `Outcome:`, parsed or not; from a byte offset of the log on. */
function lastOutcome(path, from = 0) {
    let last = null;
    for (const e of events(path, from)) {
        if (!e || e.type !== 'assistant' || !e.message || !Array.isArray(e.message.content)) continue;
        for (const block of e.message.content) {
            if (!block || block.type !== 'text' || typeof block.text !== 'string') continue;
            for (const line of block.text.split('\n')) {
                if (line.trim().startsWith('Outcome:')) last = line.trim();
            }
        }
    }
    return last;
}

/**
 * Where the latest run starts in log.jsonl and stderr.log: the offsets of the
 * last runs.jsonl line, else the whole files (a lane without the ledger, or a
 * run recorded before errFrom). A resume appends to both files (issue #181).
 */
function latestRunFrom(f) {
    let last = null;
    try {
        const runs = readRuns(f);
        last = runs ? runs.last : null;
    } catch {
        last = null;
    }
    return {
        log: last && Number.isInteger(last.logFrom) ? last.logFrom : 0,
        err: last && Number.isInteger(last.errFrom) ? last.errFrom : 0,
    };
}

/**
 * How an exited run with no `Outcome:` line ended (issue #181): `limit` when its
 * last result event, or its part of stderr.log, carries the usage-limit message,
 * whatever the exit code; `died` on any other non-zero exit; null otherwise.
 */
function runFate(f, from) {
    if (!existsSync(f.exit)) return null;
    const results = events(f.log, from.log).filter((e) => e && e.type === 'result');
    const last = results.length ? results[results.length - 1] : null;
    if (last && typeof last.result === 'string' && USAGE_LIMIT.test(last.result)) return 'limit';
    const err = existsSync(f.err) ? readFileSync(f.err).subarray(from.err).toString('utf8') : '';
    if (err.split('\n').slice(-20).some((line) => USAGE_LIMIT.test(line))) return 'limit';
    const code = readTrim(f.exit);
    return code !== '' && code !== '0' ? 'died' : null;
}

function limitOption(rest) {
    const at = rest.indexOf('--limit');
    if (at === -1) return DEFAULT_LIMIT_MINUTES;
    const limit = Number(rest[at + 1]);
    if (!Number.isFinite(limit) || limit < 0) refuse('--limit takes a number of minutes');
    return limit;
}

/**
 * The outcome and fate of an exited lane, through state-cache.json in its folder
 * (P-2026-10-22-1140): an exited lane's log never changes, so status --all need
 * not parse it again on every call. The key is what a resume changes: the exit.txt
 * mtime, the sizes of log.jsonl and stderr.log, the offsets of the latest run. A
 * cache that does not parse, or whose key differs, is a miss: computed as before
 * and written back atomically; a write that fails is ignored.
 */
function exitedOutcome(f, from) {
    const cache = join(f.dir, 'state-cache.json');
    const size = (path) => (existsSync(path) ? statSync(path).size : -1);
    const key = { exitMtimeMs: statSync(f.exit).mtimeMs, logSize: size(f.log), errSize: size(f.err), logFrom: from.log, errFrom: from.err };
    try {
        const c = JSON.parse(readFileSync(cache, 'utf8'));
        if (c && c.key && Object.keys(key).every((k) => c.key[k] === key[k]) && (c.outcome === null || typeof c.outcome === 'string') && (c.fate === null || typeof c.fate === 'string')) {
            return { outcome: c.outcome, fate: c.fate };
        }
    } catch {
        // absent or corrupt: a miss
    }
    const outcome = lastOutcome(f.log, from.log);
    const fate = outcome === null ? runFate(f, from) : null;
    try {
        const tmp = cache + '.tmp';
        writeFileSync(tmp, JSON.stringify({ key, outcome, fate }) + '\n');
        renameSync(tmp, cache);
    } catch {
        // a read-only folder: the next call computes again
    }
    return { outcome, fate };
}

function laneState(f, limit) {
    const exited = existsSync(f.exit);
    const running = !exited && isAlive(Number(readTrim(f.pid)));
    const started = Number(readTrim(f.started));
    const stopped = exited ? statSync(f.exit).mtimeMs : Date.now();
    const elapsedMs = Number.isFinite(started) && started > 0 ? stopped - started : 0;
    let state = running ? 'running' : 'exited';
    if (running && elapsedMs > limit * 60000) state = 'blocked';
    // An Outcome line is the result of a turn: while a turn runs, the last one belongs to an earlier turn.
    // It belongs to the latest run only: a resume that dies writes none and inherits none (issue #181).
    const from = latestRunFrom(f);
    // An exited lane reads them through the cache; a lane that died without exit.txt has no key and reads the log.
    const cached = exited ? exitedOutcome(f, from) : null;
    let outcome = running ? null : cached ? cached.outcome : lastOutcome(f.log, from.log);
    // RC-60: the fourth ceiling of a lane, recorded by after-exit, reads as blocked.
    if (!running && ceilingBlocked(f)) outcome = 'Outcome: blocked (context ceiling after ' + MAX_CEILING_CONTINUATIONS + ' fresh continuations, RC-60)';
    // limit or died: an exited latest run with no Outcome line (issue #181).
    const fate = cached ? cached.fate : outcome === null && !running ? runFate(f, from) : null;
    // resolved (P-2026-10-05-1720): a lane that exited blocked and was resolved afterwards, resolved.txt in its folder.
    const closed = outcome === null ? null : OUTCOME.exec(outcome);
    const resolved = closed && closed[1] === 'blocked' && existsSync(f.resolved) ? readTrim(f.resolved) : null;
    return { state, exited, outcome, fate, resolved, minutes: Math.floor(elapsedMs / 60000) };
}

function status(idArg, rest) {
    if (idArg === '--all') return statusAll(rest);
    if (typeof idArg === 'string' && CHAIN_ID.test(idArg)) return chainStatus(idArg);
    const id = checkId(idArg);
    const limit = limitOption(rest);
    const f = laneFiles(id);
    if (!existsSync(f.dir)) refuse('no lane ' + id + ' in ' + lanesRoot());

    const s = laneState(f, limit);
    console.log('lane: ' + id);
    console.log('state: ' + s.state);
    console.log('exit: ' + (s.exited ? readTrim(f.exit) : '-'));
    if (s.resolved !== null) {
        console.log('outcome: resolved');
        console.log('recorded: ' + s.outcome);
        console.log('resolved: ' + s.resolved);
    } else {
        console.log('outcome: ' + (s.outcome === null ? s.fate || 'none' : OUTCOME.test(s.outcome) ? s.outcome : 'unparsed: ' + s.outcome));
    }
    console.log('elapsed: ' + s.minutes + ' min, limit ' + limit + ' min');
    console.log('session: ' + (readTrim(f.session) || '-'));
    console.log('engine: ' + (readTrim(f.engine) || '-'));
    for (const line of runLines(f)) console.log(line);
    console.log('log: ' + f.log);
    trackCard(id, { limit });
    if (s.state !== 'exited') return 0;
    const tree = readTrim(f.worktree);
    for (const path of laneReports(f, id)) {
        const w = briefWarning(path);
        if (w) console.log('warning: ' + (tree ? relative(tree, path) : path) + ': ' + w + ' (P16)');
    }
    // A lane closed on done or hard-stop whose prompt was never flipped (P-2026-10-02-1718, P-2026-10-03-0050).
    const closed = s.outcome === null ? null : OUTCOME.exec(s.outcome);
    const promptFile = closed && (closed[1] === 'done' || closed[1] === 'hard-stop') && tree ? findLanePrompt(f, id) : null;
    if (promptFile && headerStatus(readFileSync(promptFile, 'utf8')) === 'da eseguire') {
        console.log('warning: ' + relative(tree, promptFile) + ': `Status: da eseguire` after `Outcome: ' + closed[1] + '`; the closure commit owes the flip (P16, RC-17)');
    }
    return 0;
}

/** The runs.jsonl lines of status, its last line completed first (AM-7): `runs: none` for a lane without the file. Never refuses. */
function runLines(f) {
    let run;
    try {
        run = completeRun(f);
    } catch (err) {
        return ['runs: unreadable (' + (err && err.message ? err.message : String(err)) + ')'];
    }
    const runs = readRuns(f);
    if (!runs || !runs.lines.length) return ['runs: none'];
    if (!run) return ['runs: ' + runs.lines.length + ', the last line does not parse'];
    return [
        'runs: ' + runs.lines.length + ', last ' + run.kind + ' at ' + run.at,
        'effort: ' + (run.effort || '-'),
        'model: requested ' + (run.requestedModel || '-') + ', effective ' + (run.effectiveModel || '-'),
    ];
}

// The brief of a discovery report (P16, rule 5 of P-2026-09-27-2330): it opens the report, at most 40 lines.
const BRIEF_MAX = 40;
const BRIEF = /^## 0\. Answer in brief\s*$/;
const REPORT_FILE = /(^|\/)docs\/discovery\/discovery_[^/]+\.md$/;

/**
 * The discovery reports a lane wrote: the Write and Edit calls of its log (the
 * prompt text also names the reports it reads, so it is not the source); else
 * the files under docs/discovery/ that commits carrying its Prompt-ID add.
 */
function laneReports(f, id) {
    const tree = readTrim(f.worktree);
    const written = [];
    for (const e of events(f.log)) {
        if (!e || e.type !== 'assistant' || !e.message || !Array.isArray(e.message.content)) continue;
        for (const b of e.message.content) {
            const p = b && b.type === 'tool_use' && (b.name === 'Write' || b.name === 'Edit') && b.input ? b.input.file_path : null;
            if (typeof p === 'string' && REPORT_FILE.test(p)) written.push(p.startsWith('/') ? p : join(tree, p));
        }
    }
    if (written.length || !tree || !existsSync(tree)) return [...new Set(written)];
    const r = spawnSync('git', ['log', '--format=', '--name-only', '--diff-filter=A', '--fixed-strings', '--grep=' + id, '--', 'docs/discovery/'], { cwd: tree, encoding: 'utf8' });
    if (r.status !== 0) return [];
    return [...new Set(nonEmpty(r.stdout).filter((p) => REPORT_FILE.test(p)).map((p) => join(tree, p)))];
}

/** What is wrong with a report's brief, or null: absent, not the first section, or above BRIEF_MAX lines (trailing blank lines dropped). */
function briefWarning(path) {
    if (!existsSync(path)) return null;
    const lines = readFileSync(path, 'utf8').split('\n');
    const at = lines.findIndex((l) => BRIEF.test(l));
    if (at === -1) return 'no "## 0. Answer in brief"';
    if (lines.findIndex((l) => l.startsWith('## ')) !== at) return '"## 0. Answer in brief" is not the first section';
    const end = lines.findIndex((l, i) => i > at && l.startsWith('## '));
    const body = lines.slice(at + 1, end === -1 ? lines.length : end);
    while (body.length && body[body.length - 1].trim() === '') body.pop();
    return body.length > BRIEF_MAX ? 'the brief runs ' + body.length + ' lines, above ' + BRIEF_MAX : null;
}

/** Every lane folder of ~/.jjodel-lanes in one table, newest Prompt-ID first; other folders and files are not lanes. */
function statusAll(rest) {
    const limit = limitOption(rest);
    const root = lanesRoot();
    const chains = existsSync(root) ? readdirSync(root).filter((n) => CHAIN_ID.test(n) && existsSync(chainFiles(n).json)).map((n) => readChain(n)) : [];
    // A chain is one row with its position; its lanes are not listed on their own.
    const chained = new Set(chains.flatMap((c) => c.lanes.map((l) => l.id)));
    const ids = existsSync(root) ? readdirSync(root).filter((n) => PROMPT_ID.test(n) && !chained.has(n) && statSync(join(root, n)).isDirectory()) : [];
    const rows = [['id', 'state', 'outcome', 'elapsed']];
    for (const id of ids.sort().reverse()) {
        // The one-time write-back of the last runs.jsonl line (AM-7); a failure never stops the listing.
        try {
            completeRun(laneFiles(id));
        } catch {
            // runLines reports it in status <id>
        }
        const s = laneState(laneFiles(id), limit);
        const m = s.outcome === null ? null : OUTCOME.exec(s.outcome);
        rows.push([id, s.state, s.outcome === null ? s.fate || 'none' : s.resolved !== null ? 'resolved' : m ? m[1] : 'unparsed', s.minutes + ' min']);
    }
    for (const c of chains.sort((a, b) => (a.id < b.id ? 1 : -1))) {
        rows.push([c.id, chainState(c), chainPosition(c), Math.floor((Date.now() - c.created) / 60000) + ' min']);
    }
    const widths = rows[0].map((_, c) => Math.max(...rows.map((r) => r[c].length)));
    for (const r of rows) console.log(r.map((x, c) => (c === r.length - 1 ? x : x.padEnd(widths[c]))).join('  '));
    for (const line of treeLockLines()) console.log(line);
    return 0;
}

// ── resolve ──────────────────────────────────────────────────────────────────

/**
 * resolved.txt for a lane that exited blocked: one line, date, who, why; refused on any other lane and on a second resolve.
 * Then the card is projected again (RC-44), after the file is written: tracking fails open (RC-15) and never undoes it.
 */
function resolve_(idArg, rest) {
    const id = checkId(idArg);
    const why = (option(rest, '--why') || '').replace(/\s+/g, ' ').trim();
    if (!why) refuse('usage: lane-run resolve <Prompt-ID> --why "<text>" [--by <name>]');
    const by = (option(rest, '--by') || process.env.USER || process.env.LOGNAME || 'unknown').replace(/\s+/g, ' ').trim();
    const f = laneFiles(id);
    if (!existsSync(f.dir)) refuse('no lane ' + id + ' in ' + lanesRoot());
    if (existsSync(f.resolved)) refuse(id + ' is already resolved: ' + readTrim(f.resolved));
    const s = laneState(f, DEFAULT_LIMIT_MINUTES);
    if (s.state !== 'exited') refuse(id + ' is ' + s.state + ', not exited: only a lane that exited blocked can be resolved');
    const m = s.outcome === null ? null : OUTCOME.exec(s.outcome);
    if (!m || m[1] !== 'blocked') refuse(id + ' is not blocked (outcome: ' + (s.outcome === null ? s.fate || 'none' : s.outcome) + '): only a lane that exited blocked can be resolved');
    const d = clock();
    const { date } = stamp(d);
    const line = date + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' · ' + by + ' · ' + why;
    writeFileSync(f.resolved, line + '\n');
    console.log('resolved: ' + id + ': ' + line);
    // RC-62: a direct merge whose one red gate was vitest pushes as the green path does.
    if (existsSync(join(f.dir, 'direct.json'))) resolvePush(id, f);
    trackCard(id);
    return 0;
}

// ── wait ─────────────────────────────────────────────────────────────────────

/** The wrapper is handing an exited lane to after-exit (RC-60); a marker older than a fresh launch's wait is stale. */
function afterExitPending(f) {
    const marker = join(f.dir, 'after-exit.pending');
    try { return Date.now() - statSync(marker).mtimeMs < START_WAIT_MS + 60000; } catch { return false; }
}

async function waitLanes(rest) {
    const any = option(rest, '--any');
    const ids = any !== null ? any.split(',').map((x) => x.trim()).filter((x) => x !== '') : [rest[0]];
    if (ids.length === 0 || (any === null && (!rest[0] || rest[0].startsWith('--')))) {
        refuse('usage: lane-run wait <Prompt-ID> | --any <id,id,...> [--max <seconds>]');
    }
    // An unknown lane never runs: status, below, refuses it at the first poll. A chain waits until it stops.
    ids.forEach((id) => (CHAIN_ID.test(id) ? readChain(id) : checkId(id)));
    const continueOnCeiling = rest.includes('--continue-on-ceiling');
    if (continueOnCeiling && (any !== null || ids.length !== 1 || CHAIN_ID.test(ids[0]))) refuse('--continue-on-ceiling takes one lane, not --any or a chain');
    const originalSession = continueOnCeiling ? readTrim(laneFiles(ids[0]).session) : null;
    let continued = false;
    const live = (id) => (CHAIN_ID.test(id) ? chainRunning(readChain(id)) : isRunning(laneFiles(id)) || afterExitPending(laneFiles(id)));
    const maxArg = option(rest, '--max');
    const max = maxArg === null ? WAIT_MAX_S : Number(maxArg);
    if (!Number.isFinite(max) || max < 0) refuse('--max takes a number of seconds');
    if (max > WAIT_MAX_S) {
        refuse('--max ' + max + ' is above ' + WAIT_MAX_S + ' s: the chat\'s shell call ends near 180 s and the wait would be lost with it; call wait again');
    }
    const end = Date.now() + max * 1000;
    for (;;) {
        const ended = ids.filter((id) => !live(id));
        if (ended.length) {
            if (continueOnCeiling && !continued && originalSession && stoppedAtCeiling(laneFiles(ids[0]), originalSession)) {
                const code = await freshResume(ids[0], originalSession);
                if (code !== 0) return code;
                continued = true;
                continue;
            }
            ended.forEach((id, i) => {
                if (i) console.log('');
                status(id, []);
            });
            return 0;
        }
        const left = end - Date.now();
        if (left <= 0) {
            // A deadline ends a poll, it is not a failure: osascript would drop the output of a non-zero exit.
            console.log('timeout: ' + ids.join(', ') + ' still running after ' + max + ' s');
            return 0;
        }
        await sleep(Math.min(WAIT_POLL_MS, left));
    }
}

// ── probe ────────────────────────────────────────────────────────────────────

/** An executable on the PATH, else the first fallback that is one; null when none is. */
function onPath(name, fallbacks = []) {
    for (const d of (process.env.PATH || '').split(delimiter)) {
        if (d && isExecutable(join(d, name))) return join(d, name);
    }
    return fallbacks.find(isExecutable) ?? null;
}

function portInUse(port) {
    const lsof = onPath('lsof', ['/usr/sbin/lsof']);
    if (!lsof) refuse('lsof is neither on the PATH nor in /usr/sbin: the port cannot be checked');
    const r = spawnSync(lsof, ['-nP', '-iTCP:' + port, '-sTCP:LISTEN'], { encoding: 'utf8' });
    return r.status === 0 && r.stdout.trim() !== '';
}

/** The status code of GET / on localhost:<port>, 0 when nothing answers. */
function httpStatus(port) {
    return new Promise((res) => {
        const req = httpGet({ host: 'localhost', port, path: '/', timeout: 2000 }, (r) => {
            r.resume();
            res(r.statusCode || 0);
        });
        req.on('timeout', () => req.destroy());
        req.on('error', () => res(0));
    });
}

/** As given (absolute, or relative to the caller's directory), then relative to the base directory. */
function existingPath(arg, base, what) {
    const tried = [...new Set([resolve(arg), resolve(base, arg)])];
    const found = tried.find((p) => existsSync(p) && statSync(p).isFile());
    if (!found) refuse('no ' + what + ': tried ' + tried.join(' and '));
    return found;
}

// The shape of the chat's _tmp_chat_vite_3005.config.ts: the base config, the
// port strict, and a cacheDir outside the tree so the tree's own server keeps its cache (P14).
const probeConfig = (port) => `// Scratch dev-server config written by lane-run probe (gitignored, _tmp_).
// Reuses vite.config.ts; port ${port}, and a cacheDir outside the tree so another
// server on the same tree keeps its .vite-cache untouched (P14).
import { defineConfig } from 'vite';
import base from '../../vite.config';

export default defineConfig((env) => {
    const b: any = typeof base === 'function' ? (base as any)(env) : base;
    return {
        ...b,
        cacheDir: '/tmp/lane-vite-cache-${port}',
        server: { ...b.server, port: ${port}, strictPort: true },
    };
});
`;

async function probe(rest) {
    const [worktreeArg, probeArg] = rest;
    const usage = 'usage: lane-run probe <worktree> <probe.ts> --port <n> [--config <vite config>] [--id <Prompt-ID>]';
    if (!worktreeArg || !probeArg || worktreeArg.startsWith('--') || probeArg.startsWith('--')) refuse(usage);
    const portArg = option(rest, '--port');
    if (portArg === null || !/^\d+$/.test(portArg) || Number(portArg) < 1 || Number(portArg) > 65535) refuse(usage);
    const port = Number(portArg);
    if (port === 3001) refuse('port 3001 is the trunk\'s dev server: pick another');
    const frontend = join(resolve(worktreeArg), 'frontend');
    if (!existsSync(frontend) || !statSync(frontend).isDirectory()) refuse('not a directory: ' + frontend);
    const probeFile = existingPath(probeArg, frontend, 'probe file');
    const idArg = option(rest, '--id');
    const folder = join(lanesRoot(), idArg !== null ? checkId(idArg) : 'probe-' + stamp(clock()).date);
    const configArg = option(rest, '--config');
    const config = configArg !== null ? existingPath(configArg, frontend, 'vite config') : join(frontend, 'scripts', 'smoke', '_tmp_lane_vite_' + port + '.config.ts');
    if (portInUse(port)) refuse('port ' + port + ' is in use (lsof): pick another');
    const npx = onPath('npx', [join(dirname(ENGINE.path), 'npx')]);
    if (!npx) refuse('npx is neither on the PATH nor beside ' + ENGINE.path);

    if (!existsSync(config)) writeFileSync(config, probeConfig(port));
    mkdirSync(folder, { recursive: true });
    const log = join(folder, 'probe-' + basename(probeFile, extname(probeFile)) + '.log');
    const env = { ...process.env, PATH: dirname(ENGINE.path) + delimiter + (process.env.PATH || '') };
    const viteOut = openSync(join(folder, 'vite-' + port + '.log'), 'a');
    const vite = spawn(npx, ['vite', '--config', config, '--port', String(port), '--strictPort'], {
        cwd: frontend, env, detached: true, stdio: ['ignore', viteOut, viteOut],
    });
    closeSync(viteOut);
    let viteExited = false;
    vite.on('exit', () => {
        viteExited = true;
    });
    // Only the process group this command started: vite and what npx spawned under it.
    const stopVite = () => {
        try {
            process.kill(-vite.pid, 'SIGTERM');
        } catch {
            // already gone
        }
    };
    let child = null;
    for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
        process.on(sig, () => {
            if (child) child.kill(sig);
            stopVite();
            process.exit(1);
        });
    }

    const end = Date.now() + PROBE_SERVE_MS;
    let served = 0;
    while (!viteExited && Date.now() < end) {
        served = await httpStatus(port);
        if (served === 200) break;
        await sleep(PROBE_POLL_MS);
    }
    if (served !== 200) {
        stopVite();
        console.error('lane-run: vite ' + (viteExited ? 'exited' : 'did not answer 200 on /') + ' before serving on ' + port + '; see ' + join(folder, 'vite-' + port + '.log'));
        return 1;
    }

    writeFileSync(log, 'probe=' + probeFile + '\nCFG=' + config + '\nurl=http://localhost:' + port + '/\nserver=200\n', { flag: 'a' });
    const out = openSync(log, 'a');
    child = spawn(npx, ['tsx', probeFile], {
        cwd: frontend,
        env: { ...env, PROBE_URL: 'http://localhost:' + port + '/', PROBE_PORT: String(port) },
        stdio: ['ignore', out, out],
    });
    const code = await new Promise((res) => {
        child.on('error', () => res(1));
        child.on('exit', (c) => res(c === null ? 1 : c));
    });
    closeSync(out);
    writeFileSync(log, 'EXIT=' + code + '\nend=' + new Date().toISOString() + '\n', { flag: 'a' });
    stopVite();
    const freeBy = Date.now() + PROBE_STOP_MS;
    while (portInUse(port) && Date.now() < freeBy) await sleep(PROBE_POLL_MS);
    if (portInUse(port)) {
        try {
            process.kill(-vite.pid, 'SIGKILL');
        } catch {
            // already gone
        }
    }
    console.log('log: ' + log);
    console.log('exit: ' + code);
    return code;
}

/** The value after a flag; null when the flag is absent, refused when its value is. */
function option(rest, name) {
    const at = rest.indexOf(name);
    if (at === -1) return null;
    const v = rest[at + 1];
    if (v === undefined || v.startsWith('--')) refuse(name + ' needs a value');
    return v;
}

// ── go ───────────────────────────────────────────────────────────────────────

/** The lane's prompt: prompt.txt, or for a lane started before it, the docs/prompts file whose header holds the id; null when neither. */
function findLanePrompt(f, id) {
    const recorded = readTrim(f.prompt);
    if (recorded && existsSync(recorded)) return recorded;
    const dir = join(readTrim(f.worktree), 'docs', 'prompts');
    if (existsSync(dir)) {
        for (const name of readdirSync(dir).sort()) {
            const path = join(dir, name);
            if (name.endsWith('.md') && headerPromptId(readFileSync(path, 'utf8')) === id) return path;
        }
    }
    return null;
}

function lanePrompt(f, id) {
    const found = findLanePrompt(f, id);
    if (found) return found;
    refuse('no prompt file for ' + id + ': neither prompt.txt nor a header in ' + join(readTrim(f.worktree), 'docs', 'prompts'));
}

/** Step n of the COME section (of its `### Steps` when it has one), continuation lines kept. */
function comeStep(text, n) {
    const all = text.split('\n');
    const s = all.findIndex((l) => /^## COME\b/.test(l));
    if (s === -1) return null;
    let e = all.findIndex((l, i) => i > s && l.startsWith('## '));
    let body = all.slice(s + 1, e === -1 ? all.length : e);
    const steps = body.findIndex((l) => /^### Steps\b/.test(l));
    if (steps !== -1) {
        e = body.findIndex((l, i) => i > steps && l.startsWith('### '));
        body = body.slice(steps + 1, e === -1 ? body.length : e);
    }
    const at = body.findIndex((l) => l.startsWith(n + '. '));
    if (at === -1) return null;
    const out = [body[at].slice(String(n).length + 2)];
    for (let i = at + 1; i < body.length; i++) {
        const l = body[i];
        if (l.trim() === '' || /^\d+\.\s/.test(l) || l.startsWith('#')) break;
        out.push(l);
    }
    return out.join('\n');
}

function go(idArg, rest) {
    const id = checkId(idArg);
    const smoke = option(rest, '--smoke');
    if (!smoke || smoke.trim() === '') refuse('usage: lane-run go <Prompt-ID> --smoke "<what the chat verified>" [--step <n>] [--front <inbox>]');
    const stepArg = option(rest, '--step');
    if (existsSync(join(laneFiles(id).dir, 'direct.json'))) {
        if (stepArg !== null) refuse(id + ' is a direct merge: it has no session and no steps; go writes its closure');
        return closeDirect(id, smoke.trim(), option(rest, '--front'));
    }
    let next = 'Now the closure commit as the prompt says.';
    if (stepArg !== null) {
        if (!/^[1-9]\d*$/.test(stepArg)) refuse('--step takes a step number: ' + stepArg);
        const f = laneFiles(id);
        if (!existsSync(f.dir)) refuse('no lane ' + id + ' in ' + lanesRoot());
        const promptFile = lanePrompt(f, id);
        const step = comeStep(readFileSync(promptFile, 'utf8'), Number(stepArg));
        if (step === null) refuse('no step ' + stepArg + ' in the COME of ' + promptFile);
        next = 'Now step ' + stepArg + ': ' + step;
    }
    // RC-62: the GO of a merge session plans the push its closure commit is followed by.
    if (existsSync(laneFiles(id).dir)) planGoPush(id, laneFiles(id));
    return resume(id, ['--text', '[' + id + '] GO.\n\n' + smoke.trim() + '\n\n' + next + '\n'], { go: true }).catch((err) => {
        rmSync(join(laneFiles(id).dir, 'go-push.json'), { force: true }); // a refused GO plans nothing
        throw err;
    });
}

// ── merge ────────────────────────────────────────────────────────────────────

const isUnion = (p) => p === 'docs/decisions.md' || /^docs\/log-inbox\/[^/]+\.md$/.test(p);
const isCode = (p) => !p.startsWith('docs/') && !p.endsWith('.md');
const nonEmpty = (text) => text.split('\n').filter((x) => x !== '');
const quote = (xs) => xs.map((x) => '`' + x + '`').join(', ');
const pad2 = (n) => String(n).padStart(2, '0');
/** A word for /bin/sh: bare when it holds only safe characters, else single-quoted. */
const shWord = (s) => (/^[\w@%+=:,./-]+$/.test(s) ? s : "'" + s.replace(/'/g, "'\\''") + "'");

function git(cwd, args, ok = [0]) {
    const r = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
    if (r.error) throw new Error('git ' + args[0] + ': ' + r.error.message);
    if (!ok.includes(r.status)) throw new Error('git ' + args.join(' ') + ' exited ' + r.status + ': ' + r.stderr.trim());
    return { status: r.status, out: r.stdout };
}

function commitOf(cwd, rev) {
    const r = git(cwd, ['rev-parse', '--verify', '--quiet', rev + '^{commit}'], [0, 1, 128]);
    if (r.status !== 0) refuse('not a commit: ' + rev);
    return r.out.trim();
}

const shortSha = (cwd, sha) => git(cwd, ['rev-parse', '--short=9', sha]).out.trim();

/** The local clock, or LANE_RUN_NOW=YYYY-MM-DDTHH:mm. */
function clock() {
    const v = process.env.LANE_RUN_NOW;
    if (!v) return new Date();
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(v);
    if (!m) refuse('LANE_RUN_NOW is not YYYY-MM-DDTHH:mm: ' + v);
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}

function stamp(d) {
    return { date: d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()), hhmm: pad2(d.getHours()) + pad2(d.getMinutes()) };
}

function headerStatus(text) {
    for (const line of text.split('\n')) {
        if (line.startsWith('## ')) break;
        const m = /^Status:\s*(.*)$/.exec(line);
        if (m) return m[1].trim();
    }
    return '';
}

function worktrees(cwd) {
    const out = [];
    for (const line of git(cwd, ['worktree', 'list', '--porcelain']).out.split('\n')) {
        if (line.startsWith('worktree ')) out.push({ path: line.slice('worktree '.length), branch: null });
        else if (line.startsWith('branch refs/heads/') && out.length) out[out.length - 1].branch = line.slice('branch refs/heads/'.length);
    }
    return out;
}

/** Lines a side adds since the base, with the file each belongs to. */
function addedLines(cwd, base, tip, paths) {
    const out = [];
    let file = null;
    for (const l of git(cwd, ['diff', '-U0', '--no-color', '--no-ext-diff', base, tip, '--', ...paths]).out.split('\n')) {
        if (l.startsWith('+++ ')) file = l.startsWith('+++ b/') ? l.slice(6) : null;
        else if (l.startsWith('+') && file) out.push({ file, text: l.slice(1) });
    }
    return out;
}

/**
 * The decision rows and inbox headings each side adds, each to be found once
 * after the merge; the next row id of the series is the control. Plain data, so
 * a direct merge carries it to its worker.
 */
function probeList(cwd, base, sides) {
    const rows = new Map();
    const headings = new Map();
    for (const [side, tip] of sides) {
        for (const a of addedLines(cwd, base, tip, ['docs/decisions.md', 'docs/log-inbox/'])) {
            const row = a.file === 'docs/decisions.md' ? /^- \*\*((?:R|RC)(?:-[A-Z]+)*-\d+)\*\*/.exec(a.text) : null;
            const map = row ? rows : /^##/.test(a.text) ? headings : null;
            if (!map) continue;
            const key = row ? row[1] : a.file + '\n' + a.text;
            map.set(key, map.has(key) && map.get(key).side !== side ? { ...map.get(key), side: 'both sides' } : { file: a.file, text: a.text, side });
        }
    }
    let control = null;
    if (rows.size) {
        const ids = [...rows.keys()];
        const series = ids[ids.length - 1].replace(/-\d+$/, '');
        const re = new RegExp('^- \\*\\*' + series + '-(\\d+)\\*\\*', 'gm');
        let max = 0;
        for (const [, tip] of sides) {
            const r = git(cwd, ['show', tip + ':docs/decisions.md'], [0, 128]);
            for (const m of r.status === 0 ? r.out.matchAll(re) : []) max = Math.max(max, Number(m[1]));
        }
        control = series + '-' + (max + 1);
    }
    return {
        rows: [...rows].map(([id, r]) => ({ id, side: r.side })),
        headings: [...headings.values()].map((h) => ({ file: h.file, text: h.text, side: h.side })),
        control,
    };
}

function mergeProbes(list) {
    const out = [];
    if (list.rows.length) {
        out.push('`docs/decisions.md`, each row once, counted on `- **<id>**`: ' +
            list.rows.map((r) => '`' + r.id + '` (' + r.side + ')').join(', ') +
            '; control: `- **' + list.control + '**` none.');
    }
    for (const h of list.headings) out.push('`' + h.file + '`: the heading `' + h.text + '` once (' + h.side + ').');
    return out;
}

/** The probes a merged text fails: each row and each heading once, the control absent. */
function failedProbes(list, textOf) {
    const out = [];
    const count = (file, keep) => textOf(file).split('\n').filter(keep).length;
    for (const r of list.rows) {
        const n = count('docs/decisions.md', (l) => l.startsWith('- **' + r.id + '**'));
        if (n !== 1) out.push('`- **' + r.id + '**` ' + n + ' times in docs/decisions.md');
    }
    if (list.control) {
        const n = count('docs/decisions.md', (l) => l.startsWith('- **' + list.control + '**'));
        if (n !== 0) out.push('the control `- **' + list.control + '**` ' + n + ' times in docs/decisions.md');
    }
    for (const h of list.headings) {
        const n = count(h.file, (l) => l === h.text);
        if (n !== 1) out.push('the heading `' + h.text + '` ' + n + ' times in ' + h.file);
    }
    return out;
}

function measureMerge(cwd, o) {
    const trunkTip = commitOf(cwd, o.at || o.trunk);
    const branchTip = commitOf(cwd, o.branch);
    const mb = git(cwd, ['merge-base', trunkTip, branchTip], [0, 1]);
    if (mb.status !== 0) refuse(o.branch + ' and ' + o.trunk + ' have no merge base');
    const base = mb.out.trim();
    const pair = o.mode === 'into' ? [trunkTip, branchTip] : [branchTip, trunkTip];
    const mt = git(cwd, ['merge-tree', '--write-tree', '--name-only', '--no-messages', ...pair], [0, 1]);
    const tree = nonEmpty(mt.out)[0];
    const conflicts = mt.status === 0 ? [] : [...new Set(nonEmpty(mt.out).slice(1))];
    const branchFiles = nonEmpty(git(cwd, ['diff', '--name-only', base, branchTip]).out);
    const trunkFiles = nonEmpty(git(cwd, ['diff', '--name-only', base, trunkTip]).out);
    const log = (tip) => nonEmpty(git(cwd, ['log', '--format=%h %s', '--abbrev=9', base + '..' + tip]).out);
    const prompts = nonEmpty(git(cwd, ['diff', '--name-only', '--diff-filter=A', base, branchTip, '--', 'docs/prompts/']).out).map((path) => {
        const text = git(cwd, ['show', branchTip + ':' + path]).out;
        const status = headerStatus(text);
        const title = (text.split('\n')[0] || '').replace(/^#\s*(Prompt:\s*)?/, '').trim();
        return { name: basename(path), status, done: /^eseguito\b/.test(status), title };
    });
    const lastMerge = (tip) => git(cwd, ['log', '--merges', '-1', '--format=%h', '--abbrev=9', tip]).out.trim();
    let precedent = { sha: lastMerge(o.mode === 'into' ? trunkTip : branchTip), on: o.mode === 'into' ? o.trunk : o.branch };
    if (!precedent.sha && o.mode !== 'into') precedent = { sha: lastMerge(trunkTip), on: o.trunk };
    const probes = probeList(cwd, base, [['branch', branchTip], ['trunk', trunkTip]]);
    return {
        trunkTip, branchTip, base, tree, conflicts, branchFiles, trunkFiles,
        both: branchFiles.filter((p) => trunkFiles.includes(p)),
        governance: nonEmpty(git(cwd, ['diff', '--name-only', base, branchTip, '--', ...GOVERNANCE]).out),
        branchCommits: log(branchTip),
        trunkCommits: log(trunkTip),
        prompts,
        precedent,
        worktrees: worktrees(cwd),
        probeList: probes,
        fronts: inboxFronts(cwd, base, branchTip),
        probes: mergeProbes(probes),
        short: { trunk: shortSha(cwd, trunkTip), branch: shortSha(cwd, branchTip), base: shortSha(cwd, base) },
    };
}

/**
 * RC-57: a governance change needs no --governance-goahead when every commit of the branch that
 * touches a governance file names a Prompt-ID that a row of docs/decisions.md cites, the row's
 * header (between `**ID** (` and the first `):`) reading `decided by Alfonso` or `ratified by
 * Alfonso`. The rows are read at both tips. The ids of the citing rows, or null when a commit is not covered.
 */
function governanceCited(cwd, m) {
    if (!m.governance.length) return null;
    const log = git(cwd, ['log', '--format=%H%x1f%B%x1e', m.base + '..' + m.branchTip, '--', ...GOVERNANCE]).out;
    const bodies = log.split('\x1e').filter((x) => x.trim() !== '').map((x) => x.split('\x1f')[1] || '');
    if (!bodies.length) return null;
    const rows = [];
    for (const tip of [m.branchTip, m.trunkTip]) {
        const r = git(cwd, ['show', tip + ':docs/decisions.md'], [0, 128]);
        if (r.status !== 0) continue;
        for (const line of r.out.split('\n')) {
            const h = /^\s*-\s+\*\*([A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+)\*\*\s*\((.*?)\):/.exec(line);
            if (h && /\b(decided|ratified) by Alfonso\b/.test(h[2])) rows.push({ id: h[1], text: line });
        }
    }
    const citing = new Set();
    for (const body of bodies) {
        const ids = [...new Set(body.match(/P-\d{4}-\d{2}-\d{2}-\d{4}/g) || [])];
        const row = rows.find((x) => ids.some((p) => x.text.includes(p)));
        if (!row) return null;
        citing.add(row.id);
    }
    return [...citing];
}

/** What refuses --launch, measured: stated in the prompt's COSA as well. A governance go-ahead lifts the governance finding only. */
function mergeFindings(m, o, liftGovernance = false) {
    const out = [];
    const hard = m.conflicts.filter((p) => !isUnion(p));
    if (hard.length) out.push('a conflict the union rule does not cover: ' + quote(hard));
    if (m.governance.length && !liftGovernance) out.push('governance files changed on the branch: ' + quote(m.governance));
    if (o.mode === 'into') {
        const code = m.both.filter(isCode);
        if (code.length) {
            out.push('code files changed on both sides since the base; RC-14, the branch takes the trunk first (`lane-run merge --trunk-into ' +
                o.branch + '`): ' + quote(code));
        }
        const open = m.prompts.filter((p) => !p.done);
        if (open.length) out.push('branch prompts whose Status is not eseguito: ' + open.map((p) => '`' + p.name + '` (' + (p.status || 'no Status line') + ')').join(', '));
    }
    return out;
}

function render(name, values) {
    const text = readFileSync(join(TEMPLATES, name), 'utf8').replace(/\{\{(\w+)\}\}/g, (all, key) => {
        if (!(key in values)) throw new Error('template ' + name + ' has no value for ' + all);
        return values[key];
    });
    if (text.includes('{{')) throw new Error('template ' + name + ' holds a malformed placeholder');
    return text.replace(/\n{3,}/g, '\n\n');
}

/**
 * RC-43: the chat URL a merge prompt carries in its Request: line, for --chat <id>. In
 * order: --chat-url; the newest prompt of the receiving tree whose header has that Chat:
 * and a Request: that starts with an https:// URL; the Claude-Session: trailer of the
 * newest commit that added a prompt with that Chat:. '' when none gives one.
 */
function chatUrlFor(top, chat, given) {
    if (given) return given;
    if (!chat) return '';
    const dir = join(top, 'docs', 'prompts');
    const headerChat = (text) => (/^Chat:[ \t]*(\S+)/m.exec(promptParts(text).header) || [])[1] || '';
    const names = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.md')).sort().reverse() : [];
    for (const n of names) {
        const header = promptParts(readFileSync(join(dir, n), 'utf8')).header;
        if (headerChat(header) !== chat) continue;
        const url = (/^Request:[ \t]*(https:\/\/\S+)/m.exec(header) || [])[1];
        if (url) return url;
    }
    const r = git(top, ['log', '--all', '--diff-filter=A', '--name-only', '--format=%x1e%H%x1f%B%x1f', '--', 'docs/prompts/'], [0, 128]);
    if (r.status !== 0) return '';
    for (const rec of r.out.split('\x1e').filter((x) => x.trim() !== '')) {
        const [sha, body, files] = rec.split('\x1f');
        const session = (/^Claude-Session:[ \t]*(https:\/\/\S+)/m.exec(body) || [])[1];
        if (!session) continue;
        for (const f of files.split('\n').filter((x) => x.trim() !== '')) {
            const shown = git(top, ['show', sha + ':' + f], [0, 128]);
            if (shown.status === 0 && headerChat(shown.out) === chat) return session;
        }
    }
    return '';
}

function mergeValues(m, o, id, when, findings, goahead = null) {
    const into = o.mode === 'into';
    const where = (b) => {
        const paths = m.worktrees.filter((w) => w.branch === b).map((w) => '`' + w.path + '`');
        return paths.length ? paths.join(' and ') : 'no worktree';
    };
    const commits = (xs, tip) => {
        if (!xs.length) return '- none';
        const shown = xs.slice(0, LISTED_MAX).map((l) => '- `' + l.slice(0, l.indexOf(' ')) + '` ' + l.slice(l.indexOf(' ') + 1));
        if (xs.length > LISTED_MAX) shown.push('- and ' + (xs.length - LISTED_MAX) + ' more: `git log --oneline ' + m.short.base + '..' + tip + '`');
        return shown.join('\n');
    };
    const count = (n) => n + (n === 1 ? ' commit' : ' commits');
    const conflicts = m.conflicts.length ? m.conflicts.length + (m.conflicts.length === 1 ? ' conflict: ' : ' conflicts: ') + quote(m.conflicts) : 'zero conflicts';
    const head = into ? 'merge: ' + o.branch + ' into ' + o.trunk : 'merge: ' + o.branch + ' takes ' + o.trunk;
    const subject = (head.length <= SUBJECT_MAX ? head : into ? 'merge: ' + o.branch : 'merge: ' + o.branch + ' takes the trunk') + ' (' + id + ')';
    return {
        promptId: id,
        chat: o.chat || '—',
        request: o.requestLine,
        branch: o.branch,
        trunk: o.trunk,
        laneNote: m.conflicts.length ? conflicts + ' measured' : 'zero conflicts measured',
        trunkWorktree: into ? o.top : where(o.trunk),
        branchWorktree: into ? where(o.branch) : o.top,
        trunkTip: m.short.trunk,
        branchTip: m.short.branch,
        base: m.short.base,
        precedent: m.precedent.sha
            ? 'in the shape of `' + m.precedent.sha + '` (the last merge commit on `' + m.precedent.on + '`; read its body first)'
            : 'in the shape of the prompts named in RIFERIMENTI (no merge commit on `' + m.precedent.on + '` to copy)',
        branchCommitCount: count(m.branchCommits.length),
        trunkCommitCount: count(m.trunkCommits.length),
        branchCommits: commits(m.branchCommits, m.short.branch),
        trunkCommits: commits(m.trunkCommits, m.short.trunk),
        measuredAt: when,
        conflicts,
        branchFileCount: String(m.branchFiles.length),
        trunkFileCount: String(m.trunkFiles.length),
        bothSides: m.both.length ? quote(m.both) : 'none',
        governance: m.governance.length ? quote(m.governance) : 'empty',
        branchPrompts: m.prompts.length ? m.prompts.map((p) => '`' + p.name + '` (' + (p.status || 'no Status line') + ')').join(', ') : 'none',
        worktrees: '`' + o.branch + '` in ' + where(o.branch) + '; `' + o.trunk + '` in ' + where(o.trunk),
        findings: [
            findings.length ? '**Findings.** `lane-run merge` refuses `--launch` on this measurement:\n\n' + findings.map((x) => '- ' + x).join('\n') : '',
            goahead
                ? '**Findings.** governance files changed on the branch: ' + quote(m.governance) + "; launch allowed by Alfonso's yes (`--governance-goahead`, " + goahead + ')'
                : '',
        ].filter((x) => x !== '').join('\n\n'),
        probes: (m.probes.length ? m.probes : ['none: neither side adds a decision row or an inbox heading since the base.']).map((x) => '   - ' + x).join('\n'),
        mergeSubject: subject,
        front: m.fronts.length === 1 ? '`' + m.fronts[0] + '`' : 'the `docs/log-inbox/` file of this branch\'s front (the branch adds headings to ' + (m.fronts.length ? quote(m.fronts) : 'none') + ')',
    };
}

function parseMerge(rest) {
    const o = { launch: false, governanceGoahead: false, direct: false, noPush: false };
    const positional = [];
    const valued = {
        '--into': 'into', '--trunk-into': 'trunkInto', '--from': 'from', '--at': 'at', '--chat': 'chat', '--chat-url': 'chatUrl', '--tier': 'tier', '--effort': 'effort', '--wait': 'wait',
        '--rerun-max-load': 'rerunMaxLoad', '--rerun-wait': 'rerunWait',
    };
    const usage = 'usage: lane-run merge <branch> --into <trunk> | merge --trunk-into <branch> [--from <trunk>], with [--at <rev>] [--chat <id> [--chat-url <https url>]] [--direct [--no-push] [--rerun-max-load <n>] [--rerun-wait <minutes>] [--no-suite-cache]] [--launch [--governance-goahead]] [--tier heavy] [--effort <level>] [--wait <seconds>]';
    for (let i = 0; i < rest.length; i++) {
        const a = rest[i];
        if (a === '--launch') o.launch = true;
        else if (a === '--direct') o.direct = true;
        else if (a === '--no-push') o.noPush = true;
        else if (a === '--no-suite-cache') o.noSuiteCache = true;
        else if (a === '--governance-goahead') o.governanceGoahead = true;
        else if (a.startsWith('--governance-goahead=')) refuse('--governance-goahead takes no value; ' + usage);
        else if (a in valued) {
            o[valued[a]] = option(rest.slice(i), a);
            i++;
        } else if (a.startsWith('--')) refuse('unknown option for merge: ' + a);
        else positional.push(a);
    }
    if (o.chatUrl !== undefined && !/^https:\/\//.test(o.chatUrl)) refuse('--chat-url must start with https://: ' + o.chatUrl);
    if (o.tier !== undefined && o.tier !== 'heavy') refuse('--tier ' + o.tier + ': a merge session runs heavy (RC-68 closed the RC-59 light-tier trial); --tier heavy is the only value');
    if (o.effort !== undefined && !EFFORTS.includes(o.effort)) refuse('--effort takes ' + EFFORTS.join(', ') + ': ' + o.effort);
    if (o.wait !== undefined && !/^\d+$/.test(o.wait)) refuse('--wait takes a whole number of seconds: ' + o.wait);
    o.waitSeconds = o.wait === undefined ? 0 : Number(o.wait);
    // RC-61: the load-deferred rerun belongs to the direct worker only.
    if ((o.rerunMaxLoad !== undefined || o.rerunWait !== undefined) && !o.direct) refuse('--rerun-max-load and --rerun-wait take --direct: only the direct worker defers its rerun; ' + usage);
    // RC-63: the before-suite cache belongs to the direct worker only.
    if (o.noSuiteCache && !o.direct) refuse('--no-suite-cache takes --direct: only the direct worker caches its before-suite; ' + usage);
    if (o.rerunMaxLoad !== undefined && !(Number(o.rerunMaxLoad) > 0)) refuse('--rerun-max-load takes a positive number: ' + o.rerunMaxLoad);
    if (o.rerunWait !== undefined && !/^\d+$/.test(o.rerunWait)) refuse('--rerun-wait takes a whole number of minutes: ' + o.rerunWait);
    o.rerunPolicy = {
        maxLoad: o.rerunMaxLoad === undefined ? LOAD_RERUN_MAX : Number(o.rerunMaxLoad),
        waitMinutes: o.rerunWait === undefined ? LOAD_RERUN_WAIT : Number(o.rerunWait),
    };
    if (o.trunkInto) {
        if (positional.length || o.into) refuse(usage);
        return { ...o, mode: 'trunk-into', branch: o.trunkInto, trunk: o.from || DEFAULT_TRUNK };
    }
    if (positional.length !== 1 || !o.into || o.from) refuse(usage);
    return { ...o, mode: 'into', branch: positional[0], trunk: o.into };
}

function modelTrailer() {
    const v = (process.env.JJODEL_MODEL_TRAILER || '').trim();
    if (!v) return 'Model: chat via lane-run';
    return v.startsWith('Model:') ? v : 'Model: ' + v;
}

async function merge(rest) {
    const o = parseMerge(rest);
    const here = process.cwd();
    const top = git(here, ['rev-parse', '--show-toplevel'], [0, 128]);
    if (top.status !== 0) refuse('not inside a git worktree: ' + here);
    o.top = top.out.trim();
    for (const b of [o.branch, o.trunk]) {
        if (git(o.top, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + b], [0, 1, 128]).status !== 0) refuse('no local branch ' + b);
    }
    const receiver = o.mode === 'into' ? o.trunk : o.branch;
    const current = git(o.top, ['branch', '--show-current']).out.trim();
    if (current !== receiver) {
        refuse('run ' + (o.mode === 'into' ? 'merge --into' : 'merge --trunk-into') + ' from the worktree of ' + receiver + ' (RC-14); ' + o.top + ' is on ' + (current || 'a detached HEAD'));
    }

    // One merge at a time on a receiving tree: the lock before the first write, a launched lane takes it over.
    const owner = {
        tree: o.top, pid: process.pid, promptId: null, chat: o.chat || null, command: 'lane-run merge ' + rest.join(' '),
        started: Date.now(), token: process.pid + '-' + Date.now() + '-' + randomInt(1e9),
    };
    const lock = await claimTree(o.top, owner, o.waitSeconds);
    const launched = { id: null };
    try {
        return await mergeLocked(o, lock, owner, launched);
    } finally {
        if (launched.id && existsSync(laneFiles(launched.id).pid)) handTreeLock(lock, owner.token, launched.id);
        else releaseTreeLock(lock, owner.token);
    }
}

/** merge, the lock held: what it measures, renders, commits and launches. */
async function mergeLocked(o, lock, owner, launched) {
    const d = clock();
    const { date, hhmm } = stamp(d);
    const id = 'P-' + date + '-' + hhmm;
    const dir = join(o.top, 'docs', 'prompts');
    const pending = join(lanesRoot(), 'pending');
    const taken = [dir, pending].flatMap((x) => (existsSync(x) ? readdirSync(x) : [])).filter((n) => n.startsWith('claude_' + date + '_' + hhmm + '_'));
    if (taken.length) refuse(id + ' is taken by ' + taken.join(', ') + ': run again in the next minute');
    if (existsSync(laneFiles(id).dir)) refuse(id + ' already has a lane folder in ' + lanesRoot());
    writeTreeLockOwner(lock, { ...owner, promptId: id });
    // RC-62: the commits this merge makes under the lock are the holder's, for the pre-commit hook.
    process.env.LANE_RUN_LOCK_HOLDER = id;
    hookWarning(o.top);

    const m = measureMerge(o.top, o);
    const when = date + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    // Alfonso's yes on a governance change: lifted only by a launch; the by-hand commit records it all the same.
    const goahead = o.governanceGoahead && m.governance.length ? when : null;
    // RC-57: a governance change a decision of Alfonso's words cites is lifted without the flag, --launch and --direct alike.
    const cited = governanceCited(o.top, m);
    m.cited = cited;
    const findings = mergeFindings(m, o, Boolean(cited) || Boolean(o.launch && goahead));
    const direct = o.direct ? directFindings(m, o, Boolean(cited)) : null;
    const goDirect = direct !== null && direct.findings.length === 0;
    const slug = o.branch.replace(/[^A-Za-z0-9._-]+/g, '-');
    const file = join(dir, 'claude_' + date + '_' + hhmm + (o.mode === 'into' ? '_prompt_merge_' + slug : '_prompt_' + slug + '_take_trunk') + '.md');
    const parked = join(pending, basename(file));
    const url = chatUrlFor(o.top, o.chat, o.chatUrl);
    o.requestLine = url
        ? url + ' (merge of ' + o.branch + ' launched by chat ' + o.chat + ')'
        : 'none (rendered by lane-run, no chat URL known for ' + (o.chat || 'no --chat') + ')';
    if (!url) console.log('warning: no chat URL for ' + (o.chat ? 'chat ' + o.chat : '(no --chat)') + ': the merge prompt reads `Request: none` and the lane board shows it without a chat link (RC-43)');
    const values = mergeValues(m, o, id, when, findings, o.launch ? goahead : null);
    if (cited && !goahead) {
        values.findings = [values.findings, '**Findings.** governance files changed on the branch: ' + quote(m.governance) + '; no `--governance-goahead` needed: cited by ' +
            cited.join(', ') + ', decided or ratified by Alfonso (RC-57)'].filter((x) => x !== '').join('\n\n');
    }
    if (direct) {
        const note = goDirect
            ? '**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `' + join(laneFiles(id).dir, 'result.json') + '`.'
            : '**Direct.** `lane-run merge --direct` fell back:\n\n' + direct.findings.map((x) => '- ' + x).join('\n');
        values.findings = [values.findings, note].filter((x) => x !== '').join('\n\n');
    }
    const text = render(o.mode === 'into' ? 'merge-into-trunk.md' : 'trunk-into-branch.md', values);
    mkdirSync(pending, { recursive: true });
    writeFileSync(parked, text);

    const plain = (xs) => (xs.length ? xs.join(', ') : 'none');
    const where = (b) => b + ' in ' + plain(m.worktrees.filter((w) => w.branch === b).map((w) => w.path));
    console.log('mode: ' + (o.mode === 'into' ? o.branch + ' into ' + o.trunk : o.trunk + ' into ' + o.branch));
    console.log('trunk: ' + o.trunk + ' at ' + m.short.trunk);
    console.log('branch: ' + o.branch + ' at ' + m.short.branch);
    console.log('base: ' + m.short.base);
    console.log('conflicts: ' + (m.conflicts.length ? m.conflicts.length + ': ' + m.conflicts.join(', ') : 'none'));
    console.log('files: ' + m.branchFiles.length + ' on the branch side, ' + m.trunkFiles.length + ' on the trunk side; both sides: ' + plain(m.both));
    console.log('governance: ' + (m.governance.length ? 'changed on the branch: ' + m.governance.join(', ') + (cited ? '; cited by ' + cited.join(', ') + ' (RC-57)' : '') : 'unchanged on the branch'));
    console.log('branch commits: ' + m.branchCommits.length);
    console.log('trunk commits: ' + m.trunkCommits.length);
    console.log('branch prompts: ' + plain(m.prompts.map((p) => p.name + ' ' + (p.done ? 'eseguito' : p.status || 'no Status line'))).replace(/, /g, '; '));
    console.log('worktrees: ' + where(o.branch) + '; ' + where(o.trunk));
    console.log('probes: ' + m.probes.length);
    console.log('Prompt-ID: ' + id);
    console.log('prompt: ' + parked);
    if (direct) console.log(goDirect ? 'direct: preconditions hold' : 'direct: falls back: ' + direct.findings.map((x) => x.replace(/`/g, '')).join('; '));

    const refusals = findings.map((x) => x.replace(/`/g, ''));
    if (o.at && o.mode === 'into' && commitOf(o.top, o.trunk) !== m.trunkTip) {
        refusals.push('--at ' + o.at + ' is not the tip of ' + o.trunk + ': a launched merge starts from the trunk tip');
    }
    const rel = relative(o.top, file);
    const subjectLine = 'docs: add prompt ' + id + ', merge ' + (o.mode === 'into' ? o.branch + ' into ' + o.trunk : o.trunk + ' into ' + o.branch);
    const sessionTier = chooseTier(readFileSync(parked, 'utf8'), { merge: true }, o.tier === 'heavy' ? 'heavy' : null);
    const message = [subjectLine, modelTrailer() + '; lane tier ' + sessionTier.tier + ' (' + sessionTier.reason + ')'];
    if (goahead) message.push("Governance go-ahead: Alfonso's yes, " + goahead + ' (--governance-goahead).');
    else if (cited) message.push('Governance cited by ' + cited.join(', ') + ' (decided or ratified by Alfonso, RC-57).');
    const byHand = 'by hand: cp ' + shWord(parked) + ' ' + shWord(file) + ' && git -C ' + shWord(o.top) + ' add -- ' + shWord(rel) +
        ' && git -C ' + shWord(o.top) + ' commit ' + message.map((x) => '-m ' + shWord(x)).join(' ') + ' -- ' + shWord(rel) +
        ' && lane-run start ' + shWord(o.top) + ' ' + shWord(rel);
    if (goDirect) {
        launched.id = id;
        return mergeDirect({ o, m, id, when, file, parked, rel, values, direct, message: [subjectLine, modelTrailer(), 'Run by lane-run merge --direct, no session.'] });
    }
    if (!o.launch) {
        console.log('launch: not requested' + (refusals.length ? '; it would be refused: ' + refusals.join('; ') : ''));
        console.log(byHand);
        return 0;
    }
    if (refusals.length) {
        console.log('launch: refused');
        console.log(byHand);
        refuse('launch refused: ' + refusals.join('; '));
    }
    mkdirSync(dir, { recursive: true });
    copyFileSync(parked, file);
    unlinkSync(parked);
    git(o.top, ['add', '--', rel]);
    git(o.top, ['commit', '-q', ...message.flatMap((x) => ['-m', x]), '--', rel]);
    console.log('launch: committed ' + shortSha(o.top, 'HEAD'));
    launched.id = id;
    // RC-62: what a GO of this merge session pushes after its closure commit (go reads it; --no-push honoured).
    mkdirSync(laneFiles(id).dir, { recursive: true });
    writeFileSync(join(laneFiles(id).dir, 'merge.json'), JSON.stringify({ mode: o.mode, branch: o.branch, trunk: o.trunk, noPush: o.noPush }) + '\n');
    return start(o.top, file, [...(o.effort ? ['--effort', o.effort] : []), ...(o.tier === 'heavy' ? ['--tier', 'heavy'] : [])], { merge: true, governanceGoahead: Boolean(goahead || cited) });
}

// ── merge --direct ───────────────────────────────────────────────────────────

const GATES = ['typecheck', 'typecheck:scripts', 'vitest', 'build', 'check:docs', 'check:agents', 'check:scripts'];
// Conflict markers longer than any line of a markdown document, so a `=======` in the text is never taken for one.
const MARKER = 31;
const isTest = (p) => /\.test\.tsx?$/.test(p);

/** The npm of the gates: LANE_RUN_NPM (the tests), else the one beside the engine, else the PATH's. */
function findNpm() {
    const v = (process.env.LANE_RUN_NPM || '').trim();
    if (v) return v;
    const beside = join(dirname(ENGINE.path), 'npm');
    if (isExecutable(beside)) return beside;
    const found = onPath('npm');
    if (!found) throw new Error('npm is neither beside ' + ENGINE.path + ' nor on the PATH');
    return found;
}

/**
 * The union of a docs file both sides changed, the templates' rule made
 * deterministic: `git merge-file --diff3` of the trunk, the base and the branch;
 * every conflict hunk must be a pure insertion (an empty base section) and
 * becomes the trunk's lines, one blank line when the branch's block opens with a
 * heading right after a non-blank line, then the branch's lines. Measured on the
 * 16 union files of 2026-09-26/27: 15 byte-identical to the sessions' own
 * resolutions (report P-2026-09-27-2330, 4.3). Null when a hunk edits (a fold on
 * one side): that is not an append, and the merge falls back.
 */
function unionResolve(cwd, base, trunkTip, branchTip, path) {
    const dir = mkdtempSync(join(tmpdir(), 'lane-run-union-'));
    try {
        const input = (rev, name) => {
            const r = git(cwd, ['show', rev + ':' + path], [0, 128]);
            writeFileSync(join(dir, name), r.status === 0 ? r.out : '');
            return join(dir, name);
        };
        const sides = [input(trunkTip, 'trunk'), input(base, 'base'), input(branchTip, 'branch')];
        const r = spawnSync('git', ['merge-file', '-p', '--diff3', '--marker-size=' + MARKER, '-L', 'trunk', '-L', 'base', '-L', 'branch', ...sides], {
            encoding: 'utf8', maxBuffer: 256 * 1024 * 1024,
        });
        if (r.error || r.status === null || r.status > 127) throw new Error('git merge-file ' + path + ': ' + (r.error ? r.error.message : r.stderr.trim()));
        const open = '<'.repeat(MARKER) + ' trunk';
        const mid = '|'.repeat(MARKER) + ' base';
        const sep = '='.repeat(MARKER);
        const close = '>'.repeat(MARKER) + ' branch';
        const out = [];
        let state = null;
        let ours = [];
        let baseLines = [];
        let theirs = [];
        for (const line of r.stdout.split('\n')) {
            if (state === null && line === open) {
                state = 'ours';
                ours = [];
                baseLines = [];
                theirs = [];
            } else if (state === 'ours' && line === mid) state = 'base';
            else if ((state === 'ours' || state === 'base') && line === sep) state = 'theirs';
            else if (state === 'theirs' && line === close) {
                if (baseLines.length) return null;
                out.push(...ours);
                if (ours.length && theirs.length && ours[ours.length - 1].trim() !== '' && theirs[0].startsWith('#')) out.push('');
                out.push(...theirs);
                state = null;
            } else if (state === 'ours') ours.push(line);
            else if (state === 'base') baseLines.push(line);
            else if (state === 'theirs') theirs.push(line);
            else out.push(line);
        }
        if (state !== null) throw new Error('git merge-file ' + path + ': a conflict without its end marker');
        return out.join('\n');
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

/** The lanes whose run is live in a tree. */
function runningIn(tree) {
    const root = lanesRoot();
    if (!existsSync(root)) return [];
    return readdirSync(root).filter((n) => PROMPT_ID.test(n)).filter((n) => {
        const f = laneFiles(n);
        return readTrim(f.worktree) === tree && isRunning(f);
    });
}

// ── the tree lock: one merge at a time on a receiving tree (P-2026-12-13-1020) ──

/** A merge refused because its receiving tree is busy: exit 3, apart from every other refusal (2), so a chat can retry. */
class Busy extends Refusal {}

const TREE_LOCK_POLL_MS = 15000;
// A lock folder whose owner.json is not written yet is young for this long, then stale.
const TREE_LOCK_YOUNG_MS = 30000;
const treeLockPollMs = () => Number(process.env.LANE_RUN_LOCK_POLL_MS) || TREE_LOCK_POLL_MS;
const treeLocksDir = () => join(lanesRoot(), 'locks');
const treeLockDir = (tree) => join(treeLocksDir(), createHash('sha256').update(tree).digest('hex').slice(0, 16) + '.lock');

function treeLockOwner(lock) {
    try {
        return JSON.parse(readFileSync(join(lock, 'owner.json'), 'utf8'));
    } catch {
        return null;
    }
}

function writeTreeLockOwner(lock, owner) {
    const tmp = join(lock, 'owner.json.' + process.pid + '.tmp');
    writeFileSync(tmp, JSON.stringify(owner, null, 1) + '\n');
    renameSync(tmp, join(lock, 'owner.json'));
}

/**
 * held: its owner lives (the pid that took it, or the lane it passed to runs);
 * released: the lane it passed to has written exit.txt (a merge session ends with
 * no lane-run process around it); stale: the owner pid is dead and its lane, if
 * any, is not running; free: no lock folder.
 */
function treeLockState(lock) {
    if (!existsSync(lock)) return { state: 'free', owner: null };
    const owner = treeLockOwner(lock);
    if (!owner) {
        let age;
        try {
            age = Date.now() - statSync(lock).mtimeMs;
        } catch {
            return { state: 'free', owner: null };
        }
        return { state: age > TREE_LOCK_YOUNG_MS ? 'stale' : 'held', owner: null };
    }
    if (owner.lane) {
        const f = laneFiles(owner.lane);
        if (isRunning(f)) return { state: 'held', owner };
        return { state: existsSync(f.exit) ? 'released' : 'stale', owner };
    }
    return { state: isAlive(owner.pid) ? 'held' : 'stale', owner };
}

function ownerWords(owner) {
    if (!owner) return 'an owner that has not written owner.json yet';
    return (owner.lane || owner.promptId || 'no Prompt-ID yet') + ' (chat ' + (owner.chat || 'unknown') + ', ' + (owner.command || 'lane-run') + ', pid ' + owner.pid + ')';
}

/** Removes a lock that is not held: renamed aside first, so two breakers never both remove it. */
function breakTreeLock(lock, s) {
    const aside = lock + '.broken-' + process.pid + '-' + Date.now();
    try {
        renameSync(lock, aside);
    } catch {
        return; // another caller broke it first
    }
    rmSync(aside, { recursive: true, force: true });
    if (s.state === 'stale') console.log('lock: broke the stale lock of ' + (s.owner && s.owner.tree ? s.owner.tree : lock) + ', held by ' + ownerWords(s.owner));
}

/** One mkdir: the lock folder when taken, else the owner of the lock that holds it. */
function takeTreeLock(tree, owner) {
    return takeLock(treeLockDir(tree), owner, 'the tree lock');
}

/** takeTreeLock on any lock folder under locks/ (the tree lock, the suite slot). */
function takeLock(lock, owner, what) {
    mkdirSync(treeLocksDir(), { recursive: true });
    for (let i = 0; i < 5; i++) {
        try {
            mkdirSync(lock);
        } catch (err) {
            if (!err || err.code !== 'EEXIST') throw err;
            const s = treeLockState(lock);
            if (s.state === 'held') return { lock: null, holder: s.owner };
            breakTreeLock(lock, s);
            continue;
        }
        writeTreeLockOwner(lock, owner);
        return { lock, holder: null };
    }
    refuse(what + ' ' + lock + ' changed hands five times in a row: run again');
}

/** Only the lock this owner took (its token) is removed; anything else is left to its owner. */
function releaseTreeLock(lock, token) {
    const owner = treeLockOwner(lock);
    if (owner && owner.token === token) rmSync(lock, { recursive: true, force: true });
}

/** The launched lane takes the lock over: it is released when that lane exits. */
function handTreeLock(lock, token, id) {
    const owner = treeLockOwner(lock);
    if (!owner || owner.token !== token) return;
    writeTreeLockOwner(lock, { ...owner, lane: id, pid: Number(readTrim(laneFiles(id).pid)) || owner.pid, handedAt: Date.now() });
    console.log('lock: ' + owner.tree + ' held by ' + id + ' until it exits');
}

/** The chat of a lane: the `Chat:` line of its prompt header, else its direct.json. */
function laneChat(id) {
    const f = laneFiles(id);
    const prompt = readTrim(f.prompt);
    if (prompt && existsSync(prompt)) {
        const m = /^Chat: (\S+)/m.exec(readFileSync(prompt, 'utf8').split('\n## ')[0]);
        if (m) return m[1];
    }
    try {
        return JSON.parse(readFileSync(join(f.dir, 'direct.json'), 'utf8')).chat || 'unknown';
    } catch {
        return 'unknown';
    }
}

/**
 * The tree lock of a receiving tree, taken before the merge writes anything:
 * refused (Busy, exit 3) while another owner holds it or a lane runs in the tree,
 * naming them; with --wait <s>, checked again every 15 s until the limit.
 */
async function claimTree(tree, owner, waitSeconds = 0) {
    const begun = Date.now();
    const end = begun + waitSeconds * 1000;
    // RC-62: every wait and every busy refusal is one line of board/lock-events.jsonl.
    const asker = owner.promptId || askerOf(process.env);
    let holder = null;
    let waited = false;
    for (;;) {
        const t = takeTreeLock(tree, owner);
        let busy;
        if (t.lock === null) {
            busy = ['the tree lock is held by ' + ownerWords(t.holder)];
            holder = t.holder ? t.holder.lane || t.holder.promptId || null : null;
        } else {
            const running = runningIn(tree);
            if (running.length === 0) {
                if (waited) appendLockEvent(lanesRoot(), { tree, holder, asker, kind: 'wait', seconds: (Date.now() - begun) / 1000 });
                return t.lock;
            }
            releaseTreeLock(t.lock, owner.token);
            busy = running.map((id) => id + ' is running in ' + tree + ' (chat ' + laneChat(id) + ')');
            holder = running.join(',');
        }
        const left = end - Date.now();
        if (left <= 0) {
            appendLockEvent(lanesRoot(), { tree, holder, asker, kind: 'refused', seconds: (Date.now() - begun) / 1000 });
            throw new Busy(tree + ' is busy: ' + busy.join('; ') + '. Nothing was written; run again when it is free' + (waitSeconds ? ' (waited ' + waitSeconds + ' s)' : ', or pass --wait <seconds>'));
        }
        const pause = Math.min(treeLockPollMs(), left);
        console.log('busy: ' + busy.join('; ') + '; next check in ' + Math.ceil(pause / 1000) + ' s');
        waited = true;
        await sleep(pause);
    }
}

// ── RC-62: a session in the trunk tree takes the tree lock for its run ───────

/**
 * The tree a session takes the RC-56 lock of, or null: its worktree's top when the branch
 * checked out there is DEFAULT_TRUNK, the receiver of `merge --into` (the tree direct merges
 * lock; a `--trunk-into` receiver is a lane branch in its own worktree, which takes none).
 */
function sessionTree(worktree) {
    const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: worktree, encoding: 'utf8' });
    if (top.status !== 0) return null;
    const branch = spawnSync('git', ['branch', '--show-current'], { cwd: worktree, encoding: 'utf8' });
    return branch.status === 0 && branch.stdout.trim() === DEFAULT_TRUNK ? top.stdout.trim() : null;
}

// The lock a start, resume or resume --fresh took and has not yet handed to its launched run.
let sessionClaim = null;

/** `--wait <seconds>` of start and resume, 0 without it. */
function waitOption(rest) {
    const v = option(rest, '--wait');
    if (v === null) return 0;
    if (!/^\d+$/.test(v)) refuse('--wait takes a whole number of seconds: ' + v);
    return Number(v);
}

/**
 * RC-62: a run whose worktree is the trunk tree takes the RC-56 lock before it writes anything,
 * refused with exit 3 while another holds it or a lane runs there, --wait as merge. The lock is
 * handed to the lane when launch writes its pid (released once it exits: exit.txt, and after-exit
 * removes it); a refusal before the launch gives it back at process exit.
 */
async function claimSessionTree(id, worktree, chat, command, waitSeconds) {
    const tree = sessionTree(worktree);
    if (!tree) return null;
    const owner = { tree, pid: process.pid, promptId: id, chat: chat || null, command, started: Date.now(), token: process.pid + '-' + Date.now() + '-' + randomInt(1e9) };
    const lock = await claimTree(tree, owner, waitSeconds);
    const giveBack = () => releaseTreeLock(lock, owner.token);
    process.once('exit', giveBack);
    sessionClaim = { id, lock, token: owner.token, tree, giveBack };
    console.log('lock: ' + tree + ' taken by ' + id + ' for this run (RC-62)');
    return sessionClaim;
}

/** Called by launch: the claim of this lane passes to its run. */
function handSessionTree(id) {
    if (!sessionClaim || sessionClaim.id !== id) return;
    process.removeListener('exit', sessionClaim.giveBack);
    handTreeLock(sessionClaim.lock, sessionClaim.token, id);
    sessionClaim = null;
}

/** after-exit: the lock a lane's run held goes with its exit. */
function releaseLaneTree(id) {
    const tree = readTrim(laneFiles(id).worktree);
    const top = tree && existsSync(tree) ? spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: tree, encoding: 'utf8' }) : null;
    if (!top || top.status !== 0) return;
    const lock = treeLockDir(top.stdout.trim());
    const owner = treeLockOwner(lock);
    if (owner && owner.lane === id) releaseTreeLock(lock, owner.token);
}

// ── the suite slot: one full suite of lane-run at a time on this Mac (RC-67) ──

// RC-67: one full vitest suite of ours drives the 1-minute load to about this on the 8-core Mac
// (report of P-2026-12-15-1350 §2c); the share a finished suite leaves in the average is capped at it.
const SUITE_LOAD = 63;
// RC-67: while a suite of ours holds the slot, start is admitted up to this 1-minute load: well
// above one suite (63), below two (126); a --max-load above it wins.
const LOAD_CEILING = 90;
// The 1-minute load average decays with a 60 s time constant (5 s samples damped by exp(-5/60)).
const LOAD_TAU_S = 60;
// A rerun of more files than this takes the slot; a rerun deferred by load always does.
const SLOT_RERUN_FILES = 5;
const suiteSlotDir = () => join(treeLocksDir(), 'suite.slot');
const suiteLastFile = () => join(treeLocksDir(), 'suite.last.json');
const suiteSlotPollMs = () => Number(process.env.LANE_RUN_SLOT_POLL_MS) || TREE_LOCK_POLL_MS;
// RC-67: a lane gate running outside lane-run: vitest, tsc or vite build, by its command line.
const GATE_PROCESS = /(?:^|[\s/])(?:vitest|tsc)(?:\.m?js)?(?:\s|$)|(?:^|[\s/])vite(?:\.m?js)? build(?:\s|$)/;

/**
 * RC-67: the suite slot, taken before a suite runs, waiting (one poll every 15 s) while a live holder
 * has it; a stale slot (its holder's pid dead) is broken by the tree lock's rule. Taken after the
 * RC-56 tree lock and never the other way round, and its holder takes no tree lock, so the two cannot
 * deadlock. A wait is printed once, appended to board/lock-events.jsonl (kind suite-wait) and
 * returned; release(load) gives the slot back and writes suite.last.json, the time and the 1-minute
 * load at the end of the suite, which suiteResidual decays.
 */
function takeSuiteSlot(id, tree, suite) {
    const owner = { slot: 'suite', tree, pid: process.pid, promptId: id, command: 'lane-run ' + suite + '-suite', started: Date.now(), token: process.pid + '-' + Date.now() + '-' + randomInt(1e9) };
    const begun = Date.now();
    let holder = null;
    for (;;) {
        const t = takeLock(suiteSlotDir(), owner, 'the suite slot');
        if (t.lock) {
            const wait = holder === null ? null : { suite, holder, seconds: Math.round((Date.now() - begun) / 1000) };
            if (wait) appendLockEvent(lanesRoot(), { tree: suiteSlotDir(), holder, asker: id, kind: 'suite-wait', seconds: wait.seconds });
            const giveBack = () => releaseTreeLock(t.lock, owner.token);
            process.once('exit', giveBack);
            return {
                wait,
                release(load) {
                    process.removeListener('exit', giveBack);
                    giveBack();
                    try {
                        writeJson(suiteLastFile(), { at: Date.now(), load, promptId: id, suite });
                    } catch {
                        // a record, never a reason for the merge to fail
                    }
                },
            };
        }
        if (holder === null) console.log(JSON.stringify({ type: 'system', subtype: 'suite-wait', prompt_id: id, suite, holder: ownerWords(t.holder) }));
        holder = t.holder ? t.holder.promptId || 'pid ' + t.holder.pid : 'unknown';
        sleepSync(suiteSlotPollMs());
    }
}

/** RC-67: the owner of the suite slot while a live holder has it, else null. */
function suiteSlotHolder() {
    const s = treeLockState(suiteSlotDir());
    return s.state === 'held' ? s.owner || { promptId: 'unknown' } : null;
}

/** RC-67: the share of the 1-minute load the last finished suite still holds: its load at the end, at most SUITE_LOAD, decayed since. */
function suiteResidual(now = Date.now()) {
    let last;
    try {
        last = JSON.parse(readFileSync(suiteLastFile(), 'utf8'));
    } catch {
        return 0;
    }
    if (!last || !Number.isFinite(last.at) || !Number.isFinite(last.load)) return 0;
    const share = Math.min(Math.max(last.load, 0), SUITE_LOAD);
    return Math.round(share * Math.exp(-Math.max(0, now - last.at) / 1000 / LOAD_TAU_S) * 100) / 100;
}

/**
 * RC-67: a reader of the lane gates running on this Mac outside this process (GATE_PROCESS, by ps).
 * LANE_RUN_GATE_COUNT stubs it as LANE_RUN_LOADAVG stubs the load (`a,b,c`, one value a reading, the
 * last repeated); with the load stubbed and no LANE_RUN_GATE_COUNT it reads 0, a lab measures nothing
 * real. An unreadable ps reads 0.
 */
function gateReader() {
    const stub = (process.env.LANE_RUN_GATE_COUNT || '').trim();
    const seq = stub === '' ? null : stub.split(',').map((x) => Number(x.trim()) || 0);
    let i = 0;
    return () => {
        if (seq) return seq[Math.min(i++, seq.length - 1)];
        if ((process.env.LANE_RUN_LOADAVG || '').trim() !== '') return 0;
        const r = spawnSync('ps', ['-A', '-o', 'pid=,command='], { encoding: 'utf8' });
        if (r.status !== 0) return 0;
        return r.stdout.split('\n').filter((l) => {
            const m = /^\s*(\d+)\s+(.*)$/.exec(l);
            return m && Number(m[1]) !== process.pid && GATE_PROCESS.test(m[2]);
        }).length;
    };
}

/** One line per held tree lock, for status --all. */
function treeLockLines() {
    const dir = treeLocksDir();
    if (!existsSync(dir)) return [];
    const out = [];
    for (const n of readdirSync(dir).filter((x) => x.endsWith('.lock')).sort()) {
        const s = treeLockState(join(dir, n));
        if (s.state !== 'held') continue;
        const o = s.owner;
        const age = o && o.started ? Math.floor((Date.now() - o.started) / 60000) + ' min' : 'unknown';
        out.push('lock: ' + (o ? o.tree : join(dir, n)) + '  ' + (o ? o.lane || o.promptId || 'no Prompt-ID yet' : 'owner not written') + '  chat ' + ((o && o.chat) || 'unknown') + '  ' + age);
    }
    return out;
}

/**
 * What keeps a merge from running without a session, on top of what refuses
 * --launch (P16, question 3 of the report of P-2026-09-27-2330). Also the union
 * texts and the incoming side's test files, which the worker needs.
 */
function directFindings(m, o, liftGovernance = false) {
    const into = o.mode === 'into';
    const out = mergeFindings(m, o, liftGovernance);
    if (!into) {
        const code = m.both.filter(isCode);
        if (code.length) out.push('code files changed on both sides since the base; step 5 of the template is a reading no script does: ' + quote(code));
        const open = m.prompts.filter((p) => !p.done);
        if (open.length) out.push('branch prompts whose Status is not eseguito: ' + open.map((p) => '`' + p.name + '` (' + (p.status || 'no Status line') + ')').join(', '));
    }
    if (o.at) out.push('--at ' + o.at + ': a direct merge takes the tip');
    if (git(o.top, ['status', '--porcelain']).out.trim() !== '') out.push('the tree is not clean (`git status --porcelain`)');
    if (git(o.top, ['rev-parse', '-q', '--verify', 'MERGE_HEAD'], [0, 1]).status === 0) out.push('a merge is in progress (`MERGE_HEAD`)');
    for (const id of runningIn(o.top)) out.push(id + ' is running in ' + o.top);

    const union = {};
    let edits = false;
    for (const p of m.conflicts.filter(isUnion)) {
        const text = unionResolve(o.top, m.base, m.trunkTip, m.branchTip, p);
        if (text === null) {
            edits = true;
            out.push('a union hunk edits ' + p + ' (a base section): not an append');
        } else union[p] = text;
    }
    if (!edits) {
        const textOf = (p) => {
            if (p in union) return union[p];
            const r = git(o.top, ['show', m.tree + ':' + p], [0, 128]);
            return r.status === 0 ? r.out : '';
        };
        const failed = failedProbes(m.probeList, textOf);
        if (failed.length) out.push('a probe does not hold on the resolved merge: ' + failed.join('; '));
    }

    // The incoming side's test files are counted in its own worktree, at its tip (the template's vitest step).
    const incoming = into ? { branch: o.branch, tip: m.branchTip } : { branch: o.trunk, tip: m.trunkTip };
    const tests = (filter) => nonEmpty(git(o.top, ['diff', '--name-only', '--no-renames', '--diff-filter=' + filter, m.base, incoming.tip, '--', 'frontend/']).out)
        .filter(isTest).map((p) => p.slice('frontend/'.length));
    const changed = tests('AM');
    const deleted = tests('D');
    let tree = null;
    if (changed.length) {
        const trees = m.worktrees.filter((w) => w.branch === incoming.branch).map((w) => w.path);
        if (trees.length !== 1) {
            out.push('the ' + incoming.branch + ' side changes test files and has ' + (trees.length ? trees.length + ' worktrees' : 'no worktree') + ' to count them in');
        } else if (git(trees[0], ['rev-parse', 'HEAD']).out.trim() !== incoming.tip) {
            out.push('the worktree of ' + incoming.branch + ' (' + trees[0] + ') is not at ' + shortSha(o.top, incoming.tip));
        } else if (git(trees[0], ['status', '--porcelain', '--untracked-files=no']).out.trim() !== '') {
            out.push('the worktree of ' + incoming.branch + ' (' + trees[0] + ') has tracked changes');
        } else tree = trees[0];
    }
    return { findings: out, union, incoming: { ...incoming, tree, tests: changed, deleted } };
}

/** The commit message of a direct merge: the template's subject, a body of measurements only (question 5). */
function directMessage(m, o, id, when, values, tag) {
    const into = o.mode === 'into';
    const list = (xs) => (xs.length ? xs.slice(0, LISTED_MAX).map((l) => '- ' + l).join('\n') + (xs.length > LISTED_MAX ? '\n- and ' + (xs.length - LISTED_MAX) + ' more' : '') : '- none');
    const count = (n) => n + (n === 1 ? ' commit' : ' commits');
    const union = Object.keys(m.union);
    const lines = [
        into
            ? 'Brings ' + o.branch + ' at ' + m.short.branch + ' into ' + o.trunk + ' by lane-run merge --direct, no session (P16, RC-14). Merge base ' + m.short.base + '.'
            : 'Brings the trunk ' + o.trunk + ' at ' + m.short.trunk + ' into ' + o.branch + ' by lane-run merge --direct, no session (P16, RC-14). Merge base ' + m.short.base + '.',
        '',
        'The branch side, ' + count(m.branchCommits.length) + ':',
        list(m.branchCommits),
        '',
        'The trunk side since the base, ' + count(m.trunkCommits.length) + (into ? ', and this merge\'s prompt on top:' : ':'),
        list(m.trunkCommits),
        '',
        'Measured by lane-run merge at ' + when + ': git merge-tree --write-tree --name-only: ' + values.conflicts.replace(/`/g, '') + '. Files changed since the base: ' +
            values.branchFileCount + ' on the branch side, ' + values.trunkFileCount + ' on the trunk side; on both sides: ' + values.bothSides.replace(/`/g, '') +
            '. Governance files changed on the branch: ' +
            (m.governance.length && m.cited ? m.governance.join(', ') + ', cited by ' + m.cited.join(', ') + ' (decided or ratified by Alfonso, RC-57)' : 'none') + '. Branch prompts: ' + values.branchPrompts.replace(/`/g, '') + '.',
        union.length ? 'Union resolutions, the trunk\'s block first, then the branch\'s: ' + union.join(', ') + '.' : 'No union resolution.',
        'Probes on the resolved merge, each once: ' + (m.probeList.rows.length + m.probeList.headings.length) + (m.probeList.control ? '; the control ' + m.probeList.control + ' absent' : '') + '.',
        'What the branch brings, by the titles of its prompts: ' + (m.prompts.length ? m.prompts.map((p) => p.title || p.name).join('; ') : 'none') + '.',
    ];
    if (tag) lines.push('Rollback tag: ' + tag + ' on ' + m.short.trunk + ' (RC-31).');
    lines.push('The gates run on this commit in the same worker; the result is in ~/.jjodel-lanes/' + id + '/result.json.');
    lines.push('', 'Model: none (lane-run merge --direct; ' + (o.chat ? 'chat ' + o.chat + ', ' : '') + modelTrailer().replace(/^Model:\s*/, '') + ')');
    return values.mergeSubject + '\n\n' + lines.join('\n') + '\n';
}

/** RC-57: why PUSH_POLICY refuses a branch, or null when lane-run may push it. */
function pushRefusal(b) {
    if (PUSH_POLICY.never.some((x) => x.test(b))) return b + ' is never pushed by lane-run';
    if (b === PUSH_POLICY.trunk || PUSH_POLICY.lane.test(b)) return null;
    return b + ' is neither ' + PUSH_POLICY.trunk + ' nor a lane branch';
}

/**
 * RC-57: what the worker of a direct merge pushes after green gates, decided in the foreground:
 * the receiving branch, and into the trunk the merged lane branch too, each through PUSH_POLICY.
 * Refused from inside a Claude Code session (RC-19: a session never pushes, not even through lane-run).
 */
function pushPlan(o) {
    if (o.noPush) return { state: 'skipped', reason: '--no-push', branches: [] };
    if (process.env.CLAUDECODE === '1' || process.env.JJODEL_LANE_LOG) {
        return { state: 'refused', reason: 'lane-run runs inside a Claude Code session; a session never pushes (RC-19, RC-57)', branches: [] };
    }
    const branches = o.mode === 'into' ? [o.trunk, o.branch] : [o.branch];
    for (const b of branches) {
        const why = pushRefusal(b);
        if (why) return { state: 'refused', reason: why + ' (PUSH_POLICY, RC-57)', branches: [] };
    }
    return { state: 'planned', reason: null, branches };
}

/** The foreground of a direct merge: the prompt committed alone, the rollback tag, the worker started. */
function mergeDirect({ o, m, id, when, file, parked, rel, values, direct, message }) {
    const into = o.mode === 'into';
    const tagged = (t) => git(o.top, ['rev-parse', '--verify', '--quiet', 'refs/tags/' + t], [0, 1, 128]).status === 0;
    let tag = null;
    if (into) {
        tag = tagged('pre-' + o.branch) ? 'pre-' + o.branch + '-' + id : 'pre-' + o.branch;
        if (tagged(tag)) refuse('the rollback tags pre-' + o.branch + ' and ' + tag + ' both exist: tag by hand and merge again');
    }
    mkdirSync(dirname(file), { recursive: true });
    copyFileSync(parked, file);
    unlinkSync(parked);
    git(o.top, ['add', '--', rel]);
    git(o.top, ['commit', '-q', ...message.flatMap((x) => ['-m', x]), '--', rel]);
    const promptCommit = git(o.top, ['rev-parse', 'HEAD']).out.trim();
    console.log('launch: committed ' + shortSha(o.top, promptCommit));
    if (tag) {
        git(o.top, ['tag', tag, m.trunkTip]);
        console.log('tag: ' + tag + ' on ' + m.short.trunk);
    }

    const f = laneFiles(id);
    mkdirSync(f.dir, { recursive: true });
    writeFileSync(f.worktree, o.top + '\n');
    writeFileSync(f.prompt, file + '\n');
    const plan = {
        kind: 'direct', mode: o.mode, promptId: id, top: o.top, branch: o.branch, trunk: o.trunk, chat: o.chat || null,
        base: m.base, trunkTip: m.trunkTip, branchTip: m.branchTip, promptCommit,
        incomingTip: direct.incoming.tip, incomingTree: direct.incoming.tree, incomingTests: direct.incoming.tests, deletedTests: direct.incoming.deleted,
        union: direct.union, probes: m.probeList, tag, prompt: file,
        message: directMessage({ ...m, union: direct.union }, o, id, when, values, tag),
        push: pushPlan(o),
        rerunPolicy: o.rerunPolicy,
        suiteCache: !o.noSuiteCache,
    };
    writeFileSync(join(f.dir, 'direct.json'), JSON.stringify(plan, null, 1) + '\n');
    closeSync(openSync(f.log, 'a'));
    launch(f, ENGINE.path, o.top, '/dev/null', [SELF, 'direct-run', id]);
    console.log('push: ' + (plan.push.state === 'planned' ? 'after green gates, origin ' + plan.push.branches.join(' ') : plan.push.state + ': ' + plan.push.reason));
    console.log('direct: worker started, lane folder ' + f.dir);
    console.log('log: ' + f.log);
    return 0;
}

/** `<file> <code>` of every type error in a tsc output, sorted: the gate compares it with the receiving tip's. */
function typeErrors(text) {
    const out = [];
    for (const line of text.split('\n')) {
        const e = /^(\S.*?)\(\d+,\d+\): error (TS\d+):/.exec(line);
        if (e) out.push(e[1] + ' ' + e[2]);
    }
    return out.sort();
}

/**
 * Per test file, relative to frontend/: its tests, the failed ones, whether it failed at import,
 * and (RC-61) each failed test with its class, timeout or assertion, against `testTimeout` ms.
 */
function vitestFiles(report, frontend, testTimeout = VITEST_TIMEOUT_DEFAULT) {
    if (!existsSync(report)) throw new Error('vitest wrote no report at ' + report);
    const j = JSON.parse(readFileSync(report, 'utf8'));
    const root = realpathSync(frontend);
    const files = {};
    for (const t of j.testResults || []) {
        const a = t.assertionResults || [];
        const failures = a.filter((x) => x.status === 'failed').map((x) => ({ test: x.fullName || x.title || '', class: failureClass(x, testTimeout) }));
        files[relative(root, t.name)] = { tests: a.length, failed: failures.length, importRed: t.status === 'failed' && a.length === 0, failures };
    }
    return files;
}

/**
 * RC-61, information only: `timeout` when a failed test's messages name vitest's test or hook
 * timeout, or when they start with vitest 4's `Error: STACK_TRACE_ERROR` (what its JSON reporter
 * writes for a test timeout, measured on 4.1.4) and the test ran at least testTimeout ms;
 * `assertion` otherwise. Hook timeouts are not measured on 4.1.4.
 */
function failureClass(x, testTimeout) {
    const messages = x.failureMessages || [];
    const text = messages.join('\n');
    if (/Test timed out in|Hook timed out in/.test(text)) return 'timeout';
    if (/^\s*Error: STACK_TRACE_ERROR/.test(messages[0] || '') && Number(x.duration) >= testTimeout) return 'timeout';
    return 'assertion';
}

/** RC-61: the failing tests of a run, per red file, with their class. */
function failuresOf(files) {
    const out = {};
    for (const k of Object.keys(files).sort()) if (files[k].failures && files[k].failures.length) out[k] = files[k].failures;
    return out;
}

/** RC-61: the testTimeout frontend/vitest.config.ts sets, else vitest's default. */
function vitestTimeout(frontend) {
    const p = join(frontend, 'vitest.config.ts');
    const m = existsSync(p) ? /\btestTimeout\s*:\s*(\d+)/.exec(readFileSync(p, 'utf8')) : null;
    return m ? Number(m[1]) : VITEST_TIMEOUT_DEFAULT;
}

/**
 * RC-61: a reader of the 1-minute load average, rounded to the hundredth, null when unreadable.
 * LANE_RUN_LOADAVG stubs it: `a,b,c` gives one value a reading, the last one repeated.
 */
function loadReader() {
    const stub = (process.env.LANE_RUN_LOADAVG || '').trim();
    const seq = stub === '' ? null : stub.split(',').map((x) => Number(x.trim()));
    let i = 0;
    const round = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : null);
    const read = () => round(seq ? seq[Math.min(i++, seq.length - 1)] : loadavg()[0]);
    // RC-63: the end of the before-suite reads the next value without taking it, so a stub keeps its RC-61 order.
    read.peek = () => round(seq ? seq[Math.min(i, seq.length - 1)] : loadavg()[0]);
    return read;
}

/** RC-57 rerun files that came back green, from a result.json `rerun` of either shape (the files before RC-61, an object after). */
function rerunGreenFiles(r) {
    if (Array.isArray(r)) return r;
    return r && r.outcome === 'green' ? r.files : [];
}

/** RC-59: the test files that are red, a failed test or red at import, sorted. */
function redFiles(files) {
    return Object.keys(files).filter((k) => files[k].failed > 0 || files[k].importRed).sort();
}

// ── the before-suite cache (RC-63) ──────────────────────────────────────────
// A direct merge's before-suite measures the receiving tip. Its result is kept under
// ~/.jjodel-lanes/board/suite-cache/<key>.json, the key computed from git objects of the tip
// (never the working tree), and a later before-suite on the same key reuses it. Everything at
// the root of the tip is keyed except the docs paths below, which no test reads (the lane's
// survey of P-2026-12-15-1530, docs/harness/gates.md); docs/log-inbox/ is keyed because
// laneTracking.test.ts reads every live inbox. The clock is keyed at the day, the engine by
// node, vitest and the nuXmv binary the oracle tests look for, the environment by the variables
// tests read as knobs.
const SUITE_CACHE_UNKEYED = ['docs/prompts', 'docs/claude-code-log.md', 'docs/claude-code-log-archive.md', 'docs/sessioni'];
// One live check a hit in SUITE_CHECK_RATE, one in SUITE_CHECK_RATE_LATE after SUITE_CHECK_TRUST agreeing checks.
const SUITE_CHECK_RATE = 4;
const SUITE_CHECK_RATE_LATE = 10;
const SUITE_CHECK_TRUST = 20;
const SUITE_CACHE_DAYS = 14;
const SUITE_CACHE_ENV = /^(JJODEL_|NUXMV$|OL_|OPSEM_|TLM_|NODE_|TZ$|LANG$|LC_|VITEST|CI$)/;
// Set per lane by launch (the lane's log, its offset, the lock holder): not knobs, never keyed.
const SUITE_CACHE_ENV_PER_LANE = ['JJODEL_LANE_LOG', 'JJODEL_LANE_LOG_FROM', 'LANE_RUN_LOCK_HOLDER'];
const suiteCacheDir = () => join(lanesRoot(), 'board', 'suite-cache');
// RC-64: a fenced path is keyed apart, its tree sha beside the base key, with the test files that
// read it. A tip whose base key matches a record and whose fenced shas differ is a partial hit: only
// the readers of the differing fences run live. One row a fence, the evidence line of each reader;
// laneRunSuiteCache.test.ts greps the test tree for readers and fails on one not listed here. A fence
// must be a root entry or a docs/ entry of the key, else its container still keys it (a miss, never wrong).
const SUITE_CACHE_FENCES = [
    { path: 'docs/log-inbox', readers: ['scripts/hooks/__tests__/laneTracking.test.ts'], evidence: ['laneTracking.test.ts:574 reads every live docs/log-inbox/*.md'] },
];
// Above this many fenced readers to run, a partial hit is a miss; LANE_RUN_SUITE_FENCE_MAX=<n> lowers it (the tests).
const SUITE_FENCE_MAX = 10;
const suiteFenceMax = () => (/^\d+$/.test(process.env.LANE_RUN_SUITE_FENCE_MAX || '') ? Number(process.env.LANE_RUN_SUITE_FENCE_MAX) : SUITE_FENCE_MAX);
const SUITE_RECORD_VERSION = 2;

const unkeyed = (p) => SUITE_CACHE_UNKEYED.some((x) => p === x || p.startsWith(x + '/'));

/**
 * The key of the before-suite of `top` at its HEAD, with its parts; null and the reason when
 * the working tree is not the commit (a tracked change, an untracked file under a keyed path,
 * an ignored test file vitest would pick up).
 */
function suiteCacheKey(top, scope) {
    const status = nonEmpty(git(top, ['status', '--porcelain', '--untracked-files=all']).out).map((l) => l.slice(3).replace(/^.* -> /, ''));
    const dirty = status.filter((p) => !unkeyed(p));
    if (dirty.length) return { key: null, reason: 'the tree is not its commit: ' + dirty.slice(0, 3).join(', ') };
    const ignoredTests = nonEmpty(git(top, ['ls-files', '--others', '--ignored', '--exclude-standard', '--', 'frontend/src', 'frontend/scripts']).out).filter((p) => /\.test\.tsx?$/.test(p));
    if (ignoredTests.length) return { key: null, reason: 'ignored test files on disk: ' + ignoredTests.slice(0, 3).join(', ') };
    const tip = git(top, ['rev-parse', 'HEAD']).out.trim();
    const entries = (rev, prefix) => nonEmpty(git(top, ['ls-tree', rev]).out).map((l) => {
        const [meta, name] = l.split('\t');
        return { path: prefix + name, sha: meta.split(' ')[2] };
    });
    let trees = entries(tip, '').filter((e) => e.path !== 'docs');
    const hasDocs = git(top, ['cat-file', '-e', tip + ':docs'], [0, 1, 128]).status === 0;
    if (hasDocs) trees.push(...entries(tip + ':docs', 'docs/').filter((e) => !unkeyed(e.path)));
    // RC-64: each fence's tree sha (null when absent) leaves the base and is compared on its own.
    const fenced = {};
    for (const fence of SUITE_CACHE_FENCES) {
        const r = git(top, ['rev-parse', '--verify', '--quiet', tip + ':' + fence.path], [0, 1, 128]);
        fenced[fence.path] = r.status === 0 ? r.out.trim() : null;
    }
    trees = trees.filter((e) => !(e.path in fenced));
    const config = git(top, ['rev-parse', '--verify', '--quiet', tip + ':frontend/vitest.config.ts'], [0, 1, 128]);
    const vitestPkg = join(top, 'frontend', 'node_modules', 'vitest', 'package.json');
    let vitestVersion = null;
    try {
        vitestVersion = JSON.parse(readFileSync(vitestPkg, 'utf8')).version || null;
    } catch {
        vitestVersion = null;
    }
    const nuxmv = process.env.NUXMV || join(homedir(), '.local', 'bin', 'nuXmv');
    const nuxmvStat = existsSync(nuxmv) ? statSync(nuxmv) : null;
    // The values are keyed by their hash only: result.json and the record carry the names, never a value.
    const envNames = Object.keys(process.env).filter((k) => SUITE_CACHE_ENV.test(k) && !SUITE_CACHE_ENV_PER_LANE.includes(k)).sort();
    const env = { names: envNames, sha: createHash('sha256').update(JSON.stringify(envNames.map((k) => [k, process.env[k]]))).digest('hex').slice(0, 16) };
    const branch = git(top, ['symbolic-ref', '--quiet', '--short', 'HEAD'], [0, 1, 128]).out.trim() || null;
    const parts = {
        tree: top, branch, tip, scope, day: stamp(clock()).date,
        trees: trees.sort((a, b) => (a.path < b.path ? -1 : 1)).map((e) => e.path + ' ' + e.sha),
        config: config.status === 0 ? config.out.trim() : null,
        engine: { node: process.version, vitest: vitestVersion, nuxmv: nuxmvStat ? nuxmvStat.size + ' ' + Math.round(nuxmvStat.mtimeMs) : null },
        env,
        // The fence table itself is in the base: a fence or a reader added or dropped misses.
        fences: SUITE_CACHE_FENCES.map((x) => [x.path, [...x.readers].sort()]),
        fenced,
    };
    // The tip itself is recorded, not keyed: a prompt commit changes it and nothing a test reads.
    const { tip: _tip, fenced: _fenced, ...based } = parts;
    const sha = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 40);
    const base = sha(based);
    return { key: sha({ base, fenced }), base, fenced, parts };
}

/**
 * RC-64: the record of `base` against the tip's fenced shas: `hit` when every fence agrees, `partial`
 * with the differing fences and the readers to run (those the scope expects), `miss` when there is no
 * usable record, the record's fences cannot be told, or the readers are more than SUITE_FENCE_MAX.
 */
function suiteLookup(base, key, fenced, expectedFiles) {
    const rec = readSuiteRecord(base, expectedFiles);
    if (!rec) return { kind: 'miss' };
    if (!rec.fenced || typeof rec.fenced !== 'object') return { kind: 'miss' };
    const paths = Object.keys(fenced).sort();
    if (Object.keys(rec.fenced).sort().join('\n') !== paths.join('\n')) return { kind: 'miss' };
    const differ = paths.filter((p) => rec.fenced[p] !== fenced[p]);
    if (differ.length === 0) return rec.key === key ? { kind: 'hit', rec } : { kind: 'miss' };
    const readers = new Set();
    for (const p of differ) {
        const fence = SUITE_CACHE_FENCES.find((x) => x.path === p);
        if (!fence) return { kind: 'miss' };
        for (const r of fence.readers) if (expectedFiles.includes(r)) readers.add(r);
    }
    if (readers.size > suiteFenceMax()) return { kind: 'miss' };
    return { kind: 'partial', rec, fenced: differ, ran: [...readers].sort() };
}

/** A vitest report with the entries of `files` taken from `overlay` instead of `base` (texts, relative to frontend/). */
function spliceReport(baseText, overlayText, files, frontend) {
    const root = realpathSync(frontend);
    const rel = (t) => relative(root, t.name);
    const b = JSON.parse(baseText);
    const o = JSON.parse(overlayText);
    b.testResults = [...(b.testResults || []).filter((t) => !files.includes(rel(t))), ...(o.testResults || []).filter((t) => files.includes(rel(t)))];
    return JSON.stringify(b);
}

/** Writes a complete record whole, after pruning the old ones. `source` is the suite that measured it, `before` or `after`. */
function writeSuiteRecord(k, id, scope, load, files, reportText, source, extra = {}) {
    const now = clock();
    pruneSuiteCache(now);
    mkdirSync(suiteCacheDir(), { recursive: true });
    writeJson(join(suiteCacheDir(), k.base + '.json'), {
        version: SUITE_RECORD_VERSION, key: k.key, base: k.base, fenced: k.fenced, promptId: id, at: now.toISOString(), source, scope, parts: k.parts, load,
        ...extra, complete: true, files, report: reportText,
    });
}

/** The test files a complete before-suite must hold: the scripts scope's list, else the tracked files of vitest's include. */
function suiteExpectedFiles(top, scope) {
    if (scope === 'scripts') return scriptsTests(top);
    return nonEmpty(git(top, ['ls-files', '--', 'frontend/src', 'frontend/scripts/gates', 'frontend/scripts/hooks']).out)
        .filter((p) => /^frontend\/(src\/.*\/__tests__\/.*|scripts\/(gates|hooks)\/__tests__\/.*)\.test\.ts$/.test(p) && !/\.perf\.test\.ts$/.test(p))
        .map((p) => p.slice('frontend/'.length))
        .sort();
}

/** A cached record, or null when absent, unreadable or incomplete (written whole, the run ended, every expected file in it). */
function readSuiteRecord(base, expectedFiles) {
    const p = join(suiteCacheDir(), base + '.json');
    if (!existsSync(p)) return null;
    try {
        const r = JSON.parse(readFileSync(p, 'utf8'));
        if (r.version !== SUITE_RECORD_VERSION || r.base !== base || r.complete !== true || typeof r.report !== 'string' || !r.files || typeof r.files !== 'object') return null;
        const report = JSON.parse(r.report);
        if (!Array.isArray(report.testResults)) return null;
        if (!expectedFiles.every((x) => r.files[x])) return null;
        return r;
    } catch {
        return null;
    }
}

/** Records older than SUITE_CACHE_DAYS (by their `at`, else unreadable) go, at write time. */
function pruneSuiteCache(now) {
    const dir = suiteCacheDir();
    if (!existsSync(dir)) return;
    for (const n of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
        const p = join(dir, n);
        let at = NaN;
        try {
            at = Date.parse(JSON.parse(readFileSync(p, 'utf8')).at);
        } catch {
            at = NaN;
        }
        if (!Number.isFinite(at) || now.getTime() - at > SUITE_CACHE_DAYS * 86400000) rmSync(p, { force: true });
    }
}

/** The draw of a live check on a hit: one in 4, one in 10 after 20 agreeing checks; LANE_RUN_SUITE_CHECK_DRAW=always|never fixes it (the tests). */
function suiteCheckDraw() {
    const fixed = process.env.LANE_RUN_SUITE_CHECK_DRAW;
    if (fixed === 'always') return { drawn: true, rate: null };
    if (fixed === 'never') return { drawn: false, rate: null };
    const p = join(suiteCacheDir(), 'checks.jsonl');
    const agreeing = existsSync(p) ? readFileSync(p, 'utf8').split('\n').filter((l) => l.includes('"outcome":"agree"')).length : 0;
    const rate = agreeing >= SUITE_CHECK_TRUST ? SUITE_CHECK_RATE_LATE : SUITE_CHECK_RATE;
    return { drawn: randomInt(rate) === 0, rate };
}

/** The files whose red state or test count differ between two before-suites, sorted. */
function suiteDifference(cached, live) {
    const keys = [...new Set([...Object.keys(cached), ...Object.keys(live)])].sort();
    const red = (x) => Boolean(x && (x.failed > 0 || x.importRed));
    return keys.filter((k) => !cached[k] || !live[k] || cached[k].tests !== live[k].tests || red(cached[k]) !== red(live[k]));
}

/**
 * RC-63: the before-suite of a direct merge, from the cache or live. `live` runs it and
 * returns its files, `liveFiles` runs the named files alone (report vitest-fenced.json),
 * `parse` reads a report; res.before records what happened: cache `hit`, `partial` (RC-64:
 * the base key matched, the readers of the differing fences ran live and replaced their entries),
 * `miss`, `not-written: load` (start or end above MAX_LOAD), `not-written: incomplete`, or
 * `off: <reason>` (--no-suite-cache, a tree that is not its commit), with the key, the load
 * and, on a drawn hit or partial hit, the live check. A live check that differs at load <= MAX_LOAD
 * deletes the record; under load it is inconclusive; either way the live result is used.
 */
function beforeSuite(plan, res, f, readLoad, live, liveFiles, parse, id) {
    const report = join(f.dir, 'vitest-before.json');
    const b = { cache: null, key: null, written: false, load: { start: res.load.before, end: null } };
    res.before = b;
    let k = null;
    if (plan.suiteCache === false) b.cache = 'off: --no-suite-cache';
    else {
        try {
            k = suiteCacheKey(plan.top, res.scope);
        } catch (err) {
            k = { key: null, reason: 'no key: ' + (err && err.message ? err.message : String(err)) };
        }
        if (k.key) {
            b.key = k.key;
            b.base = k.base;
            b.parts = k.parts;
        } else {
            b.cache = 'off: ' + k.reason;
            k = null;
        }
    }
    const expectedFiles = k ? suiteExpectedFiles(plan.top, res.scope) : [];
    const recordPath = k ? join(suiteCacheDir(), k.base + '.json') : null;
    let look = k ? suiteLookup(k.base, k.key, k.fenced, expectedFiles) : { kind: 'miss' };
    let cachedText = null;
    if (look.kind === 'partial') {
        // RC-64: the readers of the differing fences run live; their entries replace the record's.
        const ranFiles = look.ran.length ? liveFiles(look.ran) : {};
        if (look.ran.every((x) => ranFiles[x])) {
            cachedText = look.ran.length ? spliceReport(look.rec.report, readFileSync(join(f.dir, 'vitest-fenced.json'), 'utf8'), look.ran, join(plan.top, 'frontend')) : look.rec.report;
        } else look = { kind: 'miss' };
    } else if (look.kind === 'hit') cachedText = look.rec.report;
    if (cachedText !== null) {
        const rec = look.rec;
        Object.assign(b, { cache: look.kind, from: rec.promptId, source: rec.source, at: rec.at, check: null });
        if (look.kind === 'partial') Object.assign(b, { fenced: look.fenced, ran: look.ran });
        writeFileSync(report, cachedText);
        const cached = parse(report);
        const draw = suiteCheckDraw();
        if (!draw.drawn) return cached;
        const files = live();
        b.load.end = readLoad.peek();
        const differ = suiteDifference(cached, files);
        const low = [b.load.start, b.load.end].every((x) => x !== null && x <= MAX_LOAD);
        const outcome = differ.length === 0 ? 'agree' : low ? 'differ' : 'inconclusive';
        b.check = { outcome, rate: draw.rate, files: differ.slice(0, 20) };
        mkdirSync(suiteCacheDir(), { recursive: true });
        appendFileSync(join(suiteCacheDir(), 'checks.jsonl'), JSON.stringify({
            at: clock().toISOString(), promptId: id, key: b.key, cache: b.cache, from: rec.promptId, outcome, files: differ.slice(0, 20), load: b.load,
        }) + '\n');
        if (outcome === 'differ') {
            rmSync(recordPath, { force: true });
            b.deleted = true;
            const line = 'suite-cache: the live check differs from the record of ' + rec.promptId + ' on ' + differ.slice(0, 5).join(', ') + '; record ' + k.base + ' deleted, the live result used';
            b.warning = line;
            console.log(JSON.stringify({ type: 'system', subtype: 'suite-cache', prompt_id: id, warning: line }));
        }
        return files;
    }
    if (k) b.cache = 'miss';
    const files = live();
    b.load.end = readLoad.peek();
    if (!k) return files;
    if ([b.load.start, b.load.end].some((x) => x === null || x > MAX_LOAD)) {
        b.cache = 'not-written: load';
        return files;
    }
    if (!existsSync(report) || expectedFiles.some((x) => !files[x])) {
        b.cache = 'not-written: incomplete';
        return files;
    }
    writeSuiteRecord(k, id, res.scope, b.load, files, readFileSync(report, 'utf8'), 'before');
    b.written = true;
    return files;
}

/**
 * RC-64: the after-suite of a direct merge measures the merge commit, which is the next merge's
 * receiving tip but for its closure commit. `start` keys it before the run (null and the reason
 * when the cache is off or the tree is not its commit); `finish` writes the record when the
 * after-suite was complete and its load at start and end at most MAX_LOAD, whatever the gate
 * says, folding in the rerun's files that came back green alone at a load at most MAX_LOAD.
 */
function afterSuiteRecord(plan, res) {
    const a = { cache: null, key: null, base: null, written: false, folded: [] };
    res.afterRecord = a;
    let k = null;
    let expectedFiles = [];
    return {
        start() {
            if (plan.suiteCache === false) {
                a.cache = 'off: --no-suite-cache';
                return;
            }
            try {
                k = suiteCacheKey(plan.top, res.scope);
            } catch (err) {
                k = { key: null, reason: 'no key: ' + (err && err.message ? err.message : String(err)) };
            }
            if (!k.key) {
                a.cache = 'off: ' + k.reason;
                k = null;
                return;
            }
            Object.assign(a, { key: k.key, base: k.base });
            expectedFiles = suiteExpectedFiles(plan.top, res.scope);
        },
        finish(id, report, after, rerun) {
            if (!k || !after) return;
            const load = { start: res.load.afterStart, end: res.load.afterEnd };
            if ([load.start, load.end].some((x) => x === null || x > MAX_LOAD)) {
                a.cache = 'not-written: load';
                return;
            }
            if (!existsSync(report) || expectedFiles.some((x) => !after[x])) {
                a.cache = 'not-written: incomplete';
                return;
            }
            let files = after;
            let text = readFileSync(report, 'utf8');
            // RC-57/RC-61 corrections: a file the rerun ran green alone, at a load at most MAX_LOAD at its start and end, replaces the after-suite's entry.
            if (rerun && rerun.alone && [rerun.loadStart, rerun.loadEnd].every((x) => x !== null && x <= MAX_LOAD)) {
                // The RC-57 test of one file: no failure, not red at import, and the expected test count.
                const green = Object.keys(rerun.alone).filter((x) => rerun.alone[x].failed === 0 && !rerun.alone[x].importRed && rerun.alone[x].tests > 0 &&
                    (!rerun.expected[x] || rerun.expected[x].tests === rerun.alone[x].tests)).sort();
                if (green.length) {
                    text = spliceReport(text, readFileSync(rerun.report, 'utf8'), green, join(plan.top, 'frontend'));
                    files = { ...after };
                    for (const x of green) files[x] = rerun.alone[x];
                    a.folded = green;
                }
            }
            writeSuiteRecord(k, id, res.scope, load, files, text, 'after', { folded: a.folded });
            a.cache = 'written';
            a.written = true;
        },
    };
}

/**
 * RC-59: `scripts` when no file the incoming side changed since the base sits
 * under frontend/ outside frontend/scripts/ (no product code, no frontend
 * config or package), `full` otherwise.
 */
function mergeScope(top, base, incomingTip) {
    const files = nonEmpty(git(top, ['diff', '--name-only', base, incomingTip]).out);
    return files.some((p) => p.startsWith('frontend/') && !p.startsWith('frontend/scripts/')) ? 'full' : 'scripts';
}

/** RC-59: the tracked test files under frontend/scripts/ of the tree as it is, relative to frontend/, without the wall-clock budgets. */
function scriptsTests(top) {
    return nonEmpty(git(top, ['ls-files', '--', 'frontend/scripts']).out)
        .filter((p) => /\.test\.tsx?$/.test(p) && !/\.perf\.test\.tsx?$/.test(p))
        .map((p) => p.slice('frontend/'.length))
        .sort();
}

/**
 * RC-59: the checks check:docs printed as failing (`FAIL  Check <id> — ...`), by
 * their id, sorted; null when it exited non-zero and named none.
 */
function failingDocChecks(r) {
    const ids = new Set();
    for (const line of r.text.split('\n')) {
        const m = /^FAIL {2}Check (.+)$/.exec(line);
        if (m) ids.add(m[1].split(' — ')[0].trim());
    }
    if (r.code !== 0 && ids.size === 0) return null;
    return [...ids].sort();
}

/** Atomic, like exit.txt: status never reads half a file. */
function writeJson(path, value) {
    writeFileSync(path + '.tmp', JSON.stringify(value, null, 1) + '\n');
    renameSync(path + '.tmp', path);
}

/** lstat, or null when nothing is at the path (a dangling link is something). */
function lstatOf(path) {
    try {
        return lstatSync(path);
    } catch {
        return null;
    }
}

/**
 * The shared node_modules of P14, never a hard-coded path: the target of the
 * receiving tree's own frontend/node_modules link, else the main worktree's
 * frontend/node_modules (the first of `git worktree list`); null when neither is there.
 */
function sharedModules(top) {
    const own = join(top, 'frontend', 'node_modules');
    const st = lstatOf(own);
    if (st && st.isSymbolicLink() && existsSync(own)) return resolve(dirname(own), readlinkSync(own));
    const main = worktrees(top)[0];
    const there = main ? join(main.path, 'frontend', 'node_modules') : null;
    return there && existsSync(there) ? there : null;
}

/**
 * P14 before the gates of a tree (ticket of 2026-10-02, docs/log-inbox/merge-gate.md:
 * a lane removed its temporary link, and the incoming vitest of the next direct
 * merge found no vitest): a missing frontend/node_modules is linked to the shared
 * one, the link removed after the gates; a directory, or a link elsewhere, is left alone.
 */
function linkModules(tree, shared) {
    const path = join(tree, 'frontend', 'node_modules');
    const st = lstatOf(path);
    if (!st) {
        if (!shared) return { tree, state: 'missing', detail: 'missing, with no shared node_modules to link to' };
        symlinkSync(shared, path);
        return { tree, state: 'created', target: shared };
    }
    if (!shared || (existsSync(path) && realpathSync(path) === realpathSync(shared))) return { tree, state: 'present' };
    return { tree, state: 'left', detail: st.isSymbolicLink() ? 'a link to ' + readlinkSync(path) + ', not to ' + shared : 'a directory, not a link to ' + shared };
}

/** The line a tree whose node_modules was not already the shared one leaves in the commit body and the summary. */
function modulesLine(x) {
    const path = join(x.tree, 'frontend', 'node_modules');
    if (x.state === 'created') return 'node_modules: ' + path + ' was missing; linked to ' + x.target + ' for the gates, the link removed after them (P14).';
    return 'node_modules: ' + path + ' left as it is: ' + x.detail + ' (P14).';
}

/** The measured body with the node_modules lines above its Model trailer. */
function withModules(message, records) {
    const lines = records.filter((x) => x.state !== 'present').map(modulesLine);
    const at = message.lastIndexOf('\n\nModel: ');
    if (!lines.length || at === -1) return message;
    return message.slice(0, at) + '\n' + lines.join('\n') + message.slice(at);
}

// The shared lane board, the launchd agent io.jjodel.lane-board, keeps the module
// it loaded until restarted (P-2026-10-18-1752: a Kind badge merged at 15:16 did
// not show on 4700 until a hand restart at 17:38).
const BOARD_LABEL = 'io.jjodel.lane-board';
const BOARD_DIR = 'frontend/scripts/lane-board/';
const BOARD_POLL_MS = 500;

/** The status code of GET <url>, 0 when nothing answers. */
function urlStatus(url) {
    return new Promise((res) => {
        const req = httpGet(url, { timeout: 2000 }, (r) => {
            r.resume();
            res(r.statusCode || 0);
        });
        req.on('timeout', () => req.destroy());
        req.on('error', () => res(0));
    });
}

/** The script path among the ProgramArguments of a launchd plist: the lane-board.mjs one, else the first .mjs; null when none. */
function plistScript(text) {
    const m = /<key>\s*ProgramArguments\s*<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(text);
    if (!m) return null;
    const args = [...m[1].matchAll(/<string>([\s\S]*?)<\/string>/g)].map((x) => x[1].trim());
    return args.find((a) => a.endsWith('/lane-board.mjs')) ?? args.find((a) => a.endsWith('.mjs')) ?? null;
}

/**
 * The agent's plist, the launchctl call and the /api probe, injectable:
 * LANE_RUN_BOARD_PLIST, LANE_RUN_LAUNCHCTL, LANE_RUN_BOARD_URL and
 * LANE_RUN_BOARD_WAIT_MS stand in for them (the tests never touch the real agent).
 */
function boardDeps() {
    const env = process.env;
    const url = env.LANE_RUN_BOARD_URL || 'http://localhost:4700/api';
    return {
        plist: env.LANE_RUN_BOARD_PLIST || join(homedir(), 'Library', 'LaunchAgents', BOARD_LABEL + '.plist'),
        url,
        waitMs: Number(env.LANE_RUN_BOARD_WAIT_MS) || 30000,
        kickstart: () => {
            const bin = env.LANE_RUN_LAUNCHCTL || onPath('launchctl', ['/bin/launchctl']);
            if (!bin) return { code: 1, stderr: 'launchctl is neither on the PATH nor in /bin' };
            const r = spawnSync(bin, ['kickstart', '-k', 'gui/' + process.getuid() + '/' + BOARD_LABEL], { encoding: 'utf8', timeout: 15000 });
            return { code: r.error || r.status === null ? 1 : r.status, stderr: r.stderr || (r.error ? r.error.message : '') };
        },
        probe: () => urlStatus(url),
    };
}

/**
 * The board after a merge commit that changes frontend/scripts/lane-board/:
 * restarted when the plist runs the board of `top`, then /api waited for.
 * Never throws; the state goes to result.json and one summary line.
 */
async function restartBoard(top, deps = boardDeps()) {
    try {
        if (!existsSync(deps.plist)) return { state: 'no-agent', detail: 'no ' + deps.plist };
        const script = plistScript(readFileSync(deps.plist, 'utf8'));
        if (!script) return { state: 'failed', detail: 'no script path in the ProgramArguments of ' + deps.plist };
        const real = (p) => (existsSync(p) ? realpathSync(p) : resolve(p));
        const rel = relative(real(top), real(script));
        if (rel === '' || rel.startsWith('..') || rel.startsWith('/')) return { state: 'not-running-here', script };
        const started = Date.now();
        const k = deps.kickstart();
        if (k.code !== 0) return { state: 'failed', script, detail: nonEmpty(k.stderr)[0] || 'launchctl kickstart exit ' + k.code };
        while (Date.now() - started < deps.waitMs) {
            if ((await deps.probe()) === 200) return { state: 'restarted', script, seconds: Math.round((Date.now() - started) / 100) / 10 };
            await sleep(BOARD_POLL_MS);
        }
        return { state: 'failed', script, detail: deps.url + ' did not answer 200 within ' + deps.waitMs / 1000 + ' s of the kickstart' };
    } catch (err) {
        return { state: 'failed', detail: err && err.message ? err.message : String(err) };
    }
}

/** The one line the board leaves in the summary. */
function boardLine(b) {
    if (b.state === 'restarted') return 'board: restarted ' + BOARD_LABEL + ' (' + b.script + '), /api answered 200 after ' + b.seconds + ' s.';
    if (b.state === 'not-running-here') return 'board: not restarted, the agent runs ' + b.script + ', not this tree.';
    if (b.state === 'no-agent') return 'board: not restarted, no launchd agent here (' + b.detail + ').';
    return 'board: restart failed: ' + b.detail;
}

/**
 * The detached worker of a direct merge: the template's steps 4 to 7 without a
 * session. Its stdout is the lane's log.jsonl, so it prints events only.
 */
/**
 * RC-57: inside the tree lock, after a green merge commit, a prompt log above ROTATE_ABOVE entries
 * rotates in one docs-only commit (`log:rotate -- --fold --rotate --write`), then check:addonly and
 * check:docs on it. A refusal or a red check undoes the rotation and leaves the merge as it is.
 */
function rotateAtMerge(plan, res, run, frontend) {
    const LOG = 'docs/claude-code-log.md';
    const shown = git(plan.top, ['show', 'HEAD:' + LOG], [0, 128]);
    if (shown.status !== 0) return null;
    const entries = shown.out.split('\n').filter((l) => LOG_ENTRY.test(l)).length;
    if (entries <= ROTATE_ABOVE) return null;
    const isLog = (p) => p === LOG || p === 'docs/claude-code-log-archive.md' || INBOX_FILE.test(p);
    const changed = () => nonEmpty(git(plan.top, ['status', '--porcelain', '--untracked-files=all']).out).map((l) => l.slice(3)).filter(isLog);
    const tail = (text) => nonEmpty(text).slice(-5).join(' | ');
    const undo = () => {
        for (const p of changed()) {
            if (git(plan.top, ['cat-file', '-e', 'HEAD:' + p], [0, 128]).status === 0) git(plan.top, ['checkout', 'HEAD', '--', p]);
            else rmSync(join(plan.top, p), { force: true });
        }
    };
    const r = run('log-rotate', frontend, ['run', 'log:rotate', '--', '--fold', '--rotate', '--write']);
    const files = changed();
    if (r.code !== 0 || !files.length) {
        undo();
        return { state: 'refused', entries, reason: r.code !== 0 ? 'log:rotate exit ' + r.code + ': ' + tail(r.text) : 'log:rotate changed no log file' };
    }
    git(plan.top, ['add', '--', ...files]);
    git(plan.top, ['commit', '-q', '-m', 'docs: rotate the prompt log at merge (' + plan.promptId + ')', '-m', 'Model: none (lane-run merge --direct)', '--', ...files]);
    const commit = git(plan.top, ['rev-parse', 'HEAD']).out.trim();
    for (const check of ['check:addonly', 'check:docs']) {
        const c = run('rotation-' + check.replace(':', '-'), frontend, ['run', check]);
        if (c.code !== 0) {
            git(plan.top, ['reset', '-q', '--hard', res.merge]);
            return { state: 'refused', entries, reason: check + ' exit ' + c.code + ' on the rotation commit, undone: ' + tail(c.text) };
        }
    }
    return { state: 'rotated', entries, commit, files };
}

/**
 * RC-57: the push of a green direct merge, from this process, never --force: `git push origin <b>`
 * per branch of the plan decided in the foreground, then the remote head by ls-remote. push.txt
 * holds one line per branch, or the one reason nothing was pushed.
 */
function pushAfterMerge(plan, f) {
    const p = plan.push || { state: 'skipped', reason: 'direct.json holds no push plan', branches: [] };
    const out = { state: p.state, lines: [], pushed: [] };
    if (p.state === 'skipped') out.lines.push('skipped: ' + p.reason);
    else if (p.state === 'refused') out.lines.push('refused (exit 2): ' + p.reason);
    else if (git(plan.top, ['remote', 'get-url', 'origin'], [0, 2, 128]).status !== 0) {
        out.state = 'skipped';
        out.lines.push('skipped: no remote origin');
    } else {
        out.state = 'pushed';
        const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
        for (const b of p.branches) {
            const r = spawnSync('git', ['push', 'origin', b], { cwd: plan.top, env, encoding: 'utf8' });
            if (r.error || r.status !== 0) {
                out.state = 'failed';
                out.lines.push('failed (exit ' + (r.status === null ? 1 : r.status) + '): git push origin ' + b + ': ' + nonEmpty(r.stderr || (r.error && r.error.message) || '').slice(0, 4).join(' | '));
                break;
            }
            const sha = (git(plan.top, ['ls-remote', 'origin', 'refs/heads/' + b]).out.split(/\s/)[0] || '').trim();
            out.pushed.push({ branch: b, sha });
            out.lines.push('pushed ' + b + ' ' + sha);
        }
    }
    writeFileSync(join(f.dir, 'push.txt'), out.lines.join('\n') + '\n');
    return out;
}

// ── RC-62, RC-71: push after a resolve and after a closed session merge, each push recorded ──

/** The size of RC-62's trial, kept as the `max` of a new record; since RC-71 it caps nothing. */
const PUSH_TRIAL_MAX = 10;
const pushTrialFile = () => join(lanesRoot(), 'board', 'push-trial.json');

/** The record, or null when the file is unreadable (RC-71: then the push goes on and the record is not written). */
function readPushTrial() {
    const p = pushTrialFile();
    if (!existsSync(p)) return { schema: 1, max: PUSH_TRIAL_MAX, pushes: [] };
    try {
        const j = JSON.parse(readFileSync(p, 'utf8'));
        return Array.isArray(j.pushes) ? j : null;
    } catch {
        return null;
    }
}

/**
 * Appends the push to the record, a log since RC-71 (no cap; the re-measure counts pushes by path).
 * The record never blocks a push: unreadable or unwritable, it is left as it is and one line says so,
 * in out.lines and in push.txt, before the caller writes the result.
 */
function recordPushTrial(id, path, out, f) {
    const t = readPushTrial();
    let why = t === null ? 'is unreadable' : null;
    if (t !== null) {
        try {
            t.pushes.push({ promptId: id, at: ledgerTime(clock()), path, state: out.state, pushed: out.pushed, lines: out.lines });
            mkdirSync(dirname(pushTrialFile()), { recursive: true });
            writeJson(pushTrialFile(), t);
        } catch (e) {
            why = 'could not be written: ' + ((e && e.message) || e);
        }
    }
    if (why === null) return;
    const line = 'record: not written, ' + pushTrialFile() + ' ' + why + '; the push stands (RC-71)';
    out.lines.push(line);
    appendFileSync(join(f.dir, 'push.txt'), line + '\n');
}

/** RC-19 at the time of the command: a session never pushes, not even through lane-run. */
const inSession = () => process.env.CLAUDECODE === '1' || Boolean(process.env.JJODEL_LANE_LOG);

/**
 * resolve on a direct merge: when its only red gate was vitest and the merge commit stands, the
 * push the green path would have made (pushAfterMerge on the plan of direct.json, so the same refs,
 * the same PUSH_POLICY refusals and the merge's --no-push); any other red gate pushes nothing and
 * says so. push.txt and result.json `push` written; the record logs it (RC-71).
 */
function resolvePush(id, f) {
    const resPath = join(f.dir, 'result.json');
    let res;
    try {
        res = JSON.parse(readFileSync(resPath, 'utf8'));
    } catch {
        console.log('push: none: ' + id + ' has no readable result.json');
        return null;
    }
    const red = (res.gates || []).filter((g) => !g.ok).map((g) => g.name);
    if (!res.merge || red.length !== 1 || red[0] !== 'vitest') {
        console.log('push: none: resolve pushes only a direct merge whose one red gate was vitest; ' + (res.merge ? 'red gates: ' + (red.join(', ') || 'none') : 'no merge commit') + ' (RC-62)');
        return null;
    }
    const plan = JSON.parse(readFileSync(join(f.dir, 'direct.json'), 'utf8'));
    if (inSession()) plan.push = { state: 'refused', reason: 'lane-run runs inside a Claude Code session; a session never pushes (RC-19, RC-57)', branches: [] };
    const out = pushAfterMerge(plan, f);
    if (out.state === 'pushed' || out.state === 'failed') recordPushTrial(id, 'resolve', out, f);
    res.push = out;
    writeJson(resPath, res);
    for (const line of out.lines) console.log('push: ' + line);
    return out;
}

/** The merge a session lane ran: merge.json of merge --launch, else the title of the rendered prompt; null for any other lane. */
function sessionMerge(f, id) {
    try {
        return JSON.parse(readFileSync(join(f.dir, 'merge.json'), 'utf8'));
    } catch {
        // a merge prompt started by hand
    }
    const p = findLanePrompt(f, id);
    if (!p) return null;
    const text = readFileSync(p, 'utf8');
    if (!/^Lane:\s*full \(merge\b/m.test(promptParts(text).header)) return null;
    const into = /^# Prompt: merge (\S+) into (\S+)\s*$/m.exec(text);
    if (into) return { mode: 'into', branch: into[1], trunk: into[2], noPush: false };
    const takes = /^# Prompt: (\S+) takes the trunk\b/m.exec(text);
    return takes ? { mode: 'trunk-into', branch: takes[1], trunk: DEFAULT_TRUNK, noPush: false } : null;
}

/**
 * go on a merge lane that ran as a session: the push, decided now in the foreground (pushPlan's
 * refusals), written to go-push.json; the wrapper hands the exit to after-exit, which
 * pushes once the GO's run ends on `Outcome: done`, after the closure commit.
 * RC-73: it pushes only over the tip the session left at its hard stop (exit-head.txt, written by
 * the wrapper): a commit that landed on the tree after it was seen by no gate of this merge, so
 * nothing is planned and one line names it. No lane run is alive between the hard stop and go,
 * and the GO's own run holds the RC-56 lock of a trunk tree (RC-62), so its commits are its own.
 */
function planGoPush(id, f) {
    const m = sessionMerge(f, id);
    if (!m) return;
    const tree = readTrim(f.worktree);
    const plan = pushPlan(m);
    if (plan.state === 'planned') {
        const tip = readTrim(f.exitHead);
        const head = tree && existsSync(tree) ? git(tree, ['rev-parse', 'HEAD']).out.trim() : null;
        if (!tip) {
            console.log('push: tip guard: no exit-head.txt in the lane folder (a run launched before RC-73): the push goes as RC-62 planned it');
        } else if (head !== tip) {
            console.log('push: none: the GO of a session merge pushes only over the tip the session left at its hard stop, ' + tip.slice(0, 9) + '; ' + (tree || 'the tree') + ' is at ' + (head || 'none').slice(0, 9) + ', and no gate of this merge saw what came after it (RC-73)');
            return;
        }
    }
    writeFileSync(join(f.dir, 'go-push.json'), JSON.stringify({ top: tree, merge: m, push: plan, at: ledgerTime(clock()) }) + '\n');
    console.log('push: ' + (plan.state === 'planned' ? 'after the closure commit (Outcome: done), origin ' + plan.branches.join(' ') : plan.state + ': ' + plan.reason) + ' (RC-62)');
}

/** after-exit: the push go-push.json plans, once the run ended on `Outcome: done`; push.txt and push.json written. */
function goPushAfterExit(id, f) {
    const p = join(f.dir, 'go-push.json');
    if (!existsSync(p)) return;
    let g;
    try {
        g = JSON.parse(readFileSync(p, 'utf8'));
    } catch {
        return;
    }
    const s = laneState(f, DEFAULT_LIMIT_MINUTES);
    const m = s.outcome === null ? null : OUTCOME.exec(s.outcome);
    if (!m || m[1] !== 'done') {
        console.log(new Date().toISOString() + ' ' + id + ': push waits for Outcome: done (' + (s.outcome || s.fate || 'none') + ')');
        return;
    }
    const out = pushAfterMerge({ top: g.top, push: g.push }, f);
    if (out.state === 'pushed' || out.state === 'failed') recordPushTrial(id, 'go', out, f);
    writeJson(join(f.dir, 'push.json'), { ...g, pushedAt: new Date().toISOString(), push: out });
    unlinkSync(p);
    console.log(new Date().toISOString() + ' ' + id + ': ' + out.lines.map((x) => 'push: ' + x).join('; '));
}

// ── RC-62: install-hooks, the pre-commit hook of the RC-56 lock in the common git dir ──

const HOOK_SOURCE = join(dirname(SELF), 'hooks', 'git', 'pre-commit.mjs');
const HOOK_SCRIPT = 'jjodel-pre-commit.mjs';

function hookShim() {
    return '#!/bin/sh\n' +
        '# ' + HOOK_MARK + ': written by `lane-run install-hooks` (RC-62), rewritten by it; do not edit.\n' +
        '# Fails open: no node, or a crash of the script, lets the commit through; only a refusal stops it.\n' +
        'node=$(command -v node 2>/dev/null) || exit 0\n' +
        '"$node" "$(dirname "$0")/' + HOOK_SCRIPT + '"\n' +
        '[ $? -eq ' + REFUSED_EXIT + ' ] && exit 1\n' +
        'exit 0\n';
}

/** The hooks folder of the repository of `cwd` (core.hooksPath honoured; the common git dir for every worktree), and the state of the hook there. */
function hookCheck(cwd) {
    const r = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-path', 'hooks'], { cwd, encoding: 'utf8' });
    if (r.status !== 0) return { state: 'no-repo', dir: null, shim: null, script: null };
    const dir = r.stdout.trim();
    const shim = join(dir, 'pre-commit');
    const script = join(dir, HOOK_SCRIPT);
    if (!existsSync(shim)) return { state: 'missing', dir, shim, script };
    const text = readFileSync(shim, 'utf8');
    if (!text.includes(HOOK_MARK)) return { state: 'foreign', dir, shim, script };
    const fresh = text === hookShim() && existsSync(script) && readFileSync(script, 'utf8') === readFileSync(HOOK_SOURCE, 'utf8');
    return { state: fresh ? 'ok' : 'outdated', dir, shim, script };
}

/** One warning line from merge and start when the hook is not installed as this script would install it; never refuses. */
function hookWarning(cwd) {
    try {
        const c = hookCheck(cwd);
        if (c.state === 'ok' || c.state === 'no-repo') return;
        console.log('hooks: check failed (' + c.state + '): the RC-56 pre-commit hook in ' + c.dir + ' is not the one lane-run installs; the lock does not hold for other committers until `lane-run install-hooks` (RC-62)');
    } catch {
        // a warning never stops the command
    }
}

/** install-hooks [--check]: installs or verifies the hook; never overwrites a pre-commit it did not write. */
function installHooks(rest) {
    const check = rest.includes('--check');
    if (rest.some((a) => a !== '--check')) refuse('usage: lane-run install-hooks [--check]');
    const c = hookCheck(process.cwd());
    if (c.state === 'no-repo') refuse('not inside a git repository: ' + process.cwd());
    if (check) {
        console.log('hooks: ' + c.state + ' ' + c.shim);
        return c.state === 'ok' ? 0 : 1;
    }
    if (c.state === 'foreign') refuse(c.shim + ' is a pre-commit hook lane-run did not write (no `' + HOOK_MARK + '` line): left as it is; merge it by hand or move it aside, then run install-hooks again');
    if (c.state === 'ok') {
        console.log('hooks: up to date ' + c.shim);
        return 0;
    }
    mkdirSync(c.dir, { recursive: true });
    writeFileSync(c.script + '.tmp', readFileSync(HOOK_SOURCE, 'utf8'));
    renameSync(c.script + '.tmp', c.script);
    writeFileSync(c.shim + '.tmp', hookShim(), { mode: 0o755 });
    chmodSync(c.shim + '.tmp', 0o755);
    renameSync(c.shim + '.tmp', c.shim);
    console.log('hooks: ' + (c.state === 'missing' ? 'installed ' : 'updated ') + c.shim + ' and ' + c.script);
    return 0;
}

async function directRun(idArg) {
    const id = checkId(idArg);
    const f = laneFiles(id);
    const plan = JSON.parse(readFileSync(join(f.dir, 'direct.json'), 'utf8'));
    const res = {
        kind: 'direct', mode: plan.mode, promptId: id, branch: plan.branch, trunk: plan.trunk, tree: plan.top, tag: plan.tag,
        promptCommit: plan.promptCommit, merge: null, union: Object.keys(plan.union), gates: [], ok: false, outcome: 'blocked',
        reason: null, port3001: null, closure: null, nodeModules: [], board: null, rerun: null, rotation: null, push: null,
        scope: null, reds: { vitest: null, checkDocs: null },
        load: { before: null, afterStart: null, afterEnd: null }, failures: { before: null, after: null, rerun: null },
        before: null, afterRecord: null, slot: { waits: [] },
    };
    const readLoad = loadReader();
    console.log(JSON.stringify({ type: 'system', subtype: 'direct', prompt_id: id }));
    try {
        const npm = findNpm();
        const frontend = join(plan.top, 'frontend');
        // P14: every tree a gate runs in has its node_modules before the first gate, one record each.
        const shared = sharedModules(plan.top);
        const gateTrees = [plan.top, ...(plan.incomingTests.length && plan.incomingTree !== plan.top ? [plan.incomingTree] : [])];
        for (const tree of gateTrees) res.nodeModules.push(linkModules(tree, shared));
        const run = (name, cwd, args) => {
            const log = join(f.dir, 'gate-' + name + '.log');
            const fd = openSync(log, 'w');
            const r = spawnSync(npm, args, { cwd, stdio: ['ignore', fd, fd] });
            closeSync(fd);
            return { code: r.error || r.status === null ? 1 : r.status, text: readFileSync(log, 'utf8') };
        };
        const testTimeout = vitestTimeout(frontend);
        // RC-67: a suite runs holding the machine-wide suite slot, taken after the RC-56 tree lock; a wait is recorded.
        const slotted = (name, fn) => {
            const slot = takeSuiteSlot(id, plan.top, name);
            if (slot.wait) res.slot.waits.push(slot.wait);
            try {
                return fn();
            } finally {
                slot.release(readLoad.peek());
            }
        };
        const vitest = (name, cwd, files, extra = []) => {
            const report = join(f.dir, 'vitest-' + name + '.json');
            run('vitest-' + name, cwd, ['run', 'test', '--', ...files, '--reporter=json', '--outputFile=' + report, ...extra]);
            return vitestFiles(report, cwd, testTimeout);
        };
        // RC-59: a merge whose files touch nothing under frontend/ outside frontend/scripts/ runs the
        // frontend/scripts test files of the tree, before and after; any other merge the full suite.
        res.scope = mergeScope(plan.top, plan.base, plan.incomingTip);
        const suite = (name) => {
            if (res.scope === 'full') return slotted(name, () => vitest(name, frontend, []));
            const files = scriptsTests(plan.top);
            return files.length ? slotted(name, () => vitest(name, frontend, files, ['--passWithNoTests'])) : {};
        };

        // Before the merge: the receiving tip's type errors, tests and check:docs, and the incoming side's changed test files.
        const typesBefore = typeErrors(run('typecheck-before', frontend, ['run', 'typecheck']).text);
        // RC-61: the load the tip's reds are measured under, recorded, not gated.
        res.load.before = readLoad();
        // RC-63: a complete record on the tip's key replaces the before-suite; one hit in 4 runs it live anyway.
        const expected = beforeSuite(plan, res, f, readLoad, () => suite('before'), (files) => (files.length > SLOT_RERUN_FILES ? slotted('fenced', () => vitest('fenced', frontend, files)) : vitest('fenced', frontend, files)), (report) => vitestFiles(report, frontend, testTimeout), id);
        // RC-59: the receiving tip's own red files, measured before the incoming side's run replaces any entry.
        const tipRed = redFiles(expected);
        res.failures.before = failuresOf(expected);
        const docsBefore = failingDocChecks(run('check-docs-before', frontend, ['run', 'check:docs']));
        if (plan.incomingTests.length) {
            const incoming = slotted('incoming', () => vitest('incoming', join(plan.incomingTree, 'frontend'), plan.incomingTests, ['--passWithNoTests']));
            for (const p of plan.incomingTests) {
                if (incoming[p]) expected[p] = incoming[p];
                else delete expected[p];
            }
        }
        for (const p of plan.deletedTests) delete expected[p];

        // The merge: --no-ff of the measured tip, the union files written, the probes on the index.
        git(plan.top, ['merge', '--no-ff', '--no-commit', plan.incomingTip], [0, 1]);
        const unmerged = nonEmpty(git(plan.top, ['diff', '--name-only', '--diff-filter=U']).out);
        const stray = unmerged.filter((p) => !(p in plan.union));
        if (stray.length) {
            git(plan.top, ['merge', '--abort']);
            throw new Error('conflicts the measurement did not show, merge aborted: ' + stray.join(', '));
        }
        for (const p of unmerged) {
            writeFileSync(join(plan.top, p), plan.union[p]);
            git(plan.top, ['add', '--', p]);
        }
        const failed = failedProbes(plan.probes, (p) => {
            const r = git(plan.top, ['show', ':' + p], [0, 128]);
            return r.status === 0 ? r.out : '';
        });
        if (failed.length) {
            git(plan.top, ['merge', '--abort']);
            throw new Error('probes on the index, merge aborted: ' + failed.join('; '));
        }
        const messageFile = join(f.dir, 'merge-message.txt');
        writeFileSync(messageFile, withModules(plan.message, res.nodeModules));
        git(plan.top, ['commit', '-q', '-F', messageFile]);
        res.merge = git(plan.top, ['rev-parse', 'HEAD']).out.trim();

        // The gates of the template on the merge commit, every one of them, no fail-fast.
        let rerunCandidates = [];
        // RC-64: the after-suite measures the next merge's receiving tip; keyed before it runs, written after the rerun.
        const afterRecord = afterSuiteRecord(plan, res);
        let afterFiles = null;
        let rerunRun = null;
        for (const name of GATES) {
            if (name === 'typecheck') {
                const after = typeErrors(run(name, frontend, ['run', 'typecheck']).text);
                const added = after.filter((e, i, xs) => xs.indexOf(e) === i && after.filter((x) => x === e).length > typesBefore.filter((x) => x === e).length);
                const gone = typesBefore.filter((e, i, xs) => xs.indexOf(e) === i && typesBefore.filter((x) => x === e).length > after.filter((x) => x === e).length);
                const ok = added.length === 0 && gone.length === 0;
                res.gates.push({ name, ok, detail: after.length + ' errors' + (ok ? ', the receiving tip\'s set' : '; new: ' + (added.join(', ') || 'none') + '; gone: ' + (gone.join(', ') || 'none')) });
            } else if (name === 'vitest') {
                afterRecord.start();
                res.load.afterStart = readLoad();
                const after = suite('after');
                afterFiles = after;
                res.load.afterEnd = readLoad();
                res.failures.after = failuresOf(after);
                const keys = [...new Set([...Object.keys(expected), ...Object.keys(after)])].sort();
                const differ = keys.filter((k) => !expected[k] || !after[k] || expected[k].tests !== after[k].tests || expected[k].importRed !== after[k].importRed);
                const tests = Object.values(after).reduce((s, x) => s + x.tests, 0);
                const failedTests = Object.values(after).reduce((s, x) => s + x.failed, 0);
                const red = Object.values(after).filter((x) => x.importRed).length;
                const hooks = Object.entries(after).filter(([k]) => k.startsWith('scripts/hooks/')).reduce((s, [, x]) => s + x.tests, 0);
                // RC-59: green when the red files after the merge are among the receiving tip's; a file red only after blocks.
                const afterRed = redFiles(after);
                const inherited = afterRed.filter((k) => tipRed.includes(k));
                const fresh = afterRed.filter((k) => !tipRed.includes(k));
                res.reds.vitest = { inherited, new: fresh };
                const ok = differ.length === 0 && fresh.length === 0;
                if (!ok) rerunCandidates = [...new Set([...differ, ...fresh])].sort();
                res.gates.push({
                    name, ok,
                    detail: tests + ' tests in ' + Object.keys(after).length + ' files, scope ' + res.scope + ', ' + red + ' red at import, hooks ' + hooks +
                        (failedTests ? '; ' + failedTests + ' failed' : '') +
                        (inherited.length ? '; inherited red: ' + inherited.slice(0, 8).join(', ') : '') +
                        (fresh.length ? '; new red: ' + fresh.slice(0, 8).join(', ') : '') +
                        (differ.length ? '; not as expected: ' + differ.slice(0, 5).join(', ') : ''),
                });
            } else if (name === 'check:docs') {
                // RC-59: green when its failing checks are among the receiving tip's; a check it cannot name is red.
                const r = run(name, frontend, ['run', name]);
                const after = failingDocChecks(r);
                if (after === null) {
                    res.reds.checkDocs = { inherited: [], new: null };
                    res.gates.push({ name, ok: false, detail: 'exit ' + r.code + ', no failing check named' });
                } else {
                    const inherited = docsBefore === null ? [] : after.filter((c) => docsBefore.includes(c));
                    const fresh = after.filter((c) => !inherited.includes(c));
                    res.reds.checkDocs = { inherited, new: fresh };
                    res.gates.push({
                        name, ok: fresh.length === 0,
                        detail: 'exit ' + r.code + (inherited.length ? '; inherited: ' + inherited.join(', ') : '') + (fresh.length ? '; new: ' + fresh.join(', ') : '') +
                            (docsBefore === null ? '; the receiving tip named no failing check (exit non-zero)' : ''),
                    });
                }
            } else {
                const code = run(name, frontend, ['run', name]).code;
                res.gates.push({ name, ok: code === 0, detail: 'exit ' + code });
            }
        }
        // RC-57: vitest the only red gate, its red files run alone once, at the same engine and npm. Each
        // must be present, with no failure, not red at import, and as many tests as expected; then the gate is green.
        // RC-61: when the load at the start or the end of the after-suite was above MAX_LOAD, the rerun
        // first waits, still holding the RC-56 tree lock, polling up to waitMinutes; a wait that runs out
        // reruns nothing and the gate stays red. RC-67: it waits holding the suite slot, and ends when the
        // other load is gone: no lane gate running (gateReader) and the load net of the share the last
        // finished suite still holds (suiteResidual) at most the plan's maxLoad.
        const vitestGate = res.gates.find((g) => g.name === 'vitest');
        if (vitestGate && !vitestGate.ok && rerunCandidates.length && res.gates.every((g) => g.ok || g === vitestGate)) {
            const policy = { maxLoad: LOAD_RERUN_MAX, waitMinutes: LOAD_RERUN_WAIT, ...(plan.rerunPolicy || {}) };
            const sampled = [res.load.afterStart, res.load.afterEnd].filter((x) => x !== null);
            const rr = {
                files: rerunCandidates, deferred: sampled.some((x) => x > MAX_LOAD), maxLoad: policy.maxLoad, waitMinutes: policy.waitMinutes,
                load: { afterStart: res.load.afterStart, afterEnd: res.load.afterEnd, atRerun: null, last: null, residual: null }, gates: null,
                waitedSeconds: 0, lock: 'held', slot: null, outcome: null,
            };
            res.rerun = rr;
            let slot = null;
            try {
                if (rr.deferred || rerunCandidates.length > SLOT_RERUN_FILES) {
                    slot = takeSuiteSlot(id, plan.top, 'rerun');
                    if (slot.wait) res.slot.waits.push(slot.wait);
                    rr.slot = 'held';
                }
                if (rr.deferred) {
                    console.log(JSON.stringify({ type: 'system', subtype: 'rerun-wait', prompt_id: id, files: rr.files, load: rr.load, max_load: rr.maxLoad, wait_minutes: rr.waitMinutes, lock: 'held', slot: 'held' }));
                    const pollMs = Number(process.env.LANE_RUN_RERUN_POLL_MS) || LOAD_RERUN_POLL_MS;
                    const gates = gateReader();
                    const t0 = Date.now();
                    const cap = policy.waitMinutes * 60000;
                    for (;;) {
                        const now = readLoad();
                        const others = gates();
                        const residual = suiteResidual();
                        rr.load.last = now;
                        rr.load.residual = residual;
                        rr.gates = others;
                        rr.waitedSeconds = Math.round((Date.now() - t0) / 1000);
                        if (now !== null && others === 0 && now - residual <= policy.maxLoad) {
                            rr.load.atRerun = now;
                            break;
                        }
                        const left = cap - (Date.now() - t0);
                        if (left <= 0) {
                            rr.outcome = 'wait ran out';
                            break;
                        }
                        await new Promise((r) => setTimeout(r, Math.min(pollMs, left)));
                    }
                } else {
                    rr.load.atRerun = readLoad();
                    rr.load.last = rr.load.atRerun;
                }
                const waited = rr.deferred ? ' after ' + rr.waitedSeconds + ' s waiting for the load, ' + rr.load.afterStart + '/' + rr.load.afterEnd + ' during the after-suite, under the tree lock and the suite slot' : '';
                if (rr.outcome === 'wait ran out') {
                    vitestGate.detail += '; rerun: ' + rerunCandidates.join(', ') + ' not run, the load still ' + rr.load.last + ' (' + rr.load.residual + ' of it the last suite\'s, ' + rr.gates + ' lane gates running) above ' + rr.maxLoad + waited + ' (cap ' + rr.waitMinutes + ' min)';
                } else {
                    const alone = vitest('rerun', frontend, rerunCandidates);
                    rerunRun = { alone, expected, report: join(f.dir, 'vitest-rerun.json'), loadStart: rr.load.atRerun, loadEnd: readLoad.peek() };
                    res.failures.rerun = failuresOf(alone);
                    const green = rerunCandidates.every((k) => alone[k] && alone[k].failed === 0 && !alone[k].importRed && alone[k].tests > 0 &&
                        (!expected[k] || expected[k].tests === alone[k].tests));
                    rr.outcome = green ? 'green' : 'red';
                    if (green) {
                        vitestGate.ok = true;
                        vitestGate.detail += '; rerun' + (waited ? ' at load ' + rr.load.atRerun + waited : '') + ': ' + rerunCandidates.join(', ') + ' green alone';
                    } else vitestGate.detail += '; rerun' + (waited ? ' at load ' + rr.load.atRerun + waited : '') + ': ' + rerunCandidates.join(', ') + ' still red alone';
                }
            } finally {
                if (slot) slot.release(readLoad.peek());
            }
        }
        afterRecord.finish(id, join(f.dir, 'vitest-after.json'), afterFiles, rerunRun);
        // check:addonly, apart from GATES above: unlike a red typecheck/vitest/build/etc, which
        // leaves the merge commit for inspection, a merge commit that rewrites an add-only log
        // (docs/claude-code-log.md, its archive, a lane inbox) must never persist even for
        // debugging, so a violation resets the trunk to the pre-merge tip already recorded for the
        // rollback tag (plan.trunkTip / plan.branchTip) rather than leaving it in place.
        const addonly = run('check:addonly', frontend, ['run', 'check:addonly']);
        const addonlyOk = addonly.code === 0;
        res.gates.push({ name: 'check:addonly', ok: addonlyOk, detail: addonlyOk ? 'exit 0' : 'exit ' + addonly.code + ' — rewrites the add-only log' });

        if (!addonlyOk) {
            const preMergeTip = plan.mode === 'into' ? plan.trunkTip : plan.branchTip;
            git(plan.top, ['reset', '--hard', preMergeTip]);
            res.merge = null;
            res.ok = false;
            res.outcome = 'blocked';
            const offending = addonly.text.split('\n').filter((l) => l.trim() !== '').slice(0, 30).join(' | ');
            res.reason = 'check:addonly refused the merge commit; reset ' + (plan.mode === 'into' ? plan.trunk : plan.branch) +
                ' to its pre-merge tip ' + preMergeTip + '. ' + offending;
        } else {
            res.ok = res.gates.every((g) => g.ok);
            res.outcome = res.ok ? 'hard-stop' : 'blocked';
            if (!res.ok) res.reason = 'red gates: ' + res.gates.filter((g) => !g.ok).map((g) => g.name).join(', ') + '; the merge commit stays';
            // RC-57: every gate green, the prompt log rotates above ROTATE_ABOVE entries (into the trunk only), then the push.
            if (res.ok && plan.mode === 'into') res.rotation = rotateAtMerge(plan, res, run, frontend);
            if (res.ok) {
                res.push = pushAfterMerge(plan, f);
                if (res.push.state === 'failed') {
                    res.ok = false;
                    res.outcome = 'blocked';
                    res.reason = 'push failed: ' + res.push.lines[res.push.lines.length - 1] + '; the merge commit stays, nothing forced';
                }
            }
            // Every gate green: a merge that changes the board restarts it, never failing the merge (P-2026-10-18-1752).
            if (res.ok && nonEmpty(git(plan.top, ['diff', '--name-only', res.merge + '^1', res.merge, '--', BOARD_DIR]).out).length) {
                res.board = await restartBoard(plan.top);
            }
        }
    } catch (err) {
        res.reason = err && err.message ? err.message : String(err);
    }
    // P14: a link the worker created goes once the gates are done, and only if it is still the one it made.
    for (const x of res.nodeModules.filter((r) => r.state === 'created')) {
        const path = join(x.tree, 'frontend', 'node_modules');
        const st = lstatOf(path);
        x.removed = Boolean(st && st.isSymbolicLink() && readlinkSync(path) === x.target);
        if (x.removed) unlinkSync(path);
    }
    try {
        res.port3001 = portInUse(3001) ? 'up' : 'down';
    } catch {
        res.port3001 = 'unknown';
    }
    writeJson(join(f.dir, 'result.json'), res);
    const summary = [
        '[' + id + '] direct merge of ' + (plan.mode === 'into' ? plan.branch + ' into ' + plan.trunk : plan.trunk + ' into ' + plan.branch) +
            (res.merge ? ': merge ' + res.merge.slice(0, 9) : ': no merge commit') + (res.tag ? ', rollback tag ' + res.tag : '') + '.',
        ...res.gates.map((g) => '- ' + g.name + ': ' + (g.ok ? 'ok' : 'RED') + ', ' + g.detail),
        ...(res.before ? ['Before-suite: ' + (res.before.cache === 'hit' || res.before.cache === 'partial' ? 'cache ' + res.before.cache + ', the record of ' + res.before.from +
            (res.before.source === 'after' ? ' (its after-suite)' : '') + (res.before.cache === 'partial' ? '; fences ' + res.before.fenced.join(', ') + ' differ, ran live: ' + (res.before.ran.join(', ') || 'none') : '') +
            (res.before.check ? '; live check ' + res.before.check.outcome : '') : res.before.cache) + '.'] : []),
        ...(res.afterRecord && res.afterRecord.cache ? ['After-suite record: ' + res.afterRecord.cache + (res.afterRecord.folded.length ? ', rerun folded: ' + res.afterRecord.folded.join(', ') : '') + '.'] : []),
        ...(res.before && res.before.warning ? [res.before.warning + '.'] : []),
        ...res.nodeModules.filter((x) => x.state !== 'present').map(modulesLine),
        ...(res.board ? [boardLine(res.board)] : []),
        ...(res.slot && res.slot.waits.length ? ['Suite slot (RC-67): waited ' + res.slot.waits.map((w) => w.seconds + ' s before the ' + w.suite + '-suite for ' + w.holder).join(', ') + '.'] : []),
        ...(res.rerun && res.rerun.deferred ? ['Rerun deferred under the RC-56 tree lock and the suite slot: load ' + res.rerun.load.afterStart + '/' + res.rerun.load.afterEnd +
            ' during the after-suite, above ' + MAX_LOAD + '; waited ' + res.rerun.waitedSeconds + ' s for no lane gate running and ' + res.rerun.maxLoad + ' or less net of the last suite\'s share (cap ' + res.rerun.waitMinutes + ' min); ' +
            (res.rerun.outcome === 'wait ran out' ? 'the wait ran out at load ' + res.rerun.load.last + ', nothing rerun.' : 'rerun at load ' + res.rerun.load.atRerun + ', ' + res.rerun.outcome + '.')] : []),
        ...(rerunGreenFiles(res.rerun).length ? ['Rerun alone, green: ' + rerunGreenFiles(res.rerun).join(', ') + '.'] : []),
        ...(res.rotation ? ['Rotation: ' + (res.rotation.state === 'rotated' ? 'the prompt log rotated in ' + res.rotation.commit.slice(0, 9) : 'refused, the merge stays: ' + res.rotation.reason) + '.'] : []),
        ...(res.push ? res.push.lines.map((x) => 'Push: ' + x) : []),
        res.reason ? 'Reason: ' + res.reason : 'Every gate green. 3001 is ' + res.port3001 + '; the chat runs the visual check, then `lane-run go ' + id + ' --smoke "..."`.',
        'Outcome: ' + res.outcome,
    ];
    console.log(JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: summary.join('\n') }] } }));
    // The tree lock the merge handed to this worker goes with it, on a green or a red gate alike.
    const lock = treeLockDir(plan.top);
    const owner = treeLockOwner(lock);
    if (owner && owner.lane === id) releaseTreeLock(lock, owner.token);
    return res.outcome === 'hard-stop' ? 0 : 1;
}

// ── chain ────────────────────────────────────────────────────────────────────

const CHAIN_ID = /^chain-P-\d{4}-\d{2}-\d{2}-\d{4}$/;
const CHAIN_POLL_MS = 500;

function chainFiles(id) {
    const dir = join(lanesRoot(), id);
    return { dir, json: join(dir, 'chain.json'), stop: join(dir, 'stop'), log: join(dir, 'chain.log'), request: join(dir, 'request.md') };
}

function readChain(id) {
    const cf = chainFiles(id);
    if (!existsSync(cf.json)) refuse('no chain ' + id + ' in ' + lanesRoot());
    return JSON.parse(readFileSync(cf.json, 'utf8'));
}

/** Running while its state says so and its supervisor lives (not yet known right after the launch). */
const chainRunning = (c) => c.state === 'running' && (!c.supervisor || isAlive(c.supervisor.pid));
const chainState = (c) => (c.state === 'running' && c.supervisor && !isAlive(c.supervisor.pid) ? 'lost' : c.state);
const chainPosition = (c) => c.position + '/' + c.lanes.length + ' ' + (c.lanes[Math.max(0, c.position - 1)] || { id: '-' }).id;

function chainStatus(id) {
    const c = readChain(id);
    console.log('chain: ' + c.id);
    console.log('state: ' + chainState(c));
    console.log('position: ' + chainPosition(c));
    console.log('lanes: ' + c.lanes.map((l) => l.id + ' ' + l.state + (l.outcome ? ' (' + l.outcome + ')' : '')).join('; '));
    console.log('merge after: ' + (c.mergeAfter ? 'into ' + c.mergeAfter.into + ', ' + c.mergeAfter.state + (c.mergeAfter.promptId ? ' ' + c.mergeAfter.promptId : '') +
        (c.mergeAfter.reason ? ': ' + c.mergeAfter.reason : '') : 'none'));
    console.log('stopped at: ' + (c.stoppedAt ? (c.stoppedAt.id || '-') + ': ' + c.stoppedAt.reason : '-'));
    console.log('elapsed: ' + Math.floor((Date.now() - c.created) / 60000) + ' min');
    console.log('log: ' + chainFiles(id).log);
    return 0;
}

/**
 * chain <worktree> <prompt>...: the lanes run one after the other in one
 * worktree, the next only on `Outcome: done` with exit 0, under a detached
 * supervisor that outlives the chat's call (nohup, its own session, as start's
 * wrapper). A prompt outside the tree (parked in pending/) is committed alone
 * at its launch, as merge --launch does.
 */
function chain(rest) {
    if (rest[0] === '--stop') return chainStop(rest[1]);
    const usage = 'usage: lane-run chain <worktree> <prompt-1> [<prompt-2> ...] [--merge-after [--into <trunk>]] [--limit <minutes>] [--chat <id>] [--tier heavy|light] [--no-draw "<reason>"] [--request <file>] [--effort <level>] | chain --stop <chain-id>';
    const positional = [];
    const o = { mergeAfter: false, into: null, limit: DEFAULT_LIMIT_MINUTES, chat: null, tier: null, noDraw: null, request: null, effort: null };
    for (let i = 0; i < rest.length; i++) {
        const a = rest[i];
        if (a === '--merge-after') o.mergeAfter = true;
        else if (a === '--into' || a === '--chat' || a === '--tier') {
            o[a.slice(2)] = option(rest.slice(i), a);
            i++;
        } else if (a === '--no-draw') {
            o.noDraw = noDrawOption(rest.slice(i));
            i++;
        } else if (a === '--request') {
            // Refused here as start refuses it, before the chain folder or any lane exists (RC-43).
            o.request = requestOption(rest.slice(i));
            i++;
        } else if (a === '--limit') {
            o.limit = limitOption(rest.slice(i));
            i++;
        } else if (a === '--effort') {
            // AM-7: the effort of every lane of the chain, passed to each start.
            o.effort = effortOption(rest.slice(i));
            i++;
        } else if (a.startsWith('--')) refuse('unknown option for chain: ' + a + '; ' + usage);
        else positional.push(a);
    }
    if (positional.length < 2) refuse(usage);
    if (o.into && !o.mergeAfter) refuse('--into goes with --merge-after; ' + usage);
    if (o.tier !== null && !TIERS.includes(o.tier)) refuse('--tier takes heavy or light: ' + o.tier);
    const worktree = resolve(positional[0]);
    if (!existsSync(worktree) || !statSync(worktree).isDirectory()) refuse('not a directory: ' + worktree);
    const t = git(worktree, ['rev-parse', '--show-toplevel'], [0, 128]);
    if (t.status !== 0) refuse('not inside a git worktree: ' + worktree);
    const top = t.out.trim();
    const branch = git(top, ['branch', '--show-current']).out.trim();
    if (!branch) refuse(top + ' is on a detached HEAD: a chain runs on a branch');
    settingsTree = top;

    const lanes = [];
    for (const p of positional.slice(1)) {
        const tried = [...new Set([resolve(p), resolve(top, p)])];
        const file = tried.find((x) => existsSync(x) && statSync(x).isFile());
        if (!file) refuse('no prompt file: tried ' + tried.join(' and '));
        const id = headerPromptId(readFileSync(file, 'utf8'));
        if (!id) refuse('the prompt header has no "Prompt-ID: P-YYYY-MM-DD-HHmm" line: ' + file);
        if (lanes.some((l) => l.id === id)) refuse(id + ' is chained twice');
        if (existsSync(laneFiles(id).dir)) refuse(id + ' already has a lane folder in ' + lanesRoot());
        const inTree = !relative(top, file).startsWith('..');
        if (inTree) {
            const rel = relative(top, file);
            if (git(top, ['ls-files', '--error-unmatch', '--', rel], [0, 1]).status !== 0 || git(top, ['status', '--porcelain', '--', rel]).out.trim() !== '') {
                refuse(rel + ' is in the tree but not committed: park it in ' + join(lanesRoot(), 'pending') + ' or commit it');
            }
        } else if (existsSync(join(top, 'docs', 'prompts', basename(file))) || lanes.some((l) => !l.inTree && basename(l.prompt) === basename(file))) {
            refuse('docs/prompts/' + basename(file) + ' would be written twice');
        }
        // The tier of each lane, --tier light refused on a lane the rule forces heavy and --tier on a lane RC-45 draws,
        // before anything runs; the draw itself is made at the lane's start, so a lane the chain never reaches takes no draw.
        const plan = planTier(readFileSync(file, 'utf8'), {}, o.tier, o.noDraw);
        const tier = plan.kind === 'draw' ? { tier: 'drawn at its start', reason: 'RC-45' } : plan.kind === 'drawn' ? { tier: plan.tier, reason: 'drawn (RC-45), ' + plan.source } : plan;
        lanes.push({ id, prompt: file, inTree, state: 'queued', tier: tier.tier, tierReason: tier.reason });
    }
    let into = null;
    if (o.mergeAfter) {
        into = o.into || DEFAULT_TRUNK;
        if (!worktrees(top).some((w) => w.branch === into)) refuse('--merge-after: ' + into + ' has no worktree to merge in');
    }
    const id = 'chain-' + lanes[0].id;
    const cf = chainFiles(id);
    if (existsSync(cf.dir)) refuse(id + ' already exists in ' + lanesRoot());
    mkdirSync(cf.dir, { recursive: true });
    if (o.request) copyFileSync(o.request, cf.request);
    writeJson(cf.json, {
        id, worktree: top, branch, state: 'running', position: 0, created: Date.now(), limit: o.limit, chat: o.chat, tier: o.tier, noDraw: o.noDraw, effort: o.effort,
        request: o.request ? cf.request : null, lanes, mergeAfter: into ? { into, state: 'queued' } : null, stoppedAt: null, supervisor: null,
    });
    const env = { ...process.env, PATH: dirname(ENGINE.path) + delimiter + (process.env.PATH || '') };
    const child = spawn('/bin/sh', ['-c', 'nohup "$@" >> "$0" 2>&1', cf.log, ENGINE.path, SELF, 'chain-run', id], {
        cwd: top, env, detached: true, stdio: 'ignore',
    });
    child.unref();
    console.log('chain: ' + id);
    console.log('lanes: ' + lanes.map((l) => l.id).join(', '));
    if (o.request) console.log('request: ' + cf.request);
    console.log('merge after: ' + (into ? 'into ' + into + ' --direct' : 'none'));
    console.log('log: ' + cf.log);
    return 0;
}

function chainStop(idArg) {
    if (typeof idArg !== 'string' || !CHAIN_ID.test(idArg)) refuse('usage: lane-run chain --stop <chain-id>');
    const c = readChain(idArg);
    if (!chainRunning(c)) refuse(idArg + ' is not running (' + chainState(c) + ')');
    writeFileSync(chainFiles(idArg).stop, new Date().toISOString() + '\n');
    console.log('stop: requested; ' + idArg + ' stops after the running lane, which is not interrupted');
    return 0;
}

/** The supervisor of a chain; its output goes to chain.log. */
async function chainRun(id) {
    const cf = chainFiles(id);
    const c = readChain(id);
    const save = () => writeJson(cf.json, c);
    const stop = (laneId, reason) => {
        c.state = 'stopped';
        c.stoppedAt = { id: laneId, reason };
        save();
        return 1;
    };
    c.supervisor = { pid: process.pid, started: Date.now() };
    save();
    const pending = join(lanesRoot(), 'pending');
    for (let k = 0; k < c.lanes.length; k++) {
        const lane = c.lanes[k];
        c.position = k + 1;
        save();
        if (existsSync(cf.stop)) return stop(lane.id, '--stop');
        let promptFile = lane.prompt;
        if (!lane.inTree) {
            if (git(c.worktree, ['status', '--porcelain', '--untracked-files=no']).out.trim() !== '') return stop(lane.id, 'tree dirty');
            const target = join(c.worktree, 'docs', 'prompts', basename(lane.prompt));
            if (existsSync(target)) return stop(lane.id, 'docs/prompts/' + basename(target) + ' exists');
            mkdirSync(dirname(target), { recursive: true });
            copyFileSync(lane.prompt, target);
            const rel = relative(c.worktree, target);
            git(c.worktree, ['add', '--', rel]);
            git(c.worktree, ['commit', '-q', '-m', 'docs: add prompt ' + lane.id + ', lane ' + (k + 1) + '/' + c.lanes.length + ' of ' + c.id, '-m', modelTrailer() + '; lane tier ' + lane.tier + ' (' + lane.tierReason + ')', '--', rel]);
            lane.committed = git(c.worktree, ['rev-parse', 'HEAD']).out.trim();
            if (dirname(lane.prompt) === pending) unlinkSync(lane.prompt);
            promptFile = target;
        }
        lane.state = 'running';
        save();
        let code;
        try {
            // Every lane gets the chain's copy of the request (RC-43); the caller's file may be gone by now.
            code = await start(c.worktree, promptFile, [
                ...(c.tier ? ['--tier', c.tier] : []), ...(c.noDraw ? ['--no-draw', c.noDraw] : []), ...(c.request ? ['--request', c.request] : []), ...(c.effort ? ['--effort', c.effort] : []),
            ], { kind: 'chain' });
        } catch (err) {
            return stop(lane.id, 'start refused: ' + (err && err.message ? err.message : String(err)));
        }
        if (code !== 0) return stop(lane.id, 'start failed, exit ' + code);
        const f = laneFiles(lane.id);
        while (isRunning(f)) {
            if (Date.now() - Number(readTrim(f.started)) > c.limit * 60000) return stop(lane.id, 'limit ' + c.limit + ' min');
            await sleep(CHAIN_POLL_MS);
        }
        const line = lastOutcome(f.log);
        const m = line === null ? null : OUTCOME.exec(line);
        lane.exit = readTrim(f.exit) || '-';
        lane.outcome = line === null ? 'none' : m ? m[1] : 'unparsed';
        trackCard(lane.id, { limit: c.limit });
        if (lane.outcome !== 'done') {
            lane.state = 'ended';
            return stop(lane.id, 'Outcome: ' + lane.outcome);
        }
        if (lane.exit !== '0') {
            lane.state = 'ended';
            return stop(lane.id, 'exit ' + lane.exit);
        }
        lane.state = 'done';
        save();
    }
    if (c.mergeAfter) {
        if (existsSync(cf.stop)) return stop(null, '--stop');
        const tree = worktrees(c.worktree).find((w) => w.branch === c.mergeAfter.into);
        if (!tree) return stop(null, 'merge after: ' + c.mergeAfter.into + ' has no worktree');
        // Parked on a fallback, never launched: the chat decides (question 11 of the report).
        const r = spawnSync(ENGINE.path, [SELF, 'merge', c.branch, '--into', c.mergeAfter.into, '--direct', ...(c.chat ? ['--chat', c.chat] : [])], {
            cwd: tree.path, encoding: 'utf8',
        });
        const out = (r.stdout || '') + (r.stderr || '');
        const pid = /^Prompt-ID: (P-\S+)$/m.exec(out);
        const falls = /^direct: falls back: (.*)$/m.exec(out);
        const byHand = /^by hand: .*$/m.exec(out);
        c.mergeAfter.promptId = pid ? pid[1] : null;
        c.mergeAfter.exit = r.status;
        c.mergeAfter.state = /^direct: worker started/m.test(out) ? 'direct' : falls ? 'fallback' : 'refused';
        if (falls) c.mergeAfter.reason = falls[1];
        else if (c.mergeAfter.state === 'refused') c.mergeAfter.reason = out.trim().split('\n').pop() || 'exit ' + r.status;
        if (byHand) c.mergeAfter.byHand = byHand[0].slice('by hand: '.length);
        if (c.mergeAfter.state !== 'direct') return stop(null, 'merge after: ' + c.mergeAfter.state);
    }
    c.state = 'done';
    save();
    return 0;
}

// ── go on a direct merge: the one closure commit ─────────────────────────────

const NOTES_MAX = 500;

const INBOX_FILE = /^docs\/log-inbox\/[^/]+\.md$/;

/** The inboxes a side adds headings to since the base: a merge's entry goes to the branch's front. */
function inboxFronts(cwd, base, tip) {
    return [...new Set(addedLines(cwd, base, tip, ['docs/log-inbox/']).filter((a) => /^## /.test(a.text) && INBOX_FILE.test(a.file)).map((a) => a.file))];
}

/** `YYYY-MM-DD HH:mm` of a prompt file named claude_<date>_<HHmm>_...: its P9 `Prompt document name`. */
function promptDocumentName(file) {
    const m = /^claude_(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})_/.exec(basename(file));
    return m ? m[1] + ' ' + m[2] + ':' + m[3] : '—';
}

/** The P9 entry of a direct merge, generated from git and result.json; Notes within the cap of CLAUDE.md 21.2. */
function directEntry(plan, res, smoke, date, resolved = null) {
    const into = plan.mode === 'into';
    const cwd = plan.top;
    const s = (sha) => shortSha(cwd, sha);
    const files = nonEmpty(git(cwd, ['diff', '--name-only', res.merge + '^1', res.merge]).out);
    const shown = files.slice(0, 8).map((p) => '`' + p + '`').join(', ') + (files.length > 8 ? ', and ' + (files.length - 8) + ' more' : '');
    const commits = nonEmpty(git(cwd, ['rev-list', plan.base + '..' + plan.incomingTip]).out).length;
    const incomingSide = into ? 'the branch side' : 'the trunk side';
    const red = (res.gates || []).filter((g) => !g.ok).map((g) => g.name);
    let notes = (resolved ? 'Blocked (red: ' + (red.join(', ') || 'none') + '), resolved: ' + resolved + '. ' : '') + (res.tag ? 'Rollback tag `' + res.tag + '` on `' + s(plan.trunkTip) + '` (RC-31). ' : '') +
        'Union: ' + (res.union.length ? res.union.map((p) => '`' + p + '`').join(', ') : 'none') + '. Worker and gates: `~/.jjodel-lanes/' + res.promptId + '/result.json`.' +
        (rerunGreenFiles(res.rerun).length ? ' rerun: ' + rerunGreenFiles(res.rerun).map((p) => '`' + p + '`').join(', ') + ' (green alone, RC-57).' : '');
    if (notes.length > NOTES_MAX) notes = notes.slice(0, NOTES_MAX - 3) + '...';
    return [
        '## ' + date + ' — ' + (into ? 'merge: ' + plan.branch + ' into ' + plan.trunk : 'merge: ' + plan.branch + ' takes ' + plan.trunk) + ' (' + res.promptId + ')',
        '**Prompt**: `' + basename(plan.prompt) + '`, a direct merge by `lane-run merge --direct`, no session: `' + (into ? plan.branch : plan.trunk) + '` at `' + s(plan.incomingTip) +
            '` into `' + (into ? plan.trunk : plan.branch) + '`, merge base `' + s(plan.base) + '`, ' + commits + (commits === 1 ? ' commit' : ' commits') + ' on ' + incomingSide + '.',
        '**Files touched**: merge `' + s(res.merge) + '`: ' + files.length + ' files from ' + incomingSide + (files.length ? ' (' + shown + ')' : '') + '; this commit: this entry and the Status of the prompt file.',
        '**Outcome**: ✅ completed',
        '**Corregge**: —',
        '**Causa**: —',
        '**Regressions**: ' + (resolved ? 'unknown' : 'no') + '. Gates on `' + s(res.merge) + '` in the worker: ' + res.gates.map((g) => g.name + ' ' + g.detail).join('; ') + '.',
        '**Out-of-scope changes**: no',
        '**Layer Impact Report**: not-required',
        '**Smoke visivo**: passato — chat, unattended: ' + smoke,
        '**Notes**: ' + notes,
        '**Prompt document name**: ' + promptDocumentName(plan.prompt),
    ].join('\n') + '\n';
}

/**
 * go on a direct merge (rule 2 of P-2026-09-27-2330): after the chat's visual
 * check, one docs commit flips the merge prompt's Status and appends the P9
 * entry to the inbox the branch writes to; no session is resumed.
 */
function closeDirect(id, smoke, frontArg) {
    const f = laneFiles(id);
    const plan = JSON.parse(readFileSync(join(f.dir, 'direct.json'), 'utf8'));
    if (isRunning(f)) refuse(id + ' is still running its gates: wait for it');
    const resultFile = join(f.dir, 'result.json');
    if (!existsSync(resultFile)) refuse(id + ' has no result.json: the worker ended without one; see ' + f.err);
    const res = JSON.parse(readFileSync(resultFile, 'utf8'));
    if (res.closure) refuse(id + ' is already closed at ' + res.closure.slice(0, 9));
    // P-2026-12-16-0100 (amends RC-62): a blocked merge whose commit stands is closed once resolve wrote resolved.txt.
    const resolved = !res.ok && res.merge && existsSync(f.resolved) ? readTrim(f.resolved) : null;
    if ((!res.ok && !resolved) || !res.merge) refuse(id + ' is blocked (' + (res.reason || 'no merge') + '): no closure over it');
    const top = plan.top;
    if (git(top, ['rev-parse', '-q', '--verify', 'MERGE_HEAD'], [0, 1]).status === 0) refuse('a merge is in progress in ' + top);
    if (git(top, ['merge-base', '--is-ancestor', res.merge, 'HEAD'], [0, 1]).status !== 0) refuse('the merge ' + res.merge.slice(0, 9) + ' is not in the history of HEAD in ' + top);

    let inbox;
    if (frontArg !== null) {
        inbox = 'docs/log-inbox/' + frontArg.replace(/\.md$/, '') + '.md';
        if (!existsSync(join(top, inbox))) refuse('--front ' + frontArg + ': no ' + inbox + ' in ' + top);
    } else {
        const fronts = inboxFronts(top, plan.base, plan.branchTip);
        if (fronts.length !== 1) {
            refuse('the branch adds headings to ' + (fronts.length ? fronts.join(', ') : 'no inbox') + ': name the entry\'s inbox with --front <name>');
        }
        inbox = fronts[0];
    }
    const promptRel = relative(top, plan.prompt);
    if (git(top, ['status', '--porcelain', '--', promptRel, inbox]).out.trim() !== '') refuse(promptRel + ' or ' + inbox + ' has uncommitted changes in ' + top);

    const { date } = stamp(clock());
    const lines = readFileSync(plan.prompt, 'utf8').split('\n');
    const end = lines.findIndex((l) => l.startsWith('## '));
    const at = lines.findIndex((l, i) => (end === -1 || i < end) && /^Status:/.test(l));
    if (at === -1 || lines[at].trim() !== 'Status: da eseguire') refuse(promptRel + ': the header Status is not `da eseguire`');
    const lane = plan.mode === 'into' ? 'merge' : plan.branch;
    lines[at] = 'Status: eseguito ' + date + ' · lane ' + lane + ' · ' + shortSha(top, res.merge) + (resolved ? ' · resolved: ' + resolved : '') + ' · verifica visiva passata ' + date + ' (' + smoke + ')';
    writeFileSync(plan.prompt, lines.join('\n'));
    const current = readFileSync(join(top, inbox), 'utf8');
    const sep = current === '' || current.endsWith('\n\n') ? '' : current.endsWith('\n') ? '\n' : '\n\n';
    writeFileSync(join(top, inbox), current + sep + directEntry(plan, res, smoke, date, resolved));

    const long = 'docs: Status flip and log entry for the ' + plan.branch + ' merge';
    const subject = (long.length <= SUBJECT_MAX ? long : 'docs: Status flip and log entry for a direct merge') + ' (' + id + ')';
    const trailer = 'Model: none (lane-run go, direct merge; ' + modelTrailer().replace(/^Model:\s*/, '') + ')';
    const before = git(top, ['rev-parse', 'HEAD']).out.trim();
    git(top, ['add', '--', promptRel, inbox]);
    git(top, ['commit', '-q', '-m', subject, '-m', trailer, '--', promptRel, inbox]);
    res.closure = git(top, ['rev-parse', 'HEAD']).out.trim();
    writeJson(resultFile, res);
    const text = '[' + id + '] closure ' + res.closure.slice(0, 9) + ': Status flipped, entry in ' + inbox + '.\nOutcome: done';
    writeFileSync(f.log, JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] } }) + '\n', { flag: 'a' });
    console.log('closure: committed ' + res.closure.slice(0, 9));
    console.log('status: ' + promptRel);
    console.log('entry: ' + inbox);
    closurePush(id, f, plan, res, resultFile, before);
    if (plan.mode === 'into') trackMerged(plan);
    return 0;
}

/**
 * The push after the closure commit of a direct merge, one path for both closures, never from a
 * session (no cap since RC-71); the plan of direct.json gives the PUSH_POLICY refusals and --no-push.
 * A resolved merge with a red gate (P-2026-12-16-0100, `go-resolved`) pushes as RC-62 allows a
 * resolve: only when vitest was the one red gate, and since RC-73 under the same tip guard as
 * `go-direct`; result.json `push`. A merge whose gates were all
 * green (RC-72, `go-direct`: its own push went through, or failed and was resolved) pushes the
 * receiving branch alone, and only when the closure sits on the tip the worker left (the merge, or
 * its rotation commit): a commit landed after it was never pushed by RC-57 and stays Alfonso's;
 * result.json `closurePush`, the merge's own `push` kept. push.txt written.
 */
function closurePush(id, f, plan, res, resultFile, before) {
    const red = (res.gates || []).filter((g) => !g.ok).map((g) => g.name);
    const direct = red.length === 0;
    if (!direct && (red.length !== 1 || red[0] !== 'vitest')) {
        console.log('push: none: the closure of a resolved merge pushes only when its one red gate was vitest; red gates: ' + red.join(', ') + ' (RC-62)');
        return null;
    }
    // RC-72, RC-73: one guard for both closures; the rotation commit is the merge's own.
    const tip = res.rotation && res.rotation.state === 'rotated' ? res.rotation.commit : res.merge;
    if (before !== tip) {
        console.log('push: none: the closure of a direct merge pushes only over the tip the merge left, ' + tip.slice(0, 9) + '; it sits on ' + before.slice(0, 9) + ', and no gate of this merge saw what came after it (' + (direct ? 'RC-72' : 'RC-73') + ')');
        return null;
    }
    let push = plan.push;
    if (direct && push && push.state === 'planned') push = { ...push, branches: [plan.mode === 'into' ? plan.trunk : plan.branch] };
    if (inSession()) push = { state: 'refused', reason: 'lane-run runs inside a Claude Code session; a session never pushes (RC-19, RC-57)', branches: [] };
    const out = pushAfterMerge({ ...plan, push }, f);
    if (out.state === 'pushed' || out.state === 'failed') recordPushTrial(id, direct ? 'go-direct' : 'go-resolved', out, f);
    res[direct ? 'closurePush' : 'push'] = out;
    writeJson(resultFile, res);
    for (const line of out.lines) console.log('push: ' + line);
    return out;
}

// ── track: the lane's card on GitHub (RC-44) ─────────────────────────────────

/** The input files of a lane, input-1.md first. */
function laneInputs(f) {
    if (!existsSync(f.dir)) return [];
    return readdirSync(f.dir).map((n) => /^input-(\d+)\.md$/.exec(n)).filter(Boolean)
        .sort((a, b) => Number(a[1]) - Number(b[1])).map((m) => join(f.dir, m[0]));
}

/**
 * The lane as lane-tracking.mjs projects it: lane-run's own laneState,
 * lastOutcome and headerStatus, not the board's derivation (report of
 * P-2026-10-10-1330, 4.2). `launched`: start and resume, which have just
 * started a run. `prompt`: { text, path } of a committed prompt, for a lane
 * whose prompt file is not on disk or that has no folder yet.
 */
function observeLane(id, { launched = false, limit = DEFAULT_LIMIT_MINUTES, prompt = null, top = null } = {}) {
    const f = laneFiles(id);
    const folder = existsSync(f.dir);
    const file = folder ? findLanePrompt(f, id) : null;
    const text = file ? readFileSync(file, 'utf8') : prompt ? prompt.text : null;
    const s = folder && !launched ? laneState(f, limit) : null;
    const tree = folder ? readTrim(f.worktree) : '';
    const named = promptWorktree(text);
    const here = tree && existsSync(tree) ? tree : top;
    const measured = tree && existsSync(tree) ? spawnSync('git', ['branch', '--show-current'], { cwd: tree, encoding: 'utf8' }) : null;
    const branch = (measured && measured.status === 0 && measured.stdout.trim()) || named.branch;
    const remote = here ? spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: here, encoding: 'utf8' }) : null;
    const promptFile = file || (prompt ? prompt.path : null);
    return {
        folder,
        merge: folder && existsSync(join(f.dir, 'direct.json')),
        state: launched ? 'running' : s ? s.state : null,
        outcome: s ? s.outcome : null,
        resolved: s ? s.resolved : null,
        headerStatus: text === null ? '' : headerStatus(text),
        goSeen: laneInputs(f).slice(1).some((p) => isGoMessage(readFileSync(p, 'utf8'))),
        promptText: text,
        promptFile,
        fronts: loadFronts(REPO),
        branch: branch || null,
        worktree: tree ? basename(tree) : named.worktree,
        promptLink: remote && remote.status === 0 && promptFile ? promptLink(remote.stdout.trim(), branch, 'docs/prompts/' + basename(promptFile)) : null,
    };
}

/** Projects a lane onto its card and prints one `card:` line; fails open (RC-15), so it never stops the command that calls it. */
function trackCard(id, opts = {}) {
    const r = trackLane(id, () => observeLane(id, opts), { board: () => loadBoard(REPO), dryRun: opts.dryRun });
    console.log((opts.label ? 'card ' + id : 'card') + ': ' + r.line);
}

/** go on a direct merge: the cards of the lanes whose prompts the branch adds, projected again now that they are merged. */
function trackMerged(plan) {
    try {
        if (!trackingConfig()) return;
        const ids = new Set();
        for (const p of nonEmpty(git(plan.top, ['diff', '--name-only', '--diff-filter=A', plan.base, plan.branchTip, '--', 'docs/prompts/']).out)) {
            const pid = headerPromptId(git(plan.top, ['show', plan.branchTip + ':' + p]).out);
            if (pid && pid !== plan.promptId) ids.add(pid);
        }
        for (const pid of ids) trackCard(pid, { label: true });
    } catch (err) {
        console.log('card: tracking skipped: ' + (err && err.message ? err.message.split('\n')[0] : String(err)));
    }
}

/** The toplevel of the git worktree around the caller's directory; null outside one. */
function cwdRepo() {
    const r = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: process.cwd(), encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trim() : null;
}

/**
 * The prompts committed on the branches of the repo at `top` whose Prompt-ID
 * is at or after FRONT_FROM: id → { text, path }. The text is the one of the
 * newest commit touching the file on any branch (its Status as flipped there);
 * of several files with one id (a GO file reuses its prompt's), the first added.
 */
function committedPrompts(top) {
    const out = new Map();
    const added = nonEmpty(git(top, ['log', '--branches', '--diff-filter=A', '--name-only', '--format=', '--', 'docs/prompts/']).out);
    // Newest first: the last file of an id met here is its first added.
    for (const path of added) {
        const m = /^docs\/prompts\/claude_(\d{4}-\d{2}-\d{2})_(\d{4})_[^/]*\.md$/.exec(path);
        if (!m || 'P-' + m[1] + '-' + m[2] < FRONT_FROM) continue;
        const sha = git(top, ['log', '--branches', '-1', '--format=%H', '--diff-filter=AM', '--', path]).out.trim();
        const shown = sha ? git(top, ['show', sha + ':' + path], [0, 128]) : null;
        if (!shown || shown.status !== 0) continue;
        const id = headerPromptId(shown.out);
        if (id && id >= FRONT_FROM) out.set(id, { text: shown.out, path: join(top, path) });
    }
    return out;
}

/** track <Prompt-ID> | --sync [--dry-run]: one card, or every card in the front rule's scope (RC-44). */
function track(rest) {
    const usage = 'usage: lane-run track <Prompt-ID> | --sync [--dry-run]';
    const dryRun = rest.includes('--dry-run');
    const args = rest.filter((a) => a !== '--dry-run');
    if (args.length !== 1) refuse(usage);
    if (args[0] === '--sync') return trackSync(dryRun);
    if (!PROMPT_ID.test(args[0])) refuse(usage);
    const top = cwdRepo();
    trackCard(args[0], { prompt: top ? committedPrompts(top).get(args[0]) || null : null, top, dryRun });
    return 0;
}

/**
 * The reconciler (report answers 2 and 7): every prompt committed on a branch
 * and every lane folder at or after FRONT_FROM gets its card projected, so a
 * prompt not started gets its Ready card and a fail-open miss is healed; then
 * the milestone of each front the registry marks closed is closed.
 */
function trackSync(dryRun) {
    const top = cwdRepo();
    if (!top) refuse('track --sync runs from a worktree of the repo: it reads the prompts committed on its branches');
    let config;
    try {
        config = trackingConfig();
    } catch (err) {
        console.log('sync: tracking skipped: ' + err.message);
        return 0;
    }
    if (!config) {
        console.log('sync: tracking off (no ' + join(trackingDir(), 'config.json') + ')');
        return 0;
    }
    const prompts = committedPrompts(top);
    const root = lanesRoot();
    const folders = existsSync(root) ? readdirSync(root).filter((n) => PROMPT_ID.test(n) && n >= FRONT_FROM && statSync(join(root, n)).isDirectory()) : [];
    for (const id of [...new Set([...prompts.keys(), ...folders])].sort()) trackCard(id, { prompt: prompts.get(id) || null, top, dryRun, label: true });
    let lines;
    try {
        lines = closeFrontMilestones(loadFronts(REPO), { config, board: loadBoard(REPO), dryRun });
    } catch (err) {
        lines = ['milestones: tracking skipped: ' + err.message];
    }
    for (const l of lines) console.log('front: ' + l);
    return 0;
}

// ── ticket: a finding on the board, in Backlog (P-2026-10-11-1017) ──────────

const TICKET_USAGE = 'usage: lane-run ticket --front <slug> --priority high|medium|low --found <Prompt-ID> [--detail <path>] [--inbox <name>] --title "<one line>" --body-file <file>' +
    ' | ticket --backfill [--plan <file>] [--from <ref>] [--dry-run]';
const TICKET_VALUED = ['--front', '--priority', '--found', '--detail', '--inbox', '--title', '--body-file', '--plan', '--from'];
const INBOX_NAME = /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/;

/** The head of a new inbox file, in the form the inboxes of the repo carry. */
const inboxPreamble = (inbox) =>
    '# log-inbox — lane «' + inbox + '»\n\n' +
    'Entries written by the ' + inbox + ' lane on its own branch (P9, parallel lanes).\n' +
    'Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**\n' +
    '(RC-12) and empties this file. The active log is not touched by this lane.\n\n---\n';

/** ticket ... | ticket --backfill ...: one ticket into its inbox and onto the board, or every inbox ticket of the trunk onto the board. */
function ticket(rest) {
    const o = {};
    for (let i = 0; i < rest.length; i++) {
        const a = rest[i];
        if (a === '--backfill' || a === '--dry-run') o[a] = true;
        else if (TICKET_VALUED.includes(a)) {
            const v = rest[i + 1];
            if (v === undefined || TICKET_VALUED.includes(v) || v === '--backfill' || v === '--dry-run') refuse(a + ' needs a value; ' + TICKET_USAGE);
            if (o[a] !== undefined) refuse(a + ' given twice; ' + TICKET_USAGE);
            o[a] = v;
            i++;
        } else refuse('unknown argument for ticket: ' + a + '; ' + TICKET_USAGE);
    }
    if (o['--backfill']) {
        const single = Object.keys(o).filter((k) => !['--backfill', '--dry-run', '--plan', '--from'].includes(k));
        if (single.length) refuse(single.join(', ') + ': for one ticket, not with --backfill; ' + TICKET_USAGE);
        return ticketBackfill(o);
    }
    for (const k of ['--plan', '--from', '--dry-run']) if (o[k] !== undefined) refuse(k + ' goes with --backfill; ' + TICKET_USAGE);
    for (const k of ['--front', '--priority', '--found', '--title', '--body-file']) if (o[k] === undefined) refuse(k + ' is required; ' + TICKET_USAGE);
    return ticketOne(o);
}

/**
 * One ticket: its block appended to docs/log-inbox/<inbox>.md of the caller's
 * worktree, not committed, then its card. A block of the same title already in
 * the inbox is not written again (the inbox is add-only): the card is synced
 * from it, which is how a rerun after a GitHub failure retries the card.
 */
function ticketOne(o) {
    const top = cwdRepo();
    if (!top) refuse('ticket runs from a worktree of the repo: it appends the block to docs/log-inbox/ there');
    const fronts = loadFronts(REPO);
    const front = fronts.find((f) => f.slug === o['--front']);
    if (!front) refuse('--front ' + o['--front'] + ': not a slug of ' + FRONTS_FILE);
    if (front.state !== 'open') refuse('--front ' + front.slug + ': the front is ' + front.state + ', not open');
    const inbox = (o['--inbox'] ?? front.slug).replace(/\.md$/, '');
    if (!INBOX_NAME.test(inbox)) refuse('--inbox ' + o['--inbox'] + ': a file name of docs/log-inbox/ (lower case, digits, dashes)');
    const bodyFile = resolve(o['--body-file']);
    if (!existsSync(bodyFile)) refuse('no body file: ' + bodyFile);
    const fields = { title: o['--title'], ticket: readFileSync(bodyFile, 'utf8'), priority: o['--priority'], found: o['--found'], detail: o['--detail'] ?? null };
    const why = ticketProblem(fields);
    if (why) refuse(why);
    const title = fields.title.trim();
    const block = ticketBlock({ ...fields, date: stamp(clock()).date });
    const rel = 'docs/log-inbox/' + inbox + '.md';
    const path = join(top, rel);
    const current = existsSync(path) ? readFileSync(path, 'utf8') : '';
    const held = parseTicketBlocks(current).find((b) => b.title === title);
    if (held) {
        const same = held.text.replace(/^## \S+/, '') === block.trimEnd().replace(/^## \S+/, '');
        console.log('inbox: ' + rel + ':' + held.line + ' already holds this ticket' + (same ? '' : ', with another text') + ': not written again (add-only); the card follows it');
    } else {
        const text = current === '' ? inboxPreamble(inbox) : current;
        const sep = text.endsWith('\n\n') ? '' : text.endsWith('\n') ? '\n' : '\n\n';
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, text + sep + block);
        console.log('inbox: ' + rel + ' in ' + top + ', not committed');
    }
    const r = trackTicket(ticketKey(inbox, title), { block: held ? held.text : block, title, inbox, front: front.slug, priority: fields.priority, close: false, fronts }, { board: () => loadBoard(REPO) });
    console.log('card: ' + r.line);
    return 0;
}

/**
 * The backfill: every ticket block of docs/log-inbox/*.md at <ref> (the trunk
 * by default), one card each. The front is the `Front:` line of the prompt its
 * Found in names, when that is an open front, else frontOfInbox; the plan
 * skips a key, closes it (Done) or moves its front. The plan is checked whole
 * before the first gh call; each card fails open on its own.
 */
function ticketBackfill(o) {
    const top = cwdRepo();
    if (!top) refuse('ticket --backfill runs from a worktree of the repo: it reads the inboxes of ' + (o['--from'] ?? DEFAULT_TRUNK));
    const ref = o['--from'] ?? DEFAULT_TRUNK;
    commitOf(top, ref);
    const fronts = loadFronts(REPO);
    const open = new Set(fronts.filter((f) => f.state === 'open').map((f) => f.slug));
    let plan = new Map();
    if (o['--plan'] !== undefined) {
        const file = resolve(o['--plan']);
        if (!existsSync(file)) refuse('no plan file: ' + file);
        try {
            plan = parseTicketPlan(readFileSync(file, 'utf8'));
        } catch (err) {
            refuse(o['--plan'] + ': ' + err.message);
        }
    }
    const prompts = nonEmpty(git(top, ['ls-tree', '--name-only', ref, 'docs/prompts/']).out);
    const promptFront = (foundIn) => {
        const m = /^P-(\d{4}-\d{2}-\d{2})-(\d{4})(?:\s|$)/.exec(foundIn || '');
        if (!m) return null;
        for (const p of prompts.filter((x) => basename(x).startsWith('claude_' + m[1] + '_' + m[2] + '_'))) {
            const text = git(top, ['show', ref + ':' + p]).out;
            if (headerPromptId(text) === 'P-' + m[1] + '-' + m[2]) return parseFrontLine(text);
        }
        return null;
    };
    const rows = [];
    for (const p of nonEmpty(git(top, ['ls-tree', '--name-only', ref, 'docs/log-inbox/']).out).filter((x) => x.endsWith('.md')).sort()) {
        const inbox = basename(p, '.md');
        for (const b of parseTicketBlocks(git(top, ['show', ref + ':' + p]).out)) {
            const named = promptFront(b.foundIn);
            rows.push({ inbox, b, key: ticketKey(inbox, b.title), front: named && open.has(named) ? named : frontOfInbox(inbox) });
        }
    }
    const keys = new Map();
    for (const r of rows) {
        if (keys.has(r.key)) refuse('two ticket blocks share the key ' + r.key + ': ' + keys.get(r.key) + ' and ' + r.inbox + ':' + r.b.line);
        keys.set(r.key, r.inbox + ':' + r.b.line);
    }
    for (const [key, step] of plan) {
        if (!keys.has(key)) refuse('the plan names ' + key + ', no ticket block of ' + ref + ' has that key');
        if (step.front !== null && !open.has(step.front)) refuse('the plan moves ' + key + ' to "' + step.front + '", not an open front of ' + FRONTS_FILE);
    }
    const dryRun = Boolean(o['--dry-run']);
    const count = { backlog: 0, close: 0, skip: 0, failed: 0 };
    for (const r of rows) {
        const step = plan.get(r.key) || { action: 'backlog', front: null };
        const front = step.front || r.front;
        const priority = r.b.priority || '(none)';
        const head = 'ticket ' + r.key + ' ' + r.inbox + ':' + r.b.line + ' ' + front + ' ' + priority + ' ' + step.action;
        count[step.action]++;
        if (step.action === 'skip') {
            console.log(head + ': skipped by the plan');
            continue;
        }
        const res = trackTicket(r.key, { block: r.b.text, title: r.b.title, inbox: r.inbox, front, priority: r.b.priority, close: step.action === 'close', fronts }, { board: () => loadBoard(REPO), dryRun });
        if (res.ok === false || /^tracking (off|skipped)/.test(res.line)) count.failed++;
        console.log(head + ': ' + res.line);
    }
    console.log('backfill' + (dryRun ? ' (dry run)' : '') + ': ' + rows.length + ' ticket blocks at ' + ref + '; ' + count.backlog + ' Backlog, ' + count.close + ' closed, ' + count.skip + ' skipped; ' +
        count.failed + ' without a card');
    return 0;
}

// ── monitor ──────────────────────────────────────────────────────────────────

const MONITOR_PORT = 3008;
const MONITOR_WAIT_MS = 30000;

/** True when GET /health of 127.0.0.1:<port> answers 200. */
function monitorUp(port) {
    return new Promise((res) => {
        const req = httpGet({ host: '127.0.0.1', port, path: '/health', timeout: 2000 }, (r) => {
            r.resume();
            res(r.statusCode === 200);
        });
        req.on('timeout', () => req.destroy());
        req.on('error', () => res(false));
    });
}

/** The page as an app window (--app=) in the first Chromium browser that opens, else in the default browser. */
function openWindow(url) {
    for (const app of ['Google Chrome', 'Brave Browser', 'Microsoft Edge']) {
        if (spawnSync('open', ['-na', app, '--args', '--app=' + url]).status === 0) return;
    }
    spawnSync('open', [url]);
}

/**
 * Starts gates/trace-monitor.ts detached (the trace of this repo and the lanes of
 * ~/.jjodel-lanes, P-2026-09-27-1030), waits for its /health, and opens the page.
 * Its pid and log go to ~/.jjodel-lanes/_monitor/.
 */
async function monitor(rest) {
    const usage = 'usage: lane-run monitor [--port <n>] [--no-open]';
    for (const a of rest) if (a.startsWith('--') && a !== '--port' && a !== '--no-open') refuse(usage);
    const portArg = option(rest, '--port');
    const port = portArg === null ? MONITOR_PORT : Number(portArg);
    if (!Number.isInteger(port) || port < 1 || port > 65535) refuse(usage);
    if (port === 3001) refuse('port 3001 is the trunk\'s dev server: pick another');
    if (portInUse(port)) refuse('port ' + port + ' is in use: a monitor may already run there, open http://127.0.0.1:' + port + '/');
    const dir = join(lanesRoot(), '_monitor');
    mkdirSync(dir, { recursive: true });
    const log = join(dir, 'monitor.log');
    const out = openSync(log, 'a');
    // The flags of npm run trace:index: node before 23.6 strips no types without them.
    const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', '--experimental-strip-types', join(dirname(SELF), 'gates', 'trace-monitor.ts'), '--port', String(port)], {
        detached: true,
        stdio: ['ignore', out, out],
    });
    closeSync(out);
    let exited = null;
    child.on('exit', (code) => (exited = code));
    child.unref();
    writeFileSync(join(dir, 'pid.txt'), String(child.pid) + '\n');
    const end = Date.now() + MONITOR_WAIT_MS;
    let up = false;
    while (!up && exited === null && Date.now() < end) {
        up = await monitorUp(port);
        if (!up) await sleep(200);
    }
    if (!up) {
        console.error('lane-run: the monitor ' + (exited !== null ? 'exited with ' + exited : 'did not answer within ' + MONITOR_WAIT_MS / 1000 + ' s') + '; see ' + log);
        return 1;
    }
    const url = 'http://127.0.0.1:' + port + '/';
    console.log('monitor: ' + url);
    console.log('pid: ' + child.pid + ' (stop: kill ' + child.pid + ')');
    console.log('log: ' + log);
    if (!rest.includes('--no-open')) openWindow(url);
    return 0;
}

async function main(argv) {
    const setup = engineSetup(argv);
    if (setup.code !== undefined) return setup.code;
    const [command, ...rest] = setup.argv;
    if (command === 'monitor') return monitor(rest);
    if (command === 'exec') return execCommand(rest);
    if (command === 'start') return start(rest[0], rest[1], rest.slice(2), { cli: true });
    if (command === 'resume' && rest[0] === '--fresh') {
        if (rest.length !== 2 && !(rest.length === 4 && rest[2] === '--wait')) refuse('usage: lane-run resume --fresh <Prompt-ID> [--wait <seconds>]');
        return freshResume(rest[1], null, 'wait', waitOption(rest.slice(2)));
    }
    if (command === 'install-hooks') return installHooks(rest);
    if (command === 'resume') return resume(rest[0], rest.slice(1));
    if (command === 'handoff') {
        if (rest.length !== 1) refuse('usage: lane-run handoff <Prompt-ID>');
        return sealHandoff(rest[0]);
    }
    if (command === 'after-exit') {
        if (rest.length !== 1) refuse('usage: lane-run after-exit <Prompt-ID>');
        return afterExit(rest[0]);
    }
    if (command === 'objective') { console.log(JSON.stringify(objectiveCommand(lanesRoot(), rest), null, 2)); return 0; }
    if (command === 'go') return go(rest[0], rest.slice(1));
    if (command === 'status') return status(rest[0], rest.slice(1));
    if (command === 'resolve') return resolve_(rest[0], rest.slice(1));
    if (command === 'merge') return merge(rest);
    if (command === 'wait') return waitLanes(rest);
    if (command === 'probe') return probe(rest);
    if (command === 'direct-run') return directRun(rest[0]);
    if (command === 'chain') return chain(rest);
    if (command === 'chain-run') return chainRun(rest[0]);
    if (command === 'track') return track(rest);
    if (command === 'ticket') return ticket(rest);
    if (command === 'cache-check') return cacheCheck(rest[0], rest.slice(1));
    refuse('usage: lane-run start <worktree> <prompt-file> | resume <Prompt-ID> <message-file>|--text "<message>"|- | ' +
        'go <Prompt-ID> --smoke "<text>" [--step <n>] | status <Prompt-ID> [--limit <minutes>] | resolve <Prompt-ID> --why "<text>" | ' +
        'merge <branch> --into <trunk> | merge --trunk-into <branch> [--from <trunk>] | ' +
        'wait <Prompt-ID>|--any <ids> [--max <s>] | probe <worktree> <probe.ts> --port <n> | monitor [--port <n>] [--no-open] | ' +
        'exec [--engine <path>] -- <command> [<arg>...] | ' +
        'track <Prompt-ID>|--sync [--dry-run] | ticket --front <slug> --priority <p> --found <id> --title "<t>" --body-file <f> | ticket --backfill [--plan <f>] [--dry-run]');
}

main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err) => {
        console.error(err instanceof Deferred ? err.message : 'lane-run: ' + (err && err.message ? err.message : String(err)));
        process.exit(err instanceof Deferred ? 4 : err instanceof Busy ? 3 : err instanceof Refusal ? 2 : 1);
    },
);
