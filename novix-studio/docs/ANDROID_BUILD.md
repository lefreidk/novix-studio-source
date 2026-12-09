# NOVIX Studio — Android APK Build Guide

NOVIX Studio uses **Ionic Capacitor** to package the mobile-first React/TypeScript web studio into a native installable Android `.apk`.

## Prerequisites

- Node.js 24+ (required by Capacitor 9 CLI; web studio runs on Node 22+)
- JDK 17+
- Android SDK (API Level 34+ recommended) via Android Studio or command-line tools

## 1. Build the Web Studio Bundle

```bash
npm install
npm run build
```

## 2. Initialize & Sync Android Project

If the `android/` directory has not been generated yet:

```bash
npx cap add android
```

Sync the compiled `dist/` bundle and native plugins (`@capacitor/filesystem`, `@capacitor/share`, `@capacitor/status-bar`):

```bash
npm run cap:sync
```

## 3. Configure Android Permissions & Cleartext (Local LLMs)

If connecting to local LAN AI servers (e.g., `http://192.168.1.x:11434/v1` for Ollama), ensure `android/app/src/main/AndroidManifest.xml` includes:

```xml
<uses-permission android:name="android.permission.INTERNET" />
```

And `android:usesCleartextTraffic="true"` on `<application>` for local HTTP endpoints.

## 4. Compile the Installable APK

From the `android/` directory:

```bash
cd android
./gradlew assembleDebug
```

The installable debug APK will be written to:

`android/app/build/outputs/apk/debug/app-debug.apk`

Install onto a connected Android device via ADB:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

For Play Store or signed release distribution, run `./gradlew assembleRelease` with your release keystore configured in `android/app/build.gradle`.
