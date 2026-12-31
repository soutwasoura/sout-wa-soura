package com.soutwasoura.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.Proxy;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLEncoder;
import java.security.MessageDigest;
import java.security.SecureRandom;
import android.util.Base64;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

public class MainActivity extends Activity {
    private WebView wv;
    /* local files are served from a real https origin so YouTube accepts the embed (instead of file://) */
    static final String APP_VER = "v10";
    /* كل الأسرار على Apps Script — التطبيق مبيعرفش السر */
    static final String EXEC_URL = "https://script.google.com/macros/s/AKfycbyG9vPC-wIQke3bgA2IIt814zMTA7018SCEjJdrFwknUxZa_hcAtTXqXXJCuRvmeDiV/exec";
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String ASSET_BASE = "https://" + ASSET_HOST + "/assets/";

    /* --- Google sign-in (device account, no third-party SDK) --- */


    private static String guessMime(String p) {
        String q = p.toLowerCase();
        if (q.endsWith(".html")) return "text/html";
        if (q.endsWith(".js")) return "application/javascript";
        if (q.endsWith(".css")) return "text/css";
        if (q.endsWith(".json")) return "application/json";
        if (q.endsWith(".svg")) return "image/svg+xml";
        if (q.endsWith(".jpg") || q.endsWith(".jpeg")) return "image/jpeg";
        if (q.endsWith(".png")) return "image/png";
        if (q.endsWith(".webp")) return "image/webp";
        if (q.endsWith(".woff2")) return "font/woff2";
        if (q.endsWith(".woff")) return "font/woff";
        return "application/octet-stream";
    }

    private WebResourceResponse serveAsset(String path) {
        if (path == null) return null;
        String p = path.startsWith("/") ? path.substring(1) : path;
        if (p.startsWith("assets/")) p = p.substring(7);
        try {
            InputStream in = getAssets().open(p);
            WebResourceResponse r = new WebResourceResponse(guessMime(p), "UTF-8", in);
            Map<String, String> h = new HashMap<String, String>();
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Cache-Control", "no-cache");
            r.setResponseHeaders(h);
            return r;
        } catch (IOException e) {
            return null;
        }
    }

    private static final String FEED_URL =
        "https://www.youtube.com/feeds/videos.xml?channel_id=UCjx5xSnj94D3uCi95kQ8GDw";

    /** Fetches a URL natively (no CORS inside a WebView) and hands the body back to the page. */
    private class NetBridge {
        @JavascriptInterface
        public void get(final String url) {
            new Thread(new Runnable() {
                public void run() {
                    String xml = MainActivity.this.get(url, null);
                    final String payload = xml == null ? "" : xml;
                    runOnUiThread(new Runnable() {
                        public void run() {
                            if (wv == null) return;
                            String js = "window.__netResult(" + quote(url) + "," + quote(payload) + ")";
                            wv.evaluateJavascript(js, null);
                        }
                    });
                }
            }).start();
        }

    /** Authenticated GET: used for the Google userinfo endpoint after sign-in. */
        @JavascriptInterface
        public void getAuth(final String url, final String token) {
            new Thread(new Runnable() {
                public void run() {
                    String body = MainActivity.this.get(url, token);
                    final String payload = body == null ? "" : body;
                    runOnUiThread(new Runnable() {
                        public void run() {
                            if (wv == null) return;
                            String js = "window.__netAuthResult && window.__netAuthResult("
                                + quote(url) + "," + quote(payload) + ")";
                            wv.evaluateJavascript(js, null);
                        }
                    });
                }
            }).start();
        }
    }

    private static String quote(String v) {
        if (v == null) return "\"\"";
        StringBuilder sb = new StringBuilder("\"");
        for (int i = 0; i < v.length(); i++) {
            char c = v.charAt(i);
            switch (c) {
                case '"': sb.append("\\\""); break;
                case '\\': sb.append("\\\\"); break;
                case '\n': sb.append("\\n"); break;
                case '\r': sb.append("\\r"); break;
                case '\t': sb.append("\\t"); break;
                default:
                    if (c < 0x20) { sb.append(String.format("\\u%04x", (int) c)); }
                    else { sb.append(c); }
            }
        }
        return sb.append("\"").toString();
    }

    private static String lastGetStatus = "";

