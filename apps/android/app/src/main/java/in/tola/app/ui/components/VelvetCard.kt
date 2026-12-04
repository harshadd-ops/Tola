package `in`.tola.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.dp
import `in`.tola.app.ui.theme.TolaTheme
import `in`.tola.app.ui.theme.TolaTokens

enum class VelvetCardVariant {
    DEFAULT,
    RAISED,
    GOLD,
    SEALED,
    DANGER,
}

/**
 * Soft 24dp Velvet container surface paired against sharp 0dp NeoPOP action blocks.
 * Features a 1dp hairline perimeter + subtle 1dp top-edge specular light catch.
 */
@Composable
fun VelvetCard(
    modifier: Modifier = Modifier,
    variant: VelvetCardVariant = VelvetCardVariant.DEFAULT,
    contentPadding: PaddingValues = PaddingValues(18.dp),
    content: @Composable ColumnScope.() -> Unit,
) {
    val colors = TolaTheme.colors
    val shape = RoundedCornerShape(TolaTokens.VelvetRadius)

    val containerBg = when (variant) {
        VelvetCardVariant.DEFAULT -> colors.card
        VelvetCardVariant.RAISED -> colors.card2
        VelvetCardVariant.GOLD -> colors.card
        VelvetCardVariant.SEALED -> colors.card
        VelvetCardVariant.DANGER -> colors.card
    }

    val borderColor = when (variant) {
        VelvetCardVariant.DEFAULT -> colors.hairline
        VelvetCardVariant.RAISED -> colors.hairlineStrong
        VelvetCardVariant.GOLD -> colors.tolaGoldBorder.copy(alpha = if (colors.isDark) 0.55f else 0.65f)
        VelvetCardVariant.SEALED -> colors.pacchaBorder.copy(alpha = if (colors.isDark) 0.65f else 0.70f)
        VelvetCardVariant.DANGER -> colors.danger.copy(alpha = if (colors.isDark) 0.55f else 0.55f)
    }

    val specularColor = when (variant) {
        VelvetCardVariant.GOLD -> colors.tolaGold.copy(alpha = if (colors.isDark) 0.22f else 0.35f)
        VelvetCardVariant.SEALED -> colors.neoPaccha.copy(alpha = if (colors.isDark) 0.24f else 0.30f)
        VelvetCardVariant.DANGER -> colors.danger.copy(alpha = 0.22f)
        else -> colors.topEdgeCatch
    }

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(containerBg, shape)
            .border(width = 1.dp, color = borderColor, shape = shape)
            .drawWithContent {
                drawContent()
                // Crisp 1dp top-edge specular catch inset inside rounded corners
                val inset = 22.dp.toPx().coerceAtMost(size.width * 0.2f)
                drawLine(
                    color = specularColor,
                    start = Offset(inset, 1.dp.toPx()),
                    end = Offset(size.width - inset, 1.dp.toPx()),
                    strokeWidth = 1.dp.toPx(),
                )
            }
            .padding(contentPadding),
        content = content,
    )
}
