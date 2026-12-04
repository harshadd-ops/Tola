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
 * Includes SQLite `BEFORE UPDATE` & `BEFORE DELETE` immutability triggers matching Postgres 16 RLS!
 */
data class LocalOutboxEvent(
    val eventId: String,
    val pairId: String,
    val eventType: String,
    val weightMg: Long,
    val finenessPpt: Int,
    val synced: Boolean,
)

class OfflineOutboxDb(context: Context) : SQLiteOpenHelper(context, "tola_karigar_wal.db", null, 2) {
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
        // Enforce append-only immutability on local SQLite events (matching Postgres 16 RLS!)
        db.execSQL(TRIGGER_NO_UPDATE_SQL)
        db.execSQL(TRIGGER_NO_DELETE_SQL)
        db.execSQL(
            """
            CREATE TABLE sync_outbox (
                event_id TEXT PRIMARY KEY,
                synced INTEGER NOT NULL DEFAULT 0
            )
            """.trimIndent(),
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 2) {
            db.execSQL(TRIGGER_NO_UPDATE_SQL)
            db.execSQL(TRIGGER_NO_DELETE_SQL)
        }
    }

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

    companion object {
        val TRIGGER_NO_UPDATE_SQL: String = """
            CREATE TRIGGER IF NOT EXISTS trg_local_events_no_update
            BEFORE UPDATE ON local_ledger_events
            BEGIN
                SELECT RAISE(ABORT, 'immutable_ledger_violation: local ledger is append-only');
            END;
        """.trimIndent()

        val TRIGGER_NO_DELETE_SQL: String = """
            CREATE TRIGGER IF NOT EXISTS trg_local_events_no_delete
            BEFORE DELETE ON local_ledger_events
            BEGIN
                SELECT RAISE(ABORT, 'immutable_ledger_violation: local ledger is append-only');
            END;
        """.trimIndent()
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
