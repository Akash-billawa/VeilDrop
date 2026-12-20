/* VeilDrop theme manager — light / dark, system preference, persistence. */
window.VeilTheme = (() => {
  const KEY = "veildrop-theme";

  function current() {
    return document.documentElement.getAttribute("data-theme") || "light";
  }

  function apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(KEY, theme); } catch (_) {}
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => {
      b.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
      if (window.VeilUI && window.VeilUI.themeIcon) b.innerHTML = window.VeilUI.themeIcon(theme);
    });
  }

  function toggle() {
    apply(current() === "dark" ? "light" : "dark");
  }

  function initDemoNotice() {
    const notice = document.querySelector(".demo-notice");
    const syncNoticeHeight = () => {
      let h = 0;
      if (notice && !notice.hidden) {
        const r = notice.getBoundingClientRect();
        h = Math.max(0, Math.round(Math.min(r.height, r.bottom)));
      }
      document.documentElement.style.setProperty("--notice-height", h + "px");
    };
    if (!notice) { syncNoticeHeight(); return; }
    const KEY = "veildrop-demo-notice";
    try { if (sessionStorage.getItem(KEY) === "dismissed") { notice.hidden = true; syncNoticeHeight(); return; } } catch (_) {}
    const wrap = notice.querySelector(".container") || notice;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "demo-notice-dismiss";
    btn.setAttribute("aria-label", "Dismiss demo notice");
    btn.innerHTML = '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    btn.addEventListener("click", () => {
      notice.hidden = true;
      syncNoticeHeight();
      try { sessionStorage.setItem(KEY, "dismissed"); } catch (_) {}
    });
    wrap.appendChild(btn);
    syncNoticeHeight();
    window.addEventListener("resize", syncNoticeHeight);
    window.addEventListener("scroll", syncNoticeHeight, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncNoticeHeight);
  }

  function init() {
    initDemoNotice();
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (_) {}
    const theme = saved || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    apply(theme);
    if (window.matchMedia) {
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
        let cur = null;
        try { cur = localStorage.getItem(KEY); } catch (_) {}
        if (!cur) apply(e.matches ? "dark" : "light");
      });
    }
    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-theme-toggle]");
      if (t) { e.preventDefault(); toggle(); }
    });
  }

  return { init, current, apply, toggle };
})();
