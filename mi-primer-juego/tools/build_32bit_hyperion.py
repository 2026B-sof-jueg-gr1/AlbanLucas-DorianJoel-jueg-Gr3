"""
build_32bit_hyperion.py
Extracts the 6 official 32-bit Arkhon Hyperion sprites from `assets/32bit/sources/hyperion_6f.jpg`
into `assets/32bit/sprites/npc_hyperion.png` (6 frames of 144x128), plus a crisp 32-bit HD
Obsidian & Orichalcum Monolith (`assets/32bit/sprites/prop_monolith_32bit.png`, 2 frames of 128x224)
so Hyperion stands/levitates in front of the Monolith during the Playable Alexandria Prologue!

Frame Map (`npc_hyperion.png`, 144x128 per frame, facing right by default -> flipX=true to face Drakon):
  0: idle    — Standing robed menace, hands open gesturing, 6 Orichalcum back rods glowing
  1: hover   — Levitating forward, indigo/purple cape billowing
  2: cast    — Single-hand golden Orichalcum energy bolt cast forward
  3: invoke  — Both arms raised skyward with twin blazing golden magic circles (Monolith Awakening!)
  4: hurt    — Recoil / shock pose with golden impact lines
  5: ascend  — Golden Orichalcum teleport / dimensional ascension sparkles
"""

import os
import math
from collections import deque
from PIL import Image, ImageDraw
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(ROOT, "assets", "32bit")
SPRITES_DIR = os.path.join(OUT_DIR, "sprites")
os.makedirs(SPRITES_DIR, exist_ok=True)

HYPERION_SRC = os.path.join(OUT_DIR, "sources", "hyperion_6f.jpg")

FW, FH = 144, 128
GROUND_Y = 120
CENTER_X = 72
TARGET_H = 94  # Tall imposing Archon (~47 world units at 0.5x scale vs Drakon's ~43)


def remove_hyperion_bg(rgb_arr, bg_rgb):
    """
    Removes the dark navy backdrop cleanly while preserving:
      1) Crisp dark outlines of Hyperion's indigo/purple robes & mask
      2) Radiant golden Orichalcum magic circles, energy orb, and teleport sparkles (with smooth alpha!)
    """
    H, W = rgb_arr.shape[:2]
    rgb = rgb_arr.astype(np.float32)
    bg = np.array(bg_rgb, dtype=np.float32)
    diff = rgb - bg
    dist = np.abs(diff).sum(axis=2)

    # Identify warm golden glow / sparkle pixels (must NEVER be erased!)
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    is_gold_glow = (r > b + 6) & (r > 38) & (g > 28)

    # Flood-fill pure navy background from edges
    tol = 28.0
    is_bg = np.zeros((H, W), dtype=bool)
    q = deque()

    def seed(y, x):
        if not is_bg[y, x] and dist[y, x] <= tol and not is_gold_glow[y, x]:
            is_bg[y, x] = True
            q.append((y, x))

    for x in range(W):
        seed(0, x)
        seed(H - 1, x)
    for y in range(H):
        seed(y, 0)
        seed(y, W - 1)

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < H and 0 <= nx < W and not is_bg[ny, nx]:
                if dist[ny, nx] <= tol and not is_gold_glow[ny, nx]:
                    is_bg[ny, nx] = True
                    q.append((ny, nx))

    # Also remove trapped interior navy pockets (between floating rods, cape & legs)
    interior_navy = (dist <= 20.0) & (~is_gold_glow) & (b >= r + 6) & (b >= 30)
    is_bg |= interior_navy

    # Clean 1px navy fringe adjacent to background (without eating golden sparkles)
    padded = np.pad(is_bg, 1, mode="constant", constant_values=True)
    adj_bg = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    navy_fringe = (~is_bg) & adj_bg & (~is_gold_glow) & (dist <= 44.0) & (b >= r + 4)
    is_bg |= navy_fringe

    # Build alpha channel: solid body = 255, faint golden outer halo = smooth luminous alpha
    alpha = np.where(is_bg, 0, 255).astype(np.uint8)
    faint_gold = (~is_bg) & is_gold_glow & (dist < 95.0)
    soft_a = np.clip((dist - 18.0) / 68.0, 0.0, 1.0) * 255.0
    alpha[faint_gold] = np.clip(soft_a[faint_gold], 0, 255).astype(np.uint8)

    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[:, :, :3] = rgb_arr
    out[:, :, 3] = alpha
    return out


