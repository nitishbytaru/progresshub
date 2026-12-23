package space.progresshub.app

import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool
import android.util.Log
import android.view.WindowManager
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import space.progresshub.specs.NativeSoundsSpec

/** The two switch sounds, and keeping the screen on during a timed hold. The sounds follow the media volume, music keeps playing, and silent or vibrate mutes them. */
class SoundsModule(context: ReactApplicationContext) : NativeSoundsSpec(context) {
  private val audio = context.getSystemService(AudioManager::class.java)
  private val pool =
      SoundPool.Builder()
          .setMaxStreams(2)
          .setAudioAttributes(
              AudioAttributes.Builder()
                  .setUsage(AudioAttributes.USAGE_GAME)
                  .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                  .build())
          .build()
  // Loaded up front so the first switch is in time with its animation.
  private val clips =
      mapOf("to_fit" to pool.load(context, R.raw.to_fit, 1), "to_x" to pool.load(context, R.raw.to_x, 1))

  override fun play(name: String) {
    // The media volume ignores silent and vibrate, so check them here.
    if (audio.ringerMode != AudioManager.RINGER_MODE_NORMAL) return
    val stream = clips[name]?.let { pool.play(it, 1f, 1f, 1, 0, 1f) } ?: 0
    if (stream == 0) Log.w("Sounds", "$name did not start")
  }

  override fun keepAwake(on: Boolean) {
    val activity = reactApplicationContext.currentActivity ?: return
    activity.runOnUiThread {
      if (on) activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }
  }

  override fun invalidate() {
    pool.release()
    super.invalidate()
  }
}

class SoundsPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == NativeSoundsSpec.NAME) SoundsModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(NativeSoundsSpec.NAME to ReactModuleInfo(NativeSoundsSpec.NAME, NativeSoundsSpec.NAME, false, false, false, true))
  }
}
