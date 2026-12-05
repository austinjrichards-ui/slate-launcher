# Slate

A custom home screen (launcher) for Android tablets with an iPad-style layout: home pages with
resizable widgets (clock, weather, calendar, music, photos, battery), folders, a dock, a taskbar over
other apps, an App Library,
jiggle-to-edit, search (apps, ChatGPT, web), a lock screen, and pull-down Notification Center and
Control Center with a Recent Apps view, Smart Stack widgets, search that also does maths, contacts and
settings, Default, Dark or Tinted icons, notification badges, app quick actions, an App Library sorted
into categories, StandBy while charging, Focus modes, in portrait or landscape, with Dark, Light or
Auto (sunset) themes, your own photo as wallpaper, and adjustable icon size and grid. All artwork is original;
app icons come from the device.

![Preview](preview.png)

## Install on the tablet

1. Copy `Slate.apk` to the tablet and open it. Allow "Install unknown apps" when asked.
2. Open Slate and tap **Set**, then pick Slate. It now opens on every start.
3. Pull down from the top left for Notification Center, top right for Control Center,
   anywhere else for search. Long-press an icon or widget to edit; drag one app onto another to
   make a folder; tap **+** while editing to add a widget.
4. For notifications and music controls, allow notification access (Settings sheet).
   If the switch is greyed out: App info → ⋮ → **Allow restricted settings**, then retry.
5. The lock screen shows when you wake the tablet from the Home Screen. Your PIN, fingerprint or
   face unlock still applies; turn it off in Settings → Lock Screen.
6. Wallpaper, icon size, icons per row and app names: Settings sheet → Appearance and Icons & Grid.
7. Recent apps (Control Center's Recent Apps button) need Usage Access:
   Settings sheet → Permissions → Usage Access. Android shares only which apps were used and when,
   not live previews.
8. Search finds contacts once you allow Contacts access (tap the prompt in Search, or Settings sheet →
   Permissions). Type a sum such as 12*7 or 15% of 80 to get the answer.
9. Long-press a Smart Stack → Edit Stack to choose its widgets; swipe up or down on it to flip.
10. Red badges show unread notification counts (needs notification access). Long-press an app for its
    quick actions, such as New Tab or Compose; these appear only while Slate is the default home.
11. The App Library (swipe past the last page) groups apps into Suggestions, Recently Added and
    categories. Tap a group's small icons to see all of it.
12. StandBy: put the tablet on charge in landscape and leave it for 30 seconds. Swipe sideways for
    widgets, a photo or a big clock. It turns red at night. Turn it off in Settings → StandBy.
13. Taskbar in other apps: Samsung's taskbar only works with One UI Home, so Slate has its own. Settings
    sheet → Taskbar → Taskbar in Apps, then allow "Display over other apps". It shows your Dock apps (and
    recent apps) above Back and Home; tap or swipe up the small bar to open it, or turn off Hide Until
    Needed to keep it on screen (it then covers the bottom of apps). If DeX is on, apps open in windows;
    tap **Turn Off** on the Home Screen banner. Slate opens Samsung's DeX switch if the tablet allows it;
    otherwise swipe down twice and tap the DeX tile.
14. Focus: Control Center → Focus. Each mode can turn on Do Not Disturb, hide apps, change the
    wallpaper and start on a schedule (tap a mode's slider button). Do Not Disturb needs access:
    Settings sheet → Permissions.
15. To switch back: Settings sheet → **Default Home App** → One UI Home.

## Build

Needs Ubuntu/Debian packages `android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange` and a JDK.

```sh
./build.sh   # produces Slate.apk
```

`build.sh` signs with `slate.keystore` (kept in this private repo). Keep that file:
updates only install over an existing copy when they are signed with the same key.

## Layout

- `AndroidManifest.xml`, `src/` – the native launcher shell (WebView + bridge for apps, icons,
  location, battery, ChatGPT handoff, notifications, media, quick controls)
- `assets/index.html`, `app.css`, `app.js` – the home screen UI
- `assets/fonts/` – Inter (SIL Open Font License)