def trim_rgba(im, alpha_thresh=24):
    arr = np.array(im)
    ys, xs = np.where(arr[:, :, 3] > alpha_thresh)
    if len(xs) == 0:
        return im
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def resize_with_glow(im, target_h):
    """Resizes pixel art preserving crisp body alpha AND soft golden magic aura!"""
    scale = target_h / im.height
    target_w = max(1, int(round(im.width * scale)))
    resized = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
    arr = np.array(resized)
    r = arr[:, :, 0].astype(int)
    g = arr[:, :, 1].astype(int)
    b = arr[:, :, 2].astype(int)
    a = arr[:, :, 3]
    is_gold = (r > b + 10) & (r > 60)
    # Keep solid pixels crisp (snap non-gold alpha >= 110 to 255, < 110 to 0), preserve smooth gold glow!
    solid_non_gold = (~is_gold) & (a >= 110)
    clear_non_gold = (~is_gold) & (a < 110)
    arr[solid_non_gold, 3] = 255
    arr[clear_non_gold, 3] = 0
    arr[is_gold & (a < 28), 3] = 0
    return Image.fromarray(arr, "RGBA")


def detect_body_center_x(im):
    """Finds Hyperion's torso/hood horizontal center (ignoring wide magic orbs / billowing capes)."""
    arr = np.array(im)
    H, W = arr.shape[:2]
    # Look at solid non-glow core pixels in the upper-mid hood/mask/chest band (10%..55% height)
    r = arr[:, :, 0].astype(int)
    b = arr[:, :, 2].astype(int)
    a = arr[:, :, 3]
    # Indigo/purple robes & golden mask have high opacity
    core = a >= 220
    ys, xs = np.where(core)
    if len(xs) == 0:
        return W // 2
    y_min = int(ys.min())
    band = (ys >= y_min + int(H * 0.08)) & (ys <= y_min + int(H * 0.42))
    # Exclude detached magic orbs by taking weighted median of core pixels
    band_xs = xs[band]
    if len(band_xs) == 0:
        return int(np.median(xs))
    return int(np.median(band_xs))


