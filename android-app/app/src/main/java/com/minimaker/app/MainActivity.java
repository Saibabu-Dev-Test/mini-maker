package com.minimaker.app;

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.AttributeSet;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Mini Maker = a WebView wrapper around the Mini Maker web app.
 * v106: the app opens the LIVE GitHub Pages site (REMOTE_URL), so every new web version reaches the app
 * without a new APK (the site's sw.js caches it, so later launches also work offline). The files bundled in
 * assets/www (served from https://appassets.androidplatform.net/, LOCAL_URL) are only the fallback when the
 * live site cannot load (offline before the site was ever opened, or the main page fails to load).
 * The native bridge (MMBgNative / page shim) and camera / mic are only given to these two origins.
 * The WebView lives in this app's own process, so the RenderService keeps an export
 * rendering while the app is in the background (a TWA could not: Chrome froze the tab).
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String LOCAL_URL = "https://" + HOST + "/index.html?source=app";
    static final String REMOTE_URL = "https://saibabu-dev-test.github.io/mini-maker/?source=app";
    static final String REMOTE_HOST = "saibabu-dev-test.github.io";
    static final String REMOTE_PATH = "/mini-maker/";
    static final String LOCAL_ORIGIN = "https://" + HOST;
    static final String REMOTE_ORIGIN = "https://" + REMOTE_HOST;
    /** origins that get MMBgNative, the page shim, downloads and camera / mic */
    static final Set<String> OUR_ORIGINS = new HashSet<>(java.util.Arrays.asList(LOCAL_ORIGIN, REMOTE_ORIGIN));
    /** first load of the live site: if nothing loads in this time and the site never opened before, use the bundle */
    static final long FIRST_LOAD_TIMEOUT_MS = 25000;

    static volatile boolean inForeground = false;
    private static WeakReference<MainActivity> current = new WeakReference<>(null);

    private static final int REQ_FILE = 11, REQ_MEDIA = 12, REQ_NOTIFY = 13, REQ_STORAGE = 14;

    private MMWebView web;
    private FrameLayout root;
    private View customView;
    private WebChromeClient.CustomViewCallback customCb;
    private ValueCallback<Uri[]> fileCb;
    private PermissionRequest pendingPerm;
    private WebViewAssetLoader loader;
    private final Handler ui = new Handler(Looper.getMainLooper());
    /** origin of the page in the main frame (read by the JS bridge on its own thread) */
    private volatile String pageOrigin = "";
    private boolean triedLocal = false;
    private boolean remotePending = false;
    private final Runnable firstLoadTimeout = () -> {
        if (remotePending && !remoteEverOk() && hasBundle()) { remotePending = false; loadLocal("slow"); }
    };

    /** WebView that can keep "being visible" while a render runs in the background, so Chromium
     *  does not hide the page (hidden pages get their timers throttled to ~1/s and rAF stopped). */
    public static class MMWebView extends WebView {
        int realVis = View.VISIBLE;
        public MMWebView(Context c) { super(c); }
        public MMWebView(Context c, AttributeSet a) { super(c, a); }
        @Override protected void onWindowVisibilityChanged(int v) {
            realVis = v;
            if (v != View.VISIBLE && RenderService.running) { super.onWindowVisibilityChanged(View.VISIBLE); return; }
            super.onWindowVisibilityChanged(v);
        }
        void applyRealVisibility() { super.onWindowVisibilityChanged(realVis); }
    }

    // ---------------------------------------------------------------- lifecycle

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        current = new WeakReference<>(this);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
        if (Build.VERSION.SDK_INT >= 28) {
            w.getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#111111"));
        web = new MMWebView(this);
        web.setBackgroundColor(Color.parseColor("#111111"));
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        immersive();
        setupWebView();
        if (state != null) web.restoreState(state);
        if (web.getUrl() == null) loadStart();
    }

    /** v106: live site first; bundled copy only when offline and the live site never opened on this phone. */
    private void loadStart() {
        if (hasBundle() && !online() && !remoteEverOk()) { loadLocal("offline"); return; }
        loadRemote();
    }

    private void loadRemote() {
        remotePending = true;
        web.loadUrl(REMOTE_URL);
        if (!remoteEverOk() && hasBundle()) { ui.removeCallbacks(firstLoadTimeout); ui.postDelayed(firstLoadTimeout, FIRST_LOAD_TIMEOUT_MS); }
    }

    private void loadLocal(String why) {
        if (triedLocal || !hasBundle()) return;
        triedLocal = true;
        remotePending = false;
        ui.removeCallbacks(firstLoadTimeout);
        web.stopLoading();
        web.loadUrl(LOCAL_URL);
        toast("Offline: opened the copy inside the app · the latest version opens when you are online");
    }

    private boolean remoteEverOk() { return getSharedPreferences("mm", MODE_PRIVATE).getBoolean("remoteOk", false); }

    private boolean online() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            if (Build.VERSION.SDK_INT >= 23) {
                NetworkCapabilities c = cm.getNetworkCapabilities(cm.getActiveNetwork());
                return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
            }
            NetworkInfo n = cm.getActiveNetworkInfo();
            return n != null && n.isConnected();
        } catch (Exception e) { return true; }
    }

    static String originOf(Uri u) {
        if (u == null || u.getScheme() == null || u.getHost() == null) return "";
        String o = u.getScheme().toLowerCase(Locale.ROOT) + "://" + u.getHost().toLowerCase(Locale.ROOT);
        if (u.getPort() != -1 && u.getPort() != 443) o += ":" + u.getPort();
        return o;
    }

    static boolean isOurs(Uri u) { return OUR_ORIGINS.contains(originOf(u)); }

    /** our app pages: the bundle, or the live site under /mini-maker/ (not other github.io pages) */
    static boolean isOurPage(Uri u) {
        String o = originOf(u);
        if (LOCAL_ORIGIN.equals(o)) return true;
        if (!REMOTE_ORIGIN.equals(o)) return false;
        String p = u.getPath() == null ? "" : u.getPath();
        return p.equals("/mini-maker") || p.startsWith(REMOTE_PATH);
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override protected void onResume() {
        super.onResume();
        inForeground = true;
        web.onResume();
        web.resumeTimers();
        immersive();
    }

    @Override protected void onPause() {
        super.onPause();
        inForeground = false;
        // While a render runs the WebView must keep running: no onPause(), no pauseTimers().
        if (!RenderService.running) web.onPause();
    }

    @Override protected void onDestroy() {
        if (current.get() == this) current = new WeakReference<>(null);
        if (RenderService.running) RenderService.send(this, RenderService.ACT_STOP, 0);
        try { root.removeView(web); web.destroy(); } catch (Exception ignored) {}
        super.onDestroy();
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }

    @Override
    public void onBackPressed() {
        if (customView != null) { hideCustom(); return; }
        if (web.canGoBack()) { web.goBack(); return; }
        moveTaskToBack(true); // keep the editor (and any render) alive
    }

    /** Called by RenderService when it starts / stops. */
    static void onServiceState(boolean on) {
        MainActivity a = current.get();
        if (a == null) return;
        a.ui.post(() -> {
            if (a.web == null) return;
            if (!on) {
                a.web.applyRealVisibility();
                if (!inForeground) a.web.onPause();
            }
        });
    }

    private void immersive() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    // ---------------------------------------------------------------- WebView

    private boolean hasBundle() {
        try (InputStream in = getAssets().open("www/index.html")) { return in != null; } catch (IOException e) { return false; }
    }

    private void setupWebView() {
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setTextZoom(100);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " MiniMakerApp/" + appVersion());
        if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        web.setKeepScreenOn(false);

        loader = new WebViewAssetLoader.Builder().setDomain(HOST).addPathHandler("/", new WwwHandler()).build();

        web.addJavascriptInterface(new Bridge(), "MMBgNative");
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            // only our two origins get the shim (window.MMBg, downloads to Downloads/MiniMaker)
            try { WebViewCompat.addDocumentStartJavaScript(web, SHIM, OUR_ORIGINS); } catch (Exception ignored) {}
        }

        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (isOurPage(u)) return false;
                String sch = u.getScheme() == null ? "" : u.getScheme().toLowerCase(Locale.ROOT);
                if (sch.equals("blob") || sch.equals("data") || sch.equals("about")) return false;
                // web frames inside our page (3D Studio, sign-in widgets) stay in it; upi: / intent: links go to Android
                if (!r.isForMainFrame() && (sch.equals("https") || sch.equals("http"))) return false;
                // UPI pay links, sign-in pages, other sites: hand to Android
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { toast("No app can open this link"); }
                return true;
            }
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap fav) {
                pageOrigin = originOf(Uri.parse(url));
            }
            @Override public void onPageCommitVisible(WebView v, String url) {
                Uri u = Uri.parse(url);
                if (REMOTE_ORIGIN.equals(originOf(u)) && remotePending) {
                    remotePending = false;
                    ui.removeCallbacks(firstLoadTimeout);
                    getSharedPreferences("mm", MODE_PRIVATE).edit().putBoolean("remoteOk", true).apply();
                }
            }
            @Override public void onPageFinished(WebView v, String url) {
                pageOrigin = originOf(Uri.parse(url));
                if (OUR_ORIGINS.contains(pageOrigin)) v.evaluateJavascript(SHIM, null);
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                // the live site's main page did not load (offline and not in the site's cache): use the bundle
                if (r.isForMainFrame() && REMOTE_ORIGIN.equals(originOf(r.getUrl()))) ui.post(() -> loadLocal("error"));
            }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse resp) {
                if (r.isForMainFrame() && REMOTE_ORIGIN.equals(originOf(r.getUrl())) && resp != null && resp.getStatusCode() >= 500
                        && !remoteEverOk()) ui.post(() -> loadLocal("http"));
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // the page renderer died (out of memory on a big export): rebuild instead of crashing the app
                if (RenderService.running) RenderService.send(MainActivity.this, RenderService.ACT_STOP, 0);
                toast("Mini Maker restarted the editor (out of memory?) · your drafts are saved");
                recreate();
                return true;
            }
        });

        try {
            ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
                @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) {
                    return loader.shouldInterceptRequest(r.getUrl());
                }
            });
        } catch (Exception ignored) {}

        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                String[] mimes = mimeFilter(p.getAcceptTypes());
                if (mimes != null) {
                    if (mimes.length == 1) i.setType(mimes[0]); else i.putExtra(Intent.EXTRA_MIME_TYPES, mimes);
                }
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(Intent.createChooser(i, "Choose file"), REQ_FILE); }
                catch (Exception e) { fileCb = null; toast("No file picker found"); return false; }
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest r) { ui.post(() -> handlePermission(r)); }
            @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (pendingPerm == r) pendingPerm = null; }
            @Override public void onShowCustomView(View view, CustomViewCallback cb) {
                if (customView != null) { cb.onCustomViewHidden(); return; }
                customView = view; customCb = cb;
                root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                immersive();
            }
            @Override public void onHideCustomView() { hideCustom(); }
        });

        web.setDownloadListener((url, ua, cd, mime, len) -> {
            String name = URLUtil.guessFileName(url, cd, mime);
            if (url.startsWith("blob:") || url.startsWith("data:")) {
                web.evaluateJavascript("window.__mmSave&&window.__mmSave(" + jsq(url) + "," + jsq(name) + ")", null);
            } else {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { toast("Can't download this file"); }
            }
        });
    }

    private void hideCustom() {
        if (customView == null) return;
        root.removeView(customView);
        customView = null;
        if (customCb != null) customCb.onCustomViewHidden();
        customCb = null;
        immersive();
    }

    private static String[] mimeFilter(String[] accept) {
        if (accept == null) return null;
        List<String> out = new ArrayList<>();
        for (String a0 : accept) {
            if (a0 == null) continue;
            for (String a : a0.split(",")) {
                a = a.trim().toLowerCase(Locale.ROOT);
                if (a.isEmpty()) continue;
                if (a.startsWith(".")) {
                    String m = MimeTypeMap.getSingleton().getMimeTypeFromExtension(a.substring(1));
                    if (m == null) return null; // an unknown extension (.mmstudio.json etc.): let the user pick anything
                    out.add(m);
                } else if (a.contains("/")) out.add(a);
            }
        }
        if (out.isEmpty() || out.contains("*/*")) return null;
        return out.toArray(new String[0]);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_FILE || fileCb == null) return;
        Uri[] out = null;
        if (res == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int n = data.getClipData().getItemCount();
                out = new Uri[n];
                for (int k = 0; k < n; k++) out[k] = data.getClipData().getItemAt(k).getUri();
            } else if (data.getData() != null) out = new Uri[]{data.getData()};
        }
        fileCb.onReceiveValue(out);
        fileCb = null;
    }

    // ---------------------------------------------------------------- permissions

    private void handlePermission(PermissionRequest r) {
        if (!isOurs(r.getOrigin())) { r.deny(); return; } // camera / mic only for Mini Maker itself
        List<String> need = new ArrayList<>();
        for (String res : r.getResources()) {
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) need.add(Manifest.permission.RECORD_AUDIO);
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) need.add(Manifest.permission.CAMERA);
        }
        List<String> missing = new ArrayList<>();
        for (String p : need) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) missing.add(p);
        if (missing.isEmpty()) { grantAllowed(r); return; }
        if (pendingPerm != null) pendingPerm.deny();
        pendingPerm = r;
        requestPermissions(missing.toArray(new String[0]), REQ_MEDIA);
    }

    private void grantAllowed(PermissionRequest r) {
        List<String> ok = new ArrayList<>();
        for (String res : r.getResources()) {
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) ok.add(res);
            } else if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) ok.add(res);
            } else if (PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID.equals(res)) ok.add(res);
        }
        if (ok.isEmpty()) r.deny(); else r.grant(ok.toArray(new String[0]));
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        super.onRequestPermissionsResult(req, perms, results);
        if (req == REQ_MEDIA && pendingPerm != null) { PermissionRequest r = pendingPerm; pendingPerm = null; grantAllowed(r); }
    }

    // ---------------------------------------------------------------- JS bridge

    private final Map<String, Object[]> saves = new HashMap<>(); // id -> {OutputStream, Uri or File, name}
    private final AtomicInteger saveSeq = new AtomicInteger();

    /** the bridge answers only while one of our pages is in the main frame */
    private boolean bridgeOk() { return OUR_ORIGINS.contains(pageOrigin); }

    class Bridge {
        @JavascriptInterface public void start() {
            if (!bridgeOk()) return;
            ui.post(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                        && !getSharedPreferences("mm", MODE_PRIVATE).getBoolean("askedNotify", false)) {
                    getSharedPreferences("mm", MODE_PRIVATE).edit().putBoolean("askedNotify", true).apply();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY);
                }
            });
            RenderService.send(MainActivity.this, RenderService.ACT_START, 0);
        }
        /** p = 0..1 (or 0..100) */
        @JavascriptInterface public void progress(double p) {
            if (!bridgeOk()) return;
            int pct = (int) Math.round(p <= 1.0 ? p * 100 : p);
            RenderService.send(MainActivity.this, RenderService.ACT_PROGRESS, Math.max(0, Math.min(100, pct)));
        }
        @JavascriptInterface public void stop() {
            RenderService.send(MainActivity.this, RenderService.ACT_STOP, RenderService.percent);
        }
        @JavascriptInterface public boolean running() { return RenderService.running; }
        @JavascriptInterface public String version() { return appVersion(); }

        @JavascriptInterface public String saveBegin(String name, String mime) {
            if (!bridgeOk()) return "";
            try {
                name = safeName(name);
                if (mime == null || mime.isEmpty()) mime = "application/octet-stream";
                String id = "s" + saveSeq.incrementAndGet();
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime.split(";")[0]);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/MiniMaker");
                    v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    ContentResolver cr = getContentResolver();
                    Uri u = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (u == null) return "";
                    OutputStream os = cr.openOutputStream(u);
                    synchronized (saves) { saves.put(id, new Object[]{os, u, name}); }
                } else {
                    File dir;
                    if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED) {
                        dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "MiniMaker");
                    } else {
                        ui.post(() -> requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_STORAGE));
                        dir = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "MiniMaker");
                    }
                    if (!dir.exists()) dir.mkdirs();
                    File f = new File(dir, name);
                    int n = 1;
                    while (f.exists()) { f = new File(dir, n++ + "-" + name); }
                    synchronized (saves) { saves.put(id, new Object[]{new FileOutputStream(f), f, f.getName()}); }
                }
                return id;
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public boolean saveChunk(String id, String b64) {
            if (!bridgeOk()) return false;
            Object[] s; synchronized (saves) { s = saves.get(id); }
            if (s == null) return false;
            try { ((OutputStream) s[0]).write(Base64.decode(b64, Base64.DEFAULT)); return true; }
            catch (Exception e) { return false; }
        }
        @JavascriptInterface public String saveEnd(String id, boolean ok) {
            Object[] s; synchronized (saves) { s = saves.remove(id); }
            if (s == null) return "";
            try { ((OutputStream) s[0]).close(); } catch (Exception ignored) {}
            if (Build.VERSION.SDK_INT >= 29 && s[1] instanceof Uri) {
                Uri u = (Uri) s[1];
                if (!ok) { try { getContentResolver().delete(u, null, null); } catch (Exception ignored) {} return ""; }
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                try { getContentResolver().update(u, v, null, null); } catch (Exception ignored) {}
                toast("Saved to Downloads/MiniMaker/" + s[2]);
                return "Download/MiniMaker/" + s[2];
            }
            File f = (File) s[1];
            if (!ok) { f.delete(); return ""; }
            toast("Saved to " + f.getAbsolutePath());
            return f.getAbsolutePath();
        }
    }

    private static String safeName(String n) {
        if (n == null || n.trim().isEmpty()) n = "MiniMaker-file";
        n = n.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (n.length() > 120) n = n.substring(n.length() - 120);
        return n;
    }

    private String appVersion() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
    }

    private void toast(String m) { ui.post(() -> Toast.makeText(this, m, Toast.LENGTH_LONG).show()); }

    private static String jsq(String s) {
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "") + "\"";
    }

    // ---------------------------------------------------------------- bundled files

    private static final Map<String, String> MIME = new HashMap<>();
    static {
        String[][] m = {
                {"html", "text/html"}, {"htm", "text/html"}, {"js", "text/javascript"}, {"mjs", "text/javascript"},
                {"css", "text/css"}, {"json", "application/json"}, {"webmanifest", "application/manifest+json"},
                {"wasm", "application/wasm"}, {"png", "image/png"}, {"jpg", "image/jpeg"}, {"jpeg", "image/jpeg"},
                {"gif", "image/gif"}, {"webp", "image/webp"}, {"svg", "image/svg+xml"}, {"ico", "image/x-icon"},
                {"woff", "font/woff"}, {"woff2", "font/woff2"}, {"ttf", "font/ttf"}, {"otf", "font/otf"},
                {"mp3", "audio/mpeg"}, {"ogg", "audio/ogg"}, {"wav", "audio/wav"}, {"m4a", "audio/mp4"},
                {"mp4", "video/mp4"}, {"webm", "video/webm"}, {"glb", "model/gltf-binary"}, {"gltf", "model/gltf+json"},
                {"txt", "text/plain"}, {"md", "text/plain"}, {"pdf", "application/pdf"}, {"xml", "application/xml"},
                {"task", "application/octet-stream"}, {"tflite", "application/octet-stream"}, {"bin", "application/octet-stream"},
                {"hdr", "application/octet-stream"}, {"ktx2", "image/ktx2"}, {"map", "application/json"}
        };
        for (String[] p : m) MIME.put(p[0], p[1]);
    }

    class WwwHandler implements WebViewAssetLoader.PathHandler {
        @Override public WebResourceResponse handle(String path) {
            if (path == null) path = "";
            if (path.isEmpty() || path.endsWith("/")) path = path + "index.html";
            if (path.contains("..")) return notFound();
            String ext = "";
            int dot = path.lastIndexOf('.');
            if (dot >= 0) ext = path.substring(dot + 1).toLowerCase(Locale.ROOT);
            String mime = MIME.get(ext);
            if (mime == null) mime = "application/octet-stream";
            try {
                InputStream in = getAssets().open("www/" + path);
                Map<String, String> h = new HashMap<>();
                h.put("Access-Control-Allow-Origin", "*");
                h.put("Cache-Control", "no-cache");
                boolean text = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("javascript") || mime.endsWith("+xml");
                return new WebResourceResponse(mime, text ? "utf-8" : null, 200, "OK", h, in);
            } catch (IOException e) {
                return notFound();
            }
        }
        private WebResourceResponse notFound() {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
        }
    }

    // ---------------------------------------------------------------- page shim
    // window.MMBg = {start, progress, stop, running} for index.html; downloads of blob:/data: links are
    // written to Downloads/MiniMaker in chunks; while a render runs, requestAnimationFrame also fires
    // from a 50 ms timer in case the hidden window gets no frames.
    static final String SHIM = "(function(){try{if(window.__mmAndroid)return;var N=window.MMBgNative;if(!N)return;window.__mmAndroid=1;"
            + "window.__mmBgOn=false;"
            + "window.MMBg={native:true,start:function(){window.__mmBgOn=true;try{N.start()}catch(e){}},"
            + "progress:function(p){try{N.progress(+p||0)}catch(e){}},"
            + "stop:function(){window.__mmBgOn=false;try{N.stop()}catch(e){}},"
            + "running:function(){try{return N.running()}catch(e){return false}}};"
            + "var rAF=window.requestAnimationFrame.bind(window),cAF=window.cancelAnimationFrame.bind(window),seq=0,F={};"
            + "window.requestAnimationFrame=function(cb){if(!window.__mmBgOn)return rAF(cb);var id=-(++seq),o={};"
            + "var run=function(t){if(o.d)return;o.d=1;delete F[id];cAF(o.r);clearTimeout(o.t);cb(typeof t==='number'?t:performance.now());};"
            + "o.r=rAF(run);o.t=setTimeout(run,50);F[id]=o;return id;};"
            + "window.cancelAnimationFrame=function(id){if(id<0){var o=F[id];if(o){o.d=1;cAF(o.r);clearTimeout(o.t);delete F[id];}return;}cAF(id);};"
            + "function b64(blob){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){var s=String(r.result);ok(s.slice(s.indexOf(',')+1));};r.onerror=no;r.readAsDataURL(blob);});}"
            + "window.__mmSave=function(href,name){return fetch(href).then(function(r){return r.blob();}).then(function(bl){"
            + "var id=N.saveBegin(name||'MiniMaker-file',bl.type||'');if(!id)throw new Error('save failed');var CH=1536*1024,i=0;"
            + "function next(){if(i>=bl.size)return Promise.resolve(N.saveEnd(id,true));var part=bl.slice(i,i+CH);i+=CH;"
            + "return b64(part).then(function(s){if(!N.saveChunk(id,s))throw new Error('write failed');return next();});}"
            + "return next().catch(function(e){N.saveEnd(id,false);throw e;});}).catch(function(e){try{alert('Could not save the file: '+(e&&e.message||e));}catch(x){}});};"
            + "function want(a){var h=a&&a.getAttribute&&a.getAttribute('href')||'';return a&&(a.hasAttribute('download')||/^data:/.test(h))&&/^(blob|data):/.test(h);}"
            + "var oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(want(this)){window.__mmSave(this.href,this.download||'');return;}return oc.apply(this,arguments);};"
            + "document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a'):null;if(want(a)){e.preventDefault();e.stopPropagation();window.__mmSave(a.href,a.download||'');}},true);"
            + "}catch(e){}})();";
}
