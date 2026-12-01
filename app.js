// =========================================================================
// LEXIA — DEMO INTERACTIVA MVP (WEB RESPONSIVE: ESCRITORIO + MÓVIL)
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
      alertDetail: "Programada 2h antes (8:00 a.m.)"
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
      alertDetail: "Programada 2h antes (12:30 p.m.)"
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
      alertDetail: "Confirmada con la tecla 1 (7:02 a.m.)"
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
      alertDetail: "Escalada al respaldo (Lic. Roberto Díaz) tras 15 min sin confirmar el SMS"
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
      alertDetail: "Confirmada desde el enlace del SMS (1:12 p.m.)"
    }
  ]
};

let state = loadState();
let historyFilter = "todas";
let editingHearingId = null; // Si es aplazamiento (HU-12)
let currentOrigin = "voz";
let isRecording = false;
let speechRecognition = null;
let recTimer = null;
let escTargetId = null;
let escAnswered = false;

// ==================== ICONOS SVG ====================
const svg = (body, cls = "w-4 h-4", sw = 2) =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  mic: (c) => svg('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>', c, 2.2),
  bell: (c) => svg('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>', c),
  lock: (c) => svg('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', c),
  check: (c) => svg('<polyline points="20 6 9 17 4 12"/>', c, 3),
  cal: (c) => svg('<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>', c),
  clock: (c) => svg('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>', c),
  phone: (c) => svg('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>', c),
  phoneOff: (c) => svg('<path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7a2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/>', c),
  user: (c) => svg('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', c),
  arrow: (c) => svg('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>', c),
};

// ==================== ESTADO ====================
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
  const today = new Date().toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long" });
  document.querySelectorAll(".todayLabel").forEach(el => (el.textContent = capitalize(today)));
  buildWave();
  setMicButton(false);
  setHistoryFilter(historyFilter);
  switchTab("agenda");
  if (state.authenticated) showApp();
  syncConfigUI();
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    closeVoiceModal();
    closeReviewModal();
    closeEscalationSimulator();
  });
});

