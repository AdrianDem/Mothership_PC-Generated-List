package com.adriandem.flightledger;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String HOME = ORIGIN + "/index.html";
    private static final String RELEASE_PATH = "/AdrianDem/Mothership_PC-Generated-List/releases";
    private static final String RELEASE_API = "https://api.github.com/repos" + RELEASE_PATH + "/latest";
    private static final String LATEST_RELEASE = "https://github.com" + RELEASE_PATH + "/latest";
    private static final int OPEN_FILE = 1;
    private static final int SAVE_FILE = 2;

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final ReleaseUpdates updater = new ReleaseUpdates(this);
    private WebView web;
    private WebMessagePort nativePort;
    private ValueCallback<Uri[]> filePicker;
    private PendingExport pendingExport;

    private static final class PendingExport {
        final WebMessagePort port;
        final int request;
        final byte[] bytes;

        PendingExport(WebMessagePort port, int request, byte[] bytes) {
            this.port = port;
            this.request = request;
            this.bytes = bytes;
        }
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(17, 23, 25));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets edges = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                return insets;
            });
        }

        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(17, 23, 25));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !HOME.equals(request.getUrl().toString());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame() && "GET".equals(request.getMethod()) &&
                    RELEASE_API.equals(request.getUrl().toString())) return null;
                return localAsset(request.getUrl());
            }

            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                closeChannel();
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (HOME.equals(url) && nativePort == null) bindChannel(view);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                        FileChooserParams params) {
                if (filePicker != null) filePicker.onReceiveValue(null);
                filePicker = callback;
                try {
                    startActivityForResult(params.createIntent(), OPEN_FILE);
                } catch (RuntimeException error) {
                    filePicker = null;
                    callback.onReceiveValue(null);
                }
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        web.loadUrl(HOME);
    }

    private WebResourceResponse localAsset(Uri uri) {
        if (!"https".equals(uri.getScheme()) || !"appassets.androidplatform.net".equals(uri.getHost())) {
            return missingAsset();
        }
        String asset;
        String mime;
        switch (uri.getPath() == null ? "" : uri.getPath()) {
            case "/index.html": asset = "index.html"; mime = "text/html"; break;
            case "/app.js": asset = "app.js"; mime = "text/javascript"; break;
            case "/app.css": asset = "app.css"; mime = "text/css"; break;
            default: return missingAsset();
        }
        try {
            return new WebResourceResponse(mime, "UTF-8", 200, "OK",
                Collections.singletonMap("Content-Security-Policy",
                    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
                    "connect-src " + RELEASE_API + "; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"),
                getAssets().open(asset, AssetManager.ACCESS_STREAMING));
        } catch (IOException error) {
            return missingAsset();
        }
    }

    private static WebResourceResponse missingAsset() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private void bindChannel(WebView view) {
        WebMessagePort[] ports = view.createWebMessageChannel();
        nativePort = ports[0];
        nativePort.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage message) {
                handleMessage(port, message.getData());
            }
        });
        view.postWebMessage(new WebMessage("flight-ledger-native", new WebMessagePort[]{ports[1]}),
            Uri.parse(ORIGIN));
    }

    private void closeChannel() {
        if (nativePort != null) {
            nativePort.close();
            nativePort = null;
        }
    }

    private void handleMessage(WebMessagePort port, String data) {
        int id = 0;
        try {
            JSONObject request = new JSONObject(data);
            id = request.getInt("id");
            JSONObject args = request.getJSONObject("args");
            switch (request.getString("command")) {
                case "save_export":
                    chooseExport(port, id, args);
                    return;
                case "copy_map_code":
                    ClipboardManager clipboard = getSystemService(ClipboardManager.class);
                    clipboard.setPrimaryClip(ClipData.newPlainText("Flight Ledger", args.getString("code")));
                    break;
                case "open_reference":
                    openReference(args.getString("url"));
                    break;
                case "stable_release_location":
                    findStableRelease(port, id);
                    return;
                case "native_update_choices":
                    updater.choices(port,id);
                    return;
                case "download_native_update":
                    updater.download(port,id,args.getString("version"));
                    return;
                case "cancel_native_update":
                    updater.cancel();
                    break;
                case "install_native_update":
                    reply(port,id,updater.install(args.getString("version")),null);
                    return;
                default:
                    throw new IllegalArgumentException("Unknown native command");
            }
            reply(port, id, true, null);
        } catch (JSONException | RuntimeException error) {
            reply(port, id, false, "Native command failed");
        }
    }

    private void findStableRelease(WebMessagePort port, int id) {
        io.execute(() -> {
            HttpURLConnection connection = null;
            try {
                connection = (HttpURLConnection) new URL(LATEST_RELEASE).openConnection();
                connection.setRequestMethod("HEAD");
                connection.setInstanceFollowRedirects(false);
                connection.setConnectTimeout(4000);
                connection.setReadTimeout(4000);
                connection.setRequestProperty("User-Agent", "Flight Ledger");
                int status = connection.getResponseCode();
                String location = connection.getHeaderField("Location");
                if (status < 300 || status >= 400 || location == null) {
                    throw new IOException("Missing stable release redirect");
                }
                runOnUiThread(() -> reply(port, id, location, null));
            } catch (IOException error) {
                runOnUiThread(() -> reply(port, id, false, "Cannot check stable release"));
            } finally {
                if (connection != null) connection.disconnect();
            }
        });
    }

    private void chooseExport(WebMessagePort port, int id, JSONObject args) throws JSONException {
        if (pendingExport != null) throw new IllegalStateException("File picker already open");
        String filename = args.getString("filename");
        if (filename.contains("/") || filename.contains("\\") || filename.chars().anyMatch(Character::isISOControl)) {
            throw new IllegalArgumentException("Invalid filename");
        }
        String mime;
        if (filename.endsWith(".pdf")) mime = "application/pdf";
        else if (filename.endsWith(".json")) mime = "application/json";
        else if (filename.endsWith(".txt")) mime = "text/plain";
        else throw new IllegalArgumentException("Unknown export format");

        pendingExport = new PendingExport(port, id, Base64.decode(args.getString("contents"), Base64.DEFAULT));
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(mime)
            .putExtra(Intent.EXTRA_TITLE, filename);
        try {
            startActivityForResult(intent, SAVE_FILE);
        } catch (RuntimeException error) {
            pendingExport = null;
            throw error;
        }
    }

    private void openReference(String url) {
        Uri uri = Uri.parse(url);
        String host = uri.getHost();
        String path = uri.getEncodedPath();
        String version="[0-9]{1,8}(?:\\.[0-9]{1,8}){2,3}";
        boolean githubRelease = "github.com".equals(host) && path != null &&
            path.matches(RELEASE_PATH + "(/download/app-v" + version + "/(?:[a-zA-Z0-9._-]|%20)+|/tag/app-v" + version + ")?");
        if (!"https".equals(uri.getScheme()) || uri.getPort() != -1 || uri.getUserInfo() != null ||
            (!githubRelease && !"www.tuesdayknightgames.com".equals(host) && !"www.mothershiprpg.ru".equals(host))) {
            throw new IllegalArgumentException("Unsupported reference");
        }
        startActivity(new Intent(Intent.ACTION_VIEW, uri));
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == OPEN_FILE && filePicker != null) {
            ValueCallback<Uri[]> picker = filePicker;
            filePicker = null;
            picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            return;
        }
        if (requestCode != SAVE_FILE || pendingExport == null) return;

        PendingExport export = pendingExport;
        pendingExport = null;
        Uri uri = resultCode == RESULT_OK && data != null ? data.getData() : null;
        if (uri == null) {
            reply(export.port, export.request, false, null);
            return;
        }
        io.execute(() -> {
            String failure = null;
            try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new IOException("No export stream");
                out.write(export.bytes);
            } catch (IOException | RuntimeException error) {
                failure = "Could not write export";
            }
            final String result = failure;
            runOnUiThread(() -> reply(export.port, export.request, result == null, result));
        });
    }

    static void reply(WebMessagePort port, int id, Object result, String failure) {
        try {
            JSONObject response = new JSONObject().put("id", id).put("result", result);
            if (failure != null) response.put("error", failure);
            port.postMessage(new WebMessage(response.toString()));
        } catch (JSONException | IllegalStateException ignored) {
            // The page can reload or close while an export is in progress.
        }
    }

    static void updateProgress(WebMessagePort port,int id,long received,long total) {
        try {
            JSONObject progress=new JSONObject().put("received",received).put("total",Math.max(0,total));
            port.postMessage(new WebMessage(new JSONObject().put("id",id).put("progress",progress).toString()));
        } catch (JSONException | IllegalStateException ignored) {}
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.flightLedgerBack && window.flightLedgerBack()", result -> {
            if (!"true".equals(result)) finish();
        });
    }

    @Override protected void onDestroy() {
        closeChannel();
        if (filePicker != null) {
            filePicker.onReceiveValue(null);
            filePicker = null;
        }
        io.shutdown();
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
