# Dungeon Reborn 0.107.0 · Komfort und Steuerung

Über Optionen im Hauptmenü lassen sich Tasten, Lautstärke, Menüschrift, reduzierte Effekte und das Bildlimit einstellen. Diese Einstellungen bleiben im Browser. Heldenexporte enthalten die drei Build-Plätze pro Held. Ältere Spielstände erhalten leere Plätze. Unter Meine Helden bleiben Export, Import und Wiederherstellung erreichbar.

- Builds speichern Ausrüstungs-IDs, Gestaltung, Talentpfade und Runen. Fehlt ein Gegenstand, bleibt der aktuelle Build aktiv. Hole eingelagerte Gegenstände vor dem Wechsel zurück. Ein gespeicherter Build kopiert keine Gegenstände und setzt keine Verbesserungen zurück.
- Die Trainingspuppe misst 15 simulierte Sekunden an einem stationären Ziel. Der Vergleich nutzt einen festen Startwert, 60 Schritte pro Sekunde und automatische Angriffe. Der pausierte Lauf zeigt separat den tatsächlichen Durchschnitt seit dem Start und die letzten 30 aufgenommenen Funde.
- Schnellreise führt zu sechs Stadtstationen. Das Bestiarium ist bereits vor dem Kampagnenabschluss zugänglich.
- Standardcontroller nutzen den linken Stick für Bewegung und den rechten zum Zielen. RT greift an, B weicht aus, RB startet Spezial, X die Technik, Y öffnet das Inventar und Start pausiert. Das Steuerkreuz navigiert durch Menüs, A bestätigt. Die Namenseingabe verlangt eine Bildschirm- oder Hardwaretastatur.
- Stufenzeichen I bis VI ergänzen die Seltenheitsfarben. Der reduzierte Effektmodus entfernt Kamerabeben und ausgewählte Partikel. Angriffswarnungen bleiben sichtbar.

## Prüfgrenzen

Die automatisierten Tests prüfen alle sechs Klassen, Build-Wechsel mit verlorener Ausrüstung, Trainingsisolation, Tastenbelegung, virtuelle Controllerdaten sowie Zeitschritte bei 30, 60 und 120 Hz und nach einem langen Frame. Die Browserstrecke verwendet Chromium und ein WebKit-Touchprofil. Ein Bildlimit ist keine garantierte Bildrate. Messungen auf Referenzhardware bei 1080p und auf echten Mobilgeräten sowie ein physischer Controller-Test stehen aus.
