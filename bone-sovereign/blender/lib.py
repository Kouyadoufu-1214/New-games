# 骸王の巡行 — Blender(Angelo) asset library
#
# Angelo (https://github.com/call-me-sensei-app/angelo) is built on Blender 5.3 and
# keeps Blender's Python API (bpy). Every asset of the game is made by the scripts
# in this folder through that API, so they run the same way in:
#   * Angelo:   Angelo --background --python blender/build_all.py
#   * Blender:  blender --background --python blender/build_all.py
#   * the pip module "bpy==5.3.*":  python blender/build_all.py
#
# Conventions: meters, Z up, a model's front faces -Y (glTF export turns this into
# +Z forward / Y up, which is what the game expects).

import math
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

# ---------------------------------------------------------------- scene / io


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _MATS.clear()


def export_glb(path, animations=False):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_animations=animations,
        export_animation_mode='NLA_TRACKS',
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_skins=True,
        export_morph=False,
        export_cameras=False,
        export_lights=False,
        export_extras=True,
    )


# ---------------------------------------------------------------- materials

_MATS = {}


def srgb(hexstr):
    """'#rrggbb' (sRGB) -> linear RGB tuple, the space Blender stores colors in."""
    h = hexstr.lstrip('#')
    out = []
    for i in range(3):
        c = int(h[i * 2:i * 2 + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def mat(name, color, rough=0.85, metal=0.0, emit=None, strength=1.0):
    """Principled BSDF material; the glTF exporter maps all of these inputs."""
    if name in _MATS:
        return _MATS[name]
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:  # Blender 5 always uses nodes
        pass
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    col = srgb(color) if isinstance(color, str) else color
    bsdf.inputs['Base Color'].default_value = (*col, 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if emit:
        e = srgb(emit) if isinstance(emit, str) else emit
        bsdf.inputs['Emission Color'].default_value = (*e, 1.0)
        bsdf.inputs['Emission Strength'].default_value = strength
    m.diffuse_color = (*col, 1.0)
    _MATS[name] = m
    return m


# ---------------------------------------------------------------- mesh builder


def _matrix(loc, rot, scale):
    r = Euler([math.radians(a) for a in rot], 'XYZ').to_matrix().to_4x4()
    return Matrix.Translation(Vector(loc)) @ r @ Matrix.Diagonal((*scale, 1.0))


class MB:
    """Accumulates primitives into one bmesh.

    Each part gets a material slot and, for characters, a vertex group (bone)
    with weight 1.0, so a rig deforms the parts rigidly like a jointed figure.
    """

    def __init__(self, seed=1):
        self.bm = bmesh.new()
        self.deform = self.bm.verts.layers.deform.verify()
        self.mats = []
        self.groups = []
        self.rng = random.Random(seed)

    # -- bookkeeping
    def _mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def _gi(self, g):
        if g not in self.groups:
            self.groups.append(g)
        return self.groups.index(g)

    def _merge(self, tmp, m, M, bone, smooth, jitter):
        bmesh.ops.transform(tmp, matrix=M, verts=tmp.verts)
        if jitter:
            for v in tmp.verts:
                v.co += Vector((self.rng.uniform(-jitter, jitter) for _ in range(3)))
        tmp.verts.index_update()
        mi = self._mi(m)
        gi = self._gi(bone) if bone else None
        vmap = []
        for v in tmp.verts:
            nv = self.bm.verts.new(v.co)
            if gi is not None:
                nv[self.deform][gi] = 1.0
            vmap.append(nv)
        for f in tmp.faces:
            try:
                nf = self.bm.faces.new([vmap[v.index] for v in f.verts])
            except ValueError:
                continue
            nf.material_index = mi
            nf.smooth = smooth
        tmp.free()

    # -- primitives (all unit-sized, then scaled)
    def add(self, shape, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1),
            bone=None, smooth=False, jitter=0.0, seg=10, taper=1.0, sub=1, rings=6):
        """shape: box | cyl | cone | sphere | ico | wedge
        Unit sizes: box 1x1x1, cyl/cone diameter 1 height 1, sphere diameter 1,
        wedge = roof prism 1 wide (X) 1 deep (Y) 1 high (Z), base at z=0."""
        if isinstance(scale, (int, float)):
            scale = (scale, scale, scale)
        tmp = bmesh.new()
        if shape == 'box':
            bmesh.ops.create_cube(tmp, size=1.0)
        elif shape in ('cyl', 'cone'):
            r2 = 0.0 if shape == 'cone' else 0.5 * taper
            bmesh.ops.create_cone(tmp, cap_ends=True, cap_tris=False, segments=seg,
                                  radius1=0.5, radius2=r2, depth=1.0)
        elif shape == 'sphere':
            bmesh.ops.create_uvsphere(tmp, u_segments=seg, v_segments=rings, radius=0.5)
        elif shape == 'ico':
            bmesh.ops.create_icosphere(tmp, subdivisions=sub, radius=0.5)
        elif shape == 'wedge':
            vs = [tmp.verts.new(c) for c in [(-.5, -.5, 0), (.5, -.5, 0), (0, -.5, 1),
                                              (-.5, .5, 0), (.5, .5, 0), (0, .5, 1)]]
            for f in [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]:
                tmp.faces.new([vs[i] for i in f])
        else:
            raise ValueError(shape)
        self._merge(tmp, m, _matrix(loc, rot, scale), bone, smooth, jitter)

    def lathe(self, m, profile, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), seg=12,
              bone=None, smooth=False, cap=True):
        """Revolve [(radius, z), ...] around Z (columns, vases, domes, skulls)."""
        if isinstance(scale, (int, float)):
            scale = (scale, scale, scale)
        tmp = bmesh.new()
        ringsv = []
        for r, z in profile:
            ring = []
            for i in range(seg):
                a = 2 * math.pi * i / seg
                ring.append(tmp.verts.new((r * math.cos(a), r * math.sin(a), z)))
            ringsv.append(ring)
        for j in range(len(ringsv) - 1):
            a, b = ringsv[j], ringsv[j + 1]
            for i in range(seg):
                k = (i + 1) % seg
                tmp.faces.new([a[i], a[k], b[k], b[i]])
        if cap:
            if profile[0][0] > 1e-4:
                tmp.faces.new(list(reversed(ringsv[0])))
            if profile[-1][0] > 1e-4:
                tmp.faces.new(ringsv[-1])
        bmesh.ops.remove_doubles(tmp, verts=tmp.verts, dist=1e-5)
        self._merge(tmp, m, _matrix(loc, rot, scale), bone, smooth, 0.0)

    def poly(self, m, pts, depth=0.1, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1),
             bone=None, smooth=False):
        """Extrude a 2D outline [(x, z), ...] (in the XZ plane) along Y by depth."""
        if isinstance(scale, (int, float)):
            scale = (scale, scale, scale)
        tmp = bmesh.new()
        front = [tmp.verts.new((x, -depth / 2, z)) for x, z in pts]
        back = [tmp.verts.new((x, depth / 2, z)) for x, z in pts]
        n = len(pts)
        tmp.faces.new(front)
        tmp.faces.new(list(reversed(back)))
        for i in range(n):
            k = (i + 1) % n
            tmp.faces.new([front[i], back[i], back[k], front[k]])
        bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
        self._merge(tmp, m, _matrix(loc, rot, scale), bone, smooth, 0.0)

    def torus(self, m, R=0.5, r=0.08, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1),
              seg=16, tseg=6, bone=None, smooth=True):
        if isinstance(scale, (int, float)):
            scale = (scale, scale, scale)
        tmp = bmesh.new()
        ringsv = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            ring = []
            for j in range(tseg):
                b = 2 * math.pi * j / tseg
                d = R + r * math.cos(b)
                ring.append(tmp.verts.new((d * math.cos(a), d * math.sin(a), r * math.sin(b))))
            ringsv.append(ring)
        for i in range(seg):
            a, b = ringsv[i], ringsv[(i + 1) % seg]
            for j in range(tseg):
                k = (j + 1) % tseg
                tmp.faces.new([a[j], b[j], b[k], a[k]])
        self._merge(tmp, m, _matrix(loc, rot, scale), bone, smooth, 0.0)

    def tube(self, m, points, radius=0.05, seg=6, bone=None, smooth=True, taper=1.0):
        """A tube along a 3D polyline (branches, horns, staff ornaments)."""
        tmp = bmesh.new()
        ringsv = []
        n = len(points)
        for idx, p in enumerate(points):
            p = Vector(p)
            if idx < n - 1:
                d = (Vector(points[idx + 1]) - p).normalized()
            else:
                d = (p - Vector(points[idx - 1])).normalized()
            up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
            u = d.cross(up).normalized()
            w = d.cross(u).normalized()
            rr = radius * (1 - (1 - taper) * idx / max(1, n - 1))
            ring = []
            for i in range(seg):
                a = 2 * math.pi * i / seg
                ring.append(tmp.verts.new(p + (u * math.cos(a) + w * math.sin(a)) * rr))
            ringsv.append(ring)
        for j in range(n - 1):
            a, b = ringsv[j], ringsv[j + 1]
            for i in range(seg):
                k = (i + 1) % seg
                tmp.faces.new([a[i], a[k], b[k], b[i]])
        tmp.faces.new(list(reversed(ringsv[0])))
        tmp.faces.new(ringsv[-1])
        self._merge(tmp, m, Matrix.Identity(4), bone, smooth, 0.0)

    # -- grouping: transform everything added since a mark (e.g. pre-pose a held prop)
    def mark(self):
        return len(self.bm.verts)

    def rotate_from(self, mark, pivot, rot):
        self.bm.verts.ensure_lookup_table()
        M = (Matrix.Translation(Vector(pivot)) @ Euler([math.radians(a) for a in rot], 'XYZ').to_matrix().to_4x4()
             @ Matrix.Translation(-Vector(pivot)))
        bmesh.ops.transform(self.bm, matrix=M, verts=self.bm.verts[mark:])

    # -- output
    def build(self, name, loc=(0, 0, 0)):
        me = bpy.data.meshes.new(name)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        for g in self.groups:
            ob.vertex_groups.new(name=g)
        ob.location = loc
        return ob


