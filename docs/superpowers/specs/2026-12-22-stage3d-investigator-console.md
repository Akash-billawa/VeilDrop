# Stage 3d — Investigator Console Redesign (`#/investigator/*`)

**Project:** VeilDrop — Post-Quantum Zero-Knowledge Anonymous Reporting & Secure Evidence Exchange Platform  
**Date:** 2026-12-22  
**Status:** Implemented  
**Depends on:** Stage 3a landing redesign, Stage 3b submit flow redesign, Stage 3c reporter flow redesign

---

## 1. Goal

Polish the investigator console so the full receiving-side journey is coherent, accessible, and production-ready:

- `#/investigator/login` — password and passkey sign-in.
- App shell — sidebar, mobile navigation, topbar search, session and theme controls.
- `#/investigator/overview` — workload summary and recent/expiring cases.
- `#/investigator/cases` — all cases, status tabs, filters, sorting, pagination, self-assignment.
- `#/investigator/critical` — deadline queue.
- `#/investigator/case/:id` — case facts, conversation, evidence, and security tabs.
- `#/investigator/security` — vault policy and limits.
- `#/investigator/audit` — tamper-evident event log and event drawer.
- `#/investigator/settings` — profile, passkey enrollment, recipient keys.

The work uses the existing design system, tokens, and components only. It preserves the existing API, cryptography, storage model, and access rules. No backend change is in scope.

## 2. Scope

### In scope

- Login validation, inline field and server errors, loading states, passkey states.
- Shell navigation landmarks, mobile menu state, search filtering without inline styles, current-page state.
- Keyboard-accessible case rows and audit rows.
- ARIA tabs with roving focus and keyboard support on the cases list and case workspace.
- Live tab counts on the case workspace.
- Conversation unlock validation and loading state; burn-on-read reveal that consumes on the vault first.
- Composer structure and copy aligned with the reporter workspace; read-only and locked states.
- Evidence list that hides raw storage object keys, opens by keyboard, and shows clear sizes and dates.
- Audit log filters, event drawer access, and CSV export.
- 44px minimum targets, long-value wrapping, mobile table and card layout checks.
- Layout and browser verification for login, shell, lists, workspace tabs, security, audit, and settings.

### Out of scope

- Any backend, database, API schema, cryptography, or session change.
- New npm packages or front-end frameworks.
- Changes to public pages, submit flow, or reporter workspace beyond shared component fixes.
- New routes or new investigator features.
- Demo or placeholder case data.

## 3. Routes and Entry Points

| Route | Page | Entry | Exit |
|---|---|---|---|
| `#/investigator/login` | Sign-in | Direct link, expired session, sign out | `#/investigator/overview` after sign-in |
| `#/investigator/overview` | Overview | After sign-in, sidebar link | Cases list or case workspace |
| `#/investigator/cases` | Cases list | Sidebar, overview links | Case workspace, submit report |
| `#/investigator/critical` | Needs attention | Sidebar | Case workspace |
| `#/investigator/case/:id` | Case workspace | Case list, overview, critical queue | Back to cases |
| `#/investigator/security` | Security center | Sidebar | Settings |
| `#/investigator/audit` | Audit log | Sidebar | Event drawer |
| `#/investigator/settings` | Settings | Sidebar, security center | Sign-in after sign-out |

Session model (unchanged):

- The session token stays in the server-set HttpOnly cookie.
- `sessionStorage` holds display metadata only (`expires_at`, `investigator_id`, `role`, `username`).
- A 401 response signs out and returns to the login route.
- The case DEK stays in page memory after unlock. It is never stored in browser storage.

## 4. Page Requirements

### 4.1 Login (`#/investigator/login`)

**Structure**

1. Public header: brand, theme toggle, "Back to home".
2. Centered auth card with shield icon, `h1` "Investigator sign-in", short session note.
3. Info alert explaining passkeys and password recovery.
4. Form with:
   - Handle field: label, monospace input, autocomplete `username`.
   - Password field: label, masked input, show/hide button, autocomplete `current-password`.
   - Inline field errors with `aria-describedby` and `aria-invalid`.
   - Server error alert with `role="alert"`.
   - Primary "Sign in" button; loading label "Signing in…", disabled while working.
