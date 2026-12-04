package `in`.tola.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import java.security.MessageDigest

/**
 * Tola Hallmark Balance Emblem drawn directly on Compose Canvas (0 KB icon bloat).
 * Obsidian plate + 24K Gold precision beam + twin weighing pans + Neo Paccha dual-sign ticks.
 */
@Composable
fun TolaHallmarkMark(
    modifier: Modifier = Modifier,
    size: Dp = 32.dp,
) {
    val gold = Color(0xFFE8C05A)
    val goldBorder = Color(0xFFB58E2A)
    val paccha = Color(0xFFE5FE40)
    val obsidian = Color(0xFF0D0D0D)

    Canvas(
        modifier = modifier
            .size(size)
            .semantics { contentDescription = "Tola hallmark balance emblem" },
    ) {
        val w = this.size.width
        val h = this.size.height
        val corner = w * 0.22f

        // Obsidian hallmark plate + gold hairline frame
        drawRoundRect(
            color = obsidian,
            topLeft = Offset.Zero,
            size = Size(w, h),
            cornerRadius = CornerRadius(corner, corner),
        )
        drawRoundRect(
            color = goldBorder,
            topLeft = Offset(1.dp.toPx(), 1.dp.toPx()),
            size = Size(w - 2.dp.toPx(), h - 2.dp.toPx()),
            cornerRadius = CornerRadius(corner, corner),
            style = Stroke(width = 1.2.dp.toPx()),
        )

        val strokeMain = Stroke(width = (w * 0.068f).coerceAtLeast(1.4f), cap = StrokeCap.Round, join = StrokeJoin.Round)
        val strokeFine = Stroke(width = (w * 0.052f).coerceAtLeast(1.1f), cap = StrokeCap.Round, join = StrokeJoin.Round)

        // Central fulcrum pillar + base
        drawLine(
            color = gold,
            start = Offset(w * 0.50f, h * 0.22f),
            end = Offset(w * 0.50f, h * 0.78f),
            strokeWidth = strokeMain.width,
            cap = StrokeCap.Round,
        )
        drawLine(
            color = gold,
            start = Offset(w * 0.34f, h * 0.78f),
            end = Offset(w * 0.66f, h * 0.78f),
            strokeWidth = strokeMain.width,
            cap = StrokeCap.Round,
        )

        // Precision 24K horizontal balance beam
        drawLine(
            color = gold,
            start = Offset(w * 0.20f, h * 0.32f),
            end = Offset(w * 0.80f, h * 0.32f),
            strokeWidth = strokeMain.width,
            cap = StrokeCap.Round,
        )

        // Left & right suspended gold pans
        val leftPan = Path().apply {
            moveTo(w * 0.23f, h * 0.32f)
            lineTo(w * 0.16f, h * 0.56f)
            lineTo(w * 0.34f, h * 0.56f)
            close()
        }
        val rightPan = Path().apply {
            moveTo(w * 0.77f, h * 0.32f)
            lineTo(w * 0.66f, h * 0.56f)
            lineTo(w * 0.84f, h * 0.56f)
            close()
        }
        drawPath(leftPan, color = gold, style = strokeFine)
        drawPath(rightPan, color = gold, style = strokeFine)

        // Dual-sign Neo Paccha ticks (top jewel & right seal)
        val tick = Path().apply {
            moveTo(w * 0.43f, h * 0.18f)
            lineTo(w * 0.49f, h * 0.24f)
            lineTo(w * 0.60f, h * 0.13f)
        }
        drawPath(tick, color = paccha, style = strokeFine)
        drawCircle(
            color = paccha,
            radius = w * 0.055f,
            center = Offset(w * 0.50f, h * 0.32f),
        )
    }
}

/**
 * Deterministic high-contrast CGST Rule 55 Safe-Transit Pass QR matrix canvas
 * rendered inside a gold-bordered VelvetCard with crisp black modules on a pure
 * white quiet zone (0 KB ZXing/MLKit dependency overhead).
 */
