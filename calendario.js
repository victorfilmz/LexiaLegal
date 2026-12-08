// =========================================================================
// LEXIA — GOOGLE CALENDAR (EP-02: HU-05, HU-06, HU-12)
// Vinculación real con OAuth de Google (Google Identity Services) y la API de
// Google Calendar, ambas gratuitas. Con la cuenta vinculada, cada audiencia
// confirmada se crea como evento y, al aplazarla, el mismo evento se mueve.
// Sin vincular, se usa el enlace de plantilla (googleCalendarUrl en alertas.js).
// =========================================================================

const GCAL_SCOPES = "https://www.googleapis.com/auth/calendar.events openid email";
const GCAL_TZ = "America/Santo_Domingo";
let gcalTokenClient = null;
let gcalTokenClientId = "";
let gcalPending = null;

// Vinculada: la abogada autorizó una cuenta (el permiso puede haber vencido)
function gcalLinked() {
  return Boolean(integ.gcalEmail);
}

// El permiso de acceso dura 1 hora; después se renueva sin pedir datos otra vez
function gcalTokenValid() {
  return Boolean(integ.gcalToken && integ.gcalTokenExp > Date.now() + 60 * 1000);
}

function gcalClient() {
  if (!window.google?.accounts?.oauth2) {
    throw new Error("No cargó el inicio de sesión de Google. Revisa la conexión y recarga la página.");
  }
  if (!integ.gcalClientId) throw new Error("Falta el ID de cliente de Google.");
  if (gcalTokenClient && gcalTokenClientId === integ.gcalClientId) return gcalTokenClient;

  gcalTokenClientId = integ.gcalClientId;
  gcalTokenClient = google.accounts.oauth2.initTokenClient({
    client_id: integ.gcalClientId,
    scope: GCAL_SCOPES,
    callback: (resp) => {
      const p = gcalPending;
      gcalPending = null;
      if (resp.error) {
        p?.reject(new Error(resp.error_description || resp.error));
        return;
      }
      if (!google.accounts.oauth2.hasGrantedAllScopes(resp, "https://www.googleapis.com/auth/calendar.events")) {
        p?.reject(new Error("No se dio permiso para administrar los eventos del calendario."));
        return;
      }
      integ.gcalToken = resp.access_token;
      integ.gcalTokenExp = Date.now() + (Number(resp.expires_in) || 3600) * 1000;
      saveIntegrations();
      p?.resolve(resp.access_token);
    },
    error_callback: (err) => {
      const p = gcalPending;
      gcalPending = null;
      p?.reject(new Error(err?.type === "popup_closed" ? "Se cerró la ventana de Google sin vincular."
        : err?.type === "popup_failed_to_open" ? "El navegador bloqueó la ventana de Google. Permite las ventanas emergentes."
        : (err?.message || "Google no respondió.")));
    },
  });
  return gcalTokenClient;
}

// Debe llamarse directamente desde un clic (abre la ventana de Google)
function gcalRequestToken(prompt) {
  return new Promise((resolve, reject) => {
    let client;
    try { client = gcalClient(); } catch (e) { reject(e); return; }
    gcalPending = { resolve, reject };
    client.requestAccessToken({ prompt, login_hint: integ.gcalEmail || undefined });
  });
}

// Token vigente o uno nuevo. La parte síncrona se ejecuta dentro del clic.
function gcalGetToken() {
  if (gcalTokenValid()) return Promise.resolve(integ.gcalToken);
  return gcalRequestToken(gcalLinked() ? "" : "consent");
}

async function gcalApi(method, path, body) {
  const res = await fetch(`https://www.googleapis.com/calendar/v3${path}`, {
    method,
    headers: { Authorization: `Bearer ${integ.gcalToken}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) {
    integ.gcalToken = "";
    saveIntegrations();
  }
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Google Calendar respondió ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// ---- Vincular / desvincular (Ajustes) ----
async function linkGoogleCalendar() {
  try {
    await gcalRequestToken("consent");
    const info = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${integ.gcalToken}` },
    }).then(r => r.json()).catch(() => ({}));
    integ.gcalEmail = info.email || "cuenta de Google";
    saveIntegrations();
    syncConfigUI();
    renderAll();
    showToast(`Google Calendar vinculado con ${integ.gcalEmail}.`);
  } catch (e) {
    showToast(e.message, 6000, "error");
  }
}

function unlinkGoogleCalendar() {
  const token = integ.gcalToken;
  if (token && window.google?.accounts?.oauth2) {
    try { google.accounts.oauth2.revoke(token, () => {}); } catch (e) {}
  }
  integ.gcalToken = "";
  integ.gcalTokenExp = 0;
  integ.gcalEmail = "";
  saveIntegrations();
  syncConfigUI();
  renderAll();
  showToast("Google Calendar desvinculado.");
}

function saveGcalClientId() {
  const id = document.getElementById("gcalClientId").value.trim();
  if (id && !/\.apps\.googleusercontent\.com$/.test(id)) {
    showToast("El ID de cliente termina en .apps.googleusercontent.com.", 5000);
    return;
  }
  if (id !== integ.gcalClientId && gcalLinked()) unlinkGoogleCalendar();
  integ.gcalClientId = id;
  saveIntegrations();
  syncConfigUI();
  showToast(id ? "ID de cliente guardado. Ya puedes vincular." : "ID de cliente eliminado.");
}