// ==================== EP-05: LOGIN SEGURO (HU-01) ====================
function handleLogin(e) {
  e.preventDefault();
  const errBox = document.getElementById("loginError");
  errBox.classList.add("hidden");

  if (state.lockedUntil && Date.now() < state.lockedUntil) {
    const mins = Math.ceil((state.lockedUntil - Date.now()) / 60000);
    errBox.textContent = `Cuenta bloqueada por seguridad (RF-01.2). Intenta de nuevo en ${mins} minuto(s).`;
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
    showToast("Sesión iniciada de forma segura");
  } else {
    state.failedLogins += 1;
    if (state.failedLogins >= 5) {
      state.lockedUntil = Date.now() + 15 * 60 * 1000;
      errBox.textContent = "5 intentos fallidos: cuenta bloqueada por 15 minutos (RF-01.2).";
    } else {
      errBox.textContent = `Credenciales incorrectas (${state.failedLogins}/5 intentos).`;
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

// ==================== NAVEGACIÓN ====================
const TAB_TITLES = { agenda: "Agenda", historial: "Historial", config: "Ajustes" };

function switchTab(tab) {
  Object.keys(TAB_TITLES).forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle("hidden", t !== tab);
  });
  document.querySelectorAll("[data-tab]").forEach(btn => {
    if (btn.getAttribute("data-tab") === tab) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
  document.getElementById("pageTitle").textContent = TAB_TITLES[tab];
  if (tab === "historial") {
    renderMetrics();
    renderHistory();
  }
  window.scrollTo({ top: 0 });
}

function renderAll() {
  renderUpcoming();
  renderHistory();
  renderMetrics();
  renderLadder("ladderAgenda", { dark: false });
  syncConfigUI();
}

function upcomingHearings() {
  return state.hearings
    .filter(h => h.alertStatus === "pendiente")
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
}

// ==================== AGENDA ====================
function renderUpcoming() {
  const list = document.getElementById("upcomingList");
  const next = document.getElementById("nextHearingCard");
  const upcoming = upcomingHearings();

  document.getElementById("kpiUpcoming").textContent = upcoming.length;
  document.getElementById("kpiLeadTime").textContent = `${state.leadTimeHours}h`;

  if (upcoming.length === 0) {
    next.innerHTML = `
      <div class="p-6 rounded-2xl bg-surface text-center">
        <p class="font-serif font-bold text-xl text-ink">Sin audiencias pendientes</p>
        <p class="text-sm text-muted mt-1">Dicta una nueva audiencia y Lexia programará su alerta.</p>
      </div>`;
    list.innerHTML = `<div class="p-6 rounded-2xl border border-dashed border-line text-center text-sm text-muted">No hay audiencias pendientes.</div>`;
    return;
  }

  const n = upcoming[0];
  next.innerHTML = `
    <div class="p-5 lg:p-7 rounded-2xl bg-surface">
      <div class="flex items-start justify-between gap-3">
        <p class="text-[11px] font-semibold uppercase tracking-[.12em] text-muted">Próxima audiencia</p>
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-wine-700 text-xs font-semibold shadow-card whitespace-nowrap">
          ${ICON.bell("w-3.5 h-3.5")} Alerta ${alertTime(n.hora)}
        </span>
      </div>
      <p class="font-serif font-bold text-2xl sm:text-3xl lg:text-4xl text-ink mt-2">${formatDateShort(n.fecha)} · ${formatTime12(n.hora)}</p>
      <p class="text-sm text-ink mt-1.5">${esc(n.juzgado)}</p>
      <div class="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-line">
        <p class="text-sm text-muted">
          <span class="text-ink font-medium">${esc(n.cliente)}</span>
          <span class="mx-1">vs.</span>${esc(n.contraparte)}
        </p>
        <button onclick="openPostponeByVoice('${n.id}')" class="text-sm font-semibold text-wine-700 hover:text-wine-500 inline-flex items-center gap-1.5">
          ${ICON.mic("w-4 h-4")} Aplazar por voz
        </button>
      </div>
    </div>`;

  list.innerHTML = upcoming.map(h => {
    const d = parseISODate(h.fecha);
    return `
    <article class="p-4 rounded-2xl bg-white border border-line shadow-card flex gap-4">
      <div class="w-14 shrink-0 rounded-xl bg-wine-50 text-center py-2">
        <p class="text-[10px] font-semibold uppercase tracking-wide text-wine-600">${WEEKDAYS[d.getDay()]}</p>
        <p class="font-serif font-bold text-2xl text-wine-700 leading-tight">${d.getDate()}</p>
        <p class="text-[10px] text-muted">${MONTHS[d.getMonth()]}</p>
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <div class="min-w-0">
            <p class="text-xs font-semibold text-wine-700">${formatTime12(h.hora)}</p>
            <h4 class="font-semibold text-ink text-[15px] leading-snug">${esc(h.juzgado)}</h4>
          </div>
          <button onclick="openPostponeByVoice('${h.id}')" class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line hover:border-wine-200 hover:bg-wine-50 text-xs font-semibold text-ink transition">
            ${ICON.mic("w-3.5 h-3.5")} Aplazar
          </button>
        </div>
        <p class="text-sm text-muted mt-1 truncate">
          <span class="inline-flex items-center gap-1 text-ink">${ICON.lock("w-3 h-3 text-muted")} ${esc(h.cliente)}</span>
          <span class="mx-1">vs.</span>${esc(h.contraparte)}
        </p>
        <div class="flex flex-wrap items-center gap-2 mt-3">
          ${h.calendarSynced
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-moss-100 text-moss-600 text-[11px] font-semibold">${ICON.check("w-3 h-3")} En Calendar</span>`
            : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ochre-100 text-ochre-600 text-[11px] font-semibold">Sin sincronizar</span>`}
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface text-muted text-[11px] font-medium">${ICON.bell("w-3 h-3")} ${alertTime(h.hora)}</span>
          <span class="px-2 py-0.5 rounded-full bg-surface text-muted text-[11px] font-medium">${h.origen === "voz" ? "Por voz" : "Manual"}</span>
          <button onclick="openPostponeByVoice('${h.id}')" class="sm:hidden ml-auto inline-flex items-center gap-1 text-xs font-semibold text-wine-700">
            ${ICON.mic("w-3.5 h-3.5")} Aplazar
          </button>
        </div>
      </div>
    </article>`;
  }).join("");
}

// ==================== ESCALERA DE ALERTA (reutilizable) ====================
const LADDER = [
  { when: () => `${state.leadTimeHours} h antes`, title: "Llamada", hu: "HU-09", desc: "Le lee hora, juzgado y cliente. Confirma con la tecla 1.", tone: "wine" },
  { when: () => "+5 min", title: "Segundo intento", hu: "HU-10", desc: "Si no contestó o colgó sin confirmar, la vuelve a llamar.", tone: "wine" },
  { when: () => "Luego", title: "SMS con enlace", hu: "HU-10", desc: "Recibe los datos de la audiencia y un enlace para confirmar.", tone: "wine" },
  { when: () => "+15 min", title: "Contacto de respaldo", hu: "HU-11", desc: "Llamada y SMS a la persona de confianza que ella eligió.", tone: "ochre" },
  { when: () => "Siempre", title: "Historial", hu: "HU-14", desc: "Queda el resultado: confirmada, escalada o fallida.", tone: "moss" },
];
const TONE_DOT = { wine: "bg-wine-600", ochre: "bg-ochre-500", moss: "bg-moss-600" };
const TONE_TEXT_LIGHT = { wine: "text-wine-700", ochre: "text-ochre-600", moss: "text-moss-600" };

function renderLadder(containerId, { dark = false, active = -1, done = [] } = {}) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = LADDER.map((s, i) => {
    const isLast = i === LADDER.length - 1;
    const isActive = i === active;
    const isDone = done.includes(i);
    const dim = dark && active >= 0 && !isActive && !isDone;
    const whenCls = dark ? (isActive ? "text-ochre-400" : "text-white/70") : TONE_TEXT_LIGHT[s.tone];
    const titleCls = dark ? "text-white" : "text-ink";
    const descCls = dark ? "text-white/60" : "text-muted";
    const huCls = dark ? "text-white/40" : "text-muted";
    const lineCls = dark ? "bg-white/15" : "bg-line";
    const dot = isDone
      ? `<span class="relative z-10 w-5 h-5 rounded-full bg-moss-500 text-white flex items-center justify-center">${ICON.check("w-3 h-3")}</span>`
      : `<span class="relative z-10 w-5 h-5 rounded-full ${TONE_DOT[s.tone]} ${isActive ? "ring-4 ring-ochre-400/40" : ""}"></span>`;
    return `
      <li class="grid grid-cols-[64px_20px_1fr] gap-x-3 ${dim ? "opacity-40" : ""} transition-opacity">
        <div class="text-right pt-0.5">
          <p class="text-xs font-semibold ${whenCls} leading-tight">${s.when()}</p>
          <p class="text-[10px] ${huCls}">${s.hu}</p>
        </div>
        <div class="relative flex justify-center">
          ${dot}
          ${isLast ? "" : `<span class="absolute top-5 bottom-0 w-px ${lineCls}"></span>`}
        </div>
        <div class="${isLast ? "" : "pb-5"}">
          <p class="font-serif font-bold ${dark ? "text-lg" : "text-[15px]"} ${titleCls} leading-tight">${s.title}</p>
          <p class="text-xs ${descCls} mt-0.5 leading-relaxed">${s.desc}</p>
        </div>
      </li>`;
  }).join("");
}

// ==================== EP-01: VOZ + GEMINI (HU-03, HU-04, HU-12, HU-13) ====================
function buildWave() {
  const heights = [10, 18, 26, 14, 34, 22, 44, 30, 52, 36, 24, 46, 58, 40, 28, 50, 34, 20, 42, 30, 16, 36, 24, 12, 28, 18, 10];
  document.getElementById("voiceWave").innerHTML = heights
    .map((h, i) => `<span class="bar" style="height:${h}px;animation-delay:${(i % 7) * -0.13}s"></span>`)
    .join("");
}

function setMicButton(live) {
  const btn = document.getElementById("micRecordBtn");
  btn.innerHTML = live
    ? `<span class="w-7 h-7 rounded-md bg-white"></span>`
    : ICON.mic("w-8 h-8");
  btn.setAttribute("aria-label", live ? "Detener grabación" : "Iniciar grabación");
  btn.classList.toggle("is-live", live);
  document.getElementById("voiceWave").classList.toggle("is-live", live);
  document.getElementById("micHint").textContent = live ? "Toca para terminar" : "Toca para empezar";
}

function openVoiceModal(postponeId = null) {
  editingHearingId = postponeId;
  currentOrigin = "voz";
  document.getElementById("voiceModalTitle").textContent = postponeId ? "Aplazar por voz" : "Dictar audiencia";
  document.getElementById("voiceStatusText").textContent = "Listo para escuchar";
  document.getElementById("voiceTranscriptPreview").textContent = postponeId
    ? "Di la nueva fecha y hora de la audiencia."
    : "Di la fecha, hora, juzgado, cliente y contraparte.";
  setMicButton(false);
  document.getElementById("voiceModal").classList.remove("hidden");
}

function closeVoiceModal() {
  stopSpeechIfActive();
  document.getElementById("voiceModal").classList.add("hidden");
}

function openPostponeByVoice(id) {
  openVoiceModal(id);
}

function startRecTimer() {
  const start = Date.now();
  const status = document.getElementById("voiceStatusText");
  const tick = () => {
    const s = Math.floor((Date.now() - start) / 1000);
    status.textContent = `Grabando · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  tick();
  recTimer = setInterval(tick, 250);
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
  setMicButton(true);
  startRecTimer();
  document.getElementById("voiceTranscriptPreview").textContent = "";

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
    document.getElementById("voiceTranscriptPreview").textContent = `“${finalText || interim}”`;
  };

  speechRecognition.onerror = () => {
    stopSpeechIfActive();
    simulateDictation("completo");
  };

  speechRecognition.onend = () => {
    stopSpeechIfActive();
    if (finalText.trim().length > 5) processWithGeminiSimulation(finalText);
  };

  speechRecognition.start();
}

function stopSpeechIfActive() {
  isRecording = false;
  clearInterval(recTimer);
  recTimer = null;
  if (document.getElementById("micRecordBtn")) setMicButton(false);
  if (speechRecognition) {
    const rec = speechRecognition;
    speechRecognition = null;
    try { rec.stop(); } catch (e) {}
  }
}

function simulateDictation(tipo) {
  const texto = tipo === "completo"
    ? "Audiencia el 10 de diciembre a las 10:00 a.m. en el Segundo Juzgado Civil, cliente Constructora Caribe contra Banco Nacional."
    : "Tengo audiencia el 12 de diciembre a las 3 en el Tribunal de Tierras, cliente María López.";

  document.getElementById("voiceTranscriptPreview").textContent = `“${texto}”`;
  processWithGeminiSimulation(texto, tipo);
}

function processWithGeminiSimulation(texto, tipoForzado = null) {
  document.getElementById("voiceStatusText").textContent = "Procesando con Gemini…";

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
      }, "Aplazamiento detectado por voz (HU-12). Al confirmar se mueve en Google Calendar y se reprograma la alerta.");
      return;
    }

    if (tipoForzado === "incompleto") {
      openReviewModal({
        fecha: "2026-12-12",
        hora: "", // Ambiguo: no dijo a.m. ni p.m. (RF-03.3)
        juzgado: "Tribunal de Tierras",
        cliente: "María López",
        contraparte: "" // Faltante
      }, "Faltan datos: la hora no indica a.m. o p.m. y no se mencionó la contraparte. Complétalos para confirmar (RF-04.2).");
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
  openReviewModal({ fecha: "", hora: "", juzgado: "", cliente: "", contraparte: "" }, null, "Nueva audiencia");
}

function openReviewModal(data, warningMsg = null, customTitle = null) {
  document.getElementById("reviewModalTitle").textContent = customTitle || (editingHearingId ? "Confirmar aplazamiento" : "Revisar audiencia");
  document.getElementById("fFecha").value = data.fecha || "";
  document.getElementById("fHora").value = data.hora || "";
  document.getElementById("fJuzgado").value = data.juzgado || "";
  document.getElementById("fCliente").value = data.cliente || "";
  document.getElementById("fContraparte").value = data.contraparte || "";
  document.getElementById("btnConfirmHearing").textContent = editingHearingId ? "Confirmar aplazamiento" : "Confirmar";

  const alertBox = document.getElementById("reviewAlertBox");
  alertBox.textContent = warningMsg || "";
  alertBox.classList.toggle("hidden", !warningMsg);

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
    if (empty) allFilled = false;
    el.classList.toggle("is-missing", empty);
    el.setAttribute("aria-invalid", empty ? "true" : "false");
  });

  // Validar fecha pasada (RF-04.3)
  const fechaVal = document.getElementById("fFecha").value;
  const pastBox = document.getElementById("reviewPastDateError");
  const isPast = Boolean(fechaVal) && fechaVal < todayISO();
  pastBox.textContent = isPast ? "No se puede confirmar una audiencia con fecha pasada (RF-04.3)." : "";
  pastBox.classList.toggle("hidden", !isPast);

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
      Object.assign(h, { fecha, hora, juzgado, cliente, contraparte });
      h.calendarSynced = state.calendarLinked;
      h.alertDetail = `Reprogramada ${state.leadTimeHours}h antes (aplazamiento por voz)`;
    }
    showToast("Audiencia aplazada, movida en Calendar y alerta reprogramada");
  } else {
    state.hearings.unshift({
      id: "AUD-" + Math.floor(200 + Math.random() * 800),
      fecha, hora, juzgado, cliente, contraparte,
      origen: currentOrigin,
      calendarSynced: state.calendarLinked,
      alertStatus: "pendiente",
      alertDetail: `Programada ${state.leadTimeHours}h antes`
    });
    showToast(state.calendarLinked
      ? "Audiencia guardada en Google Calendar y alerta programada"
      : "Audiencia guardada (pendiente de sincronizar con Calendar)");
  }

  saveState();
  closeReviewModal();
  renderAll();
}