5. Secondary "Sign in with passkey" button with loading and unsupported-browser states.
6. Hint for users without a passkey.

**States**

| State | Required behavior |
|---|---|
| Empty handle | Show "Enter your handle."; set `aria-invalid`; focus handle; do not call the API |
| Empty password | Show "Enter your recovery password."; set `aria-invalid`; focus password; do not call the API |
| Invalid credentials | Inline alert: "That handle and password don't match."; keep values; password field usable |
| Too many attempts | Inline alert: "Too many attempts. Wait a moment and try again." |
| Unreachable vault | Inline alert explains the vault could not be reached; keep values for retry |
| Editing after error | Clear the field error and server alert when the user edits |
| Success | Store display metadata; navigate to `#/investigator/overview` |
| Passkey unsupported | Disable passkey button; hint explains password sign-in is still available |

### 4.2 App shell and navigation

- Sidebar is a labelled navigation region; each item has `aria-current="page"` when active.
- Sidebar profile shows avatar initials, handle, role, and a 44px sign-out button with accessible name.
- Mobile menu button controls the sidebar with `aria-controls` and `aria-expanded`; opening moves focus to the first navigation link; Escape and backdrop close it and return focus to the menu button.
- Topbar search:
  - Uses the `hidden` attribute or CSS classes, never inline `style.display`.
  - Filters visible case rows and table rows only; never decrypts or reads report content.
  - Shows a live result count; shows a "No matching cases" empty state with the query escaped.
  - Search toggle has `aria-expanded`; Escape closes the mobile search panel and clears the query.
- Theme toggle keeps its accessible label; signing out calls the logout API and clears browser metadata.

### 4.3 Overview (`#/investigator/overview`)

- Greeting `h1`, date, and active case count.
- Four metric cards: active cases, awaiting action, expiring within 7 days, closed/expired.
- Recently created and expiring soonest cards, each with a link to all cases.
- Every case row is a real link to the case workspace, not a click-only `div`.
- Empty and error states are calm and readable; errors offer Retry.
- Case metadata shows status text plus dot, category, expiry, and access level.

### 4.4 Cases list (`#/investigator/cases`)

- Header with `h1`, active/resolved summary, and "New case" action.
- Status tabs: All cases, Active, Closed / expired, Unassigned.
- Tabs use `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, roving `tabindex`, and a labelled `role="tabpanel"`.
- Keyboard: Left/Right and Up/Down wrap; Home/End jump to first/last; focus moves with selection.
- Live counts on each tab update from the loaded case list.
- Toolbar with role explanation and category filter.
- Sortable table: Created and Expires sort buttons; `aria-sort` reflects the selected column and direction; missing dates always sort last.
- Each row shows category, case ID, status, access, envelope state, created, expires, and an action.
- The action link is at least 44px and has an accessible name that includes the case ID. Non-admin unassigned rows show "Assign to me" with loading and error recovery.
- Pagination shows the current range and count; Prev/Next are disabled at the ends.
- Empty state for no matches; error state with Retry; 401 returns to login.

### 4.5 Needs attention (`#/investigator/critical`)

- Explains that the vault has no severity field, so the queue is ordered by deadline from awaiting-action cases and cases within 7 days of retention.
- Table columns: Case, Why it's here, Status, Access, Expires, Open.
- Reason badges use text plus dot, never color alone.
- Open link is at least 44px and names the case.
- Empty state when no case needs attention; error state with Retry.

### 4.6 Case workspace header and tabs (`#/investigator/case/:id`)

