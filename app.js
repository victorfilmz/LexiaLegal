// =========================================================================
// LEXIA LEGAL — DEMO INTERACTIVA MVP (MOBILE-FIRST)
// Cubre EP-01, EP-02, EP-03, EP-04 y EP-05 del SRS (Jira Proyecto KAN)
// =========================================================================

const STORAGE_KEY = "lexia_legal_demo_v1";

// Estado inicial realista para la presentación
const defaultState = {
  authenticated: false,
  failedLogins: 0,
  lockedUntil: null,
  calendarLinked: true,
  leadTimeHours: 2,
  backupContact: {
    name: "Lic. Roberto Díaz (Socio)",
    phone: "+1 809-555-0199"
  },
  hearings: [
    {
      id: "AUD-101",
      fecha: "2026-12-03",
      hora: "10:00",
      juzgado: "1ra Sala Civil y Comercial del DN",
      cliente: "Constructora Caribe S.R.L.",
      contraparte: "Banco Nacional del Este",
      origen: "voz",
      calendarSynced: true,
      alertStatus: "pendiente",
      alertDetail: "Programada 2h antes (08:00 AM)"
    },
    {
      id: "AUD-102",
      fecha: "2026-12-05",
      hora: "14:30",
      juzgado: "Tribunal de Tierras Jurisdicción Original",
      cliente: "Inversiones del Norte",
      contraparte: "Sucesión Familia Gómez",
      origen: "voz",
      calendarSynced: true,
      alertStatus: "pendiente",
      alertDetail: "Programada 2h antes (12:30 PM)"
    },
    {
      id: "AUD-099",
      fecha: "2026-11-28",
      hora: "09:00",
      juzgado: "3ra Cámara Penal del Distrito Nacional",
      cliente: "Carlos Manuel Herrera",
      contraparte: "Ministerio Público",
      origen: "voz",
      calendarSynced: true,
      alertStatus: "confirmada",
      alertDetail: "Confirmada por Tecla 1 (07:02 AM)"
    },
    {
      id: "AUD-098",
      fecha: "2026-11-24",
      hora: "11:00",
      juzgado: "Juzgado de Trabajo del Distrito Nacional",
      cliente: "María Fernanda López",
      contraparte: "Textiles Dominicanos S.A.",
      origen: "manual",
      calendarSynced: true,
      alertStatus: "escalada",
      alertDetail: "Escalada al respaldo (Lic. Roberto Díaz) tras 15 min sin SMS"
    },
    {
      id: "AUD-097",
      fecha: "2026-11-19",
      hora: "15:00",
      juzgado: "2da Sala Civil del Distrito Nacional",
      cliente: "Distribuidora Ozama",
      contraparte: "Logística Express",
      origen: "voz",
      calendarSynced: true,
      alertStatus: "confirmada",
      alertDetail: "Confirmada por enlace SMS (01:12 PM)"
    }
  ]
};

let state = loadState();
let historyFilter = "todas";
let editingHearingId = null; // Si es aplazamiento (HU-12)
let currentOrigin = "voz";
let isRecording = false;
let speechRecognition = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return JSON.parse(JSON.stringify(defaultState));
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

document.addEventListener("DOMContentLoaded", () => {
  if (state.authenticated) {
    showApp();
  }
  syncConfigUI();
});

// ==================== EP-05: LOGIN SEGURO (HU-01) ====================
function handleLogin(e) {
  e.preventDefault();
  const errBox = document.getElementById("loginError");
  errBox.classList.add("hidden");

  if (state.lockedUntil && Date.now() < state.lockedUntil) {
    const mins = Math.ceil((state.lockedUntil - Date.now()) / 60000);
    errBox.textContent = `Cuenta bloqueada por seguridad (RF-01.2). Intenta nuevamente en ${mins} minuto(s).`;
    errBox.classList.remove("hidden");
    return;
  }

  const email = document.getElementById("loginEmail").value.trim();
  const pass = document.getElementById("loginPassword").value;

  if (email === "dra.martinez@despacholegal.do" && pass === "Lexia2026*") {
    state.authenticated = true;
    state.failedLogins = 0;
    state.lockedUntil = null;
    saveState();
    showApp();
    showToast("Sesión iniciada de forma segura (HTTPS)");
  } else {
    state.failedLogins += 1;
    if (state.failedLogins >= 5) {
      state.lockedUntil = Date.now() + 15 * 60 * 1000;
      errBox.textContent = "5 intentos fallidos: cuenta bloqueada por 15 minutos (RF-01.2).";
    } else {
      errBox.textContent = `Credenciales incorrectas (${state.failedLogins}/5 intentos). Usa dra.martinez@despacholegal.do / Lexia2026*`;
    }
    saveState();
    errBox.classList.remove("hidden");
  }
}

