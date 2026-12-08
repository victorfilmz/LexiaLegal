# Lexia Legal

Agenda de audiencias para abogados con alerta escalonada de confirmación. La abogada dicta la audiencia por voz, Lexia extrae los datos, la guarda en su agenda y en Google Calendar, y antes de la audiencia la llama para que confirme su asistencia. Si no confirma, el aviso escala hasta un contacto de respaldo.

Este repositorio contiene el MVP funcional, construido a partir de la Especificación de Requisitos de Software (SRS) de Lexia y del backlog del proyecto KAN en Jira (Grupo 4).

- Repositorio: https://github.com/victorfilmz/LexiaLegal
- Demo publicada: https://victorfilmz.github.io/LexiaLegal/

## Funcionamiento

| Épica | Historias | Qué hace el sistema |
| :--- | :--- | :--- |
| EP-01 Registro por voz y manual | HU-03, HU-04, HU-13 | Con **Dictar audiencia** se graba la voz y, al terminar de hablar, se interpretan fecha, hora, juzgado, cliente y contraparte. Los datos se revisan antes de guardar: se marcan los campos faltantes, la hora ambigua (sin a.m. o p.m.) y las fechas pasadas. También se puede escribir el dictado o llenar el formulario a mano. |
| EP-02 Google Calendar y aplazamiento | HU-05, HU-06, HU-12 | Al confirmar una audiencia se crea el evento en Google Calendar. **Aplazar** abre un formulario con los datos actuales; al cambiar la fecha o la hora, el evento se mueve. En la vista **Calendario**, tocar una cita lleva a su fila en la agenda o en el historial. |
| EP-03 Alerta escalonada | HU-07, HU-08, HU-09, HU-10, HU-11 | Antes de cada audiencia (2 h por defecto) se sigue la escalera: llamada con confirmación por la tecla 1, segundo intento, mensaje con enlace de confirmación y aviso al contacto de respaldo. **Probar alerta** recorre la escalera completa y lee la llamada en voz alta. |
| EP-04 Historial y métricas | HU-14, HU-15 | El historial filtra las alertas por estado (confirmada, escalada, fallida) y muestra las métricas del piloto: inasistencias, porcentaje de confirmación, uso de voz y costo por alerta. |
| EP-05 Seguridad y privacidad | HU-01, HU-02 | Inicio de sesión con bloqueo tras 5 intentos fallidos, cierre de sesión y datos guardados solo en el dispositivo. |

## Arquitectura

Es una aplicación web estática: no tiene servidor propio ni base de datos. Todo se ejecuta en el navegador y se publica con GitHub Pages.

```
Navegador
 ├─ index.html       Estructura de las pantallas, modales y estilos (Tailwind)
 ├─ app.js           Estado, agenda, calendario, historial, dictado, revisión y escalada
 ├─ interprete.js    Interpretación del dictado: Gemini y un intérprete local de respaldo
 ├─ alertas.js       Envío de alertas al celular (ntfy) y confirmación remota
 ├─ calendario.js    Vinculación con Google (OAuth) y eventos de Google Calendar
 └─ localStorage     Audiencias, ajustes y configuración de integraciones

Servicios externos
 ├─ Web Speech API      Reconocimiento de voz y voz sintética (incluidos en el navegador)
 ├─ Gemini API          Extracción de datos del dictado
 ├─ ntfy.sh             Notificaciones al celular en lugar de llamadas y SMS
 └─ Google Calendar API Creación y actualización de eventos
```

Flujo de una audiencia:

1. **Captura.** `SpeechRecognition` transcribe la voz en modo continuo y da el dictado por terminado tras 2,5 s de silencio.
2. **Interpretación.** `interprete.js` envía el texto a Gemini con un esquema JSON de respuesta. Si no hay clave, se agota el tiempo (12 s) o todos los modelos fallan, el intérprete local en español extrae los datos con reglas (fechas relativas, horas con a.m. y p.m., juzgados y nombres propios).
3. **Revisión.** La abogada corrige y confirma. La audiencia se guarda en `localStorage` y, si Google está vinculado, se crea el evento en Calendar.
4. **Alerta.** La escalera de `alertas.js` publica cada paso en un tema de ntfy y escucha las confirmaciones por SSE en el tema de respuesta. La confirmación puede llegar desde el botón de la notificación o desde el enlace, que abre Lexia en el celular.
5. **Historial.** El estado final de cada alerta alimenta el historial y las métricas.

