"""
build_32bit_stages.py
Generates rich 32-bit Pixel Art Multi-Layer Parallax Stage Backgrounds (1024x720 seamless X)
matching the shading fidelity, metallic bronze/gold warmth, atmospheric depth, and crisp pixel
clusters of Drakon (Castlevania: Symphony of the Night / Mega Man X4 32-bit aesthetic).

Generates all 4 biomes with true multi-layer alpha depth:
  1. Cueva de los Tayos / Coangos (1-1): bg_cave_far, bg_conduits_far, bg_megalith_mid, bg_crystals_near, bg_fg_overhang
  2. El Archivo Metálico (1-2):          bg_archive_far, bg_archive_mid
  3. Santuario del Jaguar (1-3 Boss):    bg_boss_far, bg_boss_mid
  4. Alejandría en Llamas (Prólogo):     bg_alex_sky, bg_alex_city, bg_alex_mid, bg_alex_near
"""

import os
import math
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BG_DIR = os.path.join(ROOT, "assets", "32bit", "backgrounds")
os.makedirs(BG_DIR, exist_ok=True)

W, H = 1024, 720

# 4x4 Ordered Bayer Dither Matrix normalized to [-0.5, 0.5]
BAYER4 = (
    np.array(
        [
            [0, 8, 2, 10],
            [12, 4, 14, 6],
            [3, 11, 1, 9],
            [15, 7, 13, 5],
        ],
        dtype=np.float32,
    )
    / 16.0
    - 0.5
)


