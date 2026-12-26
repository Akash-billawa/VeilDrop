/* VeilDrop app entry — mounts routes and starts the router. */
(function () {
  window.VeilTheme.init();
  document.addEventListener("click", (e) => {
    /* The skip link moves focus into the page landmark without touching the
       hash, so the hash router does not treat "#main" as a route. */
    const skip = e.target.closest("a.skip-link");
    if (skip) {
      const target = document.querySelector(skip.getAttribute("href"));
      if (target) {
        e.preventDefault();
        target.focus();
        target.scrollIntoView({ block: "start" });
      }
      return;
    }
    const go = e.target.closest("[data-go]");
    if (go && !go.closest("a")) {
      e.preventDefault();
      window.location.hash = go.dataset.go;
    }
  });

  function routeLoadError(el) {
    const { html, raw } = window.VeilHTML;
    el.innerHTML = html`
      <main class="site-main" id="main" tabindex="-1">
        <section class="empty" role="alert">
          <div class="empty-icon">${raw(window.VeilUI.icon("alert"))}</div>
          <h2>This page could not load</h2>
          <p>Check your connection and try again.</p>
          <button class="btn btn-primary" data-go="/">Back to home</button>
        </section>
      </main>`;
  }

  /* Reporter and investigator code loads only when one of their routes opens. */
  function loadRoute(name, call) {
    const loader = window.VeilRouteBundles && window.VeilRouteBundles[name];
    if (typeof loader !== "function") return Promise.resolve(routeLoadError(call.el));
    return loader()
      .then(() => {
        const mod = name === "reporter" ? window.VeilReporter : window.VeilInvestigator;
        if (!mod || typeof mod[call.method] !== "function") throw new Error("route module missing");
        return mod[call.method](...call.args);
      })
      .catch(() => routeLoadError(call.el));
  }
  const reporterRoute = (method, ...args) => (el, p) =>
    loadRoute("reporter", { el, method, args: method === "renderAccess" ? [el, p] : [el] });
  const investigatorRoute = (method, ...args) => (el, p) =>
    loadRoute("investigator", {
      el,
      method,
      args: method === "renderShell" ? (args[0] === "case" ? [el, "case", p] : [el, args[0]]) : [el],
    });

  const router = window.VeilRouter.init({
    "/": (el) => window.VeilSite.renderHome(el),
    "/about": (el) => window.VeilSite.renderAbout(el),
    "/security": (el) => window.VeilSite.renderSecurity(el),
    "/features": (el) => window.VeilSite.renderFeatures(el),
    "/faq": (el) => window.VeilSite.renderFaq(el),
    "/contact": (el) => window.VeilSite.renderContact(el),

    "/submit": reporterRoute("renderSubmit"),
    "/case": reporterRoute("renderReporterCase"),
    "/access": reporterRoute("renderAccess"),

    "/investigator/login": investigatorRoute("renderLogin"),
    "/register": (el, p) =>
      loadRoute("investigator", { el, method: "renderRegister", args: [el, p] }),
    "/investigator/overview": investigatorRoute("renderShell", "overview"),
    "/investigator/cases": investigatorRoute("renderShell", "cases"),
    "/investigator/critical": investigatorRoute("renderShell", "critical"),
    "/investigator/security": investigatorRoute("renderShell", "security"),
    "/investigator/audit": investigatorRoute("renderShell", "audit"),
    "/investigator/settings": investigatorRoute("renderShell", "settings"),
    "/investigator/case/:id": investigatorRoute("renderShell", "case"),
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      window.VeilUI.openPalette([
        { label: "Home", hint: "Reporter landing", href: "/", icon: "shield" },
        { label: "Submit a report", hint: "Start the wizard", href: "/submit", icon: "plus" },
        { label: "Access a case", hint: "Enter case ID + secret", href: "/access", icon: "key" },
        { label: "Investigator overview", hint: "Dashboards", href: "/investigator/overview", icon: "activity" },
        { label: "All cases", hint: "List, filter, sort", href: "/investigator/cases", icon: "file" },
        { label: "Needs attention", hint: "Awaiting action or expiring soon", href: "/investigator/critical", icon: "flame" },
        { label: "Security center", hint: "Posture and policies", href: "/investigator/security", icon: "shield" },
        { label: "Audit log", hint: "Tamper-evident events", href: "/investigator/audit", icon: "clock" },
        { label: "Settings", hint: "Profile and preferences", href: "/investigator/settings", icon: "settings" },
      ], { placeholder: "Jump to a page…" });
    }
  });

  /* One runtime config read. The contact address is server data (SEE
     VEILDROP_CONTACT_EMAIL), not source code, so the same build can serve
     different deployments. A failed read leaves it empty; the site still
     renders and hides the mail links. */
  fetch("/api/v1/config", { headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
    .then((cfg) => {
      window.VeilConfig = {
        contactEmail: cfg.contact_email || "",
        hostingProviders: cfg.hosting_providers || "",
        quickExitUrl: cfg.quick_exit_url || "",
        maxFilesPerCase: Number(cfg.max_files_per_case) || 0,
        maxUploadSize: Number(cfg.max_upload_size) || 0,
        demoViewer: cfg.demo_viewer || null,
        registrationMode: cfg.registration_mode || "invite",
      };
    })
    .finally(() => router.start());
})();
