# Dungeon Reborn – Game Design Document

**Design-Baseline 1.0 · 28.12.2026 · Ausgangsspiel 0.99.8**

Dieses Dokument ist die verbindliche Entwicklungsrichtung für Realm Runners – Dungeon Reborn. Die [technische Roadmap](TECHNICAL-ROADMAP.md) definiert die Reihenfolge und Abnahme. Festgelegt sind Spielprinzipien, Systeme und Qualitätsgrenzen; konkrete Mengen, Kosten, Formeln und Spielzeiten sind ausdrücklich initiale Balancing-Ziele, die durch Tests angepasst werden. Bestehende visuelle Standards bleiben gültig: [Character Art Standard](character-art-standard.md), [Animation Master Spec](character-animation-master-spec.md).

## 1. Vision und Zielgruppe

Eigenständiges düsteres Top-down-Action-RPG mit detaillierter Pixel-Art, dauerhaftem Charakterfortschritt und einer begehbaren, aus Ruinen wiederaufgebauten Metropole. Genre-Inspiration: tiefes Loot und unterschiedliche Builds, präziser Hack-and-Slash-Kampf, sichtbarer Siedlungsaufbau. Keine Übernahme fremder Figuren, Karten, Texte, Grafiken, Oberflächen oder Musik.

Primär Einzelspieler, PC mit Maus/Tastatur; bestehendes mobiles Dual-Stick-Spiel bleibt unterstützt, Controller folgt. Kein Online-Zwang, kein Echtgeldvorteil, kein verpflichtender Saisonreset. Ziel: kurze sinnvolle Sitzungen ab 20 Minuten sowie 100–200+ Stunden freiwillige Progression; keine garantierte Spielzeit.

Drei gleichwertige Säulen: **Kämpfen – Sammeln – Aufbauen.** Die Stadt ist ein realer Ort, kein Menü. Permanente Charaktere ersetzen den Run-Neustart als primären Modus; Dungeon, Turm und Endlosmodus bleiben als getrennte, freiwillige Herausforderungen erhalten. Temporäre Run-Boni dürfen nicht in permanente Builds auslaufen.

## 2. Spielschleife und Progression

1. Im sicheren Stadthub Auftrag wählen, Ausrüstung und Fähigkeiten vorbereiten.
2. Portal oder Stadtausgang nutzen; Region, Schwierigkeit und Ziel wählen.
3. Gegnergruppen bekämpfen, optionale Räume erkunden, Ressourcen sammeln, Bewohner befreien, Boss besiegen.
4. Zurückkehren, Beute vergleichen, zerlegen, lagern oder verbessern. Erledigte Ziele und geborgene Ressourcen bleiben dauerhaft erhalten.
5. Stadtprojekt auswählen, Gebäude ausbauen, Bewohner zuweisen; neue Rezepte, Quests, Regionen oder Fähigkeiten freischalten.
6. Mit verändertem Build oder anderem Charakter erneut aufbrechen.

Jede abgeschlossene Expedition liefert auch bei unbrauchbaren Item-Drops garantierten Stadtfortschritt. Kleine Ziele pro Ausflug (10–25 min als Richtwert), mittlere Ziele pro Abend, große Meilensteine über mehrere Abende. Kein Pflichtgrind derselben Route. Tod beendet die Expedition, nicht den Charakter oder Stadtfortschritt; bereits verbuchte Beute bleibt erhalten, nur laufende Begegnung/unerfüllte Bonusziele und temporäre Buffs gehen verloren. Keine Erfahrungsschulden und kein dauerhaft zerstörtes Gebäude. Schwierigkeit freiwillig; alle Story-Pflichtziele auch ohne optimierten Build erreichbar.

## 3. Geschichte und Welt

Arbeitstitel der Stadt: **Aschenwacht**. Ein magischer Bruch zerstörte die einstige Hauptstadt und verstreute ihre Bewohner. Die Portale sind instabil geworden. Der Held baut die Ruinen wieder auf, rettet Überlebende, stellt das Portalnetz wieder her und erfährt, warum die Katastrophe geschah. Jeder Regionsboss bringt ein Fragment des alten Netzes zurück. Im Finale wird der Bruch stabilisiert, wodurch die Stadt und das Endgame statt eines erzwungenen Neustarts weiterexistieren.

