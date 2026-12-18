/**
 * Inputs of opsemFragRoute written by hand (P-2026-12-18-1352): the seven fragments of Pascal-0 in the syntax of
 * R-OPS-73..76 and `docs/design/jjsem-fragments-visual/main.html`, the tiny family where it has a written fragment
 * form (`tiny2..4.frag.opsem`), and stress inputs. Shared by the tests and `scripts/jjsem-fragment-router-render.ts`.
 */
import type { FragRouteArc, FragRouteInput, FragRouteKind, FragRouteNode } from '../opsemFragRoute.ts';

/** IBM Plex Mono 13px in a node, 12px in a label. */
export const nodeTextWidth = (t: string): number => Math.max(108, Math.round(t.length * 7.8 + 32));
export const labelMeasure = (t: string): number => t.length * 7.2;

const SIZE: Record<FragRouteKind, [number, number]> = {
  initial: [12, 12], final: [26, 26], connector: [20, 20], action: [0, 48], part: [0, 48], ghost: [0, 40],
};

/** A node; `text` is what it says (an id of a part, an evaluation, an assignment). */
export function nd(id: string, kind: FragRouteKind, text = '', note?: string): FragRouteNode & { text: string } {
  const [w, h] = SIZE[kind];
  return { id, kind, width: w || nodeTextWidth(text), height: h, text, ...(note ? { note } : {}) };
}

export function arc(id: string, from: string, to: string, guard?: string, effects?: string[]): FragRouteArc {
  return { id, from, to, ...(guard ? { guard } : {}), ...(effects ? { effects } : {}) };
}

export interface NamedInput extends FragRouteInput {
  readonly name: string;
  readonly nodes: ReadonlyArray<FragRouteNode & { text: string }>;
}

export const PASCAL0: NamedInput[] = [
  {
    name: 'If',
    nodes: [nd('init', 'initial'), nd('i', 'action', 'eval(i.cond)'), nd('i.then', 'part', 'i.then'),
      nd('i.else', 'part', 'i.else'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'i'), arc('a1', 'i', 'i.then', 'true'), arc('a2', 'i', 'i.else', 'false & i.else != null'),
      arc('a3', 'i', 'final', 'false & i.else = null'), arc('a4', 'i.then', 'final'), arc('a5', 'i.else', 'final')],
  },
  {
    name: 'While',
    nodes: [nd('init', 'initial'), nd('w', 'action', 'eval(w.cond)'), nd('w.body', 'part', 'w.body'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'w'), arc('a1', 'w', 'w.body', 'true'), arc('a2', 'w', 'final', 'false'), arc('a3', 'w.body', 'w')],
  },
  {
    name: 'Block',
    nodes: [nd('init', 'initial'), nd('b.stmts', 'part', 'b.stmts', '1..*'), nd('final', 'final', '', 'done')],
    arcs: [arc('a0', 'init', 'b.stmts'), arc('a1', 'b.stmts', 'final')],
  },
  {
    name: 'Compound',
    nodes: [nd('init', 'initial'), nd('c.stmts', 'part', 'c.stmts', '0..*'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'c.stmts'), arc('a1', 'c.stmts', 'final')],
  },
  {
    name: 'Assign',
    nodes: [nd('init', 'initial'), nd('a', 'action', 'a.target.[value] := eval(a.value)'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'a'), arc('a1', 'a', 'final')],
  },
  {
    name: 'Repeat',
    nodes: [nd('init', 'initial'), nd('r.stmts', 'part', 'r.stmts', '1..*'), nd('r', 'action', 'eval(r.cond)'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'r.stmts'), arc('a1', 'r.stmts', 'r'), arc('a2', 'r', 'final', 'true'), arc('a3', 'r', 'r.stmts', 'false')],
  },
  {
    name: 'For',
    nodes: [nd('init', 'initial'), nd('f', 'action', 'eval(f.from) <= eval(f.to)'), nd('f.body', 'part', 'f.body'),
      nd('conn', 'connector'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'f'),
      arc('a1', 'f', 'f.body', 'true', ['f.var.[value] := eval(f.from)', 'f.[limit] := eval(f.to)']),
      arc('a2', 'f', 'final', 'false'), arc('a3', 'f.body', 'conn'),
      arc('a4', 'conn', 'f.body', '[f.var.[value] < f.[limit]]', ['f.var.[value] := f.var.[value] + 1']),
      arc('a5', 'conn', 'final', '[else]')],
  },
];

