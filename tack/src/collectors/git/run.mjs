// The one place Tack runs git. Read-only commands only (rev-parse, rev-list, log, for-each-ref,
// worktree list, remote get-url, show), never one that writes in a scanned repository, and every call
// with GIT_OPTIONAL_LOCKS=0 so no optional lock or index refresh is taken.
import { spawnSync } from 'node:child_process';

export const GIT_ENV = { GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_PAGER: 'cat', LC_ALL: 'C' };

// A git call that has not finished after this many milliseconds is killed and reported as failed, so one
// repository whose files cannot be read (a blocked read, a stuck sync) cannot hold the whole scan and keep the
// board from serving. TACK_GIT_TIMEOUT_MS overrides it; 0 disables the limit.
export const DEFAULT_GIT_TIMEOUT_MS = 20000;

// Inherited variables that would point git at another repository than the one asked for.
const DROPPED = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_NAMESPACE'];

function env() {
  const e = { ...process.env, ...GIT_ENV };
  for (const k of DROPPED) delete e[k];
  return e;
}

function timeoutMs() {
  const v = process.env.TACK_GIT_TIMEOUT_MS;
  if (v === undefined || v === '') return DEFAULT_GIT_TIMEOUT_MS;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : DEFAULT_GIT_TIMEOUT_MS;
}

/** Runs git with args; { ok, out, err, timedOut? }. input, when given, is written to stdin. */
export function git(args, { cwd, input } = {}) {
  const ms = timeoutMs();
  const r = spawnSync('git', args, {
    cwd, input, encoding: 'utf8', maxBuffer: 1 << 30, env: env(),
    ...(ms > 0 ? { timeout: ms, killSignal: 'SIGKILL' } : {}),
  });
  if (r.error && r.error.code === 'ETIMEDOUT') {
    const i = args.indexOf('--git-dir');
    const where = i >= 0 ? args[i + 1] : (cwd ?? process.cwd());
    process.stderr.write(`tack: git ${args.find((a) => !a.startsWith('-') && a !== where) ?? ''} timed out after ${ms} ms in ${where}, skipped\n`);
    return { ok: false, out: '', err: `timed out after ${ms} ms`, timedOut: true };
  }
  if (r.error) throw r.error;
  return { ok: r.status === 0, out: r.stdout, err: r.stderr };
}
