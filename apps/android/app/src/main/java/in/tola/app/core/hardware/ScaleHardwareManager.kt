package `in`.tola.app.core.hardware

import `in`.tola.app.core.jni.TolaLedgerNative

/**
 * 4-State `ZPLP-1` Zero-Pan Anti-Fraud Guard & Multi-Transport Balance Driver (`CP-10-2`).
 *
 * Enforces:
 *   1. `AWAITING_ZERO`: Must observe 3 consecutive stable `0.000 g ± 1 mg` frames before weighing.
 *   2. `EMPTY_ZERO_VERIFIED`: Valid for `15_000 ms` TTL (`zeroTtlMs`).
 *   3. `LOADING`: Rejects thermal upward creep (`>= 4 mg` monotonic rise) & fan-draft jitter (`> 2 mg`).
 *   4. `LOCKED`: Median of 5+ stable frames (`spread <= 2 mg`).
 */
enum class ZplpGuardState {
    AWAITING_ZERO,
    EMPTY_ZERO_VERIFIED,
    LOADING,
    LOCKED,
    FAULT_ROLLBACK,
}

class ZplpZeroPanStateMachine(
    private val maxCapacityMg: Long = 220_000L,
    private val zeroTtlMs: Long = 15_000L,
    private val windowSize: Int = 5,
) {
    var state: ZplpGuardState = ZplpGuardState.AWAITING_ZERO
        private set

    var lockedWeightMg: Long? = null
        private set

    private var zeroStreak = 0
    private var lastZeroTimestampMs: Long? = null
    private val window = ArrayDeque<Long>(windowSize)

    fun ingestAsciiFrame(rawAscii: ByteArray, timestampMs: Long): ZplpGuardState {
        val mg = TolaLedgerNative.parseScaleFrameMg(rawAscii)
        if (mg == null || mg > maxCapacityMg || mg < -1L) {
            state = ZplpGuardState.FAULT_ROLLBACK
            window.clear()
            lockedWeightMg = null
            return state
        }
        return ingestStableMg(mg, timestampMs)
    }

    fun ingestStableMg(mg: Long, timestampMs: Long, ocrConfidenceBps: Int = 10_000): ZplpGuardState {
        if (ocrConfidenceBps < 9_850 || mg > maxCapacityMg || mg < -1L) {
            state = ZplpGuardState.FAULT_ROLLBACK
            window.clear()
            lockedWeightMg = null
            return state
        }

        if (mg in -1L..1L) {
            zeroStreak += 1
            if (zeroStreak >= 3) {
                state = ZplpGuardState.EMPTY_ZERO_VERIFIED
                lastZeroTimestampMs = timestampMs
                window.clear()
                lockedWeightMg = null
            }
            return state
        }

        zeroStreak = 0
        val zMs = lastZeroTimestampMs
        val zeroFresh = zMs != null &&
            state != ZplpGuardState.AWAITING_ZERO &&
            (state != ZplpGuardState.EMPTY_ZERO_VERIFIED || (timestampMs - zMs) <= zeroTtlMs)

        if (!zeroFresh) {
            state = ZplpGuardState.AWAITING_ZERO
            window.clear()
            return state
        }

        state = ZplpGuardState.LOADING
        if (window.size == windowSize) {
            window.removeFirst()
        }
        window.addLast(mg)

        if (window.size == windowSize) {
            val minV = window.min()
            val maxV = window.max()
            val list = window.toList()
            val strictlyRising = list.zipWithNext().all { (a, b) -> a < b }
            if (strictlyRising && (maxV - minV) >= 4L) {
                return state // Warm-gold convective lift guard
            }
            if ((maxV - minV) <= 2L) {
                val sorted = list.sorted()
                lockedWeightMg = sorted[windowSize / 2]
                state = ZplpGuardState.LOCKED
            }
        }
        return state
    }
}
