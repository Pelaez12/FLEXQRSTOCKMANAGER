package com.flexqr.yapedetector;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;

public final class Prefs {
    private static final String NAME = "flexqr_yape_detector";
    private static final String KEY_QUEUE = "pending_queue_json";
    private static final int MAX_QUEUE = 30;
    public static final String DEFAULT_WEBHOOK_URL = "https://stock.comunidadfortaleza.com/api/webhooks/payment-push";
    public static final String LOGIN_PAIR_URL = "https://stock.comunidadfortaleza.com/conectar-apk";

    private final SharedPreferences sp;

    public Prefs(Context ctx) {
        this.sp = ctx.getSharedPreferences(NAME, Context.MODE_PRIVATE);
    }

    public String getWebhookUrl() { return sp.getString("webhook_url", DEFAULT_WEBHOOK_URL); }
    public String getHeartbeatUrl() {
        String u = getWebhookUrl().trim();
        int q = u.indexOf('?');
        if (q >= 0) u = u.substring(0, q);
        while (u.endsWith("/")) u = u.substring(0, u.length() - 1);
        if (u.endsWith("/payment-push")) return u + "/heartbeat";
        return "https://stock.comunidadfortaleza.com/api/webhooks/payment-push/heartbeat";
    }
    public String getToken() { return sp.getString("token", ""); }
    public String getOwnerEmail() { return sp.getString("owner_email", ""); }
    public String getCompanyName() { return sp.getString("company_name", ""); }
    public boolean isPaused() { return sp.getBoolean("paused", false); }
    public String getLastLog() { return sp.getString("last_log", "Inicia sesión con tu Gmail de dueño para comenzar."); }

    public boolean isLinked() {
        return !getToken().trim().isEmpty();
    }

    public void savePairing(String url, String token, String email, String company) {
        sp.edit()
            .putString("webhook_url", (url == null || url.trim().isEmpty()) ? DEFAULT_WEBHOOK_URL : url.trim())
            .putString("token", token == null ? "" : token.trim())
            .putString("owner_email", email == null ? "" : email.trim())
            .putString("company_name", company == null ? "" : company.trim())
            .putBoolean("paused", false)
            .apply();
    }

    public void setPaused(boolean paused) {
        sp.edit().putBoolean("paused", paused).apply();
    }

    public void clearPairing() {
        sp.edit()
            .remove("token")
            .remove("owner_email")
            .remove("company_name")
            .remove(KEY_QUEUE)
            .putBoolean("paused", false)
            .apply();
    }

    public void setLastLog(String msg) {
        sp.edit().putString("last_log", msg).apply();
    }

    public void enqueuePending(String payloadJson) {
        if (payloadJson == null || payloadJson.trim().isEmpty()) return;
        synchronized (Prefs.class) {
            try {
                JSONArray arr = new JSONArray(sp.getString(KEY_QUEUE, "[]"));
                for (int i = 0; i < arr.length(); i++) {
                    if (payloadJson.equals(arr.optString(i))) return;
                }
                arr.put(payloadJson);
                while (arr.length() > MAX_QUEUE) {
                    arr.remove(0);
                }
                sp.edit().putString(KEY_QUEUE, arr.toString()).apply();
            } catch (Exception ignored) {}
        }
    }

    public JSONArray getPendingQueue() {
        synchronized (Prefs.class) {
            try {
                return new JSONArray(sp.getString(KEY_QUEUE, "[]"));
            } catch (Exception ex) {
                return new JSONArray();
            }
        }
    }

    public void replacePendingQueue(JSONArray arr) {
        synchronized (Prefs.class) {
            sp.edit().putString(KEY_QUEUE, arr != null ? arr.toString() : "[]").apply();
        }
    }
}
