# Spec attive — indice consolidato

Aggiornato: 2026-09-14. Questo file sostituisce nel Project Knowledge le spec integrali, che vivono in `docs/spec/` nel repo (`alfonso-frontend-jjtl`). Qui: stato, catena di supersessione, invarianti essenziali, puntatore al file integrale. In caso di dubbio fa fede il file integrale nel repo.

## Catena di supersessione IR

```
ir_schema v1.1 (2026-06-08)  →  SUPERATA da v1.2
ir_schema v1.2 (2026-07-18)  →  VIGENTE (contratto dell'interprete EditorV2)
  ├── addendum row dispatch (2026-07-25)      → VIGENTE, additivo
  ├── addendum edge authoring (2026-07-26)    → VIGENTE, additivo su §7
  ├── addendum TextStyle ir-1.3 (2026-07-27)  → VIGENTE, additivo
  └── addendum FormSpec ir-1.3 (2026-08-28)   → VIGENTE, additivo
```

## ViewpointIR v1.2 — contratto dell'interprete
**File**: `docs/spec/claude_spec_2026-07-18_ir_schema_v1_2.md` · **Stato**: vigente

Retarget della v1.1: l'IR non è più un formato intermedio di generazione AI ma il contratto normativo tra viewpoint autorati ed EditorV2. Invarianti da tenere a mente in chat:

- Semantica di risoluzione normativa (§2); primitive invariate dalla v1.1 (PathExpr chiuso, Predicate booleano chiuso, Conditional).
- Editabilità (§5) e Interaction a livello viewpoint (§6) sono nuovi rispetto alla v1.1.
- Dependency set e reattività (§9): vincolo dell'interprete, non opzionale.
- Fallback espliciti (§10): l'interprete non inventa default silenziosi.
- Migrazione e marcatura (§11): rilevante per ogni modifica a VersionFixer. Emendata il 2026-08-13 da R-IRN-3: il degrado si segnala in authoring, non a canvas.

La v1.1 resta in `docs/spec/` solo come riferimento storico per le sezioni di lowering (IR → DViewElement) non riscritte nella v1.2.

`docs/specs/` (con la s) è stata ritirata il 2026-08-10 (fusione delle due copie, ratifiche R-FS1..R-FS7): i riferimenti storici a quel path si risolvono in `docs/spec/`.

## Addendum row dispatch
**File**: `docs/spec/claude_spec_2026-07-25_ir_row_dispatch_addendum.md` · **Stato**: vigente, implementato in tre fette (R1 resolver+guard, R2 suppression, R3 authoring preserve)

Dispatch totale delle row view con soppressione top-level; schema additivo sulla v1.2. Slice future dichiarate fuori scope in §8.

## Addendum edge authoring
**File**: `docs/spec/claude_spec_2026-07-26_ir_edge_authoring_addendum.md` · **Stato**: vigente; esteso dalle ratifiche edge expressiveness v2 (2026-08-02/03) e Eobj object-as-edge

Estende §7 della v1.2. Confine esplicito con la critical zone (§3): ogni fase che tocca sync/edge runtime passa dal two-phase. Decisioni successive (Eref, Eroute routing autorabile, endpoint editing non distruttivo slice A) sono in `decisions.md`, non riportate qui.

## Addendum TextStyle (ir-1.3)
**File**: `docs/spec/claude_spec_2026-07-27_ir_textstyle_addendum.md` · **Stato**: vigente, implementato (field popover + editor redesign 2b)

Primitiva `TextStyle` in `irTypes.ts`, aggancio additivo in quattro punti, semantica condizionale, `TextStyleEditor` riusabile. Persistenza con migration (§7): richiede bump VersionFixer se si tocca il default.

## Addendum FormSpec (ir-1.3)
**File**: `docs/spec/claude_spec_2026-08-28_ir_formspec_addendum.md` · **Stato**: vigente; descrittivo sulle Slice 1a/1b implementate. R-FRM-1 implementata (`4b7383dbf`, 2026-08-28), R-FRM-2 vigente per costruzione, R-FRM-3 ancora aperta

Seconda resa della stessa view: `FormSpec` opzionale su vertex, graphVertex e row, additivo su ir-1.3 (nessun bump, nessuna migrazione). Passthrough in compilazione, non compile: niente PathExpr, niente Predicate, nessun dependency set. Chiavi per NOME di feature. Vincolo duro: nessuna chiave `op` stringa dentro la struttura, o `irValidate` respinge l'intera view.