Die Geschichte wird durch kurze Dialoge, sichtbare Veränderungen der Stadt, Fundstücke und optionale NPC-Quests erzählt. Keine langen Pflichtdialoge zwischen Kämpfen. Gebietsbosse mit eigenständigen Silhouetten und lesbaren Angriffen.

| Region (Arbeitstitel) | Identität / Ressourcen | Ziel / beispielhafte Belohnung |
|---|---|---|
| Verfluchter Wald | Verwachsene Ruinen, Holz, Kräuter | Wurzeltitan, Zimmermann und Schmied befreien |
| Verlassene Minen | Gänge, Loren, Eisen, Stein, Edelsteine | Erzkoloss, Bergbaumeister, Mine |
| Verseuchte Sümpfe | Giftnebel, Stege, seltene Kräuter | Moderherz, Alchemistin, Labor |
| Frostgebirge | Eis, Festungen, seltene Erze, Runen | Frostwächter, Runenmeister |
| Gefallene Kathedrale | Krypten, Seelenessenzen, Relikte | Siegelhüter, Gelehrte, Portalfragment |
| Abgrund | Verzerrte Räume, uralte Relikte | Bruchkern, Endgame-Portalnetz |

Handgefertigte Landmarken und thematische Raummodule bilden prozedural verbundene Gebiete; Seitenwege, Geheimnisse, Abkürzungen und optionale Dungeons. Nahtlose große Welt ist kein Muss: klar verbundene Regionen mit Wegpunkten bevorzugt. Regionale Ressourcen bleiben im Endgame relevant durch skalierte Varianten und Rezepte. Begegnungen: wandernde Händler, versteckte Schreine, Schatzdiebe, Rettungsmissionen, besondere Portale und Elitegruppen. Kein verlorener Fortschritt durch zufällig ausbleibende Pflicht-NPCs.

## 4. Charaktererstellung

Mehrere benannte Charakterplätze pro lokalem Profil; sechs bestehende Klassen. Erstellen, Vorschau, Auswählen, Umbenennen, bestätigtes Löschen (Stadt bleibt erhalten). Klasse beim Erstellen verbindlich; Erscheinung später bei Schneiderei ändern. Keine Werteboni durch kosmetische Wahl.

Vorgefertigte kompatible Varianten für Gesicht, Haut, Frisur/Haarfarbe, Bart (soweit sichtbar), Körperprofil, Kleidungsfarben, Kopfbedeckung und kleine Accessoires. Geschlechts-/Präsentationsvarianten sind kosmetisch; Klassenbezeichnung bleibt über stabilen internen Schlüssel eindeutig. Varianten zuerst über geprüfte Paletten und austauschbare Teile, später zusätzliche vollständig geprüfte Silhouetten. Geschlossene Helme/Maske/Hut bleiben charaktertypisch; unsichtbare Optionen ausblenden. Vorschau in acht Richtungen, Idle/Lauf/Angriff; keine generischen aufgeklemmten Waffen oder Verformung der bewährten Sprites. Standarddesign jedes bestehenden Helden unverändert verfügbar.

| Klasse / bestehende ID | Ressource und Kernidentität | Drei eigene Zweige (Ziel) |
|---|---|---|
| Magierin / mage | Mana, Stab und Zauberfokus, Kontrolle | Pyromantie (Brennen/Feuersturm), Kryomantie (Frostschild/Blizzard), Arkanmagie (Kettenzauber/Manaschild) |
| Jäger / hunter | Fokus, Bogen/Armbrust, Bewegung und Zielen | Scharfschütze (Durchschlag/Krit), Waldläufer (Mehrfachschuss/Mobilität), Fallenmeister (Fallen/Kontrolle) |
| Kreuzritter / warrior | Entschlossenheit, Nahkampf und Schild | Wächter (Block/Schildstoß), Inquisitor (Lichtaura/Richturteil), Kriegsherr (Spalten/Wirbelwind) |
| Beschwörer / summoner | Seelenenergie, Siegelbuch, Diener | Nekromant (viele Diener), Hexenmeister (Flüche), Seelenbinder (wenige starke Diener) |
| Glaskanonier / glasscannon | Munition und Hitze, Kristallkarabiner | Artillerist (Explosionen), Präzisionsschütze (Einzelziel), Überlader (Risiko/Überdruck) |
| Alchemist / alchemist | Reagenzien, Wurftränke, Feuer/Gift/Frost | Toxikologe (Schaden über Zeit), Sprengmeister (Kettenreaktionen), Mutagenist (Selbstverstärkung) |

