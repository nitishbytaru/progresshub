package space.progresshub.app

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlin.concurrent.thread
import space.progresshub.specs.NativeFilesSpec

/** Saves an export through Android's own file picker, so the app needs no storage permission. */
class FilesModule(private val context: ReactApplicationContext) : NativeFilesSpec(context), ActivityEventListener {
  private class Job(val files: List<Pair<String, String>>, val promise: Promise)

  private var job: Job? = null

  init {
    context.addActivityEventListener(this)
  }

  override fun saveZip(name: String, names: ReadableArray, texts: ReadableArray, promise: Promise) {
    val activity = context.currentActivity
    if (activity == null || job != null) return promise.reject("busy", "The file picker can't open now")
    job = Job((0 until names.size()).map { names.getString(it).orEmpty() to texts.getString(it).orEmpty() }, promise)
    val pick =
        Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/zip")
            .putExtra(Intent.EXTRA_TITLE, name)
    try {
      activity.startActivityForResult(pick, PICK)
    } catch (e: ActivityNotFoundException) {
      job = null
      promise.reject("no_picker", e)
    }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != PICK) return
    val now = job ?: return
    job = null
    val to = data?.data
    if (resultCode != Activity.RESULT_OK || to == null) return now.promise.resolve(false)
    thread { write(now, to) }
  }

  private fun write(now: Job, to: Uri) {
    try {
      val out = context.contentResolver.openOutputStream(to) ?: throw java.io.IOException("Can't write there")
      ZipOutputStream(out).use { zip ->
        for ((name, text) in now.files) {
          zip.putNextEntry(ZipEntry(name))
          zip.write(text.toByteArray())
          zip.closeEntry()
        }
      }
      now.promise.resolve(true)
    } catch (e: Exception) {
      // Half a file looks like a good one, so take it away again.
      runCatching { DocumentsContract.deleteDocument(context.contentResolver, to) }
      now.promise.reject("write", e)
    }
  }

  override fun onNewIntent(intent: Intent) = Unit

  override fun invalidate() {
    context.removeActivityEventListener(this)
    super.invalidate()
  }

  private companion object {
    const val PICK = 4107
  }
}

class FilesPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == NativeFilesSpec.NAME) FilesModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(NativeFilesSpec.NAME to ReactModuleInfo(NativeFilesSpec.NAME, NativeFilesSpec.NAME, false, false, false, true))
  }
}
