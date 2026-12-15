"""Bake the grimoire's eight grounded walk cycles from the painted turnarounds.

Run from any directory with Python, Pillow and numpy. All segmentation, material
and pose work happens here; the game consumes a single 96px-cell PNG atlas.
"""
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1] / 'assets/heroes/summoner/grimoire'
CELL = 96
SOLE = 87
Y, X = np.indices((CELL, CELL), dtype=float)
# The stitched hem is not horizontal. Trace the underside of each painted
# panel to keep its original outline when the two boots pass behind it.
HEMS = [
    [(26,74),(30,75),(36,76),(40,77),(44,75),(46,75),(48,74),(52,76),(55,77),(60,76),(66,74),(70,73)],
    [(26,73),(31,74),(36,76),(40,77),(45,75),(49,75),(51,77),(55,77),(61,76),(66,74),(70,73)],
    [(29,73),(36,75),(40,76),(43,77),(46,77),(48,78),(52,77),(59,76),(64,74),(70,73)],
    [(24,75),(31,75),(36,76),(43,77),(49,78),(51,76),(54,77),(60,76),(66,74),(69,74)],
    [(26,74),(31,75),(38,76),(45,77),(46,75),(48,73),(50,75),(52,77),(58,76),(65,75),(69,74)],
    [(26,74),(30,74),(35,76),(41,77),(44,76),(46,78),(52,77),(59,76),(64,75),(71,75)],
    [(24,74),(30,75),(36,76),(43,76),(49,77),(55,78),(58,76),(64,75),(69,73)],
    [(25,73),(30,74),(35,76),(40,77),(44,77),(46,75),(50,75),(55,77),(59,76),(64,74),(69,73)],
]
# (left shin, right shin, split, frontmost leg). Each profile has a largely
# occluded far boot; its complete silhouette is recovered from the near boot.
SHINS = [(38,55,47,1), (42,57,50,0), (46,53,49,1), (44,56,51,0),
         (40,56,48,1), (39,51,44,1), (43,50,47,0), (40,54,47,1)]
PROFILE_BOOT = {
    2: [(46,74),(60,74),(60,89),(42,89),(42,85),(43,83),(47,81)],
    6: [(38,74),(53,74),(53,81),(60,84),(60,89),(38,89)],
}
# Displacement measured at the feet in the screen plane, clockwise from front.
DIRECTIONS = [(0,1),(-.707,.707),(-1,0),(-.707,-.707),(0,-1),
              (.707,-.707),(1,0),(.707,.707)]


def smooth(value):
    t = np.clip(value, 0, 1)
    return t * t * (3 - 2*t)


def remap(layer, sx, sy):
    """Bilinear sample in premultiplied RGBA; dark outlines remain clean."""
    src = np.asarray(layer, dtype=float)
    src[:, :, :3] *= src[:, :, 3:4] / 255
    sx = np.clip(sx, 0, CELL-1); sy = np.clip(sy, 0, CELL-1)
    ix = sx.astype(int); iy = sy.astype(int)
    rx = (sx - ix)[..., None]; ry = (sy - iy)[..., None]
    ix1 = np.minimum(ix + 1, CELL-1); iy1 = np.minimum(iy + 1, CELL-1)
    top = src[iy, ix] * (1-rx) + src[iy, ix1] * rx
    bottom = src[iy1, ix] * (1-rx) + src[iy1, ix1] * rx
    sampled = top * (1-ry) + bottom * ry
    sampled[:, :, :3] *= 255 / np.maximum(1, sampled[:, :, 3:4])
    return Image.fromarray(np.uint8(np.clip(np.rint(sampled), 0, 255)))


def from_mask(image, mask):
    pixels = np.array(image)
    pixels[:, :, 3] *= mask
    return Image.fromarray(pixels)


def clothes_and_boots(image, row):
    left, right, split, near = SHINS[row]
    hem = np.interp(X[0], *zip(*HEMS[row]))
    coat = from_mask(image, Y <= hem)
    feet = from_mask(image, Y > hem)
    if row in PROFILE_BOOT:
        mask = Image.new('1', (CELL,CELL)); ImageDraw.Draw(mask).polygon(PROFILE_BOOT[row], fill=1)
        near_boot = from_mask(feet, np.asarray(mask))
        # Profile art shows less than half the far boot. Use matching leather
        # around the hidden heel, compress it in depth, and put it behind.
        ankles = (left, right)
        far_boot = remap(near_boot, (X - ankles[1-near]) / .90 + ankles[near], (Y-86)/.94+87)
        far = np.array(far_boot); far[:, :, :3] = np.rint(far[:, :, :3] * [.73,.75,.80])
        boots = [None,None]; boots[near] = near_boot; boots[1-near] = Image.fromarray(far)
    else:
        boots = [from_mask(feet, X < split), from_mask(feet, X >= split)]
    legs = []
    for i, (ankle, boot) in enumerate(zip((left,right), boots)):
        # These breeches sit behind the original scalloped hem. Their upper
        # length becomes visible during a long step and stays attached to hip.
        leg = Image.new('RGBA',(CELL,CELL)); brush = ImageDraw.Draw(leg)
        hip = round(ankle - (ankle-48)*.35)
        brush.polygon([(hip-4,63),(hip+4,63),(ankle+4,76),(ankle+4,80),
                       (ankle-4,80),(ankle-4,76)], fill='#241e23')
        brush.polygon([(hip-3,65),(hip+2,65),(ankle+3,75),(ankle+2,77),
                       (ankle-3,78)], fill='#3c2c2d')
        brush.line([(ankle-2,73),(ankle-2,75),(ankle,76)], fill='#50393a', width=1)
        leg.alpha_composite(boot)
        legs.append(leg)
    return coat, legs