def build_hyperion_sheet():
    im = Image.open(HYPERION_SRC).convert("RGB")
    arr = np.array(im)
    bg = arr[10, 10]
    rgba = remove_hyperion_bg(arr, bg)

    # Exact verified horizontal bands for the 6 poses (handling the slight glow kiss at x=335 and x=525!)
    slices = [
        ("idle",   0,   164, None),
        ("hover",  165, 335, None),
        ("cast",   335, 526, "mask_cast"),
        ("invoke", 524, 698, "mask_invoke"),
        ("hurt",   699, 849, None),
        ("ascend", 850, 1024, None),
    ]

    raw_poses = []
    for name, x0, x1, mask_mode in slices:
        sub = rgba[:, x0:x1].copy()
        if mask_mode == "mask_cast":
            # Trim any tiny fingertip pixel from Pose 1 at top-left (x=335..336, y<296)
            sub[:296, :2, 3] = 0
            # Trim Pose 3's upper-left magic circle halo if kissing top-right corner (x>=524, y<242)
            sub[:242, -3:, 3] = 0
        elif mask_mode == "mask_invoke":
            # Trim Pose 2's lower orb edge kissing bottom-left of magic circle (x<=526, y>258)
            sub[258:, :3, 3] = 0

        ys, xs = np.where(sub[:, :, 3] > 24)
        y0, y1 = int(ys.min()), int(ys.max())
        x_min, x_max = int(xs.min()), int(xs.max())
        crop = Image.fromarray(sub[y0 : y1 + 1, x_min : x_max + 1], "RGBA")
        raw_poses.append((name, crop, y0, y1))

    # Scale uniformly using standing Idle pose height = TARGET_H (94px)
    idle_h = raw_poses[0][1].height
    scale = TARGET_H / idle_h
    idle_bottom = raw_poses[0][3]

    sheet = Image.new("RGBA", (FW * 6, FH), (0, 0, 0, 0))
    frames = []

    for idx, (name, crop, y0, y1) in enumerate(raw_poses):
        th = max(1, int(round(crop.height * scale)))
        scaled = resize_with_glow(crop, th)

        # Anchor horizontally by hood/torso core X so Hyperion doesn't jump horizontally when casting!
        # Slight manual nudge for Pose 2 (orb extends right) & Pose 1 (cape extends left)
        if name == "cast":
            cx = int(scaled.width * 0.36)
        elif name == "hover":
            cx = int(scaled.width * 0.56)
        elif name == "invoke":
            cx = int(scaled.width * 0.50)
        else:
            cx = detect_body_center_x(scaled)

        # Preserve vertical levitation offset relative to Idle feet baseline!
        dy = int(round((y1 - idle_bottom) * scale))
        if name == "hover":
            dy = min(dy, -6)  # Visibly levitating off the marble dais!
        elif name == "ascend":
            dy = min(dy, -8)  # Ascending in golden Orichalcum light!

        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        px = int(round(CENTER_X - cx))
        py = int(round(GROUND_Y - scaled.height + dy))
        px = max(0, min(FW - scaled.width, px))
        py = max(0, min(FH - scaled.height, py))
        frame.alpha_composite(scaled, (px, py))

        sheet.alpha_composite(frame, (idx * FW, 0))
        frames.append(frame)

    out_path = os.path.join(SPRITES_DIR, "npc_hyperion.png")
    sheet.save(out_path)
    print(f"Saved {out_path} ({sheet.size[0]}x{sheet.size[1]}, 6 frames of {FW}x{FH})")
    return frames


