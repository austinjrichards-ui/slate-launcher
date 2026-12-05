package app.slate.home;

import android.Manifest;
import android.app.Activity;
import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.util.DisplayMetrics;
import java.io.File;
import java.io.FileOutputStream;
import java.util.HashSet;
import java.util.Set;
import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.bluetooth.BluetoothAdapter;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.database.Cursor;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.os.PowerManager;
import android.provider.CalendarContract;
import android.provider.ContactsContract;
import java.io.InputStream;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.pm.LauncherApps;
import android.content.pm.ApplicationInfo;
import android.os.UserHandle;
import android.graphics.Rect;
import android.view.WindowManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.BatteryManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {
    private static final int REQ_LOC = 7;
    private static final int REQ_PERM = 8;
    private static final int REQ_WALL = 9;
    private static final String CHATGPT = "com.openai.chatgpt";

    static volatile MainActivity current;

    private WebView web;
    private SharedPreferences prefs;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Map<String, String> iconCache = new HashMap<String, String>();
    private final Map<String, String> glyphCache = new HashMap<String, String>();
    private BroadcastReceiver pkgReceiver, batReceiver, ctlReceiver, lockReceiver;
    private boolean lockEnabled = true;
    private boolean foreground;
    private boolean lightBars;
    private String pendingPerm;
    private volatile String batteryJson = "{\"level\":-1,\"charging\":false}";
    private boolean locDone;

    private boolean hideStatus = false;
    private float insetTop, insetBottom;

    private String torchId;
    private volatile boolean torchOn;

    private MediaSessionManager msm;
    private MediaSessionManager.OnActiveSessionsChangedListener sessListener;
    private final List<MediaController> watched = new ArrayList<MediaController>();
    private String artKey;
    private String artData = "";
    private boolean mediaQueued, ctlQueued;

    private final MediaController.Callback mediaCb = new MediaController.Callback() {
        @Override public void onPlaybackStateChanged(PlaybackState state) { mediaChanged(); }
        @Override public void onMetadataChanged(MediaMetadata metadata) { mediaChanged(); }
        @Override public void onSessionDestroyed() { mediaChanged(); }
    };

    // ---------- Lifecycle ----------

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        current = this;
        prefs = getSharedPreferences("slate", MODE_PRIVATE);
        hideStatus = prefs.getBoolean("hideStatus2", false) && !isDesk();
        if (hideStatus) getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN); // before the first frame: no flash
        lockEnabled = prefs.getBoolean("lockScreen", true);
        lightBars = prefs.getBoolean("lightBars", false);
        insetTop = hideStatus ? 0 : prefs.getFloat("insTop" + orient(), 0);
        insetBottom = prefs.getFloat("insBot" + orient(), 0);
        applyShowWhenLocked();

        Window w = getWindow();
        w.setStatusBarColor(0x00000000);
        w.setNavigationBarColor(0x00000000);
        try { // Android 10+: no grey scrim behind gesture navigation
            Window.class.getMethod("setNavigationBarContrastEnforced", boolean.class).invoke(w, false);
        } catch (Throwable ignored) { }

        web = new WebView(this);
        android.graphics.drawable.Drawable boot = bootDrawable();
        if (boot != null) w.setBackgroundDrawable(boot);
        web.setBackgroundColor(boot != null ? 0x00000000 : 0xFF000000);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
        s.setAllowFileAccess(true); // custom wallpaper saved in the app's files folder
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url.startsWith("file:///android_asset/")) return false;
                openExternal(url);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                float d = getResources().getDisplayMetrics().density, top = in.getSystemWindowInsetTop() / d;
                insetTop = hideStatus ? 0 : top;
                insetBottom = in.getSystemWindowInsetBottom() / d;
                String o = orient();
                SharedPreferences.Editor e = prefs.edit();
                if (!hideStatus && prefs.getFloat("insTop" + o, -1) != top) e.putFloat("insTop" + o, top);
                if (prefs.getFloat("insBot" + o, -1) != insetBottom) e.putFloat("insBot" + o, insetBottom);
                e.apply();
                js("window.setInsets&&setInsets(" + insetTop + "," + insetBottom + ")");
                return in;
            }
        });
        setContentView(web);
        applySystemUi();
        web.loadUrl("file:///android_asset/index.html");

        registerReceivers();
        setupTorch();
        setupMedia();
        if (taskbarWanted()) TaskbarService.start(this);
    }

    private boolean taskbarWanted() {
        try {
            return new JSONObject(prefs.getString("taskbar", "{}")).optBoolean("on") && Settings.canDrawOverlays(this);
        } catch (Throwable t) {
            return false;
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        foreground = true;
        TaskbarService.setSlateFront(true);
        applySystemUi();
        setupMedia();
        js("window.onResume&&onResume()");
        reportLock();
    }

    @Override
    protected void onPause() {
        super.onPause();
        // Paused because the screen went off: Slate is still the app on top.
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm == null || pm.isInteractive()) foreground = false;
        TaskbarService.setSlateFront(false);
        js("window.onPauseApp&&onPauseApp()");
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applySystemUi();
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (!prefs.getString("bootMode", "").isEmpty()) refreshBackdrop();
        js("window.onSystemTheme&&onSystemTheme()");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        js("window.onHome&&onHome()");
    }

    @Override
    public void onBackPressed() {
        js("window.onBack&&onBack()");
    }

    @Override
    protected void onDestroy() {
        if (current == this) current = null;
        for (BroadcastReceiver r : new BroadcastReceiver[] { pkgReceiver, batReceiver, ctlReceiver, lockReceiver }) {
            try { unregisterReceiver(r); } catch (Exception ignored) { }
        }
        try { if (msm != null && sessListener != null) msm.removeOnActiveSessionsChangedListener(sessListener); } catch (Exception ignored) { }
        watch(null);
        if (web != null) web.destroy();
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    private void applySystemUi() {
        int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN;
        if (hideStatus) f |= View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
        if (hideStatus) getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (lightBars) { // dark system icons over a light theme
            f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (android.os.Build.VERSION.SDK_INT >= 26) f |= 0x10; // SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        }
        getWindow().getDecorView().setSystemUiVisibility(f);
        if (web != null) web.requestApplyInsets();
    }

    // ---------- Helpers ----------

    private void js(final String code) {
        handler.post(new Runnable() {
            public void run() { if (web != null) web.evaluateJavascript(code, null); }
        });
    }

    private void toast(String msg) {
        js("window.toast&&toast(" + JSONObject.quote(msg) + ")");
    }

    private boolean start(Intent i, String failMsg) {
        try {
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
            return true;
        } catch (Exception e) {
            if (failMsg != null) toast(failMsg);
            return false;
        }
    }

    private void openExternal(String url) {
        start(new Intent(Intent.ACTION_VIEW, Uri.parse(url)), "No app can open this link");
    }

    private void openSettingsPage(String action, Uri data) {
        Intent i = new Intent(action);
        if (data != null) i.setData(data);
        if (!start(i, null)) start(new Intent(Settings.ACTION_SETTINGS), "Can't open settings");
    }

    /** Starts the first exported, enabled activity of pkg whose class name contains word (case ignored). */
    private boolean startExported(String pkg, String word) {
        try {
            android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(pkg, PackageManager.GET_ACTIVITIES);
            if (pi.activities == null) return false;
            for (ActivityInfo ai : pi.activities) {
                String n = ai.name.toLowerCase(java.util.Locale.ROOT);
                if (!ai.exported || !ai.enabled || !n.contains(word)) continue;
                if (ai.permission != null && checkCallingOrSelfPermission(ai.permission) != PackageManager.PERMISSION_GRANTED) continue;
                try {
                    startActivity(new Intent().setClassName(pkg, ai.name).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    return true;
                } catch (Throwable ignored) { }
            }
        } catch (Throwable ignored) { }
        return false;
    }

    /** True while Samsung DeX (desktop mode, with its own taskbar and windowed apps) is on. */
    private boolean isDesk() {
        try {
            Configuration cfg = getResources().getConfiguration();
            Class<?> c = cfg.getClass();
            if (c.getField("SEM_DESKTOP_MODE_ENABLED").getInt(c) == c.getField("semDesktopModeEnabled").getInt(cfg)) return true;
        } catch (Throwable ignored) { }
        try {
            return android.os.Build.VERSION.SDK_INT >= 24 && (Boolean) Activity.class.getMethod("isInMultiWindowMode").invoke(this);
        } catch (Throwable t) {
            return false;
        }
    }

    /** Puts the current wallpaper picture behind the page (and lets it show through until the page draws). */
    private void refreshBackdrop() {
        handler.post(new Runnable() {
            public void run() {
                android.graphics.drawable.Drawable d = bootDrawable();
                if (d == null) return;
                getWindow().setBackgroundDrawable(d);
                web.setBackgroundColor(0x00000000);
            }
        });
    }

    private String orient() {
        return getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE ? "l" : "p";
    }

    /** The wallpaper from last time, shown by Android before the page has drawn. */
    private android.graphics.drawable.Drawable bootDrawable() {
        try {
            String mode = prefs.getString("bootMode", "");
            Bitmap bm = null;
            if (mode.equals("img")) bm = BitmapFactory.decodeFile(new File(getFilesDir(), "boot-" + orient() + ".jpg").getPath());
            else if (mode.equals("custom")) bm = cropWall(prefs.getString("bootWall", ""), prefs.getBoolean("bootLight", false));
            return bm == null ? null : new android.graphics.drawable.BitmapDrawable(getResources(), bm);
        } catch (Throwable t) {
            return null;
        }
    }

    /** The custom wallpaper at half the screen's size, centre-cropped and veiled as the page draws it. */
    private Bitmap cropWall(String path, boolean light) {
        File f = new File(path);
        if (!f.isFile()) return null;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int W = Math.max(1, dm.widthPixels / 2), H = Math.max(1, dm.heightPixels / 2);
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(path, o);
        if (o.outWidth <= 0 || o.outHeight <= 0) return null;
        int s = 1;
        while (o.outWidth / (s * 2) >= W && o.outHeight / (s * 2) >= H) s *= 2;
        o = new BitmapFactory.Options();
        o.inSampleSize = s;
        Bitmap src = BitmapFactory.decodeFile(path, o);
        if (src == null) return null;
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(out);
        float sc = Math.max((float) W / src.getWidth(), (float) H / src.getHeight());
        float dw = src.getWidth() * sc, dh = src.getHeight() * sc;
        c.drawBitmap(src, null, new android.graphics.RectF((W - dw) / 2, (H - dh) / 2, (W + dw) / 2, (H + dh) / 2),
                new android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG));
        if (light) { c.drawColor(0x0FFFFFFF); c.drawColor(0x0AFFFFFF); }
        else { c.drawColor(0x2E000000); c.drawColor(0x2E000000); }
        src.recycle();
        return out;
    }

    /** Small private files for the page (icon and photo caches), kept out of the settings store. */
    private File blobFile(String name) {
        if (name == null || !name.matches("[a-z0-9]{1,24}")) return null;
        File d = new File(getFilesDir(), "blobs");
        if (!d.isDirectory() && !d.mkdirs()) return null;
        return new File(d, name);
    }

    private static void writeFile(File f, byte[] data) throws Exception {
        File tmp = new File(f.getPath() + ".tmp");
        FileOutputStream os = new FileOutputStream(tmp);
        try { os.write(data); } finally { os.close(); }
        if (!tmp.renameTo(f)) { f.delete(); tmp.renameTo(f); }
    }

    private void copy(String text) {
        ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Question", text));
    }

    private static String png(Bitmap bm) {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        bm.compress(Bitmap.CompressFormat.PNG, 100, bo);
        return "data:image/png;base64," + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
    }

    private static Bitmap render(Drawable d, int size) {
        Bitmap bm = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bm);
        d.setBounds(0, 0, size, size);
        d.draw(c);
        return bm;
    }

    private static boolean isAdaptive(Drawable d) {
        try {
            return Class.forName("android.graphics.drawable.AdaptiveIconDrawable").isInstance(d);
        } catch (Throwable t) {
            return false;
        }
    }

    private static Drawable layer(Drawable d, String method) {
        try {
            Object r = d.getClass().getMethod(method).invoke(d);
            return r instanceof Drawable ? ((Drawable) r).mutate() : null;
        } catch (Throwable t) {
            return null;
        }
    }

    private String appLabel(String pkg) {
        try {
            PackageManager pm = getPackageManager();
            return String.valueOf(pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)));
        } catch (Exception e) {
            return pkg;
        }
    }

    // ---------- Receivers: packages, battery, connectivity & sound ----------

    private void registerReceivers() {
        pkgReceiver = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) {
                synchronized (iconCache) { iconCache.clear(); }
                synchronized (glyphCache) { glyphCache.clear(); }
                js("window.onAppsChanged&&onAppsChanged()");
            }
        };
        IntentFilter pf = new IntentFilter();
        pf.addAction(Intent.ACTION_PACKAGE_ADDED);
        pf.addAction(Intent.ACTION_PACKAGE_REMOVED);
        pf.addAction(Intent.ACTION_PACKAGE_CHANGED);
        pf.addAction(Intent.ACTION_PACKAGE_REPLACED);
        pf.addDataScheme("package");
        registerReceiver(pkgReceiver, pf);

        batReceiver = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) { onBatteryIntent(i); }
        };
        Intent sticky = registerReceiver(batReceiver, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (sticky != null) onBatteryIntent(sticky);

        ctlReceiver = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) { controlsChanged(); }
        };
        IntentFilter cf = new IntentFilter();
        cf.addAction(WifiManager.WIFI_STATE_CHANGED_ACTION);
        cf.addAction(WifiManager.RSSI_CHANGED_ACTION);
        cf.addAction(ConnectivityManager.CONNECTIVITY_ACTION);
        cf.addAction(BluetoothAdapter.ACTION_STATE_CHANGED);
        cf.addAction(Intent.ACTION_AIRPLANE_MODE_CHANGED);
        cf.addAction(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED);
        cf.addAction("android.media.VOLUME_CHANGED_ACTION");
        registerReceiver(ctlReceiver, cf);

        lockReceiver = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) {
                String a = i.getAction();
                if (Intent.ACTION_SCREEN_OFF.equals(a)) {
                    if (lockEnabled && foreground) js("window.onLockState&&onLockState(true)");
                } else if (Intent.ACTION_USER_PRESENT.equals(a)) {
                    js("window.onLockState&&onLockState(false)");
                }
            }
        };
        IntentFilter lf = new IntentFilter(Intent.ACTION_SCREEN_OFF);
        lf.addAction(Intent.ACTION_USER_PRESENT);
        registerReceiver(lockReceiver, lf);
    }

    private void onBatteryIntent(Intent i) {
        int level = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
        int scale = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
        int status = i.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
        boolean charging = status == BatteryManager.BATTERY_STATUS_CHARGING
                || status == BatteryManager.BATTERY_STATUS_FULL;
        int pct = level < 0 || scale <= 0 ? -1 : Math.round(level * 100f / scale);
        batteryJson = "{\"level\":" + pct + ",\"charging\":" + charging + "}";
        js("window.onBattery&&onBattery(" + batteryJson + ")");
    }

    private void controlsChanged() {
        if (ctlQueued) return;
        ctlQueued = true;
        handler.postDelayed(new Runnable() {
            public void run() { ctlQueued = false; js("window.onControls&&onControls()"); }
        }, 150);
    }

    // ---------- Flashlight ----------

    private void setupTorch() {
        try {
            CameraManager cm = (CameraManager) getSystemService(CAMERA_SERVICE);
            for (String id : cm.getCameraIdList()) {
                Boolean flash = cm.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                if (flash != null && flash) { torchId = id; break; }
            }
            cm.registerTorchCallback(new CameraManager.TorchCallback() {
                @Override public void onTorchModeChanged(String id, boolean enabled) {
                    if (id.equals(torchId)) { torchOn = enabled; controlsChanged(); }
                }
            }, handler);
        } catch (Throwable ignored) { }
    }

    // ---------- Notifications & media (needs notification access) ----------

    static void onNotificationsChanged(final boolean accessChanged) {
        final MainActivity a = current;
        if (a == null) return;
        a.js("window.onNotifications&&onNotifications()");
        if (accessChanged) {
            a.handler.post(new Runnable() { public void run() { a.setupMedia(); a.controlsChanged(); } });
        }
    }

    private boolean listenerEnabled() {
        String s = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        return s != null && s.contains(getPackageName() + "/");
    }

    private void setupMedia() {
        if (!listenerEnabled()) return;
        try {
            if (msm == null) msm = (MediaSessionManager) getSystemService(MEDIA_SESSION_SERVICE);
            ComponentName cn = new ComponentName(this, NotifService.class);
            if (sessListener == null) {
                sessListener = new MediaSessionManager.OnActiveSessionsChangedListener() {
                    @Override public void onActiveSessionsChanged(List<MediaController> list) {
                        watch(list);
                        mediaChanged();
                    }
                };
                msm.addOnActiveSessionsChangedListener(sessListener, cn, handler);
            }
            watch(msm.getActiveSessions(cn));
            mediaChanged();
        } catch (Exception e) {
            sessListener = null;
        }
    }

    private void watch(List<MediaController> list) {
        for (MediaController c : watched) {
            try { c.unregisterCallback(mediaCb); } catch (Exception ignored) { }
        }
        watched.clear();
        if (list == null) return;
        for (MediaController c : list) {
            try { c.registerCallback(mediaCb, handler); watched.add(c); } catch (Exception ignored) { }
        }
    }

    private MediaController primaryMedia() {
        MediaController first = null;
        for (MediaController c : watched) {
            PlaybackState st = c.getPlaybackState();
            if (st != null && st.getState() == PlaybackState.STATE_PLAYING) return c;
            if (first == null && c.getMetadata() != null) first = c;
        }
        return first;
    }

    private void mediaChanged() {
        if (mediaQueued) return;
        mediaQueued = true;
        handler.postDelayed(new Runnable() {
            public void run() { mediaQueued = false; js("window.onMedia&&onMedia()"); }
        }, 120);
    }

    private StatusBarNotification findNotification(String key) {
        NotifService s = NotifService.instance;
        if (s == null || key == null) return null;
        try {
            for (StatusBarNotification sbn : s.getActiveNotifications()) {
                if (key.equals(sbn.getKey())) return sbn;
            }
        } catch (Exception ignored) { }
        return null;
    }

    // ---------- ChatGPT ----------

    private void openChatGPT(String q) {
        PackageManager pm = getPackageManager();
        Intent app = pm.getLaunchIntentForPackage(CHATGPT);
        String webUrl = q.isEmpty() ? "https://chatgpt.com/" : "https://chatgpt.com/?q=" + Uri.encode(q);
        if (app == null) { openExternal(webUrl); return; }
        if (!q.isEmpty()) {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, q);
            send.setPackage(CHATGPT);
            if (send.resolveActivity(pm) != null) { start(send, "Can't open ChatGPT"); return; }
            Intent view = new Intent(Intent.ACTION_VIEW, Uri.parse(webUrl));
            view.setPackage(CHATGPT);
            copy(q);
            if (view.resolveActivity(pm) != null) { start(view, "Can't open ChatGPT"); return; }
            toast("Question copied: paste it into ChatGPT");
        }
        start(app, "Can't open ChatGPT");
    }

    // ---------- Lock screen ----------

    @SuppressWarnings("deprecation")
    private void applyShowWhenLocked() {
        boolean on = lockEnabled;
        try { // Android 8.1+
            Activity.class.getMethod("setShowWhenLocked", boolean.class).invoke(this, on);
        } catch (Throwable t) {
            if (on) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
            else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
        }
    }

    private KeyguardManager keyguard() { return (KeyguardManager) getSystemService(KEYGUARD_SERVICE); }

    private void reportLock() {
        KeyguardManager k = keyguard();
        if (k != null && lockEnabled) js("window.onLockState&&onLockState(" + k.isKeyguardLocked() + ")");
    }

    @SuppressWarnings("deprecation")
    private String doUnlock() {
        KeyguardManager k = keyguard();
        if (k == null || !k.isKeyguardLocked()) return "open";
        boolean secure = k.isKeyguardSecure();
        try { // Android 8+: asks for PIN / biometrics if needed, or just dismisses a swipe lock
            Class<?> cb = Class.forName("android.app.KeyguardManager$KeyguardDismissCallback");
            KeyguardManager.class.getMethod("requestDismissKeyguard", Activity.class, cb).invoke(k, this, null);
        } catch (Throwable t) {
            getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD);
        }
        return secure ? "secure" : "dismissing";
    }

    // ---------- Recent apps (usage access) ----------

    @SuppressWarnings("deprecation")
    private boolean usageAllowed() {
        try {
            AppOpsManager ops = (AppOpsManager) getSystemService(APP_OPS_SERVICE);
            int mode = ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), getPackageName());
            if (mode == AppOpsManager.MODE_DEFAULT)
                return checkCallingOrSelfPermission("android.permission.PACKAGE_USAGE_STATS") == PackageManager.PERMISSION_GRANTED;
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Exception e) {
            return false;
        }
    }

    private String recentsJson() {
        JSONArray arr = new JSONArray();
        if (!usageAllowed()) return arr.toString();
        try {
            UsageStatsManager um = (UsageStatsManager) getSystemService("usagestats");
            long now = System.currentTimeMillis();
            final Map<String, Long> last = new HashMap<String, Long>();
            UsageEvents ev = um.queryEvents(now - 3 * 86400000L, now);
            UsageEvents.Event e = new UsageEvents.Event();
            while (ev.hasNextEvent()) {
                ev.getNextEvent(e);
                if (e.getEventType() == UsageEvents.Event.MOVE_TO_FOREGROUND) last.put(e.getPackageName(), e.getTimeStamp());
            }
            Set<String> skip = new HashSet<String>();
            skip.add(getPackageName());
            skip.add("com.android.systemui");
            Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
            for (ResolveInfo r : getPackageManager().queryIntentActivities(home, 0)) skip.add(r.activityInfo.packageName);
            List<String> pkgs = new ArrayList<String>();
            for (String k : last.keySet()) if (!skip.contains(k)) pkgs.add(k);
            Collections.sort(pkgs, new Comparator<String>() {
                public int compare(String a, String b) { return Long.compare(last.get(b), last.get(a)); }
            });
            for (int i = 0; i < pkgs.size() && arr.length() < 24; i++) {
                JSONObject o = new JSONObject();
                o.put("pkg", pkgs.get(i));
                o.put("time", last.get(pkgs.get(i)));
                arr.put(o);
            }
        } catch (Exception ignored) { }
        return arr.toString();
    }

    // ---------- Custom wallpaper ----------

    private int exifRotation(Uri uri) {
        InputStream in = null;
        try { // ExifInterface(InputStream) is Android 7+
            in = getContentResolver().openInputStream(uri);
            Object ex = Class.forName("android.media.ExifInterface").getConstructor(InputStream.class).newInstance(in);
            int o = (Integer) ex.getClass().getMethod("getAttributeInt", String.class, int.class).invoke(ex, "Orientation", 1);
            return o == 6 ? 90 : o == 3 ? 180 : o == 8 ? 270 : 0;
        } catch (Throwable t) {
            return 0;
        } finally {
            try { if (in != null) in.close(); } catch (Exception ignored) { }
        }
    }

    private String saveWallpaper(Uri uri) throws Exception {
        ContentResolver cr = getContentResolver();
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int target = Math.min(3000, Math.max(dm.widthPixels, dm.heightPixels)); // covers portrait and landscape
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        InputStream in = cr.openInputStream(uri);
        BitmapFactory.decodeStream(in, null, o);
        if (in != null) in.close();
        if (o.outWidth <= 0) return "{}";
        int sample = 1;
        while (Math.min(o.outWidth, o.outHeight) / (sample * 2) >= target) sample *= 2;
        o = new BitmapFactory.Options();
        o.inSampleSize = sample;
        in = cr.openInputStream(uri);
        Bitmap bm = BitmapFactory.decodeStream(in, null, o);
        if (in != null) in.close();
        if (bm == null) return "{}";
        int rot = exifRotation(uri);
        float scale = Math.min(1f, (float) target / Math.min(bm.getWidth(), bm.getHeight()));
        if (rot != 0 || scale < 1f) {
            Matrix m = new Matrix();
            m.postScale(scale, scale);
            m.postRotate(rot);
            Bitmap r = Bitmap.createBitmap(bm, 0, 0, bm.getWidth(), bm.getHeight(), m, true);
            if (r != bm) bm.recycle();
            bm = r;
        }
        Bitmap tiny = Bitmap.createScaledBitmap(bm, 16, 16, true);
        double sum = 0, ar = 0, ag = 0, ab = 0, aw = 0;
        for (int y = 0; y < 16; y++) for (int x = 0; x < 16; x++) {
            int c = tiny.getPixel(x, y), r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
            sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
            double sat = (Math.max(r, Math.max(g, b)) - Math.min(r, Math.min(g, b))) / 255.0, w = 0.05 + sat * sat;
            ar += r * w; ag += g * w; ab += b * w; aw += w; // favour colourful pixels for the accent
        }
        tiny.recycle();
        File dir = getFilesDir();
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) if (f.getName().startsWith("wallpaper-")) f.delete();
        File out = new File(dir, "wallpaper-" + System.currentTimeMillis() + ".jpg");
        FileOutputStream fo = new FileOutputStream(out);
        bm.compress(Bitmap.CompressFormat.JPEG, 88, fo);
        fo.close();
        bm.recycle();
        JSONObject j = new JSONObject();
        j.put("url", Uri.fromFile(out).toString());
        j.put("lum", sum / 256 / 255);
        j.put("accent", String.format("#%02x%02x%02x", (int) (ar / aw), (int) (ag / aw), (int) (ab / aw)));
        return j.toString();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_WALL || res != RESULT_OK || data == null || data.getData() == null) return;
        final Uri uri = data.getData();
        toast("Setting wallpaper…");
        new Thread(new Runnable() {
            public void run() {
                String j;
                try { j = saveWallpaper(uri); } catch (Throwable t) { j = "{}"; }
                js("window.onWallpaperPicked&&onWallpaperPicked(" + j + ")");
            }
        }).start();
    }

    // ---------- App shortcuts (long-press quick actions; Android 7.1+, default home app only) ----------

    private String shortcutsJson(String id) {
        JSONArray arr = new JSONArray();
        if (android.os.Build.VERSION.SDK_INT < 25 || id == null) return arr.toString();
        try {
            LauncherApps la = (LauncherApps) getSystemService(Context.LAUNCHER_APPS_SERVICE);
            if (!(Boolean) LauncherApps.class.getMethod("hasShortcutHostPermission").invoke(la)) return arr.toString();
            int slash = id.indexOf('/');
            String pkg = slash > 0 ? id.substring(0, slash) : id;
            Class<?> qc = Class.forName("android.content.pm.LauncherApps$ShortcutQuery");
            Object q = qc.newInstance();
            qc.getMethod("setPackage", String.class).invoke(q, pkg);
            if (slash > 0) qc.getMethod("setActivity", ComponentName.class).invoke(q, new ComponentName(pkg, id.substring(slash + 1)));
            qc.getMethod("setQueryFlags", int.class).invoke(q, 1 | 8); // dynamic + manifest
            List<?> list = (List<?>) LauncherApps.class.getMethod("getShortcuts", qc, UserHandle.class).invoke(la, q, android.os.Process.myUserHandle());
            if (list == null) return arr.toString();
            final Class<?> si = Class.forName("android.content.pm.ShortcutInfo");
            final java.lang.reflect.Method rank = si.getMethod("getRank"), dyn = si.getMethod("isDynamic");
            List<Object> sorted = new ArrayList<Object>(list);
            Collections.sort(sorted, new Comparator<Object>() {
                public int compare(Object a, Object b) {
                    try {
                        boolean da = (Boolean) dyn.invoke(a), db = (Boolean) dyn.invoke(b);
                        if (da != db) return da ? 1 : -1; // the app's fixed shortcuts first
                        return ((Integer) rank.invoke(a)) - ((Integer) rank.invoke(b));
                    } catch (Exception e) { return 0; }
                }
            });
            int dpi = getResources().getDisplayMetrics().densityDpi;
            for (Object o : sorted) {
                if (arr.length() >= 4) break;
                if (!(Boolean) si.getMethod("isEnabled").invoke(o)) continue;
                CharSequence label = (CharSequence) si.getMethod("getShortLabel").invoke(o);
                if (label == null || label.length() == 0) continue;
                JSONObject j = new JSONObject();
                j.put("id", si.getMethod("getId").invoke(o));
                j.put("pkg", pkg);
                j.put("label", label.toString());
                try {
                    Drawable d = (Drawable) LauncherApps.class.getMethod("getShortcutIconDrawable", si, int.class).invoke(la, o, dpi);
                    if (d != null) {
                        Bitmap bm;
                        if (isAdaptive(d)) {
                            Drawable fg = layer(d, "getForeground"), bg = layer(d, "getBackground");
                            int sz = 108, v = 72, inset = (sz - v) / 2;
                            Bitmap full = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888);
                            Canvas cv = new Canvas(full);
                            if (bg != null) { bg.setBounds(0, 0, sz, sz); bg.draw(cv); }
                            if (fg != null) { fg.setBounds(0, 0, sz, sz); fg.draw(cv); }
                            bm = Bitmap.createBitmap(full, inset, inset, v, v);
                            full.recycle();
                        } else bm = render(d, 72);
                        j.put("icon", png(bm));
                        bm.recycle();
                    }
                } catch (Throwable ignored) { }
                arr.put(j);
            }
        } catch (Throwable ignored) { }
        return arr.toString();
    }

    // ---------- Contacts (search) ----------

    private String firstValue(Uri uri, String col, String idCol, long id) {
        Cursor c = null;
        try {
            c = getContentResolver().query(uri, new String[]{col}, idCol + "=?", new String[]{String.valueOf(id)}, null);
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.close();
        }
        return null;
    }

    private String thumb(String uri) {
        if (uri == null) return null;
        InputStream in = null;
        try {
            in = getContentResolver().openInputStream(Uri.parse(uri));
            Bitmap bm = BitmapFactory.decodeStream(in);
            if (bm == null) return null;
            Bitmap sm = Bitmap.createScaledBitmap(bm, 96, 96, true);
            if (sm != bm) bm.recycle();
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            sm.compress(Bitmap.CompressFormat.JPEG, 85, bo);
            sm.recycle();
            return "data:image/jpeg;base64," + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
        } catch (Throwable t) {
            return null;
        } finally {
            try { if (in != null) in.close(); } catch (Exception ignored) { }
        }
    }

    private String contactsJson(String q) {
        JSONArray arr = new JSONArray();
        if (q == null || q.trim().isEmpty() || !has("contacts")) return arr.toString();
        Cursor c = null;
        try {
            Uri uri = Uri.withAppendedPath(ContactsContract.Contacts.CONTENT_FILTER_URI, Uri.encode(q.trim()));
            c = getContentResolver().query(uri, new String[]{ContactsContract.Contacts._ID, ContactsContract.Contacts.LOOKUP_KEY,
                    ContactsContract.Contacts.DISPLAY_NAME_PRIMARY, ContactsContract.Contacts.PHOTO_THUMBNAIL_URI}, null, null, null);
            while (c != null && c.moveToNext() && arr.length() < 6) {
                long id = c.getLong(0);
                String name = c.getString(2);
                if (name == null) continue;
                JSONObject o = new JSONObject();
                o.put("name", name);
                o.put("uri", ContactsContract.Contacts.getLookupUri(id, c.getString(1)).toString());
                String phone = firstValue(ContactsContract.CommonDataKinds.Phone.CONTENT_URI, ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.CONTACT_ID, id);
                String mail = phone != null ? null : firstValue(ContactsContract.CommonDataKinds.Email.CONTENT_URI, ContactsContract.CommonDataKinds.Email.ADDRESS, ContactsContract.CommonDataKinds.Email.CONTACT_ID, id);
                o.put("sub", phone != null ? phone : mail != null ? mail : "");
                String t = thumb(c.getString(3));
                if (t != null) o.put("photo", t);
                arr.put(o);
            }
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.close();
        }
        return arr.toString();
    }

    // ---------- Runtime permissions (calendar, photos) ----------

    private String permFor(String name) {
        if ("calendar".equals(name)) return Manifest.permission.READ_CALENDAR;
        if ("photos".equals(name)) return android.os.Build.VERSION.SDK_INT >= 33 ? "android.permission.READ_MEDIA_IMAGES" : Manifest.permission.READ_EXTERNAL_STORAGE;
        if ("contacts".equals(name)) return Manifest.permission.READ_CONTACTS;
        return null;
    }

    private boolean has(String name) {
        String p = permFor(name);
        return p != null && checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED;
    }

    // ---------- Photos ----------

    private String photoJson(int index, int maxPx) throws Exception {
        ContentResolver cr = getContentResolver();
        Uri base = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
        Cursor c = cr.query(base, new String[] { MediaStore.Images.Media._ID, MediaStore.Images.Media.ORIENTATION, MediaStore.Images.Media.DATE_TAKEN },
                null, null, MediaStore.Images.Media.DATE_ADDED + " DESC");
        if (c == null) return "{}";
        try {
            int count = Math.min(c.getCount(), 300);
            if (count == 0) return "{\"count\":0}";
            int pos = ((index % count) + count) % count;
            c.moveToPosition(pos);
            Uri uri = ContentUris.withAppendedId(base, c.getLong(0));
            int rot = c.isNull(1) ? 0 : c.getInt(1);
            long taken = c.isNull(2) ? 0 : c.getLong(2);

            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            InputStream in = cr.openInputStream(uri);
            BitmapFactory.decodeStream(in, null, o);
            if (in != null) in.close();
            int sample = 1;
            while (Math.min(o.outWidth, o.outHeight) / (sample * 2) >= maxPx) sample *= 2;
            o = new BitmapFactory.Options();
            o.inSampleSize = sample;
            in = cr.openInputStream(uri);
            Bitmap bm = BitmapFactory.decodeStream(in, null, o);
            if (in != null) in.close();
            if (bm == null) return "{\"count\":" + count + "}";
            float scale = Math.min(1f, (float) maxPx / Math.min(bm.getWidth(), bm.getHeight()));
            if (rot != 0 || scale < 1f) {
                Matrix m = new Matrix();
                m.postScale(scale, scale);
                m.postRotate(rot);
                Bitmap r = Bitmap.createBitmap(bm, 0, 0, bm.getWidth(), bm.getHeight(), m, true);
                if (r != bm) bm.recycle();
                bm = r;
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            bm.compress(Bitmap.CompressFormat.JPEG, 84, out);
            bm.recycle();
            JSONObject j = new JSONObject();
            j.put("count", count);
            j.put("index", pos);
            j.put("uri", uri.toString());
            j.put("taken", taken);
            j.put("data", "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
            return j.toString();
        } finally {
            c.close();
        }
    }

    // ---------- Location ----------

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_PERM) {
            String name = pendingPerm;
            pendingPerm = null;
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            if (name != null) js("window.onPermission&&onPermission(" + JSONObject.quote(name) + "," + ok + ")");
            return;
        }
        if (code != REQ_LOC) return;
        if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) fetchLocation();
        else locError("Location permission denied");
    }

    private void locError(String msg) {
        js("window.onNativeLocationError&&onNativeLocationError(" + JSONObject.quote(msg) + ")");
    }

    private void fetchLocation() {
        final LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        if (lm == null) { locError("Location unavailable"); return; }
        Location best = null;
        try {
            for (String p : lm.getProviders(true)) {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            }
        } catch (SecurityException ignored) { }
        if (best != null && System.currentTimeMillis() - best.getTime() < 30L * 60 * 1000) {
            deliver(best);
            return;
        }
        final Location fallback = best;
        locDone = false;
        final LocationListener ll = new LocationListener() {
            public void onLocationChanged(Location l) {
                if (locDone) return;
                locDone = true;
                try { lm.removeUpdates(this); } catch (Exception ignored) { }
                deliver(l);
            }
            public void onStatusChanged(String p, int s, Bundle b) { }
            public void onProviderEnabled(String p) { }
            public void onProviderDisabled(String p) { }
        };
        boolean requested = false;
        for (String p : new String[] { LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER }) {
            try {
                if (lm.isProviderEnabled(p)) {
                    lm.requestLocationUpdates(p, 0, 0, ll, Looper.getMainLooper());
                    requested = true;
                }
            } catch (Exception ignored) { }
        }
        if (!requested && fallback == null) { locError("Turn on Location in Android settings"); return; }
        handler.postDelayed(new Runnable() {
            public void run() {
                if (locDone) return;
                locDone = true;
                try { lm.removeUpdates(ll); } catch (Exception ignored) { }
                if (fallback != null) deliver(fallback);
                else locError("Couldn't get your location");
            }
        }, 20000);
    }

    private void deliver(Location l) {
        final double lat = l.getLatitude(), lon = l.getLongitude();
        new Thread(new Runnable() {
            public void run() {
                String name = "";
                try {
                    if (Geocoder.isPresent()) {
                        List<Address> a = new Geocoder(MainActivity.this, Locale.getDefault()).getFromLocation(lat, lon, 1);
                        if (a != null && !a.isEmpty()) {
                            Address ad = a.get(0);
                            if (ad.getLocality() != null) name = ad.getLocality();
                            else if (ad.getSubAdminArea() != null) name = ad.getSubAdminArea();
                            else if (ad.getAdminArea() != null) name = ad.getAdminArea();
                        }
                    }
                } catch (Exception ignored) { }
                js("window.onNativeLocation&&onNativeLocation(" + lat + "," + lon + "," + JSONObject.quote(name) + ")");
            }
        }).start();
    }

    // ---------- JavaScript bridge ----------

    class Bridge {
        // Apps

        @JavascriptInterface
        public String getApps() {
            PackageManager pm = getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN);
            main.addCategory(Intent.CATEGORY_LAUNCHER);
            List<JSONObject> out = new ArrayList<JSONObject>();
            for (ResolveInfo ri : pm.queryIntentActivities(main, 0)) {
                ActivityInfo ai = ri.activityInfo;
                if (ai == null || ai.packageName.equals(getPackageName())) continue;
                JSONObject o = new JSONObject();
                try {
                    o.put("id", ai.packageName + "/" + ai.name);
                    o.put("pkg", ai.packageName);
                    o.put("label", String.valueOf(ri.loadLabel(pm)));
                    ApplicationInfo app = ai.applicationInfo;
                    int cat = -1;
                    try { cat = app.getClass().getField("category").getInt(app); } catch (Throwable ignored) { } // Android 8+
                    o.put("cat", cat);
                    if ((app.flags & (1 << 25)) != 0) o.put("game", true); // FLAG_IS_GAME
                    if ((app.flags & ApplicationInfo.FLAG_SYSTEM) != 0) o.put("sys", true);
                    try {
                        android.content.pm.PackageInfo pi = pm.getPackageInfo(ai.packageName, 0);
                        o.put("installed", pi.firstInstallTime);
                        o.put("upd", pi.lastUpdateTime);
                    } catch (Exception ignored) { }
                } catch (JSONException ignored) { }
                out.add(o);
            }
            Collections.sort(out, new Comparator<JSONObject>() {
                public int compare(JSONObject a, JSONObject b) {
                    return a.optString("label").compareToIgnoreCase(b.optString("label"));
                }
            });
            JSONArray arr = new JSONArray();
            for (JSONObject o : out) arr.put(o);
            return arr.toString();
        }

        /** Icon as JSON: kind "full" (adaptive, edge to edge so the page can shape it) or "legacy". */
        @JavascriptInterface
        public String getIcon(String id) {
            synchronized (iconCache) {
                String c = iconCache.get(id);
                if (c != null) return c;
            }
            JSONObject out = new JSONObject();
            try {
                PackageManager pm = getPackageManager();
                int slash = id.indexOf('/');
                Drawable d = slash > 0
                        ? pm.getActivityIcon(new ComponentName(id.substring(0, slash), id.substring(slash + 1)))
                        : pm.getApplicationIcon(id);
                d = d.mutate();
                Bitmap bm = null;
                if (isAdaptive(d)) {
                    Drawable bg = layer(d, "getBackground"), fg = layer(d, "getForeground");
                    if (bg != null || fg != null) {
                        int s = 216, v = 144, inset = (s - v) / 2; // visible area is the inner 72/108
                        Bitmap layers = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
                        Canvas c = new Canvas(layers);
                        if (bg != null) { bg.setBounds(0, 0, s, s); bg.draw(c); }
                        if (fg != null) { fg.setBounds(0, 0, s, s); fg.draw(c); }
                        bm = Bitmap.createBitmap(layers, inset, inset, v, v);
                        layers.recycle();
                        out.put("kind", "full");
                    }
                }
                if (bm == null) {
                    bm = render(d, 160);
                    out.put("kind", "legacy");
                }
                out.put("icon", png(bm));
                bm.recycle();
            } catch (Throwable ignored) { }
            String s = out.toString();
            synchronized (iconCache) { iconCache.put(id, s); }
            return s;
        }

        /**
         * Icon artwork without its coloured background, for Dark and Tinted icon styles: "mono" is
         * Android 13's themed-icon layer, "fg" the adaptive foreground, "legacy" a whole old-style icon.
         */
        @JavascriptInterface
        public String getGlyph(String id, String mode) {
            String key = mode + "|" + id;
            synchronized (glyphCache) {
                String c = glyphCache.get(key);
                if (c != null) return c;
            }
            JSONObject out = new JSONObject();
            try {
                PackageManager pm = getPackageManager();
                int slash = id.indexOf('/');
                Drawable d = slash > 0
                        ? pm.getActivityIcon(new ComponentName(id.substring(0, slash), id.substring(slash + 1)))
                        : pm.getApplicationIcon(id);
                d = d.mutate();
                Bitmap bm = null;
                if (isAdaptive(d)) {
                    Drawable g = null;
                    if ("mono".equals(mode) && android.os.Build.VERSION.SDK_INT >= 33) g = layer(d, "getMonochrome");
                    if (g != null) out.put("kind", "mono");
                    else { g = layer(d, "getForeground"); out.put("kind", "fg"); }
                    if (g != null) {
                        int sz = 216, v = 144, inset = (sz - v) / 2;
                        Bitmap full = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888);
                        Canvas cv = new Canvas(full);
                        g.setBounds(0, 0, sz, sz);
                        g.draw(cv);
                        bm = Bitmap.createBitmap(full, inset, inset, v, v);
                        full.recycle();
                    }
                }
                if (bm == null) {
                    bm = render(d, 144);
                    out.put("kind", "legacy");
                }
                out.put("icon", png(bm));
                bm.recycle();
            } catch (Throwable ignored) { }
            String s = out.toString();
            synchronized (glyphCache) { glyphCache.put(key, s); }
            return s;
        }

        @JavascriptInterface
        public String searchContacts(String q) { return contactsJson(q); }

        @JavascriptInterface
        public String getShortcuts(String id) { return shortcutsJson(id); }

        @JavascriptInterface
        public void startShortcut(final String pkg, final String sid) {
            handler.post(new Runnable() {
                public void run() {
                    try {
                        LauncherApps la = (LauncherApps) getSystemService(Context.LAUNCHER_APPS_SERVICE);
                        LauncherApps.class.getMethod("startShortcut", String.class, String.class, Rect.class, Bundle.class, UserHandle.class)
                                .invoke(la, pkg, sid, null, null, android.os.Process.myUserHandle());
                    } catch (Throwable t) {
                        toast("Can't open that shortcut");
                    }
                }
            });
        }

        /** Keeps the screen on while StandBy is showing. */
        @JavascriptInterface
        public void setKeepAwake(final boolean on) {
            handler.post(new Runnable() {
                public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void openContact(final String uri) {
            if (uri == null || !uri.startsWith("content://com.android.contacts/")) return;
            handler.post(new Runnable() {
                public void run() { start(new Intent(Intent.ACTION_VIEW, Uri.parse(uri)), "No contacts app found"); }
            });
        }

        @JavascriptInterface
        public void copyText(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            if (cm != null && text != null) cm.setPrimaryClip(ClipData.newPlainText("Result", text));
        }

        /**
         * There's no public API to switch DeX off. Try, in order: Samsung's own DeX toggle screen,
         * a DeX page in Settings, the quick panel (where the DeX tile is), then Settings.
         * Returns which one opened: "toggle", "dex", "panel" or "settings".
         */
        @JavascriptInterface
        public String dexOff() {
            String[][] tries = {
                {"com.sec.android.desktopmode.uiservice", "modetoggle"},
                {"com.sec.android.desktopmode.uiservice", "toggle"},
                {"com.sec.android.desktopmode.uiservice", "setting"},
                {"com.android.settings", "dex"},
                {"com.android.settings", "desktopmode"}
            };
            for (String[] t : tries) if (startExported(t[0], t[1])) return t[1].contains("toggle") ? "toggle" : "dex";
            try {
                Object sb = getSystemService("statusbar");
                sb.getClass().getMethod("expandSettingsPanel").invoke(sb);
                return "panel";
            } catch (Throwable ignored) { }
            try { startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Throwable ignored) { }
            return "settings";
        }

        /** Opens an Android settings page by its intent action (android.settings.*). */
        @JavascriptInterface
        public void openSettingsAction(final String action) {
            if (action == null || !(action.startsWith("android.settings.") || action.equals(Intent.ACTION_POWER_USAGE_SUMMARY))) return;
            handler.post(new Runnable() {
                public void run() { openSettingsPage(action, null); }
            });
        }

        @JavascriptInterface
        public void launch(final String id) { launchFrom(id, 0, 0, 0, 0); }

        /** Opens an app, zooming it out of its icon (x, y, w, h in page pixels) when one is given. */
        @JavascriptInterface
        public void launchFrom(final String id, final float x, final float y, final float w, final float h) {
            handler.post(new Runnable() {
                public void run() {
                    Intent i;
                    int slash = id.indexOf('/');
                    if (slash > 0) {
                        i = new Intent(Intent.ACTION_MAIN);
                        i.addCategory(Intent.CATEGORY_LAUNCHER);
                        i.setComponent(new ComponentName(id.substring(0, slash), id.substring(slash + 1)));
                    } else {
                        i = getPackageManager().getLaunchIntentForPackage(id);
                    }
                    if (i == null) { toast("Can't open that app"); return; }
                    i.addFlags(Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED | Intent.FLAG_ACTIVITY_NEW_TASK);
                    Bundle opts = null;
                    if (w > 0 && h > 0) {
                        float d = getResources().getDisplayMetrics().density;
                        try {
                            opts = android.app.ActivityOptions.makeScaleUpAnimation(web, Math.round(x * d), Math.round(y * d),
                                    Math.round(w * d), Math.round(h * d)).toBundle();
                        } catch (Throwable ignored) { }
                    }
                    try { startActivity(i, opts); }
                    catch (Exception e) { toast("Can't open that app"); }
                }
            });
        }

        @JavascriptInterface
        public void appInfo(String pkg) {
            openSettingsPage(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
        }

        @JavascriptInterface
        public String selfPackage() { return getPackageName(); }

        @JavascriptInterface
        public boolean isDefaultHome() {
            Intent h = new Intent(Intent.ACTION_MAIN);
            h.addCategory(Intent.CATEGORY_HOME);
            ResolveInfo ri = getPackageManager().resolveActivity(h, PackageManager.MATCH_DEFAULT_ONLY);
            return ri != null && ri.activityInfo != null && getPackageName().equals(ri.activityInfo.packageName);
        }

        // Links, ChatGPT, settings pages

        @JavascriptInterface
        public void openUrl(final String url) {
            handler.post(new Runnable() { public void run() { openExternal(url); } });
        }

        @JavascriptInterface
        public void askChatGPT(final String query) {
            handler.post(new Runnable() {
                public void run() { openChatGPT(query == null ? "" : query.trim()); }
            });
        }

        @JavascriptInterface
        public void openSettings() { openSettingsPage(Settings.ACTION_SETTINGS, null); }

        @JavascriptInterface
        public void openHomeSettings() { openSettingsPage(Settings.ACTION_HOME_SETTINGS, null); }

        // Storage, haptics, insets, status bar

        @JavascriptInterface
        public String load(String key) { return prefs.getString(key, null); }

        @JavascriptInterface
        public void save(String key, String value) { prefs.edit().putString(key, value).apply(); }

        @JavascriptInterface
        public boolean overlayAllowed() { return Settings.canDrawOverlays(MainActivity.this); }

        /** The taskbar over other apps: {on, auto, recents, light, apps:[ids]}. */
        @JavascriptInterface
        public void setTaskbar(String json) {
            prefs.edit().putString("taskbar", json == null ? "{}" : json).commit();
            handler.post(new Runnable() {
                public void run() {
                    if (taskbarWanted()) TaskbarService.start(MainActivity.this);
                    else TaskbarService.stop(MainActivity.this);
                }
            });
        }

        @JavascriptInterface
        public String loadBlob(String name) {
            File f = blobFile(name);
            if (f == null || !f.isFile()) return null;
            try {
                java.io.FileInputStream in = new java.io.FileInputStream(f);
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                try {
                    byte[] b = new byte[16384];
                    int n;
                    while ((n = in.read(b)) > 0) bo.write(b, 0, n);
                } finally { in.close(); }
                return new String(bo.toByteArray(), "UTF-8");
            } catch (Throwable t) {
                return null;
            }
        }

        @JavascriptInterface
        public void saveBlob(String name, String value) {
            File f = blobFile(name);
            if (f == null) return;
            try {
                if (value == null) f.delete();
                else writeFile(f, value.getBytes("UTF-8"));
            } catch (Throwable ignored) { }
        }

        /** The page's wallpaper, drawn in both orientations (base64 JPEG), for the next cold start. */
        @JavascriptInterface
        public void setBootImage(String portrait, String landscape) {
            try {
                writeFile(new File(getFilesDir(), "boot-p.jpg"), android.util.Base64.decode(portrait, android.util.Base64.DEFAULT));
                writeFile(new File(getFilesDir(), "boot-l.jpg"), android.util.Base64.decode(landscape, android.util.Base64.DEFAULT));
                prefs.edit().putString("bootMode", "img").commit();
                refreshBackdrop();
            } catch (Throwable ignored) { }
        }

        /** A custom photo wallpaper: the next cold start crops the saved file itself. */
        @JavascriptInterface
        public void setBootWallpaper(String url, boolean light) {
            try {
                String p = url == null ? "" : url.replaceFirst("^file://", "").replaceFirst("[?#].*$", "");
                File f = new File(p);
                if (!f.getCanonicalPath().startsWith(getFilesDir().getCanonicalPath() + File.separator)) return;
                prefs.edit().putString("bootMode", "custom").putString("bootWall", f.getPath()).putBoolean("bootLight", light).commit();
                refreshBackdrop();
            } catch (Throwable ignored) { }
        }

        /** The page has drawn. The wallpaper picture stays behind it, so a frame the page misses is never black. */
        @JavascriptInterface
        public void ready() { }

        @JavascriptInterface
        public void haptic() {
            handler.post(new Runnable() {
                public void run() { web.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); }
            });
        }

        @JavascriptInterface
        public String getInsets() {
            return "{\"top\":" + insetTop + ",\"bottom\":" + insetBottom + "}";
        }

        @JavascriptInterface
        public void setStatusBarHidden(final boolean hide) {
            handler.post(new Runnable() {
                public void run() {
                    hideStatus = hide;
                    if (!isDesk()) prefs.edit().putBoolean("hideStatus2", hide).apply(); // DeX's bar choice is temporary
                    applySystemUi();
                }
            });
        }

        @JavascriptInterface
        public String getBattery() { return batteryJson; }

        // Location

        @JavascriptInterface
        public void requestLocation() {
            handler.post(new Runnable() {
                public void run() {
                    if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[] { Manifest.permission.ACCESS_COARSE_LOCATION }, REQ_LOC);
                    } else {
                        fetchLocation();
                    }
                }
            });
        }

        // Notifications

        @JavascriptInterface
        public boolean notifAccess() { return listenerEnabled(); }

        @JavascriptInterface
        public String getNotifications() {
            NotifService s = NotifService.instance;
            if (s == null) return "[]";
            StatusBarNotification[] arr;
            try { arr = s.getActiveNotifications(); } catch (Exception e) { return "[]"; }
            if (arr == null) return "[]";
            List<StatusBarNotification> list = new ArrayList<StatusBarNotification>(Arrays.asList(arr));
            Collections.sort(list, new Comparator<StatusBarNotification>() {
                public int compare(StatusBarNotification a, StatusBarNotification b) {
                    return Long.compare(b.getPostTime(), a.getPostTime());
                }
            });
            JSONArray out = new JSONArray();
            Map<String, String> labels = new HashMap<String, String>();
            for (StatusBarNotification sbn : list) {
                Notification n = sbn.getNotification();
                if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) continue;
                if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0) continue;
                Bundle ex = n.extras;
                if (ex == null) continue;
                CharSequence title = ex.getCharSequence(Notification.EXTRA_TITLE);
                CharSequence text = ex.getCharSequence(Notification.EXTRA_BIG_TEXT);
                if (text == null) text = ex.getCharSequence(Notification.EXTRA_TEXT);
                if (title == null && text == null) continue;
                String pkg = sbn.getPackageName();
                String label = labels.get(pkg);
                if (label == null) { label = appLabel(pkg); labels.put(pkg, label); }
                JSONObject o = new JSONObject();
                try {
                    o.put("key", sbn.getKey());
                    o.put("pkg", pkg);
                    o.put("app", label);
                    o.put("title", title == null ? "" : title.toString());
                    o.put("text", text == null ? "" : text.toString());
                    o.put("time", sbn.getPostTime());
                    o.put("clearable", sbn.isClearable());
                    o.put("number", n.number);
                } catch (JSONException ignored) { }
                out.put(o);
            }
            return out.toString();
        }

        @JavascriptInterface
        public void openNotification(final String key) {
            handler.post(new Runnable() {
                public void run() {
                    StatusBarNotification sbn = findNotification(key);
                    if (sbn == null) return;
                    Notification n = sbn.getNotification();
                    PendingIntent pi = n.contentIntent;
                    if (pi != null) {
                        try { pi.send(); } catch (Exception e) { toast("Can't open that notification"); }
                    } else {
                        Intent i = getPackageManager().getLaunchIntentForPackage(sbn.getPackageName());
                        if (i != null) start(i, null);
                    }
                    if ((n.flags & Notification.FLAG_AUTO_CANCEL) != 0 && NotifService.instance != null) {
                        try { NotifService.instance.cancelNotification(key); } catch (Exception ignored) { }
                    }
                }
            });
        }

        @JavascriptInterface
        public void dismissNotification(String key) {
            NotifService s = NotifService.instance;
            if (s != null) try { s.cancelNotification(key); } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void clearNotifications() {
            NotifService s = NotifService.instance;
            if (s != null) try { s.cancelAllNotifications(); } catch (Exception ignored) { }
        }

        // Now Playing

        @JavascriptInterface
        public String getMedia() {
            MediaController c = primaryMedia();
            JSONObject o = new JSONObject();
            if (c == null) return "{}";
            try {
                MediaMetadata m = c.getMetadata();
                PlaybackState st = c.getPlaybackState();
                o.put("pkg", c.getPackageName());
                o.put("app", appLabel(c.getPackageName()));
                o.put("playing", st != null && st.getState() == PlaybackState.STATE_PLAYING);
                if (m != null) {
                    String title = m.getString(MediaMetadata.METADATA_KEY_TITLE);
                    String artist = m.getString(MediaMetadata.METADATA_KEY_ARTIST);
                    if (artist == null) artist = m.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST);
                    o.put("title", title == null ? "" : title);
                    o.put("artist", artist == null ? "" : artist);
                    String key = c.getPackageName() + "|" + title + "|" + artist;
                    if (!key.equals(artKey)) {
                        artKey = key;
                        artData = "";
                        Bitmap art = m.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
                        if (art == null) art = m.getBitmap(MediaMetadata.METADATA_KEY_ART);
                        if (art == null) art = m.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON);
                        if (art != null) artData = png(Bitmap.createScaledBitmap(art, 160, 160, true));
                    }
                    o.put("art", artData);
                }
            } catch (Exception ignored) { }
            return o.toString();
        }

        @JavascriptInterface
        public void mediaAction(final String action) {
            handler.post(new Runnable() {
                public void run() {
                    MediaController c = primaryMedia();
                    if (c == null) return;
                    MediaController.TransportControls t = c.getTransportControls();
                    PlaybackState st = c.getPlaybackState();
                    boolean playing = st != null && st.getState() == PlaybackState.STATE_PLAYING;
                    if ("toggle".equals(action)) { if (playing) t.pause(); else t.play(); }
                    else if ("next".equals(action)) t.skipToNext();
                    else if ("prev".equals(action)) t.skipToPrevious();
                    else if ("open".equals(action)) {
                        Intent i = getPackageManager().getLaunchIntentForPackage(c.getPackageName());
                        if (i != null) start(i, null);
                    }
                }
            });
        }

        // Control Center

        // ----- Recent apps & wallpaper -----

        @JavascriptInterface
        public boolean usageAccess() { return usageAllowed(); }

        @JavascriptInterface
        public String getRecents() { return recentsJson(); }

        @JavascriptInterface
        public void pickWallpaper() {
            handler.post(new Runnable() {
                public void run() {
                    Intent pick = new Intent("android.provider.action.PICK_IMAGES").setType("image/*");
                    Intent get = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
                    try {
                        startActivityForResult(android.os.Build.VERSION.SDK_INT >= 33 ? pick : get, REQ_WALL);
                    } catch (Exception e) {
                        try { startActivityForResult(get, REQ_WALL); } catch (Exception e2) { toast("No photo picker found"); }
                    }
                }
            });
        }

        // ----- Theme -----

        /** True while Samsung DeX (desktop mode, with its own taskbar and windowed apps) is on. */
        @JavascriptInterface
        public boolean desktopMode() { return isDesk(); }

        @JavascriptInterface
        public boolean systemDark() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        }

        @JavascriptInterface
        public void setLightBars(final boolean light) {
            handler.post(new Runnable() {
                public void run() {
                    if (lightBars != light) prefs.edit().putBoolean("lightBars", light).apply();
                    lightBars = light; applySystemUi();
                }
            });
        }

        // ----- Lock screen -----

        @JavascriptInterface
        public String lockInfo() {
            KeyguardManager k = keyguard();
            return "{\"locked\":" + (k != null && k.isKeyguardLocked()) + ",\"secure\":" + (k != null && k.isKeyguardSecure())
                    + ",\"enabled\":" + lockEnabled + "}";
        }

        @JavascriptInterface
        public String unlock() {
            final String[] out = { "open" };
            final java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
            handler.post(new Runnable() {
                public void run() { try { out[0] = doUnlock(); } finally { done.countDown(); } }
            });
            try { done.await(1500, java.util.concurrent.TimeUnit.MILLISECONDS); } catch (InterruptedException ignored) { }
            return out[0];
        }

        @JavascriptInterface
        public void setLockScreen(final boolean on) {
            prefs.edit().putBoolean("lockScreen", on).apply();
            handler.post(new Runnable() { public void run() { lockEnabled = on; applyShowWhenLocked(); } });
        }

        // ----- Permissions -----

        @JavascriptInterface
        public boolean hasPermission(String name) { return has(name); }

        @JavascriptInterface
        public void requestPermission(final String name) {
            handler.post(new Runnable() {
                public void run() {
                    String p = permFor(name);
                    if (p == null) return;
                    if (has(name)) { js("window.onPermission&&onPermission(" + JSONObject.quote(name) + ",true)"); return; }
                    if (prefs.getBoolean("asked_" + name, false) && !shouldShowRequestPermissionRationale(p)) {
                        toast("Turn on the permission in App info → Permissions");
                        openSettingsPage(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
                        return;
                    }
                    prefs.edit().putBoolean("asked_" + name, true).apply();
                    pendingPerm = name;
                    requestPermissions(new String[] { p }, REQ_PERM);
                }
            });
        }

        // ----- Calendar -----

        @JavascriptInterface
        public String getEvents(int days) {
            JSONArray arr = new JSONArray();
            if (!has("calendar")) return arr.toString();
            long now = System.currentTimeMillis();
            java.util.Calendar cal = java.util.Calendar.getInstance();
            cal.set(java.util.Calendar.HOUR_OF_DAY, 0);
            cal.set(java.util.Calendar.MINUTE, 0);
            cal.set(java.util.Calendar.SECOND, 0);
            long start = cal.getTimeInMillis();
            long end = start + Math.max(1, Math.min(days, 60)) * 86400000L;
            Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
            ContentUris.appendId(b, start);
            ContentUris.appendId(b, end);
            Cursor c = null;
            try {
                c = getContentResolver().query(b.build(), new String[] {
                        CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END,
                        CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.DISPLAY_COLOR, CalendarContract.Instances.EVENT_LOCATION,
                        CalendarContract.Instances.EVENT_ID },
                        CalendarContract.Instances.VISIBLE + "=1", null, CalendarContract.Instances.BEGIN + " ASC");
                while (c != null && c.moveToNext() && arr.length() < 40) {
                    boolean allDay = c.getInt(3) == 1;
                    long bg = c.getLong(1), en = c.getLong(2);
                    if (allDay) { // all-day events are stored in UTC
                        java.util.TimeZone tz = java.util.TimeZone.getDefault();
                        bg -= tz.getOffset(bg); en -= tz.getOffset(en);
                    }
                    if (en <= now && !allDay) continue;
                    if (allDay && en <= start) continue;
                    JSONObject o = new JSONObject();
                    o.put("title", c.isNull(0) ? "" : c.getString(0));
                    o.put("begin", bg);
                    o.put("end", en);
                    o.put("allDay", allDay);
                    o.put("color", String.format(Locale.US, "#%06X", c.getInt(4) & 0xFFFFFF));
                    o.put("location", c.isNull(5) ? "" : c.getString(5));
                    o.put("id", c.getLong(6));
                    arr.put(o);
                }
            } catch (Exception ignored) {
            } finally {
                if (c != null) c.close();
            }
            return arr.toString();
        }

        @JavascriptInterface
        public void openCalendar(final double when, final double eventId) {
            handler.post(new Runnable() {
                public void run() {
                    Intent i;
                    if (eventId > 0) i = new Intent(Intent.ACTION_VIEW, ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, (long) eventId));
                    else {
                        Uri.Builder u = CalendarContract.CONTENT_URI.buildUpon().appendPath("time");
                        ContentUris.appendId(u, when > 0 ? (long) when : System.currentTimeMillis());
                        i = new Intent(Intent.ACTION_VIEW, u.build());
                    }
                    start(i, "No calendar app found");
                }
            });
        }

        // ----- Photos -----

        @JavascriptInterface
        public void loadPhoto(final int index, final int maxPx) {
            if (!has("photos")) { js("window.onPhoto&&onPhoto({})"); return; }
            new Thread(new Runnable() {
                public void run() {
                    String j;
                    try { j = photoJson(index, Math.max(200, Math.min(maxPx, 1600))); } catch (Throwable t) { j = "{}"; }
                    js("window.onPhoto&&onPhoto(" + j + ")");
                }
            }).start();
        }

        @JavascriptInterface
        public void openPhoto(final String uri) {
            handler.post(new Runnable() {
                public void run() {
                    Intent i = new Intent(Intent.ACTION_VIEW);
                    i.setDataAndType(Uri.parse(uri), "image/*");
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    start(i, "No gallery app found");
                }
            });
        }

        @JavascriptInterface
        public String getControls() {
            JSONObject o = new JSONObject();
            ContentResolver cr = getContentResolver();
            try {
                WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
                boolean wifiOn = wm != null && wm.isWifiEnabled();
                int level = -1;
                ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
                NetworkInfo ni = cm == null ? null : cm.getActiveNetworkInfo();
                if (wifiOn && ni != null && ni.isConnected() && ni.getType() == ConnectivityManager.TYPE_WIFI) {
                    level = WifiManager.calculateSignalLevel(wm.getConnectionInfo().getRssi(), 4);
                }
                o.put("wifi", wifiOn);
                o.put("wifiLevel", level);
                o.put("online", ni != null && ni.isConnected());
            } catch (Exception ignored) { }
            try {
                BluetoothAdapter ba = BluetoothAdapter.getDefaultAdapter();
                o.put("bt", ba != null && ba.isEnabled());
            } catch (Exception e) {
                try { o.put("bt", false); } catch (JSONException ignored) { }
            }
            try {
                o.put("airplane", Settings.Global.getInt(cr, Settings.Global.AIRPLANE_MODE_ON, 0) == 1);
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                int filter = nm.getCurrentInterruptionFilter();
                o.put("dnd", filter > NotificationManager.INTERRUPTION_FILTER_ALL);
                o.put("dndAccess", nm.isNotificationPolicyAccessGranted());
                o.put("rotationLocked", Settings.System.getInt(cr, Settings.System.ACCELEROMETER_ROTATION, 1) == 0);
                o.put("brightness", Settings.System.getInt(cr, Settings.System.SCREEN_BRIGHTNESS, 128) / 255.0);
                AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
                int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                o.put("volume", max > 0 ? am.getStreamVolume(AudioManager.STREAM_MUSIC) / (double) max : 0);
                o.put("torch", torchOn);
                o.put("hasTorch", torchId != null);
                o.put("canWrite", Settings.System.canWrite(MainActivity.this));
                o.put("notifAccess", listenerEnabled());
            } catch (Exception ignored) { }
            return o.toString();
        }

        @JavascriptInterface
        public void control(final String name, final double value) {
            handler.post(new Runnable() {
                public void run() { doControl(name, value); }
            });
        }
    }

    private void doControl(String name, double value) {
        ContentResolver cr = getContentResolver();
        try {
            switch (name) {
                case "wifi":
                    openSettingsPage("android.settings.panel.action.WIFI", null);
                    break;
                case "bt":
                    openSettingsPage(Settings.ACTION_BLUETOOTH_SETTINGS, null);
                    break;
                case "airplane":
                    openSettingsPage(Settings.ACTION_AIRPLANE_MODE_SETTINGS, null);
                    break;
                case "dnd": {
                    NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                    if (!nm.isNotificationPolicyAccessGranted()) {
                        toast("Allow Do Not Disturb access for Slate");
                        openSettingsPage(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS, null);
                    } else {
                        boolean on = nm.getCurrentInterruptionFilter() > NotificationManager.INTERRUPTION_FILTER_ALL;
                        nm.setInterruptionFilter(on ? NotificationManager.INTERRUPTION_FILTER_ALL
                                : NotificationManager.INTERRUPTION_FILTER_PRIORITY);
                    }
                    break;
                }
                case "dndOn":
                case "dndOff": {
                    NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                    if (nm.isNotificationPolicyAccessGranted())
                        nm.setInterruptionFilter("dndOn".equals(name) ? NotificationManager.INTERRUPTION_FILTER_PRIORITY : NotificationManager.INTERRUPTION_FILTER_ALL);
                    break;
                }
                case "rotation":
                    if (needWrite()) break;
                    Settings.System.putInt(cr, Settings.System.ACCELEROMETER_ROTATION,
                            Settings.System.getInt(cr, Settings.System.ACCELEROMETER_ROTATION, 1) == 1 ? 0 : 1);
                    break;
                case "brightness":
                    if (needWrite()) break;
                    Settings.System.putInt(cr, Settings.System.SCREEN_BRIGHTNESS_MODE, Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL);
                    Settings.System.putInt(cr, Settings.System.SCREEN_BRIGHTNESS, (int) Math.max(1, Math.round(value * 255)));
                    break;
                case "volume": {
                    AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
                    int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                    am.setStreamVolume(AudioManager.STREAM_MUSIC, (int) Math.round(value * max), 0);
                    break;
                }
                case "torch":
                    if (torchId == null) { toast("No flashlight on this tablet"); break; }
                    ((CameraManager) getSystemService(CAMERA_SERVICE)).setTorchMode(torchId, !torchOn);
                    break;
                case "timer":
                    if (!start(new Intent("android.intent.action.SHOW_TIMERS"), null)
                            && !start(new Intent(android.provider.AlarmClock.ACTION_SHOW_ALARMS), null)) toast("No clock app found");
                    break;
                case "camera": {
                    KeyguardManager k = keyguard();
                    boolean locked = k != null && k.isKeyguardLocked();
                    if (!locked || !start(new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA_SECURE), null))
                        start(new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA), "No camera app found");
                    break;
                }
                case "calculator":
                    if (!start(Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_CALCULATOR), null)) {
                        PackageManager pm = getPackageManager();
                        Intent i = pm.getLaunchIntentForPackage("com.sec.android.app.popupcalculator");
                        if (i == null) i = pm.getLaunchIntentForPackage("com.google.android.calculator");
                        if (i == null || !start(i, null)) toast("No calculator app found");
                    }
                    break;
                case "notifAccess":
                    openSettingsPage("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS", null);
                    break;
                case "dndAccess":
                    openSettingsPage(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS, null);
                    break;
                case "usageAccess":
                    openSettingsPage(Settings.ACTION_USAGE_ACCESS_SETTINGS, null);
                    break;
                case "overlay":
                    openSettingsPage(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()));
                    break;
                case "writeSettings":
                    openSettingsPage(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:" + getPackageName()));
                    break;
                default:
                    break;
            }
        } catch (Exception e) {
            toast("That control isn't available");
        }
        controlsChanged();
    }

    private boolean needWrite() {
        if (Settings.System.canWrite(this)) return false;
        toast("Allow Slate to modify system settings");
        openSettingsPage(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:" + getPackageName()));
        return true;
    }
}
