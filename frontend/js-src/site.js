/* VeilDrop public site — marketing pages, shared shell, scroll-reveal.
   Routes: / (home), /about, /security, /features, /faq, /contact
   Loaded before router.js; used by main.js route table. */
(function (global) {
  const U = global && global.VeilUI
    ? global.VeilUI
    : { icon: () => "", themeIcon: () => "", esc: (s) => s, toast: () => {} };
  const { html, raw } = global.VeilHTML;
  const icon = (name) => raw(U.icon(name));

  const PAGES = [
    { href: "#/", label: "Home" },
    { href: "#/about", label: "About" },
    { href: "#/security", label: "Security" },
    { href: "#/features", label: "Features" },
    { href: "#/faq", label: "FAQ" },
    { href: "#/contact", label: "Contact" },
  ];

  /* The contact address is deployment data, not source code. It arrives from
     GET /api/v1/config (window.VeilConfig) so each install publishes its own. */
  function contactEmail() {
    const cfg = global.VeilConfig;
    return (cfg && typeof cfg.contactEmail === "string") ? cfg.contactEmail.trim() : "";
  }

  /* Hosting provider names are deployment data, not source code. The landing
     page never names a provider the deployment does not use. */
  function hostingPhrase() {
    const cfg = global.VeilConfig;
    const providers = (cfg && typeof cfg.hostingProviders === "string") ? cfg.hostingProviders.trim() : "";
    return providers ? `The hosting provider (${providers})` : "The hosting provider for this site";
  }

  function contactButton(subject) {
    const email = contactEmail();
    if (!email) {
      return html`<p class="form-note">No contact address is set for this deployment. Use the <a href="#/submit">encrypted report form</a> for anything sensitive.</p>`;
    }
    return html`<a class="btn btn-secondary" href="mailto:${email}?subject=${encodeURIComponent(subject)}">${icon("arrow")} ${email}</a>`;
  }

  /* ---------------- shared shell ---------------- */

  function navHTML(active, landing = false) {
    const links = landing
      ? [
        { href: "#how-it-works", label: "How it works" },
        { href: "#/security", label: "Security" },
        { href: "#/investigator/login", label: "Investigator login" },
      ]
      : PAGES;
    return html`
      <nav class="nav-links" id="site-nav" aria-label="Primary">
        ${links.map((p) => html`
          <a href="${p.href}" class="${p.href === active ? "nav-active" : ""}"
             ${p.href === active ? raw('aria-current="page"') : ""}>${p.label}</a>`)}
        <a class="nav-mobile-submit" href="#/submit">Submit report</a>
      </nav>`;
  }

  function shellHTML(contentHTML, opts = {}) {
    const active = opts.active || "#/";
    return html`
      <div class="site">
        <header class="site-nav" role="banner">
          <div class="container nav-inner">
            <a class="brand" href="#/" aria-label="VeilDrop home">
              <img class="brand-logo" src="img/logo.png" alt="VeilDrop logo" width="32" height="32" />
              <span class="brand-name">VeilDrop</span>
            </a>
            ${navHTML(active, opts.landing === true)}
            <nav class="nav-actions" aria-label="Utility">
              <button class="btn-icon" data-theme-toggle aria-label="Switch theme">${raw(U.themeIcon((typeof window !== "undefined" && window.VeilTheme) ? window.VeilTheme.current() : "light"))}</button>
              <a class="btn btn-secondary" href="#/access">Access case</a>
              <a class="btn btn-primary nav-cta-desktop" href="#/submit">Submit report</a>
              <button class="btn-icon mobile-nav-btn" data-mobile-nav aria-label="Open menu" aria-expanded="false" aria-controls="site-nav">${icon("menu")}</button>
            </nav>
          </div>
        </header>
        <main class="site-main" id="main" tabindex="-1">${raw(contentHTML)}</main>
        ${opts.minimalFooter ? footerMinimalHTML() : footerHTML()}
      </div>`;
  }

  function footerHTML() {
    const year = new Date().getFullYear();
    return html`
      <footer class="site-footer" role="contentinfo">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-col footer-brand">
              <a class="brand" href="#/" aria-label="VeilDrop home">
                <img class="brand-logo" src="img/logo.png" alt="VeilDrop logo" width="32" height="32" />
                <span class="brand-name">VeilDrop</span>
              </a>
              <p class="footer-blurb">Client-side encrypted reporting and secure evidence exchange. Your materials are sealed before they ever leave your device.</p>
            </div>
            <nav class="footer-col" aria-label="Product">
              <h3 class="footer-title">Product</h3>
              <a class="footer-link" href="#/features">Features</a>
              <a class="footer-link" href="#/security">Security</a>
              <a class="footer-link" href="#/submit">Submit a report</a>
              <a class="footer-link" href="#/access">Access a case</a>
            </nav>
            <nav class="footer-col" aria-label="Resources">
              <h3 class="footer-title">Resources</h3>
              <a class="footer-link" href="#/faq">FAQ</a>
              <a class="footer-link" href="#/contact">Contact</a>
              <a class="footer-link" href="#/investigator/login">Investigator login</a>
              <a class="footer-link" href="#/">How it works</a>
            </nav>
            <nav class="footer-col" aria-label="Legal">
              <h3 class="footer-title">Legal</h3>
              <a class="footer-link" href="#/security">Privacy</a>
              <a class="footer-link" href="#/faq">Terms</a>
              <a class="footer-link" href="#/security">Security</a>
            </nav>
          </div>
          <div class="footer-bottom">
            <span class="footer-tech">AES-256-GCM · HKDF-SHA-256 · HPKE (X25519 + ML-KEM-768) · Ed25519 + ML-DSA-65</span>
            <span class="footer-copy">© ${year} VeilDrop · No plaintext ever leaves your device</span>
          </div>
        </div>
      </footer>`;
  }

  function footerMinimalHTML() {
    const year = new Date().getFullYear();
    return html`
      <footer class="site-footer footer-minimal" role="contentinfo">
        <div class="container footer-minimal-inner">
          <nav class="footer-minimal-links" aria-label="Footer">
            <a href="#how-it-works">How it works</a>
            <a href="#/security">Security</a>
            <a href="#/faq">FAQ</a>
            <a href="#/contact">Contact</a>
            <a href="#/investigator/login">Investigator login</a>
          </nav>
          <span class="footer-minimal-copy">© ${year} VeilDrop · No accounts. No trackers. Encrypted on your device.</span>
        </div>
      </footer>`;
  }

  function bindShell(mount) {
    const nav = mount.querySelector(".nav-links");
    const toggle = mount.querySelector("[data-mobile-nav]");
    let backdrop = mount.querySelector(".nav-backdrop") || document.querySelector(".nav-backdrop");
    if (nav && toggle && !backdrop) {
      backdrop = document.createElement("div");
      backdrop.className = "nav-backdrop";
      backdrop.setAttribute("aria-hidden", "true");
      (document.body || mount).appendChild(backdrop);
    }

    mount.querySelectorAll("[data-mobile-nav]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      setMobileNav(nav, b, !nav.classList.contains("open"));
    }));
    mount.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => {
      setMobileNav(nav, toggle, false);
    }));
    if (backdrop) backdrop.addEventListener("click", () => setMobileNav(nav, toggle, false));

    mount.querySelectorAll("a[href^='#']:not([href^='#/'])").forEach((a) => {
      a.addEventListener("click", (e) => {
        const target = mount.querySelector(a.getAttribute("href"));
        if (target) { e.preventDefault(); target.scrollIntoView({ behavior: "smooth", block: "start" }); }
      });
    });

    mount.querySelectorAll(".pub-faq-q").forEach((btn) => btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") === "true";
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.setAttribute("aria-expanded", String(!open));
      if (panel) panel.hidden = open;
    }));

    bindNavEscape();
    initScrollNav();
    initHeroGlow(mount);
    initFaqTabs(mount);
    bindContactForm(mount);
    initReveal(mount);
  }

  /* ---------------- shell behaviours ---------------- */

  let navEscapeBound = false;
  function bindNavEscape() {
    if (navEscapeBound) return;
    navEscapeBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const nav = document.querySelector(".nav-links.open");
      const toggle = document.querySelector("[data-mobile-nav]");
      if (nav && toggle) {
        setMobileNav(nav, toggle, false);
        toggle.focus();
      }
    });
  }

  function setMobileNav(nav, toggle, open) {
    if (!nav || !toggle) return;
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    const backdrop = document.querySelector(".nav-backdrop");
    if (backdrop) backdrop.classList.toggle("open", open);
  }

  let scrollNavBound = false;
  function applyScrolled() {
    const nav = document.querySelector(".site-nav");
    if (!nav) return;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    nav.classList.toggle("scrolled", y > 8);
  }
  function initScrollNav() {
    if (!scrollNavBound) {
      scrollNavBound = true;
      window.addEventListener("scroll", applyScrolled, { passive: true });
    }
    applyScrolled();
  }

  function initHeroGlow(root) {
    const hero = root.querySelector(".hero");
    if (!hero || !window.matchMedia) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(pointer: coarse)").matches) return;
    hero.addEventListener("mousemove", (e) => {
      const r = hero.getBoundingClientRect();
      if (!r.width || !r.height) return;
      hero.style.setProperty("--gx", ((e.clientX - r.left) / r.width) * 100 + "%");
      hero.style.setProperty("--gy", ((e.clientY - r.top) / r.height) * 100 + "%");
    });
  }

  function initFaqTabs(root) {
    const tabsWrap = root.querySelector("[data-faq-tabs]");
    if (!tabsWrap) return;
    const tabs = Array.from(tabsWrap.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    const select = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
    };

    tabs.forEach((t) => t.addEventListener("click", () => select(t)));
    tabsWrap.addEventListener("keydown", (e) => {
      const idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;
      let next = null;
      if (e.key === "ArrowRight") next = tabs[(idx + 1) % tabs.length];
      else if (e.key === "ArrowLeft") next = tabs[(idx - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); next.focus(); select(next); }
    });

    select(tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0]);
  }

  function bindContactForm(root) {
    const form = root.querySelector("#contact-form");
    if (!form) return;
    const ids = ["cf-name", "cf-email", "cf-subject", "cf-message"];
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let valid = true;
      let firstInvalid = null;
      ids.forEach((id) => {
        const input = document.getElementById(id);
        if (!input) return;
        const field = input.closest(".field");
        let ok = input.value.trim().length > 0;
        if (ok && input.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim())) ok = false;
        field.classList.toggle("invalid", !ok);
        input.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok) { valid = false; if (!firstInvalid) firstInvalid = input; }
      });
      if (!valid) {
        if (firstInvalid) firstInvalid.focus();
        U.toast("Please fix the highlighted fields and try again.", "error");
        return;
      }
      const note = root.querySelector("#contact-form-note");
      const email = contactEmail();
      if (!email) {
        if (note) note.textContent = "No contact address is set for this deployment, so this form cannot send. Use the encrypted report form instead.";
        U.toast("No contact address is configured.", "error");
        return;
      }
      const name = document.getElementById("cf-name").value.trim();
      const from = document.getElementById("cf-email").value.trim();
      const subject = document.getElementById("cf-subject").value.trim();
      const message = document.getElementById("cf-message").value.trim();
      const body = `${message}\n\n— ${name} <${from}>`;
      window.location.href =
        `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      form.reset();
      if (note) note.textContent = `Your email app should open with the message ready to send to ${email}. Nothing was sent from this page.`;
      U.toast("Opening your email app…", "success");
    });
  }

  function initReveal(root) {
    const els = root.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    els.forEach((el) => {
      const d = parseInt(el.getAttribute("data-delay"), 10);
      if (d > 0) el.style.transitionDelay = d + "ms";
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach((el) => io.observe(el));
  }

  /* ---------------- shared public-page sections ---------------- */

  function pubHead(kicker, title, sub, id) {
    return html`
      <div class="section-head pub-head" data-reveal>
        <span class="kicker">${kicker}</span>
        <h2 id="${id}">${title}</h2>
        <p>${sub}</p>
      </div>`;
  }

  function heroActions(primaryHref, primaryLabel, secondaryHref, secondaryLabel) {
    return html`
      <div class="pub-hero-actions" data-reveal>
        <a class="btn btn-primary btn-lg" href="${primaryHref}">${primaryLabel}</a>
        <a class="btn btn-secondary btn-lg" href="${secondaryHref}">${secondaryLabel}</a>
      </div>`;
  }

  function pubHero(kicker, title, sub, extra) {
    return html`
      <section class="page-hero pub-hero" aria-labelledby="pub-hero-title">
        <div class="container">
          <span class="kicker" data-reveal>${kicker}</span>
          <h1 id="pub-hero-title" data-reveal>${title}</h1>
          <p data-reveal>${sub}</p>
          ${extra || ""}
        </div>
      </section>`;
  }

  function featureCards(items, cols = 3) {
    return html`
      <div class="grid g${cols}">
        ${items.map((f, i) => html`
          <article class="card card-pad feature-card" data-reveal data-delay="${(i % cols) * 70}">
            <span class="feature-icon">${icon(f.icon)}</span>
            <h3>${f.title}</h3>
            <p>${f.text}</p>
          </article>`)}
      </div>`;
  }

  function pubNote(iconName, title, body) {
    return html`
      <div class="pub-note" data-reveal>
        <span class="pub-note-icon">${icon(iconName)}</span>
        <div class="pub-note-body">
          <h3>${title}</h3>
          <p>${body}</p>
        </div>
      </div>`;
  }

  function auditStatusCard() {
    return html`
      <aside class="card card-pad audit-card" data-reveal aria-labelledby="pub-audit-title">
        <h3 id="pub-audit-title">Audit status today</h3>
        <span class="badge badge-warning"><span class="dot"></span> Not independently audited yet</span>
        <dl class="audit-list">
          <div><dt>Open source</dt><dd>Code and test vectors live in the repository.</dd></div>
          <div><dt>Automated checks</dt><dd>Unit, end-to-end, and accessibility tests run in CI.</dd></div>
          <div><dt>Independent audit</dt><dd>Not completed yet.</dd></div>
        </dl>
      </aside>`;
  }

  function pubCta() {
    return html`
      <section class="pub-cta-wrap">
        <div class="container">
          <div class="cta card card-pad" data-reveal>
            <h2>Ready when you are.</h2>
            <p>Everything happens in your browser. No sign-up. No account required.</p>
            <div class="cta-actions">
              <a class="btn btn-primary btn-lg" href="#/submit">Submit a confidential report</a>
              <a class="btn btn-secondary btn-lg" href="#/access">Access existing case</a>
            </div>
          </div>
        </div>
      </section>`;
  }

  /* ---------------- pages ---------------- */

  /* ---------------- landing page (route #/) ---------------- */

  function landingHead(kicker, title, sub, id) {
    return html`
      <div class="section-head landing-head" data-reveal>
        <span class="kicker">${kicker}</span>
        <h2 id="${id}">${title}</h2>
        <p>${sub}</p>
      </div>`;
  }

  function landingHero() {
    return html`
      <section class="hero landing-hero" aria-labelledby="landing-hero-title">
        <div class="container hero-inner landing-hero-inner">
          <div class="hero-copy">
            <span class="badge badge-accent" data-reveal><span class="dot"></span> No account required · Encrypted in your browser</span>
            <h1 id="landing-hero-title" data-reveal><span class="hero-line">Confidential reporting,</span> <span class="hero-line">encrypted on your device.</span></h1>
            <p class="hero-sub" data-reveal>Submit a report and supporting evidence without creating an account. Your report, messages and files are encrypted in your browser before upload. Report text uses AES-256-GCM; each case key is wrapped for an investigator with X-Wing (ML-KEM-768 + X25519). The server stores that encrypted content, along with basic metadata such as file sizes, types and timestamps.</p>
            <div class="hero-actions" data-reveal>
              <a class="btn btn-primary btn-lg" href="#/submit">Submit a confidential report</a>
              <a class="btn btn-secondary btn-lg" href="#/access">Open an existing case</a>
            </div>
            <p class="hero-reassure" data-reveal>${icon("lock")}<span>No name, email or phone number required. Keep your case ID and case code safe: they are the only way back to your case.</span></p>
          </div>
          <div class="hero-art" data-reveal data-delay="120" aria-hidden="true">
            <div class="envelope-card sample-envelope">
              <div class="envelope-head">
                <span class="envelope-brand">${icon("lock")} Sealed envelope</span>
                <span class="envelope-seal">${icon("check")} Client-side</span>
              </div>
              <div class="envelope-body">
                <div class="envelope-code sample-code">
                  <div class="sample-code-head">
                    <span class="label">Case ID</span>
                  </div>
                  <span class="value">VEIL-SAMPLE-0000</span>
                </div>
                <div class="envelope-row">
                  <span class="envelope-row-icon">${icon("file")}</span>
                  <span class="envelope-row-text"><strong>Report details</strong><span>Encrypted on this device</span></span>
                  <span class="badge badge-success"><span class="dot"></span> Sealed</span>
                </div>
                <div class="envelope-row">
                  <span class="envelope-row-icon">${icon("folder")}</span>
                  <span class="envelope-row-text"><strong>Evidence · 2 files</strong><span>Encrypted on this device</span></span>
                  <span class="badge badge-success"><span class="dot"></span> Sealed</span>
                </div>
                <div class="envelope-row">
                  <span class="envelope-row-icon">${icon("flame")}</span>
                  <span class="envelope-row-text"><strong>One reply</strong><span>Burn-on-read · opens once</span></span>
                  <span class="badge badge-warning"><span class="dot"></span> Waiting</span>
                </div>
              </div>
              <div class="envelope-foot">${icon("shield")} Your case ID and case code are the only way to reopen your case.</div>
            </div>
          </div>
        </div>
      </section>`;
  }

  function landingTrustStrip() {
    return html`
      <section class="trust-strip landing-trust" aria-label="Core guarantees">
        <div class="container trust-inner">
          <div class="trust-item" data-reveal>
            <span class="trust-icon">${icon("lock")}</span>
            <span class="trust-text"><strong>Encrypted before upload</strong><span>Reports, messages and files are encrypted in your browser. The server receives encrypted content, along with basic metadata such as file sizes and timestamps.</span></span>
          </div>
          <div class="trust-item" data-reveal data-delay="60">
            <span class="trust-icon">${icon("userX")}</span>
            <span class="trust-text"><strong>No reporter account</strong><span>No name, email address or password is requested.</span></span>
          </div>
          <div class="trust-item" data-reveal data-delay="120">
            <span class="trust-icon">${icon("clock")}</span>
            <span class="trust-text"><strong>Defined retention</strong><span>You choose how long a case stays available. After that, it can no longer be opened.</span></span>
          </div>
        </div>
      </section>`;
  }

  function landingHowItWorks() {
    const steps = [
      { n: "01", icon: "edit", title: "Write your report", text: "Add what happened and attach any files. Nothing is uploaded yet." },
      { n: "02", icon: "lock", title: "Seal it on your device", text: "Your report and files are encrypted in your browser before upload. The server stores encrypted content and basic metadata such as file sizes and timestamps." },
      { n: "03", icon: "key", title: "Save your case code", text: "You receive a case ID and a 7-part case code. Keep both safe: they are the only way back to your case." },
      { n: "04", icon: "clock", title: "Return when you choose", text: "Read replies and send messages until the retention period you chose ends." },
    ];
    return html`
      <section class="section landing-how" id="how-it-works" aria-labelledby="landing-how-title">
        <div class="container">
          ${landingHead("How it works", "Four steps, all in your browser.", "No install. No account. Your report, messages and files are encrypted in your browser before upload.", "landing-how-title")}
          <ol class="flow-grid">
            ${steps.map((step, i) => html`
              <li class="flow-step" data-reveal data-delay="${i * 70}">
                <div class="flow-top">
                  <span class="flow-num">${step.n}</span>
                  <span class="flow-icon">${icon(step.icon)}</span>
                </div>
                <h3>${step.title}</h3>
                <p>${step.text}</p>
              </li>`)}
          </ol>
        </div>
      </section>`;
  }

  function landingAudience() {
    const roles = [
      {
        icon: "edit",
        title: "For reporters",
        text: "Submit a report without an account. Keep your case ID and case code, then return to read replies and send messages.",
        href: "#/submit",
        action: "Submit a report",
      },
      {
        icon: "key",
        title: "For investigators",
        text: "Sign in with an account created by an admin. Register your keys once in Settings, then open only cases assigned to you.",
        href: "#/investigator/login",
        action: "Investigator login",
      },
      {
        icon: "shield",
        title: "For organization admins",
        text: "The security admin sees incoming cases, assigns each case to an investigator and manages staff access.",
        href: "#/investigator/login",
        action: "Admin login",
      },
    ];
    return html`
      <section class="section section-tinted landing-audience" id="who-is-it-for" aria-labelledby="landing-audience-title">
        <div class="container">
          ${landingHead("Who it is for", "Three roles, one clear flow.", "Reporters need no account. Investigators see only cases assigned to them.", "landing-audience-title")}
          <div class="audience-grid">
            ${roles.map((role, i) => html`
              <article class="card card-pad audience-card" data-reveal data-delay="${i * 70}">
                <div class="limits-head">
                  <span class="limits-icon audience-icon">${icon(role.icon)}</span>
                  <h3>${role.title}</h3>
                </div>
                <p>${role.text}</p>
                <a class="text-link" href="${role.href}">${role.action} ${icon("arrow")}</a>
              </article>`)}
          </div>
        </div>
      </section>`;
  }

  function landingPrivacyLimits() {
    return html`
      <section class="section section-tinted landing-limits" id="privacy-limits" aria-labelledby="landing-limits-title">
        <div class="container">
          ${landingHead("Plain limits", "What VeilDrop can and cannot protect", "Encryption has clear limits. Here they are.", "landing-limits-title")}
          <div class="limits-grid">
            <article class="card card-pad limits-card limits-card-see" data-reveal>
              <div class="limits-head">
                <span class="limits-icon limits-see">${icon("eye")}</span>
                <h3>VeilDrop can see</h3>
              </div>
              <ul class="limits-list">
                <li>Encrypted content for your report, messages and files.</li>
                <li>File sizes and types, timestamps, the retention date, the case ID and the category you choose.</li>
                <li>Your IP address and request timing. ${hostingPhrase()} can see them. VeilDrop request logs record the route, status and duration, not your IP.</li>
              </ul>
            </article>
            <article class="card card-pad limits-card limits-card-cannot" data-reveal data-delay="70">
              <div class="limits-head">
                <span class="limits-icon limits-cannot">${icon("eyeOff")}</span>
                <h3>VeilDrop cannot see</h3>
              </div>
              <ul class="limits-list">
                <li>The content of your report, messages and files.</li>
                <li>Your name or email address. VeilDrop does not ask for either, and there is no reporter account.</li>
                <li>Your case code. It stays in your browser and is never sent to the server.</li>
              </ul>
            </article>
            <article class="card card-pad limits-card limits-card-protect" data-reveal data-delay="140">
              <div class="limits-head">
                <span class="limits-icon limits-protect">${icon("alert")}</span>
                <h3>VeilDrop cannot protect</h3>
              </div>
              <ul class="limits-list">
                <li>Network-level identity. Use Tor Browser if you need to hide your connection. A VPN only moves trust to its provider.</li>
                <li>A compromised device, browser extension or malware that can read your screen or keystrokes.</li>
                <li>Someone watching your screen, or a recipient who shares what you sent them.</li>
                <li>Encryption protects the content of your report. It does not hide your network connection, and details written in your report or embedded in files may identify you.</li>
              </ul>
            </article>
          </div>
        </div>
      </section>`;
  }

  function landingRetention() {
    return html`
      <section class="section landing-retention" id="retention" aria-labelledby="landing-retention-title">
        <div class="container retention-split">
          <div class="retention-copy" data-reveal>
            <span class="kicker">Time limits</span>
            <h2 id="landing-retention-title">Retention and burn-on-read</h2>
            <p>You choose how long your case stays available: 24 hours, 7 days, 30 days or 90 days, within the maximum this service allows. When the period ends, the case is marked expired and can no longer be opened. Encrypted data is not deleted automatically; it stays in storage.</p>
            <p>You can also mark the first message, or any reply, as burn-on-read. The other side can open it once. After the first open, the server marks it consumed and clears its encrypted content, so it cannot be opened again.</p>
            <a class="text-link" href="#/faq">Read the retention FAQ ${icon("arrow")}</a>
          </div>
          <div class="card card-pad retention-visual" data-reveal data-delay="80" role="group" aria-label="Example retention choices and burn-on-read steps">
            <div class="retention-visual-head">
              <span class="retention-visual-title">Retention choices</span>
              <span class="badge badge-outline">Example</span>
            </div>
            <div class="retention-chips" role="radiogroup" aria-label="Example retention period" data-retention-group>
              <button type="button" class="retention-chip" role="radio" aria-checked="false" tabindex="-1" data-retention="24 hours">24 hours</button>
              <button type="button" class="retention-chip" role="radio" aria-checked="false" tabindex="-1" data-retention="7 days">7 days</button>
              <button type="button" class="retention-chip active" role="radio" aria-checked="true" tabindex="0" data-retention="30 days">30 days</button>
              <button type="button" class="retention-chip" role="radio" aria-checked="false" tabindex="-1" data-retention="90 days">90 days</button>
            </div>
            <div class="burn-flow">
              <div class="burn-step">
                <span class="burn-node" aria-hidden="true"></span>
                <strong>Sealed</strong>
                <span>Stored as ciphertext</span>
              </div>
              <div class="burn-step">
                <span class="burn-node active" aria-hidden="true"></span>
                <strong>Opened once</strong>
                <span>Consumed on first read</span>
              </div>
              <div class="burn-step">
                <span class="burn-node expired" aria-hidden="true"></span>
                <strong>Expired</strong>
                <span data-retention-gone>No longer served after 30 days</span>
              </div>
            </div>
            <p class="retention-visual-foot">${icon("flame")} Burn-on-read message · replies can be burn-on-read too</p>
          </div>
        </div>
      </section>`;
  }

  function initRetentionDemo(root) {
    const group = root.querySelector("[data-retention-group]");
    if (!group) return;
    const radios = Array.from(group.querySelectorAll('[role="radio"]'));
    if (!radios.length) return;
    const gone = root.querySelector("[data-retention-gone]");
    const select = (radio) => {
      radios.forEach((r) => {
        const on = r === radio;
        r.setAttribute("aria-checked", on ? "true" : "false");
        r.tabIndex = on ? 0 : -1;
        r.classList.toggle("active", on);
      });
      if (gone) gone.textContent = "No longer served after " + radio.dataset.retention;
    };
    radios.forEach((r, i) => {
      r.addEventListener("click", () => select(r));
      r.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = radios[(i + 1) % radios.length];
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = radios[(i - 1 + radios.length) % radios.length];
        else if (e.key === "Home") next = radios[0];
        else if (e.key === "End") next = radios[radios.length - 1];
        if (next) {
          e.preventDefault();
          select(next);
          next.focus();
        }
      });
    });
  }

  function landingVerifiableTrust() {
    return html`
      <section class="section section-tinted landing-trust-verify" id="verifiable-trust" aria-labelledby="landing-trust-title">
        <div class="container">
          <div class="trust-verify-grid">
            <div class="trust-verify-copy" data-reveal>
              <span class="kicker">What you can check</span>
              <h2 id="landing-trust-title">Trust from evidence, not quotes.</h2>
              <p>This page shows no testimonials. They cannot be verified. These sources can.</p>
              <ul class="verify-list">
                <li><strong>Threat model.</strong> Encryption protects your content. If the server's database or disks are exposed, an attacker gets encrypted content, file sizes, types and timestamps, not your words or files. VeilDrop never receives your case code.</li>
                <li><strong>Network limits.</strong> Encryption protects content, not who connected. Use Tor Browser if network-level identity matters to you. A VPN only moves trust to its provider.</li>
                <li><strong>Audit status.</strong> No independent third-party security audit has been completed yet. The claims rest on the open source code, published test vectors and automated tests in the repository. That is useful evidence, but it is not a substitute for an independent audit.</li>
              </ul>
              <a class="btn btn-secondary" href="#/security">${icon("shield")} Read the Security page</a>
            </div>
            <aside class="card card-pad audit-card" data-reveal data-delay="80" aria-labelledby="landing-audit-title">
              <h3 id="landing-audit-title">Audit status today</h3>
              <span class="badge badge-warning"><span class="dot"></span> Not independently audited yet</span>
              <dl class="audit-list">
                <div><dt>Open source</dt><dd>Code and test vectors live in the repository.</dd></div>
                <div><dt>Automated checks</dt><dd>Unit, end-to-end and accessibility tests run in CI.</dd></div>
                <div><dt>Independent audit</dt><dd>Not done. No part of VeilDrop has been independently audited yet.</dd></div>
              </dl>
            </aside>
          </div>
        </div>
      </section>`;
  }

  /* Security boundaries: what the design does not cover, stated plainly. */
  function landingBoundaries() {
    const cards = [
      {
        icon: "alert",
        tone: "protect",
        title: "Certificates and sign-in",
        items: [
          "Public TLS certificates still carry classical signatures. Public certificate authorities do not issue post-quantum certificates yet.",
          "The TLS 1.3 handshake on this service negotiates the hybrid X25519MLKEM768 key exchange, so recorded traffic stays protected if a quantum computer later breaks classical key exchange.",
          "Sign-in keys that stay on your own device use classical signatures. They never cross the network, so a stored copy of traffic cannot expose them.",
        ],
      },
      {
        icon: "eye",
        tone: "see",
        title: "Triage metadata",
        items: [
          "The case category and priority are stored in plain text. The service routes and sorts cases by them.",
          "Report text, messages and evidence files stay encrypted. No one reads them for triage.",
        ],
      },
      {
        icon: "key",
        tone: "cannot",
        title: "Keys and passphrases",
        items: [
          "Sign-in password: proves who you are to the server. It is hashed with Argon2id and the plain value is never stored.",
          "Vault passphrase: unlocks your private keys in your browser. It is not sent to the server and cannot be reset by staff.",
          "Offline recovery key: 256 random bits, shown once when you register. It re-opens the vault if you forget the passphrase. Keep it offline.",
        ],
      },
    ];
    return html`
      <section class="section landing-boundaries" id="boundaries" aria-labelledby="landing-boundaries-title">
        <div class="container">
          ${landingHead("Security boundaries", "Where encryption stops", "Some limits come from the web itself. Here they are, in plain terms.", "landing-boundaries-title")}
          <div class="limits-grid">
            ${cards.map((card, i) => html`
              <article class="card card-pad limits-card" data-reveal data-delay="${i * 70}">
                <div class="limits-head">
                  <span class="limits-icon limits-${card.tone}">${icon(card.icon)}</span>
                  <h3>${card.title}</h3>
                </div>
                <ul class="limits-list">
                  ${card.items.map((item) => html`<li>${item}</li>`)}
                </ul>
              </article>`)}
          </div>
        </div>
      </section>`;
  }

  /* The demo viewer box is deployment data. It appears only when
     GET /api/v1/config publishes a read-only viewer account. */
  function landingDemo() {
    const cfg = global.VeilConfig;
    const viewer = cfg && cfg.demoViewer && cfg.demoViewer.username ? cfg.demoViewer : null;
    if (!viewer) return "";
    return html`
      <section class="section section-tinted landing-demo" id="demo" aria-labelledby="landing-demo-title">
        <div class="container">
          <div class="card card-pad landing-demo-card" data-reveal>
            <div class="landing-demo-copy">
              <span class="kicker">Public demo</span>
              <h2 id="landing-demo-title">Look inside the investigator console</h2>
              <p>This deployment runs one shared viewer account, <span class="mono">${viewer.username}</span>. Its credentials are on the investigator sign-in page. Sign in to open and decrypt the cases assigned to it.</p>
              <p>The server locks the rest for that account: no password or profile change, no device sign-in keys, no key rotation, no sending messages, and no revealing burn-on-read messages. Every lock is enforced on the server, not only in the console.</p>
            </div>
            <div class="landing-demo-actions">
              <a class="btn btn-secondary" href="#/investigator/login">${icon("key")} Open the demo sign-in</a>
            </div>
          </div>
        </div>
      </section>`;
  }

  function landingFacts() {
    const facts = [
      { icon: "lock", term: "AES-256-GCM", text: "seals reports, messages and files" },
      { icon: "key", term: "Argon2id + HKDF-SHA-256", text: "stretches your case code, then derives keys" },
      { icon: "shield", term: "X-Wing (ML-KEM-768 + X25519)", text: "wraps each case key for the investigators" },
      { icon: "check", term: "ML-DSA-65 + Ed25519", text: "signs receipts and the organisation root" },
      { icon: "fingerprint", term: "SHA-256", text: "content addressing and integrity checks" },
      { icon: "flame", term: "Burn-on-read", text: "single-use messages consumed once" },
    ];
    return html`
      <section class="facts-band" id="facts" aria-labelledby="landing-facts-title">
        <div class="container">
          <div class="facts-band-head" data-reveal>
            <h2 id="landing-facts-title">Built on standard primitives</h2>
            <a class="text-link" href="#/security">Full crypto details ${icon("arrow")}</a>
          </div>
          <ul class="facts-row">
            ${facts.map((f) => html`
              <li class="facts-item" data-reveal>
                <span class="facts-icon">${icon(f.icon)}</span>
                <span class="facts-text"><strong>${f.term}</strong><span>${f.text}</span></span>
              </li>`)}
          </ul>
        </div>
      </section>`;
  }

  function landingFaq() {
    const faqs = [
      {
        q: "Do I need an account to submit a report?",
        a: "No. VeilDrop does not create reporter accounts or ask for your name, email address or phone number. You receive a case ID and a 7-part case code when you submit the report.",
      },
      {
        q: "What is a case code?",
        a: "A 7-part case code is created in your browser. Together with your case ID, it is the only way to reopen your case. VeilDrop does not store it and cannot reset it. Save both before you close the page.",
      },
      {
        q: "Who can read my report?",
        a: "Your report, messages and files are encrypted on your device before upload. Only you, with your case ID and case code, or an investigator assigned to the case, can decrypt them. The server stores encrypted content and basic metadata such as file sizes and timestamps.",
      },
      {
        q: "How long is my case kept?",
        a: "You choose 24 hours, 7 days, 30 days or 90 days, within the maximum this service allows. When the period ends, the case is marked expired and can no longer be opened. Encrypted data stays in storage; it is not deleted automatically.",
      },
      {
        q: "How does burn-on-read work?",
        a: "You can mark the first message or a reply as burn-on-read. The other side can open it once. After the first open, the server marks it consumed and clears its encrypted content, so it cannot be read again. The message record stays in the database. It cannot be recalled or restored.",
      },
      {
        q: "What can VeilDrop see?",
        a: "The server stores encrypted content, file sizes and types, timestamps, the retention date, the case ID and the category you choose. Connection metadata is visible to the hosting provider. See Plain limits above for the full list. Use Tor Browser if network-level identity matters to you; a VPN only moves trust to its provider.",
      },
      {
        q: "Is VeilDrop independently audited?",
        a: "No independent third-party security audit has been completed yet. The security claims rest on the open source code, published test vectors and automated tests in the repository. That is useful evidence, but it is not the same as an independent audit.",
      },
    ];
    return html`
      <section class="section landing-faq" id="landing-faq" aria-labelledby="landing-faq-title">
        <div class="container">
          ${landingHead("Questions", "Common questions", "Short answers. The full FAQ has more detail.", "landing-faq-title")}
          <div class="landing-faq-list" data-landing-faq>
            ${faqs.map((item, i) => html`
              <div class="landing-faq-item">
                <h3 class="landing-faq-h">
                  <button type="button" class="landing-faq-q" id="landing-faq-q-${i}" aria-expanded="false" aria-controls="landing-faq-a-${i}">
                    <span class="landing-faq-text">${item.q}</span>
                    <span class="landing-faq-icon" aria-hidden="true">${icon("plus")}</span>
                  </button>
                </h3>
                <div class="landing-faq-a" id="landing-faq-a-${i}" role="region" aria-labelledby="landing-faq-q-${i}" hidden>
                  <p>${item.a}</p>
                </div>
              </div>`)}
          </div>
          <p class="landing-faq-more"><a class="text-link" href="#/faq">Read the full FAQ ${icon("arrow")}</a></p>
        </div>
      </section>`;
  }

  function landingCta() {
    return html`
      <section class="landing-cta-wrap">
        <div class="container">
          <div class="cta card card-pad landing-cta" data-reveal>
            <h2>Ready when you are.</h2>
            <p>Everything happens in your browser. There is no account to create.</p>
            <div class="cta-actions">
              <a class="btn btn-primary btn-lg" href="#/submit">Submit a confidential report</a>
              <a class="btn btn-secondary btn-lg" href="#/access">Open an existing case</a>
            </div>
          </div>
        </div>
      </section>`;
  }

  function initLandingFaq(root) {
    const list = root.querySelector("[data-landing-faq]");
    if (!list) return;
    list.querySelectorAll(".landing-faq-q").forEach((btn) => {
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") === "true";
        const panel = document.getElementById(btn.getAttribute("aria-controls"));
        btn.setAttribute("aria-expanded", String(!open));
        if (panel) panel.hidden = open;
      });
    });
  }

  /* ---------------- pages ---------------- */

  function renderHome(mount) {
    mount.innerHTML = raw(shellHTML(html`
      <div class="landing-page">
        <div class="landing-first-screen">
          ${landingHero()}
          ${landingTrustStrip()}
        </div>
        ${landingHowItWorks()}
        ${landingAudience()}
        ${landingPrivacyLimits()}
        ${landingBoundaries()}
        ${landingRetention()}
        ${landingVerifiableTrust()}
        ${landingFacts()}
        ${landingDemo()}
        ${landingFaq()}
        ${landingCta()}
      </div>
    `, { active: "#/", landing: true, minimalFooter: true }));
    bindShell(mount);
    initLandingFaq(mount);
    initRetentionDemo(mount);
  }

  function renderAbout(mount) {
    const steps = [
      { n: "01", icon: "edit", title: "Your browser encrypts", text: "Web Crypto derives keys and seals content with standard primitives before anything is uploaded." },
      { n: "02", icon: "lock", title: "The vault stores sealed bytes", text: "Encrypted reports, files, and envelopes are content-addressed and kept for the period you chose." },
      { n: "03", icon: "key", title: "Recipients unwrap locally", text: "Reporters and investigators decrypt only on their own devices, with keys that never reached the server." },
      { n: "04", icon: "check", title: "Everything is auditable", text: "Signed receipts and tamper-evident events let anyone check the trail end to end." },
    ];
    const principles = [
      { icon: "lock", title: "Privacy by design", text: "If a feature can be built without collecting data, it is. Plaintext never touches the server." },
      { icon: "check", title: "Verifiable security", text: "Standard primitives, signed receipts, and an audit log you can check — not promises." },
      { icon: "users", title: "Accessible reporting", text: "No accounts, no onboarding, and no friction when someone needs to speak up." },
      { icon: "clock", title: "Limits you can read", text: "Retention you choose, burn-on-read replies, and a plain list of what VeilDrop cannot protect." },
    ];
    mount.innerHTML = raw(shellHTML(html`
      <div class="public-page about-page">
        ${pubHero("About VeilDrop", "Confidential reporting, without the trust tax.", "VeilDrop lets people speak up without handing over their identity, and lets reviewers prove that the materials they hold match what was submitted.", heroActions("#/submit", "Submit a confidential report", "#/security", "Read the security page"))}
        <section class="section section-tinted" aria-labelledby="about-why-title">
          <div class="container">
            ${pubHead("Mission", "Why VeilDrop exists", "Most reporting channels ask you to trust the middleman. VeilDrop is built so you do not have to.", "about-why-title")}
            <div class="about-split">
              <div class="about-copy" data-reveal>
                <p>Reporting channels often fail because they collect too much: identities, accounts, and unencrypted messages. That creates one point of failure that can leak, be subpoenaed, or be misused.</p>
                <p>VeilDrop turns that around. Encryption happens in your browser before anything is sent. The service stores only ciphertext and never records your identity. A case lasts only as long as you choose.</p>
                <p>The result is a channel where a reporter's safety does not depend on the operator's goodwill, and where reviewers can check that the materials they hold are exactly what was submitted.</p>
              </div>
              <aside class="card card-pad about-aside" data-reveal aria-labelledby="about-core-title">
                <h3 id="about-core-title">The core idea</h3>
                <ul class="limits-list">
                  <li>Encrypt on the device before anything is uploaded.</li>
                  <li>Keep reporter accounts and identity data out of the system.</li>
                  <li>Let reviewers check sealed bytes and signed receipts.</li>
                </ul>
              </aside>
            </div>
          </div>
        </section>
        <section class="section" aria-labelledby="about-facts-title">
          <div class="container">
            ${pubHead("By the numbers", "Structural facts", "Numbers that come from the design, not from marketing.", "about-facts-title")}
            <div class="pub-facts">
              <div class="card card-pad metric" data-reveal><span class="metric-value">100%</span><span class="metric-label">of content encrypted in your browser before upload</span></div>
              <div class="card card-pad metric" data-reveal data-delay="60"><span class="metric-value">0</span><span class="metric-label">reporter accounts or stored identities</span></div>
              <div class="card card-pad metric" data-reveal data-delay="120"><span class="metric-value">1</span><span class="metric-label">case code you must keep safe</span></div>
              <div class="card card-pad metric" data-reveal data-delay="180"><span class="metric-value">6</span><span class="metric-label">standard crypto primitives in the stack</span></div>
            </div>
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="about-build-title">
          <div class="container">
            ${pubHead("How it is built", "Browser-first, server-minimal", "The heavy work happens where only you can see it.", "about-build-title")}
            <ol class="flow-grid">
              ${steps.map((step, i) => html`
                <li class="flow-step" data-reveal data-delay="${i * 70}">
                  <div class="flow-top">
                    <span class="flow-num">${step.n}</span>
                    <span class="flow-icon">${icon(step.icon)}</span>
                  </div>
                  <h3>${step.title}</h3>
                  <p>${step.text}</p>
                </li>`)}
            </ol>
          </div>
        </section>
        <section class="section" aria-labelledby="about-principles-title">
          <div class="container">
            ${pubHead("Principles", "What VeilDrop optimises for", "Four principles guide every design decision.", "about-principles-title")}
            ${featureCards(principles, 4)}
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="about-creator-title">
          <div class="container">
            ${pubHead("Creator", "The person behind VeilDrop", "This project was created and is maintained by Akash.", "about-creator-title")}
            <div class="about-creator-wrap">
              <div class="card card-pad about-creator" data-reveal>
                <span class="about-creator-icon">${icon("users")}</span>
                <div>
                  <h3>Akash</h3>
                  <p>VeilDrop is designed and maintained by Akash. The threat model, source code, and tests are public, so anyone can check the claims.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
        ${pubCta()}
      </div>
    `, { active: "#/about" }));
    bindShell(mount);
  }

  function renderSecurity(mount) {
    const stack = [
      { icon: "lock", title: "AES-256-GCM", text: "Authenticated encryption for all content objects." },
      { icon: "key", title: "HKDF-SHA-256", text: "Derives the data key from your case code." },
      { icon: "shield", title: "HPKE · X25519 + ML-KEM-768", text: "Hybrid post-quantum HPKE wraps the data key for the case envelope." },
      { icon: "check", title: "Ed25519 + ML-DSA-65", text: "Dual signatures sign receipts and audit events for verification." },
      { icon: "fingerprint", title: "SHA-256", text: "Content addressing and integrity checks." },
      { icon: "flame", title: "Burn-on-read", text: "One-shot messages that expire after a single open." },
    ];
    const threats = [
      { icon: "shield", title: "Server compromise", text: "An attacker who obtains the vault's database and disks gets ciphertext, sizes, and timestamps — nothing readable." },
      { icon: "users", title: "Insider access", text: "Operators never hold decryption keys. Recovery secrets exist only on the reporter's device." },
      { icon: "flame", title: "Retention after the fact", text: "Burn-on-read messages are removed from listings and their encrypted payload is cleared in one atomic operation. Expired cases stop being served; their encrypted data remains in storage." },
    ];
    const hardening = [
      { icon: "activity", title: "Tamper-evident audit log", text: "Every security event is hashed and signed. Any change to the log is detectable." },
      { icon: "check", title: "Signed receipts", text: "Submissions return a hybrid-signed receipt (Ed25519 + ML-DSA-65) binding you to the exact ciphertext stored." },
      { icon: "file", title: "Content-addressed evidence", text: "Files are stored by SHA-256 hash, so tampering or corruption is detectable." },
      { icon: "lock", title: "Row-level access control", text: "Case records are scoped to assigned investigators. Unassigned access is denied at the database layer." },
      { icon: "clock", title: "Auto-expiry sweep", text: "A scheduled job marks expired cases and revokes their envelopes so expired cases cannot be opened." },
      { icon: "flame", title: "Atomic burn", text: "Burn-on-read consumes under a row lock — concurrent attempts result in exactly one success." },
    ];
    mount.innerHTML = raw(shellHTML(html`
      <div class="public-page security-page">
        ${pubHero("Security", "Zero-knowledge by construction.", "What VeilDrop protects, how it protects it, and where the protection stops.", heroActions("#/submit", "Submit a confidential report", "#threat-model", "Read the threat model"))}
        <section class="section section-tinted" id="threat-model" aria-labelledby="sec-threat-title">
          <div class="container">
            ${pubHead("Threat model", "What VeilDrop defends against", "The system is designed so that a compromise of the service does not reveal your content.", "sec-threat-title")}
            ${featureCards(threats, 3)}
            ${pubNote("info", "What encryption does not do", html`Client-side encryption protects <strong>content</strong>. Network metadata — your IP address, the timing and volume of traffic — stays visible to the hosting provider. Use a VPN or Tor for more anonymity. VeilDrop cannot hide the fact that someone connected.`)}
          </div>
        </section>
        <section class="section" aria-labelledby="sec-stack-title">
          <div class="container">
            ${pubHead("Cryptographic stack", "Standard primitives, open code", "No custom algorithms. Each building block is a well-studied standard, and the code and test vectors live in the repository.", "sec-stack-title")}
            ${featureCards(stack, 3)}
            ${pubNote("key", "Key custody", "Your case code derives the key that wraps your case data key. The vault stores only the wrapped key. Without your code, the case cannot be recovered — including by VeilDrop staff. There is no backdoor and no reset.")}
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="sec-harden-title">
          <div class="container">
            ${pubHead("Operational hardening", "Layers around the sealed core", "Defense in depth so the ciphertext stays safe and the trail stays honest.", "sec-harden-title")}
            ${featureCards(hardening, 3)}
          </div>
        </section>
        <section class="section" aria-labelledby="sec-check-title">
          <div class="container">
            ${pubHead("What you can check", "Trust from evidence, not quotes", "Anyone can check these sources. Read them before you trust a claim on this site.", "sec-check-title")}
            <div class="trust-verify-grid">
              <div class="trust-verify-copy" data-reveal>
                <ul class="verify-list">
                  <li><strong>Threat model.</strong> Encryption protects your content. If the vault's database or disks are exposed, an attacker gets ciphertext, file sizes, and timestamps — not your words or files. Operators never hold your case code.</li>
                  <li><strong>Network limits.</strong> Encryption protects content, not who connected. Use Tor Browser if network-level identity matters to you. A VPN only moves trust to its provider.</li>
                  <li><strong>Test vectors.</strong> The repository publishes cross-language test vectors for the cryptographic protocol, so the implementation can be checked independently.</li>
                  <li><strong>Automated checks.</strong> Unit, end-to-end, and accessibility tests run in CI. Passing tests are useful evidence, but they are not a substitute for an independent audit.</li>
                </ul>
                <a class="btn btn-secondary" href="#/faq">${icon("info")} Read the FAQ</a>
              </div>
              ${auditStatusCard()}
            </div>
          </div>
        </section>
        <section class="section section-tinted" aria-labelledby="sec-limits-title">
          <div class="container">
            ${pubHead("Plain limits", "What VeilDrop can and cannot see", "Encryption has clear edges. Here is the honest version.", "sec-limits-title")}
            <div class="limits-grid">
              <article class="card card-pad limits-card" data-reveal>
                <div class="limits-head">
                  <span class="limits-icon limits-see">${icon("eye")}</span>
                  <h3>What the vault stores</h3>
                </div>
                <ul class="limits-list">
                  <li>Encrypted reports, messages, and evidence.</li>
                  <li>File sizes and types, timestamps, retention dates, and the case ID.</li>
                  <li>A wrapped key that only your case code can unwrap.</li>
                  <li>Signed receipts and audit records.</li>
                </ul>
              </article>
              <article class="card card-pad limits-card" data-reveal data-delay="70">
                <div class="limits-head">
                  <span class="limits-icon limits-cannot">${icon("eyeOff")}</span>
                  <h3>What VeilDrop never sees</h3>
                </div>
                <ul class="limits-list">
                  <li>The text of your report, messages, or evidence files.</li>
                  <li>Your name or contact details. There is no reporter account.</li>
                  <li>Your case code. It stays in your browser and is never uploaded.</li>
                  <li>File contents before your browser encrypts them.</li>
                </ul>
              </article>
              <article class="card card-pad limits-card" data-reveal data-delay="140">
                <div class="limits-head">
                  <span class="limits-icon limits-protect">${icon("alert")}</span>
                  <h3>Honest limits</h3>
                </div>
                <ul class="limits-list">
                  <li>Network metadata such as your IP address and request timing is visible to the hosting provider.</li>
                  <li>Encryption protects content, not traffic patterns. Use a VPN or Tor when network identity matters.</li>
                  <li>Public TLS certificates still use classical signatures. Public certificate authorities do not issue post-quantum certificates yet.</li>
                  <li>The case category and priority are stored in plain text so cases can be routed and sorted.</li>
                  <li>A compromised device, browser extension, or malware can read what you type or see on screen.</li>
                  <li>Someone watching your screen, or a recipient who shares what you sent, is outside the threat model.</li>
                </ul>
              </article>
            </div>
          </div>
        </section>
        ${pubCta()}
      </div>
    `, { active: "#/security" }));
    bindShell(mount);
  }

  function renderFeatures(mount) {
    const items = [
      { icon: "lock", title: "End-to-end encryption", text: "Reports, replies, and evidence are sealed with AES-256-GCM keys derived on your device. The server stores ciphertext." },
      { icon: "fingerprint", title: "No-account anonymity", text: "There is no profile, email, or password to compromise. A case ID and case code are the whole credential." },
      { icon: "flame", title: "Burn-on-read replies", text: "Mark messages to become unreadable after one open. Useful for sensitive one-time disclosures." },
      { icon: "file", title: "Sealed evidence vault", text: "Upload multiple files that are encrypted in your browser and decrypted only on download, on your device." },
      { icon: "check", title: "Verifiable receipts", text: "Each submission returns a signed receipt. Check it anytime to prove the vault holds exactly what you sent." },
      { icon: "clock", title: "Retention control", text: "Pick how long your case lives. When it expires, sealed materials stop being served." },
      { icon: "users", title: "Structured case conversations", text: "Return with your case ID to answer investigator questions without revealing who you are." },
      { icon: "activity", title: "Tamper-evident audit", text: "Investigator actions are logged and signed, giving administrators a trail they can check." },
      { icon: "shield", title: "Zero-knowledge storage", text: "The vault stores ciphertext, sizes, timestamps, and wrapped keys — nothing that can read your content." },
    ];
    mount.innerHTML = raw(shellHTML(html`
      <div class="public-page features-page">
        ${pubHero("Features", "Encrypted before it leaves your device.", "Reports, evidence, and replies stay sealed in the browser. These are the features that make that work.", heroActions("#/submit", "Submit a report", "#/security", "Read the security page"))}
        <section class="section section-tinted" aria-labelledby="feat-all-title">
          <div class="container">
            ${pubHead("The full toolkit", "Nine capabilities, one guarantee", "All encryption happens in your browser with the Web Crypto API.", "feat-all-title")}
            ${featureCards(items, 3)}
          </div>
        </section>
        <section class="section" aria-labelledby="feat-compare-title">
          <div class="container">
            ${pubHead("Compare honestly", "What VeilDrop is — and is not", "Clarity beats marketing.", "feat-compare-title")}
            <div class="compare-grid">
              <article class="card card-pad" data-reveal>
                <h3>${icon("check")} It is</h3>
                <ul class="limits-list">
                  <li>Client-side encrypted reporting and file exchange</li>
                  <li>Anonymous, credential-free reporter access</li>
                  <li>A verifiable, tamper-evident audit trail</li>
                  <li>Retention and burn-on-read controls</li>
                </ul>
              </article>
              <article class="card card-pad" data-reveal data-delay="80">
                <h3>${icon("alert")} It is not</h3>
                <ul class="limits-list">
                  <li>An anonymity network — network metadata still exists</li>
                  <li>A data-recovery service — lose your code, lose the case</li>
                  <li>A legal-immunity shield — no tool replaces legal advice</li>
                  <li>Your only measure — pair it with a VPN or Tor and good practice</li>
                </ul>
              </article>
            </div>
          </div>
        </section>
        ${pubCta()}
      </div>
    `, { active: "#/features" }));
    bindShell(mount);
  }

  const FAQ_CATEGORIES = [
    { id: "privacy", label: "Privacy & anonymity" },
    { id: "access", label: "Access & credentials" },
    { id: "security", label: "Encryption & verification" },
    { id: "retention", label: "Retention & messages" },
  ];

  function renderFaq(mount) {
    const faqs = [
      { cat: "privacy", q: "Is my identity known to VeilDrop?", a: "No. VeilDrop creates no account and stores no name, email, or phone number. Your case ID and case code are generated on your device. VeilDrop cannot tie a report back to you. As with any website, your network metadata (IP address, timing) is visible to the hosting provider, so use a VPN or Tor for stronger anonymity." },
      { cat: "privacy", q: "Can anyone at VeilDrop read my report?", a: "No. Reports are encrypted in your browser before upload. The vault stores only ciphertext and a wrapped key. Your case code — which unwraps that key — exists only on your device. Staff, database administrators, and a fully compromised server still cannot read the content." },
      { cat: "access", q: "How do I get back into my case?", a: "You return with two things: the case ID and your case code. Enter both on the Access page and your browser re-derives the key to decrypt the case. Save them somewhere safe — VeilDrop cannot reset or recover either one." },
      { cat: "access", q: "What if I lose my case code?", a: "The case becomes unrecoverable. There is intentionally no backdoor: the vault cannot unwrap your case key without it. If you lose it, you can submit a new case." },
      { cat: "security", q: "Can I verify my receipt?", a: "Yes. Every submission returns a receipt with a hybrid Ed25519 + ML-DSA-65 signature. The receipt binds the case ID, the ciphertext hash, and a timestamp. Your browser recomputes the signed message and checks both signatures against the receipt keys pinned into the app, so you can confirm the vault holds exactly what you submitted. If a signature does not verify, the receipt is shown as failed rather than verified." },
      { cat: "security", q: "Who decrypts my evidence files?", a: "Only the holder of the case data key — you, and an investigator assigned to the case. Downloads fetch the sealed bytes and decrypt locally in the browser. The server never decrypts anything." },
      { cat: "security", q: "Is VeilDrop open source?", a: "Yes. The source code, test vectors, and automated tests are public in the repository under the MIT license. Anyone can read the protocol and check the claims. Code review is not the same as an independent security audit." },
      { cat: "retention", q: "What is burn-on-read?", a: "A message marked burn-on-read is delivered at most once. When it is opened, the server atomically marks it consumed and clears its encrypted payload, and removes it from listings. The message record stays in the database. A second attempt returns an error." },
      { cat: "retention", q: "What happens when my case expires?", a: "You choose the retention period when you submit. When it passes, a sweep marks the case expired, revokes its envelope, and the sealed materials stop being served. The encrypted rows and files still remain in storage; they are not deleted automatically." },
    ];
    mount.innerHTML = raw(shellHTML(html`
      <div class="public-page faq-page">
        ${pubHero("FAQ", "Questions, answered honestly.", "If your question is not here, use the contact page — or better, start a report and ask inside your case.")}
        <section class="section section-tinted" aria-labelledby="faq-topics-title">
          <div class="container narrow">
            ${pubHead("Questions", "Browse by topic", "Pick a category, then open a question.", "faq-topics-title")}
            <div class="faq-tabs" role="tablist" aria-label="FAQ categories" data-faq-tabs>
              ${FAQ_CATEGORIES.map((c, i) => html`
                <button type="button" class="faq-tab" id="faq-tab-${c.id}" role="tab" aria-selected="${i === 0 ? "true" : "false"}" aria-controls="faq-panel-${c.id}" tabindex="${i === 0 ? 0 : -1}">
                  ${c.label} <span class="count">${faqs.filter((f) => f.cat === c.id).length}</span>
                </button>`)}
            </div>
            <div class="faq-panels">
              ${FAQ_CATEGORIES.map((c, i) => html`
                <div class="pub-faq-panel" id="faq-panel-${c.id}" role="tabpanel" aria-labelledby="faq-tab-${c.id}" ${i === 0 ? "" : raw("hidden")}>
                  <div class="pub-faq-list">
                    ${faqs.filter((f) => f.cat === c.id).map((f, j) => html`
                      <div class="pub-faq-item">
                        <h3 class="pub-faq-h">
                          <button type="button" class="faq-q pub-faq-q" id="faq-q-${c.id}-${j}" aria-expanded="false" aria-controls="faq-a-${c.id}-${j}">
                            <span class="pub-faq-text">${f.q}</span>
                            <span class="pub-faq-icon" aria-hidden="true">${icon("plus")}</span>
                          </button>
                        </h3>
                        <div class="pub-faq-a" id="faq-a-${c.id}-${j}" role="region" aria-labelledby="faq-q-${c.id}-${j}" hidden>
                          <p>${f.a}</p>
                        </div>
                      </div>`)}
                  </div>
                </div>`)}
            </div>
            <div class="card card-pad faq-cta pub-faq-cta" data-reveal>
              <h2>Still curious?</h2>
              <p>Get in touch through the contact page, or start an encrypted case.</p>
              <div class="cta-actions">
                <a class="btn btn-primary" href="#/contact">Contact</a>
                <a class="btn btn-secondary" href="#/submit">Start a report</a>
              </div>
            </div>
          </div>
        </section>
      </div>
    `, { active: "#/faq" }));
    bindShell(mount);
  }

  function renderContact(mount) {
    mount.innerHTML = raw(shellHTML(html`
      <div class="public-page contact-page">
        ${pubHero("Contact", "Talk to the team.", "Questions about deploying VeilDrop, a security disclosure, or press. For anything sensitive, use the encrypted report form.")}
        <section class="section section-tinted">
          <div class="container">
            <div class="contact-grid">
              <div class="card card-pad contact-form-card" data-reveal>
                <h2>Send a message</h2>
                <p class="contact-sub">This form opens your email app with the message ready to send. Email is not end-to-end encrypted — for anything sensitive, use a <a href="#/submit">live encrypted report</a> instead.</p>
                <form id="contact-form" class="contact-form" novalidate>
                  <div class="field">
                    <label for="cf-name">Name <span class="req">*</span></label>
                    <input class="input" id="cf-name" name="name" type="text" autocomplete="name" required placeholder="Your name" aria-describedby="cf-name-error" />
                    <span class="field-error" id="cf-name-error">Please enter your name.</span>
                  </div>
                  <div class="field">
                    <label for="cf-email">Email <span class="req">*</span></label>
                    <input class="input" id="cf-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com" aria-describedby="cf-email-error" />
                    <span class="field-error" id="cf-email-error">Please enter a valid email address.</span>
                  </div>
                  <div class="field">
                    <label for="cf-subject">Subject <span class="req">*</span></label>
                    <input class="input" id="cf-subject" name="subject" type="text" required placeholder="What is this about?" aria-describedby="cf-subject-error" />
                    <span class="field-error" id="cf-subject-error">Please add a subject.</span>
                  </div>
                  <div class="field">
                    <label for="cf-message">Message <span class="req">*</span></label>
                    <textarea class="textarea" id="cf-message" name="message" rows="5" required placeholder="Tell us a little more…" aria-describedby="cf-message-error"></textarea>
                    <span class="field-error" id="cf-message-error">Please write a short message.</span>
                  </div>
                  <button class="btn btn-primary" type="submit">${icon("arrow")} Send message</button>
                  <p class="form-note" id="contact-form-note" role="status" aria-live="polite"></p>
                </form>
              </div>
              <div class="contact-side">
                <article class="card card-pad" data-reveal>
                  <h3>${icon("users")} Deployment</h3>
                  <p>Interested in running VeilDrop for your organisation? We can walk through the architecture, threat model, and rollout.</p>
                  ${contactButton("VeilDrop deployment inquiry")}
                </article>
                <article class="card card-pad" data-reveal data-delay="80">
                  <h3>${icon("shield")} Security disclosures</h3>
                  <p>Found a vulnerability? Please follow responsible disclosure — describe the issue without exposing live data.</p>
                  ${contactButton("Security disclosure")}
                </article>
                <article class="card card-pad" data-reveal data-delay="160">
                  <h3>${icon("activity")} Press and partners</h3>
                  <p>Media and partner inquiries are welcome. We respond to verified requests within a few business days.</p>
                  ${contactButton("Press / partnership")}
                </article>
              </div>
            </div>
          </div>
        </section>
      </div>
    `, { active: "#/contact" }));
    bindShell(mount);
  }

  function runSelfCheck() {
    const results = [];
    const t = (name, fn) => {
      try { fn(); results.push({ name, ok: true }); }
      catch (err) { results.push({ name, ok: false, err: err.message }); }
    };

    t("all six routes resolve to renderers", () => {
      const map = {
        "/": renderHome, "/about": renderAbout, "/security": renderSecurity,
        "/features": renderFeatures, "/faq": renderFaq, "/contact": renderContact,
      };
      Object.values(map).forEach((fn) => { if (typeof fn !== "function") throw new Error("missing renderer"); });
    });

    t("PAGES lists all six public pages", () => {
      if (PAGES.length !== 6) throw new Error("PAGES.length = " + PAGES.length);
      if (!PAGES.some((p) => p.href === "#/contact")) throw new Error("contact link missing");
    });

    t("SiteShell mounts nav + footer landmarks", () => {
      const html = shellHTML("<h1>probe</h1>", { active: "#/" });
      if (!html.includes('role="banner"')) throw new Error("missing banner");
      if (!html.includes('role="contentinfo"')) throw new Error("missing contentinfo");
      if (!html.includes("<h1>probe</h1>")) throw new Error("content not mounted");
    });

    t("accordion / reveal / tabs helpers present", () => {
      const helpers = [initReveal, initFaqTabs, initScrollNav, initHeroGlow, bindContactForm];
      helpers.forEach((h) => { if (typeof h !== "function") throw new Error("helper missing"); });
    });

    return results;
  }

  const api = {
    renderHome, renderAbout, renderSecurity, renderFeatures, renderFaq, renderContact,
    contactEmail, runSelfCheck,
  };
  if (global) global.VeilSite = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof require === "function" && require.main === module) {
    const results = runSelfCheck();
    results.forEach((r) => console.log((r.ok ? "  ok  " : "  FAIL ") + r.name + (r.ok ? "" : " -> " + r.err)));
    const failed = results.filter((r) => !r.ok);
    console.log(failed.length ? failed.length + " site.js self-check failure(s)" : "site.js self-check passed (" + results.length + " checks)");
    process.exit(failed.length ? 1 : 0);
  }
})(typeof window !== "undefined" ? window : null);
