# Stage 3c — Reporter Flow Redesign (`#/access`, `#/case`)

**Project:** VeilDrop — Post-Quantum Zero-Knowledge Anonymous Reporting & Secure Evidence Exchange Platform  
**Date:** 2026-12-22  
**Status:** Implemented  
**Depends on:** Stage 3a landing redesign, Stage 3b submit flow redesign

---

## 1. Goal

Redesign the two remaining reporter routes so the reporter journey is complete, coherent, and production-ready:

- `#/access` — return to an existing case with a case ID and case code.
- `#/case` — read the case, exchange encrypted messages, download evidence, review the timeline, and inspect the receipt.

The pages must use the existing design system, tokens, and components only. They must preserve the zero-knowledge guarantees of the current implementation. No backend, API contract, cryptography, or storage change is in scope.

## 2. Scope

### In scope

- `#/access`: unlock form, client-side validation, server error states, privacy copy, keyboard and screen-reader support, responsive layout.
- `#/case`: locked state, loading state, case header and facts, tabs, conversation, evidence, timeline, details and receipt, leave-case confirmation, error states, responsive layout.
- Shared reporter flow shell used by these pages.
- Accessibility, contrast, reduced motion, and copy consistency with the backend.
- Layout and end-to-end verification for both pages.

### Out of scope

- Any backend, database, API schema, or cryptography change.
- New npm packages or front-end frameworks.
- Changes to the submit wizard or case-created screen beyond shared-shell fixes.
- Changes to investigator screens.
- New routes other than existing `#/access` and `#/case` behavior.
- Demo or placeholder case data.

## 3. Routes and Entry Points

| Route | Page | Entry | Exit |
|---|---|---|---|
| `#/access` | Access existing case | Header link, landing CTA, case-created screen, locked-case action | `#/case` after a successful unlock; `#/submit` to start a new report; `#/` to return home |
| `#/case` | Reporter case workspace | Successful unlock, or reload while tab credentials exist | `#/access` after "Leave case securely" or "Switch case" |

Credentials model (unchanged):

- Case ID: may live in `sessionStorage` for the tab.
- Case code / recovery secret: memory only, never in `localStorage`, `sessionStorage`, cookies, IndexedDB, URLs, or logs.
- Decryption and proof derivation happen in the browser.
- `#/case` with no in-memory case code must show the locked state and a route back to `#/access`.

## 4. Page Requirements

### 4.1 Access page (`#/access`)

**Structure**

1. Reporter flow header: brand, "Sealed in your browser" note, theme toggle, "Back to home".
2. Centered flow heading: case access kicker, "Access your case" heading, short explanation.
3. Access card with:
   - Case ID field: `label`, monospace input, placeholder `VEIL-XXXXXXXXXXXX`, no autocapitalize or spellcheck.
   - Case code field: `label`, masked monospace input, placeholder `7-part case code`, show/hide toggle labelled "Show case code", helper line for older cases that call it a recovery secret.
   - Inline field errors with `aria-describedby` and `aria-invalid`.
   - Server error alert with `role="alert"`, plain copy, no raw server details.
   - Primary submit button "Unlock my case"; loading label "Unlocking…", disabled while working.
4. Secondary action: "Submit a new report".
5. Privacy hint: the case code never leaves the device; the vault receives only the case ID and derived proof.
6. Help alert: "Lost your case code?" explains that VeilDrop cannot recover it; contact the receiving team if the case ID is known.

**States**

| State | Required behavior |
|---|---|
| Empty submit | Focus first missing field; show inline error text; do not call the API |
| Valid submit | Button disables and shows "Unlocking…" |
| Success | Store case ID in `sessionStorage`, keep case code and proof in page memory, navigate to `#/case` |
| Wrong code | Inline alert: "That case code doesn't unlock this case."; keep case ID, leave case code field usable |
| Expired | Inline alert: "This case has expired." |
| Not found | Inline alert: "No case matches that ID on the vault." |
| No envelope | Inline alert: "This case has no reporter envelope." |
| Unreachable | Inline alert explains the vault could not be reached; keep both values for retry |
| Editing after error | Remove the field's invalid state as soon as the reporter edits it |

**Behavior**

- Validate trimmed values. Uppercase the case ID on submit.
- Enter submits the form.
- Error text must not rely on color alone.
- After a server error, focus stays usable and the alert is announced to assistive tech.
- On mobile, the card is full width with 24px or less side spacing; controls stay at least 44px tall.

### 4.2 Reporter case workspace (`#/case`)

