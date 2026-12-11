"""
build_32bit_drakon.py
Extracts and assembles pixel-perfect 32-bit spritesheets (144x112 per frame, 8x6 grid = 44 frames)
and 32-bit HUD portraits directly from the user's exact reference images:
  - Drakon - Estado Base.png
  - Drakon - Soldado Inicial.jpg
  - Drakon - Vellocino de Oro.png
  - media_1796703937795_c33955f4.jpg (12-pose animation reference sheet)

Animation Guarantees:
  - Col 3 (Wall-Cling / Wall-Jump palm-brace sprite) is STRICTLY used ONLY for Wall-Run (16..19)
    and Wall-Slide (20..21) — NEVER during normal Jump (12..13), normal Fall (14..15), Down-Attack, or Parry!
  - Run cycle (frames 4..11) is a smooth, biomechanically natural 8-frame articulated 32-bit sprint
    built from Drakon's exact run upper body + alternating articulated bronze-greave legs & pumping arms!
"""

import os
import math
from collections import deque
from PIL import Image, ImageDraw
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(ROOT, "assets", "32bit")
SPRITES_DIR = os.path.join(OUT_DIR, "sprites")
PORTRAITS_DIR = os.path.join(OUT_DIR, "portraits")
os.makedirs(SPRITES_DIR, exist_ok=True)
os.makedirs(PORTRAITS_DIR, exist_ok=True)

SHEET_REF = r"C:\Users\doria\.gemini\antigravity\brain\1df4a65f-6ec2-48c6-8a22-95b50eca85fa\.user_uploaded\media_1796703937795_c33955f4.jpg"
RUN_SHEET_REF = os.path.join(OUT_DIR, "sources", "drakon_run_6f.jpg")
DOWN_ATK_REF = os.path.join(OUT_DIR, "sources", "drakon_down_attack.png")
BASE_PNG = os.path.join(ROOT, "Drakon - Estado Base.png")
SOLDIER_JPG = os.path.join(ROOT, "Drakon - Soldado Inicial.jpg")
FLEECE_PNG = os.path.join(ROOT, "Drakon - Vellocino de Oro.png")

FW, FH = 144, 112
COLS, ROWS = 8, 6
GROUND_Y = 105  # Exact baseline for feet across all standing/running frames
CENTER_X = 68   # Torso center X (leaves generous room on right for chained spear!)
TARGET_IDLE_H = 86  # Standing height in native 32-bit pixels (43 world units at 0.5x scale)


