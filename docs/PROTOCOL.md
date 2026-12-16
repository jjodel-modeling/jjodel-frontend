# PROTOCOL.md — protocollo di esecuzione per Claude Code

Posizione: `docs/PROTOCOL.md` nel repo `jjodel-frontend`.
Versione: 1.6 (2026-09-26) — traccia l'insieme delle clausole (quali P<n> esistono), non le differenze di frase.

Questo file contiene le clausole che prima venivano ricopiate per esteso in ogni prompt. I prompt ora le citano per numero. Se una clausola cambia, cambia qui e vale ovunque da subito.

Riga da mettere in testa a ogni prompt Claude Code:

```
Protocollo: docs/PROTOCOL.md — clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
```

Le deroghe si scrivono così: `Deroga: P4 non si applica (motivo: ...)`.

---

## P1 — CLAUDE.md è la fonte di verità

Leggi `CLAUDE.md` nella root all'inizio di ogni sessione e i `CLAUDE.md` di sottocartella pertinenti ai file che tocchi. Se un prompt contraddice `CLAUDE.md`, fermati e segnala il conflitto: non eseguire e non ignorare silenziosamente.

## P2 — Scope chiuso

Tocca solo i file elencati nel prompt, più quelli strettamente necessari (un import mancante). Un file non menzionato non si modifica: se serve, chiedi prima. Zero refactoring opportunistico: non rinominare variabili, non riordinare import, non migliorare codice adiacente. Mai rinominare identificatori esistenti (classi CSS/SCSS, variabili, funzioni, componenti, props) senza richiesta esplicita: le classi CSS sono API interne e le collisioni non danno errori di compilazione, danno bug visivi in componenti scorrelati.

Prima di introdurre un nuovo identificatore, verifica con ricerca globale (`grep -r`) che non sia già in uso.

## P3 — Leggere prima di scrivere

Prima di modificare un file, leggilo intero (o la sezione rilevante). Rispetta le convenzioni locali: naming, import, struttura, stile SCSS. Non rimuovere codice apparentemente inutilizzato. Non modificare interfacce TypeScript esistenti (aggiungere proprietà opzionali va bene; cambiare o rimuovere no) senza richiesta esplicita.

## P4 — Two-phase e discovery report

Fase 1 read-only, poi hard stop, poi Fase 2 solo dopo go-ahead.

Ogni fase esplorativa, anche breve, produce un report su file. L'output di terminale o di chat non conta.

- Path: `docs/discovery/`
- Naming: `discovery_<YYYY-MM-DD>_<descrizione_snake_case>.md`, suffisso `_N` per più report dello stesso giorno sullo stesso tema
- Contenuto minimo: ipotesi che la discovery sta falsificando, obiettivo, file letti con path completi, findings con `file:riga` e citazione verbatim, dipendenze e rischi, domande aperte
- Il report chiude la Fase 1: l'hard stop non è raggiunto finché non è scritto
- In coda il report porta un blocco ` ```findings `, un finding per riga con i blob (`git hash-object`) dei file su cui poggia e di quelli da cui dipende; `npm run findings -- --write <report>` lo verifica e scrive `docs/discovery/index/<report>.jsonl` (RC-58). Un finding `inferred` o senza `depends_on` è registrato e mai riusato

Il report è un insieme di ipotesi con evidenze, non un riferimento definitivo. Chi lo usa a valle rilegge i file reali, salvo le finestre dei finding verificati iniettati da lane-run (P16).

## P5 — Critical zone

L'elenco completo dei file in critical zone e il template obbligatorio del Layer Impact Report stanno in `CLAUDE.md` §3.1 e §3.2. Questa clausola non li duplica.

I file in critical zone richiedono go-ahead esplicito nel prompt più Layer Impact Report prima di qualunque modifica. Attenzione particolare, ovunque, a: custom DOM events, LModel proxy (trova per NOME, scrive con `$attr.value`), ID temporanei di `DObject.new()`.

## P6 — Commit

Si committa a ogni passo compiuto, anche prima della verifica visiva di Alfonso. La verifica non blocca il commit: blocca il merge. Ogni filone lavora sul proprio branch.

`git add` solo con path espliciti. Mai `git add .`. Se lo stato del working tree non corrisponde a quanto dichiara il prompt, fermati e segnalalo prima di toccare qualsiasi cosa.

Commit message: tipo convenzionale (`feat:`, `fix:`, `refactor:`, `docs:`), in inglese, una riga. Il tipo è indicato nel prompt: se manca, chiedilo, non sceglierlo.

Il corpo di ogni commit porta il trailer `Model: <vendor> <name> <version>` — per esempio `Model: Z.ai GLM 5.3` o `Model: Anthropic Claude Opus 5` — che nomina il modello che ha eseguito il task. Il valore è quello che il banner di sessione riporta, non quello che dichiarano `CLAUDE.md` §0 o `.claude/settings.json`: il trailer registra l'esecutore, non l'intenzione. Il trailer è additivo: la riga `Co-Authored-By`, dove il tooling la emette, resta, perché la serie storica è chiaviata su `Co-Authored-By` e rompere quella chiave costerebbe più della duplicazione.

Per modifiche che toccano più di 5 file: elenca prima tutti i file e cosa cambia in ciascuno, poi procedi.

Nel report di chiusura mostra sempre il diff dei file toccati. L'esposizione del diff non trattiene il commit.

## P7 — Build pulita

Dopo ogni modifica, `npm run build` (o il comando indicato nel prompt) deve completare senza errori. Riporta la baseline di `npx tsc --noEmit` prima e dopo: se il numero di errori sale, fermati.

## P8 — Smoke visivo

Prima dell'hard stop, esegui lo smoke visivo e riporta l'esito nel prompt log.

Dev server: **http://localhost:3000** (la porta 3001 può servire una build stale: non usarla per la verifica). Il server è in ascolto su `[::1]` soltanto: usare `http://localhost:3000`, non `http://127.0.0.1:3000`.

Lo smoke apre gli stati noti definiti in `frontend/scripts/smoke/states.ts` e verifica:

1. nessun errore in console
2. il canvas ha larghezza superiore alla soglia attesa (intercetta il canvas collassato)
3. il numero di nodi renderizzati è maggiore di zero (intercetta la schermata vuota)
4. nessun elemento in `position: fixed` interseca la status bar
5. nessun contenitore con overflow ha figli clippati oltre la tolleranza

I gate asserzionano **relazioni fra misure, non valori assoluti**. Un gate che dice
`bottom === 90` eredita il modello che ha prodotto quel 90 e fallisce senza spiegare;
`overlay.top === toolbar.bottom` fallisce dicendo cosa non combacia.

Se uno smoke fallisce, il commit resta ma l'hard stop riporta il fallimento in cima. Non tentare di aggiustare a occhio: segnala.

Lo smoke non sostituisce la verifica di Alfonso, che riguarda proporzioni, gerarchia visiva e comportamento percepito.

