package expo.modules.mlkitocr

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.ExifInterface
import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.korean.KoreanTextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileInputStream
import java.io.IOException
import java.io.InputStream

/**
 * 기기 안 ML Kit 한국어 글자 인식 (비용 0원).
 * 결과: { width, height, lines: [{ text, frame?: { left, top, width, height } }] }
 *
 * 사진은 InputImage.fromFilePath 대신 직접 읽는다.
 * (fromFilePath 가 일부 기기·경로에서 null 오류를 내서, 직접 읽고 크기를 줄인 뒤 넘긴다)
 */
class MlkitOcrModule : Module() {
  private val recognizer by lazy {
    TextRecognition.getClient(KoreanTextRecognizerOptions.Builder().build())
  }

  // 긴 변 기준 최대 크기. 이보다 크면 줄여서 메모리 부족을 막는다.
  private val maxSide = 3000

  override fun definition() = ModuleDefinition {
    Name("MlkitOcr")

    AsyncFunction("recognize") { uri: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.reject("E_CONTEXT", "앱 컨텍스트를 찾을 수 없어요", null)
        return@AsyncFunction
      }

      val loaded = try {
        loadBitmap(context, uri)
      } catch (e: Throwable) {
        promise.reject("E_IMAGE", "사진을 열 수 없어요 (${uri.take(80)}): ${e.message ?: e.javaClass.simpleName}", e)
        return@AsyncFunction
      }
      val bitmap = loaded.first
      val rotation = loaded.second

      val image = try {
        InputImage.fromBitmap(bitmap, rotation)
      } catch (e: Throwable) {
        promise.reject("E_IMAGE", "사진 변환 실패: ${e.message ?: e.javaClass.simpleName}", e)
        return@AsyncFunction
      }

      recognizer.process(image)
        .addOnSuccessListener { text ->
          val lines = ArrayList<Map<String, Any>>()
          for (block in text.textBlocks) {
            for (line in block.lines) {
              val item = HashMap<String, Any>()
              item["text"] = line.text
              val box = line.boundingBox
              if (box != null) {
                item["frame"] = mapOf(
                  "left" to box.left,
                  "top" to box.top,
                  "width" to box.width(),
                  "height" to box.height()
                )
              }
              lines.add(item)
            }
          }
          promise.resolve(mapOf("width" to image.width, "height" to image.height, "lines" to lines))
        }
        .addOnFailureListener { e ->
          promise.reject("E_OCR", e.message ?: "글자 인식에 실패했어요", e)
        }
    }
  }

  /** file://, 일반 경로, content:// 모두 연다. */
  private fun openStream(context: Context, uriStr: String): InputStream {
    val uri = Uri.parse(uriStr)
    return when (uri.scheme) {
      null, "", "file" -> FileInputStream(File(uri.path ?: uriStr))
      else -> context.contentResolver.openInputStream(uri)
        ?: throw IOException("파일을 열 수 없음")
    }
  }

  /** 사진을 읽어 (필요하면 줄여서) 비트맵과 회전 각도를 돌려준다. */
  private fun loadBitmap(context: Context, uriStr: String): Pair<Bitmap, Int> {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    openStream(context, uriStr).use { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
      throw IOException("사진 형식을 읽을 수 없음 (${bounds.outMimeType ?: "알 수 없는 형식"})")
    }

    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / sample > maxSide) sample *= 2

    val opts = BitmapFactory.Options().apply { inSampleSize = sample }
    val bitmap = openStream(context, uriStr).use { BitmapFactory.decodeStream(it, null, opts) }
      ?: throw IOException("사진을 그릴 수 없음 (${bounds.outWidth}x${bounds.outHeight})")

    val rotation = try {
      openStream(context, uriStr).use {
        when (ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
          ExifInterface.ORIENTATION_ROTATE_90 -> 90
          ExifInterface.ORIENTATION_ROTATE_180 -> 180
          ExifInterface.ORIENTATION_ROTATE_270 -> 270
          else -> 0
        }
      }
    } catch (e: Throwable) {
      0
    }
    return bitmap to rotation
  }
}
