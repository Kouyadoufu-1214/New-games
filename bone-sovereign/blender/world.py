# World kits: buildings, nature, props and the throne hall interior. Each kit is one
# GLB holding many named objects; the game clones them by name. Origins sit on the
# ground (z=0) and fronts face -Y.

import json
import math
import os

from mathutils import Vector

from lib import MB, mat

# ------------------------------------------------------------------ palette


def P():
    return {
        'stone': mat('stone', '#8a8478', rough=0.95),
        'stone_dk': mat('stone_dark', '#55514a', rough=0.95),
        'stone_lt': mat('stone_light', '#b9b2a2', rough=0.9),
        'plaster': mat('plaster', '#e6dabf', rough=0.95),
        'timber': mat('timber', '#5a3b22', rough=0.9),
        'wood': mat('wood', '#7a5434', rough=0.9),
        'wood_dk': mat('wood_dark', '#3e2a1a', rough=0.9),
        'roof_red': mat('roof_red', '#8a3b2a', rough=0.85),
        'roof_slate': mat('roof_slate', '#465063', rough=0.8),
        'thatch': mat('thatch', '#c09a52', rough=1.0),
        'window': mat('window_glow', '#2a2a33', rough=0.3, emit='#ffb050', strength=1.0),
        'iron': mat('iron', '#2f3237', rough=0.5, metal=0.8),
        'cloth_r': mat('cloth_red', '#9a2e2a', rough=0.95),
        'cloth_b': mat('cloth_blue', '#2f4f8f', rough=0.95),
        'cloth_y': mat('cloth_yellow', '#d8b14a', rough=0.95),
        'cloth_w': mat('cloth_white', '#e9e3d4', rough=0.95),
        'tomb': mat('tomb_stone', '#3a3640', rough=0.9),
        'tomb_dk': mat('tomb_stone_dark', '#221f27', rough=0.95),
        'tomb_lt': mat('tomb_trim', '#8e8a9a', rough=0.7),
        'bone': mat('bone', '#e6dcc4', rough=0.6),
        'teal': mat('soul_teal', '#5ff6ff', rough=0.4, emit='#3ff0ff', strength=6.0),
        'fire': mat('fire', '#ffb347', rough=1.0, emit='#ff7a18', strength=8.0),
        'lamp': mat('lamp_glow', '#ffe0a0', rough=0.5, emit='#ffc060', strength=4.0),
        'water': mat('water_basin', '#3f7fa8', rough=0.1, metal=0.2),
        'crimson': mat('robe_crimson', '#5a0f1c', rough=0.75),
        'silver': mat('silver', '#c9cdd6', rough=0.3, metal=1.0),
        'gold': mat('gold', '#c9a24a', rough=0.35, metal=1.0),
    }


def crenels(mb, m, x0, x1, y, z, h=1.0, w=1.0, gap=1.0, depth=0.6):
    x = x0
    while x + w <= x1 + 1e-6:
        mb.add('box', m, loc=(x + w / 2, y, z + h / 2), scale=(w, depth, h))
        x += w + gap


def timber_house(name, w, d, h, roof_m, c, floors=1, stone_base=False, chimney=True, roof_h=None):
    mb = MB(seed=hash(name) % 1000)
    roof_h = roof_h or w * 0.45
    mb.add('box', c['stone'], loc=(0, 0, 0.25), scale=(w + 0.4, d + 0.4, 0.5))
    fh = h / floors
    for fl in range(floors):
        z0 = 0.5 + fl * fh
        wall_m = c['stone'] if (stone_base and fl == 0) else c['plaster']
        mb.add('box', wall_m, loc=(0, 0, z0 + fh / 2), scale=(w, d, fh))
        if not (stone_base and fl == 0):
            for sx in (-1, 1):
                for sy in (-1, 1):
                    mb.add('box', c['timber'], loc=(sx * w / 2, sy * d / 2, z0 + fh / 2), scale=(0.3, 0.3, fh))
            for x in [-w / 4, w / 4]:
                for sy in (-1, 1):
                    mb.add('box', c['timber'], loc=(x, sy * (d / 2 + 0.02), z0 + fh / 2), scale=(0.22, 0.1, fh))
            for y in [-d / 4, 0, d / 4]:
                for sx in (-1, 1):
                    mb.add('box', c['timber'], loc=(sx * (w / 2 + 0.02), y, z0 + fh / 2), scale=(0.1, 0.22, fh))
            for sy in (-1, 1):
                mb.add('box', c['timber'], loc=(0, sy * (d / 2 + 0.03), z0 + fh - 0.1), scale=(w + 0.1, 0.14, 0.22))
                mb.add('box', c['timber'], loc=(0, sy * (d / 2 + 0.03), z0 + 0.1), scale=(w + 0.1, 0.14, 0.22))
                # diagonal braces on the long faces
                ang = math.degrees(math.atan2(fh, w / 4))
                mb.add('box', c['timber'], loc=(-w * 3 / 8, sy * (d / 2 + 0.03), z0 + fh / 2), rot=(0, -ang, 0),
                       scale=(math.hypot(fh, w / 4) * 0.9, 0.1, 0.16))
        # windows on every face
        for x in [-w / 4 - 0.6, w / 4 + 0.6] if w > 5 else [0]:
            for sy in (-1, 1):
                if fl == 0 and sy == -1 and abs(x) < 1.2:
                    continue
                mb.add('box', c['window'], loc=(x, sy * (d / 2 + 0.02), z0 + fh * 0.55), scale=(0.8, 0.08, 0.9))
                mb.add('box', c['timber'], loc=(x, sy * (d / 2 + 0.05), z0 + fh * 0.55 - 0.5), scale=(1.0, 0.12, 0.12))
        for y in [-d / 4, d / 4]:
            for sx in (-1, 1):
                mb.add('box', c['window'], loc=(sx * (w / 2 + 0.02), y, z0 + fh * 0.55), scale=(0.08, 0.8, 0.9))
    top = 0.5 + h
    # door
    mb.add('box', c['wood_dk'], loc=(0, -d / 2 - 0.03, 0.5 + 1.05), scale=(1.2, 0.12, 2.1))
    mb.add('box', c['timber'], loc=(0, -d / 2 - 0.06, 0.5 + 2.15), scale=(1.5, 0.14, 0.2))
    mb.add('box', c['stone'], loc=(0, -d / 2 - 0.5, 0.15), scale=(1.6, 0.8, 0.3))
    # gable (ridge along Y) and roof
    mb.add('wedge', c['plaster'], loc=(0, 0, top), scale=(w, d, roof_h * 0.95))
    mb.add('wedge', roof_m, loc=(0, 0, top - 0.15), scale=(w + 1.0, d + 0.8, roof_h + 0.35))
    mb.add('box', c['timber'], loc=(0, 0, top + roof_h + 0.15), scale=(0.3, d + 0.9, 0.3))
    if chimney:
        mb.add('box', c['stone'], loc=(w * 0.25, d * 0.2, top + roof_h * 0.7), scale=(0.8, 0.8, roof_h + 0.8))
        mb.add('box', c['stone_dk'], loc=(w * 0.25, d * 0.2, top + roof_h * 1.2 + 0.4), scale=(1.0, 1.0, 0.25))
    return mb.build(name)