def stride(row, frame):
    dx, dy = DIRECTIONS[row]
    theta = frame * pi / 4
    # The weight settles just after contact, then rises on the passing foot.
    down = (0, 1, 0, -1)[frame % 4]
    sway = round(.75*cos(theta - pi/4) * abs(dy))
    poses = []
    for side in range(2):
        angle = theta + side*pi
        advance = cos(angle)
        swing = max(0, -sin(angle))
        sweep = dx * 7.8 * advance
        if row in PROFILE_BOOT:
            # The feet overlap at rest in profile. Their animated steps pivot
            # around the same hip line, so both contacts have a full stride.
            left, right, _, _ = SHINS[row]
            sweep += ((left+right)/2 - (left,right)[side]) * .72
        depth = dy * 2.8 * advance
        lift = (4 + 1.5*abs(dx)) * swing
        knee = dx * (2.8*advance + 3.8*swing)
        pitch = dx * (.095*advance + .10*swing)
        poses.append((sweep, depth-lift, knee, pitch, .05*dy*advance))
    return poses, sway, down


def bend_leg(leg, ankle, pose, sway, down):
    sweep, foot_y, knee, pitch, depth_scale = pose
    # Plant, flex and swing. The two shin trajectories have opposite phases;
    # only the lifted foot can move forwards. The foot rolls from heel to toe.
    hip_to_knee = smooth((Y-63)/10)
    dy = down*(1-hip_to_knee) + foot_y*hip_to_knee
    # Invert the small local warp at the source ordinate. Two iterations keep
    # the high swing heel from being sampled out of the short shaft.
    sy = Y - dy
    for _ in range(2):
        k = smooth((sy-63)/10); s = smooth((sy-72)/12)
        dx = sway*(1-k) + knee*k*(1-s) + sweep*s
        dy = down*(1-k) + foot_y*k - pitch*(X-dx-ankle)*s
        sy = Y - dy
    sx = (X-dx-ankle)/(1+depth_scale*s) + ankle
    return remap(leg,sx,sy)


def walk_frame(row, frame, coat, legs):
    poses, sway, down = stride(row, frame)
    left, right, _, near = SHINS[row]
    painted = [bend_leg(leg, ankle, pose, sway, down)
               for leg,ankle,pose in zip(legs,(left,right),poses)]
    # Profiles and rear diagonals preserve anatomical depth. In a straight
    # front/back view the foot that advances toward camera has the foreground.
    if row in (0,4): near = int(poses[1][1] > poses[0][1])
    feet = Image.new('RGBA',(CELL,CELL))
    for i in (1-near,near): feet.alpha_composite(painted[i])
    alpha = np.asarray(feet)[:, :, 3]
    contact = int(np.nonzero(alpha > 128)[0].max())
    output = Image.new('RGBA',(CELL,CELL)); output.alpha_composite(feet,(0,SOLE-contact))
    # Countermotion in the coat dies out at the belt. The mask, book, hands
    # and shoulders share one integral-pixel translation for the entire pose.
    weight = smooth((X-left)/(right-left)); hem = smooth((Y-58)/19)
    tail_x = .23*((1-weight)*poses[0][0] + weight*poses[1][0])
    tail_y = .24*((1-weight)*poses[0][1] + weight*poses[1][1])
    lean = round(DIRECTIONS[row][0]) * (1-smooth((Y-58)/15))
    torso = remap(coat, X-sway*(1-hem)-hem*tail_x-lean,
                   Y-down*(1-hem)-hem*tail_y)
    output.alpha_composite(torso)
    return output


def main():
    source = Image.open(ROOT / 'turnaround.png').convert('RGBA')
    atlas = Image.new('RGBA',(CELL*8,CELL*8))
    assert source.size == (8*CELL,CELL)
    for row in range(8):
        cell = source.crop((row*CELL,0,(row+1)*CELL,CELL))
        coat, legs = clothes_and_boots(cell,row)
        for frame in range(8):
            atlas.paste(walk_frame(row,frame,coat,legs),(frame*CELL,row*CELL))
    atlas.save(ROOT / 'walk.png', optimize=True)


if __name__ == '__main__':
    main()
