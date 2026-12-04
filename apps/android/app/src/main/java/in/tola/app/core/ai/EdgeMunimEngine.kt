package `in`.tola.app.core.ai

import java.text.Normalizer

/**
 * On-Device Edge AI Router & 5-Script Indic `ZeroUnsanctionedDigitGuard` (`CP-10-4`).
 *
 * Guarantees that even on ₹6,999 2GB-RAM phones (`Tier E3`) or AICore/LiteRT-LM tablets (`Tier E1/E2`),
 * NO hallucinated ASCII, Devanagari, Bengali, Kannada, or Tamil digit ever reaches UI or TTS!
 */
object ZeroUnsanctionedDigitGuard {
    private val indicDigitMap: Map<Char, Char> = buildMap {
        val scripts = listOf(
            "०१२३४५६७८९", // Devanagari
            "০১২৩৪৫৬৭৮৯", // Bengali
            "೦೧೨೩೪೫೬೭೮೯", // Kannada
            "௦௧௨௩௪௫௬௭௮௯", // Tamil
            "૦૧૨૩૪૫૬૭૮૯", // Gujarati
        )
        for (row in scripts) {
            row.forEachIndexed { idx, ch -> put(ch, ('0' + idx)) }
        }
    }

    private val numberTokenRegex = Regex("""\d+(?:,\d+)*(?:\.\d+)?""")

    fun normalizeIndicDigitsNfc(text: String): String {
        val nfc = Normalizer.normalize(text, Normalizer.Form.NFC)
        val sb = StringBuilder(nfc.length)
        for (ch in nfc) {
            sb.append(indicDigitMap[ch] ?: ch)
        }
        return sb.toString()
    }

    fun verify(text: String, allowedTokens: Set<String>): Boolean {
        val normalized = normalizeIndicDigitsNfc(text)
        for (match in numberTokenRegex.findAll(normalized)) {
            val raw = match.value
            val plain = raw.replace(",", "")
            if (raw !in allowedTokens && plain !in allowedTokens) {
                return false
            }
        }
        return true
    }
}

object OfflineVernacularMunim {
    fun formatBalanceSummary(
        lang: String,
        karigarName: String,
        openFineMg: Long,
        shopCount: Int,
        vishwakarmaUpiCount: Int,
    ): String {
        val grams = openFineMg / 1000L
        val remMg = kotlin.math.abs(openFineMg % 1000L)
        val gramStr = "%d.%03d".format(grams, remMg)
        return when (lang.take(2).lowercase()) {
            "bn" -> "$karigarName · $shopCount টি দোকানে মোট $gramStr গ্রাম খাঁটি সোনা জমা আছে। পিএম বিশ্বকর্মা UPI: $vishwakarmaUpiCount/100।"
            "hi" -> "$karigarName · $shopCount दुकानों में कुल $gramStr ग्राम शुद्ध सोना हिसाब में है। पीएम विश्वकर्मा UPI: $vishwakarmaUpiCount/100।"
            "kn" -> "$karigarName · $shopCount ಅಂಗಡಿಗಳಲ್ಲಿ ಒಟ್ಟು $gramStr ಗ್ರಾಂ ಶುದ್ಧ ಚಿನ್ನ ಲೆಕ್ಕದಲ್ಲಿದೆ. PM ವಿಶ್ವಕರ್ಮ UPI: $vishwakarmaUpiCount/100."
            else -> "$karigarName holds $gramStr g fine gold across $shopCount shops. PM Vishwakarma UPI: $vishwakarmaUpiCount/100."
        }
    }
}
