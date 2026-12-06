#!/usr/bin/env python3
"""Material-Radar v0.1.0 – sucht für alle Ideen-Materialien gratis + günstige Angebote in der Nähe
und schreibt treffer.json (v2) für die App. Läuft per GitHub Actions 3x täglich.
PLZ/Umkreis/Preis aus Umgebungsvariablen RADAR_PLZ, RADAR_KM, RADAR_MAX (Standard 16515 / 50 / 50)."""
import json, os, time, random, pathlib
import radar  # fetch, parse, url_for

DIR = pathlib.Path(__file__).resolve().parent
plz, km, mx = os.environ.get("RADAR_PLZ", "16775"), os.environ.get("RADAR_KM", "50"), os.environ.get("RADAR_MAX", "50")
mats = json.loads((DIR / "materialien.json").read_text(encoding="utf-8"))
out = {"v": 2, "stand": time.strftime("%d.%m. %H:%M", time.localtime()), "ort": f"PLZ {plz} +{km} km", "max": int(mx), "suchen": {}}
fehler = 0
try:  # Orts-ID für App-Links (Kleinanzeigen-App verliert sonst den Suchbegriff)
    import urllib.request, re as _re
    r = urllib.request.urlopen(urllib.request.Request(radar.url_for({"q": "holz", "plz": plz, "km": km}), headers={"User-Agent": radar.UA}), timeout=30)
    mm = _re.search(r"k0l(\d+)", r.geturl()); out.update(plz=plz, lid=mm.group(1)) if mm else None
except Exception as e: print("lid", e)
for m in mats:
    for typ, preis in (("gratis", "0"), ("guenstig", mx)):
        try:
            ads = radar.parse(radar.fetch(radar.url_for({"q": m, "plz": plz, "km": km, "max": preis})))
            if typ == "gratis": ads = [a for a in ads if "verschenken" in a["preis"].lower()]
            ads = [a for a in ads if not a["ort"][:1].isdigit() or a["ort"][:1] == plz[:1]]  # nur Region
            out["suchen"][f"{m.lower()}|{typ}"] = ads[:6]
        except Exception as e:
            fehler += 1; print("FEHLER", m, typ, e)
        time.sleep(random.uniform(2, 4))
(DIR / "treffer.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
print(f"fertig: {len(out['suchen'])} Suchen, {sum(len(v) for v in out['suchen'].values())} Angebote, {fehler} Fehler")
