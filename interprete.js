// =========================================================================
// LEXIA — INTÉRPRETE DEL DICTADO (EP-01: HU-03, HU-12)
// 1) Gemini (nivel gratuito de Google AI Studio) si hay clave en Ajustes.
// 2) Intérprete local por reglas en español si no hay clave o Gemini falla.
// Ambos devuelven { fecha: "YYYY-MM-DD", hora: "HH:MM", juzgado, cliente,
// contraparte, horaAmbigua } y dejan vacío lo que no se dijo con claridad.
// =========================================================================

const INTEG_KEY = "lexia_integraciones_v1";
// Extraer cinco datos de una frase es una tarea simple: el modelo "lite" responde
// en uno o dos segundos y suele estar menos saturado que el "flash" normal.
const GEMINI_DEFAULT_MODEL = "gemini-flash-lite-latest";

// Ajustes de integraciones: se guardan aparte de los datos de la demo para que
// "Restablecer datos de la demo" no borre la clave ni los temas de ntfy.
function loadIntegrations() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(INTEG_KEY)) || {}; } catch (e) {}
  return {
    geminiKey: "",
    geminiModel: GEMINI_DEFAULT_MODEL,
    ntfyEnabled: false,
    ntfyServer: "https://ntfy.sh",
    ntfyTopic: "lexia-" + randomId(10),
    gcalClientId: "",
    gcalEmail: "",
    gcalToken: "",
    gcalTokenExp: 0,
    ...saved,
    // El modelo anterior por defecto (más lento) se cambia por el nuevo
    ...(saved.geminiModel === "gemini-flash-latest" || !saved.geminiModel ? { geminiModel: GEMINI_DEFAULT_MODEL } : {}),
  };
}

function saveIntegrations() {
  try { localStorage.setItem(INTEG_KEY, JSON.stringify(integ)); } catch (e) {}
}

function randomId(len) {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, b => abc[b % abc.length]).join("");
}

let integ = loadIntegrations();
// El tema de ntfy se genera al azar: se guarda enseguida para que no cambie al recargar
if (!localStorage.getItem(INTEG_KEY)) saveIntegrations();

// Si la configuración cambia en otra pestaña (por ejemplo en ?tecnico), esta la toma al instante
window.addEventListener("storage", (e) => {
  if (e.key !== INTEG_KEY) return;
  integ = loadIntegrations();
  if (typeof syncConfigUI === "function") syncConfigUI();
});
saveIntegrations(); // fija el tema aleatorio desde la primera visita

// ==================== INTÉRPRETE LOCAL ====================
const MESES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
const DIAS_SEMANA = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
const NUMEROS = {
  un: 1, uno: 1, una: 1, primero: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiuno: 21, veintiun: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, treintaiuno: 31,
};

// Quita tildes para comparar, pero conserva la longitud del texto
function sinTildes(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// "diez" -> "10", "treinta y uno" -> "31"
function palabrasANumeros(t) {
  return t
    .replace(/\btreinta y uno\b/g, "31")
    .replace(/\b(\w+)\b/g, w => (NUMEROS[w] !== undefined ? String(NUMEROS[w]) : w));
}

function isoDe(y, m, d) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function sumarDias(base, n) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + n);
  return isoDe(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

function extraerFecha(t, hoy) {
  if (/\bpasado manana\b/.test(t)) return sumarDias(hoy, 2);
  // "mañana" como día, sin contar "de la mañana" / "en la mañana"
  if (/\bmanana\b/.test(t.replace(/\b(?:de|en|por) la manana\b/g, ""))) return sumarDias(hoy, 1);
  if (/\bhoy\b/.test(t)) return sumarDias(hoy, 0);

  // "10 de diciembre (de 2026)"
  let m = t.match(/\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+(?:de\s+|del\s+)?(\d{4}))?/);
  if (m) return fechaConAnio(+m[1], MESES[m[2]], m[3] ? +m[3] : null, hoy);

  // "10/12" o "10-12-2026"
  m = t.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/);
  if (m) {
    const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : null;
    return fechaConAnio(+m[1], +m[2], y, hoy);
  }

  // "el próximo lunes", "el viernes"
  m = t.match(/\b(domingo|lunes|martes|miercoles|jueves|viernes|sabado)\b/);
  if (m) {
    let diff = (DIAS_SEMANA[m[1]] - hoy.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    return sumarDias(hoy, diff);
  }

  // "el día 15"
  m = t.match(/\bel (?:dia )?(\d{1,2})\b(?!\s*(?::|de la|a\.? ?m|p\.? ?m|horas))/);
  if (m && +m[1] >= 1 && +m[1] <= 31) {
    let y = hoy.getFullYear(), mes = hoy.getMonth() + 1;
    if (+m[1] < hoy.getDate()) { mes += 1; if (mes > 12) { mes = 1; y += 1; } }
    return isoDe(y, mes, +m[1]);
  }
  return "";
}

