"""
build_32bit_jaguar_sheet.py
Extracts the complete new Jaguar Guardian Boss sprite sheet, tail energy orb projectiles,
golden claw shockwave arcs, Golden Fleece drop item, and dialogue portrait directly from
`assets/Jaguar/SpritesJaguar.jpeg` (2336x1752 on uniform royal-blue chroma background).

Outputs into `assets/32bit/`:
  - sprites/boss_jaguar.png          (224x144 per frame, 8x6 grid = 46 frames, 1792x864 WebGL-safe)
  - sprites/proj_jaguar_orb.png      (48x48 per frame, 5 frames — Bolas de Energía por la Cola)
  - sprites/proj_jaguar_wave.png     (96x64 per frame, 3 frames — Ondas / Estelas de Oricalco)
  - sprites/item_golden_fleece.png   (64x64 per frame, 2 frames — Drop Vellocino de Oro)
  - portraits/portrait_jaguar.png    (96x96 HUD dialogue portrait)
"""

import os
from PIL import Image, ImageDraw
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC_JPEG = os.path.join(ROOT, "assets", "Jaguar", "SpritesJaguar.jpeg")
OUT_DIR = os.path.join(ROOT, "assets", "32bit")
SPRITES_DIR = os.path.join(OUT_DIR, "sprites")
PORTRAITS_DIR = os.path.join(OUT_DIR, "portraits")
os.makedirs(SPRITES_DIR, exist_ok=True)
os.makedirs(PORTRAITS_DIR, exist_ok=True)

FW, FH = 224, 144
COLS, ROWS = 8, 6
GROUND_Y = 132
SCALE = 0.60  # Maps ~260px-wide Jaguar cleanly into 224x144 (~156px long, ~76px tall in 32-bit px!)


