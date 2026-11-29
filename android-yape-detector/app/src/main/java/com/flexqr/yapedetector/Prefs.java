package com.flexqr.yapedetector;

import android.content.Context;
import android.content.SharedPreferences;

public final class Prefs {
    private static final String NAME = "flexqr_yape_detector";
    public static final String DEFAULT_WEBHOOK_URL = "https://stock.comunidadfortaleza.com/api/webhooks/payment-push";
    public static final String LOGIN_PAIR_URL = "https://stock.comunidadfortaleza.com/conectar-apk";

    private final SharedPreferences sp;

    public Prefs(Context ctx) {
        this.sp = ctx.getSharedPreferences(NAME, Context.MODE_PRIVATE);
    }

    public String getWebhookUrl() { return sp.getString("webhook_url", DEFAULT_WEBHOOK_URL); }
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
            .putBoolean("paused", false)
            .apply();
    }

    public void setLastLog(String msg) {
        sp.edit().putString("last_log", msg).apply();
    }
}
