package `in`.tola.app.ui.theme

/**
 * Tola Design System Tokens for Native Kotlin + Jetpack Compose (`apps/android`).
 *Synchronized 1-to-1 with `apps/web/src/styles/tokens.css` ("Counter Alabaster" & "Hallmark Obsidian").
 */
object TolaTokens {
    // Counter Alabaster (Light World)
    const val LightCanvasArgb: Long = 0xFFFCFCFC
    const val LightSurfaceArgb: Long = 0xFFFFFFFF
    const val LightInkArgb: Long = 0xFF141414
    const val LightInkMutedArgb: Long = 0xFF4D4D4D
    const val LightHairlineArgb: Long = 0xFFE6E4DF
    const val LightGoldInkArgb: Long = 0xFF7A5208    // 6.91:1 WCAG AA+
    const val LightIndigoArgb: Long = 0xFF4658C8     // 6.10:1 WCAG AA

    // Hallmark Obsidian (19-Lux Workshop Dark World)
    const val DarkCanvasArgb: Long = 0xFF0B0C0F
    const val DarkSurfaceArgb: Long = 0xFF13151B
    const val DarkInkArgb: Long = 0xFFF5F5F7
    const val DarkInkMutedArgb: Long = 0xFFA4A7B0
    const val DarkHairlineArgb: Long = 0x14FFFFFF
    const val DarkGold24kArgb: Long = 0xFFF5C66B
    const val DarkIndigoArgb: Long = 0xFF93A7F5

    // Grease-proof Red Rouge (*lal masala*) touch dimensions in dp
    const val MinTouchTargetDp: Int = 48
    const val KarigarPrimaryTargetDp: Int = 56
    const val KarkhanaPinKeySizeDp: Int = 64
    const val KarkhanaPinGutterDp: Int = 8
}
