package com.vitaltrack.step

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class StepTrackingBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != Intent.ACTION_BOOT_COMPLETED) {
      return
    }
    val prefs = context.getSharedPreferences("wellsync_step_service", Context.MODE_PRIVATE)
    if (prefs.getBoolean("tracking_enabled", false)) {
      StepTrackingService.start(context)
    }
  }
}
