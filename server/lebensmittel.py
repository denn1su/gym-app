"""Baut docs/data/lebensmittel.json aus dem Bundeslebensmittelschlüssel (BLS 4.0, Max Rubner-Institut, CC BY 4.0).

Datei "BLS_4_0_Daten_2025_DE.xlsx" aus dem Paket von https://blsdb.de/download nehmen, dann:
    python3 server/lebensmittel.py BLS_4_0_Daten_2025_DE.xlsx        (braucht openpyxl)
Je Zeile: [Code, Name, kcal, Eiweiß, Kohlenhydrate, Fett] je 100 g, dazu 1 bei Getränken.
Die englischen Namen stehen in docs/data/lebensmittel.en.json, Zeile für Zeile in derselben Reihenfolge.
"""
import json, re, sys
from pathlib import Path
import openpyxl

rows = openpyxl.load_workbook(sys.argv[1], read_only=True).worksheets[0].iter_rows(values_only=True)
head = [str(h or '') for h in next(rows)]
col = [next(i for i, h in enumerate(head) if re.match(p, h)) for p in (r'ENERCC .*\[kcal', r'PROT625 .*\[g', r'CHO .*\[g', r'FAT .*\[g')]
# Getränke: Gruppen N und P ohne Pulver und Ähnliches, dazu Säfte, Milch und Milchersatz
PULVER = re.compile(r'pulver|getrocknet|blätter|bohne|instant|konzentrat', re.I)
FLUESSIG = re.compile(r'^(F\S* (\S*(saft|nektar)\b(?!.*(Konzentrat|Konserve))|Roter Mehrfruchtsaft|Smoothie)|G\S* Gemüsesaft|[CH]\S* \S*drink\b|H\S* Kokoswasser'
                      r'|M\S* ((H-|Roh)?(Voll|Ziegen|Schaf|Butter)?milch(?!-)\b|Rohmilch|Buttermilchdrink|(Sahne)?kefir|Milch(mischgetränk|shake)|Trinkjoghurt|Ayran|(Süß|Sauer)molke\b|Molkenmischgetränk)'
                      r'|X\S* (Bananen|Erdbeer)milch)', re.I)
def getraenk(code, name):
    if code[0] in 'NP': return '(Getränk)' in name or not PULVER.search(name)
    return bool(FLUESSIG.match(f'{code} {name}'))
out, namen, weg = [], [], 0
for r in rows:
    if not r[0]: continue
    v = [r[i] if isinstance(r[i], (int, float)) else None for i in col]
    if v[0] is None: weg += 1; continue
    n = [round(v[0])] + [round(max(0, x or 0), 1) for x in v[1:]]
    n = [int(x) if x == int(x) else x for x in n]
    namen.append(re.sub(r'\s+', ' ', r[2]).strip())
    out.append([r[0], re.sub(r'\s+', ' ', r[1]).strip(), *n, *([1] if getraenk(r[0], r[1]) else [])])
ziel = Path(__file__).parent.parent / 'docs/data/lebensmittel.json'
ziel.write_text('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out) + '\n]\n', encoding='utf-8')
# Die englischen Namen aus derselben Datei, in derselben Reihenfolge
ziel.with_suffix('.en.json').write_text('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in namen) + '\n]\n', encoding='utf-8')
print(len(out), 'Lebensmittel,', weg, 'ohne Energieangabe ausgelassen,', ziel.stat().st_size, 'Bytes')
