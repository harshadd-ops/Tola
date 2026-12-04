package `in`.tola.app.ui.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * Semantic CRED-NeoPOP Dark Vault & Alabaster Vault palette synchronized 1-to-1
 * with `apps/web/src/styles/tokens.css`.
 *
 * Philosophy: "Actions are sharp (0dp NeoPOP), containers are soft (24dp Velvet)."
 */
@Immutable
data class TolaVaultColors(
    val isDark: Boolean,
    val popVoid: Color,
    val popBlack: Color,
    val card: Color,
    val card2: Color,
    val card3: Color,
    val popBorder: Color,
    val hairline: Color,
    val hairlineStrong: Color,
    val topEdgeCatch: Color,
    val fg: Color,
    val fg2: Color,
    val muted: Color,
    val tolaGold: Color,
    val tolaGoldInk: Color,
    val tolaGoldBorder: Color,
    val tolaGoldShadow: Color,
    val goldBg: Color,
    val neoPaccha: Color,
    val pacchaInk: Color,
    val pacchaText: Color,
    val pacchaBorder: Color,
    val pacchaShadow: Color,
    val vaultBg: Color,
    val popWhite: Color,
    val popWhiteBorder: Color,
    val popWhiteShadow: Color,
    val orangeSunshine: Color,
    val freezeBg: Color,
    val danger: Color,
    val dangerInk: Color,
    val dangerText: Color,
    val dangerBg: Color,
    val assayBlue: Color,
    val assayBg: Color,
)

/**
 * Tola Design System Tokens, WCAG-verified Material 3 Color Schemes,
 * and grease-proof Karigar touch targets.
 */
object TolaTokens {
    // Grease-proof bench ergonomics (`CP-01-1` & `CP-10-3`)
    val MinTouchTarget = 48.dp
    val TapKarigar = 56.dp
    val KarigarPrimaryButtonHeight = 64.dp
    val KarkhanaPinKeySize = 64.dp
    val KarkhanaPinGutter = 8.dp
    val VelvetRadius = 24.dp
    val NeoPopShadowDepth = 4.dp

    val DarkVaultColors = TolaVaultColors(
        isDark = true,
        popVoid = Color(0xFF000000),
        popBlack = Color(0xFF0D0D0D),
        card = Color(0xFF121212),
        card2 = Color(0xFF1A1A1A),
        card3 = Color(0xFF232323),
        popBorder = Color(0xFF3D3D3D),
        hairline = Color(0x14FFFFFF),       // rgba(255, 255, 255, 0.08)
        hairlineStrong = Color(0x29FFFFFF), // rgba(255, 255, 255, 0.16)
        topEdgeCatch = Color(0x0FFFFFFF),   // rgba(255, 255, 255, 0.06)
        fg = Color(0xFFFFFFFF),
        fg2 = Color(0xFFC7C7C7),
        muted = Color(0xFF8A8A8A),
        tolaGold = Color(0xFFE8C05A),
        tolaGoldInk = Color(0xFFE8C05A),
        tolaGoldBorder = Color(0xFFB58E2A),
        tolaGoldShadow = Color(0xFF735812),
        goldBg = Color(0xFF272217),         // ~10% 24K Gold over #121212 (opaque for contrast certainty)
        neoPaccha = Color(0xFFE5FE40),
        pacchaInk = Color(0xFF0D0D0D),
        pacchaText = Color(0xFFE5FE40),
        pacchaBorder = Color(0xFF9FB21F),
        pacchaShadow = Color(0xFF7A8916),
        vaultBg = Color(0xFF242815),        // ~10% Neo Paccha over #121212
        popWhite = Color(0xFFFFFFFF),
        popWhiteBorder = Color(0xFFBDBDBD),
        popWhiteShadow = Color(0xFF8F8F8F),
        orangeSunshine = Color(0xFFFF8744),
        freezeBg = Color(0xFF2B1D15),       // ~12% Live Telemetry over #121212
        danger = Color(0xFFFF4D4D),
        dangerInk = Color(0xFF0D0D0D),
        dangerText = Color(0xFFFF7A7A),
        dangerBg = Color(0xFF2D1717),       // ~12% Danger over #121212
        assayBlue = Color(0xFF7CC4FF),
        assayBg = Color(0xFF18222B),        // ~12% Assay Blue over #121212
    )

