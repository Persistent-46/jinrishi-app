package com.jinrishi.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {

    private static final int REQ_EXPORT = 1001;
    private static final int REQ_IMPORT = 1002;
    private static final int REQ_IMPORT_TIMETABLE = 1003;
    private static final int MAX_IMPORT_BYTES = 8 * 1024 * 1024;
    private static final int BG_LIGHT = Color.parseColor("#F5F1E8");
    private static final int BG_DARK = Color.parseColor("#121611");

    private WebView webView;
    private String pendingExport = null;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        applySystemBars(false);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        webView.setBackgroundColor(BG_LIGHT);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setDefaultTextEncodingName("utf-8");
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new AndroidBridge(), "AndroidApp");

        setContentView(webView);
        webView.loadUrl("file:///android_asset/index.html");
    }

    private void applySystemBars(boolean dark) {
        Window window = getWindow();
        int bg = dark ? BG_DARK : BG_LIGHT;
        window.setStatusBarColor(bg);
        window.setNavigationBarColor(bg);
        int flags = dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (!dark && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        window.getDecorView().setSystemUiVisibility(flags);
    }

    private class AndroidBridge {
        @JavascriptInterface
        public void setChrome(final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    applySystemBars(dark);
                }
            });
        }

        @JavascriptInterface
        public void exportBackup(final String filename, final String content) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    pendingExport = content;
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("application/json");
                    intent.putExtra(Intent.EXTRA_TITLE, filename);
                    try {
                        startActivityForResult(intent, REQ_EXPORT);
                    } catch (Exception e) {
                        pendingExport = null;
                        toast("打不开文件保存窗口");
                    }
                }
            });
        }

        @JavascriptInterface
        public void importBackup() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("*/*");
                    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                            "application/json", "text/plain", "application/octet-stream"
                    });
                    try {
                        startActivityForResult(intent, REQ_IMPORT);
                    } catch (Exception e) {
                        toast("打不开文件选择器");
                    }
                }
            });
        }

        @JavascriptInterface
        public void importTimetable() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("*/*");
                    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                            "text/calendar", "application/ics", "text/plain", "application/octet-stream"
                    });
                    try {
                        startActivityForResult(intent, REQ_IMPORT_TIMETABLE);
                    } catch (Exception e) {
                        toast("打不开文件选择器");
                    }
                }
            });
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null || data.getData() == null) {
            if (requestCode == REQ_EXPORT) pendingExport = null;
            return;
        }
        Uri uri = data.getData();
        if (requestCode == REQ_EXPORT) {
            String content = pendingExport;
            pendingExport = null;
            if (content == null) return;
            OutputStream out = null;
            try {
                out = getContentResolver().openOutputStream(uri);
                if (out == null) throw new Exception("no output stream");
                out.write(content.getBytes(StandardCharsets.UTF_8));
                out.flush();
                toast("备份已经保存好了");
            } catch (Exception e) {
                toast("备份没有保存成功，再试一次吧");
            } finally {
                try { if (out != null) out.close(); } catch (Exception ignored) {}
            }
        } else if (requestCode == REQ_IMPORT) {
            try {
                String text = readTextFromUri(uri);
                evaluateJs("window.JinRiImport && window.JinRiImport(" + JSONObject.quote(text) + ")");
            } catch (Exception e) {
                toast("这个文件没读出来，再试一次吧");
            }
        } else if (requestCode == REQ_IMPORT_TIMETABLE) {
            try {
                String text = readTextFromUri(uri);
                evaluateJs("window.JinRiImportTimetable && window.JinRiImportTimetable(" + JSONObject.quote(text) + ")");
            } catch (Exception e) {
                toast("课表没读出来，再试一次吧");
            }
        }
    }

    private String readTextFromUri(Uri uri) throws Exception {
        InputStream in = null;
        try {
            in = getContentResolver().openInputStream(uri);
            if (in == null) throw new Exception("no input stream");
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int total = 0;
            int read;
            while ((read = in.read(chunk)) != -1) {
                total += read;
                if (total > MAX_IMPORT_BYTES) throw new Exception("file too large");
                buffer.write(chunk, 0, read);
            }
            return new String(buffer.toByteArray(), StandardCharsets.UTF_8);
        } finally {
            try { if (in != null) in.close(); } catch (Exception ignored) {}
        }
    }

    private void evaluateJs(final String js) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView == null) return;
                webView.onResume();
                webView.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (webView != null) webView.evaluateJavascript(js, null);
                    }
                }, 120);
            }
        });
    }

    private void toast(final String message) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(MainActivity.this, message, Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript("(window.JinRiBack ? window.JinRiBack() : false)", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if (!"true".equals(value)) {
                    finish();
                }
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
