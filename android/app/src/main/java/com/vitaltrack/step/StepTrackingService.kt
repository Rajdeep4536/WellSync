package com.vitaltrack.step

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.core.content.ContextCompat
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.IBinder
import android.text.SpannableString
import android.text.Spanned
import android.text.style.RelativeSizeSpan
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import com.vitaltrack.R
import java.text.DecimalFormat
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

class StepTrackingService : Service(), SensorEventListener {
  private var sensorManager: SensorManager? = null
  private var stepCounterSensor: Sensor? = null
  private var cachedLogoBitmap: Bitmap? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel()
    val currentSteps = readTodaySteps(this)
    startForeground(NOTIFICATION_ID, buildNotification(currentSteps))
    sensorManager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
    stepCounterSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> {
        stopSelf()
        return START_NOT_STICKY
      }
      ACTION_UPDATE_GOAL -> {
        val newGoal = intent.getIntExtra(EXTRA_GOAL, DEFAULT_GOAL)
        if (newGoal > 0) {
          getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putInt(KEY_GOAL, newGoal)
            .apply()
          updateNotification(readTodaySteps(this))
        }
        return START_STICKY
      }
      ACTION_UPDATE_SYNCED_STEPS -> {
        val syncedSteps = max(0, intent.getIntExtra(EXTRA_SYNCED_STEPS, readTodaySteps(this)))
        getSharedPreferences(PREFS, Context.MODE_PRIVATE)
          .edit()
          .putInt(KEY_SYNCED_TODAY_STEPS, syncedSteps)
          .apply()
        updateNotification(readTodaySteps(this))
        return START_STICKY
      }
      ACTION_START, null -> {
        getSharedPreferences(PREFS, Context.MODE_PRIVATE)
          .edit()
          .putBoolean(KEY_ENABLED, true)
          .apply()
        registerSensor()
      }
    }
    return START_STICKY
  }

  override fun onDestroy() {
    sensorManager?.unregisterListener(this)
    super.onDestroy()
  }

  override fun onSensorChanged(event: SensorEvent?) {
    val sensorTotal = event?.values?.firstOrNull()?.toInt() ?: return
    if (sensorTotal < 0) return

    val prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val today = getTodayKey()
    val lastDate = prefs.getString(KEY_LAST_DATE, today) ?: today
    var baseline = prefs.getInt(KEY_BASELINE, sensorTotal)
    val lastSensor = prefs.getInt(KEY_LAST_SENSOR, sensorTotal)
    var preResetOffset = prefs.getInt(KEY_PRE_RESET_OFFSET, 0)
    val lastEmitted = prefs.getInt(KEY_LAST_EMITTED, -1)

    if (lastDate != today) {
      // New day: archive nothing, reset everything cleanly. Do NOT decrement
      // based on a stale prior-day baseline.
      baseline = sensorTotal
      preResetOffset = 0
    } else if (sensorTotal < lastSensor || sensorTotal < baseline) {
      // Sensor counter reset (device reboot). Preserve the steps we had
      // accumulated today by folding them into preResetOffset, then rebase.
      val priorToday = max(0, lastSensor - baseline) + preResetOffset
      preResetOffset = priorToday
      baseline = sensorTotal
    } else {
      // Glitch filter: single-tick jumps over MAX_DELTA_PER_TICK are almost
      // certainly sensor noise, not real walking. Drop them silently.
      val delta = sensorTotal - lastSensor
      if (lastEmitted >= 0 && delta in 1..Int.MAX_VALUE && delta > MAX_DELTA_PER_TICK) {
        prefs.edit().putInt(KEY_LAST_SENSOR, sensorTotal).apply()
        return
      }
    }

    val todaySteps = max(0, sensorTotal - baseline) + preResetOffset
    val syncedSteps = prefs.getInt(KEY_SYNCED_TODAY_STEPS, 0)
    val mergedTodaySteps = max(todaySteps, syncedSteps)

    prefs.edit()
      .putInt(KEY_BASELINE, baseline)
      .putInt(KEY_LAST_SENSOR, sensorTotal)
      .putInt(KEY_TODAY_STEPS, todaySteps)
      .putInt(KEY_PRE_RESET_OFFSET, preResetOffset)
      .putString(KEY_LAST_DATE, today)
      .apply()

    // Persistent dedupe so service restarts don't fire spurious events.
    if (mergedTodaySteps == lastEmitted) {
      return
    }
    prefs.edit().putInt(KEY_LAST_EMITTED, mergedTodaySteps).apply()

    updateNotification(mergedTodaySteps)
    StepEventBridge.emitStepUpdate(mergedTodaySteps, caloriesFromSteps(mergedTodaySteps))
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

  private fun registerSensor() {
    val sensor = stepCounterSensor ?: return
    sensorManager?.registerListener(this, sensor, SensorManager.SENSOR_DELAY_NORMAL)
  }

  private fun updateNotification(steps: Int) {
    val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    manager.notify(NOTIFICATION_ID, buildNotification(steps))
  }

  private fun buildNotification(steps: Int): Notification {
    val calories = caloriesFromSteps(steps)
    val goal = readGoal(this)
    val progressPercent = if (goal > 0) min(100, (steps * 100) / goal) else 0
    val numberFormat = NumberFormat.getNumberInstance(Locale.US)
    val caloriesFormat = DecimalFormat("0.#")

    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
    val contentIntent = PendingIntent.getActivity(
      this,
      11,
      launchIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    val customView = RemoteViews(packageName, R.layout.notification_step_tracker).apply {
      setTextViewText(
        R.id.notif_steps_value,
        buildMetricText("👟", numberFormat.format(steps)),
      )
      setTextViewText(
        R.id.notif_calories_value,
        buildMetricText("🔥", caloriesFormat.format(calories)),
      )
      val visibleProgress = if (steps > 0) max(6, progressPercent) else 0
      setProgressBar(R.id.notif_progress, 100, visibleProgress, false)
      setOnClickPendingIntent(R.id.notificationRoot, contentIntent)
    }

    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_notif_steps)
      .setColor(0xFF3A59F0.toInt())
      .setColorized(false)
      .setLargeIcon(renderAppLogoBitmap())
      .setContentTitle("WellSync - Smart Health Tracker")
      .setContentText("${numberFormat.format(steps)} steps")
      .setSubText(null)
      .setWhen(System.currentTimeMillis())
      .setCustomContentView(customView)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .setContentIntent(contentIntent)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setShowWhen(true)
      .build()
  }

  private fun renderAppLogoBitmap(): Bitmap {
    cachedLogoBitmap?.let { return it }
    val size = 512
    val drawable = ContextCompat.getDrawable(this, R.drawable.ic_app_logo)!!
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    drawable.setBounds(0, 0, size, size)
    drawable.draw(canvas)
    cachedLogoBitmap = bitmap
    return bitmap
  }

  private fun buildMetricText(emoji: String, value: String): SpannableString {
    val text = "$emoji $value"
    val emojiEnd = emoji.length
    return SpannableString(text).apply {
      // Keep emphasis while avoiding vertical clipping in compact notification layouts.
      setSpan(RelativeSizeSpan(1.2f), 0, emojiEnd, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      setSpan(RelativeSizeSpan(1.0f), emojiEnd + 1, text.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    }
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      return
    }
    val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Step Tracking",
      NotificationManager.IMPORTANCE_LOW,
    ).apply {
      description = "Shows your live step count"
      setShowBadge(false)
    }
    manager.createNotificationChannel(channel)
  }

  companion object {
    private const val CHANNEL_ID = "wellsync_step_tracking"
    private const val NOTIFICATION_ID = 1011
    private const val PREFS = "wellsync_step_service"
    private const val KEY_BASELINE = "baseline_steps"
    private const val KEY_LAST_SENSOR = "last_sensor"
    private const val KEY_LAST_DATE = "last_date"
    private const val KEY_TODAY_STEPS = "today_steps"
    private const val KEY_PRE_RESET_OFFSET = "pre_reset_offset"
    private const val KEY_LAST_EMITTED = "last_emitted"
    private const val KEY_SYNCED_TODAY_STEPS = "synced_today_steps"
    private const val KEY_ENABLED = "tracking_enabled"
    private const val KEY_GOAL = "step_goal"
    private const val DEFAULT_GOAL = 8000
    // Cap on plausible steps between two sensor callbacks (~1s apart). Real
    // walking caps out around 3-4 steps/sec; 1000 is an outrageous outlier.
    private const val MAX_DELTA_PER_TICK = 1000

    const val ACTION_START = "com.vitaltrack.action.STEP_TRACKING_START"
    const val ACTION_STOP = "com.vitaltrack.action.STEP_TRACKING_STOP"
    const val ACTION_UPDATE_GOAL = "com.vitaltrack.action.STEP_UPDATE_GOAL"
    const val ACTION_UPDATE_SYNCED_STEPS = "com.vitaltrack.action.STEP_UPDATE_SYNCED_STEPS"
    const val EXTRA_GOAL = "extra_goal"
    const val EXTRA_SYNCED_STEPS = "extra_synced_steps"

    fun start(context: Context) {
      val intent = Intent(context, StepTrackingService::class.java).apply {
        action = ACTION_START
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
    }

    fun stop(context: Context) {
      val intent = Intent(context, StepTrackingService::class.java).apply {
        action = ACTION_STOP
      }
      context.startService(intent)
      context.stopService(Intent(context, StepTrackingService::class.java))
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit()
        .putBoolean(KEY_ENABLED, false)
        .apply()
    }

    fun updateGoal(context: Context, goal: Int) {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      prefs.edit().putInt(KEY_GOAL, goal).apply()

      // If service is running, send intent to refresh notification
      if (prefs.getBoolean(KEY_ENABLED, false)) {
        val intent = Intent(context, StepTrackingService::class.java).apply {
          action = ACTION_UPDATE_GOAL
          putExtra(EXTRA_GOAL, goal)
        }
        context.startService(intent)
      }
    }

    fun updateSyncedSteps(context: Context, steps: Int) {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val safeSteps = max(0, steps)
      prefs.edit().putInt(KEY_SYNCED_TODAY_STEPS, safeSteps).apply()

      if (prefs.getBoolean(KEY_ENABLED, false)) {
        val intent = Intent(context, StepTrackingService::class.java).apply {
          action = ACTION_UPDATE_SYNCED_STEPS
          putExtra(EXTRA_SYNCED_STEPS, safeSteps)
        }
        context.startService(intent)
      }
    }

    fun readTodaySteps(context: Context): Int {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val today = getTodayKey()
      val storedDate = prefs.getString(KEY_LAST_DATE, today) ?: today
      if (storedDate != today) {
        // Midnight rollover: reset all per-day counters. Baseline will be
        // re-established on the next sensor tick.
        prefs.edit()
          .putString(KEY_LAST_DATE, today)
          .putInt(KEY_TODAY_STEPS, 0)
          .putInt(KEY_SYNCED_TODAY_STEPS, 0)
          .putInt(KEY_PRE_RESET_OFFSET, 0)
          .putInt(KEY_LAST_EMITTED, -1)
          .apply()
        return 0
      }
      return max(
        max(0, prefs.getInt(KEY_TODAY_STEPS, 0)),
        max(0, prefs.getInt(KEY_SYNCED_TODAY_STEPS, 0)),
      )
    }

    fun readGoal(context: Context): Int {
      return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .getInt(KEY_GOAL, DEFAULT_GOAL)
    }

    fun isEnabled(context: Context): Boolean {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      return prefs.getBoolean(KEY_ENABLED, true)
    }

    private fun getTodayKey(): String =
      SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    fun caloriesFromSteps(steps: Int): Int = (steps * 0.04f).roundToInt()
  }
}
