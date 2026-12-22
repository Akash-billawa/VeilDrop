/* VeilDrop reporter screens — landing, submit wizard, case created, access, case workspace. */
window.VeilReporter = (() => {
  const U = window.VeilUI;
  const { html, raw } = window.VeilHTML;
  const icon = (name) => raw(U.icon(name));

  const wizardState = {
    stage: 1,
    type: "",
    title: "",
    summary: "",
    details: "",
    files: [],
    retention: "org",
    burnOnRead: false,
  };
  let wizardMount = null;

  /* ---------- Live vault API + local reporter state ---------- */
  const API = "";

  async function apiFetch(path, opts = {}) {
    opts = Object.assign({}, opts);
    const headers = Object.assign({}, opts.headers || {});
    const casePath = /^\/api\/v1\/reporter\/cases\/([^/?#]+)/.exec(path);
    if (casePath && memoryReporter && memoryReporter.proof && decodeURIComponent(casePath[1]) === memoryReporter.case_id) {
      headers["X-Reporter-Proof"] = memoryReporter.proof;
    }
    opts.headers = headers;
    const res = await fetch(API + path, opts);
    let data = null;
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) {
      const err = new Error((data && data.detail) || ("HTTP " + res.status));
      err.status = res.status;
      err.detail = data && data.detail;
      throw err;
    }
    return data;
  }

  /* Case credentials stay in page memory only. The case ID is kept in
     sessionStorage (tab-scoped). The case code / recovery secret is NEVER
     written to storage. */
  let memoryReporter = null;
  function storeReporter(caseId, recovery, proof) { memoryReporter = { case_id: caseId, recovery: recovery, proof: proof || null }; }
  function loadReporter() { return memoryReporter; }
  function storeCaseId(id) { try { sessionStorage.setItem("veildrop-case-id", id); } catch (_) {} }
  function clearReporter() {
    memoryReporter = null;
    try { sessionStorage.removeItem("veildrop-reporter"); sessionStorage.removeItem("veildrop-case-id"); } catch (_) {}
  }
  /* Returns null when no case is open — callers must send the reporter to /access
     rather than falling back to a placeholder case that isn't theirs. */
  function loadCaseId() { try { return sessionStorage.getItem("veildrop-case-id") || null; } catch (_) { return null; } }

  const C = window.VeilCrypto;
  const PQ = window.VeilPQ;

  let cachedSalt = null;
  async function deploymentSalt() {
    if (cachedSalt !== null) return cachedSalt;
    try {
      const cfg = await apiFetch("/api/v1/config");
      cachedSalt = (cfg && cfg.case_code_salt) || "";
    } catch (_) { cachedSalt = ""; }
    return cachedSalt;
  }

  /* Derive the KEK from the case code or a legacy 64-hex secret. */
  async function deriveKekFromSecret(recoverySecret) {
    const raw = String(recoverySecret || "").trim();
    if (!raw) return null;
    const words = PQ ? PQ.parseCode(raw) : null;
    try {
      if (words) return (await PQ.deriveCaseKeys(words, await deploymentSalt())).kek;
      return await C.deriveKek(C.hexToBytes(raw.toLowerCase()));
    } catch (_) {
      return null;
    }
  }

  /* Build one hybrid envelope per active investigator recipient key. The
     server only ever stores these wrapped copies; it cannot open them.

     The root key that vouches for these investigator keys is PINNED in the
     client bundle (trust-anchor.js), never taken from the response: a
     compromised server would otherwise serve its own root, sign its own
     keys, and every reporter would seal to them. A key whose signature does
     not verify against the pinned root is skipped, not trusted. */
  async function buildRecipientEnvelopes(dek) {
    try {
      const res = await apiFetch("/api/v1/recipient-keys");
      const keys = res && Array.isArray(res.keys) ? res.keys : [];
      if (!keys.length || !PQ) return [];
      const anchor = window.VeilTrustAnchor || {};
      const pinnedRootHex = anchor.orgRootPublicKeyHex || "";
      if (!pinnedRootHex) return [];
      const rootPub = C.hexToBytes(pinnedRootHex);
      /* If the server publishes a different root, that is a substitution
         attempt: refuse to seal to anything rather than trust it. */
      if (res.root_public_key && String(res.root_public_key).toLowerCase() !== pinnedRootHex.toLowerCase()) {
        return [];
      }
      const out = [];
      for (const k of keys) {
        try {
          const kemPub = C.hexToBytes(k.mlkem_public_key);
          const dsaPub = C.hexToBytes(k.mldsa_public_key);
          const xPub = C.hexToBytes(k.x25519_public_key);
          const sig = C.hexToBytes(k.root_signature);
          if (!PQ.verifyRecipientKey(rootPub, sig, k.investigator_id, kemPub, dsaPub, xPub)) continue;
          const enc = PQ.hybridEncapsulate(kemPub, xPub);
          const wrapped = await C.wrapDek(enc.sharedSecret, dek);
          const blob = new Uint8Array(enc.xCipherText.length + enc.kemCipherText.length + wrapped.length);
          blob.set(enc.xCipherText, 0);
          blob.set(enc.kemCipherText, enc.xCipherText.length);
          blob.set(wrapped, enc.xCipherText.length + enc.kemCipherText.length);
          out.push({
            investigator_id: k.investigator_id,
            algorithm: "hybrid-mlkem768-x25519-aes256gcm-v1",
            wrapped_dek: C.bytesToHex(blob),
          });
        } catch (_) { /* skip a key that does not verify */ }
      }
      return out;
    } catch (_) {
      return [];
    }
  }

  /* Unwrap the case DEK and decrypt every message we hold the key for.
     Returns { dek, report, ok, proof } — report is the decrypted initial submission. */
  async function decryptCaseWithKek(caseData, kek) {
    if (!caseData || !caseData.envelope || !kek) return { ok: false, report: null, messages: [] };
    try {
      const proof = await C.deriveReporterProof(kek);
      const dek = await C.unwrapDek(kek, C.hexToBytes(caseData.envelope.wrapped_dek));
      const messages = [];
      let report = null;
      for (const m of (caseData.messages || [])) {
        const parsed = m.aad ? C.parseObjectAad(C.hexToBytes(m.aad)) : null;
        let plaintext = null;
        /* An investigator's unconsumed burn-on-read message stays sealed until the
           reporter explicitly reveals it. Decrypting it here would spend the one-time
           read locally without ever telling the vault, which defeats the guarantee. */
        const sealedUntilRevealed = m.burn_after_read && m.sender_type === "investigator" && !m.consumed_at;
        if (parsed && !sealedUntilRevealed) {
          try {
            const pt = await C.decryptObject(dek, parsed.purpose, parsed.objectId, C.hexToBytes(m.ciphertext), C.hexToBytes(m.nonce), C.hexToBytes(m.tag), parsed.version);
            plaintext = C.toUtf8(pt);
            if (parsed.purpose === "report") {
              try { report = JSON.parse(plaintext); } catch (_) { report = { title: "", summary: plaintext }; }
            }
          } catch (_) { plaintext = null; }
        }
        messages.push({ ...m, _plaintext: plaintext, _parsed: parsed });
      }
      return { ok: true, dek, messages, report, proof };
    } catch (_) {
      return { ok: false, report: null, messages: [] };
    }
  }

  async function decryptCase(caseData, recoverySecret) {
    const kek = await deriveKekFromSecret(recoverySecret);
    if (!kek) return { ok: false, report: null, messages: [] };
    return decryptCaseWithKek(caseData, kek);
  }

  function retentionLabel(createdAt, expiresAt) {
    const ms = new Date(expiresAt).getTime() - new Date(createdAt).getTime();
    if (!Number.isFinite(ms)) return U.formatDate(expiresAt);
    const days = Math.round(ms / 864e5);
    return `${days} day${days === 1 ? "" : "s"} · ${U.formatDate(expiresAt)}`;
  }

  function daysRemaining(expiresAt) {
    return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 864e5));
  }

  function fmtSize(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
    if (n >= 1024) return Math.round(n / 1024) + " KB";
    return n + " B";
  }

  function statusLabel(s) {
    const map = { open: "Open", under_review: "Under review", waiting: "Awaiting action", closed: "Closed", expired: "Expired" };
    return map[s] || s;
  }
  function statusBadgeClass(s) {
    if (s === "open" || s === "under_review") return "badge-success";
    if (s === "closed" || s === "expired") return "badge-outline";
    return "badge-info";
  }
  function contentTypeLabel(ct) {
    if (!ct || ct === "application/octet-stream") return "File";
    if (ct.includes("pdf")) return "PDF";
    if (ct.includes("spreadsheet") || ct.includes("excel") || ct.includes("csv")) return "Spreadsheet";
    if (ct.includes("image")) return "Image";
    if (ct.includes("zip") || ct.includes("archive")) return "Archive";
    if (ct.includes("json") || ct.includes("text")) return "Text";
    return ct.split("/").pop().toUpperCase();
  }

  /* ---------- Shared reporter shell ---------- */
  function flowShell(content, opts = {}) {
    return html`
      <div class="site reporter-site">
        <header class="site-nav flow-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <span class="flow-nav-note">${icon("lock")} Sealed in your browser</span>
            <nav class="nav-actions" aria-label="Primary">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${raw(U.themeIcon(window.VeilTheme ? window.VeilTheme.current() : "light"))}</button>
              <a class="btn btn-ghost" href="${opts.actionHref || "#/"}">${opts.actionLabel || "Back to home"}</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">${content}</main>
      </div>`;
  }

  function flowHead(kicker, title, sub, iconName) {
    return html`
      <div class="flow-head">
        ${iconName ? html`<span class="flow-head-icon">${icon(iconName)}</span>` : ""}
        <span class="kicker">${kicker}</span>
        <h1>${title}</h1>
        <p>${sub}</p>
      </div>`;
  }

  /* ---------- Submit wizard ---------- */
  function submitShell(mount) {
    wizardMount = mount;
    wizardState.stage = 1;
    mount.innerHTML = raw(flowShell(html`
      <section class="flow-section">
        <div class="container flow-narrow">
          ${flowHead("Confidential report", "Submit a confidential report", "Encrypted in your browser before upload. You can leave at any time without a trace.")}
          <ol class="wizard-steps" aria-label="Report progress">
            <li class="wstep active" data-step="1" aria-current="step"><span class="ws-dot">1</span><span>Details</span></li>
            <li class="wstep" data-step="2"><span class="ws-dot">2</span><span>Evidence</span></li>
            <li class="wstep" data-step="3"><span class="ws-dot">3</span><span>Retention</span></li>
            <li class="wstep" data-step="4"><span class="ws-dot">4</span><span>Review</span></li>
            <li class="wstep" data-step="5"><span class="ws-dot">5</span><span>Seal</span></li>
          </ol>
          <div id="wizard-body"></div>
        </div>
      </section>`, { actionHref: "#/", actionLabel: "Cancel" }));
    renderStage(mount);
  }

  function renderStage(mount) {
    const body = mount.querySelector("#wizard-body");
    mount.querySelectorAll(".wstep").forEach((s) => {
      const n = Number(s.dataset.step);
      const done = n < wizardState.stage;
      const active = n === wizardState.stage;
      s.classList.toggle("active", active);
      s.classList.toggle("done", done);
      if (active) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current");
    });
    const stage = wizardState.stage;
    if (stage === 1) stageDetails(body);
    else if (stage === 2) stageEvidence(body);
    else if (stage === 3) stageRetention(body);
    else if (stage === 4) stageReview(body);
    else if (stage === 5) stageProtect(body, mount);
  }

  function stageNav(body, { back = true, nextLabel = "Continue", nextDisabled = false, nextAction, backAction } = {}) {
    const wrap = document.createElement("div");
    wrap.className = "wizard-nav";
    wrap.innerHTML = html`
      ${back ? html`<button class="btn btn-ghost" data-wz="back">Back</button>` : html`<span></span>`}
      <button class="btn btn-primary" data-wz="next" ${nextDisabled ? raw("disabled") : ""}>${nextLabel}</button>`;
    wrap.querySelector("[data-wz='back']")?.addEventListener("click", () => { wizardState.stage--; renderStage(wizardMount); });
    wrap.querySelector("[data-wz='next']")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      if (btn.disabled) return;
      if (nextAction) nextAction();
    });
    body.appendChild(wrap);
  }

  function stageDetails(body) {
    const CATS = [
      { id: "Ethics & conduct", desc: "Harassment, discrimination, conflicts of interest", icon: "users" },
      { id: "Fraud & finance", desc: "Misuse of funds, kickbacks, misstatement", icon: "file" },
      { id: "Security & safety", desc: "Breaches, insider threats, unsafe practices", icon: "shield" },
      { id: "Privacy concern", desc: "Handling of personal or confidential data", icon: "lock" },
      { id: "Organizational misconduct", desc: "Abuse of process or authority", icon: "alert" },
      { id: "Other", desc: "Something else you need to share", icon: "edit" },
    ];
    const activeCat = wizardState.type || CATS[0].id;
    body.innerHTML = html`
      <div class="wizard-body">
        <div class="alert alert-info">
          <span class="icon">${icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Protected on this device first</span>
            <span>Nothing you type or attach leaves this browser until you choose to seal and submit.</span>
          </div>
        </div>
        <div class="field cat-field">
          <span class="field-label" id="cat-label">What are you reporting?</span>
          <div class="cat-grid" role="radiogroup" aria-labelledby="cat-label" aria-describedby="cat-error">
            ${CATS.map((c) => html`
              <button type="button" class="cat-card ${wizardState.type === c.id ? "selected" : ""}" data-cat="${c.id}" role="radio" aria-checked="${wizardState.type === c.id ? "true" : "false"}" tabindex="${c.id === activeCat ? 0 : -1}">
                <span class="cat-icon">${icon(c.icon)}</span>
                <strong>${c.id}</strong>
                <span>${c.desc}</span>
              </button>`)}
          </div>
          <p class="field-error" id="cat-error">Choose a category to continue.</p>
        </div>
        <div class="field">
          <label for="f-title">Title <span class="field-hint">— keep it factual</span></label>
          <input class="input" id="f-title" type="text" maxlength="120" value="${wizardState.title}" placeholder="e.g. Undisclosed vendor payments in procurement" autocomplete="off" aria-describedby="f-title-error" />
          <p class="field-error" id="f-title-error">Please give the report a short title.</p>
        </div>
        <div class="field">
          <label for="f-summary">Summary <span class="field-hint">— one or two lines for the receiving team</span></label>
          <textarea class="textarea" id="f-summary" rows="3" maxlength="400" placeholder="A short overview for the receiving team.">${wizardState.summary}</textarea>
          <div class="char-count" data-count="f-summary">${wizardState.summary.length}/400</div>
        </div>
        <div class="field">
          <label for="f-details">What happened? <span class="field-hint">— optional, add as much as you're comfortable sharing</span></label>
          <textarea class="textarea" id="f-details" rows="6" placeholder="Who, what, when, where — and anything you think matters. Avoid identifying yourself.">${wizardState.details}</textarea>
          <div class="char-count" data-count="f-details">${wizardState.details.length} characters</div>
        </div>
      </div>`;
    const cards = [...body.querySelectorAll(".cat-card")];
    const catField = body.querySelector(".cat-field");
    const catGrid = body.querySelector(".cat-grid");
    const selectCat = (card, focus = false) => {
      cards.forEach((c) => {
        const on = c === card;
        c.classList.toggle("selected", on);
        c.setAttribute("aria-checked", String(on));
        c.tabIndex = on ? 0 : -1;
      });
      catField.classList.remove("invalid");
      catGrid.setAttribute("aria-invalid", "false");
      if (focus) card.focus();
    };
    cards.forEach((card, i) => {
      card.addEventListener("click", () => selectCat(card));
      card.addEventListener("keydown", (e) => {
        let idx = i;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") idx = (i + 1) % cards.length;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") idx = (i - 1 + cards.length) % cards.length;
        else if (e.key === "Home") idx = 0;
        else if (e.key === "End") idx = cards.length - 1;
        else if (e.key === " " || e.key === "Enter") { e.preventDefault(); selectCat(card, true); return; }
        else return;
        e.preventDefault();
        selectCat(cards[idx], true);
      });
    });
    const next = () => {
      wizardState.type = body.querySelector(".cat-card.selected")?.dataset.cat || "";
      wizardState.title = body.querySelector("#f-title").value.trim();
      wizardState.summary = body.querySelector("#f-summary").value.trim();
      wizardState.details = body.querySelector("#f-details").value.trim();
      const titleInput = body.querySelector("#f-title");
      const titleField = titleInput.closest(".field");
      if (!wizardState.type) {
        catField.classList.add("invalid");
        catGrid.setAttribute("aria-invalid", "true");
        U.toast("Choose a category to continue.", "error");
        (body.querySelector(".cat-card.selected") || cards[0]).focus();
        return;
      }
      if (!wizardState.title) {
        titleField.classList.add("invalid");
        titleInput.setAttribute("aria-invalid", "true");
        titleInput.focus();
        return;
      }
      wizardState.stage = 2;
      renderStage(wizardMount);
    };
    body.querySelector("#f-details").addEventListener("input", (e) => {
      body.querySelector('[data-count="f-details"]').textContent = e.target.value.length + " characters";
    });
    body.querySelector("#f-summary").addEventListener("input", (e) => {
      const el = body.querySelector('[data-count="f-summary"]');
      el.textContent = e.target.value.length + "/400";
      el.classList.toggle("near", e.target.value.length > 350);
    });
    // Clear the error state as soon as the reporter starts fixing it.
    body.querySelector("#f-title").addEventListener("input", (e) => {
      if (e.target.value.trim()) {
        e.target.closest(".field").classList.remove("invalid");
        e.target.setAttribute("aria-invalid", "false");
      }
    });
    stageNav(body, { back: false, nextLabel: "Continue", nextAction: next });
  }

  function stageEvidence(body) {
    body.innerHTML = html`
      <div class="wizard-body">
        <div class="dropzone" id="dropzone" tabindex="0" role="button">
          <span class="dropzone-icon">${icon("file")}</span>
          <span class="dropzone-title">Drop files here or click to browse</span>
          <span class="dropzone-hint">PDF, spreadsheets, images, archives. Files are encrypted locally before upload.</span>
        </div>
        <div class="file-list" id="file-list"></div>
        <div class="field">
          <label class="check">
            <input type="checkbox" id="f-ev-confirm" aria-describedby="f-ev-confirm-error" />
            <span class="check-text">I confirm these files don't contain my personal identity details<span class="hint">Images are re-encoded on this device to strip metadata. File sizes are padded to buckets before upload.</span></span>
          </label>
          <p class="field-error" id="f-ev-confirm-error">Confirm this before you continue.</p>
        </div>
      </div>`;
    const listEl = body.querySelector("#file-list");
    const confirmEl = body.querySelector("#f-ev-confirm");

    const paint = () => {
      listEl.innerHTML = html`${wizardState.files.map((f, i) => html`
        <div class="file-row">
          <span class="file-icon">${icon("file")}</span>
          <div class="file-meta">
            <div class="file-name">${f.name}</div>
            <div class="file-info"><span>${fmtSize(f.raw ? f.raw.size : 0)}</span>·<span>Fingerprinted on this device</span>·<span>Encrypted when you seal</span>·<span>${f.fp === null ? "hashing…" : f.fp ? "sha256:" + f.fp : "hash unavailable"}</span></div>
          </div>
          <button class="btn-icon sm" data-remove="${i}" aria-label="Remove ${f.name}">${icon("trash")}</button>
        </div>`)}`;
      listEl.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => {
        wizardState.files.splice(Number(b.dataset.remove), 1);
        paint();
      }));
    };
    paint();

    const dz = body.querySelector("#dropzone");
    /* Show the file's real SHA-256, not a random string dressed up as one. */
    const hashFile = async (entry) => {
      try {
        const buf = await entry.raw.arrayBuffer();
        const digest = await crypto.subtle.digest("SHA-256", buf);
        entry.fp = C.bytesToHex(new Uint8Array(digest)).slice(0, 16);
      } catch (_) {
        entry.fp = "";
      }
    };
    const addFiles = async (files) => {
      const added = [];
      for (const f of files) {
        let cleaned = f;
        /* Re-encode images to strip EXIF/GPS/device metadata. The output is a
           PNG with no metadata segments. Non-images pass through unchanged. */
        if (f.type && f.type.startsWith("image/") && typeof createImageBitmap === "function") {
          try {
            const bmp = await createImageBitmap(f);
            const canvas = document.createElement("canvas");
            canvas.width = bmp.width;
            canvas.height = bmp.height;
            canvas.getContext("2d").drawImage(bmp, 0, 0);
            const blob2 = await new Promise((res2) => canvas.toBlob(res2, "image/png"));
            if (bmp.close) bmp.close();
            if (blob2) cleaned = new File([blob2], f.name.replace(/\.[^.]+$/, "") + ".png", { type: "image/png" });
          } catch (_) { cleaned = f; }
        }
        added.push({ name: cleaned.name, raw: cleaned, fp: null });
      }
      if (!added.length) return;
      wizardState.files.push(...added);
      paint();
      await Promise.all(added.map(hashFile));
      paint();
    };
    dz.addEventListener("click", () => {
      const input = document.createElement("input");
      input.type = "file";
      input.multiple = true;
      input.addEventListener("change", () => addFiles(input.files));
      input.click();
    });
    dz.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); dz.click(); } });
    ["dragover", "dragenter"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("dragover"); }));
    ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("dragover"); }));
    dz.addEventListener("drop", (e) => { if (e.dataTransfer) addFiles(e.dataTransfer.files); });
    confirmEl.addEventListener("change", () => {
      if (confirmEl.checked) {
        confirmEl.closest(".field").classList.remove("invalid");
        confirmEl.setAttribute("aria-invalid", "false");
      }
    });

    stageNav(body, { back: true, nextLabel: "Continue", nextAction: () => {
      if (!confirmEl.checked) {
        confirmEl.closest(".field").classList.add("invalid");
        confirmEl.setAttribute("aria-invalid", "true");
        confirmEl.focus();
        return;
      }
      wizardState.stage = 3;
      renderStage(wizardMount);
    }});
  }

  function stageRetention(body) {
    const OPTIONS = [
      { v: "24h", title: "24 hours", desc: "Quick triage only." },
      { v: "7d", title: "7 days", desc: "Short investigations." },
      { v: "30d", title: "30 days", desc: "Typical investigations." },
      { v: "org", title: "Organization policy", desc: "90 days, standard default." },
    ];
    body.innerHTML = html`
      <div class="wizard-body">
        <p class="wizard-sub">Choose how long your report and evidence remain available. Retention is fixed once you seal the report.</p>
        <div class="retention-options" role="radiogroup" aria-label="Retention policy">
          ${OPTIONS.map((o) => html`
            <label class="retention-card ${wizardState.retention === o.v ? "selected" : ""}" data-ret="${o.v}">
              <input type="radio" name="retention" value="${o.v}" ${wizardState.retention === o.v ? raw("checked") : ""} />
              <strong>${o.title}</strong>
              <span class="retention-desc">${o.desc}</span>
              <span class="retention-pick">${icon("check")} Selected</span>
            </label>`)}
        </div>
        <div class="field">
          <label class="check">
            <input type="checkbox" id="f-burn" ${wizardState.burnOnRead ? raw("checked") : ""} />
            <span class="check-text">Mark my first message as burn-on-read<span class="hint">It becomes unreadable after the receiving team opens it once.</span></span>
          </label>
        </div>
      </div>`;
    body.querySelectorAll(".retention-card").forEach((card) => {
      card.querySelector("input").addEventListener("change", () => {
        body.querySelectorAll(".retention-card").forEach((c) => {
          c.classList.toggle("selected", c === card);
        });
      });
    });
    stageNav(body, { back: true, nextLabel: "Continue", nextAction: () => {
      const picked = body.querySelector('input[name="retention"]:checked');
      wizardState.retention = picked ? picked.value : "org";
      wizardState.burnOnRead = body.querySelector("#f-burn").checked;
      wizardState.stage = 4;
      renderStage(wizardMount);
    }});
  }

  function retentionTitle(v) {
    const map = { "24h": "24 hours", "7d": "7 days", "30d": "30 days", org: "Organization policy (90 days)" };
    return map[v] || v;
  }
  function retentionDays(v) {
    const map = { "24h": 1, "7d": 7, "30d": 30, org: 90 };
    return map[v] || 90;
  }

  function stageReview(body) {
    const fileList = wizardState.files.length
      ? wizardState.files.map((f) => f.name).join(", ")
      : "No files attached";
    const goTo = (n) => () => { wizardState.stage = n; renderStage(wizardMount); };
    body.innerHTML = html`
      <div class="wizard-body">
        <div class="review-grid">
          <section class="card review-card" aria-labelledby="review-details-title">
            <div class="card-header">
              <h2 id="review-details-title">Report details</h2>
              <button type="button" class="btn btn-ghost btn-sm" data-edit="1">${icon("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${wizardState.type}</span></div>
                <div class="kv-row"><span class="kv-label">Title</span><span class="kv-value">${wizardState.title}</span></div>
                <div class="kv-row"><span class="kv-label">Summary</span><span class="kv-value">${wizardState.summary || "—"}</span></div>
              </div>
              ${wizardState.details ? html`<p>${wizardState.details}</p>` : ""}
            </div>
          </section>
          <section class="card review-card" aria-labelledby="review-handling-title">
            <div class="card-header">
              <h2 id="review-handling-title">Evidence &amp; handling</h2>
              <button type="button" class="btn btn-ghost btn-sm" data-edit="2">${icon("edit")} Edit</button>
            </div>
            <div class="card-body review-details">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Files</span><span class="kv-value">${fileList}</span></div>
                <div class="kv-row"><span class="kv-label">Retention</span><span class="kv-value">${retentionTitle(wizardState.retention)}</span></div>
                <div class="kv-row"><span class="kv-label">First message</span><span class="kv-value">${wizardState.burnOnRead ? "Burn-on-read" : "Standard"}</span></div>
              </div>
            </div>
          </section>
        </div>
        <div class="alert alert-info">
          <span class="icon">${icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Ready to seal</span>
            <span>Submitting will encrypt your report and evidence in this browser before anything is sent. You'll receive a case ID and a 7-part case code to return.</span>
          </div>
        </div>
      </div>`;
    body.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", goTo(Number(b.dataset.edit))));
    stageNav(body, { back: true, nextLabel: "Encrypt & submit", nextAction: () => {
      wizardState.stage = 5;
      renderStage(wizardMount);
    }});
  }

  /* The progress list is driven by the real phases of the submission, not a timer.
     If any part of sealing or uploading fails the reporter is told the report was NOT
     submitted — never handed a fabricated case ID and a recovery secret that unlocks
     nothing. */
  function stageProtect(body, mount) {
    body.innerHTML = html`
      <div class="wizard-body protect">
        <div class="progress-list" role="status" aria-live="polite" aria-label="Securing your report">
          <div class="progress-item" data-p="1"><span class="progress-marker">1</span><span><span class="progress-label">Preparing report</span><div class="progress-sub">Collecting your details</div></span></div>
          <div class="progress-item" data-p="2"><span class="progress-marker">2</span><span><span class="progress-label">Protecting content</span><div class="progress-sub">Encrypting on this device</div></span></div>
          <div class="progress-item" data-p="3"><span class="progress-marker">3</span><span><span class="progress-label">Uploading sealed data</span><div class="progress-sub">Ciphertext only</div></span></div>
          <div class="progress-item" data-p="4"><span class="progress-marker">4</span><span><span class="progress-label">Creating your case</span><div class="progress-sub">Signing receipt</div></span></div>
        </div>
        <div id="protect-error"></div>
      </div>`;

    const at = (n) => {
      for (let i = 1; i <= 4; i++) {
        const el = body.querySelector(`[data-p="${i}"]`);
        if (!el) continue;
        el.classList.toggle("done", i < n);
        el.classList.toggle("active", i === n);
      }
    };
    const allDone = () => {
      body.querySelectorAll(".progress-item").forEach((el) => {
        el.classList.remove("active");
        el.classList.add("done");
      });
    };

    const failed = (message) => {
      body.querySelectorAll(".progress-item.active").forEach((el) => el.classList.remove("active"));
      const host = body.querySelector("#protect-error");
      host.innerHTML = html`
        <div class="alert alert-danger alert-spaced" role="alert">
          <span class="icon">${icon("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">Your report was not submitted</span>
            <span>${message} Nothing was sent to the vault, and no case was created. Your report is still here — you can try again.</span>
          </div>
        </div>
        <div class="wizard-nav">
          <button class="btn btn-ghost" id="protect-back">Back to review</button>
          <button class="btn btn-primary" id="protect-retry">Try again</button>
        </div>`;
      host.querySelector("#protect-back").addEventListener("click", () => { wizardState.stage = 4; renderStage(wizardMount); });
      host.querySelector("#protect-retry").addEventListener("click", () => { wizardState.stage = 5; renderStage(wizardMount); });
    };

    (async () => {
      try {
        at(1);
        const ttl = retentionDays(wizardState.retention);
        const reportObjectId = "msg-" + C.uuid();
        const reportPlain = JSON.stringify({
          category: wizardState.type,
          title: wizardState.title,
          summary: wizardState.summary || "",
          details: wizardState.details || "",
        });

        at(2);
        const dek = C.randomBytes(32);
        const codeWords = PQ.pickWords(7);
        const recovery = PQ.wordsToCode(codeWords);
        const caseKeys = await PQ.deriveCaseKeys(codeWords, await deploymentSalt());
        const kek = caseKeys.kek;
        const proof = await C.deriveReporterProof(kek);
        const recipientEnvelopes = await buildRecipientEnvelopes(dek);
        const wrappedDek = await C.wrapDek(kek, dek);
        const rep = await C.encryptObject(dek, "report", reportObjectId, C.toBytes(reportPlain));

        at(3);
        const fd = new FormData();
        // One versioned envelope object. AAD binds the report object id.
        fd.append("envelope", JSON.stringify({
          version: 1,
          suite_id: "veildrop-casecode-argon2id-aes256gcm-v1",
          wrapped_key: C.bytesToHex(wrappedDek),
          nonce: C.bytesToHex(rep.nonce),
          tag: C.bytesToHex(rep.tag),
          aad: C.bytesToHex(C.objectAad("report", reportObjectId)),
          ciphertext: C.bytesToHex(rep.ciphertext),
          crypto_version: 1,
        }));
        // Content keys are HKDF-derived (already quantum-safe symmetric).
        fd.append("ttl_days", String(ttl));
        fd.append("burn_after_read", wizardState.burnOnRead ? "true" : "false");
        if (wizardState.type) fd.append("category", wizardState.type);
        fd.append("reporter_proof", proof);
        if (recipientEnvelopes.length) fd.append("recipient_envelopes", JSON.stringify(recipientEnvelopes));

        const res = await apiFetch("/api/v1/reporter/cases", { method: "POST", body: fd });
        memoryReporter = { case_id: res.case_id, recovery, proof };

        /* The case now exists on the vault. From here a failure must not discard it —
           report which attachments didn't make it and let the reporter retry those. */
        at(4);
        const failedFiles = [];
        for (const f of wizardState.files) {
          if (!f.raw) continue;
          try {
            const objectId = "file-" + C.uuid();
            const bytes = new Uint8Array(await f.raw.arrayBuffer());
            const blob = await C.encryptFileV3(dek, objectId, bytes);
            const efd = new FormData();
            efd.append("encrypted_data", C.bytesToHex(blob));
            efd.append("crypto_metadata", JSON.stringify({
              algorithm: "AES-256-GCM",
              version: 3,
              file_id: objectId,
              size_bucket: C.bucketSize(bytes.length),
            }));
            efd.append("original_size", String(C.bucketSize(bytes.length)));
            efd.append("content_type", "application/octet-stream");
            await apiFetch(`/api/v1/reporter/cases/${encodeURIComponent(res.case_id)}/evidence`, { method: "POST", body: efd });
          } catch (_) {
            failedFiles.push(f.name);
          }
        }

        allDone();
        storeReporter(res.case_id, recovery, proof);
        storeCaseId(res.case_id);
        renderCaseCreated(mount, res, { recovery, failedFiles });
      } catch (e) {
        failed(U.errText(e, "The vault could not be reached."));
      }
    })();
  }

  /* ---------- Case created ---------- */
  function renderCaseCreated(mount, outcome, creds) {
    if (!outcome || !outcome.case_id || !creds || !creds.recovery) {
      mount.innerHTML = raw(flowShell(html`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${flowHead("Case credentials", "No sealed report to show", "Credentials are shown once, immediately after a report is sealed. Start a new report to submit one.", "alert")}
            <div class="flow-actions-center">
              <a class="btn btn-primary" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`, { actionHref: "#/", actionLabel: "Back to home" }));
      return;
    }
    const failedFiles = (creds.failedFiles || []).filter(Boolean);
    const OBSCURED = "•••• •••• •••• •••• •••• •••• ••••";
    let revealed = false;
    mount.innerHTML = raw(flowShell(html`
      <section class="flow-section">
        <div class="container flow-narrow">
          <div class="success-stack">
            ${failedFiles.length ? html`
              <div class="alert alert-warning" role="alert">
                <span class="icon">${icon("alert")}</span>
                <div class="alert-body">
                  <span class="alert-title">${failedFiles.length} attachment${failedFiles.length === 1 ? "" : "s"} did not upload</span>
                  <span>Your report itself is sealed on the vault. These files were not attached: ${failedFiles.join(", ")}. Submit a new report if you need to send them.</span>
                </div>
              </div>` : ""}
            ${flowHead("Report sealed", "Your report is sealed.", "Sealed on the vault and your receipt was signed. Your credentials are held only for this browser tab — close it and the only way back is the case code below. Write it down now.", "shield")}

            <div class="credential-card">
              <div class="credential-head">
                <span class="badge badge-warning"><span class="dot"></span> Shown once · Save now</span>
                <span class="field-hint">Keep this screen private</span>
              </div>
              <div class="credential-row">
                <div>
                  <div class="credential-label">Case ID</div>
                  <div class="credential-value">${outcome.case_id}</div>
                </div>
                <button class="btn-icon" data-copy="${outcome.case_id}" aria-label="Copy case ID">${icon("copy")}</button>
              </div>
              <div class="code-field case-code-box">
                <span class="code-field-label">Case code (7 parts)</span>
                <div class="code-field-value secret-value" id="recovery-value">${OBSCURED}</div>
                <div class="code-field-actions">
                  <button class="btn btn-secondary btn-sm" id="reveal-recovery" aria-label="Reveal case code">${icon("eye")} Reveal case code</button>
                  <button class="btn btn-secondary btn-sm" data-copy="${creds.recovery}" aria-label="Copy case code">${icon("copy")} Copy case code</button>
                </div>
              </div>
              <p class="credential-warn">${icon("alert")} If you lose this case code, the case is unreachable. No one can reset or recover it for you.</p>
            </div>

            <div class="rec-card">
              <div class="rec-actions">
                <button class="btn btn-secondary" id="save-creds">${icon("download")} Download a text copy</button>
                <button class="btn btn-ghost" id="print-creds">${icon("print")} Print</button>
              </div>
              <div class="rec-confirm">
                <label class="check">
                  <input type="checkbox" id="creds-confirm" />
                  <span class="check-text">I have saved this case code and my case ID<span class="hint">You need both to return. VeilDrop cannot recover them for you.</span></span>
                </label>
              </div>
            </div>

            <div class="success-actions">
              <a class="btn btn-primary btn-lg" id="continue-case" href="#/case" aria-disabled="true">Continue to my case</a>
            </div>
            <div class="alert alert-info">
              <span class="icon">${icon("shield")}</span>
              <div class="alert-body">
                <span class="alert-title">Need to verify your receipt?</span>
                <span>You can verify the signed receipt and envelope fingerprint from your case workspace.</span>
              </div>
            </div>
          </div>
        </div>
      </section>`, { actionHref: "#/", actionLabel: "Back to home" }));
    U.copyAttr(mount);
    const credsText = `VeilDrop — report credentials\n\nCase ID: ${outcome.case_id}\nCase code (7 parts): ${creds.recovery}\n\nStore this somewhere safe. It is the only way to return to your report.`;
    const dl = () => {
      const blob = new Blob([credsText], { type: "text/plain" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "veildrop-credentials.txt";
      a.click();
      U.toast("Credentials downloaded.", "success");
    };
    const revealBtn = mount.querySelector("#reveal-recovery");
    revealBtn.addEventListener("click", () => {
      revealed = !revealed;
      mount.querySelector("#recovery-value").textContent = revealed ? creds.recovery : OBSCURED;
      mount.querySelector("#recovery-value").classList.toggle("revealed", revealed);
      revealBtn.setAttribute("aria-label", revealed ? "Hide case code" : "Reveal case code");
      revealBtn.innerHTML = html`${icon(revealed ? "eyeOff" : "eye")}${revealed ? " Hide case code" : " Reveal case code"}`;
      if (revealed) U.toast("Make sure no one is watching your screen.", "warning");
    });
    mount.querySelector("#save-creds").addEventListener("click", dl);
    mount.querySelector("#print-creds").addEventListener("click", () => window.print());
    const confirmEl = mount.querySelector("#creds-confirm");
    const continueEl = mount.querySelector("#continue-case");
    const setReady = (ready) => {
      continueEl.setAttribute("aria-disabled", String(!ready));
      continueEl.setAttribute("tabindex", ready ? "0" : "-1");
    };
    confirmEl.addEventListener("change", () => setReady(confirmEl.checked));
    continueEl.addEventListener("click", (e) => {
      if (!confirmEl.checked) { e.preventDefault(); U.toast("Confirm you've saved your credentials first.", "warning"); }
    });
  }

  /* ---------- Access case ---------- */
  function renderAccess(mount, params) {
    const prefillId = (params && params.id) || "";
    mount.innerHTML = raw(flowShell(html`
      <section class="flow-section">
        <div class="container flow-narrow access-flow">
          ${flowHead("Case access", "Access your case", "Enter the case ID and case code from your sealed receipt. They decrypt the case on your device.")}
          <div class="card card-pad flow-card">
            <form id="access-form" novalidate>
              <div class="field">
                <label for="a-caseid">Case ID</label>
                <input class="input mono" id="a-caseid" type="text" value="${prefillId}" placeholder="VEIL-XXXXXXXXXXXX" autocomplete="off" spellcheck="false" />
              </div>
              <div class="field">
                <label for="a-secret">Case code</label>
                <div class="secret-input">
                  <input class="input mono" id="a-secret" type="password" placeholder="7-part case code" autocomplete="off" spellcheck="false" />
                  <button class="btn-icon" type="button" data-secret-toggle="a-secret" aria-label="Show case code">${icon("eye")}</button>
                </div>
                <p class="field-hint">Older cases may call this a recovery secret. It's the same thing.</p>
              </div>
              <div class="alert alert-danger alert-spaced hidden" id="access-error" role="alert">
                <span class="icon">${icon("alert")}</span>
                <div class="alert-body">
                  <span class="alert-title">Could not open this case</span>
                  <span id="access-error-text"></span>
                </div>
              </div>
              <button class="btn btn-primary btn-block" type="submit">Unlock my case</button>
            </form>
            <hr class="divider" />
            <div class="stack-xs">
              <a class="btn btn-ghost btn-block" href="#/submit">${icon("plus")} Submit a new report</a>
              <p class="field-hint text-center">Your credentials are checked against the vault — they are never sent anywhere else.</p>
            </div>
          </div>
          <div class="alert alert-info alert-top">
            <span class="icon">${icon("shield")}</span>
            <div class="alert-body">
              <span class="alert-title">Lost your recovery information?</span>
              <span>By design, VeilDrop cannot restore it for you. If you still have the case ID, contact the receiving team for help with next steps.</span>
            </div>
          </div>
        </div>
      </section>`, { actionHref: "#/", actionLabel: "Back to home" }));
    U.secretToggles(mount);
    const form = mount.querySelector("#access-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const id = form.querySelector("#a-caseid").value.trim().toUpperCase();
      const secret = form.querySelector("#a-secret").value.trim();
      let ok = true;
      let firstInvalid = null;
      form.querySelectorAll(".field.invalid").forEach((f) => f.classList.remove("invalid"));
      form.querySelectorAll("#a-caseid, #a-secret").forEach((el) => el.setAttribute("aria-invalid", "false"));
      if (!id) {
        form.querySelector("#a-caseid").closest(".field").classList.add("invalid");
        form.querySelector("#a-caseid").setAttribute("aria-invalid", "true");
        firstInvalid = form.querySelector("#a-caseid");
        ok = false;
      }
      if (!secret) {
        form.querySelector("#a-secret").closest(".field").classList.add("invalid");
        form.querySelector("#a-secret").setAttribute("aria-invalid", "true");
        firstInvalid = firstInvalid || form.querySelector("#a-secret");
        ok = false;
      }
      if (!ok) { if (firstInvalid) firstInvalid.focus(); return; }
      const btn = form.querySelector('button[type="submit"]');
      const errBox = mount.querySelector("#access-error");
      const errText = mount.querySelector("#access-error-text");
      if (errBox) errBox.classList.add("hidden");
      U.setLoading(btn, true);
      btn.textContent = "Unlocking…";

      const fail = (msg) => {
        U.setLoading(btn, false);
        btn.textContent = "Unlock my case";
        form.querySelectorAll(".field.invalid").forEach((f) => f.classList.remove("invalid"));
        form.querySelector("#a-caseid").closest(".field").classList.add("invalid");
        form.querySelector("#a-secret").closest(".field").classList.add("invalid");
        form.querySelector("#a-caseid").setAttribute("aria-invalid", "true");
        form.querySelector("#a-secret").setAttribute("aria-invalid", "true");
        if (errBox && errText) { errText.textContent = msg; errBox.classList.remove("hidden"); }
        U.toast(msg, "error");
      };

      const unlockLive = async () => {
        try {
          /* Derive the access proof locally first: the vault now refuses
             case data to callers that cannot prove they hold the case code. */
          const kek = await deriveKekFromSecret(secret);
          if (!kek) return { ok: false, reason: "wrong-secret" };
          const proof = await C.deriveReporterProof(kek);
          let data;
          try {
            data = await apiFetch("/api/v1/reporter/cases/" + encodeURIComponent(id), {
              headers: { "X-Reporter-Proof": proof },
            });
          } catch (e) {
            if (e.status === 403) return { ok: false, reason: "wrong-secret" };
            throw e;
          }
          if (!data.envelope || !data.envelope.wrapped_dek) {
            return { ok: false, reason: "no-envelope" };
          }
          const dek = await decryptCaseWithKek(data, kek);
          if (!dek.ok || !dek.dek) {
            return { ok: false, reason: "wrong-secret" };
          }
          storeCaseId(id);
          storeReporter(id, secret, proof);
          window.location.hash = "#/case";
          return { ok: true };
        } catch (e) {
          if (e.status === 410) return { ok: false, reason: "expired" };
          if (e.status === 404) return { ok: false, reason: "not-found" };
          return { ok: false, reason: "unreachable" };
        }
      };

      /* Every unlock is decided by the vault and by whether the secret actually
         unwraps the case DEK. There is no local shortcut: matching a previously
         typed secret in this tab would let anyone past the door without the
         ciphertext ever being tested. */
      (async () => {
        const result = await unlockLive();
        if (result.ok) return;
        if (result.reason === "expired") fail("This case has expired.");
        else if (result.reason === "wrong-secret") fail("That case code doesn't unlock this case.");
        else if (result.reason === "no-envelope") fail("This case has no reporter envelope.");
        else if (result.reason === "not-found") fail("No case matches that ID on the vault.");
        else if (result.reason === "unreachable") fail("The vault is unreachable, so your credentials could not be checked. Try again in a moment.");
        else fail("We couldn't unlock that case.");
      })();
    });

    // Drop the error state as soon as the reporter starts correcting it.
    mount.querySelectorAll("#a-caseid, #a-secret").forEach((el) => {
      el.addEventListener("input", () => {
        el.closest(".field").classList.remove("invalid");
        el.setAttribute("aria-invalid", "false");
      });
    });
  }

  /* ---------- Reporter case workspace (live vault data) ---------- */
  function renderReporterCase(mount, params) {
    const reporter = loadReporter();
    const caseId = loadCaseId();
    const tabs = ["Conversation", "Evidence", "Timeline", "Details"];

    /* No case is open in this tab. Guessing at one would show somebody else's
       case ID in the header, so send the reporter back to the door instead. */
    if (!caseId || !reporter || !reporter.recovery) {
      try { if (caseId) sessionStorage.removeItem("veildrop-case-id"); } catch (_) {}
      mount.innerHTML = raw(flowShell(html`
        <section class="flow-section">
          <div class="container flow-narrow">
            ${flowHead("Case workspace", "Case locked", "Your case code is held only in the page where you unlocked the case. Reloading or opening a new tab clears it. Enter your case ID and case code to open your case again.", "lock")}
            <div class="flow-actions-center">
              <a class="btn btn-primary btn-lg" href="#/access">Access my case</a>
              <a class="btn btn-secondary btn-lg" href="#/submit">Submit a report</a>
            </div>
          </div>
        </section>`, { actionHref: "#/", actionLabel: "Back to home" }));
      return;
    }

    mount.innerHTML = raw(flowShell(html`
      <div class="container workspace-wrap">
        <header class="case-top">
          <div class="case-top-copy">
            <div class="case-meta">
              <span class="badge badge-outline mono" id="case-id">${caseId}</span>
              <span class="badge badge-success" id="case-status"><span class="dot"></span> Loading</span>
            </div>
            <h1 id="case-title">Loading case…</h1>
            <p class="case-sub" id="case-sub"></p>
          </div>
          <aside class="card card-pad case-side" aria-label="Case facts">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Case created</span><span class="kv-value" id="case-created">—</span></div>
              <div class="kv-row"><span class="kv-label">Retention</span><span class="kv-value" id="case-retention">—</span></div>
              <div class="kv-row"><span class="kv-label">Your role</span><span class="kv-value" id="case-role">Reporter</span></div>
            </div>
            <a class="btn btn-secondary btn-block" href="#/access" id="leave-case">${icon("lock")} Leave case securely</a>
          </aside>
        </header>

        <div id="case-demo-banner"></div>

        <div class="tabs" role="tablist" aria-label="Case sections">
          ${tabs.map((t, i) => html`<button class="tab" role="tab" id="tab-${i}" aria-selected="${i === 0 ? "true" : "false"}" aria-controls="case-tab" tabindex="${i === 0 ? 0 : -1}" data-tab="${i}">${t}</button>`)}
        </div>
        <div class="tab-panel" id="case-tab" role="tabpanel" aria-labelledby="tab-0"></div>
      </div>`, { actionHref: "#/access", actionLabel: "Switch case" }));

    const panel = mount.querySelector("#case-tab");
    let data = null;

    const paintHead = () => {
      const d = data;
      mount.querySelector("#case-id").textContent = d.case_id;
      const status = mount.querySelector("#case-status");
      status.className = "badge " + statusBadgeClass(d.status);
      status.innerHTML = html`<span class="dot"></span> ${statusLabel(d.status)}`;
      /* The title and summary come from decrypting the vault's own copy of the
         report — they are never kept in the browser, so there is no local
         fallback to fall back to. */
      mount.querySelector("#case-title").textContent = (data._report && data._report.title)
        ? data._report.title
        : "Confidential report";
      mount.querySelector("#case-sub").textContent = (data._report && data._report.summary)
        ? data._report.summary
        : "Report contents are sealed under your case envelope. The vault stores only ciphertext — it becomes readable here once your case code unwraps it.";
      mount.querySelector("#case-created").textContent = U.formatDate(d.created_at);
      mount.querySelector("#case-retention").textContent = d.expires_at ? retentionLabel(d.created_at, d.expires_at) : "—";
      const banner = mount.querySelector("#case-demo-banner");
      if (!data._decrypted) {
        banner.innerHTML = html`
          <div class="alert alert-warning" role="alert">
            <span class="icon">${icon("alert")}</span>
            <div class="alert-body">
              <span class="alert-title">This case could not be decrypted</span>
              <span>Your case code didn't unwrap this case's key, so message and report contents stay sealed. Re-enter your credentials to try again.</span>
            </div>
          </div>`;
      } else if (!d.envelope) {
        banner.innerHTML = html`
          <div class="alert alert-info">
            <span class="icon">${icon("lock")}</span>
            <div class="alert-body">
              <span class="alert-title">Sealed case · live vault</span>
              <span>This case is stored as ciphertext. Message contents are only readable with your case code on your device.</span>
            </div>
          </div>`;
      } else {
        banner.innerHTML = "";
      }
    };

    const paintTab = (idx) => {
      if (idx === 0) paintConversation(panel, data, caseId);
      else if (idx === 1) paintEvidence(panel, data, caseId);
      else if (idx === 2) paintTimeline(panel, data);
      else paintReporterDetails(panel, data);
    };

    const load = async () => {
      panel.innerHTML = html`<div class="card card-pad">${raw(U.skeleton(5))}</div>`;
      try {
        data = await apiFetch("/api/v1/reporter/cases/" + encodeURIComponent(caseId));
      } catch (e) {
        if (!mount.isConnected) return;
        if (e.status === 404 || e.status === 410) {
          panel.innerHTML = html`
            <section class="empty" role="alert">
              <div class="empty-icon">${icon("alert")}</div>
              <h2>${e.status === 410 ? "This case has expired" : "Case not found"}</h2>
              <p>${e.status === 410 ? "Retention has ended. This case has expired and can no longer be opened." : "No case matches that ID on the vault."}</p>
              <a class="btn btn-primary" href="#/access">Try another case</a>
            </section>`;
          return;
        }
        /* Anything else means we simply don't know the state of this case.
           Showing sample messages here would be indistinguishable from real
           correspondence, so show the failure and offer a retry. */
        panel.innerHTML = html`
          <section class="empty" role="alert">
            <div class="empty-icon">${icon("alert")}</div>
            <h2>Couldn't load your case</h2>
            <p>${U.errText(e, "The vault didn't respond.")} Nothing about your case has changed — this is a problem reaching the vault, not with your report.</p>
            <button class="btn btn-primary" id="case-retry">Try again</button>
          </section>`;
        panel.querySelector("#case-retry").addEventListener("click", load);
        return;
      }
      if (!mount.isConnected || !mount.querySelector("#case-id")) return;
      const secret = (reporter && reporter.recovery) || "";
      const dec = await decryptCase(data, secret);
      if (reporter && dec.proof) reporter.proof = dec.proof;
      data._dek = dec.ok ? dec.dek : null;
      data._decrypted = dec.ok;
      data._report = dec.report;
      if (dec.ok) data.messages = dec.messages;
      paintHead();
      paintTab(0);
    };

    const selectTab = (tab, focus = false) => {
      if (!data) return;
      const idx = Number(tab.dataset.tab);
      mount.querySelectorAll(".tab").forEach((x, i) => {
        x.setAttribute("aria-selected", String(i === idx));
        x.setAttribute("tabindex", i === idx ? "0" : "-1");
      });
      // Keep the panel's accessible name pointing at the tab that's actually open.
      panel.setAttribute("aria-labelledby", "tab-" + idx);
      paintTab(idx);
      if (focus) tab.focus();
    };

    mount.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => selectTab(tab)));
    mount.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("keydown", (e) => {
      const tabs = [...mount.querySelectorAll(".tab")];
      const idx = tabs.indexOf(tab);
      if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); selectTab(tabs[(idx + 1) % tabs.length], true); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); selectTab(tabs[(idx - 1 + tabs.length) % tabs.length], true); }
    }));

    /* "Leave case securely" has to actually drop the credentials, otherwise the
       next person to open this tab is one click from the case. Ask first. */
    mount.querySelector("#leave-case").addEventListener("click", (e) => {
      e.preventDefault();
      const dlg = U.openDialog(raw(html`
        <div class="dialog-header">
          <h2>Leave this case?</h2>
          <button class="btn-icon sm" data-dlg-close aria-label="Close">${icon("x")}</button>
        </div>
        <div class="dialog-body">
          <p>Your case ID and case code will be removed from this browser. You need both to return. VeilDrop cannot recover them for you.</p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-secondary" data-dlg-close>Stay</button>
          <button class="btn btn-danger" id="confirm-leave-case">${icon("lock")} Leave case</button>
        </div>`));
      dlg.overlay.querySelector("#confirm-leave-case").addEventListener("click", () => {
        clearReporter();
        dlg.close();
        U.toast("Case closed. Your credentials were cleared from this browser.", "success");
        window.location.hash = "#/access";
      });
    });

    load();
  }

  function sealedBadge(m) {
    if (!m.burn_after_read) return "";
    if (m.consumed_at) return html`<span class="badge badge-danger"><span class="dot"></span> Consumed</span>`;
    return html`<span class="badge badge-warning"><span class="dot"></span> Burn-on-read</span>`;
  }

  function formatReportBody(text) {
    try {
      const obj = JSON.parse(text);
      if (obj && typeof obj === "object" && (obj.category || obj.title)) {
        const fields = [];
        if (obj.category) fields.push(html`<div class="report-field"><span class="report-label">Category</span><span>${obj.category}</span></div>`);
        if (obj.title) fields.push(html`<div class="report-field"><span class="report-label">Title</span><span>${obj.title}</span></div>`);
        if (obj.summary) fields.push(html`<div class="report-field"><span class="report-label">Summary</span><span>${obj.summary}</span></div>`);
        if (obj.details) fields.push(html`<div class="report-field"><span class="report-label">Details</span><span>${obj.details}</span></div>`);
        if (fields.length) return html`<div class="report-body">${fields}</div>`;
      }
    } catch (_) {}
    return html`${text}`;
  }

  function sealedMsgCard(m) {
    if (m._plaintext && !(m.burn_after_read && m.sender_type === "investigator" && !m.consumed_at)) {
      return html`
        <div class="msg ${m.sender_type === "investigator" ? "investigator" : "reporter"}">
          <div class="msg-meta">
            <span class="msg-name">${m.sender_type === "investigator" ? "Investigator" : "You (reporter)"}</span>
            <span>·</span>
            <span>${U.timeAgo(m.created_at)}</span>
            ${m.burn_after_read ? html`<span class="badge badge-danger"><span class="dot"></span> Burn-on-read</span>` : ""}
          </div>
          <div class="msg-bubble">${formatReportBody(m._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally · AES-256-GCM v1</span></div>
        </div>`;
    }
    if (m.burn_after_read && m.sender_type === "investigator" && !m.consumed_at) {
      return html`
        <div class="burn-card sealed-card" data-burn="${m.message_id}">
          <span class="file-icon icon-warning">${icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${U.timeAgo(m.created_at)} · Sealed under your case envelope</div>
            <div class="file-info">A one-time message is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${m.message_id}">Reveal message</button>
        </div>`;
    }
    if (m.burn_after_read && m.consumed_at) {
      return html`
        <div class="sealed-card dim">
          <span class="file-icon">${icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>Investigator</strong>
              <span class="badge badge-danger"><span class="dot"></span> Consumed</span>
            </div>
            <div class="file-info mt-1">${U.timeAgo(m.created_at)}</div>
            <div class="file-info">This one-time message was opened and is no longer readable.</div>
          </div>
        </div>`;
    }
    return html`
      <div class="sealed-card">
        <span class="file-icon">${icon("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${m.sender_type === "investigator" ? "Investigator" : "You (reporter)"}</strong>
            <span class="badge badge-outline">v${m.crypto_version}</span>
            ${sealedBadge(m)}
          </div>
          <div class="file-info mt-1">${U.timeAgo(m.created_at)}</div>
          <div class="file-info mono">${m.sender_type === "investigator" ? "Investigator" : "Reporter"} ciphertext · ${m.ciphertext.length / 2} bytes</div>
        </div>
      </div>`;
  }

  function paintConversation(panel, data, caseId) {
    const msgs = data.messages || [];
    const locked = !data._dek;
    panel.innerHTML = html`
      <div class="conversation-layout">
        <div class="alert alert-info">
          <span class="icon">${icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">End-to-end encrypted conversation</span>
            <span>The vault stores only ciphertext. ${msgs.length ? "Messages below show their sealed state on the server." : "Send a message below — it will be sealed before it reaches the vault."}</span>
          </div>
        </div>
        <div class="thread" id="sealed-thread">
          ${msgs.map(sealedMsgCard)}
          ${msgs.length ? "" : html`
            <section class="empty">
              <div class="empty-icon">${icon("file")}</div>
              <h2>No messages yet</h2>
              <p>Your report is the first message. Send a note below when you're ready.</p>
            </section>`}
        </div>
        <div class="composer">
          <textarea id="composer-input" placeholder="${locked ? "Unlock this case to write a message" : "Write a message… (sealed on your device before sending)"}" aria-label="New message" ${locked ? raw("disabled") : ""}></textarea>
          <div class="composer-toolbar">
            <div class="composer-note">
              ${icon("lock")} <span>${locked ? "Case locked — messages can only be sealed with your case code" : "Sealed locally · Burn-on-read available"}</span>
            </div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="composer-burn" title="Send as burn-on-read" ${locked ? raw("disabled") : ""}>${icon("flame")} Burn</button>
              <button class="btn btn-primary" id="composer-send" ${locked ? raw("disabled") : ""}>Send</button>
            </div>
          </div>
        </div>
      </div>`;

    panel.querySelectorAll("[data-reveal]").forEach((btn) => btn.addEventListener("click", () => {
      const id = btn.dataset.reveal;
      const msg = msgs.find((m) => m.message_id === id);
      if (!msg) return;
      const doReveal = async () => {
        if (!data._dek) {
          U.toast("This case isn't unlocked on this device, so the message can't be decrypted.", "error");
          return;
        }
        const label = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Revealing…";
        /* Spend the one-time read on the vault FIRST. If that call fails the
           message is still waiting on the server, so the card has to stay
           sealed — marking it consumed here would lose the message for good. */
        try {
          await apiFetch(`/api/v1/reporter/cases/${encodeURIComponent(caseId)}/messages/${encodeURIComponent(id)}/consume`, { method: "POST" });
        } catch (e) {
          btn.disabled = false;
          btn.textContent = label;
          U.toast("Couldn't reveal: " + U.errText(e, "the vault didn't respond") + ". The message is still sealed.", "error");
          return;
        }
        let plaintext = null;
        try {
          const parsed = msg.aad ? C.parseObjectAad(C.hexToBytes(msg.aad)) : null;
          if (parsed) {
            const pt = await C.decryptObject(data._dek, parsed.purpose, parsed.objectId, C.hexToBytes(msg.ciphertext), C.hexToBytes(msg.nonce), C.hexToBytes(msg.tag), parsed.version);
            plaintext = C.toUtf8(pt);
          }
        } catch (_) { plaintext = null; }
        msg.consumed_at = new Date().toISOString();
        msg._plaintext = plaintext;
        const card = btn.closest("[data-burn]");
        /* The read is already spent server-side, so say so plainly rather than
           substituting placeholder text that looks like the real message. */
        const bubble = plaintext === null
          ? html`<div class="msg-bubble"><em>This message was consumed on the vault, but it could not be decrypted here — its envelope doesn't match your case key. The contents are unrecoverable.</em></div>`
          : html`<div class="msg-bubble">${formatReportBody(plaintext)}</div>`;
        card.outerHTML = html`
          <div class="msg investigator">
            <div class="msg-meta"><span class="msg-name">Investigator</span><span>·</span><span>just now</span><span class="badge badge-danger"><span class="dot"></span> Consumed</span></div>
            ${bubble}
            <div class="file-info info-tight"><span class="mono">burn-on-read · revealed once</span></div>
          </div>`;
        U.toast(plaintext === null ? "Message consumed, but it could not be decrypted." : "Message revealed. It is now unreadable to everyone.", "warning");
      };
      doReveal();
    }));

    const send = (burn) => {
      const text = panel.querySelector("#composer-input").value.trim();
      if (!text) { U.toast("Write a message first.", "error"); return; }
      const proceed = () => finishSend(burn);
      if (burn) {
        const { overlay, close } = U.openDialog(raw(html`
          <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${icon("x")}</button></div>
          <div class="dialog-body">
            <p>This message becomes unreadable immediately after the receiving team opens it once. It cannot be retrieved afterwards.</p>
          </div>
          <div class="dialog-footer">
            <button class="btn btn-ghost" data-dlg-close>Cancel</button>
            <button class="btn btn-danger" data-confirm-burn>${icon("flame")} Confirm burn-on-read</button>
          </div>`));
        overlay.querySelector("[data-confirm-burn]").addEventListener("click", () => { close(); proceed(); });
        overlay.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", () => close()));
      } else {
        proceed();
      }
    };

    const finishSend = async (burn) => {
      const text = panel.querySelector("#composer-input").value.trim();
      const sendBtn = panel.querySelector("#composer-send");
      U.setLoading(sendBtn, true);
      try {
        /* Without the case DEK there is nothing to seal the message with.
           Sending random bytes would put an undecryptable message in the
           investigator's thread that looks exactly like a real one. */
        if (!data._dek) throw new Error("this case isn't unlocked on this device");
        const objectId = "msg-" + C.uuid();
        const enc = await C.encryptObject(data._dek, "message", objectId, C.toBytes(text));
        const ciphertext = C.bytesToHex(enc.ciphertext);
        const nonce = C.bytesToHex(enc.nonce);
        const tag = C.bytesToHex(enc.tag);
        const aad = C.bytesToHex(C.objectAad("message", objectId));
        const fd = new FormData();
        fd.append("envelope", JSON.stringify({
          version: 1,
          suite_id: "veildrop-message-aes256gcm-v1",
          nonce,
          tag,
          aad,
          ciphertext,
          crypto_version: 1,
        }));
        fd.append("burn_after_read", burn ? "true" : "false");
        const res = await apiFetch("/api/v1/reporter/cases/" + encodeURIComponent(caseId) + "/messages", { method: "POST", body: fd });
        const now = new Date().toISOString();
        const msg = { message_id: res.message_id, sender_type: "reporter", ciphertext, nonce, tag, aad, crypto_version: 1, burn_after_read: burn, consumed_at: null, created_at: now };
        msg._parsed = C.parseObjectAad(C.hexToBytes(aad));
        msg._plaintext = text;
        // A case with no prior messages arrives without the array at all.
        if (!Array.isArray(data.messages)) data.messages = [];
        data.messages.push(msg);
        msgs.push(msg);
        const thread = panel.querySelector("#sealed-thread");
        if (thread) {
          const empty = thread.querySelector(".empty");
          if (empty) empty.remove();
          thread.insertAdjacentHTML("beforeend", html`${sealedMsgCard(msg)}`);
        }
        panel.querySelector("#composer-input").value = "";
        if (burn) {
          U.openDialog(raw(html`
            <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${icon("x")}</button></div>
            <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
            <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`));
        }
        U.toast(burn ? "Sent as burn-on-read." : "Message sent.", "success");
      } catch (e) {
        U.toast("Couldn't send: " + U.errText(e, "the vault didn't respond") + ".", "error");
      } finally {
        U.setLoading(sendBtn, false);
      }
    };

    if (!locked) {
      panel.querySelector("#composer-send").addEventListener("click", () => send(false));
      panel.querySelector("#composer-burn").addEventListener("click", () => send(true));
      panel.querySelector("#composer-input").addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(false); }
      });
    }
  }

  function paintEvidence(panel, data, caseId) {
    const items = data.evidence || [];
    const canDecrypt = Boolean(data._dek);
    panel.innerHTML = html`
      <div class="evidence-grid">
        <section class="card" aria-labelledby="evidence-list-title">
          <div class="card-header"><h2 id="evidence-list-title">Sealed evidence (${items.length})</h2></div>
          <div class="card-body">
            ${items.length ? html`
              <div class="file-list">
                ${items.map((e) => html`
                  <div class="file-row">
                    <span class="file-icon">${icon("file")}</span>
                    <div class="file-meta">
                      <div class="file-name">${contentTypeLabel(e.content_type)} · ${String(e.evidence_id || "").slice(0, 8)}</div>
                      <div class="file-info">
                        <span>${fmtSize(e.original_size)} original</span>
                        <span>${fmtSize(e.encrypted_size)} sealed</span>
                        <span>${U.formatDate(e.created_at)}</span>
                      </div>
                      <div class="file-info mono">object: ${e.object_key}</div>
                    </div>
                    <div class="file-actions">
                      <button class="btn btn-ghost btn-sm" data-download="${e.evidence_id}" ${canDecrypt ? "" : raw("disabled title='Unlock the case with your case code to download'")}>
                        ${icon("download")} Download
                      </button>
                    </div>
                  </div>`)}
              </div>` : html`
              <section class="empty">
                <div class="empty-icon">${icon("file")}</div>
                <h2>No evidence yet</h2>
                <p>Files you upload are sealed under this case envelope.</p>
              </section>`}
            ${!canDecrypt && items.length ? html`
              <p class="muted mt-3">
                ${icon("lock")} Decryption happens on this device. Enter your case code to enable downloads.
              </p>` : ""}
          </div>
        </section>
        <section class="card" aria-labelledby="evidence-notes-title">
          <div class="card-header"><h2 id="evidence-notes-title">Evidence notes</h2></div>
          <div class="card-body">
            <p class="muted">Evidence is content-addressed and stored as ciphertext. The vault keeps the sealed bytes, sizes, and content type — never the plaintext. Downloads decrypt in your browser before saving.</p>
          </div>
        </section>
      </div>`;

    panel.querySelectorAll("[data-download]").forEach((btn) => {
      btn.addEventListener("click", () => downloadEvidence(btn, data, caseId));
    });
  }

  async function downloadEvidence(btn, data, caseId) {
    const evidenceId = btn.dataset.download;
    if (!data._dek) return;
    btn.disabled = true;
    btn.classList.add("loading");
    try {
      const res = await apiFetch(`/api/v1/reporter/cases/${encodeURIComponent(caseId)}/evidence/${encodeURIComponent(evidenceId)}`);
      let meta = res.crypto_metadata;
      if (typeof meta === "string") { try { meta = JSON.parse(meta); } catch (_) { meta = {}; } }
      meta = meta || {};
      const objectId = meta.file_id || meta.object_key || "";
      if (!objectId) throw new Error("Evidence object id missing from metadata");
      const bytes = await C.decryptFileAny(data._dek, objectId, C.hexToBytes(res.encrypted_data));
      let ext = extFor(res.content_type);
      if (ext === ".bin") ext = sniffExt(bytes);
      const name = "veildrop-evidence-" + evidenceId.slice(0, 8) + ext;
      saveBytes(bytes, name, res.content_type || "application/octet-stream");
      btn.textContent = "Downloaded";
      btn.classList.remove("loading");
      btn.classList.add("btn-success");
      U.toast("Evidence decrypted and downloaded");
    } catch (err) {
      // A failed download is retryable — leave the button usable.
      btn.classList.remove("loading");
      btn.disabled = false;
      btn.textContent = "Retry download";
      btn.classList.add("btn-danger");
      U.toast(U.errText(err, "Couldn't download this file. Try again."), "error");
    }
  }

  function extFor(contentType) {
    if (!contentType) return ".bin";
    const map = {
      "application/pdf": ".pdf",
      "application/zip": ".zip",
      "application/json": ".json",
      "text/plain": ".txt",
      "text/csv": ".csv",
      "image/png": ".png",
      "image/jpeg": ".jpg",
      "image/gif": ".gif",
      "image/webp": ".webp",
    };
    if (map[contentType]) return map[contentType];
    const slash = contentType.split("/");
    if (slash.length === 2 && slash[0] === "image") return "." + slash[1];
    return ".bin";
  }

  function sniffExt(bytes) {
    const b = bytes || [];
    if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return ".pdf";
    if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ".jpg";
    if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return ".png";
    if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return ".gif";
    if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return ".webp";
    if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x41 && b[10] === 0x56 && b[11] === 0x45) return ".wav";
    if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x41 && b[9] === 0x56 && b[10] === 0x49 && b[11] === 0x20) return ".avi";
    if (b.length >= 8 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return ".mp4";
    if (b.length >= 10 && b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33 && (b[3] === 2 || b[3] === 3 || b[3] === 4)) return ".mp3";
    if (b.length >= 4 && b[0] === 0x66 && b[1] === 0x4c && b[2] === 0x61 && b[3] === 0x43) return ".flac";
    if (b.length >= 27 && b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53 && b[4] === 0) return ".ogg";
    if (b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return ".webm";
    if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05 || b[2] === 0x07) && (b[3] === 0x04 || b[3] === 0x06 || b[3] === 0x08)) {
      const text = new TextDecoder("utf-8", { fatal: false }).decode(b.subarray(0, Math.min(b.length, 65536)));
      if (text.includes("word/")) return ".docx";
      if (text.includes("xl/")) return ".xlsx";
      if (text.includes("ppt/")) return ".pptx";
      return ".zip";
    }
    if (b.length >= 4 && b[0] === 0x52 && b[1] === 0x61 && b[2] === 0x72 && b[3] === 0x21) return ".rar";
    if (b.length >= 6 && b[0] === 0x37 && b[1] === 0x7a && b[2] === 0xbc && b[3] === 0xaf && b[4] === 0x27 && b[5] === 0x1c) return ".7z";
    if (b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b) return ".gz";
    if (b.length >= 14 && b[0] === 0x42 && b[1] === 0x4d && b[6] === 0 && b[7] === 0 && b[8] === 0 && b[9] === 0) return ".bmp";
    if (b.length >= 4 && ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0x00) || (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0x00 && b[3] === 0x2a))) return ".tif";
    const sample = b.subarray(0, Math.min(b.length, 4096));
    let textOk = sample.length > 0;
    for (let i = 0; i < sample.length; i++) {
      const c = sample[i];
      if (c === 0 || c < 9 || (c > 13 && c < 32)) { textOk = false; break; }
    }
    if (textOk) {
      try { new TextDecoder("utf-8", { fatal: true }).decode(sample); return ".txt"; } catch (_) {}
    }
    return ".bin";
  }

  function saveBytes(bytes, filename, contentType) {
    const blob = new Blob([bytes], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function paintTimeline(panel, data) {
    const events = [];
    events.push({ at: data.created_at, title: "Report submitted", detail: "Case sealed under the recipient envelope." });
    (data.messages || []).forEach((m) => events.push({
      at: m.created_at,
      title: m.burn_after_read ? "Burn-on-read message sent" : "Message sent",
      detail: `${m.sender_type === "investigator" ? "Investigator" : "Reporter"} · crypto v${m.crypto_version}`,
    }));
    (data.evidence || []).forEach((e) => events.push({
      at: e.created_at,
      title: "Evidence sealed",
      detail: `${contentTypeLabel(e.content_type)} · ${fmtSize(e.original_size)}`,
    }));
    if (data.expires_at) events.push({ at: data.expires_at, title: "Retention ends", detail: "Case expires and stops being served. Encrypted data stays in storage." });
    events.sort((a, b) => new Date(a.at) - new Date(b.at));

    panel.innerHTML = html`
      <section class="card card-pad" aria-labelledby="timeline-title">
        <h2 class="mb-6 case-panel-title" id="timeline-title">Case timeline</h2>
        ${events.length ? html`
          <div class="timeline">
            ${events.slice().reverse().map((t, i) => html`
              <div class="timeline-item ${i === 0 ? "current" : ""}">
                <div class="timeline-title">${t.title}</div>
                <div class="timeline-time">${t.detail}</div>
                <div class="timeline-time">${U.formatDateTime(t.at)}</div>
              </div>`)}
          </div>` : html`
          <section class="empty"><div class="empty-icon">${icon("clock")}</div><h2>No events yet</h2></section>`}
      </section>`;
  }

  /* Verify the receipt the server returned, on this device, against the
     receipt keys pinned in trust-anchor.js. Returns one of:
       "verified"   both halves of the hybrid signature check out
       "failed"     a signature is present but does not verify
       "unavailable" no pinned key, or no receipt to check
     A receipt that fails is never shown as verified. */
  function verifyReceipt(rc, caseId) {
    if (!rc || !PQ) return "unavailable";
    const anchor = window.VeilTrustAnchor || {};
    const edHex = anchor.receiptEd25519PublicKeyHex || "";
    const pqHex = anchor.receiptMldsa65PublicKeyHex || "";
    if (!edHex) return "unavailable";
    try {
      const sigBytes = C.hexToBytes(rc.signature || "");
      const edPk = C.hexToBytes(edHex);
      const pqPk = pqHex ? C.hexToBytes(pqHex) : null;
      const cid = rc.case_id || caseId || "";
      const hash = rc.ciphertext_hash || "";
      const cv = rc.crypto_version || 1;
      const ts = rc.timestamp || rc.created_at || "";
      if (!sigBytes.length || !hash || !ts) return "failed";
      /* Hybrid signature (MAGIC||Ed25519||ML-DSA-65): both halves must verify. */
      if (sigBytes.length === PQ.RECEIPT_HYBRID_SIG_SIZE) {
        if (!pqPk) return "unavailable";
        return PQ.verifyHybridReceipt(cid, hash, cv, ts, sigBytes, edPk, pqPk) ? "verified" : "failed";
      }
      /* Legacy pre-upgrade receipt: Ed25519 only. */
      return PQ.verifyEd25519Receipt(cid, hash, cv, ts, sigBytes, edPk) ? "verified" : "failed";
    } catch (_) {
      return "failed";
    }
  }

  function paintReporterDetails(panel, data) {
    const en = data.envelope;
    const rc = data.receipt;
    const receiptState = verifyReceipt(rc, data.case_id);
    const receiptBadge = receiptState === "verified"
      ? html`<span class="sec-badge verified">${icon("check")} Verified</span>`
      : receiptState === "failed"
        ? html`<span class="badge badge-danger">${icon("alert")} Signature check failed</span>`
        : html`<span class="badge badge-outline">Unverified</span>`;
    panel.innerHTML = html`
      <div class="grid g2">
        <section class="card" aria-labelledby="env-status-title">
          <div class="card-header">
            <h2 id="env-status-title">Envelope status</h2>
            ${en ? html`<span class="sec-badge verified">${icon("shield")} Active</span>` : ""}
          </div>
          <div class="card-body">
            ${en ? html`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Encryption scheme</span><span class="kv-value mono">${en.algorithm}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value">v${en.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value">v${data.crypto_version}</span></div>
                <div class="kv-row"><span class="kv-label">Vault record</span><span class="kv-value mono">reporter-${data.case_id}</span></div>
              </div>
              <p class="field-hint mt-4">Your report is stored as ciphertext. Only you can read it, with your case code.</p>` : html`
              <section class="empty">
                <div class="empty-icon">${icon("key")}</div>
                <h2>Envelope unavailable</h2>
                <p>No envelope record was returned for this case.</p>
              </section>`}
          </div>
        </section>
        <section class="card" aria-labelledby="retention-title">
          <div class="card-header"><h2 id="retention-title">Retention</h2></div>
          <div class="card-body">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${U.formatDateTime(data.created_at)}</span></div>
              <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${data.expires_at ? U.formatDateTime(data.expires_at) : "—"}</span></div>
              <div class="kv-row"><span class="kv-label">Days remaining</span><span class="kv-value">${data.expires_at ? daysRemaining(data.expires_at) + " days" : "—"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(data.messages || []).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(data.evidence || []).length}</span></div>
            </div>
          </div>
        </section>
        <section class="card" aria-labelledby="receipt-title">
          <div class="card-header">
            <h2 id="receipt-title">Receipt</h2>
            ${rc ? receiptBadge : html`<span class="badge badge-outline">Preview</span>`}
          </div>
          <div class="card-body">
            ${rc ? html`
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Ciphertext hash</span><span class="kv-value mono" data-copy="${rc.ciphertext_hash}" title="Copy">${String(rc.ciphertext_hash || "").slice(0, 30)}… <button class="btn-icon sm" aria-label="Copy ciphertext hash">${icon("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signature</span><span class="kv-value mono" data-copy="${rc.signature}" title="Copy">${String(rc.signature || "").slice(0, 30)}… <button class="btn-icon sm" aria-label="Copy signature">${icon("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Verification key</span><span class="kv-value mono" data-copy="${rc.verification_key}" title="Copy">${String(rc.verification_key || "").slice(0, 30)}… <button class="btn-icon sm" aria-label="Copy verification key">${icon("copy")}</button></span></div>
                <div class="kv-row"><span class="kv-label">Signed</span><span class="kv-value">${U.formatDateTime(rc.created_at)}</span></div>
              </div>
              ${receiptState === "verified"
                ? html`<p class="field-hint mt-4">Hybrid (Ed25519 + ML-DSA-65) signature checked on this device against the pinned receipt keys. The vault holds exactly this ciphertext.</p>`
                : receiptState === "failed"
                  ? html`<p class="field-hint mt-4"><strong>This receipt's signature did not verify.</strong> The vault may have altered the record, or the receipt keys changed since it was signed. Treat this case as untrusted.</p>`
                  : html`<p class="field-hint mt-4">This receipt could not be checked on this device (no pinned receipt key). Do not treat it as proof.</p>`}` : html`
              <p class="field-hint">This preview case has no signed receipt on the vault. Live cases include one you can verify anytime.</p>`}
          </div>
        </section>
      </div>`;
    U.copyAttr(panel);
  }

  return { renderSubmit: submitShell, renderCaseCreated, renderAccess, renderReporterCase };
})();