**Locked state**

When no case code is held in memory, show a centered locked state:
- Heading "Case locked".
- Explanation that the case code is held only in the page where the case was unlocked, and reloading or opening a new tab clears it.
- Primary action "Access my case", secondary "Submit a report".
- If a stale case ID exists in `sessionStorage`, remove it.

**Workspace header**

- Case ID badge in monospace.
- Case status badge with text plus dot.
- Case title from the decrypted report; fallback "Confidential report".
- Case summary from the decrypted report; fallback explains sealed contents.
- Facts card: case created, retention window, role "Reporter", and "Leave case securely".
- Leave case opens a confirmation dialog. Cancel keeps the case. Confirm clears reporter credentials, shows a success toast, and navigates to `#/access`.

**Tabs**

- Tabs: Conversation, Evidence, Timeline, Details.
- Conversation and Evidence show live item counts.
- ARIA tablist/tab/tabpanel roles, `aria-selected`, roving `tabindex`, `aria-controls`, `aria-labelledby`.
- Keyboard: Left/Right and Up/Down wrap between tabs; Home/End go to the first/last tab; focus moves with selection.
- Counts update after a new message is sent.
- Tabs stay usable at 320px width. They may wrap or scroll without causing page overflow.

**Conversation**

- Encrypted-conversation notice.
- Message thread:
  - Plaintext messages render report fields where present.
  - Unopened investigator burn-on-read message shows a sealed card and "Reveal message".
  - Reveal spends the one-time read on the vault first; if the vault call fails, the message remains sealed.
  - Consumed message shows "Consumed" and a plain explanation that it is no longer readable.
  - Undecryptable message shows the sealed state, never fake plaintext.
- Composer:
  - Accessible label and placeholder.
  - Disabled with a clear note when the case is locked.
  - "Send" and "Burn-on-read" actions.
  - Burn-on-read asks for confirmation and explains that the message cannot be recalled after one read.
  - Ctrl/Cmd+Enter sends.
  - After send, the message is appended to the thread, the tab count updates, and the input clears.
  - Empty state when there are no messages.

**Evidence**

- Count in heading.
- Each row shows file type, short evidence id, original size, sealed size, and date. Raw storage object keys are not shown in the main list.
- Download decrypts in the browser before saving; loading and success/error states are visible.
- Empty state when there are no files.
- Locked case disables download and explains why.

**Timeline**

- Reverse-chronological events from the live case: report submitted, messages, evidence sealed, retention end.
- Retention copy must match the backend: the case is marked expired and stops being served, and encrypted data stays in storage.
- Latest event is marked visually and by text position.

**Details**

- Envelope status card: algorithm, key version, crypto version, vault record.
- Retention card: created, expires, days remaining with correct singular/plural, message count, evidence count.
- Receipt card: ciphertext hash, signature, verification key with copy buttons, signed time, and receipt verification state:
  - Verified: hybrid signature checked on this device against pinned keys.
  - Failed: warning that the receipt did not verify; treat the case as untrusted.
  - Unavailable: explanation that no pinned key was available; do not claim proof.
  - Missing: preview/no signed receipt explanation.
- Long values wrap and stay copyable.

**Load and error states**

- Initial load shows a skeleton and a loading status.
- 404: header and panel show "Case not found"; action "Try another case".
- 410: header and panel show "This case has expired"; action "Try another case".
- Other load error: calm error with "Try again"; retry re-runs the load. Do not show sample messages.
- Decryption failure: warning banner above the tabs; composer and evidence downloads stay locked.
- No page errors during any state.

## 5. Copy Rules

- Use "case code" for the current secret. The Access page may add one helper line noting that older cases call it a recovery secret.
- Do not use absolute claims such as "100% anonymous" or "unbreakable".
- Burn-on-read copy: the message can be opened once; after the first open the vault marks it consumed and clears its encrypted payload; it cannot be recalled or restored.
- Expiry copy: when retention ends the case is marked expired and stops being served; encrypted data stays in storage and is not deleted automatically.
- Errors are calm, specific, and never include raw HTTP status text, stack traces, or server internals.
- UI copy uses tokens and existing components; no inline styles or `<style>` blocks.

## 6. Security and Privacy Invariants

- The case code is never persisted or sent to the server.
- Only a locally derived proof is sent for case reads and actions.
- The case ID alone never exposes plaintext or ciphertext.
- Burn-on-read consume happens on the vault before local decryption is shown as consumed.
- Locked or undecryptable cases never show fake or stale messages, evidence plaintext, or report details.
- "Leave case securely" clears the in-memory secret, proof, and session case ID.
- No new external requests; no new third-party origins; CSP unchanged.
- All generated HTML uses `html\`\`` with `raw()` only for trusted fragments.

