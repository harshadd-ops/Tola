package `in`.tola.app

import android.graphics.Color as AndroidColor
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.adaptive.currentWindowAdaptiveInfo
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.window.core.layout.WindowWidthSizeClass
import `in`.tola.app.core.ai.OfflineVernacularMunim
import `in`.tola.app.core.ai.ZeroUnsanctionedDigitGuard
import `in`.tola.app.core.crypto.KarkhanaPinSwitcher
import `in`.tola.app.core.hardware.ZplpGuardState
import `in`.tola.app.core.hardware.ZplpZeroPanStateMachine
import `in`.tola.app.core.jni.TolaLedgerNative
import `in`.tola.app.ui.components.KarkhanaPinPad
import `in`.tola.app.ui.components.NeoPopButton
import `in`.tola.app.ui.components.NeoPopVariant
import `in`.tola.app.ui.components.Rule55QrCanvas
import `in`.tola.app.ui.components.SlideToSign
import `in`.tola.app.ui.components.StatusPill
import `in`.tola.app.ui.components.StatusPillTone
import `in`.tola.app.ui.components.TolaHallmarkMark
import `in`.tola.app.ui.components.VelvetCard
import `in`.tola.app.ui.components.VelvetCardVariant
import `in`.tola.app.ui.theme.TabularNumStyle
import `in`.tola.app.ui.theme.TolaTheme
import `in`.tola.app.ui.theme.TolaTokens
import `in`.tola.app.ui.theme.kickerLabelStyle
import kotlinx.coroutines.launch

@Immutable
data class ShopBalanceRow(
    val id: String,
    val shopName: String,
    val cluster: String,
    val openGrossMg: Long,
    val finenessPpt: Int,
)

private data class LangChoice(
    val code: String,
    val label: String,
    val isIndic: Boolean,
)

private val LANG_CHOICES = listOf(
    LangChoice("bn", "বাংলা", true),
    LangChoice("hi", "हिन्दी", true),
    LangChoice("kn", "ಕನ್ನಡ", true),
    LangChoice("en", "EN", false),
)

private val SAMPLE_SHOPS = listOf(
    ShopBalanceRow("shop-shetty", "Shetty Jewellers", "Avenue Rd · BLR", 40_000L, 916),
    ShopBalanceRow("shop-zaveri", "Mehta Bullion House", "Zaveri Bazaar · BOM", 24_000L, 916),
    ShopBalanceRow("shop-bowbazar", "Sen Gold Works", "Bowbazar · CCU", 12_500L, 916),
)

private const val ORDER14_GROSS_MG = 40_000L
private const val ORDER14_FINENESS_PPT = 916
private const val ORDER14_WASTAGE_BPS = 250
private const val ORDER14_RULE55_PAYLOAD =
    "TOLA:R55:CHALLAN=R55-0014-SHETTY|GSTIN=29AABCS1429B1Z5|GROSS_MG=40000|FINENESS_PPT=916|FINE_MG=36640|SIG=ed25519:7a4f9d2c8e11b054c91e"

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
        )
        super.onCreate(savedInstanceState)
        setContent {
            var darkVault by rememberSaveable { mutableStateOf(true) }

            DisposableEffect(darkVault) {
                val barStyle = if (darkVault) {
                    SystemBarStyle.dark(AndroidColor.TRANSPARENT)
                } else {
                    SystemBarStyle.light(AndroidColor.TRANSPARENT, AndroidColor.TRANSPARENT)
                }
                enableEdgeToEdge(
                    statusBarStyle = barStyle,
                    navigationBarStyle = barStyle,
                )
                onDispose {}
            }

            TolaTheme(darkVault = darkVault) {
                TolaAdaptiveRoot(
                    darkVault = darkVault,
                    onToggleTheme = { darkVault = !darkVault },
                )
            }
        }
    }
}

