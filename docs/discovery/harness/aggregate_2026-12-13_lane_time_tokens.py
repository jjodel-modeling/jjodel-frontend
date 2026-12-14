#!/usr/bin/env python3
"""P-2026-12-13-2230: aggregates over the JSON written by measure_2026-12-13_lane_time_tokens.py.

Usage: python3 -I aggregate_2026-12-13_lane_time_tokens.py /tmp/lanes_2230.json <repo>
Prints one block per question (Q1..Q6). Window = 14 days, so 'per week' = total / 2.
"""
import json, sys, subprocess, statistics as st, re, os, glob
from collections import defaultdict

D = json.load(open(sys.argv[1]))
REPO = sys.argv[2] if len(sys.argv) > 2 else '.'
LANES = os.path.expanduser('~/.jjodel-lanes')
lanes, gates = D['lanes'], D['gates']

def q(xs, p):
    xs = sorted(x for x in xs if x is not None)
    if not xs: return None
    k = (len(xs) - 1) * p
    lo = int(k); hi = min(lo + 1, len(xs) - 1)
    return xs[lo] + (xs[hi] - xs[lo]) * (k - lo)

def fmt(xs, unit=60.0, nd=1):
    xs = [x for x in xs if x is not None]
    if not xs: return 'n=0'
    return 'n=%d med=%.*f p90=%.*f sum=%.*f' % (len(xs), nd, q(xs, .5) / unit, nd, q(xs, .9) / unit, nd, sum(xs) / unit)

# ---- phase labelling of runs -------------------------------------------------------------
for L in lanes:
    runs = L['runs']
    has_resume = any(r['kind'] == 'resume' for r in runs)
    first_resume = next((r['i'] for r in runs if r['kind'] == 'resume'), None)
    L['p2resumed'] = False
    for r in runs:
        if L['kind'] == 'discovery': r['phase'] = 'phase1'
        elif L['kind'] in ('merge-session',): r['phase'] = 'merge'
        elif L['kind'] == 'full' and has_resume and r['i'] < first_resume:
            # a Phase 1 that ended at a hard stop and was resumed into Phase 2 in the same session line
            r['phase'] = 'phase1'
        else: r['phase'] = 'impl'
        r['wall'] = (r['last'] - r['first']) if r['first'] and r['last'] else None
    if L['kind'] == 'full' and has_resume and runs[first_resume - 1]['outcome'] == 'hard-stop' and first_resume > 0:
        L['p2resumed'] = True

gate_by_run = defaultdict(float)
for g in gates:
    if g['where'] == 'session' and g['dur']:
        gate_by_run[(g['pid'], g['run'])] += g['dur']

print('== Q1 time per phase (minutes) ==')
KINDS = ['discovery', 'full', 'fast', 'merge-session', 'merge-direct']
for k in KINDS:
    Ls = [L for L in lanes if L['kind'] == k]
    print('-- %s: %d lanes' % (k, len(Ls)))
    if k == 'merge-direct':
        tot = [L['direct']['end'] - L['direct']['start'] for L in Ls if L['direct'] and L['direct']['end']]
        print('   total', fmt(tot))
        for gk in ('typecheck', 'typecheck:scripts', 'vitest-full', 'vitest-targeted', 'build', 'check'):
            per = defaultdict(float)
            for g in gates:
                if g['where'] == 'direct' and g['kind'] == gk and g['dur'] is not None: per[g['pid']] += g['dur']
            print('   gate %-18s per lane %s' % (gk, fmt(list(per.values()))))
        continue
    phases = sorted({r['phase'] for L in Ls for r in L['runs']})
    for ph in phases:
        wall, gt, nongate = [], [], []
        for L in Ls:
            w = sum(r['wall'] or 0 for r in L['runs'] if r['phase'] == ph)
            g = sum(gate_by_run.get((L['pid'], r['i']), 0) for r in L['runs'] if r['phase'] == ph)
            if w: wall.append(w); gt.append(g); nongate.append(w - g)
        print('   %-7s wall %s' % (ph, fmt(wall)))
        print('   %-7s gates %s | rest %s' % (ph, fmt(gt), fmt(nongate)))
    for gk in ('typecheck', 'typecheck:scripts', 'vitest-full', 'vitest-targeted', 'vitest-perf', 'build', 'check'):
        per = defaultdict(float)
        for g in gates:
            if g['where'] == 'session' and g['laneKind'] == k and g['kind'] == gk and g['dur']: per[g['pid']] += g['dur']
        if per: print('   gate %-18s per lane (lanes running it) %s' % (gk, fmt(list(per.values()))))
    # gaps between runs
    wait_resume, wait_ceiling = [], []
    for L in Ls:
        rs = L['runs']
        for a, b in zip(rs, rs[1:]):
            if a['last'] and b['at']:
                gap = b['at'] - a['last']
                if gap < 0: continue
                (wait_ceiling if b['kind'] == 'fresh' else wait_resume).append(gap)
    print('   wait before resume/GO %s' % fmt(wait_resume))
    print('   gap at ceiling restart %s' % fmt(wait_ceiling))

