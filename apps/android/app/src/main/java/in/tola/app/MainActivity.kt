package `in`.tola.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.adaptive.currentWindowAdaptiveInfo
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.window.core.layout.WindowWidthSizeClass
import `in`.tola.app.core.ai.OfflineVernacularMunim
import `in`.tola.app.core.jni.TolaLedgerNative
import `in`.tola.app.ui.theme.TolaTokens

@Immutable
data class ShopBalanceRow(
    val id: String,
    val shopName: String,
    val cluster: String,
    val openGrossMg: Long,
    val finenessPpt: Int,
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge() // Mandatory before setContent (`edge-to-edge` skill)
        super.onCreate(savedInstanceState)
        setContent {
            val dark = isSystemInDarkTheme()
            MaterialTheme(
                colorScheme = if (dark) TolaTokens.HallmarkObsidianDark else TolaTokens.CounterAlabasterLight,
            ) {
                TolaAdaptiveRoot()
            }
        }
    }
}

private val SAMPLE_SHOPS = listOf(
    ShopBalanceRow("shop-shetty", "Shetty Jewellers", "Avenue Rd · BLR", 40_000L, 916),
    ShopBalanceRow("shop-zaveri", "Mehta Bullion House", "Zaveri Bazaar · BOM", 24_000L, 916),
    ShopBalanceRow("shop-bowbazar", "Sen Gold Works", "Bowbazar · CCU", 12_500L, 916),
)

@Composable
fun TolaAdaptiveRoot() {
    val windowSizeClass = currentWindowAdaptiveInfo().windowSizeClass
    val isExpanded = windowSizeClass.windowWidthSizeClass == WindowWidthSizeClass.EXPANDED

    var coSignState by rememberSaveable { mutableStateOf("PENDING") } // PENDING | APPROVED | REJECTED
    var showTransitPass by rememberSaveable { mutableStateOf(false) }
    val haptics = LocalHapticFeedback.current

    Scaffold(
        modifier = Modifier.fillMaxSize(),
    ) { innerPadding ->
        if (isExpanded) {
            // Expanded 10" Shop Counter Tablet Two-Pane Canonical Layout (`adaptive` skill)
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .consumeWindowInsets(innerPadding)
                    .padding(innerPadding)
                    .padding(16.dp),
                horizontalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Surface(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight(),
                    tonalElevation = 1.dp,
                    shape = MaterialTheme.shapes.large,
                ) {
                    KarigarPane(
                        padding = PaddingValues(16.dp),
                        coSignState = coSignState,
                        showTransitPass = showTransitPass,
                        onApprove = {
                            haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                            coSignState = "APPROVED"
                        },
                        onReject = {
                            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            coSignState = "REJECTED"
                        },
                        onToggleTransit = { showTransitPass = !showTransitPass },
                    )
                }
                Surface(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight(),
                    tonalElevation = 2.dp,
                    shape = MaterialTheme.shapes.large,
                ) {
                    CounterScaleTabletPane(coSignState = coSignState)
                }
            }
        } else {
            // Compact ₹6,999 Low-Spec Karigar Phone Single-Column Thumb-First Layout
            KarigarPane(
                padding = innerPadding,
                coSignState = coSignState,
                showTransitPass = showTransitPass,
                onApprove = {
                    haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                    coSignState = "APPROVED"
                },
                onReject = {
                    haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    coSignState = "REJECTED"
                },
                onToggleTransit = { showTransitPass = !showTransitPass },
            )
        }
    }
}

