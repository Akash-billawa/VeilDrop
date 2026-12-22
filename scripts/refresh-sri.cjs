#!/usr/bin/env node
/* Refresh Subresource Integrity hashes and cache-busting versions for the
   self-hosted assets listed in frontend/index.html.

   Usage:  node scripts/refresh-sri.cjs
           node scripts/refresh-sri.cjs --check   (exit 1 when out of date)

   A changed file gets a new hash and the next ?v=N. A file whose content did
   not change keeps its version, so a deploy only invalidates what it must.
   Run this after editing frontend/index.html by hand. The normal workflow is
   `node scripts/build-frontend.cjs`, which rewrites hashed assets and
   index.html with matching SRI in one step. */

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const frontendDir = path.join(root, "frontend");
const indexPath = path.join(frontendDir, "index.html");
const checkOnly = process.argv.includes("--check");

const original = fs.readFileSync(indexPath, "utf8");
const missing = [];

const updated = original.replace(/<(link|script)\b[^>]*>/g, (tag) => {
  const asset = tag.match(/\b(?:href|src)="((?:css|js)\/[^"?]+)(?:\?v=(\d+))?"/);
  if (!asset) return tag;

  const rel = asset[1];
  const currentVersion = asset[2] ? Number(asset[2]) : 0;
  const filePath = path.join(frontendDir, rel);
  if (!fs.existsSync(filePath)) {
    missing.push(rel);
    return tag;
  }

  const raw = fs.readFileSync(filePath);
  // Hash LF-normalised bytes so the result is identical on every platform
  // (a Windows checkout may hold CRLF line endings; the served bytes are LF).
  const lfOnly = raw.toString("utf8").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const content = Buffer.from(lfOnly, "utf8");
  const hash = "sha384-" + crypto.createHash("sha384").update(content).digest("base64");
  const previousHash = (tag.match(/\bintegrity="([^"]*)"/) || [])[1];
  const changed = previousHash !== hash;
  const version = changed ? currentVersion + 1 : currentVersion;

  let next = tag.replace(/\b(href|src)="[^"]*"/, `$1="${rel}?v=${version}"`);
  next = next.replace(/\bintegrity="[^"]*"/, `integrity="${hash}"`);
  if (!/\bcrossorigin=/.test(next)) next = next.replace(/\s*>$/, ' crossorigin="anonymous">');
  return next;
});

if (missing.length) {
  console.error("refresh-sri: missing files referenced by index.html:", missing.join(", "));
  process.exit(1);
}

if (updated === original) {
  console.log("refresh-sri: up to date");
  process.exit(0);
}

if (checkOnly) {
  console.error("refresh-sri: index.html is out of date; run node scripts/refresh-sri.cjs");
  process.exit(1);
}

fs.writeFileSync(indexPath, updated);
console.log("refresh-sri: rewritten frontend/index.html");
