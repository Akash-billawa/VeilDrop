"""Generate cross-language PQ test vectors for Step 4.

Writes backend/tests/vectors/pq_v1.json from the Python cryptography stack
so the Node/browser noble bundle can be checked against an independent
implementation (FIPS 203 ML-KEM-768, FIPS 204 ML-DSA-65, RFC 9106 Argon2id).
Re-run after any suite change: python scripts/gen-pq-vectors.py
"""
import hashlib
import json
import os

from argon2.low_level import Type, hash_secret_raw
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PrivateKey
from cryptography.hazmat.primitives.asymmetric.mlkem import MLKEM768PrivateKey
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

OUT = os.path.join("backend", "tests", "vectors", "pq_v1.json")

kem_seed = bytes(range(64))
kem_priv = MLKEM768PrivateKey.from_seed_bytes(kem_seed)
kem_pub = kem_priv.public_key().public_bytes_raw()
kem_ss, kem_ct = kem_priv.public_key().encapsulate()
regen_priv = MLKEM768PrivateKey.from_seed_bytes(kem_seed)
kem_ss2 = regen_priv.decapsulate(kem_ct)
assert kem_ss == kem_ss2

dsa_seed = bytes([9] * 32)
dsa_priv = MLDSA65PrivateKey.from_seed_bytes(dsa_seed)
dsa_pub = dsa_priv.public_key().public_bytes_raw()
msg = b"veildrop-pq-kat-v1"
sig = dsa_priv.sign(msg)

words_code = b"abacus abdomen abdominal abide abiding ability ablaze"
dep_salt = bytes.fromhex("00112233445566778899aabbccddeeff")
argon_salt = hashlib.sha256(b"veildrop-casecode|v1|salt|" + dep_salt + b"|veildrop-casecode|v1").digest()
master = hash_secret_raw(
    secret=words_code,
    salt=argon_salt,
    time_cost=3,
    memory_cost=65536,
    parallelism=1,
    hash_len=32,
    type=Type.ID,
    version=19,
)

# Hybrid X25519 + ML-KEM-768 recipient wrap combiner, matching pq-entry.js:
# HKDF-SHA256(zero salt, info="veildrop-recipient-key|v1|hybrid")
# over kem_shared || x25519_shared.
x_seed = bytes([7] * 32)
x_ephemeral = X25519PrivateKey.from_private_bytes(bytes([5] * 32))
x_ephemeral_pub = x_ephemeral.public_key().public_bytes_raw()
x_shared = X25519PrivateKey.from_private_bytes(x_seed).exchange(x_ephemeral.public_key())
hybrid_secret = HKDF(
    algorithm=hashes.SHA256(),
    length=32,
    salt=b"\x00" * 32,
    info=b"veildrop-recipient-key|v1|hybrid",
).derive(kem_ss + x_shared)

vectors = {
    "mlkem768": {
        "seed_hex": kem_seed.hex(),
        "public_key_hex": kem_pub.hex(),
        "ciphertext_hex": kem_ct.hex(),
        "shared_secret_hex": kem_ss.hex(),
    },
    "mldsa65": {
        "seed_hex": dsa_seed.hex(),
        "public_key_hex": dsa_pub.hex(),
        "message_hex": msg.hex(),
        "signature_hex": sig.hex(),
    },
    "argon2id": {
        "password_hex": words_code.hex(),
        "deployment_salt_hex": dep_salt.hex(),
        "argon_salt_hex": argon_salt.hex(),
        "m": 65536,
        "t": 3,
        "p": 1,
        "master_hex": master.hex(),
    },
    "hybrid_recipient": {
        "kem_seed_hex": kem_seed.hex(),
        "x_seed_hex": x_seed.hex(),
        "x_ephemeral_pub_hex": x_ephemeral_pub.hex(),
        "kem_ciphertext_hex": kem_ct.hex(),
        "shared_secret_hex": hybrid_secret.hex(),
    },
}

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as fh:
    json.dump(vectors, fh, indent=1)
print("wrote", OUT)
print("kem pub150?", len(kem_pub), "ct", len(kem_ct), "sig", len(sig))
