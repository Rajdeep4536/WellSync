package com.vitaltrack.step

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.aggregate.AggregationResult
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.util.concurrent.TimeUnit

/**
 * Periodic background step sync — 100% Kotlin, no headless JS.
 *
 * Why native: HeadlessJsTaskService requires a cold-starting JS VM and a
 * re-initialised Firebase Auth session. Both are unreliable when the app has
 * been force-killed for hours, so the notification stops updating.
 *
 * This worker runs purely on the Android side:
 *   1. Reads today's aggregated steps from Health Connect.
 *   2. Pushes the value into StepTrackingService (SharedPrefs + notification).
 *   3. Fire-and-forgets a merge write to users/{uid}/steps/{date} in Firestore
 *      using the native Firebase SDK (persisted auth survives process death).
 *
 * The user never sees stale data again — as long as WorkManager fires every
 * 15 min (its minimum), the notification and Firestore both stay current even
 * when the JS app has been closed for days.
 */
class StepSyncWorker(
  context: Context,
  params: WorkerParameters,
) : CoroutineWorker(context, params) {

  override suspend fun doWork(): Result {
    return try {
      val steps = readTodayStepsFromHealthConnect() ?: return Result.success()

      // 1) Update the persistent notification immediately.
      StepTrackingService.updateSteps(applicationContext, steps)

      // 2) Mirror into Firestore. Fire-and-forget: the Firestore SDK queues
      //    writes offline and retries on network recovery, so awaiting here
      //    would only delay the worker without improving reliability.
      writeStepsToFirestore(steps)

      Result.success()
    } catch (_: Throwable) {
      // Transient error — let WorkManager retry on the next period.
      Result.retry()
    }
  }

  private suspend fun readTodayStepsFromHealthConnect(): Int? {
    val ctx = applicationContext
    val sdkStatus = HealthConnectClient.getSdkStatus(ctx)
    if (sdkStatus != HealthConnectClient.SDK_AVAILABLE) {
      return null
    }

    val client = try {
      HealthConnectClient.getOrCreate(ctx)
    } catch (_: Throwable) {
      return null
    }

    val readPermission = HealthPermission.getReadPermission(StepsRecord::class)
    val granted = try {
      client.permissionController.getGrantedPermissions()
    } catch (_: Throwable) {
      return null
    }
    if (!granted.contains(readPermission)) {
      return null
    }

    val zone = ZoneId.systemDefault()
    val startOfToday = LocalDate.now(zone).atStartOfDay(zone).toInstant()
    val now = Instant.now()

    val response: AggregationResult = client.aggregate(
      AggregateRequest(
        metrics = setOf(StepsRecord.COUNT_TOTAL),
        timeRangeFilter = TimeRangeFilter.between(startOfToday, now),
      ),
    )

    val total = response[StepsRecord.COUNT_TOTAL] ?: 0L
    return total.coerceAtLeast(0L).toInt()
  }

  private fun writeStepsToFirestore(steps: Int) {
    val uid = FirebaseAuth.getInstance().currentUser?.uid ?: return
    val dateKey = LocalDate.now(ZoneId.systemDefault()).toString()
    val payload = mapOf(
      "date" to dateKey,
      "steps" to steps,
      "updatedAt" to com.google.firebase.firestore.FieldValue.serverTimestamp(),
    )
    FirebaseFirestore.getInstance()
      .collection("users").document(uid)
      .collection("steps").document(dateKey)
      .set(payload, SetOptions.merge())
  }

  companion object {
    const val WORK_NAME = "wellsync_step_sync_periodic"

    fun schedule(context: Context, intervalMinutes: Long) {
      val safeInterval = intervalMinutes.coerceAtLeast(15L)
      val constraints = Constraints.Builder()
        .setRequiredNetworkType(NetworkType.CONNECTED)
        .build()

      val request = PeriodicWorkRequestBuilder<StepSyncWorker>(
        safeInterval,
        TimeUnit.MINUTES,
      )
        .setConstraints(constraints)
        .build()

      WorkManager.getInstance(context).enqueueUniquePeriodicWork(
        WORK_NAME,
        ExistingPeriodicWorkPolicy.UPDATE,
        request,
      )
    }

    fun cancel(context: Context) {
      WorkManager.getInstance(context).cancelUniqueWork(WORK_NAME)
    }
  }
}
