package app.slate.home;

import android.app.ActivityOptions;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.Configuration;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.animation.DecelerateInterpolator;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Slate's taskbar over other apps. Samsung's own taskbar belongs to One UI Home and goes away when
 * another launcher is the default, so Slate draws its own: a small handle above Back/Home that opens
 * a bar of your Dock apps and recent apps (or the bar on its own, always showing). It needs
 * "Display over other apps". It hides on Slate's own screen (which has its Dock), in full-screen
 * apps and in Samsung DeX (which has its taskbar).
 */
public class TaskbarService extends Service {
    static TaskbarService instance;
    static boolean slateFront = true;

    private WindowManager wm;
    private WindowManager.LayoutParams lp;
    private FrameLayout root, handleBox;
    private LinearLayout bar;
    private boolean expanded, added, navHidden;
    private JSONObject cfg = new JSONObject();
    private float dp;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Map<String, Drawable> icons = new HashMap<String, Drawable>();
    private final Runnable collapse = new Runnable() {
        public void run() { setExpanded(false); }
    };

    static void start(Context c) {
        Intent i = new Intent(c, TaskbarService.class);
        try {
            if (Build.VERSION.SDK_INT >= 26) Context.class.getMethod("startForegroundService", Intent.class).invoke(c, i);
            else c.startService(i);
        } catch (Throwable t) {
            try { c.startService(i); } catch (Throwable ignored) { }
        }
    }

    static void stop(Context c) {
        try { c.stopService(new Intent(c, TaskbarService.class)); } catch (Throwable ignored) { }
    }

    /** Slate's own screen is showing (it draws its Dock), or not. */
    static void setSlateFront(boolean front) {
        slateFront = front;
        if (instance != null) instance.update(true);
    }

