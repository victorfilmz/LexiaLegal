// =========================================================================
// LEXIA — DEMO INTERACTIVA MVP (WEB RESPONSIVE: ESCRITORIO + MÓVIL)
// Cubre EP-01, EP-02, EP-03, EP-04 y EP-05 del SRS (Jira Proyecto KAN)
// =========================================================================

const STORAGE_KEY = "lexia_legal_demo_v5";

// Estado inicial realista para la presentación
const defaultState = {
  authenticated: false,
  failedLogins: 0,
  lockedUntil: null,
  leadTimeHours: 2,
  backupContact: {
    name: "Lic. Roberto Díaz (Socio)",
    phone: "+1 809-555-0199"
  },
  hearings: [
    {
      id: "AUD-101",
      fecha: "2026-12-10",
      hora: "09:00",
      juzgado: "Cuarta Sala Civil, D.N.",
      cliente: "María Peña",
      contraparte: "Inversiones Ozama, S.R.L.",
      origen: "voz",
      calendarSynced: false,
      alertStatus: "pendiente",
      alertDetail: "Programada 2 h antes"
    },
    {
      id: "AUD-103",
      fecha: "2026-12-11",
      hora: "10:30",
      juzgado: "Segundo Juzgado de Paz del D.N.",
      cliente: "Constructora Caribe S.R.L.",
      contraparte: "Banco Nacional del Este",
      origen: "voz",
      calendarSynced: false,
      alertStatus: "pendiente",
      alertDetail: "Programada 2 h antes"
    },
    {
      id: "AUD-104",
      fecha: "2026-12-14",
      hora: "14:30",
      juzgado: "Tercera Sala Penal del Distrito Nacional",
      cliente: "Pedro Gómez",
      contraparte: "Seguros Universal",
      origen: "voz",
      calendarSynced: false,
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
      calendarSynced: false,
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
      calendarSynced: false,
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
      calendarSynced: false,
      alertStatus: "confirmada",
      alertDetail: "Confirmó desde el enlace del SMS a la 1:12 p.m."
    }
  ]
};

let state = loadState();
let historyFilter = "todas";
let editingHearingId = null; // Si es aplazamiento (HU-12)
let postponeOriginal = null;  // Fecha y hora antes de aplazar
let currentOrigin = "voz";
let isRecording = false;
let recTimer = null;
let escTargetId = null;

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
    if (raw) return addMissingSeeds(JSON.parse(raw));
  } catch (e) {}
  return JSON.parse(JSON.stringify(defaultState));
}

// Audiencias de ejemplo agregadas después: se suman una sola vez a los datos
// guardados, sin borrar lo que la abogada ya registró.
// (función declarada: se usa antes de esta línea, al cargar el estado)
function addMissingSeeds(st) {
  if (!Array.isArray(st.hearings)) return st;
  st.seedsAdded = st.seedsAdded || [];
  ["AUD-104"].forEach(id => {
    if (st.seedsAdded.includes(id)) return;
    st.seedsAdded.push(id);
    const seed = defaultState.hearings.find(h => h.id === id);
    const yaEsta = st.hearings.some(h => h.id === id ||
      (h.fecha === seed.fecha && h.hora === seed.hora && h.cliente === seed.cliente));
    if (!yaEsta) st.hearings.push(JSON.parse(JSON.stringify(seed)));
  });
  return st;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

document.addEventListener("DOMContentLoaded", () => {
  // Enlace de confirmación abierto desde el celular (paso "SMS" de la alerta)
  const params = new URLSearchParams(location.search);
  if (params.has("confirmar")) {
    handleRemoteConfirm(params);
    return;
  }
  // Configuración técnica (claves y temas): solo con ?tecnico, para quien prepara la demo
  document.body.classList.toggle("tech-mode", params.has("tecnico") || location.hash === "#tecnico");
  const today = new Date().toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long" });
  document.querySelectorAll(".todayLabel").forEach(el => (el.textContent = capitalize(today)));
  buildWave();
  if (window.innerWidth < 1024) document.getElementById("ladderBox")?.removeAttribute("open");
  setMicButton(false);
  setHistoryFilter(historyFilter);
  switchTab("agenda");
  if (state.authenticated) showApp();
  syncConfigUI();
  populateVoiceSelect();
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    closeAccountMenu();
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
  if (document.body.classList.contains("tech-mode")) switchTab("config");
  setTimeout(checkDueAlerts, 1500);
}

// Menú de cuenta (menú lateral): se abre al presionar el nombre
function toggleAccountMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById("accountMenu");
  const open = menu.classList.contains("hidden");
  menu.classList.toggle("hidden", !open);
  document.getElementById("accountBtn").setAttribute("aria-expanded", String(open));
}

function closeAccountMenu() {
  document.getElementById("accountMenu")?.classList.add("hidden");
  document.getElementById("accountBtn")?.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", (e) => {
  if (!e.target.closest("#accountMenuWrap")) closeAccountMenu();
});

function logout() {
  closeAccountMenu();
  state.authenticated = false;
  saveState();
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("loginScreen").classList.remove("hidden");
}

// ==================== NAVEGACIÓN ====================
const TAB_TITLES = { agenda: "Agenda", calendario: "Calendario", historial: "Historial", config: "Ajustes" };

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
  if (tab === "calendario") renderCalendar();
  window.scrollTo({ top: 0 });
}

function renderAll() {
  renderUpcoming();
  renderHistory();
  renderMetrics();
  renderLadderStrip();
  renderMiniCal();
  renderCalendar();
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
  document.getElementById("kpiLeadTime").textContent = leadText();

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
      <div class="flex items-center justify-between px-5 h-10 bg-wine-700 text-[13px]">
        <span class="font-semibold text-white">Próxima audiencia más cercana</span>
        <span class="text-white/75">${relativeDay(n.fecha)}</span>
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
        <p class="text-ink-2">${callMomentHtml(n, "Te llamaremos", "font-semibold")} para confirmar.</p>
        <button onclick="openPostponeEditor('${n.id}')" class="font-semibold text-wine-700 hover:underline underline-offset-2">Aplazar audiencia</button>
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
          <div id="agenda-${h.id}" class="px-4 py-3.5 grid grid-cols-[76px_minmax(0,1fr)] sm:grid-cols-[84px_minmax(0,1fr)_auto] gap-x-3 sm:gap-x-4 gap-y-2">
            <p class="num text-[15px] font-semibold pt-px whitespace-nowrap">${formatTime12(h.hora)}</p>
            <div class="min-w-0">
              <p class="text-[15px] font-medium leading-snug">${esc(h.juzgado)}</p>
              <p class="text-[13px] text-muted mt-0.5">${esc(h.cliente)} c/ ${esc(h.contraparte)}</p>
              <p class="text-[13px] text-muted mt-1.5">
                ${callMomentHtml(h, "Llamada", "text-ink-2")}
                <span class="mx-1.5 text-line">|</span>
                ${h.calendarSynced && h.gcalLink
                  ? `<a href="${esc(h.gcalLink)}" target="_blank" rel="noopener" title="Ver el evento en Google Calendar" class="text-moss-600 hover:underline underline-offset-2">En Google Calendar</a>`
                  : h.calendarSynced
                  ? `<button onclick="addToGoogleCalendar('${h.id}')" title="Abrir de nuevo en Google Calendar" class="text-moss-600 hover:underline underline-offset-2">En Google Calendar</button>`
                  : `<button onclick="addToGoogleCalendar('${h.id}')" class="font-medium text-ochre-600 hover:underline underline-offset-2">Agregar a Google Calendar</button>`}
              </p>
            </div>
            <div class="col-start-2 sm:col-start-auto sm:pt-px flex sm:flex-col sm:items-end gap-x-4 gap-y-1.5">
              <button onclick="openPostponeEditor('${h.id}')" class="text-[13px] font-semibold text-wine-700 hover:underline underline-offset-2">Aplazar</button>
              <button onclick="confirmFromAgenda('${h.id}')" class="text-[13px] font-semibold text-moss-600 hover:underline underline-offset-2">Confirmar</button>
            </div>
          </div>`).join("")}
      </div>
    </div>`).join("");
}

// ==================== ESCALERA DE ALERTA ====================
const LADDER = [
  { when: () => leadAntes(), title: "Llamada", desc: "Lee hora, juzgado y cliente. Se confirma con la tecla 1.", tone: "#6B2133" },
  { when: () => "+5 min", title: "Segundo intento", desc: "Si no contesta o cuelga sin confirmar, vuelve a llamar.", tone: "#6B2133" },
  { when: () => "Luego", title: "SMS con enlace", desc: "Envía los datos de la audiencia y un enlace para confirmar.", tone: "#6B2133" },
  { when: () => "+15 min", title: "Contacto de respaldo", desc: "Llama y escribe a la persona de confianza elegida.", tone: "#B7791F" },
  { when: () => "Siempre", title: "Historial", desc: "Queda registrado: confirmada, escalada o fallida.", tone: "#2E6B4E" },
];

