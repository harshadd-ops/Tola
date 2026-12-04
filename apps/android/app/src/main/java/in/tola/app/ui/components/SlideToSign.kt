package `in`.tola.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import `in`.tola.app.ui.theme.TolaTheme
import `in`.tola.app.ui.theme.TolaTokens
import `in`.tola.app.ui.theme.kickerLabelStyle
import kotlin.math.abs
import kotlinx.coroutines.launch

private const val LOCK_THRESHOLD = 0.78f

/**
 * Sharp 0dp NeoPOP horizontal slide-to-confirm track (56dp height).
 *
 * - Rubber-band over-scroll damping outside [0, maxTravel]
 * - Spring snapback when released below 78%
 * - Haptic lock + callback at >= 78%
 * - Accessible single-tap confirmation fallback (WCAG 2.2 AA 2.5.7 Dragging Movements)
 */
@Composable
fun SlideToSign(
    label: String,
    signedLabel: String,
    signed: Boolean,
    onSign: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    isIndic: Boolean = false,
) {
    val colors = TolaTheme.colors
    val haptics = LocalHapticFeedback.current
    val density = LocalDensity.current
    val scope = rememberCoroutineScope()

    val thumbWidthDp = 52.dp
    val trackPaddingDp = 3.dp
    val thumbWidthPx = with(density) { thumbWidthDp.toPx() }
    val trackPaddingPx = with(density) { trackPaddingDp.toPx() }

    var trackWidthPx by remember { mutableFloatStateOf(0f) }
    val maxTravel = (trackWidthPx - thumbWidthPx - trackPaddingPx * 2f).coerceAtLeast(1f)
    val offsetAnim = remember { Animatable(0f) }
    var dragging by remember { mutableStateOf(false) }

    LaunchedEffect(signed, maxTravel) {
        if (signed) {
            offsetAnim.animateTo(
                targetValue = maxTravel,
                animationSpec = spring(
                    dampingRatio = Spring.DampingRatioNoBouncy,
                    stiffness = Spring.StiffnessMedium,
                ),
            )
        } else if (!dragging) {
            offsetAnim.snapTo(0f)
        }
    }

    val currentOffset = offsetAnim.value
    val progress = (currentOffset / maxTravel).coerceIn(0f, 1f)

    val trackBg = if (signed) colors.vaultBg else colors.card2
    val trackBorder = if (signed) colors.pacchaBorder else colors.popBorder

    fun commitSign() {
        if (!enabled || signed) return
        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
        scope.launch {
            offsetAnim.animateTo(
                targetValue = maxTravel,
                animationSpec = spring(
                    dampingRatio = Spring.DampingRatioNoBouncy,
                    stiffness = Spring.StiffnessMediumLow,
                ),
            )
        }
        onSign()
    }

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(TolaTokens.TapKarigar)
            .onSizeChanged { trackWidthPx = it.width.toFloat() }
            .background(trackBg, RectangleShape)
            .border(width = 1.5.dp, color = trackBorder, shape = RectangleShape)
            .semantics {
                contentDescription = if (signed) signedLabel else "$label. Slide or double tap to sign."
            }
            .clickable(
                enabled = enabled && !signed,
                role = Role.Button,
                onClick = { commitSign() },
            ),
        contentAlignment = Alignment.CenterStart,
    ) {
        // Progress sweep fill
        Box(
            modifier = Modifier
                .fillMaxWidth(fraction = if (signed) 1f else progress.coerceIn(0f, 1f))
                .fillMaxHeight()
                .background(colors.vaultBg),
        )

        // Centered label
        Text(
            text = if (signed) signedLabel else if (isIndic) label else label.uppercase(),
            style = kickerLabelStyle(isIndic = isIndic),
            color = if (signed) colors.pacchaText else colors.fg2,
            textAlign = TextAlign.Center,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 64.dp)
                .graphicsLayer {
                    alpha = if (signed) 1f else (1f - progress * 0.85f).coerceAtLeast(0.28f)
                },
        )

        // 0dp NeoPOP extruded draggable thumb
        val shadowPx = with(density) { 3.dp.toPx() }
        Box(
            modifier = Modifier
                .padding(start = trackPaddingDp)
                .graphicsLayer {
                    translationX = currentOffset
                }
                .size(width = thumbWidthDp, height = 46.dp)
                .drawBehind {
                    if (!dragging && !signed) {
                        drawRect(
                            color = colors.pacchaShadow,
                            topLeft = Offset(shadowPx, shadowPx),
                            size = Size(size.width, size.height),
                        )
                    }
                }
                .background(colors.neoPaccha, RectangleShape)
                .border(width = 1.5.dp, color = colors.pacchaBorder, shape = RectangleShape)
                .pointerInput(enabled, signed, maxTravel) {
                    if (!enabled || signed) return@pointerInput
                    var rawPos = 0f
                    detectHorizontalDragGestures(
                        onDragStart = {
                            dragging = true
                            rawPos = offsetAnim.value
                            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        },
                        onHorizontalDrag = { _, dragAmount ->
                            rawPos += dragAmount
                            val damped = when {
                                rawPos < 0f -> rubberBand(rawPos, 42f)
                                rawPos > maxTravel -> maxTravel + rubberBand(rawPos - maxTravel, 42f)
                                else -> rawPos
                            }
                            scope.launch { offsetAnim.snapTo(damped) }
                        },
                        onDragEnd = {
                            dragging = false
                            val ratio = (offsetAnim.value / maxTravel).coerceIn(0f, 1f)
                            if (ratio >= LOCK_THRESHOLD) {
                                commitSign()
                            } else {
                                scope.launch {
                                    offsetAnim.animateTo(
                                        targetValue = 0f,
                                        animationSpec = spring(
                                            dampingRatio = Spring.DampingRatioMediumBouncy,
                                            stiffness = Spring.StiffnessMedium,
                                        ),
                                    )
                                }
                            }
                        },
                        onDragCancel = {
                            dragging = false
                            scope.launch {
                                offsetAnim.animateTo(
                                    targetValue = 0f,
                                    animationSpec = spring(
                                        dampingRatio = Spring.DampingRatioMediumBouncy,
                                        stiffness = Spring.StiffnessMedium,
                                    ),
                                )
                            }
                        },
                    )
                },
            contentAlignment = Alignment.Center,
        ) {
            ThumbGlyph(signed = signed, tint = colors.pacchaInk)
        }
    }
}

