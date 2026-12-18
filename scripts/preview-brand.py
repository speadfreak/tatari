#!/usr/bin/env python3
"""
TATARI v3 "Solar Orbit" — visual preview sheet (iteration tool).

Renders the new mark + lockups on dark / light / mono / gold surfaces at
512 → 16 px so the geometry can be judged before it is wired into the app.

Run: python3 scripts/preview-brand.py
Out: scripts/brand-preview-sheet.png
"""
import json
import os

import cairosvg

HERE = os.path.dirname(os.path.abspath(__file__))
WM = json.load(open(os.path.join(HERE, "brand-wordmark.json")))

# ---------------------------------------------------------------- palette --
IVORY = "#F4F1EA"
OBSIDIAN = "#101114"
GOLD = "#D9A321"        # Imperial Gold (brief §4)
GOLD_LIGHT = "#B9830F"  # deep imperial gold for light surfaces
GREEN = "#087A49"       # Ethiopian Green (brief §4)
RED = "#C23F27"         # tibeb red
CHARCOAL = "#0B0D0C"

P_DARK = dict(mark=IVORY, gold=GOLD, green=GREEN, red=RED)
P_LIGHT = dict(mark=OBSIDIAN, gold=GOLD_LIGHT, green=GREEN, red=RED)
P_MONO_W = dict(mark="#FFFFFF", gold="#FFFFFF", green="#FFFFFF", red="#FFFFFF")
P_MONO_B = dict(mark="#0A0A0B", gold="#0A0A0B", green="#0A0A0B", red="#0A0A0B")
P_GOLD = dict(mark="#171105", gold="#171105", green="#171105", red="#171105")


# ---------------------------------------------------------------- geometry --
def rays(p, cx=32.0, cy=20.5):
    out = []
    for angle in (0, -34, 34, -68, 68):
        t = f' transform="rotate({angle} {cx} {cy})"' if angle else ""
        out.append(
            f'<rect x="{cx - 1.5}" y="7.4" width="3" height="3.8" '
            f'fill="{p["gold"]}"{t}/>'
        )
    return "".join(out)


def node_diamond(p):
    import math
    th = math.radians(48)
    rx, ry, cy = 14.0, 4.8, 38.0
    x = 32 + rx * math.cos(th)
    y = cy + ry * math.sin(th)
    # rotate -14deg about (32, cy)
    dx, dy = x - 32, y - cy
    a = math.radians(-14)
    nx = 32 + dx * math.cos(a) - dy * math.sin(a)
    ny = cy + dx * math.sin(a) + dy * math.cos(a)
    h = 1.9
    return (
        f'<path d="M{num(nx)} {num(ny - h)} L{num(nx + h)} {num(ny)} '
        f'L{num(nx)} {num(ny + h)} L{num(nx - h)} {num(ny)} Z" '
        f'fill="{p["gold"]}"/>'
    )


def num(v):
    r = round(v, 2)
    return str(int(r)) if r == int(r) else f"{r:g}"


def mark(p, variant="full"):
    """The Solar Orbit mark on a 64-unit grid, transparent background."""
    orbit_back = (
        f'<g transform="rotate(-14 32 38)"><ellipse cx="32" cy="38" '
        f'rx="14" ry="4.8" fill="none" stroke="{p["gold"]}" '
        f'stroke-width="1.5" stroke-opacity="0.45"/></g>'
    )
    orbit_front = (
        f'<g transform="rotate(-14 32 38)"><path d="M18 38 A14 4.8 '
        f'0 0 0 46 38" fill="none" stroke="{p["gold"]}" '
        f'stroke-width="1.5" stroke-opacity="0.95"/></g>'
    )
    sun = (
        f'<path d="M25.5 20.5 A6.5 6.5 0 0 1 38.5 20.5 Z" fill="{p["gold"]}"/>'
    )
    crossbar = (
        f'<path d="M11 20.5 H53 V24.6 L50.6 27 H13.4 L11 24.6 Z" '
        f'fill="{p["mark"]}"/>'
    )
    stem = f'<rect x="28.5" y="27" width="7" height="22" fill="{p["mark"]}"/>'
    ticks = (
        f'<rect x="26.3" y="51" width="3.2" height="2.6" fill="{p["green"]}"/>'
        f'<rect x="30.4" y="51" width="3.2" height="2.6" fill="{p["gold"]}"/>'
        f'<rect x="34.5" y="51" width="3.2" height="2.6" fill="{p["red"]}"/>'
    )
    if variant == "bold":
        return sun + crossbar + stem + ticks
    return orbit_back + sun + rays(p) + crossbar + stem + ticks + \
        orbit_front + node_diamond(p)