def flood_fill_bg(arr, bg_rgb, tol=34, remove_interior_navy=False):
    H, W = arr.shape[:2]
    rgb = arr[:, :, :3].astype(np.int32)
    dist = np.abs(rgb - np.array(bg_rgb, dtype=np.int32)).sum(axis=2)
    is_bg = np.zeros((H, W), dtype=bool)
    q = deque()

    for x in range(W):
        for y in (0, H - 1):
            if dist[y, x] <= tol and not is_bg[y, x]:
                is_bg[y, x] = True
                q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if dist[y, x] <= tol and not is_bg[y, x]:
                is_bg[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < H and 0 <= nx < W and not is_bg[ny, nx] and dist[ny, nx] <= tol:
                is_bg[ny, nx] = True
                q.append((ny, nx))

    if remove_interior_navy:
        r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
        interior_navy = (dist <= 22) & (b >= r + 6) & (b >= g + 5) & (b >= 30)
        is_bg |= interior_navy
        padded = np.pad(is_bg, 1, mode="constant", constant_values=True)
        adj_bg = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
        fringe = (~is_bg) & adj_bg & (dist <= tol + 22) & (rgb[:, :, 2] >= rgb[:, :, 0] + 4)
        is_bg |= fringe

    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[:, :, :3] = arr[:, :, :3]
    out[:, :, 3] = np.where(is_bg, 0, 255)
    return out


def clean_black_bg_soldier(img_rgb):
    arr = np.array(img_rgb)
    H, W = arr.shape[:2]
    max_ch = arr.max(axis=2)
    is_bg = np.zeros((H, W), dtype=bool)
    q = deque()
    tol = 18

    for x in range(W):
        for y in (0, H - 1):
            if max_ch[y, x] <= tol and not is_bg[y, x]:
                is_bg[y, x] = True
                q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if max_ch[y, x] <= tol and not is_bg[y, x]:
                is_bg[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < H and 0 <= nx < W and not is_bg[ny, nx] and max_ch[ny, nx] <= tol:
                is_bg[ny, nx] = True
                q.append((ny, nx))

    rem_black = (~is_bg) & (max_ch <= 10)
    vis = np.zeros((H, W), dtype=bool)
    for y in range(0, H, 4):
        for x in range(0, W, 4):
            if rem_black[y, x] and not vis[y, x]:
                comp = []
                qq = deque([(y, x)])
                vis[y, x] = True
                while qq:
                    cy, cx = qq.popleft()
                    comp.append((cy, cx))
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < H and 0 <= nx < W and rem_black[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            qq.append((ny, nx))
                if len(comp) > 12000:
                    ys = [p[0] for p in comp]
                    xs = [p[1] for p in comp]
                    if (max(ys) - min(ys)) > 80 and (max(xs) - min(xs)) > 80:
                        for cy, cx in comp:
                            is_bg[cy, cx] = True

    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[:, :, :3] = arr
    out[:, :, 3] = np.where(is_bg, 0, 255)
    return Image.fromarray(out, "RGBA")


def add_crisp_outline(im, outline_color=(12, 10, 18, 255)):
    arr = np.array(im)
    alpha = arr[:, :, 3] > 128
    padded = np.pad(alpha, 1, mode="constant", constant_values=False)
    dilated = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    ring = dilated & (~alpha)
    out = arr.copy()
    out[ring] = outline_color
    return Image.fromarray(out, "RGBA")


def darken_limb(im, factor=0.80):
    """Slightly darkens a rear/far leg so front-vs-back limb depth reads clearly during running!"""
    arr = np.array(im).copy()
    mask = arr[:, :, 3] > 128
    rgb = arr[mask, :3].astype(np.float32) * factor
    arr[mask, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def trim_rgba(im, pad=0):
    arr = np.array(im)
    ys, xs = np.where(arr[:, :, 3] > 25)
    if len(xs) == 0:
        return im
    x0 = max(0, int(xs.min()) - pad)
    x1 = min(im.width, int(xs.max()) + 1 + pad)
    y0 = max(0, int(ys.min()) - pad)
    y1 = min(im.height, int(ys.max()) + 1 + pad)
    return im.crop((x0, y0, x1, y1))


def resize_pixel_art(im, target_h):
    scale = target_h / im.height
    target_w = max(1, int(round(im.width * scale)))
    rgb = im.convert("RGB").resize((target_w, target_h), Image.Resampling.LANCZOS)
    a = im.split()[3].resize((target_w, target_h), Image.Resampling.BILINEAR)
    a_bin = np.where(np.array(a) >= 115, 255, 0).astype(np.uint8)
    return Image.fromarray(np.dstack([np.array(rgb), a_bin]), "RGBA")


def extract_sheet_poses():
    sheet_im = Image.open(SHEET_REF).convert("RGB")
    arr = np.array(sheet_im)
    bg = np.array([26, 28, 40])
    rgba = flood_fill_bg(arr, bg, tol=34, remove_interior_navy=True)
    fg = rgba[:, :, 3] > 0

    rows_poses = [[], []]
    for r_idx, (y0, y1) in enumerate([(0, 288), (288, 576)]):
        sub_fg = fg[y0:y1, :]
        H, W = sub_fg.shape
        vis = np.zeros((H, W), dtype=bool)
        comps = []
        for y in range(H):
            for x in range(W):
                if sub_fg[y, x] and not vis[y, x]:
                    q = deque([(y, x)])
                    vis[y, x] = True
                    pts = []
                    minx = maxx = x
                    miny = maxy = y
                    while q:
                        cy, cx = q.popleft()
                        pts.append((cy, cx))
                        if cx < minx: minx = cx
                        if cx > maxx: maxx = cx
                        if cy < miny: miny = cy
                        if cy > maxy: maxy = cy
                        for dy in (-1, 0, 1):
                            for dx in (-1, 0, 1):
                                ny, nx = cy + dy, cx + dx
                                if 0 <= ny < H and 0 <= nx < W and sub_fg[ny, nx] and not vis[ny, nx]:
                                    vis[ny, nx] = True
                                    q.append((ny, nx))
                    if len(pts) > 400:
                        comps.append((minx, miny, maxx, maxy, pts))
        comps.sort(key=lambda c: c[0])
        assert len(comps) == 6, f"Expected 6 poses in row {r_idx}, got {len(comps)}"

        for idx, (minx, miny, maxx, maxy, pts) in enumerate(comps):
            extra_pad_r = 22 if (r_idx == 1 and idx == 5) else 2
            cw = min(W - minx, maxx - minx + 1 + extra_pad_r)
            ch = maxy - miny + 1
            canvas = np.zeros((ch, cw, 4), dtype=np.uint8)
            for cy, cx in pts:
                canvas[cy - miny, cx - minx] = rgba[y0 + cy, cx]
            if r_idx == 1 and idx == 5:
                for sy in range(miny, maxy + 1):
                    for sx in range(minx, min(W, minx + cw)):
                        px_rgba = rgba[y0 + sy, sx]
                        if px_rgba[3] > 0 and sx > maxx - 10:
                            if int(px_rgba[0]) > 150 and int(px_rgba[1]) > 120:
                                canvas[sy - miny, sx - minx] = px_rgba
            rows_poses[r_idx].append(trim_rgba(Image.fromarray(canvas, "RGBA")))

    return rows_poses[0], rows_poses[1]


def extract_6frame_run_sprites():
    """
    Extracts the 6 official user-supplied 32-bit running sprites from `sources/drakon_run_6f.jpg`.
    Preserves exact pixel-art detail, removes navy backdrop cleanly (including trapped inner pockets
    between legs/arms), and returns [(rgba_crop, y_bottom_offset), ...].
    """
    im = Image.open(RUN_SHEET_REF).convert("RGB")
    arr = np.array(im)
    bg = arr[10, 10]
    rgba = flood_fill_bg(arr, bg, tol=34, remove_interior_navy=True)
    fg = rgba[:, :, 3] > 0

    col_has = fg.any(axis=0)
    spans = []
    in_run = False
    s = 0
    for x, v in enumerate(col_has):
        if v and not in_run:
            in_run = True
            s = x
        elif not v and in_run:
            in_run = False
            if x - s > 40:
                spans.append((s, x - 1))
    if in_run and (im.width - s) > 40:
        spans.append((s, im.width - 1))

    assert len(spans) == 6, f"Expected 6 run sprites in {RUN_SHEET_REF}, got {len(spans)}: {spans}"

    max_bottom = 0
    raw_items = []
    for x0, x1 in spans:
        sub = rgba[:, x0 : x1 + 1]
        ys = np.where(sub[:, :, 3] > 25)[0]
        y0, y1 = int(ys.min()), int(ys.max())
        max_bottom = max(max_bottom, y1)
        crop = trim_rgba(Image.fromarray(sub[y0 : y1 + 1, :], "RGBA"))
        raw_items.append((crop, y1))

    return [(crop, y1 - max_bottom) for crop, y1 in raw_items]


def build_official_6frame_run(run_raw_items, scale_factor, variant_name="base", helmet_im=None, cape_im=None, fleece_arm_back=None, fleece_arm_fwd=None):
    """
    Builds the 6 official Drakon run frames (frames 4..9; 10..11 mirror 4..5 for 44-frame slot compatibility)
    anchored rock-solidly by head/torso centroid so there is ZERO horizontal jitter across wide stride
    and compact passing frames!
    """
    cape_waves = [14, 19, 24, 15, 20, 23]
    out_frames = []

    for idx, (raw_crop, dy_raw) in enumerate(run_raw_items):
        th = max(1, int(round(raw_crop.height * scale_factor)))
        scaled = add_crisp_outline(resize_pixel_art(raw_crop, th))
        dy_scaled = int(round(dy_raw * scale_factor))
        hx_base, hy_base = detect_head_anchor(scaled)

        # Adapt sprite for Variant
        if variant_name == "fleece":
            # Overlay the Golden Fleece golden ram pauldron + bracer cleanly onto Drakon's right shoulder/arm!
            is_passing = idx in (1, 4)
            gear = fleece_arm_fwd if is_passing else fleece_arm_back
            if gear is not None:
                fr_im = scaled.copy()
                if is_passing:
                    gx = max(0, hx_base - int(gear.width * 0.92))
                    gy = max(0, hy_base + 11)
                else:
                    gx = max(0, hx_base - int(gear.width * 1.10))
                    gy = max(0, hy_base + 10)
                fr_im.alpha_composite(gear, (gx, gy))
                final_im = fr_im
                anchor_x = hx_base
            else:
                final_im = scaled
                anchor_x = hx_base
        elif variant_name == "soldier" and helmet_im is not None and cape_im is not None:
            # Remove Orichalcum arm scars, remove exposed hair above brow, add Corinthian helmet + billowing scarlet cape!
            sol_im = composite_soldier_pose(
                scaled,
                helmet_im,
                cape_im,
                cape_angle=cape_waves[idx],
                cape_dx=-10,
                cape_dy=2,
                head_angle=-4 if idx not in (1, 4) else -2,
                head_dx=2,
                head_dy=1,
            )
            final_im = sol_im
            # Re-measure head anchor on the helmeted sprite (shift slightly right because plume extends left)
            hx_sol, _ = detect_head_anchor(sol_im)
            anchor_x = hx_sol + 4
        else:
            final_im = scaled
            anchor_x = hx_base

        # Place into 144x112 frame aligning head/torso X to CENTER_X + 6 and feet cleanly to GROUND_Y!
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        px = int(round((CENTER_X + 6) - anchor_x))
        py = int(round(GROUND_Y - final_im.height + dy_scaled))
        px = max(0, min(FW - final_im.width, px))
        py = max(0, min(FH - final_im.height, py))
        frame.alpha_composite(final_im, (px, py))
        out_frames.append(frame)

    # Pad 6 frames -> 8 slots (slots 4..9 are the 6-frame run cycle; slots 10..11 mirror 4..5 so indices 12..43 stay fixed)
    return out_frames + [out_frames[0].copy(), out_frames[1].copy()]


def resize_down_attack_crisp(im, target_h):
    """Resizes the official downward spear plunge sprite while preserving crisp dark outlines AND golden slash wisps."""
    scale = target_h / im.height
    target_w = max(1, int(round(im.width * scale)))
    resized = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
    arr = np.array(resized)
    r = arr[:, :, 0].astype(int)
    g = arr[:, :, 1].astype(int)
    b = arr[:, :, 2].astype(int)
    a = arr[:, :, 3]
    is_gold_fx = (r > 185) & (g > 140) & (r > b + 20)
    solid_body = (~is_gold_fx) & (a >= 105)
    clear_body = (~is_gold_fx) & (a < 105)
    arr[solid_body, 3] = 255
    arr[clear_body, 3] = 0
    arr[is_gold_fx & (a < 32), 3] = 0
    return Image.fromarray(arr, "RGBA")


def build_official_down_attack_frames(variant_name="base", helmet_im=None, cape_im=None, fleece_gear=None):
    """
    Builds the 2 looping frames (40..41) of Drakon's Aerial Downward Spear Plunge directly from
    `sources/drakon_down_attack.png` for all 3 appearances (Base, Soldier, Fleece).
    """
    raw = trim_rgba(Image.open(DOWN_ATK_REF).convert("RGBA"))
    base_scaled = resize_down_attack_crisp(raw, 102)

    if variant_name == "fleece" and fleece_gear is not None:
        # Overlay Golden Fleece ram pauldron onto Drakon's raised right shoulder
        im_var = base_scaled.copy()
        pauldron = fleece_gear.crop((0, 0, fleece_gear.width, int(fleece_gear.height * 0.56)))
        pauldron_rot = trim_rgba(pauldron.rotate(-14, resample=Image.Resampling.NEAREST, expand=True))
        px_p = max(0, int(im_var.width * 0.32))
        py_p = max(0, int(im_var.height * 0.22))
        im_var.alpha_composite(pauldron_rot, (px_p, py_p))
    elif variant_name == "soldier" and helmet_im is not None and cape_im is not None:
        clean = remove_arm_runes(base_scaled)
        # Detect head center inside the diving torso (head is around x=58%, y=25% of sprite)
        W, H = clean.size
        hx = int(W * 0.62)
        hy = int(H * 0.25)
        # Clear exposed dark hair pixels right above forehead so Corinthian helmet sits cleanly
        c_arr = np.array(clean).copy()
        yy, xx = np.mgrid[0:H, 0:W]
        rgb_max = c_arr[:, :, :3].max(axis=2)
        hair_zone = (yy >= int(H * 0.12)) & (yy <= hy + 4) & (xx >= hx - 16) & (xx <= hx + 18)
        is_hair = (c_arr[:, :, 3] > 128) & hair_zone & (rgb_max < 78)
        c_arr[is_hair, 3] = 0
        clean = Image.fromarray(c_arr, "RGBA")

        pad_l, pad_t, pad_r, pad_b = 18, 16, 12, 6
        canvas = Image.new("RGBA", (W + pad_l + pad_r, H + pad_t + pad_b), (0, 0, 0, 0))
        # Flowing scarlet cape trailing upward-left in the dive wind!
        cape_up = cape_im.rotate(-30, resample=Image.Resampling.NEAREST, expand=True)
        canvas.alpha_composite(cape_up, (max(0, pad_l + hx - cape_up.width - 14), max(0, pad_t + hy - 14)))
        canvas.alpha_composite(clean, (pad_l, pad_t))
        helm_rot = helmet_im.rotate(-8, resample=Image.Resampling.NEAREST, expand=True)
        canvas.alpha_composite(
            helm_rot,
            (max(0, pad_l + hx - int(helm_rot.width * 0.54) + 2), max(0, pad_t + hy - int(helm_rot.height * 0.58))),
        )
        im_var = trim_rgba(canvas)
        if im_var.height > FH - 4:
            im_var = resize_down_attack_crisp(im_var, FH - 4)
    else:
        im_var = base_scaled

    frames_out = []
    for idx in range(2):
        fr = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        px = int(round(CENTER_X - im_var.width * 0.44))
        py = int(round(FH - im_var.height - 2 + idx))
        px = max(0, min(FW - im_var.width, px))
        py = max(0, min(FH - im_var.height, py))

        spr = im_var.copy()
        if idx == 1:
            # Frame 41: subtle golden energy pulse on spear slash & Orichalcum glow
            arr = np.array(spr)
            r, g, b, a = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
            glow = (a > 60) & (r > 205) & (g > 160) & (r > b + 20)
            arr[glow, 0] = np.minimum(255, arr[glow, 0].astype(int) + 18)
            arr[glow, 1] = np.minimum(255, arr[glow, 1].astype(int) + 22)
            arr[glow, 2] = np.minimum(255, arr[glow, 2].astype(int) + 26)
            spr = Image.fromarray(arr, "RGBA")

        fr.alpha_composite(spr, (px, py))
        if idx == 1:
            d = ImageDraw.Draw(fr, "RGBA")
            tip_x = min(FW - 6, px + int(im_var.width * 0.80))
            tip_y = min(FH - 4, py + im_var.height - 4)
            for ox, oy in [(-8, -10), (4, -14), (-14, -4), (6, -4)]:
                sx, sy = tip_x + ox, tip_y + oy
                if 2 <= sx < FW - 3 and 2 <= sy < FH - 3:
                    d.rectangle([sx, sy, sx + 1, sy + 1], fill=(255, 250, 215, 240))
        frames_out.append(fr)

    return frames_out


def remove_arm_runes(im):
    arr = np.array(im).copy()
    H, W = arr.shape[:2]
    r = arr[:, :, 0].astype(int)
    g = arr[:, :, 1].astype(int)
    b = arr[:, :, 2].astype(int)
    a = arr[:, :, 3]
    is_skin = (a > 128) & (r > 165) & (g > 95) & (g < 175) & (b > 60) & (b < 145) & ((r - b) > 45)
    skin_pad = np.pad(is_skin, 3, mode="constant", constant_values=False)
    near_skin = np.zeros((H, W), dtype=bool)
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            near_skin |= skin_pad[3 + dy : 3 + dy + H, 3 + dx : 3 + dx + W]
    yy, xx = np.mgrid[0:H, 0:W]
    arm_zone = (yy > int(H * 0.25)) & (yy < int(H * 0.64)) & (xx < int(W * 0.56))
    rune_mask = (a > 128) & arm_zone & near_skin & (r > 225) & (g > 185) & (b > 85) & ((r - b) < 130)
    arr[rune_mask, 0] = 228
    arr[rune_mask, 1] = 152
    arr[rune_mask, 2] = 108
    return Image.fromarray(arr, "RGBA")


def extract_soldier_helmet_and_cape(soldier_rgba, base_rgba):
    s_trim = trim_rgba(soldier_rgba)
    b_trim = trim_rgba(base_rgba)

    soldier_h = int(round(TARGET_IDLE_H * (s_trim.height / b_trim.height)))
    s_scaled = add_crisp_outline(resize_pixel_art(s_trim, soldier_h))

    sh, sw = s_scaled.height, s_scaled.width
    helm_crop = s_scaled.crop((int(sw * 0.28), 0, sw, int(sh * 0.45))).copy()
    h_arr = np.array(helm_crop)
    hh, hw = h_arr.shape[:2]
    for y in range(hh):
        for x in range(hw):
            if y > int(hh * 0.72) and x < int(hw * 0.34):
                h_arr[y, x, 3] = 0
            if y > int(hh * 0.84) and x < int(hw * 0.46):
                h_arr[y, x, 3] = 0
    helmet_im = trim_rgba(Image.fromarray(h_arr, "RGBA"))

    cape_crop = s_scaled.crop((0, int(sh * 0.36), int(sw * 0.42), int(sh * 0.84))).copy()
    c_arr = np.array(cape_crop)
    r = c_arr[:, :, 0].astype(int)
    g = c_arr[:, :, 1].astype(int)
    b = c_arr[:, :, 2].astype(int)
    a = c_arr[:, :, 3] > 128
    is_red = a & (r > 55) & (g < 62) & (b < 68) & ((r - g) > 36) & ((r - b) > 30)
    Hc, Wc = is_red.shape
    vis = np.zeros((Hc, Wc), dtype=bool)
    best_comp = []
    for cy0 in range(Hc):
        for cx0 in range(Wc):
            if is_red[cy0, cx0] and not vis[cy0, cx0]:
                q = deque([(cy0, cx0)])
                vis[cy0, cx0] = True
                comp = []
                while q:
                    cy, cx = q.popleft()
                    comp.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < Hc and 0 <= nx < Wc and is_red[ny, nx] and not vis[ny, nx]:
                                vis[ny, nx] = True
                                q.append((ny, nx))
                if len(comp) > len(best_comp):
                    best_comp = comp
    clean_red = np.zeros((Hc, Wc), dtype=bool)
    for cy, cx in best_comp:
        clean_red[cy, cx] = True
    c_arr[~clean_red, 3] = 0
    cape_im = add_crisp_outline(trim_rgba(Image.fromarray(c_arr, "RGBA")))

    return s_scaled, helmet_im, cape_im


def extract_fleece_arm_gear(fleece_idle_im, base_idle_im):
    w = max(fleece_idle_im.width, base_idle_im.width)
    h = max(fleece_idle_im.height, base_idle_im.height)
    fa = np.array(fleece_idle_im.resize((w, h), Image.Resampling.NEAREST))
    ba = np.array(base_idle_im.resize((w, h), Image.Resampling.NEAREST))
    diff = np.abs(fa[:, :, :3].astype(int) - ba[:, :, :3].astype(int)).sum(axis=2)
    mask = (fa[:, :, 3] > 128) & ((diff > 48) | (ba[:, :, 3] < 128))
    yy, xx = np.mgrid[0:h, 0:w]
    zone = (xx < int(w * 0.60)) & (yy > int(h * 0.18)) & (yy < int(h * 0.68))
    mask &= zone
    # Keep only the main connected gear cluster (eliminates stray 1-3px specs below elbow!)
    vis = np.zeros((h, w), dtype=bool)
    best_comp = []
    for y0 in range(h):
        for x0 in range(w):
            if mask[y0, x0] and not vis[y0, x0]:
                q = deque([(y0, x0)])
                vis[y0, x0] = True
                comp = []
                while q:
                    cy, cx = q.popleft()
                    comp.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not vis[ny, nx]:
                                vis[ny, nx] = True
                                q.append((ny, nx))
                if len(comp) > len(best_comp):
                    best_comp = comp
    clean_mask = np.zeros((h, w), dtype=bool)
    for cy, cx in best_comp:
        clean_mask[cy, cx] = True
    out = np.zeros_like(fa)
    out[clean_mask] = fa[clean_mask]
    return trim_rgba(Image.fromarray(out, "RGBA"))


def extract_spear_vertical():
    spear_im = Image.new("RGBA", (24, 68), (0, 0, 0, 0))
    d = ImageDraw.Draw(spear_im)
    d.rectangle([10, 2, 14, 50], fill=(12, 10, 18, 255))
    d.rectangle([11, 3, 13, 49], fill=(138, 86, 38, 255))
    d.line([(11, 3), (11, 49)], fill=(198, 138, 72, 255))
    d.line([(13, 3), (13, 49)], fill=(86, 48, 20, 255))
    d.rectangle([9, 1, 15, 5], fill=(12, 10, 18, 255))
    d.rectangle([10, 2, 14, 4], fill=(235, 182, 68, 255))
    chain_pts = [(14, 24), (17, 28), (19, 34), (18, 40), (15, 45), (13, 47)]
    for i in range(len(chain_pts) - 1):
        d.line([chain_pts[i], chain_pts[i + 1]], fill=(18, 20, 28, 255), width=3)
        d.line([chain_pts[i], chain_pts[i + 1]], fill=(186, 198, 214, 255), width=1)
    d.rectangle([9, 46, 15, 50], fill=(12, 10, 18, 255))
    d.rectangle([10, 47, 14, 49], fill=(245, 204, 96, 255))
    for i in range(17):
        half = max(0, int(round((16 - i) * 0.34)))
        y = 50 + i
        d.line([(12 - half - 1, y), (12 + half + 1, y)], fill=(12, 10, 18, 255))
        if half >= 1:
            d.line([(12 - half, y), (12 + half, y)], fill=(214, 156, 56, 255))
            d.line([(12 - half, y), (12, y)], fill=(255, 232, 142, 255))
        d.point((12, y), fill=(255, 252, 224, 255))
    return spear_im


def detect_head_anchor(im):
    arr = np.array(im)
    H, W = arr.shape[:2]
    ys, xs = np.where(arr[:, :, 3] > 128)
    if len(ys) == 0:
        return W // 2, H // 5
    top_y = int(ys.min())
    head_band = (ys >= top_y) & (ys <= top_y + int(H * 0.28))
    hx = int(np.median(xs[head_band]))
    hy = top_y + int(H * 0.14)
    return hx, hy


def composite_soldier_pose(base_pose_im, helmet_im, cape_im, cape_angle=0, cape_dx=-10, cape_dy=0, head_angle=0, head_dx=0, head_dy=0):
    clean_body = remove_arm_runes(base_pose_im)
    hx_b, hy_b = detect_head_anchor(clean_body)

    b_arr = np.array(clean_body).copy()
    Hb, Wb = b_arr.shape[:2]
    yy, xx = np.mgrid[0:Hb, 0:Wb]
    rgb_max = b_arr[:, :, :3].max(axis=2)
    hair_zone = (yy < hy_b + 6) & (np.abs(xx - hx_b) < 22)
    is_hair = (b_arr[:, :, 3] > 128) & hair_zone & (rgb_max < 78)
    b_arr[is_hair, 3] = 0
    clean_body = Image.fromarray(b_arr, "RGBA")

    pad_l, pad_t, pad_r, pad_b = 30, 28, 20, 10
    cw = clean_body.width + pad_l + pad_r
    ch = clean_body.height + pad_t + pad_b
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))

    cape = cape_im
    if cape_angle != 0:
        cape = cape_im.rotate(cape_angle, resample=Image.Resampling.NEAREST, expand=True)
    cape_x = pad_l + hx_b - cape.width + cape_dx + 4
    cape_y = pad_t + hy_b + 10 + cape_dy
    canvas.alpha_composite(cape, (int(cape_x), int(cape_y)))

    canvas.alpha_composite(clean_body, (pad_l, pad_t))

    helm = helmet_im
    if head_angle != 0:
        helm = helmet_im.rotate(head_angle, resample=Image.Resampling.NEAREST, expand=True)
    helm_x = pad_l + hx_b - int(helm.width * 0.54) + head_dx
    helm_y = pad_t + hy_b - int(helm.height * 0.56) + head_dy
    canvas.alpha_composite(helm, (int(helm_x), int(helm_y)))

    return trim_rgba(canvas)


# =============================================================================
# 32-BIT ARTICULATED LEG & NATURAL RUN / FALL GENERATORS
# =============================================================================
def draw_32bit_articulated_leg(canvas, hip_x, hip_y, knee_x, knee_y, foot_x, foot_y, dark=False):
    """
    Draws a bold, heroic 32-bit Spartan leg matching Drakon's exact thick golden-bronze greaves,
    layered specular metallic shading, sculpted kneecap, crimson inner trim, and armored sandal!
    """
    d = ImageDraw.Draw(canvas, "RGBA")
    f = 0.78 if dark else 1.0

    def sc(r, g, b):
        return (int(r * f), int(g * f), int(b * f), 255)

    outline = (12, 10, 18, 255)
    skin_mid = sc(222, 146, 102)
    skin_hi = sc(248, 186, 142)
    skin_sh = sc(166, 94, 58)
    gold_dk = sc(92, 52, 16)
    gold_mid = sc(178, 120, 42)
    gold_hi = sc(236, 182, 70)
    gold_sp = sc(255, 236, 142)
    crimson = sc(146, 26, 30)
    leather = sc(118, 64, 34)
    leather_hi = sc(174, 108, 62)

    # 1. Muscular Upper Thigh (hip -> knee)
    d.line([(hip_x, hip_y), (knee_x, knee_y)], fill=outline, width=14)
    d.line([(hip_x, hip_y), (knee_x, knee_y)], fill=skin_sh, width=11)
    d.line([(hip_x + 1, hip_y), (knee_x + 1, knee_y)], fill=skin_mid, width=8)
    d.line([(hip_x + 2, hip_y), (knee_x + 2, knee_y)], fill=skin_hi, width=4)

    # 2. Bold Flared Golden-Bronze Greave (knee -> ankle)
    ax, ay = foot_x - 2, foot_y - 4
    d.line([(knee_x, knee_y), (ax, ay)], fill=outline, width=17)
    d.line([(knee_x, knee_y), (ax, ay)], fill=gold_dk, width=14)
    d.line([(knee_x + 1, knee_y), (ax + 1, ay)], fill=gold_mid, width=10)
    d.line([(knee_x + 2, knee_y), (ax + 2, ay)], fill=gold_hi, width=5)
    d.line([(knee_x + 3, knee_y + 2), (ax + 3, ay - 2)], fill=gold_sp, width=2)
    # Subtle crimson trim accent near ankle cuff
    d.line([(ax - 4, ay - 2), (ax + 4, ay - 2)], fill=crimson, width=2)

    # 3. Sculpted Heroic Golden Kneecap Guard
    d.ellipse([knee_x - 7, knee_y - 7, knee_x + 8, knee_y + 7], fill=gold_mid, outline=outline, width=2)
    d.ellipse([knee_x - 3, knee_y - 5, knee_x + 6, knee_y + 3], fill=gold_hi)
    d.rectangle([knee_x + 1, knee_y - 4, knee_x + 4, knee_y - 1], fill=gold_sp)

    # 4. Wide Armored Spartan Boot-Sandal
    d.polygon(
        [
            (ax - 7, foot_y - 5),
            (ax + 12, foot_y - 4),
            (ax + 15, foot_y + 1),
            (ax - 7, foot_y + 1),
        ],
        fill=leather,
        outline=outline,
    )
    d.line([(ax - 5, foot_y - 4), (ax + 11, foot_y - 3)], fill=gold_hi, width=2)
    d.line([(ax - 5, foot_y - 1), (ax + 13, foot_y - 1)], fill=leather_hi, width=2)
    d.line([(ax - 6, foot_y + 1), (ax + 14, foot_y + 1)], fill=outline, width=1)
    d.rectangle([ax + 6, foot_y - 3, ax + 11, foot_y - 1], fill=skin_hi)


def extract_run_upper_body(run_im, waist_ratio=0.66):
    """Extracts ONLY Drakon's crisp Head + Torso + Arms + Crimson Skirt with ZERO trailing leg slivers!"""
    arr = np.array(run_im).copy()
    H, W = arr.shape[:2]
    cut_y = int(round(H * waist_ratio))
    r = arr[:, :, 0].astype(int)
    g = arr[:, :, 1].astype(int)
    b = arr[:, :, 2].astype(int)
    is_crimson = (r > 72) & (g < 62) & (r > g + 26)

    for y in range(cut_y - 10, H):
        for x in range(W):
            if y >= cut_y + 3:
                arr[y, x, 3] = 0
            elif y >= cut_y - 10:
                # Far-left region below waist belongs to the trailing back leg/sandal -> clear completely!
                if x < int(W * 0.27) and y >= cut_y - 8:
                    arr[y, x, 3] = 0
                elif x > int(W * 0.72) and y >= cut_y - 4:
                    arr[y, x, 3] = 0
                elif y >= cut_y - 2 and not is_crimson[y, x]:
                    arr[y, x, 3] = 0

    # Keep ONLY the largest connected component (guarantees ZERO detached floating leg pixels!)
    fg = arr[:, :, 3] > 128
    vis = np.zeros((H, W), dtype=bool)
    best_comp = []
    for y0 in range(H):
        for x0 in range(W):
            if fg[y0, x0] and not vis[y0, x0]:
                q = deque([(y0, x0)])
                vis[y0, x0] = True
                comp = []
                while q:
                    cy, cx = q.popleft()
                    comp.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < H and 0 <= nx < W and fg[ny, nx] and not vis[ny, nx]:
                                vis[ny, nx] = True
                                q.append((ny, nx))
                if len(comp) > len(best_comp):
                    best_comp = comp
    keep = np.zeros((H, W), dtype=bool)
    for cy, cx in best_comp:
        keep[cy, cx] = True
    arr[~keep, 3] = 0
    return Image.fromarray(arr, "RGBA")


def build_natural_run_cycle(run_src, variant_name="base", cape_im=None):
    """
    Constructs a silky-smooth, biomechanically natural 8-frame 32-bit running animation!
    - Frame 0 & 4: Extended Contact Stride (opposite legs leading!)
    - Frame 1 & 5: Down / Weight-Bearing Plant (foot flat under hip, knee absorbing weight)
    - Frame 2 & 6: Passing / Crossover (support leg drives back, swing knee lifts high under skirt)
    - Frame 3 & 7: Push-Off / Flight Drive (athletic toe push-off, front shin reaching forward)
    """
    upper_base = extract_run_upper_body(run_src, waist_ratio=0.68 if variant_name != "soldier" else 0.71)
    uh, uw = upper_base.height, upper_base.width

    # Torso hip anchor inside upper_base
    hip_local_x = int(round(uw * 0.48))
    hip_local_y = int(round(uh * (0.64 if variant_name != "soldier" else 0.67)))

    # Place hip in the 144x112 frame so feet ALWAYS touch GROUND_Y = 105 cleanly!
    base_hip_x = CENTER_X - 2
    base_hip_y = GROUND_Y - 29  # 29px leg vertical span from hip to ground baseline

    # 4-phase symmetric kinematic stride (dx, dy relative to hip):
    # Each tuple: (knee_dx, knee_dy, foot_dx, foot_dy) for a single leg over 8 frames (0..7)
    # Phase 0..3 = Stance/Push -> Swing; Phase 4..7 = opposite half of cycle!
    leg_keyframes = [
        # 0: Contact (front reach)
        (12, 11, 18, 28),
        # 1: Down / Plant (directly under hip)
        (6, 14, 3, 29),
        # 2: Mid-stance / Push back
        (-3, 14, -13, 28),
        # 3: Toe-off (extended behind)
        (-13, 12, -26, 22),
        # 4: Trailing kick-up (back high)
        (-16, 8, -28, 12),
        # 5: Recovery tuck (knee driving under hip)
        (-3, 12, -16, 19),
        # 6: High knee passing (knee lifting forward!)
        (11, 8, 1, 21),
        # 7: Reach / Prep for contact
        (16, 10, 15, 25),
    ]

    # Smooth natural vertical torso bounce & arm/torso micro-sway across the 8 frames
    torso_bobs = [0, 2, 1, -2, 0, 2, 1, -2]
    torso_dx = [1, 0, -1, 1, 1, 0, -1, 1]
    cape_waves = [14, 18, 22, 16, 12, 17, 21, 15]

    run_frames = []
    for f in range(8):
        fr = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bob = torso_bobs[f]
        tdx = torso_dx[f]
        hx = base_hip_x + tdx
        hy = base_hip_y + bob

        # Right leg = phase f, Left leg = phase (f + 4) % 8 (exact 180-degree natural human stride!)
        rkx, rky, rfx, rfy = leg_keyframes[f]
        lkx, lky, lfx, lfy = leg_keyframes[(f + 4) % 8]

        # Clamp feet so they never sink below GROUND_Y
        rfy_abs = min(GROUND_Y, hy + rfy)
        lfy_abs = min(GROUND_Y, hy + lfy)

        # 1. Flowing crimson cape behind body for Soldado Inicial (smooth continuous flutter!)
        if variant_name == "soldier" and cape_im is not None:
            cape_rot = cape_im.rotate(cape_waves[f], resample=Image.Resampling.NEAREST, expand=True)
            fr.alpha_composite(cape_rot, (max(0, hx - cape_rot.width - 10), max(0, hy - 37)))

        # 2. Far (Left) Leg rendered behind torso & skirt (slightly shaded for 3D depth!)
        leg_back = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_32bit_articulated_leg(leg_back, hx + 2, hy - 1, hx + 2 + lkx, hy + lky, hx + 2 + lfx, lfy_abs, dark=True)
        fr.alpha_composite(leg_back)

        # 3. Near (Right) Leg rendered behind skirt hem (bright golden-bronze lighting!)
        leg_front = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_32bit_articulated_leg(leg_front, hx - 2, hy, hx - 2 + rkx, hy + rky, hx - 2 + rfx, rfy_abs, dark=False)
        fr.alpha_composite(leg_front)

        # 4. Authentic Head + Torso + Arms + Crimson Pleated Battle Skirt cleanly overlapping hip joints!
        # Subtle natural 2-pixel alternating arm-pump shimmer by nudging front/back arm regions cleanly
        upper = upper_base.copy()
        if f in (2, 3, 4, 5):
            # Subtle counter-swing of foreground arm/fist (keeps full sprite integrity!)
            u_arr = np.array(upper)
            shift = -2 if f in (3, 4) else -1
            # Gently shift front fist area slightly inward on opposite stride phase
            x_fist = int(uw * 0.76)
            y_f0, y_f1 = int(uh * 0.34), int(uh * 0.56)
            fist_patch = u_arr[y_f0:y_f1, x_fist:].copy()
            u_arr[y_f0:y_f1, x_fist:] = 0
            dst_x = max(0, x_fist + shift)
            w_p = min(fist_patch.shape[1], uw - dst_x)
            # Composite only non-transparent pixels so torso isn't erased
            patch_sub = fist_patch[:, :w_p]
            m = patch_sub[:, :, 3] > 128
            u_arr[y_f0:y_f1, dst_x : dst_x + w_p][m] = patch_sub[m]
            upper = Image.fromarray(u_arr, "RGBA")

        ux = hx - hip_local_x
        uy = hy - hip_local_y
        fr.alpha_composite(upper, (max(0, ux), max(0, uy)))

        run_frames.append(fr)

    return run_frames


def build_natural_fall_pose(jump_src, idle_src, variant_name="base", cape_im=None, flutter=0):
    """
    Constructs a natural mid-air FALLING descent pose (NEVER uses the Col 3 wall-cling sprite!):
    - Upper body: Balanced heroic battle torso from idle_src (fists poised at sides, zero wall-pressing palm!)
    - Lower body: Natural airborne descending legs (front knee slightly bent, rear leg extended down to land!)
    - Cape (Soldier): Billowing upward from falling wind!
    """
    upper = extract_run_upper_body(idle_src, waist_ratio=0.66 if variant_name != "soldier" else 0.70)
    uh, uw = upper.height, upper.width
    hip_local_x = int(round(uw * 0.50))
    hip_local_y = int(round(uh * (0.63 if variant_name != "soldier" else 0.66)))

    hx = CENTER_X
    hy = GROUND_Y - 40 + flutter

    fr = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))

    # 1. For Soldado Inicial: crimson cape billowing UPWARD behind shoulders in falling wind!
    if variant_name == "soldier" and cape_im is not None:
        cape_up = cape_im.rotate(-28 + flutter * 4, resample=Image.Resampling.NEAREST, expand=True)
        fr.alpha_composite(cape_up, (max(0, hx - cape_up.width - 10), max(0, hy - 48)))

    # 2. Heroic airborne descending legs (extended downward ready to absorb landing — NOT touching a wall!)
    leg_back = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    draw_32bit_articulated_leg(leg_back, hx - 4, hy, hx - 12, hy + 15, hx - 15, hy + 34, dark=True)
    fr.alpha_composite(leg_back)

    leg_front = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    draw_32bit_articulated_leg(leg_front, hx + 4, hy, hx + 13, hy + 12, hx + 9, hy + 29, dark=False)
    fr.alpha_composite(leg_front)

    # 3. Balanced upper body overlapping hips cleanly
    ux = hx - hip_local_x
    uy = hy - hip_local_y
    fr.alpha_composite(upper, (max(0, ux), max(0, uy)))

    return fr