- Page header: back link (44px), case ID badge, status badge, category badge, `h1` "Case <case ID>", and sealed-content note.
- Two-column layout: main tabs plus a 300px context panel with Case facts and Actions.
- Case facts: category, status, access, created, expires, crypto version, envelope algorithm and key version.
- Actions: security admins see "Assign investigator"; other roles see a clear permission note.
- Tabs: Conversation, Evidence, Security.
  - Conversation and Evidence show live item counts.
  - Full ARIA tab pattern with `aria-controls`, `aria-labelledby`, roving `tabindex`, and a labelled tabpanel.
  - Keyboard: Left/Right and Up/Down wrap; Home/End go to first/last; focus moves with selection.
  - Counts update after sending a message.
- Loading skeleton has a status announcement. Error states distinguish not found, no access, and unreachable vault, and offer Retry.
- Tabs stay usable at 320px width without page overflow.

### 4.7 Conversation tab

**Unlock panel (when the case has an envelope)**

- Alert explains the password or reporter case code is used locally.
- Label connects to the password input; show/hide toggle is labelled.
- Inline error with `aria-describedby` and `aria-invalid`.
- Empty submit shows "Enter your password or the reporter's case code." and focuses the input.
- Button shows "Decrypting…" while working and is disabled.
- Wrong password or case code shows "That password or case code didn't unlock this case." in the inline alert; the field stays usable.
- Network or server failure shows a calm inline message; the secret is never sent as plaintext except through the existing local decrypt flow.
- Success hides the unlock panel, decrypts readable messages, and enables composer actions only when access allows writing.

**Message thread**

- Sealed cards show sender, time, crypto version, and sealed state; they never show fake plaintext.
- Plaintext messages show report fields where present.
- Burn-on-read messages from the reporter stay sealed until Reveal.
- Reveal flow:
  1. Disable the handling button and label it "Revealing…".
  2. Call the vault consume endpoint first.
  3. If consume fails, restore the button and keep the card sealed with a plain error toast.
  4. If consume succeeds, decrypt using the ciphertext returned by the consume response.
  5. Mark the message consumed and show the revealed content once; if decryption fails after consume, show a consumed card that says the content is unrecoverable.
- Consumed cards show "Consumed" with a danger badge and explain that the message is no longer readable. After reload the vault omits consumed burn messages from the list.
- Empty state when there are no messages.

**Composer**

- Read-only users see the read-only alert and no composer.
- Writers see a composer matching the reporter workspace:
  - Label and description connected to the textarea.
  - Textarea disabled until unlock; placeholder changes with lock state.
  - Note says "Unlock the conversation to write a message" or "Sealed locally · Ctrl+Enter to send".
  - "Burn-on-read" and "Send" buttons disabled until unlock.
  - Ctrl/Cmd+Enter sends when unlocked; empty input is ignored.
  - Burn-on-read opens a confirmation dialog that explains one-time readability and no recall.
  - After send, the message appends to the thread, input clears, count updates, and buttons restore.
  - Send failures show a calm toast and keep the text for retry.

### 4.8 Evidence tab

- Notice explains that files are encrypted on the reporter's device and decrypted locally after unlock.
- Evidence list:
  - Each item is a keyboard-accessible button that opens the evidence dialog.
  - Main list shows file type label, short evidence ID, original size, sealed size, and upload date.
  - Raw storage object keys are not shown in the main list.
  - Items wrap without clipping at 320px.
  - Empty state when there are no files.
- Evidence dialog:
  - Shows type, short evidence ID, original size, encrypted size, content type, upload date, and vault object reference.
  - Actions: Close, "Download sealed copy", "Decrypt & view".
  - Decrypt is disabled until the case is unlocked, with a clear hint.
  - Download and decrypt buttons show working labels while busy and recover on failure.
  - Decrypted file downloads with a safe generated filename; errors are calm and retryable.

### 4.9 Security tab

- Envelope card: issued/not issued badge, algorithm, key version, wrapped DEK preview, crypto version, and explanation.
- Handling card: storage is ciphertext only, reporter metadata, message count, evidence count.
- Long values wrap; no raw secret material is shown.
- Wording uses "reporter's case code", not "recovery secret".

### 4.10 Security center (`#/investigator/security`)

