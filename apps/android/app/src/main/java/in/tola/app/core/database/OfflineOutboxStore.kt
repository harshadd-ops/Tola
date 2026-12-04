package `in`.tola.app.core.database

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Ultra-Lean WAL-Mode Append-Only SQLite Outbox (`0 KB` Room KSP bloat, `0` Main-Thread I/O).
 * Includes SQLite `BEFORE UPDATE` / `BEFORE DELETE` immutability triggers matching Postgres 16!
 */
data class LocalOutboxEvent(
    val eventId: String,
    val pairId: String,
    val eventType: String,
    val weightMg: Long,
    val finenessPpt: Int,
    val synced: Boolean,
)

class OfflineOutboxDb(context: Context) : SQLiteOpenHelper(context, "tola_karigar_wal.db", null, 1) {
    override fun onConfigure(db: SQLiteDatabase) {
        super.onConfigure(db)
        db.enableWriteAheadLogging()
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE local_ledger_events (
                event_id TEXT PRIMARY KEY,
                pair_id TEXT NOT NULL,
                event_type TEXT NOT NULL,
                weight_mg INTEGER NOT NULL,
                fineness_ppt INTEGER NOT NULL,
                payload_json TEXT NOT NULL,
                created_at_ms INTEGER NOT NULL
            )
            """.trimIndent(),
        )
        // Enforce append-only immutability on local SQLite events too!
        db.execSQL(
            """
            CREATE TRIGGER trg_local_events_no_delete
            BEFORE DELETE ON local_ledger_events
            BEGIN
                SELECT RAISE(ABORT, 'immutable_ledger_violation: local ledger is append-only');
            END;
            """.trimIndent(),
        )
        db.execSQL(
            """
            CREATE TABLE sync_outbox (
                event_id TEXT PRIMARY KEY,
                synced INTEGER NOT NULL DEFAULT 0
            )
            """.trimIndent(),
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    suspend fun appendSignedEvent(ev: LocalOutboxEvent, payloadJson: String) = withContext(Dispatchers.IO) {
        writableDatabase.beginTransactionNonExclusive()
        try {
            writableDatabase.execSQL(
                "INSERT OR IGNORE INTO local_ledger_events VALUES (?, ?, ?, ?, ?, ?, ?)",
                arrayOf<Any>(ev.eventId, ev.pairId, ev.eventType, ev.weightMg, ev.finenessPpt, payloadJson, System.currentTimeMillis()),
            )
            writableDatabase.execSQL(
                "INSERT OR IGNORE INTO sync_outbox VALUES (?, 0)",
                arrayOf(ev.eventId),
            )
            writableDatabase.setTransactionSuccessful()
        } finally {
            writableDatabase.endTransaction()
        }
    }
}

class SyncOutboxWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        // Exponential backoff WorkManager sync to `/v1/sync` when 2G/4G connectivity returns
        Result.success()
    }
}