**The visual checklist, amended 2026-09-26 by RC-23.** The numbered visual steps of a prompt (its §11.5) are a
checklist that the project chat runs in the built-in browser of the desktop app, against the lane's dev server on
the Mac. Each item is read from the DOM or the console: positions, presence, texts, button states. A screenshot
is never the evidence. Screenshots in the light theme are attached for Alfonso as a record (D-UI-15: Jjodel has no dark theme). The browser profile is
empty and separate from Alfonso's, so the prompt names the console script or the exported file that builds each
fixture; a fixture is never assumed to exist. The log entry names the source in `Smoke visivo`, in the form
`passato — chat, unattended, <n>/<n>`. Alfonso's GO stays mandatory on critical-zone lanes, on the items a prompt
marks as perceptual judgements, and on every item the chat could not close for a technical reason, which counts
as failed, not skipped. Measurement period: until 2026-10-03 every unattended checklist is followed by Alfonso's
GO on every lane, with the screenshots and measures in hand. The sampled GO starts after that date, on the data
(RC-15).

## P9 — Prompt log

Al termine di ogni task, aggiungi un'entry in testa a `docs/claude-code-log.md` (newest-first per giorno, R-RAIL-45). Leggi il log a inizio sessione per il contesto sulle modifiche recenti. Oltre le 40 entry, sposta le più vecchie in `docs/claude-code-log-archive.md`. Il ripiegamento delle inbox e la rotazione si eseguono con `npm run log:rotate -- --fold --rotate --write` da `frontend/`, in corsia esclusiva (RC-12); sopra le 40 entry `check:docs` è rosso. Le entry che aspettano in `docs/log-inbox/*.md` sono verificate da `check:docs` con le regole del log attivo, e il ripiegamento si rifiuta (exit 1, niente scritto) di spostare una entry che non le passa: nessuna entry arriva al log o all'archivio senza lint.

Formato:

```
## YYYY-MM-DD — type: short description
**Prompt**: summary of received prompt
**Files touched**: list of modified files
**Outcome**: ✅ completed | ⚠️ partial | ❌ problems
**Corregge**: <name of the prompt document this task corrects> | —
**Causa**: <letter from the §21.3 taxonomy> | —
**Regressions**: yes | no | unknown
**Out-of-scope changes**: yes | no
**Layer Impact Report**: produced | not-required | skipped
**Smoke visivo**: passato | fallito (dettaglio) | non applicabile
**Notes**: (optional, max 500 characters; longer reasoning goes in the cited document)
**Prompt document name**: YYYY-MM-DD HH:mm
```

Il blocco di formato qui sopra vive solo qui dal 2026-12-15 (RC-69): la skill `log-entry` lo inietta da questo file, e `npm run check:docs` (check A) verifica che ci sia una volta sola, dentro P9, e che una copia in `CLAUDE.md`, se c'è, sia identica byte a byte. La semantica dei campi di autovalutazione, incluse le regole di compilazione di `Corregge` e `Causa` e la tassonomia dei valori ammessi, è in fondo a questa clausola, spostata verbatim da `CLAUDE.md` §21.3 con la nota sul tetto di `Notes`.

A **ticket** is an entry of its own type, for a finding that has to be found on its own and outlives the lane that made it. The heading is `## YYYY-MM-DD — ticket: short description` (the colon form, from 2026-09-24) and the fields are four, not twelve:

```
## YYYY-MM-DD — ticket: short description
**Ticket**: the finding, in one or more lines
**Priority**: high | medium | low
**Found in**: P-YYYY-MM-DD-HHmm | C-YYYY-MM-DD-HHmm
**Detail**: <path of the document that holds the evidence>   (optional)
```

A ticket carries no `Corregge`, `Causa`, `Regressions`, `Out-of-scope changes`, `Layer Impact Report`, `Smoke visivo` or `Prompt document name`: they measure a task. It has no status either: the log is add-only, so closure is read from the entry of the lane that closes it. It counts toward the 40 entries and rotates by position, verbatim, like any other. The paragraph `**Ticket** (` after the last field of a task entry stays legal and is not linted. `npm run check:docs` lints the entries waiting in `docs/log-inbox/*.md` by the same rules as the active log, and `npm run log:rotate -- --fold` refuses to fold an inbox entry that would fail them.

The cap on `Notes` is a budget, not a style rule. Measured 2026-08-18: 26 active entries, 136518
bytes or roughly 33k tokens, median entry 4050 bytes, three `Notes` above 6000 characters. Beyond
500 characters the reasoning goes in the discovery report, the ratification memo or the session
file, and `Notes` cites that document by name. The rotation threshold is set in `docs/PROTOCOL.md`
P9, not here.

### 21.3 Self-assessment — fill the metrics honestly

These fields exist to measure whether CLAUDE.md and the workflow are reducing regressions and scope creep over time. They are useful only if filled honestly. A compliant-looking log that hides issues defeats the purpose.

**Corregge / Causa**

The first-try success rate of past months had to be reconstructed by archaeology — inferring rework chains from prompt names and checkpoint prose. These two fields turn the same measurement into a grep, and make it possible to check in a month's time whether a rule actually worked.

- `Corregge` — the name of the prompt document this task exists to remedy. Fill it whenever the task was born to fix the result of a previous one, **even if that task's outcome was ✅**. Otherwise `—`.
- `Causa` — one letter from the taxonomy below. Fill it when the outcome is ⚠️ or ❌, **or** when `Corregge` is filled. Otherwise `—`.

Taxonomy:

```
(a) ambiguous or incomplete specification in the prompt
(b) scope exceeded: files touched that were not declared
(c) insufficient discovery, or a wrong assumption about existing code
(d) visual regression found only at manual verification
(e) conflict with uncommitted git state
(f) architectural decision changed midway
(g) environmental or operational (port, dev server, build, quota, cache)
```

One letter per entry: the prevailing one. If there genuinely are two, the second goes in `**Notes**`.

No back-filling: existing entries stay as they are. These fields apply from the tasks that follow the commit introducing them.

**Regressions**
- `yes` — the change broke something that worked before the task. Detected during the task, by tests, in CI, or reported by the user in the next turn.
- `no` — nothing broke, as far as you can tell.
- `unknown` — the task was not directly verifiable (no tests for that area, no manual smoke test possible).

If you are uncertain whether something broke, prefer `unknown` over `no`. `no` means "I verified nothing broke," not "I hope nothing broke."

**Out-of-scope changes**
- `yes` — at least one file or function was modified that the prompt did not list, even if the change felt necessary or minor.
- `no` — the diff is strictly limited to what the prompt requested.

Adding a missing import in a file the prompt did list does **not** count as out-of-scope (it is normal completion). Modifying a separate file to "improve" something adjacent **does** count, regardless of intent.

**Layer Impact Report**
Applies only to tasks that explicitly touch the sync layer or D-L proxy (see §3.1 and §3.2).
- `produced` — the report was written in chat before the diff.
- `not-required` — the task did not touch sync/D-L files.
- `skipped` — the task touched sync/D-L but no report was produced. This is a process violation; mark it honestly.

**Honesty principle.** If you have a doubt, mark the worse option (`yes`, `unknown`, `skipped`). An honest negative signal is more useful than a compliant positive one. Nobody is grading the entries — they exist to surface patterns over time.

Il log non sostituisce i commit message, e il discovery report non sostituisce il log: sono tre artefatti distinti.