# ------------------------------------------------------------------ buildings kit


def buildings():
    c = P()
    timber_house('house_a', 6, 8, 3.2, c['roof_red'], c)
    timber_house('house_b', 7, 9, 6.0, c['roof_slate'], c, floors=2, stone_base=True)
    timber_house('inn', 10, 12, 6.4, c['roof_red'], c, floors=2, stone_base=True, roof_h=4.0)
    # inn sign hangs on the front
    inn = [o for o in __import__('bpy').data.objects if o.name == 'inn'][0]
    mb = MB()
    mb.add('box', c['timber'], loc=(2.2, -6.6, 3.6), scale=(0.15, 1.4, 0.15))
    mb.add('box', c['wood'], loc=(2.2, -7.0, 2.9), scale=(0.08, 1.0, 0.7))
    mb.add('box', c['gold'], loc=(2.15, -7.0, 2.9), scale=(0.04, 0.5, 0.35))
    sign = mb.build('inn_sign')
    sign.parent = inn

    # cottage with thick thatch
    mb = MB(seed=5)
    mb.add('box', c['stone'], loc=(0, 0, 0.2), scale=(5.4, 6.4, 0.4))
    mb.add('box', c['plaster'], loc=(0, 0, 1.45), scale=(5, 6, 2.1))
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.add('box', c['timber'], loc=(sx * 2.5, sy * 3, 1.45), scale=(0.28, 0.28, 2.1))
    mb.add('box', c['wood_dk'], loc=(0, -3.03, 1.4), scale=(1.1, 0.1, 1.9))
    for x in (-1.6, 1.6):
        mb.add('box', c['window'], loc=(x, -3.03, 1.6), scale=(0.7, 0.08, 0.7))
    mb.add('box', c['window'], loc=(2.52, 0, 1.6), scale=(0.08, 0.8, 0.7))
    mb.add('wedge', c['plaster'], loc=(0, 0, 2.5), scale=(5, 6, 2.2))
    mb.add('wedge', c['thatch'], loc=(0, 0, 2.1), scale=(6.6, 7.4, 3.0), jitter=0.05)
    mb.add('box', c['thatch'], loc=(0, 0, 5.05), scale=(0.6, 7.5, 0.4))
    mb.add('cyl', c['stone'], loc=(-1.6, 1.5, 4.2), scale=(0.7, 0.7, 2.4), seg=6)
    mb.build('house_c')

    # church (sun-disc ornament on the bell tower)
    mb = MB(seed=6)
    mb.add('box', c['stone_dk'], loc=(0, 0, 0.3), scale=(10, 20, 0.6))
    mb.add('box', c['stone_lt'], loc=(0, 1, 4.1), scale=(9, 17, 7))
    mb.add('wedge', c['stone_lt'], loc=(0, 1, 7.6), scale=(9, 17, 4.2))
    mb.add('wedge', c['roof_slate'], loc=(0, 1, 7.4), scale=(10.2, 17.6, 4.8))
    for y in range(-5, 9, 3):
        for sx in (-1, 1):
            mb.add('box', c['window'], loc=(sx * 4.52, y, 4.6), scale=(0.1, 1.0, 3.2))
            mb.add('cone', c['stone'], loc=(sx * 4.9, y + 1.5, 2.5), scale=(0.9, 0.9, 5), seg=4)
    mb.add('box', c['stone_lt'], loc=(0, -8.6, 8.6), scale=(4.6, 4.6, 16))
    mb.add('box', c['stone_dk'], loc=(0, -8.6, 16.8), scale=(5.0, 5.0, 0.5))
    for sx in (-1, 1):
        mb.add('box', c['window'], loc=(sx * 2.32, -8.6, 13.5), scale=(0.1, 1.2, 2.4))
    mb.add('box', c['window'], loc=(0, -10.92, 13.5), scale=(1.2, 0.1, 2.4))
    mb.add('cone', c['roof_slate'], loc=(0, -8.6, 20.2), scale=(5.4, 5.4, 6.5), seg=4, rot=(0, 0, 45))
    mb.add('cyl', c['gold'], loc=(0, -8.6, 23.9), scale=(0.15, 0.15, 1.2), seg=6)
    mb.torus(c['gold'], R=0.6, r=0.08, loc=(0, -8.6, 24.9), rot=(90, 0, 0), seg=16)
    mb.add('cyl', c['wood_dk'], loc=(0, -10.95, 2.0), scale=(2.4, 0.2, 3.6), rot=(90, 0, 0), seg=10)
    mb.add('box', c['wood_dk'], loc=(0, -10.95, 1.0), scale=(2.4, 0.2, 2.0))
    mb.add('cyl', c['window'], loc=(0, -7.42, 9.3), rot=(90, 0, 0), scale=(2.4, 2.4, 0.1), seg=12)
    mb.build('church')

    # city wall segment (20m along X), tower, gatehouse
    mb = MB(seed=7)
    mb.add('box', c['stone'], loc=(0, 0, 4), scale=(20, 3, 8))
    mb.add('box', c['stone_dk'], loc=(0, 0, 0.4), scale=(20.2, 3.4, 0.8))
    crenels(mb, c['stone'], -10, 10, -1.2, 8, gap=1.0)
    crenels(mb, c['stone'], -10, 10, 1.2, 8, gap=1.0)
    mb.build('wall')

    mb = MB(seed=8)
    mb.lathe(c['stone'], [(4.0, 0), (3.6, 1.0), (3.4, 11.0), (3.9, 11.5), (3.9, 12.4)], seg=14)
    for k in range(14):
        a = 2 * math.pi * (k + 0.5) / 14
        if k % 2 == 0:
            mb.add('box', c['stone'], loc=(math.cos(a) * 3.6, math.sin(a) * 3.6, 13.0), rot=(0, 0, math.degrees(a)),
                   scale=(0.6, 1.2, 1.2))
    mb.add('cone', c['roof_slate'], loc=(0, 0, 13.4), scale=(7.0, 7.0, 6.5), seg=14)
    for k in range(4):
        a = math.pi / 2 * k + 0.4
        mb.add('box', c['window'], loc=(math.cos(a) * 3.45, math.sin(a) * 3.45, 8), rot=(0, 0, math.degrees(a)),
               scale=(0.1, 0.5, 1.4))
    mb.add('cyl', c['wood_dk'], loc=(0, 0, 20.4), scale=(0.1, 0.1, 2.0), seg=6)
    mb.add('box', c['cloth_b'], loc=(0, 0.6, 20.9), scale=(0.05, 1.2, 0.7))
    mb.build('tower')

    mb = MB(seed=9)
    for sx in (-1, 1):
        mb.add('box', c['stone'], loc=(sx * 5.5, 0, 6.5), scale=(5, 6, 13))
        crenels(mb, c['stone'], sx * 5.5 - 2.5, sx * 5.5 + 2.5, -2.7, 13, gap=0.75, w=0.75)
        crenels(mb, c['stone'], sx * 5.5 - 2.5, sx * 5.5 + 2.5, 2.7, 13, gap=0.75, w=0.75)
        mb.add('box', c['window'], loc=(sx * 5.5, -3.02, 9.5), scale=(0.6, 0.1, 1.5))
        mb.add('box', c['cloth_b'], loc=(sx * 5.5, -3.06, 5.5), scale=(2.2, 0.06, 4.5))
        mb.poly(c['cloth_w'], [(-0.4, -0.5), (0.4, -0.5), (0.4, 0.4), (0.55, 0.4), (0.55, 0.8), (0.25, 0.8), (0.25, 0.55),
                               (-0.25, 0.55), (-0.25, 0.8), (-0.55, 0.8), (-0.55, 0.4), (-0.4, 0.4)],
                depth=0.04, loc=(sx * 5.5, -3.1, 6.0))
    mb.add('box', c['stone'], loc=(0, 0, 10), scale=(6.2, 5.0, 6))
    crenels(mb, c['stone'], -3, 3, -2.2, 13, gap=0.75, w=0.75)
    # arch over the opening
    for k in range(9):
        a = math.pi * k / 8
        mb.add('box', c['stone_lt'], loc=(math.cos(a) * 3.0, -2.55, 6.4 + math.sin(a) * 1.2), rot=(0, -math.degrees(a) + 90, 0),
               scale=(0.5, 0.2, 1.0))
    for x in [-2.4, -1.2, 0, 1.2, 2.4]:
        mb.add('box', c['iron'], loc=(x, -1.5, 8.6), scale=(0.12, 0.12, 2.6))
    mb.add('box', c['iron'], loc=(0, -1.5, 7.4), scale=(6, 0.12, 0.12))
    mb.build('gate')

    # windmill with a spinning child "windmill_blades" (hub at its origin)
    mb = MB(seed=10)
    mb.lathe(c['stone_lt'], [(3.2, 0), (3.0, 1.0), (2.2, 9.5), (2.4, 9.8)], seg=10)
    mb.add('cone', c['wood_dk'], loc=(0, 0, 9.6), scale=(5.4, 5.4, 3.4), seg=10)
    mb.add('box', c['wood_dk'], loc=(0, -2.95, 1.1), scale=(1.2, 0.3, 2.2))
    mb.add('box', c['window'], loc=(0, -2.5, 5.5), scale=(0.7, 0.4, 0.9))
    mb.add('cyl', c['wood_dk'], loc=(0, -2.6, 10.2), rot=(90, 0, 0), scale=(0.5, 0.5, 1.6), seg=8)
    mill = mb.build('windmill')
    mb = MB(seed=11)
    mb.add('cyl', c['iron'], loc=(0, 0, 0), rot=(90, 0, 0), scale=(0.7, 0.7, 0.4), seg=8)
    for k in range(4):
        a = 90 * k
        r = math.radians(a)
        mb.add('box', c['wood'], loc=(math.sin(r) * 4.2, -0.15, math.cos(r) * 4.2), rot=(0, a, 0), scale=(0.25, 0.15, 8.0))
        mb.add('box', c['cloth_w'], loc=(math.sin(r) * 4.6 + math.cos(r) * 0.7, -0.2, math.cos(r) * 4.6 - math.sin(r) * 0.7),
               rot=(0, a, 0), scale=(1.2, 0.05, 6.4))
    blades = mb.build('windmill_blades', loc=(0, -3.5, 10.2))
    blades.parent = mill

    # well
    mb = MB(seed=12)
    mb.lathe(c['stone'], [(1.3, 0), (1.3, 0.9), (1.0, 0.9), (1.0, 0.3)], seg=12)
    mb.add('cyl', mat('well_water', '#1d3a4a', rough=0.2), loc=(0, 0, 0.4), scale=(2.0, 2.0, 0.1), seg=12)
    for sx in (-1, 1):
        mb.add('box', c['timber'], loc=(sx * 1.15, 0, 1.6), scale=(0.2, 0.2, 2.6))
    mb.add('cyl', c['wood'], loc=(0, 0, 2.3), rot=(0, 90, 0), scale=(0.2, 0.2, 2.4), seg=6)
    mb.add('wedge', c['roof_red'], loc=(0, 0, 2.85), rot=(0, 0, 90), scale=(1.8, 3.0, 0.9))
    mb.add('cyl', c['wood_dk'], loc=(0, 0, 1.5), scale=(0.4, 0.4, 0.45), seg=8)
    mb.build('well')

    # fountain with a knight statue (city plaza)
    mb = MB(seed=13)
    mb.lathe(c['stone_lt'], [(5.0, 0), (5.0, 0.8), (4.6, 0.8), (4.6, 0.4)], seg=8)
    mb.add('cyl', c['water'], loc=(0, 0, 0.55), scale=(9.3, 9.3, 0.1), seg=8)
    mb.lathe(c['stone_lt'], [(1.2, 0.4), (0.8, 1.2), (0.6, 2.4), (2.0, 2.6), (2.1, 2.9), (0.5, 3.0), (0.6, 4.6), (0.9, 4.8)], seg=8)
    mb.add('cyl', c['water'], loc=(0, 0, 2.8), scale=(3.8, 3.8, 0.1), seg=8)
    st = c['stone_lt']
    mb.add('box', st, loc=(0, 0, 5.6), scale=(0.7, 0.45, 1.4))
    mb.add('box', st, loc=(0, 0, 6.9), scale=(0.9, 0.5, 1.2))
    mb.add('sphere', st, loc=(0, 0, 7.8), scale=(0.5, 0.5, 0.55), seg=8, rings=6)
    mb.add('box', st, loc=(0.6, 0, 7.6), rot=(0, -30, 0), scale=(0.25, 0.25, 1.0))
    mb.add('box', st, loc=(0.95, 0, 8.6), scale=(0.12, 0.08, 2.0))
    mb.add('box', st, loc=(0.95, 0, 7.75), scale=(0.6, 0.12, 0.12))
    mb.add('box', st, loc=(-0.55, -0.2, 6.6), scale=(0.15, 0.9, 1.2))
    mb.build('fountain')

    # market stall
    mb = MB(seed=14)
    mb.add('box', c['wood'], loc=(0, 0, 0.9), scale=(3.2, 1.6, 0.15))
    mb.add('box', c['wood_dk'], loc=(0, 0.2, 0.45), scale=(3.0, 1.2, 0.9))
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.add('box', c['timber'], loc=(sx * 1.55, sy * 0.75, 1.3), scale=(0.12, 0.12, 2.6))
    for k in range(6):
        mb.add('box', c['cloth_r'] if k % 2 == 0 else c['cloth_w'], loc=(-1.4 + k * 0.56, 0, 2.7), rot=(12, 0, 0),
               scale=(0.56, 2.0, 0.06))
    for k in range(5):
        mb.add('sphere', [c['cloth_y'], c['cloth_r'], mat('apple_green', '#7aa63a')][k % 3], loc=(-1.1 + k * 0.55, -0.3, 1.1),
               scale=(0.4, 0.4, 0.3), seg=6, rings=4)
    mb.build('stall')

    # imp camp tent and palisade
    mb = MB(seed=15)
    mb.add('cone', mat('hide', '#7a5f45', rough=1.0), loc=(0, 0, 0), scale=(4.4, 4.4, 3.6), seg=7, jitter=0.05)
    mb.add('box', c['wood_dk'], loc=(0, -1.6, 0.7), rot=(30, 0, 0), scale=(1.0, 0.1, 1.5))
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.3
        mb.add('cyl', c['wood_dk'], loc=(math.cos(a) * 0.2, math.sin(a) * 0.2, 3.6), rot=(math.cos(a) * 20, math.sin(a) * 20, 0),
               scale=(0.1, 0.1, 1.4), seg=5)
    mb.build('tent')
    mb = MB(seed=16)
    for k in range(13):
        x = -6 + k
        h = 3.0 + (k * 37 % 7) * 0.12
        mb.add('cyl', c['wood_dk'], loc=(x, 0, h / 2), scale=(0.5, 0.5, h), seg=6)
        mb.add('cone', c['wood'], loc=(x, 0, h), scale=(0.5, 0.5, 0.6), seg=6)
    mb.add('box', c['wood'], loc=(0, -0.3, 1.8), scale=(13, 0.15, 0.25))
    mb.build('palisade')

    # standalone obelisk (graveyard)
    mb = MB(seed=17)
    mb.add('box', c['tomb_dk'], loc=(0, 0, 0.5), scale=(2.4, 2.4, 1.0))
    mb.add('cyl', c['tomb'], loc=(0, 0, 5.0), scale=(1.6, 1.6, 8.0), taper=0.55, seg=4, rot=(0, 0, 45))
    mb.add('cone', c['teal'], loc=(0, 0, 9.0), scale=(0.95, 0.95, 1.2), seg=4, rot=(0, 0, 45))
    for z in (3, 5.5):
        mb.add('box', c['teal'], loc=(0, -0.66 + (z - 3) * 0.05, z), scale=(0.18, 0.05, 1.0))
    mb.build('obelisk')

    veilgrave(c)


