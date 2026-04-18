package com.vitaltrack.step

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.util.concurrent.atomic.AtomicReference

/**
 * Bridges step updates from the foreground service (background thread) to the
 * React Native event emitter. Single event channel, atomic context reference,
 * defensive null checks to avoid bridgeless-mode crashes.
 */
object StepEventBridge {
  private const val EVENT_NAME = "StepServiceUpdate"
  private val reactContextRef = AtomicReference<ReactApplicationContext?>(null)

  @JvmStatic
  fun attach(context: ReactApplicationContext) {
    reactContextRef.set(context)
  }

  @JvmStatic
  fun detach() {
    reactContextRef.set(null)
  }

  @JvmStatic
  fun emitStepUpdate(steps: Int, calories: Int) {
    val context = reactContextRef.get() ?: return
    if (!context.hasActiveReactInstance()) {
      return
    }
    try {
      val emitter = context
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        ?: return
      val payload = Arguments.createMap().apply {
        putInt("steps", steps)
        putInt("calories", calories)
      }
      emitter.emit(EVENT_NAME, payload)
    } catch (_: Throwable) {
      // React instance may have been torn down between the null-check and the
      // emit call. Swallow rather than crash the foreground service.
    }
  }
}
