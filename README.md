# Jule 4.0 🥂

Erinnerungsseite zu Jules 40. Geburtstag (28.11.2026, Café Deichdiele):
Birthday-Insights aus dem Kassenbon + Fotogalerie.

- `index.html`, `style.css`, `app.js` – die Seite (kein Build nötig)
- `data/receipt.js` – Transkription der Getränke vom Kassenbon
- `photos/` – Fotos hier hochladen, sie erscheinen automatisch

Die Galerie liest den Ordner `photos/` über die GitHub-API (60 Anfragen/Stunde pro Besucher-IP).
Fällt die API aus, wird optional `photos.json` (Liste von Dateinamen) verwendet.
