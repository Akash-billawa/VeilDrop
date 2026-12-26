/* VeilDrop client crypto tests — run with: node frontend/tests/crypto.test.cjs
 * Verifies crypto.js against committed cross-language vectors (see gen-vectors.cjs).
 */
"use strict";
const assert = require("assert");
const path = require("path");
const fs = require("fs");
const C = require("../js-src/crypto.js");
global.window = global;
if (!global.VeilPQ) require("../js-src/pq-bundle.js");
const PQ = global.VeilPQ;

const VECTOR = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "..", "backend", "tests", "vectors", "reporter_v1.json"), "utf8")
);

let passed = 0;
function ok(name) { passed++; console.log("ok -", name); }

async function testRandomAndHex() {
  assert.strictEqual(C.randomBytes(32).length, 32);
  const hex = C.bytesToHex(C.hexToBytes("deadbeef"));
  assert.strictEqual(hex, "deadbeef");
  ok("randomBytes + hex roundtrip");
}

async function testWrapUnwrap() {
  const dek = C.randomBytes(32);
  const secret = C.randomBytes(32);
  const kek = await C.deriveKek(secret);
  const wrapped = await C.wrapDek(kek, dek);
  assert.strictEqual(wrapped.length, 60); // 12 + 32 + 16
  const unwrapped = await C.unwrapDek(kek, wrapped);
  assert.deepStrictEqual(unwrapped, dek);
  ok("wrap/unwrap DEK roundtrip (60-byte envelope)");
}

async function testWrongKeyFails() {
  const dek = C.randomBytes(32);
  const kekA = await C.deriveKek(C.randomBytes(32));
  const kekB = await C.deriveKek(C.randomBytes(32));
  const wrapped = await C.wrapDek(kekA, dek);
  await assert.rejects(() => C.unwrapDek(kekB, wrapped), "wrong KEK must fail");
  ok("wrong KEK rejected on unwrap");
}

async function testObjectRoundtrip() {
  const dek = C.randomBytes(32);
  const objectId = "msg-" + C.uuid();
  const plaintext = "this message stays sealed until the recipient opens it";
  const enc = await C.encryptObject(dek, "message", objectId, C.toBytes(plaintext));
  assert.strictEqual(enc.tag.length, 16);
  assert.strictEqual(enc.nonce.length, 12);
  const dec = await C.decryptObject(dek, "message", objectId, enc.ciphertext, enc.nonce, enc.tag);
  assert.strictEqual(C.toUtf8(dec), plaintext);
  ok("encryptObject/decryptObject roundtrip");
}

async function testTamperFails() {
  const dek = C.randomBytes(32);
  const enc = await C.encryptObject(dek, "message", "msg-tamper", C.toBytes("integrity matters"));
  const tampered = enc.ciphertext.slice();
  tampered[0] ^= 0xff;
  await assert.rejects(() => C.decryptObject(dek, "message", "msg-tamper", tampered, enc.nonce, enc.tag));
  await assert.rejects(() => C.decryptObject(dek, "message", "msg-other", enc.ciphertext, enc.nonce, enc.tag));
  ok("tampered ciphertext and wrong object id rejected");
}

async function testFileRoundtrip() {
  const dek = C.randomBytes(32);
  const bytes = C.randomBytes(100000);
  const blob = await C.encryptFile(dek, "file-roundtrip", bytes);
  assert.strictEqual(blob.length, bytes.length + 28); // + nonce + tag
  const dec = await C.decryptFile(dek, "file-roundtrip", blob);
  assert.deepStrictEqual(dec, bytes);
  ok("encryptFile/decryptFile roundtrip");
}

async function testVectorWrappedDek() {
  const secret = C.hexToBytes(VECTOR.recovery_secret_hex);
  const kek = await C.deriveKek(secret);
  const dek = await C.unwrapDek(kek, C.hexToBytes(VECTOR.wrapped_dek_hex));
  assert.strictEqual(C.bytesToHex(dek), VECTOR.dek_hex);
  ok("vector: wrapped DEK unwraps to expected DEK");
}