A corsie parallele, `docs/claude-code-log.md` si tocca solo nella §6.1 di chiusura batch, da una sessione sola a repo fermo. Ogni corsia scrive la propria entry in `docs/log-inbox/<lane>.md`; chi chiude il batch le sposta nel log verbatim e cancella l'inbox.

RC-13-bis. Il ripristino di un file tracciato si fa **solo** con `git checkout HEAD -- <path>`. Nessun backup del working tree su disco, nessun file di appoggio in `/tmp` riusato fra sessioni, nessun `git stash`: sono i tre modi in cui il lavoro di un'altra corsia e' stato perso o sovrascritto, tre incidenti della stessa classe in due batch (uno `stash` incrociato, un `log-backup.md` stale, un `cp` da `/tmp` di job che ha sovrascritto il log con una copia pre-rotazione).

Emendamento del 2026-09-21. `<path>` nomina file, mai `.` e mai una directory: ripristinare l'albero intero cancella il lavoro non committato di tutte le corsie che lo condividono. Sono la stessa classe di incidente, e quindi vietati su albero condiviso, `git reset --hard`, `git restore` con `.` o con una directory (anche con `--staged`, che scarta lo staged altrui), `git checkout -- .` e `git clean`.

## P10 — Dove vivono i documenti

Il Project Knowledge tiene lo stato corrente, il repo tiene la storia. Sei documenti nel KB, per
nome: `contesto_progetto.md`, `sessione_CORRENTE.md`, `spec_attive.md`, `HARNESS-DOCS.md`,
`template-ir-authoring`, `template-task-visivi`.

Tutto il resto si salva in `docs/`: prompt in `docs/prompts/`, memo di ratifica in
`docs/ratifiche/`, checkpoint in `docs/sessioni/`, discovery in `docs/discovery/`, materiale di
lavoro in `docs/archivio/`, allegati non testuali in `docs/archivio/artefatti/`. Il prefisso e'
`claude_` ovunque tranne che per i discovery report, che seguono il naming di P4.

L'indice del codice (struttura e file chiave) sta in `docs/CODEBASE-MAP.md`, spostato da `CLAUDE.md` §18 e §19: non e' una norma e nessun gate lo verifica.

Archiviare non e' ripulire: la copia nel repo e la cancellazione dal KB sono due passi distinti, e
un documento lasciato in entrambi i posti continua a competere in retrieval con la propria versione
piu' recente. La mappa completa dei tipi documentali, con formati, gate e ciclo di vita, e' in
`docs/HARNESS-DOCS.md`; la storia della bonifica in `docs/archivio/triage_kb_2026-08-15.md`.

## P11 — La sonda esegue il soggetto

Una sonda o un test **esegue il soggetto**, non il layer sotto e non il suo sorgente. Chiamare la
funzione interna che il soggetto a sua volta chiama, o asserire su una stringa letta dal file,
produce **lo stesso output di un fix che non funziona**: un verde indistinguibile dal rosso che
avrebbe dovuto esserci. La verifica passa dalla via che passa l'utente — la funzione pubblica,
l'evento, il gesto — anche quando la via interna e' piu' comoda da chiamare.

Lo **stato di modulo** si azzera nel `beforeEach`. Un timestamp, una cache o un flag a livello di
modulo sopravvive fra i test dello stesso file: la seconda asserzione legge cio' che ha scritto la
prima, e un'asserzione vuota passa senza avere mai visto il soggetto.

Sull'interfaccia la stessa regola diventa: **quando lo stile e il pixel non vanno d'accordo, la
misura e' il pixel**. Che un elemento sia raggiungibile non si deduce dai valori di `z-index`
letti nei fogli di stile, perche' un contesto di impilamento creato da un antenato qualunque li
riordina senza che nessuno se ne accorga: si misura con `elementsFromPoint` sul pixel che l'utente
colpirebbe, e l'asserzione e' su chi c'e' in cima allo stack. Causa: lo Step 4 della validazione
(2026-09-08), dove il rail delle Properties dipingeva sopra il modale e ne rendeva inerte un
bottone mentre i numeri nel foglio di stile dicevano il contrario.

Il presidio di entrambi e' il **banco delle mutazioni**: si rompe il soggetto in un punto per volta
e si verifica che il test diventi rosso. Una mutazione che resta verde non e' un test debole, e' un
test che **non esiste**, e va dichiarata nel referto — non aggiustata in silenzio, perche' la
mutazione sopravvissuta e' il risultato, non un intoppo di percorso.

Causa: tre occorrenze misurate in due batch, tutte dichiarate dalle sessioni stesse. **VIEW1**
(`docs/discovery/discovery_2026-09-02_view1_create_manager_vertice.md`) — la prima sonda chiamava
`slot.addObject` diretto, scavalcando `createInstance`: con il fix gia' in albero la misura non si
muoveva, ed era la sonda a essere cieca. **SAVE2** (entry di log del 2026-09-02) — il test del
flush leggeva il sorgente invece di eseguirlo, e restava verde con il flush rimosso; e lo stato di
modulo di `lastSaved` sopravviveva fra i test, rendendo verde un'asserzione vuota.

## P12 — Il controllo positivo deve discriminare

Un controllo positivo vale solo se **fallirebbe** quando l'operazione che deve attestare non
avviene. Un segnavia che resta identico sia che l'operazione sia avvenuta sia che no non e' un
controllo: e' decorazione che fa passare la misura sbagliata con l'aria della misura verificata.

La forma tipica dell'errore e' scegliere come sentinella qualcosa che **non si muove**: una chiave
lasciata al suo posto, un valore che il percorso in esame non tocca, un file che esiste comunque.
La forma corretta e' una sentinella che l'operazione **deve** alterare, piantata dove l'operazione
passa.

Il criterio si applica anche al momento della lettura. Dove esiste un commit differito
(`U.UpdatingTimer`, 300 ms, CLAUDE.md §9.2 deferred attribute setting), leggere prima del commit
restituisce lo stato precedente **con tutte le chiavi al posto giusto**, cioe' esattamente
l'aspetto di un esito positivo. Una misura presa troppo presto non e' rumorosa, e' plausibile.

Causa: due occorrenze misurate il 2026-09-08 nella corsia della validazione, entrambe dichiarate
dalla sessione stessa. Nello Step 1 la prima stesura della sonda dichiarava **sei fallimenti** dei
tipi nuovi, tutti spiegati poi dal commit differito: il controllo positivo su un `DViewPoint`
creato accanto dava lo stesso identico esito, e senza quel confronto sei comportamenti del
framework sarebbero finiti a referto come difetti dei tipi nuovi. Nella verifica sulle cartelle di
stato la prima stesura leggeva prima del commit, otteneva lo stato vecchio con le chiavi al posto
giusto, e dava la risposta **opposta** a quella vera.

Il testo completo delle regole sulla prova (bug visivi, ricerche e controllo positivo, il `grep` che e'
`ugrep --ignore-files`, test sul sorgente e banco delle mutazioni) e' in `docs/harness/evidence-rules.md`,
spostato verbatim da `CLAUDE.md` §5 il 2026-12-15 (RC-69); `CLAUDE.md` §5 ne tiene il riassunto.

## P13 — Concorrenza tra lane