# lock waits (RC-56, in force from 2026-12-13 ~11:00)
lock_lines = 0
for p in glob.glob(os.path.join(LANES, 'P-2026-12-13-*', 'stderr.log')):
    try: lock_lines += sum(1 for l in open(p, errors='ignore') if re.search(r'lock', l, re.I))
    except Exception: pass
print('-- RC-56 lock: stderr lines mentioning a lock in 2026-12-13 lanes:', lock_lines,
      '| lock dirs now:', len(glob.glob(os.path.join(LANES, 'locks', '*'))))

print('\n== Q2 tokens per phase (context = input+cache_read+cache_creation; M tokens) ==')
for k in KINDS:
    Ls = [L for L in lanes if L['kind'] == k and L['runs']]
    if not Ls: continue
    for ph in sorted({r['phase'] for L in Ls for r in L['runs']}):
        ctx = [sum(r['ctx'] for r in L['runs'] if r['phase'] == ph) for L in Ls]
        out = [sum(r['out'] for r in L['runs'] if r['phase'] == ph) for L in Ls]
        ctx = [c for c in ctx if c]
        print('-- %-13s %-7s ctx %s | out %s' % (k, ph, fmt(ctx, 1e6, 2), fmt([o for o in out if o], 1e3, 0) + ' (k)'))
fresh = [(L, r) for L in lanes for r in L['runs'] if r['kind'] == 'fresh']
sessions = sum(1 for L in lanes for r in L['runs'] if r['kind'] in ('start', 'merge', 'fresh', 'chain'))
lanes_ceiling = {L['pid'] for L, r in fresh}
print('-- ceiling restarts: %d fresh runs in %d lanes, of %d sessions; lanes with >=1: %d of %d' %
      (len(fresh), len(lanes_ceiling), sessions, len(lanes_ceiling), sum(1 for L in lanes if L['runs'])))
for k in KINDS:
    n = sum(1 for L in lanes if L['kind'] == k and L['runs'])
    c = sum(1 for L in lanes if L['kind'] == k and L['pid'] in lanes_ceiling)
    if n: print('   %-13s %d of %d lanes hit the ceiling' % (k, c, n))
print('-- cost of a ceiling restart: first-call context %s' % fmt([r['firstCtx'] for L, r in fresh], 1e3, 0) + ' (k)')
print('   context spent before the first Edit/Write %s' % fmt([r['ctxBeforeFirstEdit'] for L, r in fresh if r['ctxBeforeFirstEdit'] is not None], 1e6, 2) + ' (M)')
print('   whole fresh run ctx %s' % fmt([r['ctx'] for L, r in fresh], 1e6, 2) + ' (M)')
print('   wall time of fresh runs %s' % fmt([r['wall'] for L, r in fresh]))
# Phase 2 resumed in the discovery session vs Phase 2 started in its own lane
res_l = [L for L in lanes if L.get('p2resumed')]
fr_l = [L for L in lanes if L['kind'] == 'full' and not any(r['kind'] == 'resume' for r in L['runs']) and L['runs']]
def p2_ceiling(L):
    first_resume = next(r['i'] for r in L['runs'] if r['kind'] == 'resume')
    return any(r['kind'] == 'fresh' and r['i'] > first_resume for r in L['runs'])
