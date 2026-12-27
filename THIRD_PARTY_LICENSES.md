# Licencias de terceros · VD Manager

Código y datos de terceros incluidos en este repositorio (el código se sirve tal cual, con su aviso de copyright en la cabecera del archivo).

## qrcode-generator 1.4.4 — `js/qrcode.js`

- Autor: Kazuhiko Arase · origen: https://github.com/kazuhikoarase/qrcode-generator (paquete npm `qrcode-generator` 1.4.4)
- Uso: genera en el navegador el QR de la sala (sin conexión). Incluido desde la v0.38-b2.
- «QR Code» es marca registrada de DENSO WAVE INCORPORATED.

```
MIT License

Copyright (c) 2009 Kazuhiko Arase

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Diccionario es · en · et · ru — `data/diccionario.json.gz`

Obra derivada, publicada con la misma licencia que sus fuentes: **CC BY-SA 4.0** (https://creativecommons.org/licenses/by-sa/4.0/). Incluido desde la v0.40-b5. Cambios: entradas filtradas, cruzadas entre los cuatro idiomas y ordenadas (`pruebas/preparar-diccionario.py`).

- **Wiktionary (en inglés)** · autores: los colaboradores de Wiktionary · https://en.wiktionary.org · extraído con los volcados de https://kaikki.org (wiktextract). Palabras y traducciones.
- **FrequencyWords 2018** · Hermit Dave · https://github.com/hermitdave/FrequencyWords (contenido CC BY-SA 4.0, a partir de los subtítulos de OpenSubtitles). Listas de palabras más usadas, para ordenar las opciones.
- **Ekilex / Sõnaveeb** · Eesti Keele Instituut (EKI) · https://ekilex.ee · CC BY 4.0. Diccionario «eki», consultado por su API el 22 y 23/12/2026: traducciones estonias y rusas. Cambios: cruzadas con Wiktionary, filtradas y reordenadas.

## Servicios de traducción (en línea, sin código incluido)

Solo se consultan cuando el profesor lo pide; se les envía el texto que se va a traducir (nunca datos de alumnos). Los alumnos no consultan nada.

- **TartuNLP** · Universidad de Tartu, grupo de procesamiento del lenguaje natural · https://tartunlp.ai · API pública `https://api.tartunlp.ai/translation/v2`. Frases entre estonio, inglés y ruso, y respaldo del español. Desde la v0.40-b6.
- **MyMemory** · Translated · https://mymemory.translated.net · frases desde el español y último recurso del menú de traducciones.

## Letra — `fonts/onest-*.woff2`

**Onest** · The Onest Project Authors · https://github.com/simpals/onest · **SIL Open Font License 1.1** (texto completo en `fonts/OFL.txt`). Desde la v0.44. Cambio: solo los caracteres de español, estonio, inglés y ruso. Los iconos (`fonts/iconos.woff2`) son dibujos propios de VD Manager.

**Bungee** (`fonts/bungee-*.woff2`) · The Bungee Project Authors · https://github.com/djrrb/Bungee · **SIL Open Font License 1.1** (mismo texto, en `fonts/OFL.txt`). Desde la v0.46: carteles de 🏀 Baloncesto. Sin cambios (subconjuntos latín y latín extendido de Fontsource).

## 🏀 Baloncesto — `img/bask/`

- **Figuras, pabellones, canasta, balón y cofres** (`*.webp`): hechos con ChatGPT por encargo de Alejandro López. Cambios: recortados, ajustados y comprimidos.
- **Público** (`vitores.mp3`, `uuuh.mp3`; provisionales): aplauso de OpenGameArt, **CC0** (paquete npm `game-sound-effects` 0.2.6), con voces sintéticas hechas con Piper y la voz **LibriTTS** (https://www.openslr.org/60/, **CC BY 4.0**). Cambios: mezcla de muchas voces, eco y compresión. Los demás sonidos se hacen con código.

## Escenarios de Historia — `esc/`

Personajes, objetos, fondos y monumentos: hechos con ChatGPT por encargo de Alejandro López. Mapas, con datos de:

- **Natural Earth** · https://www.naturalearthdata.com · dominio público. Contornos de los países (`esc/*/mapa.webp`, menos piratas).
- **es-atlas** · Martín González · https://github.com/martgnz/es-atlas · **MIT**. Contornos de las islas Canarias (`esc/piratas/`), con datos del **Instituto Geográfico Nacional de España**, **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/): © Instituto Geográfico Nacional. Cambios: islas suavizadas, coloreadas y algunas agrandadas para que se vean.