Piu' sessioni lavorano sullo **stesso working tree** nello stesso momento. Non e' un caso
limite: e' la condizione normale di questo repo, e ogni regola qui sotto nasce da un
incidente misurato, non da una preferenza. Iscritta come **RC-13** in `docs/decisions.md`.

**Amended 2026-09-26 by RC-24.** For lanes launched under P16 the concurrency limit is one worktree and one
branch per lane, merges one at a time in the order fixed at launch, and the three checks of RC-22 before the
launch. It replaces the limit RC-24 quotes, «at most two sessions on the shared tree on disjoint files», which
this clause never wrote down; its nearest written source is `docs/sessioni/claude_sessione_2026-08-05_5.md:50`.
The rules below still bind every tree that hosts more than one session.

- **Una corsia per giro.** Un giro chiude il perimetro che il suo prompt dichiara e nient'altro.
  Il lavoro di un'altra corsia che compare in albero a meta' sessione non e' un invito ad
  assorbirlo: si constata e si lascia dov'e'.
- **Docs e codice mai nello stesso commit.** La entry di log, il referto e le ratifiche
  viaggiano separati dal diff che descrivono. Un commit misto non si puo' revertire per meta'.
- **Lo staged e il WIP altrui sono intoccabili.** `git commit` committa **l'indice intero**,
  incluso quello che un'altra sessione ha messo in stage: si passa sempre il pathspec al commit
  stesso (`git commit -- <paths>`), o si confronta `git diff --cached --name-only` con la lista
  dichiarata prima di committare. `git add` solo con path espliciti, mai `git add .` / `-A`
  (regola 17).
- **NIENTE `git stash` su albero condiviso.** Uno `stash push -- <paths>` che includa un file
  **non tracciato** fallisce senza creare nulla, e il `pop` successivo apre lo stash sbagliato:
  misurato il 2026-09-01, 7 file riversati in albero da uno stash del 2026-07-28
  (`docs/discovery/discovery_2026-09-01_irf1_annotation_subscription.md` §14). E per la cosa che
  lo stash veniva usato a dimostrare — «questi rossi sono pre-esistenti» — **lo stash non serve**:
  si legge il diff non committato dei file rossi e si cerca l'implementazione che i loro nomi
  invocano. Se un confronto prima/dopo e' davvero necessario, si ripristinano i file **nominati**
  da `git show HEAD:<path>` e si rimettono a posto da una copia, senza toccare l'indice.
- **La rotazione del log e' una corsia esclusiva.** Nessun altro giro tocca
  `docs/claude-code-log.md` mentre e' in corso, e la rotazione non porta con se' altre modifiche.
  Criterio di spostamento: verbatim, nell'ordine del file attivo (RC-12).
  Since RC-57 (2026-12-13) a direct merge into the trunk runs it itself, inside the RC-56 tree lock and above
  40 entries, as a commit of its own that touches the log files only; nobody asks for it and the chat does not
  open a rotation lane while that lock is held.
- **Le deroghe a una regola numerata si flaggano nel giro, non si nascondono.** Chi supera una
  soglia lo dichiara — i file elencati con cosa cambia in ciascuno, e il campo
  `Out-of-scope changes` della entry che lo ripete — e prosegue; sanare o rifiutare e' del
  reviewer, a valle (RC-11).

- **Every prompt has an ID, and every message on it carries the ID.** A prompt in
  `docs/prompts/` states in its header `Prompt-ID: P-YYYY-MM-DD-HHmm`, the date and time of its
  file name. Every message pasted into a running session about that prompt (GO, ACK, answers to a
  hard stop, corrections) opens with `[P-YYYY-MM-DD-HHmm]`. Every reply of Claude Code on it
  (report, hard stop, question, closing summary) opens with `[P-YYYY-MM-DD-HHmm · session <id>]`,
  where `<id>` is the identifier the harness shows for the session; a session that cannot see it
  writes `session unknown` and never invents one. A session that receives a message with another
  Prompt-ID, or with none, does not act on it: it replies with its own ID and the one it received,
  and stops. A session does not relay messages to another session. Measured 2026-09-17: a Phase 2
  GO for `P-2026-09-17-1024` was pasted into the session running `P-2026-09-16-2327`, and a relayed
  message carried a scope change that nobody had written. Amended 2026-09-26 by RC-20 and RC-21: every final
  message of a session (hard stop, question, closing report) ends with one line
  `Outcome: done | hard-stop | question | blocked`, and every question that has a recommendation carries it in
  one line of the form `Recommended: <one line>`. The chat reads those two lines, not the prose around them
  (P16).

- **Every prompt declares its lane.** The header of a prompt in `docs/prompts/` carries `Lane: fast`
  or `Lane: full (<trigger>)`, the trigger being one of RC-3's four: critical zone, migration, more than
  3 files, a changed exported interface. The fast lane is the default; a full lane without a named
  trigger is a defect of the prompt, and the session says so before starting (RC-17).
- **Every prompt declares what it depends on.** The header of a prompt in `docs/prompts/` carries
  `Depends: none` or `Depends: P-YYYY-MM-DD-HHmm[, P-…]`: the lanes whose result this one needs (merged
  code it builds on, a report it implements, a decision it applies). A Prompt-ID cited elsewhere in the
  prompt is context, not a dependency. Merge prompts rendered by `lane-run` are exempt: their dependency
  is the branch they merge. The line is new from 2026-10-06; earlier prompts are not amended. The lane
  board draws declared dependencies as solid arrows and citations as dashed ones
  (`frontend/scripts/lane-board/`). Decided RC-42.
- **Every prompt names the request it answers.** The header of a prompt in `docs/prompts/` carries
  `Request: <URL>`: the claude.ai conversation or session where Alfonso asked, the GitHub issue for an
  auto-intake lane, or `Request: none (<reason>)` when nobody asked (a lane the chat opens on its own
  initiative, a follow-up it derives from a report). The words of the request are never committed: the
  launching chat passes them to `lane-run start --request <file>`, which keeps them as
  `~/.jjodel-lanes/<Prompt-ID>/request.md`. Merge prompts rendered by `lane-run` are exempt. The line is
  new from 2026-10-10; earlier prompts are not amended. The lane board shows the request first in a
  lane's detail (`frontend/scripts/lane-board/`). Decided RC-43. A chat that commits from the Mac shell
  starts `Request:` with its own URL or adds its `Claude-Session:` trailer to the commit; `lane-run start`
  refuses a prompt with neither (P-2026-10-19-2105).
- **Every prompt names its front.** The header of a prompt in `docs/prompts/` carries `Front: <slug>`,
  the slug of a front of `docs/harness/fronts.json`. A front is a milestone-like unit of work with a
  verifiable exit; `maintenance` (work outside every other front) and `harness` are permanent. Merge
  prompts rendered by `lane-run` are exempt. The line is new from `P-2026-10-11-0000`; earlier prompts are
  not amended. `npm run check:docs` (Check E) fails on a prompt whose front is missing, unknown, or closed
  before the prompt's date, and `lane-run start` will refuse it (rule in
  `frontend/scripts/lane-tracking.mjs`). The chat opens a front when four criteria hold: a verifiable
  exit, at least three lanes expected, its own ratification series or branch, no overlap with an open
  front. It decides with a `Recommended:` line, and Alfonso can veto in the digest. A front closes with
  `state: closed` and `closedOn` in the registry, which then fails only prompts dated after `closedOn`;
  lane-run's GitHub sync closes its milestone. Decided RC-44.
