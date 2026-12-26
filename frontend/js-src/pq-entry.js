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
import { ml_kem768_x25519 as xwing } from "@noble/post-quantum/hybrid.js";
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
var RECIPIENT_ALGORITHM_V1 = "hybrid-mlkem768-x25519-mldsa65-v1";
var RECIPIENT_ALGORITHM_V2 = "hybrid-xwing-mlkem768-x25519-mldsa65-v2";
var RECIPIENT_ALGORITHM = RECIPIENT_ALGORITHM_V2;
var ENVELOPE_ALGORITHM_V1 = "hybrid-mlkem768-x25519-aes256gcm-v1";
var ENVELOPE_ALGORITHM_V2 = "hybrid-xwing-mlkem768-x25519-aes256gcm-v2";
var RECIPIENT_KEY_ALGORITHMS = [RECIPIENT_ALGORITHM_V1, RECIPIENT_ALGORITHM_V2];
var ENVELOPE_ALGORITHMS = [ENVELOPE_ALGORITHM_V1, ENVELOPE_ALGORITHM_V2];

/* Sizes from the X-Wing construction in @noble/post-quantum/hybrid.js.
 * X-Wing public key = ML-KEM-768 public key || X25519 public key (1216).
 * X-Wing ciphertext = ML-KEM-768 ciphertext || X25519 ciphertext (1120).
 * The composite secret key is a 32-byte seed. */
var MLKEM_PUBLIC_SIZE = 1184;
var MLKEM_CIPHERTEXT_SIZE = 1088;
var X25519_PUBLIC_SIZE = 32;
var XWING_PUBLIC_SIZE = 1216;
var XWING_CIPHERTEXT_SIZE = 1120;
var XWING_SEED_SIZE = 32;
var MLDSA_PUBLIC_SIZE = 1952;
var PRIVATE_SEED_V1_SIZE = 128;
var PRIVATE_SEED_V2_SIZE = 68;
var PRIVATE_SEED_V2_MAGIC = [0x56, 0x44, 0x4b, 0x32]; /* "VDK2" */

function assertLength(bytes, expected, label) {
  if (!bytes || bytes.length !== expected) {
    throw new Error(label + " must be " + expected + " bytes");
  }
  return bytes;
}

function constantTimeEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function xwingKeygen(seed) {
  var s = seed ? assertLength(seed, XWING_SEED_SIZE, "X-Wing seed") : randomBytes(XWING_SEED_SIZE);
  var keys = xwing.keygen(s);
  assertLength(keys.publicKey, XWING_PUBLIC_SIZE, "X-Wing public key");
  return { secretKey: keys.secretKey, publicKey: keys.publicKey };
}

function xwingEncapsulate(publicKey) {
  assertLength(publicKey, XWING_PUBLIC_SIZE, "X-Wing public key");
  var r = xwing.encapsulate(publicKey);
  assertLength(r.cipherText, XWING_CIPHERTEXT_SIZE, "X-Wing ciphertext");
  assertLength(r.sharedSecret, 32, "X-Wing shared secret");
  return { cipherText: r.cipherText, sharedSecret: r.sharedSecret };
}

function xwingDecapsulate(cipherText, seed) {
  assertLength(cipherText, XWING_CIPHERTEXT_SIZE, "X-Wing ciphertext");
  assertLength(seed, XWING_SEED_SIZE, "X-Wing seed");
  return xwing.decapsulate(cipherText, seed);
}

/* Recipient identity: ML-KEM-768 + X25519 hybrid encryption keys and an
 * ML-DSA-65 signing key. Private seeds are wrapped client-side with a key
 * derived from the investigator password + deployment salt (Argon2id),
 * done by callers via deriveSecretWrapKey. The server stores only public
 * keys, the wrapped blob, and the org-root signature. */
