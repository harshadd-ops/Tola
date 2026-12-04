//! Unicode `NFC` + RFC 8785 JCS Canonical JSON, `SHA-256`, `TOLA-ED25519-STRICT`, and `ES256`.

use ed25519_dalek::{Signature as EdSignature, Signer, SigningKey, VerifyingKey};
use p256::ecdsa::{signature::Verifier as P256Verifier, Signature as P256Signature, VerifyingKey as P256VerifyingKey};
use serde_json::Value;
use sha2::{Digest, Sha256};
use thiserror::Error;
use unicode_normalization::UnicodeNormalization;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum CryptoError {
    #[error("JSON parse or RFC 8785 JCS canonicalization failed: {0}")]
    CanonicalJson(String),
    #[error("invalid public key encoding or torsion/non-canonical point")]
    InvalidPublicKey,
    #[error("invalid signature length or encoding")]
    InvalidSignatureEncoding,
    #[error("cryptographic signature verification failed")]
    VerificationFailed,
}

/// Recursively normalize all strings and object keys inside a `serde_json::Value` to Unicode `NFC`
/// (`[S372]` Karya Devanagari `76.6%` non-NFC mismatch defense).
pub fn normalize_value_nfc(val: &Value) -> Value {
    match val {
        Value::Null | Value::Bool(_) | Value::Number(_) => val.clone(),
        Value::String(s) => Value::String(s.nfc().collect()),
        Value::Array(items) => Value::Array(items.iter().map(normalize_value_nfc).collect()),
        Value::Object(map) => {
            let mut out = serde_json::Map::with_capacity(map.len());
            for (k, v) in map {
                out.insert(k.nfc().collect(), normalize_value_nfc(v));
            }
            Value::Object(out)
        }
    }
}

/// Serialize a JSON value to deterministic RFC 8785 JCS bytes after Unicode `NFC` normalization.
pub fn canonicalize_jcs_nfc(val: &Value) -> Result<Vec<u8>, CryptoError> {
    let nfc_val = normalize_value_nfc(val);
    serde_json_canonicalizer::to_vec(&nfc_val).map_err(|e| CryptoError::CanonicalJson(e.to_string()))
}

/// Compute lowercase 64-char hex `SHA-256` digest of arbitrary bytes.
pub fn sha256_bytes(data: &[u8]) -> [u8; 32] {
    let mut hasher = Sha256::new();
    hasher.update(data);
    hasher.finalize().into()
}

pub fn sha256_hex(data: &[u8]) -> String {
    hex::encode(sha256_bytes(data))
}

/// Deterministically derive a 32-byte Ed25519 keypair from a seed (`[u8; 32]`) and sign `msg`.
pub fn sign_ed25519_from_seed(seed: &[u8; 32], msg: &[u8]) -> ([u8; 32], [u8; 64]) {
    let sk = SigningKey::from_bytes(seed);
    let pk = sk.verifying_key().to_bytes();
    let sig = sk.sign(msg).to_bytes();
    (pk, sig)
}

/// `TOLA-ED25519-STRICT` verification:
/// Rejects weak/small-order torsion public keys and malleable (`S >= L` or small-order `R`)
/// signatures via `ed25519-dalek`'s `verify_strict` + weak-key rejection (`[S451, S456]`).
pub fn verify_ed25519_strict(pubkey_bytes: &[u8], msg: &[u8], sig_bytes: &[u8]) -> Result<(), CryptoError> {
    let pk_arr: [u8; 32] = pubkey_bytes
        .try_into()
        .map_err(|_| CryptoError::InvalidPublicKey)?;
    let sig_arr: [u8; 64] = sig_bytes
        .try_into()
        .map_err(|_| CryptoError::InvalidSignatureEncoding)?;

    let vk = VerifyingKey::from_bytes(&pk_arr).map_err(|_| CryptoError::InvalidPublicKey)?;
    if vk.is_weak() {
        return Err(CryptoError::InvalidPublicKey);
    }
    let sig = EdSignature::from_bytes(&sig_arr);
    vk.verify_strict(msg, &sig)
        .map_err(|_| CryptoError::VerificationFailed)
}

/// Verify an `ES256` (NIST P-256 ECDSA SHA-256) signature from Android StrongBox/TEE or WebAuthn.
/// Accepts SEC1 compressed/uncompressed public key bytes and raw 64-byte `(r || s)` or DER signatures.
pub fn verify_es256(pubkey_sec1: &[u8], msg: &[u8], sig_bytes: &[u8]) -> Result<(), CryptoError> {
    let vk = P256VerifyingKey::from_sec1_bytes(pubkey_sec1)
        .map_err(|_| CryptoError::InvalidPublicKey)?;
    let sig = P256Signature::from_slice(sig_bytes)
        .or_else(|_| P256Signature::from_der(sig_bytes))
        .map_err(|_| CryptoError::InvalidSignatureEncoding)?;
    vk.verify(msg, &sig)
        .map_err(|_| CryptoError::VerificationFailed)
}
