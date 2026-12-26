/* Smoke test for the bundled PQ module. Run: node tests/pq-smoke.cjs */
global.window = global;
require("../js-src/pq-bundle.js");
const pq = global.VeilPQ;
const assert = require("node:assert");

const words = pq.pickWords(7);
assert.strictEqual(words.length, 7);
for (const token of words) {
  assert.strictEqual(token.length, 6);
  assert.match(token, /[a-z]/);
  assert.match(token, /[0-9]/);
  assert.match(token, /[!@#$%&*+=?]/);
}
assert.strictEqual(pq.parseCode(words.join(" ")).length, 7);
assert.strictEqual(pq.parseCode("a-b-c-d-e-f-g").length, 7);
assert.strictEqual(pq.parseCode("only three words"), null);

(async () => {
  const salt = pq.argonSalt("");
  const keys = await pq.deriveCaseKeys(words, "");
  assert.strictEqual(keys.mailboxId.length, 64);
  assert.strictEqual(keys.kek.length, 32);
  assert.strictEqual(keys.followupPub.length, 32);
  const again = await pq.deriveCaseKeys(words, "");
  assert.strictEqual(again.mailboxId, keys.mailboxId);
  const otherSalt = await pq.deriveCaseKeys(words, "00112233445566778899aabbccddeeff");
  assert.notStrictEqual(otherSalt.mailboxId, keys.mailboxId);

  const kem = pq.mlKemKeygen(new Uint8Array(64).fill(7));
  const enc = pq.mlKemEncapsulate(kem.publicKey);
  const ss = pq.mlKemDecapsulate(enc.cipherText, kem.secretKey);
  assert.deepStrictEqual(Buffer.from(ss), Buffer.from(enc.sharedSecret));

  const dsa = pq.mlDsaKeygen(new Uint8Array(32).fill(9));
  const msg = new TextEncoder().encode("veildrop-test");
  const sig = pq.mlDsaSign(msg, dsa.secretKey);
  assert.strictEqual(pq.mlDsaVerify(sig, msg, dsa.publicKey), true);
  assert.strictEqual(pq.mlDsaVerify(sig, new TextEncoder().encode("tamper"), dsa.publicKey), false);

  const mat = pq.generateRecipientKeyMaterial(pq.RECIPIENT_ALGORITHM_V1);
  assert.strictEqual(mat.kemPublicKey.length, 1184);
  assert.strictEqual(mat.dsaPublicKey.length, 1952);
  assert.strictEqual(mat.xPublicKey.length, 32);
  const packed = pq.packPrivateSeeds(mat);
  assert.strictEqual(packed.length, 128);
  const seeds = pq.unpackPrivateSeeds(packed);
  assert.deepStrictEqual(Buffer.from(seeds.xSeed), Buffer.from(mat.xSeed));
  const wrapKey = await pq.deriveSecretWrapKey("test password", "", "inv-1");
  assert.strictEqual(wrapKey.length, 32);
  const root = pq.mlDsaKeygen(new Uint8Array(32).fill(3));
  const canon = pq.canonicalRecipientBytes("inv-1", mat.kemPublicKey, mat.dsaPublicKey, mat.xPublicKey);
  const rootSig = pq.mlDsaSign(canon, root.secretKey);
  assert.strictEqual(pq.verifyRecipientKey(root.publicKey, rootSig, "inv-1", mat.kemPublicKey, mat.dsaPublicKey, mat.xPublicKey), true);
  assert.strictEqual(pq.verifyRecipientKey(root.publicKey, rootSig, "inv-2", mat.kemPublicKey, mat.dsaPublicKey, mat.xPublicKey), false);
  const penc = pq.hybridEncapsulate(mat.kemPublicKey, mat.xPublicKey);
  const kemRegen = pq.mlKemKeygen(mat.kemSeed);
  const shared = pq.hybridDecapsulate(penc.kemCipherText, penc.xCipherText, kemRegen.secretKey, mat.xSeed);
  assert.deepStrictEqual(Buffer.from(shared), Buffer.from(penc.sharedSecret));

  const matV2 = pq.generateRecipientKeyMaterial(pq.RECIPIENT_ALGORITHM_V2);
  assert.strictEqual(matV2.algorithm, pq.RECIPIENT_ALGORITHM_V2);
  assert.strictEqual(matV2.kemPublicKey.length, 1184);
  assert.strictEqual(matV2.xPublicKey.length, 32);
  const packedV2 = pq.packPrivateSeeds(matV2);
  assert.strictEqual(packedV2.length, 68);
  const seedsV2 = pq.unpackPrivateSeeds(packedV2);
  assert.strictEqual(seedsV2.version, 2);
  const encV2 = pq.hybridEncapsulateFor(pq.ENVELOPE_ALGORITHM_V2, matV2.kemPublicKey, matV2.xPublicKey);
  const sharedV2 = pq.hybridDecapsulateFor(pq.ENVELOPE_ALGORITHM_V2, encV2.kemCipherText, encV2.xCipherText, { xwingSeed: seedsV2.xwingSeed });
  assert.deepStrictEqual(Buffer.from(sharedV2), Buffer.from(encV2.sharedSecret));

  console.log("PQ smoke PASS", words.join(" "));
  console.log("mailbox:", keys.mailboxId);
})().catch((e) => { console.error(e); process.exit(1); });
