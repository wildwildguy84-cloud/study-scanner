package expo.modules.mlkitocr

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.graphics.Rect
import android.media.ExifInterface
import android.net.Uri
import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.TranslatorOptions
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
 * 결과: { width, height, lines: [{ text, frame?, words?: [{ text, frame, ink, inkL, sat, conf }] }] }
 *
 * words[].ink: 글자 획이 바탕보다 얼마나 진한지 (0~1). 인쇄 글씨는 진하고(0.6~0.85),
 * 연필 손글씨는 흐리다(0.25~0.5). JS 쪽(src/ocr/hand.ts)이 한 장 안에서 두 무리로 나눠 손글씨를 찾는다.
 *
 * 사진은 InputImage.fromFilePath 대신 직접 읽는다.
 * (fromFilePath 가 일부 기기·경로에서 null 오류를 내서, 직접 읽고 크기를 줄인 뒤 넘긴다)
 */
class MlkitOcrModule : Module() {
  private val recognizer by lazy {
    TextRecognition.getClient(KoreanTextRecognizerOptions.Builder().build())
  }

  // 기기 안 영어→한국어 번역 (테스트 앱 9부터). 처음 한 번 번역 자료(약 30MB)를 받고, 그 뒤로는 인터넷 없이 된다.
  private val translator by lazy {
    Translation.getClient(
      TranslatorOptions.Builder()
        .setSourceLanguage(TranslateLanguage.ENGLISH)
        .setTargetLanguage(TranslateLanguage.KOREAN)
        .build()
    )
  }

  // 긴 변 기준 최대 크기. 이보다 크면 줄여서 메모리 부족을 막는다.
  private val maxSide = 3000

  override fun definition() = ModuleDefinition {
    Name("MlkitOcr")

    AsyncFunction("translate") { text: String, promise: Promise ->
      translator.downloadModelIfNeeded(DownloadConditions.Builder().build())
        .continueWithTask { task ->
          if (!task.isSuccessful) throw task.exception ?: Exception("번역 자료를 받지 못했어요")
          translator.translate(text)
        }
        .addOnSuccessListener { out -> promise.resolve(out) }
        .addOnFailureListener { e -> promise.reject("E_TRANSLATE", e.message ?: "번역에 실패했어요", e) }
    }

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
      val bitmap = try {
        upright(loaded.first, loaded.second)
      } catch (e: Throwable) {
        loaded.first
      }
      val rotation = if (bitmap === loaded.first) loaded.second else 0

      val image = try {
        InputImage.fromBitmap(bitmap, rotation)
      } catch (e: Throwable) {
        promise.reject("E_IMAGE", "사진 변환 실패: ${e.message ?: e.javaClass.simpleName}", e)
        return@AsyncFunction
      }

      recognizer.process(image)
        .addOnSuccessListener { text ->
          val lines = ArrayList<Map<String, Any>>()
          for ((bi, block) in text.textBlocks.withIndex()) {
            for (line in block.lines) {
              val item = HashMap<String, Any>()
              item["text"] = line.text
              item["block"] = bi // 테스트 앱 9부터: 문단(블록) 번호. 책 페이지는 이 순서대로 읽는다
              val box = line.boundingBox
              if (box != null) {
                item["frame"] = mapOf(
                  "left" to box.left,
                  "top" to box.top,
                  "width" to box.width(),
                  "height" to box.height()
                )
              }
              // 단어마다 글씨 진하기 (손글씨 구분용). 회전이 남아 있으면 좌표가 안 맞으므로 건너뛴다.
              if (rotation == 0) {
                val words = ArrayList<Map<String, Any>>()
                for (el in line.elements) {
                  val b = el.boundingBox ?: continue
                  val w = HashMap<String, Any>()
                  w["text"] = el.text
                  w["frame"] = mapOf("left" to b.left, "top" to b.top, "width" to b.width(), "height" to b.height())
                  val st = inkStats(bitmap, b)
                  if (st != null) {
                    w["ink"] = st[0].toDouble()
                    w["inkL"] = st[1].toDouble()
                    w["sat"] = st[2].toDouble()
                  }
                  val conf = runCatching { el.javaClass.getMethod("getConfidence").invoke(el) as? Float }.getOrNull()
                  if (conf != null) w["conf"] = conf.toDouble()
                  words.add(w)
                }
                if (words.isNotEmpty()) item["words"] = words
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

  /** EXIF 회전을 실제로 적용해 똑바로 세운 비트맵 (글자 위치와 화소 위치를 맞추기 위해) */
  private fun upright(src: Bitmap, rotation: Int): Bitmap {
    if (rotation == 0) return src
    val m = Matrix().apply { postRotate(rotation.toFloat()) }
    val out = Bitmap.createBitmap(src, 0, 0, src.width, src.height, m, true)
    if (out !== src) src.recycle()
    return out
  }

  /**
   * 상자 안 화소로 글씨 진하기를 잰다. [ink, inkL, sat]
   *  bg   = 밝은 쪽 85% 지점 밝기 (종이)
   *  inkL = 가장 어두운 12% 화소의 평균 밝기 (획)
   *  ink  = (bg - inkL) / bg   — 진할수록 1에 가깝다
   *  sat  = 획 화소의 채도 평균 (빨간 펜·파란 펜 구분용)
   */
  private fun inkStats(bmp: Bitmap, box: Rect): FloatArray? {
    val l = box.left.coerceIn(0, bmp.width - 1)
    val t = box.top.coerceIn(0, bmp.height - 1)
    val r = box.right.coerceIn(l + 1, bmp.width)
    val b = box.bottom.coerceIn(t + 1, bmp.height)
    val w = r - l
    val h = b - t
    if (w < 3 || h < 3) return null
    // 화소를 최대 약 3000개만 골라 본다 (속도)
    val step = maxOf(1, Math.sqrt((w * h) / 3000.0).toInt())
    val lums = ArrayList<Int>()
    val sats = ArrayList<Float>()
    val row = IntArray(w)
    var y = t
    while (y < b) {
      bmp.getPixels(row, 0, w, l, y, w, 1)
      var x = 0
      while (x < w) {
        val c = row[x]
        val rr = (c shr 16) and 0xff
        val gg = (c shr 8) and 0xff
        val bb = c and 0xff
        lums.add((rr * 299 + gg * 587 + bb * 114) / 1000)
        val mx = maxOf(rr, gg, bb)
        val mn = minOf(rr, gg, bb)
        sats.add(if (mx == 0) 0f else (mx - mn).toFloat() / mx)
        x += step
      }
      y += step
    }
    if (lums.size < 12) return null
    val idx = lums.indices.sortedBy { lums[it] }
    val bg = lums[idx[(idx.size * 0.85).toInt().coerceAtMost(idx.size - 1)]].toFloat()
    val n = maxOf(3, (idx.size * 0.12).toInt())
    var sumL = 0f
    var sumS = 0f
    for (k in 0 until n) {
      sumL += lums[idx[k]]
      sumS += sats[idx[k]]
    }
    val inkL = sumL / n
    val ink = if (bg <= 1f) 0f else ((bg - inkL) / bg).coerceIn(0f, 1f)
    return floatArrayOf(ink, inkL / 255f, sumS / n)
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
