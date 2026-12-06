// The nuXmv bridge against a fake binary (P-2026-12-06-2350, lane L-A). Run: node --test tools/nuxmv-bridge/test/
// The fake prints the banner, the command file it was given and the model it read, so the test sees exactly what
// the bridge wrote; MARK_SLEEP in the model makes it hang, MARK_FAIL makes it exit 3.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startBridge, resolveNuxmv, BRIDGE_DEFAULT_PORT } from '../bridge.mjs';

const FAKE = `#!/usr/bin/env node
const fs = require('node:fs');
const i = process.argv.indexOf('-source');
console.log('*** This is nuXmv 9.9.9-fake (compiled on never)');
if (i < 0) process.exit(0);
const cmds = fs.readFileSync(process.argv[i + 1], 'utf8').split('\\n').filter(Boolean);
for (const c of cmds) console.log('CMD ' + c);
const read = cmds.find(c => c.startsWith('read_model -i '));
if (read) {
  const model = fs.readFileSync(read.slice('read_model -i '.length), 'utf8');
  console.log('MODEL<<' + model + '>>MODEL');
  if (model.includes('MARK_SLEEP')) setTimeout(() => {}, 60000);
  else if (model.includes('MARK_FAIL')) { console.error('boom'); process.exit(3); }
  else console.log('-- invariant TRUE is true');
}
`;

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'nuxmv-bridge-test-'));
const fakeBin = path.join(scratch, 'nuXmv');
fs.writeFileSync(fakeBin, FAKE, { mode: 0o755 });

async function withBridge(options, fn) {
    const b = await startBridge({ port: 0, bin: fakeBin, ...options });
    try { return await fn(b); } finally { await b.close(); }
}

const url = (b, p) => `http://127.0.0.1:${b.port}${p}`;
const post = (b, p, body, headers = {}) => fetch(url(b, p), { method: 'POST', body, headers: { 'content-type': 'text/plain', ...headers } });

test('the default port is fixed, outside 30xx and 4700', () => {
    assert.equal(BRIDGE_DEFAULT_PORT, 7471);
});

test('binds 127.0.0.1 only', async () => {
    await withBridge({}, async b => assert.equal(b.server.address().address, '127.0.0.1'));
});

test('/health answers the version, or not found', async () => {
    await withBridge({}, async b => {
        const r = await (await fetch(url(b, '/health'))).json();
        assert.deepEqual(r, { ok: true, version: '9.9.9-fake', bin: fakeBin });
    });
    await withBridge({ bin: path.join(scratch, 'missing') }, async b => {
        const r = await (await fetch(url(b, '/health'))).json();
        assert.equal(r.ok, false);
        assert.equal(r.version, null);
        assert.match(r.message, /not found/);
    });
});

test('resolveNuxmv: $NUXMV, else ~/.local/bin/nuXmv, else the PATH, else null', () => {
    assert.equal(resolveNuxmv({ NUXMV: fakeBin }, '/nohome'), fakeBin);
    assert.equal(resolveNuxmv({ PATH: scratch }, '/nohome'), fakeBin);
    assert.equal(resolveNuxmv({ PATH: '' }, '/nohome'), null);
});

test('/check writes the body as the model and its own command file, checks in nuXmv order', async () => {
    await withBridge({}, async b => {
        const smv = 'MODULE main\nVAR x : boolean;\n-- $(touch /tmp/should-not-exist) `id` ; rm -rf ~\n';
        const res = await post(b, '/check?checks=ltl,invar', smv);
        assert.equal(res.status, 200);
        const r = await res.json();
        assert.equal(r.exit, 0);
        assert.equal(r.timedOut, false);
        assert.equal(r.version, '9.9.9-fake');
        const cmds = r.stdout.split('\n').filter(l => l.startsWith('CMD ')).map(l => l.slice(4));
        assert.equal(cmds.length, 7);
        assert.deepEqual([cmds[0], cmds[1], ...cmds.slice(3)], ['set on_failure_script_quits 1', 'set default_trace_plugin 1', 'go', 'check_invar', 'check_ltlspec', 'quit']);
        assert.match(cmds[2], /^read_model -i .*model\.smv$/);
        assert.ok(r.stdout.includes(`MODEL<<${smv}>>MODEL`), 'the model is the body, verbatim');
        assert.ok(!fs.existsSync('/tmp/should-not-exist'), 'no shell ran');
        assert.ok(!fs.existsSync(path.dirname(cmds[2].slice('read_model -i '.length))), 'the request directory is removed');
        assert.ok(cmds[2].includes(b.root), 'the files live under the bridge\'s own directory');
    });
});

