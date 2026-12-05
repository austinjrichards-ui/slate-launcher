package app.slate.home;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.bluetooth.BluetoothAdapter;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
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
    private static final String CHATGPT = "com.openai.chatgpt";

    static volatile MainActivity current;

    private WebView web;
    private SharedPreferences prefs;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Map<String, String> iconCache = new HashMap<String, String>();
    private BroadcastReceiver pkgReceiver, batReceiver, ctlReceiver;
    private volatile String batteryJson = "{\"level\":-1,\"charging\":false}";
    private boolean locDone;

    private boolean hideStatus = true;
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
        hideStatus = prefs.getBoolean("hideStatus", true);

        Window w = getWindow();
        w.setStatusBarColor(0x00000000);
        w.setNavigationBarColor(0x00000000);
        try { // Android 10+: no grey scrim behind gesture navigation
            Window.class.getMethod("setNavigationBarContrastEnforced", boolean.class).invoke(w, false);
        } catch (Throwable ignored) { }

        web = new WebView(this);
        web.setBackgroundColor(0xFF000000);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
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
                float d = getResources().getDisplayMetrics().density;
                insetTop = hideStatus ? 0 : in.getSystemWindowInsetTop() / d;
                insetBottom = in.getSystemWindowInsetBottom() / d;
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
    }

    @Override
    protected void onResume() {
        super.onResume();
        applySystemUi();
        setupMedia();
        js("window.onResume&&onResume()");
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applySystemUi();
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
        for (BroadcastReceiver r : new BroadcastReceiver[] { pkgReceiver, batReceiver, ctlReceiver }) {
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

    // ---------- Location ----------

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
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

        @JavascriptInterface
        public void launch(final String id) {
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
                    i.addFlags(Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
                    start(i, "Can't open that app");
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
                    prefs.edit().putBoolean("hideStatus", hide).apply();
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
                case "camera":
                    start(new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA), "No camera app found");
                    break;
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
