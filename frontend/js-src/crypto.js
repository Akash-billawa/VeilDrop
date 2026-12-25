/* VeilDrop client-side cryptography — Web Crypto API.
 *
 * Everything sensitive is sealed in the browser before it reaches the server.
 * This module runs in browsers (window.crypto) and in Node (globalThis.crypto)
 * so the protocol can be tested cross-language against the backend engines.
 *
 * Wire format (mirrors backend/tests/test_protocol.py and test_vectors.py):
 *   wrapped_dek = nonce(12) || AES-GCM(KEK, DEK) || tag(16)
 *   evidence blob = nonce(12) || AES-GCM(evidence key, file) || tag(16)
 *   KEK = HKDF-SHA256(recovery_secret, salt=32 zero bytes, info="veildrop-reporter-kek|v1")
 *   object key = HKDF-SHA256(DEK, salt=32 zero bytes, info="<purpose>|<object_id>|v<version>")
 *   object AAD = "veildrop:<purpose>:<object_id>:v<version>"
 */
(function (root) {
  "use strict";

  var subtle = (root.crypto && root.crypto.subtle) ? root.crypto.subtle : null;
  var getRandom = (root.crypto && root.crypto.getRandomValues)
    ? function (n) {
        var b = new Uint8Array(n);
        var chunk = 65536;
        for (var off = 0; off < n; off += chunk) {
          root.crypto.getRandomValues(b.subarray(off, Math.min(off + chunk, n)));
        }
        return b;
      }
    : function () { throw new Error("No secure random source available"); };

  var KEK_INFO = "veildrop-reporter-kek|v1";
  var ZERO_SALT = new Uint8Array(32);
  var NONCE_BYTES = 12;
  var TAG_BYTES = 16;

  function bytesToHex(b) {
    return Array.prototype.map.call(b, function (x) { return x.toString(16).padStart(2, "0"); }).join("");
  }

  function hexToBytes(h) {
    if (typeof h !== "string" || h.length % 2 !== 0) throw new Error("invalid hex input");
    var out = new Uint8Array(h.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
    return out;
  }

  function toBytes(data) {
    if (typeof data === "string") return new TextEncoder().encode(data);
    if (data instanceof Uint8Array) return data;
    throw new Error("expected string or Uint8Array");
  }

  function toUtf8(b) {
    return new TextDecoder().decode(b);
  }

  function randomBytes(n) {
    return getRandom(n);
  }

  function uuid() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    var b = getRandom(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    var h = bytesToHex(b);
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }

  function importRaw(alg, bytes, usages) {
    return subtle.importKey("raw", bytes, alg, false, usages);
  }

  function hkdf(ikm, info, length, salt) {
    length = length || 32;
    salt = salt || ZERO_SALT;
    return importRaw("HKDF", ikm, ["deriveBits"]).then(function (baseKey) {
      return subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: salt, info: info }, baseKey, length * 8);
    }).then(function (bits) {
      return new Uint8Array(bits);
    });
  }

  function aesGcmEncrypt(keyBytes, plaintext, aad) {
    aad = aad || new Uint8Array(0);
    var nonce = randomBytes(NONCE_BYTES);
    return importRaw("AES-GCM", keyBytes, ["encrypt"]).then(function (key) {
      return subtle.encrypt({ name: "AES-GCM", iv: nonce, additionalData: aad, tagLength: 128 }, key, plaintext);
    }).then(function (out) {
      var combined = new Uint8Array(out);
      return {
        ciphertext: combined.slice(0, combined.length - TAG_BYTES),
        nonce: nonce,
        tag: combined.slice(combined.length - TAG_BYTES),
      };
    });
  }

  function aesGcmDecrypt(keyBytes, ciphertext, nonce, tag, aad) {
    aad = aad || new Uint8Array(0);
    var combined = new Uint8Array(ciphertext.length + tag.length);
    combined.set(ciphertext, 0);
    combined.set(tag, ciphertext.length);
    return importRaw("AES-GCM", keyBytes, ["decrypt"]).then(function (key) {
      return subtle.decrypt({ name: "AES-GCM", iv: nonce, additionalData: aad, tagLength: 128 }, key, combined);
    }).then(function (out) {
      return new Uint8Array(out);
    });
  }

  /* ---------------- protocol helpers ---------------- */

  function deriveKek(recoverySecretBytes) {
    return hkdf(recoverySecretBytes, toBytes(KEK_INFO), 32, ZERO_SALT);
  }

  /* Deterministic proof the reporter sends to the server on every case-scoped
     request. Derived from the KEK, so it reveals nothing about the case code and
     the server stores only its hash. */
  function deriveReporterProof(kekBytes) {
    return hkdf(kekBytes, toBytes("veildrop-reporter-proof|v1"), 32, ZERO_SALT).then(bytesToHex);
  }

  function wrapDek(kekBytes, dekBytes) {
    return aesGcmEncrypt(kekBytes, dekBytes).then(function (r) {
      var wrapped = new Uint8Array(r.nonce.length + r.ciphertext.length + r.tag.length);
      wrapped.set(r.nonce, 0);
      wrapped.set(r.ciphertext, r.nonce.length);
      wrapped.set(r.tag, r.nonce.length + r.ciphertext.length);
      return wrapped;
    });
  }

  function unwrapDek(kekBytes, wrapped) {
    var nonce = wrapped.slice(0, NONCE_BYTES);
    var tag = wrapped.slice(wrapped.length - TAG_BYTES);
    var ct = wrapped.slice(NONCE_BYTES, wrapped.length - TAG_BYTES);
    return aesGcmDecrypt(kekBytes, ct, nonce, tag);
  }

  function deriveObjectKey(dek, purpose, objectId, version) {
    version = version || 1;
    return hkdf(dek, toBytes(purpose + "|" + objectId + "|v" + version), 32, ZERO_SALT);
  }

  function objectAad(purpose, objectId, version) {
    version = version || 1;
    return toBytes("veildrop:" + purpose + ":" + objectId + ":v" + version);
  }

  function parseObjectAad(aad) {
    var s = toUtf8(aad);
    var m = /^veildrop:([a-z-]+):([^:]+):v(\d+)$/.exec(s);
    if (!m) return null;
    return { purpose: m[1], objectId: m[2], version: Number(m[3]) };
  }

  function encryptObject(dek, purpose, objectId, plaintext, version) {
    version = version || 1;
    return deriveObjectKey(dek, purpose, objectId, version).then(function (key) {
      return aesGcmEncrypt(key, plaintext, objectAad(purpose, objectId, version));
    });
  }

  function decryptObject(dek, purpose, objectId, ciphertext, nonce, tag, version) {
    version = version || 1;
    return deriveObjectKey(dek, purpose, objectId, version).then(function (key) {
      return aesGcmDecrypt(key, ciphertext, nonce, tag, objectAad(purpose, objectId, version));
    });
  }

  function encryptFile(dek, objectId, bytes) {
    return encryptObject(dek, "evidence", objectId, bytes).then(function (r) {
      var blob = new Uint8Array(r.nonce.length + r.ciphertext.length + r.tag.length);
      blob.set(r.nonce, 0);
      blob.set(r.ciphertext, r.nonce.length);
      blob.set(r.tag, r.nonce.length + r.ciphertext.length);
      return blob;
    });
  }

  function decryptFile(dek, objectId, blob) {
    var nonce = blob.slice(0, NONCE_BYTES);
    var tag = blob.slice(blob.length - TAG_BYTES);
    var ct = blob.slice(NONCE_BYTES, blob.length - TAG_BYTES);
    return decryptObject(dek, "evidence", objectId, ct, nonce, tag);
  }

  /* ---------------- envelope v3/v4: chunked files with size buckets -------
   * Legacy v3 format: MAGIC(4)="VDV3" || u32be plainLen || u8 chunkCount ||
   * per chunk: u32be ctLen || nonce(12) || ct || tag(16).
   * New v4 format: MAGIC(4)="VDV4" || u32be plainLen || u32be chunkCount ||
   * the same chunk records. v4 removes the one-byte chunk count limit; legacy
   * v3 blobs whose count wrapped past 255 are recovered by walking the chunk
   * records and checking the stored byte equals count & 0xff.
   * Plaintext is padded to a size bucket before encryption (zeros after the
   * true bytes; plainLen stays inside the header and is only trusted after
   * every chunk tag verifies). Chunk keys/AAD bind object id, index, total.
   * Old whole-file blobs have no magic and still decrypt on the v1 path. */
  var V3_MAGIC = [0x56, 0x44, 0x56, 0x33]; // "VDV3"
  var V4_MAGIC = [0x56, 0x44, 0x56, 0x34]; // "VDV4"
  var CHUNK_SIZE = 65536;
  var SIZE_BUCKETS = [1024, 4096, 16384, 65536, 262144, 1048576];
  var LARGE_BUCKET_STEP = 262144;
  var FALLBACK_BUCKET_STEPS = [262144, 65536, 16384, 4096, 1024];
  function bucketSize(n, maxBytes) {
    var size;
    if (n <= SIZE_BUCKETS[SIZE_BUCKETS.length - 1]) {
      size = SIZE_BUCKETS[SIZE_BUCKETS.length - 1];
      for (var i = 0; i < SIZE_BUCKETS.length; i++) {
        if (n <= SIZE_BUCKETS[i]) { size = SIZE_BUCKETS[i]; break; }
      }
    } else {
      size = Math.ceil(n / LARGE_BUCKET_STEP) * LARGE_BUCKET_STEP;
    }
    // Never pad past the published upload cap: step down to a finer bucket
    // when possible, otherwise keep the true length so the file still fits.
    if (maxBytes && size > maxBytes) {
      for (var j = 0; j < FALLBACK_BUCKET_STEPS.length; j++) {
        var step = FALLBACK_BUCKET_STEPS[j];
        var candidate = Math.ceil(n / step) * step;
        if (candidate >= n && candidate <= maxBytes) return candidate;
      }
      if (n <= maxBytes) return n;
    }
    return size;
  }
  function u32be(n) {
    return new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
  }
  function readU32be(b, off) {
    return ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0;
  }
  function v4Header(plainLen, chunks) {
    var h = new Uint8Array(12);
    h.set(V4_MAGIC, 0);
    h.set(u32be(plainLen), 4);
    h.set(u32be(chunks), 8);
    return h;
  }
  function hasMagic(blob, magic) {
    return blob.length >= 9 && blob[0] === magic[0] && blob[1] === magic[1] && blob[2] === magic[2] && blob[3] === magic[3];
  }
  function isV3Blob(blob) {
    return !!blob && (hasMagic(blob, V3_MAGIC) || hasMagic(blob, V4_MAGIC));
  }
  function parseChunkedLayout(blob) {
    if (!isV3Blob(blob)) throw new Error("not a v3 blob");
    var isV4 = hasMagic(blob, V4_MAGIC);
    if (isV4 && blob.length < 12) throw new Error("truncated chunked header");
    var plainLen = readU32be(blob, 4);
    var version = isV4 ? "v4" : "v3";
    var header = isV4 ? 12 : 9;
    var starts = [];
    var off = header;
    var expected = isV4 ? readU32be(blob, 8) : null;

    function readRecord() {
      if (off + 4 > blob.length) throw new Error("truncated chunk");
      var ctLen = readU32be(blob, off);
      if (ctLen < TAG_BYTES || ctLen > CHUNK_SIZE + TAG_BYTES) throw new Error("invalid chunk length");
      if (off + 16 + ctLen > blob.length) throw new Error("truncated chunk");
      starts.push(off);
      off = off + 16 + ctLen;
    }

    if (isV4) {
      if (expected <= 0) throw new Error("invalid chunk count");
      for (var i = 0; i < expected; i++) readRecord();
      if (off !== blob.length) throw new Error("trailing data in chunked blob");
    } else {
      var headerByte = blob[8];
      while (off < blob.length) readRecord();
      if (starts.length <= 0) throw new Error("truncated chunked blob");
      // Legacy v3 wrote only chunks & 0xff; accept the wrapped value only when
      // the record layout agrees with it exactly.
      if ((starts.length & 255) !== headerByte) throw new Error("invalid chunk count");
    }
    return { plainLen: plainLen, chunkCount: starts.length, starts: starts, version: version };
  }
  function encryptFileV4(dek, objectId, bytes, maxBytes) {
    var paddedLen = bucketSize(bytes.length, maxBytes);
    var padded = new Uint8Array(paddedLen);
    padded.set(bytes, 0);
    var chunkCount = Math.ceil(paddedLen / CHUNK_SIZE);
    var parts = [v4Header(bytes.length, chunkCount)];
    var chain = Promise.resolve();
    var i;
    for (i = 0; i < chunkCount; i++) {
      (function (idx) {
        chain = chain.then(function () {
          var slice = padded.subarray(idx * CHUNK_SIZE, Math.min(paddedLen, (idx + 1) * CHUNK_SIZE));
          var aad = toBytes("veildrop:chunk:" + objectId + ":" + idx + "/" + chunkCount + ":v4");
          return hkdf(dek, toBytes("chunk|" + objectId + "|" + idx + "|v4"), 32, ZERO_SALT).then(function (key) {
            return aesGcmEncrypt(key, slice, aad);
          }).then(function (r) {
            var rec = new Uint8Array(4 + r.nonce.length + r.ciphertext.length + r.tag.length);
            rec.set(u32be(r.ciphertext.length + r.tag.length), 0);
            rec.set(r.nonce, 4);
            rec.set(r.ciphertext, 16);
            rec.set(r.tag, 16 + r.ciphertext.length);
            parts.push(rec);
          });
        });
      })(i);
    }
    return chain.then(function () {
      var total = 0;
      parts.forEach(function (p) { total += p.length; });
      var out = new Uint8Array(total);
      var off = 0;
      parts.forEach(function (p) { out.set(p, off); off += p.length; });
      return out;
    });
  }
  // Public compatibility name: new files use the v4 header.
  var encryptFileV3 = encryptFileV4;
  function decryptFileV3(dek, objectId, blob) {
    return Promise.resolve().then(function () {
      var layout = parseChunkedLayout(blob);
      var chunkCount = layout.chunkCount;
      var parts = [];
      var chain = Promise.resolve();
      for (var idx = 0; idx < chunkCount; idx++) {
        (function (i, start) {
          chain = chain.then(function () {
            var ctLen = readU32be(blob, start);
            var nonce = blob.slice(start + 4, start + 16);
            var ct = blob.slice(start + 16, start + 16 + ctLen - TAG_BYTES);
            var tag = blob.slice(start + 16 + ctLen - TAG_BYTES, start + 16 + ctLen);
            if (ct.length + tag.length !== ctLen) throw new Error("truncated chunk");
            var ver = layout.version;
            var aad = toBytes("veildrop:chunk:" + objectId + ":" + i + "/" + chunkCount + ":" + ver);
            return hkdf(dek, toBytes("chunk|" + objectId + "|" + i + "|" + ver), 32, ZERO_SALT).then(function (key) {
              return aesGcmDecrypt(key, ct, nonce, tag, aad);
            }).then(function (pt) { parts[i] = pt; });
          });
        })(idx, layout.starts[idx]);
      }
      return chain.then(function () {
        var total = 0;
        parts.forEach(function (p) { total += p.length; });
        var out = new Uint8Array(total);
        var o = 0;
        parts.forEach(function (p) { out.set(p, o); o += p.length; });
        if (layout.plainLen > out.length) throw new Error("declared length exceeds decrypted data");
        return out.slice(0, layout.plainLen);
      });
    });
  }
  function decryptFileAny(dek, objectId, blob) {
    return isV3Blob(blob) ? decryptFileV3(dek, objectId, blob) : decryptFile(dek, objectId, blob);
  }

  var VeilCrypto = {
    bytesToHex: bytesToHex,
    hexToBytes: hexToBytes,
    toBytes: toBytes,
    toUtf8: toUtf8,
    randomBytes: randomBytes,
    uuid: uuid,
    hkdf: hkdf,
    aesGcmEncrypt: aesGcmEncrypt,
    aesGcmDecrypt: aesGcmDecrypt,
    deriveKek: deriveKek,
    deriveReporterProof: deriveReporterProof,
    wrapDek: wrapDek,
    unwrapDek: unwrapDek,
    deriveObjectKey: deriveObjectKey,
    objectAad: objectAad,
    parseObjectAad: parseObjectAad,
    encryptObject: encryptObject,
    decryptObject: decryptObject,
    encryptFile: encryptFile,
    decryptFile: decryptFile,
    encryptFileV3: encryptFileV3,
    encryptFileV4: encryptFileV4,
    decryptFileV3: decryptFileV3,
    decryptFileAny: decryptFileAny,
    isV3Blob: isV3Blob,
    bucketSize: bucketSize,
    CHUNK_SIZE: CHUNK_SIZE,
  };

  root.VeilCrypto = VeilCrypto;
  if (typeof module !== "undefined" && module.exports) module.exports = VeilCrypto;
})(typeof window !== "undefined" ? window : globalThis);
