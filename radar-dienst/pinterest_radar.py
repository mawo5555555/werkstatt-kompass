#!/usr/bin/env python3
"""Pinterest-Radar v0.1.0 – holt neue Pins aus öffentlichen Pinnwänden (RSS) je Thema und schreibt pins.json für die App.
Pinnwände stehen in pinnwaende.json; neue Themen einfach dort ergänzen."""
import json, re, time, html, pathlib, random, urllib.request
DIR = pathlib.Path(__file__).resolve().parent
KAT = {"Teich": "Teich", "Bachlauf": "Teich", "Terrasse": "Terrasse", "Holzdeck": "Terrasse", "Pergola": "Terrasse",
       "Feuerstelle": "Feuer & Grill", "Zaun": "Garten", "Gewächshaus": "Garten", "Hochbeet": "Garten", "Gartenhaus": "Garten",
       "Spielgeräte": "Garten", "Paletten/Upcycling": "Upcycling", "Gartenmöbel": "Möbel", "Holzwerkstatt": "Werkstatt"}
boards = json.loads((DIR / "pinnwaende.json").read_text(encoding="utf-8"))
out = {"stand": time.strftime("%d.%m. %H:%M"), "themen": {}}
seen = set(); fehler = 0
for thema, feeds in boards.items():
    pins = []
    for f in feeds:
        try:
            x = urllib.request.urlopen(urllib.request.Request(f, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read().decode("utf-8", "replace")
            for it in re.findall(r"<item>(.*?)</item>", x, re.S):
                link = re.search(r"<link>(.*?)</link>", it); img = re.search(r'img src=&quot;(.*?)&quot;', it)
                if not (link and img) or link.group(1) in seen: continue
                seen.add(link.group(1))
                t = html.unescape(re.sub(r"<[^>]+>", "", html.unescape((re.search(r"<title>(.*?)</title>", it, re.S) or [None, ""])[1]))).strip()
                d = re.search(r"<pubDate>(.*?)</pubDate>", it)
                try: ts = time.mktime(time.strptime(d.group(1)[:25], "%a, %d %b %Y %H:%M:%S"))
                except Exception: ts = time.time() - len(pins) * 3600  # ohne Datum: Feed-Reihenfolge
                pins.append({"t": t[:90] or thema, "img": img.group(1).replace("/236x/", "/474x/"), "link": link.group(1),
                             "d": ts})
        except Exception as e:
            fehler += 1; print("FEHLER", f, e)
        time.sleep(random.uniform(1, 3))
    pins.sort(key=lambda p: -p["d"])
    out["themen"][thema] = {"kat": KAT.get(thema, "Garten"), "pins": pins[:16]}
(DIR / "pins.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
print(f"fertig: {len(out['themen'])} Themen, {sum(len(v['pins']) for v in out['themen'].values())} Pins, {fehler} Fehler")