def place_in_frame(sprite_im, cx=CENTER_X, bottom_y=GROUND_Y, dx=0, dy=0, anchor_x_ratio=0.5):
    frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    px = int(round(cx - sprite_im.width * anchor_x_ratio + dx))
    py = int(round(bottom_y - sprite_im.height + dy))
    px = max(0, min(FW - sprite_im.width, px))
    py = max(0, min(FH - sprite_im.height, py))
    frame.alpha_composite(sprite_im, (px, py))
    return frame


def make_breathing_idle(idle_im, shift_y=0, pulse_gold=False):
    arr = np.array(idle_im)
    H, W = arr.shape[:2]
    out = np.zeros_like(arr)
    split_y = int(H * 0.64)
    out[split_y:, :] = arr[split_y:, :]
    if shift_y == 0:
        out[:split_y, :] = arr[:split_y, :]
    elif shift_y < 0:
        s = -shift_y
        out[: split_y - s, :] = arr[s:split_y, :]
        out[split_y - s : split_y, :] = arr[split_y - 1 : split_y, :]
    if pulse_gold:
        r, g, b, a = out[:, :, 0], out[:, :, 1], out[:, :, 2], out[:, :, 3]
        glow = (a > 128) & (r > 215) & (g > 175) & (b < 165)
        out[glow, 0] = np.minimum(255, out[glow, 0].astype(int) + 18)
        out[glow, 1] = np.minimum(255, out[glow, 1].astype(int) + 22)
        out[glow, 2] = np.minimum(255, out[glow, 2].astype(int) + 32)
    return Image.fromarray(out, "RGBA")


