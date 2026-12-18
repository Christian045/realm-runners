# Realm Runners character art standard

## Visual target

Retain the existing detailed steel-and-gold knight with red cape as the material/detail reference. Use one 96×96 logical cell, approximately 64–76 pixels of standing body height, an upper-left light source and a consistent elevated three-quarter camera. Individual weapons may occupy the remaining cell area; increase the common canvas for all clips if necessary instead of changing character scale.

Use dark colored outlines and small opaque pixel clusters, with three to five material values. Avoid blurred edges, resampling different classes to incompatible pixel densities, or bright outlines that hide the equipment. Skin, leather, steel and gold must share material ramps across classes. Preserve characteristic equipment rather than recoloring the same silhouette six times.

| Class | Identity and palette | Attack origin |
| --- | --- | --- |
| Knight | Closed steel helmet, restrained gold trim, red cape, one silver sword | Right-hand blade contact |
| Mage | Blue/violet robe with gold trim, fixed staff and crystal | Staff crystal |
| Summoner | Petrol travelling coat, ivory beak, brass lenses, open burgundy grimoire | Illuminated parchment under the turning page |
| Hunter | Green hood/cloak, brown leather, bow and close-range daggers | Arrow nock and string release |
| Glass cannon | Broad hat, dark leather, red cape, two-handed rifle | Barrel muzzle |
| Alchemist | Copper hair, brass goggles, teal scarf, leather apron and travelling still | Held flask centre at release |

## Atlas contract

All actors need N, NE, E, SE, S, SW, W and NW views. Do not mirror the right hand into the left hand, shields or asymmetrical straps. Idle, walk, attack, special, hurt, dash and death must share the same complete character identity. Cast and recovery can be named phases of an attack rather than duplicated clips. The knight needs three authored attacks.

The production atlas stores eight directional rows of torso, garment, upper arm, forearm, off arm, two legs and weapon. A connected-component index records the exact transparent source bounds; generated art is not assumed to follow a perfect grid. Runtime poses supply foot, pelvis, shoulder, hand and weapon-tip anchors. The same source parts are reused throughout each direction. Tests render on a padded 256×256 canvas and reject empty or clipped output. The artwork is sampled with smoothing disabled.

The event contract remains knight hit frame 3/8 for attack 1, 4/8 for attacks 2/3, and ranged release frame 3/6. Artwork may have additional presentation frames, but gameplay must continue to trigger exactly once at the same normalized time unless a separately tested balance change is intended.

## Summoner and familiars, 0.77.0

The summoner uses painted full-body sheets in `assets/heroes/summoner/grimoire/`. Each sheet contains eight frames per row in 96×96 cells. The rows run S, SW, W, NW, N, NE, E, SE. The sole anchor is (48, 88). Idle loads for the class card. Selecting the class also loads walk, attack, summon, special, dash, hurt and death.

Keep the gloves and grimoire together. The original ranged event at half duration samples frame index 4. The shot and both summoning links use the same local page coordinates as the artwork. When moving during an attack or special, the lower portion from row 70 follows the distance-based gait. Aiming back along the movement vector reverses the gait.

The production inputs are `turnaround.png`, `invocation.png` and `fall-keys.png`. Use the three `tools/pack-summoner-*.py` scripts with Pillow, NumPy and SciPy to rebuild the motion and action sheets. The spell packer also writes `src/summoner-book.js`. Commit the sheet and its page coordinates together.

For each familiar, motion, attack, appearance and disappearance use six frames in each of eight views. The directional appearance and disappearance strips are in `atlas.json` under `transitions`. The two ranged familiars use their own calibrated origins in `src/companion-emission.js`. Run `npm run test:summoner-browser` with Playwright Chromium installed and port 8000 free for the in-game gallery and combat checks.

## Alchemist, 0.78.0

The eight sheets in `assets/heroes/alchemist/apothecary/` use 96×96 cells and the same (48, 88) sole anchor and row order as the summoner. The hand, glove and flask follow one trajectory. The recipe chooses the liquid colour. Frame 4 of each zero-based throw hands the bottle to the projectile at the existing half-duration event. While aiming or throwing on the move, the gait continues below the apron.

Run `node tools/pack-alchemist.cjs` with Playwright Chromium installed to bake the sheets and `src/alchemist-grip.js` from the registered turn, bracing and fall keys. Commit the coordinates and pictures together. Run `npm run test:alchemist-browser` on a free port 8000 for coverage of all 512 cells and the two control schemes.

## Acceptance gate

Inspect every view and state both frame-by-frame and in motion. Reject changes that alter helmet, face, body/limb lengths, staff length, weapon grip or pixel density. Compare attack start/end against idle, and action transitions against walk. Ground contact should follow real distance traveled; robes must not swallow alternating boots. Whole-body rotation, shuffled walking frames, clipped legacy weapons, or pasted extra arms are not acceptable substitutes for new authored attacks.

Verify weapon tip/palm and visible projectile start together; test close targets, diagonals, captured mouse aim, touch aim and movement during windup. Check one callback under 120/60/30 FPS and a long update. Confirm event cancellation on death and save compatibility. Finish with desktop Chromium, WebKit touch layouts and a real iPhone check where available.
