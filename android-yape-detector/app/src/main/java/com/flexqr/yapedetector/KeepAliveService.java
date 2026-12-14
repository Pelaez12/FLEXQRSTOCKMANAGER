package com.flexqr.yapedetector;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.service.notification.NotificationListenerService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class KeepAliveService extends Service {
    private static final String CHANNEL_ID = "flexqr_keepalive";
    private static final int NOTIF_ID = 1001;
    private ScheduledExecutorService heartbeatScheduler;

    @Override
    public void onCreate() {
        super.onCreate();
        heartbeatScheduler = Executors.newSingleThreadScheduledExecutor();
        heartbeatScheduler.scheduleAtFixedRate(() -> {
            try {
                Prefs prefs = new Prefs(getApplicationContext());
                WebhookClient.sendHeartbeat(prefs);
            } catch (Throwable ignored) {}
        }, 15, 15, TimeUnit.MINUTES);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        createChannel();
        Intent openIntent = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT
        );

        Notification notif = new Notification.Builder(this, CHANNEL_ID)
            .setContentTitle("FLEXQR Detector Pagos v1.2 Activo")
            .setContentText("Verificando abonos Yape / Plin / BBVA / Interbank en segundo plano")
            .setSmallIcon(android.R.drawable.stat_notify_sync)
            .setOngoing(true)
            .setContentIntent(pi)
            .build();

        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIF_ID, notif);
        }

        try {
            NotificationListenerService.requestRebind(
                new ComponentName(this, PaymentNotificationListener.class)
            );
        } catch (Throwable ignored) {}

        if (heartbeatScheduler != null) {
            heartbeatScheduler.execute(() -> {
                try {
                    WebhookClient.sendHeartbeat(new Prefs(getApplicationContext()));
                } catch (Throwable ignored) {}
            });
        }

        return START_STICKY;
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "FLEXQR Detector Activo",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setShowBadge(false);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    @Override
    public void onDestroy() {
        if (heartbeatScheduler != null) {
            heartbeatScheduler.shutdownNow();
            heartbeatScheduler = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
