/* VeilDrop post-quantum + case-code module (bundled from pinned @noble libraries).
 *
 * Source entry bundled by esbuild into frontend/js/pq-bundle.js.
 * Versions pinned in frontend/package.json + package-lock.json:
 *   @noble/post-quantum 0.8.0, @noble/curves 2.5.0, @noble/hashes 2.5.0, hash-wasm 4.13.0
 * No hand-written primitives: KEM/sign/KDF all come from the libraries above.
 *
 * Case code: 7 diceware words (~90 bits) -> Argon2id(m=65536 KiB, t=3, p=1)
 * with a per-deployment public salt + domain label, then HKDF labels derive
 * separate mailbox id / follow-up secret / reporter KEK. The server never
 * sees the words, the password input, or any derived key.
 */
import { argon2idAsync } from "@noble/hashes/argon2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { x25519 } from "@noble/curves/ed25519.js";

var CASECODE_LABEL = "veildrop-casecode|v1";
var ARGON = { m: 65536, t: 3, p: 1, dkLen: 32 };

function utf8(s) {
  return new TextEncoder().encode(s);
}
function hexToBytes(h) {
  if (!h) return new Uint8Array(0);
  var out = new Uint8Array(h.length / 2);
  for (var i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
  return out;
}
function bytesToHex(b) {
  return Array.prototype.map.call(b, function (x) {
    return x.toString(16).padStart(2, "0");
  }).join("");
}
function concat(a, b) {
  var out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}
function randomBytes(n) {
  var out = new Uint8Array(n);
  ROOT.crypto.getRandomValues(out);
  return out;
}
function pickWords(count) {
  var list = ROOT.VeilDiceware;
  if (!list || list.length !== 7776) throw new Error("wordlist unavailable");
  var words = [];
  while (words.length < count) {
    var v = randomBytes(2);
    var idx = ((v[0] << 8) | v[1]) & 0x3fff; // 14 bits, mask down to 7776 range
    if (idx < 7776) words.push(list[idx]);
  }
  return words;
}
function wordsToCode(words) {
  return words.join(" ");
}
function parseCode(text) {
  var clean = String(text || "").trim().toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ");
  var parts = clean ? clean.split(" ") : [];
  return parts.length === 7 ? parts : null;
}
async function argonSalt(deploymentSaltHex) {
  var dep = hexToBytes(String(deploymentSaltHex || "").trim().toLowerCase());
  return sha256(concat(concat(utf8(CASECODE_LABEL + "|salt|"), dep), utf8("|" + CASECODE_LABEL)));
}
async function deriveCaseKeys(words, deploymentSaltHex) {
  var password = utf8(wordsToCode(words));
  var salt = await argonSalt(deploymentSaltHex);
  var master = await argon2idAsync(password, salt, ARGON);
  var labels = {
    mailboxId: CASECODE_LABEL + "|mailbox",
    followupSecret: CASECODE_LABEL + "|followup-secret",
    followupSeed: CASECODE_LABEL + "|followup-seed",
    kek: CASECODE_LABEL + "|kek",
  };
  var out = { code: wordsToCode(words) };
  out.mailboxId = bytesToHex(hkdf(sha256, master, salt, utf8(labels.mailboxId), 32));
  out.followupSecret = hkdf(sha256, master, salt, utf8(labels.followupSecret), 32);
  out.followupSeed = hkdf(sha256, master, salt, utf8(labels.followupSeed), 32);
  out.kek = hkdf(sha256, master, salt, utf8(labels.kek), 32);
  out.followupPub = x25519.getPublicKey(out.followupSeed);
  return out;
}
function mlKemKeygen(seed) {
  return ml_kem768.keygen(seed);
}
function mlKemEncapsulate(publicKey) {
  var r = ml_kem768.encapsulate(publicKey);
  return { cipherText: r.cipherText, sharedSecret: r.sharedSecret };
}
function mlKemDecapsulate(cipherText, secretKey) {
  return ml_kem768.decapsulate(cipherText, secretKey);
}
function mlDsaKeygen(seed) {
  return ml_dsa65.keygen(seed);
}
function mlDsaSign(msg, secretKey) {
  return ml_dsa65.sign(msg, secretKey);
}
function mlDsaVerify(sig, msg, publicKey) {
  return ml_dsa65.verify(sig, msg, publicKey);
}
function x25519GetPublicKey(secret) {
  return x25519.getPublicKey(secret);
}
function x25519Shared(secret, pub) {
  return x25519.getSharedSecret(secret, pub);
}

var ROOT = typeof window !== "undefined" ? window : globalThis;

ROOT.VeilPQ = {
  pickWords: pickWords,
  wordsToCode: wordsToCode,
  parseCode: parseCode,
  deriveCaseKeys: deriveCaseKeys,
  argonSalt: argonSalt,
  CASECODE_LABEL: CASECODE_LABEL,
  ARGON: ARGON,
  mlKemKeygen: mlKemKeygen,
  mlKemEncapsulate: mlKemEncapsulate,
  mlKemDecapsulate: mlKemDecapsulate,
  mlDsaKeygen: mlDsaKeygen,
  mlDsaSign: mlDsaSign,
  mlDsaVerify: mlDsaVerify,
  x25519GetPublicKey: x25519GetPublicKey,
  x25519Shared: x25519Shared,
  _argon2idAsync: argon2idAsync,
  _sha256: sha256,
  _hkdf: hkdf,
};
if (typeof module !== "undefined" && module.exports) module.exports = ROOT.VeilPQ;