async function testVectorObjects() {
  const dek = C.hexToBytes(VECTOR.dek_hex);
  for (const obj of VECTOR.objects) {
    if (obj.purpose === "evidence") {
      const dec = await C.decryptFile(dek, obj.object_id, C.hexToBytes(obj.blob_hex));
      assert.strictEqual(dec.length, obj.original_size);
      const original = Uint8Array.from({ length: obj.original_size }, (_, i) => i & 0xff);
      assert.deepStrictEqual(dec, original);
    } else {
      const dec = await C.decryptObject(
        dek, obj.purpose, obj.object_id,
        C.hexToBytes(obj.ciphertext_hex), C.hexToBytes(obj.nonce_hex), C.hexToBytes(obj.tag_hex)
      );
      assert.strictEqual(C.toUtf8(dec), obj.plaintext_utf8);
    }
  }
  ok("vector: all objects decrypt (report, message, evidence)");
}

async function testAadParsing() {
  const parsed = C.parseObjectAad(C.objectAad("report", "msg-x", 1));
  assert.deepStrictEqual(parsed, { purpose: "report", objectId: "msg-x", version: 1 });
  assert.strictEqual(C.parseObjectAad(new Uint8Array(0)), null);
  ok("object AAD parse/format roundtrip");
}

async function testV3Codec() {
  const dek = C.randomBytes(32);
  const data = new Uint8Array(150000);
  for (let i = 0; i < data.length; i++) data[i] = i % 251;
  const blob = await C.encryptFileV3(dek, "file-v3", data);
  assert.strictEqual(C.isV3Blob(blob), true);
  assert.strictEqual(C.bucketSize(150000), 262144);
  assert.strictEqual(C.bucketSize(0), 1024);
  assert.strictEqual(C.bucketSize(1025), 4096);
  const out = await C.decryptFileAny(dek, "file-v3", blob);
  assert.deepStrictEqual(out, data);
  const tampered = new Uint8Array(blob);
  tampered[200] ^= 1;
  await assert.rejects(() => C.decryptFileAny(dek, "file-v3", tampered), "tampered chunk must fail");
  await assert.rejects(() => C.decryptFileAny(dek, "file-other", blob), "wrong object id must fail");
  const swapped = new Uint8Array(blob);
  const chunkA = blob.slice(9, 9 + 28);
  swapped.set(chunkA, blob.length - 28);
  await assert.rejects(() => C.decryptFileAny(dek, "file-v3", swapped), "moved chunk must fail");
  const empty = await C.encryptFileV3(dek, "file-empty", new Uint8Array(0));
  const emptyOut = await C.decryptFileAny(dek, "file-empty", empty);
  assert.strictEqual(emptyOut.length, 0);
  ok("v3 chunked codec: roundtrip, bucket, tamper, reorder, wrong-id, empty");
}

function u32be(n) {
  return new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
}

async function testBucketCap() {
  const max5 = 5 * 1024 * 1024;
  const fourHalf = 4.5 * 1024 * 1024;
  assert.strictEqual(C.bucketSize(fourHalf, max5), fourHalf);
  assert.strictEqual(C.bucketSize(4.9 * 1024 * 1024, max5), max5);
  assert.strictEqual(C.bucketSize(max5, max5), max5);
  const dek = C.randomBytes(32);
  const data = C.randomBytes(fourHalf);
  const blob = await C.encryptFileV4(dek, "file-cap-4.5m", data, max5);
  assert.ok(blob.length <= max5, `4.5 MiB file must fit a 5 MiB cap (blob ${blob.length})`);
  const out = await C.decryptFileAny(dek, "file-cap-4.5m", blob);
  assert.strictEqual(Buffer.compare(Buffer.from(out), Buffer.from(data)), 0);
  ok("size buckets respect the upload cap and 4.5 MiB fits 5 MiB");
}

