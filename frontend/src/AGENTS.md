<!-- GENERATED FROM CLAUDE.md — DO NOT EDIT. Run `npm run gen:agents` to regenerate. -->

# frontend/src — working conventions

Loaded only when working under `frontend/src/`. Moved verbatim out of the root `AGENTS.md` (§8, §10, §15, §20.2) on 2026-12-15 (P-2026-12-15-2345 Phase 2, RC-67).
Section numbers are kept: rule 24 of the root file cites §10.

---

## 8. Conventions

### 8.1 Naming

- Components: PascalCase
- Functions: camelCase
- Constants: UPPER_SNAKE_CASE
- SCSS files: kebab-case for generic files; SCSS paired with a React component
  follows the component name (PascalCase)

### 8.2 TypeScript

- Strict mode. Props interfaces exported from the component file.
- Functional components with hooks.

### 8.3 Import order

React → external libraries → internal components → types → styles.

### 8.4 Action patterns

```typescript
SetFieldAction.new(objectId, 'fieldName', value, '+=', true);
SetRootFieldAction.new('graphs', graphId, '+=', true);
TRANSACTION('Description', () => { /* multiple actions */ });
```

**Reminder**: see §3.3 for TRANSACTION rules near the sync layer.

### 8.5 State management

- Redux for global state
- `useState` for local UI state
- `useRef` for values that must not trigger re-render

### 8.6 Custom events

The custom events registry exists at `frontend/src/events/registry.ts`. Use the typed constants:

```typescript
import { JjodelEvents } from '../events/registry';

window.dispatchEvent(new CustomEvent(JjodelEvents.IMPORT_SUMMARY_SHOW, { detail: ... }));
```

**Do not** add hardcoded `'jjodel:...'` strings in new code. If you find one in existing code, leave it — migration to the registry is a separate effort tracked elsewhere.

Event groups in the registry: `JjodelEvents`, `JjScriptEvents`, `AIEvents`, `JjodieEvents`, `EnvGenEvents`, `AvatarEvents`, `SystemEvents`.

### 8.7 Modal / cross-cutting UI pattern

For cross-cutting modals and toasts, the canonical pattern is **CustomEvent dispatcher + local `useState` listener**, not Redux. References: `ImportSummaryModal.tsx`, the toast system.

### 8.8 Progressive Disclosure

Basic mode is the default. Hide complexity until needed.

---

## 10. Removed components — do not reintroduce

### 10.1 Editor V3 (removed 2026-04-06)

23 files removed from `panels/viewpoint-editor/`, 5 external files updated.

Current flow:
```
DockManager.openViewpoint() → TabDataMaker → viewpoint rendering
```

**Events eliminated** (do not reintroduce without discussion):
- `jjodel:viewCreated`
- 3 internal V3 events (see git log around 2026-04-06)

Three `// TODO: sidebar` bookmarks remain in code for future sidebar approach.

---

## 15. Known Gotchas

### 15.1 Monaco intercepts F1 and other shortcuts

Monaco registers `keydown` listeners in **bubble phase** on its DOM and calls `stopPropagation()`. Events do not reach `window`.

**Fix**: use capture phase for global shortcuts.
```typescript
window.addEventListener('keydown', handler, true); // true = capture
```

Known intercepted shortcuts: F1 (command palette), F12 (go to definition).

### 15.2 ContextMenu clipped by `overflow:hidden`

`MetamodelTab` and `ModelTab` render `<ContextMenu>` inside a `<div style={{overflow:'hidden'}}>`. Bottom items may go off-screen.

**Fix**: place important items in the first 5–6 slots.

### 15.3 F1 on macOS needs Fn+F1

Without Fn, F1 controls screen brightness and never reaches the browser. The HelpDrawer listener uses capture phase correctly — effective shortcut: Fn+F1.

### 15.4 windoww (double w) for global store

The runtime store is exposed as `windoww.store` to avoid collision with React DevTools. Application code imports the store directly; the global is for console debugging only.

---

## 20. Workflow & anti-patterns

### 20.2 Best practices

- ✅ Accessibility (WCAG)
- ✅ Lazy loading where appropriate
- ✅ Memoization for performance
- ✅ `console.log` with prefixes `[Component]` for debug — **remove before commit**
- ✅ JSDoc for public components
- ✅ Comments for non-obvious logic