    val AlabasterVaultColors = TolaVaultColors(
        isDark = false,
        popVoid = Color(0xFFE8E5DC),
        popBlack = Color(0xFFF6F5F0),
        card = Color(0xFFFFFFFF),
        card2 = Color(0xFFF1EFE8),
        card3 = Color(0xFFE7E4DB),
        popBorder = Color(0xFF1A1A1A),
        hairline = Color(0x1A0D0D0D),       // rgba(13, 13, 13, 0.10)
        hairlineStrong = Color(0x330D0D0D), // rgba(13, 13, 13, 0.20)
        topEdgeCatch = Color(0xD9FFFFFF),   // rgba(255, 255, 255, 0.85)
        fg = Color(0xFF0D0D0D),
        fg2 = Color(0xFF2B2B2B),
        muted = Color(0xFF525252),
        tolaGold = Color(0xFFE8C05A),
        tolaGoldInk = Color(0xFF7A5208),
        tolaGoldBorder = Color(0xFF9A7014),
        tolaGoldShadow = Color(0xFF5C4308),
        goldBg = Color(0xFFFFF8E6),
        neoPaccha = Color(0xFFE5FE40),
        pacchaInk = Color(0xFF0D0D0D),
        pacchaText = Color(0xFF2E4A00),
        pacchaBorder = Color(0xFF556B06),
        pacchaShadow = Color(0xFF3E4F04),
        vaultBg = Color(0xFFEEF7D4),
        popWhite = Color(0xFFFFFFFF),
        popWhiteBorder = Color(0xFF262626),
        popWhiteShadow = Color(0xFF141414),
        orangeSunshine = Color(0xFFB43E00),
        freezeBg = Color(0xFFFFF2E8),
        danger = Color(0xFFB91C1C),
        dangerInk = Color(0xFFFFFFFF),
        dangerText = Color(0xFF991B1B),
        dangerBg = Color(0xFFFEF2F2),
        assayBlue = Color(0xFF1D4ED8),
        assayBg = Color(0xFFEFF6FF),
    )

    val DarkVaultColorScheme: ColorScheme = darkColorScheme(
        primary = DarkVaultColors.tolaGold,
        onPrimary = DarkVaultColors.popBlack,
        secondary = DarkVaultColors.neoPaccha,
        onSecondary = DarkVaultColors.pacchaInk,
        tertiary = DarkVaultColors.assayBlue,
        onTertiary = DarkVaultColors.popBlack,
        background = DarkVaultColors.popBlack,
        onBackground = DarkVaultColors.fg,
        surface = DarkVaultColors.card,
        onSurface = DarkVaultColors.fg,
        surfaceVariant = DarkVaultColors.card2,
        onSurfaceVariant = DarkVaultColors.fg2,
        outline = DarkVaultColors.popBorder,
        outlineVariant = DarkVaultColors.hairlineStrong,
        error = DarkVaultColors.dangerText,
        onError = DarkVaultColors.popBlack,
        errorContainer = DarkVaultColors.dangerBg,
        onErrorContainer = DarkVaultColors.dangerText,
    )

    val AlabasterVaultColorScheme: ColorScheme = lightColorScheme(
        primary = AlabasterVaultColors.fg,
        onPrimary = AlabasterVaultColors.card,
        secondary = AlabasterVaultColors.tolaGoldInk,
        onSecondary = AlabasterVaultColors.card,
        tertiary = AlabasterVaultColors.assayBlue,
        onTertiary = AlabasterVaultColors.card,
        background = AlabasterVaultColors.popBlack,
        onBackground = AlabasterVaultColors.fg,
        surface = AlabasterVaultColors.card,
        onSurface = AlabasterVaultColors.fg,
        surfaceVariant = AlabasterVaultColors.card2,
        onSurfaceVariant = AlabasterVaultColors.fg2,
        outline = AlabasterVaultColors.popBorder,
        outlineVariant = AlabasterVaultColors.hairlineStrong,
        error = AlabasterVaultColors.dangerText,
        onError = AlabasterVaultColors.card,
        errorContainer = AlabasterVaultColors.dangerBg,
        onErrorContainer = AlabasterVaultColors.dangerText,
    )

    // Backwards-compatible aliases
    val HallmarkObsidianDark: ColorScheme = DarkVaultColorScheme
    val CounterAlabasterLight: ColorScheme = AlabasterVaultColorScheme

    /**
     * Pure-Kotlin WCAG 2.1 relative luminance for opaque sRGB [Color].
     */
    fun relativeLuminance(color: Color): Double {
        fun linearize(channel: Float): Double {
            val c = channel.toDouble()
            return if (c <= 0.03928) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
        }
        return 0.2126 * linearize(color.red) +
            0.7152 * linearize(color.green) +
            0.0722 * linearize(color.blue)
    }

    /**
     * WCAG 2.1 contrast ratio between [foreground] and [background] (1.0 .. 21.0).
     */
    fun contrastRatio(foreground: Color, background: Color): Double {
        val l1 = relativeLuminance(foreground)
        val l2 = relativeLuminance(background)
        val lighter = max(l1, l2)
        val darker = min(l1, l2)
        return (lighter + 0.05) / (darker + 0.05)
    }
}