Le tre ratifiche (§12 del file integrale): **R-FRM-1** i `fieldCompartments` ordinano e intitolano ma non filtrano, i gruppi non reclamati vanno in coda con i titoli standard (fatto: `formSections.ts`, chiavi di sezione invariate, coda su `residual-<gruppo>`); **R-FRM-2** la rimozione da una lista lascia un buco e l'indice grezzo non è contrattuale, la lista logica è la sequenza dei valori pieni; **R-FRM-3** il canone di un attributo enum è il pointer al literal, il nome resta accettato solo in lettura come forma legacy dell'importer (apre due allineamenti: importer XMI e CHECK 10 della conformance).

Slice 2 (authoring del FormSpec), Slice 3 (form document) e il rifiuto al commit di uno spec incoerente sono fuori dall'addendum.

## Concern: languages (JjEL / JjTL / JjScript / JjLet / JjModal)
**File**: `docs/spec/concern_languages.md` · **Stato**: concern vivo, non superato

Documento di concern trasversale: identità di JjEL, stato JjTL (executor two-pass), JjScript, embedding JjLet/JjModal, roadmap data-driven. Contiene bug confermati dai test JjEL v1 e decisioni in tensione da rivedere: da consultare prima di qualsiasi lavoro sui linguaggi. Provenance delle decisioni tracciata al suo interno.

Fronte aperto dal 2026-08-14: JjEL come linguaggio delle espressioni dell'IR (R-J1..R-J6, ancora in stato di proposta). Discovery in `docs/discovery/discovery_2026-08-14_jjel_come_linguaggio_espressioni_ir.md`.

## Contratto della taglia delle forme (promozione dovuta)
**Dove**: `docs/ratifiche/claude_2026-08-14_memo_ratifica_taglia_forme_geometriche.md`, `docs/ratifiche/claude_2026-08-15_memo_contratto_contentrect_nel_registry.md` e `docs/discovery/discovery_2026-08-15_cablaggio_taglia_da_contenuto.md` · **Stato**: cablato e verificato a schermo (`115e8484d`, 2026-08-15)

`contentRect` / `boxForContent` / `boxForContentNumeric` / `boxFromIntrinsic` / `hasSizeSupplement` in `shapeRegistry.ts`, consumatore unico `viewpoint/ir/useContentSize.ts`. Decisioni D8..D13.

**La condizione per la promozione ad addendum della v1.2 è soddisfatta**: il contratto non è più inerte. Quattro invarianti da riportare nel file di spec quando si scrive:

- Il perimetro è la policy, non una lista di id: una forma è dimensionata dal contenuto quando `heightFactor > 1 || minAspect > 0`.
- La misura si prende alla taglia intrinseca (`max-content` sul content box), mai in posa: margini auto e righe flex ridistribuiscono con il box e l'iterazione diverge.
- Il contratto risponde in coordinate del contenuto; il chrome del box si somma dopo la formula, mai prima.
- La taglia derivata resta in sessione. `isResized` è il solo indicatore di taglia scelta da un umano e ha la precedenza.

Manca ancora il file in `docs/spec/`.

## Validazione definita dall'utente
**File**: `docs/spec/claude_spec_2026-09-08_user_defined_validation.md` · **Stato**: vigente, non implementata; nessuna Fase 2 aperta

Serie **R-VAL**. La validazione è un concern con viewpoint propri, multipli e selezionabili (R-VAL-1, R-VAL-2): il criterio di R-VP vale per i viewpoint di sintassi e non decide qui. Regole con proprietario di sola classe nella prima fetta (R-VAL-3), violazioni che non bloccano mai (R-VAL-4), attivazione a due livelli indipendenti, viewpoint e singola regola (R-VAL-5), regola con la stessa forma di una view ma non lo stesso tipo (R-VAL-6).

Invarianti da tenere a mente in chat: il tri-stato si costruisce al confine della regola perché JjEL lancia sull'assente, e i difetti della regola non entrano mai nel registro dei problemi, che resta il posto delle violazioni del modello; la rivalutazione è totale finché non arriva il filtro dal visitor, e il suo costo va misurato prima di accettarla; l'authoring sta in un ambiente dedicato con i controesempi dal vivo, mai nel rail accanto alle proprietà della classe.

Due prerequisiti, entrambi dopo il rilascio della 3.0: il triage di `ValidationPill` (non montata dal 2026-08-26) e delle violazioni di modello scartate in `conformanceToProblems.ts:43`; la consolidazione dei nomi riservati in un elenco unico importato da entrambi i lexer, con la diagnostica sui tre letterali `true`/`false`/`null`, unico caso in cui il sistema sbaglia in silenzio. La riparazione del lexer è corsia separata, non prerequisito.