function renderLadder(containerId, { active = -1, done = [] } = {}) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = LADDER.map((s, i) => {
    const isLast = i === LADDER.length - 1;
    const isActive = i === active;
    const isDone = done.includes(i);
    const dim = active >= 0 && !isActive && !isDone;
    const marker = isDone
      ? `<span class="relative z-10 w-3 h-3 mt-1 rounded-full bg-moss-500"></span>`
      : `<span class="relative z-10 w-3 h-3 mt-1 rounded-full ${isActive ? "outline outline-2 outline-offset-2 outline-wine-700" : ""}" style="background:${s.tone}"></span>`;
    return `
      <li class="grid grid-cols-[76px_12px_minmax(0,1fr)] gap-x-3 ${dim ? "opacity-40" : ""}">
        <p class="num text-[13px] text-right pt-0.5 ${isActive ? "text-wine-700 font-semibold" : "text-muted"}">${s.when()}</p>
        <div class="relative flex justify-center">
          ${marker}
          ${isLast ? "" : `<span class="absolute top-5 bottom-1 w-px bg-line"></span>`}
        </div>
        <div class="${isLast ? "" : "pb-3.5"}">
          <p class="text-sm font-semibold leading-tight">${s.title}</p>
          <p class="text-[12.5px] text-muted mt-0.5 leading-snug">${s.desc}</p>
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
  document.getElementById("micHint").textContent = live
    ? "Termina solo cuando dejas de hablar, o toca para terminar"
    : "Toca para empezar";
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
  document.getElementById("voiceLiveFields").innerHTML = "";
  document.getElementById("typedDictation").value = "";
  document.getElementById("typedDictation").placeholder = postponeId
    ? "Ej.: Se aplazó para el 15 de diciembre a las 11 de la mañana."
    : ejemploDictado("completo");
  document.getElementById("typedDictationBox").open = false;
  document.getElementById("voiceModal").classList.remove("hidden");
}

let dictationSeq = 0; // invalida un dictado en proceso si se cierra la ventana

function closeVoiceModal() {
  dictationSeq++;
  cancelVoice();
  document.getElementById("voiceModal").classList.add("hidden");
}

// Aplazar: abre el formulario con los datos actuales para cambiar fecha y hora.
function openPostponeEditor(id) {
  const h = state.hearings.find(x => x.id === id);
  if (!h) return;
  editingHearingId = id;
  currentOrigin = "edicion";
  openReviewModal({ ...h }, null, "Aplazar audiencia");
  document.getElementById("fFecha").focus();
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

// Reconocimiento de voz del navegador (Chrome, Edge, Safari). Escucha de forma
// continua y termina sola cuando la abogada deja de hablar unos segundos.
const VOICE_SILENCE_MS = 2500;  // pausa que se toma como fin del dictado
const VOICE_START_MS = 8000;    // espera máxima si no se dice nada
const VOICE_MAX_MS = 60000;     // duración máxima de un dictado
let voice = null;

function toggleVoiceRecording() {
  if (voice) {
    finishVoice();
    return;
  }

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    // Navegador sin Web Speech API (p. ej. Firefox): se escribe el dictado
    showTypedFallback("Este navegador no reconoce voz. Usa Chrome o Edge, o escribe el dictado abajo.");
    return;
  }

  const rec = new SpeechRec();
  rec.lang = "es-DO";
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  const v = { rec, segments: [], interim: "", error: "", ended: false, cancelled: false, timers: {} };
  voice = v;

  rec.onresult = (event) => {
    if (v.ended) return;
    // Se reconstruye todo el texto en cada evento. En Android cada resultado
    // final puede repetir el anterior, así que se evitan los duplicados.
    const segments = [];
    let interim = "";
    for (let i = 0; i < event.results.length; i++) {
      const t = event.results[i][0].transcript.trim();
      if (!t) continue;
      if (event.results[i].isFinal) {
        const last = segments[segments.length - 1];
        if (last && t.toLowerCase().startsWith(last.toLowerCase())) segments[segments.length - 1] = t;
        else if (!(last && last.toLowerCase().startsWith(t.toLowerCase()))) segments.push(t);
      } else {
        interim += (interim ? " " : "") + t;
      }
    }
    v.segments = segments;
    v.interim = interim;
    renderVoiceLive(voiceText(v));
    // Cada vez que se oye algo se reinicia el conteo de silencio
    clearTimeout(v.timers.silence);
    v.timers.silence = setTimeout(finishVoice, VOICE_SILENCE_MS);
  };

  rec.onerror = (ev) => {
    if (ev.error !== "aborted") v.error = ev.error;
  };
  rec.onend = () => onVoiceEnd(v);

  try {
    rec.start();
  } catch (e) {
    voice = null;
    showTypedFallback("No se pudo iniciar el micrófono. Escribe el dictado abajo.");
    return;
  }

  isRecording = true;
  setMicButton(true);
  startRecTimer();
  document.getElementById("voiceTranscriptPreview").textContent = "";
  renderVoiceLive("");
  v.timers.silence = setTimeout(finishVoice, VOICE_START_MS);
  v.timers.max = setTimeout(finishVoice, VOICE_MAX_MS);
}

function voiceText(v) {
  return [...v.segments, v.interim].join(" ").replace(/\s+/g, " ").trim();
}

// Termina de escuchar y procesa lo dicho (por silencio o al tocar el botón)
function finishVoice() {
  const v = voice;
  if (!v || v.ended) return;
  clearInterval(recTimer);
  document.getElementById("voiceStatusText").textContent = "Terminando…";
  try { v.rec.stop(); } catch (e) {}
  // Si el navegador no avisa el final, se procesa igual con lo que se oyó
  v.timers.end = setTimeout(() => onVoiceEnd(v), 1500);
}

// Cierra el micrófono sin procesar nada (al cerrar la ventana o escribir el dictado)
function cancelVoice() {
  const v = voice;
  if (!v) return;
  v.cancelled = true;
  try { v.rec.abort(); } catch (e) {}
  onVoiceEnd(v);
}

function onVoiceEnd(v) {
  if (v.ended) return;
  v.ended = true;
  Object.values(v.timers).forEach(t => clearTimeout(t));
  if (voice === v) voice = null;
  isRecording = false;
  clearInterval(recTimer);
  recTimer = null;
  setMicButton(false);
  if (v.cancelled) return;

  const text = voiceText(v);
  if (text.length > 5) {
    document.getElementById("voiceTranscriptPreview").textContent = `“${text}”`;
    processDictation(text);
    return;
  }
  showTypedFallback(
    v.error === "not-allowed" || v.error === "service-not-allowed"
      ? "No hay permiso para usar el micrófono. Actívalo en el candado de la barra de direcciones o escribe el dictado abajo."
      : v.error === "audio-capture"
        ? "No se encontró un micrófono. Escribe el dictado abajo."
        : v.error === "network"
          ? "El reconocimiento de voz necesita internet. Escribe el dictado abajo."
          : "No se escuchó nada. Toca el micrófono e intenta de nuevo, o escribe el dictado abajo."
  );
}

// Muestra el texto y los datos que se van entendiendo mientras se habla
function renderVoiceLive(text) {
  const preview = document.getElementById("voiceTranscriptPreview");
  preview.textContent = text ? `“${text}”` : "Te escucho…";
  const box = document.getElementById("voiceLiveFields");
  if (!text) {
    box.innerHTML = "";
    return;
  }
  const r = interpretarLocal(text);
  const rows = editingHearingId
    ? [["Nueva fecha", r.fecha ? formatDateLong(r.fecha) : ""], ["Nueva hora", r.hora ? formatTime12(r.hora) : (r.horaAmbigua ? "¿a.m. o p.m.?" : "")]]
    : [
        ["Fecha", r.fecha ? formatDateLong(r.fecha) : ""],
        ["Hora", r.hora ? formatTime12(r.hora) : (r.horaAmbigua ? "¿a.m. o p.m.?" : "")],
        ["Juzgado", r.juzgado],
        ["Cliente", r.cliente],
        ["Contraparte", r.contraparte],
      ];
  box.innerHTML = rows.map(([k, val]) => `
    <div class="flex items-baseline gap-3 py-1.5 border-b border-line last:border-0">
      <dt class="w-24 shrink-0 text-[12px] text-muted">${k}</dt>
      <dd class="min-w-0 text-[13px] ${val ? "font-medium text-ink" : "text-muted"}">${val ? esc(val) : "—"}</dd>
    </div>`).join("");
}

function showTypedFallback(msg) {
  document.getElementById("voiceStatusText").textContent = msg;
  const box = document.getElementById("typedDictationBox");
  box.open = true;
  document.getElementById("typedDictation").focus();
}

// Ejemplos para cuando el navegador no tiene micrófono (fechas relativas a hoy)
function ejemploDictado(tipo) {
  const d = new Date();
  d.setDate(d.getDate() + (tipo === "completo" ? 2 : 4));
  const fecha = `${d.getDate()} de ${MONTHS_LONG[d.getMonth()]}`;
  return tipo === "completo"
    ? `Audiencia el ${fecha} a las 10:00 a.m. en el Segundo Juzgado Civil, cliente Constructora Caribe contra Banco Nacional.`
    : `Tengo audiencia el ${fecha} a las 3 en el Tribunal de Tierras, cliente María López.`;
}

function simulateDictation(tipo) {
  const texto = ejemploDictado(tipo);
  document.getElementById("voiceTranscriptPreview").textContent = `“${texto}”`;
  processDictation(texto);
}

// Dictado escrito: útil si el micrófono no está disponible durante la demo
function submitTypedDictation() {
  const box = document.getElementById("typedDictation");
  const texto = box.value.trim();
  if (texto.length < 6) {
    showToast("Escribe el dictado de la audiencia.");
    return;
  }
  cancelVoice();
  document.getElementById("voiceTranscriptPreview").textContent = `“${texto}”`;
  processDictation(texto);
}

async function processDictation(texto) {
  const postponeId = editingHearingId;
  document.getElementById("voiceStatusText").textContent = "Interpretando el dictado…";

  const seq = dictationSeq;
  const started = Date.now();
  const r = await interpretarDictado(texto, { soloFechaHora: Boolean(postponeId) });
  // Pausa mínima para que se lea el estado en pantalla
  const wait = Math.max(0, 700 - (Date.now() - started));
  await new Promise(res => setTimeout(res, wait));
  if (seq !== dictationSeq) return; // se cerró la ventana mientras se interpretaba
  r.transcript = texto;

  closeVoiceModal();
  editingHearingId = postponeId; // closeVoiceModal no lo borra, pero se asegura

  // El motor (Gemini o intérprete local) solo se menciona en la configuración técnica
  const tecnico = document.body.classList.contains("tech-mode");
  const motor = !tecnico ? "Lexia" : r.motor === "gemini" ? "Gemini" : "el intérprete local";
  const notas = [];
  if (tecnico && r.avisoTecnico) notas.push(r.avisoTecnico);

  if (postponeId) {
    const existing = state.hearings.find(h => h.id === postponeId) || {};
    const faltan = [];
    if (!r.fecha) faltan.push("la nueva fecha");
    if (!r.hora) faltan.push(r.horaAmbigua ? "si la hora es a.m. o p.m." : "la nueva hora");
    if (faltan.length) notas.push(`Falta completar ${listaES(faltan)}.`);
    notas.push("Al confirmar se reprograma la llamada y puedes actualizar el evento en Google Calendar.");
    openReviewModal({
      fecha: r.fecha || existing.fecha,
      hora: r.hora,
      juzgado: existing.juzgado || "",
      cliente: existing.cliente || "",
      contraparte: existing.contraparte || "",
      transcript: texto
    }, notas.join(" "), null, motor);
    return;
  }

  const faltan = [];
  if (!r.fecha) faltan.push("la fecha");
  if (!r.hora) faltan.push(r.horaAmbigua ? "si la hora es a.m. o p.m." : "la hora");
  if (!r.juzgado) faltan.push("el juzgado");
  if (!r.cliente) faltan.push("el cliente");
  if (!r.contraparte) faltan.push("la contraparte");
  if (faltan.length) notas.push(`Falta completar ${listaES(faltan)}.`);

  openReviewModal(r, notas.join(" ") || null, null, motor);
}

function listaES(items) {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

function openManualModal() {
  editingHearingId = null;
  currentOrigin = "manual";
  openReviewModal({ fecha: "", hora: "", juzgado: "", cliente: "", contraparte: "" }, null, "Nueva audiencia");
}

function openReviewModal(data, warningMsg = null, customTitle = null, motor = null) {
  document.getElementById("reviewModalTitle").textContent = customTitle || (editingHearingId ? "Aplazar audiencia" : "Revisar audiencia");
  document.getElementById("reviewModalSub").textContent = currentOrigin === "manual"
    ? "Completa los datos de la audiencia. Nada se guarda hasta que confirmes."
    : currentOrigin === "edicion"
      ? "Cambia la fecha y la hora. Al confirmar se reprograma la alerta y se mueve el evento en Google Calendar."
      : `Esto es lo que entendió ${motor || "Lexia"} del dictado. Revísalo antes de guardar.`;

  // Aplazamiento: se recuerda la fecha anterior para mostrarla y para no
  // confirmar si no cambió nada
  const prev = editingHearingId ? state.hearings.find(x => x.id === editingHearingId) : null;
  postponeOriginal = prev ? { fecha: prev.fecha, hora: prev.hora } : null;
  const prevBox = document.getElementById("reviewPrevious");
  prevBox.innerHTML = prev
    ? `Fecha actual: <span class="font-medium text-ink-2">${formatDateLong(prev.fecha)}, ${formatTime12(prev.hora)}</span>`
    : "";
  prevBox.classList.toggle("hidden", !prev);
  const tr = document.getElementById("reviewTranscript");
  tr.textContent = data.transcript ? `Dictado: “${data.transcript}”` : "";
  tr.classList.toggle("hidden", !data.transcript);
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

  const unchanged = Boolean(postponeOriginal) &&
    document.getElementById("fFecha").value === postponeOriginal.fecha &&
    document.getElementById("fHora").value === postponeOriginal.hora;
  document.getElementById("btnConfirmHearing").disabled = !allFilled || isPast || unchanged;
}

function confirmHearing(e) {
  e.preventDefault();
  const fecha = document.getElementById("fFecha").value;
  const hora = document.getElementById("fHora").value;
  const juzgado = document.getElementById("fJuzgado").value.trim();
  const cliente = document.getElementById("fCliente").value.trim();
  const contraparte = document.getElementById("fContraparte").value.trim();

  let h;
  const postponed = Boolean(editingHearingId);
  if (postponed) {
    h = state.hearings.find(x => x.id === editingHearingId);
    if (h) {
      Object.assign(h, { fecha, hora, juzgado, cliente, contraparte });
      h.calendarSynced = false;
      delete h.alertaLanzada; // con la nueva fecha se vuelve a alertar
      h.alertDetail = `Reprogramada ${leadAntes()} por aplazamiento`;
    }
  } else {
    h = {
      id: "AUD-" + Math.floor(200 + Math.random() * 800),
      fecha, hora, juzgado, cliente, contraparte,
      origen: currentOrigin,
      calendarSynced: false,
      alertStatus: "pendiente",
      alertDetail: `Programada ${leadAntes()}`
    };
    state.hearings.unshift(h);
  }

  const baseMsg = postponed ? "Audiencia aplazada. La llamada se reprogramó." : "Audiencia confirmada.";
  saveState();
  closeReviewModal();
  renderAll();
  if (!h) return;
  notifyHearingSaved(h, postponed);
  // Si la audiencia ya está dentro de la anticipación, la alerta sale enseguida
  setTimeout(checkDueAlerts, 2500);

  // Google Calendar: con la cuenta vinculada se crea o se mueve el evento por la API;
  // sin vincular, se abre el evento ya lleno. Se llama dentro del clic de "Confirmar".
  if (gcalLinked()) showToast(`${baseMsg} Guardando en Google Calendar…`, 8000);
  syncHearingToCalendar(h, { postponed, nuevo: !postponed }).then(calMsg => {
    saveState();
    renderAll();
    showToast(`${baseMsg} ${calMsg}`, 4500);
  });
}


// ==================== EP-03: PROBAR ALERTA (DEMO) ====================
// Solo para presentaciones: muestra en un teléfono lo que recibe la abogada.
function escTarget() {
  return state.hearings.find(h => h.id === escTargetId) || upcomingHearings()[0] || state.hearings[0];
}

// La prueba recorre la escalada real: si las alertas al celular (ntfy) están
// activas, cada paso envía una notificación de verdad y espera la confirmación.
let escRun = null;

// ---- Alerta automática: cuando una audiencia entra en las horas de anticipación ----
const ALERT_CHECK_MS = 30 * 1000;

function hearingDate(h) {
  const [y, m, d] = h.fecha.split("-").map(Number);
  const [hh, mm] = (h.hora || "00:00").split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm);
}
function modalOpen(id) {
  const el = document.getElementById(id);
  return el && !el.classList.contains("hidden");
}
// Revisa las audiencias pendientes: la que falte la anticipación configurada
// (2 h por defecto) o menos, y no haya empezado, dispara la alerta una sola vez.
function checkDueAlerts() {
  if (!state.authenticated || escRun) return;
  if (["escalationModal", "voiceModal", "reviewModal"].some(modalOpen)) return;
  const now = Date.now();
  const lead = state.leadTimeHours * 60 * 60 * 1000;
  const due = upcomingHearings().find(h => {
    const falta = hearingDate(h) - now;
    return !h.alertaLanzada && falta > 0 && falta <= lead;
  });
  if (!due) return;
  due.alertaLanzada = true;
  saveState();
  openEscalationSimulator(due.id, { auto: true });
}
setInterval(checkDueAlerts, ALERT_CHECK_MS);

function faltaTexto(h) {
  const min = Math.max(1, Math.round((hearingDate(h) - Date.now()) / 60000));
  if (min < 60) return `${min} min`;
  const hrs = Math.floor(min / 60), resto = min % 60;
  return resto ? `${hrs} h ${resto} min` : `${hrs} h`;
}

function openEscalationSimulator(targetId = null, { auto = false } = {}) {
  const next = (targetId && state.hearings.find(h => h.id === targetId)) || upcomingHearings()[0] || state.hearings[0];
  if (!next) {
    showToast("No hay audiencias para probar la alerta.");
    return;
  }
  escStop();
  escTargetId = next.id;
  escRun = { id: randomId(6), real: ntfyReady(), stage: null, timer: null, tick: null, deadline: 0, sent: "", error: "" };
  if (escRun.real) {
    const runId = escRun.id;
    escRun.es = ntfyListen(msg => {
      const ack = parseConfirm(msg);
      if (ack && escRun && ack.runId === runId) escConfirm(ack.canal, true);
    });
    escRun.tick = setInterval(escUpdateLive, 500);
  }
  document.getElementById("escTitle").innerHTML = auto
    ? "Alerta de audiencia"
    : `Probar alerta <span class="text-xs font-medium text-muted border border-line rounded px-1.5 py-px">Demo</span>`;
  document.getElementById("escSubtitle").textContent = auto
    ? `Faltan ${faltaTexto(next)} para la audiencia. Lexia está llamando para pedir confirmación${escRun.real ? " y la alerta llegó al celular" : ""}.`
    : escRun.real
    ? `Las alertas llegan de verdad al celular por ntfy. Tiempos acortados para la demo: ${ESC_DEMO_SECONDS.call2} s, ${ESC_DEMO_SECONDS.sms} s y ${ESC_DEMO_SECONDS.backup} s.`
    : "Modo simulado. Activa las alertas al celular en Ajustes para recibirlas de verdad.";
  callAudioUsed = false;
  document.getElementById("escalationModal").classList.remove("hidden");
  escGo("call1");
}

function closeEscalationSimulator() {
  const wasRunning = escRun && escRun.real && !["backup", "done"].includes(escRun.stage);
  escStop();
  document.getElementById("escalationModal").classList.add("hidden");
  if (wasRunning) showToast("Prueba de alerta detenida.");
}

function escStop() {
  stopCallVoice();
  if (!escRun) return;
  clearTimeout(escRun.timer);
  clearInterval(escRun.tick);
  if (escRun.es) escRun.es.close();
  escRun = null;
}

const ESC_NEXT = { call1: "call2", call2: "sms", sms: "backup" };

// Avanza a un paso: lo dibuja, envía la notificación real y programa el siguiente
function escGo(stage) {
  if (!escRun) return;
  clearTimeout(escRun.timer);
  escRun.stage = stage;
  const h = escTarget();

  stopCallVoice(); // el audio solo suena al pulsar "Escuchar la llamada"
  if (stage === "call1" || stage === "call2") escRenderCall(stage === "call2");
  else if (stage === "sms") escRenderSMS();
  else if (stage === "backup") escRenderBackup();

  if (!escRun || !escRun.real) return;

  const sendBackup = stage !== "backup" || state.backupContact;
  if (sendBackup) escSend(stage, h);

  const next = ESC_NEXT[stage];
  if (next) {
    const secs = ESC_DEMO_SECONDS[next];
    escRun.deadline = Date.now() + secs * 1000;
    escRun.timer = setTimeout(() => escGo(next), secs * 1000);
  } else {
    // Último paso: ya no se esperan confirmaciones
    escRun.deadline = 0;
    clearInterval(escRun.tick);
    if (escRun.es) escRun.es.close();
    escRun.es = null;
  }
  escUpdateLive();
}

async function escSend(stage, h) {
  const run = escRun;
  const payload = ntfyMessageFor(stage, h, run.id);
  run.sent = "Enviando al celular…";
  run.error = "";
  escUpdateLive();
  try {
    await ntfyPublish(payload);
    run.sent = stage === "backup" ? "Aviso enviado al celular del respaldo." : "Notificación enviada a tu celular.";
  } catch (e) {
    run.error = `No se pudo enviar por ntfy: ${e.message}`;
  }
  if (escRun === run) escUpdateLive();
}

function escUpdateLive() {
  const el = document.getElementById("escLive");
  if (!el || !escRun || !escRun.real) return;
  if (escRun.error) {
    el.innerHTML = `<span class="text-alarm-600">${esc(escRun.error)}</span>`;
    return;
  }
  let txt = escRun.sent;
  if (escRun.deadline) {
    const s = Math.max(0, Math.ceil((escRun.deadline - Date.now()) / 1000));
    txt += ` Esperando confirmación · siguiente paso en ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
  el.innerHTML = `<span class="inline-block w-2 h-2 rounded-full bg-moss-500 mr-1.5 align-middle"></span>${esc(txt)}`;
}

const CONFIRM_DETAIL = {
  llamada: ["Confirmó con la tecla 1 durante la llamada", "Confirmó desde la notificación en el celular"],
  llamada2: ["Confirmó con la tecla 1 en el segundo intento", "Confirmó desde el segundo aviso en el celular"],
  sms: ["Confirmó desde el enlace del SMS", "Confirmó desde el enlace del aviso en el celular"],
};

// Confirmación: local (botones de la pantalla) o remota (desde el celular)
// Confirmar la asistencia directamente desde la agenda (sin esperar la llamada)
function confirmFromAgenda(id) {
  const h = state.hearings.find(x => x.id === id);
  if (!h || h.alertStatus !== "pendiente") return;
  h.alertStatus = "confirmada";
  h.alertDetail = "Confirmó desde la agenda";
  saveState();
  renderAll();
  notifyHearingConfirmed(h);
  const msg = "Audiencia confirmada. Ya no se hará la llamada; la verás en el historial.";
  showToast(msg, 4500);
  // Es un clic: si el permiso de Google venció, se puede renovar
  if (gcalLinked()) {
    gcalSaveHearing(h)
      .then(() => { saveState(); renderAll(); showToast(`${msg} Se marcó en Google Calendar.`, 4500); })
      .catch(e => console.warn("No se actualizó Google Calendar:", e.message));
  }
}

function escConfirm(canal, remoto = false) {
  const h = escTarget();
  if (h && h.alertStatus === "pendiente") {
    h.alertStatus = "confirmada";
    h.alertDetail = (CONFIRM_DETAIL[canal] || CONFIRM_DETAIL.llamada)[remoto ? 1 : 0];
    saveState();
    renderAll();
  }
  const enLlamada = escRun && (escRun.stage === "call1" || escRun.stage === "call2");
  escStop();
  if (enLlamada && callAudioUsed) speakCall(CALL_THANKS);
  document.getElementById("escalationModal").classList.add("hidden");
  const msg = remoto ? "Audiencia confirmada desde el celular." : "Audiencia confirmada.";
  showToast(msg, remoto ? 4500 : 2800);
  gcalUpdateStatus(h).then(ok => { if (ok) showToast(`${msg} Se marcó en Google Calendar.`, 4500); });
}

// ---- Teléfono ----
const LOGO = (cls) => `<svg class="${cls}" viewBox="0 0 124 44" role="img" aria-label="Lexia"><use href="#lexia-logo"/></svg>`;

function phone(inner, { dark = false, clock = "7:00" } = {}) {
  return `
    <div class="w-[224px] h-[452px] rounded-[34px] bg-[#1B1718] p-[8px] mx-auto shrink-0">
      <div class="h-full rounded-[27px] overflow-hidden flex flex-col ${dark ? "bg-wine-950 text-white" : "bg-white text-ink"}">
        <div class="relative h-8 shrink-0 flex items-center justify-between px-6 text-[11px] font-semibold">
          <span class="num">${clock}</span>
          <span class="absolute left-1/2 -translate-x-1/2 top-1.5 w-[70px] h-[20px] rounded-full bg-black"></span>
          <span class="flex items-center gap-1">
            <svg width="14" height="9" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="2" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
            <svg width="20" height="10" viewBox="0 0 27 13" fill="none"><rect x=".5" y=".5" width="23" height="12" rx="3.5" stroke="currentColor" opacity=".45"/><rect x="2.5" y="2.5" width="19" height="8" rx="2" fill="currentColor"/></svg>
          </span>
        </div>
        ${inner}
      </div>
    </div>`;
}

function smsScreen(bubbles, stamp = "7:12 a.m.") {
  return `
    <div class="bg-hush border-b border-line pb-2.5 pt-1 flex flex-col items-center shrink-0">
      <span class="w-9 h-9 rounded-full bg-wine-700 text-white flex items-center justify-center font-brand font-bold">L</span>
      <span class="text-[12px] font-semibold mt-1">Lexia</span>
    </div>
    <div class="flex-1 px-3 py-3 text-[12px] leading-snug space-y-1.5 overflow-hidden">
      <p class="text-center text-[10px] text-muted mb-2">Hoy, ${stamp}</p>
      ${bubbles.map(b => `<div class="max-w-[88%] rounded-2xl rounded-tl-md px-3 py-2 ${b.muted ? "bg-[#ECECEE] text-ink-2" : "bg-[#ECECEE] text-ink"}">${b.html}</div>`).join("")}
    </div>
    <div class="mx-3 mb-4 rounded-full border border-line px-3 py-1.5 text-[11px] text-muted shrink-0">Mensaje de texto</div>`;
}

// Bloque común: paso, título, teléfono y acciones
// ---- Voz de la llamada: síntesis de voz del navegador (gratis, sin servicios) ----
// Solo suena al pulsar "Escuchar la llamada". Se elige la voz más natural
// disponible: las "Natural" de Microsoft Edge, luego las de Google en Chrome.
const CALL_VOICE_NAME_KEY = "lexia_voz_llamada";
let callVoiceSeq = 0;
let callPlaying = false;
let callAudioUsed = false; // se escuchó la llamada en esta alerta

function spanishVoices() {
  if (!("speechSynthesis" in window)) return [];
  const pref = ["es-DO", "es-US", "es-MX", "es-419", "es-CO", "es-AR", "es-ES"];
  const score = v => {
    const i = pref.indexOf(v.lang.replace("_", "-"));
    let s = i === -1 ? 10 : i;
    if (/natural|neural/i.test(v.name)) s -= 100;
    else if (/online/i.test(v.name)) s -= 80;
    else if (/google/i.test(v.name)) s -= 60;
    return s;
  };
  return speechSynthesis.getVoices()
    .filter(v => /^es([-_]|$)/i.test(v.lang))
    .sort((a, b) => score(a) - score(b));
}
function pickSpanishVoice() {
  const voices = spanishVoices();
  const saved = localStorage.getItem(CALL_VOICE_NAME_KEY);
  return voices.find(v => v.name === saved) || voices[0] || null;
}
function spokenTime(hhmm) {
  const [H, M] = String(hhmm).split(":").map(Number);
  const h12 = H % 12 || 12;
  const base = h12 === 1 ? "a la una" : `a las ${h12}`;
  const min = !M ? "" : M === 15 ? " y cuarto" : M === 30 ? " y media" : ` y ${M}`;
  const part = H < 12 ? "de la mañana" : H < 13 ? "del mediodía" : H < 19 ? "de la tarde" : "de la noche";
  return `${base}${min} ${part}`;
}
function spokenText(str) {
  return String(str || "")
    .replace(/\bD\.\s?N\.?/g, "Distrito Nacional")
    .replace(/\bS\.\s?R\.\s?L\.?/gi, "S R L")
    .replace(/\bS\.\s?A\.?(?=[\s,]|$)/g, "S A")
    .replace(/\bLcda\.?/gi, "licenciada")
    .replace(/\bLcdo\.?/gi, "licenciado")
    .replace(/\bLic\./gi, "licenciado")
    .replace(/\bc\/\s?/gi, "contra ")
    .replace(/\bvs\.?\s/gi, "contra ");
}
// Cada frase lleva su propio tono y velocidad para que no suene plano:
// saludo más alto y ágil, datos más pausados, pedido final con énfasis.
function callScript(h, second = false) {
  return [
    second
      ? { t: "Hola de nuevo. Le volvemos a llamar de Lexia Legal.", pitch: 1.12, rate: 1.02 }
      : { t: "¡Hola! Le llamamos de Lexia Legal.", pitch: 1.15, rate: 1.02 },
    { t: `Le recordamos que ${hearingDayFromCall(h)} tiene una audiencia, ${spokenTime(h.hora)},`, pitch: 1.04, rate: 0.97 },
    { t: `en ${spokenText(h.juzgado)}.`, pitch: 0.98, rate: 0.94 },
    { t: `Su cliente es ${spokenText(h.cliente)}.`, pitch: 1.03, rate: 0.96 },
    { t: "Para confirmar su asistencia, por favor, presione la tecla uno.", pitch: 1.1, rate: 0.95 },
  ];
}
const CALL_THANKS = [
  { t: "¡Perfecto!", pitch: 1.2, rate: 1.02 },
  { t: "Su asistencia quedó confirmada. Que le vaya muy bien en la audiencia.", pitch: 1.08, rate: 0.98 },
];

function stopCallVoice() {
  callVoiceSeq++;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  callPlaying = false;
  syncPlayButton();
}
// Habla frase por frase (Chrome corta los textos largos a mitad).
function speakCall(frases) {
  stopCallVoice();
  if (!("speechSynthesis" in window)) {
    showToast("Este navegador no puede leer la llamada en voz alta.", 4000, "error");
    return;
  }
  const seq = callVoiceSeq;
  callPlaying = true;
  syncPlayButton();
  setTimeout(() => {
    if (seq !== callVoiceSeq) return;
    const voice = pickSpanishVoice();
    const natural = voice && /natural|neural|online/i.test(voice.name);
    if (speechSynthesis.paused) speechSynthesis.resume();
    frases.forEach((f, i) => {
      const u = new SpeechSynthesisUtterance(f.t);
      u.lang = voice ? voice.lang : "es-US";
      if (voice) u.voice = voice;
      // Las voces naturales ya entonan bien: solo se ajusta un poco el ritmo
      u.pitch = natural ? 1 + (f.pitch - 1) / 3 : f.pitch;
      u.rate = f.rate;
      if (i === frases.length - 1) {
        u.onend = u.onerror = () => {
          if (seq !== callVoiceSeq) return;
          callPlaying = false;
          syncPlayButton();
        };
      }
      speechSynthesis.speak(u);
    });
  }, 80);
}
function syncPlayButton() {
  const b = document.getElementById("escPlayBtn");
  if (!b) return;
  b.setAttribute("aria-pressed", callPlaying ? "true" : "false");
  b.innerHTML = callPlaying
    ? `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>Detener audio`
    : `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z"/></svg>Escuchar la llamada`;
}
function toggleCallAudio() {
  if (callPlaying) {
    stopCallVoice();
    return;
  }
  callAudioUsed = true;
  speakCall(callScript(escTarget(), escRun?.stage === "call2"));
}

// Selector de voz (configuración técnica)
function populateVoiceSelect() {
  const sel = document.getElementById("voiceSelect");
  if (!sel) return;
  const voices = spanishVoices();
  if (!voices.length) {
    sel.innerHTML = `<option value="">Este navegador no tiene voces en español</option>`;
    sel.disabled = true;
    return;
  }
  sel.disabled = false;
  const actual = pickSpanishVoice();
  sel.innerHTML = voices.map((v, i) =>
    `<option value="${esc(v.name)}" ${actual && v.name === actual.name ? "selected" : ""}>${esc(v.name)} (${esc(v.lang)})${i === 0 ? " · recomendada" : ""}</option>`).join("");
}
function saveCallVoice() {
  const name = document.getElementById("voiceSelect").value;
  if (name) localStorage.setItem(CALL_VOICE_NAME_KEY, name);
  testCallVoice();
}
function testCallVoice() {
  speakCall([{ t: "¡Hola! Así suena la llamada de Lexia Legal.", pitch: 1.12, rate: 1 }]);
}
if ("speechSynthesis" in window) {
  speechSynthesis.getVoices(); // precarga las voces
  speechSynthesis.addEventListener?.("voiceschanged", populateVoiceSelect);
}

function escRender({ step, total = 3, title, caption = "", device, actions }) {
  document.getElementById("escCard").innerHTML = `
    <div class="w-full flex flex-col md:flex-row md:items-center gap-5 md:gap-7">
      <div class="shrink-0 order-2 md:order-1">${device}</div>
      <div class="flex-1 min-w-0 order-1 md:order-2 text-center md:text-left">
        <p class="text-[13px] text-muted">Paso ${step} de ${total}</p>
        <h4 class="text-lg font-semibold tracking-tight mt-0.5">${title}</h4>
        ${caption ? `<p class="text-[13px] text-muted mt-1">${caption}</p>` : ""}
        <p id="escLive" class="mt-3 text-[13px] text-ink-2 min-h-[20px]"></p>
        <div class="mt-3 flex flex-wrap justify-center md:justify-start gap-2">${actions}</div>
      </div>
    </div>`;
}

function escRenderCall(second = false) {
  const h = escTarget();
  const hangup = second ? "escGo('sms')" : "escGo('call2')";
  const canal = second ? "llamada2" : "llamada";
  renderLadder("ladderEsc", second ? { active: 1, done: [0] } : { active: 0 });
  const keys = [1, 2, 3, 4, 5, 6].map(k => k === 1
    ? `<button onclick="escConfirm('${canal}')" aria-label="Tecla 1: confirmar" class="w-10 h-10 mx-auto rounded-full bg-ochre-400 hover:bg-[#DCAD55] text-wine-950 text-lg font-semibold ring-call transition-colors">1</button>`
    : `<span class="w-10 h-10 mx-auto rounded-full bg-white/10 text-white/80 text-lg flex items-center justify-center">${k}</span>`).join("");
  escRender({
    step: 1,
    title: second ? "Segundo intento de llamada" : `Llamada ${alertMoment(h).texto}`,
    caption: second ? "No contestó o colgó sin confirmar: Lexia vuelve a llamar." : "Al contestar, Lexia lee los datos y pide confirmar con la tecla 1.",
    device: phone(`
      <div class="flex-1 flex flex-col items-center px-4 pt-3 pb-4 text-center">
        <p class="text-[11px] text-white/55">En llamada</p>
        ${LOGO("h-7 w-auto text-white mt-1")}
        <p class="text-[12px] text-white/70">Alerta de audiencia</p>
        <div class="w-full mt-3 rounded-lg bg-white/[.06] border border-white/10 px-3 py-2.5 text-left text-[12px] leading-snug">
          <p class="font-semibold">${capitalize(hearingDayFromCall(h))} a las ${formatTime12(h.hora)}</p>
          <p class="text-white/75">${esc(h.juzgado)}</p>
          <p class="text-white/75">Cliente: ${esc(h.cliente)}</p>
        </div>
        <p class="mt-3 text-[12px] font-semibold text-ochre-400">Presione 1 para confirmar</p>
        <div class="grid grid-cols-3 gap-y-2 gap-x-3 mt-2.5 w-[168px]">${keys}</div>
        <button onclick="${hangup}" aria-label="Colgar sin confirmar" class="mt-auto w-12 h-12 rounded-full bg-alarm-600 hover:bg-[#C4321F] flex items-center justify-center transition-colors">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(135deg)"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
        </button>
      </div>`, { dark: true, clock: alertTime(h.hora).replace(/ [ap]\.m\.$/, "") }),
    actions: `
      <button id="escPlayBtn" onclick="toggleCallAudio()" class="btn btn-line gap-2"></button>
      <button onclick="escConfirm('${canal}')" class="btn btn-primary">Presiona 1 y confirma</button>
      <button onclick="${hangup}" class="btn btn-line">No contesta</button>`
  });
  syncPlayButton();
}

function escRenderSMS() {
  const h = escTarget();
  renderLadder("ladderEsc", { active: 2, done: [0, 1] });
  escRender({
    step: 2,
    title: "Segundo intento sin respuesta: llega un SMS",
    caption: "El enlace del mensaje también confirma la audiencia.",
    device: phone(smsScreen([
      { html: "No confirmaste la llamada de alerta." },
      { html: `Audiencia hoy, ${formatTime12(h.hora)}<br>${esc(h.juzgado)}<br>Cliente: ${esc(h.cliente)}<br><button onclick="escConfirm('sms')" class="mt-1.5 font-semibold text-wine-700 underline underline-offset-2">lexia.app/c/7KQ2</button>` },
      { html: "Si no confirmas en 15 minutos avisaremos a tu contacto de respaldo.", muted: true },
    ]), { clock: "7:12" }),
    actions: `
      <button onclick="escConfirm('sms')" class="btn btn-primary">Abre el enlace y confirma</button>
      <button onclick="escGo('backup')" class="btn btn-line">Pasan 15 minutos</button>`
  });
}

function escRenderBackup() {
  const h = escTarget();
  const hasBackup = Boolean(state.backupContact);
  const backupName = hasBackup ? state.backupContact.name : "";

  if (h && h.alertStatus === "pendiente") {
    h.alertStatus = hasBackup ? "escalada" : "fallida";
    gcalUpdateStatus(h);
    h.alertDetail = hasBackup
      ? `Sin confirmar 15 min después del SMS; se avisó a ${backupName}${escRun && escRun.real ? " por ntfy" : ""}`
      : "Sin confirmar y sin contacto de respaldo registrado";
    saveState();
    renderAll();
  }
  renderLadder("ladderEsc", { active: hasBackup ? 3 : 4, done: [0, 1, 2] });

  const device = hasBackup
    ? phone(smsScreen([
        { html: `La Lcda. Martínez no ha confirmado su audiencia de hoy a las ${formatTime12(h.hora)} en ${esc(h.juzgado)}.` },
        { html: "Por favor, localícela. También le estamos llamando a este número." },
      ], "7:27 a.m."), { clock: "7:27" })
    : `<div class="w-[224px] mx-auto rounded-md border border-line px-4 py-5 text-sm text-ink-2 text-center">No hay contacto de respaldo registrado. La alerta queda como fallida en el historial.</div>`;

  escRender({
    step: 3,
    title: hasBackup ? "Se avisa al contacto de respaldo" : "Nadie confirmó la alerta",
    caption: hasBackup ? `Teléfono de ${esc(backupName)}, ${esc(state.backupContact.phone)}` : "",
    device,
    actions: `
      <button onclick="closeEscalationSimulator(); switchTab('historial');" class="btn btn-primary">Ver en el historial</button>
      <button onclick="closeEscalationSimulator()" class="btn btn-line">Cerrar</button>`
  });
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
    <div id="hist-${h.id}" class="px-4 py-3.5 grid gap-1 md:gap-4 md:grid-cols-[150px_minmax(0,1fr)_120px_minmax(0,1fr)] md:items-baseline text-sm">
      <p class="num text-muted text-[13px]">${formatDateES(h.fecha)}, ${formatTime12(h.hora)}</p>
      <div class="min-w-0">
        <p class="font-medium">${esc(h.juzgado)}</p>
        <p class="text-[13px] text-muted">${esc(h.cliente)}</p>
      </div>
      <p class="flex items-center gap-2 font-medium" style="color:${st.color}"><span class="w-2 h-2 rounded-full" style="background:${st.color}"></span>${st.label}</p>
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
  const btnCal = document.getElementById("btnLinkCal");
  const desk = document.getElementById("calStatusDesk");

  const linked = gcalLinked();
  calLabel.innerHTML = linked
    ? `<span class="text-moss-600 font-medium">Vinculado</span> <span class="text-muted break-all">${esc(integ.gcalEmail)}</span>`
    : integ.gcalClientId
      ? `<span class="text-ochre-600 font-medium">Sin vincular.</span> <span class="text-muted">Al confirmar se abre Calendar para guardar el evento a mano.</span>`
      : document.body.classList.contains("tech-mode")
        ? `<span class="text-ochre-600 font-medium">Sin vincular.</span> <span class="text-muted">Primero configura el ID de cliente.</span>`
        : `<span class="text-ochre-600 font-medium">Sin vincular.</span>`;
  btnCal.classList.toggle("hidden", linked);
  btnCal.disabled = !integ.gcalClientId;
  document.getElementById("btnUnlinkCal").classList.toggle("hidden", !linked);
  document.getElementById("gcalClientId").value = integ.gcalClientId;
  document.getElementById("gcalOrigin").textContent = location.origin;
  if (!integ.gcalClientId) document.getElementById("gcalSetup").open = true;
  desk.innerHTML = linked
    ? `<span class="w-2 h-2 rounded-full bg-moss-500"></span><span class="text-ink-2">Google Calendar vinculado</span>`
    : `<span class="w-2 h-2 rounded-full bg-ochre-500"></span><span class="text-ink-2">Google Calendar sin vincular</span>`;

  document.getElementById("leadTimeSelect").value = String(state.leadTimeHours);
  syncGeminiUI();
  syncNtfyUI();
  document.getElementById("noBackupBanner").classList.toggle("hidden", Boolean(state.backupContact && state.backupContact.phone));
}

// "Agregar a Google Calendar" en la agenda
function addToGoogleCalendar(id) {
  const h = state.hearings.find(x => x.id === id);
  if (!h) return;
  if (gcalLinked()) showToast("Guardando en Google Calendar…", 8000);
  syncHearingToCalendar(h).then(msg => {
    saveState();
    renderAll();
    if (!h.calendarSynced && !gcalLinked()) msg = "El navegador bloqueó la ventana. Permite las ventanas emergentes.";
    showToast(msg, 4500);
  });
}

function updateLeadTime() {
  state.leadTimeHours = parseInt(document.getElementById("leadTimeSelect").value, 10);
  state.hearings.forEach(h => {
    if (h.alertStatus === "pendiente") h.alertDetail = `Programada ${leadAntes()}`;
  });
  saveState();
  renderAll();
  showToast(`Las llamadas pendientes ahora son ${leadAntes()}.`);
  setTimeout(checkDueAlerts, 2500); // las que ya entraron en la nueva anticipación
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

// Solo para la demo: vuelve a los datos de ejemplo sin cerrar la sesión
function resetDemo() {
  state = JSON.parse(JSON.stringify(defaultState));
  state.authenticated = true;
  saveState();
  document.getElementById("backupName").value = state.backupContact.name;
  document.getElementById("backupPhone").value = state.backupContact.phone;
  renderAll();
  switchTab("agenda");
  showToast("Datos de la demo restablecidos.");
}

function clearBackupContact() {
  state.backupContact = null;
  document.getElementById("backupName").value = "";
  document.getElementById("backupPhone").value = "";
  saveState();
  syncConfigUI();
  showToast("Contacto de respaldo eliminado.");
}

// ==================== AJUSTES: GEMINI ====================
function syncGeminiUI() {
  const st = document.getElementById("geminiStatus");
  if (!st) return;
  document.getElementById("geminiKey").value = integ.geminiKey;
  document.getElementById("geminiModel").value = integ.geminiModel || GEMINI_DEFAULT_MODEL;
  st.innerHTML = integ.geminiKey
    ? `<span class="text-moss-600 font-medium">Activo.</span> <span class="text-muted">El dictado se envía a Gemini.</span>`
    : `<span class="text-ochre-600 font-medium">Sin clave.</span> <span class="text-muted">Se usa el intérprete local.</span>`;
}

function saveGeminiSettings() {
  integ.geminiKey = document.getElementById("geminiKey").value.trim();
  integ.geminiModel = document.getElementById("geminiModel").value.trim() || GEMINI_DEFAULT_MODEL;
  saveIntegrations();
  syncGeminiUI();
  showToast(integ.geminiKey ? "Clave de Gemini guardada." : "Sin clave: se usará el intérprete local.");
}

async function testGemini() {
  saveGeminiSettings();
  if (!integ.geminiKey) return;
  const btn = document.getElementById("btnTestGemini");
  btn.disabled = true;
  btn.textContent = "Probando…";
  try {
    const r = await interpretarConGemini(ejemploDictado("completo"));
    const otro = r.modelo !== (integ.geminiModel || GEMINI_DEFAULT_MODEL) ? ` (con ${r.modelo}, porque el elegido estaba saturado)` : "";
    showToast(`Gemini respondió${otro}: ${formatDateES(r.fecha)}, ${formatTime12(r.hora)}, ${r.cliente}.`, otro ? 6000 : 3500);
  } catch (e) {
    showToast(`Gemini no respondió: ${e.name === "AbortError" ? "tiempo agotado" : e.message}.`, 7000, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Probar";
  }
}

function clearGeminiKey() {
  integ.geminiKey = "";
  saveIntegrations();
  syncGeminiUI();
  showToast("Clave de Gemini eliminada.");
}

// ==================== AJUSTES: ALERTAS AL CELULAR (ntfy) ====================
function syncNtfyUI() {
  const cb = document.getElementById("ntfyEnabled");
  if (!cb) return;
  cb.checked = Boolean(integ.ntfyEnabled);
  document.getElementById("ntfyTopicLabel").textContent = integ.ntfyTopic;
  document.getElementById("ntfyBackupLabel").textContent = ntfyBackupTopic();
}

function toggleNtfy() {
  integ.ntfyEnabled = document.getElementById("ntfyEnabled").checked;
  saveIntegrations();
  showToast(integ.ntfyEnabled
    ? "Probar alerta enviará notificaciones reales al celular."
    : "Probar alerta queda en modo simulado.");
}

async function copyNtfyTopic(quien) {
  const topic = quien === "respaldo" ? ntfyBackupTopic() : integ.ntfyTopic;
  try {
    await navigator.clipboard.writeText(topic);
    showToast("Tema copiado.");
  } catch (e) {
    showToast(`Tema: ${topic}`, 5000);
  }
}

function newNtfyTopic() {
  integ.ntfyTopic = "lexia-" + randomId(10);
  saveIntegrations();
  syncNtfyUI();
  showToast("Temas nuevos generados. Vuelve a suscribirte en los celulares.");
}

async function testNtfy() {
  const btn = document.getElementById("btnTestNtfy");
  btn.disabled = true;
  try {
    await ntfyPublish({
      topic: integ.ntfyTopic,
      title: "Lexia · Prueba",
      message: "Si ves esto, las alertas de Lexia llegan a este celular.",
      priority: 4,
    });
    await ntfyPublish({
      topic: ntfyBackupTopic(),
      title: "Lexia · Prueba del contacto de respaldo",
      message: "Este celular recibirá los avisos si la abogada no confirma una audiencia.",
      priority: 4,
    });
    // Si la prueba llegó, se activan las alertas reales (antes había que marcar la casilla aparte)
    if (!integ.ntfyEnabled) {
      integ.ntfyEnabled = true;
      saveIntegrations();
      syncNtfyUI();
      showToast("Notificaciones de prueba enviadas. Las alertas al celular quedaron activadas.", 5000);
    } else {
      showToast("Notificaciones de prueba enviadas a ambos temas.");
    }
  } catch (e) {
    showToast(`No se pudo enviar: ${e.message}`, 6000, "error");
  } finally {
    btn.disabled = false;
  }
}

// ==================== ESCALERA HORIZONTAL (pie de la Agenda) ====================
function renderLadderStrip() {
  document.querySelectorAll(".leadLabel").forEach(s => (s.textContent = leadAntes()));
  const el = document.getElementById("ladderAgenda");
  if (!el) return;
  el.innerHTML = LADDER.map((s, i) => `
    <li class="relative lg:pr-5">
      <div class="flex items-center gap-2">
        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${s.tone}"></span>
        <span class="num text-xs text-muted">${s.when()}</span>
        ${i < LADDER.length - 1 ? `<span class="hidden lg:block flex-1 h-px bg-line ml-1"></span>` : ""}
      </div>
      <p class="text-sm font-semibold mt-2">${s.title}</p>
      <p class="text-[13px] text-muted mt-0.5 leading-snug">${s.desc}</p>
    </li>`).join("");
}

// ==================== MINI CALENDARIO DEL MES ====================
const MINI_DAY_ORDER = ["pendiente", "fallida", "escalada", "confirmada"];
const MINI_DAY_STYLE = {
  pendiente: "bg-wine-700 text-white hover:bg-wine-600",
  fallida: "bg-alarm-600 text-white hover:brightness-110",
  escalada: "bg-ochre-500 text-white hover:brightness-110",
  confirmada: "bg-moss-500 text-white hover:bg-moss-600",
};
function renderMiniCal() {
  const box = document.getElementById("miniCal");
  if (!box) return;
  const today = parseISODate(todayISO());
  const y = today.getFullYear(), m = today.getMonth();
  document.getElementById("miniCalTitle").textContent = `${capitalize(MONTHS_LONG[m])} ${y}`;

  const first = new Date(y, m, 1);
  const lead = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const byDay = {};
  state.hearings.forEach(h => { (byDay[h.fecha] = byDay[h.fecha] || []).push(h.alertStatus); });

  let cells = WEEK_LETTERS.map(l => `<span class="text-[11px] text-muted text-center pb-1">${l}</span>`).join("");
  cells += Array.from({ length: lead }, () => `<span></span>`).join("");
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = toISO(new Date(y, m, d));
    const isToday = iso === todayISO();
    const has = byDay[iso]?.length || 0;
    // El color del día sigue a la audiencia que más atención pide: pendiente,
    // luego sin confirmar (fallida o escalada) y, si todas se confirmaron, verde.
    const estado = has ? MINI_DAY_ORDER.find(e => byDay[iso].includes(e)) || "pendiente" : null;
    const cls = has
      ? `${MINI_DAY_STYLE[estado]} font-semibold`
      : isToday ? "text-wine-700 font-semibold" : "text-ink-2 hover:bg-hush";
    cells += `<button onclick="switchTab('calendario'); calSelect('${iso}')" class="num w-8 h-8 mx-auto rounded-full text-[13px] flex items-center justify-center transition-colors ${cls}" aria-label="${formatDateLong(iso)}${has ? `, ${has} audiencia${has > 1 ? "s" : ""}` : ""}">${d}</button>`;
  }
  box.innerHTML = `<div class="grid grid-cols-7 gap-y-1">${cells}</div>`;
}

// ==================== CALENDARIO (vista semanal) ====================
const CAL_START = 7;      // 7:00 a.m.
const CAL_END = 19;       // 7:00 p.m.
const HOUR_PX = 38;
const HEARING_MIN = 90;   // duración estimada de una audiencia
const WEEK_LETTERS = ["L", "M", "M", "J", "V", "S", "D"];
let calSelected = parseISODate(todayISO());

function toISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function mondayOf(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

function calSelect(iso) {
  calSelected = parseISODate(iso);
  renderCalendar();
}

function calShiftWeek(dir) {
  calSelected.setDate(calSelected.getDate() + dir * 7);
  renderCalendar();
}

function calGoToday() {
  calSelected = parseISODate(todayISO());
  renderCalendar();
}

function addMinutes(hhmm, mins) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = h * 60 + m + mins;
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

const CAL_EVENT_STYLE = {
  pendiente: "bg-wine-700 text-white",
  confirmada: "bg-moss-100 text-moss-600 border border-moss-500/30",
  escalada: "bg-ochre-100 text-ochre-600 border border-ochre-400/40",
  fallida: "bg-alarm-100 text-alarm-600 border border-alarm-600/20",
};

// Al tocar una cita del calendario se va a su fila: en la Agenda si está
// pendiente, o en el Historial si ya se confirmó, escaló o falló.
function openHearingFromCalendar(id) {
  const h = state.hearings.find(x => x.id === id);
  if (!h) return;
  let rowId;
  if (h.alertStatus === "pendiente") {
    switchTab("agenda");
    rowId = `agenda-${id}`;
  } else {
    switchTab("historial");
    setHistoryFilter("todas");
    rowId = `hist-${id}`;
  }
  const row = document.getElementById(rowId);
  if (!row) return;
  requestAnimationFrame(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    row.classList.remove("row-flash");
    void row.offsetWidth; // reinicia la animación si se toca dos veces
    row.classList.add("row-flash");
  });
}

function renderCalendar() {
  const strip = document.getElementById("calWeekStrip");
  const grid = document.getElementById("calGrid");
  if (!strip || !grid) return;

  const start = mondayOf(calSelected);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const selISO = toISO(calSelected);
  const today = todayISO();

  document.getElementById("calMonthTitle").textContent =
    `${capitalize(MONTHS_LONG[calSelected.getMonth()])} ${calSelected.getFullYear()}`;

  // Tira de la semana
  strip.innerHTML = `<div class="hidden lg:block"></div>` + days.map((d, i) => {
    const iso = toISO(d);
    const isSel = iso === selISO;
    const isToday = iso === today;
    const has = state.hearings.some(h => h.fecha === iso);
    const numCls = isSel
      ? "bg-wine-700 text-white"
      : isToday ? "text-wine-700 font-semibold" : "text-ink";
    return `
      <button onclick="calSelect('${iso}')" class="py-1.5 flex flex-col items-center gap-0.5 lg:border-l lg:border-line hover:bg-hush transition-colors" aria-pressed="${isSel}" aria-label="${formatDateLong(iso)}">
        <span class="text-[11px] text-muted">${WEEK_LETTERS[i]}</span>
        <span class="num w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-medium ${numCls}">${d.getDate()}</span>
        <span class="w-1 h-1 rounded-full ${has ? (isSel ? "bg-wine-700" : "bg-wine-600/60") : "bg-transparent"}"></span>
      </button>`;
  }).join("");

  // Columna de horas
  const height = (CAL_END - CAL_START) * HOUR_PX;
  const hours = Array.from({ length: CAL_END - CAL_START }, (_, i) => CAL_START + i);
  const timeCol = `
    <div class="relative" style="height:${height}px">
      ${hours.map((h, i) => `<span class="num absolute right-2 text-[11px] text-muted" style="top:${i * HOUR_PX + 2}px">${h % 12 || 12} ${h < 12 ? "a.m." : "p.m."}</span>`).join("")}
    </div>`;

  const lines = `background-image:repeating-linear-gradient(to bottom,#E4E4E7 0,#E4E4E7 1px,transparent 1px,transparent ${HOUR_PX}px)`;

  const dayCols = days.map(d => {
    const iso = toISO(d);
    const isSel = iso === selISO;
    const events = state.hearings.filter(h => h.fecha === iso && h.hora);
    return `
      <div class="${isSel ? "block" : "hidden lg:block"} relative border-l border-line ${iso === today ? "bg-wine-50" : ""}" style="height:${height}px;${lines}">
        ${events.map(h => {
          const [hh, mm] = h.hora.split(":").map(Number);
          const top = Math.max(0, (hh - CAL_START + mm / 60) * HOUR_PX);
          const end = addMinutes(h.hora, HEARING_MIN);
          return `
            <button onclick="openHearingFromCalendar('${h.id}')" class="absolute left-1 right-1 rounded px-2 py-[3px] overflow-hidden text-left cursor-pointer hover:brightness-110 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-wine-700 transition ${CAL_EVENT_STYLE[h.alertStatus] || CAL_EVENT_STYLE.pendiente}" style="top:${top + 2}px;height:${(HEARING_MIN / 60) * HOUR_PX - 4}px" title="Ver en la ${h.alertStatus === "pendiente" ? "agenda" : "historial"}: ${esc(h.juzgado)}" aria-label="${esc(h.cliente)}, ${formatDateLong(h.fecha)} a las ${formatTime12(h.hora)}, ver en la ${h.alertStatus === "pendiente" ? "agenda" : "historial"}">
              <p class="text-[13px] font-semibold leading-tight truncate">${esc(h.cliente)}</p>
              <p class="num text-[11px] leading-tight opacity-90 mt-0.5">${formatTime12(h.hora).replace(/ [ap]\.m\.$/, "")} a ${formatTime12(end)}</p>
              <p class="text-[11px] leading-tight opacity-80 truncate">${esc(h.juzgado)}</p>
            </button>`;
        }).join("")}
      </div>`;
  }).join("");

  grid.innerHTML = timeCol + dayCols;

  const note = document.getElementById("calSyncNote");
  note.innerHTML = gcalLinked()
    ? `<span class="w-2 h-2 rounded-full bg-moss-500"></span><span class="text-ink-2">Sincronizado con Google Calendar</span>`
    : `<span class="w-2 h-2 rounded-full bg-ochre-500"></span><span class="text-ink-2">Google Calendar sin vincular. Vincúlalo en Ajustes.</span>`;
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
// Anticipación en texto: "2 h", "1 día", "3 días"
function leadText(hours = state.leadTimeHours) {
  if (hours < 24) return `${hours} h`;
  const d = Math.round(hours / 24);
  return d === 1 ? "1 día" : `${d} días`;
}
function leadAntes() {
  return `${leadText()} antes`;
}
// Momento de la llamada: { dia: "mañana" | "el lunes 14 de diciembre" | "", hora, texto }
// (dia queda vacío cuando la llamada es el mismo día de la audiencia)
function alertMoment(h) {
  const d = new Date(hearingDate(h).getTime() - state.leadTimeHours * 3600 * 1000);
  // Si ese momento ya pasó, la alerta sale enseguida (ver checkDueAlerts)
  if (d.getTime() <= Date.now() && hearingDate(h).getTime() > Date.now()) {
    return { dia: "", hora: "", texto: "ahora", ahora: true };
  }
  const iso = toISO(d);
  const hora = formatTime12(`${d.getHours()}:${d.getMinutes()}`);
  let dia = "";
  if (iso !== h.fecha) {
    const rel = relativeDay(iso);
    dia = rel === "Hoy" ? "hoy" : rel === "Mañana" ? "mañana" : `el ${formatDateLong(iso).toLowerCase()}`;
  }
  return { dia, hora, texto: `${dia ? `${dia} ` : ""}a las ${hora}` };
}
function callMomentHtml(h, prefijo, cls) {
  const m = alertMoment(h);
  if (m.ahora) return `${prefijo} <span class="${cls}">ahora</span>`;
  return `${prefijo} ${m.dia ? `${m.dia} ` : ""}a las <span class="num ${cls}">${m.hora}</span>`;
}
// Día de la audiencia visto desde el momento de la llamada: "hoy", "mañana" o la fecha
function hearingDayFromCall(h) {
  const llamada = new Date(hearingDate(h).getTime() - state.leadTimeHours * 3600 * 1000);
  const dias = Math.round((parseISODate(h.fecha) - parseISODate(toISO(llamada))) / 86400000);
  if (dias <= 0) return "hoy";
  if (dias === 1) return "mañana";
  return `el ${formatDateLong(h.fecha).toLowerCase()}`;
}
function alertTime(hhmm) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const total = (h * 60 + m - state.leadTimeHours * 60 + 24 * 60) % (24 * 60);
  return formatTime12(`${Math.floor(total / 60)}:${total % 60}`);
}

const TOAST_ICONS = {
  ok: '<polyline points="20 6 9 17 4 12"/>',
  error: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="7.5" x2="12" y2="12.5"/><line x1="12" y1="16" x2="12" y2="16.5"/>',
};

function showToast(msg, ms = 2800, tone = "ok") {
  const t = document.getElementById("toast");
  const icon = document.getElementById("toastIcon");
  icon.innerHTML = TOAST_ICONS[tone] || TOAST_ICONS.ok;
  icon.setAttribute("stroke", tone === "error" ? "#F4A08F" : "#6FCF9E");
  icon.setAttribute("stroke-width", tone === "error" ? "2.4" : "3");
  document.getElementById("toastText").textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add("hidden"), ms);
}