function fechaConAnio(d, m, y, hoy) {
  if (m < 1 || m > 12 || d < 1 || d > 31) return "";
  if (y) return isoDe(y, m, d);
  // Sin año: la próxima vez que ocurra esa fecha
  const hoyISO = isoDe(hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate());
  const esteAnio = isoDe(hoy.getFullYear(), m, d);
  return esteAnio >= hoyISO ? esteAnio : isoDe(hoy.getFullYear() + 1, m, d);
}

// Devuelve { hora: "HH:MM" | "", ambigua: bool }
const MARCA = String.raw`(a\.?\s?m\.?|p\.?\s?m\.?|de la manana|de la tarde|de la noche|del mediodia|en punto)`;

function extraerHora(t) {
  if (/\b(?:al|a|del) mediodia\b|\ba las 12 del mediodia\b/.test(t)) return { hora: "12:00", ambigua: false };

  // "a las 10:30 a. m.", "a la 1 y media de la tarde", "a las 4 menos cuarto"
  const m = t.match(new RegExp(String.raw`\b(?:a las|a la|las|la)\s+(\d{1,2})\b(?:(?::|\.|\s+y\s+|\s+menos\s+)(\d{1,2}|media|cuarto))?(?:\s*(?:horas|hrs|h)\b)?\s*` + MARCA + "?"))
    // "10:00 a. m." o "15:30"
    || t.match(new RegExp(String.raw`\b(\d{1,2}):(\d{2})()\s*` + MARCA + "?"))
    // "10 a. m." o "3 de la tarde" sin "a las"
    || t.match(new RegExp(String.raw`\b(\d{1,2})\b()()\s*(a\.?\s?m\.?|p\.?\s?m\.?|de la manana|de la tarde|de la noche)`));
  if (!m) return { hora: "", ambigua: false };

  // m[1] hora, m[2] minutos, m[3] marca (según el patrón que coincidió)
  const marcaRaw = (m.length > 4 ? m[4] : m[3]) || "";
  let h = +m[1];
  let min = 0;
  const menos = /\smenos\s/.test(m[0]);
  if (m[2] === "media") min = 30;
  else if (m[2] === "cuarto") min = menos ? 45 : 15;
  else if (m[2]) min = menos ? 60 - +m[2] : +m[2];
  if (menos) h -= 1;
  if (h < 0 || h > 23 || min > 59) return { hora: "", ambigua: false };

  const marca = marcaRaw.replace(/[\s.]/g, "");
  if (/^am$|manana/.test(marca)) {
    if (h === 12) h = 0;
  } else if (/^pm$|tarde|noche/.test(marca)) {
    if (h < 12) h += 12;
  } else if (/mediodia/.test(marca) || h === 12 || h > 12 || h === 0) {
    // "las 12 del mediodía" o formato de 24 horas: no es ambigua
  } else {
    // "a las 3" sin a.m. ni p.m.: no se adivina (RF-03.3)
    return { hora: "", ambigua: true };
  }
  return { hora: `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`, ambigua: false };
}

// Busca un fragmento en el texto original (con tildes y mayúsculas) usando
// la posición encontrada en el texto normalizado.
function recortar(original, normal, regex) {
  const m = normal.match(regex);
  if (!m) return "";
  const grupo = m[1];
  const inicio = m.index + m[0].indexOf(grupo);
  return limpiarNombre(original.slice(inicio, inicio + grupo.length));
}

const MINUSCULAS = new Set(["de", "del", "la", "las", "los", "el", "y", "e", "en", "a", "al", "por", "para", "con", "sobre"]);
const SIGLAS = { srl: "S.R.L.", sas: "S.A.S.", eirl: "E.I.R.L.", sa: "S.A.", dn: "D.N.", rd: "R.D." };