test('/check with no checks runs all three', async () => {
    await withBridge({}, async b => {
        const r = await (await post(b, '/check', 'MODULE main\n')).json();
        const cmds = r.stdout.split('\n').filter(l => l.startsWith('CMD check_')).map(l => l.slice(4));
        assert.deepEqual(cmds, ['check_invar', 'check_ltlspec', 'check_ctlspec']);
    });
});

test('refusals: unknown check, empty body, too large, wrong method, unknown path', async () => {
    await withBridge({ maxBytes: 64 }, async b => {
        assert.equal((await post(b, '/check?checks=invar,shell', 'MODULE main\n')).status, 400);
        assert.equal((await post(b, '/check', '')).status, 400);
        assert.equal((await post(b, '/check', 'x'.repeat(65))).status, 413);
        assert.equal((await post(b, '/check', 'MODULE main\n', { 'content-type': 'application/json' })).status, 415);
        assert.equal((await fetch(url(b, '/check'))).status, 405);
        assert.equal((await post(b, '/run', 'MODULE main\n')).status, 404);
    });
});

test('origins: localhost and 127.0.0.1 allowed with CORS, any other refused; a foreign Host is refused', async () => {
    await withBridge({}, async b => {
        const ok = await post(b, '/check', 'MODULE main\n', { origin: 'http://localhost:3001' });
        assert.equal(ok.status, 200);
        assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:3001');
        const pre = await fetch(url(b, '/check'), { method: 'OPTIONS', headers: { origin: 'http://127.0.0.1:5173', 'access-control-request-method': 'POST' } });
        assert.equal(pre.status, 204);
        assert.equal(pre.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');
        assert.equal((await post(b, '/check', 'MODULE main\n', { origin: 'https://evil.example' })).status, 403);
        assert.equal((await fetch(url(b, '/health'), { headers: { origin: 'http://localhost.evil.example' } })).status, 403);
        const rebound = await new Promise(resolve => {
            import('node:http').then(({ request }) => {
                const req = request({ host: '127.0.0.1', port: b.port, path: '/health', headers: { host: 'evil.example' } }, res => resolve(res.statusCode));
                req.end();
            });
        });
        assert.equal(rebound, 403);
    });
});

test('a run past the timeout is killed and reported', async () => {
    await withBridge({ timeoutMs: 300 }, async b => {
        const t0 = Date.now();
        const r = await (await post(b, '/check', 'MODULE main\n-- MARK_SLEEP\n')).json();
        assert.equal(r.timedOut, true);
        assert.ok(Date.now() - t0 < 5000);
    });
});

test('a failing nuXmv returns its exit code and stderr', async () => {
    await withBridge({}, async b => {
        const r = await (await post(b, '/check', 'MODULE main\n-- MARK_FAIL\n')).json();
        assert.equal(r.exit, 3);
        assert.match(r.stderr, /boom/);
    });
});

test('/check without nuXmv says not found', async () => {
    await withBridge({ bin: path.join(scratch, 'missing') }, async b => {
        const res = await post(b, '/check', 'MODULE main\n');
        assert.equal(res.status, 503);
        assert.match((await res.json()).message, /not found/);
    });
});

test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));