async function testLargeChunkCount() {
  const dek = C.randomBytes(32);
  const data = new Uint8Array(17 * 1024 * 1024);
  for (let i = 0; i < data.length; i++) data[i] = i % 251;
  const blob = await C.encryptFileV4(dek, "file-large-v4", data);
  assert.strictEqual(C.isV3Blob(blob), true);
  assert.strictEqual(C.bytesToHex(blob.slice(0, 4)), "56445634"); // VDV4
  const expectedChunks = 17 * 1024 * 1024 / C.CHUNK_SIZE;
  assert.strictEqual(((blob[8] << 24) | (blob[9] << 16) | (blob[10] << 8) | blob[11]) >>> 0, expectedChunks);
  assert.ok(expectedChunks > 255);
  const out = await C.decryptFileAny(dek, "file-large-v4", blob);
  assert.strictEqual(Buffer.compare(Buffer.from(out), Buffer.from(data)), 0);
  await assert.rejects(() => C.decryptFileAny(dek, "file-large-v4", blob.slice(0, blob.length - 1)));
  const lastRecord = 4 + 12 + C.CHUNK_SIZE + 16;
  await assert.rejects(() => C.decryptFileAny(dek, "file-large-v4", blob.slice(0, blob.length - lastRecord)));
  const tampered = new Uint8Array(blob);
  tampered[blob.length - 1] ^= 1;
  await assert.rejects(() => C.decryptFileAny(dek, "file-large-v4", tampered));
  await assert.rejects(() => C.decryptFileAny(dek, "file-other", blob));
  ok("v4 header handles >255 chunks; truncation and tamper rejected");
}

async function testHybridV1Roundtrip() {
  const mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V1);
  assert.strictEqual(mat.kemPublicKey.length, 1184);
  assert.strictEqual(mat.xPublicKey.length, 32);
  const packed = PQ.packPrivateSeeds(mat);
  assert.strictEqual(packed.length, 128);
  const seeds = PQ.unpackPrivateSeeds(packed);
  assert.strictEqual(seeds.version, 1);
  const enc = PQ.hybridEncapsulateFor(PQ.ENVELOPE_ALGORITHM_V1, mat.kemPublicKey, mat.xPublicKey);
  assert.strictEqual(enc.kemCipherText.length, 1088);
  assert.strictEqual(enc.xCipherText.length, 32);
  const kem = PQ.mlKemKeygen(seeds.kemSeed);
  const material = { kemSecretKey: kem.secretKey, xSeed: seeds.xSeed };
  const shared = PQ.hybridDecapsulateFor(PQ.ENVELOPE_ALGORITHM_V1, enc.kemCipherText, enc.xCipherText, material);
  assert.deepStrictEqual(Buffer.from(shared), Buffer.from(enc.sharedSecret));
  const badKem = new Uint8Array(enc.kemCipherText);
  badKem[0] ^= 1;
  const wrong = PQ.hybridDecapsulateFor(PQ.ENVELOPE_ALGORITHM_V1, badKem, enc.xCipherText, material);
  assert.notDeepStrictEqual(Buffer.from(wrong), Buffer.from(enc.sharedSecret));
  const badX = new Uint8Array(enc.xCipherText);
  badX[0] ^= 1;
  const wrongX = PQ.hybridDecapsulateFor(PQ.ENVELOPE_ALGORITHM_V1, enc.kemCipherText, badX, material);
  assert.notDeepStrictEqual(Buffer.from(wrongX), Buffer.from(enc.sharedSecret));
  ok("hybrid v1: encapsulate/decapsulate match; tampered ciphertexts diverge");
}

