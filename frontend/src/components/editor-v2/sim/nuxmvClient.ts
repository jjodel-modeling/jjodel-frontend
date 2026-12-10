/**
 * nuxmvClient — the panel's side of the local nuXmv bridge (P-2026-12-07-0030, lane L-B of
 * docs/discovery/discovery_2026-12-06_run_debug_verify.md §5; the bridge is `tools/nuxmv-bridge/bridge.mjs`, R-SIM-155).
 *
 * `GET /health` says whether nuXmv answers and its version; `POST /check?checks=...` sends the `.smv` as `text/plain`
 * (a simple request, no preflight) and gets nuXmv's output back. Every failure is a message, never a throw: a bridge
 * that does not answer is the fallback line, which points at «Export to nuXmv…» and «Load counterexample…». A request
 * past its timeout is aborted. Pure apart from `fetch`, which a test hands in.
 */

/** Where `npm run nuxmv:bridge` listens (`BRIDGE_DEFAULT_PORT`). */
export const NUXMV_BRIDGE_URL = 'http://127.0.0.1:7471';

/** What the panel says when the bridge does not answer. */
// S4 (P-2026-12-10-1731, R-GEN-45): Export is a derivation, in the language menu; Load starts a run, in the pill's menu.
export const NUXMV_FALLBACK = 'The nuXmv bridge is not running: start it with npm run nuxmv:bridge, or use Export to nuXmv… in the language menu and Load counterexample… here.';

/** The health probe's wait, and a check's: the bridge kills nuXmv at 60 s, so a check waits a little longer. */
const HEALTH_TIMEOUT_MS = 3_000;
const CHECK_TIMEOUT_MS = 65_000;

export interface NuxmvClientOptions {
    readonly base?: string;
    readonly fetch?: (url: string, init?: RequestInit) => Promise<Response>;
    readonly timeoutMs?: number;
}

export type NuxmvHealth = { readonly ok: true; readonly version: string } | { readonly ok: false; readonly message: string };

export type NuxmvCheckResult =
    | { readonly ok: true; readonly stdout: string; readonly stderr: string; readonly ms: number }
    | { readonly ok: false; readonly message: string };

/** One request with a timeout; the JSON body and the status, or `null` when the bridge did not answer. */
async function call(url: string, init: RequestInit, opts: NuxmvClientOptions, timeoutMs: number): Promise<{ status: number; body: any } | null> {
    const doFetch = opts.fetch ?? ((u: string, i?: RequestInit) => fetch(u, i));
    const abort = typeof AbortController === 'undefined' ? null : new AbortController();
    const timer = abort ? setTimeout(() => abort.abort(), opts.timeoutMs ?? timeoutMs) : null;
    try {
        const res = await doFetch(url, { ...init, ...(abort ? { signal: abort.signal } : {}) });
        let body: any = null;
        try { body = await res.json(); } catch { body = null; }
        return { status: res.status, body };
    } catch {
        return null;
    } finally {
        if (timer !== null) clearTimeout(timer);
    }
}

/** Whether the bridge answers and nuXmv with it. */
export async function nuxmvHealth(opts: NuxmvClientOptions = {}): Promise<NuxmvHealth> {
    const r = await call(`${opts.base ?? NUXMV_BRIDGE_URL}/health`, { method: 'GET' }, opts, HEALTH_TIMEOUT_MS);
    if (r === null) return { ok: false, message: NUXMV_FALLBACK };
    if (r.body?.ok === true && typeof r.body.version === 'string') return { ok: true, version: r.body.version };
    return { ok: false, message: typeof r.body?.message === 'string' ? r.body.message : NUXMV_FALLBACK };
}

/** nuXmv's output on `smv` for the checks asked, in the order the bridge runs them. */
export async function nuxmvCheck(smv: string, checks: readonly string[], opts: NuxmvClientOptions = {}): Promise<NuxmvCheckResult> {
    const url = `${opts.base ?? NUXMV_BRIDGE_URL}/check?checks=${checks.join(',')}`;
    const r = await call(url, { method: 'POST', body: smv, headers: { 'content-type': 'text/plain' } }, opts, CHECK_TIMEOUT_MS);
    if (r === null) return { ok: false, message: NUXMV_FALLBACK };
    const b = r.body;
    if (r.status !== 200 || !b || typeof b.stdout !== 'string') {
        return { ok: false, message: typeof b?.message === 'string' ? b.message : `The bridge answered ${r.status}.` };
    }
    if (b.timedOut === true) return { ok: false, message: `nuXmv gave no verdict in ${Math.round((b.ms ?? 60_000) / 1000)} s.` };
    return { ok: true, stdout: b.stdout, stderr: typeof b.stderr === 'string' ? b.stderr : '', ms: typeof b.ms === 'number' ? b.ms : 0 };
}