- **A prompt with several slices declares them** by `## Slice <n>` sections or a `Slices:` header; one slice
  runs per session (RC-52). Phase 2 after a Phase 1 hard stop is a new slice: `lane-run resume` starts it as a
  fresh session from the prompt, the committed report and the Phase 2 message, once the report is committed and
  clean; `go` keeps the session (RC-60).
- **Every prompt file carries a Status line, flipped once, in the lane's closure commit.** The header
  of a prompt in `docs/prompts/` holds `Status: da eseguire`. After its code commit, the lane writes the
  Status flip, its log or inbox entry and the visual-check line into its worktree and does not commit
  them. One docs commit, the closure commit, carries all three. For a lane with a human visual check it
  follows Alfonso's GO, and the line reads
  `Status: eseguito <YYYY-MM-DD> · lane <name> · <sha> · verifica visiva passata <YYYY-MM-DD>` (or
  `fallita`). For a lane without one (harness, docs) it follows the code commit at once, and the line ends
  at the sha. The sha is the last code commit of the lane (the report commit for a docs-only lane). A
  correction before the closure is an edit, not a commit. If another lane shares the tree and a file of
  the closure commit already holds that lane's uncommitted change, stop and ask. No hook and no skill
  flips the line unasked. Measured 2026-09-21: 9 of 66 September prompts carried the line, in two forms,
  and no normative file stated the practice. Measured 2026-09-25: the two-flip form cost up to five docs
  commits after a single code commit (RC-17, memo
  `docs/ratifiche/claude_2026-09-25_1015_memo_harness_recalibration.md`).

## P14 — Worktrees and cherry-picks

Code commits on `validation-skeleton` reach other branches (today `alfonso-frontend-jjtl`) by
`git cherry-pick -x` of explicit shas, never by range. A branch can be checked out in one worktree
only, and more than one worktree exists (`git worktree list`). Measured 2026-09-14: `git worktree
add` refused because `alfonso-frontend-jjtl` was already checked out in `/Users/alfonso/jjodel-release`,
and the cherry-pick loop then started in the wrong tree. It was aborted, no damage.

- Run `git worktree list` before any cherry-pick.
- Target branch checked out in a clean tree: run the cherry-pick in that tree. If that tree is not
  the current lane's, ask Alfonso for authorization first.
- Target branch checked out in a dirty tree: hard stop. Report and wait.
- Use a temporary worktree only when the target branch is not checked out anywhere. Remove it when
  done (`git worktree remove`, then `git worktree prune`).
- Never move a ref (`git update-ref`, `git branch -f`) while a worktree has it checked out.
- Never chain a `cd` that can fail in front of a destructive loop. Assert the branch with
  `git rev-parse --abbrev-ref HEAD` in the target tree before the first pick.
- `~/jjodel-release/frontend/node_modules` and `~/jjodel-sim/frontend/node_modules` are permanent
  symlinks to `~/jjodel/frontend/node_modules`, part of the setup, and a lane never removes them. A
  tree that has none (today `~/jjodel-open`, `~/jjodel-gate`) can run the gates through a temporary
  symlink that the lane creates, names in its report and removes when done. Before removing a
  symlink, the lane checks that it did not exist when the lane started. `git status` in that tree
  must be empty before and after.
- Each tree keeps its own Vite cache in `frontend/.vite-cache` (`cacheDir` in `vite.config.ts`). A
  lane never writes, deletes or rebuilds another tree's cache, and starts a dev server only from its
  own tree, on a port no other tree is using (`lsof -nP -iTCP -sTCP:LISTEN`). Measured 2026-09-25: a
  lane removed the permanent symlink of `~/jjodel-release`, and a discovery rewrote the shared
  cache; 3001 served a blank page.
- Choose the positive control of a verify entry at the time of the entry, and measure its signal
  with the same command (§5). A file that differed between the two branches in an earlier entry
  may no longer differ, and a file an earlier entry called identical may differ. Do not inherit
  either claim from the log.

**Reintegration of a branch.** The rules above are for the single fix. A branch that diverged on
more than one front (`validation-skeleton` on 2026-09-19: 261 commits, 8 code fronts, 10
conflicting files) is reintegrated by one merge commit, `--no-ff`, on these conditions (RC-14,
`docs/decisions.md`):

- A gate report in `docs/discovery/` exists and is cited in the merge body.
- Semantic conflicts are resolved on the branch before the merge, so that the merge itself
  resolves text only.
- The merge commit is the one admitted exception to RC-13 (docs and code in one commit) and
  declares it in its body.
- The log conflict is resolved by union, and the log is rotated by the exclusive lane of P13 in
  the next commit, with Check D red in between and declared (RC-11).
- The branch is pushed before the trunk, so both parents of the merge are public.
- A squash is never used: it erases the `Model:` and `Co-Authored-By` trailers and the shas the
  log cites.

P14 was written for the single-fix case (2026-09-14). A rule that needs a derogation the first
time it meets a real case has a gap, so the rule is amended, not derogated.

## P15 — Where the rules live

`CLAUDE.md` has ONE home, `alfonso-frontend-jjtl`. That a branch carrying its own copy carries its
own rules is a fact about this repo and not a preference: measured 2026-09-16, `master` has no
`CLAUDE.md` at all, `alfonso-frontend-jjtl` and `simulation-engine` have one of 1035 lines that
diverges from this branch's, and none of the three normative commits of the last two days —
`686a13712` (§6.5), `74d0f81db` (rule 1c and the source-text sub-rule of §5), `43e598404` (the
mutation sub-rule of §5) — is an ancestor of the trunk. So whoever works on the trunk or on the
simulator today is following a different set of rules from this branch's.

- **A rule is in force where it is written, not where it was learned.** It may be authored on the
  branch that learned it, and until it is on the trunk it binds that branch alone.
- **A commit that changes `CLAUDE.md` is owed to the trunk, and its log entry says so.** The entry
  names that commit as owed, and keeps naming it until the carry is recorded. The carry runs from
  the trunk's own worktree, by the lane that holds it or by Alfonso, never from a lane that does not
  have it; §6.5 has the mechanics.
- **Check that a rule number exists on the target branch before citing it.** A prompt or a commit
  written for work on another branch that cites a rule absent there is a false citation, and its
  reader has no way to tell.
- **`master` has no `CLAUDE.md`, and that is measured, not decided.** It is an open question for
  Alfonso. Do not create one there, and do not treat `master` as inside the development flow on
  your own authority.

## P16 — Orchestrated lanes

Written 2026-09-26 from RC-20, RC-21 and RC-22 (`docs/decisions.md`, memo
`docs/ratifiche/claude_ratifiche_2026-09-26_orchestrated_lanes.md`). Three message flows of a lane cross between
the project chat and Claude Code: the prompt to the session, the hard stop back to the chat, the GO to the
session. Until this clause each was a paste by Alfonso; from here each is an operation of the chat. Two human
gates stay: the ratification of a decision, and the visual GO, on every lane until 2026-10-03 and by sampling
after it (P8). The figure is `docs/harness/lane-lifecycle-bpmn.svg`; the sequence is in `docs/HARNESS-DOCS.md` §7.

