#!/usr/bin/env python3
"""Werkstatt-Kompass Radar-Dienst v0.2.0 (schreibt zusätzlich treffer.json für die App)
Prüft gespeicherte Kleinanzeigen-Suchprofile und schickt bei NEUEN Anzeigen eine Push-Meldung (ntfy).
Läuft auf jedem Rechner mit Python 3 (Mac, Raspberry Pi, Home-Assistant-Rechner). Keine Zusatzpakete.

Aufruf:  python3 radar.py            -> einmal prüfen (für Cron/launchd alle 15 Min.)
         python3 radar.py --test     -> prüfen, Treffer anzeigen, KEINE Push, nichts merken
Dateien: profile.json (Export aus der App), config.json (ntfy-Thema), gesehen.json (automatisch), radar.log
"""
import json, re, sys, time, html, urllib.request, urllib.parse, pathlib, random

DIR = pathlib.Path(__file__).resolve().parent
TEST = "--test" in sys.argv
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"

def log(m):
    line = time.strftime("%Y-%m-%d %H:%M:%S ") + m
    print(line)
    with open(DIR / "radar.log", "a", encoding="utf-8") as f: f.write(line + "\n")

def load(name, default):
    p = DIR / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default

def url_for(o):
    p = {"keywords": o["q"].strip(), "sortingField": "SORTING_DATE"}
    if o.get("plz"): p["locationStr"] = o["plz"]
    if o.get("plz") and o.get("km"): p["radius"] = o["km"]
    if o.get("min"): p["minPrice"] = o["min"]
    if o.get("max"): p["maxPrice"] = o["max"]
    return "https://www.kleinanzeigen.de/s-suchanfrage.html?" + urllib.parse.urlencode(p)

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "de-DE,de"})
    with urllib.request.urlopen(req, timeout=30) as r: return r.read().decode("utf-8", "replace")

def parse(page):
    ads = []
    # robust gegen Layoutwechsel: Blöcke ab jedem <article ... data-adid=...>
    for block in re.split(r'(?=<article[^>]*data-adid=)', page)[1:]:
        block = block.split("</article>")[0]
        m = re.search(r'data-adid="(\d+)"', block)
        if not m: continue
        href = re.search(r'data-href="([^"]+)"', block)
        tj = re.search(r'"title":"((?:[^"\\]|\\.)*)"', block)
        titel = json.loads('"' + tj.group(1) + '"') if tj else ""
        text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<script.*?</script>|<[^>]+>", " ", block, flags=re.S)))
        pr = re.search(r"(\d[\d.]*\s*€(?:\s*VB)?|\bVB\b|Zu verschenken)", text)
        ort = re.search(r"\b(\d{5} [A-ZÄÖÜ][\wäöüß/\-. ]{1,30}?)(?= {1,}|$)", text)
        ads.append({"id": m.group(1), "titel": titel or text[:60], "preis": pr.group(1) if pr else "?",
                    "ort": ort.group(1) if ort else "",
                    "link": "https://www.kleinanzeigen.de" + href.group(1) if href else ""})
    return ads

def push(cfg, title, body, link):
    if not cfg.get("ntfy_thema"): log("  (kein ntfy_thema in config.json – keine Push)"); return
    server = cfg.get("ntfy_server", "https://ntfy.sh").rstrip("/")
    req = urllib.request.Request(f"{server}/{cfg['ntfy_thema']}", data=body.encode("utf-8"), method="POST",
        headers={"Title": title.encode("utf-8").decode("latin-1", "replace"), "Click": link, "Tags": "hammer"})
    urllib.request.urlopen(req, timeout=15)

def main():
    cfg = load("config.json", {})
    profile = load("profile.json", [])
    if not profile: log("Keine profile.json – in der App unter Jäger „Für Radar-Dienst exportieren“."); return
    seen = load("gesehen.json", {})
    treffer = {"stand": time.strftime("%d.%m. %H:%M"), "suchen": {}}
    for o in profile:
        key = url_for(o)
        try: ads = parse(fetch(key))
        except Exception as e: log(f"FEHLER {o['q']}: {e}"); continue
        treffer["suchen"][o["q"].strip().lower()] = ads[:6]
        known = set(seen.get(key, []))
        new = [a for a in ads if a["id"] not in known]
        first_run = key not in seen
        log(f"{o['q']}: {len(ads)} Anzeigen, neu {0 if first_run else len(new)}{' (Erstlauf, nur merken)' if first_run else ''}")
        if TEST:
            for a in ads[:5]: print(f"   - {a['titel']} | {a['preis']} | {a['ort']}")
            continue
        if not first_run:
            for a in new[: cfg.get("max_push_je_suche", 5)]:
                push(cfg, f"🪵 {o['q']}: {a['preis']}", f"{a['titel']}\n{a['ort']}", a["link"] or key)
                log(f"  Push: {a['titel']} ({a['preis']})")
        seen[key] = list(known | {a["id"] for a in ads})[-500:]
        time.sleep(random.uniform(3, 8))  # schonend: Pause zwischen Suchen
    (DIR / "treffer.json").write_text(json.dumps(treffer, ensure_ascii=False), encoding="utf-8")
    if not TEST: (DIR / "gesehen.json").write_text(json.dumps(seen), encoding="utf-8")

if __name__ == "__main__": main()
