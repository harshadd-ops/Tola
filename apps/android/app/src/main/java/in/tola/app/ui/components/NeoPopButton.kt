package `in`.tola.app.ui.components

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import `in`.tola.app.ui.theme.TolaTheme
import `in`.tola.app.ui.theme.TolaTokens

enum class NeoPopVariant {
    GOLD,
    PACCHA,
    WHITE,
    GHOST,
    DANGER,
}

/**
 * Crisp 0dp NeoPOP 3D extruded action block.
 * Actions are sharp (`0.dp`), containers are soft (`24.dp` Velvet).
 *
 * Draws a solid hard 4dp bottom-right extruded shadow via `drawBehind` and depresses
 * physically into the shadow on press using a snappy spring + tactile haptic pulse.
 */
@Composable
fun NeoPopButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: NeoPopVariant = NeoPopVariant.GOLD,
    enabled: Boolean = true,
    minHeight: Dp = TolaTokens.TapKarigar,
    shadowDepth: Dp = TolaTokens.NeoPopShadowDepth,
    contentPadding: PaddingValues = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
    leading: (@Composable () -> Unit)? = null,
) {
    val colors = TolaTheme.colors
    val haptics = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()

    val pressFraction by animateFloatAsState(
        targetValue = if (pressed && enabled) 1f else 0f,
        animationSpec = spring(
            dampingRatio = Spring.DampingRatioMediumBouncy,
            stiffness = Spring.StiffnessHigh,
        ),
        label = "neopop-press",
    )

    val (bg, fg, borderColor, shadowColor) = when (variant) {
        NeoPopVariant.GOLD -> QuadColor(
            bg = colors.tolaGold,
            fg = Color(0xFF0D0D0D),
            border = colors.tolaGoldBorder,
            shadow = colors.tolaGoldShadow,
        )
        NeoPopVariant.PACCHA -> QuadColor(
            bg = colors.neoPaccha,
            fg = colors.pacchaInk,
            border = colors.pacchaBorder,
            shadow = colors.pacchaShadow,
        )
        NeoPopVariant.WHITE -> QuadColor(
            bg = colors.popWhite,
            fg = Color(0xFF0D0D0D),
            border = colors.popWhiteBorder,
            shadow = colors.popWhiteShadow,
        )
        NeoPopVariant.GHOST -> QuadColor(
            bg = colors.card2,
            fg = colors.fg,
            border = colors.popBorder,
            shadow = colors.popBorder,
        )
        NeoPopVariant.DANGER -> QuadColor(
            bg = colors.danger,
            fg = colors.dangerInk,
            border = if (colors.isDark) Color(0xFFB91C1C) else Color(0xFF7F1D1D),
            shadow = Color(0xFF7F1D1D),
        )
    }

    val effectiveAlpha = if (enabled) 1f else 0.45f

    Box(
        modifier = modifier
            .padding(end = shadowDepth, bottom = shadowDepth)
            .drawBehind {
                val depthPx = shadowDepth.toPx()
                drawRect(
                    color = shadowColor.copy(alpha = effectiveAlpha),
                    topLeft = Offset(depthPx, depthPx),
                    size = Size(size.width, size.height),
                )
            },
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .defaultMinSize(minHeight = minHeight)
                .graphicsLayer {
                    val depthPx = shadowDepth.toPx()
                    translationX = depthPx * pressFraction
                    translationY = depthPx * pressFraction
                    alpha = effectiveAlpha
                }
                .background(bg, RectangleShape)
                .border(width = 1.5.dp, color = borderColor, shape = RectangleShape)
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = enabled,
                    role = Role.Button,
                    onClick = {
                        haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        onClick()
                    },
                )
                .padding(contentPadding),
            contentAlignment = Alignment.Center,
        ) {
            CompositionLocalProvider(LocalContentColor provides fg) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (leading != null) {
                        leading()
                    }
                    Text(
                        text = text,
                        color = fg,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
    }
}

private data class QuadColor(
    val bg: Color,
    val fg: Color,
    val border: Color,
    val shadow: Color,
)