// ==================== EP-03: SIMULADOR DE ALERTA ESCALONADA ====================
function escTarget() {
  return state.hearings.find(h => h.id === escTargetId) || upcomingHearings()[0] || state.hearings[0];
}

function openEscalationSimulator() {
  const next = upcomingHearings()[0] || state.hearings[0];
  escTargetId = next ? next.id : null;
  escAnswered = false;
  escRenderCall();
  document.getElementById("escalationModal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeEscalationSimulator() {
  document.getElementById("escalationModal").classList.add("hidden");
  document.body.style.overflow = "";
}

function escStepLabel(n, text) {
  return `<p class="text-[11px] font-semibold uppercase tracking-wider text-ochre-400 text-center lg:hidden">Paso ${n} de 4 · ${text}</p>`;
}

function escHearingBox(h) {
  return `
    <div class="rounded-2xl bg-white/[.06] border border-white/10 p-4 text-sm space-y-1">
      <p class="font-semibold">Hoy a las ${formatTime12(h.hora)}</p>
      <p class="text-white/75">${esc(h.juzgado)}</p>
      <p class="text-white/75">Cliente: ${esc(h.cliente)}</p>
    </div>`;
}

function escRenderCall() {
  const h = escTarget();
  renderLadder("ladderEsc", { dark: true, active: 0 });
  const keys = [1, 2, 3, 4, 5, 6].map(k => k === 1
    ? `<button onclick="escConfirmByKey1()" ${escAnswered ? "" : "disabled"} aria-label="Tecla 1: confirmar" class="w-14 h-14 mx-auto rounded-full bg-ochre-500 text-wine-950 font-semibold text-lg ${escAnswered ? "ring-call hover:bg-ochre-400" : ""} disabled:cursor-not-allowed transition">1</button>`
    : `<span class="w-14 h-14 mx-auto rounded-full bg-white/10 text-white/80 font-medium text-lg flex items-center justify-center">${k}</span>`
  ).join("");

  document.getElementById("escCard").innerHTML = `
    ${escStepLabel(1, "Llamada (HU-09)")}
    <div class="text-center mt-4">
      <p class="text-xs text-white/60">${escAnswered ? "En llamada · 0:12" : "Llamada entrante"}</p>
      <p id="escTitle" class="font-serif font-bold text-4xl mt-1">Lexia</p>
      <p class="text-sm text-white/70">Alerta de audiencia</p>
    </div>
    <div class="mt-6">${escHearingBox(h)}</div>
    ${escAnswered ? `
      <p class="font-serif italic text-[15px] text-white/80 text-center mt-4 leading-relaxed">“Hola, Dra. Martínez. Tiene audiencia hoy a las ${formatTime12(h.hora)} en ${esc(h.juzgado)}. Presione 1 para confirmar.”</p>` : ""}
    <div class="mt-6 ${escAnswered ? "" : "opacity-50"} transition-opacity">
      <p class="text-sm font-semibold text-ochre-400 text-center mb-4">Presione 1 para confirmar</p>
      <div class="grid grid-cols-3 gap-y-3 max-w-[220px] mx-auto">${keys}</div>
    </div>
    <div class="mt-auto pt-8 flex justify-around">
      ${escAnswered ? `
        <div class="text-center">
          <button onclick="escStepToSMS()" aria-label="Colgar sin confirmar" class="w-16 h-16 rounded-full bg-[#D64545] hover:bg-[#C73A3A] flex items-center justify-center transition">${ICON.phoneOff("w-6 h-6")}</button>
          <p class="text-xs text-white/60 mt-2">Colgar sin confirmar</p>
        </div>` : `
        <div class="text-center">
          <button onclick="escStepToSMS()" aria-label="Rechazar llamada" class="w-16 h-16 rounded-full bg-[#D64545] hover:bg-[#C73A3A] flex items-center justify-center transition">${ICON.phoneOff("w-6 h-6")}</button>
          <p class="text-xs text-white/60 mt-2">Rechazar</p>
        </div>
        <div class="text-center">
          <button onclick="escAnswer()" aria-label="Aceptar llamada" class="w-16 h-16 rounded-full bg-moss-500 hover:bg-moss-600 flex items-center justify-center transition ring-call">${ICON.phone("w-6 h-6")}</button>
          <p class="text-xs text-white/60 mt-2">Aceptar</p>
        </div>`}
    </div>`;
}

function escAnswer() {
  escAnswered = true;
  escRenderCall();
}

function escConfirmByKey1() {
  const h = escTarget();
  if (h && h.alertStatus === "pendiente") {
    h.alertStatus = "confirmada";
    h.alertDetail = "Confirmada con la tecla 1 en la llamada (RF-09.3)";
    saveState();
    renderAll();
  }
  closeEscalationSimulator();
  showToast("Confirmada con la tecla 1. Escalamiento detenido.");
}

function escStepToSMS() {
  const h = escTarget();
  renderLadder("ladderEsc", { dark: true, active: 2, done: [0, 1] });
  document.getElementById("escCard").innerHTML = `
    ${escStepLabel(2, "SMS con enlace (HU-10)")}
    <div class="flex flex-col items-center mt-4">
      <span class="w-12 h-12 rounded-full bg-wine-600 flex items-center justify-center font-serif font-bold text-xl">L</span>
      <p id="escTitle" class="font-semibold mt-2">Lexia</p>
      <p class="text-[11px] text-white/50">Hoy · ${alertTime(h.hora)}</p>
    </div>
    <div class="mt-6 space-y-2.5 text-sm">
      <div class="max-w-[88%] rounded-2xl rounded-tl-md bg-white text-ink p-3.5">No confirmaste la llamada de alerta.</div>
      <div class="max-w-[88%] rounded-2xl rounded-tl-md bg-white text-ink p-3.5 space-y-0.5">
        <p>Audiencia HOY ${formatTime12(h.hora)}</p>
        <p>${esc(h.juzgado)}</p>
        <p>Cliente: ${esc(h.cliente)}</p>
        <button onclick="escConfirmBySMS()" class="block mt-2 font-semibold text-wine-700 underline underline-offset-2">Confirmar: lexia.app/c/8492</button>
      </div>
      <div class="max-w-[88%] rounded-2xl rounded-tl-md bg-white/10 text-white/80 p-3.5">Sin respuesta en 15 min se avisará a tu contacto de respaldo.</div>
    </div>
    <div class="mt-auto pt-8 space-y-2.5">
      <button onclick="escConfirmBySMS()" class="w-full py-3 rounded-xl bg-ochre-500 hover:bg-ochre-400 text-wine-950 font-semibold text-sm transition">Abrir el enlace y confirmar</button>
      <button onclick="escStepToBackup()" class="w-full py-3 rounded-xl border border-white/20 hover:bg-white/5 text-white/85 font-medium text-sm transition">Pasan 15 min sin confirmar</button>
    </div>`;
}

function escConfirmBySMS() {
  const h = escTarget();
  if (h && h.alertStatus === "pendiente") {
    h.alertStatus = "confirmada";
    h.alertDetail = "Confirmada desde el enlace del SMS (RF-10.3)";
    saveState();
    renderAll();
  }
  closeEscalationSimulator();
  showToast("Confirmada por SMS. No se avisó al contacto de respaldo.");
}

function escStepToBackup() {
  const h = escTarget();
  const backupName = state.backupContact ? state.backupContact.name : "Sin contacto de respaldo";
  const backupPhone = state.backupContact ? state.backupContact.phone : "—";

  if (h && h.alertStatus === "pendiente") {
    h.alertStatus = state.backupContact ? "escalada" : "fallida";
    h.alertDetail = state.backupContact
      ? `Escalada a ${backupName} (RF-11.2)`
      : "Sin confirmación y sin contacto de respaldo registrado";
    saveState();
    renderAll();
  }
  renderLadder("ladderEsc", { dark: true, active: 3, done: [0, 1, 2] });

  document.getElementById("escCard").innerHTML = `
    ${escStepLabel(3, "Contacto de respaldo (HU-11)")}
    <div class="text-center mt-6">
      <span class="w-16 h-16 mx-auto rounded-full bg-ochre-500 text-wine-950 flex items-center justify-center ring-call">${ICON.user("w-7 h-7")}</span>
      <p id="escTitle" class="font-serif font-bold text-2xl mt-4">${state.backupContact ? "Avisando al respaldo" : "Alerta fallida"}</p>
      <p class="text-sm text-white/70 mt-1">${esc(backupName)}</p>
      <p class="text-xs text-white/50 whitespace-nowrap">${esc(backupPhone)}</p>
    </div>
    <div class="mt-6 rounded-2xl bg-white/[.06] border border-white/10 p-4">
      <p class="text-[11px] font-semibold uppercase tracking-wider text-ochre-400 mb-1.5">${state.backupContact ? "Llamada y SMS (RF-11.1)" : "Sin respaldo (RF-08.2)"}</p>
      <p class="font-serif italic text-[15px] text-white/85 leading-relaxed">${state.backupContact
        ? `“Lexia: la Dra. Martínez no ha confirmado su audiencia de hoy a las ${formatTime12(h.hora)}. Por favor, localícela.”`
        : "No hay contacto de respaldo registrado. La alerta queda como fallida en el historial."}</p>
    </div>
    <div class="mt-auto pt-8 space-y-2.5">
      <button onclick="closeEscalationSimulator(); switchTab('historial');" class="w-full py-3 rounded-xl bg-ochre-500 hover:bg-ochre-400 text-wine-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition">Ver en el historial ${ICON.arrow("w-4 h-4")}</button>
      <button onclick="closeEscalationSimulator()" class="w-full py-2.5 text-sm text-white/60 hover:text-white">Cerrar simulador</button>
    </div>`;
}

// ==================== EP-04: HISTORIAL Y MÉTRICAS ====================
const HFILTER_LABELS = { todas: "Todas", confirmada: "Confirmadas", escalada: "Escaladas", fallida: "Fallidas" };

function setHistoryFilter(f) {
  historyFilter = f;
  document.querySelectorAll(".hfilter-btn").forEach(btn => {
    const key = btn.getAttribute("data-hfilter");
    const active = key === f;
    btn.textContent = HFILTER_LABELS[key];
    btn.setAttribute("aria-selected", active ? "true" : "false");
    btn.setAttribute("role", "tab");
    btn.className = `hfilter-btn px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${active
      ? "bg-wine-700 text-white"
      : "bg-white border border-line text-muted hover:text-ink"}`;
  });
  renderHistory();
}

const STATUS_STYLE = {
  confirmada: { badge: "bg-moss-100 text-moss-600", dot: "bg-moss-600", label: "Confirmada" },
  escalada: { badge: "bg-ochre-100 text-ochre-600", dot: "bg-ochre-500", label: "Escalada" },
  fallida: { badge: "bg-wine-100 text-wine-700", dot: "bg-wine-600", label: "Fallida" },
  pendiente: { badge: "bg-surface text-muted", dot: "bg-line", label: "Pendiente" },
};

function renderHistory() {
  const list = document.getElementById("historyList");
  const items = state.hearings
    .filter(h => historyFilter === "todas" || h.alertStatus === historyFilter)
    .sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));

  if (items.length === 0) {
    list.innerHTML = `<div class="p-8 text-center text-sm text-muted">No hay registros con este filtro.</div>`;
    return;
  }

  list.innerHTML = items.map(h => {
    const st = STATUS_STYLE[h.alertStatus] || STATUS_STYLE.pendiente;
    return `
    <div class="px-4 py-4 sm:px-5 flex gap-3 sm:gap-4">
      <span class="mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${st.dot}"></span>
      <div class="flex-1 min-w-0 sm:grid sm:grid-cols-[150px_1fr] sm:gap-4">
        <p class="text-xs text-muted sm:pt-0.5">${formatDateES(h.fecha)} · ${formatTime12(h.hora)}</p>
        <div class="min-w-0">
          <p class="font-semibold text-sm text-ink">${esc(h.juzgado)}</p>
          <p class="text-xs text-muted mt-0.5">Cliente: ${esc(h.cliente)}</p>
          <p class="text-xs text-ink/70 mt-1.5">${esc(h.alertDetail)}</p>
        </div>
      </div>
      <span class="self-start text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${st.badge}">${st.label}</span>
    </div>`;
  }).join("");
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