    private static String get(String urlStr, String bearer) {
        HttpURLConnection c = null;
        lastGetStatus = "no response";
        try {
            URL url = new URL(urlStr);
            c = (HttpURLConnection) url.openConnection(Proxy.NO_PROXY);
            c.setConnectTimeout(12000);
            c.setReadTimeout(12000);
            c.setRequestProperty("User-Agent", "SoutWaSoura/1.0 (Android)");
            c.setRequestProperty("Accept", "application/json");
            if (bearer != null && bearer.length() > 0) {
                c.setRequestProperty("Authorization", "Bearer " + bearer);
            }
            c.setInstanceFollowRedirects(true);
            int code = c.getResponseCode();
            lastGetStatus = "HTTP " + code;
            if (code < 200 || code >= 300) {
                InputStream es = c.getErrorStream();
                if (es != null) { try { es.close(); } catch (Exception e2) { } }
                return null;
            }
            InputStream in = c.getInputStream();
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            return bo.toString("UTF-8");
        } catch (Exception e) {
            lastGetStatus = e.getClass().getSimpleName() + ": " + e.getMessage();
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private void jsGoogle(final boolean ok, final String json) {
        runOnUiThread(new Runnable() {
            public void run() {
                if (wv == null) return;
                String js = "window.__googleResult && window.__googleResult("
                    + (ok ? "1" : "0") + "," + quote(json) + ")";
                wv.evaluateJavascript(js, null);
            }
        });
    }

    private static String b64url(byte[] b) {
        return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
    }

    private static String randStr(int n) {
        final String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
        SecureRandom r = new SecureRandom();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) sb.append(chars.charAt(r.nextInt(chars.length())));
        return sb.toString();
    }

    /* ---- pure helpers (no Android APIs) so the whole flow can be exercised off-device ---- */

    static String authUrl(String clientId, String redirect, String challenge, String state) {
        try {
            return "https://accounts.google.com/o/oauth2/v2/auth"
                + "?client_id=" + URLEncoder.encode(clientId == null ? "" : clientId, "UTF-8")
                + "&redirect_uri=" + URLEncoder.encode(redirect == null ? "" : redirect, "UTF-8")
                + "&response_type=code"
                + "&scope=" + URLEncoder.encode("openid email profile", "UTF-8")
                + "&code_challenge=" + URLEncoder.encode(challenge == null ? "" : challenge, "UTF-8")
                + "&code_challenge_method=S256"
                + "&access_type=online&prompt=select_account"
                + "&state=" + URLEncoder.encode(state == null ? "" : state, "UTF-8");
        } catch (Exception e) {
            return null;
        }
    }

    /** [code, error, error_description, state] from the raw "GET /?a=b HTTP/1.1" request line. Never null elements. */
    static String[] parseRedirect(String line) {
        String[] out = new String[] { null, null, null, null };
        if (line == null) return out;
        try {
            int sp = line.indexOf(' ');
            if (sp <= 0) return out;
            String target = line.substring(sp + 1).trim();
            int sp2 = target.indexOf(' ');
            if (sp2 > 0) target = target.substring(0, sp2);
            int q = target.indexOf('?');
            if (q < 0) return out;
            String qs = target.substring(q + 1);
            for (String kv : qs.split("&")) {
                int e = kv.indexOf('=');
                if (e <= 0) continue;
                String k = kv.substring(0, e);
                String v = java.net.URLDecoder.decode(kv.substring(e + 1), "UTF-8");
                if (k.equals("code")) out[0] = v;
                else if (k.equals("error")) out[1] = v;
                else if (k.equals("error_description")) out[2] = v;
                else if (k.equals("state")) out[3] = v;
            }
        } catch (Exception e) { }
        return out;
    }

    static String replyPage() {
        return "<!doctype html><html lang='ar' dir='rtl'><head><meta charset='utf-8'>"
            + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
            + "<title>صوت وصورة</title></head><body style='margin:0;font-family:sans-serif;"
            + "background:#F7F2E7;color:#101418;display:grid;place-items:center;height:100vh;text-align:center'>"
            + "<div><h2 style='margin:0 0 8px'>تم</h2><p>ارجع لتطبيق صوت وصورة.</p></div></body></html>";
    }


    /** OAuth 2.0 authorization code + PKCE in the system browser, loopback redirect back to this app.
     *  No device-account access, no account permissions. */
    private class GoogleBridge {
        @JavascriptInterface
        public void signIn(final String clientId) {
            if (clientId == null || clientId.length() == 0) {
                jsGoogle(false, "{\"error\":\"noconfig\"}");
                return;
            }
            new Thread(new Runnable() {
                public void run() {
                    ServerSocket ss = null;
                    try {
                        String verifier = randStr(64);
                        byte[] dig = MessageDigest.getInstance("SHA-256").digest(verifier.getBytes("UTF-8"));
                        String challenge = b64url(dig);
                        String state = randStr(24);
                        ss = new ServerSocket(0, 1, InetAddress.getByName("127.0.0.1"));
                        int port = ss.getLocalPort();
                        String redirect = "http://127.0.0.1:" + port;
                        String url = authUrl(clientId, redirect, challenge, state);
                        openBrowser(url);

                        ss.setSoTimeout(180000);
                        Socket sock;
                        try { sock = ss.accept(); }
                        catch (Exception te) {
                            jsGoogle(false, "{\"error\":\"timeout\",\"detail\":\"local server got no redirect in 180s\"}");
                            return;
                        }
                        BufferedReader in = new BufferedReader(new InputStreamReader(sock.getInputStream(), "UTF-8"));
                        String line = in.readLine();
                        String[] got = parseRedirect(line);
                        String code = got[0], err = got[1], errDesc = got[2], gotState = got[3];
                        String page = replyPage();
                        OutputStream out = sock.getOutputStream();
                        String resp = "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: "
                            + page.getBytes("UTF-8").length + "\r\nConnection: close\r\n\r\n" + page;
                        out.write(resp.getBytes("UTF-8"));
                        out.flush();
                        sock.close();
                        ss.close();
                        ss = null;

                        if (err != null) {
                            jsGoogle(false, "{\"error\":" + quote(err) + ",\"detail\":" + quote(String.valueOf(errDesc)) + "}");
                            return;
                        }
                        if (code == null) { jsGoogle(false, "{\"error\":\"cancelled\"}"); return; }
                        if (gotState == null || !gotState.equals(state)) {
                            jsGoogle(false, "{\"error\":\"state\"}");
                            return;
                        }

                        String payload = "{\"action\":\"auth\",\"code\":" + quote(code)
                            + ",\"code_verifier\":" + quote(verifier)
                            + ",\"redirect_uri\":" + quote(redirect)
                            + ",\"client_id\":" + quote(clientId) + "}";
                        StringBuilder tr = new StringBuilder();
                        bringToFront();
                        try { Thread.sleep(800); } catch (InterruptedException ie) { }
                        waitForNetwork(tr);
                        String tok = postJson(EXEC_URL, payload, tr);
                        if (tok == null) {
                            jsGoogle(false, "{\"error\":\"network\",\"detail\":" + quote(tr.toString()) + "}");
                            return;
                        }
                        String access = jsonField(tok, "access_token");
                        if (access == null) {
                            jsGoogle(false, "{\"error\":\"token\",\"detail\":" + quote(tok + " | " + tr) + "}");
                            return;
                        }
                        String userRaw = jsonRawObject(tok, "user");
                        if (userRaw == null) userRaw = "{}";
                        String refresh = jsonField(tok, "refresh_token");
                        tr.append("script ok; ");
                        jsGoogle(true, "{\"token\":" + quote(access) + ",\"refresh\":" + quote(refresh == null ? "" : refresh)
                            + ",\"userinfo\":" + quote(userRaw) + "}");
                    } catch (Throwable e) {
                        jsGoogle(false, "{\"error\":\"failed\",\"detail\":"
                            + quote(e.getClass().getSimpleName() + ": " + e.getMessage()) + "}");
                    } finally {
                        try { if (ss != null) ss.close(); } catch (Exception e2) { }
                    }
                }
            }).start();
        }

        @JavascriptInterface
        public String version() { return APP_VER; }

        @JavascriptInterface
        public void signOut() { }
    }

    private void openBrowser(final String url) {
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    try {
                        Intent chrome = new Intent(i);
                        chrome.setPackage("com.android.chrome");
                        startActivity(chrome);
                    } catch (Exception e) {
                        startActivity(i);
                    }
                } catch (Exception e) { }
            }
        });
    }

    private static String lastStatus = "";

    /* ---- network diagnostics + resilient token POST ---- */

    private void bringToFront() {
        final java.util.concurrent.CountDownLatch latch = new java.util.concurrent.CountDownLatch(1);
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    Intent i = new Intent(MainActivity.this, MainActivity.class);
                    i.addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                    startActivity(i);
                } catch (Exception e) { }
                latch.countDown();
            }
        });
        try { latch.await(3, java.util.concurrent.TimeUnit.SECONDS); } catch (Exception e) { }
    }

    private void waitForNetwork(StringBuilder tr) {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            for (int i = 0; i < 20; i++) {
                NetworkInfo ni = cm.getActiveNetworkInfo();
                if (ni != null && ni.isConnected()) {
                    tr.append("net ").append(ni.getTypeName()).append(" ok; ");
                    return;
                }
                try { Thread.sleep(500); } catch (InterruptedException ie) { }
            }
            tr.append("net none after 10s; ");
        } catch (Throwable t) {
            tr.append("net check err ").append(t.getClass().getSimpleName()).append("; ");
        }
    }

    private static String dnsProbe(String host) {
        try {
            InetAddress[] all = InetAddress.getAllByName(host);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < all.length && i < 3; i++) {
                if (i > 0) sb.append(",");
                sb.append(all[i].getHostAddress());
            }
            return "dns " + host + " ok(" + all.length + ") " + sb;
        } catch (Exception e) {
            return "dns " + host + " FAIL " + e.getClass().getSimpleName() + ": " + e.getMessage();
        }
    }

    private static String httpProbe() {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL("https://www.google.com/generate_204").openConnection(Proxy.NO_PROXY);
            c.setConnectTimeout(10000);
            c.setReadTimeout(10000);
            c.setInstanceFollowRedirects(false);
            int code = c.getResponseCode();
            return "probe google HTTP " + code;
        } catch (Exception e) {
            return "probe google FAIL " + e.getClass().getSimpleName() + ": " + e.getMessage();
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static String postForm(String urlStr, String body, StringBuilder tr) {
        String[] hosts = new String[] { urlStr, "https://www.googleapis.com/oauth2/v4/token" };
        String last = "";
        for (int h = 0; h < hosts.length; h++) {
            for (int attempt = 1; attempt <= 3; attempt++) {
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(hosts[h]).openConnection(Proxy.NO_PROXY);
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(20000);
                    c.setRequestMethod("POST");
                    c.setDoOutput(true);
                    c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
                    c.setRequestProperty("Accept", "application/json");
                    OutputStream o = c.getOutputStream();
                    o.write(body.getBytes("UTF-8"));
                    o.flush();
                    o.close();
                    int code = c.getResponseCode();
                    InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    String txt = "";
                    if (in != null) {
                        ByteArrayOutputStream bo = new ByteArrayOutputStream();
                        byte[] buf = new byte[4096];
                        int n;
                        while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                        in.close();
                        txt = bo.toString("UTF-8");
                    }
                    tr.append("token ").append(hosts[h].replace("https://", "")).append(" try").append(attempt)
                      .append(" HTTP ").append(code).append("; ");
                    return "HTTP " + code + " " + txt;
                } catch (Exception e) {
                    last = e.getClass().getSimpleName() + ": " + e.getMessage();
                    tr.append("token try").append(attempt).append(" FAIL ").append(last).append("; ");
                    try { Thread.sleep(attempt == 1 ? 1200 : attempt == 2 ? 2500 : 5000); } catch (InterruptedException ie) { }
                } finally {
                    if (c != null) c.disconnect();
                }
            }
        }
        return "post failed: " + last;
    }

    /** Middle segment of a JWT, base64url-decoded to its JSON claims. */
    private static String jwtClaims(String jwt) {
        if (jwt == null) return null;
        try {
            String[] parts = jwt.split("\\.");
            if (parts.length < 2) return null;
            byte[] raw = Base64.decode(parts[1], Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
            return new String(raw, "UTF-8");
        } catch (Throwable t) {
            return null;
        }
    }

    /** POST JSON على Apps Script (Content-Type: text/plain عشان مفيش preflight). */
    private static String postJson(String urlStr, String body, StringBuilder tr) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(urlStr).openConnection(Proxy.NO_PROXY);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "text/plain;charset=utf-8");
            OutputStream os = c.getOutputStream();
            os.write(body.getBytes("UTF-8"));
            os.flush();
            os.close();
            int code = c.getResponseCode();
            InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
            if (is == null) { tr.append("exec http ").append(code).append(" no body; "); return null; }
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
            is.close();
            tr.append("exec http ").append(code).append("; ");
            return new String(bo.toByteArray(), "UTF-8");
        } catch (Exception e) {
            tr.append("exec FAIL ").append(e.getClass().getSimpleName()).append(": ").append(e.getMessage()).append("; ");
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** يرجّع الكائن الفرعي (مثلاً "user") كنص JSON زي ما هو. */
    static String jsonRawObject(String src, String key) {
        if (src == null) return null;
        int k = src.indexOf("\"" + key + "\"");
        if (k < 0) return null;
        int i = src.indexOf('{', k);
        if (i < 0) return null;
        int depth = 0;
        boolean inStr = false;
        for (int p = i; p < src.length(); p++) {
            char ch = src.charAt(p);
            if (ch == '"' && (p == 0 || src.charAt(p - 1) != '\\')) inStr = !inStr;
            if (inStr) continue;
            if (ch == '{') depth++;
            else if (ch == '}') { depth--; if (depth == 0) return src.substring(i, p + 1); }
        }
        return null;
    }

    /** Minimal JSON string field reader — enough for the token response. */
    private static String jsonField(String json, String key) {
        if (json == null) return null;
        String k = "\"" + key + "\"";
        int i = json.indexOf(k);
        if (i < 0) return null;
        int c = json.indexOf(':', i + k.length());
        if (c < 0) return null;
        int q1 = json.indexOf('"', c);
        if (q1 < 0) return null;
        StringBuilder sb = new StringBuilder();
        for (int j = q1 + 1; j < json.length(); j++) {
            char ch = json.charAt(j);
            if (ch == '\\') {
                j++;
                if (j >= json.length()) break;
                char e2 = json.charAt(j);
                if (e2 == 'u' && j + 4 < json.length()) {
                    try {
                        sb.append((char) Integer.parseInt(json.substring(j + 1, j + 5), 16));
                        j += 4;
                    } catch (Exception ex) { sb.append(e2); }
                } else if (e2 == 'n') { sb.append('\n'); }
                else if (e2 == 'r') { sb.append('\r'); }
                else if (e2 == 't') { sb.append('\t'); }
                else { sb.append(e2); }
                continue;
            }
            if (ch == '"') break;
            sb.append(ch);
        }
        return sb.toString();
    }

    private static boolean external(String url) {
        Uri u = Uri.parse(url);
        String h = u.getHost();
        if (h == null) return false;
        h = h.toLowerCase();
        return h.equals("youtu.be") || h.endsWith("youtube.com") || h.endsWith("youtube-nocookie.com")
            || h.endsWith("tiktok.com") || h.endsWith("instagram.com")
            || h.equals("wa.me") || h.endsWith("whatsapp.com") || h.endsWith("whatsapp.net")
            || h.endsWith("instinct.com") || h.endsWith("google.com") || h.endsWith("gstatic.com");
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        wv = new WebView(this);
        wv.setLayoutParams(new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        wv.setBackgroundColor(Color.parseColor("#F7F1E3"));
        wv.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportMultipleWindows(false);
        s.setAllowFileAccess(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setBlockNetworkLoads(false);
        s.setBlockNetworkImage(false);
        if (android.os.Build.VERSION.SDK_INT >= 21) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }

        wv.setWebChromeClient(new WebChromeClient());
        wv.addJavascriptInterface(new NetBridge(), "AndroidNet");
        wv.addJavascriptInterface(new GoogleBridge(), "AndroidGoogle");
        wv.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (u != null && ASSET_HOST.equals(u.getHost())) return serveAsset(u.getPath());
                return null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url == null) return false;
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    if (external(url)) {
                        try {
                            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                            return true;
                        } catch (Exception e) {
                            return false;
                        }
                    }
                    return false;
                }
                return false;
            }
        });

        setContentView(wv);
        wv.loadUrl(ASSET_BASE + "www/index.html");
    }

    @Override
    public boolean onKeyDown(int code, KeyEvent e) {
        if (code == KeyEvent.KEYCODE_BACK && wv != null && wv.canGoBack()) {
            wv.goBack();
            return true;
        }
        return super.onKeyDown(code, e);
    }

    @Override
    protected void onDestroy() {
        if (wv != null) {
            wv.destroy();
        }
        super.onDestroy();
    }
}