function showApp() {
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  renderAll();
}

function logout() {
  state.authenticated = false;
  saveState();
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("loginScreen").classList.remove("hidden");
}

// ==================== NAVEGACIÓN MOBILE-FIRST ====================
function switchTab(tab) {
  ["agenda", "historial", "config"].forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle("hidden", t !== tab);
  });
  document.querySelectorAll(".nav-btn").forEach(btn => {
    const active = btn.getAttribute("data-tab") === tab;
    btn.className = `nav-btn flex flex-col items-center gap-0.5 ${active ? "text-lexia-gold font-bold" : "text-slate-400 font-semibold"}`;
  });
  if (tab === "historial") {
    renderMetrics();
    renderHistory();
  }
}

function renderAll() {
  renderUpcoming();
  renderHistory();
  renderMetrics();
  syncConfigUI();
}

// ==================== AGENDA: PRÓXIMAS AUDIENCIAS ====================
function renderUpcoming() {
  const list = document.getElementById("upcomingList");
  const upcoming = state.hearings
    .filter(h => h.alertStatus === "pendiente")
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));

  document.getElementById("kpiUpcoming").textContent = upcoming.length;
  document.getElementById("kpiLeadTime").textContent = `${state.leadTimeHours}h`;

  if (upcoming.length === 0) {
    list.innerHTML = `
      <div class="p-6 rounded-2xl bg-lexia-panel border border-white/5 text-center text-xs text-slate-400">
        No hay audiencias pendientes. Toca el micrófono para dictar una nueva.
      </div>`;
    return;
  }

  list.innerHTML = upcoming.map(h => `
    <div class="p-4 rounded-2xl bg-lexia-card border border-white/10 space-y-2.5 shadow-md">
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="text-[11px] font-extrabold text-lexia-gold">
            📅 ${formatDateES(h.fecha)} · ${formatTime12(h.hora)}
          </span>
          <h4 class="text-sm font-bold text-white mt-0.5">${h.juzgado}</h4>
        </div>
        <span class="text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${h.calendarSynced ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" : "bg-amber-500/15 text-amber-300 border border-amber-500/30"}">
          ${h.calendarSynced ? '✓ Calendar' : '↻ Pendiente'}
        </span>
      </div>

      <div class="p-2.5 rounded-xl bg-lexia-navy/80 border border-white/5 text-xs space-y-1">
        <p class="text-slate-300"><span class="text-slate-500">Cliente:</span> <b class="text-white">${h.cliente}</b> <span class="text-[10px]" title="Cifrado AES-256">🔒</span></p>
        <p class="text-slate-300"><span class="text-slate-500">Contraparte:</span> ${h.contraparte}</p>
      </div>

      <div class="flex items-center justify-between pt-1">
        <span class="text-[10px] text-slate-400">🔔 Alerta ${state.leadTimeHours}h antes · ${h.origen === "voz" ? "🎙️ Voz" : "✍️ Manual"}</span>
        <button onclick="openPostponeByVoice('${h.id}')" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-lexia-gold hover:text-lexia-navy text-[11px] font-bold text-slate-200 transition">
          🎙️ Aplazar
        </button>
      </div>
    </div>
  `).join("");
}