def chroma_key_blue(arr_rgb):
    """
    Cleanly removes the uniform royal-blue background [39, 80, 160] from SpritesJaguar.jpeg
    and eliminates blue JPEG edge spill while keeping glowing golden FX & dark outlines intact!
    """
    arr = arr_rgb.astype(np.int32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # Blue chroma mask: background has high B (~160), mid G (~80), low R (~39)
    # Jaguar & Orichalcum FX are warm gold/amber/brown/dark-charcoal (R >= B or very dark)
    blue_excess = b - np.maximum(r, g)
    dist_bg = np.abs(r - 39) + np.abs(g - 80) + np.abs(b - 160)

    is_bg = (dist_bg < 68) | ((blue_excess > 24) & (b > 90) & (r < 110))

    # Anti-spill on edge pixels bordering background
    padded = np.pad(is_bg, 1, mode="constant", constant_values=True)
    adj_bg = (
        padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    )
    # Remove soft blue-mixed glow halo pixels (mid-luminance bluish-gray only; NEVER bright white cores!)
    soft_blue_glow = (b > 115) & (r < 175) & (g < 155) & ((b - g) > 12)
    is_bg |= soft_blue_glow
    fringe_bg = (~is_bg) & adj_bg & (blue_excess > 8) & (r < 130)
    is_bg |= fringe_bg

    # Despill remaining edge pixels so zero blue tint remains on dark outlines or golden glow!
    padded2 = np.pad(is_bg, 1, mode="constant", constant_values=True)
    edge = (~is_bg) & (
        padded2[:-2, 1:-1] | padded2[2:, 1:-1] | padded2[1:-1, :-2] | padded2[1:-1, 2:]
    )
    out = np.zeros((arr.shape[0], arr.shape[1], 4), dtype=np.uint8)
    out[:, :, :3] = arr_rgb
    # Clamp blue channel on edge pixels to warm/neutral max(R, G)
    edge_b = np.minimum(arr[:, :, 2], np.maximum(arr[:, :, 0], arr[:, :, 1]))
    out[:, :, 2] = np.where(edge, edge_b, arr[:, :, 2]).astype(np.uint8)
    out[:, :, 3] = np.where(is_bg, 0, 255).astype(np.uint8)

    # Clear exact white header labels & bottom-right white info card
    text_boxes = [
        (0, 18, 330, 72),        # IDLE & ROAR
        (0, 254, 370, 296),      # STALKING & RUN
        (0, 446, 530, 488),      # ORICHALCUM CLAW SLASH
        (0, 678, 790, 726),      # PULSE TAIL SHOT (...)
        (1855, 712, 2145, 762),  # COLA DISPARO
        (1855, 856, 2155, 904),  # TAIL ENERGY SHOT
        (0, 910, 470, 952),      # METEOR LEAP / POUNCE
        (0, 1140, 610, 1185),    # GOLDEN ROAR / SEISMIC BURST
        (0, 1370, 670, 1414),    # HURT & DEFEAT (...)
        (0, 1580, 370, 1626),    # FX / PROJECTILES
        (55, 1704, 430, 1750),   # BOLAS DE ENERGÍA
        (1535, 1550, 2336, 1752),# Info card
    ]
    for x0, y0, x1, y1 in text_boxes:
        out[y0:y1, x0:x1, 3] = 0

    return out


def extract_row_segments(rgba, y0, y1, max_x=2336, min_w=16, attach_frag_max_w=38):
    """Segments horizontally ordered sprites within [y0:y1], attaching tiny <38px roar sound-lines to the sprite on their left."""
    sub_a = rgba[y0:y1, :max_x, 3] > 0
    col_any = sub_a.sum(axis=0) > 2

    raw_segs = []
    in_s = False
    for x in range(len(col_any)):
        if col_any[x] and not in_s:
            sx = x
            in_s = True
        elif not col_any[x] and in_s:
            if x - sx >= 4:
                raw_segs.append([sx, x - 1])
            in_s = False
    if in_s and len(col_any) - sx >= 4:
        raw_segs.append([sx, len(col_any) - 1])

    merged = []
    for seg in raw_segs:
        seg_w = seg[1] - seg[0] + 1
        if merged and attach_frag_max_w > 0 and seg_w <= attach_frag_max_w and (seg[0] - merged[-1][1]) <= 24:
            merged[-1][1] = seg[1]
        else:
            merged.append(seg)

    crops = []
    for sx, ex in merged:
        if (ex - sx + 1) < min_w:
            continue
        band = rgba[y0:y1, sx : ex + 1]
        ys, xs = np.where(band[:, :, 3] > 0)
        if len(xs) == 0:
            continue
        crop = band[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
        crops.append(Image.fromarray(crop, "RGBA"))
    return crops


def scale_crisp(im, scale=SCALE):
    tw = max(1, int(round(im.width * scale)))
    th = max(1, int(round(im.height * scale)))
    rgb = im.convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
    a = im.split()[3].resize((tw, th), Image.Resampling.BILINEAR)
    a_bin = np.where(np.array(a) >= 105, 255, 0).astype(np.uint8)
    return Image.fromarray(np.dstack([np.array(rgb), a_bin]), "RGBA")


def place_jaguar_frame(im_scaled, bottom_y=GROUND_Y, cx=112, dy=0, dx=0):
    fr = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    px = int(round(cx - im_scaled.width * 0.5 + dx))
    py = int(round(bottom_y - im_scaled.height + dy))
    px = max(0, min(FW - im_scaled.width, px))
    py = max(0, min(FH - im_scaled.height, py))
    fr.alpha_composite(im_scaled, (px, py))
    return fr


def place_centered_box(im, bw, bh):
    box = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    fit_s = min((bw - 4) / max(1, im.width), (bh - 4) / max(1, im.height))
    im_s = scale_crisp(im, min(SCALE * 1.15, fit_s))
    px = (bw - im_s.width) // 2
    py = (bh - im_s.height) // 2
    box.alpha_composite(im_s, (px, py))
    return box


def build_jaguar_portrait(roar_im):
    """Builds a fierce, full-frame 96x96 32-bit HUD dialogue portrait from the roaring Jaguar!"""
    w, h = roar_im.size
    head = roar_im.crop((int(w * 0.44), 0, w, int(h * 0.72)))

    yy, xx = np.mgrid[0:96, 0:96].astype(np.float32)
    ty = yy / 95.0
    bg = np.zeros((96, 96, 4), dtype=np.float32)
    bg_top, bg_bot = (18, 38, 32), (8, 16, 18)
    for c in range(3):
        bg[:, :, c] = bg_top[c] * (1 - ty) + bg_bot[c] * ty
    dist = np.sqrt((xx - 48) ** 2 + (yy - 46) ** 2)
    glow = np.clip(1.0 - dist / 46.0, 0.0, 1.0) ** 1.5 * 0.52
    for c, gv in enumerate((238.0, 178.0, 56.0)):
        bg[:, :, c] = bg[:, :, c] * (1 - glow) + gv * glow
    bg[:, :, 3] = 255
    canvas = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), "RGBA")

    fit = min(88 / max(1, head.width), 88 / max(1, head.height))
    h_res = scale_crisp(head, fit)
    px = (96 - h_res.width) // 2 + 2
    py = (96 - h_res.height) // 2 + 3
    canvas.alpha_composite(h_res, (max(0, px), max(2, py)))

    out_p = os.path.join(PORTRAITS_DIR, "portrait_jaguar.png")
    canvas.save(out_p, optimize=True)
    print(f"Saved new 32-bit Jaguar Portrait: {out_p}")


