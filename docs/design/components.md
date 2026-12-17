# VeilDrop design system

Design deliverables for the frontend redesign. The live sheet is `docs/design/component-sheet.html` (open in a browser, add `?theme=dark` to switch theme).

- **Tokens:** `frontend/css/tokens.css`
- **Component styles:** `frontend/css/components.css`, layout in `frontend/css/pages.css` and `frontend/css/site.css`
- **Component sheet:** `docs/design/component-sheet.html`
- **Contrast report:** `docs/design/contrast-report.md`
- **Screenshots:** `docs/screenshots/components-light.png`, `docs/screenshots/components-dark.png`, plus mobile versions

## 1. Token file

`frontend/css/tokens.css` holds all raw values. Components use tokens only.

### Color

Light theme is the `:root` default. Dark theme overrides the same names under `[data-theme="dark"]`.

| Role | Light | Dark |
|---|---|---|
| `--bg` | `#f7f8fa` | `#0a0c10` |
| `--surface` | `#ffffff` | `#111419` |
| `--surface-2` | `#f2f4f7` | `#171b22` |
| `--surface-3` | `#e8ebf0` | `#20252e` |
| `--surface-inverse` / `--text-inverse` | `#111418` / `#f5f6f8` | `#f3f4f7` / `#111418` |
| `--border` | `#e3e7ed` | `#262c36` |
| `--border-strong` | `#828b99` | `#5c6675` |
| `--text` | `#111418` | `#f2f4f7` |
| `--text-secondary` | `#48505e` | `#b0b7c3` |
| `--text-muted` | `#667080` | `#8a92a0` |
| `--accent` / hover / active | `#3557d6` / `#2c49b9` / `#243d9c` | `#7c9cff` / `#93aeff` / `#6788f5` |
| `--accent-subtle` / `--accent-soft` | `#eef1fe` / `#dbe3fd` | `#18213b` / `#24325a` |
| `--accent-contrast` | `#ffffff` | `#08102a` |
| `--success` / `--success-subtle` | `#157a4c` / `#e7f5ed` | `#4cc38a` / `#102c21` |
| `--warning` / `--warning-subtle` | `#8a4b05` / `#fbf1e2` | `#e5a94f` / `#33260f` |
| `--danger` / `--danger-subtle` | `#b83245` / `#fbecef` | `#f27086` / `#361720` |
| `--info` / `--info-subtle` | `#1f54d0` / `#eaf1fd` | `#7aa7ff` / dark info fill |
| `--code-bg` | `#f2f4f7` | dark code fill |
| `--overlay` | `rgba(15, 20, 30, 0.45)` | darker overlay |

Status badges always show text plus a dot. Color never carries meaning alone.

### Typography

- **Sans:** Inter variable (`frontend/fonts/inter.woff2`, `inter-ext.woff2`), self-hosted, `font-display: swap`.
- **Mono:** JetBrains Mono (`frontend/fonts/jetbrains-mono.woff2`, `jetbrains-mono-ext.woff2`).
- **Licenses:** `frontend/fonts/OFL-Inter.txt`, `frontend/fonts/OFL-JetBrainsMono.txt` (SIL OFL 1.1).
- **Preload:** `index.html` preloads `inter.woff2` and `jetbrains-mono.woff2`.
- **Size scale:** `--fs-xs` 12px, `--fs-sm` 13px, `--fs-md` 14px, `--fs-lg` 16px, `--fs-xl` 18px, `--fs-2xl` and up use `clamp()` with a 1.2 ratio.
- **Line height:** `--lh-tight` 1.15, `--lh-snug` 1.35, `--lh-normal` 1.55.
- **Weight:** 400 / 500 / 600 / 700. Tracking: tight -0.02em, wide 0.06em.

### Spacing, radius, elevation, motion

- **Spacing (4px base):** `--sp-1` 4, `2` 8, `3` 12, `4` 16, `5` 20, `6` 24, `8` 32, `10` 40, `12` 48, `14` 56, `16` 64, `20` 80, `24` 96.
- **Radius:** `--r-xs` 6px, `--r-sm` 8px, `--r-md` 12px, `--r-lg` 16px, `--r-xl` 24px, `--r-full` 999px.
- **Elevation:** `--shadow-xs`, `--shadow-sm`, `--shadow-md`, `--shadow-lg`.
- **Motion:** `--dur-1` 150ms, `--dur-2` 200ms, `--dur-3` 250ms, `--dur-reveal` 450ms, easing `cubic-bezier(0.2, 0, 0, 1)`. Reduced motion turns all animation off.
- **Controls:** `--btn-height` 44px, `--input-height` 44px, `--control-sm` 36px for compact icons, `--topbar-height` 60px, `--sidebar-width` 248px, `--content-max` 1120px.

Contrast numbers and the pass/fail table are in `docs/design/contrast-report.md`. All text pairs pass WCAG 2.2 AA (4.5:1). Input boundaries pass 3:1. Disabled controls are exempt and reported at 2.25:1 light and 2.62:1 dark.

## 2. Component inventory

Every component uses tokens only. No inline `style` attributes are used in app markup or JS.

