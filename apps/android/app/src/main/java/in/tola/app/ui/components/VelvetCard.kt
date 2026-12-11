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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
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
 * Clean 12dp CRED-style architectural container with neutral 1dp hairlines
 * and subtle top-edge specular light catch (zero colored box borders).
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

    val containerBrush = when {
        colors.isDark && variant == VelvetCardVariant.GOLD -> Brush.linearGradient(
            listOf(Color(0xFF171511), Color(0xFF0B0B0E), Color(0xFF060608)),
        )
        colors.isDark && variant == VelvetCardVariant.RAISED -> Brush.linearGradient(
            listOf(colors.card2, colors.card),
        )
        variant == VelvetCardVariant.RAISED -> Brush.linearGradient(listOf(colors.card2, colors.card2))
        else -> Brush.linearGradient(listOf(colors.card, colors.card))
    }

    val borderColor = when (variant) {
        VelvetCardVariant.DEFAULT -> colors.hairline
        else -> colors.hairlineStrong
    }

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(containerBrush, shape)
            .border(width = 1.dp, color = borderColor, shape = shape)
            .drawWithContent {
                drawContent()
                val inset = 12.dp.toPx().coerceAtMost(size.width * 0.2f)
                drawLine(
                    color = colors.topEdgeCatch,
                    start = Offset(inset, 1.dp.toPx()),
                    end = Offset(size.width - inset, 1.dp.toPx()),
                    strokeWidth = 1.dp.toPx(),
                )
            }
            .padding(contentPadding),
        content = content,
    )
}
