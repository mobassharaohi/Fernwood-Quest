package com.mobassharamostafiz.fernwoodquest;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

public final class GameActivity extends Activity {
    private WebView game;
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(17,56,54));
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setKeepScreenOn(true);
        game.setVerticalScrollBarEnabled(false);
        game.setHorizontalScrollBarEnabled(false);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        game.setWebViewClient(new LocalGame(getAssets()));
        setContentView(game);
        fullScreen();
        game.loadUrl(HOME);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                new android.window.OnBackInvokedCallback() {
                    @Override public void onBackInvoked() {handleBack();}
                });
        }
    }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {handleBack();}
    private void handleBack() {
        if (isFinishing() || isDestroyed()) return;
        game.evaluateJavascript("window.fernwoodBack ? window.fernwoodBack() : false",
            new android.webkit.ValueCallback<String>() {
                @Override public void onReceiveValue(String value) {
                    if (!"true".equals(value) && !isFinishing() && !isDestroyed()) finish();
                }
            });
    }

    @SuppressWarnings("deprecation")
    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN);
        }
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullScreen();
    }
    @Override protected void onPause() {
        game.evaluateJavascript("document.dispatchEvent(new Event('fernwood-pause'))", null);
        game.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        game.onResume();
    }
    @Override protected void onDestroy() {
        game.destroy();
        super.onDestroy();
    }

    // Handle only bundled assets. No external navigation, file access or JS bridge.
    static final class LocalGame extends WebViewClient {
        private final AssetManager assets;
        LocalGame(AssetManager a) {assets = a;}
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOME.equals(r.getUrl().toString());
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String path = u.getPath();
            if (!"https".equals(u.getScheme()) || !HOST.equals(u.getAuthority())
                || !"GET".equals(r.getMethod()) || path == null
                || !path.matches("/(art/)?[A-Za-z0-9_-]+[.](html|js|css|svg|webp|ttf|mp3)")) {
                return missing();
            }
            String name = path.substring(1);
            try {
                InputStream in = assets.open(name, AssetManager.ACCESS_STREAMING);
                String type;
                switch (name.substring(name.lastIndexOf('.')+1)) {
                    case "css": type="text/css"; break;
                    case "html": type="text/html"; break;
                    case "js": type="text/javascript"; break;
                    case "svg": type="image/svg+xml"; break;
                    case "ttf": type="font/ttf"; break;
                    case "mp3": type="audio/mpeg"; break;
                    default: type="image/webp";
                }
                Map<String,String> headers = new HashMap<>();
                headers.put("Cache-Control","no-store");
                headers.put("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'");
                headers.put("Content-Length", Integer.toString(in.available()));
                return new WebResourceResponse(type, type.startsWith("text/") ? "UTF-8" : null,
                        200, "OK", headers, in);
            } catch (IOException e) {return missing();}
        }
        private WebResourceResponse missing() {
            return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",
                    new HashMap<>(),new ByteArrayInputStream(new byte[0]));
        }
    }
}
