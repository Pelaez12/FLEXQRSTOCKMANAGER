# FLEXQR Detector de Pagos (APK Propia del Dueño)

Aplicación nativa Android minimalista (cero librerías pesadas) exclusiva para el **celular Android del dueño del negocio**.

## Cero configuración en la APK (solo Gmail del dueño)
1. El dueño abre la app y toca **"1. Iniciar sesión con Gmail del dueño"**.
2. Se abre `https://stock.comunidadfortaleza.com/conectar-apk`, toca su cuenta Gmail registrada como propietario y la web redirige automáticamente a `flexqr://pair?...` vinculando la APK sola.
3. Toca **"2. Activar lectura de Yape / BBVA / Interbank"** (permiso único de Android).
4. ¡Listo! Todo lo demás (**horario laboral**, **bancos activos**, **ubicación GPS en mapa OpenStreetMap** y **radio en metros por sede**) se configura desde FLEXQR Web.

## Bancos peruanos soportados
- Yape (`com.bcp.innovacxion.yapeapp`)
- Interbank / Plin (`pe.com.interbank.mobilebanking`)
- BBVA / Plin / Lukita (`com.bbva.nxt_peru`, `com.bbva.bbvacontinental`, `pe.com.bbva.lukita`)
- BCP Móvil (`com.bcp.bank.bcp`)
- Scotiabank / Plin (`pe.com.scotiabank.blpm.android.client`)

## Cómo compilar el `.apk`
Abre esta carpeta en **Android Studio** (JDK 17 + Android SDK 34) y elige **Build → Build Bundle(s) / APK(s) → Build APK(s)**, o ejecuta `./gradlew assembleDebug`.
