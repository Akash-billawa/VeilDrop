/* Bind the shared secret-field toggle on the static component sheet. */
(function () {
  if (window.VeilUI && typeof window.VeilUI.secretToggles === "function") {
    window.VeilUI.secretToggles();
  }
})();
