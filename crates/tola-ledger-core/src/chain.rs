//! Append-Only SHA-256 Hash Chain & RFC 6962 / C2SP Merkle Checkpoint Proofs (`E-06`, `E-07`, `E-17`).

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::crypto::{canonicalize_jcs_nfc, sha256_bytes, verify_ed25519_strict, CryptoError};

pub const GENESIS_HASH: [u8; 32] = [0u8; 32];

/// Compute `body_hash = SHA-256(JCS(NFC(body)))`.
pub fn compute_body_hash(body: &Value) -> Result<[u8; 32], CryptoError> {
    let canonical = canonicalize_jcs_nfc(body)?;
    Ok(sha256_bytes(&canonical))
}

/// Build domain-separated signing message (`ARCHITECTURE.md §9.2` + `Prompt 06`):
/// `"TOLA-EVENT-V1\0" || pair_id_utf8 || 0x00 || body_hash (32B) || readback_sha256 (32B)`.
pub fn build_signing_preimage(
    pair_id: &str,
    body_hash: &[u8; 32],
    readback_sha256: &[u8; 32],
) -> Vec<u8> {
    let mut preimage = Vec::with_capacity(14 + pair_id.len() + 1 + 64);
    preimage.extend_from_slice(b"TOLA-EVENT-V1\0");
    preimage.extend_from_slice(pair_id.as_bytes());
    preimage.push(0x00);
    preimage.extend_from_slice(body_hash);
    preimage.extend_from_slice(readback_sha256);
    preimage
}

/// Compute `hash_n = SHA-256("tola:v1:chain:" || prev_hash (32B) || u64be(seq_n) || body_hash_n (32B))`.
pub fn compute_chain_hash(prev_hash: &[u8; 32], seq: u64, body_hash: &[u8; 32]) -> [u8; 32] {
    let mut buf = Vec::with_capacity(14 + 32 + 8 + 32);
    buf.extend_from_slice(b"tola:v1:chain:");
    buf.extend_from_slice(prev_hash);
    buf.extend_from_slice(&seq.to_be_bytes());
    buf.extend_from_slice(body_hash);
    sha256_bytes(&buf)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SignedChainEvent {
    pub seq: u64,
    pub pair_id: String,
    pub body: Value,
    pub body_hash_hex: String,
    pub prev_hash_hex: String,
    pub event_hash_hex: String,
    pub readback_sha256_hex: String,
    pub jeweller_pubkey_hex: String,
    pub jeweller_sig_hex: String,
    pub karigar_pubkey_hex: String,
    pub karigar_sig_hex: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ChainVerifyReport {
    pub ok: bool,
    pub verified_count: usize,
    pub head_hash_hex: String,
    pub error_seq: Option<u64>,
    pub error_code: Option<String>,
}

fn decode_hex32(s: &str) -> Result<[u8; 32], &'static str> {
    let raw = hex::decode(s).map_err(|_| "INVALID_HEX")?;
    raw.try_into().map_err(|_| "INVALID_HEX32_LEN")
}

/// Verify an entire pair hash chain (`O(n)` hashes + `2n` `TOLA-ED25519-STRICT` signatures).
pub fn verify_pair_chain(events: &[SignedChainEvent]) -> ChainVerifyReport {
    let mut prev = GENESIS_HASH;

    for (expected_seq, ev) in (1u64..).zip(events.iter()) {
        if ev.seq != expected_seq {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("GAP_OR_REORDER".to_string()),
            };
        }

        let Ok(computed_bh) = compute_body_hash(&ev.body) else {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("CANONICAL_JSON_ERROR".to_string()),
            };
        };

        let Ok(claimed_bh) = decode_hex32(&ev.body_hash_hex) else {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("INVALID_BODY_HASH_HEX".to_string()),
            };
        };

        if computed_bh != claimed_bh {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("BODY_TAMPERED".to_string()),
            };
        }

        let Ok(claimed_prev) = decode_hex32(&ev.prev_hash_hex) else {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("INVALID_PREV_HASH_HEX".to_string()),
            };
        };

        let computed_eh = compute_chain_hash(&prev, ev.seq, &computed_bh);
        let Ok(claimed_eh) = decode_hex32(&ev.event_hash_hex) else {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("INVALID_EVENT_HASH_HEX".to_string()),
            };
        };

        if claimed_prev != prev || computed_eh != claimed_eh {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("CHAIN_BROKEN".to_string()),
            };
        }

        let Ok(rb_hash) = decode_hex32(&ev.readback_sha256_hex) else {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("INVALID_READBACK_HASH".to_string()),
            };
        };

        let preimage = build_signing_preimage(&ev.pair_id, &computed_bh, &rb_hash);

        let j_ok = hex::decode(&ev.jeweller_pubkey_hex)
            .ok()
            .zip(hex::decode(&ev.jeweller_sig_hex).ok())
            .is_some_and(|(pk, sig)| verify_ed25519_strict(&pk, &preimage, &sig).is_ok());
        if !j_ok {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("BAD_SIGNATURE_JEWELLER".to_string()),
            };
        }

        let k_ok = hex::decode(&ev.karigar_pubkey_hex)
            .ok()
            .zip(hex::decode(&ev.karigar_sig_hex).ok())
            .is_some_and(|(pk, sig)| verify_ed25519_strict(&pk, &preimage, &sig).is_ok());
        if !k_ok {
            return ChainVerifyReport {
                ok: false,
                verified_count: (expected_seq - 1) as usize,
                head_hash_hex: hex::encode(prev),
                error_seq: Some(ev.seq),
                error_code: Some("BAD_SIGNATURE_KARIGAR".to_string()),
            };
        }

        prev = computed_eh;
    }

    ChainVerifyReport {
        ok: true,
        verified_count: events.len(),
        head_hash_hex: hex::encode(prev),
        error_seq: None,
        error_code: None,
    }
}

