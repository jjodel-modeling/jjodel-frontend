#!/usr/bin/env node
/**
 * The git pre-commit hook of the RC-56 tree lock (P-2026-12-15-1430, RC-62).
 *
 * A commit in a tree whose lock ~/.jjodel-lanes/locks/<sha256 of the tree, 16 hex>.lock/
 * is held by a live holder is refused unless the committer is the holder. The committer
 * is LANE_RUN_LOCK_HOLDER (a Prompt-ID, set by lane-run for the sessions and workers it
 * launches and for its own commits under a lock), else the lane folder of JJODEL_LANE_LOG,
 * else unknown. The holder is the lock's `lane`, else its `promptId`. No lock, a lock that
 * is stale or released (the rule of lane-run's treeLockState), or another tree: the commit
 * passes and nothing is printed. A refusal prints one line and appends one `hook-refused`
 * line to ~/.jjodel-lanes/board/lock-events.jsonl. `git commit --no-verify` is the human
 * override.
 *
 * Installed by `lane-run install-hooks` as <hooks>/jjodel-pre-commit.mjs, run by the
 * <hooks>/pre-commit shim, which fails open: no node, or a crash here, lets the commit
 * through; only REFUSED_EXIT stops it. Node built-ins only: the installed copy stands alone.
 * lane-run imports lockState and appendLockEvent from here, so the hook and the lock agree.
 */
import { appendFileSync, mkdirSync, readFileSync, realpathSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** The marker the installed shim carries: install-hooks overwrites only a hook that holds it. */
export const HOOK_MARK = 'jjodel-lane-lock pre-commit';
/** The exit code of a refusal; the shim maps it to 1 and every other code to 0. */
export const REFUSED_EXIT = 42;
// A lock folder whose owner.json is not written yet is young for this long, then stale (TREE_LOCK_YOUNG_MS of lane-run).
const YOUNG_MS = 30000;
const PROMPT_ID = /^P-\d{4}-\d{2}-\d{2}-\d{4}$/;

export const lanesRootOf = (env = process.env) => env.JJODEL_LANES || join(homedir(), '.jjodel-lanes');
export const lockDirOf = (root, tree) => join(root, 'locks', createHash('sha256').update(tree).digest('hex').slice(0, 16) + '.lock');

function isAlive(pid) {
    if (!Number.isInteger(pid) || pid <= 0) return false;
    try {
        process.kill(pid, 0);
        return true;
    } catch (err) {
        return err.code === 'EPERM';
    }
}

function readTrim(path) {
    try {
        return readFileSync(path, 'utf8').trim();
    } catch {
        return '';
    }
}

/**
 * The state of the lock of `tree` under the lanes root: held (its owner pid lives, or the lane
 * it passed to runs), released (that lane wrote exit.txt), stale (owner pid dead, lane not
 * running, or owner.json missing past YOUNG_MS), free (no lock folder).
 */
export function lockState(root, tree) {
    const lock = lockDirOf(root, tree);
    let st;
    try {
        st = statSync(lock);
    } catch {
        return { state: 'free', owner: null, lock };
    }
    let owner = null;
    try {
        owner = JSON.parse(readFileSync(join(lock, 'owner.json'), 'utf8'));
    } catch {
        return { state: Date.now() - st.mtimeMs > YOUNG_MS ? 'stale' : 'held', owner: null, lock };
    }
    if (owner.lane) {
        const dir = join(root, owner.lane);
        const exited = existsSync(join(dir, 'exit.txt'));
        if (!exited && isAlive(Number(readTrim(join(dir, 'pid.txt'))))) return { state: 'held', owner, lock };
        return { state: exited ? 'released' : 'stale', owner, lock };
    }
    return { state: isAlive(owner.pid) ? 'held' : 'stale', owner, lock };
}

/** The Prompt-ID the committer speaks for: LANE_RUN_LOCK_HOLDER, else the lane of JJODEL_LANE_LOG, else `unknown`. */
export function askerOf(env = process.env) {
    const h = (env.LANE_RUN_LOCK_HOLDER || '').trim();
    if (PROMPT_ID.test(h)) return h;
    const log = (env.JJODEL_LANE_LOG || '').trim();
    if (log && PROMPT_ID.test(basename(dirname(log)))) return basename(dirname(log));
    return 'unknown';
}

/** Whether `asker` is the holder of the lock `owner`: its lane, or the Prompt-ID that took it. */
export const isHolder = (owner, asker) => Boolean(owner) && asker !== 'unknown' && (asker === owner.lane || asker === owner.promptId);

/** One line of ~/.jjodel-lanes/board/lock-events.jsonl: time, tree, holder, asker, kind, seconds waited. Never throws. */
export function appendLockEvent(root, e) {
    try {
        const dir = join(root, 'board');
        mkdirSync(dir, { recursive: true });
        const line = { at: new Date().toISOString(), tree: e.tree, holder: e.holder || 'unknown', asker: e.asker || 'unknown', kind: e.kind, seconds: Math.max(0, Math.round(e.seconds || 0)) };
        appendFileSync(join(dir, 'lock-events.jsonl'), JSON.stringify(line) + '\n');
    } catch {
        // the record fails open: a lock event never blocks or fails a commit or a merge
    }
}

const pad2 = (n) => String(n).padStart(2, '0');
const since = (ms) => {
    const d = new Date(ms);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
};

/** The decision for a commit in `tree`: null to pass, else the refusal line. */
export function decide(tree, env = process.env) {
    const root = lanesRootOf(env);
    const s = lockState(root, tree);
    if (s.state !== 'held') return null;
    const asker = askerOf(env);
    if (isHolder(s.owner, asker)) return null;
    const o = s.owner;
    const holder = o ? o.lane || o.promptId || 'no Prompt-ID yet' : 'an owner that has not written owner.json yet';
    const who = o ? holder + ' (chat ' + (o.chat || 'unknown') + ', ' + (o.command || 'lane-run') + ')' : holder;
    const status = o && (o.lane || o.promptId) ? 'lane-run status ' + (o.lane || o.promptId) : 'lane-run status --all';
    const line = 'pre-commit: commit refused: ' + tree + ' is locked by ' + who + (o && o.started ? ' since ' + since(o.started) : '') +
        ' (RC-56, RC-62); committer ' + asker + '. Wait for it to finish, or run `' + status + '`; a human may override with `git commit --no-verify`.';
    appendLockEvent(root, { tree, holder: o ? o.lane || o.promptId : null, asker, kind: 'hook-refused', seconds: 0 });
    return line;
}

function main() {
    let tree;
    try {
        // git runs a hook from the root of the working tree; realpath, as `git rev-parse --show-toplevel` gives it.
        tree = realpathSync(process.cwd());
        const line = decide(tree);
        if (line === null) return 0;
        process.stderr.write(line + '\n');
        return REFUSED_EXIT;
    } catch {
        return 0; // fails open
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) process.exit(main());
