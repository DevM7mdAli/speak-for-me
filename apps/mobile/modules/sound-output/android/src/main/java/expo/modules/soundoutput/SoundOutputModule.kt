package expo.modules.soundoutput

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioManager
import android.os.Build
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Text-to-speech plays on the media stream, so a silent ringer does not affect it. */
private const val STREAM = AudioManager.STREAM_MUSIC

class SoundOutputModule : Module() {
  private var receiver: BroadcastReceiver? = null

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val audio: AudioManager
    get() = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

  override fun definition() = ModuleDefinition {
    Name("SoundOutput")

    Events("onChange")

    OnStartObserving("onChange") {
      startObserving()
    }

    OnStopObserving("onChange") {
      stopObserving()
    }

    OnDestroy {
      stopObserving()
    }

    Function("getState") {
      state()
    }

    AsyncFunction("refresh") {
      state()
    }

    AsyncFunction("raise") {
      audio.adjustStreamVolume(STREAM, AudioManager.ADJUST_UNMUTE, 0)
      audio.setStreamVolume(STREAM, audio.getStreamMaxVolume(STREAM), AudioManager.FLAG_SHOW_UI)
      state()
    }
  }

  private fun state(): Map<String, Any> {
    val max = audio.getStreamMaxVolume(STREAM)
    return mapOf(
      // A device with a fixed volume always plays at full level, whatever number it reports.
      "volume" to if (audio.isVolumeFixed || max <= 0) 1.0 else audio.getStreamVolume(STREAM).toDouble() / max,
      "muted" to audio.isStreamMute(STREAM),
      "blocked" to isMediaBlocked()
    )
  }

  /** Do Not Disturb silences media in "total silence", or when its settings do not allow media. */
  private fun isMediaBlocked(): Boolean {
    val notifications = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    return when (notifications.currentInterruptionFilter) {
      NotificationManager.INTERRUPTION_FILTER_NONE -> true
      NotificationManager.INTERRUPTION_FILTER_PRIORITY ->
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
          notifications.consolidatedNotificationPolicy.priorityCategories and
          NotificationManager.Policy.PRIORITY_CATEGORY_MEDIA == 0
      else -> false
    }
  }

  private fun startObserving() {
    if (receiver != null) {
      return
    }
    val newReceiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) {
        sendEvent("onChange", state())
      }
    }
    val filter = IntentFilter().apply {
      // Sent by the system for every volume key press, though not listed in the public API. If it
      // ever stops, the app still reads the level on every phrase and each time it is opened.
      addAction("android.media.VOLUME_CHANGED_ACTION")
      addAction("android.media.STREAM_MUTE_CHANGED_ACTION")
      addAction(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED)
    }
    ContextCompat.registerReceiver(context, newReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
    receiver = newReceiver
  }

  private fun stopObserving() {
    receiver?.let { appContext.reactContext?.unregisterReceiver(it) }
    receiver = null
  }
}
