# Werkstatt-Kompass – Konzept v0.2 (05.12.2026)

Zielgruppe: ambitionierter Heimwerker, ~45, Eigenheim, Holz-Außenprojekte (Terrasse, Teich, Gewächshaus, Zaun), kauft viel gebraucht auf Kleinanzeigen.
Grundlage: RECHERCHE.md (Quellen, Kennzeichnung belegt/unbestätigt).

## Leitidee
"Vom Gedanken bis zum Feierabendbier": Idee → Plan mit Stückliste → Material günstig finden (Lager zuerst, dann Kleinanzeigen) → bauen → Vorher/Nachher + "gespart"-Zähler.

## Module
1. **Werkbank (Start):** Wetterfenster für Außenarbeit (Open-Meteo), aktive Projekte, Gespart-Zähler, fällige Wartungen.
2. **Projekte:** Vorlage je Art mit Schritten, Budget, Ausgaben, Neu-vs-Gebraucht-Ersparnis.
3. **Planer/Rechner:** Terrasse (lfm-Formel, Verschnitt 5/10/15 %, UK-Abstand), Zaun (Frosttiefe 80 cm, 30×30×80 = 0,07 m³ Beton), Teich (L+2T+Rand), Holzvolumen.
4. **Kleinanzeigen-Jäger:** Suchprofile per Deep-Link (neueste zuerst), Fairpreis-Ampel (Neupreis vs. Angebot), Prüfliste je Maschinentyp, Betrugs-Check. Kein Scraping.
5. **Restholz-Lager:** Maße, Holzart, Feuchte; "Passt aus dem Lager?"-Suche.
6. **Holz-Wissen:** Dauerhaftigkeitsklassen, Feuchte-Assistent (Verlegen 16–18 %), Genehmigungshinweis Brandenburg (Gartenhaus ≤75 m³, sonst Bauamt fragen).
7. **Werkzeug:** Wartungsplan mit Ampel.

## Design
Anthrazit (Systainer-Look), Honig-/Orange-Akzent, Blaupausen-Raster im Planer, Holzmaserung als dezentes Highlight, große Zahlen, große Tasten (Werkstatt-Handschuhe/staubige Finger). Animationen: Einblenden, Säge-Ladebalken, Zähler hochzählen; reduced-motion beachtet.

## Später
Push-Dienst für Suchprofile (HA-Rechner), Zuschnitt-Optimierer mit Resten, Fotos Vorher/Nachher, PLZ/Umkreis-URL live prüfen, €/m³-Preise belegen.

## Neuausrichtung v0.4.0 (05.12.2026, Nutzer-Feedback: "zu sehr Werkzeug, zu wenig Inspiration")
Kern ist jetzt **Entdecken + Pinnwand** (Pinterest-artig), Werkzeuge sind nur noch Helfer.
- Entdecken: 28 kuratierte Projektideen mit eigener Illustration, Saison, Aufwand, Kosten, Ablauf; "Für dich"-Sortierung (Saison, eigene Projekte, Lager).
- "Fund gemacht – was baue ich daraus?" (Paletten, Zaun, Baumscheibe …).
- Pinnwände + eigene Pins (Foto/Link); Android: aus Pinterest/YouTube/Kleinanzeigen "Teilen → Werkstatt-Kompass".
- Idee merken → Kleinanzeigen-Suchprofile fürs Material automatisch; Radar-Dienst schreibt treffer.json → Angebote direkt in der Idee.
Später: Radar per GitHub Actions, mehr Ideen, Fotos Vorher/Nachher, Ideen per KI aus eigenem Foto.

## Stand 06.12.2026 (vor Mac-Neustart)
Erledigt: v0.5.0 live https://mawo5555555.github.io/werkstatt-kompass/, Material-Radar per GitHub Actions (7/12/17 Uhr) für die Heim-PLZ +50 km, letzter Lauf 06.12. 00:28 ok (98 Suchen, 543 Angebote).
Offen (nicht beauftragt): ntfy-Push einrichten, Test auf echtem Android, Stichprobe Trefferorte, mehr Ideen, Zeit/Kosten belegen.
Laufende Prozesse: nur Vorschau-Server Port 8797 (nicht nötig). Nächster Schritt: auf Nutzer warten.

## v0.6.0 (06.12.2026) – Kern vereinfacht (Nutzerwunsch: so einfach wie möglich)
Kern = Ideen (Pinterest + kuratiert) → Projekt mit Stückliste → Material bei Kleinanzeigen (gratis/günstig).
Tabs: Entdecken, Pinnwand, Projekte, Material. Werkzeug/Lager/Wissen/Fairpreis ausgeblendet (Code noch da).
Pinterest: 50 öffentliche Pinnwände (radar-dienst/pinnwaende.json) per RSS → pins.json, 3x täglich mit Material-Radar.
Fotos: 23 Ideen mit Wikimedia-Commons-Foto (fotos.js, Urheber/Lizenz in der Idee). App-Links mit Orts-ID (lid aus treffer.json), damit die Kleinanzeigen-App den Suchbegriff übernimmt.
Offen: Android-Test (Suchbegriff in Kleinanzeigen-App), Fotos für 5 Ideen, ntfy.

## v0.7.0 (11.12.2026) – Module 1 (Werkbank-Start) und 2 (Projekte) umgesetzt
Tabs: Werkbank, Entdecken, Pinnwand, Projekte, Material. Lager/Werkzeug/Wissen bleiben ausgeblendet (v0.6-Entscheidung); Wartung erscheint auf der Werkbank nur bei vorhandenen Einträgen.
