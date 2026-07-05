package com.gestantes.app.data.sync

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.gestantes.app.data.api.RetrofitClient
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

class PendingSyncWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val token = inputData.getString(KEY_AUTH_TOKEN)
        if (token.isNullOrBlank()) {
            return Result.failure()
        }

        val now = System.currentTimeMillis()
        val queue = MobileSyncPrefs.readQueue(applicationContext)
            .sortedBy { it.createdAt }

        if (queue.isEmpty()) return Result.success()

        val client = RetrofitClient.rawClient

        for (item in queue) {
            if (item.nextRetryAt > now) continue

            val url = RetrofitClient.baseUrl + item.endpoint.trimStart('/')
            val mediaType = "application/json; charset=utf-8".toMediaType()
            val body = item.payloadJson.toRequestBody(mediaType)

            val builder = Request.Builder()
                .url(url)
                .addHeader("Accept", "application/json")
                .addHeader("Content-Type", "application/json")
                .addHeader("Authorization", "Bearer $token")

            when (item.method) {
                "POST" -> builder.post(body)
                "PUT" -> builder.put(body)
                "PATCH" -> builder.patch(body)
                "DELETE" -> builder.delete(body)
                else -> builder.post(body)
            }

            val request = builder.build()
            val response = try {
                client.newCall(request).execute()
            } catch (_: Exception) {
                MobileSyncPrefs.bumpRetry(applicationContext, item.id)
                return Result.retry()
            }

            response.use {
                if (it.isSuccessful) {
                    MobileSyncPrefs.removeById(applicationContext, item.id)
                    continue
                }

                // 4xx: payload inválido o conflicto irrecuperable, no repetir indefinidamente.
                if (it.code in 400..499 && it.code != 429) {
                    MobileSyncPrefs.removeById(applicationContext, item.id)
                    continue
                }

                // 429 y 5xx: reintento exponencial.
                MobileSyncPrefs.bumpRetry(applicationContext, item.id)
                return Result.retry()
            }
        }

        MobileSyncPrefs.pruneOld(applicationContext)
        return Result.success()
    }

    companion object {
        const val KEY_AUTH_TOKEN = "auth_token"
    }
}
