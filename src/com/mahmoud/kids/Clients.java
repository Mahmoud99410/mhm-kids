package com.mahmoud.kids;

import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Callback classes kept top-level (no inner/anonymous classes: the old d8 in tools/ rejects them). */
final class Clients {
    private Clients() { }

    static final class Chrome extends WebChromeClient {
        @Override public boolean onConsoleMessage(ConsoleMessage m) {
            android.util.Log.d("kids", m.message() + " @" + m.lineNumber());
            return true;
        }
    }

    static final class Web extends WebViewClient {
        final MainActivity a;
        Web(MainActivity a) { this.a = a; }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!MainActivity.HOST.equals(u.getHost())) return null;
            return a.asset(u.getPath());
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            // the child can never browse away (e.g. by tapping the YouTube logo)
            return !MainActivity.HOST.equals(r.getUrl().getHost());
        }
    }

    static final class Speech extends UtteranceProgressListener {
        final MainActivity a;
        Speech(MainActivity a) { this.a = a; }
        @Override public void onStart(String id) { a.js("App.spoke&&App.spoke(" + MainActivity.q(id) + ",0)"); }
        @Override public void onDone(String id) { a.js("App.spoke&&App.spoke(" + MainActivity.q(id) + ",1)"); }
        @Override public void onError(String id) { a.js("App.spoke&&App.spoke(" + MainActivity.q(id) + ",1)"); }
    }

    static final class Auth extends BiometricPrompt.AuthenticationCallback {
        final MainActivity a; final String title;
        Auth(MainActivity a, String title) { this.a = a; this.title = title; }
        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { a.js("App.authResult(1)"); }
        @Override public void onAuthenticationError(int c, CharSequence m) {
            if (Build.VERSION.SDK_INT < 29 && c == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED) { a.credential(title); return; }
            a.js("App.authResult(0)");
        }
    }
}
