"""Bake the page gestures and their emission points in 96-pixel game space.

Inputs are the two registered illustrations, turnaround.png and invocation.png.
The hat, mask, lower coat, and both boots keep the original silhouette. Only the
shoulders, sleeves, gloves and pages take part in the illustrated pose change.
Run from anywhere with Python, Pillow, NumPy and SciPy.
"""
from pathlib import Path
import json

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates
from scipy.spatial import Delaunay

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'assets/heroes/summoner/grimoire'
CELL = 96
ROWS = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE']
# Centre of the parchment and half the width of its visible page spread.
# From behind, the narrow exposed corner is the starting point of the gesture.
CLOSED = [(48,49,12),(37,49,10),(36,48,7),(28,47,5),
          (68,46,3),(67,47,5),(61,48,7),(55,49,10)]
OPEN = [(72,44,13),(20,44,12),(20,44,12),(25,45,11),
        (76,43,11),(71,45,11),(75,43,12),(75,43,12)]
# Eight presentation frames. Release is the first pixel of frame four (t=.5).
SPELLS = {
    'attack': ([0,-.17,.23,.70,1,.77,.26,0], [0,0,1,2,4,2,1,0]),
    'summon': ([0,.10,.39,.69,.78,.70,.32,0], [0,1,2,3,4,3,1,0]),
    'special': ([0,-.10,.25,.76,1,1,.48,0], [0,1,2,3,5,4,2,0]),
}
Y, X = np.indices((CELL, CELL))
GRID = np.column_stack((X.ravel(), Y.ravel()))


def sample(image, coordinates):
    """Interpolate premultiplied RGBA so dark edges cannot grow light halos."""
    array = np.array(image, dtype=float)
    array[:, :, :3] *= array[:, :, 3:4] / 255
    return np.dstack([map_coordinates(array[:, :, c], [coordinates[:,1], coordinates[:,0]],
                                      order=1, mode='constant').reshape(CELL,CELL)
                      for c in range(4)])


def rgba(pixels):
    pixels[:, :, :3] *= 255 / np.maximum(1, pixels[:, :, 3:4])
    pixels[pixels[:, :, 3] < 19] = 0
    return Image.fromarray(np.uint8(np.clip(pixels, 0, 255)), 'RGBA')


def gesture(base, peak, origin, destination, amount, exchange):
    if amount == 0:
        return base.copy(), origin[:2]
    bx, by, bw = origin
    ex, ey, ew = destination
    # The book spine and both corners travel with the two cuffs. Fixed pins
    # at shoulder height and at the belt prevent the torso following the book.
    fixed = [(x,y) for y in (0,32,63,95) for x in (0,24,48,72,95)]
    fixed += [(0,47),(95,47),(47,38),(46,57)]
    def handles(x, y, width):
        return [(x,y),(x-width,y-3),(x+width,y-2),(x-width*.7,y+6),(x+width*.65,y+6)]
    a = np.array(fixed + handles(bx,by,bw), dtype=float)
    b = np.array(fixed + handles(ex,ey,ew), dtype=float)
    between = a + (b-a)*amount
    mesh = Delaunay(between)
    which = mesh.find_simplex(GRID)
    matrix = mesh.transform[which]
    bary = np.einsum('ijk,ik->ij', matrix[:,:2,:], GRID-matrix[:,2,:])
    weights = np.column_stack((bary, 1-bary.sum(axis=1)))
    def warp(img, points):
        uv = np.einsum('ik,ikj->ij', weights, points[mesh.simplices[which]])
        return sample(img, uv)
    first = warp(base, a)
    if exchange:
        # Use the painted receiving sleeve once it comes out from the cloak.
        blend = np.clip((amount-.32)/.37, 0, 1)
        first = first*(1-blend) + warp(peak,b)*blend
    return rgba(first), (round(bx+(ex-bx)*amount), round(by+(ey-by)*amount))


def page_magic(image, point, frame, clip, energy, sign):
    if not energy:
        return
    x,y = point
    draw = ImageDraw.Draw(image)
    # A bent sheet and the fine ink crease turn at the gutter before release.
    if frame in (2,3,5):
        curl = sign*(2 + (frame==3)*2)
        draw.polygon([(x-2,y),(x+curl,y-2-energy),(x+curl+2,y-2),(x+1,y+1)],
                     fill='#d9c49a')
        draw.line([(x-2,y),(x+curl,y-2-energy)],fill='#fff0c1')
    draw.line([(x-2,y+1),(x,y-1),(x+2,y)],fill='#a1e2b9')
    draw.point((x,y),fill='#f0ffe0')
    if clip=='attack' or energy<2:
        return
    # The lens-shaped seal is compact for a familiar; the giant's invocation
    # writes a larger diamond with brass terminals above the same manuscript.
    radius = energy + (2 if clip=='special' else 0)
    cy = y-radius-2
    draw.line([(x-radius,cy),(x,cy-radius//2-1),(x+radius,cy),
               (x,cy+radius//2+1),(x-radius,cy)],fill='#83bb98',width=1)
    draw.point((x,cy),fill='#e1ffdc')
    if clip=='special' and energy>=3:
        for dx in (-radius-2,radius+2):
            draw.line([(x+dx,cy-1),(x+dx,cy+1)],fill='#ddba7a')
        draw.line([(x,cy-radius//2-4),(x,cy-radius//2-2)],fill='#e6edbf')


def main():
    rest = Image.open(ART/'turnaround.png').convert('RGBA')
    spell = Image.open(ART/'invocation.png').convert('RGBA')
    sockets = {clip:[] for clip in SPELLS}
    for clip, (poses, energy) in SPELLS.items():
        sheet = Image.new('RGBA',(8*CELL,8*CELL))
        for row, name in enumerate(ROWS):
            def cell(strip, index):
                return strip.crop((index*CELL,0,(index+1)*CELL,CELL))
            base=cell(rest,row)
            peak=cell(spell,{1:2,7:6}.get(row,row))
            if name=='N':
                peak=peak.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            # Keep the original head and the embroidered tails even at full extension.
            peak.paste(base.crop((0,0,96,39)),(0,0))
            peak.paste(base.crop((0,61,96,96)),(0,61))
            origin=CLOSED[row]
            dest=OPEN[row]
            if clip=='attack':
                # A quick ward flick: keep the grimoire cradled and present the page.
                reach=[(3,-3),(-4,-4),(-7,-3),(-6,-4),(5,-4),(6,-4),(7,-3),(4,-4)][row]
                dest=(origin[0]+reach[0],origin[1]+reach[1],origin[2]+2)
            points=[]
            for i, amount in enumerate(poses):
                img,point=gesture(base,peak,origin,dest,amount,clip!='attack')
                page_magic(img,point,i,clip,energy[i],-1 if name in ('W','NW','SW') else 1)
                points.append(list(point))
                sheet.paste(img,(i*CELL,row*CELL))
            sockets[clip].append(points)
        sheet.save(ART/(clip+'.png'),optimize=True)
    # Keep physics independent of image download/decode on a cold mobile start.
    output = '// Generated by tools/pack-summoner-spells.py. Coordinates are in the 96px cells.\n'
    output += 'export const BOOK_POINTS = '+json.dumps(sockets,separators=(',',':'))+';\n'
    output += 'export const REST_POINTS = '+json.dumps([v[:2] for v in CLOSED],separators=(',',':'))+';\n'
    (ROOT/'src/summoner-book.js').write_text(output)


if __name__=='__main__':
    main()
