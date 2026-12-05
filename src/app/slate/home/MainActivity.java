package app.slate.home;

import android.Manifest;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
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
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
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
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {
    private static final int BG = 0xFF0A0A0B;
    private static final int REQ_LOC = 7;

    private WebView web;
    private SharedPreferences prefs;
    private BroadcastReceiver pkgReceiver;
    private BroadcastReceiver batReceiver;
    private volatile String batteryJson = "{\"level\":-1,\"charging\":false}";
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Map<String, String> iconCache = new HashMap<String, String>();
    private boolean locDone;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("slate", MODE_PRIVATE);

        Window w = getWindow();
        w.setStatusBarColor(BG);
        w.setNavigationBarColor(BG);

        web = new WebView(this);
        web.setBackgroundColor(BG);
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
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");

        pkgReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) {
                synchronized (iconCache) { iconCache.clear(); }
                js("window.onAppsChanged&&onAppsChanged()");
            }
        };
        IntentFilter f = new IntentFilter();
        f.addAction(Intent.ACTION_PACKAGE_ADDED);
        f.addAction(Intent.ACTION_PACKAGE_REMOVED);
        f.addAction(Intent.ACTION_PACKAGE_CHANGED);
        f.addAction(Intent.ACTION_PACKAGE_REPLACED);
        f.addDataScheme("package");
        registerReceiver(pkgReceiver, f);

        batReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) { onBatteryIntent(i); }
        };
        Intent sticky = registerReceiver(batReceiver, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (sticky != null) onBatteryIntent(sticky);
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

    @Override
    protected void onResume() {
        super.onResume();
        js("window.onResume&&onResume()");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        js("window.onHome&&onHome()");
    }

    @Override
    public void onBackPressed() {
        // A home screen never exits on Back; let the page close any open panel.
        js("window.onBack&&onBack()");
    }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(pkgReceiver); } catch (Exception ignored) { }
        try { unregisterReceiver(batReceiver); } catch (Exception ignored) { }
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private void js(final String code) {
        handler.post(new Runnable() {
            public void run() {
                if (web != null) web.evaluateJavascript(code, null);
            }
        });
    }

    private void toast(String msg) {
        js("window.toast&&toast(" + JSONObject.quote(msg) + ")");
    }

    private void start(Intent i, String failMsg) {
        try {
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            toast(failMsg);
        }
    }

    private void openExternal(String url) {
        start(new Intent(Intent.ACTION_VIEW, Uri.parse(url)), "No app can open this link");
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
        String[] providers = { LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER };
        for (String p : providers) {
            try {
                if (lm.isProviderEnabled(p)) {
                    lm.requestLocationUpdates(p, 0, 0, ll, Looper.getMainLooper());
                    requested = true;
                }
            } catch (Exception ignored) { }
        }
        if (!requested && fallback == null) {
            locError("Turn on Location in Android settings");
            return;
        }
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
        final double lat = l.getLatitude();
        final double lon = l.getLongitude();
        new Thread(new Runnable() {
            public void run() {
                String name = "";
                try {
                    if (Geocoder.isPresent()) {
                        List<Address> a = new Geocoder(MainActivity.this, Locale.getDefault())
                                .getFromLocation(lat, lon, 1);
                        if (a != null && !a.isEmpty()) {
                            Address ad = a.get(0);
                            if (ad.getLocality() != null) name = ad.getLocality();
                            else if (ad.getSubAdminArea() != null) name = ad.getSubAdminArea();
                            else if (ad.getAdminArea() != null) name = ad.getAdminArea();
                        }
                    }
                } catch (Exception ignored) { }
                js("window.onNativeLocation&&onNativeLocation(" + lat + "," + lon + ","
                        + JSONObject.quote(name) + ")");
            }
        }).start();
    }

    // ---------- ChatGPT ----------

    private static final String CHATGPT = "com.openai.chatgpt";

    // Hands a question to the ChatGPT app (share, then link), falling back to chatgpt.com in the browser.
    private void openChatGPT(String q) {
        PackageManager pm = getPackageManager();
        Intent app = pm.getLaunchIntentForPackage(CHATGPT);
        String web = q.isEmpty() ? "https://chatgpt.com/" : "https://chatgpt.com/?q=" + Uri.encode(q);
        if (app == null) { openExternal(web); return; }
        if (!q.isEmpty()) {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, q);
            send.setPackage(CHATGPT);
            if (send.resolveActivity(pm) != null) { start(send, "Can't open ChatGPT"); return; }
            Intent view = new Intent(Intent.ACTION_VIEW, Uri.parse(web));
            view.setPackage(CHATGPT);
            copy(q);
            if (view.resolveActivity(pm) != null) { start(view, "Can't open ChatGPT"); return; }
            toast("Question copied: paste it into ChatGPT");
        }
        start(app, "Can't open ChatGPT");
    }

    private void copy(String text) {
        ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Question", text));
    }

    // ---------- Icon helpers ----------

    private static Bitmap render(Drawable d, int size) {
        Bitmap bm = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bm);
        d.setBounds(0, 0, size, size);
        d.draw(c);
        return bm;
    }

    private static String png(Bitmap bm) {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        bm.compress(Bitmap.CompressFormat.PNG, 100, bo);
        return "data:image/png;base64," + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
    }

    private static boolean isAdaptive(Drawable d) {
        try {
            return Class.forName("android.graphics.drawable.AdaptiveIconDrawable").isInstance(d);
        } catch (Throwable t) {
            return false;
        }
    }

    // AdaptiveIconDrawable layers via reflection (APIs newer than the build platform).
    private static Drawable layer(Drawable d, String method) {
        try {
            Object r = d.getClass().getMethod(method).invoke(d);
            return r instanceof Drawable ? ((Drawable) r).mutate() : null;
        } catch (Throwable t) {
            return null;
        }
    }

    // ---------- JavaScript bridge ----------

    class Bridge {
        @JavascriptInterface
        public String getApps() {
            PackageManager pm = getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN);
            main.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> list = pm.queryIntentActivities(main, 0);
            List<JSONObject> out = new ArrayList<JSONObject>();
            for (ResolveInfo ri : list) {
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

        /**
         * Returns JSON for an app icon:
         *  kind "full"   - adaptive icon rendered edge to edge (background + foreground), so the page
         *                  can give every icon the same rounded shape
         *  kind "legacy" - an old-style icon, shown as is
         */
        @JavascriptInterface
        public String getIcon(String id) {
            synchronized (iconCache) {
                String c = iconCache.get(id);
                if (c != null) return c;
            }
            JSONObject out = new JSONObject();
            try {
                PackageManager pm = getPackageManager();
                Drawable d;
                int slash = id.indexOf('/');
                if (slash > 0) {
                    d = pm.getActivityIcon(new ComponentName(id.substring(0, slash), id.substring(slash + 1)));
                } else {
                    d = pm.getApplicationIcon(id);
                }
                d = d.mutate();
                Bitmap bm = null;
                if (isAdaptive(d)) {
                    Drawable bg = layer(d, "getBackground");
                    Drawable fg = layer(d, "getForeground");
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
        public void askChatGPT(final String query) {
            handler.post(new Runnable() {
                public void run() { openChatGPT(query == null ? "" : query.trim()); }
            });
        }

        @JavascriptInterface
        public String getBattery() {
            return batteryJson;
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
        public void openUrl(final String url) {
            handler.post(new Runnable() { public void run() { openExternal(url); } });
        }

        @JavascriptInterface
        public void openSettings() {
            start(new Intent(Settings.ACTION_SETTINGS), "Can't open settings");
        }

        @JavascriptInterface
        public void openHomeSettings() {
            try {
                Intent i = new Intent(Settings.ACTION_HOME_SETTINGS);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception e) {
                start(new Intent(Settings.ACTION_SETTINGS), "Can't open settings");
            }
        }

        @JavascriptInterface
        public void appInfo(String pkg) {
            start(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)),
                    "Can't open app info");
        }

        @JavascriptInterface
        public boolean isDefaultHome() {
            Intent h = new Intent(Intent.ACTION_MAIN);
            h.addCategory(Intent.CATEGORY_HOME);
            ResolveInfo ri = getPackageManager().resolveActivity(h, PackageManager.MATCH_DEFAULT_ONLY);
            return ri != null && ri.activityInfo != null && getPackageName().equals(ri.activityInfo.packageName);
        }

        @JavascriptInterface
        public String load(String key) {
            return prefs.getString(key, null);
        }

        @JavascriptInterface
        public void save(String key, String value) {
            prefs.edit().putString(key, value).apply();
        }

        @JavascriptInterface
        public void haptic() {
            handler.post(new Runnable() {
                public void run() { web.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); }
            });
        }

        @JavascriptInterface
        public void requestLocation() {
            handler.post(new Runnable() {
                public void run() {
                    if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                            != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[] { Manifest.permission.ACCESS_COARSE_LOCATION }, REQ_LOC);
                    } else {
                        fetchLocation();
                    }
                }
            });
        }
    }
}
