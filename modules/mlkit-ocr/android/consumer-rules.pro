# ML Kit 글자 인식은 내부에서 리플렉션으로 부품을 찾는다. R8 이 지우거나 이름을 바꾸면
# InputImage.fromBitmap 에서 'getClass() on a null object reference' 가 난다 (테스트 앱 5).
-keep class com.google.mlkit.** { *; }
-keep class com.google.android.gms.internal.mlkit_vision_** { *; }
-keep class com.google.android.gms.internal.mlkit_common.** { *; }
-keep class com.google.firebase.components.** { *; }
-keep class com.google.android.datatransport.** { *; }
-keep class expo.modules.mlkitocr.** { *; }
-dontwarn com.google.mlkit.**
