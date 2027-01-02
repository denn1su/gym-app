#!/usr/bin/env python3
"""Gerichte großer Ketten für docs/data/produkte.json.

Aufruf: python3 server/fastfood.py   ersetzt nur diese Einträge in der fertigen Liste.
server/produkte.py nimmt sie beim Neubau von selbst mit.

Stand 02.01.2027, Quellen:
  McDonald's   Angaben von McDonald's Deutschland, abgerufen über mcdonalds-preise.de (16.12.2026) und burgerpreise.de (28.12.2026)
  Burger King  Kalorien je Portion von Dezember 2026 (meinespeisekarten.de), Eiweiß, Kohlenhydrate und Fett nach der
               Nährwerttabelle je 100 g von 2022. Das Gewicht ist daraus gerechnet.
  KFC          static.kfc.de/pdf/ALLERGENE.pdf, Dezember 2026. Pommes stehen dort nicht.
  Subway       subway.com, Nährwerte Deutschland, März 2026
  Nordsee      nordsee.com, nur je 100 g, das Gewicht nennt Nordsee nicht
Art 8 (Richtwert): Ein Teil ist gerechnet oder älter, bei McDonald's ist meist das Gewicht geschätzt. Die Kalorien je Portion stimmen trotzdem.
Die Nummern bleiben, sonst verlieren benutzte Einträge ihre Herkunft. Neues kommt ans Ende seiner Kette.
"""
import json
from pathlib import Path

# Name, Gramm, kcal, Eiweiß, Kohlenhydrate, Fett je Portion, 8 = Richtwert
MCD = [('Big Mac', 232, 545, 27, 42, 29), ('Hamburger', 106, 259, 13, 29, 9.5), ('Cheeseburger', 121, 307, 16, 30, 13),
       ('Chickenburger', 127, 293, 11, 34, 8.7, 8), ('McRib', 205, 470, 24, 42, 22), ('Hamburger Royal TS', 241, 536, 30, 36, 29),
       ('Big Tasty Bacon', 359, 912, 49, 51, 57), ('Der M', 404, 1089, 59, 55, 69), ('McChicken', 210, 451, 18, 49, 20, 8),
       ('McCrispy', 225, 525, 24, 58, 21, 8), ('Double Cheeseburger', 173, 460, 27, 31, 25, 8), ('Fish Filet Classic', 160, 393, 17, 40, 18, 8),
       ('Chicken Cheeseburger', 175, 428, 22, 38, 20, 8), ('McVeggie TS', 215, 449, 20, 50, 17, 8), ('McChicken Bacon Deluxe', 265, 644, 28, 49, 36, 8),
       ('Double Hamburger Royal TS', 345, 835, 54, 37, 52, 8), ('Big Rösti Original', 330, 875, 38, 60, 53, 8), ('Hamburger Royal Käse', 200, 527, 31, 36, 29, 8),
       ('Chicken McNuggets 6er', 109, 267, 16, 18, 14), ('Chicken McNuggets 9er', 163, 401, 24, 27, 21), ('Chicken McNuggets 20er', 363, 892, 54, 60, 47),
       ('McPlant Nuggets 6er', 110, 284, 13, 22, 16, 8), ('McWings 3er', 195, 595, 29, 34, 38, 8), ('Chicken Box', 420, 1126, 62, 71, 66, 8),
       ('Pommes Frites klein', 80, 231, 2.9, 29, 11), ('Pommes Frites mittel', 114, 329, 4.1, 41, 16), ('Pommes Frites groß', 160, 463, 5.8, 58, 22),
       ('Curly Fries', 176, 458, 6, 57, 23, 8), ('McShaker Fries Cheeseburger Style', 163, 467, 6, 61, 22, 8), ('Snack Salad', 124, 21, 1.6, 2.5, .2, 8),
       ('McMuffin Bacon & Egg', 132, 297, 17, 26, 13), ('McMuffin Egg', 125, 273, 16, 25, 12, 8), ('McMuffin Sausage & Egg', 165, 417, 25, 27, 23, 8),
       ('McMuffin Fresh Chicken', 150, 355, 15, 38, 16, 8), ('McToast Cheese', 85, 239, 10, 28, 9.6, 8), ('Mini Pancakes 6er', 60, 183, 3.4, 20, 10, 8),
       ('McFlurry Original', 142, 197, 4.8, 33, 5.2), ('McFlurry Oreo', 185, 377, 7.8, 54, 14, 8), ('McSundae Karamell', 154, 286, 4.7, 53, 6.1),
       ('Apfeltasche', 84, 238, 2.4, 28.5, 12.6, 8), ('Milchshake Schoko 0,4 l', 400, 415, 11, 71, 9.2, 11)]
