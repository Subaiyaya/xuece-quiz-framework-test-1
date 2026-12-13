# -*- coding: utf-8 -*-
"""Rabbit pets (2026-12-13): turn the image_gen draft sheets into game frames.

Input : docs/pet-skins/draft-sheets/rabbit-<id>.png  (one row of 6 poses, transparent background; git-ignored)
Output: assets/pets/rabbit/<id>/<pose>.png  (same spec as make.py: 60x60 logical, x4 nearest, 40 colours, binary alpha)
        assets/pets/manifest.json  (pets.rabbit = the drawn rabbit skins; other pets untouched)
        js/pet-skins-data.js       (regenerated from the whole manifest)
        docs/pet-skins/contact-rabbit.png
Run   : python tools/pet-skins/make_rabbit.py
The base look of the rabbit pet (white) and the special pet 白襪子 (socks) are frames only, not skins:
C.PETS in js/content.js points at assets/pets/rabbit/white/ and assets/pets/rabbit/socks/.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import make  # noqa: E402  (reuse the cutter, scaler and palette code)

# idle-pose height in logical px: lops and the short-eared lionhead have no tall ears, so a smaller height
# keeps their bodies the same size as the upright-eared rabbits (measured on the contact sheet)
BODY_H = {'chocolate': 38, 'spotted': 38, 'bluelop': 38, 'lionhead': 45}
# the drawn rabbit skins (id, name, ear, cost, desc); white and socks are not skins
SKINS_FILE = os.path.join(os.path.dirname(__file__), 'rabbit_skins.json')


def blue_grey(frames):
    """白襪子 is a blue-grey rabbit; the draft greys came out warm. Cool the neutral mid greys only
    (white bib/socks, dark outline and the pink-brown inner ears keep their colour)."""
    import numpy as np
    out = []
    for f in frames:
        f = f.copy(); rgb = f[:, :, :3].astype(float)
        lum = rgb.mean(axis=2); chroma = rgb.max(axis=2) - rgb.min(axis=2)
        m = (f[:, :, 3] > 0) & (chroma < 32) & (lum > 62) & (lum < 196)
        for c, k in enumerate((0.90, 0.99, 1.13)):
            f[:, :, c] = np.where(m, np.clip(lum * k, 0, 255), f[:, :, c]).astype(np.uint8)
        out.append(f)
    return out


def save(rid, frames):
    from PIL import Image
    d = os.path.join(make.OUT, 'rabbit', rid)
    for pose, f in zip(make.POSES, frames):
        Image.fromarray(f).resize((make.L * make.SCALE, make.L * make.SCALE), Image.NEAREST).save(os.path.join(d, pose + '.png'), optimize=True)


def main():
    skins = json.load(open(SKINS_FILE, encoding='utf-8'))
    ids = ['white', 'socks'] + [s['id'] for s in skins]
    done = []
    for rid in ids:
        if not os.path.exists(os.path.join(make.SHEETS, f'rabbit-{rid}.png')):
            raise SystemExit(f'missing draft sheet rabbit-{rid}.png')
        frames = make.process('rabbit', rid, BODY_H.get(rid, make.BODY_H))
        if rid == 'socks':
            frames = blue_grey(frames); save(rid, frames)
        done.append(('rabbit', rid, frames))
    mpath = os.path.join(make.OUT, 'manifest.json')
    manifest = json.load(open(mpath, encoding='utf-8'))
    manifest['pets']['rabbit'] = [{'id': 'art_' + s['id'], 'name': s['name'], 'img': f"assets/pets/rabbit/{s['id']}/",
                                   'cost': s['cost'], 'desc': s['desc']} for s in skins]
    with open(mpath, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    make.write_js(manifest)
    make.contact(done, 'contact-rabbit.png')
    print(f'{len(done)} rabbits, {len(done) * len(make.POSES)} frames')


if __name__ == '__main__':
    main()
