"""Baut docs/data/produkte.json: häufige Produkte aus deutschen Läden und deutsche Biere, damit die Suche sie ohne Internet kennt.

Quelle: Gesamtexport von Open Food Facts (ODbL), rund 1 GB, nichts davon kommt ins Repository:
    curl -s https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz | gzip -dc | python3 -I server/produkte.py
Je Zeile: [Barcode, Name, Marke, kcal, Eiweiß, Kohlenhydrate, Fett, Art, Portion]
Art: 0 Gramm, 1 Getränk in ml, 2 ml ohne Getränk zu sein. Dazu 4: Bier (findet auch „bier“), 8: Richtwert.
Richtwert: Zu dem Bier fehlen dort die Nährwerte. Dann gelten Eiweiß und Kohlenhydrate der Sorte aus dem
Bundeslebensmittelschlüssel, dazu die Energie aus dem Alkoholgehalt, wenn er bekannt ist (Vol.-% × 0,789 × 7 kcal).
"""
import csv, html, json, re, sys, unicodedata
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import fastfood

MENGE = 12000
csv.field_size_limit(10**9)
falt = lambda t: re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in unicodedata.normalize('NFD', t.lower().replace('ß', 'ss')) if not unicodedata.combining(c))).strip()
def zahl(v):
    try: x = float(v); return x if 0 <= x < 1e5 else None
    except ValueError: return None
r1 = lambda x: int(x) if round(x, 1) == int(x) else round(x, 1)

# Namen in anderen Sprachen helfen beim Suchen auf Deutsch nicht
FREMD = re.compile(r"\b(de|du|des|le|la|les|aux?|et|avec|sans|del|di|al|con|sin|alla|alle|pour|sur|van|met|zonder|och|med|och|lait|fromage|beurre|pain|chocolat|noir|blanc|sucre|leche|queso|latte intero|senza|integrale|frais|nature|entier|jus|eau|huile|thon|poulet|jambon|farine|riz|noix|amandes?|ser|mleko|ze|na|kaas|melk|volle|og|kana|ja|cu|si|sans|sauce tomate)\b|[łąęśżźćńřěůőűşţășțğıåøæœ]|\b[ld]['’]", re.I)
DEUTSCH = re.compile(r'[äöüß]|\b(und|mit|ohne|aus|vom|zum|fein|bio|milch|käse|brot|saft|natur|frische?|geröstet)\b', re.I)
FUTTER = re.compile(r'pet-food|dog-|cat-|non-food|cosmetic|open-beauty|baby', re.I)
GETRAENK = re.compile(r'(^|,)en:(beverages|milks|dairy-drinks|fermented-milk-drinks|plant-based-milk-alternatives|smoothies)(,|$)')
TROCKEN = re.compile(r'en:(dried-products|instant-beverages|coffees|teas|syrups|[^,]*powders)')
DACH = {'en:germany', 'en:austria', 'en:switzerland'}

def name(t, n):
    t = re.sub(r'\s+', ' ', html.unescape(html.unescape(t))).strip(' ,;.-')
    if re.search(r'[<>{}\\]|https?:|www\.|[^\x20-\u024f\u2010-\u2026€™®]', t): return ''
    t = re.sub(r'[™®]', '', t)
    if len(t) > 5 and t.upper() == t: t = re.sub(r"[^\W\d_]+", lambda m: m[0][0] + m[0][1:].lower() if len(m[0]) > 2 else m[0], t)
    return t[:n].rsplit(' ', 1)[0] if len(t) > n else t
marke = lambda t: next((x for x in (name(y, 30) for y in t.split(',')) if x and x.lower() not in ('null', 'none', 'unknown', 'unbekannt', 'ohne')), '')
ean = lambda c: len(c) in (8, 12, 13) and c.isdigit() and (10 - sum(int(x) * (3 if i % 2 == 0 else 1) for i, x in enumerate(c[-2::-1])) % 10) % 10 == int(c[-1])

