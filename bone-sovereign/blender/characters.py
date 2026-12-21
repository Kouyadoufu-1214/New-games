# Characters: every one is an original design, built from primitives, rigged with a
# generated armature and animated with keyframes written in code.
#
# Rotation conventions measured on these rigs (degrees, bone local axes):
#   down-pointing bones (thigh, shin, upper_arm, forearm): -X swings forward, +X back
#   shin +X bends the knee, forearm -X bends the elbow forward
#   up-pointing bones (spine, chest, neck, head): +X leans forward / nods down
#   upper_arm_L -Z raises the left arm sideways, upper_arm_R +Z the right one
#   foot +X points the toes down

import math

from mathutils import Vector

from lib import (MB, add_action, bind, humanoid_bones, make_rig, mat, mirror_pose)

# ------------------------------------------------------------------ helpers


def limb(mb, shape, m, a, b, w, d=None, bone=None, seg=8, taper=1.0, ext=0.0, smooth=False):
    """A box/cylinder spanning joint a -> joint b (extended by ext at both ends)."""
    a, b = Vector(a), Vector(b)
    v = b - a
    n = v.normalized()
    a2, b2 = a - n * ext, b + n * ext
    length = (b2 - a2).length
    q = Vector((0, 0, 1)).rotation_difference(n)
    e = q.to_euler('XYZ')
    rot = [math.degrees(x) for x in e]
    mb.add(shape, m, loc=(a2 + b2) / 2, rot=rot, scale=(w, d or w, length), bone=bone,
           seg=seg, taper=taper, smooth=smooth)


def mid(a, b, t=0.5):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def off(p, dx=0, dy=0, dz=0):
    return (p[0] + dx, p[1] + dy, p[2] + dz)


# ------------------------------------------------------------------ gaits


def biped_walk(leg=26, arm=20, knee=40, bob=0.03, lean=3, frames=24, elbow=-12, arm_side=0):
    A = {
        'thigh_L': (-leg, 0, 0), 'shin_L': (6, 0, 0), 'foot_L': (-12, 0, 0),
        'thigh_R': (leg * 0.75, 0, 0), 'shin_R': (18, 0, 0), 'foot_R': (18, 0, 0),
        'upper_arm_L': (arm, 0, -arm_side), 'forearm_L': (elbow * 0.6, 0, 0),
        'upper_arm_R': (-arm, 0, arm_side), 'forearm_R': (elbow * 1.6, 0, 0),
        'spine': (lean, 6, 0), 'chest': (0, 4, 0), 'head': (0, -8, 0),
    }
    P = {
        'thigh_L': (2, 0, 0), 'shin_L': (4, 0, 0),
        'thigh_R': (-10, 0, 0), 'shin_R': (knee, 0, 0), 'foot_R': (6, 0, 0),
        'upper_arm_L': (2, 0, -arm_side), 'forearm_L': (elbow, 0, 0),
        'upper_arm_R': (-2, 0, arm_side), 'forearm_R': (elbow, 0, 0),
        'spine': (lean, 0, 0), 'head': (0, 0, 0),
    }
    h = frames // 4
    keys = {1: A, 1 + h: P, 1 + 2 * h: mirror_pose(A), 1 + 3 * h: mirror_pose(P), 1 + frames: A}
    locs = {1: {'hips': (0, 0, -bob)}, 1 + h: {'hips': (0, 0, bob * 0.5)},
            1 + 2 * h: {'hips': (0, 0, -bob)}, 1 + 3 * h: {'hips': (0, 0, bob * 0.5)},
            1 + frames: {'hips': (0, 0, -bob)}}
    return keys, locs, frames


def biped_run(leg=45, arm=38, knee=85, bob=0.06, lean=12, frames=16, elbow=-75):
    A = {
        'thigh_L': (-leg, 0, 0), 'shin_L': (20, 0, 0), 'foot_L': (-8, 0, 0),
        'thigh_R': (leg * 0.6, 0, 0), 'shin_R': (knee * 0.7, 0, 0), 'foot_R': (25, 0, 0),
        'upper_arm_L': (arm, 0, -6), 'forearm_L': (elbow, 0, 0),
        'upper_arm_R': (-arm, 0, 6), 'forearm_R': (elbow, 0, 0),
        'spine': (lean, 10, 0), 'chest': (2, 6, 0), 'head': (-6, -12, 0),
    }
    P = {
        'thigh_L': (5, 0, 0), 'shin_L': (30, 0, 0),
        'thigh_R': (-30, 0, 0), 'shin_R': (knee, 0, 0), 'foot_R': (10, 0, 0),
        'upper_arm_L': (0, 0, -6), 'forearm_L': (elbow, 0, 0),
        'upper_arm_R': (0, 0, 6), 'forearm_R': (elbow, 0, 0),
        'spine': (lean, 0, 0), 'head': (-6, 0, 0),
    }
    h = frames // 4
    keys = {1: A, 1 + h: P, 1 + 2 * h: mirror_pose(A), 1 + 3 * h: mirror_pose(P), 1 + frames: A}
    locs = {1: {'hips': (0, 0, -bob)}, 1 + h: {'hips': (0, 0, bob)},
            1 + 2 * h: {'hips': (0, 0, -bob)}, 1 + 3 * h: {'hips': (0, 0, bob)},
            1 + frames: {'hips': (0, 0, -bob)}}
    return keys, locs, frames


