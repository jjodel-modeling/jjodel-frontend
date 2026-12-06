#!/usr/bin/env node
// nuxmv-bridge: a local helper that runs nuXmv on a `.smv` the browser sends (P-2026-12-06-2350, lane L-A of
// docs/discovery/discovery_2026-12-06_run_debug_verify.md §3.6). Node built-ins only, no dependency.
//
//   node tools/nuxmv-bridge/bridge.mjs [--port N]        (npm run nuxmv:bridge, from frontend/)
//
// - Listens on 127.0.0.1 only, port 7471 by default ($NUXMV_BRIDGE_PORT or --port to change it).
// - GET /health: { ok, version, bin } when nuXmv answers, { ok: false, version: null, message } otherwise.
// - POST /check?checks=invar,ltl,ctl: the body is the `.smv` text (Content-Type text/plain, at most 2 MB). The bridge
//   writes it to a directory of its own, writes its own command file (`set on_failure_script_quits 1`,
//   `set default_trace_plugin 1`, `read_model -i <its file>`, `go`, the asked checks in the order invar, ltl, ctl,
//   `quit`), runs nuXmv with no shell and a timeout (60 s, killed past it), and answers
//   { exit, signal, timedOut, ms, version, stdout, stderr }. Nothing of the request reaches the command line or
//   the command file: the checks are matched against a fixed list.
// - Requests with an Origin other than http(s)://localhost or 127.0.0.1 (any port), or a Host other than
//   127.0.0.1/localhost, are refused (403): a web page cannot drive it, nor a rebound DNS name.
// Binary: $NUXMV, else ~/.local/bin/nuXmv, else the first nuXmv on the PATH (as the oracle script and the tests).

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BRIDGE_DEFAULT_PORT = 7471;
const HOST = '127.0.0.1';
const DEFAULT_MAX_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 60_000;
const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;
const CHECK_COMMANDS = { invar: 'check_invar', ltl: 'check_ltlspec', ctl: 'check_ctlspec' };
const CHECK_ORDER = ['invar', 'ltl', 'ctl'];
const ALLOWED_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const ALLOWED_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

/** The nuXmv binary: `NUXMV`, else `<home>/.local/bin/nuXmv`, else the PATH; `null` when none exists. */
export function resolveNuxmv(env = process.env, home = homedir()) {
    if (env.NUXMV) return existsSync(env.NUXMV) ? env.NUXMV : null;
    const local = join(home, '.local/bin/nuXmv');
    if (existsSync(local)) return local;
    for (const dir of (env.PATH ?? '').split(delimiter)) {
        if (!dir) continue;
        const candidate = resolve(dir, 'nuXmv');
        if (existsSync(candidate)) return candidate;
    }
    return null;
}

/** Runs `bin` with `args`, no shell; resolves with what it printed, killed past `timeoutMs`. */
function run(bin, args, timeoutMs) {
    return new Promise(done => {
        const t0 = Date.now();
        let stdout = '';
        let stderr = '';
        let size = 0;
        let timedOut = false;
        let child;
        try {
            child = spawn(bin, args, { shell: false, stdio: ['ignore', 'pipe', 'pipe'] });
        } catch (e) {
            done({ exit: null, signal: null, timedOut: false, ms: 0, stdout: '', stderr: String(e?.message ?? e), spawnError: true });
            return;
        }
        const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, timeoutMs);
        const take = which => chunk => {
            size += chunk.length;
            if (size > MAX_OUTPUT_BYTES) { child.kill('SIGKILL'); return; }
            if (which === 'out') stdout += chunk; else stderr += chunk;
        };
        child.stdout.setEncoding('utf8').on('data', take('out'));
        child.stderr.setEncoding('utf8').on('data', take('err'));
        child.on('error', e => { clearTimeout(timer); done({ exit: null, signal: null, timedOut, ms: Date.now() - t0, stdout, stderr: stderr + String(e.message), spawnError: true }); });
        child.on('close', (exit, signal) => { clearTimeout(timer); done({ exit, signal, timedOut, ms: Date.now() - t0, stdout, stderr }); });
    });
}