// ==================== EP-01: VOZ + GEMINI (HU-03, HU-04, HU-12, HU-13) ====================
function openVoiceModal(postponeId = null) {
  editingHearingId = postponeId;
  currentOrigin = "voz";
  document.getElementById("voiceModalTitle").textContent = postponeId
    ? "Aplazar Audiencia por Voz (HU-12)"
    : "Dictar Audiencia por Voz (HU-03)";
  document.getElementById("voiceStatusText").textContent = "Toca el micrófono para dictar o usa un ejemplo";
  document.getElementById("voiceTranscriptPreview").textContent = "";
  document.getElementById("voiceModal").classList.remove("hidden");
}

function closeVoiceModal() {
  stopSpeechIfActive();
  document.getElementById("voiceModal").classList.add("hidden");
}

function openPostponeByVoice(id) {
  openVoiceModal(id);
}

function toggleVoiceRecording() {
  if (isRecording) {
    stopSpeechIfActive();
    return;
  }

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    // Si el navegador no soporta Web Speech API, simulamos directamente
    simulateDictation("completo");
    return;
  }

  isRecording = true;
  document.getElementById("micRecordBtn").classList.add("pulse-mic", "from-rose-500", "to-red-600");
  document.getElementById("voiceStatusText").textContent = "Escuchando... habla ahora (o toca para detener)";

  speechRecognition = new SpeechRec();
  speechRecognition.lang = "es-DO";
  speechRecognition.interimResults = true;

  let finalText = "";
  speechRecognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) finalText += event.results[i][0].transcript;
      else interim += event.results[i][0].transcript;
    }
    document.getElementById("voiceTranscriptPreview").textContent = `"${finalText || interim}"`;
  };

  speechRecognition.onerror = () => {
    stopSpeechIfActive();
    simulateDictation("completo");
  };

  speechRecognition.onend = () => {
    stopSpeechIfActive();
    if (finalText.trim().length > 5) {
      processWithGeminiSimulation(finalText);
    }
  };

  speechRecognition.start();
}

function stopSpeechIfActive() {
  isRecording = false;
  const btn = document.getElementById("micRecordBtn");
  if (btn) btn.classList.remove("pulse-mic", "from-rose-500", "to-red-600");
  if (speechRecognition) {
    try { speechRecognition.stop(); } catch (e) {}
    speechRecognition = null;
  }
}

function simulateDictation(tipo) {
  const texto = tipo === "completo"
    ? "Audiencia el 10 de diciembre a las 10:00 a.m. en el Segundo Juzgado Civil, cliente Constructora Caribe contra Banco Nacional."
    : "Tengo audiencia el 12 de diciembre a las 3 en el Tribunal de Tierras, cliente María López.";

  document.getElementById("voiceTranscriptPreview").textContent = `"${texto}"`;
  processWithGeminiSimulation(texto, tipo);
}

function processWithGeminiSimulation(texto, tipoForzado = null) {
  document.getElementById("voiceStatusText").innerHTML = `<i class="fas fa-sparkles text-lexia-gold animate-spin mr-1"></i> Procesando con Gemini IA (< 10s)...`;

  setTimeout(() => {
    closeVoiceModal();

    if (editingHearingId) {
      const existing = state.hearings.find(h => h.id === editingHearingId);
      openReviewModal({
        fecha: "2026-12-15",
        hora: "11:00",
        juzgado: existing ? existing.juzgado : "1ra Sala Civil",
        cliente: existing ? existing.cliente : "",
        contraparte: existing ? existing.contraparte : ""
      }, "Aplazamiento detectado por voz (HU-12). Confirma para mover en Google Calendar y reprogramar la alerta.");
      return;
    }

    if (tipoForzado === "incompleto") {
      openReviewModal({
        fecha: "2026-12-12",
        hora: "", // Ambiguo: no dijo a.m. ni p.m. (RF-03.3)
        juzgado: "Tribunal de Tierras",
        cliente: "María López",
        contraparte: "" // Faltante
      }, "Gemini detectó datos incompletos o ambiguos (hora sin a.m./p.m. y contraparte faltante). Complétalos para activar Confirmar (RF-04.2).");
    } else {
      openReviewModal({
        fecha: "2026-12-10",
        hora: "10:00",
        juzgado: "Segundo Juzgado Civil del DN",
        cliente: "Constructora Caribe S.R.L.",
        contraparte: "Banco Nacional"
      });
    }
  }, 1100);
}