@Composable
fun TolaAdaptiveRoot(
    darkVault: Boolean,
    onToggleTheme: () -> Unit,
) {
    val windowSizeClass = currentWindowAdaptiveInfo().windowSizeClass
    val isExpanded = windowSizeClass.windowWidthSizeClass == WindowWidthSizeClass.EXPANDED
    val colors = TolaTheme.colors
    val haptics = LocalHapticFeedback.current

    var coSignState by rememberSaveable { mutableStateOf("PENDING") } // PENDING | APPROVED | REJECTED
    var showTransitPass by rememberSaveable { mutableStateOf(false) }
    var selectedLang by rememberSaveable { mutableStateOf("bn") }
    var activeTab by rememberSaveable { mutableStateOf("KARIGAR") } // KARIGAR | SCALE (compact phones)
    var showPinSheet by rememberSaveable { mutableStateOf(false) }
    var showMunimVoiceBanner by rememberSaveable { mutableStateOf(false) }

    val pinSwitcher = remember {
        KarkhanaPinSwitcher().apply {
            registerWorker("p-rafiq", "Rafiq Sheikh", "রফিক শেখ", "karigar", "7390")
            registerWorker("p-ostagar", "Ostagar Rahim", "রহিম ওস্তাগার", "ostagar", "4821")
            unlockWorker("p-rafiq", "7390")
        }
    }
    var activeWorkerName by rememberSaveable { mutableStateOf("Rafiq Sheikh") }
    var activeWorkerNative by rememberSaveable { mutableStateOf("রফিক শেখ") }
    var activeWorkerRole by rememberSaveable { mutableStateOf("karigar") }

    // Live ZPLP-1 Zero-Pan scale state machine
    var scaleGuard by remember { mutableStateOf(ZplpZeroPanStateMachine()) }
    var scaleSimClockMs by remember { mutableLongStateOf(1_000L) }
    var scaleState by remember { mutableStateOf(ZplpGuardState.AWAITING_ZERO) }
    var scaleDisplayMg by remember { mutableLongStateOf(0L) }
    var scaleRawFrame by remember { mutableStateOf("ST,GS,+  0.000 g") }
    var scaleTelemetryMsg by remember { mutableStateOf("Place empty pan & tap Tare 0.000 g to arm ZPLP-1") }

    fun handleScaleTare() {
        var st = scaleGuard.state
        repeat(3) {
            scaleSimClockMs += 200L
            st = scaleGuard.ingestAsciiFrame("ST,GS,+  0.000 g\r\n".toByteArray(), scaleSimClockMs)
        }
        scaleState = st
        scaleDisplayMg = 0L
        scaleRawFrame = "ST,GS,+  0.000 g"
        scaleTelemetryMsg = "3 consecutive 0.000 g frames verified · Pan armed (15s TTL)"
    }

    fun handleScalePlaceBar() {
        val frames = listOf("ST,GS,+ 40.000 g\r\n", "ST,GS,+ 40.001 g\r\n", "ST,GS,+ 40.000 g\r\n")
        var st = scaleGuard.state
        for (f in frames) {
            scaleSimClockMs += 200L
            st = scaleGuard.ingestAsciiFrame(f.toByteArray(), scaleSimClockMs)
        }
        scaleState = st
        if (st == ZplpGuardState.AWAITING_ZERO) {
            scaleDisplayMg = 0L
            scaleRawFrame = "ERR,ZPLP1,ZERO_REQ"
            scaleTelemetryMsg = "ZPLP-1 anti-fraud block: Must verify empty 0.000 g pan first!"
        } else {
            scaleDisplayMg = 40_000L
            scaleRawFrame = "ST,GS,+ 40.000 g"
            scaleTelemetryMsg = "3/5 stable frames received (spread <= 1 mg) · Tap Lock Reading"
        }
    }

    fun handleScaleLock() {
        val frames = listOf("ST,GS,+ 40.000 g\r\n", "ST,GS,+ 40.000 g\r\n")
        var st = scaleGuard.state
        for (f in frames) {
            scaleSimClockMs += 200L
            st = scaleGuard.ingestAsciiFrame(f.toByteArray(), scaleSimClockMs)
        }
        scaleState = st
        if (st == ZplpGuardState.LOCKED) {
            val locked = scaleGuard.lockedWeightMg ?: 40_000L
            scaleDisplayMg = locked
            scaleRawFrame = "LOCK,ST,+ %d.%03d g".format(locked / 1000L, locked % 1000L)
            scaleTelemetryMsg = "Median-5 locked (${locked} mg) · Ready for Ed25519 dual-sign"
        } else {
            scaleTelemetryMsg = "Tare 0.000 g and place bar before locking median window"
        }
    }

    fun handleScaleReset() {
        scaleGuard = ZplpZeroPanStateMachine()
        scaleSimClockMs = 1_000L
        scaleState = ZplpGuardState.AWAITING_ZERO
        scaleDisplayMg = 0L
        scaleRawFrame = "ST,GS,+  0.000 g"
        scaleTelemetryMsg = "ZPLP-1 reset · Awaiting 3 empty zero frames"
    }

    Scaffold(
        modifier = Modifier.fillMaxSize(),
        containerColor = colors.popBlack,
        contentColor = colors.fg,
    ) { innerPadding ->
        if (isExpanded) {
            // Canonical 10" Counter Tablet Two-Pane Vault Layout
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .consumeWindowInsets(innerPadding)
                    .padding(innerPadding)
                    .padding(16.dp),
                horizontalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Box(
                    modifier = Modifier
                        .weight(1.1f)
                        .fillMaxHeight(),
                ) {
                    KarigarPane(
                        padding = PaddingValues(0.dp),
                        darkVault = darkVault,
                        onToggleTheme = onToggleTheme,
                        selectedLang = selectedLang,
                        onSelectLang = { selectedLang = it },
                        activeWorkerName = activeWorkerName,
                        activeWorkerNative = activeWorkerNative,
                        activeWorkerRole = activeWorkerRole,
                        coSignState = coSignState,
                        showTransitPass = showTransitPass,
                        showMunimVoiceBanner = showMunimVoiceBanner,
                        onApprove = {
                            haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                            coSignState = "APPROVED"
                        },
                        onReject = {
                            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            coSignState = "REJECTED"
                        },
                        onResetCoSign = { coSignState = "PENDING" },
                        onToggleTransit = { showTransitPass = !showTransitPass },
                        onToggleVoice = { showMunimVoiceBanner = !showMunimVoiceBanner },
                        onOpenPinPad = { showPinSheet = true },
                    )
                }
                Box(
                    modifier = Modifier
                        .weight(0.9f)
                        .fillMaxHeight(),
                ) {
                    CounterScaleTabletPane(
                        coSignState = coSignState,
                        zplpState = scaleState,
                        displayMg = scaleDisplayMg,
                        rawFrame = scaleRawFrame,
                        telemetryMsg = scaleTelemetryMsg,
                        onTare = ::handleScaleTare,
                        onPlaceBar = ::handleScalePlaceBar,
                        onLockReading = ::handleScaleLock,
                        onReset = ::handleScaleReset,
                    )
                }
            }
        } else {
            // Compact Phone Layout with accessible Vault / Scale Console switcher
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .consumeWindowInsets(innerPadding)
                    .padding(innerPadding),
            ) {
                // Compact mode switcher strip
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    VaultModeTab(
                        label = "Karigar Vault",
                        selected = activeTab == "KARIGAR",
                        onClick = { activeTab = "KARIGAR" },
                        modifier = Modifier.weight(1f),
                    )
                    VaultModeTab(
                        label = "Scale ZPLP-1",
                        selected = activeTab == "SCALE",
                        onClick = { activeTab = "SCALE" },
                        modifier = Modifier.weight(1f),
                    )
                }

                if (activeTab == "KARIGAR") {
                    KarigarPane(
                        padding = PaddingValues(bottom = 24.dp),
                        darkVault = darkVault,
                        onToggleTheme = onToggleTheme,
                        selectedLang = selectedLang,
                        onSelectLang = { selectedLang = it },
                        activeWorkerName = activeWorkerName,
                        activeWorkerNative = activeWorkerNative,
                        activeWorkerRole = activeWorkerRole,
                        coSignState = coSignState,
                        showTransitPass = showTransitPass,
                        showMunimVoiceBanner = showMunimVoiceBanner,
                        onApprove = {
                            haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                            coSignState = "APPROVED"
                        },
                        onReject = {
                            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            coSignState = "REJECTED"
                        },
                        onResetCoSign = { coSignState = "PENDING" },
                        onToggleTransit = { showTransitPass = !showTransitPass },
                        onToggleVoice = { showMunimVoiceBanner = !showMunimVoiceBanner },
                        onOpenPinPad = { showPinSheet = true },
                    )
                } else {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(horizontal = 16.dp, vertical = 6.dp),
                    ) {
                        CounterScaleTabletPane(
                            coSignState = coSignState,
                            zplpState = scaleState,
                            displayMg = scaleDisplayMg,
                            rawFrame = scaleRawFrame,
                            telemetryMsg = scaleTelemetryMsg,
                            onTare = ::handleScaleTare,
                            onPlaceBar = ::handleScalePlaceBar,
                            onLockReading = ::handleScaleLock,
                            onReset = ::handleScaleReset,
                        )
                    }
                }
            }
        }
    }

    if (showPinSheet) {
        Dialog(
            onDismissRequest = { showPinSheet = false },
            properties = DialogProperties(usePlatformDefaultWidth = false),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0xB8000000))
                    .clickable(onClick = { showPinSheet = false })
                    .padding(16.dp),
                contentAlignment = Alignment.BottomCenter,
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(enabled = false, onClick = {}),
                ) {
                    KarkhanaPinPad(
                        switcher = pinSwitcher,
                        onUnlocked = { slot ->
                            activeWorkerName = slot.displayName
                            activeWorkerNative = slot.nativeName
                            activeWorkerRole = slot.role
                            showPinSheet = false
                        },
                        onDismiss = { showPinSheet = false },
                    )
                }
            }
        }
    }
}