def p2_ctx(L):
    first_resume = next(r['i'] for r in L['runs'] if r['kind'] == 'resume')
    return sum(r['ctx'] for r in L['runs'] if r['i'] >= first_resume)
print('-- Phase 2 resumed in the discovery session: %d lanes, %d hit the ceiling during Phase 2; Phase 2 ctx %s' %
      (len(res_l), sum(1 for L in res_l if p2_ceiling(L)), fmt([p2_ctx(L) for L in res_l], 1e6, 2)))
print('   first Phase 2 call context (resumed) %s' % fmt([next(r for r in L['runs'] if r['kind'] == 'resume')['firstCtx'] for L in res_l], 1e3, 0) + ' (k)')
print('-- full lanes run as one fresh session line (no resume): %d lanes, %d hit the ceiling; ctx %s' %
      (len(fr_l), sum(1 for L in fr_l if L['pid'] in lanes_ceiling), fmt([sum(r['ctx'] for r in L['runs']) for L in fr_l], 1e6, 2)))
print('   first call context (fresh start) %s' % fmt([L['runs'][0]['firstCtx'] for L in fr_l], 1e3, 0) + ' (k)')

print('\n== Q3 gates against diff ==')
def merge_sha(L):
    if L['kind'] == 'merge-direct': return L['direct'].get('merge') if L['direct'] else None
    r = subprocess.run(['git', '-C', REPO, 'log', '--all', '--merges', '-n', '1', '--format=%H', '--grep=' + L['pid']], capture_output=True, text=True)
    return r.stdout.strip() or None
def files_of(sha):
    r = subprocess.run(['git', '-C', REPO, 'diff', '--name-only', sha + '^1', sha], capture_output=True, text=True)
    return None if r.returncode else [f for f in r.stdout.split('\n') if f]
rows = []
for L in lanes:
    if L['kind'] not in ('merge-direct', 'merge-session'): continue
    sha = merge_sha(L)
    fs = files_of(sha) if sha else None
    vit = [g for g in gates if g['pid'] == L['pid'] and g['kind'] == 'vitest-full' and g['dur']]
    rows.append({'pid': L['pid'], 'kind': L['kind'], 'sha': sha, 'files': fs, 'src': None if fs is None else any(f.startswith('frontend/src/') for f in fs),
                 'scriptsOnly': None if fs is None else all(not f.startswith('frontend/') or f.startswith('frontend/scripts/') for f in fs),
                 'vitestSec': sum(g['dur'] for g in vit), 'nFull': len(vit)})
for k in ('merge-direct', 'merge-session'):
    R = [r for r in rows if r['kind'] == k]
    known = [r for r in R if r['src'] is not None]
    nosrc = [r for r in known if not r['src']]
    print('-- %s: %d merges, sha found %d, no frontend/src file %d (of which docs/scripts only %d)' % (k, len(R), len(known), len(nosrc), sum(1 for r in nosrc if r['scriptsOnly'])))
    print('   full-suite minutes on no-src merges: %s; full suites run %d' % (fmt([r['vitestSec'] for r in nosrc if r['vitestSec']]), sum(r['nFull'] for r in nosrc)))
    print('   full-suite minutes on src merges: %s' % fmt([r['vitestSec'] for r in known if r['src'] and r['vitestSec']]))
# reds caused by the merge on direct merges: failures in vitest-after not in vitest-before
def failing(p):
    try: d = json.load(open(p))
    except Exception: return None
    return {(t.get('name'), a.get('fullName')) for t in d.get('testResults', []) for a in t.get('assertionResults', []) if a.get('status') == 'failed'}
