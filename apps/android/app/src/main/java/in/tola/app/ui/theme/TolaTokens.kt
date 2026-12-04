package `in`.tola.app.ui.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

/**
 * Tola Material 3 Color Schemes ("Counter Alabaster" & "Hallmark Obsidian")
 * synchronized 1-to-1 with `apps/web/src/styles/tokens.css`.
 */
object TolaTokens {
    val MinTouchTarget = 48.dp
    val KarigarPrimaryButtonHeight = 64.dp
    val KarkhanaPinKeySize = 64.dp
    val KarkhanaPinGutter = 8.dp

    val CounterAlabasterLight: ColorScheme = lightColorScheme(
        primary = Color(0xFF141414),
        onPrimary = Color(0xFFFFFFFF),
        secondary = Color(0xFF7A5208),
        onSecondary = Color(0xFFFFFFFF),
        tertiary = Color(0xFF4658C8),
        background = Color(0xFFFCFCFC),
        onBackground = Color(0xFF141414),
        surface = Color(0xFFFFFFFF),
        onSurface = Color(0xFF141414),
        surfaceVariant = Color(0xFFF5F5F4),
        onSurfaceVariant = Color(0xFF4D4D4D),
        outline = Color(0xFFD6D4CE),
        error = Color(0xFF991B1B),
    )

    val HallmarkObsidianDark: ColorScheme = darkColorScheme(
        primary = Color(0xFFF5C66B),
        onPrimary = Color(0xFF141002),
        secondary = Color(0xFF93A7F5),
        onSecondary = Color(0xFF0B0C0F),
        tertiary = Color(0xFF86EFAC),
        background = Color(0xFF0B0C0F),
        onBackground = Color(0xFFF5F5F7),
        surface = Color(0xFF13151B),
        onSurface = Color(0xFFF5F5F7),
        surfaceVariant = Color(0xFF1A1D25),
        onSurfaceVariant = Color(0xFFA4A7B0),
        outline = Color(0x24FFFFFF),
        error = Color(0xFFFCA5A5),
    )
}