async function testHybridV2Roundtrip() {
  const mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V2);
  assert.strictEqual(mat.algorithm, PQ.RECIPIENT_ALGORITHM_V2);
  assert.strictEqual(mat.kemPublicKey.length, 1184);
  assert.strictEqual(mat.xPublicKey.length, 32);
  const packed = PQ.packPrivateSeeds(mat);
  assert.strictEqual(packed.length, 68);
  assert.strictEqual(C.bytesToHex(packed.slice(0, 4)), "56444b32"); // VDK2
  const seeds = PQ.unpackPrivateSeeds(packed);
  assert.strictEqual(seeds.version, 2);
  assert.deepStrictEqual(Buffer.from(seeds.xwingSeed), Buffer.from(mat.xwingSeed));
  const enc = PQ.hybridEncapsulateFor(PQ.ENVELOPE_ALGORITHM_V2, mat.kemPublicKey, mat.xPublicKey);
  assert.strictEqual(enc.kemCipherText.length, 1088);
  assert.strictEqual(enc.xCipherText.length, 32);
  const shared = PQ.hybridDecapsulateFor(PQ.ENVELOPE_ALGORITHM_V2, enc.kemCipherText, enc.xCipherText, { xwingSeed: seeds.xwingSeed });
  assert.deepStrictEqual(Buffer.from(shared), Buffer.from(enc.sharedSecret));
  const badKem = new Uint8Array(enc.kemCipherText);
  badKem[badKem.length - 1] ^= 1;
  const wrong = PQ.hybridDecapsulateFor(PQ.ENVELOPE_ALGORITHM_V2, badKem, enc.xCipherText, { xwingSeed: seeds.xwingSeed });
  assert.notDeepStrictEqual(Buffer.from(wrong), Buffer.from(enc.sharedSecret));
  const badX = new Uint8Array(enc.xCipherText);
  badX[0] ^= 1;
  const wrongX = PQ.hybridDecapsulateFor(PQ.ENVELOPE_ALGORITHM_V2, enc.kemCipherText, badX, { xwingSeed: seeds.xwingSeed });
  assert.notDeepStrictEqual(Buffer.from(wrongX), Buffer.from(enc.sharedSecret));
  ok("hybrid v2 (X-Wing): roundtrip, VDK2 seed blob, tamper rejection");
}

async function testNoSilentDowngrade() {
  // Unknown or malformed input must throw or fail verification; it must never
  // return a usable secret or a truthy verification result.
  assert.throws(() => PQ.hybridEncapsulateFor("hybrid-nope", new Uint8Array(1184), new Uint8Array(32)));
  assert.throws(() => PQ.hybridEncapsulateFor(PQ.ENVELOPE_ALGORITHM_V2, new Uint8Array(1183), new Uint8Array(32)));
  assert.throws(() => PQ.hybridDecapsulateFor("hybrid-nope", new Uint8Array(1088), new Uint8Array(32), { xwingSeed: new Uint8Array(32) }));
  assert.throws(() => PQ.hybridDecapsulateFor(PQ.ENVELOPE_ALGORITHM_V2, new Uint8Array(1087), new Uint8Array(32), { xwingSeed: new Uint8Array(32) }));
  assert.throws(() => PQ.generateRecipientKeyMaterial("hybrid-nope"));
  assert.throws(() => PQ.unpackPrivateSeeds(new Uint8Array(10)));
  const root = PQ.mlDsaKeygen(new Uint8Array(32).fill(5));
  const mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V2);
  assert.strictEqual(
    PQ.verifyRecipientKey(root.publicKey, new Uint8Array(3309), "inv-1", mat.kemPublicKey, mat.dsaPublicKey, mat.xPublicKey, "bogus-algorithm"),
    false
  );
  ok("unknown algorithms, short keys and short seed blobs are rejected");
}

