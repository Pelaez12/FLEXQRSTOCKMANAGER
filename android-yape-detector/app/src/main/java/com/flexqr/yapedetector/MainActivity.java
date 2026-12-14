package com.flexqr.yapedetector;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.View;
import android.widget.Button;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int REQ_PERMISSIONS = 101;
    private Prefs prefs;
    private TextView txtStatus;
    private TextView txtAccount;
    private TextView txtLastLog;
    private Switch swPaused;
    private Button btnLoginGmail;
    private Button btnGrantNotif;
    private Button btnUnlockRestricted;
    private View boxRestrictedGuide;
    private Button btnGrantLocation;
    private Button btnBatteryOpt;
    private Button btnLogout;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        prefs = new Prefs(this);

        txtStatus = findViewById(R.id.txtStatus);
        txtAccount = findViewById(R.id.txtAccount);
        txtLastLog = findViewById(R.id.txtLastLog);
        swPaused = findViewById(R.id.swPaused);
        btnLoginGmail = findViewById(R.id.btnLoginGmail);
        btnGrantNotif = findViewById(R.id.btnGrantNotif);
        btnUnlockRestricted = findViewById(R.id.btnUnlockRestricted);
        boxRestrictedGuide = findViewById(R.id.boxRestrictedGuide);
        btnGrantLocation = findViewById(R.id.btnGrantLocation);
        btnBatteryOpt = findViewById(R.id.btnBatteryOpt);
        btnLogout = findViewById(R.id.btnLogout);

        btnLoginGmail.setOnClickListener(v -> {
            Intent browser = new Intent(Intent.ACTION_VIEW, Uri.parse(Prefs.LOGIN_PAIR_URL));
            startActivity(browser);
        });

        btnGrantNotif.setOnClickListener(v ->
            startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        );

        btnUnlockRestricted.setOnClickListener(v -> {
            Intent appDetails = new Intent(
                Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + getPackageName())
            );
            startActivity(appDetails);
        });

        btnGrantLocation.setOnClickListener(v -> requestRuntimePermissions());

        btnBatteryOpt.setOnClickListener(v -> openBatteryOptimizationSettings());

        swPaused.setOnCheckedChangeListener((buttonView, isChecked) -> {
            prefs.setPaused(isChecked);
            refreshStatus();
        });

        btnLogout.setOnClickListener(v -> {
            prefs.clearPairing();
            prefs.setLastLog("Sesión cerrada. Inicia sesión con tu Gmail de dueño para volver a conectar.");
            Toast.makeText(this, "Sesión desconectada", Toast.LENGTH_SHORT).show();
            refreshStatus();
        });

        handleIncomingIntent(getIntent());
    }

    private void requestRuntimePermissions() {
        if (Build.VERSION.SDK_INT >= 23) {
            requestPermissions(
                new String[]{
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION,
                    "android.permission.POST_NOTIFICATIONS"
                },
                REQ_PERMISSIONS
            );
        }
    }

    private void openBatteryOptimizationSettings() {
        try {
            Intent intent = new Intent(
                Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                Uri.parse("package:" + getPackageName())
            );
            startActivity(intent);
        } catch (Exception ex) {
            try {
                startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
            } catch (Exception ignored) {
                Toast.makeText(this, "Abre Ajustes > Batería y excluye FLEXQR", Toast.LENGTH_LONG).show();
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_PERMISSIONS) {
            refreshStatus();
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
    }

    private static boolean isTrustedPairingUrl(String url) {
        if (url == null) return false;
        String trimmed = url.trim();
        if (trimmed.isEmpty()) return false;
        Uri parsed = Uri.parse(trimmed);
        if (parsed == null || !"https".equalsIgnoreCase(parsed.getScheme())) {
            return false;
        }
        String userInfo = parsed.getUserInfo();
        if (userInfo != null && !userInfo.isEmpty()) {
            return false;
        }
        String host = parsed.getHost();
        if (host == null) return false;
        String normalizedHost = host.trim().toLowerCase(Locale.ROOT);
        return "stock.comunidadfortaleza.com".equals(normalizedHost)
            || "comunidadfortaleza.com".equals(normalizedHost)
            || (normalizedHost.endsWith(".comunidadfortaleza.com")
                && normalizedHost.length() > ".comunidadfortaleza.com".length());
    }

    private void handleIncomingIntent(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data != null && "flexqr".equalsIgnoreCase(data.getScheme()) && "pair".equalsIgnoreCase(data.getHost())) {
            String token = data.getQueryParameter("token");
            String url = data.getQueryParameter("url");
            String email = data.getQueryParameter("email");
            String company = data.getQueryParameter("company");
            if (!isTrustedPairingUrl(url)) {
                prefs.setLastLog("Bloqueado por seguridad: URL de vinculación no autorizada.");
                Toast.makeText(this, "URL de vinculación rechazada por seguridad", Toast.LENGTH_LONG).show();
                refreshStatus();
                return;
            }
            if (token != null && !token.trim().isEmpty()) {
                prefs.savePairing(url.trim(), token, email, company);
                prefs.setLastLog("Conectado automáticamente con " + (email != null ? email : "tu Gmail de dueño") + ".");
                Toast.makeText(this, "Conectado a " + (company != null ? company : "FLEXQR"), Toast.LENGTH_LONG).show();
            }
        }
        refreshStatus();
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshStatus();
    }

    private boolean isListenerEnabled() {
        String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        return flat != null && flat.contains(getPackageName());
    }

    private boolean isLocationGranted() {
        if (Build.VERSION.SDK_INT < 23) return true;
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean isBatteryIgnored() {
        if (Build.VERSION.SDK_INT < 23) return true;
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        return pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
    }

    private void syncKeepAliveService(boolean shouldRun) {
        Intent svc = new Intent(this, KeepAliveService.class);
        if (shouldRun) {
            try {
                if (Build.VERSION.SDK_INT >= 26) {
                    startForegroundService(svc);
                } else {
                    startService(svc);
                }
            } catch (Exception ignored) {}
        } else {
            try {
                stopService(svc);
            } catch (Exception ignored) {}
        }
    }

    private void refreshStatus() {
        boolean linked = prefs.isLinked();
        boolean permOk = isListenerEnabled();
        boolean locOk = isLocationGranted();
        boolean batOk = isBatteryIgnored();
        boolean paused = prefs.isPaused();

        swPaused.setChecked(paused);

        btnGrantLocation.setText(
            locOk
                ? "3. Ubicación GPS permitida ✓"
                : "3. Permitir ubicación GPS de tienda"
        );
        btnBatteryOpt.setText(
            batOk
                ? "4. Excluido del ahorro de batería ✓"
                : "4. Evitar cierre por batería (Xiaomi / Samsung)"
        );

        if (boxRestrictedGuide != null) {
            boolean showRestrictedHelp = !permOk && Build.VERSION.SDK_INT >= 33;
            boxRestrictedGuide.setVisibility(showRestrictedHelp ? View.VISIBLE : View.GONE);
        }

        boolean active = linked && permOk && !paused;
        syncKeepAliveService(active);

        if (!linked) {
            txtStatus.setText("Paso 1: Inicia sesión con tu Gmail de dueño");
            txtAccount.setText("Sin cuenta conectada aún.");
            btnLoginGmail.setText("1. Iniciar sesión con Gmail del dueño");
            btnLogout.setVisibility(View.GONE);
        } else if (!permOk) {
            txtStatus.setText("Paso 2: Activa el permiso de notificaciones");
            txtAccount.setText("Conectado: " + prefs.getCompanyName() + " (" + prefs.getOwnerEmail() + ")");
            btnLoginGmail.setText("Cambiar cuenta Gmail");
            btnLogout.setVisibility(View.VISIBLE);
        } else if (paused) {
            txtStatus.setText("Pausado (Modo Privado activo)");
            txtAccount.setText("Negocio: " + prefs.getCompanyName() + " (" + prefs.getOwnerEmail() + ")");
            btnLoginGmail.setText("Cambiar cuenta Gmail");
            btnLogout.setVisibility(View.VISIBLE);
        } else {
            txtStatus.setText("ACTIVO · Detectando Yape / BBVA / Interbank / BCP");
            txtAccount.setText("Negocio: " + prefs.getCompanyName() + " (" + prefs.getOwnerEmail() + ")");
            btnLoginGmail.setText("Cuenta conectada (re-vincular)");
            btnLogout.setVisibility(View.VISIBLE);
        }
        txtLastLog.setText("Último estado: " + prefs.getLastLog());
    }
}