// ==================== AJUSTES (EP-02, EP-03) ====================
function syncConfigUI() {
  const calLabel = document.getElementById("calAccountLabel");
  const btnCal = document.getElementById("btnToggleCal");
  const pill = document.getElementById("calStatusPillDesk");

  if (state.calendarLinked) {
    calLabel.textContent = "Vinculada: dra.martinez@gmail.com";
    calLabel.className = "text-xs text-moss-600";
    btnCal.textContent = "Desvincular";
    btnCal.className = "px-3 py-1.5 rounded-lg border border-line text-muted hover:text-wine-700 hover:border-wine-200 text-xs font-semibold shrink-0 transition";
    pill.textContent = "Google Calendar conectado";
    pill.className = "text-xs px-3 py-1.5 rounded-full bg-moss-100 text-moss-600 font-semibold";
  } else {
    calLabel.textContent = "No vinculada: los eventos no se crean";
    calLabel.className = "text-xs text-ochre-600";
    btnCal.textContent = "Vincular";
    btnCal.className = "px-3 py-1.5 rounded-lg bg-wine-700 hover:bg-wine-600 text-white text-xs font-semibold shrink-0 transition";
    pill.textContent = "Calendar sin vincular";
    pill.className = "text-xs px-3 py-1.5 rounded-full bg-ochre-100 text-ochre-600 font-semibold";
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
    showToast("Ingresa un nombre y un teléfono válido de 10 dígitos (RF-08.1)");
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
  showToast("Contacto de respaldo eliminado");
}

// ==================== UTILIDADES ====================
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function esc(str) {
  return String(str ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function parseISODate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// "10 dic 2026"
function formatDateES(iso) {
  if (!iso) return "";
  const d = parseISODate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// "Jue 10 dic"
function formatDateShort(iso) {
  if (!iso) return "";
  const d = parseISODate(iso);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

// "9:00 a.m."
function formatTime12(hhmm) {
  if (!hhmm) return "";
  let [h, m] = hhmm.split(":").map(Number);
  const ampm = h >= 12 ? "p.m." : "a.m.";
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
}

// Hora de la alerta según la anticipación configurada
function alertTime(hhmm) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const total = (h * 60 + m - state.leadTimeHours * 60 + 24 * 60) % (24 * 60);
  return formatTime12(`${Math.floor(total / 60)}:${total % 60}`);
}

function showToast(msg) {
  const t = document.getElementById("toast");
  document.getElementById("toastText").textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add("hidden"), 2800);
}