def svg(inner, size, tile=None, rx=14, scale=1.0, ty=0.0):
    tile_rect = (
        f'<rect width="64" height="64" rx="{rx}" fill="{tile}"/>' if tile else ""
    )
    tr = f'translate(32,{32.5 + ty}) scale({scale}) translate(-32,-32)'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" '
        f'width="{size}" height="{size}">{tile_rect}'
        f'<g transform="{tr}">{inner}</g></svg>'
    )


def lockup_horizontal(p, height=44, gap=7):
    """Mark + TATARI + ታታሪ, composed in one SVG."""
    m = mark(p)
    s = height / 64.0
    mw = height  # mark box
    lw, lh = WM["latin"]["w"], WM["latin"]["h"]
    aw, ah = WM["amharic"]["w"], WM["amharic"]["h"]
    lat_h = height * 0.30
    am_h = height * 0.20
    lat_w = lw * lat_h / lh
    am_w = aw * am_h / ah
    text_x = mw + gap
    W = round(text_x + max(lat_w, am_w) + 2, 1)
    H = height
    lat_y = height * 0.245
    am_y = lat_y + lat_h + height * 0.115
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
        f'width="{round(W * s)}" height="{round(H * s)}">'
        f'<g transform="scale({num(s)})">'
        f'<g transform="translate(0,0)">{m}</g>'
        f'<g transform="translate({num(text_x)},{num(lat_y)}) scale({num(lat_h / lh)})">'
        f'<path d="{WM["latin"]["d"]}" fill="{p["mark"]}"/></g>'
        f'<g transform="translate({num(text_x)},{num(am_y)}) scale({num(am_h / ah)})">'
        f'<path d="{WM["amharic"]["d"]}" fill="{p["gold"]}"/></g>'
        f'</g></svg>'
    )


def lockup_stacked(p, mark_h=56, gap=8):
    m = mark(p)
    lw, lh = WM["latin"]["w"], WM["latin"]["h"]
    aw, ah = WM["amharic"]["w"], WM["amharic"]["h"]
    lat_h = mark_h * 0.24
    am_h = mark_h * 0.16
    lat_w = lw * lat_h / lh
    am_w = aw * am_h / ah
    W = round(max(mark_h, lat_w, am_w) + 4, 1)
    H = round(mark_h + gap + lat_h + 2.2 + am_h, 1)
    lat_y = mark_h + gap
    am_y = lat_y + lat_h + 2.2
    cx = W / 2
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
        f'width="{W}" height="{H}">'
        f'<g transform="translate({num(cx - 32)},0)">{m}</g>'
        f'<g transform="translate({num(cx - lat_w / 2)},{num(lat_y)}) '
        f'scale({num(lat_h / lh)})"><path d="{WM["latin"]["d"]}" '
        f'fill="{p["mark"]}"/></g>'
        f'<g transform="translate({num(cx - am_w / 2)},{num(am_y)}) '
        f'scale({num(am_h / ah)})"><path d="{WM["amharic"]["d"]}" '
        f'fill="{p["gold"]}"/></g>'
        f'</svg>'
    )


def tile_bg(w, h, fill):
    return f'<rect width="{w}" height="{h}" rx="16" fill="{fill}"/>'


