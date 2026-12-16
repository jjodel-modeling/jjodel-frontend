#!/usr/bin/env python3
"""P-2026-12-13-2230: where lane time and tokens go (read-only).

Reads ~/.jjodel-lanes/P-*/ for lanes whose first run started on or after WINDOW_START and writes
one JSON of per-run and per-gate records to the path given as argv[1] (default /tmp/lanes_2230.json),
then prints the aggregates the report cites (Q1, Q2, Q3 inputs, Q4, Q6).

Definitions (report section 1):
- run: one line of runs.jsonl; its log slice is [logFrom, next logFrom) of log.jsonl.
- run wall time: first to last timestamped event in the slice.
- gap: next run's `at` minus this run's last event (waiting for a resume, a GO, or a ceiling restart).
- tokens of a call: input + cache_read + cache_creation (context), output separately; dedup by message.id.
- gate in a session: a Bash tool_use whose command runs typecheck, vitest/npm test, build or check:*;
  duration = tool_result timestamp minus the timestamp of the assistant event carrying the tool_use.
- gate in a direct merge: lane-run runs them sequentially; duration = birth time of the next gate log
  (or exit.txt mtime for the last) minus the birth time of this one.
"""
import json, os, re, sys, glob, subprocess
from datetime import datetime, timezone

LANES = os.path.expanduser('~/.jjodel-lanes')
REPO = os.path.expanduser('~/jjodel-w-perfmeasure')
WINDOW_START = datetime(2026, 11, 29, 0, 0, tzinfo=timezone.utc).timestamp()
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/lanes_2230.json'

def ts(s):
    if s is None: return None
    try:
        return datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()
    except Exception:
        return None

def gate_kind(cmd):
    c = cmd
    if '<<' in c or 'python3 -' in c:
        return None
    if not re.search(r'npm (run )?(test|typecheck|build|check:)|npm test|npx vitest run|npx tsc', c):
        return None
    if re.search(r'npm run test:perf|--mode perf', c): return 'vitest-perf'
    m = re.search(r'npm (?:run )?test\b(?!:)(.*)', c) or re.search(r'npx vitest run(.*)', c)
    if m:
        rest = re.split(r'\||&&|;', m.group(1))[0]
        rest = re.sub(r'\d?>&\d|\d?>\s*\S+', '', rest)
        args = [a for a in rest.split() if not a.startswith('-')]
        return 'vitest-full' if not args else 'vitest-targeted'
    if re.search(r'npm run typecheck:scripts', c): return 'typecheck:scripts'
    if re.search(r'npm run typecheck|npx tsc', c): return 'typecheck'
    if re.search(r'npm run build', c): return 'build'
    if re.search(r'npm run check:', c): return 'check'
    return None

def prompt_header(lane_dir, pid):
    paths = []
    try:
        with open(os.path.join(lane_dir, 'prompt.txt')) as fh: paths.append(fh.read().strip())
    except Exception: pass
    paths += glob.glob(os.path.join(REPO, 'docs/prompts', 'claude_%s_%s_*.md' % (pid[2:12], pid[13:17])))
    for p in paths:
        try:
            with open(p) as fh: txt = fh.read(6000)
        except Exception: continue
        m = re.search(r'^Lane:\s*(.*)$', txt, re.M)
        return (m.group(1) if m else ''), os.path.basename(p), txt
    return '', '', ''

def lane_kind(header, txt, runs, is_direct):
    h = header.lower()
    if is_direct: return 'merge-direct'
    if runs and runs[0].get('kind') == 'merge': return 'merge-session'
    if h.startswith('full (merge') or 'merge' in h.split(';')[0] and h.startswith('full (merge'): return 'merge-session'
    if h.startswith('discovery'): return 'discovery'
    if h.startswith('fast'): return 'fast'
    if re.search(r'phase 2|fase 2', txt[:1500], re.I) and re.search(r'Corregge|Phase 1 report|discovery report', txt, re.I) and 'hard stop' not in h:
        pass
    return 'full'