function generateRecipientKeyMaterial(algorithm) {
  var alg = algorithm || RECIPIENT_ALGORITHM_V2;
  if (RECIPIENT_KEY_ALGORITHMS.indexOf(alg) < 0) {
    throw new Error("unsupported recipient key algorithm: " + alg);
  }
  var dsaSeed = randomBytes(32);
  var dsa = ml_dsa65.keygen(dsaSeed);
  if (alg === RECIPIENT_ALGORITHM_V2) {
    var xwingSeed = randomBytes(XWING_SEED_SIZE);
    var xwingKeys = xwingKeygen(xwingSeed);
    return {
      xwingSeed: xwingSeed,
      kemPublicKey: xwingKeys.publicKey.slice(0, MLKEM_PUBLIC_SIZE),
      xPublicKey: xwingKeys.publicKey.slice(MLKEM_PUBLIC_SIZE),
      dsaSeed: dsaSeed,
      dsaSecretKey: dsa.secretKey,
      dsaPublicKey: dsa.publicKey,
      algorithm: alg,
    };
  }
  var kemSeed = randomBytes(64);
  var kem = ml_kem768.keygen(kemSeed);
  var xSeed = randomBytes(32);
  var xPub = x25519.getPublicKey(xSeed);
  return {
    kemSeed: kemSeed,
    kemSecretKey: kem.secretKey,
    kemPublicKey: kem.publicKey,
    xSeed: xSeed,
    xPublicKey: xPub,
    dsaSeed: dsaSeed,
    dsaSecretKey: dsa.secretKey,
    dsaPublicKey: dsa.publicKey,
    algorithm: alg,
  };
}
function packPrivateSeeds(material) {
  if (material.algorithm === RECIPIENT_ALGORITHM_V2) {
    var magic = new Uint8Array(PRIVATE_SEED_V2_MAGIC);
    var packed = new Uint8Array(PRIVATE_SEED_V2_SIZE);
    packed.set(magic, 0);
    packed.set(material.xwingSeed, 4);
    packed.set(material.dsaSeed, 4 + XWING_SEED_SIZE);
    return packed;
  }
  return concat(concat(concat(material.kemSeed, material.xSeed), material.dsaSeed), material.kemSecretKey.subarray(0, 0));
}
function unpackPrivateSeeds(bytes) {
  var isV2 = bytes && bytes.length === PRIVATE_SEED_V2_SIZE;
  if (isV2) {
    for (var i = 0; i < PRIVATE_SEED_V2_MAGIC.length; i++) {
      if (bytes[i] !== PRIVATE_SEED_V2_MAGIC[i]) { isV2 = false; break; }
    }
  }
  if (isV2) {
    return {
      version: 2,
      xwingSeed: bytes.slice(4, 4 + XWING_SEED_SIZE),
      dsaSeed: bytes.slice(4 + XWING_SEED_SIZE),
    };
  }
  if (!bytes || bytes.length !== PRIVATE_SEED_V1_SIZE) throw new Error("invalid private seed blob");
  return {
    version: 1,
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

/* ---- Vault wrapping (primary vault + offline recovery vault) -------------
 * The primary vault is wrapped with a key from the vault passphrase
 * (Argon2id over a random 16-byte salt). The recovery vault is wrapped with a
 * key from a 256-bit offline recovery key. Separate labels keep the two keys
 * independent. Both labels are fixed, so any build can re-derive the keys;
 * only the salt is stored, beside the ciphertext. Neither the passphrase nor
 * the recovery key is ever sent to the server. */
var VAULT_KDF = "argon2id-vault|v1";
var RECOVERY_KDF = "hkdf-sha256-recovery|v1";
var VAULT_AAD = "veildrop-vault|v1";
var RECOVERY_AAD = "veildrop-recovery|v1";
var LEGACY_VAULT_AAD = "veildrop-recipient-seeds|v1";
var VAULT_SALT_HEX_LEN = 32; /* 16 bytes */
var RECOVERY_KEY_SIZE = 32;

function randomVaultSaltHex() {
  return bytesToHex(randomBytes(16));
}

async function deriveVaultWrapKey(passphrase, saltHex) {
  var saltText = String(saltHex || "").toLowerCase();
  if (!new RegExp("^[0-9a-f]{" + VAULT_SALT_HEX_LEN + "}$").test(saltText)) {
    throw new Error("vault salt must be 16 bytes of hex");
  }
  var salt = hexToBytes(saltText);
  var master = await argon2idAsync(utf8(String(passphrase || "")), salt, ARGON);
  return hkdf(sha256, master, salt, utf8(VAULT_KDF), 32);
}

function deriveRecoveryWrapKey(recoveryBytes) {
  var seed = assertLength(recoveryBytes, RECOVERY_KEY_SIZE, "recovery key");
  return hkdf(sha256, seed, utf8(RECOVERY_AAD), utf8(RECOVERY_KDF), 32);
}

var BASE32_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; /* Crockford: no I, L, O, U */

function bytesToBase32(bytes) {
  var bits = 0;
  var value = 0;
  var out = "";
  for (var i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function base32ToBytes(text) {
  var bits = 0;
  var value = 0;
  var out = [];
  for (var i = 0; i < text.length; i++) {
    var idx = BASE32_ALPHABET.indexOf(text[i]);
    if (idx < 0) throw new Error("recovery key has an invalid character");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

function formatRecoveryKey(base32) {
  return String(base32).match(/.{1,4}/g).join("-");
}

function generateOfflineRecoveryKey() {
  var bytes = randomBytes(RECOVERY_KEY_SIZE);
  var base32 = bytesToBase32(bytes);
  return { bytes: bytes, base32: base32, formatted: formatRecoveryKey(base32) };
}

function parseOfflineRecoveryKey(text) {
  var clean = String(text || "")
    .toUpperCase()
    .replace(/[\s-]+/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
  if (!/^[0-9A-HJKMNP-TV-Z]+$/.test(clean)) throw new Error("recovery key has an invalid character");
  var bytes = base32ToBytes(clean);
  if (bytes.length !== RECOVERY_KEY_SIZE) throw new Error("recovery key must be 32 bytes");
  /* Re-encode to reject a typo in the unused trailing bits. */
  if (bytesToBase32(bytes) !== clean) throw new Error("recovery key is not valid");
  return bytes;
}

/* Self-encapsulation check after keygen and before any upload or rotation.
 * Encapsulate to the new public key, decapsulate with the new secret seed,
 * and compare the shared secrets in constant time. A keypair that fails this
 * would seal reports nobody can open. */
function selfTestRecipientKey(material) {
  if (!material || material.algorithm !== RECIPIENT_ALGORITHM_V2) {
    throw new Error("self-test supports the v2 X-Wing keypair only");
  }
  var kemPub = assertLength(material.kemPublicKey, MLKEM_PUBLIC_SIZE, "ML-KEM public key");
  var xPub = assertLength(material.xPublicKey, X25519_PUBLIC_SIZE, "X25519 public key");
  var ct = xwingEncapsulate(concat(kemPub, xPub));
  var back = xwingDecapsulate(ct.cipherText, material.xwingSeed);
  if (!constantTimeEqual(ct.sharedSecret, back)) {
    throw new Error("X-Wing self-test failed: the new keypair cannot open its own encapsulation");
  }
  return true;
}

function wipe(bytes) {
  if (bytes && typeof bytes.fill === "function") bytes.fill(0);
  return null;
}

function canonicalRecipientBytes(investigatorId, kemPub, dsaPub, xPub, algorithm) {
  var domain = algorithm === RECIPIENT_ALGORITHM_V2 ? "veildrop-recipient-key|v2" : RECIPIENT_DOMAIN;
  var parts = [utf8(domain), utf8(String(investigatorId)), kemPub, dsaPub, xPub];
  var out = new Uint8Array(0);
  parts.forEach(function (p, i) {
    if (i) out = concat(out, utf8("|"));
    out = concat(out, p);
  });
  return out;
}
function verifyRecipientKey(rootPub, rootSig, investigatorId, kemPub, dsaPub, xPub, algorithm) {
  try {
    if (algorithm !== undefined && RECIPIENT_KEY_ALGORITHMS.indexOf(algorithm) < 0) return false;
    assertLength(kemPub, MLKEM_PUBLIC_SIZE, "ML-KEM public key");
    assertLength(dsaPub, MLDSA_PUBLIC_SIZE, "ML-DSA public key");
    assertLength(xPub, X25519_PUBLIC_SIZE, "X25519 public key");
    if (!rootSig || rootSig.length === 0) return false;
    return ml_dsa65.verify(rootSig, canonicalRecipientBytes(investigatorId, kemPub, dsaPub, xPub, algorithm), rootPub);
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

/* Versioned dispatch. Unknown identifiers throw instead of guessing: a wrong
 * choice here would silently fall back to classical-only or a different
 * combiner, which is exactly what this module must never do. */
function hybridEncapsulateFor(algorithm, kemPub, xPub) {
  if (algorithm === ENVELOPE_ALGORITHM_V2) {
    assertLength(kemPub, MLKEM_PUBLIC_SIZE, "ML-KEM public key");
    assertLength(xPub, X25519_PUBLIC_SIZE, "X25519 public key");
    var r = xwingEncapsulate(concat(kemPub, xPub));
    return {
      algorithm: algorithm,
      kemCipherText: r.cipherText.slice(0, MLKEM_CIPHERTEXT_SIZE),
      xCipherText: r.cipherText.slice(MLKEM_CIPHERTEXT_SIZE),
      sharedSecret: r.sharedSecret,
    };
  }
  if (algorithm === ENVELOPE_ALGORITHM_V1) {
    assertLength(kemPub, MLKEM_PUBLIC_SIZE, "ML-KEM public key");
    assertLength(xPub, X25519_PUBLIC_SIZE, "X25519 public key");
    var v1 = hybridEncapsulate(kemPub, xPub);
    v1.algorithm = algorithm;
    return v1;
  }
  throw new Error("unsupported envelope algorithm: " + algorithm);
}
function hybridDecapsulateFor(algorithm, kemCipherText, xCipherText, material) {
  if (algorithm === ENVELOPE_ALGORITHM_V2) {
    assertLength(kemCipherText, MLKEM_CIPHERTEXT_SIZE, "ML-KEM ciphertext");
    assertLength(xCipherText, X25519_PUBLIC_SIZE, "X25519 ciphertext");
    return xwingDecapsulate(concat(kemCipherText, xCipherText), material.xwingSeed);
  }
  if (algorithm === ENVELOPE_ALGORITHM_V1) {
    assertLength(kemCipherText, MLKEM_CIPHERTEXT_SIZE, "ML-KEM ciphertext");
    assertLength(xCipherText, X25519_PUBLIC_SIZE, "X25519 ciphertext");
    return hybridDecapsulate(kemCipherText, xCipherText, material.kemSecretKey, material.xSeed);
  }
  throw new Error("unsupported envelope algorithm: " + algorithm);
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
  RECIPIENT_ALGORITHM_V1: RECIPIENT_ALGORITHM_V1,
  RECIPIENT_ALGORITHM_V2: RECIPIENT_ALGORITHM_V2,
  ENVELOPE_ALGORITHM_V1: ENVELOPE_ALGORITHM_V1,
  ENVELOPE_ALGORITHM_V2: ENVELOPE_ALGORITHM_V2,
  RECIPIENT_KEY_ALGORITHMS: RECIPIENT_KEY_ALGORITHMS,
  ENVELOPE_ALGORITHMS: ENVELOPE_ALGORITHMS,
  MLKEM_PUBLIC_SIZE: MLKEM_PUBLIC_SIZE,
  MLKEM_CIPHERTEXT_SIZE: MLKEM_CIPHERTEXT_SIZE,
  X25519_PUBLIC_SIZE: X25519_PUBLIC_SIZE,
  XWING_PUBLIC_SIZE: XWING_PUBLIC_SIZE,
  XWING_CIPHERTEXT_SIZE: XWING_CIPHERTEXT_SIZE,
  XWING_SEED_SIZE: XWING_SEED_SIZE,
  PRIVATE_SEED_V1_SIZE: PRIVATE_SEED_V1_SIZE,
  PRIVATE_SEED_V2_SIZE: PRIVATE_SEED_V2_SIZE,
  VAULT_KDF: VAULT_KDF,
  RECOVERY_KDF: RECOVERY_KDF,
  VAULT_AAD: VAULT_AAD,
  RECOVERY_AAD: RECOVERY_AAD,
  LEGACY_VAULT_AAD: LEGACY_VAULT_AAD,
  RECOVERY_KEY_SIZE: RECOVERY_KEY_SIZE,
  randomVaultSaltHex: randomVaultSaltHex,
  deriveVaultWrapKey: deriveVaultWrapKey,
  deriveRecoveryWrapKey: deriveRecoveryWrapKey,
  generateOfflineRecoveryKey: generateOfflineRecoveryKey,
  parseOfflineRecoveryKey: parseOfflineRecoveryKey,
  bytesToBase32: bytesToBase32,
  base32ToBytes: base32ToBytes,
  selfTestRecipientKey: selfTestRecipientKey,
  constantTimeEqual: constantTimeEqual,
  wipe: wipe,
  xwingKeygen: xwingKeygen,
  xwingEncapsulate: xwingEncapsulate,
  xwingDecapsulate: xwingDecapsulate,
  hybridEncapsulateFor: hybridEncapsulateFor,
  hybridDecapsulateFor: hybridDecapsulateFor,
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
