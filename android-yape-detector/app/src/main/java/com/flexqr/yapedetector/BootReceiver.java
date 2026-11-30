package com.flexqr.yapedetector;

import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.service.notification.NotificationListenerService;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
                && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            return;
        }
        Prefs prefs = new Prefs(context.getApplicationContext());
        if (!prefs.isLinked()) return;

        try {
            NotificationListenerService.requestRebind(
                new ComponentName(context, PaymentNotificationListener.class)
            );
        } catch (Throwable ignored) {}

        if (prefs.isPaused()) return;
        try {
            Intent svc = new Intent(context, KeepAliveService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(svc);
            } else {
                context.startService(svc);
            }
            prefs.setLastLog("Detector reiniciado tras encendido del equipo.");
        } catch (Throwable ignored) {}
    }
}
