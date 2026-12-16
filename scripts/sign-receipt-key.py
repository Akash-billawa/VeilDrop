"""Sign a VeilDrop receipt key pair with an offline ML-DSA-65 root key.

Run this on an offline machine that holds the root private key. Copy only
the resulting .sig file to the server and set:

  VEILDROP_RECEIPT_ROOT_PUBLIC_KEY=<root public key hex>
  VEILDROP_RECEIPT_ROOT_SIG_PATH=<path to .sig>   (optional; default next
  to the receipt verify key: <verify_stem>_rootsig.sig)

Usage:
  python scripts/sign-receipt-key.py ROOT_PRIVATE.pem VERIFY.pem VERIFY_MLDSA.pem OUT.sig
"""

from __future__ import annotations

import sys
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PrivateKey, MLDSA65PublicKey
from cryptography.hazmat.primitives.serialization import load_pem_private_key, load_pem_public_key


def main(argv: list[str]) -> int:
    if len(argv) != 5:
        print(__doc__)
        return 2
    root = load_pem_private_key(Path(argv[1]).read_bytes(), password=None)
    if not isinstance(root, MLDSA65PrivateKey):
        raise SystemExit("root key is not ML-DSA-65")
    ed = load_pem_public_key(Path(argv[2]).read_bytes())
    pq = load_pem_public_key(Path(argv[3]).read_bytes())
    if not isinstance(ed, Ed25519PublicKey) or not isinstance(pq, MLDSA65PublicKey):
        raise SystemExit("receipt keys must be one Ed25519 and one ML-DSA-65 public key")
    canonical = (
        b"veildrop-receipt-key|v1|"
        + ed.public_bytes_raw().hex().encode()
        + b"|"
        + pq.public_bytes_raw().hex().encode()
    )
    sig = root.sign(canonical)
    Path(argv[4]).write_bytes(sig)
    print("root_public_key_hex:", root.public_key().public_bytes_raw().hex())
    print("wrote signature:", argv[4], len(sig), "bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