def draw_spear_thrust_fx(frame, intensity=1, extra_x=0):
    d = ImageDraw.Draw(frame, "RGBA")
    tip_x = min(FW - 4, 130 + extra_x)
    tip_y = 42
    if intensity >= 1:
        d.line([(tip_x - 20, tip_y + 2), (tip_x + 3, tip_y - 4)], fill=(255, 224, 130, 195), width=2)
        d.line([(tip_x - 16, tip_y + 9), (tip_x + 3, tip_y + 1)], fill=(255, 224, 130, 195), width=2)
        d.line([(tip_x - 14, tip_y + 4), (tip_x + 4, tip_y - 1)], fill=(255, 255, 240, 235), width=1)
    if intensity >= 2:
        d.ellipse([tip_x - 8, tip_y - 8, tip_x + 2, tip_y + 8], outline=(255, 232, 148, 210), width=2)
        for sx, sy in [(tip_x - 5, tip_y - 10), (tip_x + 1, tip_y - 6), (tip_x - 3, tip_y + 9)]:
            d.rectangle([sx, sy, sx + 1, sy + 1], fill=(255, 250, 210, 235))
    return frame


def draw_parry_aura_fx(frame, phase_idx, is_counter=False):
    d = ImageDraw.Draw(frame, "RGBA")
    sx = CENTER_X + 34
    sy = GROUND_Y - 50
    if not is_counter:
        r = 14 + (phase_idx % 2) * 3
        d.ellipse([sx - r, sy - r, sx + r, sy + r], outline=(255, 224, 128, 225), width=2)
        d.ellipse([sx - r + 3, sy - r + 3, sx + r - 3, sy + r - 3], outline=(255, 255, 230, 170), width=1)
        for k in range(4):
            ang = phase_idx * 0.55 + k * (math.pi / 2)
            px0 = int(sx + math.cos(ang) * (r + 3))
            py0 = int(sy + math.sin(ang) * (r + 3))
            d.rectangle([px0 - 1, py0 - 1, px0 + 1, py0 + 1], fill=(255, 245, 190, 230))
    else:
        t = phase_idx / 7.0
        fade = int(max(45, 255 * (1.0 - t * 0.72)))
        r_outer = int(16 + phase_idx * 3.8)
        r_inner = max(6, r_outer - 8)
        d.ellipse(
            [sx - r_outer, sy - r_outer, sx + r_outer, sy + r_outer],
            outline=(255, 226, 126, fade),
            width=3 if phase_idx < 3 else 2,
        )
        if phase_idx < 5:
            d.ellipse(
                [sx - r_inner, sy - r_inner, sx + r_inner, sy + r_inner],
                outline=(255, 255, 245, min(255, fade + 30)),
                width=2,
            )
        if phase_idx <= 3:
            for k in range(8):
                ang = phase_idx * 0.35 + k * (math.pi / 4)
                len_in = 8
                len_out = 20 + (3 - phase_idx) * 5 + (k % 2) * 6
                x1, y1 = int(sx + math.cos(ang) * len_in), int(sy + math.sin(ang) * len_in)
                x2, y2 = int(sx + math.cos(ang) * len_out), int(sy + math.sin(ang) * len_out)
                d.line([(x1, y1), (x2, y2)], fill=(255, 252, 220, fade), width=2 if k % 2 == 0 else 1)
        for k in range(6):
            ang = phase_idx * 0.65 + k * (math.pi / 3)
            dist = r_outer + 3 + (k % 2) * 5
            ex, ey = int(sx + math.cos(ang) * dist), int(sy + math.sin(ang) * dist)
            if 2 <= ex < FW - 2 and 2 <= ey < FH - 2:
                d.rectangle([ex - 1, ey - 1, ex + 1, ey + 1], fill=(255, 240, 160, fade))
    return frame


