package io.github.lexayasinskiy2016_afk.lipuny;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import java.io.OutputStream;

/** The game from its page on the whole screen: always the newest version, the page keeps a copy for playing without internet. */
public class Main extends Activity {
    static final String GAME = "https://lexayasinskiy2016-afk.github.io/lipuny/";
    WebView web;
    PermissionRequest asked;

    static boolean mine(Uri u) { Uri g = Uri.parse(GAME); return "https".equals(u.getScheme()) && g.getHost().equals(u.getHost()); }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xff0c0b0a);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Saver(), "LipunySaver");
        web.setWebViewClient(new WebViewClient() {
            // only our game opens inside, any other link goes to the browser
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { if (mine(r.getUrl())) return false; if (r.isForMainFrame()) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { } return true; }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) offline(); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest q) {
                boolean mic = false; for (String r : q.getResources()) mic |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r);
                if (!mic || !mine(q.getOrigin())) { q.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { grant(q); return; }
                asked = q; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
            }
        });
        // a finished video is a blob inside the page: read it there and hand it over in pieces
        web.setDownloadListener((url, ua, cd, type, len) -> {
            if (!url.startsWith("blob:" + GAME.substring(0, GAME.indexOf("/lipuny")))) return;
            web.evaluateJavascript("(async()=>{const b=await(await fetch(" + org.json.JSONObject.quote(url) + ")).blob(),S=LipunySaver;S.open(b.type);const n=3*262144;for(let i=0;i<b.size;i+=n){const u=new Uint8Array(await b.slice(i,i+n).arrayBuffer());let s='';for(let k=0;k<u.length;k+=8192)s+=String.fromCharCode.apply(null,u.subarray(k,k+8192));S.part(btoa(s))}S.done()})().catch(()=>LipunySaver.fail())", null);
        });
        if (b == null || web.restoreState(b) == null) web.loadUrl(GAME);
    }

    void grant(PermissionRequest q) { q.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (asked == null) return;
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) grant(asked); else asked.deny();
        asked = null;
    }

    void offline() {
        web.loadUrl("about:blank");
        if (isFinishing()) return;
        new AlertDialog.Builder(this).setTitle("Нет интернета").setMessage("Первый раз он нужен, чтобы скачать игру.").setCancelable(false).setPositiveButton("Ещё раз", (d, w) -> web.loadUrl(GAME)).setNegativeButton("Выйти", (d, w) -> finish()).show();
    }

    /** Puts a recorded video into Movies/Lipuny. */
    class Saver {
        Uri at; OutputStream out;
        @JavascriptInterface public void open(String type) {
            try {
                boolean mp4 = type != null && type.contains("mp4"); ContentValues v = new ContentValues();
                v.put(MediaStore.Video.Media.DISPLAY_NAME, "lipuny-" + System.currentTimeMillis() + (mp4 ? ".mp4" : ".webm")); v.put(MediaStore.Video.Media.MIME_TYPE, mp4 ? "video/mp4" : "video/webm");
                if (Build.VERSION.SDK_INT < 29) { fail(); return; }
                v.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Lipuny");
                at = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v); out = getContentResolver().openOutputStream(at);
            } catch (Exception e) { fail(); }
        }
        @JavascriptInterface public void part(String b64) { if (out != null) try { out.write(Base64.decode(b64, Base64.DEFAULT)); } catch (Exception e) { fail(); } }
        @JavascriptInterface public void done() { if (out == null) return; try { out.close(); out = null; note("Видео в галерее, папка Lipuny"); } catch (Exception e) { fail(); } }
        @JavascriptInterface public void fail() { try { if (out != null) out.close(); if (at != null) getContentResolver().delete(at, null, null); } catch (Exception e) { } out = null; at = null; note("Не получилось сохранить видео"); }
        void note(String s) { runOnUiThread(() -> Toast.makeText(Main.this, s, Toast.LENGTH_LONG).show()); }
    }

    @SuppressWarnings("deprecation") @Override public void onWindowFocusChanged(boolean on) {
        super.onWindowFocusChanged(on);
        if (on) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    // "back" pauses the game first, a second press asks to leave
    @SuppressWarnings("deprecation") @Override public void onBackPressed() {
        web.evaluateJavascript("(()=>{const p=document.getElementById('pause');if(document.body.classList.contains('play')&&p){p.click();return 1}return 0})()", r -> { if (!"1".equals(r)) new AlertDialog.Builder(this).setMessage("Выйти из игры?").setPositiveButton("Выйти", (d, w) -> finish()).setNegativeButton("Остаться", null).show(); });
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