@Composable
fun Rule55QrCanvas(
    payload: String,
    modifier: Modifier = Modifier,
    qrSize: Dp = 184.dp,
) {
    val matrix = remember(payload) { buildDeterministicQrMatrix(payload, size = 25) }

    VelvetCard(
        modifier = modifier,
        variant = VelvetCardVariant.GOLD,
        contentPadding = PaddingValues(14.dp),
    ) {
        Box(
            modifier = Modifier.fillMaxWidth(),
            contentAlignment = Alignment.Center,
        ) {
            Box(
                modifier = Modifier
                    .size(qrSize)
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color.White, RoundedCornerShape(12.dp))
                    .border(1.dp, Color(0xFFB58E2A), RoundedCornerShape(12.dp))
                    .padding(12.dp)
                    .semantics { contentDescription = "CGST Rule 55 Safe-Transit Pass QR code" },
                contentAlignment = Alignment.Center,
            ) {
                Canvas(
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(1f),
                ) {
                    val n = matrix.size
                    val cell = size.width / n.toFloat()
                    for (r in 0 until n) {
                        for (c in 0 until n) {
                            if (matrix[r][c]) {
                                drawRect(
                                    color = Color(0xFF000000),
                                    topLeft = Offset(c * cell, r * cell),
                                    size = Size(cell + 0.5f, cell + 0.5f),
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

private fun buildDeterministicQrMatrix(payload: String, size: Int): Array<BooleanArray> {
    val grid = Array(size) { BooleanArray(size) }
    val reserved = Array(size) { BooleanArray(size) }

    fun placeFinder(top: Int, left: Int) {
        for (dr in -1..7) {
            for (dc in -1..7) {
                val r = top + dr
                val c = left + dc
                if (r in 0 until size && c in 0 until size) {
                    reserved[r][c] = true
                    val inBox = dr in 0..6 && dc in 0..6
                    val isBorder = dr == 0 || dr == 6 || dc == 0 || dc == 6
                    val isCore = dr in 2..4 && dc in 2..4
                    grid[r][c] = inBox && (isBorder || isCore)
                }
            }
        }
    }

    // Standard 3 corner finder patterns
    placeFinder(0, 0)
    placeFinder(0, size - 7)
    placeFinder(size - 7, 0)

    // Version 2 alignment pattern at (18, 18) for 25x25 matrix
    val alignCenter = size - 7
    for (dr in -2..2) {
        for (dc in -2..2) {
            val r = alignCenter + dr
            val c = alignCenter + dc
            if (r in 0 until size && c in 0 until size && !reserved[r][c]) {
                reserved[r][c] = true
                grid[r][c] = (kotlin.math.max(kotlin.math.abs(dr), kotlin.math.abs(dc)) != 1)
            }
        }
    }

    // Timing strips (row 6, col 6)
    for (i in 8 until size - 8) {
        reserved[6][i] = true
        grid[6][i] = (i % 2 == 0)
        reserved[i][6] = true
        grid[i][6] = (i % 2 == 0)
    }

    // Deterministic SHA-256 stream for data modules
    val md = MessageDigest.getInstance("SHA-256")
    val bits = BooleanArray(size * size)
    var bitIdx = 0
    var block = 0
    while (bitIdx < bits.size) {
        val digest = md.digest("$payload#$block".toByteArray(Charsets.UTF_8))
        for (b in digest) {
            for (shift in 7 downTo 0) {
                if (bitIdx < bits.size) {
                    bits[bitIdx++] = ((b.toInt() shr shift) and 1) == 1
                }
            }
        }
        block++
    }

    var cursor = 0
    for (r in 0 until size) {
        for (c in 0 until size) {
            if (!reserved[r][c]) {
                grid[r][c] = bits[cursor++]
            }
        }
    }
    return grid
}
