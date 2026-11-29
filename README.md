# Jule 4.0 🥂

Erinnerungsseite zu Jules 40. Geburtstag (28.11.2026, Café Deichdiele):
Birthday-Insights aus dem Kassenbon + Fotogalerie.

- `index.html`, `style.css`, `app.js` – die Seite (kein Build nötig)
- `data/receipt.js` – Transkription der Getränke vom Kassenbon
- `photos/` – Fotos hier hochladen, sie erscheinen automatisch

Die Galerie liest den Ordner `photos/` über die GitHub-API (60 Anfragen/Stunde pro Besucher-IP).
Fällt die API aus, wird optional `photos.json` (Liste von Dateinamen) verwendet.

## Foto-Upload für Gäste

`setup.html` (z. B. `https://<owner>.github.io/Jule-40/setup.html`) verschlüsselt einen
Fine-grained GitHub-Token (nur dieses Repo, Contents: Read and write) mit einem Party-Passwort
und speichert das Ergebnis als `upload-config.js`. Gäste laden dann über „Fotos hinzufügen“ hoch;
Bilder werden im Browser auf max. 2000 px verkleinert, Metadaten (GPS) entfallen.
Abschalten: in `setup.html` „Upload ausschalten“ oder den Token auf GitHub löschen.