Klassen müssen sich mechanisch und optisch unterscheiden, nicht nur durch Schadensfarben. Waffen- und Skill-Kompatibilität aus Datenregeln prüfen; vorhandene Waffenmodelle, Schild und Begleiter vollständig bewahren. Jeder Held bleibt solo spielbar.

## 5. Skilltrees, Runen, Meisterschaften

Jede Klasse erhält einen eigenständigen gerichteten Talentgraphen, drei kombinierbare Zweige, eigene aktive Fähigkeiten, passive Knoten, Schlüsseltalente und abschließende Meisterschaften. Zielumfang pro Klasse: 18 aktive, 45 passive, 9 Schlüsseltalente, 3 Meisterschaften (75 Knoten; 450 insgesamt). Das sind Inhaltsziele, kein Launch-Zwang. Erste spielbare Version: mindestens 12 substanzielle Knoten je Klasse mit drei Zweigen, je Zweig aktiver Skill und spielverändernder Endknoten. Keine identischen Kopien.

Ziel-Level 100, ein Skillpunkt pro Level ab 2; Level 1 Grundangriff und aktive Klassenfähigkeit; Level 5 passive Auswahl, 10 erweiterte Skills, 15 Spezialisierung, 25 Schlüsseltalente, 40 fortgeschrittene Mechaniken, 50 Meisterschaft, 60–100 Endgame. Punktebudget präzisieren: mehr verfügbare Talent-Ränge als maximal verteilbare Punkte (z. B. Ränge 1–3 bei passiven Knoten plus Zweigvoraussetzungen); höchstens eine aktive Meisterschaft pro Build. Freie frühe Respecs, später moderate Goldkosten mit Vorschau; kein irreversibler Fehlbuild. Keine Grundfähigkeit hinter Stadtgrind. Vier frei belegbare aktive Slots zusätzlich zu Grundangriff, Dash und Ult als Ziel; mobile Bedienbarkeit separat testen.

Runen verändern das Verhalten einer Fähigkeit (z. B. drei kleinere Feuerbälle, Kettenexplosion, Umwandlung zu Kälte oder langsamer Meteor). Eine Verhaltensrune pro Skill zunächst; klarer Trade-off, nicht immer mehr DPS. Ausrüstungssockel für Stat-/Effektrunen getrennt von Skillrunen. Klassen-, Skill- und Waffenvoraussetzungen sichtbar; keine Proc-Endlosschleifen.

Waffenmeisterschaft steigert durch sinnvolle Kampfnutzung Erfahrungen je Waffentyp; Meilensteine geben Varianten passender Angriffe, passive Spezialisierung und kosmetische Auszeichnungen. Kein XP für Leerschläge/Trainingspuppen. Wechsel bleibt attraktiv; nicht alle Zweige müssen jede Waffe erlauben.

## 6. Kampf und Grafik

