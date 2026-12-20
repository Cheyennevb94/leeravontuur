#!/usr/bin/env python3
"""Maakt de vier zelfgemaakte voorbeeldbladen voor de demo (public/demo/*.svg).

Origineel werk voor Mijn Leeravontuur, fictieve naam. De inhoud moet overeenkomen met
src/demo/worksheets.ts; src/demo/worksheets.test.ts controleert dat (desc-tekst en
data-item-antwoorden). Draaien: python3 scripts/make-demo-sheets.py
"""
import math, os
from xml.sax.saxutils import escape

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'demo')
W, H = 800, 1100
PRINT = "font-family=\"Arial, Helvetica, sans-serif\""
HAND = "font-family=\"'Comic Sans MS','Chalkboard SE','Segoe Print','Bradley Hand',cursive\" fill=\"#1d4ed8\""

def page(title, sub, desc, body, tilt=-0.8):
    lines = ''.join(f'<line x1="40" y1="{y}" x2="{W-40}" y2="{y}" stroke="#dbe7f5" stroke-width="2"/>' for y in range(200, H - 40, 55))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{escape(title)} (voorbeeldblad)">
<title>{escape(title)} – voorbeeldblad Mijn Leeravontuur (demo)</title>
<desc>{escape(desc)}</desc>
<rect width="{W}" height="{H}" fill="#cfd6de"/>
<g transform="rotate({tilt} {W/2} {H/2})">
<rect x="22" y="22" width="{W-44}" height="{H-44}" rx="6" fill="#fffdf7" stroke="#b9c2cc" stroke-width="2"/>
{lines}
<line x1="96" y1="30" x2="96" y2="{H-30}" stroke="#f3a5a5" stroke-width="2"/>
<text x="120" y="80" {PRINT} font-size="22" fill="#334">Naam:</text><text x="200" y="80" {HAND} font-size="28">Robin</text>
<text x="470" y="80" {PRINT} font-size="22" fill="#334">Datum: ____________</text>
<text x="120" y="140" {PRINT} font-size="34" font-weight="700" fill="#111">{escape(title)}</text>
<text x="120" y="180" {PRINT} font-size="22" fill="#333">{escape(sub)}</text>
{body}
<text x="{W-60}" y="{H-50}" {PRINT} font-size="14" fill="#8a94a0" text-anchor="end">voorbeeldblad · demo · Mijn Leeravontuur</text>
</g>
</svg>
'''

def answer(x, y, item, given, size=40):
    return f'<text x="{x}" y="{y}" {HAND} font-size="{size}" data-item="{item}">{escape(given)}</text>'

def rekenblad():
    sums = [('23 + 14 =', '37'), ('45 + 8 =', '53'), ('62 − 7 =', '55'), ('38 + 25 =', '53'), ('90 − 36 =', '54'), ('17 + 17 =', '')]
    body = f'<text x="120" y="235" {PRINT} font-size="24" fill="#222">Reken uit.</text>'
    for i, (s, g) in enumerate(sums):
        y = 320 + i * 110
        body += f'<text x="140" y="{y}" {PRINT} font-size="44" fill="#111">{escape(s)}</text>'
        body += f'<line x1="400" y1="{y+10}" x2="560" y2="{y+10}" stroke="#555" stroke-width="2" stroke-dasharray="6 6"/>'
        body += answer(415, y - 2, f'r{i+1}', g, 46)
    text = 'Rekenen: optellen en aftrekken tot 100\nReken uit.\n' + '\n'.join(f'{s} {g}'.strip() for s, g in sums)
    return page('Rekenen: optellen en aftrekken tot 100', 'Rekenen · 2de leerjaar', text, body, -0.9)

def spellingblad():
    words = [('tr', 'n', 'ei'), ('d', 'k', 'ei'), ('g', 't', 'ei'), ('p', 'l', 'ij'), ('kl', 'n', 'ij'), ('r', 'st', '')]
    body = f'<text x="120" y="235" {PRINT} font-size="24" fill="#222">Vul ei of ij in.</text>'
    for i, (a, b, g) in enumerate(words):
        col, row = i % 2, i // 2
        x, y = 150 + col * 300, 340 + row * 170
        body += f'<text x="{x}" y="{y}" {PRINT} font-size="48" fill="#111">{a}</text>'
        wa = len(a) * 27 + 6
        body += f'<rect x="{x+wa}" y="{y-46}" width="74" height="60" rx="6" fill="none" stroke="#555" stroke-width="2.5"/>'
        body += answer(x + wa + 10, y - 2, f's{i+1}', g, 40)
        body += f'<text x="{x+wa+82}" y="{y}" {PRINT} font-size="48" fill="#111">{b}</text>'
    text = 'Taal: ei of ij?\nVul ei of ij in.\n' + '\n'.join(f'{a}..{b} {g}'.strip() for a, b, g in words)
    return page('Taal: ei of ij?', 'Spelling · 2de leerjaar', text, body, 0.7)

def clock(cx, cy, r, h, m):
    s = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#fff" stroke="#222" stroke-width="4"/>'
    for k in range(12):
        a = math.radians(k * 30)
        x1, y1 = cx + math.sin(a) * (r - 10), cy - math.cos(a) * (r - 10)
        x2, y2 = cx + math.sin(a) * (r - 2), cy - math.cos(a) * (r - 2)
        s += f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="#222" stroke-width="3"/>'
        n = 12 if k == 0 else k
        tx, ty = cx + math.sin(a) * (r - 26), cy - math.cos(a) * (r - 26) + 7
        s += f'<text x="{tx:.1f}" y="{ty:.1f}" {PRINT} font-size="18" text-anchor="middle" fill="#222">{n}</text>'
    ha = math.radians((h % 12) * 30 + m * 0.5)
    ma = math.radians(m * 6)
    s += f'<line x1="{cx}" y1="{cy}" x2="{cx + math.sin(ha) * r * 0.5:.1f}" y2="{cy - math.cos(ha) * r * 0.5:.1f}" stroke="#111" stroke-width="8" stroke-linecap="round"/>'
    s += f'<line x1="{cx}" y1="{cy}" x2="{cx + math.sin(ma) * r * 0.78:.1f}" y2="{cy - math.cos(ma) * r * 0.78:.1f}" stroke="#c2410c" stroke-width="5" stroke-linecap="round"/>'
    s += f'<circle cx="{cx}" cy="{cy}" r="6" fill="#111"/>'
    return s

def klokblad():
    clocks = [(3, 0, '3 uur'), (7, 30, 'half acht'), (2, 15, 'kwart over 2'), (5, 45, 'kwart over 6')]
    body = f'<text x="120" y="235" {PRINT} font-size="24" fill="#222">Hoe laat is het?</text>'
    for i, (h, m, g) in enumerate(clocks):
        col, row = i % 2, i // 2
        cx, cy = 230 + col * 320, 330 + row * 230
        body += clock(cx, cy, 80, h, m)
        body += answer(cx - 95, cy + 125, f'k{i+1}', g, 30)
    body += f'<text x="120" y="830" {PRINT} font-size="24" fill="#222">Hoeveel hoeken?</text>'
    shapes = [('driehoek', '170,980 250,860 330,980', '3'), ('vierkant', '400,870 500,870 500,970 400,970', '4'), ('vijfhoek', '630,860 690,905 668,975 592,975 570,905', '6')]
    for i, (name, pts, g) in enumerate(shapes):
        body += f'<polygon points="{pts}" fill="#fde68a" stroke="#222" stroke-width="3"/>'
        x = 170 + i * 220
        body += f'<text x="{x}" y="1020" {PRINT} font-size="20" fill="#222">{name}:</text>'
        body += answer(x + 100, 1022, f'k{i+5}', g, 34)
    text = 'Klok en vormen\nHoe laat is het?\n' + '\n'.join(c[2] for c in clocks) + '\nHoeveel hoeken?\n' + '\n'.join(f'{n} {g}' for n, _, g in shapes)
    return page('Klok en vormen', 'Wiskunde · meten en meetkunde', text, body, -0.5)

def gemengdblad():
    body = ''
    y = 250
    body += f'<text x="120" y="{y}" {PRINT} font-size="26" font-weight="700" fill="#111">1.</text>'
    body += f'<text x="160" y="{y}" {PRINT} font-size="36" fill="#111">6 × 4 =</text>' + answer(320, y, 'g1', '24', 40)
    body += f'<text x="460" y="{y}" {PRINT} font-size="36" fill="#111">35 : 5 =</text>' + answer(625, y, 'g2', '7', 40)
    y = 370
    body += f'<text x="120" y="{y}" {PRINT} font-size="26" font-weight="700" fill="#111">2.</text>'
    for k, line in enumerate(['Mila heeft 12 knikkers. Ze krijgt er 9 bij.', 'Hoeveel knikkers heeft ze nu?']):
        body += f'<text x="160" y="{y + k*44}" {PRINT} font-size="28" fill="#111">{line}</text>'
    for k in range(4):
        cx = 180 + k * 36
        body += f'<circle cx="{cx}" cy="{y+110}" r="14" fill="#93c5fd" stroke="#1e3a8a" stroke-width="2"/>'
    body += f'<text x="340" y="{y+122}" {PRINT} font-size="26" fill="#111">Antwoord:</text>' + answer(480, y + 124, 'g3', '21', 40) + f'<text x="540" y="{y+122}" {PRINT} font-size="26" fill="#111">knikkers</text>'
    y = 650
    body += f'<text x="120" y="{y}" {PRINT} font-size="26" font-weight="700" fill="#111">3.</text>'
    body += f'<text x="160" y="{y}" {PRINT} font-size="30" fill="#111">Meervoud: één boek, twee</text>' + answer(530, y, 'g4', 'boeke', 38)
    y = 790
    body += f'<text x="120" y="{y}" {PRINT} font-size="26" font-weight="700" fill="#111">4.</text>'
    body += f'<text x="160" y="{y}" {PRINT} font-size="30" fill="#111">Hoeveel dagen heeft een week?</text>' + answer(600, y, 'g5', '7', 40)
    text = 'Herhaling\n1. 6 x 4 = 24\n35 : 5 = 7\n2. Mila heeft 12 knikkers. Ze krijgt er 9 bij. Hoeveel knikkers heeft ze nu? 21\n3. Meervoud: boek → boeke\n4. Hoeveel dagen heeft een week? 7'
    return page('Herhaling', 'Gemengd · rekenen, taal en wereldoriëntatie', text, body, 0.6)

for name, fn in [('rekenblad', rekenblad), ('spellingblad', spellingblad), ('klokblad', klokblad), ('gemengdblad', gemengdblad)]:
    with open(os.path.join(OUT, f'{name}.svg'), 'w', encoding='utf-8') as f:
        f.write(fn())
print('ok')