# Sorte: [Muster, kcal, Eiweiß, Kohlenhydrate] aus dem Bundeslebensmittelschlüssel
SORTEN = [(r'(radler|russ|zitrone).*(alkoholfrei|0[.,]0)|(alkoholfrei|0[.,]0).*(radler|russ|zitrone)', 28, .2, 6.5), (r'(wei(ss|z)|wei[sz]en).*(alkoholfrei|0[.,]0)|(alkoholfrei|0[.,]0).*(weiss|weiz)', 22, .5, 4.7),
          (r'alkoholfrei|0[.,]0|free', 18, .4, 3.7), (r'cola', 40, .2, 6.3), (r'radler|alster|russ|lemon|zitrone|grapefruit|biermix|shandy', 38, .2, 5.7), (r'leicht|light', 27, .4, 2.2), (r'bock|ator\b', 49, .9, 2.1),
          (r'weiz|weiss|weisse', 42, .6, 2.5), (r'schwarz|dunkel|dark', 39, .5, 2.3), (r'\balt(bier)?\b|kolsch', 40, .5, 2.3), (r'pils', 38, .4, 2.2), (r'', 36, .4, 2.3)]
def richtwert(n, vol):
    f = falt(n).replace('0 0', '0.0'); s = next(s for s in SORTEN if re.search(s[0], f))
    if vol and vol >= 7: s = (*s[:3], 5)  # In starken Bieren bleibt mehr vom Malz übrig
    fest = 4 * (s[2] + s[3])
    return [round(vol * .789 * 7 + fest) if vol and .5 < vol <= 14 and not re.search('radler|cola|alkoholfrei|0.0', f) else s[1], s[2], s[3], 0]

# Fehlt dort oder steht nur zum Teil drin. Alkoholgehalt: Brauerei. Alkoholfrei: Nährwerte vom Etikett
# Reihenfolge nicht ändern: Aus der Stelle entsteht die Kennung x1, x2 und so weiter
KARMELITEN = [('', 'Karmeliten Kloster Urtyp', 4.9), ('', 'Karmeliten Pils', 4.9), ('', 'Karmeliten Kloster Dunkel', 5.1), ('', 'Karmeliten Weizen Hell', 5.4), ('', 'Karmeliten Luggi Helles', 4.6),
              ('4029261003007', 'Karmeliten Bio Bier 0,33 l', 5.0, 330),
              ('4029261002857', 'Karmeliten Kloster Gold', 5.1, 330), ('4029261000129', 'Karmeliten Helles Vollbier', None), ('', 'Karmeliten Radler', None),
              ('', 'Karmeliten Festbier', 5.5), ('', 'Karmeliten Kirtabier', 5.5), ('', 'Karmeliten Kloster Doppelbock', 8), ('', 'Karmeliten Karmentinus Heller Weizen-Doppelbock', 8),
              ('4029261001454', 'Karmeliten Bio Bier 0,5 l', 5.0, 500), ('4029261000280', 'Karmeliten Kloster Gold 0,33 l', 5.1, 330)]