private fun rubberBand(delta: Float, dimension: Float): Float {
    val c = 0.35f
    val absD = abs(delta)
    val res = (absD * dimension * c) / (dimension + c * absD)
    return if (delta < 0f) -res else res
}

@Composable
private fun ThumbGlyph(signed: Boolean, tint: Color) {
    Canvas(modifier = Modifier.size(20.dp)) {
        val w = size.width
        val h = size.height
        val stroke = Stroke(
            width = 2.4.dp.toPx(),
            cap = StrokeCap.Square,
            join = StrokeJoin.Miter,
        )
        if (signed) {
            val path = Path().apply {
                moveTo(w * 0.18f, h * 0.54f)
                lineTo(w * 0.42f, h * 0.78f)
                lineTo(w * 0.84f, h * 0.24f)
            }
            drawPath(path, color = tint, style = stroke)
        } else {
            val path1 = Path().apply {
                moveTo(w * 0.22f, h * 0.24f)
                lineTo(w * 0.52f, h * 0.50f)
                lineTo(w * 0.22f, h * 0.76f)
            }
            val path2 = Path().apply {
                moveTo(w * 0.54f, h * 0.24f)
                lineTo(w * 0.84f, h * 0.50f)
                lineTo(w * 0.54f, h * 0.76f)
            }
            drawPath(path1, color = tint, style = stroke)
            drawPath(path2, color = tint, style = stroke)
        }
    }
}
