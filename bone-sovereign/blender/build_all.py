# Build every asset of 骸王の巡行 and write them to web/assets/.
#   Angelo / Blender:  Angelo --background --python blender/build_all.py [-- names...]
#   pip bpy module:    python blender/build_all.py [names...]
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.join(os.path.dirname(HERE), 'web', 'assets')

import bpy  # noqa: E402,F401  (must load before mathutils)
import characters  # noqa: E402
import lib  # noqa: E402
import world  # noqa: E402


def args():
    a = sys.argv
    if '--' in a:
        return a[a.index('--') + 1:]
    return [x for x in a[1:] if not x.endswith('.py')]


def main():
    os.makedirs(OUT, exist_ok=True)
    want = set(args())
    jobs = [(n, f, True) for n, f in characters.ALL.items()] + [(n, f, False) for n, f in world.ALL.items()]
    for name, fn, anim in jobs:
        if want and name not in want:
            continue
        t = time.time()
        lib.reset()
        fn()
        path = os.path.join(OUT, name + '.glb')
        lib.export_glb(path, animations=anim)
        print(f'[build] {name:12s} {os.path.getsize(path) / 1024:8.1f} KB  {time.time() - t:5.2f}s', flush=True)


main()
