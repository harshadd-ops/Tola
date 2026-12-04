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
 * 24dp high-contrast semantic badge pill.
 * Live pulse indicator animates ONLY when `pulse == true` (real hardware telemetry).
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

    val (bg, fg, border) = when (tone) {
        StatusPillTone.SEALED -> Triple(colors.vaultBg, colors.pacchaText, colors.pacchaBorder.copy(alpha = 0.55f))
        StatusPillTone.GOLD -> Triple(colors.goldBg, colors.tolaGoldInk, colors.tolaGoldBorder.copy(alpha = 0.55f))
        StatusPillTone.LIVE -> Triple(colors.freezeBg, colors.orangeSunshine, colors.orangeSunshine.copy(alpha = 0.50f))
        StatusPillTone.DANGER -> Triple(colors.dangerBg, colors.dangerText, colors.danger.copy(alpha = 0.50f))
        StatusPillTone.ASSAY -> Triple(colors.assayBg, colors.assayBlue, colors.assayBlue.copy(alpha = 0.50f))
        StatusPillTone.NEUTRAL -> Triple(colors.card3, colors.fg2, colors.hairlineStrong)
    }

    Row(
        modifier = modifier
            .heightIn(min = 24.dp)
            .clip(CircleShape)
            .background(bg, CircleShape)
            .border(width = 1.dp, color = border, shape = CircleShape)
            .padding(horizontal = 10.dp, vertical = 4.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (pulse) {
            TelemetryPulseDot(color = fg)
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
