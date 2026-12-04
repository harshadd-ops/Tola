package `in`.tola.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.staticCompositionLocalOf

val LocalTolaVaultColors = staticCompositionLocalOf { TolaTokens.DarkVaultColors }

object TolaTheme {
    val colors: TolaVaultColors
        @Composable
        @ReadOnlyComposable
        get() = LocalTolaVaultColors.current
}

/**
 * Tola CRED-NeoPOP Dark Vault + Alabaster Vault root theme.
 * Defaults to Dark Vault (`darkVault = true`).
 */
@Composable
fun TolaTheme(
    darkVault: Boolean = true,
    content: @Composable () -> Unit,
) {
    val vaultColors = if (darkVault) TolaTokens.DarkVaultColors else TolaTokens.AlabasterVaultColors
    val colorScheme = if (darkVault) TolaTokens.DarkVaultColorScheme else TolaTokens.AlabasterVaultColorScheme

    CompositionLocalProvider(LocalTolaVaultColors provides vaultColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = TolaTypography,
            content = content,
        )
    }
}
