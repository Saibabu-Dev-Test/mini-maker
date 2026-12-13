package com.minimaker.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.SystemClock;

/**
 * Foreground service that runs while a video export is rendering, so Android keeps the
 * app process (and the WebView doing the rendering) alive when the user leaves the app.
 * Started / updated / stopped from JS through window.MMBg (see MainActivity.Bridge).
 */
public class RenderService extends Service {
    static final String CH = "render";
    static final String CH_DONE = "render_done";
    static final int ID = 101;
    static final int ID_DONE = 102;
    static final String ACT_START = "start", ACT_PROGRESS = "progress", ACT_STOP = "stop";

    static volatile boolean running = false;
    static volatile int percent = 0;

    private PowerManager.WakeLock wake;
    private long lastNotify = 0;
    private int lastShown = -1;

    static void send(Context c, String act, int pct) {
        Intent i = new Intent(c, RenderService.class).setAction(act).putExtra("p", pct);
        try {
            if (ACT_START.equals(act)) {
                if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
            } else if (running) {
                c.startService(i);
            }
        } catch (Exception e) {
            // e.g. ForegroundServiceStartNotAllowedException when started from the background
            running = false;
        }
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String act = intent != null ? intent.getAction() : null;
        int p = intent != null ? intent.getIntExtra("p", 0) : 0;
        if (act == null || ACT_START.equals(act)) {
            channels();
            percent = Math.max(0, p);
            Notification n = build(percent);
            try {
                if (Build.VERSION.SDK_INT >= 35) {
                    startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROCESSING);
                } else if (Build.VERSION.SDK_INT >= 29) {
                    startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
                } else {
                    startForeground(ID, n);
                }
            } catch (Exception e) {
                running = false; stopSelf(); return START_NOT_STICKY;
            }
            running = true;
            lastShown = percent; lastNotify = SystemClock.elapsedRealtime();
            if (wake == null) {
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MiniMaker:render");
                wake.setReferenceCounted(false);
            }
            if (!wake.isHeld()) wake.acquire(6 * 60 * 60 * 1000L); // safety cap 6 h
            MainActivity.onServiceState(true);
        } else if (ACT_PROGRESS.equals(act)) {
            percent = Math.max(0, Math.min(100, p));
            long now = SystemClock.elapsedRealtime();
            if (running && percent != lastShown && (now - lastNotify > 700 || percent >= 100)) {
                lastShown = percent; lastNotify = now;
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                try { nm.notify(ID, build(percent)); } catch (Exception ignored) {}
            }
        } else if (ACT_STOP.equals(act)) {
            boolean ok = p >= 100;
            finish(ok);
        }
        return START_NOT_STICKY;
    }

    private void finish(boolean announce) {
        boolean was = running;
        running = false;
        try { if (wake != null && wake.isHeld()) wake.release(); } catch (Exception ignored) {}
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
        stopSelf();
        MainActivity.onServiceState(false);
        if (was && announce && !MainActivity.inForeground) {
            try {
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH_DONE) : new Notification.Builder(this);
                b.setSmallIcon(android.R.drawable.stat_sys_download_done)
                        .setContentTitle("Video ready")
                        .setContentText("Tap to open Mini Maker and save your video")
                        .setContentIntent(openApp())
                        .setAutoCancel(true);
                nm.notify(ID_DONE, b.build());
            } catch (Exception ignored) {}
        }
    }

    @Override
    public void onTimeout(int startId, int fgsType) {
        // Android 15 time limit for mediaProcessing / dataSync services
        finish(false);
    }

    @Override
    public void onDestroy() {
        running = false;
        try { if (wake != null && wake.isHeld()) wake.release(); } catch (Exception ignored) {}
        super.onDestroy();
    }

    private PendingIntent openApp() {
        Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        return PendingIntent.getActivity(this, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void channels() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm.getNotificationChannel(CH) == null) {
            NotificationChannel c = new NotificationChannel(CH, "Video rendering", NotificationManager.IMPORTANCE_LOW);
            c.setDescription("Shown while a video is being rendered");
            c.setShowBadge(false);
            nm.createNotificationChannel(c);
        }
        if (nm.getNotificationChannel(CH_DONE) == null) {
            NotificationChannel c = new NotificationChannel(CH_DONE, "Video ready", NotificationManager.IMPORTANCE_DEFAULT);
            nm.createNotificationChannel(c);
        }
    }

    private Notification build(int pct) {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.stat_sys_download)
                .setContentTitle("Rendering video… " + pct + "%")
                .setContentText("Mini Maker keeps rendering in the background")
                .setProgress(100, pct, pct <= 0)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(openApp());
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }
}
