/* Unit checks for the auto-escaping html`` helper. Run: node frontend/tests/html-helper.test.cjs */
const assert = require("node:assert/strict");
const { html, raw, esc, isRaw } = require("../js-src/html.js");

assert.equal(String(html`<p>${"a & b <script>"}</p>`), "<p>a &amp; b &lt;script&gt;</p>");
assert.equal(String(html`<span title="${'" onmouseover="x'}">ok</span>`), '<span title="&quot; onmouseover=&quot;x">ok</span>');
assert.equal(String(html`<p>${"'"}${"&"}${"<"}${">"}${'"'}</p>`), "<p>&#39;&amp;&lt;&gt;&quot;</p>");
assert.equal(String(html`<p>${null}${undefined}${0}${false}</p>`), "<p>0false</p>");
assert.equal(String(html`<ul>${["<a>", "<b>"].map((x) => html`<li>${x}</li>`)}</ul>`), "<ul><li>&lt;a&gt;</li><li>&lt;b&gt;</li></ul>");
assert.equal(String(html`<div>${raw("<b>trusted</b>")}</div>`), "<div><b>trusted</b></div>");
assert.equal(String(html`<div>${html`<i>${"<x>"}</i>`}</div>`), "<div><i>&lt;x&gt;</i></div>");
assert.equal(isRaw(html`x`), true);
assert.equal(isRaw("x"), false);
assert.equal(esc("&<>\"'"), "&amp;&lt;&gt;&quot;&#39;");
console.log("html-helper: PASS");