caused = defaultdict(int); flaky_files = defaultdict(int)
for r in rows:
    if r['kind'] != 'merge-direct': continue
    b = failing(os.path.join(LANES, r['pid'], 'vitest-before.json')); a = failing(os.path.join(LANES, r['pid'], 'vitest-after.json'))
    if a is None or b is None: caused['unreadable'] += 1; continue
    new = a - b
    key = ('src' if r['src'] else 'nosrc') if r['src'] is not None else 'unknown'
    caused[key + ':merges'] += 1
    if new: caused[key + ':new-red'] += 1
    for f, _ in new: flaky_files[os.path.basename(f or '')] += 1
print('-- direct merges, failures after not before:', dict(caused))
print('   files of those new reds (top):', sorted(flaky_files.items(), key=lambda x: -x[1])[:6])
sess_nosrc_red = [(r['pid']) for r in rows if r['kind'] == 'merge-session' and r['src'] is False and any(g['pid'] == r['pid'] and g['kind'] == 'vitest-full' and g['failed'] for g in gates)]
print('-- merge sessions without src whose full suite printed failures:', len(sess_nosrc_red), sess_nosrc_red[:5])
json.dump(rows, open('/tmp/q3_rows_2230.json', 'w'))

print('\n== Q4 load and concurrency ==')
full = [g for g in gates if g['kind'] == 'vitest-full' and g['dur'] and g['dur'] > 30]
for g in full:
    g['overlap'] = sum(1 for h in full if h is not g and h['start'] < g['start'] + g['dur'] and g['start'] < h['start'] + h['dur'])
runs_iv = [(r['first'], r['last']) for L in lanes for r in L['runs'] if r['first'] and r['last']]
runs_iv += [(L['direct']['start'], L['direct']['end']) for L in lanes if L['direct'] and L['direct']['end']]
for g in full:
    g['lanesActive'] = sum(1 for a, b in runs_iv if a <= g['start'] <= b) - 1
ov = [g for g in full if g['overlap'] > 0]
print('-- full suites (>30 s): %d; ran while another full suite ran: %d (%.0f%%)' % (len(full), len(ov), 100.0 * len(ov) / max(1, len(full))))
for lab, sel in (('alone', lambda g: g['overlap'] == 0), ('overlapped', lambda g: g['overlap'] > 0)):
    print('   %-10s duration %s' % (lab, fmt([g['dur'] for g in full if sel(g)])))
for lab, sel in (('<=2 lanes active', lambda g: g['lanesActive'] <= 2), ('3-4', lambda g: 3 <= g['lanesActive'] <= 4), ('>=5', lambda g: g['lanesActive'] >= 5)):
    print('   %-16s duration %s' % (lab, fmt([g['dur'] for g in full if sel(g)])))
fd = [g for g in full if g['where'] == 'direct']
print('   direct-merge full suites: alone %s | overlapped %s' % (fmt([g['dur'] for g in fd if g['overlap'] == 0]), fmt([g['dur'] for g in fd if g['overlap'] > 0])))
ld = [g for g in gates if g.get('load') is not None]
print('-- gates with an uptime reading in the same command: %d' % len(ld))
for lo, hi in ((0, 10), (10, 25), (25, 1e9)):
    s = [g for g in ld if lo <= g['load'] < hi and g['dur']]
    print('   load [%g,%g): n=%d, vitest-full dur %s, timeout mentions in output %d' % (lo, hi, len(s), fmt([g['dur'] for g in s if g['kind'] == 'vitest-full']), sum(1 for g in s if g['timeoutMentions'])))
to = [g for g in gates if g['where'] == 'session' and g['kind'] == 'vitest-full' and g['failed'] and g['timeoutMentions']]
print('-- session full suites with failures and a timeout mention: %d of %d with failures' % (len(to), sum(1 for g in gates if g['where'] == 'session' and g['kind'] == 'vitest-full' and g['failed'])))
tdirect = 0; tdirect_n = 0
for L in lanes:
    if L['kind'] != 'merge-direct': continue
    p = os.path.join(LANES, L['pid'], 'vitest-after.json')
    try: d = json.load(open(p))
    except Exception: continue
    msgs = [m for t in d.get('testResults', []) for a in t.get('assertionResults', []) for m in (a.get('failureMessages') or [])]
    if msgs: tdirect_n += 1
    if any(re.search(r'timed out', m, re.I) for m in msgs): tdirect += 1
