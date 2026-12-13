#!/usr/bin/env python3
"""P-2026-12-13-2230, Q5: architect-chat polls from ~/.jjodel-lanes/board/scratch/chat-polls.tsv (window from 2026-11-29).

The state column is free text written by the chats; a poll is 'idle' when it found the lane still running.
Prints polls, lanes, chats, polls per lane (median, p90, max), idle polls and their share.
"""
import os, statistics
from collections import Counter
F = os.path.expanduser('~/.jjodel-lanes/board/scratch/chat-polls.tsv')
rows = [l.rstrip('\n').split('\t') for l in open(F)][1:]
rows = [r for r in rows if len(r) >= 5 and r[0] >= '2026-11-29']
per_lane = Counter(r[1] for r in rows)
idle = [r for r in rows if r[4].startswith('running') or r[4].startswith('state: running') or r[4] == 'waiting']
xs = sorted(per_lane.values())
print('polls', len(rows), 'lanes', len(per_lane), 'chats', len({r[2] for r in rows}))
print('polls per lane: median', statistics.median(xs), 'p90', xs[int(0.9 * (len(xs) - 1))], 'max', xs[-1])
print('idle polls (lane still running):', len(idle), '%.0f%%' % (100.0 * len(idle) / len(rows)))
print('lanes with >= 3 idle polls:', sum(1 for k, v in Counter(r[1] for r in idle).items() if v >= 3))
print('polls per day:', '%.0f' % (len(rows) / 14.0))
