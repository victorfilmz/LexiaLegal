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
      alertDetail: "Programada 2 h antes"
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
      alertDetail: "Programada 2 h antes"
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
      alertDetail: "Confirmó con la tecla 1 a las 7:02 a.m."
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
      alertDetail: "Sin confirmar 15 min después del SMS; se avisó a Lic. Roberto Díaz"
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
      alertDetail: "Confirmó desde el enlace del SMS a la 1:12 p.m."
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

// ==================== ICONOS ====================
const svg = (body, cls = "w-4 h-4", sw = 2) =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  mic: (c) => svg('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>', c, 2.2),
  phone: (c) => svg('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>', c),
  phoneOff: (c) => svg('<path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7a2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/>', c),
  user: (c) => svg('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', c),
  check: (c) => svg('<polyline points="20 6 9 17 4 12"/>', c, 3),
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

// ==================== EP-05: LOGIN (HU-01) ====================
function handleLogin(e) {
  e.preventDefault();
  const errBox = document.getElementById("loginError");
  errBox.classList.add("hidden");

  if (state.lockedUntil && Date.now() < state.lockedUntil) {
    const mins = Math.ceil((state.lockedUntil - Date.now()) / 60000);
    errBox.textContent = `La cuenta está bloqueada por seguridad. Intenta de nuevo en ${mins} min.`;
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
  } else {
    state.failedLogins += 1;
    if (state.failedLogins >= 5) {
      state.lockedUntil = Date.now() + 15 * 60 * 1000;
      errBox.textContent = "5 intentos fallidos. La cuenta queda bloqueada 15 minutos.";
    } else {
      errBox.textContent = `Correo o contraseña incorrectos. Te quedan ${5 - state.failedLogins} intentos.`;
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
  renderLadder("ladderAgenda");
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
  document.getElementById("kpiLeadTime").textContent = `${state.leadTimeHours} h`;

  if (upcoming.length === 0) {
    next.innerHTML = `
      <div class="border border-line rounded-md px-6 py-10 text-center">
        <p class="text-lg font-semibold">No tienes audiencias pendientes</p>
        <p class="text-sm text-muted mt-1">Dicta una audiencia y Lexia programará la llamada de alerta.</p>
        <button onclick="openVoiceModal()" class="btn btn-primary mt-5">${ICON.mic("w-4 h-4")} Dictar audiencia</button>
      </div>`;
    list.innerHTML = `<p class="px-4 py-8 text-center text-sm text-muted">Aquí aparecerán tus audiencias confirmadas.</p>`;
    return;
  }

  const n = upcoming[0];
  const d = parseISODate(n.fecha);
  next.innerHTML = `
    <div class="border border-line rounded-md overflow-hidden">
      <div class="flex items-center justify-between px-5 h-10 bg-hush border-b border-line text-[13px]">
        <span class="font-medium text-ink-2">Próxima audiencia</span>
        <span class="text-muted">${relativeDay(n.fecha)}</span>
      </div>
      <div class="p-5 sm:p-6 grid grid-cols-[auto_minmax(0,1fr)] gap-5 sm:gap-7">
        <div class="text-center w-16 sm:w-20">
          <p class="text-[13px] font-medium text-wine-700">${WEEKDAYS_LONG[d.getDay()]}</p>
          <p class="num text-5xl sm:text-6xl font-semibold text-wine-700 leading-none tracking-tight mt-1">${d.getDate()}</p>
          <p class="text-[13px] text-muted mt-1">${MONTHS_LONG[d.getMonth()]}</p>
        </div>
        <div class="min-w-0 sm:border-l sm:border-line sm:pl-7">
          <p class="num text-2xl sm:text-[28px] font-semibold tracking-tight leading-tight">${formatTime12(n.hora)}</p>
          <p class="text-[15px] font-medium mt-1.5">${esc(n.juzgado)}</p>
          <p class="text-sm text-muted mt-1">${esc(n.cliente)} c/ ${esc(n.contraparte)}</p>
        </div>
      </div>
      <div class="px-5 py-3 border-t border-line flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[13px]">
        <p class="text-ink-2">Te llamaremos a las <span class="num font-semibold">${alertTime(n.hora)}</span> para confirmar.</p>
        <button onclick="openPostponeByVoice('${n.id}')" class="font-semibold text-wine-700 hover:underline underline-offset-2">Aplazar audiencia</button>
      </div>
    </div>`;

  // Agenda agrupada por día
  const groups = [];
  upcoming.forEach(h => {
    const last = groups[groups.length - 1];
    if (last && last.fecha === h.fecha) last.items.push(h);
    else groups.push({ fecha: h.fecha, items: [h] });
  });

  list.innerHTML = groups.map((g, gi) => `
    <div class="${gi ? "border-t border-line" : ""}">
      <div class="flex items-center justify-between px-4 h-9 bg-hush border-b border-line text-[13px]">
        <span class="font-medium">${formatDateLong(g.fecha)}</span>
        <span class="text-muted">${relativeDay(g.fecha)}</span>
      </div>
      <div class="divide-y divide-line">
        ${g.items.map(h => `
          <div class="px-4 py-3.5 grid grid-cols-[76px_minmax(0,1fr)] sm:grid-cols-[84px_minmax(0,1fr)_auto] gap-x-3 sm:gap-x-4 gap-y-2">
            <p class="num text-[15px] font-semibold pt-px whitespace-nowrap">${formatTime12(h.hora)}</p>
            <div class="min-w-0">
              <p class="text-[15px] font-medium leading-snug">${esc(h.juzgado)}</p>
              <p class="text-[13px] text-muted mt-0.5">${esc(h.cliente)} c/ ${esc(h.contraparte)}</p>
              <p class="text-[13px] text-muted mt-1.5">
                Llamada a las <span class="num text-ink-2">${alertTime(h.hora)}</span>
                <span class="mx-1.5 text-line">|</span>
                ${h.calendarSynced
                  ? `<span class="text-moss-600">En Google Calendar</span>`
                  : `<span class="text-ochre-600">Sin sincronizar</span>`}
              </p>
            </div>
            <div class="col-start-2 sm:col-start-auto sm:pt-px">
              <button onclick="openPostponeByVoice('${h.id}')" class="text-[13px] font-semibold text-wine-700 hover:underline underline-offset-2">Aplazar</button>
            </div>
          </div>`).join("")}
      </div>
    </div>`).join("");
}

// ==================== ESCALERA DE ALERTA ====================
const LADDER = [
  { when: () => `${state.leadTimeHours} h antes`, title: "Llamada", desc: "Lee hora, juzgado y cliente. Se confirma con la tecla 1.", tone: "#6B2133" },
  { when: () => "+5 min", title: "Segundo intento", desc: "Si no contesta o cuelga sin confirmar, vuelve a llamar.", tone: "#6B2133" },
  { when: () => "Luego", title: "SMS con enlace", desc: "Envía los datos de la audiencia y un enlace para confirmar.", tone: "#6B2133" },
  { when: () => "+15 min", title: "Contacto de respaldo", desc: "Llama y escribe a la persona de confianza elegida.", tone: "#B7791F" },
  { when: () => "Siempre", title: "Historial", desc: "Queda registrado: confirmada, escalada o fallida.", tone: "#2E6B4E" },
];

function renderLadder(containerId, { dark = false, active = -1, done = [] } = {}) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = LADDER.map((s, i) => {
    const isLast = i === LADDER.length - 1;
    const isActive = i === active;
    const isDone = done.includes(i);
    const dim = dark && active >= 0 && !isActive && !isDone;
    const marker = isDone
      ? `<span class="relative z-10 w-3 h-3 mt-1 rounded-sm bg-moss-500"></span>`
      : `<span class="relative z-10 w-3 h-3 mt-1 rounded-sm ${isActive ? "outline outline-2 outline-offset-2 outline-ochre-400" : ""}" style="background:${dark && s.tone === "#6B2133" ? "#C0566C" : s.tone}"></span>`;
    return `
      <li class="grid grid-cols-[68px_12px_minmax(0,1fr)] gap-x-3 ${dim ? "opacity-35" : ""} transition-opacity">
        <p class="num text-[13px] text-right pt-0.5 ${dark ? (isActive ? "text-ochre-400 font-semibold" : "text-white/60") : "text-muted"}">${s.when()}</p>
        <div class="relative flex justify-center">
          ${marker}
          ${isLast ? "" : `<span class="absolute top-5 bottom-1 w-px ${dark ? "bg-white/15" : "bg-line"}"></span>`}
        </div>
        <div class="${isLast ? "" : "pb-5"}">
          <p class="${dark ? "text-[17px]" : "text-sm"} font-semibold leading-tight">${s.title}</p>
          <p class="text-[13px] ${dark ? "text-white/60" : "text-muted"} mt-1 leading-relaxed">${s.desc}</p>
        </div>
      </li>`;
  }).join("");
}

// ==================== EP-01: VOZ + GEMINI (HU-03, HU-04, HU-12, HU-13) ====================
function buildWave() {
  const heights = [8, 14, 22, 12, 30, 20, 38, 26, 46, 32, 20, 40, 50, 34, 24, 44, 30, 18, 36, 26, 14, 30, 20, 10, 24, 14, 8];
  document.getElementById("voiceWave").innerHTML = heights
    .map((h, i) => `<span class="bar" style="height:${h}px;animation-delay:${(i % 7) * -0.13}s"></span>`)
    .join("");
}

function setMicButton(live) {
  const btn = document.getElementById("micRecordBtn");
  btn.innerHTML = live ? `<span class="w-5 h-5 rounded-sm bg-white"></span>` : ICON.mic("w-6 h-6");
  btn.setAttribute("aria-label", live ? "Detener grabación" : "Iniciar grabación");
  btn.classList.toggle("is-live", live);
  document.getElementById("voiceWave").classList.toggle("is-live", live);
  document.getElementById("micHint").textContent = live ? "Toca para terminar" : "Toca para empezar";
}

function openVoiceModal(postponeId = null) {
  editingHearingId = postponeId;
  currentOrigin = "voz";
  document.getElementById("voiceModalTitle").textContent = postponeId ? "Aplazar audiencia" : "Dictar audiencia";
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
    status.textContent = `Grabando ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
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
    // Navegador sin Web Speech API: se simula un dictado completo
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
  document.getElementById("voiceStatusText").textContent = "Interpretando el dictado…";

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
      }, "Al confirmar se mueve el evento en Google Calendar y se reprograma la llamada.");
      return;
    }

    if (tipoForzado === "incompleto") {
      openReviewModal({
        fecha: "2026-12-12",
        hora: "", // Ambiguo: no dijo a.m. ni p.m. (RF-03.3)
        juzgado: "Tribunal de Tierras",
        cliente: "María López",
        contraparte: ""
      }, "Faltan datos: la hora no indica a.m. o p.m. y no se mencionó la contraparte.");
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
  document.getElementById("reviewModalTitle").textContent = customTitle || (editingHearingId ? "Aplazar audiencia" : "Revisar audiencia");
  document.getElementById("fFecha").value = data.fecha || "";
  document.getElementById("fHora").value = data.hora || "";
  document.getElementById("fJuzgado").value = data.juzgado || "";
  document.getElementById("fCliente").value = data.cliente || "";
  document.getElementById("fContraparte").value = data.contraparte || "";
  document.getElementById("btnConfirmHearing").textContent = editingHearingId ? "Confirmar aplazamiento" : "Confirmar audiencia";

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

  // Fecha pasada (RF-04.3)
  const fechaVal = document.getElementById("fFecha").value;
  const pastBox = document.getElementById("reviewPastDateError");
  const isPast = Boolean(fechaVal) && fechaVal < todayISO();
  pastBox.textContent = isPast ? "La fecha ya pasó. Elige una fecha de hoy en adelante." : "";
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
      h.alertDetail = `Reprogramada ${state.leadTimeHours} h antes por aplazamiento`;
    }
    showToast("Audiencia aplazada. La llamada se reprogramó.");
  } else {
    state.hearings.unshift({
      id: "AUD-" + Math.floor(200 + Math.random() * 800),
      fecha, hora, juzgado, cliente, contraparte,
      origen: currentOrigin,
      calendarSynced: state.calendarLinked,
      alertStatus: "pendiente",
      alertDetail: `Programada ${state.leadTimeHours} h antes`
    });
    showToast(state.calendarLinked
      ? "Audiencia confirmada y agregada a Google Calendar."
      : "Audiencia confirmada. Falta vincular Google Calendar.");
  }

  saveState();
  closeReviewModal();
  renderAll();
}

// ==================== EP-03: SIMULADOR DE ALERTA ====================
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
  return `<p class="text-xs text-white/50 text-center lg:hidden">Paso ${n} de 4: ${text}</p>`;
}

function escHearingBox(h) {
  return `
    <div class="rounded-md bg-white/[.06] border border-white/10 px-4 py-3 text-sm space-y-0.5">
      <p class="num font-semibold">Hoy, ${formatTime12(h.hora)}</p>
      <p class="text-white/75">${esc(h.juzgado)}</p>
      <p class="text-white/75">Cliente: ${esc(h.cliente)}</p>
    </div>`;
}

function escRenderCall() {
  const h = escTarget();
  renderLadder("ladderEsc", { dark: true, active: 0 });
  const keys = [1, 2, 3, 4, 5, 6].map(k => k === 1
    ? `<button onclick="escConfirmByKey1()" ${escAnswered ? "" : "disabled"} aria-label="Tecla 1: confirmar" class="w-14 h-14 mx-auto rounded-full bg-ochre-500 text-wine-950 font-semibold text-xl ${escAnswered ? "ring-call hover:bg-ochre-400" : ""} disabled:cursor-not-allowed transition-colors">1</button>`
    : `<span class="w-14 h-14 mx-auto rounded-full bg-white/10 text-white/80 text-xl flex items-center justify-center">${k}</span>`
  ).join("");

  document.getElementById("escCard").innerHTML = `
    ${escStepLabel(1, "llamada")}
    <div class="text-center mt-4">
      <p class="text-xs text-white/55">${escAnswered ? "En llamada" : "Llamada entrante"}</p>
      <p id="escTitle" class="font-brand font-bold text-4xl mt-1">Lexia</p>
      <p class="text-sm text-white/65 mt-0.5">Alerta de audiencia</p>
    </div>
    <div class="mt-6">${escHearingBox(h)}</div>
    ${escAnswered ? `<p class="text-[14px] text-white/80 text-center mt-4 leading-relaxed">“Dra. Martínez, tiene audiencia hoy a las ${formatTime12(h.hora)} en ${esc(h.juzgado)}. Presione 1 para confirmar.”</p>` : ""}
    <div class="mt-6 ${escAnswered ? "" : "opacity-40"} transition-opacity">
      <p class="text-sm font-medium text-ochre-400 text-center mb-4">Presione 1 para confirmar</p>
      <div class="grid grid-cols-3 gap-y-3 max-w-[220px] mx-auto">${keys}</div>
    </div>
    <div class="mt-auto pt-8 flex justify-around">
      ${escAnswered ? `
        <div class="text-center">
          <button onclick="escStepToSMS()" aria-label="Colgar sin confirmar" class="w-14 h-14 rounded-full bg-alarm-600 hover:bg-[#C4321F] flex items-center justify-center transition-colors">${ICON.phoneOff("w-6 h-6")}</button>
          <p class="text-xs text-white/55 mt-2">Colgar sin confirmar</p>
        </div>` : `
        <div class="text-center">
          <button onclick="escStepToSMS()" aria-label="Rechazar llamada" class="w-14 h-14 rounded-full bg-alarm-600 hover:bg-[#C4321F] flex items-center justify-center transition-colors">${ICON.phoneOff("w-6 h-6")}</button>
          <p class="text-xs text-white/55 mt-2">Rechazar</p>
        </div>
        <div class="text-center">
          <button onclick="escAnswer()" aria-label="Contestar llamada" class="w-14 h-14 rounded-full bg-moss-500 hover:bg-moss-600 flex items-center justify-center transition-colors ring-call">${ICON.phone("w-6 h-6")}</button>
          <p class="text-xs text-white/55 mt-2">Contestar</p>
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
    h.alertDetail = "Confirmó con la tecla 1 durante la llamada";
    saveState();
    renderAll();
  }
  closeEscalationSimulator();
  showToast("Audiencia confirmada con la tecla 1.");
}

function escStepToSMS() {
  const h = escTarget();
  renderLadder("ladderEsc", { dark: true, active: 2, done: [0, 1] });
  document.getElementById("escCard").innerHTML = `
    ${escStepLabel(2, "SMS con enlace")}
    <div class="flex flex-col items-center mt-4">
      <span class="w-11 h-11 rounded-full bg-wine-700 flex items-center justify-center font-brand font-bold text-lg">L</span>
      <p id="escTitle" class="font-semibold mt-2">Lexia</p>
      <p class="num text-[11px] text-white/50">Hoy, ${alertTime(h.hora)}</p>
    </div>
    <div class="mt-6 space-y-2 text-sm">
      <div class="max-w-[88%] rounded-lg rounded-tl-sm bg-white text-ink px-3.5 py-2.5">No confirmaste la llamada de alerta.</div>
      <div class="max-w-[88%] rounded-lg rounded-tl-sm bg-white text-ink px-3.5 py-2.5">
        <p class="num">Audiencia hoy, ${formatTime12(h.hora)}</p>
        <p>${esc(h.juzgado)}</p>
        <p>Cliente: ${esc(h.cliente)}</p>
        <button onclick="escConfirmBySMS()" class="block mt-2 font-semibold text-wine-700 underline underline-offset-2">lexia.app/c/8492</button>
      </div>
      <div class="max-w-[88%] rounded-lg rounded-tl-sm bg-white/10 text-white/80 px-3.5 py-2.5">Si no confirmas en 15 minutos avisaremos a tu contacto de respaldo.</div>
    </div>
    <div class="mt-auto pt-8 space-y-2">
      <button onclick="escConfirmBySMS()" class="w-full h-11 rounded bg-ochre-500 hover:bg-ochre-400 text-wine-950 font-semibold text-sm transition-colors">Abrir enlace y confirmar</button>
      <button onclick="escStepToBackup()" class="w-full h-11 rounded border border-white/20 hover:bg-white/5 text-white/85 font-medium text-sm transition-colors">Dejar pasar 15 minutos</button>
    </div>`;
}

function escConfirmBySMS() {
  const h = escTarget();
  if (h && h.alertStatus === "pendiente") {
    h.alertStatus = "confirmada";
    h.alertDetail = "Confirmó desde el enlace del SMS";
    saveState();
    renderAll();
  }
  closeEscalationSimulator();
  showToast("Audiencia confirmada desde el SMS.");
}

function escStepToBackup() {
  const h = escTarget();
  const hasBackup = Boolean(state.backupContact);
  const backupName = hasBackup ? state.backupContact.name : "";
  const backupPhone = hasBackup ? state.backupContact.phone : "";

  if (h && h.alertStatus === "pendiente") {
    h.alertStatus = hasBackup ? "escalada" : "fallida";
    h.alertDetail = hasBackup
      ? `Sin confirmar 15 min después del SMS; se avisó a ${backupName}`
      : "Sin confirmar y sin contacto de respaldo registrado";
    saveState();
    renderAll();
  }
  renderLadder("ladderEsc", { dark: true, active: 3, done: [0, 1, 2] });

  document.getElementById("escCard").innerHTML = `
    ${escStepLabel(3, "contacto de respaldo")}
    <div class="text-center mt-8">
      <span class="w-14 h-14 mx-auto rounded-full ${hasBackup ? "bg-ochre-500 ring-call" : "bg-alarm-600"} text-wine-950 flex items-center justify-center">${ICON.user("w-6 h-6")}</span>
      <p id="escTitle" class="text-xl font-semibold mt-4">${hasBackup ? "Avisando a tu respaldo" : "Alerta sin respuesta"}</p>
      ${hasBackup ? `<p class="text-sm text-white/70 mt-1">${esc(backupName)}</p><p class="num text-xs text-white/50">${esc(backupPhone)}</p>` : ""}
    </div>
    <div class="mt-6 rounded-md bg-white/[.06] border border-white/10 px-4 py-3">
      <p class="text-xs text-white/50 mb-1.5">${hasBackup ? "Mensaje al respaldo" : "Resultado"}</p>
      <p class="text-[14px] text-white/85 leading-relaxed">${hasBackup
        ? `“La Dra. Martínez no ha confirmado su audiencia de hoy a las ${formatTime12(h.hora)}. Por favor, localícela.”`
        : "No hay contacto de respaldo registrado. La alerta queda como fallida en el historial."}</p>
    </div>
    <div class="mt-auto pt-8 space-y-2">
      <button onclick="closeEscalationSimulator(); switchTab('historial');" class="w-full h-11 rounded bg-ochre-500 hover:bg-ochre-400 text-wine-950 font-semibold text-sm transition-colors">Ver historial</button>
      <button onclick="closeEscalationSimulator()" class="w-full h-11 text-sm text-white/60 hover:text-white">Cerrar</button>
    </div>`;
}

// ==================== EP-04: HISTORIAL Y MÉTRICAS ====================
function setHistoryFilter(f) {
  historyFilter = f;
  document.querySelectorAll(".hfilter-btn").forEach(btn => {
    btn.setAttribute("aria-selected", btn.getAttribute("data-hfilter") === f ? "true" : "false");
  });
  renderHistory();
}

const STATUS_STYLE = {
  confirmada: { color: "#2E6B4E", label: "Confirmada" },
  escalada: { color: "#B7791F", label: "Escalada" },
  fallida: { color: "#B42318", label: "Fallida" },
  pendiente: { color: "#A1A1AA", label: "Pendiente" },
};

function renderHistory() {
  const list = document.getElementById("historyList");
  const items = state.hearings
    .filter(h => historyFilter === "todas" || h.alertStatus === historyFilter)
    .sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));

  if (items.length === 0) {
    list.innerHTML = `<p class="px-4 py-8 text-center text-sm text-muted">No hay alertas con este resultado.</p>`;
    return;
  }

  list.innerHTML = items.map(h => {
    const st = STATUS_STYLE[h.alertStatus] || STATUS_STYLE.pendiente;
    return `
    <div class="px-4 py-3.5 grid gap-1 md:gap-4 md:grid-cols-[150px_minmax(0,1fr)_120px_minmax(0,1fr)] md:items-baseline text-sm">
      <p class="num text-muted text-[13px]">${formatDateES(h.fecha)}, ${formatTime12(h.hora)}</p>
      <div class="min-w-0">
        <p class="font-medium">${esc(h.juzgado)}</p>
        <p class="text-[13px] text-muted">${esc(h.cliente)}</p>
      </div>
      <p class="flex items-center gap-2 font-medium" style="color:${st.color}"><span class="w-2 h-2 rounded-sm" style="background:${st.color}"></span>${st.label}</p>
      <p class="text-[13px] text-ink-2">${esc(h.alertDetail)}</p>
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
  const desk = document.getElementById("calStatusDesk");

  if (state.calendarLinked) {
    calLabel.innerHTML = `<span class="text-moss-600 font-medium">Vinculado</span> <span class="text-muted">dra.martinez@gmail.com</span>`;
    btnCal.textContent = "Desvincular";
    btnCal.className = "btn btn-line !h-8 !text-[13px] shrink-0";
    desk.innerHTML = `<span class="w-2 h-2 rounded-sm bg-moss-500"></span><span class="text-ink-2">Google Calendar vinculado</span>`;
  } else {
    calLabel.innerHTML = `<span class="text-ochre-600 font-medium">Sin vincular.</span> <span class="text-muted">Las audiencias no se agregan a tu calendario.</span>`;
    btnCal.textContent = "Vincular";
    btnCal.className = "btn btn-primary !h-8 !text-[13px] shrink-0";
    desk.innerHTML = `<span class="w-2 h-2 rounded-sm bg-ochre-500"></span><span class="text-ink-2">Google Calendar sin vincular</span>`;
  }

  document.getElementById("leadTimeSelect").value = String(state.leadTimeHours);
  document.getElementById("noBackupBanner").classList.toggle("hidden", Boolean(state.backupContact && state.backupContact.phone));
}

function toggleCalendar() {
  state.calendarLinked = !state.calendarLinked;
  saveState();
  syncConfigUI();
  renderUpcoming();
  showToast(state.calendarLinked ? "Google Calendar vinculado." : "Google Calendar desvinculado.");
}

function updateLeadTime() {
  state.leadTimeHours = parseInt(document.getElementById("leadTimeSelect").value, 10);
  state.hearings.forEach(h => {
    if (h.alertStatus === "pendiente") h.alertDetail = `Programada ${state.leadTimeHours} h antes`;
  });
  saveState();
  renderAll();
  showToast(`Las llamadas pendientes ahora son ${state.leadTimeHours} h antes.`);
}

function saveBackupContact() {
  const name = document.getElementById("backupName").value.trim();
  const phone = document.getElementById("backupPhone").value.trim();
  if (!name || phone.replace(/\D/g, "").length < 10) {
    showToast("Escribe un nombre y un teléfono de 10 dígitos.");
    return;
  }
  state.backupContact = { name, phone };
  saveState();
  syncConfigUI();
  showToast("Contacto de respaldo guardado.");
}

function clearBackupContact() {
  state.backupContact = null;
  document.getElementById("backupName").value = "";
  document.getElementById("backupPhone").value = "";
  saveState();
  syncConfigUI();
  showToast("Contacto de respaldo eliminado.");
}

// ==================== UTILIDADES ====================
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MONTHS_LONG = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const WEEKDAYS_LONG = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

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

// "Hoy", "Mañana", "En 3 días", "Hace 2 días"
function relativeDay(iso) {
  const days = Math.round((parseISODate(iso) - parseISODate(todayISO())) / 86400000);
  if (days === 0) return "Hoy";
  if (days === 1) return "Mañana";
  if (days > 1) return `En ${days} días`;
  return days === -1 ? "Ayer" : `Hace ${-days} días`;
}

// "10 dic 2026"
function formatDateES(iso) {
  if (!iso) return "";
  const d = parseISODate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// "Jueves 3 de diciembre"
function formatDateLong(iso) {
  const d = parseISODate(iso);
  return `${WEEKDAYS_LONG[d.getDay()]} ${d.getDate()} de ${MONTHS_LONG[d.getMonth()]}`;
}

// "9:00 a.m."
function formatTime12(hhmm) {
  if (!hhmm) return "";
  let [h, m] = hhmm.split(":").map(Number);
  const ampm = h >= 12 ? "p.m." : "a.m.";
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
}

// Hora de la llamada según la anticipación configurada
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
