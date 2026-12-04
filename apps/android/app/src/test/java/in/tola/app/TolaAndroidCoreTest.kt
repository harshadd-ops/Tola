package `in`.tola.app

import `in`.tola.app.core.ai.ZeroUnsanctionedDigitGuard
import `in`.tola.app.core.crypto.KarkhanaPinSwitcher
import `in`.tola.app.core.hardware.ZplpGuardState
import `in`.tola.app.core.hardware.ZplpZeroPanStateMachine
import `in`.tola.app.core.jni.TolaLedgerNative
import java.io.File
import java.security.MessageDigest
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class TolaAndroidCoreTest {
    @Test
    fun canonicalOrder14MathAndScaleParser() {
        assertEquals(36_640L, TolaLedgerNative.computeFineMg(40_000L, 916))
        assertEquals(229L, TolaLedgerNative.computeFineMg(250L, 916))
        assertEquals(1_000L, TolaLedgerNative.computeAllowedWastageMg(40_000L, 250))

        assertEquals(40_000L, TolaLedgerNative.parseScaleFrameMg("ST,GS,+  40.000 g\r\n".toByteArray()))
        assertEquals(40_000L, TolaLedgerNative.parseScaleFrameMg("S +   40.000 g\n\r".toByteArray()))
        assertNull(TolaLedgerNative.parseScaleFrameMg("US,GS,+  40.000 g\r\n".toByteArray()))
        assertNull(TolaLedgerNative.parseScaleFrameMg("ST,GS,+   2.000 ct\r\n".toByteArray()))
    }

    @Test
    fun zplpZeroPanAntiFraudStateMachine() {
        val guard = ZplpZeroPanStateMachine()
        // Rejects weight placed without prior empty zero pan!
        assertEquals(ZplpGuardState.AWAITING_ZERO, guard.ingestStableMg(40_000L, 1_000L))

        // 3 consecutive zero frames -> EMPTY_ZERO_VERIFIED
        guard.ingestStableMg(0L, 2_000L)
        guard.ingestStableMg(0L, 2_200L)
        assertEquals(ZplpGuardState.EMPTY_ZERO_VERIFIED, guard.ingestStableMg(0L, 2_400L))

        // 5 stable frames within <= 2 mg spread -> LOCKED
        for (i in 0 until 4) {
            assertEquals(ZplpGuardState.LOADING, guard.ingestStableMg(40_000L, 3_000L + i * 200L))
        }
        assertEquals(ZplpGuardState.LOCKED, guard.ingestStableMg(40_001L, 3_800L))
        assertEquals(40_000L, guard.lockedWeightMg)
    }

    @Test
    fun karkhanaSharedPhonePinIsolation() {
        val switcher = KarkhanaPinSwitcher()
        switcher.registerWorker("p-ostagar", "Ostagar Rahim", "রহিম ওস্তাগার", "ostagar", "4821")
        switcher.registerWorker("p-rafiq", "Rafiq Sheikh", "রফিক শেখ", "karigar", "7390")

        assertFalse(switcher.unlockWorker("p-rafiq", "4821"))
        assertTrue(switcher.unlockWorker("p-rafiq", "7390"))
        assertEquals("p-rafiq", switcher.activePersonId)
    }

    @Test
    fun zeroUnsanctionedDigitGuardBlocksAllIndicScripts() {
        val allowed = setOf("14", "40.000", "380", "0.380")
        assertTrue(ZeroUnsanctionedDigitGuard.verify("Order #14 variance is 0.380 g.", allowed))
        // Bengali ৪১৫ = 415 -> MUST be blocked!
        assertFalse(ZeroUnsanctionedDigitGuard.verify("ঘাটতি ৪১৫ মিলিগ্রাম", allowed))
        // Devanagari ९९९ = 999 -> MUST be blocked!
        assertFalse(ZeroUnsanctionedDigitGuard.verify("बाकी ९९९ ग्राम", allowed))
        // Kannada ೭೭೭ = 777 -> MUST be blocked!
        assertFalse(ZeroUnsanctionedDigitGuard.verify("ಬಾಕಿ ೭೭೭ ಗ್ರಾಂ", allowed))
    }

    @Test
    fun matchesRustChainV2GoldenVectorsDigest() {
        val candidates = listOf(
            File("../../tests/vectors/chain_v2.json"),
            File("../../../tests/vectors/chain_v2.json"),
        )
        val v2File = candidates.firstOrNull { it.exists() } ?: error("chain_v2.json not found")
        val root = JSONObject(v2File.readText(Charsets.UTF_8))
        val events = root.getJSONArray("events")
        assertEquals(2, events.length())

        for (i in 0 until events.length()) {
            val ev = events.getJSONObject(i)
            val prev = hexToBytes(ev.getString("prev_hash_hex"))
            val bh = hexToBytes(ev.getString("body_hash_hex"))
            val seq = ev.getLong("seq")
            val seqBe = ByteArray(8) { idx -> ((seq ushr ((7 - idx) * 8)) and 0xFF).toByte() }
            val md = MessageDigest.getInstance("SHA-256")
            md.update("tola:v1:chain:".toByteArray(Charsets.UTF_8))
            md.update(prev)
            md.update(seqBe)
            md.update(bh)
            val ehHex = md.digest().joinToString("") { "%02x".format(it) }
            assertEquals(ev.getString("event_hash_hex"), ehHex)
        }
    }

    private fun hexToBytes(hex: String): ByteArray =
        ByteArray(hex.length / 2) { i -> hex.substring(i * 2, i * 2 + 2).toInt(16).toByte() }
}
