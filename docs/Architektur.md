# Dungeon Reborn – Architektur und Weg zur Isometrie

Stand 0.129.0. Verbindliche Regeln in [AGENTS.md](../AGENTS.md). Ausgangspunkt ist [0.127.0](https://github.com/Christian045/realm-runners/commit/8b82ca94ebd2a3f9f8eab1548b30533a85c5cc2f), gesichert unter backup-0.127.0.

## Was heute läuft

Der Browser liefert weiterhin die Pixel-Art-Version aus. Zwei Canvas-Ansichten zeigen Dungeon und Stadt. HTML-Dialoge übernehmen Menüs, Charakterauswahl, Handel und Verwaltung. Die lokale Kampagne funktioniert ohne Konto. Diese Version führt keine Engine, zusätzlichen Asset-Download oder neue 3D-Spielwelt ein.

Bisher kombinierte Game die Regeln mit dem Zugriff auf Eingabegeräte, Kamera, Atlasvarianten und Schwertspitzen. In der Stadt wählte ein Zeichenlauf ansprechbare Personen aus. Der neue Zuschnitt erhält die öffentliche Game-API und verschiebt diese Entscheidungen an definierte Grenzen.

~~~mermaid
flowchart TD
  UI[main.js und Dialoge] --> Host[Game]
  Input[Input und Controller] --> Cmd[commands.js]
  Cmd --> Host
  Host --> Core[Simulation]
  Host --> Profile[2D-Kontaktprofil]
  Core --> Rules[Kampf und Weltregeln]
  Core --> Events[Ereignisse]
  Events --> Audio[Audio und Feedback]
  Host --> Scene[scene.js]
  Scene --> Canvas[Canvas-Ansicht]
  UI --> Town[town.js]
  Town --> Plan[town-world.js]
  Plan --> Frame[Stadtzustand]
  Frame --> View[town-canvas.js]
~~~

Pfeile beschreiben die Übergabe von Daten und Verantwortlichkeiten. Ein Renderer darf aus einer Zeichnung keinen neuen Treffer ableiten.

## Schnittstellen und Lebensdauer

| Einstieg | Eingaben und Ergebnis | Verantwortung |
| --- | --- | --- |
| main.js | Browserzeit, Menüs, Eingabegeräte | Verbindet Game, presentation, Stadt, HUD, Audio und Speicher. Der bestehende feste Simulationstakt und die Reihenfolge der Kameraaktualisierungen bleiben erhalten. |
| game.js | new Game(progress, input, onChange, options) | Kompatibler Einstieg einschließlich Kamera und bestehender Methoden. Optionen können sockets, save und emit ersetzen. |
| simulation.js | new Simulation(progress, controls, {sockets, save, onChange, emit}) | update(dt) verarbeitet Sekunden. Start, KI, Kampf, Fortschritt, Abklingzeiten und Beute gehören hierher oder in Fachmodule. Der Kern kann ohne DOM und Grafik geladen werden. |
| commands.js | commandsFor({input, camera}) | Liefert movement(), aiming(actor), target(actor, range), lobTarget(actor, range, enemies), pointing, aimActive sowie konsumierende Aktionen. Eingaben erst zum vorgesehenen Zeitpunkt lesen. |
| scene.js | presentation(game, view) | step(dt) ruft camera(frame) vor dem Simulationsschritt auf. paint() aktualisiert die Kamera und ruft draw(frame) auf. Eine andere Ansicht kann diese beiden Methoden implementieren. |
| render.js | canvasView(renderer, game) | Die bisherige Canvas-Implementierung verwendet intern die Live-Instanz für Minimap, Bossabfragen und Vorschauen. Der Adapter bewahrt diese API. |
| town.js | settlement(heroes, game, renderer, input, makeView) | Verbindet Dialog, Buch, Navigation und Dienste. makeView(renderer, canvas) liefert draw(state) und overview() für die Übersicht. |
| town-world.js | moveTown, route, followRoute, nearbySite, localTown | Berechnet Bewegung, Gebäudezugang, Bewohnerpositionen, Gesprächspartner und die sichtbaren Gruppen vor der Zeichnung. |
| town-canvas.js | draw(state) | Hält Boden, Innenraum und Gebäude im lokalen Cache. Zeichnet Licht, Wetter, Personen, Schilder und Helden. |

worldFrame liefert Version 1 und geliehene Referenzen für einen synchronen Aufruf. Es enthält Zeit, Modus, Region, Karte, Kamera, Spieler, Gegner, Gefährten, Gefahren, Geschosse, Flächen, Effekte, Beute und Ausgang. Listen und Akteure sind als schreibgeschützt zu behandeln. Die Kamera ist ein eigener veränderlicher Ansichtszustand. Kein Klonen aller Gegner oder Karten pro Tick. Für Worker, Prozessgrenzen oder andere Sprachen muss vor dem Versenden ein wertbasierter Snapshot mit stabilen IDs erzeugt werden. Der aktuelle Frame enthält Funktionen und ist kein Netzwerkformat.

## Koordinaten, Karten und Navigation

- X zeigt nach rechts, Y nach Süden. Z steigt nach oben. position ergänzt fehlendes z und layer jeweils mit 0. Eine Kachel entspricht aktuell 48 Welteinheiten. Winkel sind kontinuierliche Radiantwerte aus atan2(y,x). Nur die Grafik wählt eine der acht gezeichneten Ansichten.
- space.js trennt project, unproject und groundPick von der Bewegungslogik. Rechteck, Puffergröße und Kameraskala bleiben getrennt. Eine andere Kamera kann pick(x,y,rect) für die Weltposition liefern. Ein späterer isometrischer Renderer muss den sichtbaren Boden und die richtige Ebene auswählen.
- Die Stadt arbeitet in eigenen Planmaßen von 2160 × 920 außen und 720 × 460 innen. Der Außenfaktor 1,5 gilt für die Darstellung. moveTown korrigiert Wegbudget und Schrittweite entsprechend. Übersicht und Hauptrenderer verwenden dieselben Anker. Stadtgebäude entstehen weiter auf definierten Grundstücken. Gebäudeschlüssel und Stufen kommen aus settlement.js und economy.js.
- dungeon.js erzeugt aus Seed, Räumen, Türen und Kacheln die begehbare Karte. wildwood.js und odyssey.js ergänzen Gebietsziele und Begegnungen. Hintergrundgrafiken ändern keine Hindernisse. navigation.js behält die begrenzte Kachelsuche und Sichtlinien für heutige Karten. scenery.js verwaltet zerstörbare Objekte.
- traverse prüft canMove vor dem Verschieben. Ohne surface gilt die bisherige flache Bewegung. Eine künftige Karte liefert surface(from,x,y) mit z, layer und explizitem link beim Ebenenwechsel. neighbors(point) muss erreichbare Nachbarn im selben Koordinatensystem anbieten. worldRoute nutzt dieselbe Traversierung und unterscheidet Knoten über Ebene und XY. elevation interpoliert eine Rampe oder diskrete Stufen. Brücke und Weg darunter können denselben Grundriss haben.
- Das ist eine vorbereitete Schnittstelle. Sichtlinien, Zielauswahl, Geschosse, Trefferkreise, Gegnerlenkung, Stadtwege und Teleports sind derzeit planar. Vor dem ersten mehrstöckigen Gebiet alle diese Abfragen um vertikale Intervalle und Ebenenfilter ergänzen. Ein oberer Weg darf keine Gegner auf der unteren Straße treffen. Dafür sind zusätzliche Abnahmetests nötig.

## Kampf, Zeit und Rückmeldungen

action-time.js ist die gemeinsame Uhr für Angriffe. Der erste Schwerthieb und der Spezialangriff des Kreuzritters treffen nach 3/8, der dritte Treffer nach 4/10 und der zweite nach 1/2 der Dauer. Fernangriffe und reguläre Spezialfreigaben erfolgen bei 1/2. Große Schritte lösen das Ereignis einmal am exakten Kontakt aus. Dash dauert 0,18 Sekunden. actionDelta beschleunigt nur den noch offenen Teil der Ausholbewegung. Die Abklingzeit bleibt eigenständig. Gefährten haben eine eigene Freigabe bei 1/3. Treffer, Tod, Erholung und Unterbrechungen bleiben in der Simulation.

Der numerische Vertrag sockets umfasst shot(actor,action), companion(actor,action), summon(actor), strike(actor,action), height, summoning, summonDuration, impact(kind,critical,finisher) und optional turn(actor,dt). Schüsse liefern x, y, mount, aim, angle und gegebenenfalls color. Die Schwertspitze dient der Rückmeldung. Distanz, Winkel, Sichtlinie und Zielradius entscheiden über Nahkampfschaden. Bei Geschossen werden Start, Mündung und durchlaufene Strecke für Kollisionen berücksichtigt. Die bisherige Projektilhöhe 27 ist eine Projektionskorrektur. Sie ist keine Geländehöhe. flask-rules.js enthält Rezept, Reichweite, Bogen und Landung unabhängig vom Flaschenbild.

classicSockets erhält die bisherigen Kalibrierungen mit den Varianten aus hero-aim.js und den Klassenmodulen. Einige davon wählen nach verfügbarem Bildsatz oder Vorschauflag. Darum muss eine spätere Produktionsmigration zuerst die numerischen Kontakte für jede Waffe einfrieren und gegen die bisherigen Projektilbahnen prüfen. Ein frei beweglicher 3D-Knochen darf das Schadensergebnis nicht verändern. Die Tests verwenden zusätzlich ein unabhängiges numerisches Profil ohne Bilder.

emit(type,data) meldet focus, sound, dash, evade, release, contact, block, hurt und death synchron. Daten sind geliehene Werte. Beobachter lesen sie nur. Ausnahmen werden in observerError festgehalten. Der bestehende Audio-Callback bleibt für Kompatibilität aktiv. Pro Ton genau einen Ausgabekanal verwenden. Canvas-Effekte, Lebensdauern, Farben, Schadenszahlen und Kamerawackeln sind zum Teil noch Bestandteil des Laufzustands. encounter-canvas.js enthält die Zeichenfunktionen für Missionsziele und Bosswarnungen. Trefferflächen bleiben bei den Regeln.

## Charaktere, Ausrüstung und Animationen

actorState(actor) beschreibt Helden, Gegner, Bosse, Begleiter und Bewohner. Der Zustand enthält kontinuierliche Blick- und Reiserichtung, obere Aktion, untere Bewegung, Fortschritt, Kontaktphase, Schrittgewicht, Aktionsgewicht und Waffenhaltung. stride-clock.js misst den zurückgelegten Weg. combat-motion.js behält die auf die Grafiken abgestimmten Übergänge, Rückwärtsbewegung und Stoffüberdeckung. Die abgeleiteten Gewichte sind Eingaben für einen künftigen Mixer. Sie ersetzen keine gezeichneten Einzelbilder.

Ein künftiges Rig benötigt eine Körperwurzel am Bodenkontakt, Becken, Wirbelsäule, Schultern, Hände, Kopf und Füße. Beine folgen dem Laufvektor, Brust und Waffen der Zielrichtung. Angriff und Dash laufen parallel. Treffer und Tod haben Vorrang gemäß Aktionsstatus. Vollkörperaktionen brauchen eine eigene Maske. Fußkontakt und Handkorrekturen sind visuell. Keine doppelte Verschiebung durch Root Motion.

appearance(actor,resolve) bildet Klasse, Slot und baseId auf einen Schlüssel ab. resolve(key) kann model, material und animation liefern. Die Rückgabe trennt Befestigung, Oberfläche, Verzauberung, Edelsteine, Runen und Farbwahl von den Werten. Waffen, Schild, Kopf, Brust, Hände, Füße, Gürtel, Hals und Ringe besitzen semantische Anker. Neue Anker schalten keine zusätzlichen Inventarplätze frei. Für existierende Gegenstände bleiben loot.js, workshop.js und buildcraft.js maßgebend. Skin-Wechsel dürfen keine Werte ändern.

## Speicher, Konten und Koop

Das Kampagnenformat realm-runners-campaign-v2 und der klassische Fortschritt bleiben unverändert. Kein Schreibvorgang nur wegen eines Ansichtswechsels. Das Heldenbuch speichert weiterhin Revision, Sicherungskopie, Ausrüstung, Stadt und Stash. Neue persistente Felder erst mit Versionskennung, Standardwerten, Validierung, Übernahme einer Kopie und Rücklesetest hinzufügen. Keine Renderer- oder Rig-Objekte speichern.

[Konten und Koop](Konten-und-Koop.md) beschreibt den optionalen Dienst und die Grenzen von GitHub Pages. expedition.js trennt Gruppenplanung, Seed und Startplätze. Der aktuelle Eingabeadapter ist lokal. Für Koop werden Befehle mit Tick, Teilnehmer-ID und Sequenz, serverseitige Prüfung, eigene Zufallsströme und ein Abgleich von Zuständen benötigt. Der Renderer soll nur interpolieren. Es gibt in dieser Änderung keinen neuen Mehrspielerdienst.

## Konkreter Migrationsplan

| Schritt | Wiederverwenden und neu entwickeln | Abnahme vor dem nächsten Schritt |
| --- | --- | --- |
| 1. 2D weiterentwickeln | Regeln, Inhalt und Kampagne behalten. Neue UI-Aktionen an Fachfunktionen anbinden. Numerische Waffenprofile schrittweise von Atlas-Fallbacks lösen. | Alle bisherigen Tests grün. Identische Eingaben liefern gleiche Treffer, Gold und Cooldowns. |
| 2. Exportvertrag | Frame in serialisierbare Zustände und Ereignisse zerlegen. IDs für Akteure, Gebäudemodule, Biome und Interaktionen festlegen. | Aufnahme und Wiedergabe einer Stadt- und einer Bosssequenz ohne Canvas-Abhängigkeit. |
| 3. Isometrische Probe nach Freigabe | Orthografische Kamera, Bodenprojektion, Zoom, Verdeckung und Auswahl neu bauen. Regeln und Wegpunkte wiederverwenden. | Maus, Controller, Touch und Tastatur erreichen dieselben Ziele. Kein Einfluss auf Angriffsdistanzen. |
| 4. Ein Referenzgebiet | Ein modularer Straßenzug, Waldstück, Rampe, Treppe und Brücke. Licht, Schatten, Wetter, Tageszeit und transparente Dächer aus Kartenzustand ableiten. | Keine falschen Ebenenwechsel oder Treffer durch Decken. Interaktionen bleiben sichtbar und erreichbar. |
| 5. Kampfprobe | Ein Nah- und ein Fernkämpfer, ein Boss, austauschbare Ausrüstung und Effektanker. Neue Modelle, Rig, Clips, Materialbibliothek und Partikel. | Freigaben, Block, Ausweichen, Treffer und Tod stimmen mit den Referenzläufen überein. Alle Richtungspaare prüfen. |
| 6. Entscheidung und Ausbau | Erst nach Aufwand-, Ladezeit-, Speicher-, Eingabe- und Bildzeitmessungen Engine wählen. Restliche Klassen, Feinde, NPCs und Gebiete schrittweise umstellen. | Speicherstände in beiden Ansichten verwendbar. 2D bleibt bis zur gesonderten Freigabe lauffähig. |

Three.js und Babylon.js könnten JavaScript im Browser direkt einbinden. Godot, Unity und Unreal benötigen eine Laufzeitbrücke oder eine geprüfte Portierung der Regeln. In allen Fällen werden Orthokamera, Instanzierung, Skinning, Masken, Animationsereignisse, Materialvarianten, Picking, Sichtverdeckung und messbare Ressourcenbudgets benötigt. Die Wahl ist offen.

## Prüfung und bekannte Grenzen

- npm test enthält tests/architecture.test.js. Der Importtest durchsucht die statischen lokalen Modulabhängigkeiten. Die Laufzeittests ersetzen die Ansicht, prüfen numerische Kontakte, Überlagerungen, NPC-Nähe, Ausrüstung und alle sechs Klassen. Zusätzlich alle Browserbefehle der [CI](../.github/workflows/test.yml) mit installiertem Chromium und WebKit ausführen.
- Gegen 0.127.0 wurden lokal 24 Konfigurationen über je 210 Schritte verglichen. Identische Eingaben bei Seed 517 ergaben dieselben verglichenen Zustände für Spieler, Gegner, Kamera, Zeit, Effekte, Projektile, Gefahren und Gold. Das neue reine Anzeigefeld blockedHit wurde ausgeklammert. Sechs mit dem Vorgänger erzeugte Heldenspeicher ließen sich ohne Umschreiben laden.
- Ein nachgelagerter [Ausgangslauf](https://github.com/Christian045/realm-runners/actions/runs/52526528857) meldete beim alten Ritteratlas einen fehlenden Anker. Der archivierte Atlas hat neun Reihen. Für die spätere Erholung nutzt er jetzt die vorhandene Bereitschaftszeichnung. Die Produktionsgrafik bleibt unverändert.
- Keine Messung auf realen Mobilgeräten, keine vollständige manuelle Sichtprüfung aller Frames, kein Live-Kontotest und kein Test mit einer 3D-Engine. DOM-Menüs, Trainingshalle, Porträts, Übersichtskarte, Canvas-Kameracode und Shader-Ersatz durch Zeichenbefehle bleiben an die aktuelle Ausgabe gebunden. Die Architektur bereitet deren Austausch vor.

## Kampfrückmeldung ab 0.129.0

Der Ausgangsstand liegt auf dem Branch backup-0.128.0. Das Speicherformat bleibt unverändert.

- Die Eingabe merkt sich eine Klassentechnik bis zu 140 ms. Die Simulation prüft Abklingzeit und Ressourcen und verarbeitet die Absicht einmal. Der Renderer löst keine Treffer aus.
- combat-cues.js liefert die Geometrie der sechs Spezialangriffe in Weltkoordinaten. Während der Vorbereitung folgt sie dem aktuellen Ursprung, auch beim Dash. Für den Jäger gilt der Waffenanker zum Auslösezeitpunkt. Die Fächerlinien zeigen die Richtung und garantieren keinen Treffer durch Hindernisse.
- discipline.js liefert für die 18 Techniken die Kennung und eine begrenzte Momentaufnahme der Ziele. Die Ansicht darf diese Daten verwerfen. Schaden und Status laufen unabhängig davon weiter.
- combat-art.js zeichnet Vorschau, Techniken und Einschläge. Die Gegnerpose nutzt Angriffstimer, Richtung und Treffergewicht. Der Fußpunkt bleibt fest. Der nachlaufende Lebensbalken beeinflusst die tatsächlichen Lebenspunkte nicht. Für eine spätere 3D-Ansicht können dieselben Werte Animationsgewichte und Bodenmarkierungen steuern. Die Canvas-Transformationen bleiben im 2D-Adapter.
- tests/combat-feel.test.js prüft die Geometrie gegen die Auslösung, die Technikdarstellung mit normalen und reduzierten Effekten, das Eingabefenster und die Verankerung der Gegner in acht Richtungen. Die Browserprüfungen für Bewegungen und Waffen bleiben verbindlich.
- Im ersten Browserlauf fehlte einer reinen Alchemistenpose das Wurfziel. Die Vorschau lässt in diesem Fall die Bodenmarkierung aus. Ein Regressionstest deckt die Pose ohne Ziel ab.
