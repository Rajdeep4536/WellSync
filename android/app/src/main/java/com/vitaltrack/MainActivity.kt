package com.vitaltrack

import android.os.Bundle
import androidx.core.view.WindowCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import dev.matinzd.healthconnect.permissions.HealthConnectPermissionDelegate

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // react-native-health-connect requires the permission delegate to be
    // registered BEFORE the activity state restoration completes, otherwise
    // requestPermission crashes with UninitializedPropertyAccessException.
    HealthConnectPermissionDelegate.setPermissionDelegate(this)
    super.onCreate(savedInstanceState)
    // Prevent app content from drawing under system bars on Android edge-to-edge devices.
    WindowCompat.setDecorFitsSystemWindows(window, true)
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "VitalTrack"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