def biped_idle(frames=48, breath=2.0, arm_side=4, extra=None):
    a = {'spine': (breath * 0.5, 0, 0), 'chest': (-breath * 0.5, 0, 0),
         'upper_arm_L': (2, 0, -arm_side), 'upper_arm_R': (2, 0, arm_side),
         'forearm_L': (-6, 0, 0), 'forearm_R': (-6, 0, 0), 'head': (2, 0, 0)}
    b = {'spine': (-breath * 0.3, 0, 0), 'chest': (breath * 0.8, 0, 0),
         'upper_arm_L': (-1, 0, -arm_side - 2), 'upper_arm_R': (-1, 0, arm_side + 2),
         'forearm_L': (-9, 0, 0), 'forearm_R': (-9, 0, 0), 'head': (-2, 3, 0)}
    if extra:
        a.update(extra)
        b.update(extra)
    keys = {1: a, 1 + frames // 2: b, 1 + frames: a}
    locs = {1: {'hips': (0, 0, 0)}, 1 + frames // 2: {'hips': (0, 0, 0.012)},
            1 + frames: {'hips': (0, 0, 0)}}
    return keys, locs, frames


def cower(frames=32):
    a = {'spine': (18, 0, 0), 'chest': (10, 0, 0), 'head': (15, 0, 0),
         'upper_arm_L': (-60, 0, 25), 'forearm_L': (-110, 0, 0),
         'upper_arm_R': (-60, 0, -25), 'forearm_R': (-110, 0, 0),
         'thigh_L': (-25, 0, 0), 'shin_L': (45, 0, 0), 'foot_L': (-20, 0, 0),
         'thigh_R': (-25, 0, 0), 'shin_R': (45, 0, 0), 'foot_R': (-20, 0, 0)}
    b = dict(a)
    b['spine'] = (20, 0, 0)
    b['head'] = (12, 6, 0)
    keys = {1: a, 1 + frames // 2: b, 1 + frames: a}
    locs = {1: {'hips': (0, 0, -0.12)}, 1 + frames // 2: {'hips': (0, 0, -0.13)},
            1 + frames: {'hips': (0, 0, -0.12)}}
    return keys, locs, frames


def wave(frames=32):
    a = {'upper_arm_R': (-20, 0, 150), 'forearm_R': (-25, 0, 0), 'head': (-4, -8, 0)}
    b = {'upper_arm_R': (-20, 0, 130), 'forearm_R': (-35, 0, 0), 'head': (-4, -8, 0)}
    keys = {1: {}, 7: a, 13: b, 19: a, 25: b, 1 + frames: {}}
    return keys, None, frames


# ------------------------------------------------------------------ 1. the Bone Sovereign


def sovereign():
    s = 1.05
    bones, j = humanoid_bones(s=s, leg_x=0.09, shoulder=0.2)
    rig = make_rig('sovereign', bones)
    mb = MB(seed=7)

    bone = mat('bone', '#e6dcc4', rough=0.6)
    bone_dk = mat('bone_shadow', '#2a1f1a', rough=1.0)
    robe = mat('robe_crimson', '#5a0f1c', rough=0.75)
    robe_dk = mat('robe_black', '#16090d', rough=0.9)
    silver = mat('silver', '#c9cdd6', rough=0.3, metal=1.0)
    glow = mat('soul_teal', '#5ff6ff', rough=0.4, emit='#3ff0ff', strength=6.0)
    staff_m = mat('staff_ebony', '#1b1614', rough=0.5)

    hz = j['hips'][2]
    # long robe skirt (rigid on the hips) and inner layer
    mb.lathe(robe, [(0.46, 0.05), (0.42, 0.25), (0.33, 0.6), (0.25, 0.9), (0.21, hz + 0.08)],
             seg=14, bone='hips')
    mb.lathe(robe_dk, [(0.47, 0.03), (0.47, 0.09)], seg=14, bone='hips')
    for a in range(14):  # silver hem studs
        ang = 2 * math.pi * a / 14
        mb.add('box', silver, loc=(math.cos(ang) * 0.47, math.sin(ang) * 0.47, 0.11),
               rot=(0, 0, math.degrees(ang)), scale=(0.03, 0.05, 0.05), bone='hips')
    # front panel with a rune
    mb.add('box', robe_dk, loc=(0, -0.3, 0.55), rot=(-10, 0, 0), scale=(0.24, 0.03, 0.95), bone='hips')
    mb.add('box', silver, loc=(0, -0.325, 0.55), rot=(-10, 0, 0), scale=(0.26, 0.02, 0.03), bone='hips')
    mb.add('box', glow, loc=(0, -0.335, 0.72), rot=(-10, 45, 0), scale=(0.07, 0.01, 0.07), bone='hips')
    # belt
    mb.torus(silver, R=0.22, r=0.03, loc=(0, 0, hz + 0.03), seg=16, bone='hips')
    mb.add('box', silver, loc=(0, -0.23, hz + 0.03), scale=(0.1, 0.03, 0.08), bone='hips')
    # torso
    mb.lathe(robe, [(0.21, hz + 0.05), (0.24, hz + 0.25), (0.27, j['chest'][2]),
                    (0.2, j['neck'][2] + 0.02), (0.08, j['neck'][2] + 0.06)],
             seg=12, bone='chest', scale=(1.0, 0.78, 1.0))
    # chest soul disc
    mb.add('cyl', silver, loc=(0, -0.205, j['chest'][2] + 0.02), rot=(90, 0, 0), scale=(0.15, 0.15, 0.03), seg=12, bone='chest')
    mb.add('cyl', glow, loc=(0, -0.222, j['chest'][2] + 0.02), rot=(90, 0, 0), scale=(0.09, 0.09, 0.02), seg=12, bone='chest')
    # capelet over the shoulders
    mb.lathe(robe_dk, [(0.31, j['chest'][2] - 0.02), (0.29, j['chest'][2] + 0.07),
                       (0.17, j['neck'][2] + 0.02), (0.1, j['neck'][2] + 0.06)],
             seg=12, bone='chest', scale=(1.0, 0.8, 1.0))
    mb.torus(silver, R=0.31, r=0.018, loc=(0, 0, j['chest'][2] - 0.02), scale=(1, 0.8, 1), seg=14, bone='chest')
    for sx in (1, -1):  # silver clasp chain
        mb.add('ico', silver, loc=(sx * 0.1, -0.2, j['chest'][2] + 0.04), scale=0.05, sub=1, bone='chest')
    mb.add('box', silver, loc=(0, -0.21, j['chest'][2] + 0.04), scale=(0.2, 0.015, 0.015), bone='chest')
    # long back cape
    mb.add('box', robe, loc=(0, 0.26, 0.85), rot=(8, 0, 0), scale=(0.6, 0.03, 1.55), bone='chest')
    mb.add('box', robe_dk, loc=(0, 0.28, 0.85), rot=(8, 0, 0), scale=(0.62, 0.02, 1.5), bone='chest')
    # bone pauldrons (three ridged plates each)
    for side, sx in (('L', 1), ('R', -1)):
        sh = j['shoulder_' + side]
        for k in range(3):
            mb.add('sphere', bone, loc=off(sh, sx * (0.04 + k * 0.035), 0, 0.07 - k * 0.05),
                   rot=(0, sx * (25 + k * 15), 0), scale=(0.26 - k * 0.03, 0.24, 0.1),
                   seg=10, rings=5, bone='upper_arm_' + side, smooth=True)
        mb.add('cone', bone, loc=off(sh, sx * 0.1, 0, 0.16), rot=(0, sx * 25, 0), scale=(0.05, 0.05, 0.16),
               seg=6, bone='upper_arm_' + side)
        # bell sleeves
        limb(mb, 'cyl', robe, j['shoulder_' + side], j['elbow_' + side], 0.15, bone='upper_arm_' + side, taper=1.25, ext=0.02)
        limb(mb, 'cyl', robe, j['elbow_' + side], j['wrist_' + side], 0.17, bone='forearm_' + side, taper=1.7, ext=0.02)
        limb(mb, 'cyl', silver, mid(j['elbow_' + side], j['wrist_' + side], 0.92), j['wrist_' + side], 0.29,
             bone='forearm_' + side, ext=0.0)
        # skeletal hand: palm + four fingers + thumb
        w = j['wrist_' + side]
        mb.add('box', bone, loc=off(w, 0, 0, -0.04), scale=(0.035, 0.07, 0.07), bone='hand_' + side)
        for f in range(4):
            fy = -0.03 + f * 0.02
            mb.add('box', bone, loc=off(w, sx * 0.004, fy, -0.11), rot=(0, sx * 4, 0), scale=(0.014, 0.012, 0.08), bone='hand_' + side)
        mb.add('box', bone, loc=off(w, sx * 0.0, -0.05, -0.06), rot=(30, 0, 0), scale=(0.014, 0.012, 0.06), bone='hand_' + side)
        # legs are hidden by the robe; bony shins + silver sabatons
        limb(mb, 'cyl', bone, j['knee_' + side], j['ankle_' + side], 0.05, bone='shin_' + side)
        mb.add('box', silver, loc=off(j['ankle_' + side], 0, -0.06, -0.03), rot=(-8, 0, 0), scale=(0.1, 0.22, 0.08), bone='foot_' + side)
        mb.add('cone', silver, loc=off(j['ankle_' + side], 0, -0.2, -0.04), rot=(90, 0, 0), scale=(0.09, 0.07, 0.1), seg=6, bone='foot_' + side)

    # skull (K scales the whole head)
    K = 1.2
    hb = j['head']
    hc = off(hb, 0, -0.01, 0.14 * K)

    def H(dx, dy, dz):
        return off(hc, dx * K, dy * K, dz * K)

    def S(*v):
        return tuple(x * K for x in v)
    mb.add('sphere', bone, loc=hc, scale=S(0.22, 0.25, 0.24), seg=14, rings=9, bone='head', smooth=True)
    mb.add('sphere', bone, loc=H(0, -0.07, -0.07), scale=S(0.18, 0.16, 0.14), seg=10, rings=6, bone='head', smooth=True)
    for sx in (1, -1):
        mb.add('sphere', bone_dk, loc=H(sx * 0.052, -0.105, 0.0), scale=S(0.075, 0.05, 0.065), seg=8, rings=5, bone='head')
        mb.add('sphere', glow, loc=H(sx * 0.05, -0.115, 0.0), scale=S(0.028, 0.02, 0.028), seg=6, rings=4, bone='head')
        mb.add('box', bone, loc=H(sx * 0.09, -0.08, -0.05), rot=(0, 0, sx * 20), scale=S(0.05, 0.08, 0.03), bone='head')
    mb.add('cone', bone_dk, loc=H(0, -0.135, -0.055), rot=(-90, 0, 0), scale=S(0.035, 0.04, 0.03), seg=3, bone='head')
    # jaw with teeth
    mb.add('box', bone, loc=H(0, -0.06, -0.15), scale=S(0.13, 0.13, 0.05), bone='head')
    for t in range(6):
        mb.add('box', bone, loc=H(-0.045 + t * 0.018, -0.123, -0.115), scale=S(0.012, 0.012, 0.025), bone='head')
    # silver circlet + gem, then the antler crown of bone
    mb.torus(silver, R=0.115 * K, r=0.014 * K, loc=H(0, 0.0, 0.07), scale=(1.0, 1.12, 1.0), rot=(-8, 0, 0), seg=16, bone='head')
    mb.add('ico', glow, loc=H(0, -0.135, 0.07), scale=S(0.035, 0.025, 0.05), sub=1, bone='head')
    for sx in (1, -1):
        base = Vector(H(sx * 0.09, 0.02, 0.08))
        pts = [base + Vector(p) * K for p in [(0, 0, 0), (sx * 0.06, 0.02, 0.08), (sx * 0.1, 0.06, 0.2),
                                             (sx * 0.12, 0.14, 0.3), (sx * 0.1, 0.24, 0.36)]]
        mb.tube(bone, [tuple(p) for p in pts], radius=0.024, taper=0.35, seg=6, bone='head')
        for a, b in [(1, (sx * 0.06, -0.06, 0.12)), (2, (sx * 0.1, -0.02, 0.14)), (3, (sx * 0.05, 0.02, 0.16))]:
            p0 = pts[a]
            b = Vector(b) * K
            mb.tube(bone, [tuple(p0), tuple(p0 + b * 0.55 + Vector((0, 0, 0.02))), tuple(p0 + b)],
                    radius=0.014, taper=0.3, seg=5, bone='head')

    # the staff (held in the right hand)
    w = j['wrist_R']
    sx_, sy_ = w[0] - 0.01, w[1] - 0.06
    staff_mark = mb.mark()
    mb.add('cyl', staff_m, loc=(sx_, sy_, 1.15), scale=(0.045, 0.045, 2.2), seg=8, bone='hand_R')
    for z in (0.6, 1.6, 2.1):
        mb.add('cyl', silver, loc=(sx_, sy_, z), scale=(0.065, 0.065, 0.05), seg=8, bone='hand_R')
    top = Vector((sx_, sy_, 2.3))
    mb.add('ico', glow, loc=top + Vector((0, 0, 0.12)), scale=0.15, sub=2, bone='hand_R', smooth=True)
    for k in range(5):
        a = 2 * math.pi * k / 5
        c, sn = math.cos(a), math.sin(a)
        pts = [top + Vector(p) for p in [(c * 0.03, sn * 0.03, -0.05), (c * 0.13, sn * 0.13, 0.05),
                                         (c * 0.12, sn * 0.12, 0.2), (c * 0.03, sn * 0.03, 0.32)]]
        mb.tube(bone, [tuple(p) for p in pts], radius=0.016, taper=0.5, seg=5, bone='hand_R')
    mb.add('cone', silver, loc=top + Vector((0, 0, 0.36)), scale=(0.05, 0.05, 0.12), seg=6, bone='hand_R')
    mb.add('cone', silver, loc=(sx_, sy_, 0.0), rot=(180, 0, 0), scale=(0.05, 0.05, 0.1), seg=6, bone='hand_R')
    mb.rotate_from(staff_mark, off(w, 0, 0, -0.08), (54, 0, 0))

    body = mb.build('sovereign_body')
    bind(body, rig)

    staff_arm = {'upper_arm_R': (-14, 0, 6), 'forearm_R': (-40, 0, 0)}
    k, l, n = biped_idle(extra=staff_arm)
    add_action(rig, 'Idle', k, n, l)
    k, l, n = biped_walk(leg=20, arm=16, knee=30, lean=2)
    for f in k:
        k[f].update({'upper_arm_R': (-14 + (k[f].get('upper_arm_R', (0,))[0]) * 0.3, 0, 6), 'forearm_R': (-40, 0, 0)})
    add_action(rig, 'Walk', k, n, l)
    k, l, n = biped_run(leg=34, arm=26, knee=60, lean=10, elbow=-55)
    for f in k:
        k[f].update({'upper_arm_R': (-22, 0, 8), 'forearm_R': (-50, 0, 0)})
    add_action(rig, 'Run', k, n, l)
    rest = dict(staff_arm)
    raise_ = {'upper_arm_L': (-75, 0, -30), 'forearm_L': (-60, 0, 0), 'hand_L': (-30, 0, 0),
              'spine': (-6, -12, 0), 'chest': (-4, -10, 0), 'head': (-4, 10, 0), **staff_arm}
    thrust = {'upper_arm_L': (-95, 0, 8), 'forearm_L': (-5, 0, 0), 'hand_L': (-60, 0, 0),
              'spine': (10, 14, 0), 'chest': (4, 10, 0), 'head': (6, -8, 0),
              'thigh_L': (-14, 0, 0), 'shin_L': (6, 0, 0), 'thigh_R': (10, 0, 0), **staff_arm}
    add_action(rig, 'Cast', {1: rest, 7: raise_, 11: thrust, 16: thrust, 25: rest}, 24)
    # area spell: staff raised high with both arms
    up = {'upper_arm_R': (-160, 0, -10), 'forearm_R': (-10, 0, 0), 'upper_arm_L': (-150, 0, 20), 'forearm_L': (-20, 0, 0),
          'spine': (-10, 0, 0), 'head': (-20, 0, 0)}
    slam = {'upper_arm_R': (-70, 0, 0), 'forearm_R': (-30, 0, 0), 'upper_arm_L': (-60, 0, -10), 'forearm_L': (-30, 0, 0),
            'spine': (18, 0, 0), 'head': (8, 0, 0), 'thigh_L': (-30, 0, 0), 'shin_L': (40, 0, 0), 'thigh_R': (10, 0, 0), 'shin_R': (30, 0, 0)}
    add_action(rig, 'Spell', {1: rest, 9: up, 15: up, 19: slam, 26: slam, 33: rest}, 32,
               {1: {}, 9: {'hips': (0, 0, 0.05)}, 15: {'hips': (0, 0, 0.08)}, 19: {'hips': (0, 0, -0.12)}, 26: {'hips': (0, 0, -0.12)}, 33: {}})
    fly = {'thigh_L': (12, 0, 0), 'shin_L': (25, 0, 0), 'foot_L': (40, 0, 0), 'thigh_R': (18, 0, 0), 'shin_R': (30, 0, 0),
           'foot_R': (40, 0, 0), 'upper_arm_L': (10, 0, -30), 'forearm_L': (-20, 0, 0), 'spine': (8, 0, 0), **staff_arm}
    fly2 = dict(fly)
    fly2['upper_arm_L'] = (14, 0, -34)
    fly2['spine'] = (10, 0, 0)
    add_action(rig, 'Fly', {1: fly, 25: fly2, 49: fly}, 48)
    return rig


# ------------------------------------------------------------------ 2. Bone Knight (companion)


def bone_knight():
    s = 1.22
    bones, j = humanoid_bones(s=s, leg_x=0.13, shoulder=0.26)
    rig = make_rig('boneknight', bones)
    mb = MB(seed=11)
    iron = mat('knight_iron', '#2b2f36', rough=0.45, metal=0.85)
    iron_dk = mat('knight_iron_dark', '#15171b', rough=0.6, metal=0.6)
    bone = mat('bone', '#e6dcc4', rough=0.6)
    cape = mat('knight_cape', '#1e3b3d', rough=0.95)
    glow = mat('soul_teal', '#5ff6ff', rough=0.4, emit='#3ff0ff', strength=6.0)
    steel = mat('blade_steel', '#9aa3ad', rough=0.25, metal=1.0)
    leather = mat('leather_dark', '#2a1d16', rough=0.9)

    hz = j['hips'][2]
    ch = j['chest']
    # torso: dark plate with a bone ribcage relief
    mb.lathe(iron, [(0.24, hz - 0.05), (0.27, hz + 0.15), (0.34, ch[2] - 0.05), (0.33, ch[2] + 0.12),
                    (0.16, j['neck'][2] + 0.04)], seg=10, scale=(1.0, 0.72, 1.0), bone='chest')
    for r in range(4):
        z = ch[2] - 0.18 + r * 0.09
        for sx in (1, -1):
            mb.add('box', bone, loc=(sx * 0.12, -0.24, z), rot=(0, sx * -12, sx * 18), scale=(0.18, 0.04, 0.035), bone='chest')
    mb.add('box', bone, loc=(0, -0.25, ch[2] - 0.05), scale=(0.05, 0.04, 0.36), bone='chest')
    mb.add('box', glow, loc=(0, -0.235, ch[2] + 0.06), rot=(0, 45, 0), scale=(0.05, 0.02, 0.05), bone='chest')
    # waist + tassets
    mb.lathe(iron_dk, [(0.27, hz - 0.12), (0.26, hz + 0.08)], seg=10, scale=(1, 0.8, 1), bone='hips')
    mb.add('box', leather, loc=(0, -0.2, hz - 0.1), scale=(0.5, 0.06, 0.06), bone='hips')
    for sx in (1, -1):
        mb.add('box', iron, loc=(sx * 0.17, -0.06, hz - 0.22), rot=(0, sx * 10, 0), scale=(0.2, 0.32, 0.26), bone='thigh_' + ('L' if sx > 0 else 'R'))
    mb.add('box', iron, loc=(0, -0.2, hz - 0.22), rot=(-6, 0, 0), scale=(0.18, 0.04, 0.3), bone='hips')
    # cape
    mb.add('box', cape, loc=(0, 0.25, 1.15), rot=(6, 0, 0), scale=(0.7, 0.03, 1.6), bone='chest')
    for t in range(5):
        mb.add('wedge', cape, loc=(-0.28 + t * 0.14, 0.33, 0.36), rot=(180, 0, 0), scale=(0.14, 0.03, 0.15), bone='chest')
    # helm with a crest of bone spines and a glowing visor slit
    mb.lathe(iron_dk, [(0.2, j['neck'][2] - 0.04), (0.17, j['neck'][2] + 0.1), (0.13, j['head'][2] + 0.04)], seg=10, bone='neck')
    hc = off(j['head'], 0, -0.01, 0.12)
    mb.add('sphere', iron, loc=hc, scale=(0.32, 0.35, 0.36), seg=10, rings=7, bone='head')
    mb.add('box', iron_dk, loc=off(hc, 0, -0.11, -0.09), scale=(0.27, 0.16, 0.18), bone='head')
    mb.add('box', glow, loc=off(hc, 0, -0.148, 0.0), scale=(0.18, 0.02, 0.025), bone='head')
    mb.add('box', glow, loc=off(hc, 0, -0.15, -0.05), scale=(0.02, 0.02, 0.07), bone='head')
    for k in range(5):
        mb.add('cone', bone, loc=off(hc, 0, -0.12 + k * 0.07, 0.17 - abs(k - 1.5) * 0.02), rot=(-15 + k * 12, 0, 0),
               scale=(0.04, 0.09, 0.22 - k * 0.025), seg=4, bone='head')
    for side, sx in (('L', 1), ('R', -1)):
        sh = j['shoulder_' + side]
        mb.add('sphere', iron, loc=off(sh, sx * 0.06, 0, 0.05), scale=(0.34, 0.34, 0.24), seg=10, rings=6, bone='upper_arm_' + side)
        mb.add('sphere', bone, loc=off(sh, sx * 0.1, 0, 0.1), scale=(0.26, 0.26, 0.14), seg=8, rings=5, bone='upper_arm_' + side)
        for k in range(3):
            mb.add('cone', bone, loc=off(sh, sx * (0.05 + k * 0.07), -0.04 + k * 0.04, 0.2), rot=(0, sx * 20, 0), scale=(0.045, 0.045, 0.2), seg=5, bone='upper_arm_' + side)
        limb(mb, 'cyl', iron_dk, j['shoulder_' + side], j['elbow_' + side], 0.14, bone='upper_arm_' + side, ext=0.03)
        limb(mb, 'cyl', iron, j['elbow_' + side], j['wrist_' + side], 0.16, bone='forearm_' + side, taper=1.2, ext=0.03)
        mb.add('box', iron_dk, loc=off(j['wrist_' + side], 0, 0, -0.06), scale=(0.1, 0.12, 0.13), bone='hand_' + side)
        limb(mb, 'cyl', iron_dk, j['hip_' + side], j['knee_' + side], 0.17, bone='thigh_' + side, ext=0.02)
        mb.add('sphere', iron, loc=off(j['knee_' + side], 0, -0.06, 0), scale=(0.15, 0.12, 0.15), seg=8, rings=5, bone='shin_' + side)
        limb(mb, 'cyl', iron, j['knee_' + side], j['ankle_' + side], 0.17, bone='shin_' + side, taper=0.8)
        mb.add('box', iron, loc=off(j['ankle_' + side], 0, -0.08, -0.04), scale=(0.15, 0.3, 0.1), bone='foot_' + side)
    # greatsword (right hand): blade points forward in the rest pose, so the guard
    # stance (hand pitched about -70 deg) holds it upright in front of the knight.
    w = j['wrist_R']
    gp = Vector(off(w, 0.0, 0.0, -0.07))
    mb.add('cyl', leather, loc=gp, rot=(90, 0, 0), scale=(0.055, 0.055, 0.3), seg=6, bone='hand_R')
    mb.add('ico', bone, loc=gp + Vector((0, 0.18, 0)), scale=0.09, sub=1, bone='hand_R')
    mb.add('box', bone, loc=gp + Vector((0, -0.17, 0)), scale=(0.42, 0.07, 0.07), bone='hand_R')
    for sx in (1, -1):
        mb.add('cone', bone, loc=gp + Vector((sx * 0.24, -0.2, 0)), rot=(0, sx * 90, 0), scale=(0.07, 0.07, 0.12), seg=5, bone='hand_R')
    mb.poly(steel, [(-0.1, 0), (0.1, 0), (0.09, 1.3), (0, 1.5), (-0.09, 1.3)], depth=0.035,
            loc=tuple(gp + Vector((0, -0.2, 0))), rot=(90, 0, 0), bone='hand_R')
    mb.add('box', glow, loc=gp + Vector((0, -0.75, 0)), scale=(0.025, 0.95, 0.04), bone='hand_R')
    e = j['elbow_L']
    wl = j['wrist_L']
    sc = Vector(mid(e, wl, 0.55)) + Vector((0.12, -0.02, 0))
    mb.poly(iron, [(-0.3, 0.55), (0.3, 0.55), (0.3, -0.25), (0, -0.62), (-0.3, -0.25)], depth=0.06,
            loc=tuple(sc), rot=(0, 0, 90), bone='forearm_L')
    mb.poly(bone, [(-0.33, 0.58), (0.33, 0.58), (0.33, 0.5), (-0.33, 0.5)], depth=0.075, loc=tuple(sc), rot=(0, 0, 90), bone='forearm_L')
    mb.poly(glow, [(0, 0.3), (0.12, 0.05), (0, -0.25), (-0.12, 0.05)], depth=0.07, loc=tuple(sc + Vector((0.004, 0, 0))), rot=(0, 0, 90), bone='forearm_L')

    body = mb.build('boneknight_body')
    bind(body, rig)

    guard = {'upper_arm_R': (-20, 0, 8), 'forearm_R': (-50, 0, 0), 'upper_arm_L': (-25, 0, -10), 'forearm_L': (-70, 0, 0)}
    k, l, n = biped_idle(breath=1.5, extra=guard)
    add_action(rig, 'Idle', k, n, l)
    k, l, n = biped_walk(leg=24, arm=10, knee=35, lean=4, bob=0.04)
    for f in k:
        k[f].update(guard)
    add_action(rig, 'Walk', k, n, l)
    k, l, n = biped_run(leg=38, arm=12, knee=70, lean=14, bob=0.07)
    for f in k:
        k[f].update(guard)
    add_action(rig, 'Run', k, n, l)
    up = {**guard, 'upper_arm_R': (-170, 0, -10), 'forearm_R': (-30, 0, 0), 'spine': (-8, -18, 0), 'chest': (-4, -10, 0)}
    down = {**guard, 'upper_arm_R': (-55, 0, 0), 'forearm_R': (-5, 0, 0), 'hand_R': (60, 0, 0), 'spine': (18, 16, 0), 'chest': (6, 8, 0),
            'thigh_L': (-30, 0, 0), 'shin_L': (30, 0, 0), 'thigh_R': (15, 0, 0), 'shin_R': (20, 0, 0)}
    add_action(rig, 'Attack', {1: guard, 9: up, 13: down, 19: down, 29: guard}, 28,
               {1: {}, 9: {'hips': (0, 0, 0.03)}, 13: {'hips': (0, 0, -0.1)}, 19: {'hips': (0, 0, -0.1)}, 29: {}})
    return rig


# ------------------------------------------------------------------ 3. townsfolk


SKIN = '#e2b48e'


def _head(mb, j, skin, hair, hair_style='short', beard=None, scale=1.0):
    hc = off(j['head'], 0, 0, 0.12 * scale)
    mb.add('sphere', skin, loc=hc, scale=(0.2 * scale, 0.22 * scale, 0.24 * scale), seg=10, rings=7, bone='head', smooth=True)
    mb.add('cone', skin, loc=off(hc, 0, -0.11 * scale, -0.01), rot=(-90, 0, 0), scale=(0.04, 0.04, 0.05), seg=4, bone='head')
    eye = mat('eye_dark', '#1c1410', rough=0.5)
    for sx in (1, -1):
        mb.add('sphere', eye, loc=off(hc, sx * 0.05 * scale, -0.1 * scale, 0.02), scale=0.03, seg=6, rings=4, bone='head')
    if hair_style == 'short':
        mb.add('sphere', hair, loc=off(hc, 0, 0.02, 0.04), scale=(0.215 * scale, 0.23 * scale, 0.2 * scale), seg=10, rings=6, bone='head')
    elif hair_style == 'long':
        mb.add('sphere', hair, loc=off(hc, 0, 0.02, 0.04), scale=(0.22 * scale, 0.235 * scale, 0.21 * scale), seg=10, rings=6, bone='head')
        mb.add('box', hair, loc=off(hc, 0, 0.08, -0.14), scale=(0.2, 0.08, 0.3), bone='head')
    elif hair_style == 'bald':
        mb.torus(hair, R=0.095, r=0.03, loc=off(hc, 0, 0.02, -0.02), scale=(1, 1.1, 1), seg=12, bone='head')
    if beard:
        mb.add('cone', beard, loc=off(hc, 0, -0.08, -0.15), rot=(180, 0, 0), scale=(0.17, 0.12, 0.2), seg=6, bone='head')
    return hc


def _gait_set(rig, cower_too=True, wave_too=True, extra_idle=None):
    k, l, n = biped_idle(extra=extra_idle)
    add_action(rig, 'Idle', k, n, l)
    k, l, n = biped_walk()
    add_action(rig, 'Walk', k, n, l)
    k, l, n = biped_run()
    add_action(rig, 'Run', k, n, l)
    if cower_too:
        k, l, n = cower()
        add_action(rig, 'Cower', k, n, l)
    if wave_too:
        k, l, n = wave()
        add_action(rig, 'Wave', k, n, l)


def villager_m():
    bones, j = humanoid_bones(s=0.97)
    rig = make_rig('villager_m', bones)
    mb = MB(seed=3)
    skin = mat('skin', SKIN, rough=0.8)
    tunic = mat('cloth_main', '#5d7a3c', rough=0.95)
    pants = mat('cloth_pants', '#5a4632', rough=0.95)
    boots = mat('leather_boots', '#3a2a1e', rough=0.9)
    belt = mat('leather_belt', '#2d2017', rough=0.8)
    hair = mat('hair_brown', '#4a2e1c', rough=0.9)
    hz = j['hips'][2]
    mb.lathe(tunic, [(0.2, hz - 0.18), (0.19, hz + 0.1), (0.22, j['chest'][2]), (0.17, j['neck'][2]), (0.07, j['neck'][2] + 0.03)],
             seg=10, scale=(1, 0.75, 1), bone='chest')
    mb.lathe(tunic, [(0.24, hz - 0.22), (0.2, hz + 0.05)], seg=10, scale=(1, 0.8, 1), bone='hips')
    mb.torus(belt, R=0.2, r=0.025, loc=(0, 0, hz + 0.02), scale=(1, 0.78, 1), seg=12, bone='hips')
    mb.add('box', mat('brass', '#b08a3a', rough=0.4, metal=0.8), loc=(0, -0.16, hz + 0.02), scale=(0.06, 0.02, 0.05), bone='hips')
    for side in ('L', 'R'):
        limb(mb, 'cyl', tunic, j['shoulder_' + side], j['elbow_' + side], 0.11, bone='upper_arm_' + side, ext=0.03)
        limb(mb, 'cyl', skin, j['elbow_' + side], j['wrist_' + side], 0.085, bone='forearm_' + side)
        mb.add('sphere', skin, loc=off(j['wrist_' + side], 0, 0, -0.06), scale=(0.07, 0.09, 0.11), seg=6, rings=4, bone='hand_' + side)
        limb(mb, 'cyl', pants, j['hip_' + side], j['knee_' + side], 0.14, bone='thigh_' + side, ext=0.02)
        limb(mb, 'cyl', pants, j['knee_' + side], j['ankle_' + side], 0.11, bone='shin_' + side, ext=0.02)
        mb.add('box', boots, loc=off(j['ankle_' + side], 0, -0.05, -0.02), scale=(0.11, 0.24, 0.12), bone='foot_' + side)
        limb(mb, 'cyl', boots, off(j['ankle_' + side], 0, 0, 0.0), off(j['ankle_' + side], 0, 0, 0.18), 0.12, bone='shin_' + side)
    _head(mb, j, skin, hair, 'short')
    body = mb.build('villager_m_body')
    bind(body, rig)
    _gait_set(rig)
    return rig


def villager_f():
    bones, j = humanoid_bones(s=0.92, shoulder=0.19, leg_x=0.085)
    rig = make_rig('villager_f', bones)
    mb = MB(seed=4)
    skin = mat('skin', SKIN, rough=0.8)
    dress = mat('cloth_main', '#8c3b2e', rough=0.95)
    apron = mat('cloth_apron', '#e6dcc6', rough=0.95)
    scarf = mat('cloth_alt', '#c9a24a', rough=0.95)
    boots = mat('leather_boots', '#3a2a1e', rough=0.9)
    hair = mat('hair_auburn', '#7a3b1e', rough=0.9)
    hz = j['hips'][2]
    mb.lathe(dress, [(0.34, 0.12), (0.3, 0.4), (0.2, hz), (0.17, hz + 0.1)], seg=12, bone='hips')
    mb.add('box', apron, loc=(0, -0.22, 0.52), rot=(-12, 0, 0), scale=(0.3, 0.02, 0.62), bone='hips')
    mb.lathe(dress, [(0.17, hz + 0.05), (0.2, j['chest'][2]), (0.15, j['neck'][2]), (0.06, j['neck'][2] + 0.03)],
             seg=10, scale=(1, 0.75, 1), bone='chest')
    mb.torus(apron, R=0.17, r=0.02, loc=(0, 0, hz + 0.08), scale=(1, 0.78, 1), seg=12, bone='hips')
    for side in ('L', 'R'):
        limb(mb, 'cyl', dress, j['shoulder_' + side], j['elbow_' + side], 0.1, bone='upper_arm_' + side, ext=0.03)
        limb(mb, 'cyl', skin, j['elbow_' + side], j['wrist_' + side], 0.075, bone='forearm_' + side)
        mb.add('sphere', skin, loc=off(j['wrist_' + side], 0, 0, -0.05), scale=(0.06, 0.08, 0.1), seg=6, rings=4, bone='hand_' + side)
        limb(mb, 'cyl', skin, j['knee_' + side], j['ankle_' + side], 0.08, bone='shin_' + side)
        mb.add('box', boots, loc=off(j['ankle_' + side], 0, -0.04, -0.02), scale=(0.1, 0.2, 0.1), bone='foot_' + side)
    hc = _head(mb, j, skin, hair, 'long', scale=0.95)
    mb.add('sphere', scarf, loc=off(hc, 0, 0.03, 0.06), scale=(0.23, 0.25, 0.2), seg=10, rings=6, bone='head')
    mb.add('wedge', scarf, loc=off(hc, 0, 0.12, -0.05), rot=(90, 0, 0), scale=(0.18, 0.15, 0.12), bone='head')
    body = mb.build('villager_f_body')
    bind(body, rig)
    _gait_set(rig)
    return rig


def elder():
    bones, j = humanoid_bones(s=0.93)
    rig = make_rig('elder', bones)
    mb = MB(seed=5)
    skin = mat('skin', SKIN, rough=0.8)
    robe = mat('cloth_main', '#6b4f33', rough=0.95)
    sash = mat('cloth_alt', '#2f4a6b', rough=0.95)
    white = mat('hair_white', '#e8e4dc', rough=0.9)
    wood = mat('wood', '#6e4a2c', rough=0.9)
    boots = mat('leather_boots', '#3a2a1e', rough=0.9)
    hz = j['hips'][2]
    mb.lathe(robe, [(0.32, 0.1), (0.27, 0.5), (0.21, hz), (0.2, hz + 0.1)], seg=12, bone='hips')
    mb.lathe(robe, [(0.2, hz + 0.05), (0.23, j['chest'][2]), (0.17, j['neck'][2]), (0.07, j['neck'][2] + 0.03)],
             seg=10, scale=(1, 0.78, 1), bone='chest')
    mb.add('box', sash, loc=(0, -0.2, 0.7), rot=(-8, 0, 0), scale=(0.1, 0.02, 0.7), bone='hips')
    mb.torus(sash, R=0.21, r=0.03, loc=(0, 0, hz + 0.02), scale=(1, 0.8, 1), seg=12, bone='hips')
    for side in ('L', 'R'):
        limb(mb, 'cyl', robe, j['shoulder_' + side], j['elbow_' + side], 0.12, bone='upper_arm_' + side, ext=0.03)
        limb(mb, 'cyl', robe, j['elbow_' + side], j['wrist_' + side], 0.12, bone='forearm_' + side, taper=1.3)
        mb.add('sphere', skin, loc=off(j['wrist_' + side], 0, 0, -0.05), scale=(0.07, 0.09, 0.1), seg=6, rings=4, bone='hand_' + side)
        mb.add('box', boots, loc=off(j['ankle_' + side], 0, -0.05, -0.02), scale=(0.1, 0.22, 0.1), bone='foot_' + side)
    _head(mb, j, skin, white, 'bald', beard=white)
    w = j['wrist_R']
    mb.add('cyl', wood, loc=(w[0], w[1] - 0.08, 0.5), scale=(0.04, 0.04, 1.05), seg=6, bone='hand_R')
    mb.add('sphere', wood, loc=(w[0], w[1] - 0.08, 1.03), scale=0.08, seg=6, rings=4, bone='hand_R')
    body = mb.build('elder_body')
    bind(body, rig)
    cane = {'upper_arm_R': (-25, 0, 4), 'forearm_R': (-30, 0, 0), 'spine': (12, 0, 0), 'head': (-10, 0, 0)}
    k, l, n = biped_idle(extra=cane)
    add_action(rig, 'Idle', k, n, l)
    k, l, n = biped_walk(leg=16, arm=8, knee=25, lean=12)
    for f in k:
        k[f].update(cane)
    add_action(rig, 'Walk', k, n, l)
    k, l, n = biped_walk(leg=20, arm=8, knee=30, lean=14, frames=16)
    add_action(rig, 'Run', k, n, l)
    k, l, n = cower()
    add_action(rig, 'Cower', k, n, l)
    k, l, n = wave()
    add_action(rig, 'Wave', k, n, l)
    return rig


def guard():
    bones, j = humanoid_bones(s=1.0, shoulder=0.23)
    rig = make_rig('guard', bones)
    mb = MB(seed=6)
    skin = mat('skin', SKIN, rough=0.8)
    mail = mat('chainmail', '#7d838c', rough=0.5, metal=0.8)
    tabard = mat('cloth_main', '#2f4f8f', rough=0.95)
    white = mat('cloth_emblem', '#e9e6dd', rough=0.9)
    steel = mat('steel', '#b8bec6', rough=0.3, metal=1.0)
    boots = mat('leather_boots', '#3a2a1e', rough=0.9)
    wood = mat('wood', '#6e4a2c', rough=0.9)
    hz = j['hips'][2]
    mb.lathe(mail, [(0.21, hz - 0.22), (0.2, hz + 0.1), (0.24, j['chest'][2]), (0.17, j['neck'][2]), (0.08, j['neck'][2] + 0.03)],
             seg=10, scale=(1, 0.78, 1), bone='chest')
    mb.lathe(mail, [(0.25, hz - 0.25), (0.21, hz + 0.05)], seg=10, scale=(1, 0.8, 1), bone='hips')
    mb.add('box', tabard, loc=(0, -0.19, j['chest'][2] - 0.2), scale=(0.34, 0.02, 0.6), bone='chest')
    mb.add('box', tabard, loc=(0, -0.21, hz - 0.2), rot=(-6, 0, 0), scale=(0.3, 0.02, 0.4), bone='hips')
    # emblem: a white tower
    mb.poly(white, [(-0.06, -0.1), (0.06, -0.1), (0.06, 0.06), (0.08, 0.06), (0.08, 0.11), (0.04, 0.11), (0.04, 0.08),
                    (0.0, 0.08), (0.0, 0.11), (-0.04, 0.11), (-0.04, 0.08), (-0.08, 0.08), (-0.08, 0.11), (-0.08, 0.06), (-0.06, 0.06)],
            depth=0.01, loc=(0, -0.205, j['chest'][2] - 0.1), bone='chest')
    mb.torus(mat('leather_belt', '#2d2017', rough=0.8), R=0.21, r=0.025, loc=(0, 0, hz), scale=(1, 0.8, 1), seg=12, bone='hips')
    for side in ('L', 'R'):
        limb(mb, 'cyl', mail, j['shoulder_' + side], j['elbow_' + side], 0.12, bone='upper_arm_' + side, ext=0.03)
        limb(mb, 'cyl', steel, j['elbow_' + side], j['wrist_' + side], 0.1, bone='forearm_' + side)
        mb.add('sphere', steel, loc=off(j['shoulder_' + side], 0, 0, 0.03), scale=(0.18, 0.18, 0.12), seg=8, rings=5, bone='upper_arm_' + side)
        mb.add('box', mat('leather_glove', '#4a3526', rough=0.9), loc=off(j['wrist_' + side], 0, 0, -0.06), scale=(0.08, 0.09, 0.11), bone='hand_' + side)
        limb(mb, 'cyl', mat('cloth_pants', '#5a4632', rough=0.95), j['hip_' + side], j['knee_' + side], 0.14, bone='thigh_' + side, ext=0.02)
        limb(mb, 'cyl', boots, j['knee_' + side], j['ankle_' + side], 0.12, bone='shin_' + side, ext=0.02)
        mb.add('box', boots, loc=off(j['ankle_' + side], 0, -0.05, -0.02), scale=(0.11, 0.25, 0.12), bone='foot_' + side)
    hc = _head(mb, j, skin, mat('hair_black', '#1f1a17', rough=0.9), 'short', beard=None)
    # kettle helm
    mb.add('sphere', steel, loc=off(hc, 0, 0.0, 0.06), scale=(0.25, 0.27, 0.22), seg=10, rings=6, bone='head')
    mb.add('cyl', steel, loc=off(hc, 0, 0, 0.04), scale=(0.42, 0.44, 0.02), seg=14, bone='head')
    # spear in the right hand
    w = j['wrist_R']
    mb.add('cyl', wood, loc=(w[0], w[1] - 0.06, 1.0), scale=(0.04, 0.04, 2.3), seg=6, bone='hand_R')
    mb.poly(steel, [(-0.04, 0), (0.04, 0), (0.0, 0.3)], depth=0.02, loc=(w[0], w[1] - 0.06, 2.12), bone='hand_R')
    body = mb.build('guard_body')
    bind(body, rig)
    spear = {'upper_arm_R': (-14, 0, 4), 'forearm_R': (-42, 0, 0)}
    k, l, n = biped_idle(extra=spear)
    add_action(rig, 'Idle', k, n, l)
    k, l, n = biped_walk()
    for f in k:
        k[f].update(spear)
    add_action(rig, 'Walk', k, n, l)
    k, l, n = biped_run()
    for f in k:
        k[f].update({'upper_arm_R': (-30, 0, 6), 'forearm_R': (-60, 0, 0)})
    add_action(rig, 'Run', k, n, l)
    salute = {**spear, 'upper_arm_L': (-40, 0, 40), 'forearm_L': (-130, 0, 0), 'spine': (-3, 0, 0)}
    add_action(rig, 'Wave', {1: spear, 8: salute, 26: salute, 33: spear}, 32)
    k, l, n = cower()
    add_action(rig, 'Cower', k, n, l)
    return rig


# ------------------------------------------------------------------ 4. monsters


def imp():
    bones, j = humanoid_bones(s=0.72, shoulder=0.24, head=1.62, head_len=0.36, arm_len=0.78)
    rig = make_rig('imp', bones)
    mb = MB(seed=8)
    skin = mat('imp_skin', '#6f6a80', rough=0.85)
    belly = mat('imp_belly', '#8d879a', rough=0.85)
    horn = mat('imp_horn', '#2c2420', rough=0.6)
    eye = mat('imp_eye', '#ff4a2a', rough=0.4, emit='#ff3a1a', strength=5.0)
    leather = mat('leather_dark', '#2a1d16', rough=0.9)
    wood = mat('wood_club', '#5a3a22', rough=0.9)
    hz = j['hips'][2]
    ch = j['chest']
    mb.add('sphere', skin, loc=off(ch, 0, 0.0, -0.02), scale=(0.42, 0.34, 0.46), seg=10, rings=7, bone='chest', smooth=True)
    mb.add('sphere', belly, loc=off(j['spine'], 0, -0.06, 0), scale=(0.34, 0.28, 0.3), seg=10, rings=6, bone='spine', smooth=True)
    mb.lathe(leather, [(0.2, hz - 0.16), (0.18, hz + 0.04)], seg=8, bone='hips')
    mb.add('box', leather, loc=(0, -0.15, hz - 0.2), scale=(0.16, 0.03, 0.22), bone='hips')
    for side, sx in (('L', 1), ('R', -1)):
        limb(mb, 'cyl', skin, j['shoulder_' + side], j['elbow_' + side], 0.1, bone='upper_arm_' + side, ext=0.03, smooth=True)
        limb(mb, 'cyl', skin, j['elbow_' + side], j['wrist_' + side], 0.08, bone='forearm_' + side, smooth=True)
        mb.add('sphere', skin, loc=off(j['wrist_' + side], 0, 0, -0.05), scale=(0.08, 0.09, 0.1), seg=6, rings=4, bone='hand_' + side)
        for f in range(3):
            mb.add('cone', horn, loc=off(j['wrist_' + side], sx * 0.0, -0.03 + f * 0.03, -0.12), rot=(180, 0, 0), scale=(0.02, 0.02, 0.06), seg=4, bone='hand_' + side)
        limb(mb, 'cyl', skin, j['hip_' + side], j['knee_' + side], 0.11, bone='thigh_' + side, ext=0.02, smooth=True)
        limb(mb, 'cyl', skin, j['knee_' + side], j['ankle_' + side], 0.08, bone='shin_' + side)
        mb.add('box', skin, loc=off(j['ankle_' + side], 0, -0.06, -0.02), scale=(0.1, 0.2, 0.06), bone='foot_' + side)
    hc = off(j['head'], 0, -0.03, 0.15)
    mb.add('sphere', skin, loc=hc, scale=(0.34, 0.32, 0.3), seg=10, rings=7, bone='head', smooth=True)
    mb.add('box', skin, loc=off(hc, 0, -0.1, -0.1), scale=(0.22, 0.16, 0.1), bone='head')
    for t in range(4):
        mb.add('cone', mat('bone', '#e6dcc4', rough=0.6), loc=off(hc, -0.06 + t * 0.04, -0.18, -0.08), scale=(0.025, 0.025, 0.05), seg=4, bone='head')
    for sx in (1, -1):
        mb.add('sphere', eye, loc=off(hc, sx * 0.08, -0.14, 0.03), scale=(0.07, 0.04, 0.05), seg=6, rings=4, bone='head')
        mb.add('cone', skin, loc=off(hc, sx * 0.2, 0.0, 0.05), rot=(0, sx * -70, 0), scale=(0.08, 0.04, 0.2), seg=4, bone='head')
        base = Vector(off(hc, sx * 0.08, 0.02, 0.12))
        mb.tube(horn, [tuple(base), tuple(base + Vector((sx * 0.06, 0.04, 0.12))), tuple(base + Vector((sx * 0.06, 0.14, 0.2)))],
                radius=0.035, taper=0.2, seg=5, bone='head')
    w = j['wrist_R']
    mb.add('cyl', wood, loc=off(w, 0, -0.25, -0.08), rot=(80, 0, 0), scale=(0.06, 0.06, 0.5), seg=6, taper=2.0, bone='hand_R')
    body = mb.build('imp_body')
    bind(body, rig)
    hunch = {'spine': (16, 0, 0), 'chest': (8, 0, 0), 'head': (-20, 0, 0), 'upper_arm_R': (-20, 0, 8), 'forearm_R': (-40, 0, 0)}
    k, l, n = biped_idle(frames=32, breath=4, extra=hunch)
    add_action(rig, 'Idle', k, n, l)
    k, l, n = biped_walk(leg=30, arm=24, knee=45, lean=18, bob=0.04, frames=20)
    add_action(rig, 'Walk', k, n, l)
    k, l, n = biped_run(leg=48, arm=40, knee=90, lean=24, frames=12)
    add_action(rig, 'Run', k, n, l)
    up = {**hunch, 'upper_arm_R': (-160, 0, -10), 'forearm_R': (-50, 0, 0), 'spine': (-6, 0, 0)}
    hit = {**hunch, 'upper_arm_R': (-50, 0, 0), 'forearm_R': (-10, 0, 0), 'spine': (30, 0, 0)}
    add_action(rig, 'Attack', {1: hunch, 7: up, 10: hit, 15: hit, 21: hunch}, 20)
    return rig


def wolf():
    # quadruped rig: body points forward (-Y)
    bones = [
        ('hips', (0, 0.35, 0.66), (0, 0.0, 0.68), None),
        ('chest', (0, 0.0, 0.68), (0, -0.32, 0.7), 'hips'),
        ('neck', (0, -0.32, 0.72), (0, -0.5, 0.86), 'chest'),
        ('head', (0, -0.5, 0.86), (0, -0.82, 0.8), 'neck'),
        ('tail', (0, 0.36, 0.7), (0, 0.8, 0.52), 'hips'),
    ]
    legs = {'FL': (0.13, -0.24, 'chest'), 'FR': (-0.13, -0.24, 'chest'), 'BL': (0.13, 0.28, 'hips'), 'BR': (-0.13, 0.28, 'hips')}
    for n_, (x, y, par) in legs.items():
        bones.append(('leg_up_' + n_, (x, y, 0.6), (x, y + (0.04 if n_[0] == 'B' else 0), 0.33), par))
        bones.append(('leg_lo_' + n_, (x, y + (0.04 if n_[0] == 'B' else 0), 0.33), (x, y, 0.04), 'leg_up_' + n_))
    rig = make_rig('wolf', bones)
    mb = MB(seed=9)
    fur = mat('wolf_fur', '#6c6762', rough=0.95)
    fur_lt = mat('wolf_fur_light', '#a9a39a', rough=0.95)
    fur_dk = mat('wolf_fur_dark', '#3a3633', rough=0.95)
    eye = mat('wolf_eye', '#ffcc33', rough=0.4, emit='#ffb000', strength=3.0)
    mb.add('sphere', fur, loc=(0, 0.15, 0.68), scale=(0.34, 0.6, 0.36), seg=10, rings=6, bone='hips', jitter=0.01)
    mb.add('sphere', fur, loc=(0, -0.18, 0.72), scale=(0.42, 0.55, 0.46), seg=10, rings=6, bone='chest', jitter=0.012)
    mb.add('sphere', fur_lt, loc=(0, -0.24, 0.6), scale=(0.3, 0.4, 0.3), seg=8, rings=5, bone='chest')
    mb.add('sphere', fur_dk, loc=(0, -0.1, 0.9), scale=(0.3, 0.5, 0.14), seg=8, rings=5, bone='chest')
    limb(mb, 'cyl', fur, (0, -0.32, 0.72), (0, -0.52, 0.86), 0.26, bone='neck', ext=0.06)
    hc = (0, -0.6, 0.86)
    mb.add('sphere', fur, loc=hc, scale=(0.26, 0.28, 0.24), seg=8, rings=6, bone='head')
    mb.add('box', fur_lt, loc=(0, -0.8, 0.8), rot=(8, 0, 0), scale=(0.12, 0.24, 0.1), bone='head')
    mb.add('box', fur_dk, loc=(0, -0.92, 0.82), scale=(0.06, 0.04, 0.05), bone='head')
    mb.add('box', fur_lt, loc=(0, -0.78, 0.74), scale=(0.1, 0.2, 0.04), bone='head')
    for sx in (1, -1):
        mb.add('cone', fur_dk, loc=(sx * 0.08, -0.56, 1.0), rot=(10, sx * 10, 0), scale=(0.08, 0.05, 0.14), seg=4, bone='head')
        mb.add('sphere', eye, loc=(sx * 0.07, -0.72, 0.89), scale=(0.035, 0.03, 0.025), seg=6, rings=4, bone='head')
    mb.tube(fur, [(0, 0.36, 0.7), (0, 0.55, 0.64), (0, 0.78, 0.52)], radius=0.08, taper=0.5, seg=6, bone='tail')
    mb.add('cone', fur_lt, loc=(0, 0.86, 0.48), rot=(-120, 0, 0), scale=(0.1, 0.1, 0.14), seg=6, bone='tail')
    for n_, (x, y, par) in legs.items():
        yb = y + (0.04 if n_[0] == 'B' else 0)
        limb(mb, 'cyl', fur, (x, y, 0.62), (x, yb, 0.33), 0.12 if n_[0] == 'B' else 0.11, bone='leg_up_' + n_, ext=0.03)
        limb(mb, 'cyl', fur_dk, (x, yb, 0.33), (x, y, 0.04), 0.07, bone='leg_lo_' + n_, ext=0.02)
        mb.add('box', fur_dk, loc=(x, y - 0.04, 0.03), scale=(0.08, 0.12, 0.05), bone='leg_lo_' + n_)
    body = mb.build('wolf_body')
    bind(body, rig)

    def gait(amp, knee, frames, bob):
        def pose(ph):
            p = {}
            for n_, phase in (('FL', 0), ('BR', 0), ('FR', 0.5), ('BL', 0.5)):
                a = math.sin(2 * math.pi * (ph + phase))
                kb = max(0.0, math.cos(2 * math.pi * (ph + phase)))
                p['leg_up_' + n_] = (-amp * a, 0, 0)
                p['leg_lo_' + n_] = ((knee if n_[0] == 'F' else -knee) * kb * (-1 if n_[0] == 'F' else 1), 0, 0)
            p['tail'] = (0, 0, 12 * math.sin(2 * math.pi * ph))
            p['head'] = (3 * math.sin(4 * math.pi * ph), 0, 0)
            return p
        keys, locs = {}, {}
        steps = 8
        for i in range(steps + 1):
            f = 1 + round(frames * i / steps)
            keys[f] = pose(i / steps)
            locs[f] = {'hips': (0, 0, bob * math.cos(4 * math.pi * i / steps))}
        return keys, locs
    k, l = gait(4, 4, 48, 0.008)
    for f in k:
        for n_ in ('FL', 'FR', 'BL', 'BR'):
            k[f]['leg_up_' + n_] = (0, 0, 0)
            k[f]['leg_lo_' + n_] = (0, 0, 0)
    add_action(rig, 'Idle', k, 48, l)
    k, l = gait(24, 30, 24, 0.02)
    add_action(rig, 'Walk', k, 24, l)
    k, l = gait(42, 50, 12, 0.05)
    add_action(rig, 'Run', k, 12, l)
    crouch = {'chest': (0, 0, 0), 'neck': (20, 0, 0), 'head': (-10, 0, 0), 'leg_up_BL': (-20, 0, 0), 'leg_up_BR': (-20, 0, 0),
              'leg_lo_BL': (30, 0, 0), 'leg_lo_BR': (30, 0, 0)}
    lunge = {'neck': (-25, 0, 0), 'head': (20, 0, 0), 'leg_up_FL': (-45, 0, 0), 'leg_up_FR': (-40, 0, 0), 'leg_up_BL': (35, 0, 0),
             'leg_up_BR': (30, 0, 0), 'tail': (-20, 0, 0)}
    add_action(rig, 'Attack', {1: {}, 6: crouch, 10: lunge, 14: lunge, 21: {}}, 20,
               {1: {}, 6: {'hips': (0, 0, -0.08)}, 10: {'hips': (0, -0.25, 0.1)}, 14: {'hips': (0, -0.25, 0.05)}, 21: {}})
    return rig


ALL = {
    'sovereign': sovereign,
    'boneknight': bone_knight,
    'villager_m': villager_m,
    'villager_f': villager_f,
    'elder': elder,
    'guard': guard,
    'imp': imp,
    'wolf': wolf,
}