// El reconocimiento de voz suele entregar todo en minúsculas: "constructora caribe srl"
// se convierte en "Constructora Caribe S.R.L.". Lo que ya trae mayúsculas se respeta.
function nombrePropio(s) {
  const palabras = s.split(" ");
  return palabras.map((w, i) => {
    const base = w.toLowerCase().replace(/[.,]/g, "");
    if (SIGLAS[base] && (i === palabras.length - 1 || base !== "sa")) return SIGLAS[base];
    if (i > 0 && MINUSCULAS.has(w.toLowerCase())) return w.toLowerCase();
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join(" ");
}

function limpiarNombre(s) {
  s = s.trim()
    .replace(/^(?:el|la|los|las|de|del|es|son|a)\s+/i, "")
    .replace(/^(?:el|la|los|las)\s+/i, "")
    .replace(/[,;:]+$/, "")
    .replace(/\s+(?:y|e)$/i, "")
    .trim();
  // Quita el punto final, salvo en abreviaturas como "S.R.L."
  if (/\.$/.test(s) && !/\b[A-Z]\.$/.test(s)) s = s.slice(0, -1);
  if (/(?:\b[A-Z]\.){2,}[A-Z]$/.test(s)) s += ".";
  return s ? nombrePropio(s) : "";
}

// Dónde termina un dato: puntuación, otro dato o una fecha/hora.
// Las transcripciones de voz no traen comas, así que se cortan por palabras clave.
const NUM_PALABRA = String.raw`(?:\d{1,2}|uno|una|un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete|dieciocho|diecinueve|veinte|veinti\w+|treinta(?: y uno)?|primero)`;
const MES = String.raw`(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)`;
const DIA = String.raw`(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)`;
const CORTE = String.raw`(?:juzgado|tribunal|sala|corte|camara|suprema)`;
const FECHA_HORA = String.raw`\ba las?\s|\bel dia\b|\bcon fecha\b|\bpara el\b|\bel proximo\b|\b(?:el|este|esta|la|proximo) ` + DIA + String.raw`\b|\b(?:el )?` + NUM_PALABRA + String.raw` de ` + MES + String.raw`\b|\bel \d|\bpasado manana\b|(?<!de la |en la |por la )\bmanana\b|\bhoy\b|\b\d{1,2}:\d{2}`;
const FIN_COMUN = String.raw`,|;|\.\s|\.$|$|` + FECHA_HORA + String.raw`|\b(?:y\s+)?(?:el\s+|la\s+|su\s+|mi\s+)?(?:cliente|contraparte|demandante|demandado)\b|\bcontra\b|\bvs\.?\s|\bversus\b|\ben contra\b`;
const FIN_NOMBRE = FIN_COMUN + String.raw`|\b(?:en|ante) (?:el|la|los|las)\s+(?:\w+\s+)?` + CORTE + String.raw`\b|\b(?:en|ante) (?:el|la) (?:primer|primera|segundo|segunda|tercer|tercera|cuarto|cuarta|quinto|quinta|\d)`;

function interpretarLocal(texto, hoy = new Date()) {
  const original = String(texto || "").replace(/\s+/g, " ").trim();
  // Texto normalizado del mismo largo que el original (sin tildes, minúsculas)
  const normal = sinTildes(original).toLowerCase();
  // Para fechas y horas se convierten las palabras a números
  const conNumeros = palabrasANumeros(normal);

  const { hora, ambigua } = extraerHora(conNumeros);
  const fecha = extraerFecha(conNumeros, hoy);

  const ordinal = String.raw`(?:(?:primer|primera|primero|segundo|segunda|tercer|tercera|tercero|cuarto|cuarta|quinto|quinta|sexto|sexta|septimo|septima|octavo|octava|noveno|novena|decimo|decima|\d{1,2}\s*\.?\s*(?:ra|da|do|ro|to|ta|vo|va|mo|ma|no|na|er|°|º|ª)?)\s+)?`;
  const juzgado = recortar(original, normal,
    new RegExp(String.raw`(${ordinal}(?:juzgado|tribunal|sala|corte|camara|suprema|jurisdiccion|juez de paz)\b.*?)(?=\s*(?:` + FIN_COMUN + `))`));

  const cliente = recortar(original, normal,
    new RegExp(String.raw`\b(?:cliente(?:s)?(?:\s+es|\s+son|:)?|representando a|en representacion de|a favor de)\s+(.+?)(?=\s*(?:` + FIN_NOMBRE + `))`));

  const contraparte = recortar(original, normal,
    new RegExp(String.raw`\b(?:contra|vs\.?|versus|contraparte(?:\s+es)?:?|demandado(?:\s+es)?:?)\s+(.+?)(?=\s*(?:` + FIN_NOMBRE + `))`));

  return { fecha, hora, juzgado, cliente, contraparte, horaAmbigua: ambigua, motor: "local" };
}

// ==================== GEMINI ====================
function hoyLargo(hoy = new Date()) {
  return hoy.toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

// Modelos de respaldo cuando el elegido está saturado (el nivel gratuito
// recibe "high demand" / 503 en horas pico). Se prueban en este orden.
const GEMINI_FALLBACK_MODELS = ["gemini-flash-lite-latest", "gemini-2.5-flash-lite", "gemini-flash-latest"];
const GEMINI_RETRY_STATUS = [429, 500, 503, 504];

async function interpretarConGemini(texto, { soloFechaHora = false, presupuestoMs = 12000 } = {}) {
  const hoy = new Date();
  const prompt = `Eres el asistente de agenda de una abogada en República Dominicana.
Hoy es ${hoyLargo(hoy)} (${todayISO()}). Zona horaria: America/Santo_Domingo.
Extrae los datos de la audiencia del dictado. Reglas:
- fecha en formato YYYY-MM-DD. Si no se dice el año, usa la próxima vez que ocurra esa fecha. Si no se menciona, deja "".
- hora en formato 24 h HH:MM. Si la hora es de 1 a 12 y no se dice a.m./p.m., "de la mañana", "de la tarde" o "de la noche", deja "" y pon horaAmbigua en true. No adivines.
- juzgado, cliente y contraparte tal como se dijeron, con mayúsculas correctas. Si no se mencionan, deja "".
${soloFechaHora ? "- Es un aplazamiento: solo importan la nueva fecha y la nueva hora; deja juzgado, cliente y contraparte en \"\".\n" : ""}
Dictado: """${texto}"""`;

  const elegido = (integ.geminiModel || GEMINI_DEFAULT_MODEL).trim();
  const modelos = [elegido, ...GEMINI_FALLBACK_MODELS.filter(m => m !== elegido)];
  const limite = Date.now() + presupuestoMs;
  let ultimoError = null;

  for (const model of modelos) {
    const restante = limite - Date.now();
    if (restante < 1500) break;
    try {
      const r = await llamarGemini(model, prompt, Math.min(restante, 6000));
      r.modelo = model;
      return r;
    } catch (e) {
      ultimoError = e;
      // Se cambia de modelo si está saturado, tarda demasiado o no existe;
      // una clave inválida no se arregla con otro modelo.
      const otroModelo = e.name === "AbortError" || GEMINI_RETRY_STATUS.includes(e.status) || e.status === 404;
      if (!otroModelo) break;
      await new Promise(res => setTimeout(res, 400));
    }
  }
  throw ultimoError || new Error("Gemini no respondió.");
}

async function llamarGemini(model, prompt, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": integ.geminiKey.trim() },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              fecha: { type: "STRING" },
              hora: { type: "STRING" },
              horaAmbigua: { type: "BOOLEAN" },
              juzgado: { type: "STRING" },
              cliente: { type: "STRING" },
              contraparte: { type: "STRING" },
            },
            required: ["fecha", "hora", "horaAmbigua", "juzgado", "cliente", "contraparte"],
          },
        },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(traducirErrorGemini(res.status, data?.error?.message));
      err.status = res.status;
      throw err;
    }
    const raw = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    const r = JSON.parse(raw);
    return {
      fecha: /^\d{4}-\d{2}-\d{2}$/.test(r.fecha) ? r.fecha : "",
      hora: /^\d{2}:\d{2}$/.test(r.hora) ? r.hora : "",
      juzgado: String(r.juzgado || "").trim(),
      cliente: String(r.cliente || "").trim(),
      contraparte: String(r.contraparte || "").trim(),
      horaAmbigua: Boolean(r.horaAmbigua),
      motor: "gemini",
    };
  } finally {
    clearTimeout(timer);
  }
}