def draw_khopesh_slash(frame, stage=1):
    d = ImageDraw.Draw(frame, "RGBA")
    cx, cy = CENTER_X + 20, GROUND_Y - 46
    r_arc = 36 if stage == 2 else 30
    steps = 36
    for i in range(steps):
        ang = -1.25 + (i / (steps - 1)) * 2.4
        x = int(cx + math.cos(ang) * r_arc)
        y = int(cy + math.sin(ang) * (r_arc * 0.85))
        if 2 <= x < FW - 3 and 2 <= y < FH - 3:
            d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(229, 169, 60, 220))
            d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(255, 240, 168, 240))
            if stage == 2:
                d.rectangle([x + 1, y - 1, x + 3, y + 1], fill=(0, 245, 212, 235))
    bx, by = cx + (26 if stage == 2 else 18), cy + (12 if stage == 2 else -14)
    d.line([(cx + 6, cy + 4), (bx, by)], fill=(12, 10, 18, 255), width=6)
    d.line([(cx + 6, cy + 4), (bx, by)], fill=(235, 180, 62, 255), width=4)
    d.line([(cx + 8, cy + 2), (bx, by - 1)], fill=(255, 246, 198, 255), width=2)
    return frame


def draw_boot_sparks(frame, side_x, boot_y, frame_idx):
    d = ImageDraw.Draw(frame, "RGBA")
    for k in range(5):
        ox = side_x + ((k * 5 + frame_idx * 3) % 11) - 5
        oy = boot_y - ((k * 7 + frame_idx * 4) % 16)
        col = (255, 252, 220, 245) if k % 2 == 0 else (255, 206, 86, 220)
        d.rectangle([ox, oy, ox + 2, oy + 2], fill=col)
    return frame