Direkte Steuerung, unabhängige Bewegung/Zielrichtung, sichtbare Trefferflächen, zeitlich erkennbare Windups, sichere Ausweichfenster, Bossphasen. Keine unvermeidbaren Trefferketten. Klassenressourcen regenerieren unterschiedlich; Basisangriff ohne Softlock immer möglich. Schadenstypen physisch, Feuer, Kälte, Blitz/Arkan, Gift und heilig; Rüstung reduziert physischen Schaden, Widerstände wirken auf den zugehörigen Elementtyp. Krit, Block, Ausweichen, Barriere, Lebensraub, Durchdringung, Brennen/Gift/Blutung/Frost/Schock, Ressourcenregeneration. Begrenzte Mitigation, interne Proc-Cooldowns und Schadensobergrenzen für problematische Interaktionen. Reihenfolge: Basis und Skillkoeffizient → additive/modifizierende Faktoren → Krit → Verteidigung → Barriere/HP → einmalige Folgeeffekte; DoT/Krit-Regeln explizit pro Effekt. Tooltips zeigen Einheiten und Gesamteffekt. Bossmechanik soll gutes Spielen belohnen, nicht nur hohe Werte.

96×96 logische Zellen, acht Richtungen, einheitliche Lichtquelle, Fußanker und Pixeldichte, echte richtungsspezifische Idle-, Walk-, Attack-, Cast/Special-, Dash-, Hurt-, Death- und Waffenaktionen. Erhalt der vorhandenen Projektilursprünge, Waffengriffe, Schildseite und Begleiterkontakte. Keine Spiegelung asymmetrischer Ausrüstung. Stadt und Regionen mit kompatibler Kamera, atmosphärischem Licht, Tiefensortierung, lesbaren silhouettes und optional reduzierten Effekten.

## 7. Loot, Inventar und Crafting

Bestehende Seltenheiten bleiben erhalten: gewöhnlich, ungewöhnlich, selten, episch, legendär, mythisch. Seltenheit ist kein automatischer DPS-Sieg. Basistyp, Gegenstandsstufe, Voraussetzungen, Qualität, Affixe/Tiers, Sockel, optionale Set-Zugehörigkeit und besonderer Effekt. Legendäre/Mythische Effekte verändern Build-Regeln. Seltene Items können durch gute Affixe und Crafting konkurrenzfähig bleiben.

Persistenter persönlicher Rucksack und Ausrüstung; gemeinsames Lager mit Suche, Kategorien, Sortierung, Vergleich, Favorit-/Sperrmarkierung und stapelbaren Materialien. Bestehende Slots zunächst weiterverwenden, später differenzierte Rüstungsslots nur mit Migration. Automatische Ressourcenaufnahme; Item-Loot manuell/Filterfarben, Name und Geräusch optional. Lootfilter blendet nur Anzeige aus, vernichtet nie Items. Voller Rucksack: Item bleibt liegen oder sichere Rückkehrtruhe mit klarer Kapazität; kein stiller Verlust. Handel, Zerlegen, gezielte Drops, Bossgarantie für Progressionsmaterial; keine Echtgeldkäufe.

Crafting-Stadtprogression: Qualität erhöhen → Affixe neu würfeln → hinzufügen/gezielt verändern → Sockel/Runen → legendäre Effekte → Meisterrezepte/Mythisch. Kosten, mögliche Ergebnisse, Risikoschritt und Voraussetzungen vor Bestätigung anzeigen. Begrenzte Affixplätze, eindeutige Konfliktgruppen, gesperrte/ausgerüstete Items nicht versehentlich zerstören. Bei Fehler keine Abbuchung. Materialien und Gold durch Crafting und Bau verbrauchen, nicht durch verpflichtenden Unterhalt.

## 8. Stadtentwicklung

Feste, handgestaltete Bauplätze statt freier Städtebau-Simulation. Stadt bleibt begehbar, sicher und mit wachsender Aufenthaltsqualität. Neue Gebäude verändern Silhouette, Straßen, Beleuchtung, NPC-Routen und Stadtviertel; zentrale Schnellwege ab späteren Stufen. Eigenes Banner, Wegbelag, Brunnen, Bäume, Statuen, Laternen, Dekorationen. Alle Viertel sind erreichbar, Spezialisierung umstellbar gegen überschaubare Kosten. Stadt über alle Charaktere eines Profils geteilt.