print('-- direct merges whose vitest-after had failures: %d; with a "timed out" failure: %d' % (tdirect_n, tdirect))
by = [(g['overlap'], 1 if (g.get('failed') or 0) else 0) for g in full if g['where'] == 'session']

print('\n== Q6 tiers ==')
# per-token weights fitted from the result events: cost = a*in + b*cache_write + c*cache_read + d*out, per model
from itertools import product
obs = defaultdict(list)
for L in lanes:
    for r in L['runs']:
        for m, u in (r.get('modelUsage') or {}).items():
            if u.get('costUSD'):
                obs[m].append([u.get('inputTokens') or 0, u.get('cacheCreationInputTokens') or 0, u.get('cacheReadInputTokens') or 0, u.get('outputTokens') or 0, u['costUSD']])
def lstsq(rows):
    n = 4
    A = [[sum(r[i] * r[j] for r in rows) for j in range(n)] for i in range(n)]
    b = [sum(r[i] * r[4] for r in rows) for i in range(n)]
    for i in range(n):
        p = max(range(i, n), key=lambda k: abs(A[k][i])); A[i], A[p] = A[p], A[i]; b[i], b[p] = b[p], b[i]
        for k in range(i + 1, n):
            f = A[k][i] / A[i][i] if A[i][i] else 0
            A[k] = [x - f * y for x, y in zip(A[k], A[i])]; b[k] -= f * b[i]
    x = [0] * n
    for i in reversed(range(n)):
        x[i] = (b[i] - sum(A[i][j] * x[j] for j in range(i + 1, n))) / A[i][i] if A[i][i] else 0
    return x
W = {}
for m, rows_ in obs.items():
    if len(rows_) >= 4:
        W[m] = lstsq(rows_)
        print('-- %s: %d result events; $/Mtok in %.2f cache_write %.2f cache_read %.3f out %.2f' % (m, len(rows_), *[w * 1e6 for w in W[m]]))
heavy = next((m for m in W if 'opus' in m), None); light = next((m for m in W if 'sonnet' in m), None)
if heavy and light:
    # 14 light events do not determine 4 free weights (the input weight came out negative): fit one scale
    # on the heavy vector instead, light = s * heavy, s = sum(light cost) / sum(heavy-weighted light tokens).
    s_ = sum(r[4] for r in obs[light]) / sum(sum(w * t for w, t in zip(W[heavy], r[:4])) for r in obs[light])
    W[light] = [s_ * w for w in W[heavy]]
    print('-- light weights refitted as %.3f x heavy (one-parameter fit on %d events)' % (s_, len(obs[light])))
    def cost(w, r): return w[0] * r['in'] + w[1] * r['cw'] + w[2] * r['cr'] + w[3] * r['out']
    for lab, sel in (('merge-session', lambda L: L['kind'] == 'merge-session'), ('discovery', lambda L: L['kind'] == 'discovery'), ('all heavy lanes', lambda L: True)):
        rs = [r for L in lanes if sel(L) for r in L['runs'] if r['tier'] == 'heavy']
        h = sum(cost(W[heavy], r) for r in rs); l = sum(cost(W[light], r) for r in rs)
        print('   %-16s runs %d: heavy weight %.1f, same calls at light weight %.1f, ratio %.2f' % (lab, len(rs), h, l, l / h if h else 0))
    lt = [r for L in lanes for r in L['runs'] if r['tier'] == 'light']
    print('   light-tier runs in window: %d, outcomes %s' % (len(lt), sorted({r['outcome'] or 'none' for r in lt})))
tot = defaultdict(float)
for L in lanes:
    for r in L['runs']: tot[L['kind']] += r['cost'] or 0
s = sum(tot.values())
print('-- share of list-price weight by lane kind:', {k: '%.0f%%' % (100 * v / s) for k, v in tot.items()} if s else {})
