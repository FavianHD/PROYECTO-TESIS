package com.gestantes.app.data.sync

import android.content.Context
import okhttp3.Interceptor
import okhttp3.Response

class EtagSyncInterceptor(
    private val appContext: Context,
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val request = chain.request()
        val syncKeyHeader = request.header("X-Sync-Key")
        val syncKey = syncKeyHeader ?: request.url.encodedPath

        val builder = request.newBuilder()
        if (syncKeyHeader != null) {
            builder.removeHeader("X-Sync-Key")
        }

        if (request.method.equals("GET", ignoreCase = true)) {
            val etag = MobileSyncPrefs.getEtag(appContext, syncKey)
            if (!etag.isNullOrBlank()) {
                builder.header("If-None-Match", etag)
            }
        }

        val response = chain.proceed(builder.build())
        val newEtag = response.header("ETag")
        if (!newEtag.isNullOrBlank()) {
            MobileSyncPrefs.saveEtag(appContext, syncKey, newEtag)
        }

        return response
    }
}