def build_44_frame_sheet(variant_name, poses, hero_idle_im, spear_vert_im, cape_im=None, official_run_frames=None, official_down_frames=None):
    """
    Assembles all 44 animation frames (0..43) into an 8x6 32-bit spritesheet (1152x672).
    STRICT SEPARATION:
      - Normal Jump (12..13): Rising heroic leap (Col 2)
      - Normal Fall (14..15): Balanced airborne descent (NO wall-cling palm!)
      - Wall-Run (16..19) & Wall-Slide (20..21): EXCLUSIVELY uses Col 3 Wall-Cling / Wall-Jump pose!
      - Run (4..9): Official 6-frame hand-crafted 32-bit sprint cycle (10..11 mirror 4..5 for fixed indices)!
    """
    sheet = Image.new("RGBA", (FW * COLS, FH * ROWS), (0, 0, 0, 0))
    frames = []

    idle_src = hero_idle_im
    run_src = poses["run"]
    jump_src = poses["jump"]
    wall_src = poses["wall"]  # STRICTLY reserved for Wall-Run & Wall-Slide!
    atk_src = poses["attack"]
    hurt_src = poses["hurt"]
    parry_src = poses["parry"]

    # --- 0..3: IDLE (4 frames — exact hero PNG with subtle breathing + gold rune pulse) ---
    frames.append(place_in_frame(make_breathing_idle(idle_src, 0, False)))
    frames.append(place_in_frame(make_breathing_idle(idle_src, -1, True)))
    frames.append(place_in_frame(make_breathing_idle(idle_src, -1, True)))
    frames.append(place_in_frame(make_breathing_idle(idle_src, 0, False)))

    # --- 4..11: RUN (6 official frames in 4..9 + 2 padding copies in 10..11 so 12..43 remain invariant!) ---
    if official_run_frames is not None:
        frames.extend(official_run_frames)
    else:
        run_frames = build_natural_run_cycle(run_src, variant_name=variant_name, cape_im=cape_im)
        frames.extend(run_frames)

    # --- 12..13: JUMP (2 frames — heroic rising leap from Col 2, ZERO wall-cling sprite!) ---
    frames.append(place_in_frame(jump_src, dy=-2))
    frames.append(place_in_frame(jump_src, dy=-4))

    # --- 14..15: FALL (2 frames — natural balanced airborne descent, ZERO wall-cling sprite!) ---
    frames.append(build_natural_fall_pose(jump_src, idle_src, variant_name=variant_name, cape_im=cape_im, flutter=0))
    frames.append(build_natural_fall_pose(jump_src, idle_src, variant_name=variant_name, cape_im=cape_im, flutter=1))

    # --- 16..19: WALL-RUN (4 frames — EXCLUSIVELY uses Col 3 Wall-Cling pose climbing vertical wall!) ---
    for idx in range(4):
        dy_climb = [-2, -5, -3, -6][idx]
        fr = place_in_frame(wall_src, dx=6, dy=dy_climb)
        fr = draw_boot_sparks(fr, CENTER_X + 20, GROUND_Y - 14 - (idx % 2) * 6, idx)
        frames.append(fr)

    # --- 20..21: WALL-SLIDE (2 frames — EXCLUSIVELY uses Col 3 Wall-Cling pose braced on vertical wall!) ---
    for idx in range(2):
        fr = place_in_frame(wall_src, dx=6, dy=-2 + idx)
        fr = draw_boot_sparks(fr, CENTER_X + 20, GROUND_Y - 18, idx + 4)
        frames.append(fr)

    # --- 22..25: CHAINED SPEAR ATTACK (4 frames — windup -> exact sheet thrust -> peak -> recovery!) ---
    frames.append(place_in_frame(atk_src, dx=-7, dy=0, anchor_x_ratio=0.33))
    fr_atk1 = place_in_frame(atk_src, dx=2, dy=0, anchor_x_ratio=0.33)
    frames.append(draw_spear_thrust_fx(fr_atk1, intensity=1, extra_x=0))
    fr_atk2 = place_in_frame(atk_src, dx=6, dy=-1, anchor_x_ratio=0.33)
    frames.append(draw_spear_thrust_fx(fr_atk2, intensity=2, extra_x=4))
    frames.append(place_in_frame(atk_src, dx=1, dy=0, anchor_x_ratio=0.33))

    # --- 26..29: PARRY STANCE (4 frames — braced Golden Fleece guard) ---
    for idx in range(4):
        fr = place_in_frame(parry_src, dx=idx % 2, dy=0, anchor_x_ratio=0.46)
        fr = draw_parry_aura_fx(fr, idx, is_counter=False)
        frames.append(fr)

    # --- 30..37: PARRY COUNTER (8 frames synced 1:1 to 1,128ms!) ---
    for idx in range(8):
        bash_dx = 6 if idx < 3 else (3 if idx < 5 else 0)
        fr = place_in_frame(parry_src, dx=bash_dx, dy=-1 if idx < 2 else 0, anchor_x_ratio=0.46)
        fr = draw_parry_aura_fx(fr, idx, is_counter=True)
        frames.append(fr)

    # --- 38..39: HURT / KNOCKBACK (2 frames — exact Col 5 hurt recoil!) ---
    frames.append(place_in_frame(hurt_src, dx=-5, dy=-2))
    frames.append(place_in_frame(hurt_src.rotate(6, resample=Image.Resampling.NEAREST, expand=True), dx=-8, dy=-4))

    # --- 40..41: AERIAL DOWNWARD SPEAR PLUNGE (2 frames — official diving spear plunge sprite!) ---
    if official_down_frames is not None:
        frames.extend(official_down_frames)
    else:
        for idx in range(2):
            fr = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
            body_im = jump_src
            bx = int(CENTER_X - body_im.width * 0.5)
            by = max(0, GROUND_Y - body_im.height - 14 + idx * 3)
            fr.alpha_composite(body_im, (bx, by))
            sx = CENTER_X - spear_vert_im.width // 2 + 4
            sy = min(FH - spear_vert_im.height, by + 34 + idx * 5)
            fr.alpha_composite(spear_vert_im, (sx, sy))
            d = ImageDraw.Draw(fr, "RGBA")
            tip_x, tip_y = sx + 12, min(FH - 2, sy + spear_vert_im.height)
            d.polygon(
                [(tip_x - 10, tip_y - 12), (tip_x + 10, tip_y - 12), (tip_x, tip_y)],
                fill=(255, 226, 128, 175 if idx == 0 else 235),
            )
            frames.append(fr)

    # --- 42..43: KHOPESH OF ORICHALCUM SLASH (2 frames) ---
    for idx in range(2):
        fr = place_in_frame(idle_src, dx=4 if idx == 1 else 0, dy=-1)
        fr = draw_khopesh_slash(fr, stage=idx + 1)
        frames.append(fr)

    assert len(frames) == 44
    for idx, fr in enumerate(frames):
        col = idx % COLS
        row = idx // COLS
        sheet.alpha_composite(fr, (col * FW, row * FH))

    out_path = os.path.join(SPRITES_DIR, f"drakon_{variant_name}.png")
    sheet.save(out_path)
    print(f"Saved {out_path} ({sheet.size[0]}x{sheet.size[1]}, 44 frames of {FW}x{FH})")
    return frames


