/* VeilDrop post-quantum + case-code module (bundled from pinned @noble libraries).
 *
 * Source entry bundled by esbuild into frontend/js/pq-bundle.js.
 * Versions pinned in frontend/package.json + package-lock.json:
 *   @noble/post-quantum 0.8.0, @noble/curves 2.5.0, @noble/hashes 2.5.0, hash-wasm 4.13.0
 * No hand-written primitives: KEM/sign/KDF all come from the libraries above.
 *
 * Case code: 7 random tokens (letters, digits, symbols; >190 bits) -> Argon2id(m=65536 KiB, t=3, p=1)
 * with a per-deployment public salt + domain label, then HKDF labels derive
 * separate mailbox id / follow-up secret / reporter KEK. The server never
 * sees the words, the password input, or any derived key.
 */
import { argon2idAsync } from "@noble/hashes/argon2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { ed25519, x25519 } from "@noble/curves/ed25519.js";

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
var TOKEN_LETTERS = "abcdefghijklmnopqrstuvwxyz";
var TOKEN_DIGITS = "0123456789";
var TOKEN_SYMBOLS = "!@#$%&*+=?";
var TOKEN_CHARS = TOKEN_LETTERS + TOKEN_DIGITS + TOKEN_SYMBOLS;
function randomIndex(n) {
  var limit = Math.floor(256 / n) * n;
  for (;;) {
    var b = randomBytes(1)[0];
    if (b < limit) return b % n;
  }
}
function pickWords(count) {
  var tokens = [];
  while (tokens.length < count) {
    var chars = [
      TOKEN_LETTERS[randomIndex(TOKEN_LETTERS.length)],
      TOKEN_DIGITS[randomIndex(TOKEN_DIGITS.length)],
      TOKEN_SYMBOLS[randomIndex(TOKEN_SYMBOLS.length)],
      TOKEN_CHARS[randomIndex(TOKEN_CHARS.length)],
      TOKEN_CHARS[randomIndex(TOKEN_CHARS.length)],
      TOKEN_CHARS[randomIndex(TOKEN_CHARS.length)],
    ];
    for (var i = chars.length - 1; i > 0; i--) {
      var j = randomIndex(i + 1);
      var tmp = chars[i];
      chars[i] = chars[j];
      chars[j] = tmp;
    }
    tokens.push(chars.join(""));
  }
  return tokens;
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

var RECIPIENT_DOMAIN = "veildrop-recipient-key|v1";
var RECIPIENT_ALGORITHM = "hybrid-mlkem768-x25519-mldsa65-v1";

/* Recipient identity: ML-KEM-768 + X25519 hybrid encryption keys and an
 * ML-DSA-65 signing key. Private seeds are wrapped client-side with a key
 * derived from the investigator password + deployment salt (Argon2id),
 * done by callers via deriveSecretWrapKey. The server stores only public
 * keys, the wrapped blob, and the org-root signature. */
function generateRecipientKeyMaterial() {
  var kemSeed = randomBytes(64);
  var kem = ml_kem768.keygen(kemSeed);
  var xSeed = randomBytes(32);
  var xPub = x25519.getPublicKey(xSeed);
  var dsaSeed = randomBytes(32);
  var dsa = ml_dsa65.keygen(dsaSeed);
  return {
    kemSeed: kemSeed,
    kemSecretKey: kem.secretKey,
    kemPublicKey: kem.publicKey,
    xSeed: xSeed,
    xPublicKey: xPub,
    dsaSeed: dsaSeed,
    dsaSecretKey: dsa.secretKey,
    dsaPublicKey: dsa.publicKey,
    algorithm: RECIPIENT_ALGORITHM,
  };
}
function packPrivateSeeds(material) {
  return concat(concat(concat(material.kemSeed, material.xSeed), material.dsaSeed), material.kemSecretKey.subarray(0, 0));
}
function unpackPrivateSeeds(bytes) {
  return {
    kemSeed: bytes.slice(0, 64),
    xSeed: bytes.slice(64, 96),
    dsaSeed: bytes.slice(96, 128),
  };
}
async function deriveSecretWrapKey(password, deploymentSaltHex, investigatorId) {
  var saltBase = await argonSalt(deploymentSaltHex);
  var salt = sha256(concat(concat(saltBase, utf8("|recipient-wrap|")), utf8(String(investigatorId || ""))));
  var master = await argon2idAsync(utf8(String(password || "")), salt, ARGON);
  return hkdf(sha256, master, salt, utf8(RECIPIENT_DOMAIN + "|wrap"), 32);
}
function canonicalRecipientBytes(investigatorId, kemPub, dsaPub, xPub) {
  var parts = [utf8(RECIPIENT_DOMAIN), utf8(String(investigatorId)), kemPub, dsaPub, xPub];
  var out = new Uint8Array(0);
  parts.forEach(function (p, i) {
    if (i) out = concat(out, utf8("|"));
    out = concat(out, p);
  });
  return out;
}
function verifyRecipientKey(rootPub, rootSig, investigatorId, kemPub, dsaPub, xPub) {
  try {
    return ml_dsa65.verify(rootSig, canonicalRecipientBytes(investigatorId, kemPub, dsaPub, xPub), rootPub);
  } catch (_) {
    return false;
  }
}
function hybridEncapsulate(kemPub, xPub) {
  var kem = ml_kem768.encapsulate(kemPub);
  var xSecret = randomBytes(32);
  var xShared = x25519.getSharedSecret(xSecret, xPub);
  var xCipher = x25519.getPublicKey(xSecret);
  var shared = hkdf(sha256, concat(kem.sharedSecret, xShared), new Uint8Array(32), utf8(RECIPIENT_DOMAIN + "|hybrid"), 32);
  return { kemCipherText: kem.cipherText, xCipherText: xCipher, sharedSecret: shared };
}
function hybridDecapsulate(kemCipherText, xCipherText, kemSecretKey, xSeed) {
  var kemShared = ml_kem768.decapsulate(kemCipherText, kemSecretKey);
  var xShared = x25519.getSharedSecret(xSeed, xCipherText);
  return hkdf(sha256, concat(kemShared, xShared), new Uint8Array(32), utf8(RECIPIENT_DOMAIN + "|hybrid"), 32);
}

/* ---- receipt verification -------------------------------------------------
 * The server signs this exact canonical string (see
 * backend/app/services/receipt.py:canonical_receipt):
 *   case_id=<id>&ciphertext_hash=<hash>&crypto_ver=<n>&ts=<iso>
 * A hybrid signature is MAGIC "VDHS1" || Ed25519(64) || ML-DSA-65(3309);
 * a legacy pre-upgrade signature is a bare 64-byte Ed25519 signature.
 * Both halves of a hybrid signature must verify. */
var RECEIPT_SIG_MAGIC = "VDHS1";
var RECEIPT_ED_SIG_SIZE = 64;
var RECEIPT_PQ_SIG_SIZE = 3309;
var RECEIPT_HYBRID_SIG_SIZE = 5 + RECEIPT_ED_SIG_SIZE + RECEIPT_PQ_SIG_SIZE;

function canonicalReceipt(caseId, ciphertextHash, cryptoVersion, timestamp) {
  return "case_id=" + String(caseId) + "&ciphertext_hash=" + String(ciphertextHash) +
    "&crypto_ver=" + String(cryptoVersion) + "&ts=" + String(timestamp);
}

function verifyEd25519Receipt(caseId, ciphertextHash, cryptoVersion, timestamp, signatureBytes, edPk) {
  try {
    if (!signatureBytes || signatureBytes.length !== RECEIPT_ED_SIG_SIZE) return false;
    if (!edPk || edPk.length !== 32) return false;
    var msg = utf8(canonicalReceipt(caseId, ciphertextHash, cryptoVersion, timestamp));
    return ed25519.verify(signatureBytes, msg, edPk);
  } catch (_) {
    return false;
  }
}

function verifyHybridReceipt(caseId, ciphertextHash, cryptoVersion, timestamp, signatureBytes, edPk, pqPk) {
  try {
    if (!signatureBytes || signatureBytes.length !== RECEIPT_HYBRID_SIG_SIZE) return false;
    var magic = bytesToHex(signatureBytes.slice(0, 5));
    if (magic !== "5644485331") return false; /* "VDHS1" */
    if (!edPk || edPk.length !== 32) return false;
    if (!pqPk || pqPk.length !== 1952) return false;
    var edSig = signatureBytes.slice(5, 5 + RECEIPT_ED_SIG_SIZE);
    var pqSig = signatureBytes.slice(5 + RECEIPT_ED_SIG_SIZE);
    var msg = utf8(canonicalReceipt(caseId, ciphertextHash, cryptoVersion, timestamp));
    var edOk = ed25519.verify(edSig, msg, edPk);
    var pqOk = ml_dsa65.verify(pqSig, msg, pqPk);
    return edOk && pqOk;
  } catch (_) {
    return false;
  }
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
  RECIPIENT_DOMAIN: RECIPIENT_DOMAIN,
  RECIPIENT_ALGORITHM: RECIPIENT_ALGORITHM,
  generateRecipientKeyMaterial: generateRecipientKeyMaterial,
  packPrivateSeeds: packPrivateSeeds,
  unpackPrivateSeeds: unpackPrivateSeeds,
  deriveSecretWrapKey: deriveSecretWrapKey,
  canonicalRecipientBytes: canonicalRecipientBytes,
  verifyRecipientKey: verifyRecipientKey,
  hybridEncapsulate: hybridEncapsulate,
  hybridDecapsulate: hybridDecapsulate,
  canonicalReceipt: canonicalReceipt,
  verifyEd25519Receipt: verifyEd25519Receipt,
  verifyHybridReceipt: verifyHybridReceipt,
  RECEIPT_HYBRID_SIG_SIZE: RECEIPT_HYBRID_SIG_SIZE,
  _argon2idAsync: argon2idAsync,
  _sha256: sha256,
  _hkdf: hkdf,
};
if (typeof module !== "undefined" && module.exports) module.exports = ROOT.VeilPQ;