| Stufe | Richtwert Spielstunden | Meilenstein und neue Funktionen |
|---|---:|---|
| I Lager | 0–2 | Feuerstelle, Truhe, erster Überlebender, Unterkunft, Portal |
| II Weiler | 2–6 | Schmied, Händler, Holzfäller, Qualitätsupgrade |
| III Dorf | 6–15 | Labor, Werkstätten, Steinbruch/Mine, Bewohnerproduktion, erste Expeditionen |
| IV Kleinstadt | 15–30 | Rathausplatz, Gildenhalle, Gasthaus, Akademie, Verzauberung |
| V Festungsstadt | 30–55 | Mauern, Wachen, Runenschmiede, Schatzkammer, Elite-Dungeons |
| VI Hauptstadt | 55–90 | mehrere Viertel, Meisterhandwerker, erweitertes Portalnetz |
| VII Metropole | 90+ | Monumente, Mythisch-Crafting, Endgame-Portale, Viertelmeisterschaften |

Stadtstufen verlangen Ressourcen, ausgewählte Gebäude und Story-Meilenstein, nicht bloß eine XP-Leiste. Bau und Verbesserung sofort nach Zahlung; kein Wartezwang. Erstes Gebäude nach erstem Dungeon. Beispiel: Schmiede II kostet 150 Holz, 100 Stein, 50 Eisen; Startwerte werden anhand der ersten Runs kalibriert.

| Gebäude | Start/Stufenmaximum (Ziel) | Funktionsentwicklung |
|---|---|---|
| Rathaus | I/7 | Stufe, Einwohner, Bauplätze, Viertel |
| Wohnhäuser | I/10 | Arbeitskräfte, NPC-Plätze |
| Lagerhaus | I/10 | Lagerfächer, Suche, Materialien |
| Portalstation | I/10 | Regionen, Wegpunkte, Endgame-Ränge |
| Schmiede | II/10 | Qualität, Affixe, Meisterrezepte |
| Marktplatz | II/10 | Kaufen, Verkaufen, gezielte Angebote |
| Holzfäller | II/10 | höhere Produktion, Holzrezepte |
| Steinbruch | III/10 | Steinproduktion |
| Mine | III/10 | Erz/Edelsteine |
| Alchemielabor | III/10 | Tränke, Bomben, Elixiere |
| Gildenhalle | III/10 | Aufträge, Expeditionen, Meisterschaftsquests |
| Akademie | IV/10 | fortgeschrittene Skillvarianten/Forschung |
| Gasthaus | IV/5 | Bewohnerquests, optionale Buffs |
| Trainingshalle | III/5 | DPS, Respec, Build-Speicher |
| Runenschmiede | V/10 | Runen, Sockel und Anpassung |
| Schatzkammer | V/10 | Austausch, Wirtschaftsprojekte |
| Tempel | IV/10 | alternative Segen, begrenzte Boni |
| Stadtmauer | V/7 | optionale Verteidigung |
| Schneiderei | III/5 | kosmetische Charakteroptionen |
| Ruhmeshalle | IV/5 | Chronik, Trophäen, Baupläne |

Gebäudemaximum darf Rathausstufe plus definierte Freischaltungen nicht überschreiten; Stufen ohne neue Funktion werden zusammengelegt. Verzauberung ist zunächst Teil von Akademie/Runenschmiede, kein doppeltes System. Viertel: Magie, Militär, Handel, Handwerk, Wissen, Alchemie. Pro Viertel wählen zwischen horizontalen Boni (Rezepte, Ressourcentausch, spezialisierte Lootpools) statt unkontrollierter globaler DPS-Skalierung.

## 9. Bewohner und Wirtschaft

Benannte Spezialisten werden über garantierte Rettungs-/Storyquests freigeschaltet, haben Persönlichkeit, Werkstatt, kurze Questreihe und Fachmeisterschaft. Gewöhnliche Bewohner arbeiten in frei zuweisbaren Jobs; keine Mehrfachbelegung. Bevölkerung wächst über Unterkünfte, gerettete NPCs und Stadtstufe. Niemand verhungert, keine täglichen Strafen.

