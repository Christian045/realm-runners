"""Pack the painted familiar sheets for the game. Run from the repository root.

Usage: python tools/pack-familiar-art.py /path/to/painted-sheets
Input: KIND-motion-new.png and KIND-attack-new.png (S, E, N rows), and
KIND-diagonal-new.png (SE motion, NE motion, SE attack, NE attack). Six frames
per row. Requires Pillow, NumPy and SciPy only during art production.
"""
from pathlib import Path
import json
import math
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageOps
from scipy import ndimage
from scipy.spatial import cKDTree


# Width/height in the dungeon, measured against the 96px hero cell. The
# bat is measured by its spread wings. The other three use body height.
SPECS = {
    'bat':    {'axis': 0, 'size': [68, 61, 58, 61, 68], 'hover': 28, 'cell': 88},
    'imp':    {'axis': 1, 'size': [50, 49, 48, 49, 50], 'hover': 32, 'cell': 96},
    'spirit': {'axis': 1, 'size': [57, 55, 53, 55, 57], 'hover': 35, 'cell': 96},
    'giant':  {'axis': 1, 'size': [90, 89, 87, 89, 90], 'hover': 52, 'cell': 144},
}
FACES = ['down', 'downRight', 'right', 'upRight', 'up', 'upLeft', 'left', 'downLeft']
# Pixel landmarks on the painted release pose, as fractions of the tight crop.
# The final socket snaps to the actual warm fire / luminous claw pixels.
RELEASE_HAND = {
    'imp': [(0.23, .62), (.80, .48), (.93, .49), (.81, .34), (.78, .35)],
    'spirit': [(.90, .43), (.93, .40), (.94, .40), (.83, .30), (.18, .28)],
}


def gutters(mask, count):
    """Split on a nearby transparent gutter, not blindly on a nominal grid."""
    length = len(mask)
    indices = [0]
    for i in range(1, count):
        center = length * i / count
        spread = length / count * .31
        candidates = np.arange(round(center-spread), round(center+spread)+1)
        score = mask[candidates] * length + abs(center-candidates)
        indices.append(int(candidates[np.argmin(score)]))
    return indices + [length]


def read_rows(path, n):
    sheet = np.asarray(Image.open(path).convert('RGBA'))
    mask = sheet[:, :, 3] > 45
    if mask.mean() > .85:
        raise ValueError(f'{path} needs transparent gutters')
    rows = []
    stops = gutters(mask.sum(axis=1), n)
    for top, bottom in zip(stops, stops[1:]):
        cuts = gutters(mask[top:bottom].sum(axis=0), 6)
        frames = []
        for left, right in zip(cuts, cuts[1:]):
            pixels = sheet[top:bottom, left:right].copy()
            alpha = pixels[:, :, 3]
            # Keep disconnected flame tips and stone fragments belonging to the
            # creature. Drop isolated specks outside the authored silhouette.
            labels, count = ndimage.label(alpha > 32, structure=np.ones((3, 3)))
            counts = np.bincount(labels.ravel())
            if count == 0:
                raise ValueError(f'Empty painted cell in {path.name}')
            biggest = 1 + np.argmax(counts[1:])
            close = ndimage.maximum_filter((labels == biggest).astype('B'), size=31) > 0
            keep = counts >= 7
            keep[0] = False
            neighbours = np.unique(labels[close])
            valid = np.zeros(len(counts), dtype=bool)
            valid[neighbours] = keep[neighbours]
            alpha[~valid[labels]] = 0
            image = Image.fromarray(pixels)
            frames.append(image.crop(image.getbbox()))
        rows.append(frames)
    return rows


def resize(frame, scale):
    w, h = frame.size
    frame = frame.resize((max(1, round(w*scale)), max(1, round(h*scale))), Image.Resampling.LANCZOS)
    # Transparent border samples from resampling mustn't make a grey halo around
    # the sprite. Keep one coverage step for the painted, antialiased edge.
    a = frame.getchannel('A').point(lambda alpha: 0 if alpha < 48 else 160 if alpha < 160 else 255)
    frame.putalpha(a)
    return frame.crop(frame.getbbox())


def core_anchor(image):
    # The thicker head and torso determine the pivot. Thin wings, claw tips,
    # flames and tail curls have freedom to move without dragging the actor.
    alpha = np.asarray(image.getchannel('A')) > 120
    distance = ndimage.distance_transform_edt(np.pad(alpha, 1))[1:-1, 1:-1]
    core = distance**4
    y, x = ndimage.center_of_mass(core)
    return x, y