async function testRecipientSignatureBindsAlgorithm() {
  const root = PQ.mlDsaKeygen(new Uint8Array(32).fill(6));
  const mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V2);
  const canonV1 = PQ.canonicalRecipientBytes("inv-1", mat.kemPublicKey, mat.dsaPublicKey, mat.xPublicKey, PQ.RECIPIENT_ALGORITHM_V1);
  const canonV2 = PQ.canonicalRecipientBytes("inv-1", mat.kemPublicKey, mat.dsaPublicKey, mat.xPublicKey, PQ.RECIPIENT_ALGORITHM_V2);
  assert.notDeepStrictEqual(Buffer.from(canonV1), Buffer.from(canonV2));
  const sig = PQ.mlDsaSign(canonV2, root.secretKey);
  assert.strictEqual(PQ.verifyRecipientKey(root.publicKey, sig, "inv-1", mat.kemPublicKey, mat.dsaPublicKey, mat.xPublicKey, PQ.RECIPIENT_ALGORITHM_V2), true);
  assert.strictEqual(PQ.verifyRecipientKey(root.publicKey, sig, "inv-1", mat.kemPublicKey, mat.dsaPublicKey, mat.xPublicKey, PQ.RECIPIENT_ALGORITHM_V1), false);
  assert.strictEqual(PQ.verifyRecipientKey(root.publicKey, sig, "inv-2", mat.kemPublicKey, mat.dsaPublicKey, mat.xPublicKey, PQ.RECIPIENT_ALGORITHM_V2), false);
  ok("recipient key signature binds investigator id and algorithm version");
}

async function testAadBindsVersion() {
  const dek = C.randomBytes(32);
  const enc = await C.encryptObject(dek, "report", "msg-aad", C.toBytes("aad binds the header"));
  await assert.rejects(() => C.decryptObject(dek, "report", "msg-aad", enc.ciphertext, enc.nonce, enc.tag, 2));
  await assert.rejects(() => C.decryptObject(dek, "message", "msg-aad", enc.ciphertext, enc.nonce, enc.tag, 1));
  ok("object AAD rejects a changed version or purpose");
}

async function buildLegacyV3Blob(dek, objectId, chunks, headerByte) {
  const total = chunks.length;
  const plainLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const header = new Uint8Array(9);
  header.set([0x56, 0x44, 0x56, 0x33], 0); // VDV3
  header.set(u32be(plainLen), 4);
  header[8] = headerByte;
  const parts = [header];
  for (let i = 0; i < total; i++) {
    const key = await C.hkdf(dek, C.toBytes(`chunk|${objectId}|${i}|v3`), 32, new Uint8Array(32));
    const aad = C.toBytes(`veildrop:chunk:${objectId}:${i}/${total}:v3`);
    const r = await C.aesGcmEncrypt(key, chunks[i], aad);
    const rec = new Uint8Array(4 + 12 + r.ciphertext.length + 16);
    rec.set(u32be(r.ciphertext.length + 16), 0);
    rec.set(r.nonce, 4);
    rec.set(r.ciphertext, 16);
    rec.set(r.tag, 16 + r.ciphertext.length);
    parts.push(rec);
  }
  const totalLen = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(totalLen);
  let off = 0;
  for (const part of parts) { out.set(part, off); off += part.length; }
  return out;
}

