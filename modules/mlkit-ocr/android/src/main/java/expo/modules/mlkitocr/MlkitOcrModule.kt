package expo.modules.mlkitocr

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.korean.KoreanTextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * 기기 안 ML Kit 한국어 글자 인식 (비용 0원).
 * 결과: { width, height, lines: [{ text, frame?: { left, top, width, height } }] }
 */
class MlkitOcrModule : Module() {
  private val recognizer by lazy {
    TextRecognition.getClient(KoreanTextRecognizerOptions.Builder().build())
  }

  override fun definition() = ModuleDefinition {
    Name("MlkitOcr")

    AsyncFunction("recognize") { uri: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.reject("E_CONTEXT", "앱 컨텍스트를 찾을 수 없어요", null)
        return@AsyncFunction
      }
      val image = try {
        InputImage.fromFilePath(context, Uri.parse(uri))
      } catch (e: Exception) {
        promise.reject("E_IMAGE", "사진을 열 수 없어요: ${e.message}", e)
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
}
