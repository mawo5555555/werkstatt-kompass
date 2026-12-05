# Radar-Dienst – Push bei neuen Kleinanzeigen

1. Handy: App **ntfy** installieren (iOS/Android, kostenlos) → „Thema abonnieren“ → eigenen, schwer erratbaren Namen wählen (z. B. `werkstatt-x7k2q9`).
2. `config.example.json` → `config.json` kopieren, dasselbe Thema eintragen.
3. In der App: Jäger → „Für Radar-Dienst exportieren“ → `profile.json` hierher legen.
4. Test ohne Push: `python3 radar.py --test`
5. Dauerbetrieb alle 15 Min. (Mac/Linux, `crontab -e`):
   `*/15 7-22 * * * cd /PFAD/radar-dienst && /usr/bin/python3 radar.py`

Erster Lauf merkt nur den Bestand, ab dem zweiten kommen Pushs für neue Anzeigen. Protokoll: `radar.log`.
Hinweis: Abfragen schonend halten (15 Min., nur tagsüber). Automatisches Abrufen ist in den Kleinanzeigen-AGB nicht vorgesehen – privat und sparsam nutzen. Öffentliche ntfy-Themen kann jeder lesen, der den Namen kennt.
