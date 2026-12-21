/* Auto-escaping tagged template helper.
   html`<p>${userText}</p>` escapes every interpolation by default.
   Wrap trusted HTML fragments in raw(...) to opt out explicitly. */
(function (global) {
  const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
  }

  class Raw {
    constructor(value) {
      this.value = String(value == null ? "" : value);
    }
    toString() {
      return this.value;
    }
  }

  function raw(value) {
    return value instanceof Raw ? value : new Raw(value);
  }

  function renderValue(value) {
    if (value == null) return "";
    if (value instanceof Raw) return value.value;
    if (Array.isArray(value)) return value.map(renderValue).join("");
    return esc(value);
  }

  function html(strings, ...values) {
    let out = strings[0];
    for (let i = 0; i < values.length; i++) {
      out += renderValue(values[i]) + strings[i + 1];
    }
    return new Raw(out);
  }

  const api = { html, raw, esc, Raw, isRaw: (value) => value instanceof Raw };
  global.VeilHTML = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