function openManualModal() {
  editingHearingId = null;
  currentOrigin = "manual";
  openReviewModal({ fecha: "", hora: "", juzgado: "", cliente: "", contraparte: "" }, null, "Registro Manual (HU-13)");
}

function openReviewModal(data, warningMsg = null, customTitle = null) {
  document.getElementById("reviewModalTitle").textContent = customTitle || (editingHearingId ? "Confirmar Aplazamiento (HU-12)" : "Revisar y Confirmar (HU-04)");
  document.getElementById("fFecha").value = data.fecha || "";
  document.getElementById("fHora").value = data.hora || "";
  document.getElementById("fJuzgado").value = data.juzgado || "";
  document.getElementById("fCliente").value = data.cliente || "";
  document.getElementById("fContraparte").value = data.contraparte || "";

  const alertBox = document.getElementById("reviewAlertBox");
  if (warningMsg) {
    alertBox.textContent = warningMsg;
    alertBox.classList.remove("hidden");
  } else {
    alertBox.classList.add("hidden");
  }

  document.getElementById("reviewModal").classList.remove("hidden");
  validateReviewForm();
}

function closeReviewModal() {
  document.getElementById("reviewModal").classList.add("hidden");
  editingHearingId = null;
}

function validateReviewForm() {
  const fields = ["fFecha", "fHora", "fJuzgado", "fCliente", "fContraparte"];
  let allFilled = true;

  fields.forEach(id => {
    const el = document.getElementById(id);
    const empty = !el.value.trim();
    if (empty) {
      allFilled = false;
      el.classList.add("border-amber-400", "bg-amber-500/10");
      el.classList.remove("border-white/10");
    } else {
      el.classList.remove("border-amber-400", "bg-amber-500/10");
      el.classList.add("border-white/10");
    }
  });

  // Validar fecha pasada (RF-04.3)
  const fechaVal = document.getElementById("fFecha").value;
  const pastBox = document.getElementById("reviewPastDateError");
  let isPast = false;
  if (fechaVal) {
    const todayStr = new Date().toISOString().split("T")[0];
    if (fechaVal < todayStr) {
      isPast = true;
      pastBox.textContent = "No se puede confirmar una audiencia con fecha pasada (RF-04.3).";
      pastBox.classList.remove("hidden");
    } else {
      pastBox.classList.add("hidden");
    }
  } else {
    pastBox.classList.add("hidden");
  }

  document.getElementById("btnConfirmHearing").disabled = !allFilled || isPast;
}

function confirmHearing(e) {
  e.preventDefault();
  const fecha = document.getElementById("fFecha").value;
  const hora = document.getElementById("fHora").value;
  const juzgado = document.getElementById("fJuzgado").value.trim();
  const cliente = document.getElementById("fCliente").value.trim();
  const contraparte = document.getElementById("fContraparte").value.trim();

  if (editingHearingId) {
    const h = state.hearings.find(x => x.id === editingHearingId);
    if (h) {
      h.fecha = fecha;
      h.hora = hora;
      h.juzgado = juzgado;
      h.cliente = cliente;
      h.contraparte = contraparte;
      h.calendarSynced = state.calendarLinked;
      h.alertDetail = `Reprogramada ${state.leadTimeHours}h antes (Aplazamiento por voz)`;
    }
    showToast("Audiencia aplazada, movida en Calendar y alerta reprogramada");
  } else {
    state.hearings.unshift({
      id: "AUD-" + Math.floor(200 + Math.random() * 800),
      fecha,
      hora,
      juzgado,
      cliente,
      contraparte,
      origen: currentOrigin,
      calendarSynced: state.calendarLinked,
      alertStatus: "pendiente",
      alertDetail: `Programada ${state.leadTimeHours}h antes`
    });
    showToast(state.calendarLinked
      ? "Audiencia guardada, sincronizada con Google Calendar y alerta programada"
      : "Audiencia guardada (pendiente de sincronizar con Calendar)");
  }

  saveState();
  closeReviewModal();
  renderAll();
}

