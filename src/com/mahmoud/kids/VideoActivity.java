package com.mahmoud.kids;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.MediaController;
import android.widget.TextView;
import android.widget.VideoView;

import java.io.File;

/** Plays a video the parent added from the phone. Back simply returns to the app (still pinned). */
public class VideoActivity extends Activity {
    VideoView v;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        v = new VideoView(this);
        root.addView(v, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));
        TextView close = new TextView(this);
        close.setText("✕");
        close.setTextSize(28);
        close.setTextColor(Color.WHITE);
        close.setPadding(40, 24, 40, 24);
        close.setOnClickListener(x -> finish());
        root.addView(close, new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START));
        setContentView(root);
        MediaController mc = new MediaController(this);
        mc.setAnchorView(v);
        v.setMediaController(mc);
        String p = getIntent().getStringExtra("path");
        if (p == null || !new File(p).exists()) { finish(); return; }
        v.setVideoURI(Uri.fromFile(new File(p)));
        v.setOnPreparedListener(mp -> v.start());
        v.setOnCompletionListener(mp -> finish());
        root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override protected void onPause() { super.onPause(); if (v != null) v.pause(); }
}