# Name, kcal je Portion heute; je 100 g: kcal, Eiweiß, Kohlenhydrate, Fett
BK = [('Whopper', 613, 219.1, 10.4, 16.8, 12), ('Double Whopper', 846, 234, 13.8, 13, 14), ('Whopper Jr.', 315, 231.7, 9.4, 22.5, 11.6), ('Plant-based Whopper', 565, 205.7, 7.6, 16.8, 11.4),
      ('Big King', 501, 263.4, 13.6, 16, 15.7), ('Big King XXL', 940, 262, 15.7, 13.3, 15.9), ('Bacon King', 1026, 301.2, 18.9, 15, 18), ('Steakhouse Burger', 857, 283.6, 11.9, 21.8, 16.3),
      ('Hamburger', 267, 252.1, 12.6, 30.1, 9), ('Cheeseburger', 307, 262.1, 13.3, 27.2, 10.9), ('Double Cheeseburger', 435, 273.2, 16.3, 20.2, 13.9), ('Chili Cheese Burger', 381, 294.4, 11.3, 26.6, 15.8),
      ('X-tra Long Chili Cheese', 703, 280.7, 15.4, 17, 16.4), ('Crispy Chicken', 493, 289.6, 9.3, 23.7, 17.4), ('Long Chicken', 595, 273.9, 9.4, 22.5, 15.9), ('Plant-based Long Chicken', 583, 275.8, 7.8, 24.8, 14.9),
      ('Chicken Nugget Burger', 357, 272.7, 8.5, 31.2, 12.6), ('King Nuggets 6er', 271, 254.6, 12.3, 20.6, 13.4), ('King Nuggets 9er', 407, 254.6, 12.3, 20.6, 13.4), ('King Nuggets 20er', 904, 254.6, 12.3, 20.6, 13.4),
      ('Plant-based Nuggets 6er', 284, 225, 7.3, 19.9, 11.9), ('Plant-based Nuggets 9er', 426, 225, 7.3, 19.9, 11.9),
      ('Chili Cheese Nuggets 6er', 318, 305, 9, 32.2, 17), ('Chili Cheese Nuggets 9er', 477, 305, 9, 32.2, 17), ('Onion Rings 6er', 171, 282, 4.7, 33.3, 11.5), ('Onion Rings 9er', 256, 282, 4.7, 33.3, 11.5),
      ('King Pommes groß', 429, 290, 2.8, 38, 14), ('King Pommes mittel', 336, 290, 2.8, 38, 14), ('King Pommes klein', 215, 290, 2.8, 38, 14),
      ('King Fusion Oreo', 352, 175.3, 3.3, 27.4, 5.7), ('King Sundae Schoko', 227, 147.3, 2.8, 26.5, 3.2), ('King Sundae Karamell', 224, 159.6, 2.8, 26.8, 4.5), ('King Shake Schoko mittel', 440, 118, 2.8, 21.1, 2.4), ('Donut', 305, 482, 4, 47.1, 30.6)]