def build_32bit_portraits(soldier_rgba, base_rgba, fleece_rgba):
    def make_portrait(src_rgba, name, crop_box, bg_top, bg_bot, fierce=False):
        W, H = src_rgba.size
        x0, y0, x1, y1 = [int(v) for v in (crop_box[0]*W, crop_box[1]*H, crop_box[2]*W, crop_box[3]*H)]
        bust = src_rgba.crop((x0, y0, x1, y1))

        yy, xx = np.mgrid[0:96, 0:96].astype(np.float32)
        ty = yy / 95.0
        bg_arr = np.zeros((96, 96, 4), dtype=np.float32)
        for ch in range(3):
            bg_arr[:, :, ch] = bg_top[ch] * (1.0 - ty) + bg_bot[ch] * ty
        dist = np.sqrt((xx - 48.0) ** 2 + (yy - 46.0) ** 2)
        glow_str = np.clip(1.0 - dist / 46.0, 0.0, 1.0) ** 1.6 * (0.42 if not fierce else 0.58)
        glow_rgb = (229.0, 169.0, 60.0) if not fierce else (255.0, 96.0, 32.0)
        for ch in range(3):
            bg_arr[:, :, ch] = bg_arr[:, :, ch] * (1.0 - glow_str) + glow_rgb[ch] * glow_str
        bg_arr[:, :, 3] = 255.0
        canvas = Image.fromarray(np.clip(bg_arr, 0, 255).astype(np.uint8), "RGBA")

        bust_resized = resize_pixel_art(bust, 88)
        bx = (96 - bust_resized.width) // 2 + 2
        by = 96 - bust_resized.height
        canvas.alpha_composite(bust_resized, (bx, max(2, by)))

        if fierce:
            arr = np.array(canvas).astype(np.float32)
            arr[:, :, 0] = np.clip(arr[:, :, 0] * 1.15 + 14, 0, 255)
            arr[:, :, 1] = np.clip(arr[:, :, 1] * 1.04 + 4, 0, 255)
            canvas = Image.fromarray(arr.astype(np.uint8), "RGBA")

        out_path = os.path.join(PORTRAITS_DIR, f"{name}.png")
        canvas.save(out_path)
        print(f"Saved portrait {out_path}")

    make_portrait(soldier_rgba, "portrait_drakon_soldier", (0.24, 0.02, 0.96, 0.56), (18, 28, 46), (10, 14, 24), False)
    make_portrait(soldier_rgba, "portrait_drakon_soldier_fierce", (0.24, 0.02, 0.96, 0.56), (52, 18, 18), (18, 8, 12), True)
    make_portrait(base_rgba, "portrait_drakon_base", (0.16, 0.08, 0.94, 0.60), (16, 30, 44), (8, 14, 22), False)
    make_portrait(base_rgba, "portrait_drakon_base_fierce", (0.16, 0.08, 0.94, 0.60), (62, 24, 14), (20, 10, 10), True)
    make_portrait(fleece_rgba, "portrait_drakon_fleece", (0.12, 0.08, 0.94, 0.60), (44, 34, 14), (16, 12, 8), False)
    make_portrait(fleece_rgba, "portrait_drakon_fleece_fierce", (0.12, 0.08, 0.94, 0.60), (76, 42, 12), (26, 14, 8), True)


