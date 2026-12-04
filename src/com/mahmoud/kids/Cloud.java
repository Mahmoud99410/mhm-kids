package com.mahmoud.kids;

import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.MediaPlayer;

import org.json.JSONArray;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Natural neural voice from Microsoft Azure Speech (the parent's own free key, kept only on this phone).
 * Every sentence is downloaded once and saved, so it then plays instantly and without internet.
 * If anything fails, the sentence falls back to the phone's own voice.
 */
final class Cloud {
    final MainActivity a;
    final File dir;
    ExecutorService play = Executors.newSingleThreadExecutor();
    final ExecutorService fetch = Executors.newSingleThreadExecutor();
    volatile MediaPlayer mp;
    volatile int gen;
    volatile boolean prefetching;
    long lastNet;

    Cloud(MainActivity a) {
        this.a = a;
        dir = new File(a.getFilesDir(), "voice");
        dir.mkdirs();
    }

    SharedPreferences p() { return a.prefs; }
    boolean ready() { return p().getString("az_key", "").length() > 10; }
    String voice(String lang) {
        return p().getString("az_voice_" + lang, lang.equals("ar") ? "ar-LB-LaylaNeural" : "en-US-JennyNeural");
    }

    File file(String text, String lang) {
        String v = voice(lang) + "|" + p().getInt("az_rate", -8) + "|" + text;
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] h = md.digest(v.getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 10; i++) sb.append(String.format("%02x", h[i]));
            return new File(dir, sb + ".mp3");
        } catch (Exception e) { return new File(dir, Integer.toHexString(v.hashCode()) + ".mp3"); }
    }

    static String xml(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&apos;");
    }

    /** downloads one sentence; returns the HTTP status (200 = ok) */
    synchronized int synth(String text, String lang, File out) {
        String key = p().getString("az_key", ""), region = p().getString("az_region", "westeurope");
        String v = voice(lang);
        String loc = v.substring(0, 5);
        int rate = p().getInt("az_rate", -8);
        String ssml = "<speak version='1.0' xml:lang='" + loc + "'><voice name='" + v + "'><prosody rate='" + rate + "%'>"
                + xml(text) + "</prosody></voice></speak>";
        // free tier allows about 20 requests a minute: keep a small gap between calls
        long wait = 3100 - (System.currentTimeMillis() - lastNet);
        if (prefetching && wait > 0) try { Thread.sleep(wait); } catch (InterruptedException ignored) { }
        lastNet = System.currentTimeMillis();
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL("https://" + region + ".tts.speech.microsoft.com/cognitiveservices/v1").openConnection();
            c.setRequestMethod("POST");
            c.setConnectTimeout(8000); c.setReadTimeout(15000);
            c.setDoOutput(true);
            c.setRequestProperty("Ocp-Apim-Subscription-Key", key);
            c.setRequestProperty("Content-Type", "application/ssml+xml; charset=utf-8");
            c.setRequestProperty("X-Microsoft-OutputFormat", "audio-24khz-96kbitrate-mono-mp3");
            c.setRequestProperty("User-Agent", "MHMKids");
            try (OutputStream o = c.getOutputStream()) { o.write(ssml.getBytes("UTF-8")); }
            int code = c.getResponseCode();
            if (code != 200) return code;
            File tmp = new File(out.getPath() + ".part");
            try (InputStream in = c.getInputStream(); OutputStream o = new FileOutputStream(tmp)) {
                byte[] b = new byte[16384]; int n;
                while ((n = in.read(b)) > 0) o.write(b, 0, n);
            }
            if (tmp.length() < 500) { tmp.delete(); return 598; }
            tmp.renameTo(out);
            return 200;
        } catch (Exception e) {
            return 599;
        } finally { if (c != null) c.disconnect(); }
    }

    /** returns false when the natural voice is not set up (the caller then uses the phone voice) */
    boolean speak(final String id, final String text, final String lang, boolean flush) {
        if (!ready()) return false;
        if (flush) stop();
        final int my = gen;
        play.execute(() -> {
            if (my != gen) { done(id); return; }
            File f = file(text, lang);
            if (!f.exists()) {
                int code = synth(text, lang, f);
                if (code != 200) {
                    // no internet or quota: use the phone voice for this sentence
                    final CountDownLatch l = new CountDownLatch(1);
                    a.ui.post(() -> { a.speak(id, text, lang, false, 0.85f, 1.1f); l.countDown(); });
                    try { l.await(2, TimeUnit.SECONDS); } catch (InterruptedException ignored) { }
                    return;
                }
            }
            if (my != gen) { done(id); return; }
            playFile(id, f, my);
        });
        return true;
    }

    void playFile(String id, File f, int my) {
        final CountDownLatch end = new CountDownLatch(1);
        try {
            MediaPlayer m = new MediaPlayer();
            m.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            m.setDataSource(f.getPath());
            m.setOnCompletionListener(x -> end.countDown());
            m.setOnErrorListener((x, w, e) -> { end.countDown(); return true; });
            m.prepare();
            mp = m;
            a.js("App.spoke&&App.spoke(" + MainActivity.q(id) + ",0)");
            m.start();
            while (my == gen && !end.await(100, TimeUnit.MILLISECONDS)) { /* wait */ }
            try { m.stop(); } catch (Exception ignored) { }
            m.release();
            if (mp == m) mp = null;
        } catch (Exception e) {
            f.delete();
        }
        done(id);
    }

    void done(String id) { a.js("App.spoke&&App.spoke(" + MainActivity.q(id) + ",1)"); }

    void stop() {
        gen++;
        MediaPlayer m = mp;
        if (m != null) try { m.pause(); } catch (Exception ignored) { }
    }

    /** checks the key with one short sentence; result goes to App.cloudTest(code) */
    void test() {
        fetch.execute(() -> {
            File f = new File(dir, "test.mp3");
            f.delete();
            int code = synth("مَرْحَباً", "ar", f);
            a.js("App.cloudTest&&App.cloudTest(" + code + ")");
        });
    }

    /** downloads all sentences of the app in the background; progress goes to App.prefetchProgress */
    void prefetch(final String json) {
        if (prefetching) return;
        prefetching = true;
        fetch.execute(() -> {
            int ok = 0, bad = 0, total = 0;
            try {
                JSONArray arr = new JSONArray(json);
                total = arr.length();
                for (int i = 0; i < total && prefetching; i++) {
                    JSONArray it = arr.getJSONArray(i);
                    String t = it.getString(0), l = it.getString(1);
                    File f = file(t, l);
                    if (f.exists()) { ok++; }
                    else {
                        int code = synth(t, l, f);
                        if (code == 200) ok++;
                        else if (code == 429) { try { Thread.sleep(20000); } catch (InterruptedException ignored) { } i--; continue; }
                        else if (code == 401 || code == 403) { bad = -1; break; }
                        else bad++;
                    }
                    if (i % 3 == 0 || i == total - 1) a.js("App.prefetchProgress&&App.prefetchProgress(" + ok + "," + total + "," + bad + ")");
                }
            } catch (Exception ignored) { }
            prefetching = false;
            a.js("App.prefetchProgress&&App.prefetchProgress(" + ok + "," + total + "," + bad + ",1)");
        });
    }

    int cached() { String[] l = dir.list(); return l == null ? 0 : l.length; }

    void clear() {
        File[] l = dir.listFiles();
        if (l != null) for (File f : l) f.delete();
    }
}