def build_monolith_32bit():
    """
    Builds a crisp 32-bit HD standalone Obsidian & Orichalcum Monolith of the Logos (2 frames of 128x224)
    with bevel-shaded obsidian slabs, Greek meander bronze inlay, and pulsing cyan/gold energy core.
    """
    MW, MH = 128, 224
    sheet = Image.new("RGBA", (MW * 2, MH), (0, 0, 0, 0))

    for f in range(2):
        fr = Image.new("RGBA", (MW, MH), (0, 0, 0, 0))
        d = ImageDraw.Draw(fr, "RGBA")
        pulse = f == 1

        # Ambient radiant Orichalcum / Cyan aura behind Monolith
        cx = MW // 2
        for r_glow, alpha in [(58, 20), (46, 36), (34, 58)]:
            col = (255, 212, 92, alpha) if pulse else (229, 169, 60, int(alpha * 0.75))
            d.ellipse([cx - r_glow, 24, cx + r_glow, MH - 18], fill=col)

        # Stepped obsidian pedestal base
        d.rectangle([16, MH - 26, MW - 16, MH - 4], fill=(12, 14, 22, 255))
        d.rectangle([18, MH - 24, MW - 18, MH - 6], fill=(28, 34, 50, 255))
        d.rectangle([18, MH - 24, MW - 18, MH - 20], fill=(78, 92, 122, 255))
        d.rectangle([24, MH - 18, MW - 24, MH - 14], fill=(214, 156, 52, 255))

        # Main towering beveled obsidian obelisk body
        d.polygon(
            [(28, 34), (MW - 28, 34), (MW - 22, MH - 24), (22, MH - 24)],
            fill=(10, 12, 20, 255),
        )
        d.polygon(
            [(31, 36), (MW - 31, 36), (MW - 25, MH - 26), (25, MH - 26)],
            fill=(24, 30, 46, 255),
        )
        # Left lit stone bevel & right shadow bevel
        d.polygon([(31, 36), (44, 36), (40, MH - 26), (25, MH - 26)], fill=(46, 58, 84, 255))
        d.polygon([(MW - 44, 36), (MW - 31, 36), (MW - 25, MH - 26), (MW - 40, MH - 26)], fill=(14, 18, 28, 255))

        # Sculpted Golden Pyramidion Apex (Orichalcum capstone)
        d.polygon([(cx, 6), (MW - 28, 36), (28, 36)], fill=(14, 10, 16, 255))
        d.polygon([(cx, 10), (MW - 31, 34), (31, 34)], fill=(208, 148, 44, 255))
        d.polygon([(cx, 10), (cx, 34), (31, 34)], fill=(255, 222, 118, 255))
        d.polygon([(cx, 10), (MW - 31, 34), (cx, 34)], fill=(148, 94, 24, 255))

        # Recessed vertical Logos Conduit channel & blazing energy core
        d.rectangle([cx - 11, 42, cx + 11, MH - 32], fill=(8, 10, 16, 255))
        d.rectangle([cx - 8, 45, cx + 8, MH - 35], fill=(176, 118, 28, 255))
        d.rectangle([cx - 5, 46, cx + 5, MH - 36], fill=(255, 224, 116, 255) if pulse else (229, 169, 60, 255))
        core_col = (255, 255, 245, 255) if pulse else (0, 245, 212, 240)
        d.rectangle([cx - 2, 48, cx + 2, MH - 38], fill=core_col)

        # Horizontal carved Orichalcum rune rings & glowing side nodes
        for ry in range(58, MH - 42, 24):
            d.rectangle([32, ry - 2, MW - 32, ry + 4], fill=(10, 12, 20, 255))
            d.rectangle([34, ry, MW - 34, ry + 2], fill=(255, 232, 140, 255) if pulse else (214, 152, 48, 255))
            # Glowing side glyph jewels
            jcol = (255, 250, 210, 255) if pulse else (0, 245, 212, 230)
            d.rectangle([37, ry - 5, 43, ry + 7], fill=(12, 14, 22, 255))
            d.rectangle([39, ry - 3, 41, ry + 5], fill=jcol)
            d.rectangle([MW - 43, ry - 5, MW - 37, ry + 7], fill=(12, 14, 22, 255))
            d.rectangle([MW - 41, ry - 3, MW - 39, ry + 5], fill=jcol)

        # Floating golden energy sparks around the Monolith apex
        spark_pts = [
            (cx - 28, 24 if pulse else 28),
            (cx + 26, 28 if pulse else 22),
            (cx - 36, 76 if pulse else 84),
            (cx + 35, 110 if pulse else 102),
            (cx - 34, 150 if pulse else 142),
            (cx + 34, 164 if pulse else 172),
        ]
        for sx, sy in spark_pts:
            d.rectangle([sx - 1, sy - 3, sx + 1, sy + 3], fill=(255, 226, 128, 220))
            d.rectangle([sx - 3, sy - 1, sx + 3, sy + 1], fill=(255, 226, 128, 220))
            d.rectangle([sx, sy, sx, sy], fill=(255, 255, 255, 255))

        sheet.alpha_composite(fr, (f * MW, 0))

    out_path = os.path.join(SPRITES_DIR, "prop_monolith_32bit.png")
    sheet.save(out_path)
    print(f"Saved {out_path} ({sheet.size[0]}x{sheet.size[1]}, 2 frames of {MW}x{MH})")
    return sheet


def main():
    frames = build_hyperion_sheet()
    mono = build_monolith_32bit()

    # Save visual inspection sheet (dark slate background with ground baseline marker)
    prev = Image.new("RGBA", (FW * 6, FH + 24), (20, 24, 38, 255))
    d = ImageDraw.Draw(prev)
    d.line([(0, GROUND_Y), (FW * 6, GROUND_Y)], fill=(229, 169, 60, 120), width=1)
    for i, fr in enumerate(frames):
        prev.alpha_composite(fr, (i * FW, 0))
    prev_path = os.path.join(OUT_DIR, "preview_hyperion_32bit.png")
    prev.save(prev_path)
    print(f"Saved preview: {prev_path}")


if __name__ == "__main__":
    main()