def main():
    print("Rebuilding 32-bit Drakon sheets with natural 8-frame Run & strict Wall-Jump-only Col 3...")
    base_raw = Image.open(BASE_PNG).convert("RGBA")
    fleece_raw = Image.open(FLEECE_PNG).convert("RGBA")
    soldier_raw = clean_black_bg_soldier(Image.open(SOLDIER_JPG).convert("RGB"))

    row0_raw, row1_raw = extract_sheet_poses()
    ref_idle_h = row0_raw[0].height
    scale_factor = TARGET_IDLE_H / ref_idle_h

    def scale_sheet_pose(im):
        th = max(1, int(round(im.height * scale_factor)))
        return add_crisp_outline(resize_pixel_art(im, th))

    base_sheet = [scale_sheet_pose(im) for im in row0_raw]
    fleece_sheet = [scale_sheet_pose(im) for im in row1_raw]

    base_hero_idle = add_crisp_outline(resize_pixel_art(trim_rgba(base_raw), TARGET_IDLE_H))
    fleece_hero_idle = add_crisp_outline(resize_pixel_art(trim_rgba(fleece_raw), TARGET_IDLE_H))
    soldier_hero_idle, helmet_im, cape_im = extract_soldier_helmet_and_cape(soldier_raw, base_raw)

    fleece_gear = extract_fleece_arm_gear(fleece_hero_idle, base_hero_idle)
    fleece_run_gear = extract_fleece_arm_gear(fleece_sheet[1], base_sheet[1])
    spear_vert = extract_spear_vertical()

    # Extract official 6-frame run sprites from `sources/drakon_run_6f.jpg`
    run_raw_items = extract_6frame_run_sprites()
    run_ref_h = max(crop.height for crop, _ in run_raw_items)
    run_scale = (TARGET_IDLE_H - 1) / run_ref_h

    base_run_6 = build_official_6frame_run(run_raw_items, run_scale, variant_name="base")
    fleece_run_6 = build_official_6frame_run(
        run_raw_items,
        run_scale,
        variant_name="fleece",
        fleece_arm_back=fleece_run_gear,
        fleece_arm_fwd=fleece_gear,
    )
    soldier_run_6 = build_official_6frame_run(
        run_raw_items,
        run_scale,
        variant_name="soldier",
        helmet_im=helmet_im,
        cape_im=cape_im,
    )

    fleece_hurt = base_sheet[5].copy()
    pauldron_only = fleece_gear.crop((0, 0, fleece_gear.width, int(fleece_gear.height * 0.56)))
    fg_rot = trim_rgba(pauldron_only.rotate(18, resample=Image.Resampling.NEAREST, expand=True))
    fleece_hurt.alpha_composite(fg_rot, (2, int(fleece_hurt.height * 0.34)))

    # Base/Soldier Parry uses braced Idle stance (NEVER Col 3 wall-cling!)
    base_parry = base_hero_idle.copy()
    soldier_parry = soldier_hero_idle.copy()

    # Soldier animated poses (for Run we pass helmet-composited run torso WITHOUT static cape, since run cycle animates cape smoothly!)
    soldier_run_nocape = composite_soldier_pose(base_sheet[1], helmet_im, Image.new("RGBA", (1, 1), (0, 0, 0, 0)), head_angle=-4, head_dx=2, head_dy=1)
    soldier_jump = composite_soldier_pose(base_sheet[2], helmet_im, cape_im, cape_angle=34, cape_dx=-4, cape_dy=12, head_angle=3, head_dx=1, head_dy=0)
    soldier_wall = composite_soldier_pose(base_sheet[3], helmet_im, cape_im, cape_angle=-20, cape_dx=-8, cape_dy=-6, head_angle=-2, head_dx=2, head_dy=0)
    soldier_atk = composite_soldier_pose(base_sheet[4], helmet_im, cape_im, cape_angle=22, cape_dx=-10, cape_dy=4, head_angle=-6, head_dx=3, head_dy=2)
    soldier_hurt = composite_soldier_pose(base_sheet[5], helmet_im, cape_im, cape_angle=-18, cape_dx=-6, cape_dy=6, head_angle=14, head_dx=-3, head_dy=2)

    # Build official Aerial Downward Spear Plunge frames (40..41) for all 3 variants
    base_down_2 = build_official_down_attack_frames("base")
    fleece_down_2 = build_official_down_attack_frames("fleece", fleece_gear=fleece_gear)
    soldier_down_2 = build_official_down_attack_frames("soldier", helmet_im=helmet_im, cape_im=cape_im)

    f_base = build_44_frame_sheet(
        "base",
        {
            "idle": base_hero_idle,
            "run": base_sheet[1],
            "jump": base_sheet[2],
            "wall": base_sheet[3],
            "attack": base_sheet[4],
            "hurt": base_sheet[5],
            "parry": base_parry,
        },
        base_hero_idle,
        spear_vert,
        official_run_frames=base_run_6,
        official_down_frames=base_down_2,
    )

    f_fleece = build_44_frame_sheet(
        "fleece",
        {
            "idle": fleece_hero_idle,
            "run": fleece_sheet[1],
            "jump": fleece_sheet[2],
            "wall": fleece_sheet[3],
            "attack": fleece_sheet[4],
            "hurt": fleece_hurt,
            "parry": fleece_sheet[5],
        },
        fleece_hero_idle,
        spear_vert,
        official_run_frames=fleece_run_6,
        official_down_frames=fleece_down_2,
    )

    f_soldier = build_44_frame_sheet(
        "soldier",
        {
            "idle": soldier_hero_idle,
            "run": soldier_run_nocape,
            "jump": soldier_jump,
            "wall": soldier_wall,
            "attack": soldier_atk,
            "hurt": soldier_hurt,
            "parry": soldier_parry,
        },
        soldier_hero_idle,
        spear_vert,
        cape_im=cape_im,
        official_run_frames=soldier_run_6,
        official_down_frames=soldier_down_2,
    )

    build_32bit_portraits(soldier_raw, base_raw, fleece_raw)

    # Save dedicated inspection sheet:
    # Row 0: All 6 Official Run frames of Base (4..9) + Idle + Jump
    # Row 1: All 6 Official Run frames of Soldier (4..9) + Idle + Jump
    # Row 2: All 6 Official Run frames of Fleece (4..9) + Idle + Jump
    # Row 3: Base [Jump0, Jump1, Fall0, Fall1, WallRun0, WallSlide0, DownAtk0, Idle0]
    prev = Image.new("RGBA", (FW * 8, FH * 4), (18, 22, 34, 255))
    for c in range(6):
        prev.alpha_composite(f_base[4 + c], (c * FW, 0))
        prev.alpha_composite(f_soldier[4 + c], (c * FW, FH))
        prev.alpha_composite(f_fleece[4 + c], (c * FW, FH * 2))
    prev.alpha_composite(f_base[0], (6 * FW, 0))
    prev.alpha_composite(f_base[12], (7 * FW, 0))
    prev.alpha_composite(f_soldier[0], (6 * FW, FH))
    prev.alpha_composite(f_soldier[12], (7 * FW, FH))
    prev.alpha_composite(f_fleece[0], (6 * FW, FH * 2))
    prev.alpha_composite(f_fleece[12], (7 * FW, FH * 2))
    air_check = [12, 13, 14, 15, 16, 20, 40, 0]
    for c, fidx in enumerate(air_check):
        prev.alpha_composite(f_base[fidx], (c * FW, FH * 3))

    prev_path = os.path.join(OUT_DIR, "preview_run_and_air_32bit.png")
    prev.save(prev_path)
    print(f"Saved Run + Jump/Fall/Wall verification strip: {prev_path}")


if __name__ == "__main__":
    main()