## 7. Accessibility (WCAG 2.2 AA)

- One `h1` per page; correct heading order.
- Landmarks: banner, main, navigation; labelled facts aside and tab controls.
- Visible focus ring on all controls; focus order follows visual order.
- All interactive targets at least 44px.
- Form labels connected with `for`; hints and errors connected with `aria-describedby`; invalid fields use `aria-invalid`.
- Server errors use `role="alert"`; toasts use the existing status role.
- Tabs follow the ARIA tabs keyboard pattern, including Home/End.
- Dialogs move focus in, trap focus, close on Esc, and return focus to the trigger.
- Status and burn states use text plus icon/dot, never color alone.
- Both light and dark themes pass contrast checks; focus, disabled, and consumed states remain readable.
- Reduced motion turns off transitions and animations.
- Axe reports zero violations at 390px and 1440px in light and dark themes for the access page, locked workspace, loaded workspace, each tab, error state, and leave-case dialog.

## 8. Responsive Layout

Test widths: 320, 390, 768, 1024, 1440, 1920.

- No horizontal page overflow at any width.
- Access: centered narrow card; full-width controls on small screens; error alert stays inside the card.
- Case workspace:
  - Desktop: header uses a content column plus 300px facts column; tabs remain on one line where space permits.
  - Tablet ≤1024px: header stacks to one column; facts card spans full width.
  - Mobile ≤768px: reduced vertical padding; tabs wrap or scroll within bounds; composer toolbar wraps cleanly; no control goes outside the viewport.
  - Long case IDs, titles, evidence metadata, and hashes wrap without clipping.
- No clipped text in visible containers; touch targets stay at least 44px.

## 9. Implementation Files

| File | Change |
|---|---|
| `frontend/js-src/reporter.js` | Access validation and states; case workspace tabs, counts, header failure states, conversation/evidence/timeline/details polish |
| `frontend/css-src/site.css` | Stage 3c styles and responsive rules |
| `frontend/css-src/components.css` | Shared component fixes only if needed |
| `frontend/tests/layout-test.py` | Stage 3c layout coverage for access and workspace states |
| `frontend/tests/e2e-investigator.py` | Keep reporter access and case flow passing; add checks where needed |

Generated assets are rebuilt with `node scripts/build-frontend.cjs` and checked with `node scripts/refresh-sri.cjs --check`.

## 10. Quality Gate

- Build front end and SRI check pass.
- Backend test suite passes; HTML-helper baseline does not grow.
- Layout test passes at all listed widths in light and dark themes for access and workspace states.
- Keyboard walkthrough passes for access validation, tabs (arrows + Home/End), composer shortcut, leave-case dialog, evidence download button.
- Axe audit reports zero violations for every state listed in section 7.
- Contrast report covers all new text/background pairs, including disabled composer and consumed messages.
- End-to-end reporter flow passes: submit report, unlock on `#/access`, open conversation, send message, send burn-on-read, view evidence, timeline, details, leave case.
- Screenshots captured at desktop and mobile widths in light and dark themes.
- No page errors; no console errors from application code.
- No inline styles or `<style>` blocks; tokens only; CSP unchanged.

## 11. Implementation Status

Completed checks on 2026-12-22:

- Front-end build and SRI check passed.
- Stage 3c browser verification passed for validation, unlock, wrong-code refusal, storage privacy, messaging, burn-on-read, tabs and keyboard support, evidence download, timeline, details, 404 recovery, and leave-case flow.
- Axe reported zero violations at 390px and 1440px in light and dark themes for Access, locked workspace, and all four workspace tabs.
- Layout passed at 320, 390, 768, 1024, 1440, and 1920 wide in both themes, including access errors and locked workspace.
- Lighthouse on Access and locked workspace scored 97–100 for performance, accessibility, best practices, and SEO on mobile and desktop.
- Existing reporter/investigator end-to-end flow passed 22 of 22 checks.
- Static WCAG audit: 0 failures; dynamic WCAG audit: 0 failures.
- Backend tests: 301 passed, 5 skipped.

## 12. Non-Goals

- No redesign of the submit wizard, landing page, or investigator app.
- No backend copy changes.
- No new dependencies, fonts, icons libraries, or animation libraries.
- No analytics, tracking, or external calls.
