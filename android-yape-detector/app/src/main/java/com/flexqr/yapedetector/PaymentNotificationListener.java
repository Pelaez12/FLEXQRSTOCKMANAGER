package com.flexqr.yapedetector;

import android.app.Notification;
import android.content.Context;
import android.location.Location;
import android.location.LocationManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;

public class PaymentNotificationListener extends NotificationListenerService {
    private static final long MAX_LOCATION_AGE_MS = 20L * 60L * 1000L;
    private static final int[] RETRY_DELAYS_SEC = new int[]{4, 15, 45};

    private static final Set<String> ALLOWED_PACKAGES = new HashSet<>(Arrays.asList(
        "com.bcp.innovacxion.yapeapp",
        "pe.com.interbank.mobilebanking",
        "com.bbva.nxt_peru",
        "com.bbva.bbvacontinental",
        "pe.com.bbva.lukita",
        "com.bcp.bank.bcp",
        "pe.com.scotiabank.blpm.android.client"
    ));

    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();

    @Override
    public void onListenerConnected() {
        super.onListenerConnected();
        final Prefs prefs = new Prefs(getApplicationContext());
        prefs.setLastLog("Listener v1.2.0 conectado y escuchando pagos.");
        scheduler.execute(() -> WebhookClient.flushQueue(prefs));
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

        scheduler.execute(() -> sendToFlexQr(prefs, pkg, title, text));
    }

    private void sendToFlexQr(Prefs prefs, String pkg, String title, String text) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("package_name", pkg);
            payload.put("title", title);
            payload.put("text", text);
            payload.put("device", WebhookClient.deviceSummary());

            Location loc = getBestFreshLocation();
            if (loc != null) {
                payload.put("lat", loc.getLatitude());
                payload.put("lng", loc.getLongitude());
            }

            String jsonBody = payload.toString();
            int code = WebhookClient.postJson(prefs.getWebhookUrl(), prefs.getToken(), jsonBody);
            if (code == -1 || code >= 500) {
                prefs.enqueuePending(jsonBody);
                prefs.setLastLog("Sin conexión (" + pkg + "): guardado en cola de reintentos");
                scheduleQueueFlush(prefs, 0);
            } else {
                prefs.setLastLog("Último envío (" + pkg + "): HTTP " + code);
                WebhookClient.flushQueue(prefs);
            }
        } catch (Exception ex) {
            prefs.setLastLog("Error de formato/red: " + ex.getMessage());
        }
    }

    private void scheduleQueueFlush(Prefs prefs, int attempt) {
        if (attempt >= RETRY_DELAYS_SEC.length) return;
        int delaySec = RETRY_DELAYS_SEC[attempt];
        scheduler.schedule(() -> {
            if (!prefs.isLinked() || prefs.isPaused()) return;
            WebhookClient.flushQueue(prefs);
            if (prefs.getPendingQueue().length() > 0) {
                scheduleQueueFlush(prefs, attempt + 1);
            }
        }, delaySec, TimeUnit.SECONDS);
    }

    private Location getBestFreshLocation() {
        try {
            LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            if (lm == null) return null;
            long now = System.currentTimeMillis();
            Location gps = lm.getLastKnownLocation(LocationManager.GPS_PROVIDER);
            Location net = lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
            if (gps != null && (now - gps.getTime()) > MAX_LOCATION_AGE_MS) gps = null;
            if (net != null && (now - net.getTime()) > MAX_LOCATION_AGE_MS) net = null;
            if (gps != null && net != null) {
                return gps.getTime() >= net.getTime() ? gps : net;
            }
            return gps != null ? gps : net;
        } catch (SecurityException ignored) {
            return null;
        }
    }

    @Override
    public void onDestroy() {
        scheduler.shutdownNow();
        super.onDestroy();
    }
}
