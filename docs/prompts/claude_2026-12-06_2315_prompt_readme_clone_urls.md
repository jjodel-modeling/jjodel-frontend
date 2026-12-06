# Fix the README clone URLs and dead commands

Prompt-ID: P-2026-12-06-2315
Chat: Jjodel Development, 2026-12-06
Status: eseguito 2026-12-06, lane readme-clone-urls, dbef608e3
Lane: fast (README only)
Depends: P-2026-12-06-1130 (docs install page, already on jjodel-docs main)
Front: maintenance
Request: none (follow-up found by the P-2026-12-06-1130 discovery)

## COSA

The repository `README.md` points readers to a repository that does not exist and to a
command that cannot run. Fix it so every command works against this repository as it is:

1. Lines 33 and 49 clone `https://github.com/MDEGroup/jjodel.git`. That URL answers
   "Repository not found". Replace with `https://github.com/jjodel-modeling/jjodel-frontend.git`
   and fix the `cd` that follows each clone (`cd jjodel-frontend`, and `cd jjodel-frontend/frontend`
   for the development installation).
2. Line 195 links issues to `github.com/MDEGroup/jjodel`. Replace with
   `https://github.com/jjodel-modeling/jjodel-frontend/issues`.
3. Line 139 lists `npm run dev  # Docker Compose dev environment`. The script runs
   `docker-compose -f docker-compose.dev.yml up`, and that file does not exist anywhere in the
   repo. Remove that line from the README list. Do NOT touch `frontend/package.json`: removing
   the script is a decision parked for Alfonso.
4. The "Deploy with Docker Compose" section shows a `docker-compose.yml` that does not ship with
   the repo. Keep the snippet, and add one sentence before it saying you create this file
   yourself (it only runs the pre-built image).
5. Line 15 lists Docker Compose as a prerequisite for Docker deployment. Make it say Compose
   is needed only for the Compose section.

Verify before editing: `git ls-remote https://github.com/jjodel-modeling/jjodel-frontend.git HEAD`
succeeds and `git ls-remote https://github.com/MDEGroup/jjodel.git HEAD` fails;
`git ls-files | grep -i compose` returns no compose file. If either check disagrees, stop with
`Outcome: question`.

## DOVE

Worktree `~/jjodel-w-readme`, branch `readme-clone-urls`, already created by the chat from the
trunk. Files you may touch, nothing else:

- `README.md`
- `docs/claude-code-log.md` (log entry)

No discovery report: the findings come from `docs/discovery/discovery_2026-12-06_install_page.md`
in jjodel-docs (out of scope findings 1 to 3).

## COME

Edit in place with minimal diffs. English, no em dashes, keep the README's existing tone, emoji
headings and structure. Do not rewrite sections you are not fixing.

Gate before commit: `grep -n "MDEGroup\|npm run dev" README.md` returns nothing.

```bash
git add README.md docs/claude-code-log.md
git commit -m "docs: fix README clone URLs and drop dead npm run dev (P-2026-12-06-2315)"
```

After the chat's GO, flip this file's `Status:` line to
`eseguito <date>, lane readme-clone-urls, <sha of the fix commit>` in a docs-only commit.
Do not push, do not merge. Final line: `Outcome: done | hard-stop | question | blocked`.

## Decisions awaiting Alfonso

- `frontend/package.json` keeps a `dev` script that cannot run. Recommended: remove it (or
  point it at a compose file if he wants one back). Not done in this lane.

## RIFERIMENTI

- jjodel-docs `docs/discovery/discovery_2026-12-06_install_page.md`, out of scope findings
- Fixed docs page: https://docs.jjodel.io/installation/install-jjodel/
