(function () {
  const openBtn = document.querySelector("#btn-open-apk");
  const statusBox = document.querySelector("#apk-open-status");
  const copyBtn = document.querySelector("#btn-copy-apk-link");
  const compSelect = document.querySelector("#apk-company-select");

  if (compSelect) {
    compSelect.addEventListener("change", () => {
      const cid = compSelect.value;
      if (cid) location.href = `/conectar-apk?company_id=${encodeURIComponent(cid)}`;
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        copyBtn.textContent = "Enlace copiado · Ábrelo en tu Android";
      } catch {
        copyBtn.textContent = location.href;
      }
    });
  }

  if (openBtn && statusBox) {
    openBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      const deepLink = openBtn.getAttribute("data-deeplink") || openBtn.getAttribute("href") || "";
      const isAndroid = /android/i.test(navigator.userAgent || "");

      statusBox.hidden = false;
      statusBox.className = "apk-status is-info";
      statusBox.textContent = "Intentando abrir la APK de FLEXQR en este dispositivo…";

      let leftPage = false;
      const onVis = () => {
        if (document.hidden) leftPage = true;
      };
      document.addEventListener("visibilitychange", onVis, { once: true });

      if (deepLink) {
        window.location.href = deepLink;
      }

      setTimeout(() => {
        document.removeEventListener("visibilitychange", onVis);
        if (leftPage) return;
        statusBox.className = "apk-status is-warn";
        if (!isAndroid) {
          statusBox.innerHTML =
            '<strong>Estás en una PC o iPhone.</strong> La APK detectora solo se instala en el <strong>celular Android del dueño</strong>. <a href="/descargar-apk">Descarga FLEXQR-Detector-Pagos.apk</a> o copia este enlace en tu Android.';
        } else {
          statusBox.innerHTML =
            '<strong>No se detectó la APK instalada todavía en este Android.</strong> <a href="/descargar-apk">Descarga e instala FLEXQR-Detector-Pagos.apk aquí</a> y luego vuelve a tocar el botón verde.';
        }
      }, 1500);
    });
  }
})();
