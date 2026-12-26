# skyo.dev

Portfolio von Tim Kolesnikov: riesige 3D-Buchstaben, eine schwere Glaskugel und der Quellcode dahinter.
Statische Dateien, kein Build, keine Cookies, kein Tracking, keine externen Anfragen.

Starten: einen beliebigen Webserver auf diesen Ordner zeigen lassen, z. B. `python -m http.server`.

- `index.html`: Inhalt in Deutsch und Englisch (`?en`), lesbar auch ohne WebGL
- `stil.css`, `recht.css`: Gestaltung der Seite und der Rechtstexte
- `js/start.js`: Einstieg, Räume, Kamera und Bedienung
- `js/daten.js`: Räume, Farben und Glasformen
- `js/glas.js`, `js/shader.js`, `js/kaustik.js`, `js/nach.js`: Glas, Licht und Nachbearbeitung
- `js/physik.js`, `js/schrift3d.js`, `js/raum.js`: Kugel, Buchstaben und Räume
- `js/konsole.js`: Kommandozeile (Taste `/`)
- `lib/`: three.js r169 (MIT)
- `ki-videos/`: Seite zum Repository hinter den KI-Videos (Verkauf noch gesperrt, `ki-videos/kauf.js`)