// ==================== EP-03: SIMULADOR DE ALERTA ESCALONADA ====================
function openEscalationSimulator() {
  const modal = document.getElementById("escalationModal");
  const next = state.hearings.find(h => h.alertStatus === "pendiente") || state.hearings[0];

  document.getElementById("escBadge").className = "inline-block px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold uppercase tracking-wider";
  document.getElementById("escBadge").textContent = "Paso 1/3 · Llamada Twilio Voice (HU-09)";
  document.getElementById("escTitle").textContent = "Llamada Entrante de Lexia";
  document.getElementById("escSubtitle").textContent = `+1 (809) 555-LEXIA · Alerta ${state.leadTimeHours}h antes`;
  document.getElementById("escCircle").className = "w-20 h-20 mx-auto rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-400 text-3xl ring-call";
  document.getElementById("escCircle").textContent = "📞";
  document.getElementById("escScriptLabel").textContent = "Locución automática (RF-09.2):";
  document.getElementById("escScript").textContent = `"Hola Dra. Martínez. Tiene audiencia hoy a las ${formatTime12(next.hora)} en ${next.juzgado}, cliente ${next.cliente}. Presione la tecla 1 para confirmar."`;

  document.getElementById("escActions").innerHTML = `
    <button onclick="escConfirmByKey1()" class="w-full py-3 rounded-2xl bg-emerald-500 text-lexia-navy font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg">
      <span>#️⃣</span> Presionar Tecla 1 (Confirmar)
    </button>
    <button onclick="escStepToSMS()" class="w-full py-2.5 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold text-xs">
      Simular: No contestó / Colgó → Escalar a SMS (HU-10)
    </button>
    <button onclick="closeEscalationSimulator()" class="text-xs text-slate-400 hover:text-white pt-1">Cerrar simulador</button>
  `;

  modal.classList.remove("hidden");
}

function escConfirmByKey1() {
  const next = state.hearings.find(h => h.alertStatus === "pendiente");
  if (next) {
    next.alertStatus = "confirmada";
    next.alertDetail = "Confirmada por Tecla 1 en llamada Twilio (RF-09.3)";
    saveState();
    renderAll();
  }
  closeEscalationSimulator();
  showToast("Alerta confirmada por Tecla 1. Escalamiento detenido.");
}

function escStepToSMS() {
  document.getElementById("escBadge").className = "inline-block px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold uppercase tracking-wider";
  document.getElementById("escBadge").textContent = "Paso 2/3 · Escalamiento a SMS (HU-10)";
  document.getElementById("escTitle").textContent = "SMS de Confirmación Enviado";
  document.getElementById("escSubtitle").textContent = "Tras 2do intento de llamada sin respuesta (RF-10.2)";
  document.getElementById("escCircle").className = "w-20 h-20 mx-auto rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 text-3xl";
  document.getElementById("escCircle").textContent = "💬";
  document.getElementById("escScriptLabel").textContent = "Mensaje SMS Twilio (RF-10.2):";
  document.getElementById("escScript").textContent = `[Twilio SMS] LEXIA ALERTA: Audiencia próxima. Confirme su asistencia aquí: https://lexia.do/c/8492 — Si no confirma en 15 min se avisará a su contacto de respaldo.`;

  document.getElementById("escActions").innerHTML = `
    <button onclick="escConfirmBySMS()" class="w-full py-3 rounded-2xl bg-emerald-500 text-lexia-navy font-extrabold text-sm shadow-lg">
      🔗 Confirmar desde Enlace SMS (RF-10.3)
    </button>
    <button onclick="escStepToBackup()" class="w-full py-2.5 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold text-xs">
      Simular: Pasaron 15 min sin confirmar → Avisar Respaldo (HU-11)
    </button>
    <button onclick="closeEscalationSimulator()" class="text-xs text-slate-400 hover:text-white pt-1">Cerrar simulador</button>
  `;
}

