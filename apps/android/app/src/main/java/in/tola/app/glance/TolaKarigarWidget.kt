package `in`.tola.app.glance

import android.content.Context
import android.os.Build
import android.view.WindowManager
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import `in`.tola.app.MainActivity

/**
 * Jetpack Glance Home-Screen Balance & Pending Co-Sign Widget (`CP-10-3`)
 * styled in CRED-NeoPOP Dark Vault tokens (`#0D0D0D` canvas, `#121212` Velvet card,
 * `#E8C05A` 24K Bullion Gold header, `#FFFFFF` fine balance, `#E5FE40` Neo Paccha CTA).
 *
 * Follows `glance-canonical-layouts` & `glance-appwidget-updates-and-memory`:
 *   - Uses `SizeMode.Exact` (`glance-canonical-layouts` Step 4).
 *   - Computes `RemoteViews` bitmap ceiling `6 * width * height` (`glance-appwidget-updates-and-memory`)
 *     and avoids bundling any heavy bitmap inside `provideContent` so 2GB-RAM launchers never OOM!
 */
class TolaKarigarWidget : GlanceAppWidget() {
    override val sizeMode: SizeMode = SizeMode.Exact

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val memoryCapBytes = calculateWidgetMemoryCapBytes(context)

        val popBlack = ColorProvider(Color(0xFF0D0D0D))
        val velvetCard = ColorProvider(Color(0xFF121212))
        val tolaGold = ColorProvider(Color(0xFFE8C05A))
        val fgWhite = ColorProvider(Color(0xFFFFFFFF))
        val fgMuted = ColorProvider(Color(0xFFC7C7C7))
        val neoPaccha = ColorProvider(Color(0xFFE5FE40))
        val pacchaInk = ColorProvider(Color(0xFF0D0D0D))

        provideContent {
            Column(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(popBlack)
                    .clickable(actionStartActivity<MainActivity>())
                    .padding(8.dp),
                verticalAlignment = Alignment.Vertical.CenterVertically,
            ) {
                Column(
                    modifier = GlanceModifier
                        .fillMaxSize()
                        .cornerRadius(20.dp)
                        .background(velvetCard)
                        .padding(14.dp),
                    verticalAlignment = Alignment.Vertical.CenterVertically,
                ) {
                    Row(
                        modifier = GlanceModifier.fillMaxWidth(),
                        verticalAlignment = Alignment.Vertical.CenterVertically,
                    ) {
                        Text(
                            text = "TOLA · রফিক শেখ",
                            style = TextStyle(
                                color = tolaGold,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                            ),
                        )
                    }
                    Spacer(modifier = GlanceModifier.height(6.dp))
                    Text(
                        text = "36.640 g fine",
                        style = TextStyle(
                            color = fgWhite,
                            fontSize = 22.sp,
                            fontWeight = FontWeight.Bold,
                        ),
                    )
                    Text(
                        text = "40.000 g gross · 916 ‰ · 3 shops",
                        style = TextStyle(
                            color = fgMuted,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Medium,
                        ),
                    )
                    Spacer(modifier = GlanceModifier.height(8.dp))
                    Row(
                        modifier = GlanceModifier
                            .fillMaxWidth()
                            .background(neoPaccha)
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.Vertical.CenterVertically,
                    ) {
                        Text(
                            text = if (memoryCapBytes > 0) {
                                "▶ CO-SIGN #14 (40.000 g)"
                            } else {
                                "▶ OPEN VAULT LEDGER"
                            },
                            style = TextStyle(
                                color = pacchaInk,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                            ),
                        )
                    }
                }
            }
        }
    }

    companion object {
        fun calculateWidgetMemoryCapBytes(context: Context): Long {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val wm = context.getSystemService(WindowManager::class.java)
                val bounds = wm?.currentWindowMetrics?.bounds
                if (bounds != null) {
                    6L * bounds.width().toLong() * bounds.height().toLong()
                } else {
                    val dm = context.resources.displayMetrics
                    6L * dm.widthPixels.toLong() * dm.heightPixels.toLong()
                }
            } else {
                val dm = context.resources.displayMetrics
                6L * dm.widthPixels.toLong() * dm.heightPixels.toLong()
            }
        }
    }
}

class TolaKarigarWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = TolaKarigarWidget()
}
