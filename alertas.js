// =========================================================================
// LEXIA — CANALES REALES Y GRATUITOS PARA LA DEMO
// · Alertas al celular con ntfy (https://ntfy.sh): reemplaza la llamada y el
//   SMS de Twilio. La notificación trae el botón "Confirmar" (tecla 1) y la
//   app escucha la confirmación en tiempo real. Sin cuenta y sin costo.
// · Google Calendar con enlace de plantilla: abre el evento ya lleno.
// =========================================================================

// Tiempos de la escalada en la demo (en producción: 5 min, luego SMS y 15 min)
const ESC_DEMO_SECONDS = { call2: 30, sms: 30, backup: 45 };

function ntfyBase() {
  return (integ.ntfyServer || "https://ntfy.sh").replace(/\/+$/, "");
}

function ntfyTopicUrl(topic) {
  return `${ntfyBase()}/${encodeURIComponent(topic)}`;
}

// Tema donde llegan las confirmaciones (lo escucha la app)
function ntfyAckTopic() { return `${integ.ntfyTopic}-ok`; }
// Tema del celular del contacto de respaldo
function ntfyBackupTopic() { return `${integ.ntfyTopic}-respaldo`; }

function ntfyReady() {
  return Boolean(integ.ntfyEnabled && integ.ntfyTopic);
}

// Publica una notificación. Se envía como texto (sin cabeceras especiales)
// para que el navegador no necesite una verificación CORS previa.
async function ntfyPublish(payload) {
  const res = await fetch(ntfyBase(), { method: "POST", body: JSON.stringify(payload) });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `ntfy respondió ${res.status}`);
  }
  return res.json().catch(() => ({}));
}

// Escucha las confirmaciones en tiempo real. Devuelve el EventSource.
function ntfyListen(onMessage) {
  const es = new EventSource(`${ntfyTopicUrl(ntfyAckTopic())}/sse`);
  es.onmessage = (e) => {
    try {
      const d = JSON.parse(e.data);
      if (d.event === "message" && d.message) onMessage(d.message);
    } catch (err) {}
  };
  return es;
}

function confirmBody(runId, canal) {
  return `CONFIRMAR ${runId} ${canal}`;
}

function parseConfirm(msg) {
  const m = String(msg).trim().match(/^CONFIRMAR (\S+) (\S+)/);
  return m ? { runId: m[1], canal: m[2] } : null;
}

// Enlace del "SMS": abre Lexia en el celular y confirma. Si la app corre en
// localhost (el celular no puede abrirla), se usa la publicación por GET de ntfy.
function confirmLink(runId, canal) {
  const local = /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(location.hostname) || location.protocol === "file:";
  if (local) {
    return `${ntfyTopicUrl(ntfyAckTopic())}/publish?message=${encodeURIComponent(confirmBody(runId, canal))}`;
  }
  const q = new URLSearchParams({ confirmar: runId, canal, t: ntfyAckTopic(), s: ntfyBase() });
  return `${location.origin}${location.pathname}?${q}`;
}

function confirmAction(runId, canal, label = "Confirmar") {
  return {
    action: "http",
    label,
    url: ntfyTopicUrl(ntfyAckTopic()),
    method: "POST",
    body: confirmBody(runId, canal),
    clear: true,
  };
}

function hearingLine(h) {
  const cuando = relativeDay(h.fecha) === "Hoy" ? "hoy" : `el ${formatDateLong(h.fecha).toLowerCase()}`;
  return `Audiencia ${cuando} a las ${formatTime12(h.hora)}`;
}

// Construye la notificación de cada paso de la escalada
function ntfyMessageFor(stage, h, runId) {
  const datos = `${h.juzgado}\nCliente: ${h.cliente}${h.contraparte ? ` c/ ${h.contraparte}` : ""}`;
  switch (stage) {
    case "call1":
    case "call2":
      return {
        topic: integ.ntfyTopic,
        title: stage === "call1" ? `Lexia · ${hearingLine(h)}` : `Lexia · Segundo aviso: ${hearingLine(h)}`,
        message: `${datos}\n\nToca "Confirmar" para confirmar tu asistencia.`,
        priority: 5,
        actions: [confirmAction(runId, stage === "call1" ? "llamada" : "llamada2", "Confirmar (tecla 1)")],
      };
    case "sms": {
      const link = confirmLink(runId, "sms");
      return {
        topic: integ.ntfyTopic,
        title: "Lexia · No confirmaste la alerta",
        message: `${hearingLine(h)}\n${datos}\n\nAbre el enlace para confirmar. Si no confirmas, avisaremos a tu contacto de respaldo.`,
        priority: 5,
        click: link,
        actions: [{ action: "view", label: "Abrir enlace", url: link, clear: true }, confirmAction(runId, "sms")],
      };
    }
    case "backup":
      return {
        topic: ntfyBackupTopic(),
        title: `Lexia · Aviso para ${state.backupContact ? state.backupContact.name : "el contacto de respaldo"}`,
        message: `La Lcda. Martínez no ha confirmado su audiencia: ${hearingLine(h).replace(/^Audiencia /, "")}, en ${h.juzgado.replace(/\.+$/, "")}.\nPor favor, localícela.`,
        priority: 5,
      };
  }
  return null;
}