async function testLegacyV3WrappedChunkCount() {
  const dek = C.randomBytes(32);
  const objectId = "file-legacy-wrapped";
  const chunks = Array.from({ length: 256 }, (_, i) =>
    Uint8Array.from({ length: 16 }, (_, j) => (i * 31 + j) & 255)
  );
  const blob = await buildLegacyV3Blob(dek, objectId, chunks, 0);
  assert.strictEqual(blob[8], 0); // 256 chunks wrapped in the legacy byte
  const expected = Buffer.concat(chunks.map((c) => Buffer.from(c)));
  const out = await C.decryptFileAny(dek, objectId, blob);
  assert.strictEqual(Buffer.compare(Buffer.from(out), expected), 0);

  const badHeader = new Uint8Array(blob);
  badHeader[8] = 1;
  await assert.rejects(() => C.decryptFileAny(dek, objectId, badHeader), "header count must match layout");
  const recordLen = 4 + 12 + 16 + 16;
  await assert.rejects(() => C.decryptFileAny(dek, objectId, blob.slice(0, blob.length - recordLen)));
  await assert.rejects(() => C.decryptFileAny(dek, objectId, blob.slice(0, blob.length - 1)));
  const trailing = new Uint8Array(blob.length + 4);
  trailing.set(blob, 0);
  await assert.rejects(() => C.decryptFileAny(dek, objectId, trailing));
  const corrupt = new Uint8Array(blob);
  corrupt[blob.length - 1] ^= 1;
  await assert.rejects(() => C.decryptFileAny(dek, objectId, corrupt));
  ok("legacy v3 blobs with wrapped chunk counts still decrypt; checks enforced");
}

/* ---- Vault + recovery helpers (mirror investigator.js blob layout) ---- */
function packWrapped(r) {
  const out = new Uint8Array(r.nonce.length + r.ciphertext.length + r.tag.length);
  out.set(r.nonce, 0);
  out.set(r.ciphertext, r.nonce.length);
  out.set(r.tag, r.nonce.length + r.ciphertext.length);
  return out;
}

async function wrapWith(key, plaintext, aadText) {
  return packWrapped(await C.aesGcmEncrypt(key, plaintext, C.toBytes(aadText)));
}

async function unwrapWith(blob, key, aadText) {
  const nonce = blob.slice(0, 12);
  const tag = blob.slice(blob.length - 16);
  const ct = blob.slice(12, blob.length - 16);
  return C.aesGcmDecrypt(key, ct, nonce, tag, C.toBytes(aadText));
}

async function testRegistrationSelfEncapsulation() {
  const mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V2);
  assert.strictEqual(PQ.selfTestRecipientKey(mat), true);
  const otherPub = PQ.xwingKeygen().publicKey;
  const broken = Object.assign({}, mat, { xPublicKey: otherPub.slice(PQ.MLKEM_PUBLIC_SIZE) });
  assert.throws(() => PQ.selfTestRecipientKey(broken), /self-test failed/);
  assert.throws(() => PQ.selfTestRecipientKey({ algorithm: PQ.RECIPIENT_ALGORITHM_V1 }), /v2/);
  ok("v2 X-Wing registration self-encapsulation check");
}

async function testPrimaryVaultRoundtrip() {
  const mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V2);
  const seeds = PQ.packPrivateSeeds(mat);
  const salt = PQ.randomVaultSaltHex();
  assert.strictEqual(salt.length, 32);
  const k1 = await PQ.deriveVaultWrapKey("correct horse battery staple", salt);
  const k2 = await PQ.deriveVaultWrapKey("correct horse battery staple", salt);
  assert.deepStrictEqual(Array.from(k1), Array.from(k2));
  const blob = await wrapWith(k1, seeds, PQ.VAULT_AAD);
  const back = await unwrapWith(blob, k1, PQ.VAULT_AAD);
  assert.deepStrictEqual(Array.from(back), Array.from(seeds));
  await assert.rejects(() => unwrapWith(blob, k1, PQ.RECOVERY_AAD), "AAD domains must not mix");
  await assert.rejects(() => PQ.deriveVaultWrapKey("x", "00"), /16 bytes/);
  ok("primary vault wrap/unwrap roundtrip (Argon2id + AES-256-GCM)");
}

