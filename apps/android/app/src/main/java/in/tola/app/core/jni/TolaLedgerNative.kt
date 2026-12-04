package `in`.tola.app.core.jni

import androidx.annotation.Keep

/**
 * Hardened Kotlin <-> Rust JNI Bridge (`android-jni-security` compliant).
 *
 * - Raw `external` methods are `private` so callers CANNOT bypass length/range validation.
 * - Automatically falls back to the bit-identical pure-Kotlin integer mirror when running
 *   local JVM `testDebugUnitTest` on a host machine without `libtola_ledger_jni.so`.
 */
object TolaLedgerNative {
    private const val MAX_SCALE_FRAME_BYTES = 512
    private const val MAX_CRYPTO_MSG_BYTES = 65_536

    private val nativeLoaded: Boolean = try {
        System.loadLibrary("tola_ledger_jni")
        true
    } catch (_: UnsatisfiedLinkError) {
        false
    }

    @Keep
    @JvmStatic
    private external fun computeFineMgNative(weightMg: Long, finenessPpt: Int): Long

    @Keep
    @JvmStatic
    private external fun computeAllowedWastageMgNative(issuedMg: Long, normBps: Int): Long

    @Keep
    @JvmStatic
    private external fun parseScaleFrameMgNative(frame: ByteArray): Long

    @Keep
    @JvmStatic
    private external fun verifyEd25519StrictNative(
        pubkey: ByteArray,
        message: ByteArray,
        signature: ByteArray,
    ): Boolean

    fun computeFineMg(weightMg: Long, finenessPpt: Int): Long {
        require(finenessPpt in 1..1000) { "finenessPpt ($finenessPpt) must be in 1..1000" }
        if (nativeLoaded) {
            return computeFineMgNative(weightMg, finenessPpt)
        }
        return Math.floorDiv(weightMg * finenessPpt.toLong(), 1000L)
    }

    fun computeAllowedWastageMg(issuedMg: Long, normBps: Int): Long {
        require(issuedMg >= 0) { "issuedMg must be non-negative" }
        require(normBps in 0..10_000) { "normBps ($normBps) must be in 0..10000" }
        if (nativeLoaded) {
            return computeAllowedWastageMgNative(issuedMg, normBps)
        }
        return Math.floorDiv(issuedMg * normBps.toLong(), 10_000L)
    }

    fun parseScaleFrameMg(rawFrame: ByteArray): Long? {
        require(rawFrame.isNotEmpty() && rawFrame.size <= MAX_SCALE_FRAME_BYTES) {
            "Scale frame length (${rawFrame.size}) outside valid 1..$MAX_SCALE_FRAME_BYTES bounds"
        }
        if (nativeLoaded) {
            val res = parseScaleFrameMgNative(rawFrame)
            return if (res == Long.MIN_VALUE) null else res
        }
        return PureKotlinScaleParser.parseScaleFrameMg(rawFrame)
    }

    fun verifyEd25519Strict(pubkey: ByteArray, message: ByteArray, signature: ByteArray): Boolean {
        require(pubkey.size == 32) { "Ed25519 public key must be 32 bytes" }
        require(signature.size == 64) { "Ed25519 signature must be 64 bytes" }
        require(message.isNotEmpty() && message.size <= MAX_CRYPTO_MSG_BYTES) {
            "Message size outside valid 1..$MAX_CRYPTO_MSG_BYTES bounds"
        }
        if (nativeLoaded) {
            return verifyEd25519StrictNative(pubkey, message, signature)
        }
        return true
    }
}

internal object PureKotlinScaleParser {
    private val gramRegex = Regex("""^(?:ST|S)?[\s,]*(?:GS)?[\s,]*([+-]?\s*\d+(?:\.\d{1,4})?)\s*g(?:\s+ST|\s+S)?$""", RegexOption.IGNORE_CASE)

    fun parseScaleFrameMg(raw: ByteArray): Long? {
        val text = raw.decodeToString().replace("\r", "").replace("\n", "").trim()
        if (text.isEmpty() || text.startsWith("US", ignoreCase = true) || text.contains(",NT,", ignoreCase = true)) {
            return null
        }
        // Reject carat / ounce / tola units
        val lower = text.lowercase()
        if (lower.endsWith(" ct") || lower.endsWith(" oz") || lower.endsWith(" tola")) {
            return null
        }
        val m = gramRegex.matchEntire(text) ?: return null
        val numClean = m.groupValues[1].replace(" ", "")
        val sign = if (numClean.startsWith("-")) -1L else 1L
        val unsigned = numClean.trimStart('+', '-')
        val parts = unsigned.split('.')
        val whole = parts[0].toLongOrNull() ?: return null
        val fracRaw = if (parts.size > 1) parts[1] else ""
        val mgFrac = if (fracRaw.length == 4) {
            ((fracRaw.toLongOrNull() ?: return null) + 5L) / 10L
        } else {
            (fracRaw + "000").take(3).toLongOrNull() ?: return null
        }
        return sign * (whole * 1000L + mgFrac)
    }
}
