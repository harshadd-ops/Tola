package `in`.tola.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import `in`.tola.app.core.crypto.KarkhanaPinSwitcher
import `in`.tola.app.core.crypto.KarkhanaWorkerSlot
import `in`.tola.app.ui.theme.TabularNumStyle
import `in`.tola.app.ui.theme.TolaTheme
import `in`.tola.app.ui.theme.TolaTokens
import `in`.tola.app.ui.theme.kickerLabelStyle
import kotlinx.coroutines.launch

/**
 * Grease-proof 3x4 Karkhana shared-phone PIN pad wired to [KarkhanaPinSwitcher].
 *
 * - 64dp x 64dp sharp 0dp NeoPOP keys with 8dp gutters (knuckle/cloth-wiped thumb operable)
 * - 4-slot PIN state bar
 * - Worker profile selector (`Ostagar Rahim` / `Rafiq Sheikh`)
 * - Horizontal shake animation + error haptic on invalid PIN
 */
@Composable
fun KarkhanaPinPad(
    switcher: KarkhanaPinSwitcher,
    onUnlocked: (KarkhanaWorkerSlot) -> Unit,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = TolaTheme.colors
    val haptics = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()

    val workers = remember(switcher) { switcher.listWorkers() }
    var selectedPersonId by remember {
        mutableStateOf(switcher.activePersonId ?: workers.firstOrNull()?.personId.orEmpty())
    }
    var enteredPin by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var unlockedBanner by remember { mutableStateOf(false) }

    val shakeOffset = remember { Animatable(0f) }

    fun triggerErrorShake() {
        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
        scope.launch {
            val hops = listOf(-18f, 18f, -14f, 14f, -8f, 8f, 0f)
            for (target in hops) {
                shakeOffset.animateTo(target, animationSpec = tween(durationMillis = 38))
            }
        }
    }

    fun submitDigit(digit: String) {
        if (enteredPin.length >= 4) return
        errorMsg = null
        unlockedBanner = false
        val next = enteredPin + digit
        enteredPin = next
        if (next.length == 4) {
            val ok = switcher.unlockWorker(selectedPersonId, next)
            if (ok) {
                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                unlockedBanner = true
                val slot = workers.firstOrNull { it.personId == selectedPersonId }
                if (slot != null) {
                    onUnlocked(slot)
                }
            } else {
                errorMsg = "Wrong 4-digit PIN · Try again"
                enteredPin = ""
                triggerErrorShake()
            }
        }
    }

    VelvetCard(
        modifier = modifier,
        variant = if (errorMsg != null) VelvetCardVariant.DANGER else VelvetCardVariant.GOLD,
        contentPadding = PaddingValues(20.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "KARKHANA PIN SWITCHER",
                    style = kickerLabelStyle(isIndic = false),
                    color = colors.tolaGoldInk,
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = "64dp Grease-Proof Bench Keys",
                    color = colors.fg2,
                    fontSize = 13.sp,
                )
            }
            StatusPill(
                text = if (unlockedBanner) "UNLOCKED" else "STRONGBOX",
                tone = if (unlockedBanner) StatusPillTone.SEALED else StatusPillTone.GOLD,
            )
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Worker profile selector row
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            workers.forEach { worker ->
                val isSelected = worker.personId == selectedPersonId
                val pillBg = if (isSelected) colors.goldBg else colors.card2
                val pillBorder = if (isSelected) colors.tolaGoldBorder else colors.hairlineStrong
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .background(pillBg, RectangleShape)
                        .border(1.5.dp, pillBorder, RectangleShape)
                        .clickable(role = Role.RadioButton) {
                            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            selectedPersonId = worker.personId
                            enteredPin = ""
                            errorMsg = null
                            unlockedBanner = false
                        }
                        .padding(horizontal = 10.dp, vertical = 10.dp),
                ) {
                    Text(
                        text = worker.displayName,
                        color = if (isSelected) colors.tolaGoldInk else colors.fg,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = "${worker.nativeName} · ${worker.role.uppercase()}",
                        color = colors.muted,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        // 4-dot sharp PIN state bar with shake animation
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .graphicsLayer { translationX = shakeOffset.value },
            horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            repeat(4) { idx ->
                val filled = idx < enteredPin.length
                val slotBg = when {
                    unlockedBanner -> colors.neoPaccha
                    errorMsg != null -> colors.dangerBg
                    filled -> colors.tolaGold
                    else -> colors.card2
                }
                val slotBorder = when {
                    unlockedBanner -> colors.pacchaBorder
                    errorMsg != null -> colors.danger
                    filled -> colors.tolaGoldBorder
                    else -> colors.popBorder
                }
                Box(
                    modifier = Modifier
                        .size(width = 44.dp, height = 14.dp)
                        .background(slotBg, RectangleShape)
                        .border(1.5.dp, slotBorder, RectangleShape),
                )
            }
        }

        Spacer(modifier = Modifier.height(10.dp))

        Text(
            text = errorMsg ?: "Demo PINs: Rafiq 7390 · Ostagar Rahim 4821",
            color = if (errorMsg != null) colors.dangerText else colors.muted,
            fontSize = 12.sp,
            fontWeight = if (errorMsg != null) FontWeight.Bold else FontWeight.Medium,
            modifier = Modifier.align(Alignment.CenterHorizontally),
        )

        Spacer(modifier = Modifier.height(14.dp))

        // 3x4 keypad with exact 64dp x 64dp NeoPOP keys and 8dp gutters
        val rows = listOf(
            listOf("1", "2", "3"),
            listOf("4", "5", "6"),
            listOf("7", "8", "9"),
            listOf("CLR", "0", "⌫"),
        )
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(TolaTokens.KarkhanaPinGutter),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            rows.forEach { row ->
                Row(
                    horizontalArrangement = Arrangement.spacedBy(TolaTokens.KarkhanaPinGutter),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    row.forEach { key ->
                        PinKey(
                            label = key,
                            isAction = key == "CLR" || key == "⌫",
                            onClick = {
                                when (key) {
                                    "CLR" -> {
                                        enteredPin = ""
                                        errorMsg = null
                                    }
                                    "⌫" -> {
                                        if (enteredPin.isNotEmpty()) {
                                            enteredPin = enteredPin.dropLast(1)
                                            errorMsg = null
                                        }
                                    }
                                    else -> submitDigit(key)
                                }
                            },
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        NeoPopButton(
            text = "Close PIN Switcher",
            onClick = onDismiss,
            variant = NeoPopVariant.GHOST,
            minHeight = TolaTokens.MinTouchTarget,
        )
    }
}

@Composable
private fun PinKey(
    label: String,
    isAction: Boolean,
    onClick: () -> Unit,
) {
    val colors = TolaTheme.colors
    val haptics = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()

    val pressOffset = androidx.compose.animation.core.animateFloatAsState(
        targetValue = if (pressed) 1f else 0f,
        animationSpec = spring(
            dampingRatio = Spring.DampingRatioMediumBouncy,
            stiffness = Spring.StiffnessHigh,
        ),
        label = "pin-key-press",
    )

    val depthDp = 3.dp
    val bg = if (isAction) colors.card3 else colors.card2
    val fg = if (isAction) colors.tolaGoldInk else colors.fg
    val border = if (isAction) colors.tolaGoldBorder else colors.popBorder
    val shadow = if (isAction) colors.tolaGoldShadow else Color(0xFF000000)

    Box(
        modifier = Modifier
            .size(TolaTokens.KarkhanaPinKeySize)
            .padding(end = depthDp, bottom = depthDp)
            .drawBehind {
                val d = depthDp.toPx()
                drawRect(
                    color = shadow,
                    topLeft = Offset(d, d),
                    size = Size(size.width, size.height),
                )
            },
    ) {
        Box(
            modifier = Modifier
                .size(TolaTokens.KarkhanaPinKeySize - depthDp)
                .graphicsLayer {
                    val d = depthDp.toPx()
                    translationX = d * pressOffset.value
                    translationY = d * pressOffset.value
                }
                .background(bg, RectangleShape)
                .border(1.5.dp, border, RectangleShape)
                .semantics {
                    contentDescription = when (label) {
                        "CLR" -> "Clear PIN"
                        "⌫" -> "Delete last digit"
                        else -> "Digit $label"
                    }
                }
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    role = Role.Button,
                    onClick = {
                        haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        onClick()
                    },
                ),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = label,
                style = if (isAction) kickerLabelStyle(isIndic = false) else TabularNumStyle.copy(fontSize = 22.sp),
                color = fg,
            )
        }
    }
}
