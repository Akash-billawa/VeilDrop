/* Receipt verification tests — run with: node frontend/tests/receipt-verify.test.cjs
 *
 * The server signs a canonical string with a hybrid Ed25519 + ML-DSA-65
 * signature. The browser must verify BOTH halves against the receipt keys
 * pinned in trust-anchor.js, and must reject anything that does not check out.
 * These tests build signatures with the same primitives the server uses and
 * assert the client verifier accepts the good ones and rejects the bad ones.
 */
"use strict";
const assert = require("assert");
const path = require("path");
const fs = require("fs");

global.window = global;
require("../js-src/pq-bundle.js");
require("../js-src/trust-anchor.js");

const pq = global.VeilPQ;
const anchor = global.VeilTrustAnchor;

const { ed25519 } = require("@noble/curves/ed25519.js");
const { ml_dsa65 } = require("@noble/post-quantum/ml-dsa.js");

const hexToBytes = (h) => Uint8Array.from(Buffer.from(h, "hex"));
const bytesToHex = (b) => Buffer.from(b).toString("hex");

let passed = 0;
function ok(name) { passed++; console.log("ok -", name); }

const CASE = "VEIL-TESTCASE01";
const HASH = "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const CV = 1;
const TS = "2026-12-21T12:00:00.000000+00:00";

function canonical() {
  return pq.canonicalReceipt(CASE, HASH, CV, TS);
}

function hybridSign(edPriv, pqSeed) {
  const msg = new TextEncoder().encode(canonical());
  const edSig = ed25519.sign(msg, edPriv);
  const pqKey = ml_dsa65.keygen(pqSeed);
  const pqSig = ml_dsa65.sign(msg, pqKey.secretKey);
  const out = new Uint8Array(5 + 64 + 3309);
  out.set(new TextEncoder().encode("VDHS1"), 0);
  out.set(edSig, 5);
  out.set(pqSig, 5 + 64);
  return { sig: out, edPub: ed25519.getPublicKey(edPriv), pqPub: pqKey.publicKey };
}

function testCanonicalString() {
  assert.strictEqual(
    canonical(),
    `case_id=${CASE}&ciphertext_hash=${HASH}&crypto_ver=${CV}&ts=${TS}`
  );
  ok("canonical receipt string matches the server format");
}

function testHybridRoundTrip() {
  const edPriv = ed25519.utils.randomSecretKey();
  const pqSeed = new Uint8Array(32).fill(11);
  const { sig, edPub, pqPub } = hybridSign(edPriv, pqSeed);
  assert.strictEqual(sig.length, pq.RECEIPT_HYBRID_SIG_SIZE);
  assert.strictEqual(
    pq.verifyHybridReceipt(CASE, HASH, CV, TS, sig, edPub, pqPub),
    true,
    "a valid hybrid receipt must verify"
  );
  ok("valid hybrid receipt verifies (both halves)");
}

function testHybridRejectsTampering() {
  const edPriv = ed25519.utils.randomSecretKey();
  const pqSeed = new Uint8Array(32).fill(12);
  const { sig, edPub, pqPub } = hybridSign(edPriv, pqSeed);

  assert.strictEqual(
    pq.verifyHybridReceipt(CASE, "sha256:deadbeef", CV, TS, sig, edPub, pqPub),
    false,
    "a changed ciphertext hash must fail"
  );
  assert.strictEqual(
    pq.verifyHybridReceipt(CASE, HASH, CV, "2026-01-01T00:00:00+00:00", sig, edPub, pqPub),
    false,
    "a changed timestamp must fail"
  );
  assert.strictEqual(
    pq.verifyHybridReceipt("VEIL-OTHER", HASH, CV, TS, sig, edPub, pqPub),
    false,
    "a changed case id must fail"
  );
  assert.strictEqual(
    pq.verifyHybridReceipt(CASE, HASH, 2, TS, sig, edPub, pqPub),
    false,
    "a changed crypto version must fail"
  );
  ok("hybrid receipt rejects a tampered hash, timestamp, case id or version");
}

