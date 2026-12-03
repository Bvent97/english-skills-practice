# Guía para generar los audios

Este proyecto no incluye ni genera audio. Tú crearás los MP3 y los colocarás en las rutas indicadas.

## Especificación recomendada

- Formato: MP3.
- Voz: inglés natural; puede ser acento estadounidense o británico, pero debe mantenerse consistente dentro de una conversación.
- Canales: mono.
- Frecuencia: 44.1 kHz.
- Bitrate: 64–96 kbps.
- Volumen: uniforme entre archivos, sin música de fondo.
- Silencio inicial/final: aproximadamente 300 ms.
- Nombres: minúsculas, sin espacios y exactamente como aparecen aquí.

## Audios necesarios para el MVP

### `public/audio/listening/flight-cancellation-001.mp3`

Usar dos voces y mantener un ritmo natural de atención al cliente.

**Customer:** Hi, I had booked tickets for me and my daughter for June 19th. I want to cancel one ticket. How do I do that?

**Agent:** I can help you with that, sir. May I have your name and itinerary number?

**Customer:** My name is Jacob Matthew, and I don't know what my itinerary number is. I can't find it on the ticket.

**Agent:** Do you have your ticket with you right now?

**Customer:** Yes, I have it. It is dated June 19th and the flight is from Australia to the UK via Dubai.

**Agent:** You can find the five-digit itinerary number on the back of the ticket.

**Customer:** I still can't find it. The print is so small. You should print these kind of details in big bold font.

**Agent:** I think you are looking at the wrong place. The itinerary number is in big font in the top left corner.

**Customer:** Oh yes, here it is. The number is one two zero one two.

**Agent:** Thank you. The processing will take a few seconds. Can I please place you on hold?

**Customer:** I have already spent too much time on this call. Please process this quickly.

### `public/audio/listening/airline-special-assistance-001.mp3`

Conversación completa entre el agente de la aerolínea y Peter sobre la asistencia especial para su padre. Debe usar dos voces naturales.

### Reading Aloud

El módulo usa ocho audios de referencia, uno por oración:

- `public/audio/reading/reading-001.mp3`
- `public/audio/reading/reading-002.mp3`
- `public/audio/reading/reading-003.mp3`
- `public/audio/reading/reading-004.mp3`
- `public/audio/reading/reading-005.mp3`
- `public/audio/reading/reading-006.mp3`
- `public/audio/reading/reading-007.mp3`
- `public/audio/reading/reading-008.mp3`

La aplicación primero pide al estudiante que grabe su propia lectura. El audio de referencia aparece después, para evitar que simplemente imite la grabación antes de intentarlo.

## Cómo instalarlos

1. Crea la carpeta `public/audio/listening/` si todavía no aparece en tu sistema.
2. Copia los MP3 con los nombres exactos en las carpetas `listening` y `reading`.
3. Ejecuta `npm start`.
4. Abre **Practice → Listening** o **Practice → Reading aloud**.

No modifiques las rutas dentro de `public/data/listening.json` a menos que también cambies los nombres de los archivos.

## Audios de las siguientes fases

### Listen & Repeat

El módulo activo usa 27 audios individuales:

- Carpeta: `public/audio/repeat/`
- Nombres: `repeat-001.mp3` hasta `repeat-027.mp3`
- Orden: cada archivo corresponde a la misma posición dentro de `public/data/repeat.json`.

La frase permanece oculta hasta que el estudiante escucha el audio completo y graba su repetición. Después puede comparar su voz con el audio original y la transcripción exacta.

### Convenciones reservadas para fases futuras

- Free Speech: `public/audio/speaking/speaking-example-001.mp3`, etc.
- Instrucciones: `public/audio/instructions/listen-carefully.mp3`, `speak-now.mp3`, `time-is-over.mp3`.

Antes de ampliar el banco, cada registro JSON debe guardar: identificador, nivel, transcripción, licencia/origen, duración esperada y ruta del MP3.