// -----------------------------------------------------------------------------
// RFC 6962 Domain-Separated Binary Merkle Tree for Daily Checkpoints (`E-17`)
//   Leaf hash  = SHA-256(0x00 || event_hash_32B)
//   Node hash  = SHA-256(0x01 || left_32B || right_32B)
// -----------------------------------------------------------------------------
fn merkle_leaf(event_hash: &[u8; 32]) -> [u8; 32] {
    let mut b = [0u8; 33];
    b[0] = 0x00;
    b[1..].copy_from_slice(event_hash);
    sha256_bytes(&b)
}

fn merkle_node(left: &[u8; 32], right: &[u8; 32]) -> [u8; 32] {
    let mut b = [0u8; 65];
    b[0] = 0x01;
    b[1..33].copy_from_slice(left);
    b[33..65].copy_from_slice(right);
    sha256_bytes(&b)
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MerkleProofStep {
    pub sibling_hex: String,
    pub sibling_is_left: bool,
}

pub fn compute_merkle_root(event_hashes: &[[u8; 32]]) -> [u8; 32] {
    if event_hashes.is_empty() {
        return sha256_bytes(b"");
    }
    let mut level: Vec<[u8; 32]> = event_hashes.iter().map(merkle_leaf).collect();
    while level.len() > 1 {
        let mut next = Vec::with_capacity(level.len().div_ceil(2));
        let mut i = 0;
        while i < level.len() {
            if i + 1 < level.len() {
                next.push(merkle_node(&level[i], &level[i + 1]));
            } else {
                next.push(level[i]);
            }
            i += 2;
        }
        level = next;
    }
    level[0]
}

pub fn build_merkle_proof(event_hashes: &[[u8; 32]], leaf_index: usize) -> Option<Vec<MerkleProofStep>> {
    if leaf_index >= event_hashes.len() {
        return None;
    }
    let mut proof = Vec::new();
    let mut idx = leaf_index;
    let mut level: Vec<[u8; 32]> = event_hashes.iter().map(merkle_leaf).collect();

    while level.len() > 1 {
        let mut next = Vec::with_capacity(level.len().div_ceil(2));
        let mut i = 0;
        while i < level.len() {
            if i + 1 < level.len() {
                if idx == i {
                    proof.push(MerkleProofStep {
                        sibling_hex: hex::encode(level[i + 1]),
                        sibling_is_left: false,
                    });
                } else if idx == i + 1 {
                    proof.push(MerkleProofStep {
                        sibling_hex: hex::encode(level[i]),
                        sibling_is_left: true,
                    });
                }
                next.push(merkle_node(&level[i], &level[i + 1]));
            } else {
                next.push(level[i]);
            }
            i += 2;
        }
        idx /= 2;
        level = next;
    }
    Some(proof)
}

pub fn verify_merkle_inclusion(
    event_hash: &[u8; 32],
    proof: &[MerkleProofStep],
    expected_root: &[u8; 32],
) -> bool {
    let mut acc = merkle_leaf(event_hash);
    for step in proof {
        let Ok(sib) = decode_hex32(&step.sibling_hex) else {
            return false;
        };
        acc = if step.sibling_is_left {
            merkle_node(&sib, &acc)
        } else {
            merkle_node(&acc, &sib)
        };
    }
    &acc == expected_root
}
