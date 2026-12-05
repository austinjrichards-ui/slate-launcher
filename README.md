# Slate

A minimal custom home screen (launcher) for Android tablets: bold clock, ChatGPT/web ask bar,
weather and battery widgets, a dock of favourite apps, and a searchable app drawer.

![Preview](preview.png)

## Install on the tablet

1. Copy `Slate.apk` to the tablet and open it. Allow "Install unknown apps" when asked.
2. Open Slate and tap **Set as home**, then pick Slate. It now opens on every start.
3. To switch back: Slate settings → **Choose default home app** → One UI Home.

## Build

Needs Ubuntu/Debian packages `android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange` and a JDK.

```sh
./build.sh   # produces Slate.apk
```

`build.sh` signs with `slate.keystore` (created on first build, not committed). Keep that file:
updates only install over an existing copy when they are signed with the same key.

## Layout

- `AndroidManifest.xml`, `src/` – the native launcher shell (WebView + bridge for apps, icons,
  location, battery, ChatGPT handoff)
- `assets/index.html` – the whole home screen UI
- `assets/fonts/` – Inter (SIL Open Font License)
