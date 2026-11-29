const status = document.querySelector("#login-status");
const modeTabs = document.querySelectorAll("[data-login-mode]");
const modeTitle = document.querySelector("#login-mode-title");
const modeDesc = document.querySelector("#login-mode-desc");
const onboardingChecklist = document.querySelector("#login-onboarding-steps");
const switchOnboardingBtn = document.querySelector("#switch-to-onboarding");

const params = new URLSearchParams(location.search);
let isOnboarding =
  params.get("modo") === "registro" ||
  params.get("onboarding") === "1" ||
  params.get("nuevo") === "1";

function show(message, error = false) {
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("error", error);
}

function syncModeUI() {
  modeTabs.forEach((btn) => {
    const active = (btn.dataset.loginMode === "onboarding") === isOnboarding;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  if (modeTitle) {
    modeTitle.textContent = isOnboarding
      ? "Prepara tu negocio paso a paso."
      : "Bienvenido a FLEXQR.";
  }
  if (modeDesc) {
    modeDesc.textContent = isOnboarding
      ? "Inicia con tu Gmail y te guiaremos paso a paso: nombre del negocio, sedes, inventario rápido, contactos del celular, SUNAT y app móvil."
      : "Ingresa con tu cuenta Gmail registrada para abrir el espacio de trabajo de tu empresa.";
  }
  if (onboardingChecklist) {
    onboardingChecklist.hidden = !isOnboarding;
  }
  if (switchOnboardingBtn) {
    switchOnboardingBtn.hidden = isOnboarding;
  }
  show(
    isOnboarding
      ? "Pulsa «Continuar con Google» abajo para crear el espacio aislado de tu negocio."
      : "Usa el botón de Google para entrar a tu panel o elige «Probar para mi negocio» arriba.",
    false,
  );
}

modeTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    isOnboarding = btn.dataset.loginMode === "onboarding";
    const nextUrl = isOnboarding ? "/login?modo=registro" : "/login";
    history.replaceState(null, "", nextUrl);
    const oldPrompt = document.querySelector(".onboarding-rescue");
    if (oldPrompt) oldPrompt.remove();
    syncModeUI();
  });
});

if (switchOnboardingBtn) {
  switchOnboardingBtn.addEventListener("click", () => {
    isOnboarding = true;
    history.replaceState(null, "", "/login?modo=registro");
    syncModeUI();
  });
}

async function boot() {
  syncModeUI();
  try {
    const response = await fetch("/auth/config", {
        credentials: "same-origin",
      }),
      config = await response.json();
    if (!response.ok)
      throw Error(config.error || "No se pudo preparar el acceso.");
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onerror = () =>
      show(
        "No se pudo cargar Google. Comprueba tu conexión y recarga la página.",
        true,
      );
    script.onload = () => {
      google.accounts.id.initialize({
        client_id: config.clientId,
        nonce: config.nonce,
        auto_select: false,
        ux_mode: "popup",
        callback: async (result) => {
          show(
            isOnboarding
              ? "Creando y preparando el espacio de tu negocio…"
              : "Comprobando tu cuenta y permisos…",
          );
          try {
            const r = await fetch("/auth/google/callback", {
              method: "POST",
              credentials: "same-origin",
              headers: {
                "Content-Type": "application/json",
                "X-CSRF-Token": config.csrf,
              },
              body: JSON.stringify({
                credential: result.credential,
                onboarding: isOnboarding,
              }),
            });
            const data = await r.json();
            if (!r.ok) throw Error(data.error || "No se pudo iniciar sesión.");
            const nextParam = params.get("next") || "";
            const safeNext = nextParam === "/conectar-apk" ? "/conectar-apk" : "";
            location.replace(safeNext || data.redirect || (isOnboarding ? "/panel?bienvenida=1" : "/panel"));
          } catch (error) {
            show(error.message, true);
            if (!isOnboarding && !document.querySelector(".onboarding-rescue")) {
              const rescue = document.createElement("button");
              rescue.type = "button";
              rescue.className = "onboarding-rescue";
              rescue.textContent = "¿Es tu primera vez? Activar prueba para mi negocio y volver a entrar";
              rescue.onclick = () => {
                location.assign("/login?modo=registro");
              };
              status.after(rescue);
            }
            if (!document.querySelector(".google-retry")) {
              const retry = document.createElement("button");
              retry.type = "button";
              retry.className = "google-retry";
              retry.textContent = "Volver a intentar";
              retry.onclick = () => location.reload();
              status.after(retry);
            }
          }
        },
      });
      const slot = document.querySelector("#google-button");
      google.accounts.id.renderButton(slot, {
        theme: "filled_blue",
        size: "large",
        shape: "rectangular",
        text: "continue_with",
        locale: "es",
        width: Math.min(340, slot?.clientWidth || 320),
      });
    };
    document.head.append(script);
  } catch (error) {
    show(error.message, true);
  }
}
boot();