- **Launch and resume (RC-20).** The chat starts a lane from its committed prompt file with
  `frontend/scripts/lane-run.mjs start <worktree> <prompt-file>`, run by any node: `lane-run` re-execs under
  the engine of the tree's `.nvmrc` and runs every session, worker and gate on it (P-2026-12-13-1301,
  `docs/harness/gates.md`), and sends the GO and every later message to the same session with
  `lane-run resume <Prompt-ID> <message-file>`. A session started without a resume is new, so the `/clear` of a
  prompt is implicit. `lane-run` runs `claude -p` in bypass mode (RC-19) and in the worktree recorded at start: a
  resume runs in the caller's directory, not the session's (measured 2026-09-26,
  `docs/discovery/discovery_2026-09-26_orchestrated_lanes_harness.md` §5). Its logs live in
  `~/.jjodel-lanes/<Prompt-ID>/`, outside every tree. A gate the chat runs by hand (an isolated rerun before a
  `resolve`, a `check:*`) runs on the same engine, from `frontend/`:
  `node scripts/run-quiet.mjs LABEL -- node scripts/lane-run.mjs exec -- <command>` (P-2026-12-13-1651).
- **Prompt path.** `lane-run start` reads a relative `<prompt-file>` from `<worktree>`, so the chat passes
  `docs/prompts/<file>.md`, never a path relative to its own directory (measured 2026-09-27: `../docs/...` from
  `frontend/` fails with `no prompt file`).
- **Foreground gates.** A `-p` session ends its turn when the last foreground command returns; a gate launched as
  a background task is lost with the turn and the session exits without its `Outcome` line (measured 2026-09-27,
  `P-2026-09-27-0120`). Every gate runs in the foreground; a prompt may still repeat it.
- **lane-run v2 (`P-2026-09-27-1035`).** Five additions for the chat's side, one line each:
  - `merge <branch> --into <trunk>` from the trunk's worktree, `merge --trunk-into <branch>` from the branch's (RC-14): measures the merge and renders its prompt from `frontend/scripts/lane-templates/` with a fresh Prompt-ID; `--launch` commits it alone and starts it, refused on a conflict the union rule does not cover, a governance file changed on the branch, or, into the trunk, a code file changed on both sides or a branch prompt not flipped.
  - `resume <Prompt-ID> --text "<message>"` or `resume <Prompt-ID> -` (stdin) beside the message file, the text kept as `msg-<n>.md` in the lane folder; `go <Prompt-ID> --smoke "<what the chat verified>" [--step <n>]` sends the standard GO.
  - `probe <worktree> <probe.ts> --port <n>` starts vite on its own port (never 3001, never a busy one), runs the probe with `npx tsx`, logs it with `EXIT=` in the lane folder, stops only the vite it started and exits with the probe's code.
  - Two fixes: `start` tries the prompt path as given, then relative to the worktree (so the bullet above no longer binds the chat to `docs/prompts/...`); an `Outcome:` line with a suffix after the word parses, one naming no outcome reads `unparsed: <line>`; `status --all` lists every lane in one table.
  - `wait <Prompt-ID>` or `wait --any <id,id,...>` polls every 2 s: exit 0 both when a lane ends, with its status, and at the deadline, with a `timeout:` line, `--max` at most 170 s (the chat's shell call ends near 180 s).
- **Merge prompt and governance go-ahead (`P-2026-09-27-1440`).** `merge` renders its prompt into
  `~/.jjodel-lanes/pending/`, and only a `--launch` that passes every refusal moves it into `docs/prompts/`, commits
  it and starts it; not launched or refused, it prints a `by hand:` line with the cp, add, commit and start of that
  launch, so a rendered prompt never sits untracked in the trunk tree. `--launch --governance-goahead`, passed by
  the chat only after Alfonso's yes in chat (RC-26), lifts the refusal for a governance file (`CLAUDE.md`,
  `AGENTS.md`, `docs/PROTOCOL.md`, `.claude/settings.json`) changed on the branch and no other, the prompt's
  Findings and the commit body recording the yes; without `--launch` it lifts nothing and reaches only the commit
  of the `by hand:` line.
- **lane-run v3 (`P-2026-09-27-2330`, 2026-09-28).** Five additions, one line each; the measures behind them are
  in `docs/discovery/discovery_2026-09-27_lane_efficiency.md`.
  - `merge ... --direct` merges without a session when every precondition holds, and otherwise falls back, saying why: launched with `--launch`, parked without. RC-14 still decides what cannot go direct: a conflict outside the union files, a union hunk that edits, code changed on both sides, a governance file or an open prompt on the branch, a failed probe, a dirty tree, a running lane. It tags `pre-<branch>` (RC-31), runs the template's gates in a detached worker and ends at `Outcome: hard-stop` for the chat's visual check, or at `Outcome: blocked` on a red gate, the merge commit left in place.
  - `go <Prompt-ID> --smoke "<what the chat verified>"` on a direct merge writes the closure itself: one docs commit with the Status flip and the P9 entry in the inbox the branch writes to (`--front <name>` when it writes several; this `--front` names a log inbox of `docs/log-inbox/`, not a front of `docs/harness/fronts.json`, P13). Every lane closes with one docs commit (RC-17, 2026-09-25): a merge session writes the P9 entry of the merge in it, from 2026-09-28. Amended by RC-70: a direct merge that exited blocked and holds `resolved.txt` is closed the same way, the resolution in its Status and entry, and `go` then pushes as RC-62 lets `resolve` push; without `resolved.txt` it is refused.
  - `chain <worktree> <prompt>... [--merge-after]` runs lanes one after the other under a detached supervisor, the next only on `Outcome: done` with exit 0, so it suits lanes without a visual check; `status` and `wait` take the chain id, and `chain --stop` stops it after the running lane.
  - The model follows the activity (RC-32, 2026-09-28, amending RC-16): `lane-run` picks a heavy or a light tier from the prompt's header and DOVE and from the command, prints it and keeps it in `tier.txt`; `--tier` overrides it where the rule does not force heavy. Amended by RC-70: the rule counts the paths the DOVE writes, not those a prohibition («No edit to», «Nothing in», «Never») or a read list names; a sentence it cannot tell counts as a write.
  - A discovery report opens with `## 0. Answer in brief`, at most 40 lines: the answer, the recommendation, the decisions awaiting Alfonso, and the questions with their `Recommended:` lines; the rest is appendix (2026-09-28). `lane-run status` warns when the brief of a report the lane wrote is missing, not the first section, or longer.