def veilgrave(c):
    """The great mausoleum Veilgrave: home of the Bone Sovereign. Door at (0, -8.2)."""
    mb = MB(seed=21)
    T, TD, TL = c['tomb'], c['tomb_dk'], c['tomb_lt']
    # stepped platform
    for i, (w, d) in enumerate([(50, 40), (44, 34), (38, 28)]):
        mb.add('box', TD if i % 2 == 0 else T, loc=(0, 2, 0.4 + i * 0.8), scale=(w, d, 0.8))
    base = 2.4
    # front stairs down to the ground
    for i in range(6):
        mb.add('box', TL if i % 2 else T, loc=(0, -12 - i * 0.9 - 2.0, base - 0.4 - i * 0.4), scale=(12, 1.8, 0.8))
    # main hall block, dome and spire
    mb.add('box', T, loc=(0, 4, base + 7), scale=(28, 18, 14))
    mb.add('box', TD, loc=(0, 4, base + 14.3), scale=(29, 19, 0.6))
    mb.lathe(T, [(10, base + 14.6), (9.6, base + 17), (8.0, base + 21), (5.0, base + 24), (1.5, base + 25.6), (0.01, base + 25.8)],
             loc=(0, 4, 0), seg=16)
    mb.add('cyl', TD, loc=(0, 4, base + 26.6), scale=(1.0, 1.0, 2.0), seg=8)
    mb.add('cone', TL, loc=(0, 4, base + 27.6), scale=(0.9, 0.9, 5.0), seg=8)
    mb.add('ico', c['teal'], loc=(0, 4, base + 33.0), scale=1.2, sub=1)
    # side wings
    for sx in (-1, 1):
        mb.add('box', TD, loc=(sx * 16, 6, base + 4.5), scale=(6, 14, 9))
        mb.add('wedge', T, loc=(sx * 16, 6, base + 9), scale=(6.6, 14.6, 3.2))
        for y in (2, 7, 11):
            mb.add('box', c['teal'], loc=(sx * 19.02, y, base + 5), scale=(0.1, 0.5, 3.0))
    # portico: 8 columns, entablature, pediment
    col = [(0.9, 0), (0.75, 0.5), (0.62, 1.0), (0.58, 10.0), (0.85, 10.6), (0.95, 11.0)]
    for k in range(8):
        x = -12.25 + k * 3.5
        mb.lathe(TL, [(r, z + base) for r, z in col], loc=(x, -9.5, 0), seg=10)
    mb.add('box', T, loc=(0, -7.6, base + 11.6), scale=(29, 5.6, 1.2))
    mb.add('box', TL, loc=(0, -9.9, base + 12.3), scale=(29.4, 1.0, 0.3))
    mb.add('wedge', T, loc=(0, -7.6, base + 12.2), rot=(0, 0, 90), scale=(5.6, 29.4, 4.2))
    # emblem in the pediment: a skull crowned with antlers (the Sovereign's crest)
    ex, ey, ez = 0, -10.45, base + 13.9
    mb.add('sphere', c['bone'], loc=(ex, ey, ez), scale=(2.0, 0.6, 2.0), seg=12, rings=8)
    mb.add('box', c['bone'], loc=(ex, ey, ez - 1.1), scale=(1.2, 0.5, 0.6))
    for sx in (-1, 1):
        mb.add('sphere', TD, loc=(ex + sx * 0.5, ey - 0.25, ez - 0.05), scale=(0.6, 0.3, 0.55), seg=8, rings=5)
        mb.add('sphere', c['teal'], loc=(ex + sx * 0.5, ey - 0.35, ez - 0.05), scale=(0.25, 0.2, 0.25), seg=6, rings=4)
        p0 = Vector((ex + sx * 0.8, ey, ez + 0.6))
        mb.tube(c['bone'], [tuple(p0), tuple(p0 + Vector((sx * 0.8, 0, 0.9))), tuple(p0 + Vector((sx * 2.2, 0, 1.4))),
                            tuple(p0 + Vector((sx * 3.4, 0, 1.2)))], radius=0.2, taper=0.3, seg=5)
        mb.tube(c['bone'], [tuple(p0 + Vector((sx * 1.4, 0, 1.2))), tuple(p0 + Vector((sx * 1.6, 0, 2.2)))], radius=0.13, taper=0.3, seg=5)
    # great door with glowing seams
    mb.add('box', TD, loc=(0, -5.05, base + 5.0), scale=(8.4, 0.4, 10.0))
    mb.add('box', mat('tomb_door', '#16131b', rough=0.6, metal=0.4), loc=(0, -5.3, base + 4.5), scale=(6.4, 0.3, 9.0))
    mb.add('box', c['teal'], loc=(0, -5.47, base + 4.5), scale=(0.08, 0.05, 9.0))
    for z in (2.5, 5.5, 8.0):
        mb.add('box', c['teal'], loc=(0, -5.47, base + z), scale=(6.0, 0.05, 0.08))
    mb.torus(c['teal'], R=1.0, r=0.07, loc=(0, -5.5, base + 6.6), rot=(90, 0, 0), seg=20)
    # corner obelisks on the platform
    for sx in (-1, 1):
        x = sx * 21
        mb.add('box', TD, loc=(x, -14, base + 0.6), scale=(2.6, 2.6, 1.2))
        mb.add('cyl', T, loc=(x, -14, base + 6.0), scale=(1.8, 1.8, 9.6), taper=0.5, seg=4, rot=(0, 0, 45))
        mb.add('cone', c['teal'], loc=(x, -14, base + 10.8), scale=(0.95, 0.95, 1.4), seg=4, rot=(0, 0, 45))
    return mb.build('veilgrave')


