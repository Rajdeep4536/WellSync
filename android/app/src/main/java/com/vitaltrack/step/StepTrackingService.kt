package com.vitaltrack.step

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Build
import android.os.IBinder
import android.text.SpannableString
import android.text.Spanned
import android.text.style.RelativeSizeSpan
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.vitaltrack.R
import java.text.DecimalFormat
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Foreground service whose ONLY responsibility is to host the persistent step
 * notification. It does not read sensors, track steps, or compute anything.
 *
 * The step value comes from JS via `setSteps()` (which corresponds to the
 * authoritative Health Connect read). This keeps the strict rule: a single
 * source of truth. On midnight rollover the stored value is zeroed, and the
 * next Health Connect sync (triggered by WorkManager or the foreground hook)
 * will push the new day's count.
 */
class StepTrackingService : Service() {
  private var cachedLogoBitmap: Bitmap? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel()
    rolloverIfNewDay()
    val steps = readTodaySteps(this)
    val notification = buildNotification(steps)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH)
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
    } catch (e: Throwable) {
      // Android 14+ may throw SecurityException if the activity permission
      // prerequisite for FGS_TYPE_HEALTH isn't granted, and Android 12+ can
      // throw ForegroundServiceStartNotAllowedException when the service is
      // started from the background. Either case: stop quietly rather than
      // crashing the process. The next foreground-initiated start will retry.
      stopSelf()
    }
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
          getPrefs().edit().putInt(KEY_GOAL, newGoal).apply()
          updateNotification(readTodaySteps(this))
        }
        return START_STICKY
      }
      ACTION_UPDATE_STEPS -> {
        val steps = max(0, intent.getIntExtra(EXTRA_STEPS, 0))
        rolloverIfNewDay()
        getPrefs().edit()
          .putInt(KEY_TODAY_STEPS, steps)
          .putString(KEY_LAST_DATE, getTodayKey())
          .apply()
        updateNotification(steps)
        return START_STICKY
      }
      ACTION_START, null -> {
        getPrefs().edit().putBoolean(KEY_ENABLED, true).apply()
        rolloverIfNewDay()
        updateNotification(readTodaySteps(this))
      }
    }
    return START_STICKY
  }

  private fun rolloverIfNewDay() {
    val prefs = getPrefs()
    val today = getTodayKey()
    val storedDate = prefs.getString(KEY_LAST_DATE, today) ?: today
    if (storedDate != today) {
      prefs.edit()
        .putString(KEY_LAST_DATE, today)
        .putInt(KEY_TODAY_STEPS, 0)
        .apply()
    }
  }

  private fun getPrefs() = getSharedPreferences(PREFS, Context.MODE_PRIVATE)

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
      // Emoji is rendered slightly larger than the number so it reads at a
      // glance, but kept modest so the single-row height stays under the
      // notification's collapsed-view budget (progress bar must still fit).
      setSpan(RelativeSizeSpan(1.25f), 0, emojiEnd, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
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
    private const val KEY_LAST_DATE = "last_date"
    private const val KEY_TODAY_STEPS = "today_steps"
    private const val KEY_ENABLED = "tracking_enabled"
    private const val KEY_GOAL = "step_goal"
    private const val DEFAULT_GOAL = 8000

    const val ACTION_START = "com.vitaltrack.action.STEP_TRACKING_START"
    const val ACTION_STOP = "com.vitaltrack.action.STEP_TRACKING_STOP"
    const val ACTION_UPDATE_GOAL = "com.vitaltrack.action.STEP_UPDATE_GOAL"
    const val ACTION_UPDATE_STEPS = "com.vitaltrack.action.STEP_UPDATE_STEPS"
    const val EXTRA_GOAL = "extra_goal"
    const val EXTRA_STEPS = "extra_steps"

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

      if (prefs.getBoolean(KEY_ENABLED, false)) {
        val intent = Intent(context, StepTrackingService::class.java).apply {
          action = ACTION_UPDATE_GOAL
          putExtra(EXTRA_GOAL, goal)
        }
        context.startService(intent)
      }
    }

    fun updateSteps(context: Context, steps: Int) {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val safeSteps = max(0, steps)
      val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
      prefs.edit()
        .putInt(KEY_TODAY_STEPS, safeSteps)
        .putString(KEY_LAST_DATE, today)
        .apply()

      if (prefs.getBoolean(KEY_ENABLED, false)) {
        val intent = Intent(context, StepTrackingService::class.java).apply {
          action = ACTION_UPDATE_STEPS
          putExtra(EXTRA_STEPS, safeSteps)
        }
        context.startService(intent)
      }
    }

    fun readTodaySteps(context: Context): Int {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
      val storedDate = prefs.getString(KEY_LAST_DATE, today) ?: today
      if (storedDate != today) {
        prefs.edit()
          .putString(KEY_LAST_DATE, today)
          .putInt(KEY_TODAY_STEPS, 0)
          .apply()
        return 0
      }
      return max(0, prefs.getInt(KEY_TODAY_STEPS, 0))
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
