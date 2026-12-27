# Spotify's SDK reads and writes its messages by field name.
-keep class com.spotify.** { *; }
# Classes it names but doesn't need: Jackson, which it uses when there's no Gson, and an annotation.
-dontwarn com.fasterxml.jackson.**
-dontwarn com.spotify.base.annotations.**
