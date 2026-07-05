package com.gestantes.app.data.sync

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.Data
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

object SyncScheduler {

    private const val UNIQUE_WORK_NAME = "mobile_pending_sync"

    fun enqueuePendingAction(
        context: Context,
        endpoint: String,
        method: String,
        payloadJson: String,
        authToken: String,
    ) {
        MobileSyncPrefs.enqueue(
            context = context,
            endpoint = endpoint,
            method = method,
            payloadJson = payloadJson,
        )
        scheduleNow(context, authToken)
    }

    fun scheduleNow(context: Context, authToken: String) {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .setRequiresBatteryNotLow(true)
            .build()

        val inputData = Data.Builder()
            .putString(PendingSyncWorker.KEY_AUTH_TOKEN, authToken)
            .build()

        val request = OneTimeWorkRequestBuilder<PendingSyncWorker>()
            .setConstraints(constraints)
            .setBackoffCriteria(
                BackoffPolicy.EXPONENTIAL,
                1,
                TimeUnit.MINUTES,
            )
            .setInputData(inputData)
            .build()

        WorkManager.getInstance(context).enqueueUniqueWork(
            UNIQUE_WORK_NAME,
            ExistingWorkPolicy.KEEP,
            request,
        )
    }
}