def read_slice(path, start, end):
    with open(path, 'rb') as fh:
        fh.seek(start)
        data = fh.read(None if end is None else max(0, end - start))
    out = []
    for line in data.splitlines():
        try: out.append(json.loads(line))
        except Exception: pass
    return out

records = []
gates = []
for lane_dir in sorted(glob.glob(os.path.join(LANES, 'P-*'))):
    pid = os.path.basename(lane_dir)
    if not re.match(r'P-\d{4}-\d{2}-\d{2}-\d{4}$', pid): continue
    st = os.path.join(lane_dir, 'started.txt')
    try:
        with open(st) as fh: started = int(fh.read().strip().split()[0]) / 1000
    except Exception:
        continue
    if started < WINDOW_START: continue
    is_direct = os.path.exists(os.path.join(lane_dir, 'direct.json'))
    runs = []
    rp = os.path.join(lane_dir, 'runs.jsonl')
    if os.path.exists(rp):
        with open(rp) as fh:
            for l in fh:
                try: runs.append(json.loads(l))
                except Exception: pass
    header, pfile, ptxt = prompt_header(lane_dir, pid)
    kind = lane_kind(header, ptxt, runs, is_direct)
    two_phase = bool(re.search(r'two-phase|Phase 1|Fase 1|hard stop at the report|HARD STOP', header + ptxt[:3000], re.I))
    lane = {'pid': pid, 'kind': kind, 'header': header[:80], 'started': started, 'twoPhase': two_phase, 'runs': [], 'direct': None}
    if is_direct:
        try:
            with open(os.path.join(lane_dir, 'result.json')) as fh: res = json.load(fh)
        except Exception: res = {}
        logs = sorted(glob.glob(os.path.join(lane_dir, 'gate-*.log')), key=lambda p: os.stat(p).st_birthtime)
        ex = os.path.join(lane_dir, 'exit.txt')
        end_all = os.stat(ex).st_mtime if os.path.exists(ex) else None
        for i, p in enumerate(logs):
            b = os.stat(p).st_birthtime
            e = os.stat(logs[i + 1]).st_birthtime if i + 1 < len(logs) else end_all
            name = os.path.basename(p)[5:-4]
            k = 'vitest-full' if name.startswith('vitest') and name != 'vitest-incoming' else ('vitest-targeted' if name == 'vitest-incoming' else ('typecheck' if name.startswith('typecheck') and name != 'typecheck:scripts' else ('typecheck:scripts' if name == 'typecheck:scripts' else ('build' if name == 'build' else 'check'))))
            gates.append({'pid': pid, 'laneKind': kind, 'where': 'direct', 'name': name, 'kind': k, 'start': b, 'dur': (e - b) if e else None})
        lane['direct'] = {'start': started, 'end': end_all, 'merge': res.get('merge'), 'outcome': res.get('outcome'),
                          'gates': res.get('gates'), 'tree': res.get('tree')}
    lp = os.path.join(lane_dir, 'log.jsonl')
    if runs and os.path.exists(lp):
        size = os.path.getsize(lp)
        for i, r in enumerate(runs):
            a = r.get('logFrom') or 0
            b = runs[i + 1].get('logFrom') if i + 1 < len(runs) else None
            if b is not None and b < a: b = None
            evs = read_slice(lp, a, b)
            seen = {}
            pending = {}
            first_t = last_t = None
            first_edit_ctx = None
            ctx_before_edit = 0
            for ev in evs:
                t = ts(ev.get('timestamp'))
                if t:
                    first_t = t if first_t is None else min(first_t, t)
                    last_t = t if last_t is None else max(last_t, t)
                if ev.get('type') == 'assistant' and ev.get('parent_tool_use_id') is None:
                    msg = ev.get('message', {})
                    mid = msg.get('id')
                    u = msg.get('usage') or {}
                    if mid and mid not in seen:
                        seen[mid] = {'ctx': (u.get('input_tokens') or 0) + (u.get('cache_read_input_tokens') or 0) + (u.get('cache_creation_input_tokens') or 0),
                                     'out': u.get('output_tokens') or 0, 'cw': u.get('cache_creation_input_tokens') or 0,
                                     'cr': u.get('cache_read_input_tokens') or 0, 'in': u.get('input_tokens') or 0, 'model': msg.get('model')}
                        if first_edit_ctx is None: ctx_before_edit += seen[mid]['ctx']
                    for c in msg.get('content') or []:
                        if c.get('type') == 'tool_use':
                            if c.get('name') in ('Edit', 'Write') and first_edit_ctx is None:
                                first_edit_ctx = len(seen)
                            if c.get('name') == 'Bash':
                                cmd = (c.get('input') or {}).get('command', '')
                                k = gate_kind(cmd)
                                if k:
                                    pending[c['id']] = (k, t, cmd[:160], bool((c.get('input') or {}).get('run_in_background')))
                elif ev.get('type') == 'user' and ev.get('parent_tool_use_id') is None:
                    for c in (ev.get('message', {}).get('content') or []) if isinstance(ev.get('message', {}).get('content'), list) else []:
                        if c.get('type') == 'tool_result' and c.get('tool_use_id') in pending:
                            k, t0, cmd, bg = pending.pop(c['tool_use_id'])
                            txt = c.get('content')
                            if isinstance(txt, list): txt = ' '.join(x.get('text', '') for x in txt if isinstance(x, dict))
                            txt = txt or ''
                            m = re.search(r'(\d+) failed', txt)
                            to = len(re.findall(r'[Tt]imed? ?out|timeout', txt))
                            la = re.search(r'load averages?: ([\d.]+)', txt)
                            gates.append({'pid': pid, 'laneKind': kind, 'where': 'session', 'run': i, 'runKind': r.get('kind'), 'kind': k, 'start': t0,
                                          'dur': (t - t0) if (t and t0 and not bg) else None, 'bg': bg, 'cmd': cmd,
                                          'failed': int(m.group(1)) if m else 0, 'timeoutMentions': to, 'load': float(la.group(1)) if la else None})
            calls = list(seen.values())
            ceiling = None
            lane['runs'].append({'i': i, 'kind': r.get('kind'), 'tier': r.get('tier'), 'model': r.get('effectiveModel') or r.get('requestedModel'),
                                 'outcome': r.get('outcome'), 'reason': (r.get('reason') or '')[:60], 'at': ts(r.get('at')) if r.get('at') else None,
                                 'session': r.get('session'), 'first': first_t, 'last': last_t, 'calls': len(calls),
                                 'ctx': sum(c['ctx'] for c in calls), 'out': sum(c['out'] for c in calls),
                                 'in': sum(c['in'] for c in calls), 'cr': sum(c['cr'] for c in calls), 'cw': sum(c['cw'] for c in calls),
                                 'maxCtx': max([c['ctx'] for c in calls] or [0]), 'firstCtx': calls[0]['ctx'] if calls else 0,
                                 'ctxBeforeFirstEdit': ctx_before_edit if first_edit_ctx is not None else None,
                                 'cost': None})
            for ev in evs:
                if ev.get('type') == 'result' and ev.get('session_id') == r.get('session'):
                    lane['runs'][-1]['cost'] = ev.get('total_cost_usd')
                    lane['runs'][-1]['durationMs'] = ev.get('duration_ms')
                    lane['runs'][-1]['usage'] = ev.get('usage')
                    lane['runs'][-1]['modelUsage'] = {k: {kk: v.get(kk) for kk in ('inputTokens', 'outputTokens', 'cacheReadInputTokens', 'cacheCreationInputTokens', 'costUSD')} for k, v in (ev.get('modelUsage') or {}).items()}
    records.append(lane)

with open(OUT, 'w') as fh:
    json.dump({'lanes': records, 'gates': gates}, fh)
print('lanes', len(records), 'gates', len(gates), '->', OUT)
