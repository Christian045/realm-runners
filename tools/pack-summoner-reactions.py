"""Bake the grimoire bearer's reactions from the production turnaround and two fall keys.

Standing artwork supplies the attached costume, hands and book. The two painted
floor poses show surfaces hidden in the standing views, including the closed book.
Optional: pass the two original 3×2 fall studies to reimport their native keys.
"""
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageOps
from scipy.interpolate import LinearNDInterpolator


ROOT = Path(__file__).resolve().parents[1] / 'assets/heroes/summoner/grimoire'
CELL, SOLE = 96, 88
# Same S, SW, W, NW, N, NE, E, SE row contract as the playable atlas.
DIRECTIONS = ((0, 1), (-.707, .707), (-1, 0), (-.707, -.707),
              (0, -1), (.707, -.707), (1, 0), (.707, .707))
HIPS = (46, 49, 50, 48, 48, 48, 46, 47)
BOOKS = ((46, 52), (40, 52), (37, 52), (27, 49), (67, 47), (68, 49), (61, 52), (54, 52))


def smooth(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def rotate(x, y, pivot_x, pivot_y, degrees):
    angle = np.deg2rad(degrees)
    c, s = np.cos(angle), np.sin(angle)
    return (pivot_x + (x - pivot_x) * c - (y - pivot_y) * s,
            pivot_y + (x - pivot_x) * s + (y - pivot_y) * c)


# Rasterise on subpixels once, from the original palette. There is no recursive
# frame-to-frame resampling or transparency interpolation into black RGB texels.
AXIS = np.arange(-12, CELL + 15, 3, dtype=float)
GRID_X, GRID_Y = np.meshgrid(AXIS, AXIS)
GRID = np.column_stack((GRID_X.ravel(), GRID_Y.ravel()))
SAMPLES = 3
SUBPIXELS = np.arange(CELL * SAMPLES) / SAMPLES - .5 + .5 / SAMPLES
OUT_X, OUT_Y = np.meshgrid(SUBPIXELS, SUBPIXELS)


def rasterise(source, x, y):
    inverse = LinearNDInterpolator(np.column_stack((x.ravel(), y.ravel())), GRID, fill_value=-100)
    uv = np.rint(inverse(OUT_X, OUT_Y)).astype(int)
    xx, yy = uv[:, :, 0], uv[:, :, 1]
    pixels = np.asarray(source)[yy.clip(0, CELL - 1), xx.clip(0, CELL - 1)].copy()
    pixels[(xx < 0) | (yy < 0) | (xx >= CELL) | (yy >= CELL)] = 0
    return Image.fromarray(pixels).resize((CELL, CELL), Image.Resampling.BOX)


def articulate(source, row, *, knee, chest, head, brace, tail, spread, step, lift, depth=0, slide=0):
    """Hips lower between the feet; the upper spine hinges independently of both boots.

    Chest and neck are almost rigid through the face and the open book. Only
    the connecting bands at the neck, shoulders, hips and ankle interpolate.
    """
    x, y = GRID_X, GRID_Y
    hip = HIPS[row]
    bx, by = BOOKS[row]
    neck = 42
    # Arms draw the tome against the sternum; on rear views only its edge moves.
    hold = smooth(1 - np.maximum((abs(x - bx) - 7) / 11, (abs(y - by) - 3) / 10))
    u = x + (hip - bx) * .12 * brace * hold
    v = y - brace * hold
    upper = smooth((neck + 4 - y) / 9)
    hx, hy = rotate(u, v, hip, neck, head)
    u, v = u + (hx - u) * upper, v + (hy - v) * upper
    tx, ty = rotate(u, v, hip, 65, chest)
    spine = smooth((81 - y) / max(20, 1.65 * knee + 9))
    u, v = u + (tx - u) * spine, v + (ty - v) * spine
    # A shorter camera-axis projection is visible on the forward and rear dash.
    v += depth * smooth((68 - y) / 35)
    seat = smooth((87 - y) / max(17, 2.4 * knee + 4))
    u += slide * seat
    v += knee * seat
    # Each boot keeps its painted sole and the swinging foot lifts separately.
    feet = smooth((y - 66) / 17)
    across = 2 * smooth((x - hip + 3) / 6) - 1
    arc = np.exp(-((y - 74) / 6) ** 2)
    u += feet * across * spread + feet * np.maximum(0, -across) * step
    v -= feet * np.maximum(0, -across) * lift
    u += arc * across * knee * .20
    # Loose outer coat tips and cuff/flask have delayed follow-through.
    cloth = np.exp(-((y - 71) / 7.5) ** 2) * smooth((abs(x - hip) - 3) / 11)
    u += tail * cloth
    return rasterise(source, u, v)


def hurt(source, row, frame):
    dx, _ = DIRECTIONS[row]
    side = -dx if dx else (-1 if row == 0 else 1)
    recoil = (0, .86, 1, .59, .15, -.19, -.07, 0)[frame]
    bend = (0, .42, 1, .9, .56, .26, .12, 0)[frame]
    follow = (0, .12, .68, 1, .53, -.13, -.09, 0)[frame]
    return articulate(source, row, knee=4.8 * bend, chest=11 * side * recoil,
                      head=6 * side * recoil, brace=2.2 * bend, tail=-2.5 * side * follow,
                      spread=1.5 * bend, step=0, lift=1.3 * bend,
                      slide=1.3 * side * recoil, depth=-.7 * recoil)


def dash(source, row, frame):
    dx, dy = DIRECTIONS[row]
    push = (0, -.26, .60, 1, .89, .52, .16, 0)[frame]
    bend = (0, .54, 1, .80, .57, .76, .35, 0)[frame]
    fold = (0, .13, .57, 1, 1, .55, .15, 0)[frame]
    side = dx if dx else (-.22 if row == 0 else .22)
    return articulate(source, row, knee=5.8 * bend, chest=19.5 * side * push,
                      head=-4.5 * side * fold, brace=2.2 * bend, tail=-5.5 * side * fold,
                      spread=(2.0 + abs(dx)) * bend, step=-3.6 * dx * fold,
                      lift=(3 + abs(dx)) * fold, depth=dy * 3.2 * push, slide=1.2 * side * push)


def fall(source, row, frame, catch, rest):
    # The catch drawing shares its head side with the subsequent rest key.
    side = 1 if row <= 4 else -1
    if frame < 4:
        bend = (0, .18, .64, 1)[frame]
        tip = (0, -.12, .36, 1)[frame]
        return articulate(source, row, knee=13.0 * bend, chest=26 * side * tip,
                          head=3.0 * side * tip, brace=2.2 * bend, tail=-3 * side * tip,
                          spread=2.5 * bend, step=-2.8 * side * bend, lift=1.6 * bend,
                          slide=-6.5 * side * bend, depth=3 * bend)
    if frame == 4:
        # Weight shifts from the buckling knees onto the forearm. Pivoting the
        # head and upper back off the catching hip keeps the boot on the floor.
        x, y = GRID_X, GRID_Y
        hip = 45 if side > 0 else 50
        weight = smooth(((x - hip) * side + 13) / 28)
        rx, ry = rotate(x, y, hip, 78, -side * 13)
        return rasterise(catch, x + (rx - x) * weight, y + (ry - y) * weight - weight)
    if frame == 5:
        return catch
    if frame == 6:
        # The elbow gives way. The shoulder comes to rest a beat after the book.
        x, y = GRID_X, GRID_Y
        weight = smooth((88 - y) / 17) * smooth(((x - 48) * side + 18) / 32)
        return rasterise(rest, x - side * 1.1 * weight, y - 2.4 * weight)
    return rest


def match_floor_cloth(image):
    # The standing turnaround has petrol cloth. Only neutral charcoal values in
    # the floor studies take this dye; the warm book, leather and brass retain
    # their own ramps, including their near-black outlines.
    pixels = np.array(image, dtype=float)
    red, green, blue = pixels[:, :, :3].transpose(2, 0, 1)
    cloth = (smooth((14 - (red - green)) / 9) * smooth(((green - blue) + 4) / 7)
             * smooth((24 - (green - blue)) / 11) * smooth((red - 16) / 21)
             * smooth((147 - red) / 34))
    pixels[:, :, :3] += cloth[:, :, None] * np.array([-12, 12, 6])
    return Image.fromarray(np.rint(pixels).clip(0, 255).astype(np.uint8))


def import_floor_keys(paths):
    # Authoring inputs have three front/side and three rear views. Reflect the
    # two profiles and front diagonals to match the standing turntable convention.
    view_map = ((0, False), (1, False), (2, False), (3, False),
                (4, False), (5, False), (2, True), (1, True))
    keys = Image.new('RGBA', (2 * CELL, 8 * CELL))
    for key, path in enumerate(paths):
        raw = Image.open(path).convert('RGBA')
        for row, (idx, mirror) in enumerate(view_map):
            c, r = idx % 3, idx // 3
            region = raw.crop((c * raw.width // 3, r * raw.height // 2,
                               (c + 1) * raw.width // 3, (r + 1) * raw.height // 2))
            a = region.getchannel('A')
            box = a.point(lambda v: 255 if v >= 32 else 0).getbbox()
            region = region.crop(box)
            if mirror:
                region = ImageOps.mirror(region)
            width = (68, 68, 64, 65, 65, 65, 64, 68)[row] + key * 5
            height = round(width * region.height / region.width)
            region = match_floor_cloth(region.resize((width, height), Image.Resampling.LANCZOS))
            region.putalpha(region.getchannel('A').point(lambda v: 0 if v < 16 else v))
            keys.alpha_composite(region, (key * CELL + (CELL - width) // 2,
                                          row * CELL + SOLE - height))
    keys.save(ROOT / 'fall-keys.png', optimize=True)


def cell(sheet, column, row):
    return sheet.crop((column * CELL, row * CELL, (column + 1) * CELL, (row + 1) * CELL))


def main():
    if len(sys.argv) == 3:
        import_floor_keys(sys.argv[1:])
    idle = Image.open(ROOT / 'turnaround.png').convert('RGBA')
    keys = Image.open(ROOT / 'fall-keys.png').convert('RGBA')
    for clip in ('hurt', 'dash', 'death'):
        sheet = Image.new('RGBA', (8 * CELL, 8 * CELL))
        for row in range(8):
            source = cell(idle, row, 0)
            for index in range(8):
                if index == 0 or index == 7 and clip != 'death':
                    pose = source
                elif clip == 'death':
                    pose = fall(source, row, index, cell(keys, 0, row), cell(keys, 1, row))
                else:
                    pose = (hurt if clip == 'hurt' else dash)(source, row, index)
                sheet.paste(pose, (index * CELL, row * CELL))
        sheet.save(ROOT / (clip + '.png'), optimize=True)


if __name__ == '__main__':
    main()