- Posture banner with crypto version, session expiry, and idle timeout.
- Cards for envelope policy, sessions, upload limits, and passkey enrollment.
- Passkey card links to Settings.
- Policy values come from the live vault policy endpoint; errors use the shared error state with Retry.

### 4.11 Audit log (`#/investigator/audit`)

- Header with `h1`, explanation of visible events, and "Export CSV".
- Severity filter chips use `aria-pressed`; live count updates.
- Table rows show time, severity, event type, target, actor, hash, and an Open action.
- Each row has a keyboard-accessible Open button with an accessible name that includes the event type.
- Clicking the row or Open shows the event drawer with event ID, severity, case, investigator, timestamp, content hash, and details.
- Empty state for no matching events; error state with Retry.
- CSV export includes a header row and quotes all fields safely.

### 4.12 Settings and assignment dialog (`#/investigator/settings`)

- Profile card shows handle, role, investigator ID, and session expiry; values are readable and wrap.
- Security card:
  - Passkey card reflects browser support: "Available" or "Unavailable"; Add passkey is disabled when unsupported.
  - "Add passkey" button shows working state through the existing flow and status line.
  - Status text is announced with `role="status"`.
- Recipient keys card:
  - Badge starts "Checking…", then "Registered" or "Not registered"; errors keep "Not registered".
  - Password field has a label and hint that the password wraps private seeds locally.
  - "Register PQ keys" shows working state through the existing flow and status line.
- Assignment dialog:
  - Explains assignment by investigator ID and envelope sharing.
  - Has labelled ID input and permission select.
  - Confirmation button shows "Assigning…" while working and restores on failure.
  - Errors are calm; 403 explains a security admin is required.

## 5. Copy Rules

- Use "case code" for the reporter secret. The investigator unlock panel may say "reporter's case code" to distinguish it from the investigator's password.
- Use "handle" for investigator username on login and settings.
- Use "Needs attention" as the page title for the deadline queue; route key remains `critical`.
- Do not use absolute claims such as "100% anonymous" or "unbreakable".
- Burn-on-read copy: the message can be opened once; after the first open the vault marks it consumed and clears its encrypted payload; it cannot be recalled or restored.
- Errors are calm, specific, and never include raw HTTP status text, stack traces, or server internals.
- UI copy uses tokens and existing components; no inline styles or `<style>` blocks.

## 6. Security and Privacy Invariants

- The investigator password and reporter case code are never persisted in browser storage, URLs, or logs.
- Decryption and envelope unwrapping happen only in the browser.
- Burn-on-read consume happens on the vault before local decryption is shown as consumed. A failed consume leaves the message sealed.
- A consumed message never returns to a sealed readable state; after reload the vault omits it and returns no payload.
- Read-only investigators never see a composer and cannot consume burn messages.
- Session tokens remain in the HttpOnly cookie; browser storage holds display metadata only.
- No new external requests; no new third-party origins; CSP unchanged.
- All generated HTML is escaped or built with trusted helpers; raw server strings are escaped before insertion.

## 7. Accessibility (WCAG 2.2 AA)

- One `h1` per page; coherent heading order.
- Landmarks: navigation, banner/topbar, main; labelled navigation regions.
- Visible focus ring on all controls; focus order follows visual order.
- All interactive targets at least 44px, including table row actions, back links, sidebar sign-out, and evidence cards.
- Form labels connected with `for`; hints and errors connected with `aria-describedby`; invalid fields use `aria-invalid`.
- Server errors use `role="alert"`; status updates use the existing status role.
- Tabs follow the ARIA tabs keyboard pattern, including Home/End.
- Click-only rows are replaced or backed by real links or buttons.
- Dialogs and drawers move focus in, trap focus, close on Esc, and return focus to the trigger.
- Status and burn states use text plus icon/dot, never color alone.
- Both light and dark themes pass contrast checks.
- Reduced motion turns off transitions and animations.
- Axe reports zero violations at 390px and 1440px in light and dark themes for login, overview, cases, needs attention, case workspace tabs, security, audit, settings, and key dialogs/drawers.

## 8. Responsive Layout

Test widths: 320, 390, 768, 1024, 1440, 1920.

