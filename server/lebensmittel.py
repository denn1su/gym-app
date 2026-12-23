"""Baut docs/data/lebensmittel.json aus dem Bundeslebensmittelschlüssel (BLS 4.0, Max Rubner-Institut, CC BY 4.0).

Datei "BLS_4_0_Daten_2025_DE.xlsx" aus dem Paket von https://blsdb.de/download nehmen, dann:
    python3 server/lebensmittel.py BLS_4_0_Daten_2025_DE.xlsx        (braucht openpyxl)
Je Zeile: [Code, Name, kcal, Eiweiß, Kohlenhydrate, Fett] je 100 g, dazu 1 bei Getränken.
"""
import json, re, sys
from pathlib import Path
import openpyxl

rows = openpyxl.load_workbook(sys.argv[1], read_only=True).worksheets[0].iter_rows(values_only=True)
head = [str(h or '') for h in next(rows)]
col = [next(i for i, h in enumerate(head) if re.match(p, h)) for p in (r'ENERCC .*\[kcal', r'PROT625 .*\[g', r'CHO .*\[g', r'FAT .*\[g')]
PULVER = re.compile(r'pulver|getrocknet|trocken(?!er wein)|blätter|bohne|instant(?!.*zubereitet)|sirup|konzentrat', re.I)
out, weg = [], 0
for r in rows:
    if not r[0]: continue
    v = [r[i] if isinstance(r[i], (int, float)) else None for i in col]
    if v[0] is None: weg += 1; continue
    n = [round(v[0])] + [round(max(0, x or 0), 1) for x in v[1:]]
    n = [int(x) if x == int(x) else x for x in n]
    out.append([r[0], re.sub(r'\s+', ' ', r[1]).strip(), *n, *([1] if r[0][0] in 'NP' and not PULVER.search(r[1]) else [])])
ziel = Path(__file__).parent.parent / 'docs/data/lebensmittel.json'
ziel.write_text('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out) + '\n]\n', encoding='utf-8')
print(len(out), 'Lebensmittel,', weg, 'ohne Energieangabe ausgelassen,', ziel.stat().st_size, 'Bytes')
