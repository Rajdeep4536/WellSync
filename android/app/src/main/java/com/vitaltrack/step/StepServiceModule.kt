package com.vitaltrack.step

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class StepServiceModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  init {
    StepEventBridge.attach(reactContext)
  }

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
  fun getSteps(promise: Promise) {
    try {
      promise.resolve(StepTrackingService.readTodaySteps(reactContext))
    } catch (e: Exception) {
      promise.reject("STEP_READ_FAILED", e)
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
      StepTrackingService.updateSyncedSteps(reactContext, steps)
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("STEP_SET_STEPS_FAILED", e)
    }
  }
}
