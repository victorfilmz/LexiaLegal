# ⚖️ Lexia Legal — Demo Funcional MVP (Mobile-First)

Prototipo interactivo **mobile-first** basado en la Especificación de Requisitos de Software (**SRS – Lexia**) y el backlog de **Jira (Proyecto KAN)** del Grupo 4.

🔗 **Repositorio:** [https://github.com/victorfilmz/LexiaLegal](https://github.com/victorfilmz/LexiaLegal)  
🌐 **Demo en Vivo (GitHub Pages):** `https://victorfilmz.github.io/LexiaLegal/`

---

## 📱 Capacidades del MVP implementadas en la Demo

| Épica | Historias cubiertas | Cómo probarlo en la demo |
| :--- | :--- | :--- |
| **EP-01 · Registro por voz y manual** | HU-03, HU-04, HU-13 | Toca **Dictar audiencia** y habla (Chrome o Edge), o usa **Escribir el dictado**. Gemini interpreta lo que dijiste; sin clave lo hace el intérprete local. Revisa cómo resalta campos faltantes, la hora sin a.m./p.m. y rechaza fechas pasadas. |
| **EP-02 · Google Calendar y aplazamiento** | HU-05, HU-06, HU-12 | En **Ajustes → Google Calendar** pulsa **Vincular con Google**. Al confirmar una audiencia se crea el evento en tu calendario; pulsa **Aplazar**, cambia la fecha y la hora (o pulsa **Prefiero dictar la nueva fecha**) y el evento se mueve. En el **Calendario**, tocar una cita lleva a su fila en la Agenda, o en el Historial si ya se confirmó. |
| **EP-03 · Alerta escalonada** | HU-07, HU-08, HU-09, HU-10, HU-11 | Pulsa **Probar alerta**: **Llamada (tecla 1)** → **segundo intento** → **aviso con enlace** → **contacto de respaldo**. Con las alertas al celular activas, cada paso llega de verdad al teléfono por ntfy y se confirma desde ahí. |
| **EP-04 · Historial y métricas** | HU-14, HU-15 | Entra a la pestaña **Historial** para filtrar alertas por estado y ver las métricas del piloto (metas: 0 inasistencias, ≥95% confirmadas, ≥80% por voz, <US$0.50). |
| **EP-05 · Seguridad y privacidad** | HU-01, HU-02 | Pantalla de login con bloqueo tras 5 intentos fallidos, indicador HTTPS/AES-256 y cierre de sesión. |

---

## 🆓 Integraciones reales y gratuitas para la demo

La versión final usa Gemini y Twilio. Para demostrar que el sistema funciona sin pagar, la demo usa lo siguiente.

Las claves y los temas se configuran en una sección que la abogada no ve: abre la app con `?tecnico` al final de la dirección (por ejemplo `https://victorfilmz.github.io/LexiaLegal/?tecnico`). Ahí aparece **Configuración técnica** al final de Ajustes, junto con **Restablecer datos de la demo**.

| Pieza | En la demo | Cómo activarla |
| :--- | :--- | :--- |
| **Interpretación del dictado** | Gemini, con el nivel gratuito de Google AI Studio. Si no hay clave o falla, un intérprete local en español (`interprete.js`). | Crea una clave en [aistudio.google.com/apikey](https://aistudio.google.com/apikey) y pégala en **Configuración técnica → Interpretación con Gemini**. Pulsa **Probar**. La clave se guarda solo en el navegador, nunca en el repositorio. |
| **Llamada y SMS (Twilio)** | Notificaciones urgentes de [ntfy](https://ntfy.sh), gratis y sin cuenta, con botón **Confirmar** (`alertas.js`). | Instala la app **ntfy** en el celular, suscríbete al tema que aparece en **Configuración técnica → Alertas al celular**, marca **Enviar las alertas al celular** y pulsa **Enviar notificación de prueba**. El celular del contacto de respaldo se suscribe al tema "-respaldo". |
| **Google Calendar** | Vinculación real con OAuth de Google y la API de Calendar, gratis (`calendario.js`): cada audiencia confirmada se crea como evento y, al aplazarla, el mismo evento se mueve. Sin vincular, se abre Calendar con el evento ya lleno para guardarlo a mano. | En [Google Cloud Console](https://console.cloud.google.com/) crea un proyecto, activa **Google Calendar API**, configura la pantalla de consentimiento como **Externo** en modo **Prueba** (agrega como usuarios de prueba los correos que vincularán su calendario) y crea un **ID de cliente de OAuth** de tipo **Aplicación web** con los orígenes `https://victorfilmz.github.io` y `http://localhost:5173`. Pega el ID en **Ajustes → Google Calendar → Configurar el ID de cliente de Google** (con `?tecnico`) y pulsa **Vincular con Google**. |

**Limitaciones de la demo:** mientras la app de Google esté en modo **Prueba**, solo los correos agregados como usuarios de prueba pueden vincularse (agrega el de la maestra si lo va a probar), y Google muestra un aviso de "app no verificada" que se acepta con **Continuar**. El permiso dura una hora; después Lexia lo renueva al confirmar la siguiente audiencia. La escalada avanza mientras la página está abierta y usa tiempos cortos (30 s, 30 s y 45 s en lugar de 5 y 15 minutos). Los temas de ntfy son públicos para quien conozca el nombre; por eso se generan al azar. El enlace del aviso abre Lexia en el celular cuando la demo está publicada en GitHub Pages; en `localhost` confirma directamente en ntfy.

---

## 👥 Equipo (Grupo 4 — Jira KAN)
- **Product Owner:** Robert Plaza Brito
- **Scrum Master:** Víctor Enríquez Núñez Carvajal
- **Desarrollo:** Keylin Rosario (EP-05), Eliel Díaz (EP-01), Starlin Rojas (EP-04), Luis Santos (EP-02), Manuel Mazara (EP-03)