Ressourcen: Gold (Handel und Crafting), Holz (Bau), Stein (Fundamente), Eisen (Schmiede), Kräuter (Labor), Kristalle (Magie), Seelenessenzen (Runen), Bossessenzen (Schlüsselprojekte), uralte Relikte (Endgame). Aktive Drops primär; passive Produktion deckt Grundbedarf, nicht den gesamten Fortschritt. Bewohnerproduktion auch offline, initial maximal acht Stunden und durch Lager begrenzt; negative Zeitdifferenz ergibt null, Speicherzeitpunkt bei Auszahlung atomar aktualisieren. Kein tägliches Abholziel, keine Pflichtmechanik zur Gerätezeit. Beispiel Holz/Stunde = Arbeiter × (8 + 4 × Gebäudestufe); Rate, Lager und Ausgleichsmaterialien nach Test. Bossschlüssel niemals passiv unbegrenzt produzierbar. Ressourcenübersicht zeigt Quelle, Lager, Rate, Projektbedarf, fehlende Mengen.

## 10. Endgame und Langzeitmotivation

Nach Storyabschluss geht Stadtentwicklung weiter. Instanzierte Dimensionsportale mit Rängen, frei wählbaren Modifikatoren und transparentem Risiko/Belohnung; Beispiel: Gegner +40% Feuer, Eliteleben +60%, Heilung -25% gegen mehr Loot und Ressourcen. Modifikatoren dürfen keinen Build vollständig abschalten; unpassende Kombinationen ausgeschlossen. Vielfalt durch Regionsvarianten, optionale Zieltypen, Kopfgelder, seltene Begegnungen, Bossprüfungen, zeitlich unbeschränkte Expeditionen. Turm und Endlosmodus mit eigenen Rekorden bleiben ergänzende Modi.

Metropole erweitert sich durch Monumente, alternative Spezialisierungen, Sammlungen und kosmetische Trophäen. Ruhmeshalle dokumentiert Bosse, Bestiarium, legendäre Items, NPCs, Baupläne, Geheimnisse. Bestiarium zeigt bekannte Schwächen und Drops. Optionale Stadtverteidigung ohne permanente Bauschäden. Kein Machtzwang durch tägliche Quests, kein saisonaler Reset. Neue Charaktere teilen Stadt, Rezepte und Lager, leveln und skillen eigenständig; Ausrüstung bleibt an Level-/Klassenanforderungen gebunden. Build-Speicher mit Ausrüstung/Skills/Rune-Vorschau, fehlende Items klar markieren.

## 11. Bedienung und Qualitätsregeln

Klarer Hub mit Portal, Werkstätten, Lager und Einstellungen; HUD kompakt (Leben, Klassenressource, aktive Slots/Dash/Ult, Minimap, Ziel). Vergleichbare Itemwerte, Filter/Suche, automatische Materialsammlung, Lootlog, Schnellreise, Charakterstatistik und Schadensanalyse mit Trainingspuppe, separate Build-Sets. Tastaturbelegung, Touch-Sticks unabhängig, Controller mit Fokusnavigation, skalierbare Schrift, Farbsymbole zusätzlich zu Rarity-Farben, Effekte/Audio regelbar, Pause im Einzelspieler. Keine externe Kontopflicht. Autosave, sichtbarer Speicherfehler, Export/Import und Wiederherstellung; nie unbemerkt alten Fortschritt löschen.

## 12. Umfang und Grenzen

Erstes Ziel ist ein vollständiger, wiederholbarer Vertical Slice, nicht die gleichzeitige Umsetzung aller 20 Gebäude, 450 Talente und Regionen. Verbindlich sind eigenständige Stadt, persistente Charaktere, sechs vorhandene Klassen, klassenexklusive Entwicklung, Kampffeedback und Erhalt der Artwork-Qualität. Ausbauziele werden erst nach funktionierendem Kernloop skaliert. Multiplayer, PvP, Onlinehandel, Reittiere, Jahreszeiten, freie Bauphysik, komplexe Versorgung und monetarisierte Wartezeiten sind ausdrücklich außerhalb des aktuellen Umfangs. Inhaltliche Erweiterungen folgen messbaren Spieltests; Änderungen an diesen Grundentscheidungen in GDD und Roadmap dokumentieren.