def main():
    rows = []
    X = 24

    # ---- row 1: hero mark 512 on obsidian + ivory, full detail
    r1y = 24
    rows.append(tile_bg(1460, 620, CHARCOAL))
    rows.append((f'<g transform="translate({X},30)">'
                 + svg(mark(P_DARK), 540, tile=OBSIDIAN, rx=64) + '</g>'))
    rows.append((f'<g transform="translate(620,30)">'
                 + svg(mark(P_LIGHT), 540, tile="#F4F1E9", rx=64) + '</g>'))
    # annotations
    rows.append(f'<text x="390" y="600" fill="#8b8f94" font-size="22" text-anchor="middle" font-family="sans-serif">color · dark surface</text>')
    rows.append(f'<text x="990" y="600" fill="#8b8f94" font-size="22" text-anchor="middle" font-family="sans-serif">color · light surface</text>')

    # ---- row 2: size ladder dark & light
    y2 = 700
    rows.append(f'<g transform="translate(0,{y2})">' + tile_bg(1460, 190, "#14161a") + '</g>')
    for i, s in enumerate([96, 64, 44, 32, 16]):
        rows.append(f'<g transform="translate({X + i * 120},{y2 + 40})">'
                    + svg(mark(P_DARK), s) + '</g>')
    for i, s in enumerate([96, 64, 44, 32, 16]):
        rows.append(f'<g transform="translate({620 + i * 120},{y2 + 40})">'
                    + svg(mark(P_LIGHT), s) + '</g>')

    # ---- row 3: horizontal + stacked lockups
    y3 = 950
    rows.append(f'<g transform="translate(0,{y3})">' + tile_bg(1460, 240, "#0e0f12") + '</g>')
    rows.append(f'<g transform="translate({X},{y3 + 50})">' + lockup_horizontal(P_DARK, height=64, gap=10) + '</g>')
    rows.append(f'<g transform="translate(500,{y3 + 30})">' + lockup_stacked(P_DARK, mark_h=84, gap=10) + '</g>')
    rows.append(f'<g transform="translate(860,{y3 + 50})">' + lockup_horizontal(P_LIGHT, height=64, gap=10) + '</g>')
    rows.append(f'<g transform="translate(1250,{y3 + 30})">' + lockup_stacked(P_LIGHT, mark_h=84, gap=10) + '</g>')

    # ---- row 4: mono + gold + favicon tiles
    y4 = 1250
    rows.append(f'<g transform="translate(0,{y4})">' + tile_bg(1460, 220, "#14161a") + '</g>')
    rows.append(f'<g transform="translate({X},{y4 + 40})">' + svg(mark(P_MONO_W), 120, tile="#1a1c20") + '</g>')
    rows.append(f'<g transform="translate(180,{y4 + 40})">' + svg(mark(P_MONO_B), 120, tile="#F4F1E9") + '</g>')
    rows.append(f'<g transform="translate(340,{y4 + 40})">' + svg(mark(P_GOLD), 120, tile=GOLD, rx=0) + '</g>')
    # favicon tile (bold variant inside rounded tile)
    rows.append(f'<g transform="translate(520,{y4 + 52})">' + svg(mark(P_DARK, "bold"), 96, tile=OBSIDIAN) + '</g>')
    rows.append(f'<g transform="translate(650,{y4 + 76})">' + svg(mark(P_DARK, "bold"), 48, tile=OBSIDIAN) + '</g>')
    rows.append(f'<g transform="translate(730,{y4 + 76})">' + svg(mark(P_DARK, "bold"), 32, tile=OBSIDIAN) + '</g>')
    rows.append(f'<g transform="translate(795,{y4 + 76})">' + svg(mark(P_DARK, "bold"), 16, tile=OBSIDIAN, rx=4) + '</g>')

    sheet = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="1460" height="1500" '
        f'viewBox="0 0 1460 1500">{"".join(rows)}</svg>'
    )
    out = os.path.join(HERE, "brand-preview-sheet.svg")
    with open(out, "w") as f:
        f.write(sheet)
    cairosvg.svg2png(bytestring=sheet.encode(), write_to=os.path.join(HERE, "brand-preview-sheet.png"),
                     output_width=1460, output_height=1500)
    print("✓ scripts/brand-preview-sheet.png")


if __name__ == "__main__":
    main()
