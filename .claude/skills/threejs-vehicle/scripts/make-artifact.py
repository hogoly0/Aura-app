#!/usr/bin/env python3
"""Splice dist/vehicle-kit.js + a scene script into ONE offline HTML file (no CDN, no modules, works as a claude.ai artifact).

usage: python3 scripts/make-artifact.py SCENE.js OUT.html [--title "My Garage"]
SCENE.js is a classic script that reads everything from the global VK (see templates/example-scene.js).
"""
import argparse, html, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser()
ap.add_argument('scene'); ap.add_argument('out'); ap.add_argument('--title', default='three.js vehicle')
ap.add_argument('--template', default=str(ROOT / 'templates/artifact-template.html'))
ap.add_argument('--kit', default=str(ROOT / 'dist/vehicle-kit.js'))
a = ap.parse_args()

tpl = pathlib.Path(a.template).read_text(encoding='utf-8')
kit = pathlib.Path(a.kit).read_text(encoding='utf-8')
scene = pathlib.Path(a.scene).read_text(encoding='utf-8')
for name, text in (('kit', kit), ('scene', scene)):
    if '</script' in text.lower():
        sys.exit(f'{name} contains "</script" - escape it as "<\\/script"')
out = tpl.replace('__TITLE__', html.escape(a.title))
# split/join (not re.sub) so backslashes in the minified kit stay intact
head, rest = out.split('/*VEHICLE_KIT*/', 1)
out = head + kit + rest
head, rest = out.split('/*SCENE*/', 1)
out = head + scene + rest
pathlib.Path(a.out).write_text(out, encoding='utf-8')
print(f'wrote {a.out} ({len(out.encode()) / 1024:.0f} KB)')
