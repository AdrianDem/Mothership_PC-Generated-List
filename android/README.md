# Flight Ledger for Android

The APK uses the Android system WebView and the same offline interface as the desktop app. The Java activity uses the system file picker for imports and exports. It requires Android 8.0 (API 26) or later and an updated Android System WebView.

## Build from source

Install the JDK 17, Node.js, Python 3, Android SDK Platform 35, and Android SDK Build Tools 36.0.0. Set `ANDROID_SDK_ROOT` to the SDK location, then run from the repository root:

```sh
python android/build.py --keystore /path/to/flight-ledger.p12
```

Set `FLIGHT_LEDGER_KEYSTORE_PASSWORD` in your environment before building. Use the same keystore and key alias for successive releases so Android can install updates over existing copies. Keep the keystore and its password outside the source archive. The build verifies the APK signature and writes the package to `android/build/`; the version comes from the root `VERSION` file.

