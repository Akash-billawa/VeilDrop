/* VeilDrop investigator screens — login, app shell, dashboards, case workspace, security, audit, settings.
   Wired to the live vault API. Passkey sign-in uses WebAuthn; password
   sign-in stays as the recovery path. Features the backend does not
   implement yet (in-browser HPKE envelope decryption, severity
   thresholds) are shown as honest "not available in this console" states. */
window.VeilInvestigator = (() => {
  const U = window.VeilUI;
  const C = window.VeilCrypto;
  const { html, raw } = window.VeilHTML;

  /* ---------- Live vault API + session state ---------- */
  const API = "";
  const SKEY = "veildrop-investigator";

  let session = null;

  /* The session token lives only in an HttpOnly cookie, never in JS or
     sessionStorage. Storage holds display metadata after sign-in only. */
  function storeSession(s) {
    const meta = { expires_at: s.expires_at, investigator_id: s.investigator_id, role: s.role, username: s.username, is_demo: !!s.is_demo };
    try { sessionStorage.setItem(SKEY, JSON.stringify(meta)); } catch (_) {}
  }
  function loadSession() { try { return JSON.parse(sessionStorage.getItem(SKEY) || "null"); } catch (_) { return null; } }

  async function apiFetch(path, opts = {}) {
    const headers = Object.assign({}, opts.headers || {});
    const res = await fetch(API + path, Object.assign({}, opts, { headers, credentials: "same-origin" }));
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

  function signOut() {
    session = null;
    try { sessionStorage.removeItem(SKEY); } catch (_) {}
    window.location.hash = "#/investigator/login";
  }

  /* ---------- Passkeys (WebAuthn) ----------
     The server sends the options; the browser talks to the authenticator;
     the signed response goes back for verification. Password sign-in
     stays available as recovery. */
  function b64urlToBytes(str) {
    const s = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
    const padded = s + "=".repeat((4 - (s.length % 4)) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function bytesToB64url(buf) {
    const bytes = new Uint8Array(buf);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function passkeySupported() {
    return typeof window.PublicKeyCredential !== "undefined" && !!navigator.credentials;
  }

  function decodeOptions(opts, isRegister) {
    const pub = Object.assign({}, opts, { challenge: b64urlToBytes(opts.challenge) });
    if (isRegister) {
      if (opts.user) pub.user = Object.assign({}, opts.user, { id: b64urlToBytes(opts.user.id) });
      pub.excludeCredentials = (opts.excludeCredentials || []).map((c) => Object.assign({}, c, { id: b64urlToBytes(c.id) }));
    } else {
      pub.allowCredentials = (opts.allowCredentials || []).map((c) => Object.assign({}, c, { id: b64urlToBytes(c.id) }));
    }
    return pub;
  }

  function credentialToJSON(cred) {
    if (cred && typeof cred.toJSON === "function") {
      try { return cred.toJSON(); } catch (_) { /* fall through to manual shape */ }
    }
    let transports = null;
    try { transports = cred.getTransports ? cred.getTransports() : null; } catch (_) {}
    const response = { clientDataJSON: bytesToB64url(cred.response.clientDataJSON) };
    if (cred.response.attestationObject) response.attestationObject = bytesToB64url(cred.response.attestationObject);
    if (cred.response.authenticatorData) response.authenticatorData = bytesToB64url(cred.response.authenticatorData);
    if (cred.response.signature) response.signature = bytesToB64url(cred.response.signature);
    response.userHandle = cred.response.userHandle ? bytesToB64url(cred.response.userHandle) : null;
    return {
      id: cred.id || bytesToB64url(cred.rawId),
      rawId: bytesToB64url(cred.rawId),
      type: cred.type,
      transports,
      response,
    };
  }

  function finishLogin(res) {
    session = {
      expires_at: res.expires_at,
      investigator_id: res.investigator_id,
      role: res.role,
      username: res.username,
      is_demo: !!res.is_demo,
    };
    storeSession(session);
    window.location.hash = "#/investigator/overview";
  }

  async function passkeySignIn(btn) {
    if (!passkeySupported()) { U.toast("This browser does not support passkeys. Use password sign-in.", "error"); return; }
    U.setLoading(btn, true);
    try {
      const opts = await apiFetch("/api/v1/investigator/auth/passkey/login/options", { method: "POST" });
      const cred = await navigator.credentials.get({ publicKey: decodeOptions(opts, false) });
      if (!cred) throw new Error("Passkey sign-in was cancelled.");
      const res = await apiFetch("/api/v1/investigator/auth/passkey/login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: credentialToJSON(cred) }),
      });
      finishLogin(res);
    } catch (err) {
      U.setLoading(btn, false);
      U.toast(U.errText(err, "Passkey sign-in failed. Use password sign-in."), "error");
    }
  }

  async function enrollPasskey(btn) {
    const statusEl = document.querySelector("#passkey-status");
    const say = (msg) => { if (statusEl) statusEl.textContent = msg; };
    if (session && session.is_demo) { say("Locked on the shared demo account."); return; }
    if (!passkeySupported()) { say("This browser does not support passkeys."); return; }
    U.setLoading(btn, true);
    try {
      const opts = await apiFetch("/api/v1/investigator/auth/passkey/register/options", { method: "POST" });
      const cred = await navigator.credentials.create({ publicKey: decodeOptions(opts, true) });
      if (!cred) throw new Error("Passkey setup was cancelled.");
      await apiFetch("/api/v1/investigator/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: credentialToJSON(cred) }),
      });
      say("Passkey added. You can sign in with it next time. Your password still works as recovery.");
      U.toast("Passkey added.", "success");
      if (typeof refreshSettingsPasskeys === "function") await refreshSettingsPasskeys();
    } catch (err) {
      say("Passkey setup failed. You can try again.");
      U.toast(U.errText(err, "Passkey setup failed."), "error");
    } finally {
      U.setLoading(btn, false);
    }
  }

  function confirmReplaceRecipientKeys(btn, onDone) {
    const { overlay, close } = U.openDialog(`
      <div class="dialog-header"><h2>Replace your PQ keys?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${U.icon("x")}</button></div>
      <div class="dialog-body stack-sm">
        <p>Your current recipient key is retired. Cases already sealed to it can only be opened with the recovery seed you saved when you registered it.</p>
        <p>A new key pair is generated on this device and signed by the org root.</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-ghost" data-dlg-close>Cancel</button>
        <button class="btn btn-danger" id="rk-replace-confirm">${U.icon("alert")} Replace PQ keys</button>
      </div>`);
    overlay.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", () => close()));
    overlay.querySelector("#rk-replace-confirm").addEventListener("click", () => { close(); registerRecipientKeys(btn, true, onDone); });
  }

  async function registerRecipientKeys(btn, replace, onDone) {
    const statusEl = document.querySelector("#recipient-key-status");
    const say = (msg) => { if (statusEl) statusEl.textContent = msg; };
    if (session && session.is_demo) { say("Locked on the shared demo account."); return; }
    const PQ = window.VeilPQ;
    const C2 = window.VeilCrypto;
    if (!PQ || !C2) { say("Post-quantum module unavailable."); return; }
    if (!sessionPasswordHint) { say("Enter your password to wrap your private keys."); return; }
    U.setLoading(btn, true);
    try {
      const cfgRes = await fetch("/api/v1/config");
      const cfg = cfgRes.ok ? await cfgRes.json() : {};
      const mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V2);
      const wrapKey = await PQ.deriveSecretWrapKey(sessionPasswordHint, cfg.case_code_salt || "", session.investigator_id);
      const wrapped = await C2.aesGcmEncrypt(wrapKey, PQ.packPrivateSeeds(mat), C2.toBytes("veildrop-recipient-seeds|v1"));
      const wrappedHex = C2.bytesToHex(concatBytes(concatBytes(wrapped.nonce, wrapped.ciphertext), wrapped.tag));
      const res = await apiFetch("/api/v1/investigator/keys/recipient", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mlkem_public_key: C2.bytesToHex(mat.kemPublicKey),
          mldsa_public_key: C2.bytesToHex(mat.dsaPublicKey),
          x25519_public_key: C2.bytesToHex(mat.xPublicKey),
          wrapped_private_key: wrappedHex,
          algorithm: mat.algorithm,
          replace_existing: !!replace,
        }),
      });
      say("Registered. The org root signed your public keys (" + (res.algorithm || "") + ").");
      U.toast(replace ? "Recipient PQ keys replaced." : "Recipient PQ keys registered.", "success");
      if (typeof onDone === "function") onDone();
    } catch (err) {
      if (err.status === 401) { signOut(); return; }
      if (err.status === 409) {
        say(U.errText(err, "A recipient key is already registered."));
        U.toast(U.errText(err, "A recipient key is already registered."), "warning");
        if (typeof onDone === "function") onDone();
        return;
      }
      say("Registration failed. " + U.errText(err, "Try again."));
      U.toast(U.errText(err, "Recipient key registration failed."), "error");
    } finally { U.setLoading(btn, false); }
  }
  function concatBytes(a, b) { const o = new Uint8Array(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o; }

  /* A security error must reach the user. It never turns into a silent
     fallback to another key or to the reporter's case code. */
  function unlockSecurityError(message) {
    const err = new Error(message);
    err.security = true;
    return err;
  }
  let sessionPasswordHint = "";
  let refreshSettingsPasskeys = null;

  function fmtSize(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
    if (n >= 1024) return Math.round(n / 1024) + " KB";
    return (n || 0) + " B";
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

  function loginErrorText(err) {
    if (!err || !err.status) return "The vault could not be reached. Check your connection and try again.";
    if (err.status === 401 || err.status === 403) return "That handle and password don't match.";
    if (err.status === 429) return "Too many attempts. Wait a moment and try again.";
    if (err.status === 400 || err.status === 422) return "Check your handle and password and try again.";
    if (err.status >= 500) return "The vault had a problem. Try again in a moment.";
    return "Sign-in failed. Try again.";
  }

  const STATUS_LABEL = { open: "Open", under_review: "Under review", waiting: "Awaiting action", closed: "Closed", expired: "Expired" };
  function statusLabel(s) { return STATUS_LABEL[s] || s || "Unknown"; }
  function statusClass(s) {
    if (s === "open" || s === "under_review") return "badge-success";
    if (s === "closed" || s === "expired") return "badge-outline";
    return "badge-info";
  }

  const ROLE_LABELS = {
    investigator: "Investigator",
    senior_investigator: "Senior investigator",
    security_admin: "Security admin",
  };
  function roleLabel(role) { return ROLE_LABELS[role] || role || "Investigator"; }

  const PERMISSION_LABELS = {
    read: "Read",
    write: "Read + Respond",
    admin: "Case Admin",
  };
  function permissionLabel(perm) { return PERMISSION_LABELS[perm] || perm || "Read"; }

  function categoryOf(c) {
    return (c.reporter_meta && c.reporter_meta.category) || "Uncategorized";
  }

  /* Only security_admin may read all cases or manage assignments. A senior
     investigator is a normal investigator for case access. */
  const PRIVILEGED_ROLES = ["security_admin"];
  function isPrivileged() {
    return !!session && PRIVILEGED_ROLES.includes(session.role);
  }

  /* Case listings report envelope state explicitly; fall back cleanly if a
     listing omits it. */
  function envelopeCell(c) {
    if (!c.envelope_known) return '<span title="Not reported by the case listing">-</span>';
    if (c.envelope) return "Sealed";
    return c.envelope_any ? "Not sealed to you" : "None issued";
  }

  function argon2Label(a) {
    const kib = Number(a && a.memory_cost) || 0;
    const mem = kib >= 1024 ? Math.round(kib / 1024) + " MiB" : kib + " KiB";
    return "argon2id \u00b7 t=" + (a ? a.time_cost : "?") + " m=" + mem + " p=" + (a ? a.parallelism : "?");
  }

  const SUITE_BY_VERSION = {
    1: "hpke-dhkem-x25519-hkdf-sha256-aes256gcm",
    2: "hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm",
  };

  function passkeyLabel(pk) {
    const transports = (pk && pk.transports ? pk.transports : []).filter(Boolean).join(", ");
    return "Device passkey" + (transports ? " (" + transports + ")" : "");
  }

  function esc(s) { return U.esc(s); }

  function emptyState(html, title, sub) {
    const retry = /Couldn't/i.test(title) ? '<button class="btn btn-secondary mt-4" type="button" data-retry>Retry</button>' : "";
    return `<section class="empty"><div class="empty-icon">${html}</div><h2>${title}</h2><p>${sub}</p>${retry}</section>`;
  }
  let retryBound = false;
  function bindRetry() {
    if (retryBound) return;
    retryBound = true;
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-retry]")) window.location.reload();
    });
  }

  /* ---------- Login ---------- */
  function renderLogin(mount) {
    session = loadSession();
    const cfg = window.VeilConfig || {};
    const demoViewer = cfg.demoViewer && cfg.demoViewer.username && cfg.demoViewer.password ? cfg.demoViewer : null;
    mount.innerHTML = `
      <div class="site inv-login">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <nav class="nav-actions" aria-label="Primary">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${U.themeIcon(window.VeilTheme ? window.VeilTheme.current() : "light")}</button>
              <a class="btn btn-ghost" href="#/">Back to home</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">
          <div class="container narrow">
            <div class="auth-card card card-pad">
              <span class="login-icon">${U.icon("shield")}</span>
              <h1>Investigator sign-in</h1>
              <p class="auth-sub">Use your recovery password, or a passkey on this device. Sessions expire automatically per policy.</p>
              <div class="alert alert-info alert-spaced">
                <span class="icon">${U.icon("info")}</span>
                <div class="alert-body">
                  <span class="alert-title">Passkeys are available</span>
                  <span>Sign in with a passkey on this device, or use your password. Your password stays as recovery.</span>
                </div>
              </div>
              <form id="login-form" novalidate>
                <div class="field">
                  <label for="i-username">Handle</label>
                  <input class="input mono" id="i-username" type="text" placeholder="a.meridian" autocomplete="username" aria-describedby="i-username-error" />
                  <p class="field-error" id="i-username-error"></p>
                </div>
                <div class="field">
                  <label for="i-password">Password</label>
                  <div class="secret-input">
                    <input class="input" id="i-password" type="password" placeholder="Recovery password" autocomplete="current-password" aria-describedby="i-password-error" />
                    <button class="btn-icon" type="button" data-secret-toggle="i-password" aria-label="Show password">${U.icon("eye")}</button>
                  </div>
                  <p class="field-error" id="i-password-error"></p>
                </div>
                <div class="alert alert-danger alert-spaced hidden" id="login-error" role="alert">
                  <span class="icon">${U.icon("alert")}</span>
                  <div class="alert-body">
                    <span class="alert-title">Could not sign in</span>
                    <span id="login-error-text"></span>
                  </div>
                </div>
                <button class="btn btn-primary btn-block btn-lg" type="submit">Sign in</button>
              </form>
              <button class="btn btn-ghost btn-block" type="button" id="passkey-login">Sign in with passkey</button>
              <p class="field-hint" id="passkey-hint">No passkey yet? Add one in Settings after password sign-in.</p>
            </div>${demoViewer ? `
              <section class="card card-pad mt-4" id="viewer-demo-box" aria-labelledby="viewer-demo-title">
                <h2 id="viewer-demo-title">Viewer demo</h2>
                <p class="field-hint">Shared read-only demo account. You can open and decrypt assigned cases; sending messages and burn-on-read are disabled.</p>
                <div class="field">
                  <span class="field-hint">Handle</span>
                  <div class="mono">${esc(demoViewer.username)}</div>
                </div>
                <div class="field">
                  <span class="field-hint">Password</span>
                  <div class="mono">${esc(demoViewer.password)}</div>
                </div>
              </section>` : ""}
          </div>
        </main>
      </div>`;
    U.secretToggles(mount);
    const form = mount.querySelector("#login-form");
    const handleInput = form.querySelector("#i-username");
    const passInput = form.querySelector("#i-password");
    const submitBtn = form.querySelector('button[type="submit"]');
    const errBox = mount.querySelector("#login-error");
    const errTextEl = mount.querySelector("#login-error-text");
    const clearField = (input) => {
      input.closest(".field").classList.remove("invalid");
      input.setAttribute("aria-invalid", "false");
      const msg = input.closest(".field").querySelector(".field-error");
      if (msg) msg.textContent = "";
    };
    const markField = (input, message) => {
      input.closest(".field").classList.add("invalid");
      input.setAttribute("aria-invalid", "true");
      const msg = input.closest(".field").querySelector(".field-error");
      if (msg) msg.textContent = message;
    };
    const hideError = () => {
      if (errBox) errBox.classList.add("hidden");
      if (errTextEl) errTextEl.textContent = "";
    };
    const showError = (message) => {
      if (errBox && errTextEl) { errTextEl.textContent = message; errBox.classList.remove("hidden"); }
      U.toast(message, "error");
    };
    [handleInput, passInput].forEach((input) => input.addEventListener("input", () => { clearField(input); hideError(); }));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const handle = handleInput.value.trim().toLowerCase();
      const pass = passInput.value.trim();
      clearField(handleInput);
      clearField(passInput);
      hideError();
      let ok = true;
      let firstInvalid = null;
      if (!handle) {
        markField(handleInput, "Enter your handle.");
        firstInvalid = handleInput;
        ok = false;
      }
      if (!pass) {
        markField(passInput, "Enter your recovery password.");
        firstInvalid = firstInvalid || passInput;
        ok = false;
      }
      if (!ok) { if (firstInvalid) firstInvalid.focus(); return; }

      U.setLoading(submitBtn, true);
      submitBtn.textContent = "Signing in…";
      try {
        const res = await apiFetch("/api/v1/investigator/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: handle, password: pass }),
        });
        finishLogin(res);
      } catch (err) {
        U.setLoading(submitBtn, false);
        submitBtn.textContent = "Sign in";
        showError(loginErrorText(err));
      }
    });
    const pkBtn = mount.querySelector("#passkey-login");
    if (pkBtn) pkBtn.addEventListener("click", () => passkeySignIn(pkBtn));
    if (!passkeySupported() && pkBtn) {
      pkBtn.disabled = true;
      const h = mount.querySelector("#passkey-hint");
      if (h) h.textContent = "This browser has no passkey support. Use password sign-in.";
    }
  }

  /* ---------- Registration (invite-gated) ----------
     The private seeds are generated here, self-tested, and wrapped twice:
     with a key from the vault passphrase and with a key from the offline
     recovery key. Only public keys and ciphertext leave the browser. */
  const REG_MIN_SECRET = 12;

  async function wrapSeedsHex(wrapKey, seeds, aadText) {
    const C2 = window.VeilCrypto;
    const wrapped = await C2.aesGcmEncrypt(wrapKey, seeds, C2.toBytes(aadText));
    return C2.bytesToHex(concatBytes(concatBytes(wrapped.nonce, wrapped.ciphertext), wrapped.tag));
  }

  async function unwrapSeedsHex(blobHex, wrapKey, aadText) {
    const C2 = window.VeilCrypto;
    const blob = C2.hexToBytes(blobHex);
    if (blob.length < 12 + 16) throw new Error("wrapped blob is too short");
    return C2.aesGcmDecrypt(
      wrapKey, blob.slice(12, blob.length - 16), blob.slice(0, 12), blob.slice(blob.length - 16), C2.toBytes(aadText)
    );
  }

  function downloadText(name, text) {
    const blob = new Blob([text + "\n"], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function renderRegister(mount, params) {
    const query = (params && params.query) || {};
    const inviteToken = String(query.invite || "");
    /* Drop the token from the address bar and history straight away, so it
       cannot leak through Referer, history, or a screenshot of the URL. */
    if (inviteToken) {
      try {
        window.history.replaceState(null, "", window.location.pathname + window.location.search + "#/register");
      } catch (_) { /* the token still stays in this tab only */ }
    }
    const cfg = await apiFetch("/api/v1/config").catch(() => ({}));
    const mode = String((cfg && cfg.registration_mode) || "invite");

    if (mode === "closed") {
      /* Values are escaped with esc() below; raw() opts out of a second pass. */
      mount.innerHTML = raw(`
        <div class="site inv-login">
          <main class="site-main" id="main" tabindex="-1">
            <div class="container narrow">
              <div class="auth-card card card-pad">
                <span class="login-icon">${U.icon("lock")}</span>
                <h1>Registration is closed</h1>
                <p class="auth-sub">This deployment does not accept new accounts. Ask the security admin for access.</p>
                <a class="btn btn-primary btn-block" href="#/investigator/login">Go to sign-in</a>
              </div>
            </div>
          </main>
        </div>`);
      return;
    }

    mount.innerHTML = raw(`
      <div class="site inv-login">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.png" alt="VeilDrop logo" width="44" height="44" />
              <span class="brand-name">VeilDrop</span>
            </a>
            <nav class="nav-actions" aria-label="Primary">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${U.themeIcon(window.VeilTheme ? window.VeilTheme.current() : "light")}</button>
              <a class="btn btn-ghost" href="#/investigator/login">Sign in</a>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">
          <div class="container narrow">
            <div class="auth-card card card-pad">
              <span class="login-icon">${U.icon("shield")}</span>
              <h1>Create an account</h1>
              <p class="auth-sub">${mode === "invite"
                ? "Registration needs a single-use invite from the security admin."
                : "This deployment allows open registration. New accounts are plain investigators."}</p>
              <form id="register-form" novalidate>
                ${mode === "invite" ? `
                <div class="field">
                  <label for="reg-invite">Invite token</label>
                  <input class="input mono" id="reg-invite" type="text" autocomplete="off" spellcheck="false" value="${esc(inviteToken)}" aria-describedby="reg-invite-hint" />
                  <p class="field-hint" id="reg-invite-hint">From your invite link. It is used once and does not reveal who issued it.</p>
                </div>` : ""}
                <div class="field">
                  <label for="reg-username">Handle</label>
                  <input class="input mono" id="reg-username" type="text" autocomplete="username" placeholder="a.meridian" aria-describedby="reg-username-hint" />
                  <p class="field-hint" id="reg-username-hint">3 to 64 characters: letters, digits, dot, dash or underscore.</p>
                </div>
                <div class="field">
                  <label for="reg-password">Sign-in password</label>
                  <div class="secret-input">
                    <input class="input" id="reg-password" type="password" autocomplete="new-password" aria-describedby="reg-password-hint" />
                    <button class="btn-icon" type="button" data-secret-toggle="reg-password" aria-label="Show password">${U.icon("eye")}</button>
                  </div>
                  <input class="input" id="reg-password2" type="password" autocomplete="new-password" placeholder="Repeat password" aria-label="Repeat sign-in password" />
                  <p class="field-hint" id="reg-password-hint">At least ${REG_MIN_SECRET} characters. Used only to sign in.</p>
                </div>
                <div class="field">
                  <label for="reg-passphrase">Vault passphrase</label>
                  <div class="secret-input">
                    <input class="input" id="reg-passphrase" type="password" autocomplete="new-password" aria-describedby="reg-passphrase-hint" />
                    <button class="btn-icon" type="button" data-secret-toggle="reg-passphrase" aria-label="Show vault passphrase">${U.icon("eye")}</button>
                  </div>
                  <input class="input" id="reg-passphrase2" type="password" autocomplete="new-password" placeholder="Repeat vault passphrase" aria-label="Repeat vault passphrase" />
                  <p class="field-hint" id="reg-passphrase-hint">Separate from your password. It unlocks your private keys on this device and never leaves the browser. At least ${REG_MIN_SECRET} characters.</p>
                </div>
                <div class="field">
                  <label for="reg-recovery-value">Offline recovery key</label>
                  <div class="row-tight">
                    <button class="btn btn-secondary" type="button" id="reg-recovery-generate">${U.icon("key")} Generate recovery key</button>
                    <button class="btn btn-ghost" type="button" id="reg-recovery-copy" disabled>Copy</button>
                    <button class="btn btn-ghost" type="button" id="reg-recovery-download" disabled>Download .txt</button>
                  </div>
                  <pre class="mono recovery-value" id="reg-recovery-value" tabindex="0" aria-live="polite">Not generated yet</pre>
                  <p class="field-hint">Keep this key offline. It is the only way to open your vault if you forget the passphrase. It is never sent to the server.</p>
                </div>
                <label class="check-row">
                  <input type="checkbox" id="reg-recovery-confirm" />
                  <span>I have saved my offline recovery key</span>
                </label>
                <div class="alert alert-danger alert-spaced hidden" id="reg-error" role="alert">
                  <span class="icon">${U.icon("alert")}</span>
                  <div class="alert-body">
                    <span class="alert-title">Could not create the account</span>
                    <span id="reg-error-text"></span>
                  </div>
                </div>
                <button class="btn btn-primary btn-block btn-lg" type="submit" id="reg-submit" disabled>Create account</button>
              </form>
              <p class="field-hint" id="reg-status" role="status" aria-live="polite"></p>
            </div>
          </div>
        </main>
      </div>`);
    U.secretToggles(mount);

    const form = mount.querySelector("#register-form");
    const inviteInput = mount.querySelector("#reg-invite");
    const userInput = mount.querySelector("#reg-username");
    const passInput = mount.querySelector("#reg-password");
    const pass2Input = mount.querySelector("#reg-password2");
    const phraseInput = mount.querySelector("#reg-passphrase");
    const phrase2Input = mount.querySelector("#reg-passphrase2");
    const recoveryValue = mount.querySelector("#reg-recovery-value");
    const copyBtn = mount.querySelector("#reg-recovery-copy");
    const downloadBtn = mount.querySelector("#reg-recovery-download");
    const confirmBox = mount.querySelector("#reg-recovery-confirm");
    const submitBtn = mount.querySelector("#reg-submit");
    const errorBox = mount.querySelector("#reg-error");
    const errorText = mount.querySelector("#reg-error-text");
    const statusEl = mount.querySelector("#reg-status");
    let recoveryText = "";

    const showError = (message) => {
      if (errorBox && errorText) { errorText.textContent = message; errorBox.classList.remove("hidden"); }
      U.toast(message, "error");
    };
    const hideError = () => { if (errorBox) errorBox.classList.add("hidden"); };
    const refreshSubmit = () => {
      if (submitBtn) submitBtn.disabled = !(recoveryText && confirmBox && confirmBox.checked);
    };

    mount.querySelector("#reg-recovery-generate").addEventListener("click", () => {
      const PQ = window.VeilPQ;
      if (!PQ) { showError("The post-quantum module did not load. Reload the page."); return; }
      const key = PQ.generateOfflineRecoveryKey();
      recoveryText = key.formatted;
      if (recoveryValue) recoveryValue.textContent = recoveryText;
      if (copyBtn) copyBtn.disabled = false;
      if (downloadBtn) downloadBtn.disabled = false;
      if (confirmBox) confirmBox.checked = false;
      refreshSubmit();
      if (statusEl) statusEl.textContent = "Recovery key generated. Save it before you continue.";
    });
    if (copyBtn) copyBtn.addEventListener("click", async () => {
      if (!recoveryText) return;
      try {
        await navigator.clipboard.writeText(recoveryText);
        U.toast("Recovery key copied.", "success");
      } catch (_) { U.toast("Copy failed. Select the key and copy it by hand.", "warning"); }
    });
    if (downloadBtn) downloadBtn.addEventListener("click", () => {
      if (!recoveryText) return;
      downloadText("veildrop-recovery-key.txt", "VeilDrop offline recovery key\n\n" + recoveryText + "\n\nKeep this file offline. It opens your vault if you forget the vault passphrase.\n");
    });
    if (confirmBox) confirmBox.addEventListener("change", refreshSubmit);
    [userInput, passInput, pass2Input, phraseInput, phrase2Input, inviteInput].forEach((input) => {
      if (input) input.addEventListener("input", hideError);
    });
    if (form) form.addEventListener("submit", (e) => e.preventDefault());

    if (submitBtn) submitBtn.addEventListener("click", async () => {
      hideError();
      const PQ = window.VeilPQ;
      const C2 = window.VeilCrypto;
      if (!PQ || !C2) { showError("The post-quantum module did not load. Reload the page."); return; }
      const handle = (userInput.value || "").trim();
      const pass = passInput.value || "";
      const phrase = phraseInput.value || "";
      const token = inviteInput ? (inviteInput.value || "").trim() : "";
      if (!handle) { showError("Enter a handle."); userInput.focus(); return; }
      if (pass.length < REG_MIN_SECRET) { showError("The sign-in password must be at least " + REG_MIN_SECRET + " characters."); passInput.focus(); return; }
      if (pass !== pass2Input.value) { showError("The two passwords do not match."); pass2Input.focus(); return; }
      if (phrase.length < REG_MIN_SECRET) { showError("The vault passphrase must be at least " + REG_MIN_SECRET + " characters."); phraseInput.focus(); return; }
      if (phrase !== phrase2Input.value) { showError("The two vault passphrases do not match."); phrase2Input.focus(); return; }
      if (mode === "invite" && !token) { showError("Enter the invite token from your invite link."); return; }
      if (!recoveryText) { showError("Generate and save an offline recovery key first."); return; }
      if (!confirmBox.checked) { showError("Confirm that you saved the offline recovery key."); return; }

      U.setLoading(submitBtn, true);
      submitBtn.textContent = "Creating account…";
      let mat = null;
      let seeds = null;
      try {
        mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V2);
        /* Self-encapsulation check: a keypair that cannot open its own
           encapsulation would seal reports nobody can read. */
        PQ.selfTestRecipientKey(mat);
        seeds = PQ.packPrivateSeeds(mat);
        const salt = PQ.randomVaultSaltHex();
        const vaultKey = await PQ.deriveVaultWrapKey(phrase, salt);
        const vaultBlob = await wrapSeedsHex(vaultKey, seeds, PQ.VAULT_AAD);
        const recoveryKey = PQ.parseOfflineRecoveryKey(recoveryText);
        const recoveryWrapKey = PQ.deriveRecoveryWrapKey(recoveryKey);
        const recoveryBlob = await wrapSeedsHex(recoveryWrapKey, seeds, PQ.RECOVERY_AAD);
        PQ.wipe(recoveryKey);
        const res = await apiFetch("/api/v1/investigator/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: handle,
            password: pass,
            invite_token: token,
            mlkem_public_key: C2.bytesToHex(mat.kemPublicKey),
            mldsa_public_key: C2.bytesToHex(mat.dsaPublicKey),
            x25519_public_key: C2.bytesToHex(mat.xPublicKey),
            wrapped_private_key: vaultBlob,
            vault_wrap_meta: { version: 1, kdf: PQ.VAULT_KDF, salt: salt, aad: PQ.VAULT_AAD },
            recovery_wrapped_key: recoveryBlob,
            recovery_wrap_meta: { version: 1, kdf: PQ.RECOVERY_KDF, aad: PQ.RECOVERY_AAD },
            algorithm: mat.algorithm,
          }),
        });
        recoveryText = "";
        finishLogin(res);
      } catch (err) {
        U.setLoading(submitBtn, false);
        submitBtn.textContent = "Create account";
        if (err && err.status === 409) showError("That handle is already taken. Pick another one.");
        else if (err && err.status === 403) showError("Registration is closed on this deployment.");
        else if (err && (err.status === 400 || err.status === 422)) showError(U.errText(err, "Check the form and try again."));
        else showError(U.errText(err, "The account could not be created. Try again."));
      } finally {
        if (seeds) PQ.wipe(seeds);
        if (mat) { PQ.wipe(mat.xwingSeed); PQ.wipe(mat.dsaSeed); }
      }
    });

    refreshSubmit();
  }

  /* ---------- Shell ---------- */
  const PAGES = {
    overview: { label: "Overview", icon: "activity" },
    cases: { label: "Cases", icon: "file" },
    critical: { label: "Needs attention", icon: "flame" },
    security: { label: "Security", icon: "shield" },
    audit: { label: "Audit log", icon: "clock" },
    settings: { label: "Settings", icon: "settings" },
  };

  function renderShell(mount, activePage, params) {
    session = loadSession();
    if (!session) { window.location.hash = "#/investigator/login"; return; }

    const initials = (session.username || "").split(/[.\-_\s]+/).filter(Boolean)
      .map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "IN";
    mount.innerHTML = `
      <div class="shell inv-shell">
        <div class="sidebar-backdrop" data-sidebar-close></div>
        <aside class="sidebar" id="investigator-sidebar" aria-label="Investigator navigation">
          <div class="sidebar-brand">
            <img class="brand-logo sidebar-brand-logo" src="img/logo.png" alt="VeilDrop logo" width="32" height="32" />
            <span class="sidebar-brand-name">VeilDrop</span>
          </div>
          <nav class="sidebar-nav" aria-label="Investigator sections">
            ${Object.entries(PAGES).map(([key, p]) => `
              <a class="nav-item ${key === activePage ? "active" : ""}" href="#/investigator/${key}"${key === activePage ? ' aria-current="page"' : ""}>
                ${U.icon(p.icon)} <span>${p.label}</span>
              </a>`).join("")}
          </nav>
          <div class="sidebar-profile">
            <span class="avatar">${esc(initials)}</span>
            <div>
              <div class="t-sm t-semibold">${esc(session.username || "Investigator")}</div>
              <div class="t-xs muted">${esc((session.role || "investigator").replace(/_/g, " ") + (session.is_demo ? " \u00b7 demo, read-only" : ""))}</div>
            </div>
            <button class="btn-icon" data-logout aria-label="Sign out" title="Sign out">${U.icon("logout")}</button>
          </div>
        </aside>

        <div class="main">
          <header class="topbar">
            <button class="btn-icon mobile-menu" data-menu-toggle aria-label="Open navigation menu" aria-controls="investigator-sidebar" aria-expanded="false">${U.icon("menu")}</button>
            <button class="btn-icon search-toggle" type="button" data-search-toggle aria-label="Search cases" aria-controls="investigator-search-panel" aria-expanded="false">${U.icon("search")}</button>
            <div class="search-input topbar-search" id="investigator-search-panel">
              ${U.icon("search")}
              <input class="input" type="search" name="case-search" placeholder="Filter cases by ID, title, or category." aria-label="Filter cases" aria-controls="page-host" data-search autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-form-type="other" />
            </div>
            <span class="search-count" data-search-count id="investigator-search-count" role="status" aria-live="polite"></span>
            <div class="flex-1"></div>
            <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${U.themeIcon(window.VeilTheme ? window.VeilTheme.current() : "light")}</button>
          </header>
          <main class="app-main" id="main" tabindex="-1"><div id="page-host"></div></main>
        </div>
      </div>`;

    mount.querySelector("[data-logout]").addEventListener("click", () => {
      apiFetch("/api/v1/investigator/auth/logout", { method: "POST" }).catch(() => {});
      signOut();
    });
    const sidebar = mount.querySelector(".sidebar");
    const backdrop = mount.querySelector(".sidebar-backdrop");
    const menuToggle = mount.querySelector("[data-menu-toggle]");
    const closeSidebar = ({ restoreFocus = false } = {}) => {
      sidebar.classList.remove("open");
      backdrop.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      if (restoreFocus) menuToggle.focus();
    };
    menuToggle.addEventListener("click", () => {
      const open = !sidebar.classList.contains("open");
      sidebar.classList.toggle("open", open);
      backdrop.classList.toggle("open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
      if (open) {
        const first = sidebar.querySelector(".nav-item");
        if (first) first.focus();
      }
    });
    mount.querySelectorAll("[data-sidebar-close], .nav-item").forEach((el) => el.addEventListener("click", () => closeSidebar()));
    sidebar.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && sidebar.classList.contains("open")) {
        e.preventDefault();
        closeSidebar({ restoreFocus: true });
      }
    });
    bindRetry();
    const searchInput = mount.querySelector("[data-search]");
    const searchCount = mount.querySelector("[data-search-count]");
    const searchToggle = mount.querySelector("[data-search-toggle]");
    const topbar = mount.querySelector(".topbar");
    const host = mount.querySelector("#page-host");
    /* Search filters visible case metadata only. It never decrypts or reads report content. */
    const applySearch = () => {
      const queryText = searchInput.value.trim();
      const q = queryText.toLowerCase();
      const rows = Array.from(host.querySelectorAll(".case-row[data-searchable], tr[data-searchable]"));
      const keyOf = (el, i) => el.dataset.caseId || el.dataset.href || el.getAttribute("href") || ("row-" + i);
      const totalCases = new Set(rows.map((el, i) => keyOf(el, i))).size;
      const shownCases = new Set();
      rows.forEach((el, i) => {
        const hit = !q || el.textContent.toLowerCase().includes(q);
        el.hidden = !hit;
        if (hit) shownCases.add(keyOf(el, i));
      });
      const shown = shownCases.size;
      let empty = host.querySelector(".search-empty");
      if (q && rows.length && shown === 0) {
        if (!empty) {
          empty = document.createElement("div");
          empty.className = "empty search-empty";
          empty.innerHTML = html`<div class="empty-icon">${raw(U.icon("search"))}</div><h2>No matching cases</h2><p>No visible case matches “${queryText}”. Clear the filter to see all cases.</p>`;
          host.appendChild(empty);
        }
      } else if (empty) {
        empty.remove();
      }
      if (q && rows.length) {
        searchCount.textContent = shown + " of " + totalCases + " cases";
        searchCount.classList.add("show");
      } else {
        searchCount.textContent = "";
        searchCount.classList.remove("show");
      }
    };
    const closeSearch = ({ restoreFocus = false } = {}) => {
      topbar.classList.remove("search-open");
      searchToggle.setAttribute("aria-expanded", "false");
      searchInput.value = "";
      applySearch();
      if (restoreFocus) searchToggle.focus();
    };
    searchInput.addEventListener("input", applySearch);
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && topbar.classList.contains("search-open")) {
        e.preventDefault();
        closeSearch({ restoreFocus: true });
      }
    });
    if (searchToggle) searchToggle.addEventListener("click", () => {
      const open = !topbar.classList.contains("search-open");
      topbar.classList.toggle("search-open", open);
      searchToggle.setAttribute("aria-expanded", String(open));
      if (open) searchInput.focus(); else closeSearch();
    });
    new MutationObserver(applySearch).observe(host, { childList: true, subtree: true });

    apiFetch("/api/v1/investigator/session").catch((err) => {
      if (err.status === 401) { signOut(); U.toast("Your session expired. Sign in again.", "warning"); }
    });

    renderPage(mount, activePage, params);
  }

  function renderPage(mount, page, params) {
    const host = mount.querySelector("#page-host");
    if (page === "overview") paintOverview(host);
    else if (page === "cases") paintCases(host);
    else if (page === "critical") paintCritical(host);
    else if (page === "case") paintCase(host, params);
    else if (page === "security") paintSecurity(host);
    else if (page === "audit") paintAudit(host);
    else if (page === "settings") paintSettings(host);
  }

  function bindRows(host) {
    host.querySelectorAll("[data-href]").forEach((el) => el.addEventListener("click", (e) => {
      const target = e.target.closest("[data-href]");
      if (!target) return;
      if (e.target.closest("button") || e.target.closest("a") || e.target.closest("input")) return;
      if (target.dataset.href.startsWith("http")) return;
      window.location.hash = target.dataset.href;
    }));
  }

  /* ---------- Overview ---------- */
  async function paintOverview(host) {
    host.innerHTML = `<div class="card card-pad">${U.skeleton(5)}</div>`;
    let cases;
    try {
      const res = await apiFetch("/api/v1/investigator/cases");
      cases = (res.cases || []).filter((c) => c.case_id);
    } catch (err) {
      if (err.status === 401) { signOut(); return; }
      host.innerHTML = `
        <div class="page">
          <div class="card card-pad">
            ${emptyState(U.icon("alert"), "Couldn't load cases", esc(U.errText(err, "The vault is unreachable. Try again.")))}
          </div>
        </div>`;
      return;
    }

    const active = cases.filter((c) => c.status !== "closed" && c.status !== "expired");
    const awaiting = active.filter((c) => c.status === "waiting");
    const now = Date.now();
    const expiringSoon = active.filter((c) => c.expires_at && new Date(c.expires_at).getTime() - now <= 7 * 864e5);
    const resolved = cases.filter((c) => c.status === "closed" || c.status === "expired");

    // Truly expired cases belong under Closed / expired only - keep them out
    // of the recency list even before the sweeper flips their status.
    const recent = cases.filter((c) => c.status !== "expired").slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 4);
    // Cases with no retention date have no expiry to be "soonest" — exclude them
    // rather than letting `|| 0` sort them to the top of the list.
    const expiring = active.filter((c) => c.expires_at)
      .sort((a, b) => new Date(a.expires_at) - new Date(b.expires_at))
      .slice(0, 4);

    const hr = new Date().getHours();
    const greet = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
    const name = session.username || "Investigator";

    const row = (c) => `
      <a class="case-row" href="#/investigator/case/${encodeURIComponent(c.case_id)}" data-case-id="${esc(c.case_id)}" data-searchable>
        <div>
          <div class="row row-tight">
            <span class="badge ${statusClass(c.status)}"><span class="dot"></span> ${esc(statusLabel(c.status))}</span>
            <span class="badge badge-outline mono">${esc(c.case_id)}</span>
          </div>
          <div class="case-title">${esc(categoryOf(c))}</div>
          <div class="case-meta-line">${c.expires_at ? "Expires " + U.timeAgo(c.expires_at) : "No expiry"} · ${esc(permissionLabel(c.permission))} access</div>
        </div>
      </a>`;

    host.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div>
            <h1>${greet}, ${esc(name)}</h1>
            <p class="page-sub">${U.formatDate(new Date())} · ${active.length} active case${active.length === 1 ? "" : "s"} assigned to you</p>
          </div>
          <div class="row">
            <button class="btn btn-secondary" data-go="/investigator/cases">${U.icon("file")} All cases</button>
          </div>
        </div>

        <div class="grid g4 metric-grid">
          <div class="card metric"><span class="metric-label">Active cases</span><span class="metric-value">${active.length}</span><span class="metric-delta">Assigned to you</span></div>
          <div class="card metric"><span class="metric-label">Awaiting action</span><span class="metric-value">${awaiting.length}</span><span class="metric-delta">Status: waiting</span></div>
          <div class="card metric"><span class="metric-label">Expiring ≤ 7 days</span><span class="metric-value">${expiringSoon.length}</span><span class="metric-delta">Review before retention</span></div>
          <div class="card metric"><span class="metric-label">Closed / expired</span><span class="metric-value">${resolved.length}</span><span class="metric-delta">Historical</span></div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Recently created</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">All cases</a></div>
            <div class="card-body">
              ${recent.length ? recent.map(row).join("") : emptyState(U.icon("file"), "No cases yet", "Cases assigned to you appear here.")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Expiring soonest</h2><a class="btn btn-ghost btn-sm" href="#/investigator/cases">View all</a></div>
            <div class="card-body">
              ${expiring.length ? expiring.map(row).join("") : emptyState(U.icon("clock"), "Nothing expiring", "Active cases by nearest retention date.")}
            </div>
          </div>
        </div>
      </div>`;
    bindRows(host);
  }

  /* ---------- Cases list ---------- */
  const STATUS_TABS = [
    { key: "all", label: "All cases" },
    { key: "active", label: "Active" },
    { key: "resolved", label: "Closed / expired" },
    { key: "unassigned", label: "Unassigned" },
  ];
  const PAGE_SIZE = 6;

  async function paintCases(host) {
    host.innerHTML = `<div class="card card-pad">${U.skeleton(5)}</div>`;
    let all;
    // The vault gates /api/v1/admin/cases on security_admin only.
    let isAdmin = isPrivileged();
    try {
      if (isAdmin) {
        try {
          const res = await apiFetch("/api/v1/admin/cases");
          all = (res.cases || []).filter((c) => c.case_id).map((c) => ({ ...c, envelope_known: c.envelope_known === true }));
        } catch (err) {
          if (err.status !== 403) throw err;
          isAdmin = false;
        }
      }
      if (!isAdmin) {
        const res = await apiFetch("/api/v1/investigator/cases");
        all = (res.cases || []).filter((c) => c.case_id)
          .map((c) => ({ ...c, is_assigned: true, assignment_count: 1, envelope_known: true }));
      }
    } catch (err) {
      if (err.status === 401) { signOut(); return; }
      host.innerHTML = `
        <div class="page">
          <div class="card card-pad">
            ${emptyState(U.icon("alert"), "Couldn't load cases", esc(U.errText(err, "The vault is unreachable. Try again.")))}
          </div>
        </div>`;
      return;
    }

    let tab = "active";
    let category = "all";
    let sortKey = "created";
    let sortDir = "desc";
    let page = 1;

    const categories = [...new Set(all.map((c) => categoryOf(c)))].sort();
    const isUnassignedRow = (c) => !(Number(c.assignment_count) > 0 || c.is_assigned);

    const apply = () => {
      let rows = all.slice();
      if (tab === "active") rows = rows.filter((c) => c.status !== "closed" && c.status !== "expired");
      if (tab === "resolved") rows = rows.filter((c) => c.status === "closed" || c.status === "expired");
      if (tab === "unassigned") rows = rows.filter(isUnassignedRow);
      if (category !== "all") rows = rows.filter((c) => categoryOf(c) === category);

      rows.sort((a, b) => {
        const key = sortKey === "created" ? "created_at" : "expires_at";
        const ta = a[key] ? new Date(a[key]).getTime() : null;
        const tb = b[key] ? new Date(b[key]).getTime() : null;
        // Missing dates always sort last, in either direction.
        if (ta === null && tb === null) return 0;
        if (ta === null) return 1;
        if (tb === null) return -1;
        return sortDir === "asc" ? ta - tb : tb - ta;
      });

      const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
      page = Math.min(page, totalPages);
      const slice = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

      const tbody = host.querySelector("#cases-tbody");
      const arrow = sortDir === "asc" ? "▲" : "▼";
      host.querySelectorAll(".th-sort").forEach((th) => {
        const isActive = th.dataset.sort === sortKey;
        th.classList.toggle("sorted", isActive);
        th.querySelector(".sort-arrow").textContent = isActive ? arrow : "";
        const cell = th.closest("th");
        if (cell) cell.setAttribute("aria-sort", isActive ? (sortDir === "asc" ? "ascending" : "descending") : "none");
      });
      const liveCounts = {
        all: all.length,
        active: all.filter((c) => c.status !== "closed" && c.status !== "expired").length,
        resolved: all.filter((c) => c.status === "closed" || c.status === "expired").length,
        unassigned: all.filter(isUnassignedRow).length,
      };
      host.querySelectorAll(".tab").forEach((t) => {
        const selected = t.dataset.tab === tab;
        t.setAttribute("aria-selected", String(selected));
        t.tabIndex = selected ? 0 : -1;
        const badge = t.querySelector(".tab-count");
        if (badge) badge.textContent = liveCounts[t.dataset.tab];
      });
      const panel = host.querySelector("#cases-panel");
      if (panel) panel.setAttribute("aria-labelledby", "cases-tab-" + tab);
      const sub = host.querySelector(".page-head .page-sub");
      if (sub) sub.textContent = `${liveCounts.active} active · ${liveCounts.resolved} closed or expired`;
      host.querySelector(".pagination-info").textContent = `${rows.length ? (page - 1) * PAGE_SIZE + 1 : 0}–${Math.min(page * PAGE_SIZE, rows.length)} of ${rows.length}`;
      host.querySelector("#page-prev").disabled = page <= 1;
      host.querySelector("#page-next").disabled = page >= totalPages;

      if (!slice.length) {
        tbody.innerHTML = html`<tr><td colspan="7"><section class="empty"><div class="empty-icon">${raw(U.icon("file"))}</div><h2>No cases match</h2><p>Try clearing a filter.</p></section></td></tr>`;
        return;
      }
      tbody.innerHTML = slice.map((c) => `
        <tr data-href="/investigator/case/${encodeURIComponent(c.case_id)}" data-case-id="${esc(c.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${esc(categoryOf(c))}</div>
            <div class="mono muted">${esc(c.case_id)}</div>
          </td>
          <td data-label="Status"><span class="badge ${statusClass(c.status)}"><span class="dot"></span> ${esc(statusLabel(c.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${esc(c.permission ? permissionLabel(c.permission) : (Number(c.assignment_count) > 0 ? String(c.assignment_count) + " assigned" : "unassigned"))}</td>
          <td data-label="Envelope" class="cell-secondary">${envelopeCell(c)}</td>
          <td data-label="Created" class="cell-secondary">${U.timeAgo(c.created_at)}</td>
          <td data-label="Expires" class="cell-secondary">${c.expires_at ? U.formatDate(c.expires_at) : "—"}</td>
          <td data-label="Open" class="table-actions">
            ${isUnassignedRow(c)
              ? `<button class="btn btn-primary btn-xs" data-assign="${esc(c.case_id)}" aria-label="Assign case ${esc(c.case_id)}">${U.icon("plus")} Assign</button>`
              : `<a class="btn-icon" href="#/investigator/case/${encodeURIComponent(c.case_id)}" aria-label="Open case ${esc(c.case_id)}">${U.icon("arrow")}</a>`}
          </td>
        </tr>`).join("");
      // apply() replaces the tbody, so row navigation must be rebound each pass.
      bindRows(host);
    };

    const counts = {
      all: all.length,
      active: all.filter((c) => c.status !== "closed" && c.status !== "expired").length,
      resolved: all.filter((c) => c.status === "closed" || c.status === "expired").length,
      unassigned: all.filter(isUnassignedRow).length,
    };

    host.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div><h1>Cases</h1><p class="page-sub">${counts.active} active · ${counts.resolved} closed or expired</p></div>
          <button class="btn btn-primary" data-go="/submit">${U.icon("plus")} New case</button>
        </div>

        <div class="tabs" role="tablist" aria-label="Case status">
          ${STATUS_TABS.map((t) => `<button class="tab" role="tab" id="cases-tab-${t.key}" aria-selected="${t.key === tab}" aria-controls="cases-panel" tabindex="${t.key === tab ? 0 : -1}" data-tab="${t.key}">${t.label}<span class="tab-count">${counts[t.key]}</span></button>`).join("")}
        </div>

        <div class="card" id="cases-panel" role="tabpanel" aria-labelledby="cases-tab-active" tabindex="0">
          <div class="card-toolbar">
            <span class="field-hint">${isAdmin ? "All cases in the vault. Unassigned cases show an Assign button." : "Filter and sort the cases assigned to you."}</span>
            <select class="mini-select" id="case-category" aria-label="Filter by category">
              <option value="all">All categories</option>
              ${categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
            </select>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Case</th>
                  <th>Status</th>
                  <th>Access</th>
                  <th>Envelope</th>
                  <th><button class="th-sort" data-sort="created">Created <span class="sort-arrow"></span></button></th>
                  <th><button class="th-sort" data-sort="expires">Expires <span class="sort-arrow"></span></button></th>
                  <th class="table-actions">Open</th>
                </tr>
              </thead>
              <tbody id="cases-tbody"></tbody>
            </table>
          </div>
          <div class="pagination">
            <span class="pagination-info"></span>
            <div class="pagination-controls">
              <button class="btn btn-ghost btn-sm" id="page-prev" aria-label="Previous page">Previous</button>
              <button class="btn btn-ghost btn-sm" id="page-next" aria-label="Next page">Next</button>
            </div>
          </div>
        </div>
      </div>`;

    const selectCasesTab = (key, focus) => {
      tab = key;
      page = 1;
      apply();
      if (focus) { const b = host.querySelector("#cases-tab-" + key); if (b) b.focus(); }
    };
    host.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => selectCasesTab(t.dataset.tab, false)));
    const casesTabs = host.querySelector('.tabs[role="tablist"]');
    if (casesTabs) casesTabs.addEventListener("keydown", (e) => {
      const tabs = Array.from(casesTabs.querySelectorAll('[role="tab"]'));
      const idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      let next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(idx + 1) % tabs.length];
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tabs[(idx - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      selectCasesTab(next.dataset.tab, true);
    });
    host.querySelector("#case-category").addEventListener("change", (e) => { category = e.target.value; page = 1; apply(); });
    host.querySelectorAll(".th-sort").forEach((th) => th.addEventListener("click", () => {
      if (th.dataset.sort === sortKey) sortDir = sortDir === "asc" ? "desc" : "asc";
      else { sortKey = th.dataset.sort; sortDir = "desc"; }
      page = 1;
      apply();
    }));
    host.querySelector("#page-prev").addEventListener("click", () => { if (page > 1) { page--; apply(); } });
    host.querySelector("#page-next").addEventListener("click", () => { page++; apply(); });

    const reloadCases = async () => {
      try {
        const res = await apiFetch("/api/v1/admin/cases");
        all = (res.cases || []).filter((c) => c.case_id).map((c) => ({ ...c, envelope_known: c.envelope_known === true }));
        apply();
      } catch (err) {
        if (err.status === 401) { signOut(); return; }
        U.toast(U.errText(err, "Couldn't refresh the case list."), "error");
      }
    };
    host.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-assign]");
      if (!btn) return;
      e.stopPropagation();
      openAssigneePicker(btn.dataset.assign, reloadCases);
    });

    apply();
  }

  /* ---------- Critical queue ----------
     The vault stores no severity or priority field, so this queue cannot rank by
     operator-assigned severity. It is derived from what the backend actually
     serves: cases awaiting action and cases close to their retention deadline. */
  const URGENT_WINDOW_DAYS = 7;

  function urgencyOf(c) {
    const reasons = [];
    if (c.status === "waiting") reasons.push("Awaiting your action");
    if (c.expires_at) {
      const days = (new Date(c.expires_at).getTime() - Date.now()) / 864e5;
      if (days < 0) reasons.push("Past retention date");
      else if (days <= URGENT_WINDOW_DAYS) reasons.push(`Expires in ${Math.max(0, Math.round(days))} day${Math.round(days) === 1 ? "" : "s"}`);
    }
    return reasons;
  }

  async function paintCritical(host) {
    host.innerHTML = `<div class="card card-pad">${U.skeleton(5)}</div>`;
    let cases;
    try {
      const res = await apiFetch("/api/v1/investigator/cases");
      cases = (res.cases || []).filter((c) => c.case_id);
    } catch (err) {
      if (err.status === 401) { signOut(); return; }
      host.innerHTML = `
        <div class="page">
          <div class="card card-pad">
            ${emptyState(U.icon("alert"), "Couldn't load the queue", esc(U.errText(err, "The vault is unreachable. Try again.")))}
          </div>
        </div>`;
      return;
    }

    const rows = cases
      .filter((c) => c.status !== "closed" && c.status !== "expired")
      .map((c) => ({ ...c, reasons: urgencyOf(c) }))
      .filter((c) => c.reasons.length)
      .sort((a, b) => {
        const ta = a.expires_at ? new Date(a.expires_at).getTime() : Infinity;
        const tb = b.expires_at ? new Date(b.expires_at).getTime() : Infinity;
        return ta - tb;
      });

    const body = rows.length
      ? rows.map((c) => `
        <tr data-href="/investigator/case/${encodeURIComponent(c.case_id)}" data-case-id="${esc(c.case_id)}" data-searchable>
          <td data-label="Case">
            <div class="case-title">${esc(categoryOf(c))}</div>
            <div class="mono muted">${esc(c.case_id)}</div>
          </td>
          <td data-label="Why">${c.reasons.map((r) => `<span class="badge badge-warning"><span class="dot"></span> ${esc(r)}</span>`).join(" ")}</td>
          <td data-label="Status"><span class="badge ${statusClass(c.status)}"><span class="dot"></span> ${esc(statusLabel(c.status))}</span></td>
          <td data-label="Access" class="cell-secondary">${esc(permissionLabel(c.permission))}</td>
          <td data-label="Expires" class="cell-secondary">${c.expires_at ? U.formatDate(c.expires_at) : "—"}</td>
          <td data-label="Open" class="table-actions">
            <a class="btn-icon" href="#/investigator/case/${encodeURIComponent(c.case_id)}" aria-label="Open case ${esc(c.case_id)}">${U.icon("arrow")}</a>
          </td>
        </tr>`).join("")
      : `<tr><td colspan="6"><section class="empty"><div class="empty-icon">${U.icon("shield")}</div><h2>Nothing needs urgent attention</h2><p>No assigned case is awaiting action or nearing its retention deadline.</p></section></td></tr>`;

    host.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div><h1>Needs attention</h1><p class="page-sub">${rows.length} of your ${cases.length} assigned case${cases.length === 1 ? "" : "s"}</p></div>
        </div>

        <div class="alert alert-info alert-spaced">
          <span class="icon">${U.icon("info")}</span>
          <div class="alert-body">
            <span class="alert-title">Ordered by deadline</span>
            <span>This queue lists cases awaiting your action and cases within ${URGENT_WINDOW_DAYS} days of their retention deadline. Cases are ordered by deadline.</span>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Case</th>
                  <th>Why it's here</th>
                  <th>Status</th>
                  <th>Access</th>
                  <th>Expires</th>
                  <th class="table-actions">Open</th>
                </tr>
              </thead>
              <tbody id="critical-tbody">${body}</tbody>
            </table>
          </div>
        </div>
      </div>`;

    bindRows(host);
  }

  /* ---------- Case workspace ---------- */
  async function paintCase(host, params) {
    const caseId = (params && params.id) || "";
    host.innerHTML = html`<div class="card card-pad" aria-busy="true">${raw(U.skeleton(5))}</div><span class="sr-only" role="status">Loading case…</span>`;
    let data;
    try {
      data = await apiFetch("/api/v1/investigator/cases/" + encodeURIComponent(caseId));
    } catch (err) {
      if (err.status === 401) { signOut(); return; }
      if (err.status === 410) {
        const detail = String(err.detail || "").toLowerCase();
        const why = detail.indexOf("closed") >= 0
          ? "This case was closed."
          : "This case has expired.";
        host.innerHTML = html`
          <div class="page">
            <div class="card card-pad">
              ${raw(emptyState(U.icon("clock"), "Case is no longer available", esc(why + " Closed and expired cases can no longer be opened. Ask for a new assignment or pick another case.")))}
              <div class="row row-tight mt-4">
                <a class="btn btn-secondary" href="#/investigator/cases" data-go="/investigator/cases">Back to cases</a>
              </div>
            </div>
          </div>`;
        return;
      }
      const title = err.status === 404 ? "Case not found" : "Couldn't load the case";
      host.innerHTML = html`
        <div class="page">
          <div class="card card-pad">
            ${raw(emptyState(U.icon("alert"), title, esc(U.errText(err, "The vault is unreachable. Try again."))))}
          </div>
        </div>`;
      return;
    }

    const TABS = ["Conversation", "Evidence", "Security"];
    const category = (data.reporter_meta && data.reporter_meta.category) || "Uncategorized";

    host.innerHTML = `
      <div class="page case-page">
        <div class="page-head">
          <div>
            <div class="row row-tight">
              <a class="btn-icon" href="#/investigator/cases" aria-label="Back to cases">${U.icon("arrow")}</a>
              <span class="badge badge-outline mono">${esc(data.case_id)}</span>
              <span class="badge ${statusClass(data.status)}"><span class="dot"></span> ${esc(statusLabel(data.status))}</span>
              <span class="badge badge-info">${esc(category)}</span>
            </div>
            <h1>Case ${esc(data.case_id)}</h1>
            <p class="page-sub">Content is sealed under the case envelope. The vault stores only ciphertext.</p>
          </div>
        </div>

        <div class="case-layout">
          <div class="case-layout-main">
            <div class="tabs" role="tablist" aria-label="Case workspace">
              ${TABS.map((t, i) => `<button class="tab" role="tab" id="case-tab-${i}" aria-selected="${i === 0}" aria-controls="case-ws" tabindex="${i === 0 ? 0 : -1}" data-tab="${i}">${t}${i < 2 ? `<span class="tab-count" data-case-count="${i}">${i === 0 ? (data.messages || []).length : (data.evidence || []).length}</span>` : ""}</button>`).join("")}
            </div>
            <div class="tab-panel" id="case-ws" role="tabpanel" aria-labelledby="case-tab-0" tabindex="0"></div>
          </div>
          <aside class="context-panel">
            <div class="card">
              <div class="card-header"><h2>Case facts</h2></div>
              <div class="card-body">
                <div class="kv">
                  <div class="kv-row"><span class="kv-label">Category</span><span class="kv-value">${esc(category)}</span></div>
                  <div class="kv-row"><span class="kv-label">Status</span><span class="kv-value">${esc(statusLabel(data.status))}</span></div>
                  <div class="kv-row"><span class="kv-label">Your access</span><span class="kv-value">${esc(permissionLabel(data.permission))}</span></div>
                  <div class="kv-row"><span class="kv-label">Created</span><span class="kv-value">${U.formatDateTime(data.created_at)}</span></div>
                  <div class="kv-row"><span class="kv-label">Expires</span><span class="kv-value">${data.expires_at ? U.formatDateTime(data.expires_at) : "—"}</span></div>
                  <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${data.crypto_version}</span></div>
                  <div class="kv-row"><span class="kv-label">Envelope</span><span class="kv-value">${data.envelope ? esc(data.envelope.algorithm) + " · k" + data.envelope.key_version : "None issued to you"}</span></div>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-header"><h2>Actions</h2></div>
              <div class="card-body stack-2">
                ${isPrivileged()
                  ? `<button class="btn btn-secondary btn-block" id="btn-reassign">${U.icon("users")} Assign investigator</button>`
                  : `<p class="field-hint">${U.icon("lock")} Assigning investigators requires a security admin.</p>`}
              </div>
            </div>
          </aside>
        </div>
      </div>`;

    const ws = host.querySelector("#case-ws");
    const updateCounts = () => {
      host.querySelectorAll("[data-case-count]").forEach((el) => {
        const idx = Number(el.dataset.caseCount);
        el.textContent = idx === 0 ? (data.messages || []).length : (data.evidence || []).length;
      });
    };
    const selectTab = (idx, focus) => {
      host.querySelectorAll(".tab").forEach((x, i) => {
        const selected = i === idx;
        x.setAttribute("aria-selected", String(selected));
        x.tabIndex = selected ? 0 : -1;
      });
      const panel = host.querySelector("#case-ws");
      if (panel) panel.setAttribute("aria-labelledby", "case-tab-" + idx);
      updateCounts();
      if (idx === 0) wsCaseConversation(ws, data, updateCounts);
      else if (idx === 1) wsCaseEvidence(ws, data);
      else wsCaseSecurity(ws, data);
      if (focus) { const b = host.querySelector("#case-tab-" + idx); if (b) b.focus(); }
    };
    host.querySelectorAll(".tab").forEach((t, i) => t.addEventListener("click", () => selectTab(i, false)));
    const caseTabs = host.querySelector('.tabs[role="tablist"]');
    if (caseTabs) caseTabs.addEventListener("keydown", (e) => {
      const tabs = Array.from(caseTabs.querySelectorAll('[role="tab"]'));
      const idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      let next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(idx + 1) % tabs.length];
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tabs[(idx - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      selectTab(Number(next.dataset.tab), true);
    });

    const btnReassign = host.querySelector("#btn-reassign");
    if (btnReassign) btnReassign.addEventListener("click", () => openAssigneePicker(data.case_id, (change) => {
      if (change && change.investigatorId === session.investigator_id) paintCase(host, params);
    }));

    selectTab(0, false);
  }

  function formatReportBody(text) {
    try {
      const obj = JSON.parse(text);
      if (obj && typeof obj === "object" && (obj.category || obj.title)) {
        const fields = [];
        if (obj.category) fields.push(`<div class="report-field"><span class="report-label">Category</span><span>${esc(obj.category)}</span></div>`);
        if (obj.title) fields.push(`<div class="report-field"><span class="report-label">Title</span><span>${esc(obj.title)}</span></div>`);
        if (obj.summary) fields.push(`<div class="report-field"><span class="report-label">Summary</span><span>${esc(obj.summary)}</span></div>`);
        if (obj.details) fields.push(`<div class="report-field"><span class="report-label">Details</span><span>${esc(obj.details)}</span></div>`);
        if (fields.length) return `<div class="report-body">${fields.join("")}</div>`;
      }
    } catch (_) {}
    return esc(text);
  }

  function sealedMsgCard(m, isUnlocked) {
    const sender = m.sender_type === "reporter" ? "Reporter" : "Investigator";
    if (isUnlocked && m._plaintext && !(m.burn_after_read && m.sender_type === "reporter" && !m.consumed_at)) {
      return `
        <div class="msg ${m.sender_type === "reporter" ? "reporter" : "investigator"}" data-searchable>
          <div class="msg-meta">
            <span class="msg-name">${sender}</span>
            <span>·</span>
            <span>${U.timeAgo(m.created_at)}</span>
            ${m.burn_after_read ? `<span class="badge ${m.consumed_at ? "badge-danger" : "badge-warning"}"><span class="dot"></span> ${m.consumed_at ? "Consumed" : "Burn-on-read"}</span>` : ""}
          </div>
          <div class="msg-bubble">${formatReportBody(m._plaintext)}</div>
          <div class="file-info info-tight"><span class="mono">decrypted locally · AES-256-GCM v${m.crypto_version || 1}</span></div>
        </div>`;
    }
    if (isUnlocked && m.burn_after_read && m.sender_type === "reporter" && !m.consumed_at) {
      const demoViewOnly = !!(session && session.is_demo);
      if (demoViewOnly) {
        return `
        <div class="burn-card sealed-card" data-burn="${esc(m.message_id)}">
          <span class="file-icon icon-warning">${U.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${U.timeAgo(m.created_at)} · Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. The demo account is view-only, so it cannot be revealed here.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${esc(m.message_id)}" title="View-only demo: revealing burn-on-read messages is disabled" disabled>Reveal message</button>
        </div>`;
      }
      return `
        <div class="burn-card sealed-card" data-burn="${esc(m.message_id)}">
          <span class="file-icon icon-warning">${U.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong class="text-warning">Burn-on-read message</strong>
            </div>
            <div class="file-info mt-1">${U.timeAgo(m.created_at)} · Sealed under the case envelope</div>
            <div class="file-info">A one-time message from the reporter is waiting. It becomes unreadable after you open it once.</div>
          </div>
          <button class="btn btn-danger" data-reveal="${esc(m.message_id)}">Reveal message</button>
        </div>`;
    }
    if (isUnlocked && m.burn_after_read && m.consumed_at && !m._plaintext) {
      return `
        <div class="sealed-card dim">
          <span class="file-icon">${U.icon("flame")}</span>
          <div class="flex-1">
            <div class="row row-tight">
              <strong>${sender}</strong>
              <span class="badge badge-danger"><span class="dot"></span> Consumed</span>
            </div>
            <div class="file-info mt-1">${U.timeAgo(m.created_at)}</div>
            <div class="file-info">This one-time message was opened and is no longer readable.</div>
          </div>
        </div>`;
    }
    return `
      <div class="sealed-card" data-searchable>
        <span class="file-icon">${U.icon("lock")}</span>
        <div class="flex-1">
          <div class="row row-tight">
            <strong>${sender}</strong>
            ${m.burn_after_read ? `<span class="badge ${m.consumed_at ? "badge-danger" : "badge-warning"}"><span class="dot"></span> ${m.consumed_at ? "Consumed" : "Burn-on-read"}</span>` : ""}
            <span class="field-hint">${U.timeAgo(m.created_at)}</span>
          </div>
          <div class="file-info mt-1">Sealed under the case envelope · AES-256-GCM v${m.crypto_version || 1}</div>
        </div>
      </div>`;
  }

  function wsCaseConversation(ws, data, onUpdate) {
    if (!Array.isArray(data.messages)) data.messages = [];
    const messages = data.messages;
    const hasEnvelope = data.envelope && data.envelope.wrapped_dek;
    const demoReadOnly = !!(session && session.is_demo);
    const canWrite = data.permission !== "read" && !demoReadOnly;
    let dek = data._dek || null;
    const unlockedAtStart = !!dek;

    function renderMessages() {
      const thread = ws.querySelector("#inv-thread");
      if (!thread) return;
      const isUnlocked = !!dek;
      thread.innerHTML = messages.length
        ? messages.map((m) => sealedMsgCard(m, isUnlocked)).join("")
        : emptyState(U.icon("edit"), "No messages yet", demoReadOnly ? "" : "Send a message below to start the conversation.");
      thread.querySelectorAll("[data-reveal]").forEach((btn) => btn.addEventListener("click", async () => {
        if (session && session.is_demo) { U.toast("The demo account is view-only.", "error"); return; }
        const id = btn.dataset.reveal;
        const msg = messages.find((m) => m.message_id === id);
        if (!msg || !dek) return;
        const label = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Revealing…";
        /* Spend the one-time read on the vault FIRST. If that call fails the
           message is still waiting on the server, so the card stays sealed. */
        let consumed = null;
        try {
          consumed = await apiFetch(`/api/v1/investigator/cases/${encodeURIComponent(data.case_id)}/messages/${encodeURIComponent(id)}/consume`, { method: "POST" });
        } catch (e) {
          btn.disabled = false;
          btn.textContent = label;
          U.toast("Couldn't reveal: " + U.errText(e, "the vault didn't respond") + ". The message is still sealed.", "error");
          return;
        }
        let plaintext = null;
        try {
          const ciphertext = consumed && consumed.ciphertext ? consumed.ciphertext : "";
          const nonce = consumed && consumed.nonce ? consumed.nonce : "";
          const tag = consumed && consumed.tag ? consumed.tag : "";
          const aad = consumed && consumed.aad ? consumed.aad : "";
          const parsed = aad ? C.parseObjectAad(C.hexToBytes(aad)) : null;
          if (parsed && ciphertext && nonce && tag) {
            const pt = await C.decryptObject(dek, parsed.purpose, parsed.objectId, C.hexToBytes(ciphertext), C.hexToBytes(nonce), C.hexToBytes(tag), parsed.version);
            plaintext = C.toUtf8(pt);
          }
        } catch (_) { plaintext = null; }
        msg.consumed_at = new Date().toISOString();
        msg._plaintext = plaintext;
        renderMessages();
        U.toast(plaintext === null ? "Message consumed, but it could not be decrypted." : "Message revealed. It is now unreadable to everyone.", "warning");
      }));
    }

    ws.innerHTML = `
      <div class="card card-pad">
        ${hasEnvelope ? `
        <form id="inv-unlock-panel" novalidate ${unlockedAtStart ? "hidden" : ""}>
          <div class="alert alert-info alert-spaced">
            <span class="icon">${U.icon("lock")}</span>
            <div class="alert-body">
              <span class="alert-title">Unlock conversation</span>
              <span>Enter your vault passphrase (accounts created before invite sign-up use their sign-in password) to open your recipient envelope. If this case uses the reporter's case code instead, enter that code. Decryption happens in your browser; the vault never sees plaintext.</span>
            </div>
          </div>
          <div class="field field-spaced">
            <label for="inv-recovery">Your vault passphrase, password, or the reporter's case code</label>
            <div class="secret-input">
              <input class="input mono" id="inv-recovery" type="password" placeholder="Your vault passphrase, password, or the reporter's case code" autocomplete="off" spellcheck="false" aria-describedby="inv-recovery-hint inv-recovery-error" />
              <button class="btn-icon" type="button" data-secret-toggle="inv-recovery" aria-label="Show password or case code">${U.icon("eye")}</button>
            </div>
            <p class="field-hint" id="inv-recovery-hint">Your vault passphrase or password opens your recipient envelope. The reporter's case code is the fallback. All stay on this device.</p>
            <p class="field-error" id="inv-recovery-error" role="alert"></p>
          </div>
          <div class="alert alert-danger alert-spaced hidden" id="inv-unlock-alert" role="alert">
            <span class="icon">${U.icon("alert")}</span>
            <div class="alert-body">
              <span class="alert-title">Could not unlock this case</span>
              <span id="inv-unlock-alert-text"></span>
            </div>
          </div>
          <button class="btn btn-primary" id="inv-unlock" type="submit">${U.icon("lock")} Decrypt conversation</button>
        </form>
        ` : `
        <div class="alert alert-warning alert-spaced">
          <span class="icon">${U.icon("alert")}</span>
          <div class="alert-body">
            <span class="alert-title">No envelope</span>
            <span>No envelope has been issued to you for this case, so it cannot be decrypted yet. Ask a security admin to seal an envelope to your recipient key.</span>
          </div>
        </div>`}
        <div class="thread" id="inv-thread">
          ${messages.length ? messages.map((m) => sealedMsgCard(m, unlockedAtStart)).join("") : emptyState(U.icon("edit"), "No messages yet", demoReadOnly ? "" : "Send a message below to start the conversation.")}
        </div>
        ${hasEnvelope ? (canWrite ? `
        <div class="composer mt-4">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="${unlockedAtStart ? "Write a message… (sealed on your device before sending)" : "Unlock the conversation to write a message"}" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${U.icon("lock")} <span>${unlockedAtStart ? "Sealed locally · Ctrl+Enter to send" : "Unlock the conversation to write a message"}</span></div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="inv-burn" type="button" title="Send as burn-on-read" disabled>${U.icon("flame")} Burn-on-read</button>
              <button class="btn btn-primary" id="inv-send" type="button" disabled>${U.icon("edit")} Send</button>
            </div>
          </div>
        </div>` : demoReadOnly ? `
        <div class="composer mt-4" data-demo-locked="true">
          <label for="inv-msg" class="sr-only">Message to reporter</label>
          <textarea class="input" id="inv-msg" rows="2" placeholder="View-only demo account" aria-describedby="inv-composer-note" disabled></textarea>
          <div class="composer-toolbar">
            <div class="composer-note" id="inv-composer-note">${U.icon("lock")} <span>View-only demo: sending messages and burn-on-read are disabled.</span></div>
            <div class="row-tight">
              <button class="btn btn-secondary" id="inv-burn" type="button" title="View-only demo: burn-on-read is disabled" disabled>${U.icon("flame")} Burn-on-read</button>
              <button class="btn btn-primary" id="inv-send" type="button" disabled>${U.icon("edit")} Send</button>
            </div>
          </div>
        </div>` : `
        <div class="alert alert-info alert-top">
          <span class="icon">${U.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Read-only access</span>
            <span>You can read this case, but you can't send messages. Ask an admin for write access.</span>
          </div>
        </div>`) : ""}
      </div>`;

    U.secretToggles(ws);

    if (hasEnvelope) {
      const unlockBtn = ws.querySelector("#inv-unlock");
      const unlockForm = ws.querySelector("#inv-unlock-panel");
      const recoveryInput = ws.querySelector("#inv-recovery");
      const recoveryError = ws.querySelector("#inv-recovery-error");
      const unlockAlert = ws.querySelector("#inv-unlock-alert");
      const unlockAlertText = ws.querySelector("#inv-unlock-alert-text");
      const msgInput = ws.querySelector("#inv-msg");
      const sendBtn = ws.querySelector("#inv-send");
      const composerNote = ws.querySelector("#inv-composer-note span");
      const unlockBtnHtml = unlockBtn ? unlockBtn.innerHTML : "";
      const setComposerState = (unlocked) => {
        if (!msgInput) return;
        const allow = unlocked && !demoReadOnly;
        msgInput.disabled = !allow;
        if (sendBtn) sendBtn.disabled = !allow;
        const b = ws.querySelector("#inv-burn");
        if (b) b.disabled = !allow;
        if (demoReadOnly) {
          msgInput.placeholder = "View-only demo account";
          if (composerNote) composerNote.textContent = "View-only demo: sending messages and burn-on-read are disabled.";
        } else {
          msgInput.placeholder = unlocked ? "Write a message… (sealed on your device before sending)" : "Unlock the conversation to write a message";
          if (composerNote) composerNote.textContent = unlocked ? "Sealed locally · Ctrl+Enter to send" : "Unlock the conversation to write a message";
        }
      };
      setComposerState(unlockedAtStart);
      const clearUnlockErrors = () => {
        if (recoveryInput) {
          recoveryInput.closest(".field").classList.remove("invalid");
          recoveryInput.setAttribute("aria-invalid", "false");
        }
        if (recoveryError) recoveryError.textContent = "";
        if (unlockAlert) unlockAlert.classList.add("hidden");
        if (unlockAlertText) unlockAlertText.textContent = "";
      };
      const showUnlockError = (message) => {
        if (unlockAlert && unlockAlertText) {
          unlockAlertText.textContent = message;
          unlockAlert.classList.remove("hidden");
        }
      };
      const restoreUnlockButton = () => {
        if (!unlockBtn) return;
        U.setLoading(unlockBtn, false);
        unlockBtn.innerHTML = raw(unlockBtnHtml);
      };
      const failUnlock = (message, focusField) => {
        restoreUnlockButton();
        showUnlockError(message);
        if (focusField && recoveryInput) recoveryInput.focus();
      };
      if (recoveryInput) recoveryInput.addEventListener("input", clearUnlockErrors);

      if (unlockForm) unlockForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const secret = recoveryInput.value.trim();
        clearUnlockErrors();
        if (!secret) {
          recoveryInput.closest(".field").classList.add("invalid");
          recoveryInput.setAttribute("aria-invalid", "true");
          if (recoveryError) recoveryError.textContent = "Enter your password or the reporter's case code.";
          recoveryInput.focus();
          return;
        }
        const envAlg = String((data.envelope && data.envelope.algorithm) || "");
        const hasHybridEnvelope = envAlg.startsWith("hybrid-");
        if (hasHybridEnvelope && window.VeilPQ && window.VeilPQ.ENVELOPE_ALGORITHMS.indexOf(envAlg) < 0) {
          failUnlock("This case uses an envelope algorithm this build does not support. Update the page and try again.", true);
          return;
        }
        const caseCodeEnv = data.reporter_envelope && data.reporter_envelope.wrapped_dek
          ? data.reporter_envelope
          : (!hasHybridEnvelope && data.envelope && data.envelope.wrapped_dek ? data.envelope : null);
        U.setLoading(unlockBtn, true);
        unlockBtn.textContent = "Decrypting…";
        try {
          const PQ = window.VeilPQ;
          let unlocked = null;
          /* 1) Preferred path: open the investigator's own recipient envelope
                with the password (wrapped private seeds stored server-side as
                ciphertext). The server never sees the password or the seeds. */
          if (PQ && hasHybridEnvelope) {
            try {
              const cfg = await apiFetch("/api/v1/config").catch(() => ({}));
              const kr = await apiFetch("/api/v1/investigator/keys/recipient");
              const key = kr && kr.key;
              if (key) {
                const kemPub = C.hexToBytes(key.mlkem_public_key);
                const dsaPub = C.hexToBytes(key.mldsa_public_key);
                const xPub = C.hexToBytes(key.x25519_public_key);
                const sig = C.hexToBytes(key.root_signature);
                /* Verify against the root PINNED in the client bundle, not the
                   one the server sent in this response. */
                const anchor = window.VeilTrustAnchor || {};
                const pinnedRootHex = anchor.orgRootPublicKeyHex || "";
                const rootPub = pinnedRootHex ? C.hexToBytes(pinnedRootHex) : null;
                const rootMatches = !kr.root_public_key ||
                  String(kr.root_public_key).toLowerCase() === pinnedRootHex.toLowerCase();
                const keyAlg = String(key.algorithm || "");
                if (keyAlg !== PQ.RECIPIENT_ALGORITHM_V1 && keyAlg !== PQ.RECIPIENT_ALGORITHM_V2) {
                  throw unlockSecurityError("This build does not support the algorithm of your recipient key.");
                }
                const expectedKeyAlg = envAlg === PQ.ENVELOPE_ALGORITHM_V2 ? PQ.RECIPIENT_ALGORITHM_V2 : PQ.RECIPIENT_ALGORITHM_V1;
                if (keyAlg !== expectedKeyAlg) {
                  throw unlockSecurityError("This case was sealed to a different recipient key. Your current key cannot open it.");
                }
                if (rootPub && rootMatches && PQ.verifyRecipientKey(rootPub, sig, key.investigator_id, kemPub, dsaPub, xPub, keyAlg)) {
                  /* Accounts created through invite sign-up wrap the primary
                     vault with a vault passphrase (random salt, stored in
                     vault_wrap_meta). Older keys carry no metadata and are
                     still wrapped with the sign-in password. */
                  const vaultMeta = (key && key.vault_wrap_meta) || {};
                  let wrapKey;
                  let wrapAad;
                  if (vaultMeta.kdf === PQ.VAULT_KDF) {
                    wrapKey = await PQ.deriveVaultWrapKey(secret, vaultMeta.salt);
                    wrapAad = C.toBytes(PQ.VAULT_AAD);
                  } else if (vaultMeta.kdf) {
                    throw unlockSecurityError("This build does not support how your vault was wrapped.");
                  } else {
                    wrapKey = await PQ.deriveSecretWrapKey(secret, (cfg && cfg.case_code_salt) || "", key.investigator_id);
                    wrapAad = C.toBytes("veildrop-recipient-seeds|v1");
                  }
                  const wblob = C.hexToBytes(key.wrapped_private_key);
                  const wNonce = wblob.slice(0, 12);
                  const wTag = wblob.slice(wblob.length - 16);
                  const wCt = wblob.slice(12, wblob.length - 16);
                  const seedsPlain = await C.aesGcmDecrypt(wrapKey, wCt, wNonce, wTag, wrapAad);
                  const seeds = PQ.unpackPrivateSeeds(seedsPlain);
                  const blob = C.hexToBytes(data.envelope.wrapped_dek);
                  const xCt = blob.slice(0, PQ.X25519_PUBLIC_SIZE);
                  const kemCt = blob.slice(PQ.X25519_PUBLIC_SIZE, PQ.X25519_PUBLIC_SIZE + PQ.MLKEM_CIPHERTEXT_SIZE);
                  const wrappedDek = blob.slice(PQ.X25519_PUBLIC_SIZE + PQ.MLKEM_CIPHERTEXT_SIZE);
                  let material;
                  if (seeds.version === 2) {
                    material = { xwingSeed: seeds.xwingSeed };
                  } else {
                    material = { kemSecretKey: PQ.mlKemKeygen(seeds.kemSeed).secretKey, xSeed: seeds.xSeed };
                  }
                  const shared = PQ.hybridDecapsulateFor(envAlg, kemCt, xCt, material);
                  unlocked = await C.unwrapDek(shared, wrappedDek);
                } else {
                  throw unlockSecurityError("Your recipient key did not pass org-root verification.");
                }
              }
            } catch (err) {
              if (err && err.security) throw err;
              unlocked = null;
            }
          }
          /* 2) Fallback for cases sealed to the reporter's case code. */
          if (!unlocked) {
            const words = PQ ? PQ.parseCode(secret) : null;
            const isHexSecret = /^[0-9a-fA-F]{64}$/.test(secret);
            if (caseCodeEnv && (words || isHexSecret)) {
              let kek;
              if (words) {
                const cfg = await apiFetch("/api/v1/config").catch(() => ({}));
                kek = (await PQ.deriveCaseKeys(words, (cfg && cfg.case_code_salt) || "")).kek;
              } else {
                kek = await C.deriveKek(C.hexToBytes(secret.toLowerCase()));
              }
              unlocked = await C.unwrapDek(kek, C.hexToBytes(caseCodeEnv.wrapped_dek));
            } else if (!hasHybridEnvelope) {
              failUnlock("This case opens only with the reporter's 7-word case code. Check the code and try again.", true);
              return;
            } else {
              throw new Error("unlock failed");
            }
          }
          dek = unlocked;
          data._dek = dek;
          for (const m of messages) {
            if (!m.aad || m._plaintext) continue;
            // A reporter's unconsumed burn-on-read message must only be decrypted
            // by an explicit Reveal, or the one-time guarantee is meaningless.
            if (m.burn_after_read && m.sender_type === "reporter" && !m.consumed_at) continue;
            try {
              const parsed = C.parseObjectAad(C.hexToBytes(m.aad));
              if (!parsed) { m._plaintext = null; continue; }
              const pt = await C.decryptObject(dek, parsed.purpose, parsed.objectId, C.hexToBytes(m.ciphertext), C.hexToBytes(m.nonce), C.hexToBytes(m.tag), parsed.version);
              m._plaintext = C.toUtf8(pt);
            } catch (_) { m._plaintext = null; }
          }
          renderMessages();
          if (unlockForm) unlockForm.hidden = true;
          setComposerState(true);
          restoreUnlockButton();
          U.toast("Conversation decrypted.", "success");
        } catch (err) {
          const msg = err && err.security
            ? err.message
            : err && err.status
            ? U.errText(err, "The case could not be unlocked. Try again.")
            : !hasHybridEnvelope && caseCodeEnv
              ? "This case opens only with the reporter's 7-word case code. Check the code and try again."
              : "That password or case code didn't unlock this case.";
          failUnlock(msg, true);
        }
      });

      if (sendBtn) {
        const finishSend = async (burn) => {
          if (demoReadOnly) { U.toast("The demo account is view-only.", "error"); return; }
          if (!dek) { U.toast("Unlock the conversation first.", "error"); return; }
          const text = (msgInput.value || "").trim();
          if (!text) return;
          sendBtn.disabled = true;
          const burnBtn = ws.querySelector("#inv-burn");
          if (burnBtn) burnBtn.disabled = true;
          try {
            const objectId = "msg-" + C.uuid();
            const enc = await C.encryptObject(dek, "message", objectId, C.toBytes(text));
            const aadHex = C.bytesToHex(C.objectAad("message", objectId));
            const fd = new FormData();
            fd.append("envelope", JSON.stringify({
              version: 1,
              suite_id: "veildrop-message-aes256gcm-v1",
              nonce: C.bytesToHex(enc.nonce),
              tag: C.bytesToHex(enc.tag),
              aad: aadHex,
              ciphertext: C.bytesToHex(enc.ciphertext),
              crypto_version: 1,
            }));
            fd.append("burn_after_read", String(burn));
            const result = await apiFetch(`/api/v1/investigator/cases/${encodeURIComponent(data.case_id)}/messages`, { method: "POST", body: fd });
            messages.push({
              message_id: result.message_id,
              sender_type: "investigator",
              ciphertext: C.bytesToHex(enc.ciphertext),
              nonce: C.bytesToHex(enc.nonce),
              tag: C.bytesToHex(enc.tag),
              aad: aadHex,
              crypto_version: 1,
              burn_after_read: burn,
              consumed_at: null,
              created_at: result.created_at,
              _plaintext: text,
            });
            renderMessages();
            if (typeof onUpdate === "function") onUpdate();
            msgInput.value = "";
            if (burn) {
              U.openDialog(`
                <div class="dialog-header"><h2>Sent as burn-on-read</h2><button class="btn-icon" data-dlg-close aria-label="Close">${U.icon("x")}</button></div>
                <div class="dialog-body"><p>Your message is sealed. After one read the vault clears its encrypted payload and it cannot be recalled.</p></div>
                <div class="dialog-footer"><button class="btn btn-primary" data-dlg-close>Done</button></div>`);
            }
            U.toast(burn ? "Sent as burn-on-read." : "Message sent.", "success");
          } catch (e) {
            if (e && (e.status === 401 || e.detail?.includes("Session") || e.detail?.includes("session"))) {
              U.toast("Session expired. Refresh the page and log in again.", "error");
            } else {
              U.toast(U.errText(e, "Failed to send message."), "error");
            }
          } finally {
            if (dek) setComposerState(true);
          }
        };

        sendBtn.addEventListener("click", () => finishSend(false));

        const burnBtn = ws.querySelector("#inv-burn");
        if (burnBtn) {
          burnBtn.addEventListener("click", () => {
            if (demoReadOnly) { U.toast("The demo account is view-only.", "error"); return; }
            if (!dek) { U.toast("Unlock the conversation first.", "error"); return; }
            const text = (msgInput.value || "").trim();
            if (!text) { U.toast("Write a message first.", "error"); return; }
            const { overlay, close } = U.openDialog(`
              <div class="dialog-header"><h2>Send burn-on-read?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${U.icon("x")}</button></div>
              <div class="dialog-body">
                <p>This message becomes unreadable immediately after the reporter opens it once. It cannot be retrieved afterwards.</p>
              </div>
              <div class="dialog-footer">
                <button class="btn btn-ghost" data-dlg-close>Cancel</button>
                <button class="btn btn-danger" data-confirm-burn>${U.icon("flame")} Confirm burn-on-read</button>
              </div>`);
            overlay.querySelector("[data-confirm-burn]").addEventListener("click", () => { close(); finishSend(true); });
            overlay.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", () => close()));
          });
        }

        msgInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); finishSend(false); }
        });
      }
    }
  }

  function wsCaseEvidence(ws, data) {
    const evidence = data.evidence || [];
    ws.innerHTML = `
      <div class="card card-pad">
        <div class="alert alert-info alert-spaced">
          <span class="icon">${U.icon("lock")}</span>
          <div class="alert-body">
            <span class="alert-title">Encrypted evidence</span>
            <span>Files are encrypted on the reporter's device. Unlock the case on the Conversation tab with your password or the reporter's case code to decrypt a file in your browser. You can also download the sealed ciphertext copy.</span>
          </div>
        </div>
        <div class="evidence-grid">
          ${evidence.length ? evidence.map((f) => `
            <button type="button" class="card card-clickable ev-item ev-item-btn" data-evidence="${esc(f.evidence_id)}" data-searchable>
              <span class="row">
                <span class="file-icon">${U.icon("file")}</span>
                <span class="file-meta">
                  <span class="file-name">${esc(contentTypeLabel(f.content_type))} · ${esc(String(f.evidence_id || "").slice(0, 8))}</span>
                  <span class="file-info"><span>${fmtSize(f.original_size)} original</span><span>${fmtSize(f.encrypted_size)} sealed</span></span>
                </span>
              </span>
              <span class="file-info"><span>${f.available === false ? "This file is no longer stored on this server" : `Uploaded ${U.timeAgo(f.created_at)} · sealed`}</span></span>
            </button>`).join("") : emptyState(U.icon("file"), "No evidence", "Encrypted files for this case appear here.")}
        </div>
      </div>`;

    ws.querySelectorAll(".ev-item").forEach((el) => el.addEventListener("click", async () => {
      const id = el.dataset.evidence;
      const f = evidence.find((x) => String(x.evidence_id) === id);
      if (!f) return;
      const { overlay, close } = U.openDialog(`
        <div class="dialog-header"><h2>Evidence detail</h2><button class="btn-icon" data-dlg-close aria-label="Close">${U.icon("x")}</button></div>
        <div class="dialog-body">
          <div class="kv">
            <div class="kv-row"><span class="kv-label">Type</span><span class="kv-value">${esc(contentTypeLabel(f.content_type))}</span></div>
            <div class="kv-row"><span class="kv-label">Evidence ID</span><span class="kv-value mono">${esc(f.evidence_id)}</span></div>
            <div class="kv-row"><span class="kv-label">Original size</span><span class="kv-value">${fmtSize(f.original_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Sealed size</span><span class="kv-value">${fmtSize(f.encrypted_size)}</span></div>
            <div class="kv-row"><span class="kv-label">Content type</span><span class="kv-value">${esc(f.content_type || "application/octet-stream")}</span></div>
            <div class="kv-row"><span class="kv-label">Uploaded</span><span class="kv-value">${U.formatDateTime(f.created_at)}</span></div>
            <div class="kv-row"><span class="kv-label">Vault object</span><span class="kv-value mono">${esc(f.object_key || "—")}</span></div>
          </div>
          ${f.available === false
            ? `<p class="field-hint mt-4">${U.icon("alert")} This file is no longer stored on this server</p>`
            : data._dek ? "" : `<p class="field-hint mt-4">${U.icon("lock")} Unlock the case on the Conversation tab to decrypt files.</p>`}
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Close</button>
          <button class="btn btn-secondary" id="ev-download"${f.available === false ? " disabled" : ""}>${U.icon("download")} Download sealed copy</button>
          <button class="btn btn-primary" id="ev-decrypt" disabled>${U.icon("lock")} Decrypt &amp; view</button>
        </div>`);
      overlay.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", () => close()));
      const downloadBtn = overlay.querySelector("#ev-download");
      const downloadLabel = downloadBtn.innerHTML;
      downloadBtn.addEventListener("click", async () => {
        if (f.available === false) return;
        downloadBtn.disabled = true;
        downloadBtn.textContent = "Downloading…";
        try {
          const blob = await apiFetch(`/api/v1/investigator/cases/${encodeURIComponent(data.case_id)}/evidence/${encodeURIComponent(id)}`);
          const bytes = (blob.encrypted_data && blob.encrypted_data.match(/.{1,2}/g)) || [];
          const arr = new Uint8Array(bytes.map((h) => parseInt(h, 16)));
          const out = new Blob([arr], { type: "application/octet-stream" });
          const a = document.createElement("a");
          const url = URL.createObjectURL(out);
          a.href = url;
          const sealedName = (f.object_key || "evidence").split("/").pop();
          a.download = sealedName.endsWith(".enc") ? sealedName : sealedName + ".enc";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          U.toast("Sealed ciphertext copy downloaded.", "success");
        } catch (err) {
          U.toast(U.errText(err, "Download failed."), "error");
        } finally {
          downloadBtn.disabled = false;
          downloadBtn.innerHTML = raw(downloadLabel);
        }
      });
      const decryptBtn = overlay.querySelector("#ev-decrypt");
      if (data._dek && f.available !== false) {
        decryptBtn.disabled = false;
        const decryptLabel = decryptBtn.innerHTML;
        decryptBtn.addEventListener("click", async () => {
          decryptBtn.disabled = true;
          decryptBtn.textContent = "Decrypting…";
          try {
            const res = await apiFetch(`/api/v1/investigator/cases/${encodeURIComponent(data.case_id)}/evidence/${encodeURIComponent(id)}`);
            let meta = res.crypto_metadata;
            if (typeof meta === "string") { try { meta = JSON.parse(meta); } catch (_) { meta = {}; } }
            meta = meta || {};
            const objectId = meta.file_id || meta.object_key || f.object_key || "";
            if (!objectId) throw new Error("Evidence object id missing from metadata");
            const bytes = await C.decryptFileAny(data._dek, objectId, C.hexToBytes(res.encrypted_data));
            let ext = invExtFor(f.content_type);
            if (ext === ".bin") ext = invSniffExt(bytes);
            const name = "veildrop-evidence-" + id.slice(0, 8) + ext;
            invSaveBytes(bytes, name, f.content_type || "application/octet-stream");
            U.toast("Evidence decrypted and downloaded.", "success");
          } catch (err) {
            U.toast(U.errText(err, "Could not decrypt the evidence. Check the case code and try again."), "error");
          } finally {
            decryptBtn.disabled = false;
            decryptBtn.innerHTML = raw(decryptLabel);
          }
        });
      }
    }));
  }

  function invExtFor(contentType) {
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

  function invSniffExt(bytes) {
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

  function invSaveBytes(bytes, filename, contentType) {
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

  function wsCaseSecurity(ws, data) {
    ws.innerHTML = `
      <div class="grid g2">
        <div class="card">
          <div class="card-header"><h2>Envelope</h2><span class="sec-badge ${data.envelope ? "verified" : ""}">${data.envelope ? U.icon("check") + " Issued" : U.icon("alert") + " Not issued"}</span></div>
          <div class="card-body">
            ${data.envelope ? `
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Algorithm</span><span class="kv-value mono">${esc(data.envelope.algorithm)}</span></div>
                <div class="kv-row"><span class="kv-label">Key version</span><span class="kv-value mono">v${data.envelope.key_version}</span></div>
                <div class="kv-row"><span class="kv-label">Wrapped DEK</span><span class="kv-value mono">${esc(String(data.envelope.wrapped_dek || "").slice(0, 24))}…</span></div>
                <div class="kv-row"><span class="kv-label">Crypto version</span><span class="kv-value mono">v${data.crypto_version}</span></div>
              </div>
              <p class="field-hint mt-4">${U.icon("lock")} Your envelope lets you unwrap the case data key in your browser using your password or the reporter's case code. Enter it on the Conversation tab to decrypt messages.</p>` : `
              <p class="field-hint">No envelope has been issued to you for this case yet. Ask a security admin to seal an envelope to your recipient key.</p>`}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2>Handling</h2><span class="sec-badge verified">${U.icon("shield")} Sealed</span></div>
          <div class="card-body">
            <div class="kv">
              <div class="kv-row"><span class="kv-label">Storage</span><span class="kv-value">Ciphertext only</span></div>
              <div class="kv-row"><span class="kv-label">Reporter meta</span><span class="kv-value">${data.reporter_meta ? esc(JSON.stringify(data.reporter_meta)) : "None"}</span></div>
              <div class="kv-row"><span class="kv-label">Message count</span><span class="kv-value">${(data.messages || []).length}</span></div>
              <div class="kv-row"><span class="kv-label">Evidence files</span><span class="kv-value">${(data.evidence || []).length}</span></div>
            </div>
          </div>
        </div>
      </div>`;
  }

  /* ---------- Security ---------- */
  async function paintSecurity(host) {
    host.innerHTML = `<div class="card card-pad">${U.skeleton(5)}</div>`;
    let p;
    try {
      p = await apiFetch("/api/v1/investigator/policy");
    } catch (err) {
      if (err.status === 401) { signOut(); return; }
      host.innerHTML = `
        <div class="page">
          <div class="card card-pad">
            ${emptyState(U.icon("alert"), "Couldn't load policy", esc(U.errText(err, "The vault is unreachable. Try again.")))}
          </div>
        </div>`;
      return;
    }

    const cryptoName = p.crypto_active_suite || SUITE_BY_VERSION[p.crypto_active_version] || ("crypto suite v" + p.crypto_active_version);

    host.innerHTML = `
      <div class="page">
        <div class="page-head"><div><h1>Security</h1><p class="page-sub">Operational policy served by the vault.</p></div></div>

        <div class="posture">
          <span class="posture-icon">${U.icon("shield")}</span>
          <div>
            <h2>Vault-managed policy</h2>
            <p>Session, retention, crypto, and upload limits for this workspace.</p>
          </div>
          <div class="posture-meta">
            <div class="posture-stat"><strong>v${p.crypto_active_version}</strong><span>crypto version</span></div>
            <div class="posture-stat"><strong>${p.session_expire_minutes}m</strong><span>session expiry</span></div>
            <div class="posture-stat"><strong>${p.session_idle_minutes}m</strong><span>idle timeout</span></div>
          </div>
        </div>

        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Envelope policy</h2><span class="sec-badge verified">${U.icon("check")} Active</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Active crypto version</span><span class="kv-value mono">v${p.crypto_active_version}</span></div>
                <div class="kv-row"><span class="kv-label">Active suite</span><span class="kv-value mono">${esc(cryptoName)}</span></div>
                <div class="kv-row"><span class="kv-label">Default retention</span><span class="kv-value">${p.retention.default_case_ttl_days} days</span></div>
                <div class="kv-row"><span class="kv-label">Max retention</span><span class="kv-value">${p.retention.max_case_ttl_days} days</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Sessions</h2><span class="sec-badge verified">${U.icon("check")} Server-validated</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Expiration</span><span class="kv-value">${p.session_expire_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Idle timeout</span><span class="kv-value">${p.session_idle_minutes} minutes</span></div>
                <div class="kv-row"><span class="kv-label">Password hash</span><span class="kv-value mono">${esc(argon2Label(p.argon2))}</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Upload limits</h2><span class="sec-badge verified">${U.icon("check")} Enforced</span></div>
            <div class="card-body">
              <div class="kv">
                <div class="kv-row"><span class="kv-label">Max file size</span><span class="kv-value">${fmtSize(p.limits.max_upload_size)}</span></div>
                <div class="kv-row"><span class="kv-label">Max files per case</span><span class="kv-value">${p.limits.max_files_per_case}</span></div>
                <div class="kv-row"><span class="kv-label">Case creation rate</span><span class="kv-value">${p.rate_limits.case_creation_per_min} / min</span></div>
                <div class="kv-row"><span class="kv-label">Auth attempts</span><span class="kv-value">${p.rate_limits.auth_per_min} / min per IP</span></div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Passkey enrollment</h2><span class="badge badge-success">In Settings</span></div>
            <div class="card-body stack-sm">
              <p class="field-hint">Add your passkey in Settings. Password sign-in stays as recovery.</p>
              <div><a class="btn btn-secondary" href="#/investigator/settings">Open settings</a></div>
            </div>
          </div>
        </div>
      </div>`;
  }

  /* ---------- Audit ---------- */
  const AUDIT_SEV = {
    critical: { label: "Critical", cls: "badge-danger" },
    warning: { label: "Warning", cls: "badge-warning" },
    info: { label: "Info", cls: "badge-outline" },
  };

  async function paintAudit(host) {
    host.innerHTML = `<div class="card card-pad">${U.skeleton(5)}</div>`;
    let events;
    try {
      const res = await apiFetch("/api/v1/investigator/audit?limit=200");
      events = (res.events || []).filter((e) => e.event_id);
    } catch (err) {
      if (err.status === 401) { signOut(); return; }
      host.innerHTML = `
        <div class="page">
          <div class="card card-pad">
            ${emptyState(U.icon("alert"), "Couldn't load the audit log", esc(U.errText(err, "The vault is unreachable. Try again.")))}
          </div>
        </div>`;
      return;
    }

    let sev = "all";
    const types = [...new Set(events.map((e) => e.event_type))].sort();

    const apply = () => {
      let rows = events.slice();
      if (sev !== "all") rows = rows.filter((a) => a.severity === sev);
      host.querySelectorAll(".filter-chip").forEach((ch) => { ch.setAttribute("aria-pressed", String(ch.dataset.value === sev)); });
      host.querySelector("#audit-count").textContent = `${rows.length} events`;
      host.querySelector("#audit-tbody").innerHTML = rows.map((a) => {
        const s = AUDIT_SEV[a.severity] || AUDIT_SEV.info;
        const hash = a.event_hash ? String(a.event_hash).slice(0, 10) + "…" : "—";
        return `
          <tr data-audit="${esc(a.event_id)}">
            <td data-label="Time" class="cell-secondary">${U.formatDateTime(a.created_at)}</td>
            <td data-label="Severity"><span class="badge ${s.cls}"><span class="dot"></span> ${s.label}</span></td>
            <td data-label="Event"><span class="mono">${esc(a.event_type)}</span></td>
            <td data-label="Target" class="cell-secondary">${esc(a.case_id || "—")}</td>
            <td data-label="Actor" class="cell-secondary"><span class="mono">${esc(a.investigator_id ? a.investigator_id.slice(0, 8) + "…" : "system")}</span></td>
            <td data-label="Hash" class="cell-secondary"><span class="mono">${esc(hash)}</span></td>
            <td data-label="Details" class="table-actions">
              <button class="btn-icon" type="button" data-audit-open="${esc(a.event_id)}" aria-label="Open event ${esc(a.event_type)}">${U.icon("arrow")}</button>
            </td>
          </tr>`;
      }).join("") || `<tr><td colspan="7"><section class="empty"><div class="empty-icon">${U.icon("clock")}</div><h2>No events match</h2><p>Try clearing a filter.</p></section></td></tr>`;
      host.querySelectorAll("[data-audit]").forEach((tr) => tr.addEventListener("click", (e) => {
        if (e.target.closest("button, a")) return;
        const a = events.find((x) => String(x.event_id) === tr.dataset.audit);
        if (a) openAuditDrawer(a);
      }));
      host.querySelectorAll("[data-audit-open]").forEach((btn) => btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const a = events.find((x) => String(x.event_id) === btn.dataset.auditOpen);
        if (a) openAuditDrawer(a);
      }));
    };

    host.innerHTML = `
      <div class="page">
        <div class="page-head">
          <div><h1>Audit log</h1><p class="page-sub">Tamper-evident events from the vault. Your own events and events on cases assigned to you.</p></div>
          <button class="btn btn-secondary" data-action="export">${U.icon("download")} Export CSV</button>
        </div>

        <div class="card">
          <div class="card-toolbar">
            <div class="filter-chips" role="group" aria-label="Filter by severity">
              <button class="filter-chip" data-value="all" aria-pressed="true">All</button>
              ${Object.entries(AUDIT_SEV).map(([k, v]) => `<button class="filter-chip" data-value="${k}" aria-pressed="false">${v.label}</button>`).join("")}
            </div>
            <div class="row">
              <span class="badge badge-outline" id="audit-count"></span>
            </div>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Time</th><th>Severity</th><th>Event</th><th>Target</th><th>Actor</th><th>Hash</th><th class="table-actions">Details</th></tr></thead>
              <tbody id="audit-tbody"></tbody>
            </table>
          </div>
          <div class="card-foot">
            <span class="row row-tight">${U.icon("lock")} Each event carries a SHA-256 content hash</span>
          </div>
        </div>
      </div>`;

    host.querySelectorAll(".filter-chip").forEach((ch) => ch.addEventListener("click", () => { sev = ch.dataset.value; apply(); }));
    host.querySelector('[data-action="export"]').addEventListener("click", () => {
      const head = "timestamp,severity,event_type,case_id,investigator_id,event_hash";
      const lines = events.map((e) => [e.created_at, e.severity, e.event_type, e.case_id || "", e.investigator_id || "", e.event_hash || ""]
        .map((v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"').join(","));
      const blob = new Blob([head + "\n" + lines.join("\n")], { type: "text/csv" });
      const a = document.createElement("a");
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = "veildrop-audit.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      U.toast("Audit export downloaded.", "success");
    });
    apply();
  }

  function openAuditDrawer(a) {
    const s = AUDIT_SEV[a.severity] || AUDIT_SEV.info;
    const { drawer, close } = U.openDrawer(`
      <div class="drawer-head">
        <div>
          <span class="badge ${s.cls}"><span class="dot"></span> ${s.label}</span>
          <span class="badge badge-outline mono">${esc(String(a.event_type))}</span>
        </div>
        <button class="btn-icon" data-drawer-close aria-label="Close">${U.icon("x")}</button>
      </div>
      <div class="drawer-body">
        <h2>${esc(a.event_type)}</h2>
        <p class="page-sub mb-6">Tamper-evident security event recorded by the vault.</p>
        <div class="kv">
          <div class="kv-row"><span class="kv-label">Event ID</span><span class="kv-value mono">${esc(a.event_id)}</span></div>
          <div class="kv-row"><span class="kv-label">Severity</span><span class="kv-value">${esc(a.severity)}</span></div>
          <div class="kv-row"><span class="kv-label">Case</span><span class="kv-value mono">${esc(a.case_id || "—")}</span></div>
          <div class="kv-row"><span class="kv-label">Investigator</span><span class="kv-value mono">${esc(a.investigator_id || "system")}</span></div>
          <div class="kv-row"><span class="kv-label">Timestamp</span><span class="kv-value">${U.formatDateTime(a.created_at)}</span></div>
          <div class="kv-row"><span class="kv-label">Content hash</span><span class="kv-value mono">${esc(a.event_hash || "—")}</span></div>
          ${a.details ? `<div class="kv-row"><span class="kv-label">Details</span><span class="kv-value mono">${esc(JSON.stringify(a.details))}</span></div>` : ""}
        </div>
      </div>
      <div class="drawer-foot">
        <button class="btn btn-ghost" data-drawer-close>Close</button>
      </div>`);
    drawer.querySelectorAll("[data-drawer-close]").forEach((b) => b.addEventListener("click", () => close()));
  }

  /* ---------- Assign investigator picker ----------
     GET /api/v1/admin/investigators?case_id=... lists active, non-demo
     accounts; GET /api/v1/admin/cases/{id}/assignments returns the current
     assignees. Rows show whether the case envelope is already sealed for
     that investigator. */
  function openAssigneePicker(caseId, onChanged) {
    const header = `
      <div class="dialog-header">
        <h2>Assign investigator</h2>
        <button class="btn-icon" type="button" data-dlg-close aria-label="Close">${U.icon("x")}</button>
      </div>`;
    const body = `
      <div class="dialog-body stack">
        <p class="field-hint">Case <span class="mono">${esc(caseId)}</span>. Pick an active investigator to give access. Each envelope is sealed to the investigator's own key; the vault never sees a private key.</p>
        <div class="field">
          <label class="label" for="assign-permission">Permission for new assignments</label>
          <select class="select" id="assign-permission" aria-describedby="assign-permission-hint">
            <option value="read">Read</option>
            <option value="write" selected>Read + Respond</option>
            <option value="admin">Case Admin</option>
          </select>
          <p class="field-hint" id="assign-permission-hint">Read + Respond: can open the case and also send messages and consume burn-on-read messages.</p>
        </div>
        <div class="stack-sm">
          <h3 class="assign-section-title">Current assignees</h3>
          <div id="assign-current" class="assign-list" role="list">${U.skeleton(2)}</div>
        </div>
        <div class="stack-sm">
          <h3 class="assign-section-title">Team</h3>
          <div id="assign-team" class="assign-list" role="list">${U.skeleton(3)}</div>
        </div>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-secondary" type="button" data-dlg-close>Done</button>
      </div>`;
    const { overlay, close } = U.openDialog(header + body);
    const dialog = overlay.querySelector(".dialog");
    if (dialog) dialog.classList.add("dialog-lg");
    const permEl = overlay.querySelector("#assign-permission");
    const PERMISSION_HINTS = {
      read: "Read: can open the case and read its messages and evidence, but cannot send messages.",
      write: "Read + Respond: can open the case and also send messages and consume burn-on-read messages.",
      admin: "Case Admin: currently grants the same powers as Read + Respond. Only a security admin can assign or unassign investigators.",
    };
    const permHintEl = overlay.querySelector("#assign-permission-hint");
    const updatePermHint = () => {
      if (permHintEl) permHintEl.textContent = PERMISSION_HINTS[permEl && permEl.value] || PERMISSION_HINTS.write;
    };
    if (permEl) {
      permEl.addEventListener("change", updatePermHint);
      updatePermHint();
    }
    const currentEl = overlay.querySelector("#assign-current");
    const teamEl = overlay.querySelector("#assign-team");
    const selfId = session && session.investigator_id;
    let team = [];
    let assignments = [];
    let busy = false;
    const youBadge = (id) => (selfId && id === selfId
      ? html` <span class="badge badge-accent">(you)</span>`
      : html``);
    const sealedBadge = (sealed) => (sealed
      ? html`<span class="badge badge-success">Sealed</span>`
      : html`<span class="badge badge-outline">No envelope</span>`);
    const keyBadge = (hasKey) => (hasKey
      ? html``
      : html`<span class="badge badge-warning">No recipient key</span>`);
    const render = () => {
      const assignedIds = new Set(assignments.map((a) => a.investigator_id));
      if (assignments.length) {
        const rows = assignments.map((a) => html`
          <div class="assign-row" role="listitem" data-assignee-id="${a.investigator_id}">
            <div class="assign-row-main">
              <span class="assign-row-name">${a.username}${youBadge(a.investigator_id)}</span>
              <span class="assign-row-meta">${roleLabel(a.role)} · ${permissionLabel(a.permission)} ${sealedBadge(a.has_case_envelope)}</span>
            </div>
            <button class="btn btn-danger btn-sm" type="button" data-unassign-id="${a.investigator_id}" aria-label="Unassign ${a.username}">${raw(U.icon("userX"))} Unassign</button>
          </div>`);
        currentEl.innerHTML = raw(rows.join(""));
      } else {
        currentEl.innerHTML = html`<p class="field-hint">No one is assigned to this case yet.</p>`;
      }
      if (team.length) {
        const teamRows = team.map((inv) => html`
          <div class="assign-row" role="listitem" data-candidate-id="${inv.investigator_id}">
            <div class="assign-row-main">
              <span class="assign-row-name">${inv.username}${youBadge(inv.investigator_id)}</span>
              <span class="assign-row-meta">${roleLabel(inv.role)} ${sealedBadge(inv.has_case_envelope)}${keyBadge(inv.has_pq_key)}</span>
            </div>
            ${assignedIds.has(inv.investigator_id)
              ? html`<span class="badge badge-info">Assigned</span>`
              : html`<button class="btn btn-primary btn-sm" type="button" data-assign-id="${inv.investigator_id}" aria-label="Assign ${inv.username}">${raw(U.icon("plus"))} Assign</button>`}
          </div>`);
        teamEl.innerHTML = raw(teamRows.join(""));
      } else {
        teamEl.innerHTML = html`<p class="field-hint">No active investigators are available.</p>`;
      }
    };
    const load = async () => {
      const [teamRes, assignRes] = await Promise.all([
        apiFetch(`/api/v1/admin/investigators?case_id=${encodeURIComponent(caseId)}`),
        apiFetch(`/api/v1/admin/cases/${encodeURIComponent(caseId)}/assignments`),
      ]);
      team = (teamRes && teamRes.investigators) || [];
      assignments = (assignRes && assignRes.assignments) || [];
      render();
    };
    const notify = (investigatorId, assigned) => {
      if (typeof onChanged === "function") onChanged({ caseId, investigatorId, assigned });
    };
    overlay.addEventListener("click", async (e) => {
      const assignBtn = e.target.closest("[data-assign-id]");
      const unassignBtn = e.target.closest("[data-unassign-id]");
      if (!assignBtn && !unassignBtn) return;
      if (busy) return;
      busy = true;
      if (assignBtn) {
        const investigatorId = assignBtn.dataset.assignId;
        const permission = permEl ? permEl.value : "read";
        U.setLoading(assignBtn, true);
        try {
          await apiFetch("/api/v1/admin/assignments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ case_id: caseId, investigator_id: investigatorId, permission }),
          });
          notify(investigatorId, true);
          U.toast("Investigator assigned to this case.", "success");
          await load();
        } catch (err) {
          U.setLoading(assignBtn, false);
          U.toast(U.errText(err, "Assignment failed."), "error");
        } finally {
          busy = false;
        }
        return;
      }
      const investigatorId = unassignBtn.dataset.unassignId;
      U.setLoading(unassignBtn, true);
      try {
        await apiFetch(`/api/v1/admin/cases/${encodeURIComponent(caseId)}/assignments/${encodeURIComponent(investigatorId)}`, {
          method: "DELETE",
        });
        notify(investigatorId, false);
        U.toast("Investigator unassigned.", "success");
        await load();
      } catch (err) {
        U.setLoading(unassignBtn, false);
        U.toast(U.errText(err, "Unassign failed."), "error");
      } finally {
        busy = false;
      }
    });
    load().catch((err) => {
      if (err.status === 401) { close(); signOut(); return; }
      currentEl.innerHTML = html`<p class="field-hint">${U.errText(err, "Couldn't load the current assignees.")}</p>`;
      teamEl.innerHTML = html`<p class="field-hint">${U.errText(err, "Couldn't load the investigator list.")}</p>`;
    });
  }

  /* ---------- Settings ---------- */
  async function paintSettings(host) {
    const passkeyOk = passkeySupported();
    const isDemo = !!session.is_demo;
    const isAdmin = session.role === "security_admin" && !isDemo;
    const registrationMode = (window.VeilConfig || {}).registrationMode || "invite";
    let passkeys = [];
    let passkeysLoaded = false;
    let rkActive = false;
    let rkHasRecovery = false;
    let invites = [];

    const demoNote = isDemo ? `
      <div class="alert alert-info" id="demo-lock-note" role="status">
        <span class="icon">${U.icon("lock")}</span>
        <div class="alert-body">
          <span class="alert-title">Demo account: settings are locked</span>
          <span>This shared demo account is read-only. Passkeys, keys and account settings cannot be changed here.</span>
        </div>
      </div>` : "";

    host.innerHTML = `
      <div class="page">
        <div class="page-head"><div><h1>Settings</h1><p class="page-sub">Your session and profile.</p></div></div>
        ${demoNote}
        <div class="grid g2">
          <div class="card">
            <div class="card-header"><h2>Profile</h2></div>
            <div class="card-body stack-sm">
              <div class="field"><label for="s-handle">Handle</label><input class="input mono" id="s-handle" value="${esc(session.username || "")}" disabled /></div>
              <div class="field"><label for="s-role">Role</label><input class="input" id="s-role" value="${esc((session.role || "").replace(/_/g, " "))}" disabled /></div>
              <div class="field"><label for="s-id">Investigator ID</label><input class="input mono" id="s-id" value="${esc(session.investigator_id || "")}" disabled /></div>
              <div class="field"><label for="s-expires">Session expires</label><input class="input mono" id="s-expires" value="${session.expires_at ? esc(U.formatDateTime(session.expires_at)) : "—"}" disabled /></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Security</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Passkey</strong><div class="field-hint">${U.icon("shield")} Sign in with your device</div></div>
                <span class="badge ${passkeyOk ? "badge-success" : "badge-outline"}" id="passkey-support-badge">${passkeyOk ? "Available" : "Unavailable"}</span>
              </div>
              <p class="field-hint" id="passkey-hint">${passkeyOk ? "Add a passkey on this device. Your password stays as recovery." : "This browser does not support passkeys. Use your password to sign in."}</p>
              <div class="passkey-list" id="passkey-list"></div>
              <div><button class="btn btn-primary" type="button" id="passkey-enroll" ${passkeyOk && !isDemo ? "" : "disabled"}>Add passkey</button></div>
              ${isDemo ? '<p class="field-hint" id="passkey-lock-reason">Locked on the shared demo account.</p>' : ""}
              <p class="field-hint" id="passkey-status" role="status" aria-live="polite"></p>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>Recipient keys</h2></div>
            <div class="card-body stack-sm">
              <div class="row-between">
                <div><strong>Post-quantum identity</strong><div class="field-hint">${U.icon("shield")} ML-KEM-768 + ML-DSA-65</div></div>
                <span class="badge badge-outline" id="recipient-key-badge">Checking.</span>
              </div>
              <p class="field-hint">Generate hybrid keys on this device. Private seeds stay wrapped in your browser; the vault stores public keys signed by the org root.</p>
              <form id="s-recipient-key-form" novalidate>
                <input class="sr-only" type="text" id="s-recipient-username" name="username" autocomplete="username" value="${esc(session.username || "")}" readonly tabindex="-1" aria-label="Handle" />
                <div class="field">
                  <label for="s-recipient-password">Your password (wraps private seeds)</label>
                  <input class="input" id="s-recipient-password" type="password" autocomplete="current-password" aria-describedby="s-recipient-password-hint" ${isDemo ? "disabled" : ""} />
                  <p class="field-hint" id="s-recipient-password-hint">Used only in this browser to wrap your private seeds. It is not saved.</p>
                </div>
              </form>
              <div><button class="btn btn-primary" type="button" id="recipient-key-register" ${isDemo ? "disabled" : ""}>Register PQ keys</button></div>
              ${isDemo ? '<p class="field-hint" id="recipient-key-lock-reason">Locked on the shared demo account.</p>' : ""}
              <p class="field-hint" id="recipient-key-status" role="status" aria-live="polite"></p>
              <hr class="divider" />
              <div><button class="btn btn-secondary" type="button" id="recipient-vault-recover" disabled>${U.icon("key")} Recover vault with recovery key</button></div>
              <p class="field-hint" id="recipient-vault-hint">Forgot your vault passphrase? Open the stored recovery vault with your offline recovery key and set a new passphrase. Your keys stay on this device.</p>
            </div>
          </div>
          ${isAdmin ? `
          <div class="card" id="invite-card">
            <div class="card-header"><h2>Registration invites</h2></div>
            <div class="card-body stack-sm">
              <p class="field-hint">Single-use links. Each link creates one account, then stops working. Registration mode on this deployment: <strong>${esc(registrationMode)}</strong>.</p>
              <div class="field">
                <label for="inv-role">Role</label>
                <select class="select" id="inv-role">
                  <option value="investigator">Investigator</option>
                  <option value="senior_investigator">Senior investigator</option>
                </select>
              </div>
              <div class="field">
                <label for="inv-hours">Invite link valid for (hours)</label>
                <input class="input" id="inv-hours" type="number" min="1" max="168" value="24" aria-describedby="inv-hours-hint" />
                <p class="field-hint" id="inv-hours-hint">Time allowed to register with this link.</p>
              </div>
              <div class="field">
                <label for="inv-access">Account access</label>
                <select class="select" id="inv-access" aria-describedby="inv-access-hint">
                  <option value="none" selected>No expiry</option>
                  <option value="24h">24 hours</option>
                  <option value="7d">7 days</option>
                  <option value="30d">30 days</option>
                  <option value="custom">Custom date</option>
                </select>
                <p class="field-hint" id="inv-access-hint">When the new account can no longer sign in. 24 hours, 7 days and 30 days are counted from registration.</p>
              </div>
              <div class="field hidden" id="inv-access-until-field">
                <label for="inv-access-until">Account access ends (local time)</label>
                <input class="input" id="inv-access-until" type="datetime-local" />
              </div>
              <div><button class="btn btn-primary" type="button" id="inv-create">Create invite link</button></div>
              <div class="field hidden" id="inv-result">
                <label for="inv-link">Invite link (shown once)</label>
                <input class="input mono" id="inv-link" readonly />
                <div><button class="btn btn-ghost btn-sm" type="button" id="inv-copy">Copy link</button></div>
              </div>
              <div class="stack-sm" id="inv-list"></div>
              <p class="field-hint" id="inv-status" role="status" aria-live="polite"></p>
            </div>
          </div>` : ""}
          ${isAdmin ? `
          <div class="card" id="team-card">
            <div class="card-header"><h2>Team accounts</h2></div>
            <div class="card-body stack-sm">
              <p class="field-hint">Set when an account stops being able to sign in. Expired accounts cannot sign in and are not offered for case assignment.</p>
              <div class="stack-sm" id="team-list"><p class="field-hint">Loading accounts...</p></div>
              <p class="field-hint" id="team-status" role="status" aria-live="polite"></p>
            </div>
          </div>` : ""}
        </div>
      </div>`;

    const renderPasskeys = () => {
      const badge = host.querySelector("#passkey-support-badge");
      const list = host.querySelector("#passkey-list");
      const enrollBtn = host.querySelector("#passkey-enroll");
      if (badge) {
        if (passkeys.length) { badge.textContent = "Registered (" + passkeys.length + ")"; badge.className = "badge badge-success"; }
        else if (!passkeyOk) { badge.textContent = "Unsupported"; badge.className = "badge badge-outline"; }
        else if (passkeysLoaded) { badge.textContent = "None"; badge.className = "badge badge-outline"; }
      }
      if (enrollBtn) enrollBtn.textContent = passkeys.length ? "Add another passkey" : "Add passkey";
      if (!list) return;
      if (!passkeysLoaded) { list.innerHTML = ""; return; }
      if (!passkeys.length) {
        list.innerHTML = '<p class="field-hint">No passkeys registered for this account yet.</p>';
        return;
      }
      list.innerHTML = html`
        ${passkeys.map((pk) => html`
        <div class="passkey-row" data-passkey-id="${pk.id}">
          <div class="passkey-meta">
            <strong>${passkeyLabel(pk)}</strong>
            <span class="field-hint">Added ${pk.created_at ? U.formatDate(pk.created_at) : "-"} \u00b7 ${pk.last_used_at ? "last used " + U.timeAgo(pk.last_used_at) : "never used"}</span>
          </div>
          <button class="btn btn-ghost btn-sm" type="button" data-remove-passkey="${pk.id}" aria-label="Remove this passkey"${raw(isDemo ? ' disabled title="Locked on the shared demo account."' : "")}>${raw(U.icon("trash"))} Remove</button>
        </div>`)}`;
      list.querySelectorAll("[data-remove-passkey]").forEach((b) => b.addEventListener("click", () => confirmRemovePasskey(b.dataset.removePasskey)));
    };

    const loadPasskeys = async () => {
      try {
        const res = await apiFetch("/api/v1/investigator/passkeys");
        passkeys = (res && res.passkeys) || [];
        passkeysLoaded = true;
        renderPasskeys();
      } catch (err) {
        if (err.status === 401) { signOut(); return; }
      }
    };

    const confirmRemovePasskey = (id) => {
      const { overlay, close } = U.openDialog(`
        <div class="dialog-header"><h2>Remove this passkey?</h2><button class="btn-icon" data-dlg-close aria-label="Close">${U.icon("x")}</button></div>
        <div class="dialog-body"><p>This passkey will no longer sign in to your account. Your password still works as recovery.</p></div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-danger" id="pk-remove-confirm">${U.icon("trash")} Remove passkey</button>
        </div>`);
      overlay.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", () => close()));
      overlay.querySelector("#pk-remove-confirm").addEventListener("click", async () => {
        close();
        try {
          await apiFetch("/api/v1/investigator/passkeys/" + encodeURIComponent(id), { method: "DELETE" });
          U.toast("Passkey removed.", "success");
          await loadPasskeys();
        } catch (err) {
          if (err.status === 401) { signOut(); return; }
          U.toast(U.errText(err, "Could not remove the passkey."), "error");
        }
      });
    };

    const renderRecipientKey = () => {
      const badge = host.querySelector("#recipient-key-badge");
      const btn = host.querySelector("#recipient-key-register");
      const recoverBtn = host.querySelector("#recipient-vault-recover");
      if (badge) {
        if (rkActive) { badge.textContent = "Registered"; badge.className = "badge badge-success"; }
        else { badge.textContent = "Not registered"; badge.className = "badge badge-outline"; }
      }
      if (btn && !isDemo) {
        btn.textContent = rkActive ? "Replace PQ keys" : "Register PQ keys";
        btn.className = rkActive ? "btn btn-danger" : "btn btn-primary";
      }
      if (recoverBtn) {
        recoverBtn.disabled = isDemo || !rkHasRecovery;
        if (!isDemo && rkActive && !rkHasRecovery) {
          recoverBtn.title = "This key was registered before recovery vaults existed.";
        }
      }
    };

    const loadRecipientKey = async () => {
      try {
        const res = await apiFetch("/api/v1/investigator/keys/recipient");
        rkActive = !!(res && res.key);
        rkHasRecovery = !!(res && res.key && res.key.has_recovery_vault);
        renderRecipientKey();
      } catch (err) {
        if (err.status === 401) { signOut(); return; }
        const badge = host.querySelector("#recipient-key-badge");
        if (badge) { badge.textContent = "Unavailable"; badge.className = "badge badge-outline"; }
      }
    };

    const markRegistered = () => { rkActive = true; renderRecipientKey(); };
    refreshSettingsPasskeys = loadPasskeys;

    const enrollBtn = host.querySelector("#passkey-enroll");
    if (enrollBtn) enrollBtn.addEventListener("click", () => enrollPasskey(enrollBtn));
    const rkForm = host.querySelector("#s-recipient-key-form");
    if (rkForm) rkForm.addEventListener("submit", (e) => e.preventDefault());
    const rkBtn = host.querySelector("#recipient-key-register");
    if (rkBtn) rkBtn.addEventListener("click", () => {
      if (isDemo) return;
      const pw = host.querySelector("#s-recipient-password");
      sessionPasswordHint = pw ? pw.value : "";
      if (rkActive) confirmReplaceRecipientKeys(rkBtn, markRegistered);
      else registerRecipientKeys(rkBtn, false, markRegistered);
    });

    /* ---- Vault recovery: open the recovery vault with the offline key and
       re-wrap the same seeds under a new passphrase. Only ciphertext moves. */
    const openRecoverVaultDialog = () => {
      const { overlay, close } = U.openDialog(`
        <div class="dialog-header"><h2>Recover vault</h2><button class="btn-icon" data-dlg-close aria-label="Close">${U.icon("x")}</button></div>
        <div class="dialog-body stack-sm">
          <p>Enter your offline recovery key to open the stored recovery vault, then choose a new vault passphrase. Your private keys never leave this device.</p>
          <div class="field">
            <label for="rv-key">Offline recovery key</label>
            <textarea class="input mono" id="rv-key" rows="3" spellcheck="false" autocomplete="off" placeholder="xxxx-xxxx-xxxx-…"></textarea>
          </div>
          <div class="field">
            <label for="rv-pass">New vault passphrase</label>
            <input class="input" id="rv-pass" type="password" autocomplete="new-password" />
          </div>
          <div class="field">
            <label for="rv-pass2">Repeat new vault passphrase</label>
            <input class="input" id="rv-pass2" type="password" autocomplete="new-password" />
          </div>
          <div class="alert alert-danger hidden" id="rv-error" role="alert"></div>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-dlg-close>Cancel</button>
          <button class="btn btn-primary" id="rv-submit">${U.icon("key")} Recover vault</button>
        </div>`);
      overlay.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", () => close()));
      const errEl = overlay.querySelector("#rv-error");
      const say = (msg) => {
        if (!errEl) return;
        errEl.textContent = msg;
        errEl.classList.toggle("hidden", !msg);
      };
      overlay.querySelector("#rv-submit").addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        say("");
        const PQ = window.VeilPQ;
        if (!PQ) { say("The post-quantum module did not load. Reload the page."); return; }
        const keyText = overlay.querySelector("#rv-key").value || "";
        const pass = overlay.querySelector("#rv-pass").value || "";
        const pass2 = overlay.querySelector("#rv-pass2").value || "";
        if (!keyText.trim()) { say("Enter your offline recovery key."); return; }
        if (pass.length < REG_MIN_SECRET) { say("The new vault passphrase must be at least " + REG_MIN_SECRET + " characters."); return; }
        if (pass !== pass2) { say("The two passphrases do not match."); return; }
        U.setLoading(btn, true);
        let seeds = null;
        try {
          const recovery = PQ.parseOfflineRecoveryKey(keyText);
          const vault = await apiFetch("/api/v1/investigator/keys/recipient/recovery");
          const meta = (vault && vault.recovery_wrap_meta) || {};
          if (meta.kdf !== PQ.RECOVERY_KDF) throw unlockSecurityError("This build does not support how your recovery vault was wrapped.");
          const unwrapKey = PQ.deriveRecoveryWrapKey(recovery);
          PQ.wipe(recovery);
          const plain = await unwrapSeedsHex(vault.recovery_wrapped_key, unwrapKey, PQ.RECOVERY_AAD);
          seeds = PQ.unpackPrivateSeeds(plain);
          PQ.wipe(plain);
          const salt = PQ.randomVaultSaltHex();
          const vaultKey = await PQ.deriveVaultWrapKey(pass, salt);
          const blob = await wrapSeedsHex(vaultKey, PQ.packPrivateSeeds({
            algorithm: PQ.RECIPIENT_ALGORITHM_V2,
            xwingSeed: seeds.xwingSeed,
            dsaSeed: seeds.dsaSeed,
          }), PQ.VAULT_AAD);
          await apiFetch("/api/v1/investigator/keys/recipient/recover", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              wrapped_private_key: blob,
              vault_wrap_meta: { version: 1, kdf: PQ.VAULT_KDF, salt: salt, aad: PQ.VAULT_AAD },
            }),
          });
          close();
          U.toast("Vault recovered. Use your new passphrase to open cases.", "success");
        } catch (err) {
          U.setLoading(btn, false);
          if (err && err.security) say(err.message);
          else if (err && err.status === 401) { close(); signOut(); }
          else if (err && err.status === 403) say("The shared demo account cannot recover a vault.");
          else if (err && err.status) say(U.errText(err, "The vault could not be recovered."));
          else say("That recovery key did not open the vault. Check it and try again.");
        } finally {
          if (seeds && seeds.xwingSeed) { PQ.wipe(seeds.xwingSeed); PQ.wipe(seeds.dsaSeed); }
        }
      });
    };
    const recoverBtn = host.querySelector("#recipient-vault-recover");
    if (recoverBtn) recoverBtn.addEventListener("click", () => {
      if (isDemo) return;
      openRecoverVaultDialog();
    });

    /* ---- Invite management (security_admin only) ---- */
    const inviteStatus = host.querySelector("#inv-status");
    const sayInvite = (msg) => { if (inviteStatus) inviteStatus.textContent = msg; };
    const inviteStateText = (inv) => {
      if (inv.status === "active") return `Pending · link valid until ${U.formatDateTime(inv.expires_at)}`;
      if (inv.status === "expired") return `Link expired on ${U.formatDate(inv.expires_at)}`;
      if (inv.status === "used") {
        const who = inv.used_by_username || "an account";
        return inv.used_at ? `Used by ${who} on ${U.formatDate(inv.used_at)}` : `Used by ${who}`;
      }
      if (inv.status === "revoked") return `Revoked on ${U.formatDate(inv.revoked_at)}`;
      return inv.status || "";
    };
    const renderInvites = () => {
      const list = host.querySelector("#inv-list");
      if (!list) return;
      if (!invites.length) { list.innerHTML = '<p class="field-hint">No invite links yet.</p>'; return; }
      list.innerHTML = html`${invites.map((inv) => html`
        <div class="row-between" data-invite="${inv.invite_id}">
          <div class="passkey-meta">
            <strong>${roleLabel(inv.role)}</strong>
            <span class="field-hint">${inviteStateText(inv)}</span>
          </div>
          ${inv.status === "active" ? html`<button class="btn btn-ghost btn-sm" type="button" data-revoke-invite="${inv.invite_id}">Revoke</button>` : ""}
        </div>`)}`;
      list.querySelectorAll("[data-revoke-invite]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await apiFetch("/api/v1/admin/invites/" + encodeURIComponent(b.dataset.revokeInvite), { method: "DELETE" });
          U.toast("Invite revoked.", "success");
          await loadInvites();
        } catch (err) {
          b.disabled = false;
          U.toast(U.errText(err, "Could not revoke the invite."), "error");
        }
      }));
    };
    const loadInvites = async () => {
      if (!isAdmin) return;
      try {
        const res = await apiFetch("/api/v1/admin/invites");
        invites = (res && res.invites) || [];
        renderInvites();
      } catch (err) {
        if (err.status === 401) { signOut(); return; }
        sayInvite(U.errText(err, "Invite list unavailable."));
      }
    };
    const inviteAccess = host.querySelector("#inv-access");
    const inviteAccessUntilField = host.querySelector("#inv-access-until-field");
    if (inviteAccess && inviteAccessUntilField) {
      inviteAccess.addEventListener("change", () => {
        inviteAccessUntilField.classList.toggle("hidden", inviteAccess.value !== "custom");
      });
    }
    const inviteCreate = host.querySelector("#inv-create");
    if (inviteCreate) inviteCreate.addEventListener("click", async () => {
      const role = host.querySelector("#inv-role").value;
      const hours = Number(host.querySelector("#inv-hours").value) || 24;
      const access = inviteAccess ? inviteAccess.value : "none";
      const payload = { role: role, expires_hours: hours, account_access: access };
      sayInvite("");
      if (access === "custom") {
        const untilInput = host.querySelector("#inv-access-until");
        const value = untilInput ? untilInput.value : "";
        if (!value) { sayInvite("Pick the date and time account access ends."); return; }
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) { sayInvite("Enter a valid date and time."); return; }
        if (d.getTime() <= Date.now()) { sayInvite("Pick an access end time in the future."); return; }
        payload.account_access_until = d.toISOString();
      }
      U.setLoading(inviteCreate, true);
      try {
        const res = await apiFetch("/api/v1/admin/invites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const link = window.location.origin + (res.path || ("#/register?invite=" + res.token));
        const resultBox = host.querySelector("#inv-result");
        const linkInput = host.querySelector("#inv-link");
        if (resultBox) resultBox.classList.remove("hidden");
        if (linkInput) { linkInput.value = link; linkInput.select(); }
        sayInvite("Invite created. Copy the link now: it is shown once.");
        await loadInvites();
      } catch (err) {
        sayInvite(U.errText(err, "Could not create the invite."));
      } finally {
        U.setLoading(inviteCreate, false);
      }
    });
    const inviteCopy = host.querySelector("#inv-copy");
    if (inviteCopy) inviteCopy.addEventListener("click", async () => {
      const linkInput = host.querySelector("#inv-link");
      if (!linkInput || !linkInput.value) return;
      try {
        await navigator.clipboard.writeText(linkInput.value);
        U.toast("Invite link copied.", "success");
      } catch (_) { U.toast("Copy failed. Select the link and copy it by hand.", "warning"); }
    });

    /* ---- Team accounts (security_admin only) ---- */
    let accounts = [];
    const teamStatus = host.querySelector("#team-status");
    const sayTeam = (msg) => { if (teamStatus) teamStatus.textContent = msg; };
    const accountStatusBadge = (acct) => {
      if (acct.is_demo) return html`<span class="badge badge-outline">Demo</span>`;
      if (!acct.active) return html`<span class="badge badge-outline">Disabled</span>`;
      if (acct.expired) return html`<span class="badge badge-danger">Expired</span>`;
      return html`<span class="badge badge-success">Active</span>`;
    };
    const toLocalInputValue = (iso) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "";
      const pad = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
    const renderAccounts = () => {
      const list = host.querySelector("#team-list");
      if (!list) return;
      if (!accounts.length) {
        list.innerHTML = '<p class="field-hint">No accounts found.</p>';
        return;
      }
      list.innerHTML = html`${accounts.map((acct) => {
        const isSelf = !!(session && acct.investigator_id === session.investigator_id);
        const stateText = acct.is_owner
          ? "No expiry"
          : acct.expired
            ? `Expired on ${U.formatDate(acct.expires_at)}`
            : acct.expires_at
              ? `access until ${U.formatDateTime(acct.expires_at)}`
              : "No expiry";
        const expiryBtnLabel = acct.expires_at ? "Change expiry" : "Set expiry";
        const action = acct.is_demo
          ? html`<span class="field-hint">Shared demo account</span>`
          : acct.is_owner
            ? html`<span class="field-hint">Owner · cannot expire</span>`
            : acct.expired
              ? html`<button class="btn btn-secondary btn-sm" type="button" data-restore-access="${acct.investigator_id}">Restore access</button>`
              : isSelf
                ? html`<button class="btn btn-secondary btn-sm" type="button" disabled title="You cannot change your own expiry.">${expiryBtnLabel}</button>`
                : html`<button class="btn btn-secondary btn-sm" type="button" data-edit-expiry="${acct.investigator_id}">${expiryBtnLabel}</button>`;
        return html`
          <div class="row-between" data-account-id="${acct.investigator_id}">
            <div class="passkey-meta">
              <strong>${acct.username || ""}${isSelf ? html` <span class="badge badge-accent">(you)</span>` : ""}</strong>
              <span class="field-hint">${roleLabel(acct.role)} · ${accountStatusBadge(acct)} · ${stateText}</span>
            </div>
            ${action}
          </div>`;
      })}`;
      list.querySelectorAll("[data-edit-expiry]").forEach((b) => b.addEventListener("click", () => {
        const acct = accounts.find((a) => a.investigator_id === b.dataset.editExpiry);
        if (acct) openAccountExpiryDialog(acct);
      }));
      list.querySelectorAll("[data-restore-access]").forEach((b) => b.addEventListener("click", () => {
        const acct = accounts.find((a) => a.investigator_id === b.dataset.restoreAccess);
        if (acct) openRestoreAccessDialog(acct);
      }));
    };
    const loadAccounts = async () => {
      if (!isAdmin) return;
      try {
        const res = await apiFetch("/api/v1/admin/accounts");
        accounts = (res && res.accounts) || [];
        sayTeam("");
        renderAccounts();
      } catch (err) {
        if (err.status === 401) { signOut(); return; }
        const list = host.querySelector("#team-list");
        if (list) list.innerHTML = "";
        sayTeam(U.errText(err, "Account list unavailable."));
      }
    };
    const openAccountExpiryDialog = (account) => {
      const prefill = account.expires_at ? toLocalInputValue(account.expires_at) : "";
      const dlgTitle = account.expires_at ? "Change expiry" : "Set expiry";
      const { overlay, close } = U.openDialog(`
        <div class="dialog-header">
          <h2>${esc(dlgTitle)}</h2>
          <button class="btn-icon" type="button" data-dlg-close aria-label="Close">${U.icon("x")}</button>
        </div>
        <div class="dialog-body stack">
          <p class="field-hint">Set when <strong>${esc(account.username || "")}</strong> stops being able to sign in. Times use your local timezone. A time in the past expires the account and signs it out immediately.</p>
          <div class="field">
            <label class="label" for="acct-expiry-input">Expires (local time)</label>
            <input class="input" type="datetime-local" id="acct-expiry-input" value="${esc(prefill)}" />
          </div>
          <p class="field-hint" id="acct-expiry-error" role="alert"></p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" type="button" data-dlg-close>Cancel</button>
          ${account.expires_at ? '<button class="btn btn-secondary" type="button" id="acct-expiry-clear">Remove expiry</button>' : ""}
          <button class="btn btn-primary" type="button" id="acct-expiry-save">${esc(dlgTitle)}</button>
        </div>`);
      overlay.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", () => close()));
      const input = overlay.querySelector("#acct-expiry-input");
      const errEl = overlay.querySelector("#acct-expiry-error");
      const saveBtn = overlay.querySelector("#acct-expiry-save");
      const clearBtn = overlay.querySelector("#acct-expiry-clear");
      const path = "/api/v1/admin/accounts/" + encodeURIComponent(account.investigator_id);
      if (saveBtn) saveBtn.addEventListener("click", async () => {
        if (errEl) errEl.textContent = "";
        const value = input ? input.value : "";
        if (!value) {
          if (errEl) errEl.textContent = "Pick a date and time, or use Remove expiry.";
          return;
        }
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) {
          if (errEl) errEl.textContent = "Enter a valid date and time.";
          return;
        }
        U.setLoading(saveBtn, true);
        if (clearBtn) clearBtn.disabled = true;
        try {
          const res = await apiFetch(path, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ expires_at: d.toISOString() }),
          });
          close();
          U.toast(res && res.expired ? "Account expired. Sign-in is blocked and sessions are revoked." : "Account expiry saved.", "success");
          await loadAccounts();
        } catch (err) {
          if (err.status === 401) { close(); signOut(); return; }
          U.setLoading(saveBtn, false);
          if (clearBtn) clearBtn.disabled = false;
          if (errEl) errEl.textContent = U.errText(err, "Couldn't save the expiry.");
        }
      });
      if (clearBtn) clearBtn.addEventListener("click", async () => {
        if (errEl) errEl.textContent = "";
        U.setLoading(clearBtn, true);
        if (saveBtn) saveBtn.disabled = true;
        try {
          await apiFetch(path, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ expires_at: null }),
          });
          close();
          U.toast("Expiry removed.", "success");
          await loadAccounts();
        } catch (err) {
          if (err.status === 401) { close(); signOut(); return; }
          U.setLoading(clearBtn, false);
          if (saveBtn) saveBtn.disabled = false;
          if (errEl) errEl.textContent = U.errText(err, "Couldn't clear the expiry.");
        }
      });
    };
    const openRestoreAccessDialog = (account) => {
      const { overlay, close } = U.openDialog(`
        <div class="dialog-header">
          <h2>Restore access</h2>
          <button class="btn-icon" type="button" data-dlg-close aria-label="Close">${U.icon("x")}</button>
        </div>
        <div class="dialog-body stack">
          <p class="field-hint">Restore access for <strong>${esc(account.username || "")}</strong>? This account is expired and cannot sign in. Choose when access should end, then confirm.</p>
          <div class="field">
            <label class="label" for="acct-restore-choice">Access when restored</label>
            <select class="select" id="acct-restore-choice">
              <option value="none" selected>No expiry</option>
              <option value="24h">24 hours from now</option>
              <option value="7d">7 days from now</option>
              <option value="30d">30 days from now</option>
              <option value="custom">Custom date</option>
            </select>
          </div>
          <div class="field hidden" id="acct-restore-custom-field">
            <label class="label" for="acct-restore-custom">Access ends (local time)</label>
            <input class="input" type="datetime-local" id="acct-restore-custom" />
          </div>
          <label class="check" for="acct-restore-confirm"><input type="checkbox" id="acct-restore-confirm" /><span class="check-text">I understand this account can sign in again.</span></label>
          <p class="field-hint" id="acct-restore-error" role="alert"></p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" type="button" data-dlg-close>Cancel</button>
          <button class="btn btn-primary" type="button" id="acct-restore-save">Restore access</button>
        </div>`);
      overlay.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", () => close()));
      const choiceEl = overlay.querySelector("#acct-restore-choice");
      const customField = overlay.querySelector("#acct-restore-custom-field");
      const customInput = overlay.querySelector("#acct-restore-custom");
      const confirmBox = overlay.querySelector("#acct-restore-confirm");
      const errEl = overlay.querySelector("#acct-restore-error");
      const saveBtn = overlay.querySelector("#acct-restore-save");
      if (choiceEl && customField) {
        choiceEl.addEventListener("change", () => {
          customField.classList.toggle("hidden", choiceEl.value !== "custom");
        });
      }
      const path = "/api/v1/admin/accounts/" + encodeURIComponent(account.investigator_id);
      const restoreHours = { "24h": 24, "7d": 168, "30d": 720 };
      if (saveBtn) saveBtn.addEventListener("click", async () => {
        if (errEl) errEl.textContent = "";
        if (!confirmBox || !confirmBox.checked) {
          if (errEl) errEl.textContent = "Tick the confirmation box to restore access.";
          return;
        }
        const choice = choiceEl ? choiceEl.value : "none";
        let expiresAt = null;
        if (choice === "custom") {
          const value = customInput ? customInput.value : "";
          if (!value) {
            if (errEl) errEl.textContent = "Pick a date and time.";
            return;
          }
          const d = new Date(value);
          if (Number.isNaN(d.getTime())) {
            if (errEl) errEl.textContent = "Pick a date and time.";
            return;
          }
          if (d.getTime() <= Date.now()) {
            if (errEl) errEl.textContent = "Pick an access end time in the future.";
            return;
          }
          expiresAt = d.toISOString();
        } else if (restoreHours[choice]) {
          expiresAt = new Date(Date.now() + restoreHours[choice] * 3600 * 1000).toISOString();
        }
        U.setLoading(saveBtn, true);
        try {
          await apiFetch(path, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ expires_at: expiresAt }),
          });
          close();
          U.toast("Access restored. The account can sign in again.", "success");
          await loadAccounts();
        } catch (err) {
          if (err.status === 401) { close(); signOut(); return; }
          U.setLoading(saveBtn, false);
          if (errEl) errEl.textContent = U.errText(err, "Couldn't restore access.");
        }
      });
    };

    renderPasskeys();
    await Promise.all([loadPasskeys(), loadRecipientKey(), loadInvites(), loadAccounts()]);
  }

  return { renderLogin, renderRegister, renderShell, renderPage };
})();
