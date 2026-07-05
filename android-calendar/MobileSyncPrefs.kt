package com.gestantes.app.data.sync

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class PendingSyncItem(
    val id: String,
    val endpoint: String,
    val method: String,
    val payloadJson: String,
    val createdAt: Long,
    val retryCount: Int,
    val nextRetryAt: Long
)

object MobileSyncPrefs {

    private const val PREFS_NAME = "saludgestante_sync_prefs"
    private const val KEY_ETAGS = "etags"
    private const val KEY_PENDING_SYNC = "pending_sync"

    private fun prefs(context: Context) =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun getEtag(context: Context, syncKey: String): String? {
        val etagsRaw = prefs(context).getString(KEY_ETAGS, "{}") ?: "{}"
        val etags = JSONObject(etagsRaw)
        return etags.optString(syncKey, null)
    }

    fun saveEtag(context: Context, syncKey: String, etag: String) {
        val etagsRaw = prefs(context).getString(KEY_ETAGS, "{}") ?: "{}"
        val etags = JSONObject(etagsRaw)
        etags.put(syncKey, etag)
        prefs(context).edit().putString(KEY_ETAGS, etags.toString()).apply()
    }

    fun enqueue(
        context: Context,
        endpoint: String,
        method: String,
        payloadJson: String,
        createdAt: Long = System.currentTimeMillis()
    ): PendingSyncItem {
        val item = PendingSyncItem(
            id = java.util.UUID.randomUUID().toString(),
            endpoint = endpoint,
            method = method.uppercase(),
            payloadJson = payloadJson,
            createdAt = createdAt,
            retryCount = 0,
            nextRetryAt = createdAt,
        )

        val queue = readQueue(context).toMutableList()
        queue.add(item)
        writeQueue(context, queue)
        return item
    }

    fun readQueue(context: Context): List<PendingSyncItem> {
        val raw = prefs(context).getString(KEY_PENDING_SYNC, "[]") ?: "[]"
        val array = JSONArray(raw)
        val result = mutableListOf<PendingSyncItem>()

        for (i in 0 until array.length()) {
            val obj = array.optJSONObject(i) ?: continue
            result.add(
                PendingSyncItem(
                    id = obj.optString("id"),
                    endpoint = obj.optString("endpoint"),
                    method = obj.optString("method", "POST"),
                    payloadJson = obj.optString("payloadJson", "{}"),
                    createdAt = obj.optLong("createdAt", 0L),
                    retryCount = obj.optInt("retryCount", 0),
                    nextRetryAt = obj.optLong("nextRetryAt", 0L),
                )
            )
        }

        return result
    }

    fun removeById(context: Context, id: String) {
        val queue = readQueue(context)
            .filterNot { it.id == id }
        writeQueue(context, queue)
    }

    fun bumpRetry(context: Context, id: String) {
        val now = System.currentTimeMillis()
        val queue = readQueue(context).map { item ->
            if (item.id != id) return@map item
            val nextCount = item.retryCount + 1
            val delayMs = computeBackoff(nextCount)
            item.copy(
                retryCount = nextCount,
                nextRetryAt = now + delayMs,
            )
        }
        writeQueue(context, queue)
    }

    fun pruneOld(context: Context, retentionDays: Int = 90) {
        val cutoff = System.currentTimeMillis() - retentionDays * 24L * 60L * 60L * 1000L
        val queue = readQueue(context).filter { it.createdAt >= cutoff }
        writeQueue(context, queue)
    }

    private fun writeQueue(context: Context, queue: List<PendingSyncItem>) {
        val array = JSONArray()
        queue.forEach { item ->
            val obj = JSONObject()
                .put("id", item.id)
                .put("endpoint", item.endpoint)
                .put("method", item.method)
                .put("payloadJson", item.payloadJson)
                .put("createdAt", item.createdAt)
                .put("retryCount", item.retryCount)
                .put("nextRetryAt", item.nextRetryAt)
            array.put(obj)
        }

        prefs(context).edit().putString(KEY_PENDING_SYNC, array.toString()).apply()
    }

    private fun computeBackoff(retryCount: Int): Long {
        return when (retryCount) {
            1 -> 60_000L
            2 -> 5 * 60_000L
            3 -> 15 * 60_000L
            else -> 60 * 60_000L
        }
    }
}
