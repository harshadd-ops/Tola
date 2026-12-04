#![deny(clippy::float_arithmetic)]
//! Compact WebAssembly C-ABI exports over `tola-ledger-core` (`< 65 KB` gzipped).

#[cfg(target_arch = "wasm32")]
fn wasm_verify_only_rng(_buf: &mut [u8]) -> Result<(), getrandom::Error> {
    Err(getrandom::Error::UNSUPPORTED)
}

#[cfg(target_arch = "wasm32")]
getrandom::register_custom_getrandom!(wasm_verify_only_rng);

use core::slice;

use tola_ledger_core::chain::{build_signing_preimage, compute_chain_hash};
use tola_ledger_core::crypto::{sha256_bytes, verify_ed25519_strict};
use tola_ledger_core::math::{bps_floor_mg, fine_mg, net_gold_from_gross_mg};
use tola_ledger_core::scale_parser::{parse_scale_frame, ScaleFrameStatus, ScaleUnitMode};

static mut SCRATCH_BUF: [u8; 4096] = [0u8; 4096];

#[no_mangle]
pub extern "C" fn tola_scratch_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(SCRATCH_BUF).cast::<u8>()
}

#[no_mangle]
pub extern "C" fn tola_fine_mg(weight_mg: i64, fineness_ppt: i32) -> i64 {
    fine_mg(weight_mg, fineness_ppt).unwrap_or(-1)
}

#[no_mangle]
pub extern "C" fn tola_allowed_wastage_mg(issued_mg: i64, norm_bps: i32) -> i64 {
    bps_floor_mg(issued_mg, norm_bps).unwrap_or(-1)
}

#[no_mangle]
pub extern "C" fn tola_net_gold_mg(
    gross_mg: i64,
    stone_mg: i64,
    lac_mg: i64,
    dori_mg: i64,
    carat_ct_x100: i64,
) -> i64 {
    net_gold_from_gross_mg(gross_mg, stone_mg, lac_mg, dori_mg, carat_ct_x100).unwrap_or(-1)
}

/// Parse an ASCII scale frame written at `[ptr..ptr+len]`; returns integer `mg` or `i64::MIN` on reject.
///
/// # Safety
/// Caller must pass a valid pointer/len within linear WASM memory (`<= 512` bytes).
#[no_mangle]
pub unsafe extern "C" fn tola_parse_scale_frame_mg(ptr: *const u8, len: usize) -> i64 {
    if ptr.is_null() || len == 0 || len > 512 {
        return i64::MIN;
    }
    let bytes = unsafe { slice::from_raw_parts(ptr, len) };
    let parsed = parse_scale_frame(bytes, ScaleUnitMode::GoldGrams, false);
    match (parsed.status, parsed.weight_mg) {
        (ScaleFrameStatus::Ok, Some(mg)) => mg,
        _ => i64::MIN,
    }
}

/// Compute `SHA-256` of `[in_ptr..in_ptr+in_len]` into `[out_ptr..out_ptr+32]`.
///
/// # Safety
/// Pointers must address valid non-overlapping slices in WASM linear memory.
#[no_mangle]
pub unsafe extern "C" fn tola_sha256(in_ptr: *const u8, in_len: usize, out_ptr: *mut u8) -> i32 {
    if in_ptr.is_null() || out_ptr.is_null() || in_len > 65_536 {
        return -1;
    }
    let data = unsafe { slice::from_raw_parts(in_ptr, in_len) };
    let digest = sha256_bytes(data);
    let out = unsafe { slice::from_raw_parts_mut(out_ptr, 32) };
    out.copy_from_slice(&digest);
    0
}

/// Compute `chain_hash = SHA-256("tola:v1:chain:" || prev_32B || u64be(seq) || body_hash_32B)`.
///
/// # Safety
/// `prev_ptr`, `body_hash_ptr`, and `out_ptr` must each point to valid 32-byte regions in WASM memory.
#[no_mangle]
pub unsafe extern "C" fn tola_compute_chain_hash(
    prev_ptr: *const u8,
    seq: u64,
    body_hash_ptr: *const u8,
    out_ptr: *mut u8,
) -> i32 {
    if prev_ptr.is_null() || body_hash_ptr.is_null() || out_ptr.is_null() {
        return -1;
    }
    let prev: [u8; 32] = match unsafe { slice::from_raw_parts(prev_ptr, 32) }.try_into() {
        Ok(a) => a,
        Err(_) => return -1,
    };
    let bh: [u8; 32] = match unsafe { slice::from_raw_parts(body_hash_ptr, 32) }.try_into() {
        Ok(a) => a,
        Err(_) => return -1,
    };
    let eh = compute_chain_hash(&prev, seq, &bh);
    unsafe { slice::from_raw_parts_mut(out_ptr, 32) }.copy_from_slice(&eh);
    0
}

/// Verify an Ed25519 signature strictly (`TOLA-ED25519-STRICT`) over the event signing preimage.
///
/// # Safety
/// All pointers must reference valid slices inside WASM linear memory.
#[no_mangle]
pub unsafe extern "C" fn tola_verify_event_ed25519_strict(
    pair_ptr: *const u8,
    pair_len: usize,
    body_hash_ptr: *const u8,
    readback_hash_ptr: *const u8,
    pubkey_ptr: *const u8,
    sig_ptr: *const u8,
) -> i32 {
    if pair_ptr.is_null()
        || body_hash_ptr.is_null()
        || readback_hash_ptr.is_null()
        || pubkey_ptr.is_null()
        || sig_ptr.is_null()
        || pair_len > 256
    {
        return 0;
    }
    let pair_bytes = unsafe { slice::from_raw_parts(pair_ptr, pair_len) };
    let Ok(pair_str) = core::str::from_utf8(pair_bytes) else {
        return 0;
    };
    let Ok(bh): Result<[u8; 32], _> = unsafe { slice::from_raw_parts(body_hash_ptr, 32) }.try_into() else {
        return 0;
    };
    let Ok(rb): Result<[u8; 32], _> = unsafe { slice::from_raw_parts(readback_hash_ptr, 32) }.try_into() else {
        return 0;
    };
    let pk = unsafe { slice::from_raw_parts(pubkey_ptr, 32) };
    let sig = unsafe { slice::from_raw_parts(sig_ptr, 64) };
    let preimage = build_signing_preimage(pair_str, &bh, &rb);
    i32::from(verify_ed25519_strict(pk, &preimage, sig).is_ok())
}