- No horizontal page overflow at any width.
- Login: centered narrow card; full-width controls on small screens; error alert stays inside the card.
- Shell:
  - Desktop: fixed sidebar and content area.
  - ≤900px: sidebar is off-canvas; menu and search toggles are visible; opening either stays inside the viewport.
  - ≤720px: tables collapse to stacked cards with labels; no clipped cells.
- Case workspace:
  - Desktop: main column plus 300px facts column.
  - ≤1024px: header and layout stack to one column; facts card spans full width.
  - Mobile: tabs wrap within bounds; composer toolbar wraps; evidence rows and dialog buttons fit without overflow.
- Long case IDs, titles, event hashes, evidence metadata, and policy strings wrap without clipping.
- No clipped text in visible containers; touch targets stay at least 44px.

## 9. Implementation Files

| File | Change |
|---|---|
| `frontend/js-src/investigator.js` | Stage 3d login, shell, lists, workspace tabs, conversation, evidence, audit, security, settings polish |
| `frontend/css-src/site.css` | Stage 3d token-only styles and responsive rules |
| `frontend/css-src/components.css` | Shared component fixes only if needed |
| `frontend/tests/layout-test.py` | Stage 3d layout coverage for login and console views |
| `frontend/tests/e2e-investigator.py` | Keep investigator flow passing; update checks if needed |

Generated assets are rebuilt with `node scripts/build-frontend.cjs` and checked with `node scripts/refresh-sri.cjs --check`.

## 10. Quality Gate

- Build front end and SRI check pass.
- Backend test suite passes; HTML-helper baseline does not grow.
- Layout test passes at all listed widths in light and dark themes for login, console shell, lists, workspace tabs, and dialogs.
- Keyboard walkthrough passes for login validation, mobile menu, tabs (arrows + Home/End), conversation unlock, composer shortcut, burn-on-read confirmation and reveal, evidence detail dialog, audit row and drawer, assignment dialog.
- Axe audit reports zero violations for every state listed in section 7.
- Contrast report covers all new text/background pairs, including disabled and consumed states.
- End-to-end investigator flow passes: login, unlock, report fields, read-only note, write grant, send, burn-on-read reveal once, evidence decrypt, and no page errors.
- Screenshots captured at desktop and mobile widths in light and dark themes.
- No page errors; no console errors from application code.
- No inline styles or `<style>` blocks; tokens only; CSP unchanged.

## 11. Implementation Status

Completed checks on 2026-12-23:

- Front-end build and SRI check passed.
- Stage 3d browser verification passed with 0 failures for login validation, passkey fallback, mobile menu, search, case list tabs and keyboard, workspace tabs and counts, unlock validation, message sending, burn-on-read consume-first reveal, evidence keyboard dialog and decrypt, audit drawer and export, assignment dialog, settings states, and 401/error recovery.
- Axe reported zero violations at 390px and 1440px in light and dark themes for login, overview, cases, needs attention, case workspace tabs, security, audit, and settings, plus key dialogs and drawers.
- Layout test passed at 320, 390, 768, 1024, 1440, and 1920 wide in both themes, now including committed Stage 3d coverage for login, console pages, case workspace tabs, evidence dialog, and audit drawer.
- Lighthouse on login: mobile scored 90 performance, 100 accessibility, 100 best practices, 100 SEO; desktop scored 100 in all four categories.
- Existing reporter/investigator end-to-end flow passed 22 of 22 checks.
- Static WCAG audit: 0 failures; dynamic WCAG audit: 66 passed, 0 failures.
- Backend tests: 301 passed, 5 skipped (HTML helper baseline test passes).
- Screenshots captured at desktop and mobile widths in light and dark themes.
- Consumed burn-on-read messages show the consumed card in the session; after reload the vault omits them from the list, which matches the backend.

## 12. Non-Goals

- No backend or API changes.
- No changes to reporter pages, landing page, or public sub-pages.
- No new dependencies, fonts, icon libraries, or animation libraries.
- No analytics, tracking, or external calls.