function testHybridRejectsWrongKeys() {
  const edPriv = ed25519.utils.randomSecretKey();
  const pqSeed = new Uint8Array(32).fill(13);
  const { sig, edPub, pqPub } = hybridSign(edPriv, pqSeed);

  const otherEd = ed25519.getPublicKey(ed25519.utils.randomSecretKey());
  assert.strictEqual(
    pq.verifyHybridReceipt(CASE, HASH, CV, TS, sig, otherEd, pqPub),
    false,
    "a wrong Ed25519 key must fail"
  );

  const otherPq = ml_dsa65.keygen(new Uint8Array(32).fill(14)).publicKey;
  assert.strictEqual(
    pq.verifyHybridReceipt(CASE, HASH, CV, TS, sig, edPub, otherPq),
    false,
    "a wrong ML-DSA-65 key must fail"
  );
  ok("hybrid receipt rejects a wrong Ed25519 or ML-DSA-65 key");
}

function testHybridRejectsMissingHalf() {
  const edPriv = ed25519.utils.randomSecretKey();
  const pqSeed = new Uint8Array(32).fill(15);
  const { sig, edPub, pqPub } = hybridSign(edPriv, pqSeed);

  // Corrupt the Ed25519 half only: the ML-DSA half still verifies, but the
  // whole signature must fail because both halves are required.
  const brokenEd = new Uint8Array(sig);
  brokenEd[5] ^= 0xff;
  assert.strictEqual(
    pq.verifyHybridReceipt(CASE, HASH, CV, TS, brokenEd, edPub, pqPub),
    false,
    "a corrupted Ed25519 half must fail even when ML-DSA verifies"
  );

  // Corrupt the ML-DSA half only.
  const brokenPq = new Uint8Array(sig);
  brokenPq[5 + 64] ^= 0xff;
  assert.strictEqual(
    pq.verifyHybridReceipt(CASE, HASH, CV, TS, brokenPq, edPub, pqPub),
    false,
    "a corrupted ML-DSA half must fail even when Ed25519 verifies"
  );
  ok("hybrid receipt requires BOTH halves to verify");
}

function testLegacyEd25519() {
  const edPriv = ed25519.utils.randomSecretKey();
  const edPub = ed25519.getPublicKey(edPriv);
  const msg = new TextEncoder().encode(canonical());
  const sig = ed25519.sign(msg, edPriv);

  assert.strictEqual(
    pq.verifyEd25519Receipt(CASE, HASH, CV, TS, sig, edPub),
    true,
    "a legacy Ed25519 receipt must still verify"
  );
  assert.strictEqual(
    pq.verifyEd25519Receipt(CASE, "sha256:deadbeef", CV, TS, sig, edPub),
    false,
    "a tampered legacy receipt must fail"
  );
  ok("legacy Ed25519 receipt verifies and rejects tampering");
}

function testAnchorIsPresent() {
  assert.ok(anchor, "trust-anchor.js must define VeilTrustAnchor");
  assert.strictEqual(typeof anchor.orgRootPublicKeyHex, "string");
  assert.strictEqual(anchor.orgRootPublicKeyHex.length, 1952 * 2);
  assert.strictEqual(anchor.receiptEd25519PublicKeyHex.length, 32 * 2);
  assert.strictEqual(anchor.receiptMldsa65PublicKeyHex.length, 1952 * 2);
  ok("pinned trust anchor is present and correctly sized");
}

function testRejectsGarbage() {
  const edPriv = ed25519.utils.randomSecretKey();
  const edPub = ed25519.getPublicKey(edPriv);
  assert.strictEqual(pq.verifyHybridReceipt(CASE, HASH, CV, TS, new Uint8Array(0), edPub, new Uint8Array(1952)), false);
  assert.strictEqual(pq.verifyHybridReceipt(CASE, HASH, CV, TS, new Uint8Array(10), edPub, new Uint8Array(1952)), false);
  assert.strictEqual(pq.verifyEd25519Receipt(CASE, HASH, CV, TS, new Uint8Array(0), edPub), false);
  ok("verifier rejects empty and malformed signatures");
}

(async () => {
  testCanonicalString();
  testAnchorIsPresent();
  testHybridRoundTrip();
  testHybridRejectsTampering();
  testHybridRejectsWrongKeys();
  testHybridRejectsMissingHalf();
  testLegacyEd25519();
  testRejectsGarbage();
  console.log("\n" + passed + " checks passed.");
})().catch((e) => { console.error("FAILED:", e); process.exit(1); });