# ---------------------------------------------------------------- rigging


def make_rig(name, bones):
    """bones: [(name, head, tail, parent_or_None), ...] -> armature object."""
    arm = bpy.data.armatures.new(name + '_armature')
    rig = bpy.data.objects.new(name, arm)
    bpy.context.scene.collection.objects.link(rig)
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    ebs = {}
    for bname, head, tail, parent in bones:
        eb = arm.edit_bones.new(bname)
        eb.head = head
        eb.tail = tail
        eb.roll = 0.0
        if parent:
            eb.parent = ebs[parent]
            eb.use_connect = False
        ebs[bname] = eb
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in rig.pose.bones:
        pb.rotation_mode = 'XYZ'
    return rig


def bind(mesh_ob, rig):
    mesh_ob.parent = rig
    mod = mesh_ob.modifiers.new('Armature', 'ARMATURE')
    mod.object = rig


def humanoid_bones(s=1.0, hip=1.0, chest=1.55, shoulder=0.22, head=1.65, head_len=0.26,
                   leg_x=0.1, arm_len=0.62):
    """A generic biped skeleton (front faces -Y). Returns bones + joint positions."""
    j = {}
    j['hips'] = (0, 0, hip * s)
    j['spine'] = (0, 0, (hip + (chest - hip) * 0.4) * s)
    j['chest'] = (0, 0, (hip + (chest - hip) * 0.75) * s)
    j['neck'] = (0, 0, chest * s)
    j['head'] = (0, 0, head * s)
    j['head_top'] = (0, 0, (head + head_len) * s)
    sh_z = (chest - 0.05) * s
    for side, sx in (('L', 1), ('R', -1)):
        j['shoulder_' + side] = (sx * shoulder * s, 0, sh_z)
        j['elbow_' + side] = (sx * (shoulder + 0.03) * s, 0, sh_z - arm_len * 0.48 * s)
        j['wrist_' + side] = (sx * (shoulder + 0.05) * s, 0, sh_z - arm_len * 0.9 * s)
        j['hand_end_' + side] = (sx * (shoulder + 0.055) * s, 0, sh_z - arm_len * 1.08 * s)
        j['hip_' + side] = (sx * leg_x * s, 0, hip * s)
        j['knee_' + side] = (sx * leg_x * s, 0, hip * 0.52 * s)
        j['ankle_' + side] = (sx * leg_x * s, 0, 0.08 * s)
        j['toe_' + side] = (sx * leg_x * s, -0.16 * s, 0.0)
    b = [
        ('hips', j['hips'], j['spine'], None),
        ('spine', j['spine'], j['chest'], 'hips'),
        ('chest', j['chest'], j['neck'], 'spine'),
        ('neck', j['neck'], j['head'], 'chest'),
        ('head', j['head'], j['head_top'], 'neck'),
    ]
    for side in ('L', 'R'):
        b += [
            ('upper_arm_' + side, j['shoulder_' + side], j['elbow_' + side], 'chest'),
            ('forearm_' + side, j['elbow_' + side], j['wrist_' + side], 'upper_arm_' + side),
            ('hand_' + side, j['wrist_' + side], j['hand_end_' + side], 'forearm_' + side),
            ('thigh_' + side, j['hip_' + side], j['knee_' + side], 'hips'),
            ('shin_' + side, j['knee_' + side], j['ankle_' + side], 'thigh_' + side),
            ('foot_' + side, j['ankle_' + side], j['toe_' + side], 'shin_' + side),
        ]
    return b, j