async function testRecoveryVaultRoundtrip() {
  const mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V2);
  const seeds = PQ.packPrivateSeeds(mat);
  const rk = PQ.generateOfflineRecoveryKey();
  assert.strictEqual(rk.bytes.length, PQ.RECOVERY_KEY_SIZE);
  assert.strictEqual(rk.formatted.split("-").length, 13);
  const parsed = PQ.parseOfflineRecoveryKey(rk.formatted.toLowerCase());
  assert.deepStrictEqual(Array.from(parsed), Array.from(rk.bytes));

  const key = PQ.deriveRecoveryWrapKey(parsed);
  const blob = await wrapWith(key, seeds, PQ.RECOVERY_AAD);
  const back = await unwrapWith(blob, key, PQ.RECOVERY_AAD);
  assert.deepStrictEqual(Array.from(back), Array.from(seeds));

  const wrong = PQ.generateOfflineRecoveryKey();
  await assert.rejects(() => unwrapWith(blob, PQ.deriveRecoveryWrapKey(wrong.bytes), PQ.RECOVERY_AAD));
  const tampered = blob.slice();
  tampered[tampered.length - 1] ^= 1;
  await assert.rejects(() => unwrapWith(tampered, key, PQ.RECOVERY_AAD));
  assert.throws(() => PQ.parseOfflineRecoveryKey("not-a-key"), /recovery key/);
  assert.throws(() => PQ.parseOfflineRecoveryKey(rk.formatted.slice(0, -1)), /recovery key/);
  assert.throws(() => PQ.parseOfflineRecoveryKey(rk.formatted.slice(0, -1) + "U"), /invalid character/);
  ok("recovery vault roundtrip; wrong key, tampered blob and bad keys rejected");
}

async function testVaultRecoveryRewrap() {
  const mat = PQ.generateRecipientKeyMaterial(PQ.RECIPIENT_ALGORITHM_V2);
  const seeds = PQ.packPrivateSeeds(mat);
  const rk = PQ.generateOfflineRecoveryKey();
  const oldSalt = PQ.randomVaultSaltHex();
  const oldKey = await PQ.deriveVaultWrapKey("old vault passphrase", oldSalt);
  const oldBlob = await wrapWith(oldKey, seeds, PQ.VAULT_AAD);
  const recKey = PQ.deriveRecoveryWrapKey(PQ.parseOfflineRecoveryKey(rk.formatted));
  const recBlob = await wrapWith(recKey, seeds, PQ.RECOVERY_AAD);

  // The user forgot the passphrase: open with the recovery key and re-wrap.
  const opened = await unwrapWith(recBlob, recKey, PQ.RECOVERY_AAD);
  const newSalt = PQ.randomVaultSaltHex();
  assert.notStrictEqual(newSalt, oldSalt);
  const newKey = await PQ.deriveVaultWrapKey("brand new vault passphrase", newSalt);
  const newBlob = await wrapWith(newKey, opened, PQ.VAULT_AAD);

  const reopened = await unwrapWith(newBlob, newKey, PQ.VAULT_AAD);
  assert.deepStrictEqual(Array.from(reopened), Array.from(seeds));
  await assert.rejects(() => unwrapWith(oldBlob, newKey, PQ.VAULT_AAD), "old passphrase must not open the new vault");
  ok("vault recovery re-wraps the same seeds under a new passphrase");
}

(async () => {
  await testRandomAndHex();
  await testWrapUnwrap();
  await testWrongKeyFails();
  await testObjectRoundtrip();
  await testTamperFails();
  await testFileRoundtrip();
  await testVectorWrappedDek();
  await testVectorObjects();
  await testAadParsing();
  await testV3Codec();
  await testBucketCap();
  await testLargeChunkCount();
  await testLegacyV3WrappedChunkCount();
  await testHybridV1Roundtrip();
  await testHybridV2Roundtrip();
  await testNoSilentDowngrade();
  await testRecipientSignatureBindsAlgorithm();
  await testAadBindsVersion();
  await testRegistrationSelfEncapsulation();
  await testPrimaryVaultRoundtrip();
  await testRecoveryVaultRoundtrip();
  await testVaultRecoveryRewrap();
  console.log("\n" + passed + " checks passed.");
})().catch((e) => { console.error("FAILED:", e); process.exit(1); });