function escConfirmBySMS() {
  const next = state.hearings.find(h => h.alertStatus === "pendiente");
  if (next) {
    next.alertStatus = "confirmada";
    next.alertDetail = "Confirmada desde enlace SMS (RF-10.3)";
    saveState();
    renderAll();
  }
  closeEscalationSimulator();
  showToast("Confirmada por SMS. No se avisó al contacto de respaldo.");
}

function escStepToBackup() {
  const backupName = state.backupContact ? state.backupContact.name : "Contacto de Respaldo";
  const backupPhone = state.backupContact ? state.backupContact.phone : "+1 809-555-0199";

  document.getElementById("escBadge").className = "inline-block px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold uppercase tracking-wider";
  document.getElementById("escBadge").textContent = "Paso 3/3 · Aviso al Contacto de Respaldo (HU-11)";
  document.getElementById("escTitle").textContent = "Alerta Escalada al Respaldo";
  document.getElementById("escSubtitle").innerHTML = `Llamando y enviando SMS a ${backupName} <span class="whitespace-nowrap">(${backupPhone})</span>`;
  document.getElementById("escCircle").className = "w-20 h-20 mx-auto rounded-full bg-rose-500/20 border-2 border-rose-400 flex items-center justify-center text-rose-300 text-3xl";
  document.getElementById("escCircle").textContent = "🚨";
  document.getElementById("escScriptLabel").textContent = "Aviso urgente al respaldo (RF-11.1):";
  document.getElementById("escScript").textContent = `"URGENTE LEXIA: La Dra. Martínez no ha confirmado su audiencia próxima. Por favor localícela de inmediato."`;

  const next = state.hearings.find(h => h.alertStatus === "pendiente");
  if (next) {
    next.alertStatus = "escalada";
    next.alertDetail = `Escalada a ${backupName} (RF-11.2)`;
    saveState();
    renderAll();
  }

  document.getElementById("escActions").innerHTML = `
    <button onclick="closeEscalationSimulator(); switchTab('historial');" class="w-full py-3 rounded-2xl bg-lexia-gold text-lexia-navy font-extrabold text-sm">
      Ver Alerta Escalada en el Historial
    </button>
    <button onclick="closeEscalationSimulator()" class="text-xs text-slate-400 hover:text-white pt-1">Cerrar simulador</button>
  `;
}

function closeEscalationSimulator() {
  document.getElementById("escalationModal").classList.add("hidden");
}

// ==================== EP-04: HISTORIAL Y MÉTRICAS ====================
function setHistoryFilter(f) {
  historyFilter = f;
  document.querySelectorAll(".hfilter-btn").forEach(btn => {
    const active = btn.getAttribute("data-hfilter") === f;
    btn.className = `hfilter-btn px-3 py-1.5 rounded-lg text-[11px] ${active ? "font-bold bg-lexia-gold text-lexia-navy" : "font-semibold bg-lexia-panel text-slate-300"}`;
  });
  renderHistory();
}

function renderHistory() {
  const list = document.getElementById("historyList");
  const items = state.hearings.filter(h => {
    if (historyFilter === "todas") return true;
    return h.alertStatus === historyFilter;
  });

  if (items.length === 0) {
    list.innerHTML = `<div class="p-4 rounded-xl bg-lexia-panel text-center text-xs text-slate-400">No hay registros con este filtro.</div>`;
    return;
  }

  const badgeMap = {
    confirmada: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    escalada: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    fallida: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    pendiente: "bg-blue-500/15 text-blue-300 border-blue-500/30"
  };

  list.innerHTML = items.map(h => `
    <div class="p-3.5 rounded-2xl bg-lexia-panel border border-white/10 space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[11px] font-bold text-slate-300">${formatDateES(h.fecha)} · ${formatTime12(h.hora)}</span>
        <span class="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full border ${badgeMap[h.alertStatus] || ""}">${h.alertStatus}</span>
      </div>
      <p class="text-xs font-bold text-white">${h.juzgado}</p>
      <p class="text-[11px] text-slate-400">Cliente: ${h.cliente}</p>
      <p class="text-[10px] text-lexia-goldLight pt-0.5"><i class="fas fa-circle-info mr-1"></i>${h.alertDetail}</p>
    </div>
  `).join("");
}