- **Trace monitor (`P-2026-09-27-1030`, 2026-09-28).** `npm run trace:index` prints the trace index (lanes, prompts, chats, decisions, commits, log entries, checks and the edges between them, each edge with the place that declares it, plus the items that did not parse); `lane-run monitor [--port <n>] [--no-open]` serves it live on 127.0.0.1 (3008 by default, refused on 3001 and on a port in use). `lane-run` also keeps a copy of every input it sends to a lane in the lane folder.
- **One merge at a time on a receiving tree (RC-56, ratified 2026-12-13, `P-2026-12-13-1020`).** Every `lane-run merge`
  (plain, `--launch`, `--direct`, `--into`, `--trunk-into`) first takes the tree lock
  `~/.jjodel-lanes/locks/<hash>.lock/`; while another owner holds it or a lane runs in the tree it refuses before
  writing anything, exit 3, naming the lane, its chat and its Prompt-ID: a running lane no longer makes a direct
  merge fall back into a session. `--wait <seconds>` polls every 15 s up to the limit. A launched worker or merge
  session keeps the lock until it exits; a stale lock (owner pid dead, lane not running) is broken with a line
  saying whose it was; `status --all` lists the held locks. Born of two collisions on `~/jjodel-release` on
  2026-12-13 (01:33 and 04:07).
  - *Every trunk writer (RC-62, `P-2026-12-15-1430`).* A pre-commit hook in the common git dir, installed by
    `lane-run install-hooks` (`--check` verifies it; `merge` and `start` warn when it fails), refuses a commit in
    a tree whose lock a live holder keeps unless the committer is the holder (`LANE_RUN_LOCK_HOLDER`, set by
    `lane-run` for what it launches), naming the holder and since when; `git commit --no-verify` is the human
    override. `start`, `resume` and `resume --fresh` in the trunk tree (`alfonso-frontend-jjtl` checked out)
    take the lock for the run, busy and `--wait` as `merge`; a lane in its own worktree takes none. Every wait
    and refusal is one line of `~/.jjodel-lanes/board/lock-events.jsonl`.
- **What the chat no longer asks (RC-57, decided 2026-12-13, `P-2026-12-13-1855`).** No request reaches Alfonso
  for what a gate has already verified; `lane-run` does it, and the chat neither asks nor does it by hand:
  - *Push.* After a green direct merge the worker pushes the receiving branch and, into the trunk, the merged
    lane branch to `origin` (`git push origin <branch>`, never `--force`), only for `alfonso-frontend-jjtl` or a
    lane branch (`PUSH_POLICY` in `lane-run.mjs`; never `main`, `master`, `release*`, `auto/*`). The remote heads
    go to `push.txt`; `--no-push` skips it; a rejected push leaves the merge `blocked`. A Claude Code session
    still never pushes: `bash-guard` keeps its deny, and `lane-run` run inside a session refuses the push.
    Two more paths, tried ten times under RC-62 and permanent since RC-71 (`P-2026-12-16-1005`): `resolve` of
    a direct merge whose only red gate was vitest pushes as the green path would, any other red pushes nothing;
    `go` on a merge that ran as a session pushes the trunk and the merged branch after the closure commit, once
    the run ends on `Outcome: done`; `go` on a resolved merge pushes under the rule of `resolve` (RC-70); `go`
    on a direct merge whose gates were all green pushes the receiving branch after the closure commit, only when
    the closure sits on the tip the worker left (RC-72, `P-2026-12-16-1120`). A push of `go` carries the
    merge's own commits and nothing else (RC-73, `P-2026-12-16-1250`): the resolved closure pushes only over the
    tip the merge left, under the same guard as the green one, and the GO of a session merge only when the tree
    still sits on the tip the session left at its hard stop (`exit-head.txt`, the HEAD the launch wrapper records
    at every exit); otherwise the closure stays local and one `push: none: ...` line names the foreign tip. No cap: every such push is appended to `~/.jjodel-lanes/board/push-trial.json`, a log the re-measure counts by
    path, and a record that cannot be read or written never blocks the push (`record: not written` in
    `push.txt`). A refused or failed push is recorded and reported, never retried. What stays Alfonso's: a
    push to `main` or a release branch, an `auto/` branch, and any push path these do not name.
  - *Critical zone.* `start` and `resume` give the RC-30 go-ahead without `--critical-zone-goahead` when DOVE
    names a `CLAUDE.md` 3.2 file and the prompt demands the Layer Impact Report; never to an `--auto` lane.
  - *Governance.* `merge` needs no `--governance-goahead` when a decision row whose header says `decided by
    Alfonso` or `ratified by Alfonso` cites the Prompt-ID of every governance commit on the branch.
  - *Rotation.* A direct merge into the trunk rotates the prompt log above 40 entries, inside the RC-56 lock,
    in a docs-only commit; a refused rotation leaves the merge and is reported.
  - *Load-sensitive red.* When vitest is the only red gate, its red files rerun alone once; green lets the merge
    proceed with `rerun: <files>` in the closure, red keeps the refusal (no `resolve` needed for a load red).
    When the 1-minute load at the start or the end of the after-suite was above 20, the direct worker first
    waits, holding the RC-56 lock, for it to fall to `--rerun-max-load` (8), at most `--rerun-wait` minutes
    (20); a wait that runs out reruns nothing and the merge stays blocked (RC-61, `docs/harness/gates.md`).
    Amended by RC-67: the wait holds the suite slot and ends when the other load is gone, no lane gate running
    and the load net of the share the last suite still holds at most `--rerun-max-load`.
  - *Load.* `start` defers with exit 4 and `deferred: load <x> above <limit>` above a 1-minute load of 20
    (`--max-load <n>`); the chat retries the same start. Merges are not gated by load. Amended by RC-67: our own
    suite does not count, the limit is 90 while a live suite of `lane-run` holds the slot and 20 plus the share
    the last suite still holds otherwise; a deferral appends one line to `board/deferred-starts.jsonl`.
  - *Suite slot (RC-67, `P-2026-12-15-1630`).* At most one suite of `lane-run` runs at a time on this Mac: the
    direct worker's before-, incoming- and after-suites, a fenced run and a large or load-deferred rerun take
    `~/.jjodel-lanes/locks/suite.slot`, after the RC-56 tree lock and never before it; a wait is recorded in
    `result.json` and `board/lock-events.jsonl` (kind `suite-wait`). Suites a session runs itself do not take it.
- **Discovery cache (RC-58, decided 2026-12-13, `P-2026-12-13-1856`).** When the worktree has
  `docs/discovery/index/`, `start` adds a third block after AM-5, `## Findings in scope`: the findings whose paths
  the prompt's DOVE or text names, `verified` (reusable, every blob equal to the worktree's) in full, `stale` by id
  and changed path. A verified finding spares its window, never the file around it. One start in 4 with verified
  findings is drawn: the block is withheld and kept in `cache-check.json`; after the report commit the chat runs
  `lane-run cache-check <Prompt-ID>`, then `--collect` after the lane exits; a `contradicts` appends a ticket to
  `docs/log-inbox/harness.md`. Phase 1 is never skipped until a row of `docs/decisions.md` says otherwise.
  Amended by RC-70 (`P-2026-12-16-0100`): only the DOVE and `## RIFERIMENTI` select, by a path or a directory
  that contains one of the finding's `rests_on` or `depends_on` paths; a prohibition or a whole tree (`docs/`,
  `frontend/src/`) selects nothing; the block is capped at 4 000 bytes, most recent reports first, what is left
  out named in one line, and `runs.jsonl` records the counts.
- **Compact profile (RC-65, `P-2026-12-15-1645`; amended by RC-70).** `~/.jjodel-lanes/compact.json`, off by
  default and on one machine, trims what a lane session loads: `disableSynced`, `batchReads` and
  `disableConnectors`, the last turning the claude.ai connectors off (`disableClaudeAiConnectors`). Sticky per
  lane, off always wins; detail in `docs/harness/gates.md`.