@Composable
private fun VaultModeTab(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = TolaTheme.colors
    val haptics = LocalHapticFeedback.current
    val bg = if (selected) colors.tolaGold else colors.card2
    val fg = if (selected) Color(0xFF0D0D0D) else colors.fg2
    val border = if (selected) colors.tolaGoldBorder else colors.hairlineStrong

    Box(
        modifier = modifier
            .heightIn(min = 44.dp)
            .background(bg, RectangleShape)
            .border(1.5.dp, border, RectangleShape)
            .clickable(role = Role.Tab) {
                haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            }
            .padding(horizontal = 12.dp, vertical = 10.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = label.uppercase(),
            style = kickerLabelStyle(isIndic = false),
            color = fg,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun KarigarPane(
    padding: PaddingValues,
    darkVault: Boolean,
    onToggleTheme: () -> Unit,
    selectedLang: String,
    onSelectLang: (String) -> Unit,
    activeWorkerName: String,
    activeWorkerNative: String,
    activeWorkerRole: String,
    coSignState: String,
    showTransitPass: Boolean,
    showMunimVoiceBanner: Boolean,
    onApprove: () -> Unit,
    onReject: () -> Unit,
    onResetCoSign: () -> Unit,
    onToggleTransit: () -> Unit,
    onToggleVoice: () -> Unit,
    onOpenPinPad: () -> Unit,
) {
    val colors = TolaTheme.colors
    val listState = rememberLazyListState()
    val scope = rememberCoroutineScope()

    val order14FineMg = TolaLedgerNative.computeFineMg(ORDER14_GROSS_MG, ORDER14_FINENESS_PPT)
    val order14AllowedWastageMg = TolaLedgerNative.computeAllowedWastageMg(ORDER14_GROSS_MG, ORDER14_WASTAGE_BPS)
    val totalFineMg = SAMPLE_SHOPS.sumOf { TolaLedgerNative.computeFineMg(it.openGrossMg, it.finenessPpt) }

    val langMeta = LANG_CHOICES.firstOrNull { it.code == selectedLang } ?: LANG_CHOICES.first()
    val workerDisplay = if (langMeta.isIndic) "$activeWorkerNative ($activeWorkerName)" else activeWorkerName

    val munimText = OfflineVernacularMunim.formatBalanceSummary(
        lang = selectedLang,
        karigarName = workerDisplay,
        openFineMg = totalFineMg,
        shopCount = SAMPLE_SHOPS.size,
        vishwakarmaUpiCount = 82,
    )
    val totalGramStr = formatMgToGrams(totalFineMg)
    val munimGuardPassed = ZeroUnsanctionedDigitGuard.verify(
        munimText,
        setOf(totalGramStr, SAMPLE_SHOPS.size.toString(), "82", "100"),
    )

    LazyColumn(
        state = listState,
        modifier = Modifier.fillMaxSize(),
        contentPadding = padding,
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // 1. Top Vault Navigation Bar + Language Selector
        item(key = "topbar") {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        TolaHallmarkMark(size = 34.dp)
                        Column {
                            Text(
                                text = "tola",
                                style = MaterialTheme.typography.titleLarge,
                                color = colors.fg,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = "BULLION VAULT · ED25519",
                                style = kickerLabelStyle(isIndic = false),
                                color = colors.tolaGoldInk,
                            )
                        }
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        // Active worker badge -> opens KarkhanaPinPad
                        Row(
                            modifier = Modifier
                                .heightIn(min = TolaTokens.MinTouchTarget)
                                .clip(CircleShape)
                                .background(colors.card2, CircleShape)
                                .border(1.dp, colors.tolaGoldBorder.copy(alpha = 0.55f), CircleShape)
                                .clickable(role = Role.Button, onClick = onOpenPinPad)
                                .padding(horizontal = 12.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(8.dp)
                                    .clip(CircleShape)
                                    .background(colors.neoPaccha, CircleShape),
                            )
                            Column {
                                Text(
                                    text = activeWorkerName.substringBefore(" "),
                                    color = colors.fg,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                )
                                Text(
                                    text = activeWorkerRole.uppercase(),
                                    color = colors.muted,
                                    fontSize = 9.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }

                        // Dark / Alabaster Vault toggle (48dp touch target)
                        Box(
                            modifier = Modifier
                                .size(TolaTokens.MinTouchTarget)
                                .clip(CircleShape)
                                .background(colors.card2, CircleShape)
                                .border(1.dp, colors.hairlineStrong, CircleShape)
                                .semantics {
                                    contentDescription = if (darkVault) "Switch to Alabaster Light Vault" else "Switch to Dark Obsidian Vault"
                                }
                                .clickable(role = Role.Button, onClick = onToggleTheme),
                            contentAlignment = Alignment.Center,
                        ) {
                            ThemeGlyph(darkVault = darkVault, tint = colors.tolaGoldInk)
                        }
                    }
                }

                // Compact 4-language Munim selector row
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    LANG_CHOICES.forEach { choice ->
                        val active = choice.code == selectedLang
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 38.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(
                                    if (active) colors.goldBg else colors.card,
                                    RoundedCornerShape(12.dp),
                                )
                                .border(
                                    width = 1.dp,
                                    color = if (active) colors.tolaGoldBorder else colors.hairline,
                                    shape = RoundedCornerShape(12.dp),
                                )
                                .clickable(role = Role.RadioButton) { onSelectLang(choice.code) }
                                .padding(horizontal = 6.dp, vertical = 8.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = choice.label,
                                style = kickerLabelStyle(isIndic = choice.isIndic).copy(fontSize = 12.sp),
                                color = if (active) colors.tolaGoldInk else colors.fg2,
                                maxLines = 1,
                            )
                        }
                    }
                }
            }
        }

        // 2. Hero Bullion Balance VelvetCard (GOLD hairline + recessed #000000 slab + 4 circular 56dp tiles)
        item(key = "hero-vault") {
            VelvetCard(
                modifier = Modifier.padding(horizontal = 16.dp),
                variant = VelvetCardVariant.GOLD,
                contentPadding = PaddingValues(18.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "FINE BULLION VAULT · 24K EQUIV",
                        style = kickerLabelStyle(isIndic = false),
                        color = colors.tolaGoldInk,
                    )
                    StatusPill(
                        text = if (munimGuardPassed) "GUARD OK" else "CHECK",
                        tone = StatusPillTone.SEALED,
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Recessed #000000 bullion LCD slab
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(Color(0xFF000000), RoundedCornerShape(16.dp))
                        .border(1.dp, colors.tolaGoldBorder.copy(alpha = 0.45f), RoundedCornerShape(16.dp))
                        .padding(horizontal = 16.dp, vertical = 18.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = "${formatMgToGrams(order14FineMg)} g fine",
                        style = TabularNumStyle.copy(fontSize = 34.sp, lineHeight = 40.sp),
                        color = Color(0xFFFFFFFF),
                        textAlign = TextAlign.Center,
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "${formatMgToGrams(ORDER14_GROSS_MG)} g gross · $ORDER14_FINENESS_PPT ‰ · ORDER #14",
                        style = TabularNumStyle.copy(fontSize = 12.sp, fontWeight = FontWeight.Medium),
                        color = Color(0xFFE8C05A),
                        textAlign = TextAlign.Center,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "ALL 3 SHOPS TOTAL · ${formatMgToGrams(totalFineMg)} g fine",
                        style = TabularNumStyle.copy(fontSize = 11.sp, fontWeight = FontWeight.SemiBold),
                        color = Color(0xFFC7C7C7),
                        textAlign = TextAlign.Center,
                    )
                }

                Spacer(modifier = Modifier.height(16.dp))

                // 4 circular 56dp tactile quick-action tiles
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    QuickActionTile(
                        label = "Co-Sign",
                        glyph = QuickGlyph.SIGN,
                        accent = colors.neoPaccha,
                        onClick = {
                            scope.launch { listState.animateScrollToItem(2) }
                        },
                    )
                    QuickActionTile(
                        label = "Listen",
                        glyph = QuickGlyph.VOICE,
                        accent = colors.tolaGold,
                        onClick = onToggleVoice,
                    )
                    QuickActionTile(
                        label = "Rule 55 QR",
                        glyph = QuickGlyph.QR,
                        accent = colors.assayBlue,
                        onClick = onToggleTransit,
                    )
                    QuickActionTile(
                        label = "Switch PIN",
                        glyph = QuickGlyph.PIN,
                        accent = colors.orangeSunshine,
                        onClick = onOpenPinPad,
                    )
                }

                AnimatedVisibility(visible = showMunimVoiceBanner) {
                    Column {
                        Spacer(modifier = Modifier.height(14.dp))
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(colors.card2, RoundedCornerShape(14.dp))
                                .border(1.dp, colors.tolaGoldBorder.copy(alpha = 0.45f), RoundedCornerShape(14.dp))
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = "OFFLINE MUNIM READBACK (${selectedLang.uppercase()})",
                                    style = kickerLabelStyle(isIndic = false),
                                    color = colors.tolaGoldInk,
                                )
                                StatusPill(text = "0-DIGIT-HALLUCINATION", tone = StatusPillTone.ASSAY)
                            }
                            Text(
                                text = munimText,
                                style = MaterialTheme.typography.bodyMedium,
                                color = colors.fg,
                            )
                        }
                    }
                }
            }
        }

        // 3. Order #14 Dual-Sign VelvetCard
        item(key = "cosign-card") {
            val cardVariant = when (coSignState) {
                "APPROVED" -> VelvetCardVariant.SEALED
                "REJECTED" -> VelvetCardVariant.DANGER
                else -> VelvetCardVariant.DEFAULT
            }

            VelvetCard(
                modifier = Modifier.padding(horizontal = 16.dp),
                variant = cardVariant,
                contentPadding = PaddingValues(18.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "ORDER #14 · SHETTY JEWELLERS",
                            style = kickerLabelStyle(isIndic = false),
                            color = colors.tolaGoldInk,
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = "22K Bangle Issue · Dual-Sign",
                            style = MaterialTheme.typography.titleMedium,
                            color = colors.fg,
                        )
                    }
                    when (coSignState) {
                        "APPROVED" -> StatusPill(text = "SEALED · ✓✓", tone = StatusPillTone.SEALED)
                        "REJECTED" -> StatusPill(text = "FLAGGED · ✗", tone = StatusPillTone.DANGER)
                        else -> StatusPill(text = "PENDING", tone = StatusPillTone.GOLD)
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Integer mg / ppt / bps precision readout grid (zero float math!)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    MetricChip(
                        kicker = "GROSS (MG)",
                        value = "$ORDER14_GROSS_MG mg",
                        sub = "${formatMgToGrams(ORDER14_GROSS_MG)} g",
                        modifier = Modifier.weight(1f),
                    )
                    MetricChip(
                        kicker = "FINE ($ORDER14_FINENESS_PPT ‰)",
                        value = "$order14FineMg mg",
                        sub = "${formatMgToGrams(order14FineMg)} g",
                        modifier = Modifier.weight(1f),
                    )
                }

                Spacer(modifier = Modifier.height(8.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    MetricChip(
                        kicker = "WASTAGE CAP",
                        value = "$ORDER14_WASTAGE_BPS bps",
                        sub = "${order14AllowedWastageMg} mg (2.50%)",
                        modifier = Modifier.weight(1f),
                    )
                    MetricChip(
                        kicker = "MAKING (INR)",
                        value = "₹4,800",
                        sub = "ZPLP-1 0.000g ✓",
                        modifier = Modifier.weight(1f),
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))

                if (coSignState == "PENDING") {
                    SlideToSign(
                        label = "Slide to co-sign · 36.640 g",
                        signedLabel = "Dual-Signed · StrongBox Sealed",
                        signed = false,
                        onSign = onApprove,
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    // Grease-proof 64dp primary Karigar Haan / Na NeoPOP controls (`CP-10-3`)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        NeoPopButton(
                            text = "Haan · Sign",
                            onClick = onApprove,
                            variant = NeoPopVariant.PACCHA,
                            minHeight = TolaTokens.KarigarPrimaryButtonHeight,
                            modifier = Modifier.weight(1.15f),
                        )
                        NeoPopButton(
                            text = "Na · Flag",
                            onClick = onReject,
                            variant = NeoPopVariant.DANGER,
                            minHeight = TolaTokens.KarigarPrimaryButtonHeight,
                            modifier = Modifier.weight(0.85f),
                        )
                    }
                } else if (coSignState == "APPROVED") {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(colors.vaultBg, RectangleShape)
                            .border(1.5.dp, colors.pacchaBorder, RectangleShape)
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Text(
                            text = "✓✓ DUAL-SIGNED · STRONGBOX KEY",
                            style = kickerLabelStyle(isIndic = false),
                            color = colors.pacchaText,
                        )
                        Text(
                            text = "Signed by $activeWorkerName · Appended to WAL SQLite outbox & Merkle checkpoint.",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.pacchaText,
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    NeoPopButton(
                        text = "Reset Order #14 Demo",
                        onClick = onResetCoSign,
                        variant = NeoPopVariant.GHOST,
                        minHeight = TolaTokens.MinTouchTarget,
                    )
                } else {
                    // REJECTED uses Danger semantic tokens (#FF7A7A on dangerBg), never gold!
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(colors.dangerBg, RectangleShape)
                            .border(1.5.dp, colors.danger, RectangleShape)
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Text(
                            text = "✗ FLAGGED BY KARIGAR · DISPUTE LOCKED",
                            style = kickerLabelStyle(isIndic = false),
                            color = colors.dangerText,
                        )
                        Text(
                            text = "Entry rejected by $activeWorkerName · Counter alert emitted; weight locked for mediation.",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.dangerText,
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    NeoPopButton(
                        text = "Reset Order #14 Demo",
                        onClick = onResetCoSign,
                        variant = NeoPopVariant.GHOST,
                        minHeight = TolaTokens.MinTouchTarget,
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))

                // 56dp NeoPopButton(WHITE) toggle for CGST Rule 55 Safe-Transit Pass
                NeoPopButton(
                    text = if (showTransitPass) "Hide CGST Rule 55 Pass" else "Show CGST Rule 55 Safe-Transit QR",
                    onClick = onToggleTransit,
                    variant = NeoPopVariant.WHITE,
                    minHeight = TolaTokens.TapKarigar,
                )

                AnimatedVisibility(visible = showTransitPass) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Rule55QrCanvas(payload = ORDER14_RULE55_PAYLOAD)
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(colors.card2, RoundedCornerShape(14.dp))
                                .border(1.dp, colors.tolaGoldBorder.copy(alpha = 0.45f), RoundedCornerShape(14.dp))
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Text(
                                text = "CGST RULE 55 CHALLAN #R55-0014-SHETTY",
                                style = kickerLabelStyle(isIndic = false),
                                color = colors.tolaGoldInk,
                            )
                            Text(
                                text = "GSTIN 29AABCS1429B1Z5 · Sec 132(1) Stock-in-Trade WIP",
                                style = TabularNumStyle.copy(fontSize = 11.sp, fontWeight = FontWeight.Medium),
                                color = colors.fg,
                            )
                            Text(
                                text = "Part-B Vehicle Omitted per Rule 138F(2)",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.muted,
                            )
                            Text(
                                text = "ed25519:7a4f9d2c8e11b054…c91e · C2SP Merkle",
                                style = TabularNumStyle.copy(fontSize = 11.sp, fontWeight = FontWeight.SemiBold),
                                color = colors.pacchaText,
                            )
                        }
                    }
                }
            }
        }

        // 4. Upgraded SAMPLE_SHOPS VelvetCard list
        item(key = "shops-header") {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 2.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "ACTIVE SHOPS · OPEN BULLION",
                    style = kickerLabelStyle(isIndic = false),
                    color = colors.muted,
                )
                Text(
                    text = "${SAMPLE_SHOPS.size} LEDGERS",
                    style = TabularNumStyle.copy(fontSize = 11.sp),
                    color = colors.tolaGoldInk,
                )
            }
        }

        items(items = SAMPLE_SHOPS, key = { it.id }) { row ->
            val fine = TolaLedgerNative.computeFineMg(row.openGrossMg, row.finenessPpt)
            VelvetCard(
                modifier = Modifier.padding(horizontal = 16.dp),
                variant = VelvetCardVariant.RAISED,
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = row.shopName,
                            style = MaterialTheme.typography.titleSmall,
                            color = colors.fg,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Text(
                                text = row.cluster,
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.muted,
                            )
                            StatusPill(
                                text = "${row.finenessPpt} ‰",
                                tone = StatusPillTone.ASSAY,
                            )
                        }
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = "${formatMgToGrams(fine)} g",
                            style = TabularNumStyle.copy(fontSize = 17.sp),
                            color = colors.tolaGoldInk,
                        )
                        Text(
                            text = "${formatMgToGrams(row.openGrossMg)} g gross",
                            style = TabularNumStyle.copy(fontSize = 11.sp, fontWeight = FontWeight.Normal),
                            color = colors.muted,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun CounterScaleTabletPane(
    coSignState: String,
    zplpState: ZplpGuardState,
    displayMg: Long,
    rawFrame: String,
    telemetryMsg: String,
    onTare: () -> Unit,
    onPlaceBar: () -> Unit,
    onLockReading: () -> Unit,
    onReset: () -> Unit,
) {
    val colors = TolaTheme.colors
    val finePreviewMg = TolaLedgerNative.computeFineMg(displayMg.coerceAtLeast(0L), ORDER14_FINENESS_PPT)

    val (stateLabel, stateTone, shouldPulse) = when (zplpState) {
        ZplpGuardState.AWAITING_ZERO -> Triple("AWAITING ZERO", StatusPillTone.NEUTRAL, false)
        ZplpGuardState.EMPTY_ZERO_VERIFIED -> Triple("ZERO VERIFIED", StatusPillTone.ASSAY, true)
        ZplpGuardState.LOADING -> Triple("STABILIZING", StatusPillTone.LIVE, true)
        ZplpGuardState.LOCKED -> Triple("ZPLP-1 LOCKED", StatusPillTone.SEALED, false)
        ZplpGuardState.FAULT_ROLLBACK -> Triple("FAULT ROLLBACK", StatusPillTone.DANGER, false)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        VelvetCard(
            variant = if (zplpState == ZplpGuardState.LOCKED) VelvetCardVariant.SEALED else VelvetCardVariant.GOLD,
            contentPadding = PaddingValues(18.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "COUNTER SCALE · ZPLP-1",
                        style = kickerLabelStyle(isIndic = false),
                        color = colors.tolaGoldInk,
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = "Essae DS-852G · d = 1 mg",
                        style = MaterialTheme.typography.titleMedium,
                        color = colors.fg,
                    )
                }
                StatusPill(text = "SANDBOX SIM", tone = StatusPillTone.GOLD)
            }

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                StatusPill(
                    text = stateLabel,
                    tone = stateTone,
                    pulse = shouldPulse,
                )
                StatusPill(
                    text = "USB-OTG / BLE",
                    tone = StatusPillTone.NEUTRAL,
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            // Recessed #000000 ZPLP-1 Scale LCD Slab
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(Color(0xFF000000), RoundedCornerShape(16.dp))
                    .border(
                        width = 1.dp,
                        color = if (zplpState == ZplpGuardState.LOCKED) colors.pacchaBorder else colors.tolaGoldBorder.copy(alpha = 0.5f),
                        shape = RoundedCornerShape(16.dp),
                    )
                    .padding(horizontal = 16.dp, vertical = 18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = rawFrame,
                    style = TabularNumStyle.copy(fontSize = 12.sp, fontWeight = FontWeight.Medium),
                    color = Color(0xFF7CC4FF),
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "${formatMgToGrams(displayMg)} g",
                    style = TabularNumStyle.copy(fontSize = 38.sp, lineHeight = 44.sp),
                    color = if (zplpState == ZplpGuardState.LOCKED) Color(0xFFE5FE40) else Color(0xFFFFFFFF),
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "$displayMg mg gross -> $finePreviewMg mg fine ($ORDER14_FINENESS_PPT ‰)",
                    style = TabularNumStyle.copy(fontSize = 12.sp, fontWeight = FontWeight.Medium),
                    color = Color(0xFFE8C05A),
                    textAlign = TextAlign.Center,
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            Text(
                text = telemetryMsg,
                style = MaterialTheme.typography.bodySmall,
                color = colors.fg2,
            )

            Spacer(modifier = Modifier.height(16.dp))

            // Interactive ZPLP-1 sandbox state-machine controls
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                NeoPopButton(
                    text = "Tare 0.000 g",
                    onClick = onTare,
                    variant = NeoPopVariant.WHITE,
                    minHeight = TolaTokens.TapKarigar,
                    modifier = Modifier.weight(1f),
                )
                NeoPopButton(
                    text = "Place 40.000 g Bar",
                    onClick = onPlaceBar,
                    variant = NeoPopVariant.GOLD,
                    minHeight = TolaTokens.TapKarigar,
                    modifier = Modifier.weight(1f),
                )
            }

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                NeoPopButton(
                    text = "Lock Reading",
                    onClick = onLockReading,
                    variant = NeoPopVariant.PACCHA,
                    minHeight = TolaTokens.TapKarigar,
                    modifier = Modifier.weight(1.25f),
                )
                NeoPopButton(
                    text = "Reset",
                    onClick = onReset,
                    variant = NeoPopVariant.GHOST,
                    minHeight = TolaTokens.TapKarigar,
                    modifier = Modifier.weight(0.75f),
                )
            }
        }

        // Live Dual-Sign Room Telemetry VelvetCard
        VelvetCard(
            variant = VelvetCardVariant.RAISED,
            contentPadding = PaddingValues(16.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "LIVE DUAL-SIGN ROOM",
                        style = kickerLabelStyle(isIndic = false),
                        color = colors.muted,
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = "WebSocket Room · < 15 ms",
                        style = MaterialTheme.typography.titleSmall,
                        color = colors.fg,
                    )
                }
                when (coSignState) {
                    "APPROVED" -> StatusPill(text = "SEALED", tone = StatusPillTone.SEALED)
                    "REJECTED" -> StatusPill(text = "DISPUTE", tone = StatusPillTone.DANGER)
                    else -> StatusPill(text = "AWAITING SIGN", tone = StatusPillTone.LIVE, pulse = true)
                }
            }
        }
    }
}

