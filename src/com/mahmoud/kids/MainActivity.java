package com.mahmoud.kids;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.AssetManager;
import android.database.Cursor;
import android.graphics.Color;
import android.hardware.biometrics.BiometricPrompt;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.OpenableColumns;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Executor;

/**
 * The whole children's UI lives in assets/web (HTML + canvas). This activity hosts it full-screen,
 * and gives it what a web page cannot do alone: the soft voice (Android TTS), screen pinning so the
 * child cannot leave, fingerprint / face / screen-lock checks for the parent, and local videos.
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST + "/";
    static final int REQ_VIDEO = 41, REQ_CRED = 42;

    WebView web;
    TextToSpeech tts;
    Cloud cloud;
    volatile boolean leaving;
    boolean ttsReady;
    SharedPreferences prefs;
    final Handler ui = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("kids", MODE_PRIVATE);
        cloud = new Cloud(this);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        w.setStatusBarColor(Color.parseColor("#FFF6E9"));
        w.setNavigationBarColor(Color.parseColor("#FFF6E9"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#FFF6E9"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setSupportMultipleWindows(false);
        s.setTextZoom(100);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(this), "Native");
        web.setWebChromeClient(new Clients.Chrome());
        web.setWebViewClient(new Clients.Web(this));
        setContentView(web);
        web.loadUrl(ORIGIN + "index.html");
        immersive();
        initTts();
    }

    WebResourceResponse asset(String path) {
        if (path == null || path.equals("/")) path = "/index.html";
        String p = "web" + path;
        String mime = "application/octet-stream";
        if (p.endsWith(".html")) mime = "text/html";
        else if (p.endsWith(".js")) mime = "application/javascript";
        else if (p.endsWith(".css")) mime = "text/css";
        else if (p.endsWith(".webp")) mime = "image/webp";
        else if (p.endsWith(".png")) mime = "image/png";
        else if (p.endsWith(".svg")) mime = "image/svg+xml";
        else if (p.endsWith(".ttf")) mime = "font/ttf";
        try {
            InputStream in = getAssets().open(p, AssetManager.ACCESS_STREAMING);
            WebResourceResponse res = new WebResourceResponse(mime, "UTF-8", in);
            Map<String, String> h = new HashMap<>();
            h.put("Access-Control-Allow-Origin", "*");
            res.setResponseHeaders(h);
            return res;
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not found", null, null);
        }
    }

    void immersive() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }

    @Override protected void onResume() {
        super.onResume();
        js("App.onResume&&App.onResume()");
        // re-pin when coming back (e.g. after a video), but never while the parent is leaving
        if (prefs.getBoolean("lock", false) && !leaving) ui.postDelayed(() -> { if (prefs.getBoolean("lock", false) && !leaving) pin(); }, 600);
    }

    @Override protected void onPause() { super.onPause(); if (tts != null) tts.stop(); cloud.stop(); js("App.onPause&&App.onPause()"); }

    @Override public void onBackPressed() { js("App.back()"); }

    @Override protected void onDestroy() { if (tts != null) tts.shutdown(); web.destroy(); super.onDestroy(); }

    void js(final String code) { ui.post(() -> web.evaluateJavascript(code, null)); }

    static String q(String s) { return JSONObject.quote(s == null ? "" : s); }

    // ---------------- screen pinning ----------------
    boolean pinned() {
        ActivityManager am = (ActivityManager) getSystemService(ACTIVITY_SERVICE);
        return am.getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE;
    }

    void pin() { try { if (!pinned()) startLockTask(); } catch (Exception ignored) { } }

    void unpin() { try { if (pinned()) stopLockTask(); } catch (Exception ignored) { } }

    // ---------------- voice ----------------
    void initTts() {
        TextToSpeech.OnInitListener l = st -> {
            ttsReady = st == TextToSpeech.SUCCESS;
            if (!ttsReady) return;
            tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            tts.setOnUtteranceProgressListener(new Clients.Speech(this));
            js("App.ttsReady&&App.ttsReady()");
        };
        // Google's speech engine has the clearest soft female Arabic and English voices
        boolean google = false;
        try { getPackageManager().getPackageInfo("com.google.android.tts", 0); google = true; } catch (Exception ignored) { }
        tts = google ? new TextToSpeech(this, l, "com.google.android.tts") : new TextToSpeech(this, l);
    }

    static final String[] FEMALE = {"arc", "arz", "sfg", "tpf", "tpc", "iob", "iog", "female", "fem", "-f-", "aria", "jenny", "sana", "zariyah", "salma", "amina"};

    static boolean female(String n) {
        n = n.toLowerCase(Locale.ROOT);
        for (String f : FEMALE) if (n.contains(f)) return true;
        return false;
    }

    Voice pickVoice(String lang) {
        if (tts == null) return null;
        Set<Voice> all;
        try { all = tts.getVoices(); } catch (Exception e) { return null; }
        if (all == null) return null;
        String saved = prefs.getString("voice_" + lang, "");
        Voice best = null; int bestScore = -1;
        for (Voice v : all) {
            if (!v.getLocale().getLanguage().equals(lang)) continue;
            if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
            if (v.getName().equals(saved)) return v;
            int sc = 0;
            if (female(v.getName())) sc += 10;
            // online: Google's network voices sound much more natural; offline: only local voices work
            if (v.isNetworkConnectionRequired()) sc += online() ? 5 : -20; else sc += 3;
            if (v.getQuality() >= Voice.QUALITY_HIGH) sc += 2;
            String c = v.getLocale().getCountry();
            if (lang.equals("en") && c.equals("US")) sc += 2;
            if (sc > bestScore) { bestScore = sc; best = v; }
        }
        return best;
    }

    boolean online() {
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            android.net.NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
            return nc != null && nc.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) { return false; }
    }

    void speak(String id, String text, String lang, boolean flush, float rate, float pitch) {
        if (!ttsReady) { js("App.spoke&&App.spoke(" + q(id) + ",1)"); return; }
        Voice v = pickVoice(lang);
        if (v != null) tts.setVoice(v);
        else tts.setLanguage(lang.equals("ar") ? new Locale("ar") : Locale.US);
        tts.setSpeechRate(rate);
        tts.setPitch(pitch);
        Bundle p = new Bundle();
        p.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1f);
        tts.speak(text, flush ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, p, id);
    }

    void openTtsSettings() {
        try { startActivity(new Intent("com.android.settings.TTS_SETTINGS")); return; } catch (Exception ignored) { }
        try { startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)); } catch (Exception ignored) { }
    }

    // ---------------- parent check (fingerprint / face / screen lock) ----------------
    void auth(String title) {
        KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        if (km == null || !km.isDeviceSecure()) { js("App.authResult(-1)"); return; }
        Executor ex = r -> ui.post(r);
        BiometricPrompt.AuthenticationCallback cb = new Clients.Auth(this, title);
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                new BiometricPrompt.Builder(this).setTitle(title).setSubtitle("للأهل فقط")
                        .setAllowedAuthenticators(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK
                                | android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                        .build().authenticate(new CancellationSignal(), ex, cb);
            } else if (Build.VERSION.SDK_INT == 29) {
                new BiometricPrompt.Builder(this).setTitle(title).setSubtitle("للأهل فقط")
                        .setDeviceCredentialAllowed(true).build().authenticate(new CancellationSignal(), ex, cb);
            } else if (Build.VERSION.SDK_INT == 28) {
                new BiometricPrompt.Builder(this).setTitle(title).setSubtitle("للأهل فقط")
                        .setNegativeButton("الرمز السري", ex, (d, i) -> credential(title))
                        .build().authenticate(new CancellationSignal(), ex, cb);
            } else credential(title);
        } catch (Exception e) { credential(title); }
    }

    @SuppressWarnings("deprecation")
    void credential(String title) {
        KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        Intent i = km == null ? null : km.createConfirmDeviceCredentialIntent(title, "للأهل فقط");
        if (i == null) { js("App.authResult(-1)"); return; }
        startActivityForResult(i, REQ_CRED);
    }

    // ---------------- local videos ----------------
    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_CRED) { js("App.authResult(" + (res == RESULT_OK ? 1 : 0) + ")"); return; }
        if (req == REQ_VIDEO) {
            if (res != RESULT_OK || data == null || data.getData() == null) { js("App.videoPicked(null)"); return; }
            final Uri u = data.getData();
            js("App.toast('جارٍ نسخ الفيديو…')");
            new Thread(() -> {
                try {
                    String name = "فيديو";
                    try (Cursor c = getContentResolver().query(u, null, null, null, null)) {
                        if (c != null && c.moveToFirst()) {
                            int ix = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                            if (ix >= 0) name = c.getString(ix);
                        }
                    }
                    File dir = new File(getFilesDir(), "videos");
                    dir.mkdirs();
                    File f = new File(dir, System.currentTimeMillis() + ".mp4");
                    try (InputStream in = getContentResolver().openInputStream(u); OutputStream out = new FileOutputStream(f)) {
                        byte[] buf = new byte[1 << 16]; int n;
                        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    }
                    name = name.replaceAll("\\.[A-Za-z0-9]{2,4}$", "");
                    js("App.videoPicked(" + q(f.getAbsolutePath()) + "," + q(name) + ")");
                } catch (Exception e) {
                    js("App.videoPicked(null)");
                }
            }).start();
        }
    }
}