def luminous_hand(kind, view, pixels):
    r, g, b, a = np.asarray(pixels, dtype=int).transpose(2, 0, 1)
    if kind == 'imp':
        valid = (r > 201) & (g > 104) & (g > 1.28*b) & (r > 1.15*b)
    else:
        valid = (b > 169) & (g > 138) & (b > .88*r) & (g > .96*r)
    yy, xx = np.where(valid & (a > 180))
    if not xx.size:
        raise ValueError(f'Missing painted casting light for {kind}, {FACES[view]}')
    nx, ny = RELEASE_HAND[kind][view]
    target = np.argmin((xx - nx * (pixels.width-1))**2 + (yy - ny * (pixels.height-1))**2)
    return int(xx[target]), int(yy[target])


def compose_body(image, spec, face, index, clip):
    size = spec['cell']
    ground = (size//2, size-12)
    cx, cy = core_anchor(image)
    bob = (0, -1, -2, -1, 0, 1)[index] if clip == 'motion' else 0
    lunge = (0, -2, 5, 3, 1, 0)[index] if clip == 'attack' else 0
    angle = face * math.pi/4
    x = round(ground[0] - cx + lunge*math.sin(angle))
    y = round(ground[1] - spec['hover'] - cy + bob + lunge*math.cos(angle)*.7)
    if x < 0 or y < 0 or x + image.width > size or y + image.height > size:
        raise ValueError(f'Clipped {FACES[face]} {clip} {index}: {x} {y} {image.size} in {size}')
    cell = Image.new('RGBA', (size, size))
    cell.alpha_composite(image, (x, y))
    return cell, (x, y)


def apparition(body, phase, arrival, ground):
    # Reveal the original, unscaled pose upwards from the summoning seal. On
    # dismissal the same body breaks into small brass and mint characters.
    if phase == 1:
        return body.copy()
    pixels = np.array(body)
    ys, xs = np.where(pixels[:, :, 3] > 0)
    height = max(1, ys.max() - ys.min())
    noise = np.sin(xs*.41 + ys*.17) * 1.8 + np.cos(xs*.23 - ys*.12)
    front = ys.max() - phase*(height + 5)
    distance = ys - front + noise
    pixels[ys[distance < 0], xs[distance < 0], 3] = 0
    rim = (distance >= 0) & (distance < 2)
    pixels[ys[rim], xs[rim], :3] = [157, 224, 193]
    image = Image.fromarray(pixels)
    draw = ImageDraw.Draw(image)
    x, y = ground
    radius = round((.70+math.sin(phase*math.pi)*.30)*min(25, body.width*.20))
    intensity = round(175 * (1-phase*.65))
    draw.ellipse((x-radius, y-3, x+radius, y+3), outline=(104,176,154,intensity))
    for i in range(7):
        angle = (i * 2.4) + phase * (1 if arrival else -1)
        px = round(x+math.cos(angle)*radius*.8)
        py = round(front - 3 - (i*.74 + phase*7)%7)
        if abs(px-x) < radius and 0 < py < image.height-1:
            hue = (233,205,151,195) if i%3==0 else (157,224,193,intensity)
            draw.line((px,py,px+int(i%3==0),py+int(i%3==0)), fill=hue)
    return image


def save_palette_png(image, path):
    # Allocate the palette to painted surfaces rather than to empty atlas space.
    # The separate antialias palette keeps a soft one-pixel silhouette in-game.
    rgba = np.asarray(image)
    a = rgba[:, :, 3]
    result = np.zeros(a.shape, dtype=np.uint8)
    palette, opacities = [[0, 0, 0]], [0]
    for mask, alpha, budget in [(a >= 231, 255, 199), ((a >= 126) & (a < 186), 160, 40),
                                ((a >= 186) & (a < 231), 205, 9), ((a > 0) & (a < 126), 94, 7)]:
        colors = rgba[:, :, :3][mask]
        if not len(colors):
            continue
        samples = colors[::max(1, len(colors)//65536)]
        choices = Image.fromarray(samples.reshape((-1,1,3))).quantize(
            colors=budget, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE)
        size = len(choices.getcolors())
        swatches = np.array(choices.getpalette()[:size*3]).reshape((-1,3))
        result[mask] = len(palette) + cKDTree(swatches).query(colors)[1]
        palette.extend(swatches.tolist())
        opacities.extend([alpha]*size)
    out = Image.frombytes('P', image.size, result.tobytes())
    out.putpalette(np.asarray(palette, dtype=np.uint8).ravel().tobytes())
    out.save(path, optimize=True, transparency=bytes(opacities))


def write_art(kind, spec, sources):
    motion = read_rows(sources/f'{kind}-motion-new.png', 3)
    attacks = read_rows(sources/f'{kind}-attack-new.png', 3)
    diagonals = read_rows(sources/f'{kind}-diagonal-new.png', 4)
    motion = [motion[0], diagonals[0], motion[1], diagonals[1], motion[2]]
    attacks = [attacks[0], diagonals[2], attacks[1], diagonals[3], attacks[2]]
    size = spec['cell']
    ground = (size//2, size-12)
    strips = {clip: {} for clip in ['motion','attack','summon','vanish']}
    sockets = {}
    for face, (flight, attack) in enumerate(zip(motion, attacks)):
        # A sheet may have been produced on a different pixel canvas. Calibrate
        # both sheets using the same body at rest (the first/last attack frames).
        axis = spec['axis']
        scale = spec['size'][face] / np.percentile([f.size[axis] for f in flight], 85)
        neutral = np.mean([flight[0].size[axis], flight[5].size[axis]])
        attack_scale = scale * neutral / np.mean([attack[0].size[axis], attack[5].size[axis]])
        for clip, frames, factor in [('motion', flight, scale), ('attack', attack, attack_scale)]:
            strip = []
            for i, raw in enumerate(frames):
                # Both ends of the attack use its exact resting body. A manual
                # transition should never flash another painted interpretation.
                if clip == 'attack' and i in (0,5):
                    image = resize(flight[0], scale)
                else:
                    image = resize(raw, factor)
                cell, offset = compose_body(image, spec, face, i, clip)
                strip.append(cell)
                if kind in RELEASE_HAND and clip == 'attack' and i == 2:
                    hx, hy = luminous_hand(kind, face, image)
                    sockets[FACES[face]] = [hx+offset[0]-ground[0], hy+offset[1]-ground[1]]
            strips[clip][FACES[face]] = strip
        rest = strips['motion'][FACES[face]][0]
        phases = [.035, .21, .46, .71, .90, 1.0]
        strips['summon'][FACES[face]] = [apparition(rest, phase, True, ground) for phase in phases]
        strips['vanish'][FACES[face]] = [apparition(rest, phase, False, ground) for phase in reversed(phases)]
    # These familiar designs are bilateral. Mirror about the actual ground
    # anchor and map the glowing hand by the same pixel-centre convention.
    for i in range(5, 8):
        src, dst = FACES[8-i], FACES[i]
        for clip in strips:
            strips[clip][dst] = [ImageOps.mirror(cell) for cell in strips[clip][src]]
        if kind in RELEASE_HAND:
            x, y = sockets[src]
            sockets[dst] = [-1-x, y]
    cells = [(clip, face, i, strips[clip][face][i]) for clip in strips for face in FACES for i in range(6)]
    # Shelf-pack tight crops. Large alpha-only cell margins do not cost mobile
    # texture space. Each frame has a two-pixel transparent gutter.
    width = 1024
    x = y = row_h = 2
    packed = []
    seen = {}
    meta = {clip: {face: [] for face in FACES} for clip in strips}
    for clip, face, _, cell in cells:
        box = cell.getbbox()
        art = cell.crop(box)
        key = (box, art.tobytes())
        if key in seen:
            meta[clip][face].append(seen[key])
            continue
        if x + art.width + 2 > width:
            y += row_h + 2
            x, row_h = 2, 0
        packed.append((x, y, art))
        frame = dict(x=x,y=y,w=art.width,h=art.height,anchorX=ground[0]-box[0],anchorY=ground[1]-box[1])
        seen[key] = frame
        meta[clip][face].append(frame)
        x += art.width + 2
        row_h = max(row_h, art.height)
    atlas = Image.new('RGBA', (width,y+row_h+2))
    if atlas.height > 2048:
        raise ValueError(f'{kind} exceeds mobile-safe texture dimensions: {atlas.size}')
    for x, y, art in packed:
        atlas.paste(art, (x, y))
    dest = Path('assets/companions')/kind
    save_palette_png(atlas, dest/'atlas.png')
    transition = {key: meta.pop(key) for key in ['summon','vanish']}
    # Keep the original down-facing strips available to old atlas consumers.
    meta.update({clip: frames['down'] for clip, frames in transition.items()})
    manifest = dict(version='0.77.0',emission=sockets,frames=meta,transitions=transition)
    (dest/'atlas.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n')
    preview = Image.new('RGBA', (6*80,80))
    frames = strips['motion']['down']
    bbox = frames[0].getbbox()
    for frame in frames[1:]:
        b = frame.getbbox(); bbox = (min(bbox[0],b[0]),min(bbox[1],b[1]),max(bbox[2],b[2]),max(bbox[3],b[3]))
    for i, frame in enumerate(frames):
        icon = frame.crop(bbox); icon.thumbnail((68,68),Image.Resampling.LANCZOS)
        preview.paste(icon,(i*80+(80-icon.width)//2,(80-icon.height)//2))
    save_palette_png(preview, dest/'preview.png')
    return sockets


if __name__ == '__main__':
    directory = Path(sys.argv[1])
    kinds = sys.argv[2:] or list(SPECS)
    for kind in kinds:
        write_art(kind, SPECS[kind], directory)
    sockets = {k: json.loads((Path('assets/companions')/k/'atlas.json').read_text())['emission'] for k in SPECS}
    Path('src/companion-emission.js').write_text('// Painted release-frame sockets, in world pixels relative to the familiar.\nexport const COMPANION_EMISSION='+json.dumps(sockets,separators=(',',':'))+';\n')