@Composable
private fun MetricChip(
    kicker: String,
    value: String,
    sub: String,
    modifier: Modifier = Modifier,
) {
    val colors = TolaTheme.colors
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(colors.card2, RoundedCornerShape(14.dp))
            .border(1.dp, colors.hairline, RoundedCornerShape(14.dp))
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(2.dp),
    ) {
        Text(
            text = kicker,
            style = kickerLabelStyle(isIndic = false).copy(fontSize = 10.sp),
            color = colors.muted,
            maxLines = 1,
        )
        Text(
            text = value,
            style = TabularNumStyle.copy(fontSize = 15.sp),
            color = colors.fg,
            maxLines = 1,
        )
        Text(
            text = sub,
            style = TabularNumStyle.copy(fontSize = 11.sp, fontWeight = FontWeight.Normal),
            color = colors.fg2,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

private enum class QuickGlyph { SIGN, VOICE, QR, PIN }

@Composable
private fun QuickActionTile(
    label: String,
    glyph: QuickGlyph,
    accent: Color,
    onClick: () -> Unit,
) {
    val colors = TolaTheme.colors
    val haptics = LocalHapticFeedback.current

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Box(
            modifier = Modifier
                .size(TolaTokens.TapKarigar)
                .clip(CircleShape)
                .background(colors.card2, CircleShape)
                .border(1.dp, colors.hairlineStrong, CircleShape)
                .semantics { contentDescription = label }
                .clickable(role = Role.Button) {
                    haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    onClick()
                },
            contentAlignment = Alignment.Center,
        ) {
            QuickTileCanvas(glyph = glyph, tint = accent)
        }
        Text(
            text = label,
            fontSize = 11.sp,
            fontWeight = FontWeight.SemiBold,
            color = colors.fg2,
            maxLines = 1,
        )
    }
}

@Composable
private fun QuickTileCanvas(glyph: QuickGlyph, tint: Color) {
    Canvas(modifier = Modifier.size(22.dp)) {
        val w = size.width
        val h = size.height
        val stroke = Stroke(width = 2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)
        when (glyph) {
            QuickGlyph.SIGN -> {
                val p1 = Path().apply {
                    moveTo(w * 0.14f, h * 0.56f)
                    lineTo(w * 0.34f, h * 0.76f)
                    lineTo(w * 0.66f, h * 0.28f)
                }
                val p2 = Path().apply {
                    moveTo(w * 0.44f, h * 0.68f)
                    lineTo(w * 0.56f, h * 0.80f)
                    lineTo(w * 0.88f, h * 0.32f)
                }
                drawPath(p1, tint, style = stroke)
                drawPath(p2, tint, style = stroke)
            }
            QuickGlyph.VOICE -> {
                val heights = listOf(0.32f, 0.72f, 0.92f, 0.54f, 0.34f)
                val step = w / 6f
                heights.forEachIndexed { idx, frac ->
                    val x = step * (idx + 1)
                    val half = (h * frac) / 2f
                    drawLine(
                        color = tint,
                        start = Offset(x, h * 0.5f - half),
                        end = Offset(x, h * 0.5f + half),
                        strokeWidth = 2.2.dp.toPx(),
                        cap = StrokeCap.Round,
                    )
                }
            }
            QuickGlyph.QR -> {
                val box = w * 0.32f
                drawRect(tint, Offset(w * 0.12f, h * 0.12f), androidx.compose.ui.geometry.Size(box, box), style = stroke)
                drawRect(tint, Offset(w * 0.56f, h * 0.12f), androidx.compose.ui.geometry.Size(box, box), style = stroke)
                drawRect(tint, Offset(w * 0.12f, h * 0.56f), androidx.compose.ui.geometry.Size(box, box), style = stroke)
                drawRect(tint, Offset(w * 0.60f, h * 0.60f), androidx.compose.ui.geometry.Size(w * 0.24f, h * 0.24f))
            }
            QuickGlyph.PIN -> {
                val cols = listOf(0.24f, 0.50f, 0.76f)
                val rows = listOf(0.24f, 0.50f, 0.76f)
                for (r in rows) {
                    for (c in cols) {
                        drawCircle(tint, radius = w * 0.085f, center = Offset(w * c, h * r))
                    }
                }
            }
        }
    }
}

@Composable
private fun ThemeGlyph(darkVault: Boolean, tint: Color) {
    Canvas(modifier = Modifier.size(18.dp)) {
        val w = size.width
        val h = size.height
        val stroke = Stroke(width = 1.9.dp.toPx(), cap = StrokeCap.Round)
        if (darkVault) {
            // Sun icon -> switches to Alabaster Light Vault
            drawCircle(tint, radius = w * 0.24f, center = Offset(w * 0.5f, h * 0.5f), style = stroke)
            val rays = listOf(
                Offset(0.5f, 0.08f) to Offset(0.5f, 0.20f),
                Offset(0.5f, 0.80f) to Offset(0.5f, 0.92f),
                Offset(0.08f, 0.5f) to Offset(0.20f, 0.5f),
                Offset(0.80f, 0.5f) to Offset(0.92f, 0.5f),
                Offset(0.20f, 0.20f) to Offset(0.29f, 0.29f),
                Offset(0.71f, 0.71f) to Offset(0.80f, 0.80f),
                Offset(0.80f, 0.20f) to Offset(0.71f, 0.29f),
                Offset(0.29f, 0.71f) to Offset(0.20f, 0.80f),
            )
            rays.forEach { (a, b) ->
                drawLine(tint, Offset(w * a.x, h * a.y), Offset(w * b.x, h * b.y), strokeWidth = 1.8.dp.toPx(), cap = StrokeCap.Round)
            }
        } else {
            // Crescent moon -> switches to Dark Vault
            val moon = Path().apply {
                moveTo(w * 0.62f, h * 0.16f)
                cubicTo(w * 0.28f, h * 0.20f, w * 0.18f, h * 0.64f, w * 0.52f, h * 0.84f)
                cubicTo(w * 0.72f, h * 0.86f, w * 0.86f, h * 0.72f, w * 0.86f, h * 0.58f)
                cubicTo(w * 0.64f, h * 0.64f, w * 0.48f, h * 0.42f, w * 0.62f, h * 0.16f)
                close()
            }
            drawPath(moon, tint, style = stroke)
        }
    }
}

private fun formatMgToGrams(mg: Long): String {
    val absMg = kotlin.math.abs(mg)
    val sign = if (mg < 0L) "-" else ""
    return "%s%d.%03d".format(sign, absMg / 1000L, absMg % 1000L)
}