const program = (n: string): NamedInput => ({
  name: `${n} Program`,
  nodes: [nd('init', 'initial'), nd('p.body', 'part', 'p.body'), nd('final', 'final', '', 'done')],
  arcs: [arc('a0', 'init', 'p.body'), arc('a1', 'p.body', 'final')],
});
const block = (n: string): NamedInput => ({
  name: `${n} Block`,
  nodes: [nd('init', 'initial'), nd('k.stmts', 'part', 'k.stmts', '0..*'), nd('final', 'final')],
  arcs: [arc('a0', 'init', 'k.stmts'), arc('a1', 'k.stmts', 'final')],
});
const assign = (n: string): NamedInput => ({
  name: `${n} Assign`,
  nodes: [nd('init', 'initial'), nd('a', 'action', 'a.target.[value] := eval(a.value)'), nd('final', 'final')],
  arcs: [arc('a0', 'init', 'a'), arc('a1', 'a', 'final')],
});
const ifPlain = (n: string): NamedInput => ({
  name: `${n} If`,
  nodes: [nd('init', 'initial'), nd('i', 'action', 'eval(i.cond)'), nd('i.then', 'part', 'i.then'),
    nd('i.else', 'part', 'i.else'), nd('final', 'final')],
  arcs: [arc('a0', 'init', 'i'), arc('a1', 'i', 'i.then', 'true'), arc('a2', 'i', 'i.else', 'false'),
    arc('a3', 'i.then', 'final'), arc('a4', 'i.else', 'final')],
});
const whilePlain = (n: string): NamedInput => ({
  name: `${n} While`,
  nodes: [nd('init', 'initial'), nd('w', 'action', 'eval(w.cond)'), nd('w.body', 'part', 'w.body'), nd('final', 'final')],
  arcs: [arc('a0', 'init', 'w'), arc('a1', 'w', 'w.body', 'true'), arc('a2', 'w', 'final', 'false'), arc('a3', 'w.body', 'w')],
});
const whileCatch = (n: string): NamedInput => ({
  name: `${n} While`,
  nodes: [nd('init', 'initial'), nd('w', 'action', 'eval(w.cond)'), nd('w.body', 'part', 'w.body'), nd('final', 'final')],
  arcs: [arc('a0', 'init', 'w'), arc('a1', 'w', 'w.body', 'true'), arc('a2', 'w', 'final', 'false'), arc('a3', 'w.body', 'w'),
    arc('a4', 'w.body', 'final', 'break'), arc('a5', 'w.body', 'w', 'continue')],
});
const raise = (n: string, exit: string): NamedInput => ({
  name: `${n} ${exit[0].toUpperCase()}${exit.slice(1)}`,
  nodes: [nd('init', 'initial'), nd('final', 'final', '', exit)],
  arcs: [arc('a0', 'init', 'final')],
});

export const TINY: NamedInput[] = [
  program('tiny2'), block('tiny2'), assign('tiny2'), whilePlain('tiny2'), ifPlain('tiny2'),
  program('tiny3'), block('tiny3'), assign('tiny3'), whileCatch('tiny3'), ifPlain('tiny3'), raise('tiny3', 'break'), raise('tiny3', 'continue'),
  program('tiny4'), block('tiny4'), assign('tiny4'), whileCatch('tiny4'), ifPlain('tiny4'), raise('tiny4', 'break'), raise('tiny4', 'continue'),
  {
    name: 'tiny4 For',
    nodes: [nd('init', 'initial'), nd('f.init', 'part', 'f.init'), nd('f', 'action', 'eval(f.cond)'), nd('f.body', 'part', 'f.body'),
      nd('f.step', 'part', 'f.step'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'f.init'), arc('a1', 'f.init', 'f'), arc('a2', 'f', 'f.body', 'true'), arc('a3', 'f', 'final', 'false'),
      arc('a4', 'f.body', 'f.step'), arc('a5', 'f.step', 'f'), arc('a6', 'f.body', 'final', 'break'), arc('a7', 'f.body', 'f.step', 'continue')],
  },
];

const longGuard = (v: string) => `[${v}.lo <= ${v}.hi & ${v}.count < ${v}.limit & ${v}.flag != null & ${v}.owner.kind = Loop & ${v}.depth <= 12]`;

export const STRESS: NamedInput[] = [
  {
    name: 'fan-out 8',
    nodes: [nd('init', 'initial'), nd('s', 'action', 'eval(s.sel)'),
      ...Array.from({ length: 8 }, (_, k) => nd(`s.c${k}`, 'part', `s.c${k}`)), nd('final', 'final')],
    arcs: [arc('a0', 'init', 's'),
      ...Array.from({ length: 8 }, (_, k) => arc(`b${k}`, 's', `s.c${k}`, `[eval(s.sel) = ${k}]`)),
      ...Array.from({ length: 8 }, (_, k) => arc(`c${k}`, `s.c${k}`, 'final'))],
  },
  {
    name: 'two loops back',
    nodes: [nd('init', 'initial'), nd('x', 'action', 'eval(x.cond)'), nd('x.a', 'part', 'x.a'), nd('x.b', 'part', 'x.b'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'x'), arc('a1', 'x', 'x.a', 'true'), arc('a2', 'x.a', 'x.b'), arc('a3', 'x.b', 'x', '[again]'),
      arc('a4', 'x.b', 'x.a', '[retry]', ['x.n := x.n + 1']), arc('a5', 'x', 'final', 'false'), arc('a6', 'x.b', 'final', '[else]')],
  },
  {
    name: 'long guards',
    nodes: [nd('init', 'initial'), nd('g', 'action', 'eval(g.cond)'), nd('g.then', 'part', 'g.then'), nd('g.else', 'part', 'g.else'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'g'), arc('a1', 'g', 'g.then', longGuard('g'), ['g.x := g.y + 1', 'g.z := eval(g.w)']),
      arc('a2', 'g', 'g.else', longGuard('h')), arc('a3', 'g.then', 'final'), arc('a4', 'g.else', 'final')],
  },
  {
    name: 'isolated node',
    nodes: [nd('init', 'initial'), nd('a', 'action', 'a.target.[value] := eval(a.value)'), nd('lone', 'action', 'eval(lone.x)'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'a'), arc('a1', 'a', 'final')],
  },
  {
    name: 'ghost',
    nodes: [nd('init', 'initial'), nd('c', 'action', 'eval(c.cond)'), nd('ghost', 'ghost', 'initial(c.next)'), nd('final', 'final')],
    arcs: [arc('a0', 'init', 'c'), arc('a1', 'c', 'ghost', 'true'), arc('a2', 'c', 'final', 'false')],
  },
];
