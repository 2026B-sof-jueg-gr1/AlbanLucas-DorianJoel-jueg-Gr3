"""
build_32bit_tiles_and_entities.py
Generates true 32-bit high-detail pixel art assets at 2x native density:
  - 12 stage tiles at 64x64 px (rendered at 0.5x = 32x32 world units on 1280x720 HD canvas)
  - 32-bit Jaguar Guardian Boss spritesheet (192x128 per frame, 10 frames) + 96x96 portrait
  - 32-bit Enemies (bat 64x64, spider 72x56, sentinel 96x96, guardian 96x96)
"""

import os
import math
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TILES_DIR = os.path.join(ROOT, "assets", "32bit", "tiles")
SPRITES_DIR = os.path.join(ROOT, "assets", "32bit", "sprites")
PORTRAITS_DIR = os.path.join(ROOT, "assets", "32bit", "portraits")
os.makedirs(TILES_DIR, exist_ok=True)
os.makedirs(SPRITES_DIR, exist_ok=True)
os.makedirs(PORTRAITS_DIR, exist_ok=True)

BAYER4 = (
    np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float32)
    / 16.0
    - 0.5
)


def tile_noise(h, w, fx=4, fy=4, octaves=3, seed=1):
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 1.0
    norm = 0.0
    yy = np.linspace(0, 1, h, endpoint=False)[:, None]
    xx = np.linspace(0, 1, w, endpoint=False)[None, :]
    for o in range(octaves):
        fxi = max(2, fx * (2 ** o))
        fyi = max(2, fy * (2 ** o))
        g = rng.random((fyi, fxi)).astype(np.float32)
        gx, gy = xx * fxi, yy * fyi
        x0 = np.floor(gx).astype(np.int32) % fxi
        x1 = (x0 + 1) % fxi
        y0 = np.floor(gy).astype(np.int32) % fyi
        y1 = (y0 + 1) % fyi
        tx = gx - np.floor(gx)
        ty = gy - np.floor(gy)
        sx = tx * tx * (3 - 2 * tx)
        sy = ty * ty * (3 - 2 * ty)
        v = (g[y0, x0] * (1 - sx) + g[y0, x1] * sx) * (1 - sy) + (g[y1, x0] * (1 - sx) + g[y1, x1] * sx) * sy
        acc += v * amp
        norm += amp
        amp *= 0.5
    return acc / norm