function renderMetrics() {
  const month = document.getElementById("metricsMonth")?.value || "2026-12";
  const presets = {
    "2026-12": { inas: 0, conf: "96%", voz: "86%", costo: "$0.38" },
    "2026-11": { inas: 0, conf: "95%", voz: "82%", costo: "$0.41" },
    "2026-10": { inas: 0, conf: "97%", voz: "84%", costo: "$0.39" }
  };
  const m = presets[month] || presets["2026-12"];
  document.getElementById("mInasistencias").textContent = m.inas;
  document.getElementById("mConfirmadas").textContent = m.conf;
  document.getElementById("mPorVoz").textContent = m.voz;
  document.getElementById("mCosto").textContent = m.costo;
}

// ==================== CONFIGURACIÓN (EP-02, EP-03) ====================
function syncConfigUI() {
  const calLabel = document.getElementById("calAccountLabel");
  const btnCal = document.getElementById("btnToggleCal");
  const calPill = document.getElementById("calStatusPill");

  if (state.calendarLinked) {
    calLabel.textContent = "Vinculada: dra.martinez@gmail.com";
    calLabel.className = "text-[11px] text-emerald-400";
    btnCal.textContent = "Desvincular";
    btnCal.className = "px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 text-xs font-bold";
    calPill.textContent = "📅 Calendar Sync";
  } else {
    calLabel.textContent = "No vinculada (eventos no se crean)";
    calLabel.className = "text-[11px] text-amber-400";
    btnCal.textContent = "Vincular";
    btnCal.className = "px-3 py-1.5 rounded-lg bg-emerald-500 text-lexia-navy text-xs font-bold shrink-0";
    calPill.textContent = "📅 Sin vincular";
  }

  document.getElementById("leadTimeSelect").value = String(state.leadTimeHours);
  document.getElementById("noBackupBanner").classList.toggle("hidden", Boolean(state.backupContact && state.backupContact.phone));
}

function toggleCalendar() {
  state.calendarLinked = !state.calendarLinked;
  saveState();
  syncConfigUI();
  showToast(state.calendarLinked ? "Google Calendar vinculado (token cifrado)" : "Google Calendar desvinculado (token eliminado)");
}

function updateLeadTime() {
  state.leadTimeHours = parseInt(document.getElementById("leadTimeSelect").value, 10);
  state.hearings.forEach(h => {
    if (h.alertStatus === "pendiente") h.alertDetail = `Reprogramada ${state.leadTimeHours}h antes`;
  });
  saveState();
  renderAll();
  showToast(`Alertas futuras reprogramadas a ${state.leadTimeHours}h antes (RF-07.2)`);
}

function saveBackupContact() {
  const name = document.getElementById("backupName").value.trim();
  const phone = document.getElementById("backupPhone").value.trim();
  if (!name || phone.replace(/\D/g, "").length < 10) {
    showToast("Ingresa nombre y teléfono válido de 10 dígitos (RF-08.1)");
    return;
  }
  state.backupContact = { name, phone };
  saveState();
  syncConfigUI();
  showToast("Contacto de respaldo guardado");
}

function clearBackupContact() {
  state.backupContact = null;
  document.getElementById("backupName").value = "";
  document.getElementById("backupPhone").value = "";
  saveState();
  syncConfigUI();
  showToast("Contacto de respaldo eliminado (aviso activo en pantalla)");
}

// ==================== UTILIDADES ====================
function formatDateES(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  return `${parseInt(d, 10)} ${meses[parseInt(m, 10) - 1]} ${y}`;
}

function formatTime12(hhmm) {
  if (!hhmm) return "";
  let [h, m] = hhmm.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
}

function showToast(msg) {
  const t = document.getElementById("toast");
  document.getElementById("toastText").textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add("hidden"), 2800);
}