# ------------------------------------------------------------------ nature kit


def nature():
    leaf = [mat('leaf_a', '#4f7a2e', rough=0.9), mat('leaf_b', '#5f8c34', rough=0.9), mat('leaf_c', '#3f6a2a', rough=0.9)]
    bark = mat('bark', '#4b3523', rough=1.0)
    pine = mat('pine', '#2e5232', rough=0.9)
    dead = mat('bark_dead', '#2c2622', rough=1.0)
    rock = mat('rock', '#7c7a74', rough=0.95)
    rock_dk = mat('rock_dark', '#5c5a56', rough=0.95)
    birch = mat('birch', '#e3e0d6', rough=0.9)
    birch_leaf = mat('leaf_birch', '#9ab84a', rough=0.9)

    for i, (h, r) in enumerate([(4.5, 3.2), (5.5, 3.8)]):
        mb = MB(seed=31 + i)
        mb.lathe(bark, [(0.55, 0), (0.42, 0.6), (0.34, h * 0.7), (0.25, h)], seg=7)
        for k in range(3):
            a = 2 * math.pi * k / 3 + i
            mb.tube(bark, [(0, 0, h * 0.55), (math.cos(a) * 1.2, math.sin(a) * 1.2, h * 0.8), (math.cos(a) * 1.8, math.sin(a) * 1.8, h * 1.0)],
                    radius=0.18, taper=0.4, seg=5)
        blobs = [(0, 0, h + 0.9, 1.0), (1.4, 0.3, h + 0.3, 0.8), (-1.2, 0.8, h + 0.4, 0.75), (0.3, -1.3, h + 0.5, 0.8),
                 (-0.6, -0.8, h + 1.6, 0.7), (0.8, 0.9, h + 1.5, 0.7), (0, 0, h + 2.3, 0.6)]
        for k, (x, y, z, s) in enumerate(blobs):
            mb.add('ico', leaf[(k + i) % 3], loc=(x, y, z), scale=r * s, sub=1, jitter=0.12)
        mb.build('tree_oak' if i == 0 else 'tree_oak2')

    mb = MB(seed=34)
    mb.lathe(bark, [(0.35, 0), (0.25, 1.5), (0.12, 11)], seg=6)
    for k, (z, r) in enumerate([(2.0, 3.0), (4.2, 2.5), (6.2, 2.0), (8.0, 1.4)]):
        mb.add('cone', pine, loc=(0, 0, z), scale=(r * 2, r * 2, 3.6 - k * 0.4), seg=8, jitter=0.08)
    mb.build('tree_pine')

    mb = MB(seed=35)
    mb.lathe(birch, [(0.22, 0), (0.18, 3), (0.12, 7)], seg=6)
    for z in (1.0, 2.2, 3.4, 4.8):
        mb.add('box', dead, loc=(0, -0.19, z), scale=(0.2, 0.05, 0.08))
    for k, (x, y, z, s) in enumerate([(0, 0, 6.5, 1.0), (0.8, 0.2, 5.6, 0.8), (-0.7, -0.3, 5.4, 0.8), (0, 0.5, 7.4, 0.7)]):
        mb.add('ico', birch_leaf, loc=(x, y, z), scale=2.2 * s, sub=1, jitter=0.1)
    mb.build('tree_birch')

    mb = MB(seed=36)
    mb.lathe(dead, [(0.6, 0), (0.4, 0.8), (0.3, 3.5), (0.15, 5.0)], seg=6)
    import random
    rng = random.Random(4)
    for k in range(6):
        a = 2 * math.pi * k / 6 + rng.uniform(-0.3, 0.3)
        z = 2.0 + k * 0.45
        p1 = (math.cos(a) * 1.3, math.sin(a) * 1.3, z + 0.8)
        p2 = (math.cos(a + 0.4) * 2.4, math.sin(a + 0.4) * 2.4, z + 1.2 + rng.uniform(-0.5, 0.8))
        mb.tube(dead, [(0, 0, z), p1, p2], radius=0.14, taper=0.15, seg=5)
    mb.build('tree_dead')

    mb = MB(seed=37)
    for k, (x, y, s) in enumerate([(0, 0, 1.4), (0.8, 0.3, 1.0), (-0.7, 0.2, 1.1)]):
        mb.add('ico', leaf[k % 3], loc=(x, y, s * 0.4), scale=(s * 1.3, s * 1.3, s), sub=1, jitter=0.08)
    mb.build('bush')

    for i, (sx, sy, sz) in enumerate([(2.4, 2.0, 1.4), (4.0, 3.2, 2.6), (1.4, 1.2, 0.9)]):
        mb = MB(seed=40 + i)
        mb.add('ico', rock if i != 1 else rock_dk, loc=(0, 0, sz * 0.3), scale=(sx, sy, sz), sub=1, jitter=0.12 * sx / 2)
        if i == 1:
            mb.add('ico', rock, loc=(1.2, 0.6, sz * 0.2), scale=(sx * 0.5, sy * 0.5, sz * 0.5), sub=1, jitter=0.15)
        mb.build(['rock_a', 'rock_b', 'rock_c'][i])

    mb = MB(seed=44)
    gm = mat('grass_blade', '#6d9a3a', rough=1.0)
    for k in range(7):
        a = 2 * math.pi * k / 7
        mb.add('cone', gm, loc=(math.cos(a) * 0.15, math.sin(a) * 0.15, 0.3), rot=(math.cos(a) * 18, math.sin(a) * 18, 0),
               scale=(0.1, 0.04, 0.6 + (k % 3) * 0.15), seg=3)
    mb.build('grass')

    mb = MB(seed=45)
    stem = mat('stem', '#4f7a2e')
    cols = [mat('flower_w', '#f2efe6'), mat('flower_y', '#f2cf4a'), mat('flower_p', '#b36ad0')]
    for k in range(6):
        a = 2 * math.pi * k / 6
        x, y = math.cos(a) * 0.35, math.sin(a) * 0.35
        mb.add('box', stem, loc=(x, y, 0.2), scale=(0.03, 0.03, 0.4))
        mb.add('ico', cols[k % 3], loc=(x, y, 0.42), scale=0.12, sub=1)
    mb.build('flowers')

    mb = MB(seed=46)
    mb.add('ico', mat('stone_ancient', '#8c8a80', rough=1.0), loc=(0, 0, 2.2), scale=(1.4, 0.9, 5.0), sub=1, jitter=0.12)
    mb.add('box', mat('moss', '#4c6a2e'), loc=(0, -0.3, 0.3), scale=(1.4, 0.4, 0.4), jitter=0.05)
    mb.build('stone_standing')

    mb = MB(seed=47)
    mb.add('cyl', bark, loc=(0, 0, 0.4), rot=(0, 90, 0), scale=(0.8, 0.8, 4.0), seg=7)
    mb.add('cyl', mat('wood_cut', '#b08a5a'), loc=(2.0, 0, 0.4), rot=(0, 90, 0), scale=(0.7, 0.7, 0.04), seg=7)
    mb.build('log')

    mb = MB(seed=48)
    reed = mat('reed', '#7d8f45')
    for k in range(9):
        a = k * 2.4
        mb.add('cone', reed, loc=(math.cos(a) * 0.5 * (k % 3) / 2, math.sin(a) * 0.5 * (k % 3) / 2, 0.8), scale=(0.08, 0.08, 1.6 + (k % 4) * 0.2), seg=3)
    mb.build('reeds')

    mb = MB(seed=49)
    mb.add('cyl', mat('mush_stem', '#efe6d2'), loc=(0, 0, 0.15), scale=(0.12, 0.12, 0.3), seg=6)
    mb.add('sphere', mat('mush_cap', '#b0352a'), loc=(0, 0, 0.32), scale=(0.4, 0.4, 0.22), seg=8, rings=4)
    mb.build('mushroom')