def main():
    print("Extracting new Jaguar Guardian Boss sprites from assets/Jaguar/SpritesJaguar.jpeg...")
    raw_rgb = np.array(Image.open(SRC_JPEG).convert("RGB"))
    rgba = chroma_key_blue(raw_rgb)

    r1_idle_roar = extract_row_segments(rgba, 45, 252)               # 7 sprites
    r2_stalk_run = extract_row_segments(rgba, 292, 446)              # 7 sprites
    r3_claw      = extract_row_segments(rgba, 482, 676)              # 7 sprites
    r4_tail_all  = extract_row_segments(rgba, 715, 910, attach_frag_max_w=0) # 6 jaguar + tail projectiles
    r5_meteor    = extract_row_segments(rgba, 948, 1138)             # 7 sprites
    r6_seismic   = extract_row_segments(rgba, 1182, 1372, attach_frag_max_w=38) # 5 sprites (sound-lines merged!)
    r7_hurt_all  = extract_row_segments(rgba, 1410, 1580)            # 7 jaguar + 1 Golden Fleece drop!
    r8_fx        = extract_row_segments(rgba, 1624, 1710, max_x=1520, min_w=28, attach_frag_max_w=0)

    print(
        f"Row counts: R1={len(r1_idle_roar)}, R2={len(r2_stalk_run)}, R3={len(r3_claw)}, "
        f"R4={len(r4_tail_all)}, R5={len(r5_meteor)}, R6={len(r6_seismic)}, R7={len(r7_hurt_all)}, R8={len(r8_fx)}"
    )

    assert len(r1_idle_roar) == 7
    assert len(r2_stalk_run) == 7
    assert len(r3_claw) == 7
    assert len(r4_tail_all) >= 8
    assert len(r5_meteor) == 7
    assert len(r6_seismic) == 5
    assert len(r7_hurt_all) == 8

    r4_jaguar = r4_tail_all[:6]
    r7_jaguar = r7_hurt_all[:7]
    fleece_drop_raw = r7_hurt_all[7]

    # Assemble all 46 Jaguar Boss frames into 8x6 spritesheet (224x144 per frame -> 1792x864)
    frames = []
    # 0..6: Row 1 — Idle (0..1) & Intro/Phase Roar (2..6)
    for im in r1_idle_roar:
        frames.append(place_jaguar_frame(scale_crisp(im)))

    # 7..13: Row 2 — Stalking (7..9) & Fast Run (10..13)
    for idx, im in enumerate(r2_stalk_run):
        dy = -4 if idx >= 3 else 0  # Slight airborne gallop lift on fast run frames!
        frames.append(place_jaguar_frame(scale_crisp(im), dy=dy))

    # 14..20: Row 3 — Orichalcum Claw Slash (7 frames: pounce + double golden sweep + crouch)
    for idx, im in enumerate(r3_claw):
        dy = -6 if idx in (1, 2, 3) else 0
        frames.append(place_jaguar_frame(scale_crisp(im), dy=dy, dx=6 if idx in (2, 3, 4, 5) else 0))

    # 21..26: Row 4 — Pulse Tail Shot (6 frames: charge orb on tail -> whip forward -> arc whip -> starburst)
    for idx, im in enumerate(r4_jaguar):
        frames.append(place_jaguar_frame(scale_crisp(im), dx=6 if idx in (2, 3) else 0))

    # 27..33: Row 5 — Meteor Leap / Pounce (7 frames: crouch -> high leap -> apex -> dive -> slam -> skid -> crouch)
    for idx, im in enumerate(r5_meteor):
        dy = -12 if idx in (1, 2, 3) else 0
        frames.append(place_jaguar_frame(scale_crisp(im), dy=dy))

    # 34..38: Row 6 — Golden Roar / Seismic Burst (5 frames: brace -> roar -> concentric rings -> ground shatter)
    for im in r6_seismic:
        frames.append(place_jaguar_frame(scale_crisp(im)))

    # 39..45: Row 7 — Hurt (39..40), Parry Stun (41), Defeat & Peaceful Submission (42..45)
    for im in r7_jaguar:
        frames.append(place_jaguar_frame(scale_crisp(im)))

    assert len(frames) == 46
    sheet = Image.new("RGBA", (FW * COLS, FH * ROWS), (0, 0, 0, 0))
    for idx, fr in enumerate(frames):
        c = idx % COLS
        r = idx // COLS
        sheet.alpha_composite(fr, (c * FW, r * FH))

    out_boss = os.path.join(SPRITES_DIR, "boss_jaguar.png")
    sheet.save(out_boss, optimize=True)
    print(f"Saved 46-frame 32-bit Jaguar Boss sheet: {out_boss} ({sheet.size[0]}x{sheet.size[1]})")

    # 2. Extract 5-frame Tail Energy Orb ('proj_jaguar_orb.png', 48x48 x 5) from Row 8 [0..4]
    orb_sheet = Image.new("RGBA", (48 * 5, 48), (0, 0, 0, 0))
    for i in range(5):
        orb_fr = place_centered_box(r8_fx[i], 48, 48)
        orb_sheet.alpha_composite(orb_fr, (i * 48, 0))
    out_orb = os.path.join(SPRITES_DIR, "proj_jaguar_orb.png")
    orb_sheet.save(out_orb, optimize=True)
    print(f"Saved 5-frame Tail Energy Orb sheet: {out_orb}")

    # 3. Extract 3-frame Golden Claw / Seismic Shockwave ('proj_jaguar_wave.png', 96x64 x 3) from Row 8 [5..7]
    wave_sheet = Image.new("RGBA", (96 * 3, 64), (0, 0, 0, 0))
    for i in range(3):
        w_fr = place_centered_box(r8_fx[5 + i], 96, 64)
        wave_sheet.alpha_composite(w_fr, (i * 96, 0))
    out_wave = os.path.join(SPRITES_DIR, "proj_jaguar_wave.png")
    wave_sheet.save(out_wave, optimize=True)
    print(f"Saved 3-frame Orichalcum Wave sheet: {out_wave}")

    # 4. Extract 2-frame Radiant Golden Fleece Drop ('item_golden_fleece.png', 64x64 x 2) from Row 7 [7]
    fleece_sheet = Image.new("RGBA", (64 * 2, 64), (0, 0, 0, 0))
    f0 = place_centered_box(fleece_drop_raw, 64, 64)
    # Frame 1: slightly brighter pulsing golden aura
    f1_arr = np.array(f0).astype(np.int32)
    m = f1_arr[:, :, 3] > 0
    f1_arr[m, 0] = np.clip(f1_arr[m, 0] + 18, 0, 255)
    f1_arr[m, 1] = np.clip(f1_arr[m, 1] + 22, 0, 255)
    f1_arr[m, 2] = np.clip(f1_arr[m, 2] + 30, 0, 255)
    f1 = Image.fromarray(f1_arr.astype(np.uint8), "RGBA")
    fleece_sheet.alpha_composite(f0, (0, 0))
    fleece_sheet.alpha_composite(f1, (64, 0))
    out_fleece = os.path.join(SPRITES_DIR, "item_golden_fleece.png")
    fleece_sheet.save(out_fleece, optimize=True)
    print(f"Saved 2-frame Golden Fleece drop sheet: {out_fleece}")

    # 5. Build 96x96 HUD Portrait directly from Row 1 Sprite 3 (roaring fierce Jaguar!)
    build_jaguar_portrait(r1_idle_roar[3])

    # 6. Visual verification preview sheet on dark cave background (#0F1726)
    prev = Image.new("RGBA", (FW * 6, FH * 4), (15, 23, 38, 255))
    sample_indices = [
        0, 4, 8, 11, 16, 18,      # Idle, Lightning Roar, Stalk, Run, Claw1, Claw2
        22, 23, 25, 28, 30, 31,   # TailCharge, TailWhip, TailArc, LeapUp, MeteorDive, Slam
        36, 37, 38, 39, 41, 45,   # RoarUp, SeismicRings, GroundShatter, Hurt, Stun, DefeatRest
    ]
    for k, fidx in enumerate(sample_indices):
        prev.alpha_composite(frames[fidx], ((k % 6) * FW, (k // 6) * FH))
    # Paste extracted orbs, waves & Golden Fleece drop on bottom row!
    prev.alpha_composite(orb_sheet, (20, FH * 3 + 40))
    prev.alpha_composite(wave_sheet, (320, FH * 3 + 32))
    prev.alpha_composite(fleece_sheet, (680, FH * 3 + 32))
    prev_path = os.path.join(OUT_DIR, "preview_jaguar_new_32bit.png")
    prev.save(prev_path)
    print(f"Saved dark-bg verification preview: {prev_path}")


if __name__ == "__main__":
    main()
