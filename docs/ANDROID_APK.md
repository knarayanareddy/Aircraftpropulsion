# Android APK

The Android shell packages the course as an offline-first WebView app. The lesson pages, models, citations, reader and both bundled PDFs are copied into the APK; no deployed website is required for normal use.

## Build locally

Requirements: JDK 17, Android SDK Platform 35 / Build Tools 35.0.0, and Gradle 8.10.2.

```sh
python3 tools/build_android_assets.py
gradle --no-daemon --console=plain -p android assembleDebug
```

The sideloadable debug APK is written to:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Alternatively, open `android/` in Android Studio after running the asset-staging script, then build the `app` debug variant.

## Install on a phone

Transfer `app-debug.apk` to the phone and open it, or install over USB debugging:

```sh
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Android may ask you to allow installation from that file source. The APK is debug-signed for personal sideloading; it is not a Play Store release build.

## GitHub Actions artifact

The `Build installable Android APK` workflow runs on pushes to the active Arena branch and can also be started manually from the repository's Actions tab. Download the `aircraft-propulsion-android-apk` artifact from a successful run; it contains `app-debug.apk`. Artifacts are retained for 30 days.