# ------------------------------------------------------------------ props kit


def props():
    c = P()
    mb = MB(seed=51)
    for x in (-1.5, 1.5):
        mb.add('box', c['wood_dk'], loc=(x, 0, 0.6), scale=(0.15, 0.15, 1.2))
    for z in (0.45, 0.95):
        mb.add('box', c['wood'], loc=(0, 0, z), scale=(3.1, 0.08, 0.12))
    mb.build('fence')

    mb = MB(seed=52)
    mb.lathe(c['wood'], [(0.35, 0), (0.42, 0.45), (0.35, 0.9)], seg=10)
    for z in (0.15, 0.75):
        mb.torus(c['iron'], R=0.385 if z < 0.5 else 0.39, r=0.025, loc=(0, 0, z), seg=12)
    mb.build('barrel')

    mb = MB(seed=53)
    mb.add('box', c['wood'], loc=(0, 0, 0.4), scale=(0.8, 0.8, 0.8))
    for z in (0.08, 0.72):
        mb.add('box', c['wood_dk'], loc=(0, 0, z), scale=(0.84, 0.84, 0.1))
    mb.build('crate')

    mb = MB(seed=54)
    mb.add('box', c['wood'], loc=(0, 0, 0.9), scale=(1.6, 2.6, 0.12))
    for sx in (-1, 1):
        mb.add('box', c['wood'], loc=(sx * 0.8, 0, 1.2), scale=(0.08, 2.6, 0.5))
        mb.torus(c['wood_dk'], R=0.55, r=0.07, loc=(sx * 0.9, 0.3, 0.6), rot=(0, 90, 0), seg=12)
    mb.add('box', c['wood'], loc=(0, -1.9, 0.8), scale=(0.1, 1.4, 0.1))
    mb.add('ico', mat('hay', '#d9b65c'), loc=(0, 0.2, 1.3), scale=(1.4, 2.0, 0.8), sub=1, jitter=0.05)
    mb.build('cart')

    mb = MB(seed=55)
    mb.add('cyl', c['iron'], loc=(0, 0, 1.6), scale=(0.12, 0.12, 3.2), seg=6)
    mb.add('box', c['iron'], loc=(0, -0.3, 3.1), scale=(0.08, 0.7, 0.08))
    mb.add('box', c['lamp'], loc=(0, -0.6, 2.8), scale=(0.3, 0.3, 0.4))
    mb.add('cone', c['iron'], loc=(0, -0.6, 3.0), scale=(0.45, 0.45, 0.25), seg=4, rot=(0, 0, 45))
    mb.build('lamppost')

    for i in range(3):
        mb = MB(seed=56 + i)
        g = c['stone'] if i != 1 else c['tomb_lt']
        if i == 0:
            mb.poly(g, [(-0.4, 0), (0.4, 0), (0.4, 0.9), (0.28, 1.12), (0, 1.2), (-0.28, 1.12), (-0.4, 0.9)], depth=0.18, rot=(4, 0, 6))
        elif i == 1:
            mb.add('box', g, loc=(0, 0, 0.8), scale=(0.35, 0.35, 1.6))
            mb.add('cone', g, loc=(0, 0, 1.6), scale=(0.45, 0.45, 0.4), seg=4, rot=(0, 0, 45))
            mb.add('sphere', c['bone'], loc=(0, -0.2, 1.15), scale=(0.24, 0.1, 0.26), seg=6, rings=4)
        else:
            mb.add('box', g, loc=(0, 0, 0.35), rot=(-14, 0, 8), scale=(0.7, 0.2, 0.8))
        mb.add('box', mat('soil', '#4a3a2c'), loc=(0, 1.0, 0.05), scale=(0.9, 1.8, 0.18), jitter=0.04)
        mb.build('grave_' + 'abc'[i])

    mb = MB(seed=60)
    for k in range(3):
        a = 2 * math.pi * k / 3
        mb.add('box', c['iron'], loc=(math.cos(a) * 0.35, math.sin(a) * 0.35, 0.6), rot=(math.sin(a) * 15, -math.cos(a) * 15, 0),
               scale=(0.08, 0.08, 1.3))
    mb.lathe(c['iron'], [(0.2, 1.1), (0.6, 1.25), (0.7, 1.5)], seg=8)
    mb.add('ico', c['fire'], loc=(0, 0, 1.6), scale=(0.9, 0.9, 0.6), sub=1, jitter=0.05)
    mb.add('cone', c['fire'], loc=(0, 0, 2.0), scale=(0.7, 0.7, 1.0), seg=5, jitter=0.04)
    mb.build('brazier')

    mb = MB(seed=61)
    mb.add('cyl', c['tomb_dk'], loc=(0, 0, 0.6), scale=(0.8, 0.8, 1.2), taper=0.7, seg=6)
    mb.lathe(c['tomb_lt'], [(0.3, 1.2), (0.8, 1.35), (0.9, 1.6)], seg=6)
    mb.add('ico', c['teal'], loc=(0, 0, 1.75), scale=(1.0, 1.0, 0.7), sub=1, jitter=0.05)
    mb.add('cone', c['teal'], loc=(0, 0, 2.2), scale=(0.8, 0.8, 1.2), seg=5, jitter=0.04)
    mb.build('brazier_soul')

    mb = MB(seed=62)
    mb.add('cyl', c['iron'], loc=(0, 0, 2.5), scale=(0.12, 0.12, 5.0), seg=6)
    mb.add('box', c['iron'], loc=(0, -0.0, 4.9), scale=(1.8, 0.1, 0.1))
    mb.poly(c['crimson'], [(-0.85, 0), (0.85, 0), (0.85, -2.8), (0, -3.3), (-0.85, -2.8)], depth=0.05, loc=(0, -0.1, 4.85))
    mb.poly(c['silver'], [(-0.9, 0), (0.9, 0), (0.9, -0.12), (-0.9, -0.12)], depth=0.06, loc=(0, -0.1, 4.85))
    mb.add('sphere', c['bone'], loc=(0, -0.14, 3.4), scale=(0.6, 0.06, 0.6), seg=8, rings=6)
    for sx in (-1, 1):
        mb.add('sphere', c['teal'], loc=(sx * 0.13, -0.18, 3.38), scale=(0.14, 0.05, 0.12), seg=6, rings=4)
        mb.tube(c['bone'], [(sx * 0.2, -0.15, 3.6), (sx * 0.45, -0.15, 3.95), (sx * 0.7, -0.15, 4.05)], radius=0.05, taper=0.3, seg=4)
    mb.build('banner')

    mb = MB(seed=63)
    mb.add('ico', mat('hay', '#d9b65c'), loc=(0, 0, 0.9), scale=(2.4, 2.4, 1.9), sub=1, jitter=0.08)
    mb.build('haystack')

    mb = MB(seed=64)
    mb.add('box', c['wood_dk'], loc=(0, 0, 1.2), scale=(0.15, 0.15, 2.4))
    for k, (z, a) in enumerate([(2.1, 15), (1.7, -20), (1.3, 160)]):
        mb.add('box', c['wood'], loc=(0, 0, z), rot=(0, 0, a), scale=(1.3, 0.06, 0.3))
    mb.build('signpost')

    mb = MB(seed=65)
    mb.add('box', c['wood'], loc=(0, 0, 0.45), scale=(1.8, 0.5, 0.1))
    for x in (-0.75, 0.75):
        mb.add('box', c['wood_dk'], loc=(x, 0, 0.22), scale=(0.1, 0.45, 0.45))
    mb.build('bench')

    mb = MB(seed=66)
    for k in range(8):
        a = 2 * math.pi * k / 8
        mb.add('ico', c['stone'], loc=(math.cos(a) * 0.8, math.sin(a) * 0.8, 0.1), scale=(0.4, 0.35, 0.3), sub=1, jitter=0.04)
    for k in range(3):
        mb.add('cyl', c['wood_dk'], loc=(0, 0, 0.2), rot=(80, 0, k * 60), scale=(0.15, 0.15, 1.3), seg=5)
    mb.add('cone', c['fire'], loc=(0, 0, 0.6), scale=(0.8, 0.8, 1.2), seg=5, jitter=0.05)
    mb.build('campfire')

    mb = MB(seed=67)
    crop = mat('crop', '#8aa83e')
    wheat = mat('wheat', '#d6b553')
    for r in range(5):
        mb.add('box', mat('soil', '#4a3a2c'), loc=(0, -4 + r * 2, 0.1), scale=(10, 0.8, 0.25))
        for k in range(10):
            mb.add('cone', wheat if r % 2 else crop, loc=(-4.5 + k, -4 + r * 2, 0.55), scale=(0.5, 0.5, 0.9), seg=4)
    mb.build('crops')

    mb = MB(seed=68)
    for k in range(9):
        a = k * 2.1
        rr = 0.35 * (k % 3)
        mb.add('sphere', c['bone'], loc=(math.cos(a) * rr, math.sin(a) * rr, 0.2 + (2 - k % 3) * 0.22), scale=(0.34, 0.38, 0.34), seg=6, rings=5)
    mb.build('skull_pile')

    mb = MB(seed=69)
    mb.add('box', c['wood_dk'], loc=(0, 0, 0.3), scale=(1.0, 0.7, 0.6))
    mb.add('cyl', c['wood_dk'], loc=(0, 0, 0.6), rot=(0, 90, 0), scale=(0.7, 0.7, 1.0), seg=8)
    for x in (-0.4, 0.4):
        mb.add('box', c['gold'], loc=(x, 0, 0.5), scale=(0.08, 0.74, 0.9))
    mb.add('box', c['gold'], loc=(0, -0.36, 0.55), scale=(0.18, 0.04, 0.2))
    mb.build('chest')

    mb = MB(seed=70)
    mb.add('box', c['stone'], loc=(0, 0, 0.4), scale=(6, 4, 0.8))
    mb.add('box', c['stone_lt'], loc=(0, 0, 0.85), scale=(6.2, 4.2, 0.1))
    for sx in (-1, 1):
        mb.add('box', c['stone'], loc=(sx * 3.2, 0, 0.6), scale=(0.4, 4.4, 1.2))
    mb.build('bridge')