function traducirErrorGemini(status, msg) {
  if (status === 503 || /high demand|overloaded/i.test(msg || "")) return "está saturado en este momento; intenta de nuevo en unos minutos";
  if (status === 429) return "se alcanzó el límite gratuito por minuto. Espera un momento";
  if (status === 400 && /api key/i.test(msg || "")) return "la clave no es válida";
  if (status === 403) return "la clave no tiene permiso para usar Gemini";
  if (status === 404) return "el modelo no existe o no está disponible";
  return msg || `Gemini respondió ${status}`;
}

// Punto de entrada: intenta Gemini y, si falla, usa el intérprete local
async function interpretarDictado(texto, opciones = {}) {
  if (integ.geminiKey) {
    try {
      return await interpretarConGemini(texto, opciones);
    } catch (e) {
      // La abogada no ve este detalle técnico: se usa el intérprete local sin avisar.
      // Solo se muestra en la configuración técnica (?tecnico) para quien prepara la demo.
      console.warn("Gemini no respondió; se usó el intérprete local:", e.name === "AbortError" ? "tiempo agotado" : e.message);
      const local = interpretarLocal(texto);
      local.avisoTecnico = `Gemini no respondió (${e.name === "AbortError" ? "tiempo agotado" : e.message}). Se usó el intérprete local.`;
      return local;
    }
  }
  return interpretarLocal(texto);
}