- **Merge gates against the receiving tip (RC-59, decided 2026-12-13, `P-2026-12-13-2345`).** A merge's vitest
  gate passes when its red files after the merge are a subset of the receiving tip's red files before it; a file
  red only after the merge blocks. `check:docs` compares its failing check ids the same way, per check. A merge
  that brings no file under `frontend/` outside `frontend/scripts/` runs only the `frontend/scripts` tests
  (`scope: scripts`). A merge that falls back to a session runs heavy: RC-68 closed the light-tier trial of
  RC-59 (3) as not measured (0 draws), `merge --tier light` is refused and `tier-trial.json` is no longer written.
  - *Before-suite cache (RC-63, `P-2026-12-15-1530`).* The direct worker takes the receiving tip's red files from
    a record in `~/.jjodel-lanes/board/suite-cache/<key>.json` when one is complete, the key computed from git
    objects of the tip (everything but `docs/prompts/`, the prompt log, its archive and `docs/sessioni/`), the
    scope, the tree, the branch, the day, the engine, the vitest config and the environment tests read. A run
    under a load above 20 is never written; one hit in 4 (in 10 after 20 agreeing checks) runs live as well,
    and a difference at low load deletes the record. `merge --direct --no-suite-cache` runs live. Detail in
    `docs/harness/gates.md`.
  - *After-suite records and fenced paths (RC-64, `P-2026-12-15-1615`).* A direct merge's after-suite, complete
    and at a load of 20 or less, also writes a record, under the merge commit's key, with the rerun's files green
    alone at low load folded in. `docs/log-inbox/` is fenced: keyed apart from the base key with the test files
    that read it, so a receiving tip that differs from a record only there (the closure commit of the previous
    merge) is a partial hit that runs only those files live. The RC-63 live check applies to partial hits too.
- **The chat reads one line.** The final message of a session ends with the `Outcome` line of P13, and the chat
  acts on that line through `lane-run status <Prompt-ID>`, never on the prose. A `question` is a hard stop: the
  session writes it and exits, the chat answers it or takes it to Alfonso, then resumes the session.
- **Recommended answers (RC-21).** A question carrying one unconditional `Recommended:` line is answered with it
  by the chat, within the limits of RC-21 and with the record it requires. The lane's closing report lists those
  adoptions first.
- **Ratification digest with veto (RC-66, trial 2026-12-16 to 2026-12-29, amends RC-25, RC-26 and RC-57 for its
  duration).** A provisional row covered by a gate that passed, named in the row or its log entry, and not on the list
  that stays Alfonso's (the RC-57 waiting list, what the MODELS demo shows, the amendment of a row he decided in his
  own words beyond a short yes) is not brought to him one by one: it enters the chat's next digest, at most once a
  day and at each checkpoint, the three most consequential rows first. Silence for 48 hours ratifies it, the header
  becoming `ratified by digest <date>`; a veto reverts the row and opens a ticket. `npm run docs:digest` lists the
  rows awaiting it. Rule, header shape and measures: `docs/harness/ratification-digest.md`.
- **Refusals.** In a `-p` session an `ask` cannot be answered and is a refusal with its reason (measured
  2026-09-26 for a hook `ask`, same report §7). A critical-zone lane is resumed only with the Layer Impact Report
  and the explicit go-ahead in the resumed text, or is opened by Alfonso by hand.
- **Time limit.** A session still running after 90 minutes, or after the limit its prompt declares, is `blocked`:
  the chat reports it and does not resume it on its own.
- **Context ceiling (RC-51).** At 200,000 tokens of context a lane session writes its handoff and ends `hard-stop`;
  at 250,000 the hook leaves only the handoff writes. Until B8a it continues as a new lane, never by a plain resume.
  Amended by RC-60: the handoff carries `## Read windows` (`- <path> lines a-b blob <sha>` or `none: <reason>`),
  and `lane-run handoff` refuses a seal without it; when the session exits on a sealed ceiling stop, `lane-run`
  starts the fresh continuation itself (`after-exit`), no chat in the loop. At most three continuations per
  lane; the fourth ceiling is `Outcome: blocked`, which the chat reports. Amended by RC-67: a refused automatic
  seal names its failed conditions (`session`, `head`, `base`, `fresh`, `untracked`, `diff`) with the values, in
  `continuation-refused.json`; the lane's new untracked files no longer refuse and travel in `handoff-new.json`
  and `handoff-new.diff`, never staged.
- **One slice per session (RC-52).** Slice n+1 starts from the committed result of slice n, never from its
  transcript; until B8a the chat writes one prompt per slice. A resume after a Phase 1 hard stop starts fresh
  from the committed report (RC-60).
- **Rework.** After a failed visual GO the chat resumes the same session with a new Phase 2 prompt that
  `Corregge` the old one. When the cause is in the analysis, the chat says so and opens a new discovery, declared.
- **Before a merge.** A session that reports `done` while the Status line of its prompt is not flipped is an
  inconsistency the chat reports before any merge.
- **Parallel by default (RC-22).** Two lanes start together when the three checks of RC-22 pass. When one fails,
  the chat names it and queues the lane with its merge position fixed. Semantic conflicts are resolved on the
  branch first (RC-14).
- **The `Chat:` line (RC-33).** A chat acts on a Prompt-ID only when the prompt's `Chat:` line carries its own ID; `—` or another chat's ID means stop, name the owner, ask Alfonso. `lane-run merge` gets `--chat <id>` every time.
- **Add-only gate (RC-34).** `npm run check:addonly [<rev>] [--range <a>..<b>]` refuses a commit that changes or drops an entry of the add-only logs outside rotation and batch closure; `lane-run merge` runs it on every merge commit. A hand repair carries `Log-Repair: <sha>`.

---

## Nota di implementazione per P8

Lo smoke **esiste** e gira con `npm run smoke` (`frontend/package.json:102`). Vive in
`frontend/scripts/smoke/`: `states.ts` elenca gli stati da aprire, `run.ts` li apre ed esegue le
asserzioni, `assertions.ts` le contiene, `calibrate.ts` ritara le soglie, `console-baseline.json`
tiene i pattern di console gia' noti. Non serve piu' nessuna deroga: i prompt riportano l'esito, e
se una slice non e' verificabile dallo smoke lo dicono con il motivo.

**Quello che lo smoke non copre, e che va dichiarato invece che dato per coperto.** I tre stati di
`states.ts` (`empty-project`, `empty-metamodel-tab`, `advanced-mode`) partono tutti da un progetto
creato ex novo da `createProject` (`states.ts:177`), che lo crea e poi ci naviga sopra: **nessuno
apre un progetto salvato in precedenza**. Lo smoke quindi non esercita mai `SaveManager.load` su uno
stato persistito, e non vede niente di cio' che riguarda migrazioni di `VersionFixer`, seed delle
view di default e normalizzazione degli stati salvati. Per quel perimetro la verifica resta manuale
finche' `states.ts` non impara ad aprire uno stato salvato. Rilevato il 2026-08-18 dalla discovery
di Fase 1 su `2.227 -> 2.228`, §3.1.