/** The version nuXmv prints in its banner, or `null`. */
async function versionOf(bin, root, timeoutMs) {
    if (!bin || !existsSync(bin)) return null;
    const dir = mkdtempSync(join(root, 'health-'));
    try {
        const cmd = join(dir, 'health.cmd');
        writeFileSync(cmd, 'quit\n');
        const r = await run(bin, ['-source', cmd], Math.min(timeoutMs, 10_000));
        return /This is nuXmv (\S+)/.exec(r.stdout)?.[1] ?? null;
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

/** Starts the bridge; resolves with `{ server, port, root, close }`. `port: 0` picks a free one (tests). */
export function startBridge(options = {}) {
    const bin = 'bin' in options ? options.bin : resolveNuxmv();
    const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const root = mkdtempSync(join(tmpdir(), 'nuxmv-bridge-'));
    let version;
    const knownVersion = async () => (version !== undefined ? version : (version = await versionOf(bin, root, timeoutMs)));

    const server = createServer((req, res) => {
        const origin = req.headers.origin;
        const send = (status, body) => {
            const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
            if (origin && ALLOWED_ORIGIN.test(origin)) Object.assign(headers, { 'access-control-allow-origin': origin, vary: 'Origin' });
            res.writeHead(status, headers);
            res.end(JSON.stringify(body));
        };
        if (!ALLOWED_HOST.test(req.headers.host ?? '')) return send(403, { message: 'Host not allowed.' });
        if (origin !== undefined && !ALLOWED_ORIGIN.test(origin)) return send(403, { message: 'Origin not allowed.' });
        const url = new URL(req.url ?? '/', `http://${HOST}`);

        if (req.method === 'OPTIONS') {
            res.writeHead(204, {
                ...(origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}),
                'access-control-allow-methods': 'GET, POST',
                'access-control-allow-headers': 'content-type',
                'access-control-max-age': '600',
            });
            return res.end();
        }

        if (url.pathname === '/health') {
            if (req.method !== 'GET') return send(405, { message: 'GET only.' });
            knownVersion().then(v => send(200, v ? { ok: true, version: v, bin } : { ok: false, version: null, message: `nuXmv not found${bin ? ` at ${bin}` : ''}.` }));
            return;
        }

        if (url.pathname !== '/check') return send(404, { message: 'Unknown path.' });
        if (req.method !== 'POST') return send(405, { message: 'POST only.' });
        if (!/^text\/plain\b/.test(req.headers['content-type'] ?? '')) return send(415, { message: 'The body is the .smv text, as text/plain.' });
        const asked = url.searchParams.get('checks');
        const list = asked === null ? CHECK_ORDER : asked.split(',').filter(Boolean);
        const unknown = list.filter(c => !(c in CHECK_COMMANDS));
        if (unknown.length > 0 || list.length === 0) return send(400, { message: `Unknown checks: ${unknown.join(', ') || '(none asked)'}; use invar, ltl, ctl.` });
        const checks = CHECK_ORDER.filter(c => list.includes(c));

        const chunks = [];
        let size = 0;
        let refused = false;
        req.on('data', chunk => {
            if (refused) return;
            size += chunk.length;
            if (size > maxBytes) { refused = true; send(413, { message: `The .smv is larger than ${maxBytes} bytes.` }); req.resume(); return; }
            chunks.push(chunk);
        });
        req.on('end', async () => {
            if (refused) return;
            const smv = Buffer.concat(chunks).toString('utf8');
            if (smv.trim() === '') return send(400, { message: 'The body is empty.' });
            const v = await knownVersion();
            if (!v) return send(503, { message: `nuXmv not found${bin ? ` at ${bin}` : ''}.` });
            const dir = mkdtempSync(join(root, 'check-'));
            try {
                const model = join(dir, 'model.smv');
                const cmd = join(dir, 'check.cmd');
                writeFileSync(model, smv);
                writeFileSync(cmd, [
                    'set on_failure_script_quits 1', 'set default_trace_plugin 1', `read_model -i ${model}`, 'go',
                    ...checks.map(c => CHECK_COMMANDS[c]), 'quit', '',
                ].join('\n'));
                const r = await run(bin, ['-source', cmd], timeoutMs);
                send(200, { exit: r.exit, signal: r.signal, timedOut: r.timedOut, ms: r.ms, version: v, checks, stdout: r.stdout, stderr: r.stderr });
            } finally {
                rmSync(dir, { recursive: true, force: true });
            }
        });
    });

    return new Promise((ok, ko) => {
        server.once('error', ko);
        server.listen(options.port ?? BRIDGE_DEFAULT_PORT, HOST, () => {
            const close = () => new Promise(done => server.close(() => { rmSync(root, { recursive: true, force: true }); done(); }));
            ok({ server, port: server.address().port, root, close });
        });
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const at = process.argv.indexOf('--port');
    const port = Number(at > 0 ? process.argv[at + 1] : process.env.NUXMV_BRIDGE_PORT ?? BRIDGE_DEFAULT_PORT);
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
        console.error(`nuxmv-bridge: bad port ${String(port)}`);
        process.exit(2);
    }
    startBridge({ port }).then(async b => {
        const health = await fetch(`http://${HOST}:${b.port}/health`).then(r => r.json()).catch(() => null);
        console.log(`nuxmv-bridge on http://${HOST}:${b.port} — ${health?.ok ? `nuXmv ${health.version} (${health.bin})` : 'nuXmv not found: set NUXMV or install it in ~/.local/bin'}`);
        const stop = () => b.close().then(() => process.exit(0));
        process.on('SIGINT', stop);
        process.on('SIGTERM', stop);
    }, e => {
        console.error(`nuxmv-bridge: ${e.message}`);
        process.exit(1);
    });
}
