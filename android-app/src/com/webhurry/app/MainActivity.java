package com.webhurry.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {
    private static final String BASE_URL = "https://www.webhurry.com";
    private static final String FILE_OPENER_URL = BASE_URL + "/file-opener?incoming=android";
    private static final int FILE_CHOOSER_REQUEST_CODE = 1001;
    private static final int MAX_FILE_BYTES = 25 * 1024 * 1024;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingFilesJson = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.WHITE);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        );
        root.addView(webView, lp);
        setContentView(root);

        configureSystemBars();
        applySystemBarInsets(root);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);

        webView.addJavascriptInterface(new WebhurryBridge(), "WebhurryAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                if (host != null && (host.equals("www.webhurry.com") || host.equals("webhurry.com"))) {
                    return false;
                }
                try {
                    Intent external = new Intent(Intent.ACTION_VIEW, uri);
                    startActivity(external);
                } catch (Exception ignored) {
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (pendingFilesJson != null && url != null && url.contains("/file-opener")) {
                    view.evaluateJavascript(
                        "window.dispatchEvent(new Event('webhurry:incoming-files'));",
                        null
                    );
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                WebView view,
                ValueCallback<Uri[]> callback,
                FileChooserParams params
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent picker = params.createIntent();
                    startActivityForResult(picker, FILE_CHOOSER_REQUEST_CODE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
            try {
                Intent viewIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                startActivity(viewIntent);
            } catch (Exception e) {
                Toast.makeText(this, "Could not open download link.", Toast.LENGTH_SHORT).show();
            }
        });

        boolean hasIncoming = extractIncomingFiles(getIntent());
        webView.loadUrl(hasIncoming ? FILE_OPENER_URL : BASE_URL);
    }

    @SuppressWarnings("deprecation")
    private void configureSystemBars() {
        try {
            Window window = getWindow();
            if (window == null) return;
            window.setStatusBarColor(Color.WHITE);
            window.setNavigationBarColor(Color.WHITE);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                WindowInsetsController controller = window.getInsetsController();
                if (controller != null) {
                    controller.setSystemBarsAppearance(
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                            | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                            | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                    );
                }
            } else {
                View decor = window.getDecorView();
                if (decor != null) {
                    int flags = decor.getSystemUiVisibility();
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    }
                    decor.setSystemUiVisibility(flags);
                }
            }
        } catch (Throwable ignored) {
        }
    }

    @SuppressWarnings("deprecation")
    private void applySystemBarInsets(View root) {
        try {
            root.setOnApplyWindowInsetsListener((view, windowInsets) -> {
                try {
                    int left;
                    int top;
                    int right;
                    int bottom;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        Insets bars = windowInsets.getInsets(
                            WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()
                        );
                        left = bars.left;
                        top = bars.top;
                        right = bars.right;
                        bottom = bars.bottom;
                    } else {
                        left = windowInsets.getSystemWindowInsetLeft();
                        top = windowInsets.getSystemWindowInsetTop();
                        right = windowInsets.getSystemWindowInsetRight();
                        bottom = windowInsets.getSystemWindowInsetBottom();
                    }
                    view.setPadding(left, top, right, bottom);
                } catch (Throwable ignored) {
                }
                return windowInsets;
            });
            root.requestApplyInsets();
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (extractIncomingFiles(intent)) {
            String currentUrl = webView.getUrl();
            if (currentUrl != null && currentUrl.contains("/file-opener")) {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new Event('webhurry:incoming-files'));",
                    null
                );
            } else {
                webView.loadUrl(FILE_OPENER_URL);
            }
        }
    }

    private boolean extractIncomingFiles(Intent intent) {
        if (intent == null) return false;
        String action = intent.getAction();
        List<Uri> uris = new ArrayList<>();

        if (Intent.ACTION_VIEW.equals(action) && intent.getData() != null) {
            uris.add(intent.getData());
        } else if (Intent.ACTION_SEND.equals(action)) {
            Uri stream = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (stream != null) uris.add(stream);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            ArrayList<Uri> list = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (list != null) uris.addAll(list);
        }

        if (uris.isEmpty() && intent.getClipData() != null) {
            ClipData clip = intent.getClipData();
            for (int i = 0; i < clip.getItemCount(); i++) {
                Uri itemUri = clip.getItemAt(i).getUri();
                if (itemUri != null) uris.add(itemUri);
            }
        }

        if (uris.isEmpty()) return false;

        ContentResolver resolver = getContentResolver();
        JSONArray payload = new JSONArray();
        for (Uri uri : uris) {
            try (InputStream is = resolver.openInputStream(uri)) {
                if (is == null) continue;
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buffer = new byte[16384];
                int read;
                int total = 0;
                while ((read = is.read(buffer)) != -1) {
                    total += read;
                    if (total > MAX_FILE_BYTES) {
                        Toast.makeText(this, "File is larger than 25 MB limit.", Toast.LENGTH_SHORT).show();
                        break;
                    }
                    out.write(buffer, 0, read);
                }
                if (total > MAX_FILE_BYTES) continue;

                String name = resolveDisplayName(resolver, uri);
                String mime = resolver.getType(uri);
                if (mime == null || mime.trim().isEmpty()) {
                    mime = "application/octet-stream";
                }

                JSONObject obj = new JSONObject();
                obj.put("name", name);
                obj.put("mimeType", mime);
                obj.put("base64", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
                payload.put(obj);
            } catch (Exception e) {
                Toast.makeText(this, "Unable to read shared file.", Toast.LENGTH_SHORT).show();
            }
        }

        if (payload.length() > 0) {
            pendingFilesJson = payload.toString();
            return true;
        }
        return false;
    }

    private String resolveDisplayName(ContentResolver resolver, Uri uri) {
        try (Cursor cursor = resolver.query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    String name = cursor.getString(idx);
                    if (name != null && !name.trim().isEmpty()) {
                        return name;
                    }
                }
            }
        } catch (Exception ignored) {
        }
        String last = uri.getLastPathSegment();
        return (last != null && !last.trim().isEmpty()) ? last : "document";
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST_CODE && filePathCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    public class WebhurryBridge {
        @JavascriptInterface
        public String consumePendingFiles() {
            String out = pendingFilesJson;
            pendingFilesJson = null;
            return out != null ? out : "";
        }
    }
}
