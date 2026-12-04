import { describe, it, expect, vi } from 'vitest';

/**
 * A containment inherited from a superclass, in a target descriptor that lists only the
 * class's own `references` (P-2026-12-02-0926, T3).
 *
 * `buildTargetClassIndex` reads `allReferences` before `references`; a descriptor without
 * the first hides `State.transitions` from `Initial`, so a binding of `Initial.transitions`
 * is not placed and its targets stay at the root. That is unchanged here: the executor now
 * says so, once when the binding is made and once per target left at the root.
 *
 * The joiner barrel is mocked as in nested-feature-creation.test.ts (it drags in monaco,
 * which reads `window` at import); the lexer, parser and executor run unstubbed.
 */
vi.mock('../../joiner', () => ({
    U: {
        asNumber: (val: any, returnInvalid: any = 0, returnNAN: any = NaN): number => {
            if (isNaN(val)) return returnNAN;
            if (typeof val === 'number') return val;
            const v = +val;
            if (isNaN(v)) return returnInvalid;
            return v;
        },
    },
}));

import { JjtlLexer } from '../lexer/lexer';
import { JjtlParser } from '../parser/parser';
import { execute } from '../executor/executor';
import type { TransformationAST } from '../types/ast';

function parseJjtl(body: string): TransformationAST {
    const { tokens } = new JjtlLexer('transformation T\nfrom S\nto Tg\n\n' + body.trim()).tokenize();
    const { ast, errors } = new JjtlParser(tokens).parse();
    expect(errors).toEqual([]);
    return ast!;
}

const named = (n: string) => ({ name: n });
const transitions = { name: 'transitions', composition: true, upperBound: -1, type: { name: 'Transition' } };

/** Two levels: `State` declares the containment, `Initial` extends it. `ownOnly`: Initial lists only its own references. */
function target(ownOnly: boolean, chain: 'two' | 'three' = 'two') {
    const top = chain === 'three' ? 'Vertex' : 'State';
    const classes: any[] = [
        { className: 'DClass', name: top, attributes: [named('name')], references: [transitions] },
        { className: 'DClass', name: 'Transition', attributes: [named('name')], references: [] },
    ];
    if (chain === 'three') {
        classes.push({ className: 'DClass', name: 'State', attributes: [], references: [], extends: ['Vertex'] });
    }
    classes.push(ownOnly
        ? { className: 'DClass', name: 'Initial', attributes: [], references: [], extends: ['State'] }
        : {
            className: 'DClass', name: 'Initial',
            attributes: [], allAttributes: [named('name')],
            references: [], allReferences: [transitions],
            extends: ['State'],
        });
    return { classes };
}

const el = (id: string, className: string, extra: Record<string, any> = {}) =>
    ({ id, name: id, className, __type: className, ...extra });

const SOURCE = [
    el('s0', 'SInit', { out: [{ __ref: 't1' }, { __ref: 't2' }] }),
    el('t1', 'STr', { _containerId: 's0' }),
    el('t2', 'STr', { _containerId: 's0' }),
];

const RULES = parseJjtl([
    'SInit -> Initial {\n    name := name\n    transitions := out\n}',
    'STr -> Transition {\n    name := name\n}',
].join('\n\n'));

const inherited = (w: string) => w.startsWith("Feature 'transitions' of 'Initial' is a containment declared by its superclass");
const fallback = (w: string) => w.includes('falls back to the model root for lack of a container');

describe('a containment inherited from a superclass the target descriptor does not list', () => {
    it('warns once at the binding, naming the superclass (mutant: the binding-time warning dropped)', async () => {
        const result = await execute(RULES, SOURCE, target(true));
        expect(result.errors).toEqual([]);
        expect(result.warnings.filter(inherited)).toEqual([
            "Feature 'transitions' of 'Initial' is a containment declared by its superclass 'State', but the target " +
            'descriptor of \'Initial\' does not list it as one (inherited features belong in allReferences): its targets ' +
            'are bound as references and not placed in the container.',
        ]);
    });

    it('warns for each target left at the root, and leaves it there (mutant: the settle-time warning dropped)', async () => {
        const result = await execute(RULES, SOURCE, target(true));
        const [t1, t2] = result.targetModel!.instances.get('Transition')!;
        const initial = result.targetModel!.instances.get('Initial')![0];
        expect(result.warnings.filter(fallback)).toEqual([
            "Transition 't1' falls back to the model root for lack of a container: it is bound under Initial 's0'.transitions, " +
            "a containment of 'State' that the target descriptor does not list.",
            "Transition 't2' falls back to the model root for lack of a container: it is bound under Initial 's0'.transitions, " +
            "a containment of 'State' that the target descriptor does not list.",
        ]);
        // Additive only: where the elements land is what it was.
        expect(result.targetModel!.roots).toEqual([initial, t1, t2]);
        expect(result.targetModel!.containment?.get(t1)).toBeUndefined();
    });

    it('follows the superclasses transitively (mutant: only the direct superclasses read)', async () => {
        const result = await execute(RULES, SOURCE, target(true, 'three'));
        expect(result.warnings.filter(w => w.includes("declared by its superclass 'Vertex'"))).toHaveLength(1);
        expect(result.warnings.filter(fallback)).toHaveLength(2);
    });

    it('says nothing when the descriptor lists the inherited containment, and places the targets', async () => {
        const result = await execute(RULES, SOURCE, target(false));
        const initial = result.targetModel!.instances.get('Initial')![0];
        expect(result.errors).toEqual([]);
        expect(result.warnings.filter(w => inherited(w) || fallback(w))).toEqual([]);
        expect(result.targetModel!.roots).toEqual([initial]);
        expect(initial.transitions.map((t: any) => t.name)).toEqual(['t1', 't2']);
    });
});
