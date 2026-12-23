// Fallow on Android: the built game, carried inside the app and shown in the phone's own web view. Nothing is fetched: every file is answered from the app's assets,
// the app asks for no permission, and it has none for the network. Pictures, takes and songs go to the Downloads folder.
package io.github.depattern.fallow;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

public class Main extends Activity {
    // the host Google keeps for an app's own files: it is a secure address, so sound worklets and kept games work, and it leads nowhere on the network
    static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
    static final int PICK = 7;
    WebView web;
    ValueCallback<Uri[]> picked;
    int fell = 0;
    long fellAt = 0;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams p = getWindow().getAttributes(); p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; getWindow().setAttributes(p); }
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        open("");
    }

    void open(String query) {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(13, 16, 18));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false); s.setTextZoom(100);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false); web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(v -> true);
        web.addJavascriptInterface(new Files(), "FallowAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return answer(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (HOST.equals(r.getUrl().getHost())) return false;
                if ("https".equals(r.getUrl().getScheme())) { try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { /* no browser to show it in */ } }
                return true;
            }
            // the picture's process has died, nearly always for want of memory: begin again, lighter
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                Log.e("Fallow", "renderer gone, crashed " + d.didCrash()); setContentView(new View(Main.this)); v.destroy(); web = null;
                long nowMs = android.os.SystemClock.elapsedRealtime(); if (nowMs - fellAt > 180000) fell = 0; fellAt = nowMs;   // three times within three minutes is a phone that cannot hold it; three times in an afternoon is only the system taking memory back from an app put away
                if (++fell > 2) { Toast.makeText(Main.this, "Fallow ran out of memory on this phone.", Toast.LENGTH_LONG).show(); finish(); return true; }
                Toast.makeText(Main.this, "It ran out of memory. Starting again, lighter.", Toast.LENGTH_LONG).show(); open("?q=low"); return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage m) { if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.e("Fallow", m.message() + " " + m.sourceId() + ":" + m.lineNumber()); return true; }
            // "read a game from a file"
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picked != null) picked.onReceiveValue(null); picked = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(i, PICK); } catch (Exception e) { picked = null; return false; } return true;
            }
        });
        setContentView(web); bare(); web.loadUrl(HOME + query);
    }

    // a file of the game, out of the app
    WebResourceResponse answer(Uri u) {
        Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache"); h.put("Access-Control-Allow-Origin", "https://" + HOST);
        String p = u.getPath();
        if (HOST.equals(u.getHost()) && p != null && !p.contains("..")) {
            if (p.endsWith("/")) p += "index.html";
            try { return new WebResourceResponse(type(p), null, 200, "OK", h, getAssets().open("www" + p)); } catch (IOException e) { /* not there */ }
        } else if (u.getScheme() != null && (u.getScheme().equals("blob") || u.getScheme().equals("data"))) return null;
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", h, new ByteArrayInputStream(new byte[0]));
    }

    static String type(String p) {
        String e = p.substring(p.lastIndexOf('.') + 1);
        switch (e) {
            case "html": return "text/html"; case "js": return "text/javascript"; case "css": return "text/css"; case "json": return "application/json"; case "webmanifest": return "application/manifest+json";
            case "png": return "image/png"; case "webp": return "image/webp"; case "jpg": return "image/jpeg"; case "ico": return "image/x-icon"; case "glb": return "model/gltf-binary"; case "wasm": return "application/wasm";
            default: return "application/octet-stream"; }
    }

    // what the game gives to be kept arrives in pieces and is written to Downloads (before Android 10, to the app's own folder, which needs no permission)
    class Files {
        private final Map<Integer, Object[]> open = new HashMap<>(); private int n = 0;
        @JavascriptInterface public synchronized int begin(String name, String mime) {
            name = name.replaceAll("[^\\w .()-]", "_"); if (name.isEmpty()) name = "fallow";
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.DISPLAY_NAME, name); v.put(MediaStore.Downloads.MIME_TYPE, mime == null || mime.isEmpty() ? "application/octet-stream" : mime); v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Fallow"); v.put(MediaStore.Downloads.IS_PENDING, 1);
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v); OutputStream o = getContentResolver().openOutputStream(u); open.put(++n, new Object[] { o, u, "Downloads/Fallow/" + name });
                } else { File d = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), f = new File(d, name); open.put(++n, new Object[] { new FileOutputStream(f), null, f.getPath() }); }
                return n;
            } catch (Exception e) { Log.e("Fallow", "begin " + name, e); return -1; }
        }
        @JavascriptInterface public synchronized boolean piece(int id, String b64) {
            Object[] o = open.get(id); if (o == null) return false; try { ((OutputStream) o[0]).write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (Exception e) { Log.e("Fallow", "piece", e); drop(id); return false; }
        }
        @JavascriptInterface public synchronized String end(int id) {
            Object[] o = open.remove(id); if (o == null) return "";
            try { ((OutputStream) o[0]).close(); if (o[1] != null) { ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.IS_PENDING, 0); getContentResolver().update((Uri) o[1], v, null, null); } runOnUiThread(() -> Toast.makeText(Main.this, "Kept in " + o[2], Toast.LENGTH_LONG).show()); return (String) o[2]; } catch (Exception e) { Log.e("Fallow", "end", e); return ""; }
        }
        private void drop(int id) { Object[] o = open.remove(id); if (o == null) return; try { ((OutputStream) o[0]).close(); } catch (IOException e) { /* nothing more to do */ } if (o[1] != null) getContentResolver().delete((Uri) o[1], null, null); }
    }

    @Override protected void onActivityResult(int code, int result, Intent d) { if (code == PICK && picked != null) { picked.onReceiveValue(result == RESULT_OK && d != null && d.getData() != null ? new Uri[] { d.getData() } : null); picked = null; } else super.onActivityResult(code, result, d); }

    // the phone's back: out of whatever is open, then the menu, and from the menu or the first page out of the game
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (web == null) { finish(); return; } web.evaluateJavascript("window.fallowBack ? window.fallowBack() : 'out'", r -> { if (r == null || r.contains("out")) moveTaskToBack(true); }); }

    @Override protected void onPause() { if (web != null) { web.evaluateJavascript("window.fallowAway && window.fallowAway(true)", null); web.postDelayed(() -> { if (web != null && !hasWindowFocus()) web.onPause(); }, 700); } super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.onResume(); web.evaluateJavascript("window.fallowAway && window.fallowAway(false)", null); } bare(); }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) bare(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }

    // the whole screen
    @SuppressWarnings("deprecation") void bare() {
        if (Build.VERSION.SDK_INT >= 30) { getWindow().setDecorFitsSystemWindows(false); WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController(); if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); } }
        else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
}