def ramp_shade(val, stops):
    h, w = val.shape
    bayer = np.tile(BAYER4, (h // 4 + 1, w // 4 + 1))[:h, :w]
    n = len(stops) - 1
    t = np.clip(val + bayer * (0.4 / n), 0.0, 0.9999) * n
    idx = np.floor(t).astype(np.int32)
    f = (t - idx)[:, :, None]
    p = np.array(stops, dtype=np.float32)
    return np.clip(p[idx] * (1 - f) + p[np.minimum(idx + 1, n)] * f, 0, 255).astype(np.uint8)


def bevel_block_heightmap(size=64, bricks=None):
    """Generates a heightmap for multi-brick stone masonry with deep mortar seams and beveled edges."""
    hmap = np.ones((size, size), dtype=np.float32) * 0.65
    if bricks is None:
        # 3 staggered courses of carved stone blocks
        bricks = [
            (0, 0, 32, 21), (32, 0, 64, 21),
            (0, 21, 16, 43), (16, 21, 48, 43), (48, 21, 64, 43),
            (0, 43, 36, 64), (36, 43, 64, 64),
        ]
    for x0, y0, x1, y1 in bricks:
        for y in range(y0, y1):
            for x in range(x0, x1):
                dl = x - x0
                dr = x1 - 1 - x
                dt = y - y0
                db = y1 - 1 - y
                edge = min(dl, dr, dt, db)
                if edge == 0:
                    hmap[y, x] = 0.08  # Deep carved mortar seam
                elif edge == 1:
                    hmap[y, x] = 0.34
                elif edge <= 3:
                    # Directional bevel: top/left catches light, bottom/right shadows!
                    bevel = 0.58 + (0.24 if dt <= 3 or dl <= 3 else -0.22)
                    hmap[y, x] = bevel
                else:
                    hmap[y, x] = 0.64
    return hmap


def normal_lit_masonry(size, bricks, palette, seed=10, top_rim_rgb=None):
    """Normal-mapped + noise-weathered 32-bit masonry block texture."""
    hmap = bevel_block_heightmap(size, bricks)
    n1 = tile_noise(size, size, 6, 6, 3, seed=seed)
    n2 = tile_noise(size, size, 16, 16, 2, seed=seed + 50)
    hmap_noisy = np.clip(hmap + (n1 - 0.5) * 0.24 + (n2 - 0.5) * 0.12, 0.0, 1.0)
    # Surface gradient -> directional light from top-left (-0.7, -0.7, 0.6)
    gy, gx = np.gradient(hmap_noisy)
    lit = np.clip(hmap_noisy * 0.72 - gx * 1.15 - gy * 1.35 + 0.14, 0.02, 0.99)
    rgb = ramp_shade(lit, palette)
    rgba = np.zeros((size, size, 4), dtype=np.uint8)
    rgba[:, :, :3] = rgb
    rgba[:, :, 3] = 255
    if top_rim_rgb is not None:
        rgba[0, :, :3] = (10, 12, 18)
        rgba[1:3, :, :3] = top_rim_rgb
    return rgba


def save_tile(arr_or_im, name):
    im = Image.fromarray(arr_or_im, "RGBA") if isinstance(arr_or_im, np.ndarray) else arr_or_im
    out = os.path.join(TILES_DIR, f"{name}.png")
    im.save(out, optimize=True)
    return im


def generate_all_32bit_tiles():
    S = 64
    cave_pal = [(9, 13, 22), (22, 31, 46), (40, 54, 74), (66, 86, 108), (104, 126, 144)]
    moss_pal = [(8, 28, 26), (16, 66, 54), (26, 122, 92), (56, 188, 144), (138, 248, 222)]
    mega_pal = [(12, 16, 26), (30, 40, 58), (54, 70, 92), (96, 114, 132), (162, 166, 154)]
    gold_pal = [(38, 22, 10), (110, 68, 22), (184, 128, 40), (238, 188, 72), (255, 244, 168)]
    alex_pal = [(34, 20, 18), (82, 50, 38), (138, 92, 64), (196, 146, 102), (242, 204, 152)]

    # 1. tile_cave_rock (2)
    rock = normal_lit_masonry(S, None, cave_pal, seed=11)
    save_tile(rock, "tile_cave_rock")

    # 2. tile_cave_rock_b (2b — glowing Orichalcum & Cyan circuit fissure inlaid into rock!)
    rock_b = normal_lit_masonry(S, None, cave_pal, seed=12)
    im_rb = Image.fromarray(rock_b, "RGBA")
    d = ImageDraw.Draw(im_rb, "RGBA")
    d.rectangle([22, 0, 42, 64], fill=(10, 16, 26, 255), outline=(6, 8, 14, 255))
    d.rectangle([24, 0, 40, 64], fill=(22, 34, 50, 255))
    d.rectangle([29, 0, 35, 64], fill=(16, 114, 126, 255))
    d.rectangle([31, 0, 33, 64], fill=(0, 245, 212, 255))
    for gy in [12, 32, 52]:
        d.rectangle([23, gy - 3, 41, gy + 3], fill=(176, 124, 40, 255), outline=(10, 10, 16, 255))
        d.rectangle([29, gy - 1, 35, gy + 1], fill=(255, 234, 142, 255))
    save_tile(im_rb, "tile_cave_rock_b")

    # 3. tile_moss_top (1 — Cavern stone topped with lush 32-bit bioluminescent Amazonian moss!)
    moss_base = normal_lit_masonry(S, None, cave_pal, seed=13)
    n_moss = tile_noise(S, S, 8, 8, 3, seed=14)
    for x in range(S):
        depth = int(14 + 6 * math.sin(x * 2 * math.pi / S * 2) + 4 * math.cos(x * 2 * math.pi / S * 5) + n_moss[8, x] * 7)
        for y in range(depth):
            t = 1.0 - y / float(max(1, depth))
            val = np.clip(0.28 + t * 0.62 + (n_moss[y, x] - 0.5) * 0.35, 0.0, 0.99)
            idx = int(val * 4)
            moss_base[y, x, :3] = moss_pal[idx]
        # Crisp dark outline under hanging moss fronds + bright bioluminescent top rim!
        if depth < S:
            moss_base[depth, x, :3] = (8, 14, 20)
        moss_base[0, x, :3] = (10, 24, 26)
        moss_base[1, x, :3] = (118, 248, 224) if (x % 3 != 0) else (62, 212, 178)
        moss_base[2, x, :3] = (54, 188, 146)
    save_tile(moss_base, "tile_moss_top")

    # 4. tile_wall_grip (3 — High-contrast 32-bit Bronze-Obsidian Wall-Run traction panel!)
    wg = normal_lit_masonry(S, [(0, 0, 64, 64)], [(12, 16, 26), (26, 34, 48), (46, 56, 74), (72, 84, 102)], seed=15)
    im_wg = Image.fromarray(wg, "RGBA")
    d = ImageDraw.Draw(im_wg, "RGBA")
    # Heavy gleaming Orichalcum traction rails on BOTH left & right faces (clear Wall-Run signifier!)
    for sx in [0, S - 10]:
        d.rectangle([sx, 0, sx + 9, S - 1], fill=(176, 122, 38, 255), outline=(10, 10, 16, 255))
        d.rectangle([sx + 2, 0, sx + 5, S - 1], fill=(242, 194, 78, 255))
        d.rectangle([sx + 3, 0, sx + 4, S - 1], fill=(255, 246, 180, 255))
        for ry in range(4, S, 12):
            d.rectangle([sx + 1, ry, sx + 8, ry + 3], fill=(94, 56, 18, 255))
    # Embossed golden upward chevron grips in center!
    for cy in [16, 36, 56]:
        d.line([(20, cy + 6), (32, cy - 4), (44, cy + 6)], fill=(10, 10, 16, 255), width=6)
        d.line([(20, cy + 6), (32, cy - 4), (44, cy + 6)], fill=(232, 178, 64, 255), width=3)
        d.line([(24, cy + 4), (32, cy - 3), (40, cy + 4)], fill=(255, 244, 172, 255), width=1)
    save_tile(im_wg, "tile_wall_grip")

    # 5. tile_megalith_top (4 — Ornate 32-bit Atlantean Orichalcum Temple Floor Slab!)
    mt = normal_lit_masonry(S, [(0, 0, 64, 18), (0, 18, 32, 64), (32, 18, 64, 64)], mega_pal, seed=16)
    im_mt = Image.fromarray(mt, "RGBA")
    d = ImageDraw.Draw(im_mt, "RGBA")
    # Burnished golden Orichalcum cornice top strip with Greek-Shuar meander motif!
    d.rectangle([0, 0, 63, 15], fill=(168, 114, 36, 255), outline=(10, 10, 16, 255))
    d.rectangle([0, 1, 63, 4], fill=(255, 236, 146, 255))
    d.rectangle([0, 5, 63, 12], fill=(214, 158, 52, 255))
    for gx in range(2, 62, 16):
        d.rectangle([gx, 6, gx + 10, 11], outline=(82, 46, 14, 255), width=2)
        d.rectangle([gx + 4, 8, gx + 6, 9], fill=(0, 245, 212, 255))
    d.line([(0, 15), (63, 15)], fill=(10, 10, 16, 255), width=2)
    save_tile(im_mt, "tile_megalith_top")

    # 6. tile_megalith_fill (5) & tile_megalith_fill_b (5b)
    mf = normal_lit_masonry(S, [(0, 0, 32, 32), (32, 0, 64, 32), (0, 32, 64, 64)], mega_pal, seed=17)
    im_mf = Image.fromarray(mf, "RGBA")
    d = ImageDraw.Draw(im_mf, "RGBA")
    for rx, ry in [(6, 6), (26, 6), (38, 6), (58, 6), (6, 38), (58, 38)]:
        d.ellipse([rx - 2, ry - 2, rx + 2, ry + 2], fill=(208, 156, 56, 255), outline=(10, 12, 18, 255))
    save_tile(im_mf, "tile_megalith_fill")

    im_mfb = im_mf.copy()
    d = ImageDraw.Draw(im_mfb, "RGBA")
    d.rectangle([20, 0, 44, 63], fill=(12, 18, 30, 255), outline=(188, 136, 46, 255), width=2)
    d.rectangle([28, 0, 36, 63], fill=(16, 118, 132, 255))
    d.rectangle([30, 0, 34, 63], fill=(0, 245, 212, 255))
    d.rectangle([31, 0, 32, 63], fill=(228, 255, 252, 255))
    save_tile(im_mfb, "tile_megalith_fill_b")

    # 7. tile_megalith_wall (6 — Golden Bronze Ribbed Wall-Run Panel for Level 1-2!)
    mw = normal_lit_masonry(S, [(0, 0, 64, 64)], gold_pal, seed=18)
    im_mw = Image.fromarray(mw, "RGBA")
    d = ImageDraw.Draw(im_mw, "RGBA")
    d.rectangle([12, 0, 52, 63], fill=(22, 30, 44, 255), outline=(10, 10, 16, 255), width=2)
    for gy in range(6, 62, 14):
        d.rectangle([15, gy, 49, gy + 6], fill=(214, 158, 52, 255), outline=(10, 10, 16, 255))
        d.line([(16, gy + 1), (48, gy + 1)], fill=(255, 242, 164, 255), width=1)
        d.rectangle([28, gy + 2, 36, gy + 4], fill=(0, 245, 212, 255))
    save_tile(im_mw, "tile_megalith_wall")

    # 8 & 9. tile_spikes_up (7) & tile_spikes_down (8) — Faceted 32-bit metallic-obsidian hazard spikes!
    im_su = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im_su, "RGBA")
    # Heavy bronze base plate
    d.rectangle([0, S - 10, S - 1, S - 1], fill=(116, 72, 28, 255), outline=(10, 10, 16, 255))
    d.line([(1, S - 9), (S - 2, S - 9)], fill=(238, 184, 72, 255), width=2)
    for sx in [8, 24, 40, 56]:
        # Left bright metallic facet + right dark obsidian facet
        d.polygon([(sx - 8, S - 9), (sx, 12), (sx, S - 9)], fill=(198, 212, 228, 255), outline=(10, 10, 16, 255))
        d.polygon([(sx, 12), (sx + 8, S - 9), (sx, S - 9)], fill=(54, 68, 86, 255), outline=(10, 10, 16, 255))
        d.line([(sx - 1, 14), (sx - 1, S - 10)], fill=(255, 255, 255, 255), width=1)
        # Crimson danger glow glint near tip
        d.polygon([(sx - 3, 24), (sx, 13), (sx + 3, 24)], fill=(232, 62, 54, 235))
        d.point((sx, 14), fill=(255, 242, 198, 255))
    save_tile(im_su, "tile_spikes_up")
    save_tile(im_su.transpose(Image.Transpose.FLIP_TOP_BOTTOM), "tile_spikes_down")

    # 10 & 11. tile_alex_top (9) & tile_alex_fill (10) — Warm 32-bit Carved Alexandrian Marble Flagstones!
    at = normal_lit_masonry(S, [(0, 0, 64, 16), (0, 16, 32, 40), (32, 16, 64, 40), (0, 40, 20, 64), (20, 40, 52, 64), (52, 40, 64, 64)], alex_pal, seed=19)
    im_at = Image.fromarray(at, "RGBA")
    d = ImageDraw.Draw(im_at, "RGBA")
    # Gilded Alexandrian marble top trim warmed by firelight!
    d.rectangle([0, 0, 63, 13], fill=(214, 162, 108, 255), outline=(22, 12, 14, 255))
    d.line([(0, 1), (63, 1)], fill=(255, 234, 178, 255), width=2)
    d.line([(0, 12), (63, 12)], fill=(122, 66, 38, 255), width=2)
    for gx in range(4, 60, 16):
        d.rectangle([gx, 4, gx + 8, 9], fill=(188, 126, 46, 255), outline=(64, 32, 18, 255))
    save_tile(im_at, "tile_alex_top")

    af = normal_lit_masonry(S, None, alex_pal, seed=20)
    save_tile(af, "tile_alex_fill")
    print("Generated all 12 crisp 64x64 32-bit stage tiles!")


# =============================================================================
# 32-BIT JAGUAR GUARDIAN BOSS (192x128 x 10 frames) + PORTRAIT
# =============================================================================
def generate_32bit_jaguar_boss():
    FW, FH = 192, 128
    sheet = Image.new("RGBA", (FW * 10, FH), (0, 0, 0, 0))

    def draw_jaguar_frame(pose_idx):
        fr = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        d = ImageDraw.Draw(fr, "RGBA")

        # Pose parameters (0-1 idle, 2-4 run, 5 windup, 6 leap, 7 slash, 8 roar, 9 noble bow)
        body_y = 66
        head_x, head_y = 136, 48
        body_tilt = 0
        tail_lift = 0
        slash_fx = False
        roar_fx = False
        bow = False

        if pose_idx == 1:
            body_y = 68; head_y = 50; tail_lift = 6
        elif pose_idx in (2, 3, 4):
            body_y = 60 - (pose_idx == 3) * 6
            head_x = 144; head_y = 44 - (pose_idx == 3) * 4
            tail_lift = -10 + (pose_idx - 2) * 8
        elif pose_idx == 5:  # Windup crouch
            body_y = 78; head_x = 128; head_y = 62; tail_lift = 18
        elif pose_idx == 6:  # Airborne leap
            body_y = 48; head_x = 152; head_y = 32; tail_lift = -18
        elif pose_idx == 7:  # Golden claw slash
            body_y = 62; head_x = 148; head_y = 46; slash_fx = True
        elif pose_idx == 8:  # Seismic roar
            body_y = 56; head_x = 138; head_y = 30; roar_fx = True
        elif pose_idx == 9:  # Noble submission bow
            body_y = 82; head_x = 142; head_y = 84; bow = True

        # Color palettes (32-bit rich golden amber fur + obsidian rosettes + gleaming Orichalcum armor!)
        outline = (12, 10, 16, 255)
        fur_dark = (118, 66, 16, 255)
        fur_mid = (196, 126, 34, 255)
        fur_hi = (242, 184, 68, 255)
        fur_belly = (248, 218, 146, 255)
        rosette = (38, 20, 10, 255)
        gold_hi = (255, 240, 156, 255)
        gold_mid = (224, 164, 48, 255)
        cyan = (0, 245, 212, 255)

        # 1. Sweeping muscular tail behind body
        tx0, ty0 = 56, body_y + 4
        tpts = [
            (tx0, ty0),
            (tx0 - 20, ty0 - 6 + tail_lift // 2),
            (tx0 - 38, ty0 - 20 + tail_lift),
            (tx0 - 44, ty0 - 34 + tail_lift),
        ]
        d.line(tpts, fill=outline, width=13)
        d.line(tpts, fill=fur_mid, width=9)
        d.line([(p[0], p[1] - 2) for p in tpts], fill=fur_hi, width=3)
        # Golden tail-tip ring
        d.ellipse([tpts[-1][0] - 6, tpts[-1][1] - 6, tpts[-1][0] + 6, tpts[-1][1] + 6], fill=rosette, outline=outline)

        # 2. Back Legs (muscular haunches & paws)
        leg_spread = [-18, -14, -26, 4, 22, -20, -34, -22, -16, -22][pose_idx]
        front_spread = [14, 16, 28, -4, -18, 6, 34, 36, 12, 26][pose_idx]
        foot_y = 118 if pose_idx != 6 else 96

        def draw_leg(hip_x, hip_y, paw_x, paw_y, dark_tone=False):
            col_m = fur_dark if dark_tone else fur_mid
            col_h = fur_mid if dark_tone else fur_hi
            knee_x = (hip_x + paw_x) // 2 + (8 if paw_x > hip_x else -6)
            knee_y = (hip_y + paw_y) // 2
            d.line([(hip_x, hip_y), (knee_x, knee_y), (paw_x, paw_y)], fill=outline, width=22)
            d.line([(hip_x, hip_y), (knee_x, knee_y), (paw_x, paw_y)], fill=col_m, width=16)
            d.line([(hip_x + 2, hip_y - 2), (knee_x + 2, knee_y - 2), (paw_x + 2, paw_y - 2)], fill=col_h, width=6)
            # Golden ankle greave bracer!
            d.rectangle([paw_x - 10, paw_y - 12, paw_x + 10, paw_y - 3], fill=gold_mid, outline=outline, width=2)
            d.line([(paw_x - 8, paw_y - 10), (paw_x + 8, paw_y - 10)], fill=gold_hi, width=2)
            # Sculpted paw & white claws
            d.ellipse([paw_x - 12, paw_y - 6, paw_x + 14, paw_y + 6], fill=col_m, outline=outline, width=2)
            for cx0 in [paw_x + 8, paw_x + 12]:
                d.polygon([(cx0, paw_y + 1), (cx0 + 6, paw_y + 4), (cx0, paw_y + 5)], fill=(255, 252, 240, 255))

        draw_leg(66, body_y + 12, 54 + leg_spread // 2, foot_y, dark_tone=True)
        draw_leg(118, body_y + 10, 128 + front_spread // 2, foot_y, dark_tone=True)

        # 3. Powerful 32-Bit Muscular Jaguar Torso
        d.ellipse([48, body_y - 22, 138, body_y + 26], fill=fur_mid, outline=outline, width=3)
        # Upper sunlit golden back contour
        d.chord([52, body_y - 20, 134, body_y + 12], 180, 360, fill=fur_hi)
        # Cream belly contour
        d.chord([58, body_y - 2, 128, body_y + 24], 0, 180, fill=fur_belly)
        # Authentic Jaguar rosettes across flank!
        for rx, ry in [(68, body_y - 4), (86, body_y - 10), (104, body_y - 4), (78, body_y + 8), (96, body_y + 6), (114, body_y - 8)]:
            d.ellipse([rx - 5, ry - 4, rx + 5, ry + 4], fill=rosette)
            d.ellipse([rx - 2, ry - 2, rx + 2, ry + 2], fill=fur_dark)

        # Sacred Golden Fleece Ceremonial Mantle & Orichalcum Sun Collar across shoulders!
        d.polygon(
            [(94, body_y - 24), (132, body_y - 18), (138, body_y + 6), (112, body_y + 16), (88, body_y + 2)],
            fill=gold_mid,
            outline=outline,
        )
        d.polygon([(98, body_y - 21), (128, body_y - 16), (130, body_y - 4), (96, body_y - 6)], fill=gold_hi)
        # Glowing turquoise Orichalcum gem on shoulder plate
        d.ellipse([114, body_y - 8, 126, body_y + 4], fill=cyan, outline=outline, width=2)
        d.ellipse([117, body_y - 5, 121, body_y - 1], fill=(240, 255, 255, 255))

        # 4. Foreground Legs (crisp bright lighting)
        draw_leg(62, body_y + 14, 62 + leg_spread, foot_y, dark_tone=False)
        if slash_fx:
            draw_leg(124, body_y + 8, 166, body_y + 4, dark_tone=False)
        else:
            draw_leg(122, body_y + 10, 134 + front_spread, foot_y, dark_tone=False)

        # 5. Sculpted 32-Bit Jaguar Head, Ears, Shuar Sun Crown & Glowing Emerald-Gold Eyes!
        hx, hy = head_x, head_y
        # Pointed ears
        d.polygon([(hx - 18, hy - 14), (hx - 24, hy - 30), (hx - 6, hy - 20)], fill=fur_mid, outline=outline)
        d.polygon([(hx + 2, hy - 16), (hx + 10, hy - 30), (hx + 16, hy - 16)], fill=fur_hi, outline=outline)
        # Cranium & jaw
        d.ellipse([hx - 22, hy - 20, hx + 22, hy + 18], fill=fur_mid, outline=outline, width=3)
        d.chord([hx - 18, hy - 18, hx + 18, hy + 4], 180, 360, fill=fur_hi)
        # Muzzle & roaring/bowing jaw
        jaw_open = 10 if (roar_fx or slash_fx) else (2 if not bow else 0)
        d.ellipse([hx + 6, hy - 4, hx + 28, hy + 12], fill=fur_belly, outline=outline, width=2)
        if jaw_open > 3:
            d.polygon([(hx + 8, hy + 8), (hx + 26, hy + 10), (hx + 22, hy + 22), (hx + 6, hy + 18)], fill=(128, 22, 32, 255), outline=outline)
            # Razor white fangs!
            d.polygon([(hx + 12, hy + 8), (hx + 16, hy + 8), (hx + 14, hy + 16)], fill=(255, 255, 255, 255))
            d.polygon([(hx + 20, hy + 8), (hx + 24, hy + 8), (hx + 22, hy + 16)], fill=(255, 255, 255, 255))
        # Dark nose
        d.polygon([(hx + 22, hy - 2), (hx + 28, hy + 1), (hx + 23, hy + 5)], fill=(28, 14, 12, 255))
        # Shuar Golden Sun Diadem on forehead
        d.polygon([(hx - 4, hy - 18), (hx + 6, hy - 18), (hx + 3, hy - 6), (hx - 1, hy - 6)], fill=gold_hi, outline=outline)
        d.rectangle([hx, hy - 14, hx + 2, hy - 10], fill=cyan)
        # Fierce glowing emerald-gold eyes (serene closed bow on frame 9!)
        if bow:
            d.line([(hx + 4, hy - 2), (hx + 14, hy + 1)], fill=outline, width=3)
        else:
            d.polygon([(hx + 2, hy - 6), (hx + 16, hy - 3), (hx + 13, hy + 2), (hx + 4, hy)], fill=outline)
            d.polygon([(hx + 4, hy - 5), (hx + 14, hy - 3), (hx + 11, hy + 1)], fill=(255, 232, 108, 255))
            d.rectangle([hx + 8, hy - 4, hx + 11, hy - 1], fill=cyan)

        # 6. Slash & Roar 32-Bit Energy VFX
        if slash_fx:
            for k in range(3):
                oy = -10 + k * 10
                d.arc([132, body_y - 34 + oy, 190, body_y + 34 + oy], -65, 65, fill=(255, 224, 112, 240), width=4)
                d.arc([136, body_y - 30 + oy, 188, body_y + 30 + oy], -55, 55, fill=(255, 255, 240, 255), width=2)
        if roar_fx:
            for r in [24, 38]:
                d.ellipse([hx + 14 - r, hy + 6 - r, hx + 14 + r, hy + 6 + r], outline=(255, 218, 92, 190), width=3)

        return fr

    for idx in range(10):
        sheet.alpha_composite(draw_jaguar_frame(idx), (idx * FW, 0))

    out_boss = os.path.join(SPRITES_DIR, "boss_jaguar.png")
    sheet.save(out_boss, optimize=True)
    print(f"Saved 32-bit Jaguar Boss sheet: {out_boss} ({sheet.size[0]}x{sheet.size[1]})")

    # Also build crisp 96x96 Jaguar Boss Dialogue Portrait from Frame 0 head!
    head_crop = draw_jaguar_frame(0).crop((98, 12, 180, 94))
    p_bg = Image.new("RGBA", (96, 96), (14, 28, 26, 255))
    d = ImageDraw.Draw(p_bg, "RGBA")
    for y in range(96):
        d.line([(0, y), (95, y)], fill=(10 + y // 6, 28 + y // 5, 24 + y // 8, 255))
    hc_res = head_crop.resize((86, 86), Image.Resampling.NEAREST)
    p_bg.alpha_composite(hc_res, (5, 6))
    p_bg.save(os.path.join(PORTRAITS_DIR, "portrait_jaguar.png"))


# =============================================================================
# 32-BIT ENEMIES (2x Native Density: Bat 64x64, Spider 72x56, Sentinel 96x96, Guardian 96x96)
# =============================================================================
def generate_32bit_enemies():
    outline = (10, 10, 18, 255)

    # 1. Bioluminescent Bat (64x64 x 4 frames)
    bat = Image.new("RGBA", (64 * 4, 64), (0, 0, 0, 0))
    for f in range(4):
        d = ImageDraw.Draw(bat, "RGBA")
        ox = f * 64 + 32
        cy = 34 + (0 if f == 0 else -4 if f == 1 else 3 if f == 2 else 6)
        wing_y = [-16, 4, 16, -20][f]
        # Layered sculpted veined wings
        for side in (-1, 1):
            pts = [
                (ox + side * 6, cy - 2),
                (ox + side * 26, cy + wing_y - 4),
                (ox + side * 29, cy + wing_y + 10),
                (ox + side * 18, cy + wing_y // 2 + 8),
                (ox + side * 12, cy + 10),
            ]
            d.polygon(pts, fill=(36, 28, 62, 255), outline=outline)
            d.line([(ox + side * 7, cy - 1), (ox + side * 24, cy + wing_y - 2)], fill=(96, 82, 148, 255), width=2)
            d.line([(ox + side * 12, cy + 2), (ox + side * 22, cy + wing_y + 6)], fill=(0, 224, 198, 215), width=1)
        # Furry torso & pointed ears
        d.polygon([(ox - 8, cy - 8), (ox - 11, cy - 19), (ox - 2, cy - 11)], fill=(54, 42, 86, 255), outline=outline)
        d.polygon([(ox + 8, cy - 8), (ox + 11, cy - 19), (ox + 2, cy - 11)], fill=(54, 42, 86, 255), outline=outline)
        d.ellipse([ox - 10, cy - 10, ox + 10, cy + 12], fill=(48, 38, 78, 255), outline=outline, width=2)
        d.ellipse([ox - 6, cy - 6, ox + 6, cy + 6], fill=(78, 64, 118, 255))
        # Glowing bioluminescent sonar eyes + tiny white fangs
        d.rectangle([ox - 5, cy - 3, ox - 2, cy], fill=(0, 245, 212, 255))
        d.rectangle([ox + 2, cy - 3, ox + 5, cy], fill=(0, 245, 212, 255))
        d.point((ox - 3, cy + 3), fill=(255, 255, 255, 255))
        d.point((ox + 3, cy + 3), fill=(255, 255, 255, 255))
    bat.save(os.path.join(SPRITES_DIR, "enemy_bat.png"), optimize=True)

    # 2. Coangos Armored Cavern Spider (72x56 x 4 frames)
    sp = Image.new("RGBA", (72 * 4, 56), (0, 0, 0, 0))
    for f in range(4):
        d = ImageDraw.Draw(sp, "RGBA")
        ox = f * 72 + 36
        cy = 32 - (4 if f == 3 else 0)
        # 4 pairs of segmented bronze-obsidian spider legs!
        for side in (-1, 1):
            for k in range(3):
                step_shift = ((f + k) % 2) * 5 - 2
                kx = ox + side * (16 + k * 5)
                ky = cy - 8 + k * 3
                fx = ox + side * (22 + k * 5) + step_shift
                fy = 50 - (6 if f == 3 else 0)
                d.line([(ox + side * 8, cy), (kx, ky), (fx, fy)], fill=outline, width=6)
                d.line([(ox + side * 8, cy), (kx, ky), (fx, fy)], fill=(64, 78, 96, 255), width=3)
                d.point((kx, ky - 1), fill=(0, 245, 212, 255))
        # Armored abdomen + crystal spine
        d.ellipse([ox - 20, cy - 14, ox + 6, cy + 10], fill=(32, 42, 58, 255), outline=outline, width=2)
        d.ellipse([ox - 16, cy - 11, ox + 2, cy + 2], fill=(56, 76, 98, 255))
        d.polygon([(ox - 12, cy - 8), (ox - 6, cy - 18), (ox, cy - 8)], fill=(0, 245, 212, 255), outline=outline)
        # Head & glowing crimson-gold eyes + mandibles
        d.ellipse([ox + 2, cy - 8, ox + 20, cy + 10], fill=(42, 54, 72, 255), outline=outline, width=2)
        for ex, ey in [(ox + 10, cy - 2), (ox + 15, cy - 3), (ox + 13, cy + 1)]:
            d.rectangle([ex, ey, ex + 2, ey + 2], fill=(255, 88, 62, 255))
        d.line([(ox + 18, cy + 4), (ox + 24, cy + 10)], fill=(238, 188, 72, 255), width=3)
    sp.save(os.path.join(SPRITES_DIR, "enemy_spider.png"), optimize=True)

    # 3. Orichalcum Ranged Sentinel (96x96 x 5 frames: 0-1 idle, 2 charge, 3 fire, 4 stun)
    sent = Image.new("RGBA", (96 * 5, 96), (0, 0, 0, 0))
    for f in range(5):
        d = ImageDraw.Draw(sent, "RGBA")
        ox = f * 96 + 48
        bob = -3 if f == 1 else (0 if f != 4 else 4)
        cy = 48 + bob
        # Floating carved obsidian & bronze wing-shields
        for side in (-1, 1):
            wx = ox + side * (22 + (4 if f == 2 else 0))
            d.polygon(
                [(wx, cy - 24), (wx + side * 14, cy - 10), (wx + side * 10, cy + 20), (wx - side * 4, cy + 12)],
                fill=(154, 106, 40, 255),
                outline=outline,
            )
            d.polygon([(wx + side * 2, cy - 18), (wx + side * 10, cy - 8), (wx + side * 7, cy + 12)], fill=(236, 184, 68, 255))
        # Central Atlantean monolith chassis
        d.polygon([(ox, cy - 34), (ox + 20, cy - 10), (ox + 16, cy + 26), (ox, cy + 36), (ox - 16, cy + 26), (ox - 20, cy - 10)], fill=(34, 46, 64, 255), outline=outline)
        d.polygon([(ox, cy - 28), (ox + 14, cy - 8), (ox + 11, cy + 20), (ox, cy + 28), (ox - 11, cy + 20), (ox - 14, cy - 8)], fill=(58, 76, 98, 255))
        # Golden trim ribs
        d.line([(ox - 16, cy - 10), (ox + 16, cy - 10)], fill=(236, 184, 68, 255), width=3)
        d.line([(ox - 14, cy + 16), (ox + 14, cy + 16)], fill=(236, 184, 68, 255), width=3)
        # Central glowing Orichalcum Eye / Cannon Core!
        core_col = (0, 245, 212, 255) if f in (0, 1) else (255, 224, 98, 255) if f == 2 else (255, 92, 62, 255) if f == 3 else (120, 134, 152, 255)
        r_core = 11 if f in (2, 3) else 8
        d.ellipse([ox - r_core - 2, cy - r_core - 2, ox + r_core + 2, cy + r_core + 2], fill=outline)
        d.ellipse([ox - r_core, cy - r_core, ox + r_core, cy + r_core], fill=core_col)
        d.ellipse([ox - 4, cy - 4, ox + 4, cy + 4], fill=(255, 255, 255, 255))
        if f == 2:
            d.ellipse([ox - 22, cy - 22, ox + 22, cy + 22], outline=(255, 226, 112, 210), width=2)
        elif f == 3:
            d.polygon([(ox + 14, cy - 8), (ox + 44, cy), (ox + 14, cy + 8)], fill=(255, 224, 112, 235))
    sent.save(os.path.join(SPRITES_DIR, "enemy_sentinel.png"), optimize=True)

    # 4. Melee Bronze Stone Guardian (96x96 x 4 frames: 0-1 walk, 2 attack cleave, 3 stun)
    guard = Image.new("RGBA", (96 * 4, 96), (0, 0, 0, 0))
    for f in range(4):
        d = ImageDraw.Draw(guard, "RGBA")
        ox = f * 96 + 44
        step = 6 if f == 1 else -4 if f == 0 else 8 if f == 2 else 0
        # Heavy armored greaves & boots
        d.rectangle([ox - 16 - step // 2, 64, ox - 2 - step // 2, 92], fill=(122, 82, 34, 255), outline=outline, width=2)
        d.rectangle([ox + 4 + step // 2, 64, ox + 18 + step // 2, 92], fill=(168, 118, 46, 255), outline=outline, width=2)
        # Massive Atlantean bronze-slate cuirass & shoulder pauldrons
        d.rectangle([ox - 18, 30, ox + 18, 66], fill=(46, 58, 74, 255), outline=outline, width=3)
        d.rectangle([ox - 14, 34, ox + 14, 52], fill=(186, 134, 48, 255), outline=outline, width=2)
        d.rectangle([ox - 10, 38, ox + 10, 44], fill=(246, 202, 88, 255))
        # Sculpted sentinel helm with glowing visor
        d.polygon([(ox - 12, 30), (ox - 10, 12), (ox, 6), (ox + 10, 12), (ox + 12, 30)], fill=(176, 126, 44, 255), outline=outline)
        d.rectangle([ox - 2, 18, ox + 10, 23], fill=outline)
        d.rectangle([ox + 1, 19, ox + 8, 22], fill=(0, 245, 212, 255) if f != 2 else (255, 108, 52, 255))
        # Heavy Golden Halberd (upright on walk, wide sweeping cleave on frame 2!)
        if f == 2:
            d.line([(ox + 6, 44), (ox + 46, 48)], fill=outline, width=7)
            d.line([(ox + 6, 44), (ox + 46, 48)], fill=(168, 112, 46, 255), width=3)
            d.polygon([(ox + 28, 30), (ox + 50, 44), (ox + 34, 66), (ox + 26, 52)], fill=(244, 198, 78, 255), outline=outline)
            d.arc([ox + 4, 14, ox + 52, 78], -70, 70, fill=(255, 236, 142, 220), width=4)
        else:
            d.line([(ox + 20, 10), (ox + 20, 88)], fill=outline, width=7)
            d.line([(ox + 20, 10), (ox + 20, 88)], fill=(154, 104, 42, 255), width=3)
            d.polygon([(ox + 20, 12), (ox + 36, 22), (ox + 32, 38), (ox + 20, 34)], fill=(232, 182, 68, 255), outline=outline)
            d.polygon([(ox + 22, 16), (ox + 33, 24), (ox + 29, 34)], fill=(255, 244, 168, 255))
    guard.save(os.path.join(SPRITES_DIR, "enemy_guardian.png"), optimize=True)
    print("Generated all 4 high-detail 32-bit enemy spritesheets!")


def main():
    generate_all_32bit_tiles()
    generate_32bit_jaguar_boss()
    generate_32bit_enemies()


if __name__ == "__main__":
    main()
