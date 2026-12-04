package com.mahmoud.kids;

import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;

/** Methods the web UI calls as window.Native.* */
public class Bridge {
    final MainActivity a;
    Bridge(MainActivity a) { this.a = a; }

        @JavascriptInterface public void speak(String id, String text, String lang, boolean flush, float rate, float pitch) {
            a.ui.post(() -> a.speak(id, text, lang, flush, rate, pitch));
        }
        @JavascriptInterface public void stopSpeak() { a.cloud.stop(); a.ui.post(() -> { if (a.tts != null) a.tts.stop(); }); }
        // ---- natural voice (Azure) ----
        @JavascriptInterface public boolean cloudSpeak(String id, String text, String lang, boolean flush) { return a.cloud.speak(id, text, lang, flush); }
        @JavascriptInterface public boolean cloudReady() { return a.cloud.ready(); }
        @JavascriptInterface public void cloudSet(String key, String region) {
            a.prefs.edit().putString("az_key", key.trim()).putString("az_region", region.trim()).apply();
        }
        @JavascriptInterface public void cloudSetRegion(String r) { a.prefs.edit().putString("az_region", r.trim()).apply(); }
        @JavascriptInterface public String cloudRegion() { return a.prefs.getString("az_region", "westeurope"); }
        @JavascriptInterface public boolean cloudHasKey() { return a.cloud.ready(); }
        @JavascriptInterface public String cloudVoice(String lang) { return a.cloud.voice(lang); }
        @JavascriptInterface public void cloudSetVoice(String lang, String v) { a.prefs.edit().putString("az_voice_" + lang, v).apply(); }
        @JavascriptInterface public int cloudRate() { return a.prefs.getInt("az_rate", -8); }
        @JavascriptInterface public void cloudSetRate(int r) { a.prefs.edit().putInt("az_rate", r).apply(); }
        @JavascriptInterface public void cloudTest() { a.cloud.test(); }
        @JavascriptInterface public void cloudPrefetch(String json) { a.cloud.prefetch(json); }
        @JavascriptInterface public void cloudStopPrefetch() { a.cloud.prefetching = false; }
        @JavascriptInterface public boolean cloudBusy() { return a.cloud.prefetching; }
        @JavascriptInterface public int cloudCached() { return a.cloud.cached(); }
        @JavascriptInterface public void cloudClear() { a.cloud.clear(); }
        @JavascriptInterface public boolean online() { return a.online(); }
        @JavascriptInterface public boolean hasTts() { return a.ttsReady; }
        @JavascriptInterface public String voices(String lang) {
            JSONArray arr = new JSONArray();
            try {
                for (Voice v : a.tts.getVoices()) {
                    if (!v.getLocale().getLanguage().equals(lang)) continue;
                    if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                    JSONObject o = new JSONObject();
                    o.put("name", v.getName());
                    o.put("loc", v.getLocale().toString());
                    o.put("net", v.isNetworkConnectionRequired());
                    o.put("fem", MainActivity.female(v.getName()));
                    arr.put(o);
                }
            } catch (Exception ignored) { }
            return arr.toString();
        }
        @JavascriptInterface public String currentVoice(String lang) { Voice v = a.pickVoice(lang); return v == null ? "" : v.getName(); }
        @JavascriptInterface public void setVoice(String lang, String name) { a.prefs.edit().putString("voice_" + lang, name).apply(); }
        @JavascriptInterface public void ttsSettings() { a.ui.post(() -> a.openTtsSettings()); }
        @JavascriptInterface public void setLock(boolean on) {
            a.prefs.edit().putBoolean("lock", on).apply();
            a.ui.post(() -> { if (on) a.pin(); else a.unpin(); });
        }
        @JavascriptInterface public boolean isPinned() { return a.pinned(); }
        @JavascriptInterface public void unpinNow() { a.ui.post(() -> a.unpin()); }
        @JavascriptInterface public void auth(String title) { a.ui.post(() -> a.auth(title)); }
        @JavascriptInterface public boolean secure() {
            KeyguardManager km = (KeyguardManager) a.getSystemService(Context.KEYGUARD_SERVICE);
            return km != null && km.isDeviceSecure();
        }
        @JavascriptInterface public void vibrate(int ms) {
            Vibrator v = (Vibrator) a.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null) return;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
        }
        @JavascriptInterface public void pickVideo() {
            a.ui.post(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("video/*");
                try { a.startActivityForResult(i, MainActivity.REQ_VIDEO); } catch (Exception e) { a.js("App.videoPicked(null)"); }
            });
        }
        @JavascriptInterface public void playVideo(String path) {
            a.ui.post(() -> a.startActivity(new Intent(a, VideoActivity.class).putExtra("path", path)));
        }
        @JavascriptInterface public void deleteVideo(String path) {
            File f = new File(path);
            if (f.getAbsolutePath().startsWith(a.getFilesDir().getAbsolutePath())) f.delete();
        }
        @JavascriptInterface public void exitApp() {
            a.leaving = true;
            a.ui.post(() -> { a.unpin(); a.ui.postDelayed(() -> a.finishAndRemoveTask(), 250); });
        }
        @JavascriptInterface public int sdk() { return Build.VERSION.SDK_INT; }
}