def main():
    csvr = csv.reader((l.decode('utf-8', 'replace') for l in sys.stdin.buffer), delimiter='\t', quoting=csv.QUOTE_NONE)
    kopf = next(csvr); ix = {k: kopf.index(k) for k in ('code', 'product_name', 'brands', 'quantity', 'categories_tags', 'countries_tags', 'serving_quantity', 'unique_scans_n', 'energy-kj_100g', 'energy-kcal_100g', 'fat_100g', 'carbohydrates_100g', 'proteins_100g', 'fiber_100g', 'alcohol_100g')}
    gut, biere = [], []
    for z in csvr:
        if len(z) < len(kopf) - 5 or 'en:germany' not in z[ix['countries_tags']]: continue
        g = lambda k: z[ix[k]] if ix[k] < len(z) else ''
        c = g('code').strip(); c = c.zfill(13) if len(c) in (11, 12) else c; n = name(g('product_name'), 60); kat = g('categories_tags')
        if not n or len(falt(n)) < 3 or not ean(c) or FUTTER.search(kat): continue
        m = marke(g('brands')); scans = zahl(g('unique_scans_n')) or 0; hier = c[:2] in ('40', '41', '42', '43', '44', '90', '91') and len(c) == 13 or len(c) == 8 and c[0] in '24'
        nurhier = set(g('countries_tags').split(',')) <= DACH; bier = bool(re.search(r'(^|,)en:beers(,|$)', kat))
        nw = [zahl(g(k)) for k in ('energy-kcal_100g', 'proteins_100g', 'carbohydrates_100g', 'fat_100g')]
        if nw[0] is None and zahl(g('energy-kj_100g')) is not None: nw[0] = zahl(g('energy-kj_100g')) / 4.184
        if bier and hier and (nw[0] is None or not 12 <= nw[0] <= 110 or nw[2] is None):
            biere.append([scans, c, n, m, *richtwert(n, zahl(g('alcohol_100g'))), 1 | 4 | 8, 0]); continue
        if any(x is None for x in nw): continue
        kcal, ew, kh, fe = nw; aus = 4 * ew + 4 * kh + 9 * fe + 2 * (zahl(g('fiber_100g')) or 0)
        alk = 'alcoholic-beverages' in kat or bier
        # Unstimmige Einträge raus: Energie muss zu den Nährstoffen passen
        if kcal > 950 or ew + kh + fe > 105 or (not alk and abs(kcal - aus) > 12 + .15 * kcal and not (re.search('zero|light|süßstoff|zucker|sweet|gum|kaugummi|protein', n, re.I) and aus > kcal > .4 * aus)): continue
        if bier and not 12 <= kcal <= 110: continue
        if FREMD.search(n) and not DEUTSCH.search(n): continue
        if not (hier or nurhier) and scans < 60 and not DEUTSCH.search(n): continue
        trink = bool(GETRAENK.search(kat)) or bier; fl = re.search(r'\d\s*(ml|cl|l|liter)\b', g('quantity'), re.I)
        art = 1 if trink and not re.search(r'\d\s*(g|kg|gramm)\b', g('quantity'), re.I) and not TROCKEN.search(kat) else 2 if fl and not TROCKEN.search(kat) else 0
        p = zahl(g('serving_quantity')) or 0; p = round(p) if 1 <= p <= 1000 and not (art == 1 and p == 100) else 0
        gut.append([scans, c, n, m, round(kcal), r1(ew), r1(kh), r1(fe), art | (4 if bier else 0), p])
    gut.sort(key=lambda x: -x[0]); biere.sort(key=lambda x: -x[0])
    out, da, codes = [], set(), set()
    def nimm(x, frei=False):
        k = falt(x[2]) if falt(x[3]) in falt(x[2]) else falt(x[3] + ' ' + x[2])
        if (k, round(x[4] / 25)) in da or x[1] and x[1] in codes: return
        if not frei and not x[3] and x[0] < 8: return
        da.add((k, round(x[4] / 25))); codes.add(x[1]); out.append(x[1:])
    for i, (c, n, v, *p) in enumerate(KARMELITEN): nimm([0, c or f'x{i + 1}', n, 'Karmeliten', *richtwert(n, v), 13, *(p or [0])], True)
    nimm([0, 'x90', 'Karmeliten alkoholfrei', 'Karmeliten', 27, .4, 5.9, 0, 5, 0], True)
    for x in fastfood.zeilen(): nimm([0, *x], True)
    for x in gut:
        if x[8] & 4 or len(out) < MENGE: nimm(x, bool(x[8] & 4))
    for x in biere: nimm(x, True)
    ziel = Path(__file__).parent.parent / 'docs/data/produkte.json'
    ziel.write_text('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out) + '\n]\n', encoding='utf-8')
    print(len(out), 'Produkte,', sum(bool(x[7] & 4) for x in out), 'Biere, davon', sum(bool(x[7] & 8) for x in out), 'mit Richtwert,', ziel.stat().st_size, 'Bytes')
main()