def tile_bayer(h, w):
    return np.tile(BAYER4, (h // 4 + 1, w // 4 + 1))[:h, :w]


def seamless_fbm_x(h, w, base_freq_x=4, base_freq_y=4, octaves=4, seed=42):
    """Generates smooth multi-octave value noise that wraps SEAMLESSLY along X!"""
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 1.0
    norm = 0.0
    yy = np.linspace(0, 1, h, endpoint=False)[:, None]
    xx = np.linspace(0, 1, w, endpoint=False)[None, :]

    for o in range(octaves):
        fx = max(2, int(base_freq_x * (2 ** o)))
        fy = max(2, int(base_freq_y * (2 ** o)))
        grid = rng.random((fy + 1, fx)).astype(np.float32)
        grid[-1] = grid[0]

        gx = xx * fx
        gy = yy * fy
        x0 = np.floor(gx).astype(np.int32) % fx
        x1 = (x0 + 1) % fx
        y0 = np.floor(gy).astype(np.int32) % fy
        y1 = (y0 + 1) % fy

        tx = gx - np.floor(gx)
        ty = gy - np.floor(gy)
        # Smoothstep
        sx = tx * tx * (3 - 2 * tx)
        sy = ty * ty * (3 - 2 * ty)

        v00 = grid[y0, x0]
        v10 = grid[y0, x1]
        v01 = grid[y1, x0]
        v11 = grid[y1, x1]

        top = v00 * (1 - sx) + v10 * sx
        bot = v01 * (1 - sx) + v11 * sx
        val = top * (1 - sy) + bot * sy

        acc += val * amp
        norm += amp
        amp *= 0.5
    return acc / norm


def quantize_32bit(img_rgb_float, levels=24, dither_strength=0.45):
    """Applies subtle ordered Bayer 4x4 32-bit pixel-art dithering (rich 32-bit tonal ramps, never banded/flat)."""
    h, w = img_rgb_float.shape[:2]
    bayer = tile_bayer(h, w)[:, :, None]
    step = 255.0 / levels
    dithered = img_rgb_float + bayer * step * dither_strength
    quant = np.round(dithered / step) * step
    return np.clip(quant, 0, 255).astype(np.uint8)


def shade_ramp(val_0_1, palette_stops):
    """Maps a [0..1] scalar array smoothly through a multi-stop 32-bit color palette with Bayer dithering."""
    h, w = val_0_1.shape
    n = len(palette_stops) - 1
    bayer = tile_bayer(h, w) * (0.35 / n)
    t = np.clip(val_0_1 + bayer, 0.0, 0.9999) * n
    idx = np.floor(t).astype(np.int32)
    frac = (t - idx)[:, :, None]
    pal = np.array(palette_stops, dtype=np.float32)
    c0 = pal[idx]
    c1 = pal[np.minimum(idx + 1, n)]
    return c0 * (1.0 - frac) + c1 * frac


def add_pixel_outline_rgba(arr, outline_rgb=(8, 10, 18), alpha_thresh=140):
    """Adds a crisp 1px 32-bit dark outline around opaque architectural silhouettes."""
    a = arr[:, :, 3] >= alpha_thresh
    # Periodic wrap horizontally for seamless X tiling!
    up = np.roll(a, -1, axis=0); up[-1, :] = False
    dn = np.roll(a, 1, axis=0); dn[0, :] = False
    lf = np.roll(a, 1, axis=1)
    rt = np.roll(a, -1, axis=1)
    ring = (up | dn | lf | rt) & (~a)
    out = arr.copy()
    out[ring, 0] = outline_rgb[0]
    out[ring, 1] = outline_rgb[1]
    out[ring, 2] = outline_rgb[2]
    out[ring, 3] = 255
    return out


def draw_fluted_pillar_rgba(canvas_arr, x_center, y_top, y_bot, half_w, palette, light_dir=1.0, flute_count=5, rim_rgb=None, noise_field=None):
    """Renders a 32-bit normal-shaded fluted stone/marble/bronze pillar with capitals, grooves, weathering & rim light."""
    H0, W0 = canvas_arr.shape[:2]
    y0 = max(0, int(y_top))
    y1 = min(H0, int(y_bot))
    hw = int(half_w)
    if y1 <= y0 or hw < 4:
        return

    yy = np.arange(y0, y1)[:, None]
    dx = np.arange(-hw, hw + 1)[None, :]
    nx_norm = dx / float(hw)  # -1..1 across cylinder

    # Cylindrical surface normal + classical vertical fluting grooves
    cyl_z = np.sqrt(np.clip(1.0 - nx_norm * nx_norm, 0.05, 1.0))
    flute_phase = np.cos(nx_norm * math.pi * flute_count)
    # Capital & base moldings are smooth/beveled, shaft is fluted
    in_cap = (yy < y0 + 28) | (yy > y1 - 26)
    flute_mod = np.where(in_cap, 0.0, flute_phase * 0.22)

    # Horizontal masonry block seams every 36px
    block_seam = ((yy - y0) % 36 == 0) | ((yy - y0) % 36 == 1)
    cap_bevel = ((yy == y0 + 8) | (yy == y0 + 18) | (yy == y0 + 28) | (yy == y1 - 26) | (yy == y1 - 12))

    # Directional lighting + subtle vertical ambient occlusion
    lit = 0.48 + 0.42 * (nx_norm * light_dir * 0.72 + cyl_z * 0.58) + flute_mod
    lit -= np.where(block_seam, 0.24, 0.0)
    lit += np.where(cap_bevel, 0.18, 0.0)

    # Wrap X indices seamlessly
    xs = (int(x_center) + dx) % W0
    if noise_field is not None:
        n_sub = noise_field[y0:y1, :][:, xs[0]]
        lit += (n_sub - 0.5) * 0.22

    # Darken slightly toward top/bottom edges
    v_fade = 1.0 - 0.16 * np.abs((yy - (y0 + y1) * 0.5) / max(1.0, (y1 - y0) * 0.5))
    lit = np.clip(lit * v_fade, 0.04, 0.99)

    col = shade_ramp(lit, palette)

    # Optional warm firelight or cyan bioluminescent rim highlight on lit edge
    if rim_rgb is not None:
        edge_mask = np.clip((nx_norm * light_dir - 0.55) / 0.45, 0.0, 1.0) ** 1.5 * 0.65
        for c in range(3):
            col[:, :, c] = col[:, :, c] * (1.0 - edge_mask) + rim_rgb[c] * edge_mask

    # Crisp dark outer edges of pillar
    col[:, 0, :] *= 0.25
    col[:, -1, :] *= 0.25

    canvas_arr[y0:y1, xs[0], :3] = np.clip(col, 0, 255).astype(np.uint8)
    canvas_arr[y0:y1, xs[0], 3] = 255

    # Draw stepped capital wider cornice at top & base
    for band_y, band_h, extra_w in [(y0, 10, 10), (y0 + 10, 10, 6), (y0 + 20, 8, 3), (y1 - 16, 16, 8)]:
        by0 = max(0, band_y)
        by1 = min(H0, band_y + band_h)
        if by1 <= by0:
            continue
        bw = hw + extra_w
        bdx = np.arange(-bw, bw + 1)
        bxs = (int(x_center) + bdx) % W0
        bnx = (bdx / float(bw))[None, :]
        by_rel = (np.arange(by0, by1) - by0)[:, None] / max(1.0, float(band_h - 1))
        blit = np.clip(0.54 + 0.34 * bnx * light_dir + (0.22 - by_rel * 0.36), 0.05, 0.99)
        bcol = shade_ramp(blit, palette)
        bcol[0, :, :] = np.minimum(255, bcol[0, :, :] * 1.22)
        bcol[-1, :, :] *= 0.35
        bcol[:, 0, :] *= 0.25
        bcol[:, -1, :] *= 0.25
        canvas_arr[by0:by1, bxs, :3] = np.clip(bcol, 0, 255).astype(np.uint8)
        canvas_arr[by0:by1, bxs, 3] = 255


def draw_catenary_chain(im, x0, y0, x1, y1, sag, dark=(12, 16, 26, 255), mid=(82, 66, 44, 255), hi=(214, 166, 78, 255)):
    """Draws a crisp 32-bit hanging bronze chain with individual shaded links wrapping seamlessly along X."""
    d = ImageDraw.Draw(im, "RGBA")
    steps = max(40, abs(x1 - x0) // 4)
    for s in range(steps + 1):
        t = s / float(steps)
        x = int(round(x0 + (x1 - x0) * t)) % W
        y = int(round(y0 + (y1 - y0) * t + math.sin(t * math.pi) * sag))
        if 4 <= y < H - 4:
            if s % 2 == 0:
                d.ellipse([x - 3, y - 4, x + 3, y + 4], fill=dark, outline=dark)
                d.ellipse([x - 2, y - 3, x + 2, y + 3], fill=mid)
                d.point((x - 1, y - 2), fill=hi)
                d.point((x, y - 2), fill=hi)
            else:
                d.rectangle([x - 2, y - 2, x + 2, y + 2], fill=dark)
                d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=hi)


def draw_crystal_cluster(im, cx, base_y, scale=1.0, flip_y=False, col_dark=(8, 48, 66), col_mid=(14, 152, 168), col_hi=(112, 250, 236), col_spec=(232, 255, 252)):
    """Draws a multi-faceted 32-bit glowing turquoise bioluminescent crystal cluster!"""
    d = ImageDraw.Draw(im, "RGBA")
    spires = [
        (-22, 54, 13, -0.28),
        (-9, 78, 16, -0.10),
        (6, 94, 18, 0.06),
        (22, 64, 14, 0.24),
        (34, 42, 11, 0.38),
    ]
    dir_y = 1 if flip_y else -1
    for ox, length, width, tilt in spires:
        L = int(length * scale)
        w = max(4, int(width * scale))
        bx = (cx + int(ox * scale)) % W
        tx = int(bx + tilt * L)
        ty = base_y + dir_y * L
        # Outer dark facet polygon
        pts_l = [(bx - w // 2, base_y), (bx, base_y), (tx, ty), (bx - w // 2 + int(tilt * L * 0.65), base_y + dir_y * int(L * 0.72))]
        pts_r = [(bx, base_y), (bx + w // 2, base_y), (bx + w // 2 + int(tilt * L * 0.65), base_y + dir_y * int(L * 0.72)), (tx, ty)]
        pts_all = [pts_l[0], pts_l[3], (tx, ty), pts_r[2], pts_r[1]]
        d.polygon(pts_all, fill=(6, 12, 20, 255))
        # Left lit crystal face
        d.polygon(pts_l, fill=(*col_hi, 255), outline=(6, 14, 24, 255))
        # Right deep crystal face
        d.polygon(pts_r, fill=(*col_mid, 255), outline=(6, 14, 24, 255))
        # Dark base shadow facet
        d.polygon([(bx, base_y), (bx + w // 2, base_y), (bx + w // 4, base_y + dir_y * int(L * 0.35))], fill=(*col_dark, 255))
        # Center specular ridge highlight
        d.line([(bx, base_y + dir_y * int(L * 0.15)), (tx, ty)], fill=(*col_spec, 255), width=max(1, int(2 * scale)))
        # Crisp twinkling crystal-tip sparkle cross (zero opaque circular disc!)
        sp = max(3, int(6 * scale))
        d.line([(tx - sp, ty), (tx + sp, ty)], fill=(*col_spec, 230), width=1)
        d.line([(tx, ty - sp), (tx, ty + sp)], fill=(*col_spec, 230), width=1)


def draw_vine_curtain(im, x_positions, max_lens, seed=11, leaf_dark=(10, 32, 24), leaf_mid=(24, 78, 52), leaf_hi=(54, 146, 94), biolum=True):
    """Draws swaying 32-bit Amazonian cavern vines with individual shaded leaves & optional glowing cyan blossoms."""
    rng = np.random.default_rng(seed)
    d = ImageDraw.Draw(im, "RGBA")
    for vx, vlen in zip(x_positions, max_lens):
        prev = (vx % W, 0)
        for y in range(6, vlen, 8):
            sway = int(math.sin(y * 0.045 + vx * 0.07) * 9)
            cur = ((vx + sway) % W, y)
            if abs(cur[0] - prev[0]) < 100:
                d.line([prev, cur], fill=(6, 14, 12, 255), width=4)
                d.line([prev, cur], fill=(*leaf_dark, 255), width=2)
            # Pairs of sculpted 32-bit leaves
            side = 1 if (y // 8) % 2 == 0 else -1
            lx, ly = cur[0] + side * 6, cur[1]
            d.polygon(
                [(cur[0], cur[1]), (lx + side * 4, ly - 3), (lx + side * 9, ly + 2), (lx + side * 2, ly + 5)],
                fill=(*leaf_mid, 255),
                outline=(6, 14, 12, 255),
            )
            d.line([(cur[0] + side * 2, cur[1]), (lx + side * 6, ly + 1)], fill=(*leaf_hi, 255), width=1)
            if biolum and rng.random() < 0.14:
                d.ellipse([lx - 2, ly - 2, lx + 2, ly + 2], fill=(0, 245, 212, 220))
                d.point((lx, ly), fill=(235, 255, 252, 255))
            prev = cur


def save_bg(arr_or_im, name):
    im = Image.fromarray(arr_or_im, "RGBA") if isinstance(arr_or_im, np.ndarray) else arr_or_im
    out_path = os.path.join(BG_DIR, f"{name}.png")
    im.save(out_path, optimize=True)
    print(f"Saved 32-bit BG: {out_path} ({im.size[0]}x{im.size[1]})")
    return im


# =============================================================================
# BIOME 1: CUEVA DE LOS TAYOS / COANGOS (1-1) — 5 LAYERS
# =============================================================================
def build_coangos_layers():
    fbm_rock = seamless_fbm_x(H, W, 6, 4, 4, seed=101)
    fbm_fine = seamless_fbm_x(H, W, 18, 12, 3, seed=102)

    # --- LAYER 0: bg_cave_far (Colossal Subterranean Cathedral & Bioluminescent Waterfalls) ---
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ty = yy / float(H)

    # Deep abyssal indigo-slate atmospheric sky/cavern gradient
    far_pal = [
        (5, 8, 16),
        (9, 16, 30),
        (14, 26, 46),
        (18, 38, 62),
        (24, 52, 78),
    ]
    base_val = np.clip(ty * 0.82 + (fbm_rock - 0.5) * 0.24 + (fbm_fine - 0.5) * 0.08, 0.0, 1.0)
    rgb = shade_ramp(base_val, far_pal)

    # Distant carved subterranean cathedral rock arches (3 repeating colossal bays)
    bay_w = W / 3.0
    local_x = ((xx % bay_w) - bay_w * 0.5) / (bay_w * 0.5)  # -1..1 inside each bay
    arch_y = 140.0 + (local_x ** 2) * 120.0
    in_arch_wall = (yy < arch_y) | (np.abs(local_x) > 0.72)
    wall_shade = np.clip(0.28 + 0.35 * (1.0 - np.abs(local_x)) + (fbm_rock - 0.5) * 0.28 + (fbm_fine - 0.5) * 0.14, 0.0, 1.0)
    wall_pal = [(6, 10, 18), (12, 20, 34), (20, 33, 52), (32, 48, 70)]
    wall_rgb = shade_ramp(wall_shade, wall_pal)
    rgb = np.where(in_arch_wall[:, :, None], wall_rgb, rgb)

    # Distant recessed glowing Atlantean Colossal Guardian Bay (around x=170) & Bioluminescent Waterfalls (x=512, 854)
    # Volumetric diagonal cyan-gold light shafts descending from cavern fissures!
    for beam_x, beam_w, tint in [(170, 88, (46, 168, 185)), (512, 110, (24, 215, 205)), (854, 96, (218, 168, 72))]:
        dx_beam = ((xx - (beam_x + yy * 0.22) + W / 2) % W) - W / 2
        beam = np.exp(-((dx_beam / beam_w) ** 2)) * np.clip(1.0 - ty * 0.55, 0.15, 1.0) * 0.26
        for c in range(3):
            rgb[:, :, c] = np.clip(rgb[:, :, c] + tint[c] * beam, 0, 255)

    # Glowing bioluminescent subterranean waterfalls inside arches 1 & 2!
    for wf_x in [512, 854]:
        dx_wf = np.abs(((xx - wf_x + W / 2) % W) - W / 2)
        in_wf = (dx_wf < 18) & (yy > 165) & (yy < 640)
        wf_rip = 0.5 + 0.5 * np.sin(yy * 0.14 + fbm_fine * 9.0)
        wf_core = np.clip(1.0 - dx_wf / 18.0, 0.0, 1.0)
        wf_val = np.clip(wf_core * (0.65 + 0.35 * wf_rip), 0.0, 1.0)
        wf_col = shade_ramp(wf_val, [(12, 42, 64), (16, 108, 134), (48, 205, 212), (175, 252, 248)])
        rgb = np.where(in_wf[:, :, None], rgb * 0.25 + wf_col * 0.75, rgb)
        # Mist pool glow at bottom of waterfall
        mist_d = np.sqrt(((xx - wf_x) / 92.0) ** 2 + ((yy - 640) / 38.0) ** 2)
        mist = np.clip(1.0 - mist_d, 0.0, 1.0) ** 1.8 * 0.52
        rgb[:, :, 0] += 18 * mist
        rgb[:, :, 1] += 148 * mist
        rgb[:, :, 2] += 162 * mist

    # Subtle glowing Atlantean Colossal Dormant Sentinel relief in bay 0 (x=170)
    far_arr = np.zeros((H, W, 4), dtype=np.uint8)
    far_arr[:, :, :3] = quantize_32bit(rgb, levels=28, dither_strength=0.4)
    far_arr[:, :, 3] = 255
    im_far = Image.fromarray(far_arr, "RGBA")
    d = ImageDraw.Draw(im_far, "RGBA")
    # Dormant Atlantean Colossus silhouette in recessed bay 0 (x=105..235)
    d.rectangle([120, 210, 220, 560], fill=(10, 16, 28, 190))
    d.polygon([(142, 225), (198, 225), (212, 285), (128, 285)], fill=(24, 28, 44, 210))
    d.rectangle([146, 254, 164, 262], fill=(229, 169, 60, 135))
    d.rectangle([176, 254, 194, 262], fill=(229, 169, 60, 135))
    for vy in range(320, 440, 22):
        d.rectangle([152, vy, 188, vy + 7], fill=(18, 92, 112, 135))
        d.rectangle([156, vy + 2, 184, vy + 5], fill=(0, 245, 212, 115))
    # Distant twinkling subterranean crystal stars & archival beacons
    rng = np.random.default_rng(77)
    for _ in range(95):
        sx = int(rng.integers(0, W))
        sy = int(rng.integers(24, 520))
        col = (0, 245, 212, 165) if rng.random() < 0.72 else (255, 214, 108, 160)
        d.rectangle([sx - 1, sy, sx + 1, sy], fill=col)
        d.rectangle([sx, sy - 1, sx, sy + 1], fill=col)
        d.point((sx, sy), fill=(240, 255, 255, 235))
    bg_cave_far = save_bg(im_far, "bg_cave_far")

    # --- LAYER 1: bg_conduits_far (Stepped Diagonal Atlantean Orichalcum Conduits & Chains — Transparent) ---
    cond_arr = np.zeros((H, W, 4), dtype=np.uint8)
    bronze_dark_pal = [(10, 14, 24), (24, 34, 52), (44, 58, 82), (82, 98, 118), (156, 132, 82)]

    def draw_pipe_segment(x0, y0, x1, y1, radius, cyan_core=False):
        steps = max(abs(x1 - x0), abs(y1 - y0)) + 1
        for s in range(steps):
            t = s / float(max(1, steps - 1))
            px0 = int(round(x0 + (x1 - x0) * t)) % W
            py0 = int(round(y0 + (y1 - y0) * t))
            for dy in range(-radius, radius + 1):
                yy0 = py0 + dy
                if 0 <= yy0 < H:
                    ny = dy / float(radius)
                    if abs(dy) == radius:
                        c = (8, 10, 18)
                    else:
                        lit = 0.55 - ny * 0.42 + (0.14 if s % 24 < 3 else 0.0)
                        idx = int(np.clip(lit * 4, 0, 4))
                        c = bronze_dark_pal[idx]
                        if cyan_core and abs(dy) <= 2:
                            c = (0, 218, 198) if dy == 0 else (14, 108, 118)
                    cond_arr[yy0, px0, :3] = c
                    cond_arr[yy0, px0, 3] = 255

    # Upper stepped Atlantean aqueduct conduit wrapping seamlessly 0..1024!
    pts_top = [(0, 112), (340, 112), (452, 224), (780, 224), (892, 112), (1024, 112)]
    for i in range(len(pts_top) - 1):
        draw_pipe_segment(*pts_top[i], *pts_top[i + 1], radius=16, cyan_core=False)
        draw_pipe_segment(pts_top[i][0], pts_top[i][1] + 28, pts_top[i + 1][0], pts_top[i + 1][1] + 28, radius=9, cyan_core=True)

    # Lower subterranean support viaduct conduit
    pts_bot = [(0, 468), (220, 468), (300, 388), (620, 388), (700, 468), (1024, 468)]
    for i in range(len(pts_bot) - 1):
        draw_pipe_segment(*pts_bot[i], *pts_bot[i + 1], radius=12, cyan_core=False)

    im_cond = Image.fromarray(cond_arr, "RGBA")
    # Hanging catenary bronze chains draped between stepped conduits!
    draw_catenary_chain(im_cond, 60, 148, 330, 148, sag=95)
    draw_catenary_chain(im_cond, 465, 256, 770, 256, sag=82)
    draw_catenary_chain(im_cond, 780, 256, 1084, 148, sag=78)
    bg_conduits_far = save_bg(im_cond, "bg_conduits_far")

    # --- LAYER 2: bg_megalith_mid (Monumental Carved Cyclopean Pillars, Orichalcum Friezes & Moss) ---
    mid_arr = np.zeros((H, W, 4), dtype=np.uint8)
    stone_pal = [(10, 14, 24), (22, 32, 46), (38, 52, 70), (62, 82, 102), (96, 118, 134)]
    gold_pal = [(38, 22, 10), (108, 66, 22), (178, 122, 38), (232, 178, 68), (255, 236, 146)]

    # 3 monumental spaced pillars leaving ~60% open vista so Far Vault & Waterfalls shine through!
    for px_c, pw in [(150, 52), (512, 46), (860, 56)]:
        draw_fluted_pillar_rgba(mid_arr, px_c, 0, H, pw, stone_pal, light_dir=1.0, flute_count=5, rim_rgb=(0, 225, 200), noise_field=fbm_rock)
        # Sculpted Golden Orichalcum bands inlaid into each cyclopean column!
        for by in [164, 348, 528]:
            draw_fluted_pillar_rgba(mid_arr, px_c, by, by + 28, pw + 4, gold_pal, light_dir=1.0, flute_count=3, noise_field=fbm_fine)

    # Carved top stone lintel arch connecting the pillars
    im_mid = Image.fromarray(mid_arr, "RGBA")
    d = ImageDraw.Draw(im_mid, "RGBA")
    for px_c in [150, 512, 860]:
        # Glowing cyan glyph medallions carved into pillar faces
        for gy in [242, 426]:
            d.rectangle([px_c - 10, gy - 18, px_c + 10, gy + 18], fill=(10, 22, 32, 255), outline=(218, 168, 62, 255), width=2)
            d.rectangle([px_c - 4, gy - 12, px_c + 4, gy + 12], fill=(0, 245, 212, 225))
            d.line([(px_c, gy - 10), (px_c, gy + 10)], fill=(235, 255, 252, 255), width=2)
        # Hanging bioluminescent crystal lantern bracket on pillar side
        lx = (px_c + 64) % W
        d.line([(px_c + 44, 210), (lx, 210)], fill=(180, 126, 42, 255), width=4)
        d.line([(lx, 210), (lx, 236)], fill=(140, 96, 34, 255), width=2)
        d.ellipse([lx - 18, 226, lx + 18, 262], fill=(0, 245, 212, 34))
        d.polygon([(lx - 7, 236), (lx + 7, 236), (lx + 5, 254), (lx - 5, 254)], fill=(0, 245, 212, 240), outline=(229, 169, 60, 255))
        d.rectangle([lx - 2, 240, lx + 2, 250], fill=(242, 255, 252, 255))

    # Hanging jungle moss & vines draping from pillar capitals
    draw_vine_curtain(im_mid, [92, 206, 460, 566, 804, 924], [210, 260, 185, 240, 230, 195], seed=205)
    bg_megalith_mid = save_bg(im_mid, "bg_megalith_mid")

    # --- LAYER 3: bg_crystals_near (Framing Stalactite Grottos, Faceted Turquoise Crystals & Vines) ---
    near_arr = np.zeros((H, W, 4), dtype=np.uint8)
    im_near = Image.fromarray(near_arr, "RGBA")
    d = ImageDraw.Draw(im_near, "RGBA")

    # Sculpted jagged ceiling rock overhangs & stalactites (top 110px)
    rock_dark = [(8, 12, 20), (18, 28, 42), (32, 48, 66), (52, 74, 92)]
    for x in range(W):
        ceil_h = int(34 + 28 * math.sin(x * 2 * math.pi / W * 3) + 22 * math.cos(x * 2 * math.pi / W * 7 + 1.2) + fbm_rock[20, x] * 46)
        for y in range(max(0, ceil_h)):
            t = 1.0 - y / max(1.0, float(ceil_h))
            v = np.clip(0.25 + t * 0.45 + (fbm_fine[y, x] - 0.5) * 0.3, 0.0, 1.0)
            idx = int(v * 3)
            near_arr[y, x, :3] = rock_dark[idx]
            near_arr[y, x, 3] = 255
        if ceil_h > 2:
            near_arr[ceil_h - 1, x, :3] = (8, 10, 16)
            near_arr[ceil_h - 2, x, :3] = (24, 118, 128)  # Subtle turquoise cavern rim-bounce light!

    # Distant bottom rocky ledges with glowing faceted turquoise crystals
    for x in range(W):
        fl_h = int(28 + 24 * math.sin(x * 2 * math.pi / W * 2 + 0.8) + 18 * math.cos(x * 2 * math.pi / W * 5) + fbm_rock[680, x] * 36)
        for y in range(H - fl_h, H):
            v = np.clip(0.32 + (fbm_fine[y, x] - 0.5) * 0.28, 0.0, 1.0)
            near_arr[y, x, :3] = rock_dark[int(v * 3)]
            near_arr[y, x, 3] = 255
        near_arr[H - fl_h, x, :3] = (34, 152, 146)

    im_near = Image.fromarray(near_arr, "RGBA")
    # Multi-faceted glowing turquoise crystal clusters emerging from ceiling & floor ledges!
    draw_crystal_cluster(im_near, 110, H - 36, scale=1.15, flip_y=False)
    draw_crystal_cluster(im_near, 420, H - 28, scale=0.95, flip_y=False)
    draw_crystal_cluster(im_near, 748, H - 40, scale=1.22, flip_y=False)
    draw_crystal_cluster(im_near, 285, 42, scale=0.90, flip_y=True)
    draw_crystal_cluster(im_near, 640, 38, scale=1.05, flip_y=True)
    draw_crystal_cluster(im_near, 945, 46, scale=0.85, flip_y=True)
    draw_vine_curtain(im_near, [48, 232, 372, 696, 892], [175, 140, 210, 165, 190], seed=303)
    bg_crystals_near = save_bg(im_near, "bg_crystals_near")

    # --- LAYER 4: bg_fg_overhang (Extreme Foreground Parallax 1.16x Dark Silhouetted Stalactites) ---
    fg_arr = np.zeros((H, W, 4), dtype=np.uint8)
    for x in range(W):
        fh = int(16 + 24 * max(0.0, math.sin(x * 2 * math.pi / W * 4)) + 16 * max(0.0, math.cos(x * 2 * math.pi / W * 9)))
        if fh > 4:
            fg_arr[:fh, x, :3] = (6, 9, 16)
            fg_arr[:fh, x, 3] = 235
            fg_arr[fh - 1, x, :3] = (24, 52, 68)
            fg_arr[fh - 1, x, 3] = 220
    save_bg(fg_arr, "bg_fg_overhang")

    return bg_cave_far, bg_conduits_far, bg_megalith_mid, bg_crystals_near


# =============================================================================
# BIOME 2: EL ARCHIVO METÁLICO DE ORICALCO (1-2) — FAR + MID
# =============================================================================
def build_archive_layers():
    fbm_m = seamless_fbm_x(H, W, 6, 4, 4, seed=201)
    fbm_f = seamless_fbm_x(H, W, 16, 12, 3, seed=202)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ty = yy / float(H)

    # --- LAYER 0: bg_archive_far (Cathedral of Orichalcum Tablets & Giant Bronze Astrolabe) ---
    pal = [(7, 10, 18), (15, 22, 36), (26, 36, 52), (48, 52, 58), (82, 68, 42)]
    val = np.clip(ty * 0.72 + (fbm_m - 0.5) * 0.22, 0.0, 1.0)
    rgb = shade_ramp(val, pal)

    # Distant golden-bronze grid of thousands of metallic library alcoves
    alcove_x = (xx % 64)
    alcove_y = (yy % 44)
    in_slot = (alcove_x > 10) & (alcove_x < 54) & (alcove_y > 8) & (alcove_y < 36) & (yy > 90) & (yy < 630)
    shimmer = np.clip(0.35 + 0.55 * fbm_f, 0.0, 1.0)
    slot_col = shade_ramp(shimmer, [(18, 22, 34), (44, 38, 28), (94, 72, 32), (168, 128, 52)])
    rgb = np.where(in_slot[:, :, None], rgb * 0.55 + slot_col * 0.45, rgb)

    # Volumetric golden-cyan library light shafts
    for bx in [256, 768]:
        dx = ((xx - (bx + yy * 0.16) + W / 2) % W) - W / 2
        beam = np.exp(-((dx / 98.0) ** 2)) * 0.24
        rgb[:, :, 0] = np.clip(rgb[:, :, 0] + 195 * beam, 0, 255)
        rgb[:, :, 1] = np.clip(rgb[:, :, 1] + 178 * beam, 0, 255)
        rgb[:, :, 2] = np.clip(rgb[:, :, 2] + 110 * beam, 0, 255)

    arr = np.zeros((H, W, 4), dtype=np.uint8)
    arr[:, :, :3] = quantize_32bit(rgb, levels=28, dither_strength=0.4)
    arr[:, :, 3] = 255
    im_far = Image.fromarray(arr, "RGBA")
    d = ImageDraw.Draw(im_far, "RGBA")

    # Giant shadowed astronomical bronze astrolabe rings in background!
    for cx, cy, rad in [(256, 290, 175), (256, 290, 128), (768, 330, 195), (768, 330, 140)]:
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], outline=(112, 86, 42, 130), width=6)
        d.ellipse([cx - rad + 4, cy - rad + 4, cx + rad - 4, cy + rad - 4], outline=(218, 168, 68, 95), width=2)
        for deg in range(0, 360, 30):
            a0 = math.radians(deg)
            x1, y1 = int(cx + math.cos(a0) * (rad - 18)), int(cy + math.sin(a0) * (rad - 18))
            x2, y2 = int(cx + math.cos(a0) * (rad + 6)), int(cy + math.sin(a0) * (rad + 6))
            d.line([(x1, y1), (x2, y2)], fill=(148, 112, 48, 110), width=2)
    bg_archive_far = save_bg(im_far, "bg_archive_far")

    # --- LAYER 2: bg_archive_mid (Ornate Bronze Tablet Towers, Arched Catwalks & Glowing Cores) ---
    mid_arr = np.zeros((H, W, 4), dtype=np.uint8)
    bronze_pal = [(16, 14, 20), (46, 34, 24), (92, 64, 34), (154, 108, 48), (222, 172, 74)]
    slate_pal = [(10, 14, 24), (24, 34, 50), (44, 58, 78), (76, 94, 114)]

    # 3 monumental Orichalcum library archive columns
    for px_c in [170, 512, 854]:
        draw_fluted_pillar_rgba(mid_arr, px_c, 0, H, 54, bronze_pal, light_dir=1.0, flute_count=6, rim_rgb=(255, 224, 126), noise_field=fbm_m)
        # Flanking metallic book-rack shelves sticking out slightly
        draw_fluted_pillar_rgba(mid_arr, px_c - 64, 90, H, 18, slate_pal, light_dir=1.0, flute_count=2, noise_field=fbm_f)
        draw_fluted_pillar_rgba(mid_arr, px_c + 64, 90, H, 18, slate_pal, light_dir=-1.0, flute_count=2, noise_field=fbm_f)

    im_mid = Image.fromarray(mid_arr, "RGBA")
    d = ImageDraw.Draw(im_mid, "RGBA")
    # Glowing golden-cyan metallic plate rows on shelves & arched metallic catwalk bridges
    for px_c in [170, 512, 854]:
        for sy in range(130, 650, 42):
            for sx in [px_c - 76, px_c + 54]:
                d.rectangle([sx, sy, sx + 22, sy + 18], fill=(14, 18, 28, 255), outline=(176, 128, 46, 255), width=2)
                for p in range(3):
                    col = (242, 192, 74, 245) if (sy + p) % 2 == 0 else (0, 228, 202, 235)
                    d.rectangle([sx + 3 + p * 6, sy + 3, sx + 7 + p * 6, sy + 15], fill=col)
    # Suspended arched bronze catwalk beam connecting columns at y=165
    d.rectangle([0, 152, W, 174], fill=(20, 26, 38, 255), outline=(14, 12, 18, 255))
    d.line([(0, 154), (W, 154)], fill=(214, 166, 72, 255), width=2)
    d.line([(0, 172), (W, 172)], fill=(96, 68, 32, 255), width=2)
    for gx in range(0, W, 32):
        d.line([(gx, 155), (gx + 16, 171)], fill=(154, 112, 46, 255), width=2)
        d.line([(gx + 16, 155), (gx, 171)], fill=(92, 66, 30, 255), width=2)

    bg_archive_mid = save_bg(im_mid, "bg_archive_mid")
    return bg_archive_far, bg_archive_mid


# =============================================================================
# BIOME 3: SANTUARIO DEL JAGUAR GUARDIÁN (1-3 BOSS) — FAR + MID
# =============================================================================
def build_sanctuary_layers():
    fbm_s = seamless_fbm_x(H, W, 6, 4, 4, seed=301)
    fbm_f = seamless_fbm_x(H, W, 16, 12, 3, seed=302)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ty = yy / float(H)

    # --- LAYER 0: bg_boss_far (Moonlit Sacred Jungle Cenote & Terraced Shuar-Atlantean Temple) ---
    sky_pal = [(6, 14, 22), (10, 28, 36), (16, 48, 52), (26, 68, 62), (48, 88, 66)]
    val = np.clip((1.0 - ty * 0.72) * 0.8 + (fbm_s - 0.5) * 0.25, 0.0, 1.0)
    rgb = shade_ramp(val, sky_pal)

    # Radiant pale-gold full moon high in cenote opening (x=512, y=135)
    moon_d = np.sqrt((xx - 512.0) ** 2 + (yy - 135.0) ** 2)
    moon_halo = np.clip(1.0 - moon_d / 260.0, 0.0, 1.0) ** 2.1
    rgb[:, :, 0] += 135 * moon_halo
    rgb[:, :, 1] += 155 * moon_halo
    rgb[:, :, 2] += 120 * moon_halo
    in_moon = moon_d < 56.0
    moon_tex = np.clip(0.75 + (fbm_f - 0.5) * 0.35, 0.45, 1.0)
    moon_col = shade_ramp(moon_tex, [(180, 198, 175), (230, 238, 212), (255, 252, 236)])
    rgb = np.where(in_moon[:, :, None], moon_col, rgb)

    # Sacred diagonal golden-emerald sun/moon shafts pouring into sanctuary
    for bx, bw in [(340, 90), (512, 130), (684, 90)]:
        dx = xx - (bx + (yy - 135) * 0.14)
        beam = np.exp(-((dx / bw) ** 2)) * np.clip(ty, 0.1, 1.0) * 0.24
        rgb[:, :, 0] += 215 * beam
        rgb[:, :, 1] += 192 * beam
        rgb[:, :, 2] += 95 * beam

    # Terraced distant Shuar-Atlantean stepped temple walls flanking the cenote
    wall_y = 260 + 180 * np.exp(-(((xx - 512.0) / 310.0) ** 2))
    in_terrace = yy > wall_y
    step_band = ((yy.astype(np.int32) // 48) % 2) * 0.12
    t_val = np.clip(0.32 + step_band + (fbm_s - 0.5) * 0.28, 0.0, 1.0)
    t_col = shade_ramp(t_val, [(8, 16, 18), (18, 34, 32), (34, 58, 48), (64, 84, 62)])
    rgb = np.where(in_terrace[:, :, None], t_col, rgb)

    arr = np.zeros((H, W, 4), dtype=np.uint8)
    arr[:, :, :3] = quantize_32bit(rgb, levels=28, dither_strength=0.4)
    arr[:, :, 3] = 255
    bg_boss_far = save_bg(arr, "bg_boss_far")

    # --- LAYER 2: bg_boss_mid (Carved Obsidian-Gold Jaguar Guardian Statues & Blazing Temple Braziers) ---
    mid_arr = np.zeros((H, W, 4), dtype=np.uint8)
    obs_pal = [(10, 12, 18), (24, 30, 38), (44, 54, 60), (76, 86, 82), (124, 122, 92)]
    gold_pal = [(42, 24, 8), (118, 72, 20), (192, 134, 38), (242, 194, 76), (255, 244, 168)]

    for px_c in [164, 860]:
        draw_fluted_pillar_rgba(mid_arr, px_c, 0, H, 56, obs_pal, light_dir=1.0 if px_c < 512 else -1.0, flute_count=5, rim_rgb=(242, 190, 68), noise_field=fbm_s)
        draw_fluted_pillar_rgba(mid_arr, px_c, 190, 232, 64, gold_pal, light_dir=1.0, flute_count=3, noise_field=fbm_f)
        draw_fluted_pillar_rgba(mid_arr, px_c, 450, 492, 64, gold_pal, light_dir=1.0, flute_count=3, noise_field=fbm_f)

    im_mid = Image.fromarray(mid_arr, "RGBA")
    d = ImageDraw.Draw(im_mid, "RGBA")

    # Carved Shuar-Atlantean Golden Jaguar Relief Medallion & Ceremonial Sun-Disc at center (x=512)
    cx, cy = 512, 290
    d.ellipse([cx - 92, cy - 92, cx + 92, cy + 92], fill=(22, 28, 34, 245), outline=(229, 169, 60, 255), width=6)
    d.ellipse([cx - 76, cy - 76, cx + 76, cy + 76], fill=(14, 20, 26, 255), outline=(146, 98, 32, 255), width=3)
    # Sunburst rays around sacred Jaguar disc
    for deg in range(0, 360, 15):
        a0 = math.radians(deg)
        r1 = 92
        r2 = 116 if deg % 30 == 0 else 104
        d.line([(cx + math.cos(a0) * r1, cy + math.sin(a0) * r1), (cx + math.cos(a0) * r2, cy + math.sin(a0) * r2)], fill=(238, 186, 68, 225), width=4 if deg % 30 == 0 else 2)
    # Sculpted Fierce Ancient Shuar-Atlantean Golden Jaguar Relief inside medallion!
    d.polygon([(cx - 46, cy - 48), (cx - 18, cy - 34), (cx - 38, cy - 8)], fill=(186, 126, 36, 255), outline=(10, 10, 16, 255))
    d.polygon([(cx + 46, cy - 48), (cx + 18, cy - 34), (cx + 38, cy - 8)], fill=(186, 126, 36, 255), outline=(10, 10, 16, 255))
    d.polygon([(cx - 42, cy - 28), (cx - 24, cy - 42), (cx + 24, cy - 42), (cx + 42, cy - 28), (cx + 46, cy + 6), (cx + 24, cy + 40), (cx - 24, cy + 40), (cx - 46, cy + 6)], fill=(176, 118, 36, 255), outline=(10, 10, 16, 255))
    d.polygon([(cx - 34, cy - 24), (cx - 18, cy - 36), (cx + 18, cy - 36), (cx + 34, cy - 24), (cx + 36, cy + 4), (cx + 18, cy + 32), (cx - 18, cy + 32), (cx - 36, cy + 4)], fill=(224, 168, 56, 255))
    # Fierce furrowed golden brow plates & sun crown
    d.polygon([(cx - 34, cy - 16), (cx - 4, cy - 6), (cx - 30, cy - 6)], fill=(112, 66, 18, 255))
    d.polygon([(cx + 34, cy - 16), (cx + 4, cy - 6), (cx + 30, cy - 6)], fill=(112, 66, 18, 255))
    d.polygon([(cx - 6, cy - 34), (cx + 6, cy - 34), (cx + 3, cy - 10), (cx - 3, cy - 10)], fill=(255, 236, 146, 255), outline=(10, 10, 16, 255))
    # Glowing emerald-cyan sacred Jaguar eyes!
    d.polygon([(cx - 28, cy - 8), (cx - 8, cy - 2), (cx - 24, cy + 4)], fill=(10, 12, 18, 255))
    d.polygon([(cx - 25, cy - 6), (cx - 10, cy - 2), (cx - 22, cy + 2)], fill=(0, 245, 212, 255))
    d.polygon([(cx + 28, cy - 8), (cx + 8, cy - 2), (cx + 24, cy + 4)], fill=(10, 12, 18, 255))
    d.polygon([(cx + 25, cy - 6), (cx + 10, cy - 2), (cx + 22, cy + 2)], fill=(0, 245, 212, 255))
    # Sculpted roaring muzzle & ivory fangs
    d.polygon([(cx - 14, cy + 8), (cx + 14, cy + 8), (cx, cy + 18)], fill=(54, 28, 12, 255))
    d.rectangle([cx - 20, cy + 20, cx + 20, cy + 32], fill=(24, 12, 16, 255), outline=(10, 10, 16, 255))
    d.polygon([(cx - 16, cy + 20), (cx - 10, cy + 20), (cx - 13, cy + 31)], fill=(255, 250, 230, 255))
    d.polygon([(cx + 10, cy + 20), (cx + 16, cy + 20), (cx + 13, cy + 31)], fill=(255, 250, 230, 255))
    # Flaming golden temple braziers beside pillars (zero opaque outer oval)
    for bx in [256, 768]:
        d.polygon([(bx - 24, 520), (bx + 24, 520), (bx + 16, 548), (bx - 16, 548)], fill=(178, 124, 40, 255), outline=(10, 10, 16, 255), width=2)
        d.rectangle([bx - 10, 548, bx + 10, H], fill=(42, 48, 56, 255), outline=(10, 10, 16, 255), width=2)
        d.polygon([(bx - 19, 520), (bx - 12, 482), (bx - 4, 492), (bx, 452), (bx + 6, 488), (bx + 14, 474), (bx + 19, 520)], fill=(232, 78, 20, 245))
        d.polygon([(bx - 12, 520), (bx - 5, 488), (bx, 470), (bx + 6, 492), (bx + 11, 520)], fill=(255, 198, 58, 250))
        d.polygon([(bx - 5, 520), (bx, 492), (bx + 5, 520)], fill=(255, 250, 210, 255))

    draw_vine_curtain(im_mid, [96, 232, 792, 932], [220, 175, 190, 235], seed=309)
    bg_boss_mid = save_bg(im_mid, "bg_boss_mid")
    return bg_boss_far, bg_boss_mid


# =============================================================================
# BIOME 4: ALEJANDRÍA EN LLAMAS (PRÓLOGO JUGABLE, 48 a.C.) — 4 LAYERS
# =============================================================================
def build_alexandria_layers():
    fbm_sky = seamless_fbm_x(H, W, 5, 4, 5, seed=401)
    fbm_smoke = seamless_fbm_x(H, W, 9, 6, 4, seed=402)
    fbm_stone = seamless_fbm_x(H, W, 14, 10, 3, seed=403)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ty = yy / float(H)

    # --- LAYER 0: bg_alex_sky (Burning Night Sky, Billowing Firelit Smoke & Great Lighthouse of Pharos) ---
    sky_pal = [
        (10, 8, 18),
        (26, 12, 24),
        (68, 18, 24),
        (136, 36, 22),
        (206, 78, 24),
        (248, 148, 42),
        (255, 222, 112),
    ]
    horizon_glow = np.clip((ty - 0.14) / 0.62, 0.0, 1.0) ** 1.35
    smoke_mod = (fbm_sky - 0.5) * 0.42 + (fbm_smoke - 0.5) * 0.22
    sky_val = np.clip(horizon_glow * 0.86 + smoke_mod * (0.35 + 0.5 * horizon_glow), 0.0, 0.98)
    rgb = shade_ramp(sky_val, sky_pal)

    # Dark Mediterranean harbor water reflecting blazing firelight (bottom y > 545)
    in_sea = yy >= 545
    sea_rip = 0.5 + 0.5 * np.sin(yy * 0.35 + fbm_smoke * 12.0)
    sea_val = np.clip((1.0 - (yy - 545) / 180.0) * 0.68 * (0.55 + 0.45 * sea_rip), 0.0, 0.92)
    sea_col = shade_ramp(sea_val, [(8, 10, 20), (32, 16, 22), (112, 36, 20), (218, 96, 28), (255, 188, 72)])
    rgb = np.where(in_sea[:, :, None], sea_col, rgb)

    # Radiant fire-beacon halo around the Great Lighthouse of Pharos (x=760, y=230)
    ph_d = np.sqrt((xx - 760.0) ** 2 + (yy - 230.0) ** 2)
    ph_glow = np.clip(1.0 - ph_d / 165.0, 0.0, 1.0) ** 2.2
    rgb[:, :, 0] = np.clip(rgb[:, :, 0] + 220 * ph_glow, 0, 255)
    rgb[:, :, 1] = np.clip(rgb[:, :, 1] + 155 * ph_glow, 0, 255)
    rgb[:, :, 2] = np.clip(rgb[:, :, 2] + 55 * ph_glow, 0, 255)

    arr = np.zeros((H, W, 4), dtype=np.uint8)
    arr[:, :, :3] = quantize_32bit(rgb, levels=28, dither_strength=0.45)
    arr[:, :, 3] = 255
    im_sky = Image.fromarray(arr, "RGBA")
    d = ImageDraw.Draw(im_sky, "RGBA")

    # Iconic 3-tier Great Lighthouse of Pharos silhouette across the burning bay (x=760)
    px0 = 760
    d.polygon([(px0 - 38, 548), (px0 + 38, 548), (px0 + 28, 370), (px0 - 28, 370)], fill=(28, 14, 18, 255), outline=(14, 8, 14, 255))
    d.polygon([(px0 - 24, 370), (px0 + 24, 370), (px0 + 18, 280), (px0 - 18, 280)], fill=(36, 18, 20, 255), outline=(14, 8, 14, 255))
    d.rectangle([px0 - 14, 244, px0 + 14, 280], fill=(46, 22, 22, 255))
    # Blazing golden beacon fire atop Pharos!
    d.ellipse([px0 - 12, 218, px0 + 12, 246], fill=(255, 224, 112, 255))
    d.ellipse([px0 - 6, 224, px0 + 6, 240], fill=(255, 252, 232, 255))
    # Rim firelight highlight on Pharos stone edge
    d.line([(px0 - 27, 372), (px0 - 37, 546)], fill=(192, 82, 32, 210), width=2)
    d.line([(px0 + 27, 372), (px0 + 37, 546)], fill=(142, 48, 24, 180), width=2)
    bg_alex_sky = save_bg(im_sky, "bg_alex_sky")

    # --- LAYER 1: bg_alex_city (Burning Alexandria Skyline — Domes, Obelisks, Aqueducts & Fire Plumes) ---
    city_arr = np.zeros((H, W, 4), dtype=np.uint8)
    im_city = Image.fromarray(city_arr, "RGBA")
    d = ImageDraw.Draw(im_city, "RGBA")

    # Classical Greco-Egyptian temple silhouettes & Roman aqueduct arches across the horizon (y=370..720)
    sil_dark = (22, 12, 18, 255)
    sil_mid = (42, 20, 22, 255)
    rim_fire = (228, 108, 34, 255)

    # Left classical temple dome & pediment (x=60..240)
    d.chord([86, 368, 214, 496], 180, 360, fill=sil_mid, outline=rim_fire, width=2)
    d.rectangle([66, 430, 234, H], fill=sil_dark)
    for cx in range(78, 230, 22):
        d.rectangle([cx, 434, cx + 10, 560], fill=sil_mid)
        d.line([(cx + 10, 434), (cx + 10, 560)], fill=rim_fire, width=1)

    # Center flaming arched aqueduct spanning x=234..560
    d.rectangle([234, 456, 566, 482], fill=sil_dark)
    d.line([(234, 456), (566, 456)], fill=rim_fire, width=2)
    for ax in range(250, 550, 52):
        d.rectangle([ax, 482, ax + 18, H], fill=sil_dark)
        d.line([(ax + 18, 482), (ax + 18, H)], fill=(182, 74, 28, 220), width=2)
        d.arc([ax + 18, 470, ax + 52, 514], 180, 360, fill=rim_fire, width=2)

    # Egyptian obelisk & Great Library facade on right (x=566..990)
    d.polygon([(604, 332), (618, 356), (624, 560), (584, 560), (590, 356)], fill=sil_mid, outline=rim_fire, width=2)
    d.polygon([(680, 412), (830, 366), (980, 412)], fill=sil_mid, outline=rim_fire, width=2)
    d.rectangle([690, 412, 970, H], fill=sil_dark)
    for cx in range(704, 960, 28):
        d.rectangle([cx, 416, cx + 12, 568], fill=sil_mid)
        d.line([(cx, 416), (cx, 568)], fill=(214, 96, 30, 220), width=1)

    # Organic multi-tongue roaring flames licking up behind city roofline + rising ember sparks
    for fx, fy, fs in [(140, 432, 34), (390, 456, 44), (748, 398, 48), (890, 408, 38)]:
        d.polygon([(fx - fs, fy), (fx - int(fs * 0.7), fy - int(fs * 0.9)), (fx - int(fs * 0.3), fy - int(fs * 0.55)), (fx, fy - int(fs * 1.5)), (fx + int(fs * 0.35), fy - int(fs * 0.65)), (fx + int(fs * 0.72), fy - int(fs * 1.05)), (fx + fs, fy)], fill=(224, 68, 18, 225))
        d.polygon([(fx - int(fs * 0.55), fy), (fx - int(fs * 0.25), fy - int(fs * 0.7)), (fx + int(fs * 0.05), fy - int(fs * 1.05)), (fx + int(fs * 0.32), fy - int(fs * 0.55)), (fx + int(fs * 0.52), fy)], fill=(255, 182, 48, 240))
        for k in range(5):
            d.rectangle([fx - fs // 2 + k * (fs // 4), fy - fs - 12 - (k % 3) * 14, fx - fs // 2 + k * (fs // 4) + 2, fy - fs - 10 - (k % 3) * 14], fill=(255, 228, 130, 230))
    bg_alex_city = save_bg(im_city, "bg_alex_city")

    # --- LAYER 2: bg_alex_mid (Monumental Fluted Corinthian Marble Columns & Torn Crimson Banners) ---
    mid_arr = np.zeros((H, W, 4), dtype=np.uint8)
    marble_pal = [(26, 16, 18), (64, 38, 32), (118, 76, 54), (178, 128, 86), (234, 186, 128)]
    gold_pal = [(48, 22, 10), (126, 68, 20), (196, 128, 38), (246, 192, 76), (255, 240, 158)]

    for px_c in [148, 512, 876]:
        draw_fluted_pillar_rgba(mid_arr, px_c, 0, H, 48, marble_pal, light_dir=1.0, flute_count=6, rim_rgb=(255, 136, 38), noise_field=fbm_stone)
        # Ornate gilded Corinthian capital band
        draw_fluted_pillar_rgba(mid_arr, px_c, 16, 52, 58, gold_pal, light_dir=1.0, flute_count=4, noise_field=fbm_stone)

    im_mid = Image.fromarray(mid_arr, "RGBA")
    d = ImageDraw.Draw(im_mid, "RGBA")
    # Torn billowing crimson Spartan / Ptolemaic war banners hanging from column capitals!
    for px_c in [148, 512, 876]:
        bx = px_c + 52
        d.line([(px_c + 36, 78), (bx + 42, 78)], fill=(214, 158, 56, 255), width=4)
        banner_pts = [(bx, 80), (bx + 36, 80), (bx + 44, 175), (bx + 28, 224), (bx + 18, 196), (bx + 8, 234), (bx - 4, 168)]
        d.polygon(banner_pts, fill=(142, 22, 26, 250), outline=(14, 8, 12, 255), width=2)
        d.line([(bx + 4, 84), (bx + 10, 214)], fill=(208, 48, 42, 240), width=3)
        d.line([(bx + 18, 84), (bx + 22, 188)], fill=(238, 184, 68, 220), width=2)
    bg_alex_mid = save_bg(im_mid, "bg_alex_mid")

    # --- LAYER 3: bg_alex_near (Framing Scorched Marble Arch & Blazing Braziers) ---
    near_arr = np.zeros((H, W, 4), dtype=np.uint8)
    im_near = Image.fromarray(near_arr, "RGBA")
    d = ImageDraw.Draw(im_near, "RGBA")
    # Upper cracked stone arch cornice silhouette
    d.rectangle([0, 0, W, 38], fill=(18, 10, 14, 255))
    d.line([(0, 38), (W, 38)], fill=(214, 98, 34, 235), width=3)
    # Framing blazing bronze tripod braziers at bottom corners (organic flames, zero flat circle)
    for bx in [296, 728]:
        d.polygon([(bx - 22, H - 110), (bx + 22, H - 110), (bx + 14, H - 86), (bx - 14, H - 86)], fill=(154, 94, 34, 255), outline=(12, 8, 10, 255), width=2)
        d.rectangle([bx - 8, H - 86, bx + 8, H], fill=(28, 16, 18, 255))
        d.polygon([(bx - 17, H - 110), (bx - 10, H - 150), (bx - 3, H - 140), (bx + 2, H - 176), (bx + 9, H - 142), (bx + 15, H - 154), (bx + 17, H - 110)], fill=(238, 86, 20, 240))
        d.polygon([(bx - 10, H - 110), (bx - 3, H - 142), (bx + 1, H - 156), (bx + 7, H - 138), (bx + 10, H - 110)], fill=(255, 208, 72, 245))
        d.polygon([(bx - 4, H - 110), (bx + 1, H - 136), (bx + 5, H - 110)], fill=(255, 252, 215, 255))
    bg_alex_near = save_bg(im_near, "bg_alex_near")
    return bg_alex_sky, bg_alex_city, bg_alex_mid, bg_alex_near


def main():
    print("Building 32-bit layered parallax stage backgrounds (1024x720 seamless X)...")
    c0, c1, c2, c3 = build_coangos_layers()
    a0, a2 = build_archive_layers()
    s0, s2 = build_sanctuary_layers()
    x0, x1, x2, x3 = build_alexandria_layers()

    # Build a 2x2 visual composite preview of ALL 4 stages layered together!
    def comp_stage(layers):
        out = layers[0].copy()
        for lyr in layers[1:]:
            out.alpha_composite(lyr)
        return out.resize((512, 360), Image.Resampling.LANCZOS)

    grid = Image.new("RGBA", (1024, 720), (0, 0, 0, 255))
    grid.paste(comp_stage([x0, x1, x2, x3]), (0, 0))
    grid.paste(comp_stage([c0, c1, c2, c3]), (512, 0))
    grid.paste(comp_stage([a0, c1, a2, c3]), (0, 360))
    grid.paste(comp_stage([s0, s2, c3]), (512, 360))
    prev = os.path.join(ROOT, "assets", "32bit", "preview_stages_32bit.png")
    grid.save(prev)
    print(f"Saved 4-stage layered composite preview: {prev}")


if __name__ == "__main__":
    main()