// ---- Eventos ----
function gcalLocal(fecha, hora, sumarMin = 0) {
  const [y, m, d] = fecha.split("-").map(Number);
  const [hh, mm] = (hora || "09:00").split(":").map(Number);
  const dt = new Date(y, m - 1, d, hh, mm + sumarMin);
  const p = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}T${p(dt.getHours())}:${p(dt.getMinutes())}:00`;
}

// Cómo se ve el evento según el resultado de la alerta (colorId: 10 verde, 11 rojo)
const GCAL_STATUS = {
  confirmada: { prefijo: "Confirmada · ", colorId: "10", nota: "Asistencia confirmada en Lexia." },
  escalada: { prefijo: "Sin confirmar · ", colorId: "11", nota: "No confirmó la alerta; se avisó al contacto de respaldo." },
  fallida: { prefijo: "Sin confirmar · ", colorId: "11", nota: "No confirmó la alerta." },
};

function gcalEventBody(h) {
  const st = GCAL_STATUS[h.alertStatus];
  return {
    summary: `${st ? st.prefijo : ""}Audiencia: ${h.cliente}${h.contraparte ? ` c/ ${h.contraparte}` : ""}`,
    location: h.juzgado,
    description: `Registrada en Lexia (${h.id}). Alerta de confirmación ${state.leadTimeHours} h antes.${st ? `
${st.nota}` : ""}`,
    start: { dateTime: gcalLocal(h.fecha, h.hora), timeZone: GCAL_TZ },
    end: { dateTime: gcalLocal(h.fecha, h.hora, 60), timeZone: GCAL_TZ },
    reminders: { useDefault: false, overrides: [{ method: "popup", minutes: state.leadTimeHours * 60 }] },
    ...(st ? { colorId: st.colorId } : {}),
    extendedProperties: { private: { lexiaId: h.id } },
  };
}

// Busca en Calendar el evento de una audiencia cuando Lexia no guardó su id
// (se agregó en otra sesión o se restablecieron los datos de la demo).
async function gcalFindEvent(h) {
  const base = "/calendars/primary/events?singleEvents=true&maxResults=10&showDeleted=false";
  const porId = await gcalApi("GET", `${base}&privateExtendedProperty=${encodeURIComponent(`lexiaId=${h.id}`)}`);
  if (porId.items?.length) return porId.items[0];
  const porTexto = await gcalApi("GET", `${base}&q=${encodeURIComponent(h.id)}`);
  return (porTexto.items || []).find(ev => (ev.description || "").includes(`(${h.id})`)) || null;
}

// Crea el evento o, si ya existe (aplazamiento), lo mueve.
// Llamar desde un clic: si el permiso venció, se renueva con la ventana de Google.
async function gcalSaveHearing(h, { buscar = true } = {}) {
  await gcalGetToken();
  const body = gcalEventBody(h);
  let ev = null;
  if (!h.gcalEventId && buscar) {
    const found = await gcalFindEvent(h).catch(() => null);
    if (found) h.gcalEventId = found.id;
  }
  if (h.gcalEventId) {
    try {
      ev = await gcalApi("PATCH", `/calendars/primary/events/${encodeURIComponent(h.gcalEventId)}`, body);
    } catch (e) {
      if (e.status !== 404 && e.status !== 410) throw e; // borrado en Calendar: se crea de nuevo
    }
  }
  h.gcalEventExistia = Boolean(ev);
  if (!ev) {
    ev = await gcalApi("POST", "/calendars/primary/events", body);
  }
  h.gcalEventId = ev.id;
  h.gcalLink = ev.htmlLink || "";
  h.calendarSynced = true;
  return ev;
}

// Punto de entrada para confirmar, aplazar o "Agregar a Google Calendar".
// Devuelve el texto para el aviso en pantalla.
async function syncHearingToCalendar(h, { postponed = false, nuevo = false } = {}) {
  if (!gcalLinked()) {
    if (openInGoogleCalendar(h)) {
      h.calendarSynced = true;
      return postponed
        ? "Se abrió Google Calendar con la nueva fecha; borra el evento anterior."
        : "Se abrió Google Calendar para guardarla.";
    }
    return "Toca \"Agregar a Google Calendar\" en la agenda.";
  }
  try {
    const teniaId = Boolean(h.gcalEventId);
    await gcalSaveHearing(h, { buscar: !nuevo });
    const existia = teniaId || h.gcalEventExistia;
    if (postponed) return existia ? "El evento se movió en Google Calendar." : "Se creó el evento en Google Calendar con la nueva fecha.";
    return existia ? "El evento se actualizó en Google Calendar." : "Se creó el evento en Google Calendar.";
  } catch (e) {
    h.calendarSynced = false;
    return `No se guardó en Google Calendar: ${e.message}`;
  }
}

// Marca en Calendar el resultado de la alerta (confirmada o sin confirmar).
// Puede ocurrir sin un clic (confirmación desde el celular), así que solo se
// usa un permiso vigente; si venció, el estado se guarda en la próxima sincronización.
async function gcalUpdateStatus(h) {
  if (!h || !gcalLinked() || !gcalTokenValid()) return false;
  try {
    await gcalSaveHearing(h);
    saveState();
    renderAll();
    return true;
  } catch (e) {
    console.warn("No se actualizó el estado en Google Calendar:", e.message);
    return false;
  }
}