Ciclo di vita e portabilità sono chiusi da R-VAL-9 e R-VAL-10 (modale alla cancellazione della classe con default conservativo; i viewpoint di validazione seguono il metamodello e arrivano attivi). Le regole di superclasse e sottoclasse si accumulano e non si sovrascrivono (R-VAL-12), con la congiunzione nell'aggregato e non nelle regole. Il verdetto pretende un booleano e il valutatore non converte nulla (R-VAL-13, dopo la misura dello Step 0: un array con un falso dentro risulta vero per tutte le vie, l'array vuoto risulta falso); un risultato non booleano è un difetto della regola, non un verdetto. Nessuna domanda aperta: niente cartello nel rail (R-VAL-11) e regola come tipo parallelo senza supertipo comune (R-VAL-6-bis, la view seleziona e la regola predica).

## Modello computazionale del simulatore
**File**: `docs/spec/claude_spec_2026-09-13_computational_model.md` · **Stato**: vigente, ratificata il 2026-09-14 (R-SIM-7..R-SIM-15); nessuna implementazione ancora, slice 0 in `docs/prompts/claude_2026-09-14_0140_prompt_sim_slice0_foundations.md` da eseguire dopo la 3.0 su worktree e ramo `simulation-engine`

Configurazione (M fisso, stato σ del motore, evento e); marking come componente di stato per elemento con dominio dichiarato nella STC; passo con due ingressi (evento, selettore) e vincolo di progresso (nessun firing solo se nulla è abilitato); scarto e quiescenza come passi a stato invariato; azioni come assegnamenti paralleli letti sullo stato precedente, atomici nel passo; guardie JjEL read-only nel sottoinsieme traducibile; vocabolario nuXmv (FROZENVAR/VAR/IVAR/DEFINE/TRANS/ASSIGN) adottato dal primo giorno, esportatore .smv tra il passo 4 e il 5, esecuzione al passo 6. Esclusi per costruzione: tempo e do-activity, struttura dinamica, concorrenza vera, deferral. Piano in sei passi in §9.

## Model-to-text code generation, the pilot
**File**: `docs/spec/claude_spec_2026-10-10_code_generation_pilot.md` · **Status**: in force, ratified 2026-10-10 (R-GEN-1..R-GEN-9) before the discovery `P-2026-10-10-0815`; not implemented

Templates are JjEL functions with string interpolation returning Text (fragments with origin, block indentation). Every fragment copied from the model records (element id, feature, transformation) from the first slice. One runnable target in the pilot, JavaScript in an isolated Web Worker. Templates read the concrete metamodel and the roles of its simulation STC, never write. Behind a user-level experimental setting, off by default, with no generator module loaded when off; additive persistence, no migration. Ships in 3.2 (absorbs 3.1), live by 2026-10-26 for the MDE lecture at the end of October. Oracle against the simulator's scenarios in the third week; round-trip (values, structure, free code; lens laws as acceptance) and the assistant as template author are research, outside the pilot.

## Object layer over nuXmv
**File**: `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` · **Status**: draft (2026-11-27), Q6 and Q7 decided as R-OL-1 and R-OL-2; pilot in `docs/pilots/nuxmv-object-layer/`; not implemented

Classes with finite-domain attributes (frozen features and state attributes), objects in a universe fixed by the model, operations as guarded commands (JjEL guard, parallel assignment read on the previous state). Inheritance by extension as a guarded contribution (enabledness from the declaring class, each contribution gated by its own guard, a target written twice is a defect; R-OL-2), replacement as an explicit marked choice; dispatch resolved at translation time. Step semantics required to be identical to the simulator computational model. Translation: frozen structure compiled away, one flat `VAR` per (object, state attribute), `IVAR sel` as selector, `TRANS` as a case over `sel` with explicit frame conditions and an idle branch only when nothing is enabled. Two step modes declared by the program, Interleave by default and Sync with W6 from the DCN nucleus, plus proof obligations for same-object writers (R-OL-1). No concrete syntax: the layer is a semantic domain that DSLs reach through front ends (simulator, R-OI metamodels, hardware notation), never a language users write in. Ten questions still open in §8 (Q1 to Q5, Q8, Q9, Q11 to Q13).

## Design parcheggiati
**Dove**: `docs/spec/parcheggiate/` (templates featured projects, templates explore) e `docs/spec/design_2026-05-03_L2_edge_overlay.md`. Nessuno vigente; si riattivano per decisione esplicita.

## Regola di manutenzione

Quando una spec nasce o viene emendata: file integrale in `docs/spec/`, riga aggiornata qui, e questo file ricaricato nel KB per sostituzione. Questo indice non duplica il contenuto normativo; se una sezione qui contraddice il file integrale, vince il file integrale.