# ---------------------------------------------------------------- animation


def add_action(rig, name, keys, length, loc_keys=None):
    """keys: {frame: {bone: (rx, ry, rz) degrees}}; loc_keys: {frame: {bone: (x,y,z)}}.

    Bones not listed in a key are posed at rest. Each action is pushed to its own
    NLA track so the glTF exporter writes one named animation clip per track.
    """
    ad = rig.animation_data or rig.animation_data_create()
    act = bpy.data.actions.new(name)
    ad.action = act
    frames = sorted(set(keys) | set(loc_keys or {}))
    for f in frames:
        pose = keys.get(f, {})
        lpose = (loc_keys or {}).get(f, {})
        for pb in rig.pose.bones:
            r = pose.get(pb.name, (0, 0, 0))
            pb.rotation_euler = [math.radians(a) for a in r]
            pb.keyframe_insert('rotation_euler', frame=f)
            if lpose or loc_keys:
                pb.location = lpose.get(pb.name, (0, 0, 0))
                pb.keyframe_insert('location', frame=f)
    ad.action = None
    track = ad.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, 1, act)
    strip.frame_end = 1 + length
    act.use_fake_user = True
    for pb in rig.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
    return act


def mirror_pose(p):
    """Swap _L/_R keys and mirror the Y/Z rotation (for symmetric gaits)."""
    out = {}
    for k, (x, y, z) in p.items():
        if k.endswith('_L'):
            k2 = k[:-2] + '_R'
        elif k.endswith('_R'):
            k2 = k[:-2] + '_L'
        else:
            k2 = k
        out[k2] = (x, -y, -z)
    return out
