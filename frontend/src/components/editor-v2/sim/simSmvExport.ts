/**
 * The nuXmv export of a model's operational semantics (S4, P-2026-12-10-1731, R-GEN-45): a derivation of the
 * language, so it is reached from the language navigator, not from the Simulation pill. The pill keeps
 * «Load counterexample…», which starts a run, and reads the same `.smv` here for its name table.
 *
 * `loadOlDeps`, `loadOlSmvExport`, `downloadText` and `projectIdOfUser` moved verbatim from SimulationPanel.tsx
 * (report docs/discovery/discovery_2026-12-10_run_pill_everywhere.md, Q7); the panel imports them from here.
 */

import { DUser, LPointerTargetable, store } from '../../../joiner';
import { buildEvalContext } from '../../../jjscript';
import { olRunProgram, olSmvFile } from './simBridge';
import type { OlRunDeps } from './simBridge';
import type { OlSmvName } from '../../../model/objectLayer/olToSmv';

// The opsem compiler and the textual reader are codegen modules, reached by a dynamic import only (R-GEN-2,
// scripts/gates/check-codegen-lazy.ts), under the build flag as Toolbar's `CODEGEN_BUILD` (P-2026-12-05-0426). The bare
// text `import.meta.env.X` is the form Vite replaces; tsconfig has no vite/client types, hence the ts-ignore.
// @ts-ignore
const CODEGEN_BUILD: boolean = import.meta.env.VITE_CODEGEN === 'true';

/** The modules of an OL run, loaded once; `null` in a build without code generation. */
let olDepsLoaded: Promise<OlRunDeps | null> | null = null;
export function loadOlDeps(): Promise<OlRunDeps | null> {
    if (!olDepsLoaded) {
        olDepsLoaded = CODEGEN_BUILD
            ? Promise.all([
                import('../../../model/opsem/opsemCompile'),
                import('../../../codegen/textual/ui/TextualTab'),
                import('../../../model/objectLayer/olNucleus'),
                // P-2026-12-07-0030: the property modules of Debug and Verify, behind the same flag.
                import('../../../model/opsem/opsemProps'),
                import('../../../model/objectLayer/olVerify'),
            ]).then(([c, t, n, p, v]) => ({
                compile: c.compileOpsem, textInput: (globals, lookup) => t.textInputOf(globals, lookup), nucleus: n.olNucleus,
                check: {
                    context: p.opsemPropContext, property: p.opsemProperty, reach: p.reachQuery, watch: p.evalOpsemWatch,
                    verifyModel: v.olVerifyModel, verdicts: v.olVerdicts,
                },
            }))
            : Promise.resolve(null);
    }
    return olDepsLoaded;
}

/** The OL back end with its name header (`olSmvExport.ts`), loaded once on the menu's first use (D4, P-2026-12-05-0615). */
let olSmvLoaded: Promise<typeof import('../../../model/objectLayer/olSmvExport')> | null = null;
export function loadOlSmvExport(): Promise<typeof import('../../../model/objectLayer/olSmvExport')> {
    if (!olSmvLoaded) olSmvLoaded = import('../../../model/objectLayer/olSmvExport');
    return olSmvLoaded;
}

/** Downloads `text` as `fileName`, byte for byte (no line-ending conversion). */
export function downloadText(fileName: string, text: string): void {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** The project of the current user, as validation reads it (validationContext.ts); '' when none. */
export function projectIdOfUser(): string {
    try {
        return (LPointerTargetable.fromPointer(DUser.current as any) as any)?.project?.id ?? '';
    } catch {
        return '';
    }
}

/** A model's `.smv` with its name table, or why there is none. */
export type ModelSmv =
    | { readonly ok: true; readonly fileName: string; readonly smv: string; readonly names: ReadonlyMap<string, OlSmvName> }
    | { readonly ok: false; readonly message: string };

/**
 * The OL program of `modelId` and its `.smv` with the name header (D4, P-2026-12-05-0615): the program compiled from the
 * lookup (simBridge.ts `olRunProgram`), so no run is needed; the back end loaded on first use. A refusal is a message,
 * never a throw. The model's metamodel is the one its semantics is read on, the model's name names the file.
 */
export async function modelSmv(modelId: string): Promise<ModelSmv> {
    const deps = await loadOlDeps();
    if (!deps) return { ok: false, message: 'Operational semantics runs need the code generation build.' };
    const lookup: any = (store.getState() as any).idlookup ?? {};
    const dModel: any = lookup[modelId];
    const configModelId: string | null = typeof dModel?.instanceof === 'string' ? dModel.instanceof : null;
    const p = olRunProgram(lookup, modelId, configModelId, projectIdOfUser(), buildEvalContext, deps);
    if (!p.ok) return { ok: false, message: p.reason };
    const r = (await loadOlSmvExport()).exportOlSmv(p.program);
    const file = olSmvFile(String(dModel?.name ?? ''), r);
    if (!file.ok || !r.ok) return { ok: false, message: file.ok ? 'Export to nuXmv refused.' : file.message };
    return { ok: true, fileName: file.fileName, smv: file.text, names: r.names };
}

/** «Export to nuXmv…» from the language navigator: `<model>.smv` downloaded; the line to show, and whether it is an error. */
export async function exportModelSmv(modelId: string): Promise<{ readonly text: string; readonly error: boolean }> {
    try {
        const r = await modelSmv(modelId);
        if (!r.ok) return { text: r.message, error: true };
        downloadText(r.fileName, r.smv);
        return { text: `Exported ${r.fileName}.`, error: false };
    } catch (e: unknown) {
        return { text: `Export to nuXmv failed: ${e instanceof Error ? e.message : String(e)}.`, error: true };
    }
}