// Aviso informativo al registrar o aplazar una audiencia (no pide confirmación)
function ntfyRegisteredMessage(h, postponed = false) {
  return {
    topic: integ.ntfyTopic,
    title: postponed ? "Lexia · Audiencia aplazada" : "Lexia · Audiencia registrada",
    message: `${postponed ? "Nueva fecha: " : ""}${hearingLine(h).replace(/^Audiencia /, postponed ? "" : "Audiencia ")}
${h.juzgado}
Cliente: ${h.cliente}${h.contraparte ? ` c/ ${h.contraparte}` : ""}

${alertMoment(h).ahora ? `Faltan menos de ${leadText()}: te llamaremos ahora` : `Te llamaremos ${leadAntes()}, ${alertMoment(h).texto},`} para que confirmes tu asistencia.`,
    priority: 3,
  };
}
// Aviso al confirmar la asistencia desde la agenda
function notifyHearingConfirmed(h) {
  if (!ntfyReady() || !h) return;
  ntfyPublish({
    topic: integ.ntfyTopic,
    title: "Lexia · Asistencia confirmada",
    message: `${hearingLine(h)}
${h.juzgado}
Cliente: ${h.cliente}${h.contraparte ? ` c/ ${h.contraparte}` : ""}

Ya no te llamaremos para esta audiencia.`,
    priority: 3,
  }).catch(e => console.warn("No se envió el aviso de confirmación a ntfy:", e.message));
}
function notifyHearingSaved(h, postponed = false) {
  if (!ntfyReady() || !h) return;
  ntfyPublish(ntfyRegisteredMessage(h, postponed))
    .catch(e => console.warn("No se envió el aviso de registro a ntfy:", e.message));
}

// Página que abre el enlace del aviso en el celular: confirma y muestra el resultado
async function handleRemoteConfirm(params) {
  document.getElementById("loginScreen").classList.add("hidden");
  const box = document.createElement("div");
  box.className = "min-h-dvh flex flex-col items-center justify-center px-6 text-center";
  box.innerHTML = `
    <svg class="h-10 w-auto text-wine-700" viewBox="0 0 124 44" role="img" aria-label="Lexia"><use href="#lexia-logo"/></svg>
    <p id="rcMsg" class="mt-6 text-lg font-semibold">Confirmando tu asistencia…</p>
    <p id="rcSub" class="mt-2 text-sm text-muted"></p>`;
  document.body.appendChild(box);

  const server = (params.get("s") || "https://ntfy.sh").replace(/\/+$/, "");
  const topic = params.get("t");
  const ok = /^https:\/\/[\w.-]+$/.test(server) && /^[\w-]{1,64}$/.test(topic || "");
  try {
    if (!ok) throw new Error("El enlace no es válido.");
    const res = await fetch(`${server}/${encodeURIComponent(topic)}`, {
      method: "POST",
      body: confirmBody(params.get("confirmar"), params.get("canal") || "sms"),
    });
    if (!res.ok) throw new Error(`ntfy respondió ${res.status}`);
    document.getElementById("rcMsg").textContent = "Audiencia confirmada";
    document.getElementById("rcSub").textContent = "Lexia ya registró tu confirmación. Puedes cerrar esta página.";
  } catch (e) {
    document.getElementById("rcMsg").textContent = "No se pudo confirmar";
    document.getElementById("rcSub").textContent = e.message;
  }
}

// ==================== GOOGLE CALENDAR (enlace de plantilla) ====================
function googleCalendarUrl(h) {
  const [y, m, d] = h.fecha.split("-").map(Number);
  const [hh, mm] = (h.hora || "09:00").split(":").map(Number);
  const start = new Date(y, m - 1, d, hh, mm);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const fmt = (dt) => `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, "0")}${String(dt.getDate()).padStart(2, "0")}T${String(dt.getHours()).padStart(2, "0")}${String(dt.getMinutes()).padStart(2, "0")}00`;
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `Audiencia: ${h.cliente}${h.contraparte ? ` c/ ${h.contraparte}` : ""}`,
    dates: `${fmt(start)}/${fmt(end)}`,
    ctz: "America/Santo_Domingo",
    location: h.juzgado,
    details: `Registrada en Lexia (${h.id}). Alerta de confirmación ${leadAntes()}.`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

// Abre Google Calendar con el evento listo. Devuelve false si el navegador bloqueó la ventana.
function openInGoogleCalendar(h) {
  const win = window.open(googleCalendarUrl(h), "_blank");
  if (!win) return false;
  try { win.opener = null; } catch (e) {}
  return true;
}
