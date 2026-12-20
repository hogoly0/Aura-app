#!/usr/bin/env python3
"""Print the markdown species table (name | kind | builder | defaults) from lib/*.js registries."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent / 'lib'
rows = []
for f in ['plants.js', 'landscape.js', 'vines.js', 'biophilic.js', 'bonsai.js', 'props.js']:
    src = (root / f).read_text()
    ms = list(re.finditer(r"^  (\w+): (?:\{ kind: '(\w+)'|(turf|christmas|make)\((.*?)\))", src, re.M))
    for i, m in enumerate(ms):
        name = m.group(1)
        if m.group(3):
            kind = {'turf': 'turf', 'christmas': 'holiday', 'make': 'interior'}[m.group(3)]
            rows.append((name, kind, {'turf': 'grassClump', 'christmas': 'fir', 'make': 'bonsai'}[m.group(3)], f, m.group(4)[:200])); continue
        kind = m.group(2)
        body = src[m.end(): ms[i + 1].start() if i + 1 < len(ms) else m.end() + 1500]
        b = re.search(r"(bedding|spikes|fractalTree|rosette|grassClump|shapedVolume|cardClump|wallClimber|pine|palm|multiStem|bedding|spikes|debrisPatch|rockMesh|planterBox|raisedBed|pergola|fence|paverPath|boardwalk|potted)\(r(?:\.fork\(\d+\))?, (?:p, )?\{ ?([^}]*)", body)
        builder, d = (b.group(1), b.group(2).replace('...p', '').strip(' ,')) if b else ('custom', '')
        rows.append((name, kind, builder, f, d[:220] + ('…' if len(d) > 220 else '')))
print('| species | kind | builder | file | defaults |\n|---|---|---|---|---|')
for r in rows: print(f"| `{r[0]}` | {r[1]} | {r[2]} | {r[3]} | `{r[4]}` |" if r[4] else f"| `{r[0]}` | {r[1]} | {r[2]} | {r[3]} | |")
print(f"\n{len(rows)} entries.")
