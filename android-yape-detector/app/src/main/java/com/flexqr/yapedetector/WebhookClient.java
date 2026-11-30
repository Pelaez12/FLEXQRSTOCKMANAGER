package com.flexqr.yapedetector;

import android.os.Build;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

final class WebhookClient {
    private WebhookClient() {}

    static String deviceSummary() {
        String brand = Build.MANUFACTURER != null ? Build.MANUFACTURER.trim() : "";
        String model = Build.MODEL != null ? Build.MODEL.trim() : "Android";
        String combined = model.toLowerCase().startsWith(brand.toLowerCase()) ? model : (brand + " " + model).trim();
        return combined + " (Android " + Build.VERSION.RELEASE + " · v1.2.0)";
    }

    static int postJson(String endpointUrl, String token, String jsonBody) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(endpointUrl);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            conn.setRequestProperty("X-FLEXQR-TOKEN", token);
            byte[] bytes = jsonBody.getBytes(StandardCharsets.UTF_8);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(bytes);
            }
            return conn.getResponseCode();
        } catch (Exception ex) {
            return -1;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    static void flushQueue(Prefs prefs) {
        if (prefs == null || !prefs.isLinked() || prefs.isPaused()) return;
        JSONArray current = prefs.getPendingQueue();
        if (current.length() == 0) return;

        JSONArray remaining = new JSONArray();
        boolean networkBlocked = false;
        int sent = 0;

        for (int i = 0; i < current.length(); i++) {
            String item = current.optString(i, "");
            if (item.trim().isEmpty()) continue;
            if (networkBlocked) {
                remaining.put(item);
                continue;
            }
            int code = postJson(prefs.getWebhookUrl(), prefs.getToken(), item);
            if (code == -1 || code >= 500) {
                networkBlocked = true;
                remaining.put(item);
            } else {
                sent++;
            }
        }
        prefs.replacePendingQueue(remaining);
        if (sent > 0) {
            prefs.setLastLog("Cola reenviada (" + sent + " pendiente(s)), restantes: " + remaining.length());
        }
    }

    static void sendHeartbeat(Prefs prefs) {
        if (prefs == null || !prefs.isLinked() || prefs.isPaused()) return;
        try {
            JSONObject hb = new JSONObject();
            hb.put("device", deviceSummary());
            hb.put("app_version", "1.2.0");
            int code = postJson(prefs.getHeartbeatUrl(), prefs.getToken(), hb.toString());
            if (code >= 200 && code < 300) {
                flushQueue(prefs);
            }
        } catch (Exception ignored) {}
    }
}
