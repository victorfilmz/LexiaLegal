# ⚖️ Lexia Legal — Demo Funcional MVP (Mobile-First)

Prototipo interactivo **mobile-first** basado en la Especificación de Requisitos de Software (**SRS – Lexia**) y el backlog de **Jira (Proyecto KAN)** del Grupo 4.

🔗 **Repositorio:** [https://github.com/victorfilmz/LexiaLegal](https://github.com/victorfilmz/LexiaLegal)  
🌐 **Demo en Vivo (GitHub Pages):** `https://victorfilmz.github.io/LexiaLegal/`

---

## 📱 Capacidades del MVP implementadas en la Demo

| Épica | Historias cubiertas | Cómo probarlo en la demo |
| :--- | :--- | :--- |
| **EP-01 · Registro por voz y manual** | HU-03, HU-04, HU-13 | Toca el botón dorado de **Micrófono** (usa reconocimiento de voz real del navegador o los ejemplos de dictado completo y ambiguo). Revisa cómo resalta campos faltantes y rechaza fechas pasadas. |
| **EP-02 · Google Calendar y aplazamiento** | HU-05, HU-06, HU-12 | En **Ajustes** vincula/desvincula Google Calendar. En cada audiencia pulsa **Aplazar por voz** para mover la fecha y reprogramar la alerta. |
| **EP-03 · Alerta escalonada** | HU-07, HU-08, HU-09, HU-10, HU-11 | Pulsa **Probar Alerta** arriba a la derecha para vivir el flujo completo: **Llamada Twilio (Tecla 1)** → **SMS con enlace** → **Aviso al Contacto de Respaldo**. |
| **EP-04 · Historial y métricas** | HU-14, HU-15 | Entra a la pestaña **Historial** para filtrar alertas por estado y ver las métricas del piloto (metas: 0 inasistencias, ≥95% confirmadas, ≥80% por voz, <US$0.50). |
| **EP-05 · Seguridad y privacidad** | HU-01, HU-02 | Pantalla de login con bloqueo tras 5 intentos fallidos, indicador HTTPS/AES-256 y cierre de sesión. |

---

## 👥 Equipo (Grupo 4 — Jira KAN)
- **Product Owner:** Robert Plaza Brito
- **Scrum Master:** Víctor Enríquez Núñez Carvajal
- **Desarrollo:** Keylin Rosario (EP-05), Eliel Díaz (EP-01), Starlin Rojas (EP-04), Luis Santos (EP-02), Manuel Mazara (EP-03)
