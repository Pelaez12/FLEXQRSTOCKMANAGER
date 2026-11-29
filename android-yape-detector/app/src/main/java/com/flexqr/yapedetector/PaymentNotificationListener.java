package com.flexqr.yapedetector;

import android.app.Notification;
import android.content.Context;
import android.location.Location;
import android.location.LocationManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public class PaymentNotificationListener extends NotificationListenerService {
    private static final Set<String> ALLOWED_PACKAGES = new HashSet<>(Arrays.asList(
        "com.bcp.innovacxion.yapeapp",
        "pe.com.interbank.mobilebanking",
        "com.bbva.nxt_peru",
        "com.bbva.bbvacontinental",
        "pe.com.bbva.lukita",
        "com.bcp.bank.bcp",
        "pe.com.scotiabank.blpm.android.client"
    ));

    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @Override
    public void onListenerConnected() {
        super.onListenerConnected();
        new Prefs(getApplicationContext()).setLastLog("Listener conectado y escuchando pagos.");
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || sbn.getPackageName() == null) return;
        final String pkg = sbn.getPackageName().toLowerCase();
        if (!ALLOWED_PACKAGES.contains(pkg)) return;

        final Prefs prefs = new Prefs(getApplicationContext());
        if (!prefs.isLinked() || prefs.isPaused()) return;

        Notification n = sbn.getNotification();
        if (n == null || n.extras == null) return;
        Bundle extras = n.extras;
        CharSequence titleCs = extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence bigTextCs = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence textCs = bigTextCs != null ? bigTextCs : extras.getCharSequence(Notification.EXTRA_TEXT);
        CharSequence subCs = extras.getCharSequence(Notification.EXTRA_SUB_TEXT);

        final String title = titleCs != null ? titleCs.toString().trim() : "";
        String bodyText = textCs != null ? textCs.toString().trim() : "";
        if (subCs != null && !subCs.toString().trim().isEmpty()) {
            String sub = subCs.toString().trim();
            if (!bodyText.contains(sub)) bodyText = (bodyText + " " + sub).trim();
        }
        final String text = bodyText;
        final String combinedLower = (title + " " + text).toLowerCase();
        if (combinedLower.trim().isEmpty()) return;
        if (!combinedLower.contains("s/") && !combinedLower.contains("soles")) return;

        executor.execute(() -> sendToFlexQr(prefs, pkg, title, text));
    }

    private void sendToFlexQr(Prefs prefs, String pkg, String title, String text) {
        HttpURLConnection conn = null;
        try {
            JSONObject payload = new JSONObject();
            payload.put("package_name", pkg);
            payload.put("title", title);
            payload.put("text", text);

            Location loc = getBestLastKnownLocation();
            if (loc != null) {
                payload.put("lat", loc.getLatitude());
                payload.put("lng", loc.getLongitude());
            }

            URL url = new URL(prefs.getWebhookUrl());
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            conn.setRequestProperty("X-FLEXQR-TOKEN", prefs.getToken());

            byte[] bytes = payload.toString().getBytes(StandardCharsets.UTF_8);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(bytes);
            }
            int code = conn.getResponseCode();
            prefs.setLastLog("Último envío (" + pkg + "): HTTP " + code);
        } catch (Exception ex) {
            prefs.setLastLog("Error de red: " + ex.getMessage());
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private Location getBestLastKnownLocation() {
        try {
            LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            if (lm == null) return null;
            Location gps = lm.getLastKnownLocation(LocationManager.GPS_PROVIDER);
            Location net = lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
            if (gps != null && net != null) {
                return gps.getTime() >= net.getTime() ? gps : net;
            }
            return gps != null ? gps : net;
        } catch (SecurityException ignored) {
            return null;
        }
    }
}