# ------------------------------------------------------------------ throne hall interior


def hall():
    """Interior of Veilgrave. Entrance at y=+44, throne at y=-40 (Blender coords).
    Writes hall_layout.json (game coordinates: x, y=up, z=-blender_y)."""
    c = P()
    W, L, H = 32.0, 96.0, 20.0
    mb = MB(seed=81)
    floor_a = mat('floor_black', '#141218', rough=0.25, metal=0.2)
    floor_b = mat('floor_red', '#3a1418', rough=0.25, metal=0.2)
    tile = 4.0
    nx, ny = int(W / tile), int(L / tile)
    for i in range(nx):
        for j in range(ny):
            x = -W / 2 + tile / 2 + i * tile
            y = -L / 2 + tile / 2 + j * tile
            mb.add('box', floor_a if (i + j) % 2 == 0 else floor_b, loc=(x, y, -0.1), scale=(tile, tile, 0.2))
    floor = mb.build('hall_floor')

    mb = MB(seed=82)
    T, TD, TL = c['tomb'], c['tomb_dk'], c['tomb_lt']
    # walls and ceiling
    for sx in (-1, 1):
        mb.add('box', T, loc=(sx * (W / 2 + 0.5), 0, H / 2), scale=(1.0, L, H))
    mb.add('box', T, loc=(0, -L / 2 - 0.5, H / 2), scale=(W + 2, 1.0, H))
    mb.add('box', T, loc=(0, L / 2 + 0.5, H / 2), scale=(W + 2, 1.0, H))
    mb.add('box', TD, loc=(0, 0, H + 0.5), scale=(W + 2, L + 2, 1.0))
    # carpet
    mb.add('box', c['crimson'], loc=(0, 6, 0.02), scale=(5, L - 12, 0.04))
    for sx in (-1, 1):
        mb.add('box', c['silver'], loc=(sx * 2.6, 6, 0.03), scale=(0.2, L - 12, 0.05))
    # pillars + ribbed arches across the hall
    col = [(1.4, 0), (1.2, 0.6), (1.0, 1.2), (0.9, 14.5), (1.3, 15.4), (1.5, 16.0)]
    pillars = []
    for k in range(9):
        y = -36 + k * 9.5
        for sx in (-1, 1):
            x = sx * 10.0
            mb.lathe(TL, col, loc=(x, y, 0), seg=10)
            mb.add('box', TD, loc=(x, y, 0.4), scale=(3.4, 3.4, 0.8))
            mb.add('ico', c['bone'], loc=(x, y, 16.6), scale=(2.4, 2.4, 1.0), sub=1)
            pillars.append((x, -y))
            # wall pilaster + banner behind each pillar
            mb.add('box', TD, loc=(sx * (W / 2 - 0.3), y, H / 2), scale=(1.2, 2.2, H))
        pts = []
        for t in range(13):
            a = math.pi * t / 12
            pts.append((math.cos(a) * 10.0, y, 16.6 + math.sin(a) * 3.2))
        mb.tube(TL, pts, radius=0.45, seg=6, smooth=False)
    for k in range(8):
        y = -31.25 + k * 9.5
        for sx in (-1, 1):
            mb.poly(c['crimson'], [(-1.4, 0), (1.4, 0), (1.4, -8.5), (0, -9.6), (-1.4, -8.5)], depth=0.06,
                    loc=(sx * (W / 2 - 0.05), y, 16.5), rot=(0, 0, 90))
            mb.add('box', c['silver'], loc=(sx * (W / 2 - 0.1), y, 16.5), scale=(0.08, 3.0, 0.2))
            mb.add('sphere', c['bone'], loc=(sx * (W / 2 - 0.12), y, 12.0), scale=(0.08, 1.4, 1.4), seg=8, rings=6)
            mb.add('sphere', c['teal'], loc=(sx * (W / 2 - 0.16), y, 11.9), scale=(0.06, 0.5, 0.35), seg=6, rings=4)
    # braziers along the carpet
    braziers = []
    for k in range(5):
        y = -26 + k * 14
        for sx in (-1, 1):
            x = sx * 5.0
            mb.add('cyl', TD, loc=(x, y, 0.6), scale=(1.0, 1.0, 1.2), taper=0.7, seg=6)
            mb.lathe(TL, [(0.35, 1.2), (1.0, 1.35), (1.1, 1.65)], loc=(x, y, 0), seg=6)
            mb.add('ico', c['teal'], loc=(x, y, 1.8), scale=(1.2, 1.2, 0.8), sub=1, jitter=0.05)
            mb.add('cone', c['teal'], loc=(x, y, 2.3), scale=(0.9, 0.9, 1.4), seg=5, jitter=0.05)
            braziers.append((x, 2.4, -y))
    # dais + throne
    for i in range(4):
        mb.add('box', TL if i % 2 else T, loc=(0, -40 + i * 0.0, 0.25 + i * 0.5), scale=(18 - i * 3, 14 - i * 2.2, 0.5))
    tz = 2.0
    mb.add('box', TD, loc=(0, -41.5, tz + 0.6), scale=(3.2, 2.6, 1.2))
    mb.add('box', c['crimson'], loc=(0, -41.2, tz + 1.25), scale=(2.6, 2.0, 0.2))
    mb.poly(TD, [(-1.6, 0), (1.6, 0), (1.6, 4.5), (0.9, 5.6), (0, 6.2), (-0.9, 5.6), (-1.6, 4.5)], depth=0.6, loc=(0, -42.6, tz + 1.2))
    mb.poly(c['crimson'], [(-1.2, 0.2), (1.2, 0.2), (1.2, 4.0), (0, 5.0), (-1.2, 4.0)], depth=0.1, loc=(0, -42.25, tz + 1.2))
    for sx in (-1, 1):
        mb.add('box', TD, loc=(sx * 1.6, -41.2, tz + 1.8), scale=(0.4, 2.4, 0.3))
        mb.add('sphere', c['bone'], loc=(sx * 1.6, -40.0, tz + 1.9), scale=0.4, seg=8, rings=5)
        p0 = Vector((sx * 1.4, -42.6, tz + 6.6))
        mb.tube(c['bone'], [tuple(p0), tuple(p0 + Vector((sx * 0.8, 0, 1.0))), tuple(p0 + Vector((sx * 2.0, 0, 1.6))),
                            tuple(p0 + Vector((sx * 2.8, 0, 1.4)))], radius=0.18, taper=0.3, seg=5)
        mb.tube(c['bone'], [tuple(p0 + Vector((sx * 1.2, 0, 1.4))), tuple(p0 + Vector((sx * 1.3, 0, 2.4)))], radius=0.12, taper=0.3, seg=5)
    mb.add('ico', c['teal'], loc=(0, -42.3, tz + 6.9), scale=0.7, sub=1)
    # crest on the back wall and two knight statues
    mb.torus(c['silver'], R=6.0, r=0.3, loc=(0, -L / 2 + 0.1, 12.0), rot=(90, 0, 0), seg=28)
    mb.add('cyl', c['crimson'], loc=(0, -L / 2 + 0.05, 12.0), rot=(90, 0, 0), scale=(11.6, 11.6, 0.1), seg=28)
    mb.add('sphere', c['bone'], loc=(0, -L / 2 + 0.3, 12.3), scale=(3.4, 0.6, 3.6), seg=12, rings=8)
    for sx in (-1, 1):
        mb.add('sphere', TD, loc=(sx * 0.85, -L / 2 + 0.55, 12.2), scale=(1.1, 0.3, 1.0), seg=8, rings=5)
        mb.add('sphere', c['teal'], loc=(sx * 0.85, -L / 2 + 0.7, 12.2), scale=(0.45, 0.2, 0.45), seg=6, rings=4)
        p0 = Vector((sx * 1.4, -L / 2 + 0.4, 13.4))
        mb.tube(c['bone'], [tuple(p0), tuple(p0 + Vector((sx * 1.4, 0, 1.6))), tuple(p0 + Vector((sx * 3.6, 0, 2.6))),
                            tuple(p0 + Vector((sx * 5.2, 0, 2.2)))], radius=0.32, taper=0.3, seg=5)
        sxp = sx * 7.5
        mb.add('box', TD, loc=(sxp, -42, 1.5), scale=(3, 3, 3))
        mb.add('box', TL, loc=(sxp, -42, 4.4), scale=(1.3, 0.9, 2.8))
        mb.add('box', TL, loc=(sxp, -42, 6.8), scale=(2.0, 1.1, 2.2))
        mb.add('sphere', TL, loc=(sxp, -42, 8.4), scale=(1.0, 1.0, 1.1), seg=8, rings=6)
        mb.add('box', c['silver'], loc=(sxp, -43, 7.0), scale=(0.3, 0.2, 5.4))
        mb.add('box', c['silver'], loc=(sxp, -43, 5.6), scale=(1.4, 0.25, 0.25))
    # chandeliers
    for y in (-20, 0, 20):
        mb.torus(c['iron'], R=3.0, r=0.12, loc=(0, y, 14.0), seg=16)
        mb.add('cyl', c['iron'], loc=(0, y, 17.5), scale=(0.08, 0.08, 7), seg=4)
        for k in range(8):
            a = 2 * math.pi * k / 8
            mb.add('cyl', c['bone'], loc=(math.cos(a) * 3.0, y + math.sin(a) * 3.0, 14.35), scale=(0.18, 0.18, 0.6), seg=5)
            mb.add('cone', c['teal'], loc=(math.cos(a) * 3.0, y + math.sin(a) * 3.0, 14.75), scale=(0.2, 0.2, 0.4), seg=4)
    # entrance door (inside face)
    mb.add('box', mat('tomb_door', '#16131b', rough=0.6, metal=0.4), loc=(0, L / 2 - 0.1, 5), scale=(7, 0.3, 10))
    mb.add('box', c['teal'], loc=(0, L / 2 - 0.3, 5), scale=(0.1, 0.05, 10))
    mb.torus(c['teal'], R=1.1, r=0.07, loc=(0, L / 2 - 0.3, 7), rot=(90, 0, 0), seg=20)
    mb.build('hall_body')

    layout = {
        'size': [W, H, L],
        'pillars': [[x, z] for x, z in pillars],
        'pillar_radius': 1.5,
        'braziers': braziers,
        'throne': [0, tz + 1.4, 41.2],
        'dais': {'z_min': 33.0, 'height_steps': [0.5, 1.0, 1.5, 2.0], 'widths': [18, 15, 12, 9], 'depths': [14, 11.8, 9.6, 7.4],
                 'center_z': 40.0},
        'entrance': [0, 0, -L / 2 + 3.0],
        'exit_trigger': [0, 0, -L / 2 + 1.5],
        'statues': [[-7.5, 42], [7.5, 42]],
    }
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'web', 'assets', 'hall_layout.json')
    with open(out, 'w') as f:
        json.dump(layout, f, indent=1)
    return floor


ALL = {
    'buildings': buildings,
    'nature': nature,
    'props': props,
    'hall': hall,
}