# Name, Gramm; je 100 g: kcal, Eiweiß, Kohlenhydrate, Fett
KFC = [('Classic Original Burger', 205, 241, 13, 23, 10), ('Classic Zinger Burger', 200, 245, 13, 23, 11), ('Classic Veggie Burger', 191, 226, 9, 25, 9),
       ('Colonel Original Burger', 243, 234, 12, 20, 11), ('Colonel Veggie Burger', 229, 221, 8, 22, 11), ('Double Colonel Burger', 339, 235, 14, 17, 12),
       ('Cheese & Bacon Burger', 239, 249, 14, 20, 12), ('Double Cheese & Bacon Burger', 346, 249, 16, 17, 13), ('Original Cheese Burger', 226, 235, 13, 21, 11), ('Zinger Cheese Burger', 221, 239, 14, 20, 11),
       ('Kentucky BBQ Original Burger', 238, 220, 12, 22, 9), ('Kentucky BBQ Zinger Burger', 233, 223, 13, 22, 9), ('Double Kentucky BBQ Original Burger', 345, 229, 15, 18, 10), ('Double Kentucky BBQ Zinger Burger', 335, 233, 16, 18, 11),
       ('Double Crispy Classic Burger', 167, 239, 12, 23, 11), ('Crispy Cheese Burger', 116, 239, 11, 31, 8), ('Crispy Chili Cheese Burger', 116, 283, 11, 29, 14), ('Crispy Twister', 223, 194, 9, 19, 9), ('Veggie Twister', 224, 186, 7, 20, 8),
       ('Hot Wing, 1 Stück', 26, 318, 19, 11.6, 21.6), ('Hot Wings, 6 Stück', 156, 318, 19, 11.6, 21.6), ('Crispy, 1 Stück', 41, 240, 19, 10, 14), ('Crispys, 3 Stück', 123, 240, 19, 10, 14), ('Crispys, 5 Stück', 205, 240, 19, 10, 14),
       ('Original Bites, 1 Stück', 25, 234, 19, 13, 12), ('Original Bites, 6 Stück', 150, 234, 19, 13, 12), ('Zinger Filet', 91, 248, 23, 9, 14),
       ('Original Hähnchenteil Brust', 110, 213, 21, 8, 11), ('Original Hähnchenteil Unterkeule', 52, 233, 21, 7, 13), ('Original Hähnchenteil Oberkeule', 97, 272, 16, 11, 18), ('Original Hähnchenteil Rippe', 128, 245, 20, 9, 14), ('Original Hähnchenteil Flügel', 89, 276, 24.1, 10, 15.5),
       ('Veggie Tender, 1 Stück', 41, 205, 12, 13, 10), ('Coleslaw', 150, 151, .9, 11, 11), ('Halber Maiskolben', 125, 111, 4, 20, 2), ('Kartoffelpüree mit Gravy', 200, 56, 2, 11, 1),
       ('Original Bites Salad ohne Dressing', 296, 93, 7, 6, 4), ('KFC Salad ohne Dressing', 197, 23, 1, 3, 0), ('Softeis Sundae Schokolade', 113, 203, 3, 23, 11), ('Softeis Sundae Toffee', 120, 151, 3, 26, 4), ('Softeis Sundae Strawberry', 120, 140, 2, 24, 4),
       ('Chocolate Cookie', 72, 489, 4.9, 64, 23), ('Creamy Curry Dip', 23, 405, .7, 19, 36), ('Smokey BBQ Dip', 25, 154, .5, 37, .5), ('Sweet & Sour Dip', 23, 143, .5, 33, 1.1), ('Garlic Sauce Dip', 23, 345, .9, 16, 31)]
# Name, Gramm, kcal, Fett, Kohlenhydrate, Eiweiß je Portion
SUB = [('Chicken Teriyaki', 227, 270, 3.3, 38, 22), ('Plant-based Chicken Teriyaki', 227, 289, 4.3, 42, 19), ('Chicken Fajita', 209, 250, 2.6, 36, 21), ('Rotisserie-Style Chicken', 209, 260, 4, 34, 21), ('Chicken Tandoori', 199, 388, 14, 39, 26),
       ('Dölicious Chicken', 263, 422, 16, 46, 26), ('Tuna', 227, 334, 12, 37, 20), ('Italian B.M.T.', 217, 369, 16, 36, 21), ('BBQ Rib', 217, 474, 26, 38, 23), ('Nacho Chicken', 233, 415, 17, 47, 19), ('Philly Beef & Cheese', 221, 304, 7.2, 39, 20),
       ('Salami', 169, 254, 7.6, 35, 12), ('Ham', 195, 240, 3.6, 35, 17), ('Spicy Vegan Patty', 238, 301, 9.6, 44, 21), ('Smashed Falafel', 245, 512, 27, 54, 15), ('Veggie Delite', 165, 231, 5.5, 35, 11),
       ('The BBQ Master', 297, 622, 32, 56, 26), ('Furious Chicken', 270, 522, 23, 50, 27), ('Fiesta Fajita', 255, 506, 25, 51, 27), ("Chick'n'Garlic", 196, 444, 21, 35, 27), ('Philly Supreme', 196, 441, 20, 40, 25), ('Smoky Beast', 207, 421, 16, 40, 29)]
