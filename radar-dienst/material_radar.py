#!/usr/bin/env python3
"""Material-Radar v0.1.0 – sucht für alle Ideen-Materialien gratis + günstige Angebote in der Nähe
und schreibt treffer.json (v2) für die App. Läuft per GitHub Actions 3x täglich.
PLZ/Umkreis/Preis aus Umgebungsvariablen RADAR_PLZ, RADAR_KM, RADAR_MAX (PLZ ohne Standardwert, kommt aus der Repository-Einstellung; Umkreis/Preis Standard 50 / 50)."""
import json, os, re, time, random, pathlib
import radar  # fetch, parse, url_for

DIR = pathlib.Path(__file__).resolve().parent
plz, km, mx = os.environ.get("RADAR_PLZ", ""), os.environ.get("RADAR_KM", "50"), os.environ.get("RADAR_MAX", "50")
mats = json.loads((DIR / "materialien.json").read_text(encoding="utf-8"))
out = {"v": 2, "stand": time.strftime("%d.%m. %H:%M", time.localtime()), "ort": f"Umkreis {km} km", "max": int(mx), "suchen": {}}
fehler = 0
# Orts-ID/PLZ werden nicht mehr veröffentlicht (Datenschutz 16.12.2026)
for m in mats:
    for typ, preis in (("gratis", "0"), ("guenstig", mx)):
        try:
            ads = radar.parse(radar.fetch(radar.url_for({"q": m, "plz": plz, "km": km, "max": preis})))
            if typ == "gratis": ads = [a for a in ads if "verschenken" in a["preis"].lower()]
            ads = [a for a in ads if not a["ort"][:1].isdigit() or a["ort"][:1] == plz[:1]]  # nur Region
            for a in ads: a["ort"] = re.sub(r"^\d{5}\s*", "", a["ort"])  # keine PLZ im öffentlichen Ergebnis
            out["suchen"][f"{m.lower()}|{typ}"] = ads[:6]
        except Exception as e:
            fehler += 1; print("FEHLER", m, typ, e)
        time.sleep(random.uniform(2, 4))
if not out["suchen"]:  # alles gescheitert (z. B. 403): alten Stand behalten statt leeren
    print(f"keine Treffer, {fehler} Fehler – treffer.json bleibt unverändert"); raise SystemExit(0)
(DIR / "treffer.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
print(f"fertig: {len(out['suchen'])} Suchen, {sum(len(v) for v in out['suchen'].values())} Angebote, {fehler} Fehler")
