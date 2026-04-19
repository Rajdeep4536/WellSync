package com.vitaltrack.step

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Bridge module exposing the foreground service and the periodic background
 * sync scheduler to React Native. No step-reading methods — step values come
 * from Health Connect through JS.
 */
class StepServiceModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "StepService"

  @ReactMethod
  fun start(promise: Promise) {
    try {
      StepTrackingService.start(reactContext)
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("STEP_START_FAILED", e)
    }
  }

  @ReactMethod
  fun stop(promise: Promise) {
    try {
      StepTrackingService.stop(reactContext)
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("STEP_STOP_FAILED", e)
    }
  }

  @ReactMethod
  fun isEnabled(promise: Promise) {
    try {
      promise.resolve(StepTrackingService.isEnabled(reactContext))
    } catch (e: Exception) {
      promise.reject("STEP_ENABLED_READ_FAILED", e)
    }
  }

  @ReactMethod
  fun setGoal(goal: Int, promise: Promise) {
    try {
      StepTrackingService.updateGoal(reactContext, goal)
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("STEP_GOAL_FAILED", e)
    }
  }

  @ReactMethod
  fun setSteps(steps: Int, promise: Promise) {
    try {
      StepTrackingService.updateSteps(reactContext, steps)
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("STEP_SET_STEPS_FAILED", e)
    }
  }

  @ReactMethod
  fun schedulePeriodicSync(intervalMinutes: Int, promise: Promise) {
    try {
      StepSyncWorker.schedule(reactContext, intervalMinutes.toLong())
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("STEP_SYNC_SCHEDULE_FAILED", e)
    }
  }

  @ReactMethod
  fun cancelPeriodicSync(promise: Promise) {
    try {
      StepSyncWorker.cancel(reactContext)
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("STEP_SYNC_CANCEL_FAILED", e)
    }
  }
}
