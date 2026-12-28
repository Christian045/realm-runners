# Dungeon Reborn 0.106.0 · Dimensionsportale

Nach dem sechsten Fragment öffnet das Waldportal in Aschenwacht die Ruhmeshalle. Jede Region lässt sich ohne Eintrittskosten, Tageslimit oder Reset wiederholen. Die Stadt teilt Ränge und Ruhm zwischen Helden. Der Sieg auf dem höchsten offenen Rang schaltet den nächsten bis Rang 12 frei.

| Auftrag | Ziel | Risikopunkte zusätzlich zum Rang |
|---|---|---|
| Bossprüfung | Gebietsboss besiegen | 2 |
| Kopfgeld | Elitekammer räumen | 0 |
| Expedition | Drei Kampf-, Elite- oder Bosskammern räumen | 2 |
| Stadtverteidigung | Drei Wellen am Außenposten in der Elitekammer überstehen | 1 |

Bei jedem vierten Seed bewacht eine Schatzwache eine Kampfkammer. Die Verteidigung findet im gewählten Gebiet statt. Niederlagen zerstören keine Stadtgebäude. Für den Abschluss das Rückportal in der letzten Zielkammer verlassen und erneut betreten.

## Risiko und Prämien

Jeder Rang über 1 erhöht Gegner-LP um 7 % und Schaden um 2,5 %. Je eine Wahl pro Gruppe ist optional. Panzerung oder Titanen geben zwei Risikopunkte, Zorn zwei und Jagd einen. Panzerung mit Zorn ist gesperrt. Kein Modifikator verbietet Heilung, Fähigkeiten oder bestimmte Schadensarten.

- Bei Zielerfüllung erscheinen 1 + abgerundetes Risiko / 7 zusätzliche Ausrüstungsstücke ab Selten. Einsammeln vor der Rückkehr.
- Bei erfolgreicher Rückkehr werden Risiko + 2 Ruhm und wahlweise 4 + 2 × Risiko Eisen oder 1 + abgerundetes Risiko / 3 regionale Materialien gutgeschrieben. Die Division wird jeweils vor dem Abrunden ausgeführt.
- Das Handelsviertel bringt zusätzlich vier Eisen und das Werkviertel eine regionale Ressource pro Sieg. Wacht und Sternentor schmücken das Stadtportal.
- Die Chronik zeigt die letzten 30 beendeten Läufe. Funde zählen erzeugte Ausrüstung einschließlich liegen gelassener Stücke. Die Bestenliste je Region bleibt erhalten.

## Tests

Die Datei tests/endgame.test.js simuliert mit direkter Positionierung und Trefferaufrufen je zwölf Siege und eine Niederlage pro Klasse. Sie prüft Sperren, Belohnungen, Wiederladen, Ranggrenzen und Erhalt der Rekorde. Die lokalen Daten stehen in endgame-runs.csv. Der Browserlauf ergänzt die Portalbedienung und prüft je Klasse einen Vertrag. Diese Tests messen keine manuelle Spielbalance.
