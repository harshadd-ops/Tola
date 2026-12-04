package `in`.tola.app.core.crypto

import android.content.Context
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.telephony.TelephonyManager
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.MessageDigest
import java.security.Signature
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Hardware-Backed AndroidKeyStore Signer + Carrier Precheck + Shared Karkhana 64dp PIN Switcher.
 *
 * Solves two real-world field findings (`CP-01-1` `[S145]` & `CP-01-5`):
 *   1. Polishing compound (*lal masala* / Red Rouge) causes ~40% fingerprint sensor rejection ->
 *      never gate bench signing solely on BiometricPrompt; pair hardware Keystore keys with a
 *      high-contrast `64dp` PIN pad (`8dp` gutters) operable with a knuckle or cloth-wiped thumb!
 *   2. *Ostagar* shared-phone karkhanas: up to 10 helpers co-sign under distinct PIN-salted profiles
 *      with 72-hour settlement cooling-off metadata.
 */
data class KarkhanaWorkerSlot(
    val personId: String,
    val displayName: String,
    val nativeName: String,
    val role: String, // "ostagar" | "karigar"
    val pinSha256Hex: String,
)

class KarkhanaPinSwitcher {
    private val workers = mutableMapOf<String, KarkhanaWorkerSlot>()
    var activePersonId: String? = null
        private set

    fun registerWorker(personId: String, displayName: String, nativeName: String, role: String, fourDigitPin: String) {
        require(fourDigitPin.length == 4 && fourDigitPin.all { it.isDigit() }) { "PIN must be 4 digits" }
        workers[personId] = KarkhanaWorkerSlot(
            personId = personId,
            displayName = displayName,
            nativeName = nativeName,
            role = role,
            pinSha256Hex = sha256Hex("$personId:$fourDigitPin"),
        )
    }

    fun unlockWorker(personId: String, enteredPin: String): Boolean {
        val slot = workers[personId] ?: return false
        val ok = slot.pinSha256Hex == sha256Hex("$personId:$enteredPin")
        if (ok) {
            activePersonId = personId
        }
        return ok
    }

    fun listWorkers(): List<KarkhanaWorkerSlot> = workers.values.toList()

    companion object {
        fun sha256Hex(input: String): String {
            val bytes = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
            return bytes.joinToString("") { "%02x".format(it) }
        }
    }
}

object StrongBoxKeyManager {
    private const val ANDROID_KEYSTORE = "AndroidKeyStore"

    /** Precheck SIM carrier ID for TS.43 SMS-free phone verification (`phone-number-verification`). */
    fun readSimCarrierIdSafe(context: Context): Int {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val tm = context.getSystemService(TelephonyManager::class.java)
            tm?.simCarrierId ?: TelephonyManager.UNKNOWN_CARRIER_ID
        } else {
            -1
        }
    }

    /** Generate or load an ES256 hardware-backed signing key off the main thread (`anr-audit-and-fix`). */
    suspend fun signPreimageEs256(alias: String, preimage: ByteArray): ByteArray = withContext(Dispatchers.IO) {
        val ks = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
        if (!ks.containsAlias(alias)) {
            val kpg = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, ANDROID_KEYSTORE)
            val specBuilder = KeyGenParameterSpec.Builder(
                alias,
                KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY,
            ).setDigests(KeyProperties.DIGEST_SHA256)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                try {
                    specBuilder.setIsStrongBoxBacked(true)
                    kpg.initialize(specBuilder.build())
                    kpg.generateKeyPair()
                } catch (_: Exception) {
                    specBuilder.setIsStrongBoxBacked(false)
                    kpg.initialize(specBuilder.build())
                    kpg.generateKeyPair()
                }
            } else {
                kpg.initialize(specBuilder.build())
                kpg.generateKeyPair()
            }
        }
        val entry = ks.getEntry(alias, null) as KeyStore.PrivateKeyEntry
        Signature.getInstance("SHA256withECDSA").run {
            initSign(entry.privateKey)
            update(preimage)
            sign()
        }
    }
}