## Recursos utilizados

| Recurso | Uso | Costo |
| :--- | :--- | :--- |
| HTML, CSS y JavaScript sin frameworks | Toda la aplicación | Gratis |
| Tailwind CSS (CDN) | Estilos | Gratis |
| Google Fonts (Schibsted Grotesk, Source Serif 4) | Tipografía | Gratis |
| Web Speech API | Dictado por voz y lectura de la llamada | Gratis, en Chrome y Edge |
| Gemini API (Google AI Studio) | Interpretación del dictado | Nivel gratuito |
| ntfy.sh | Alertas al celular con botón de confirmación | Gratis, sin cuenta |
| Google Identity Services y Google Calendar API | Vinculación y eventos | Gratis |
| GitHub y GitHub Pages | Código y publicación | Gratis |
| Jira (proyecto KAN) | Backlog, épicas e historias de usuario | Plan gratuito |

La versión de producción prevista usa Twilio para las llamadas y los SMS. En este MVP las notificaciones de ntfy cumplen esa función para demostrar la escalada sin costo.

## Cómo se hizo

1. Se redactó la SRS y se dividió el alcance en cinco épicas y sus historias de usuario en Jira.
2. Se diseñó una interfaz mobile-first: agenda como pantalla principal, dictado como acción central y escalera de alerta visible.
3. Se construyó cada épica sobre una sola página estática, con el estado en `localStorage` para no depender de un servidor.
4. Se reemplazaron los servicios de pago por alternativas gratuitas (Gemini en nivel gratuito, ntfy en lugar de Twilio) y se añadió un intérprete local para que el dictado funcione aun sin conexión con Gemini.
5. Se probó cada flujo en el navegador y se publicó en GitHub Pages.

## Configuración

Las claves y temas se configuran en una sección oculta para el usuario final. Se abre agregando `?tecnico` a la dirección, por ejemplo `https://victorfilmz.github.io/LexiaLegal/?tecnico`. Ahí aparecen, al final de Ajustes:

- **Gemini:** pegar una clave creada en [Google AI Studio](https://aistudio.google.com/apikey). Se guarda solo en el navegador, nunca en el repositorio.
- **Alertas al celular:** instalar la app ntfy, suscribirse al tema que muestra Lexia y activar el envío. El contacto de respaldo se suscribe al tema terminado en `-respaldo`.
- **Google Calendar:** en Google Cloud Console, activar la Google Calendar API, configurar la pantalla de consentimiento (Externo, modo Prueba, con los correos de prueba) y crear un ID de cliente OAuth de aplicación web con los orígenes `https://victorfilmz.github.io` y `http://localhost:5173`. El ID se pega en Ajustes y luego se pulsa **Vincular con Google**.
- **Datos de la demo:** botón para restablecer las audiencias de ejemplo.

Para ejecutarla en local basta con servir la carpeta en el puerto 5173 con cualquier servidor estático y abrir `http://localhost:5173`.

## Limitaciones del MVP

- La escalada avanza mientras la página está abierta y usa tiempos cortos (30 s, 30 s y 45 s) en lugar de los intervalos reales.
- Mientras la app de Google esté en modo Prueba, solo los correos registrados como usuarios de prueba pueden vincular su calendario. El permiso dura una hora y se renueva al confirmar la siguiente audiencia.
- Los temas de ntfy son públicos para quien conozca su nombre; por eso se generan al azar.
- Los datos viven en el navegador: no se sincronizan entre dispositivos.

## Equipo (Grupo 4)

- Product Owner: Robert Plaza Brito
- Scrum Master: Víctor Enríquez Núñez Carvajal
- Desarrollo: Keylin Rosario (EP-05), Eliel Díaz (EP-01), Starlin Rojas (EP-04), Luis Santos (EP-02), Manuel Mazara (EP-03)