| Component | Classes / selectors | States | Accessibility | Used in |
|---|---|---|---|---|
| Button | `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.btn-sm`, `.btn-lg`, `.btn-block`, `.btn-icon`, `.btn-icon.sm` | hover, active, disabled, `aria-disabled`, focus ring | 44px minimum height, visible 2px focus ring, icon buttons need `aria-label` | Everywhere |
| Input / Select / Textarea | `.field`, `.input`, `.select`, `.textarea`, `.secret-input`, `.search-input`, `.field-hint`, `.field-error` | default, hover, focus ring, invalid (`.field.invalid`), disabled | label connected with `for`, hint and error via `aria-describedby`, `aria-invalid` | Submit wizard, Access, investigator forms, sheet |
| Checkbox / Radio | `.check`, `.radio`, `.check-text`, `.hint` | checked, unchecked, focus | native controls, 20px box inside a 44px label target | Submit, settings |
| Dropzone | `.dropzone`, `.dropzone-icon`, `.dropzone-title`, `.dropzone-hint` | idle, hover, dragover, focus | `role="button"`, `tabindex="0"`, `aria-label` | Submit step 2 |
| File row | `.file-row`, `.file-icon`, `.file-meta`, `.file-name`, `.file-info`, `.file-status`, `.dim` | ready, removed, consumed (`.dim` uses surface-2 instead of opacity) | status shown as text and icon, remove button has an item-specific `aria-label` | Submit, evidence, reporter case |
| Badge | `.badge`, `.badge-success`, `.badge-warning`, `.badge-danger`, `.badge-info`, `.badge-accent`, `.badge-outline`, `.dot` | static | text plus dot, never color alone | Case lists, case header, filters |
| Alert / Banner | `.alert`, `.banner`, `.alert-info`, `.alert-success`, `.alert-warning`, `.alert-danger`, `.alert-title`, `.alert-body`, `.alert-spaced`, `.alert-top` | static, dismissible banner | icon plus text; live status for network banner | Landing, submit, case workspace, connection banner |
| Toast | `.toast-root`, `.toast`, `.toast-success`, `.toast-error`, `.toast-warning`, `.toast-info`, `.toast-icon`, `.toast-message`, `.toast-close` | enter, show, dismiss | `role="status"`, dismiss button labelled, top-right so actions stay visible | All async actions |
| Card | `.card`, `.card-pad`, `.card-header`, `.card-body`, `.card-footer`, `.card-toolbar`, `.card-clickable`, `.metric` | default, hover, focus | clickable cards are keyboard focusable | Landing, dashboard, workspace |
| Tabs | `.tabs`, `.tab`, `.tab-count`, `.tab-switch`, `.tab-switch-btn` | selected (`aria-selected`), hover, focus | tablist/tab roles, arrow key support in reporter case | Case workspace, case list |
| Stepper | `.wizard-steps`, `.wstep`, `.ws-dot` | upcoming, active (`aria-current="step"`), done | ordered list with progress label | Submit wizard |
| Progress list / bar | `.progress-list`, `.progress-item`, `.progress-marker`, `.progress`, `.progress span` | done, active, upcoming | text status; bar only shows progress | Seal progress |
| Code / secret field | `.code-field`, `.code-field-label`, `.code-field-value`, `.code-field-actions`, `.case-code-box`, `.secret-input` | masked, revealed, copied | toggle labelled "Show case code"; code is selectable mono text | Case-code reveal, Access |
| Dialog | `.overlay`, `.dialog`, `.dialog-lg`, `.dialog-header`, `.dialog-body`, `.dialog-footer` | open, closing | focus moves in on open, focus trap, Esc closes, focus returns to trigger, `aria-labelledby` from heading or `aria-label="Dialog"` | Leave case, assign investigator, confirmations |
| Drawer / palette | `.drawer`, `.drawer-panel`, `.palette`, `.palette-box`, `.palette-input`, `.palette-item` | open, closing | same focus rules as dialog | Mobile navigation, command palette |
| Tooltip | `[data-tip]` | hover and keyboard focus | shown on `:focus-visible`; keep target focusable | Icon buttons, sheet |
| Tooltip / Kbd | `.kbd`, `[data-tip]` | static | shortcut text | Palette hint |
| Empty state | `.empty`, `.empty-icon` | empty, no search matches, error with Retry | heading plus plain text, retry button | Case list, search, dashboard errors |
| Skeleton | `.skeleton`, `.skeleton-line`, `.skeleton-line-last` | loading | decorative, hidden from assistive tech where needed | Loading panels |
| Table | `.table`, `.table-wrap`, `.cell-secondary`, `.table-actions` | hover row, keyboard row navigation | header cells, row links with labels | Investigator lists |
| KV list | `.kv`, `.kv-row`, `.kv-label`, `.kv-value` | static | definition-style text pairs | Case facts, login, sheet |
| Demo notice | `.demo-notice`, `.demo-notice-text`, `.demo-notice-dismiss` | visible, dismissed for the browser session (`sessionStorage`) | single line, muted, dismiss button labelled | Top of landing |
| Network banner | `.net-banner` | offline, back online | `role="status"`, Retry button | Global (created by `ui.js`) |
| Footer | `.site-footer` | static | landmark | Public pages |

## 3. Accessibility rules applied

- Landmarks: header, nav, main, footer on public pages; sidebar and topbar in the investigator app.
- Visible focus: 2px accent outline with 2px offset on all interactive items.
- Touch targets: buttons, inputs, tabs, chips, nav items, and page controls are at least 44px.
- Modals and drawers: focus moves in, focus stays inside, Esc closes, focus returns to the trigger, and the dialog has an accessible name.
- Reduced motion: `prefers-reduced-motion: reduce` removes animations and transitions.
- Motion: 150–250ms for UI changes; reveal uses 450ms.
- Copy: reporter-facing text uses "case code". The Access page adds one helper line for older cases.
- Errors: backend errors map to calm messages through `U.errText`. Raw status text, stack traces, and server details never show in the UI. Details log to the console only on localhost.
