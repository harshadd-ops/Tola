package `in`.tola.app.ui.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import `in`.tola.app.ui.theme.TolaTheme
import `in`.tola.app.ui.theme.kickerLabelStyle

enum class StatusPillTone {
    SEALED,
    GOLD,
    LIVE,
    DANGER,
    ASSAY,
    NEUTRAL,
}

/**
 * Minimalist CRED-style status tag: neutral surface, 1dp neutral hairline,
 * zero colored box backgrounds on text; semantic state carried by a crisp 5dp dot.
 */
@Composable
fun StatusPill(
    text: String,
    modifier: Modifier = Modifier,
    tone: StatusPillTone = StatusPillTone.NEUTRAL,
    pulse: Boolean = false,
    isIndic: Boolean = false,
) {
    val colors = TolaTheme.colors

    val dotColor = when (tone) {
        StatusPillTone.SEALED -> colors.pacchaText
        StatusPillTone.GOLD -> colors.tolaGoldInk
        StatusPillTone.LIVE -> colors.orangeSunshine
        StatusPillTone.DANGER -> colors.dangerText
        StatusPillTone.ASSAY -> colors.fg2
        StatusPillTone.NEUTRAL -> colors.muted
    }

    val fg = when (tone) {
        StatusPillTone.GOLD -> colors.tolaGoldInk
        StatusPillTone.DANGER -> colors.dangerText
        else -> colors.fg
    }

    val shape = RoundedCornerShape(6.dp)

    Row(
        modifier = modifier
            .heightIn(min = 24.dp)
            .clip(shape)
            .background(colors.card2, shape)
            .border(width = 1.dp, color = colors.hairlineStrong, shape = shape)
            .padding(horizontal = 9.dp, vertical = 4.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (pulse) {
            TelemetryPulseDot(color = dotColor)
        } else if (tone != StatusPillTone.NEUTRAL) {
            Box(
                modifier = Modifier
                    .size(5.dp)
                    .clip(CircleShape)
                    .background(dotColor, CircleShape),
            )
        }
        Text(
            text = if (isIndic) text else text.uppercase(),
            style = kickerLabelStyle(isIndic = isIndic),
            color = fg,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun TelemetryPulseDot(color: Color) {
    val infinite = rememberInfiniteTransition(label = "telemetry-pulse")
    val alpha by infinite.animateFloat(
        initialValue = 1f,
        targetValue = 0.30f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 900),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "pulse-alpha",
    )
    val scale by infinite.animateFloat(
        initialValue = 1.0f,
        targetValue = 0.72f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 900),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "pulse-scale",
    )
    Box(
        modifier = Modifier
            .size(6.dp)
            .graphicsLayer {
                this.alpha = alpha
                scaleX = scale
                scaleY = scale
            }
            .clip(CircleShape)
            .background(color, CircleShape),
    )
}
