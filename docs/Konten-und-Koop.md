# Konten und Koop in 0.122.0

Auf GitHub Pages bleibt der lokale Spielstand aktiv. Unter „Helden“ → „Spielstände und Geräte“ kann eine JSON-Datei zwischen Geräten übertragen werden. Der Import ersetzt alle lokalen Helden und die gemeinsame Stadt. Vor dem Wechsel eine Sicherung aufbewahren.

## Privater Kontodienst

Für eine eigene Installation Node 24 mit SQLite und einen HTTPS-Reverse-Proxy verwenden. Nur die statischen Spielressourcen veröffentlichen. Die Datenbank gehört außerhalb des Webroots in ein privates Verzeichnis. Ein Startbeispiel ist `SAVE_DB=/var/lib/ashenwatch/saves.sqlite GAME_ORIGIN=https://spiel.example.org node server/accounts.mjs`.

Den genauen Pfad `/api/saves` derselben Origin auf den lokalen Port 8787 weiterleiten. Bodygröße auf 2 MB begrenzen. Keine Authorization-Header oder Antwortinhalte protokollieren. Vor öffentlichem Betrieb Zugriff, Quoten, Backups, Löschfristen und Datenschutz klären. Der Dienst ist für einen privaten Testbetrieb ausgelegt. Der lokale Rate-Limiter zählt hinter dem Proxy alle Nutzer zusammen.

In der selbst gehosteten Kopie von index.html im head `<meta name="ashenwatch-accounts" content="enabled">` hinzufügen. Dies erst nach erfolgreichem GET auf den Dienst aktivieren. Für die statische Pages-Version fehlt dieser Eintrag absichtlich.

Ein zufälliger Kontocode gibt Vollzugriff. Er wird nur beim Erstellen angezeigt. Kein Name und keine E-Mail sind nötig. Es gibt keine Wiederherstellung verlorener Codes. Gerät A legt ein Konto an und speichert. Gerät B öffnet das Konto mit dem Code und lädt den Stand. Spätere Änderungen müssen explizit gespeichert werden. Bei Versionskonflikten zuerst die lokale Datei sichern und entscheiden, welcher Stand weitergespielt wird. Es gibt keine automatische Zusammenführung. Solo-Spielstände sind nicht für kompetitive Ranglisten vertrauenswürdig.

## Koop

Der Expeditionsplan trennt Seed, Teilnehmerkennung, Klasse, Startposition und Gegner-Skalierung von der lokalen Eingabe. Das Spiel startet weiter mit einem Helden. Für echte Gruppen fehlen noch ein autoritativer Spielserver, Lobby, Synchronisation der Aktionen, Wiedereinstieg und individuelle Beuterechte. Kontocodes dürfen niemals als Einladungen oder Teilnehmerkennungen genutzt werden.
