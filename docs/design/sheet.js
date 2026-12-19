/* Theme switch for docs/design/component-sheet.html: ?theme=dark or ?theme=light */
(function () {
  var m = /[?&]theme=(dark|light)/.exec(window.location.search);
  var theme = m ? m[1] : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", theme);
  var link = document.querySelector("[data-other-theme]");
  if (link) {
    var other = theme === "dark" ? "light" : "dark";
    link.href = "?theme=" + other;
    link.textContent = "View " + other + " theme";
  }
})();