@Composable
private fun KarigarPane(
    padding: PaddingValues,
    coSignState: String,
    showTransitPass: Boolean,
    onApprove: () -> Unit,
    onReject: () -> Unit,
    onToggleTransit: () -> Unit,
) {
    val totalFineMg = SAMPLE_SHOPS.sumOf { TolaLedgerNative.computeFineMg(it.openGrossMg, it.finenessPpt) }
    val munimText = OfflineVernacularMunim.formatBalanceSummary(
        lang = "bn",
        karigarName = "রফিক শেখ (Rafiq)",
        openFineMg = totalFineMg,
        shopCount = SAMPLE_SHOPS.size,
        vishwakarmaUpiCount = 82,
    )

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .consumeWindowInsets(padding),
        contentPadding = padding,
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item(key = "header") {
            Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
                Text(
                    text = "Tola · তোলা · ತೊಲ",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.SemiBold,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = munimText,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        item(key = "cosign-card") {
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "অর্ডার #14 · Shetty Jewellers · ZPLP-1 0.000g✓",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.secondary,
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "40.000 g (916 ‰ -> 36.640 g fine)",
                        fontFamily = FontFamily.Monospace,
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold,
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "মজুরি ₹4,800 · ঘাটতি সীমা 2.50% (1.000 g)",
                        style = MaterialTheme.typography.bodyMedium,
                    )
                    Spacer(modifier = Modifier.height(14.dp))

                    // Grease-proof 64dp lower-thumb-zone Haan / Na buttons (`CP-10-3`)
                    if (coSignState == "PENDING") {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Button(
                                onClick = onApprove,
                                modifier = Modifier
                                    .weight(1f)
                                    .height(TolaTokens.KarigarPrimaryButtonHeight),
                            ) {
                                Text("হ্যাঁ · Haan (Sign)", fontWeight = FontWeight.SemiBold)
                            }
                            OutlinedButton(
                                onClick = onReject,
                                modifier = Modifier
                                    .weight(1f)
                                    .height(TolaTokens.KarigarPrimaryButtonHeight),
                            ) {
                                Text("না · Na (Reject)")
                            }
                        }
                    } else {
                        Text(
                            text = if (coSignState == "APPROVED") {
                                "✓✓ Dual-Signed with StrongBox Key · Queued in WAL Outbox"
                            } else {
                                "✗ Rejected by Karigar · Counter Alert Sent"
                            },
                            fontWeight = FontWeight.SemiBold,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }

                    Spacer(modifier = Modifier.height(10.dp))
                    OutlinedButton(
                        onClick = onToggleTransit,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(TolaTokens.MinTouchTarget),
                    ) {
                        Text(
                            if (showTransitPass) "Hide Offline QR Rule 55 Pass" else "Show Offline QR Rule 55 Safe-Transit Pass",
                        )
                    }

                    if (showTransitPass) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = "CGST Rule 55 Challan #R55-0014-SHETTY · GSTIN 29AABCS1429B1Z5\nSec 132(1) Stock-in-Trade WIP · Part-B Vehicle Omitted per Rule 138F(2)",
                            fontFamily = FontFamily.Monospace,
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                }
            }
        }

        items(items = SAMPLE_SHOPS, key = { it.id }) { row ->
            val fine = TolaLedgerNative.computeFineMg(row.openGrossMg, row.finenessPpt)
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column {
                        Text(row.shopName, fontWeight = FontWeight.SemiBold)
                        Text(row.cluster, style = MaterialTheme.typography.bodySmall)
                    }
                    Text(
                        text = "%d.%03d g fine".format(fine / 1000L, fine % 1000L),
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.SemiBold,
                    )
                }
            }
        }
    }
}

@Composable
private fun CounterScaleTabletPane(coSignState: String) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            text = "Counter Tablet · USB-OTG / BLE Scale Console",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold,
        )
        Text(
            text = "Essae DS-852G (Class II · d = 1 mg) · ZPLP-1 Zero-Pan Verified",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text(
            text = "ST,GS,+ 40.000 g",
            fontFamily = FontFamily.Monospace,
            style = MaterialTheme.typography.displaySmall,
            fontWeight = FontWeight.Bold,
        )
        Button(
            onClick = {},
            colors = ButtonDefaults.buttonColors(),
            modifier = Modifier.height(TolaTokens.MinTouchTarget),
        ) {
            Text("Live Room Status: $coSignState (<15 ms WebSocket)")
        }
    }
}
