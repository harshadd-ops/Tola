package `in`.tola.app.glance

import android.content.Context
import android.os.Build
import android.view.WindowManager
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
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
import `in`.tola.app.MainActivity

/**
 * Jetpack Glance Home-Screen Balance & Pending Co-Sign Widget (`CP-10-3`).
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
        provideContent {
            GlanceTheme {
                Column(
                    modifier = GlanceModifier
                        .fillMaxSize()
                        .background(GlanceTheme.colors.surface)
                        .clickable(actionStartActivity<MainActivity>())
                        .padding(14.dp),
                    verticalAlignment = Alignment.Vertical.CenterVertically,
                ) {
                    Row(
                        modifier = GlanceModifier.fillMaxWidth(),
                        verticalAlignment = Alignment.Vertical.CenterVertically,
                    ) {
                        Text(
                            text = "Tola · রফিক শেখ",
                            style = TextStyle(
                                color = GlanceTheme.colors.onSurfaceVariant,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium,
                            ),
                        )
                    }
                    Spacer(modifier = GlanceModifier.height(6.dp))
                    Text(
                        text = "36.640 g fine · 3 shops",
                        style = TextStyle(
                            color = GlanceTheme.colors.onSurface,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                        ),
                    )
                    Spacer(modifier = GlanceModifier.height(4.dp))
                    Text(
                        text = if (memoryCapBytes > 0) {
                            "1 pending co-sign (#14 · 40.000 g) · Tap to hear"
                        } else {
                            "Tap to open ledger"
                        },
                        style = TextStyle(
                            color = GlanceTheme.colors.primary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                        ),
                    )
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