    @Override
    public IBinder onBind(Intent i) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        dp = getResources().getDisplayMetrics().density;
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        goForeground();
        build();
        loadConfig();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        goForeground();
        loadConfig();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        instance = null;
        h.removeCallbacksAndMessages(null);
        if (added) try { wm.removeView(root); } catch (Throwable ignored) { }
        added = false;
        super.onDestroy();
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        update(false);
    }

    // ---------- Set-up ----------

    @SuppressWarnings("deprecation")
    private void goForeground() {
        try {
            Notification.Builder nb;
            if (Build.VERSION.SDK_INT >= 26) {
                Class<?> chC = Class.forName("android.app.NotificationChannel");
                Object ch = chC.getConstructor(String.class, CharSequence.class, int.class).newInstance("taskbar", "Taskbar", 1); // IMPORTANCE_MIN
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                nm.getClass().getMethod("createNotificationChannel", chC).invoke(nm, ch);
                nb = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(this, "taskbar");
            } else {
                nb = new Notification.Builder(this).setPriority(Notification.PRIORITY_MIN);
            }
            nb.setSmallIcon(getApplicationInfo().icon).setContentTitle("Slate taskbar is on").setOngoing(true).setShowWhen(false);
            startForeground(7, nb.build());
        } catch (Throwable ignored) { }
    }

    void loadConfig() {
        try {
            cfg = new JSONObject(getSharedPreferences("slate", MODE_PRIVATE).getString("taskbar", "{}"));
        } catch (Throwable t) {
            cfg = new JSONObject();
        }
        if (!cfg.optBoolean("on")) { stopSelf(); return; }
        styleBar();
        if (!auto()) expanded = true;
        if (expanded) populate();
        update(false);
    }

    private boolean auto() { return cfg.optBoolean("auto", true); }

    private int px(float v) { return Math.round(v * dp); }

    private void build() {
        int type = Build.VERSION.SDK_INT >= 26 ? 2038 /* TYPE_APPLICATION_OVERLAY */ : WindowManager.LayoutParams.TYPE_PHONE;
        lp = new WindowManager.LayoutParams(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        lp.y = px(6);
        lp.windowAnimations = android.R.style.Animation_Toast;

        root = new FrameLayout(this) {
            @Override
            public boolean dispatchTouchEvent(MotionEvent e) {
                if (e.getActionMasked() == MotionEvent.ACTION_OUTSIDE) {
                    if (expanded && auto()) setExpanded(false);
                    return true;
                }
                if (expanded && auto()) { h.removeCallbacks(collapse); h.postDelayed(collapse, 6000); }
                return super.dispatchTouchEvent(e);
            }
        };
        // Full-screen apps (video, games) hide the navigation bar: hide the taskbar with it.
        root.setOnSystemUiVisibilityChangeListener(new View.OnSystemUiVisibilityChangeListener() {
            public void onSystemUiVisibilityChange(int v) {
                navHidden = (v & View.SYSTEM_UI_FLAG_HIDE_NAVIGATION) != 0;
                update(false);
            }
        });
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                if (Build.VERSION.SDK_INT >= 30) {
                    try {
                        int nb = (Integer) Class.forName("android.view.WindowInsets$Type").getMethod("navigationBars").invoke(null);
                        boolean hidden = !(Boolean) WindowInsets.class.getMethod("isVisible", int.class).invoke(in, nb);
                        if (hidden != navHidden) { navHidden = hidden; h.post(new Runnable() { public void run() { update(false); } }); }
                    } catch (Throwable ignored) { }
                }
                return in;
            }
        });

        // The handle: a short pill above Back/Home. Tap it or swipe it up to open the bar.
        handleBox = new FrameLayout(this);
        View pill = new View(this);
        GradientDrawable pd = new GradientDrawable();
        pd.setColor(0xD9FFFFFF);
        pd.setStroke(Math.max(1, px(0.75f)), 0x59000000);
        pd.setCornerRadius(px(4));
        pill.setBackground(pd);
        handleBox.addView(pill, new FrameLayout.LayoutParams(px(96), px(6), Gravity.CENTER));
        handleBox.setContentDescription("Show taskbar");
        handleBox.setOnTouchListener(new View.OnTouchListener() {
            float y0;
            boolean done;
            public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN: y0 = e.getRawY(); done = false; return true;
                    case MotionEvent.ACTION_MOVE:
                        if (!done && y0 - e.getRawY() > px(8)) { done = true; setExpanded(true); }
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (!done) setExpanded(true);
                        return true;
                }
                return true;
            }
        });
        root.addView(handleBox, new FrameLayout.LayoutParams(px(150), px(26), Gravity.CENTER));

        bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(px(10), px(8), px(10), px(8));
        bar.setElevation(px(10));
        root.addView(bar, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        bar.setVisibility(View.GONE);
    }

    private void styleBar() {
        boolean light = cfg.optBoolean("light");
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(light ? 0xEDF4F4F7 : 0xE61F1F23);
        bg.setStroke(Math.max(1, px(0.75f)), light ? 0x1F000000 : 0x26FFFFFF);
        bg.setCornerRadius(px(24));
        bar.setBackground(bg);
    }

    // ---------- Contents ----------

    private void populate() {
        bar.removeAllViews();
        Set<String> pinned = new HashSet<String>();
        JSONArray apps = cfg.optJSONArray("apps");
        int n = 0;
        if (apps != null) for (int i = 0; i < apps.length() && n < 12; i++) {
            String id = apps.optString(i, "");
            if (id.isEmpty()) continue;
            if (addIcon(id)) { n++; pinned.add(pkgOf(id)); }
        }
        if (cfg.optBoolean("recents")) {
            List<String> rec = recents(pinned, 3);
            if (!rec.isEmpty()) {
                if (n > 0) {
                    View sep = new View(this);
                    sep.setBackgroundColor(cfg.optBoolean("light") ? 0x26000000 : 0x33FFFFFF);
                    LinearLayout.LayoutParams sl = new LinearLayout.LayoutParams(Math.max(1, px(1)), px(34));
                    sl.setMargins(px(8), 0, px(8), 0);
                    bar.addView(sep, sl);
                }
                for (String p : rec) addIcon(p);
            }
        }
    }

    private static String pkgOf(String id) { int s = id.indexOf('/'); return s > 0 ? id.substring(0, s) : id; }

    private boolean addIcon(final String id) {
        Drawable d = icons.get(id);
        if (d == null) {
            try {
                PackageManager pm = getPackageManager();
                int s = id.indexOf('/');
                d = s > 0 ? pm.getActivityIcon(new ComponentName(id.substring(0, s), id.substring(s + 1))) : pm.getApplicationIcon(id);
                icons.put(id, d);
            } catch (Throwable t) {
                return false;
            }
        }
        final ImageView iv = new ImageView(this);
        iv.setImageDrawable(d);
        iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
        iv.setContentDescription(id);
        iv.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { launch(id, iv); }
        });
        iv.setOnTouchListener(new View.OnTouchListener() {
            public boolean onTouch(View v, MotionEvent e) {
                int a = e.getActionMasked();
                if (a == MotionEvent.ACTION_DOWN) v.animate().scaleX(.88f).scaleY(.88f).setDuration(90).start();
                else if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) v.animate().scaleX(1f).scaleY(1f).setDuration(160).start();
                return false;
            }
        });
        LinearLayout.LayoutParams il = new LinearLayout.LayoutParams(px(46), px(46));
        il.setMargins(px(5), 0, px(5), 0);
        bar.addView(iv, il);
        return true;
    }

    private void launch(String id, View from) {
        try {
            Intent i;
            int s = id.indexOf('/');
            if (s > 0) {
                i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
                i.setComponent(new ComponentName(id.substring(0, s), id.substring(s + 1)));
            } else {
                i = getPackageManager().getLaunchIntentForPackage(id);
            }
            if (i == null) return;
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
            android.os.Bundle o = null;
            try { o = ActivityOptions.makeScaleUpAnimation(from, 0, 0, from.getWidth(), from.getHeight()).toBundle(); } catch (Throwable ignored) { }
            startActivity(i, o);
        } catch (Throwable ignored) { }
        if (auto()) h.postDelayed(collapse, 250);
    }

    /** Apps used most recently (needs Usage Access), leaving out the bar's own apps and launchers. */
    private List<String> recents(Set<String> skip, int max) {
        List<String> out = new ArrayList<String>();
        try {
            UsageStatsManager um = (UsageStatsManager) getSystemService("usagestats");
            long now = System.currentTimeMillis();
            final Map<String, Long> last = new HashMap<String, Long>();
            UsageEvents ev = um.queryEvents(now - 86400000L, now);
            UsageEvents.Event e = new UsageEvents.Event();
            while (ev.hasNextEvent()) {
                ev.getNextEvent(e);
                if (e.getEventType() == UsageEvents.Event.MOVE_TO_FOREGROUND) last.put(e.getPackageName(), e.getTimeStamp());
            }
            Set<String> no = new HashSet<String>(skip);
            no.add(getPackageName());
            no.add("com.android.systemui");
            Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
            for (ResolveInfo r : getPackageManager().queryIntentActivities(home, 0)) no.add(r.activityInfo.packageName);
            List<String> pkgs = new ArrayList<String>(last.keySet());
            java.util.Collections.sort(pkgs, new java.util.Comparator<String>() {
                public int compare(String a, String b) { return Long.compare(last.get(b), last.get(a)); }
            });
            for (String p : pkgs) {
                if (out.size() >= max) break;
                if (no.contains(p) || getPackageManager().getLaunchIntentForPackage(p) == null) continue;
                out.add(p);
            }
        } catch (Throwable ignored) { }
        return out;
    }

    // ---------- Showing ----------

    private void setExpanded(boolean e) {
        h.removeCallbacks(collapse);
        if (!auto()) e = true;
        boolean opening = e && !expanded;
        expanded = e;
        if (opening) populate();
        update(false);
        if (opening) {
            bar.setAlpha(0f);
            bar.setTranslationY(px(18));
            bar.animate().alpha(1f).translationY(0).setDuration(240).setInterpolator(new DecelerateInterpolator(2.2f)).start();
            if (auto()) h.postDelayed(collapse, 6000);
        }
    }

    private boolean isDesk() {
        try {
            Configuration c = getResources().getConfiguration();
            Class<?> k = c.getClass();
            return k.getField("SEM_DESKTOP_MODE_ENABLED").getInt(k) == k.getField("semDesktopModeEnabled").getInt(c);
        } catch (Throwable t) {
            return false;
        }
    }

    /** Adds, resizes or removes the overlay window to match the state. fresh: just left Slate, so refresh recents. */
    void update(boolean fresh) {
        boolean show = cfg.optBoolean("on") && !slateFront && !navHidden && !isDesk();
        if (!show) {
            if (auto()) expanded = false;
            if (added) { try { wm.removeView(root); } catch (Throwable ignored) { } added = false; }
            return;
        }
        if (!auto()) { if (!expanded || fresh) { expanded = true; populate(); } }
        else if (fresh && expanded) populate();
        handleBox.setVisibility(expanded ? View.GONE : View.VISIBLE);
        bar.setVisibility(expanded ? View.VISIBLE : View.GONE);
        int base = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL;
        lp.flags = expanded && auto() ? base | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH : base;
        try {
            if (!added) { wm.addView(root, lp); added = true; }
            else wm.updateViewLayout(root, lp);
        } catch (Throwable t) {
            added = false; // no permission any more
        }
    }
}
