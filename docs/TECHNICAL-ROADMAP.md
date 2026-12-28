# Dungeon Reborn – Technische Roadmap und Abnahme

**28.12.2026 · Design-Baseline 1.0**

Siehe [Game Design Document](GAME-DESIGN.md). Diese Roadmap ist ein Implementierungsauftrag, kein Bericht angeblich bereits fertiggestellter Spielsysteme. Ausgangspunkt: [Commit 0.99.8](https://github.com/Christian045/realm-runners/commit/0ff8f1bdb9b37e84353a891514f410906eff80f6) (Version 0.99.8 gemäß package.json, Commit 0ff8f1b). Die Analyse basiert auf dem Repository-Baum und den gelesenen Quelltexten; kein neues Laufzeitergebnis behauptet.

## 1. Bestandsaufnahme

| Bestand (Dateien auf Ausgangscommit) | Wiederverwendung / Lücke |
|---|---|
| [package.json](../package.json), [index.html](../index.html), [src/main.js](../src/main.js), [styles.css](../styles.css) | Browserbasiertes HTML5-Canvas-Spiel, native ES-Module, Python-HTTP-Server, statisch auslieferbar. Kein Engine-Wechsel notwendig. main.js verbindet UI, Modulversionen, Input, Render und Game; Menü-HTML muss in eigenständige Screens aufgeteilt werden. |
| [src/game.js](../src/game.js) | Große zentrale Game-Klasse (ca. 80 KB), Run-Lifecycle, Gegner, Spieler, Loot, Statistik, Turm, Treffer, Fähigkeiten. Spielerinventar im Run, Gold/Statistik als Meta-Fortschritt. Neue Kampagne über Adapter und getrennten Lifecycle, nicht durch Komplettumschreibung. |
| [src/progression.js](../src/progression.js), [src/statistics.js](../src/statistics.js) | localStorage-Schlüssel realm-runners-roguelite-v1, alte Plattformerspeicherung realm-runners-save-v2 nur eingeschränkt importiert. Normalisierung verwirft unbekannte Felder. Neue versionierte Profil-/Charakter-/Stadt-Speicherung erforderlich. |
| [src/data.js](../src/data.js), [src/specializations.js](../src/specializations.js) | Sechs IDs warrior/hunter/mage/glasscannon/summoner/alchemist. warrior heißt im Datenbestand Krieger, Designname Kreuzritter. Bestehende Spezialisationen: je drei für warrior/hunter/mage, je eine für die anderen. Neue drei Zweige je Klasse nicht als bereits vorhanden behandeln. |
| [src/loot.js](../src/loot.js), [src/affixes.js](../src/affixes.js), [src/buildcraft.js](../src/buildcraft.js) | Sechs Rarities, Item-Basen, Klassenrestriktion, Ausrüstung, Affixe, Sets und Run-Powers sowie rudimentäre Gold-Talente für alle sechs Klassen. Vorhandene Rarity-IDs beibehalten, persistente Item-Instanzen und Skillpunktgraph ergänzen. |
| [src/dungeon.js](../src/dungeon.js), [src/navigation.js](../src/navigation.js), [src/encounter-planner.js](../src/encounter-planner.js) | Seeded Generator (16 Räume, 15×11 Tiles als Grundraster, verschiedene Formen/Spezialräume), Navigation und Encounter-Planung. Nutze als Instanzgrundlage; Regionendaten, Portalgraph, sichere Stadtmap ergänzen. |
| [src/boss.js](../src/boss.js), [src/tower.js](../src/tower.js), [src/tower-relics.js](../src/tower-relics.js), [src/difficulty-director.js](../src/difficulty-director.js) | Bossphasen, zehnstufiger Turm, Relikte und Skalierung. Erhalten; Kampagnenboss-/Endgame-Regeln trennen, alte Herausforderungen weiterhin separat startbar. |
| [src/hero-sprites.js](../src/hero-sprites.js), [src/hero-animation.js](../src/hero-animation.js), [src/hero-aim.js](../src/hero-aim.js), [src/held-gear.js](../src/held-gear.js), [src/render.js](../src/render.js) | Klassen verfügen über unterschiedliche Art-Pipelines (Atlas, Full-body, Rig, Waffencoordinates). Vereinheitliche Appearance-Vertrag, nicht die vorhandenen Grafiken. Palette-/Layer-Varianten dürfen Waffenanker oder Trefferzeitpunkte nicht verschieben. |
| [src/input.js](../src/input.js), [src/interface.js](../src/interface.js), [src/touch-guard.js](../src/touch-guard.js) | Desktop und unabhängige Touch-Ziel-/Bewegungssteuerung, bestehendes Inventar und HUD. Neue Hub-Interaktion und aktive Skillleiste ohne Regression; Controller als spätere Erweiterung. |
| [docs/character-art-standard.md](character-art-standard.md), [docs/character-animation-master-spec.md](character-animation-master-spec.md), [src/animation-lab.js](../src/animation-lab.js) | Verbindliches 96×96-/8-Richtungs-Qualitätsniveau, Galerie und bestehende visuellen Verträge. |
| [Workflow](../.github/workflows/test.yml), [tests](../tests/) | Node 22, npm test (explizite Testdateiliste), Playwright Chromium/WebKit, zahlreiche Klassen-, Kampf- und Browserregressionen, Screenshot-Artefakte. Neue Tests in tatsächliche npm-/CI-Ausführung aufnehmen und nicht bloß Dateien anlegen. |

Risiken: zentrale Game-Klasse, per URL Query versionierte Importketten (Caches), inkompatible Sprite-Pipelines, dauerhafte Wirtschaft/Items aus bisher temporären Runs, alte Save-Normalisierung, Content-Multiplikation. Kein Beleg für fertige begehbare Stadt, Offline-Wirtschaft, mehrere Charakterplätze oder vollwertige individuelle Skilltrees im analysierten Code.

## 2. Zielarchitektur (neue Module als Vorschläge)

Keine neue Engine, kein Backend erforderlich. Neue reine Domänenfunktionen zuerst, UI/Render erst als Adapter. Wirtschaft, Inventar und Skillgraph dürfen Game/DOM/Canvas nicht importieren. Stabile Daten-IDs statt übersetzter Namen; Klassen-IDs unverändert. Seedbare Zufallsfunktionen und injizierbare Uhr für reproduzierbare Tests.

- src/campaign/profile.js, save.js, migrations.js: Profilzustand, Validierung, atomare Commands und Recovery.
- src/campaign/characters.js, appearance.js, talents.js, skills.js, mastery.js: Charaktererstellung, Build, Klassendefinition und Kompatibilitätsregeln.
- src/campaign/items.js, crafting.js, economy.js: Inventartransfer, Produktion, Rezepte und Transaktionen. Nutze bestehende loot.js/affixes.js/buildcraft.js über explizite Adapter.
- src/campaign/town.js, town-map.js, residents.js: Bauplätze, Gebäude, NPCs, Stadtstufen, Produktionsjobs und Spezialisierungen.
- src/campaign/regions.js, quests.js, expedition.js: Karten-/Portalgraph, Story, Belohnung, Übergang Hub↔Instanz.
- src/campaign/endgame.js, collections.js: Portale, Modifikatoren, Chronik und Monumente.
- src/screens/: Profil/Charakterauswahl, Erstellung, Stadtverwaltung, Skilltree, Inventar, Regionenauswahl; src/main.js als Orchestrator mit sauberem Lifecycle.
- Game/Renderer bleiben Kampf-Adapter; extrahiere schrittweise Tests/Module bei Bedarf, kein Big-Bang-Refactor. Zustände: menu → character_select/create → town → expedition → result → town; pause/inventory transient; optionale alte Modi getrennt.

### 2.1 Speichermodell und Datenvertrag

Neuer Schlüssel z. B. realm-runners-campaign-v2, explizite schemaVersion. Der alte v1-Schlüssel bleibt unberührt, Backup vor Migration; kein Überschreiben des Plattformers. Eine lokale Profilwurzel mit persistentem Snapshot und Backup; bei Platzproblemen ggf. IndexedDB, nicht stillschweigend zwischen Backends wechseln.

| Entität | Minimale Felder |
|---|---|
| Profile | schemaVersion, revision, selectedCharacterId, characters, town, stash, collections, settings, legacyImport, appliedRewards |
| Character | id, name, classId, appearancePresetIds, level, xp, unspentSkillPoints, talents, activeSkills, skillRunes, weaponMastery, inventoryIds, equipmentSlots, classQuestState, buildPresets |
| ItemInstance | id, baseId, rarityId, itemLevel, quality, affixes (id/tier/value), sockets, setId, binding/lockFlag |
| Town | stage, buildings (plotId, buildingId, level, specialization), resources, residents (id, unlockFlags, job), unlockedRegions, research, cosmetics, productionClock |
| RunSession | unique expeditionId, characterId, seed, regionId, mode, modifiers, completedObjectives, rewardLedger, checkpoint, ephemeralCombatState |

Persistente Items genau einem Besitzer/Slot zuordnen; transferiere IDs statt Duplikate. Ressourcen ganzzahlig, nicht-negativ, begrenzt; Statwerte endlich. Keine bloßen UI-Checks: Commands validieren Schema, Klassenvoraussetzungen, Kosten, Grundstück, Arbeiter, Item-Slots und Revision. Erfolgreicher Command schreibt einen konsistenten neuen Snapshot; fehlgeschlagener Command ändert nichts. Save-Fehler sichtbar, Recovery vom validierten Backup, Export/Import mit Schema-/Größenprüfung, niemals ungefragt beschädigtes Original löschen.

Migration v1: einmalig ausgewählte Klasse als importierbaren Standardheld, bestehendes Gold, Statistik und Erfolge übernehmen, altes Talent-/Upgradeprofil und Turmrekorde in separatem Legacy-Zweig behalten. Kein unkontrolliertes Umrechnen von Gold-Talenten zu Skillpunkten; auf Wunsch transparenter Startbonus erst nach Balancing. Neues Profil darf Legacy-Modi weiterhin lesen. Wiederholung der Migration idempotent. Nur dauerhaft vorhandene Werte übernehmen; Run-Items nicht fälschlich als rückwirkend gespeichert behaupten. Bestehende Daten vor Testmigration kopieren.

Loot-/Quest-/Bossvergabe idempotent (expeditionId + eventId). Belohnungen an definierten Checkpoints buchen: Ressourcen/Pickup, Itemtransfer, NPC-/Bossziel; bei Reload kein doppelter Reward. Tod/Abbruch erhält gebuchte Beute, beendet temporären Zustand. Kein Transfer temporärer Run-Powers ins Kampagnenprofil. Offline-Berechnung max(0, min(delta, 8h)), Lagerlimit, Clock und Resource-Grant gemeinsam speichern; Produktionsrate zum gespeicherten Zustand, bei Änderung erst bisherige Produktion abrechnen. Keine vermeintliche Sicherheit gegen lokale Save-Manipulation versprechen.

### 2.2 Teststrategie

Unit für reine Commands, Migrationen, Zufall, Skillgraph und Statpipeline; deterministische Integrationsläufe mit Seed und Uhr; Browser-E2E mit frischen und migrierten Saves. Fehlerfälle (ungültige Klassen-/Item-/Gebäude-ID, NaN, doppelte Klicks, Reload, voller Storage, Zeit rückwärts/sprung, Save-Import). Tests für alle sechs Klassen, alle tatsächlichen Waffenvarianten, acht Richtungen, Idle/Walk/Attack/Special/Dash/Hurt/Death, Schild und Begleiter sowie 30/60/120 FPS und langer Update-Frame. Aktuelle Registry der Waffen/Clips statt hart codierter veralteter Anzahl.

Bestehende Befehle: npm ci (oder bestehendes npm install), npm test, npx playwright install --with-deps chromium webkit, npm run start; Browserbefehle und alle Workflow-Suites aus package.json/.github/workflows/test.yml. Tests über HTTP ausführen, freie Ports beachten. Screenshot-/Videovergleich der 8 Richtungen und Waffen, manuelle Sichtprüfung, Touch-Layout WebKit, unabhängige Eingaben, keine fehlenden Assets/JS-Fehler. Numerischer Test allein kann keine Kunstqualität garantieren. Reale Geräteprüfung als solche dokumentieren, nicht vortäuschen. Neue Importversionen konsistent aktualisieren und statische Pages-Auslieferung ohne Mischversionen kontrollieren.

## 3. Priorisierte Meilensteine

Jeder Meilenstein liefert lauffähigen Zwischenstand, enthält dokumentierte Tests und ist Voraussetzung des nächsten, sofern nicht anders angegeben. P0 = blockierend, P1 = Kernumfang, P2 = nach Kernloop. Größenordnung: S/M/L/XL relativ, keine Kalenderzusage.

| ID/Priorität | Umfang | Abhängigkeit | Ergebnis |
|---|---|---|---|
| M0 P0/S | Baseline und Testinventar | – | Regressionen reproduzierbar |
| M1 P0/L | Persistenz & Charakterplätze | M0 | Mehrere dauerhafte Helden |
| M2 P0/L | Begehbare Stadt & erster Vertical Slice | M1 | Dungeon → Loot → Stadt → Upgrade |
| M3 P1/L | Wirtschaft, NPCs, Gebäudefortschritt | M2 | Dorf bis Metropole als System |
| M4 P1/XL | Charakteroptik, Skills, Meisterschaft & Runen | M1–M2 | Sechs differenzierte Builds |
| M5 P1/L | Persistentes Loot/Crafting ausbauen | M2–M4 (Schnittstellen) | Tiefe Itemprogression |
| M6 P1/XL | Regionen, Questkampagne, Bossprogression | M3–M5 | Story und Stadt wachsen zusammen |
| M7 P2/XL | Endgame, Spezialisierungen, Sammlungen | M6 | Wiederholbare Langzeitziele |
| M8 P1/L | Komfort, Geräte, Balance, Veröffentlichung | fortlaufend/M7 | Releasequalität |

### M0 – Baseline
- Release-Commit markieren, npm/Playwright-Status mit Datum, Befehlen, Gerät/Browser und echten Testzahlen festhalten; bestehende Fehler separat erfassen.
- Assets/Loader und Weapon-/Animation-Registernamen dokumentieren; Tests nach Klassen/Gameplay/Save/UI gruppieren, Regression-Suite nicht reduzieren.
- Abnahme: sauberer Checkout, Unit- und Browserbefehle bekannt, vollständiger Ausgangsbericht; keine unaufgeklärten Blocker. Unveränderte Demo weiterhin verwendbar.

### M1 – Dauerhafte Helden und Profile
- Implementiere Datenvertrag, Migration, Backups, Export/Import, Profil- und Character-Screen. Alle sechs Klassen auswählbar, Name und geprüfter Standard-Appearance-Preset; kosmetische Erweiterung folgt M4.
- Abnahme: A und B verschiedener Klassen erstellen, Ausrüstung/Level bleiben separat, Stadtressourcen und Lager gemeinsam; Reload und Wechsel verlustfrei. Ungültige IDs abgewehrt, Löschen bestätigt und Stadt bleibt. V1-Fixtures importieren, Original unverändert, erneute Imports ohne Bonusduplication; beschädigter Speicher reparierbar, Schreibfehler sichtbar.

### M2 – Erster vollständiger Spielkreislauf (nächste große Spielversion)
- Kleine handgestaltete begehbare Lagerkarte, Feuerstelle, Truhe, Rathaus-/Bauplatz, Portal, Schmiedplatz und Händler. Sichere Bewegung mit Kollision und Interaktion.
- Vorhandenen Dungeon-Generator/Combat nutzen; ein thematisch zusammenhängender Wald-Dungeon, ein erreichbarer Boss, garantiert geretteter Schmied, Holz/Stein/Eisen/Gold, persistenter Item-Pickup und Qualität als erstes Crafting.
- Abnahme: Neuer Charakter jeder Klasse startet im Lager; Portal → Boss → Belohnung → NPC → Rückkehr → Schmiede bezahlen/bauen → Waffe verbessern → erneut in Dungeon. Dies auch nach Reload und nach Tod; keine Ressourcen-/Itemduplikation, kein Asset-/Kollisionsfehler, kein Menü-Softlock. Starter-Ausrüstung bleibt bei Misserfolg. Mindestens drei komplette Ausflüge in Chromium, WebKit/Touch mit unabhängiger Bewegung und Zielrichtung. Testziel erster Bau innerhalb 20–40 Minuten, durch Spieltest überprüfen. Alle sechs bisherigen Klassen bleiben direkt im alten Modus spielbar.

### M3 – Stadtwirtschaft
- Deklarative Baupläne, sieben Stufen mit Gebäude-/Story-/Ressourcenanforderungen, Ausbau-Sprites und sichere Wegführung. Zunächst Rathaus, Wohnhaus, Lager, Schmiede, Portal, Holzfäller, Steinbruch, Mine, Markt; weitere Gebäude nur mit funktionaler Freischaltung.
- NPC-Rekrutierung, Arbeitszuweisung, Lagerlimit und Offline-Produktion. Erst nach Kernloop Stadtstufen III–VII als Inhalte erweitern. Für noch nicht implementierte Storyregionen keine scheinbaren Freischaltungen.
- Abnahme: Jede Stufe validiert Bau-/Questvoraussetzungen; Kosten exakt einmal, richtige Assetvariante, Wege frei, Worker nie doppelt belegt. Fake-Clock-Tests 0/1/8/24h, negative Zeit, volles Lager, Reload, Wechsel der Arbeiter, fehlende Ressourcen. Gebäudeausbau nicht durch Wartezeiten blockiert; Upgrade-Tooltip beschreibt neue Funktion.

### M4 – Klassenentwicklung und Appearance
- Unveränderte Standard-Sprites sichern. Erst geprüfte Paletten/Zubehör; danach vollständige vorgefertigte Gesichts-/Körper-/Präsentationsvarianten dort, wo Pipeline es zulässt. Appearance-Daten unabhängig von Stats.
- Skillgraph je Klasse: zunächst mindestens 12 substanzielle Knoten, drei Zweige und eigene aktive Skills/Endknoten; später Zielumfang 75. Punkte aus XP, Voraussetzungen, Respec, Slot-Validierung; Ressourcen und Meisterschaft aus Kampfevents. Bestehende Talente und Run-Powers als Anregung/Adapter, nicht doppelt anwenden.
- Abnahme: Fremdklassen-Skills nicht erlernbar/ausrüstbar; Punktebudget, DAG ohne Zyklen, Respec und Save-Wechsel korrekt; mindestens drei sinnvoll unterschiedliche Builds je Klasse spielen. Rune verändert tatsächlich Mechanik; keine Proc-Rekursion. Je unterstützter Appearance-/Waffen-/Richtungs-/Clip-Kombination Animationsmatrix ohne Clipping, Fußdrift, Waffenwechselartefakt, falschen Ursprung; visuelle Freigabe am Originalvergleich. Ungeprüfte Optionen nicht anbieten.

### M5 – Loot und Crafting
- Eindeutige Item-IDs, Affix-Pools, Rarity-/Level-Regeln, Sockel, Sets; Vergleich/Filter/Sperren, Lagertransfer, Verkauf/Zerlegen, Qualität, Reroll, gezielte Rezepte.
- Abnahme: Seed-Simulation mit mindestens 10.000 Items pro repräsentativem Drop-Pool; gültige Affix-, Rarity- und Klassen-Grenzen, keine ID-Kollisionen. Geld/Material atomar; fehlende Kosten oder gesperrtes Item ändern nichts. Mit vollem Inventar kein stiller Verlust. Ein Rare-Build schlägt in mindestens einem definierten Szenario Legendary-Gegenstück, nicht universelle Rarity-Power. Tooltipwerte stimmen mit Kampfsimulation.

### M6 – Kampagne
- Regionen nacheinander fertigstellen (Wald, Minen, Sumpf, Frostgebirge, Kathedrale, Abgrund). Portalgraph, Wegpunkte, Storyfortschritt, regionale Baupläne und NPC-Quests, bossspezifische Belohnungen.
- Abnahme: mindestens 100 Seeds je veröffentlichter Region automatisch auf erreichbaren Start, Boss, Pflichtquest und Ausgang prüfen, keine unlösbare Pfad-/Spawn-Konfiguration; reale Durchläufe. Bossbelohnung pro Event einmal, Pflicht-NPC garantiert erreichbar. Frühe Regionen in späteren Recipes relevant, jeder Boss mit Telegraphed Angriffen und mehreren Lösungswegen. Keine Kampagnenfreigabe bevor alle Pflichtziele spielbar sind.

### M7 – Endgame
- Rangportale und sichere Modifikatorgruppen, alternative Belohnungen, Kopfgelder, besondere Begegnungen, Expeditionen, Chronik, Monumente, Stadtviertel und optionale Verteidigung.
- Abnahme: mindestens drei Zieltypen und mehrere Regionen bei Endgame-Rängen; ein Modifikator-Validator verhindert unmögliche Kombinationen, Belohnungen entsprechen angezeigtem Risiko. Kein Pflicht-Tageszeitfenster, kein Zwangsreset, keine permanente Stadtzerstörung. Alte Turm-/Endlos-Rekorde bleiben erhalten. Langzeittest mit mindestens 30 repräsentativen Endgame-Runs, Fortschritts- und Dropdaten protokollieren.

### M8 – Releasequalität (auch pro Phase)
- Einstellungen/Keybinds, Controller, Touch, lesbare Tooltips und Filter, Suche, Build-Speicher, Bestiarium, DPS-Analyse, Schnellreise, Save-Export.
- Abnahme: Desktop Chromium/WebKit und Touch-Flows; dokumentierte Controllerprüfung auf verfügbarem Gerät, keine Behauptung realer Geräteprüfung ohne Zugriff. Performance-Budget initial 60 FPS bei 1080p auf dokumentiertem Referenzgerät bzw. stabil 30 FPS auf dokumentiertem Mobilgerät, Tests bei 30/60/120 FPS und großem Frame. Keine kritischen Errors, UI-Overlaps oder Blocker. Keine Pflicht-Funktion nur per Hover. Neue und alte Saves, Legacy-Modi, Browser-Cache/Asset-Versionen, frischer Start und Upgrade vollständig regressionsgeprüft.

## 4. Balancing und Definition of Done

Ziele instrumentieren: Zeit bis erster Bau, Loot-Nutzbarkeit, Ressourcen pro Region/Minute, Gold-/Material-Sources und Sinks, Respec-Kosten, Build-Vielfalt, Überlebenszeit und Bossdauer, Anzahl sinnvoller Entscheidungen pro Session. Vergleichbare Klassen-Simulationen und echte Spieltests; keine bloße Gleichheit von DPS. Einstieg ohne Tooltip-Wand, nach 20 Minuten mindestens ein erreichbarer Fortschritt, kein Stadt-Upgrade als unüberwindbare Pflichtfarm. Sieben Stufen, 75 Knoten/Klasse und 100 Level sind Zielumfang, keine bereits implementierte oder validierte Menge. Jede Phase kann nach Feedback neu austariert werden.

PR-/Release-Gate: GDD-Konsistenz, Tests im Workflow registriert und bestanden, Browser- und Sichtprüfung mit Belegen, dokumentierte bekannte Einschränkungen, Save-Kompatibilität/Backup/Recovery, Changelog und konsistente Versionsstrings; Preview vor Main bei Gameplay-Änderungen. Nur echte Ergebnisse ausgeben. Kein Überschreiben freigegebener Art durch Platzhalter. Bei Fehlschlag zurück zum letzten kompatiblen Commit, ohne Spielern einen Verlust neuer Saves zuzumuten.

**Nächster konkreter Auftrag:** M0, dann M1 und M2. Erst wenn der kleine vollständige Kreislauf Spaß macht und stabil getestet ist, die Stadt und Skilltrees skalieren. Dokumentationscommit ändert keine Runtime-Dateien und erhöht die Spielversion nicht.