SUBW = [('Chicken Teriyaki Wrap', 250, 372, 7.1, 54, 20), ('Rotisserie-Style Chicken Wrap', 232, 362, 7.8, 50, 20), ('Tuna Wrap', 250, 436, 16, 53, 19), ('Italian B.M.T. Wrap', 236, 454, 18, 52, 19), ('Smashed Falafel Wrap', 264, 573, 29, 66, 13), ('Veggie Delite Wrap', 188, 333, 9.3, 51, 9.7),
        ('Chicken Teriyaki Salat', 293, 118, 1.6, 10, 15), ('Tuna Salat', 293, 182, 10, 8.5, 14), ('Veggie Delite Salat', 231, 79, 3.8, 6.5, 4.5),
        ('Waffle Fries', 100, 184, 8.2, 23, 2.8), ('Chocolate Chunk Cookie', 45, 214, 10, 28, 2.3), ('Double Chocolate Cookie', 45, 209, 9.5, 27, 2.3), ('White Chip Macadamia Nut Cookie', 45, 215, 10, 27, 2.3),
        ('BBQ Sauce', 14, 21, 0, 4.9, .1), ('Chipotle Southwest Sauce', 14, 62, 6.3, 1.3, .1), ('Honey Mustard Sauce', 14, 29, 1.9, 2.7, .3), ('Sweet Onion Sauce', 14, 23, .1, 5.6, .1), ('Garlic & Herb Sauce', 14, 22, .2, 4.9, 0), ('Lite Mayonnaise', 14, 46, 4.9, .6, 0)]
NORDSEE = [('Backfisch-Baguette', 257, 10, 31, 8.9), ('Bismarck-Baguette', 185, 9.7, 24, 5.4)]


def zeilen():
    r = lambda v: (lambda x: int(x) if x == int(x) else x)(round(v, 1))
    je = lambda g, *w: [r(v * 100 / g) for v in w]
    out = []
    def nimm(ab, marke, l):
        for i, (name, kcal, ew, kh, fe, art, port) in enumerate(l): out.append([f'x{ab + i}', name, marke, kcal, ew, kh, fe, art, port])
    nimm(101, "McDonald's", [(n, *je(g, k, e, c, f), *(a or [0]), g) for n, g, k, e, c, f, *a in MCD])
    nimm(201, 'Burger King', [(n, r(k), e, c, f, 8, round(p * 100 / k)) for n, p, k, e, c, f in BK])
    nimm(301, 'KFC', [(n, k, e, c, f, 0, g) for n, g, k, e, c, f in KFC])
    nimm(401, 'Subway', [(n + ' Sub 15 cm', *je(g, k, e, c, f), 0, g) for n, g, k, f, c, e in SUB])
    nimm(451, 'Subway', [(n, *je(g, k, e, c, f), 0, g) for n, g, k, f, c, e in SUBW])
    nimm(501, 'Nordsee', [(n, k, e, c, f, 0, 0) for n, k, e, c, f in NORDSEE])
    return out

def schreib(out):
    ziel = Path(__file__).parent.parent / 'docs/data/produkte.json'
    ziel.write_text('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out) + '\n]\n', encoding='utf-8')
    return ziel

if __name__ == '__main__':
    neu = zeilen(); ids = {x[0] for x in neu}
    alt = json.loads((Path(__file__).parent.parent / 'docs/data/produkte.json').read_text(encoding='utf-8'))
    for x in neu:
        e = 4 * x[4] + 4 * x[5] + 9 * x[6]
        if abs(e - x[3]) > max(12, x[3] * .1): print('prüfen:', x, round(e))
    liste = neu + [x for x in alt if x[0] not in ids]
    print(len(neu), 'Gerichte,', len(liste), 'Einträge,', schreib(liste).stat().st_size, 'Bytes')
