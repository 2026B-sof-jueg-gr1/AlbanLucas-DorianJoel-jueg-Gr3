/**
 * PixelArtFactory.js
 * Procedural 16-Bit High-Detail Pixel Art Generator
 * Aesthetic: Super Mario World clarity + Blasphemous / Castlevania: SotN metallic shading,
 * dithering, Orichalcum rim lighting, and crisp dark outlines.
 */

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function ditherRect(ctx, x, y, w, h, colorA, colorB, parity = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      ctx.fillStyle = (row + col + parity) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(ix + col, iy + row, 1, 1);
    }
  }
}

function outlinedRect(ctx, x, y, w, h, fill, outline = '#080A10', highlight = null, shadow = null) {
  px(ctx, x, y, outline, w, h);
  if (w > 2 && h > 2) {
    px(ctx, x + 1, y + 1, fill, w - 2, h - 2);
    if (highlight) {
      px(ctx, x + 1, y + 1, highlight, w - 2, 1);
      px(ctx, x + 1, y + 1, highlight, 1, h - 2);
    }
    if (shadow) {
      px(ctx, x + 1, y + h - 2, shadow, w - 2, 1);
      px(ctx, x + w - 2, y + 1, shadow, 1, h - 2);
    }
  }
}

function addSingleTexture(scene, key, canvas) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
}

function addSheetTexture(scene, key, canvas, frameWidth, frameHeight) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addSpriteSheet(key, canvas, { frameWidth, frameHeight });
}

export class PixelArtFactory {
  static generateAll(scene) {
    this.generateVFX(scene);
    this.generateParallaxBackgrounds(scene);
    this.generateTiles(scene);
    this.generateDrakonSheet(scene);
    this.generateEnemies(scene);
    this.generateProjectiles(scene);
    this.generateItemsAndProps(scene);
    this.generateHUDAssets(scene);
    this.registerAnimations(scene);
  }

  // =========================================================================
  // 1. VFX PARTICLES
  // =========================================================================
  static generateVFX(scene) {
    // Spark (6x6)
    {
      const { canvas, ctx } = makeCanvas(6, 6);
      px(ctx, 2, 0, '#FFE484', 2, 6);
      px(ctx, 0, 2, '#FFE484', 6, 2);
      px(ctx, 2, 2, '#FFFFFF', 2, 2);
      addSingleTexture(scene, 'vfx_spark', canvas);
    }
    // Dust (6x6)
    {
      const { canvas, ctx } = makeCanvas(6, 6);
      px(ctx, 1, 1, '#8D99AE', 4, 4);
      px(ctx, 2, 0, '#CBD5E1', 2, 5);
      px(ctx, 0, 2, '#64748B', 5, 2);
      addSingleTexture(scene, 'vfx_dust', canvas);
    }
    // Bioluminescent spore (4x4)
    {
      const { canvas, ctx } = makeCanvas(4, 4);
      px(ctx, 1, 0, '#00F5D4', 2, 4);
      px(ctx, 0, 1, '#00F5D4', 4, 2);
      px(ctx, 1, 1, '#E0FFFA', 2, 2);
      addSingleTexture(scene, 'vfx_spore', canvas);
    }
    // Stun Star (8x8)
    {
      const { canvas, ctx } = makeCanvas(8, 8);
      px(ctx, 3, 0, '#E5A93C', 2, 8);
      px(ctx, 0, 3, '#E5A93C', 8, 2);
      px(ctx, 2, 2, '#FFE58F', 4, 4);
      px(ctx, 3, 3, '#FFFFFF', 2, 2);
      addSingleTexture(scene, 'vfx_star', canvas);
    }
  }

  // =========================================================================
  // 2. THREE PARALLAX CAVE & MEGALITHIC LAYERS (320 x 360 seamless X)
  // =========================================================================
  static generateParallaxBackgrounds(scene) {
    // Layer 1: Deep Abyssal Cavern Silhouettes
    {
      const W = 320;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#06080E');
      grad.addColorStop(0.55, '#0C1320');
      grad.addColorStop(1, '#101B2B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Distant cavern arches & stalactite curtains
      ctx.fillStyle = '#090E18';
      for (let x = 0; x < W; x += 4) {
        const topH = 38 + Math.floor(Math.sin((x / W) * Math.PI * 4) * 18 + Math.cos((x / W) * Math.PI * 8) * 10);
        ctx.fillRect(x, 0, 4, topH);
        const botH = 44 + Math.floor(Math.cos((x / W) * Math.PI * 4) * 20);
        ctx.fillRect(x, H - botH, 4, botH);
      }

      // Faint distant cyan mist bands
      ditherRect(ctx, 0, 210, W, 6, '#0E1C2E', '#11273C');
      ditherRect(ctx, 0, 275, W, 8, '#0D1B2A', '#132E42');

      // Distant subtle starry crystal glints
      const glints = [
        [28, 72], [84, 110], [142, 64], [198, 96], [254, 78], [298, 124],
        [52, 168], [170, 152], [276, 180],
      ];
      for (const [gx, gy] of glints) {
        px(ctx, gx, gy, '#00B4D8', 2, 2);
        px(ctx, gx, gy, '#A8FFF0', 1, 1);
      }
      addSingleTexture(scene, 'bg_cave_far', canvas);
    }

    // Layer 2: Distant Megalithic Tayos Pillars with Flickering Golden Orichalcum Circuits
    {
      const W = 320;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);

      const pillarPositions = [24, 132, 236];
      for (const px0 of pillarPositions) {
        // Right-angle monolithic pillar
        px(ctx, px0, 30, '#0D131E', 44, H - 30);
        px(ctx, px0 + 2, 30, '#162030', 40, H - 30);
        px(ctx, px0 + 4, 30, '#1D293D', 8, H - 30);
        // Megalithic horizontal lintel grooves
        for (let y = 56; y < H; y += 48) {
          px(ctx, px0 + 2, y, '#0A0F18', 40, 2);
          px(ctx, px0 + 2, y + 2, '#27364F', 40, 1);
        }
        // Golden Orichalcum geometric circuit traces
        px(ctx, px0 + 20, 48, '#7A5419', 3, H - 70);
        px(ctx, px0 + 21, 48, '#C98A2C', 1, H - 70);
        for (let y = 80; y < H - 40; y += 64) {
          px(ctx, px0 + 11, y, '#C98A2C', 20, 2);
          px(ctx, px0 + 11, y, '#C98A2C', 2, 14);
          px(ctx, px0 + 29, y - 12, '#C98A2C', 2, 14);
          px(ctx, px0 + 19, y - 2, '#FFE082', 5, 5);
        }
      }

      // Connecting upper megalithic lintel arch
      px(ctx, 0, 26, '#111927', W, 18);
      px(ctx, 0, 42, '#7A5419', W, 2);
      for (let x = 0; x < W; x += 16) {
        px(ctx, x + 4, 30, '#C98A2C', 8, 2);
        px(ctx, x + 4, 30, '#C98A2C', 2, 8);
      }

      addSingleTexture(scene, 'bg_megalith_mid', canvas);
    }

    // Layer 3: Closer Jagged Rock Columns, Vines & Cyan Bioluminescent Veins
    {
      const W = 320;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);

      // Hanging cave stalactites + moss vines
      for (let x = 0; x < W; x += 8) {
        const len = 16 + ((x * 17) % 34);
        px(ctx, x, 0, '#111923', 8, len);
        px(ctx, x + 1, 0, '#1B2838', 3, len - 4);
        if (x % 32 === 0) {
          // Hanging jungle liana
          const vineLen = 45 + ((x * 13) % 55);
          px(ctx, x + 3, len - 4, '#1B4332', 2, vineLen);
          for (let vy = len; vy < len + vineLen; vy += 8) {
            px(ctx, x + 1, vy, '#2D6A4F', 2, 3);
            px(ctx, x + 5, vy + 4, '#40916C', 2, 3);
          }
        }
      }

      // Lower foreground cavern silhouette mounds with cyan crystals
      const mounds = [12, 118, 228];
      for (const mx of mounds) {
        px(ctx, mx, H - 58, '#101822', 68, 58);
        px(ctx, mx + 8, H - 72, '#162230', 52, 72);
        // Crystal cluster on mound
        px(ctx, mx + 26, H - 84, '#0096C7', 4, 14);
        px(ctx, mx + 27, H - 83, '#00F5D4', 2, 11);
        px(ctx, mx + 32, H - 79, '#00B4D8', 3, 10);
        px(ctx, mx + 21, H - 78, '#00F5D4', 3, 9);
      }

      addSingleTexture(scene, 'bg_crystals_near', canvas);
    }
  }

  // =========================================================================
  // 3. HIGH-DETAIL 32x32 16-BIT TILESET
  // =========================================================================
  static generateTiles(scene) {
    // 3.1 Wet Andean Cave Rock with Moss Top ('tile_moss_top')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      px(ctx, 0, 0, '#0B0F17', 32, 32);
      // Stone body
      px(ctx, 1, 6, '#1E293B', 30, 25);
      ditherRect(ctx, 2, 10, 28, 10, '#263449', '#1E293B');
      ditherRect(ctx, 2, 20, 28, 10, '#17202E', '#1E293B');
      // Beveled rock facets
      px(ctx, 3, 12, '#334155', 10, 5);
      px(ctx, 17, 15, '#334155', 11, 6);
      px(ctx, 8, 23, '#0F172A', 14, 2);
      // Lush multi-shaded Andean moss carpet on top
      px(ctx, 0, 0, '#0B1F17', 32, 8);
      px(ctx, 0, 1, '#1B4332', 32, 6);
      px(ctx, 0, 1, '#2D6A4F', 32, 3);
      px(ctx, 1, 1, '#52B788', 12, 1);
      px(ctx, 18, 1, '#52B788', 10, 1);
      // Hanging moss tendrils
      const drips = [3, 7, 14, 19, 26, 29];
      drips.forEach((dx, i) => {
        const h = 3 + (i % 3) * 2;
        px(ctx, dx, 7, '#1B4332', 2, h);
        px(ctx, dx, 7, '#40916C', 1, h - 1);
      });
      // Tiny cyan bioluminescent lichen speck
      px(ctx, 22, 12, '#00F5D4', 2, 1);
      addSingleTexture(scene, 'tile_moss_top', canvas);
    }

    // 3.2 Deep Subterranean Rock Fill ('tile_cave_rock')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      px(ctx, 0, 0, '#141C27', 32, 32);
      ditherRect(ctx, 0, 0, 32, 32, '#182230', '#131B26');
      // Layered stone blocks & cracks
      outlinedRect(ctx, 1, 1, 15, 14, '#1F2B3D', '#0D131C', '#2B3B52', '#141C28');
      outlinedRect(ctx, 16, 1, 15, 14, '#1C2738', '#0D131C', '#28374D', '#121A25');
      outlinedRect(ctx, 1, 16, 9, 15, '#1B2535', '#0D131C', '#263449', '#111822');
      outlinedRect(ctx, 10, 16, 21, 15, '#1E2A3B', '#0D131C', '#2A3A50', '#131B26');
      px(ctx, 6, 8, '#00B4D8', 1, 1);
      addSingleTexture(scene, 'tile_cave_rock', canvas);
    }

    // 3.3 Wall-Run Grip Stone with Glowing Orichalcum Runes ('tile_wall_grip')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#243042', '#0A0E15', '#384963', '#161E2B');
      ditherRect(ctx, 4, 3, 24, 26, '#243042', '#1E293B');
      // Grip grooves on both vertical edges
      for (let y = 3; y < 29; y += 6) {
        px(ctx, 1, y, '#E5A93C', 3, 2);
        px(ctx, 2, y, '#FFF0A8', 1, 1);
        px(ctx, 28, y, '#E5A93C', 3, 2);
        px(ctx, 29, y, '#FFF0A8', 1, 1);
      }
      // Carved Greek/Atlantean chevron rune in center
      px(ctx, 15, 6, '#C98A2C', 2, 20);
      px(ctx, 11, 10, '#E5A93C', 10, 2);
      px(ctx, 11, 20, '#E5A93C', 10, 2);
      px(ctx, 15, 14, '#00F5D4', 2, 4);
      addSingleTexture(scene, 'tile_wall_grip', canvas);
    }

    // 3.4 Megalithic Metallic Library Top Block ('tile_megalith_top')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#232733', '#090B10', '#3B4254', '#151821');
      // Bronze-gold top trim cornice
      px(ctx, 1, 1, '#8F5929', 30, 5);
      px(ctx, 1, 1, '#E5A93C', 30, 2);
      px(ctx, 2, 1, '#FFE89E', 12, 1);
      // Greek meander / Orichalcum circuit trace
      for (let x = 2; x < 30; x += 8) {
        px(ctx, x, 8, '#C98A2C', 6, 1);
        px(ctx, x, 8, '#C98A2C', 1, 4);
        px(ctx, x + 3, 10, '#FFE082', 2, 2);
      }
      // Chiseled dark metallic inner panel
      outlinedRect(ctx, 4, 14, 24, 14, '#1B1F2B', '#0F1219', '#2E3547', '#13161F');
      px(ctx, 8, 20, '#E5A93C', 16, 2);
      px(ctx, 15, 18, '#00F5D4', 2, 6);
      addSingleTexture(scene, 'tile_megalith_top', canvas);
    }

    // 3.5 Megalithic Metallic Fill Block ('tile_megalith_fill')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#1A1E29', '#0B0E14', '#2A3042', '#12151E');
      outlinedRect(ctx, 4, 4, 24, 24, '#161A24', '#0C0F16', '#242A3B', '#10131B');
      // Subtle golden circuit lines
      px(ctx, 15, 0, '#7A5419', 2, 32);
      px(ctx, 0, 15, '#7A5419', 32, 2);
      px(ctx, 14, 14, '#E5A93C', 4, 4);
      px(ctx, 15, 15, '#FFF0A8', 2, 2);
      addSingleTexture(scene, 'tile_megalith_fill', canvas);
    }

    // 3.6 Megalithic Vertical Wall-Run Plate ('tile_megalith_wall')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#28252E', '#090A0F', '#463F52', '#17151C');
      // Bright bronze/Orichalcum side treads for unambiguous Wall-Run visual cue
      px(ctx, 1, 1, '#9E6B27', 4, 30);
      px(ctx, 27, 1, '#9E6B27', 4, 30);
      for (let y = 2; y < 30; y += 5) {
        px(ctx, 1, y, '#FFE082', 3, 2);
        px(ctx, 28, y, '#FFE082', 3, 2);
      }
      // Central Atlantean circuit glyph
      px(ctx, 10, 6, '#E5A93C', 12, 2);
      px(ctx, 15, 6, '#E5A93C', 2, 20);
      px(ctx, 10, 24, '#E5A93C', 12, 2);
      px(ctx, 14, 14, '#00F5D4', 4, 4);
      addSingleTexture(scene, 'tile_megalith_wall', canvas);
    }

    // 3.7 Golden Orichalcum Bridge Block ('tile_bridge')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 16, '#8F5929', '#090B10', '#FFE082', '#4F2E15');
      px(ctx, 2, 3, '#E5A93C', 28, 4);
      for (let x = 4; x < 28; x += 8) {
        px(ctx, x, 8, '#00F5D4', 4, 3);
      }
      // Support arch underneath
      px(ctx, 4, 16, '#4F2E15', 6, 10);
      px(ctx, 22, 16, '#4F2E15', 6, 10);
      addSingleTexture(scene, 'tile_bridge', canvas);
    }

    // 3.8 Orichalcum Energy Barrier ('tile_barrier')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      px(ctx, 8, 0, 'rgba(229, 169, 60, 0.30)', 16, 32);
      px(ctx, 11, 0, '#E5A93C', 10, 32);
      px(ctx, 14, 0, '#FFF5BA', 4, 32);
      for (let y = 2; y < 32; y += 8) {
        px(ctx, 9, y, '#00F5D4', 14, 2);
      }
      addSingleTexture(scene, 'tile_barrier', canvas);
    }

    // 3.9 Floor Spikes ('tile_spikes_up')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      for (let s = 0; s < 4; s++) {
        const bx = s * 8;
        // 4 razor stalagmite/bronze spikes
        for (let row = 0; row < 20; row++) {
          const halfW = Math.max(1, Math.floor(((row + 2) / 20) * 4));
          px(ctx, bx + 4 - halfW, 12 + row, '#090B10', halfW * 2, 1);
          if (halfW > 1) {
            px(ctx, bx + 4 - halfW + 1, 12 + row, '#64748B', halfW * 2 - 2, 1);
            px(ctx, bx + 4 - halfW + 1, 12 + row, '#CBD5E1', 1, 1);
          }
        }
        // Crimson blood/warning tip + golden collar
        px(ctx, bx + 3, 11, '#D9383A', 2, 4);
        px(ctx, bx + 3, 10, '#FF8A8A', 1, 2);
        px(ctx, bx + 1, 29, '#8F5929', 6, 3);
      }
      addSingleTexture(scene, 'tile_spikes_up', canvas);
    }

    // 3.10 Ceiling Spikes ('tile_spikes_down')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      for (let s = 0; s < 4; s++) {
        const bx = s * 8;
        px(ctx, bx + 1, 0, '#334155', 6, 3);
        for (let row = 0; row < 20; row++) {
          const inv = 19 - row;
          const halfW = Math.max(1, Math.floor(((inv + 2) / 20) * 4));
          px(ctx, bx + 4 - halfW, row, '#090B10', halfW * 2, 1);
          if (halfW > 1) {
            px(ctx, bx + 4 - halfW + 1, row, '#475569', halfW * 2 - 2, 1);
            px(ctx, bx + 4 - halfW + 1, row, '#94A3B8', 1, 1);
          }
        }
        px(ctx, bx + 3, 18, '#00F5D4', 2, 3);
      }
      addSingleTexture(scene, 'tile_spikes_down', canvas);
    }

    // 3.11 Decorative Bioluminescent Crystal Cluster ('tile_crystal_deco')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      // Left shard
      for (let y = 12; y < 30; y++) {
        px(ctx, 6 + Math.floor((y - 12) * 0.15), y, '#0077B6', 5, 1);
        px(ctx, 7 + Math.floor((y - 12) * 0.15), y, '#00F5D4', 2, 1);
      }
      // Tall center shard
      for (let y = 4; y < 31; y++) {
        px(ctx, 13, y, '#0096C7', 6, 1);
        px(ctx, 14, y, '#00F5D4', 3, 1);
        px(ctx, 15, y, '#E0FFFA', 1, 1);
      }
      px(ctx, 14, 2, '#00F5D4', 4, 2);
      px(ctx, 15, 1, '#FFFFFF', 2, 1);
      // Right shard
      for (let y = 14; y < 31; y++) {
        px(ctx, 20, y, '#0077B6', 5, 1);
        px(ctx, 21, y, '#00F5D4', 2, 1);
      }
      px(ctx, 5, 29, '#1E293B', 22, 3);
      addSingleTexture(scene, 'tile_crystal_deco', canvas);
    }

    // 3.12 Flaming Orichalcum Brazier ('tile_brazier')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      // Tripod stand
      px(ctx, 10, 22, '#4F2E15', 12, 3);
      px(ctx, 13, 25, '#8F5929', 6, 7);
      px(ctx, 9, 30, '#C88A4B', 14, 2);
      // Bronze bowl
      outlinedRect(ctx, 7, 16, 18, 7, '#8F5929', '#090B10', '#E5A93C', '#4F2E15');
      // Golden Orichalcum flame
      px(ctx, 10, 9, '#D9383A', 12, 7);
      px(ctx, 11, 5, '#E5A93C', 10, 10);
      px(ctx, 13, 3, '#FFE58F', 6, 10);
      px(ctx, 15, 6, '#FFFFFF', 2, 6);
      addSingleTexture(scene, 'tile_brazier', canvas);
    }
  }

  // =========================================================================
  // 4. DRAKON SPRITESHEET ('drakon', 64x48, 32 Heroic 16-Bit Spartan Frames)
  //    Inspired directly by the user's 16-bit Spartan reference:
  //    - Sturdy, heroic 16-bit proportions with crisp dark pixel outlines
  //    - Gleaming Golden Muscle Cuirass (pechera dorada esculpida) + teal neck trim
  //    - Bold Golden-Bronze Spartan Corinthian Helmet with T-visor & segmented scarlet crest
  //    - Petrol-teal pleated battle skirt with plum center strips & golden studs
  //    - Muscular tanned arms with glowing golden scars & golden wrist bracers
  //    - Muscular thighs + Golden Spartan shin greaves (cnémidas) & leather sandals
  //    - NO CAPE (clean back silhouette so the Wings of Icarus deploy cleanly on glide!)
  // =========================================================================
  static generateDrakonSheet(scene) {
    const FW = 64;
    const FH = 48;
    const TOTAL = 40;
    const { canvas, ctx } = makeCanvas(FW * TOTAL, FH);

    const renderSpartanFrame = (frameIndex, pose) => {
      const buf = Array.from({ length: FH }, () => Array(FW).fill(null));
      const layerBuf = Array.from({ length: FH }, () => Array(FW).fill(0));

      const setP = (x, y, col, layer = 1) => {
        const ix = Math.round(x);
        const iy = Math.round(y);
        if (ix < 0 || ix >= FW || iy < 0 || iy >= FH) return;
        if (layer >= layerBuf[iy][ix]) {
          buf[iy][ix] = col;
          layerBuf[iy][ix] = layer;
        }
      };

      const drawCapsule = (x1, y1, r1, x2, y2, r2, pal, layer) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const minX = Math.floor(Math.min(x1, x2) - Math.max(r1, r2) - 2);
        const maxX = Math.ceil(Math.max(x1, x2) + Math.max(r1, r2) + 2);
        const minY = Math.floor(Math.min(y1, y2) - Math.max(r1, r2) - 2);
        const maxY = Math.ceil(Math.max(y1, y2) + Math.max(r1, r2) + 2);

        for (let py = minY; py <= maxY; py++) {
          for (let px0 = minX; px0 <= maxX; px0++) {
            const t = Math.max(0, Math.min(1, ((px0 - x1) * dx + (py - y1) * dy) / (len * len)));
            const projX = x1 + t * dx;
            const projY = y1 + t * dy;
            const rad = r1 + (r2 - r1) * t + Math.sin(t * Math.PI) * 0.35;
            const dist = Math.hypot(px0 - projX, py - projY);
            if (dist <= rad) {
              const light = (px0 - projX) * -0.45 + (py - projY) * -0.75;
              let col = pal.mid;
              if (light > rad * 0.25) col = pal.hi;
              else if (light < -rad * 0.3) col = pal.dark;
              else if (dist > rad - 0.7) col = pal.shade;
              setP(px0, py, col, layer);
            }
          }
        }
      };

      const drawLinePx = (x0, y0, x1, y1, color, layer, thick = 1) => {
        const dist = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
        for (let s = 0; s <= dist; s++) {
          const t = s / dist;
          const lx = x0 + (x1 - x0) * t;
          const ly = y0 + (y1 - y0) * t;
          setP(lx, ly, color, layer);
          if (thick > 1) setP(lx, ly + 1, '#4A2B11', layer);
        }
      };

      // Rich 16-bit palettes matched directly to the uploaded Spartan reference!
      const goldArmor = pose.hurt
        ? { spec: '#FFFFFF', hi: '#FECACA', mid: '#F87171', shade: '#DC2626', dark: '#7F1D1D' }
        : { spec: '#FFF6C2', hi: '#FFD25A', mid: '#DF9B28', shade: '#9E6218', dark: '#59320A' };

      const skinPal = pose.hurt
        ? { hi: '#FFFFFF', mid: '#FCA5A5', shade: '#EF4444', dark: '#991B1B' }
        : { hi: '#F5BE96', mid: '#D98E64', shade: '#A65E3A', dark: '#6E381F' };

      const backSkinPal = pose.hurt
        ? skinPal
        : { hi: '#D4956E', mid: '#AF6C47', shade: '#82492B', dark: '#542B16' };

      const backGold = pose.hurt
        ? goldArmor
        : { spec: '#FFE082', hi: '#D99B2B', mid: '#A66A17', shade: '#73440C', dark: '#422405' };

      const tealCloth = { hi: '#298999', mid: '#175E6B', shade: '#0E3D47', dark: '#072229' };
      const plumCloth = { hi: '#8A3478', mid: '#5E1E52', dark: '#380E30' };
      const leather = { hi: '#8C522B', mid: '#5C3216', dark: '#331A0A' };

      const cx = 32 + (pose.cx || 0);
      const hipY = 30 + (pose.hipY || 0);
      const lean = pose.lean || 0;
      const shoulderX = cx + lean;
      const shoulderY = hipY - 10 + (pose.torsoCompress || 0);

      // ---------------------------------------------------------------------
      // 1. STURDY SPARTAN LEGS (Muscular Thigh + Golden Greave + Sandal)
      // ---------------------------------------------------------------------
      const drawSpartanLeg = (legPose, sPal, gPal, layerBase) => {
        const hx = cx + (legPose.hipDx || 0);
        const hy = hipY + 1;
        const kx = hx + legPose.kneeDx;
        const ky = hy + legPose.kneeDy;
        const ax = hx + legPose.footDx;
        const ay = hy + legPose.footDy;

        // Muscular tanned thigh
        drawCapsule(hx, hy, 2.8, kx, ky, 2.2, sPal, layerBase);
        // Golden Spartan Shin Greave (Cnémida dorada) + bright knee cap!
        drawCapsule(kx, ky, 2.3, ax, ay - 1, 1.7, gPal, layerBase + 1);
        setP(kx + 1, ky, gPal.spec, layerBase + 2); // Knee-guard gleam!
        setP(kx, ky - 1, gPal.hi, layerBase + 2);

        // Dark leather Spartan sandal + exposed toes accent (like reference!)
        for (let fx = -2; fx <= 3; fx++) {
          setP(ax + fx, ay + 1, leather.dark, layerBase + 1);
          if (fx >= -1 && fx <= 1) setP(ax + fx, ay, leather.mid, layerBase + 2);
        }
        setP(ax + 2, ay, sPal.hi, layerBase + 2); // Open-toe Spartan sandal detail
        setP(ax + 3, ay, sPal.mid, layerBase + 2);
      };

      drawSpartanLeg(
        pose.backLeg || { hipDx: -2, kneeDx: -2, kneeDy: 6, footDx: -4, footDy: 13 },
        backSkinPal,
        backGold,
        2
      );

      // ---------------------------------------------------------------------
      // 2. BACK ARM (Left Muscular Arm + Golden Wristband)
      // ---------------------------------------------------------------------
      if (!pose.frontLeftArm) {
        const lsx = shoulderX + 3;
        const lsy = shoulderY + 2;
        const lex = lsx + (pose.lElbowDx ?? 4);
        const ley = lsy + (pose.lElbowDy ?? 4);
        const lhx = lsx + (pose.lHandDx ?? 7);
        const lhy = lsy + (pose.lHandDy ?? 5);
        drawCapsule(lsx, lsy, 2.4, lex, ley, 2.0, backSkinPal, 2);
        drawCapsule(lex, ley, 2.0, lhx, lhy, 1.6, backSkinPal, 2);
        // Golden Spartan wrist vambrace
        setP(lhx - 1, lhy - 1, backGold.hi, 3);
        setP(lhx, lhy, backGold.spec, 3);
      }

      // ---------------------------------------------------------------------
      // 3. GOLDEN SCULPTED SPARTAN CUIRASS (PECHERA DORADA) & TEAL/PLUM SKIRT
      // ---------------------------------------------------------------------
      // Pleated Petrol-Teal Battle Skirt (Faldellín) + Royal Plum Center Pteruges
      for (let sy = 0; sy <= 5; sy++) {
        const flare = 5.4 + sy * 0.45;
        for (let sx = -Math.ceil(flare); sx <= Math.ceil(flare); sx++) {
          if (Math.abs(sx) > flare) continue;
          // Jagged pleated bottom edge
          if (sy === 5 && Math.abs(sx) % 2 === 1) continue;

          let col = tealCloth.mid;
          if (sx >= 0 && sx <= 2) {
            // Royal plum center strips with golden studs at tips!
            col = sy === 4 ? goldArmor.hi : sx === 1 ? plumCloth.hi : plumCloth.mid;
          } else if (Math.round(sx) % 2 === 0) {
            col = sx > 0 ? tealCloth.hi : tealCloth.shade;
          } else {
            col = tealCloth.dark;
          }
          setP(cx + sx, hipY + sy - 1, col, 4);
        }
      }

      // Broad Heroic Golden Muscle Cuirass (Pechera Dorada)
      for (let row = 0; row <= 10; row++) {
        const t = row / 10;
        const rowX = shoulderX + (cx - shoulderX) * t;
        const rowY = shoulderY + row;
        const halfW = 5.6 - t * 1.1; // Chunky heroic Spartan chest width!

        for (let dx = -Math.ceil(halfW); dx <= Math.ceil(halfW); dx++) {
          if (Math.abs(dx) > halfW) continue;
          let col = goldArmor.mid;

          if (dx < -halfW + 1.5) col = goldArmor.dark;
          else if (dx < -halfW + 2.6) col = goldArmor.shade;
          else if (dx > halfW - 1.5 && row < 6) col = goldArmor.hi;

          // Chiseled Golden Pectorals & 6-Pack Cuirass Relief (like reference!)
          if (row === 4 && dx >= -2 && dx <= 4) col = goldArmor.dark; // Under-pec shadow groove
          if ((row === 2 || row === 3) && (dx === -1 || dx === 2 || dx === 3)) col = goldArmor.hi;
          if (row === 2 && (dx === 0 || dx === 3)) col = goldArmor.spec; // Bright gold pec gleam!
          if (row >= 5 && row <= 8 && dx === 1) col = goldArmor.dark; // Center abs groove
          if ((row === 6 || row === 8) && dx >= -2 && dx <= 3) col = goldArmor.shade;
          if ((row === 5 || row === 7) && (dx === 0 || dx === 2)) col = goldArmor.hi;

          // Ornate Golden Waist Belt Rim at row 9..10
          if (row === 9) col = goldArmor.dark;
          if (row === 10) col = Math.abs(dx) < 2 ? goldArmor.spec : goldArmor.hi;

          setP(rowX + dx, rowY, col, 5);
        }
      }

      // Petrol-Teal Spartan Collar Scarf & Golden Clasp at Neckline (NO CAPE behind!)
      for (let nx = -4; nx <= 5; nx++) {
        setP(shoulderX + nx, shoulderY, nx > 1 ? tealCloth.hi : tealCloth.mid, 6);
        if (nx >= -2 && nx <= 4) setP(shoulderX + nx, shoulderY + 1, tealCloth.shade, 6);
      }
      setP(shoulderX - 2, shoulderY + 1, goldArmor.spec, 7); // Golden collar brooch!

      // ---------------------------------------------------------------------
      // 4. FRONT LEG (Muscular Thigh + Golden Shin Greave + Sandal)
      // ---------------------------------------------------------------------
      drawSpartanLeg(
        pose.frontLeg || { hipDx: 2, kneeDx: 3, kneeDy: 6, footDx: 3, footDy: 13 },
        skinPal,
        goldArmor,
        7
      );

      // ---------------------------------------------------------------------
      // 5. HEROIC GOLDEN-BRONZE SPARTAN HELMET + BOLD SCARLET CREST
      // ---------------------------------------------------------------------
      const hx = shoulderX + (pose.headDx || 0);
      const hy = shoulderY - 6 + (pose.headDy || 0);

      // Segmented Scarlet-Crimson Spartan Plume (chunky & vibrant like reference!)
      const crestWhip = pose.crestWhip || 0;
      for (let pxOff = -6; pxOff <= 6; pxOff++) {
        const norm = pxOff / 6.5;
        const arch = Math.round((1 - norm * norm) * 5.6);
        if (arch <= 0) continue;
        const shiftY = pxOff < -2 ? Math.round((-pxOff - 2) * crestWhip * 0.15) : 0;
        const topY = hy - 8 - arch + shiftY;
        const botY = hy - 4 + Math.max(0, shiftY);

        for (let py = topY; py <= botY; py++) {
          let c = '#B81D24';
          if (py === topY) c = '#FF704D'; // Fiery orange-red top highlight like reference
          else if (py === topY + 1 || pxOff > 1) c = '#E6392E';
          else if (py >= botY - 1) c = '#630E14';
          // Distinct plume feather segments
          if (pxOff === -2 || pxOff === 2) c = py === topY ? '#FF9470' : '#8C141B';
          setP(hx + pxOff, py, c, 8);
        }
      }
      // Golden crest holder ridge
      for (let rx = -4; rx <= 3; rx++) {
        setP(hx + rx, hy - 4, goldArmor.hi, 9);
      }

      // Bold Sculpted Corinthian Helmet Skull & Cheekguards (11px heroic width)
      for (let py = -3; py <= 5; py++) {
        const w = py < 0 ? 4.5 : py <= 3 ? 5.2 : 4.2;
        for (let pxOff = -Math.floor(w); pxOff <= Math.ceil(w); pxOff++) {
          if (pxOff < -5 || pxOff > 5) continue;
          let c = goldArmor.mid;
          if (pxOff <= -3) c = goldArmor.dark;
          else if (pxOff === -2) c = goldArmor.shade;
          else if (pxOff >= 2 && py <= 1) c = goldArmor.hi;
          if (py === -2 && (pxOff === -1 || pxOff === 0 || pxOff === 1)) c = goldArmor.spec;
          setP(hx + pxOff, hy + py, c, 9);
        }
      }
      // Flared back neck-rim
      setP(hx - 6, hy + 2, goldArmor.dark, 9);
      setP(hx - 5, hy + 3, goldArmor.shade, 9);
      // Brow ridge + iconic black Corinthian T-visor + golden nose guard
      for (let bx = -1; bx <= 5; bx++) setP(hx + bx, hy - 1, goldArmor.spec, 10);
      // Dark eye slits & mouth slit
      setP(hx + 0, hy + 0, '#090608', 10);
      setP(hx + 1, hy + 0, pose.parry ? '#FFFFFF' : '#FFE082', 10); // Fierce Spartan eye glint
      setP(hx + 2, hy + 0, '#090608', 10);
      setP(hx + 4, hy + 0, '#090608', 10);
      // Golden nasal guard between eyes + dark T-slit below
      setP(hx + 3, hy + 0, goldArmor.hi, 10);
      setP(hx + 3, hy + 1, goldArmor.spec, 10);
      setP(hx + 2, hy + 2, '#090608', 10);
      setP(hx + 2, hy + 3, '#090608', 10);
      setP(hx + 2, hy + 4, '#090608', 10);
      // Cheekplates framing T-slit
      setP(hx + 0, hy + 2, goldArmor.mid, 10);
      setP(hx + 1, hy + 3, goldArmor.hi, 10);
      setP(hx + 4, hy + 2, goldArmor.hi, 10);
      setP(hx + 4, hy + 3, goldArmor.mid, 10);

      // ---------------------------------------------------------------------
      // 6. STURDY MUSCULAR RIGHT ARM (Golden Scars + Golden Bracer) & SPEAR
      // ---------------------------------------------------------------------
      const addArmScarsAndBracer = (sx, sy, ex, ey, wx, wy, layer) => {
        // Glowing golden Orichalcum scars on bare bicep (just like reference!)
        setP((sx + ex) * 0.5, (sy + ey) * 0.5 - 1, '#FFF6C2', layer + 1);
        setP((sx + ex) * 0.5 - 1, (sy + ey) * 0.5, '#FFD25A', layer + 1);
        setP(ex, ey, '#FFD25A', layer + 1);
        // Golden Spartan wrist vambrace (brazalete dorado)
        const dx = wx - ex;
        const dy = wy - ey;
        const bx = ex + dx * 0.72;
        const by = ey + dy * 0.72;
        setP(bx, by, goldArmor.spec, layer + 1);
        setP(bx - 1, by, goldArmor.hi, layer + 1);
        setP(bx, by + 1, goldArmor.mid, layer + 1);
      };

      const rsx = shoulderX - 3;
      const rsy = shoulderY + 2;

      if (pose.spearMode === 'windup') {
        drawCapsule(rsx, rsy, 2.7, rsx - 5, rsy - 2, 2.2, skinPal, 11);
        drawCapsule(rsx - 5, rsy - 2, 2.1, rsx - 1, rsy - 5, 1.8, skinPal, 11);
        addArmScarsAndBracer(rsx, rsy, rsx - 5, rsy - 2, rsx - 1, rsy - 5, 11);
        drawLinePx(rsx - 12, rsy - 5, rsx + 15, rsy + 1, '#8C5828', 10, 2);
        for (let sx = 0; sx < 6; sx++) {
          setP(rsx + 15 + sx, rsy + 1, '#FFFFFF', 12);
          if (sx < 4) {
            setP(rsx + 15 + sx, rsy, '#CBD5E1', 11);
            setP(rsx + 15 + sx, rsy + 2, '#94A3B8', 11);
          }
        }
      } else if (pose.spearMode === 'thrust' || pose.spearMode === 'slash_peak') {
        const reach = pose.spearMode === 'slash_peak' ? 25 : 21;
        drawCapsule(rsx, rsy, 2.8, rsx + 5, rsy + 1, 2.3, skinPal, 11);
        drawCapsule(rsx + 5, rsy + 1, 2.2, rsx + 11, rsy + 1, 1.8, skinPal, 11);
        addArmScarsAndBracer(rsx, rsy, rsx + 5, rsy + 1, rsx + 11, rsy + 1, 11);

        drawLinePx(rsx - 8, rsy + 1, cx + reach, rsy + 1, '#A86B32', 10, 2);
        for (let sx = 0; sx < 8; sx++) {
          const tipX = cx + reach + sx;
          setP(tipX, rsy + 1, '#FFFFFF', 13);
          if (sx < 6) {
            setP(tipX, rsy, '#FFE082', 12);
            setP(tipX, rsy + 2, '#E5A93C', 12);
          }
        }
        for (let c = 0; c < 16; c += 2) {
          const sag = Math.round(Math.sin((c / 16) * Math.PI) * 3.0);
          setP(rsx + 6 + c, rsy + 3 + sag, c % 4 === 0 ? '#FFE082' : '#CBD5E1', 11);
        }
        if (pose.spearMode === 'slash_peak') {
          for (let a = -11; a <= 11; a++) {
            const curve = Math.round((1 - (a / 12) ** 2) * 7);
            const ax = cx + 22 + curve;
            const ay = rsy + 1 + a;
            setP(ax, ay, '#B81D24', 12);
            setP(ax + 1, ay, '#DF9B28', 12);
            setP(ax + 2, ay, '#FFE885', 13);
            if (Math.abs(a) < 7) setP(ax + 3, ay, '#FFFFFF', 13);
          }
        }
      } else if (pose.wallPose) {
        const armUp = pose.wallArmUp || 0;
        drawCapsule(rsx + 2, rsy, 2.6, rsx + 7, rsy - 2 - armUp, 2.1, skinPal, 11);
        drawCapsule(rsx + 7, rsy - 2 - armUp, 2.0, rsx + 10, rsy - 5 - armUp, 1.7, skinPal, 11);
        addArmScarsAndBracer(rsx + 2, rsy, rsx + 7, rsy - 2 - armUp, rsx + 10, rsy - 5 - armUp, 11);
        drawLinePx(cx - 9, shoulderY + 13, cx + 4, shoulderY - 6, '#8C5828', 3, 2);
        setP(cx + 5, shoulderY - 7, '#FFFFFF', 3);
      } else {
        const rex = rsx + (pose.rElbowDx ?? -3);
        const rey = rsy + (pose.rElbowDy ?? 4);
        const rhx = rsx + (pose.rHandDx ?? 3);
        const rhy = rsy + (pose.rHandDy ?? 5);

        const tilt = pose.spearTilt ?? 0.12;
        const x0 = rhx - 13;
        const y0 = rhy - 13 * tilt;
        const x1 = rhx + 15;
        const y1 = rhy + 15 * tilt;
        drawLinePx(x0, y0, x1, y1, '#9E6633', 10, 2);
        setP(x0 - 1, y0, goldArmor.hi, 10); // Golden spear butt-cap
        for (let b = 0; b < 6; b++) {
          setP(x1 + b, y1 + b * tilt, b > 2 ? '#FFFFFF' : '#E2E8F0', 12);
          if (b < 4) {
            setP(x1 + b, y1 + b * tilt - 1, '#CBD5E1', 11);
            setP(x1 + b, y1 + b * tilt + 1, '#94A3B8', 11);
          }
        }
        setP(rhx + 2, rhy + 2, '#CBD5E1', 10);
        setP(rhx + 4, rhy + 3, '#94A3B8', 10);

        drawCapsule(rsx, rsy, 2.8, rex, rey, 2.2, skinPal, 11);
        drawCapsule(rex, rey, 2.2, rhx, rhy, 1.8, skinPal, 11);
        addArmScarsAndBracer(rsx, rsy, rex, rey, rhx, rhy, 11);
      }

      // ---------------------------------------------------------------------
      // 7. GOLDEN FLEECE SHIELD ON PARRY (Articulated Multi-Phase Animation!)
      // ---------------------------------------------------------------------
      if (pose.frontLeftArm && pose.parry) {
        const lsx = shoulderX + 3;
        const lsy = shoulderY + 2;
        const phase = pose.parryPhase ?? 0;

        let shieldX = cx + 9;
        let shieldY = shoulderY + 4;
        let rxScale = 4.4;
        let ryScale = 6.4;
        let whiteFlash = false;

        if (pose.parry === 'stance') {
          const stanceOffsets = [
            { dx: 7, dy: 6, rx: 4.0, ry: 6.0 },
            { dx: 9, dy: 4, rx: 4.4, ry: 6.4 },
            { dx: 10, dy: 3, rx: 4.6, ry: 6.6 },
            { dx: 9, dy: 4, rx: 4.4, ry: 6.4 },
          ];
          const st = stanceOffsets[phase % 4];
          shieldX = cx + st.dx;
          shieldY = shoulderY + st.dy;
          rxScale = st.rx;
          ryScale = st.ry;
        } else if (pose.parry === 'counter') {
          // 8-frame choreographed Golden Fleece Counter (8 × 141 ms = 1,128 ms exact!)
          const counterPoses = [
            { dx: 8,  dy: 4, rx: 4.8, ry: 6.8, flash: true },  // 0: 0..141ms   Shield catch & blinding flash
            { dx: 10, dy: 4, rx: 5.0, ry: 7.0, flash: false }, // 1: 141..282ms Orichalcum coil & charge
            { dx: 15, dy: 3, rx: 5.4, ry: 7.4, flash: true },  // 2: 282..423ms Mighty Solar Shield Bash!
            { dx: 16, dy: 3, rx: 5.2, ry: 7.2, flash: false }, // 3: 423..564ms Full Shockwave Release
            { dx: 13, dy: 3, rx: 4.8, ry: 6.8, flash: false }, // 4: 564..705ms Golden Reverberation I
            { dx: 11, dy: 4, rx: 4.6, ry: 6.6, flash: false }, // 5: 705..846ms Golden Reverberation II
            { dx: 9,  dy: 4, rx: 4.4, ry: 6.4, flash: false }, // 6: 846..987ms Spear Empowerment Transfer
            { dx: 8,  dy: 5, rx: 4.2, ry: 6.2, flash: false }, // 7: 987..1128ms Poised Guard Recovery
          ];
          const cp = counterPoses[Math.min(7, phase)];
          shieldX = cx + cp.dx;
          shieldY = shoulderY + cp.dy;
          rxScale = cp.rx;
          ryScale = cp.ry;
          whiteFlash = cp.flash;
        }

        // Muscular arm driving the Golden Fleece shield + glowing Orichalcum veins
        drawCapsule(lsx, lsy, 2.6, shieldX - 2, shieldY, 2.2, skinPal, 12);
        setP((lsx + shieldX) * 0.5, lsy + 1, whiteFlash ? '#FFFFFF' : '#FFE082', 13);
        setP(shieldX - 3, shieldY, '#FFD25A', 13);

        // Round Golden Fleece Ram Hoplon Shield
        const maxPy = Math.ceil(ryScale);
        const maxPx = Math.ceil(rxScale);
        for (let py = -maxPy; py <= maxPy; py++) {
          for (let pxOff = -maxPx; pxOff <= maxPx; pxOff++) {
            const nd = (pxOff / rxScale) ** 2 + (py / ryScale) ** 2;
            if (nd <= 1.0) {
              let c = goldArmor.mid;
              if (whiteFlash && nd < 0.55) c = '#FFFFFF';
              else if (nd > 0.72) c = whiteFlash ? '#FFFFFF' : goldArmor.spec;
              else if (pxOff < -1) c = goldArmor.shade;
              else c = goldArmor.hi;

              // Diagonal sheen sweep during active parry stance
              if (pose.parry === 'stance' && Math.abs(pxOff + py - (phase * 3 - 4)) <= 1) {
                c = '#FFFFFF';
              }
              setP(shieldX + pxOff, shieldY + py, c, 13);
            }
          }
        }

        // Golden Ram Horn Curls & Glowing Cyan/Solar Core on Shield Boss
        setP(shieldX - 1, shieldY - 2, '#FFF3B0', 14);
        setP(shieldX + 1, shieldY - 2, '#FFF3B0', 14);
        setP(shieldX, shieldY, whiteFlash ? '#FFFFFF' : '#00F5D4', 14);
        setP(shieldX + 2, shieldY - 1, '#FFFFFF', 14);

        // Phase-specific Solar Shock-Arcs, Sparks & Empowered Spear Gleam during Counter!
        if (pose.parry === 'counter') {
          if (phase === 0) {
            // Impact cross-sparks on shield catch
            for (let r = 1; r <= 4; r++) {
              setP(shieldX + 4 + r, shieldY - r, '#FFFFFF', 15);
              setP(shieldX + 4 + r, shieldY + r, '#FFE082', 15);
            }
          } else if (phase === 1) {
            // Coiling Orichalcum charge ring around shield + glowing visor eyes
            setP(shoulderX + 3, shoulderY - 5, '#FFFFFF', 15);
            for (let a = -6; a <= 6; a += 2) {
              setP(shieldX + 5, shieldY + a, '#FFE082', 15);
            }
          } else if (phase === 2 || phase === 3) {
            // Double Radiant Solar Crescent Wave blasted forward from the Golden Fleece!
            const waveX = phase === 2 ? shieldX + 6 : shieldX + 9;
            const span = phase === 2 ? 9 : 11;
            for (let wy = -span; wy <= span; wy++) {
              const arc = Math.round((1 - (wy / (span + 1)) ** 2) * 5);
              setP(waveX + arc, shieldY + wy, '#E5A93C', 14);
              setP(waveX + arc + 1, shieldY + wy, '#FFE885', 15);
              if (Math.abs(wy) <= span - 3) {
                setP(waveX + arc + 2, shieldY + wy, '#FFFFFF', 15);
              }
            }
            // Golden lightning beam charging along spear
            drawLinePx(cx - 8, shoulderY + 5, cx + 25, shoulderY + 4, '#FFE082', 14, 1);
          } else if (phase === 4 || phase === 5) {
            // Rising golden Orichalcum embers off shield & bracers
            const lift = (phase - 3) * 2;
            setP(shieldX + 4, shieldY - 5 - lift, '#FFE082', 15);
            setP(shieldX + 7, shieldY - 2 - lift, '#FFFFFF', 15);
            setP(shieldX + 3, shieldY + 4 - lift, '#00F5D4', 15);
          } else if (phase === 6) {
            // Empowered golden star glint condensing on Drakon's spear tip
            setP(cx + 19, shoulderY + 7, '#FFFFFF', 15);
            setP(cx + 18, shoulderY + 7, '#FFE082', 15);
            setP(cx + 20, shoulderY + 7, '#FFE082', 15);
            setP(cx + 19, shoulderY + 6, '#FFE082', 15);
            setP(cx + 19, shoulderY + 8, '#FFE082', 15);
          }
        }
      }

      // ---------------------------------------------------------------------
      // FINAL PASS: CRISP 1PX DARK PIXEL OUTLINE AROUND COMPLETE SILHOUETTE
      // ---------------------------------------------------------------------
      const ox = frameIndex * FW;
      const outlineCol = '#09070C';
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];

      for (let y = 0; y < FH; y++) {
        for (let x = 0; x < FW; x++) {
          if (buf[y][x]) {
            px(ctx, ox + x, y, buf[y][x], 1, 1);
          } else {
            let touches = false;
            for (const [dx, dy] of dirs) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < FW && ny >= 0 && ny < FH && buf[ny][nx]) {
                touches = true;
                break;
              }
            }
            if (touches) {
              px(ctx, ox + x, y, outlineCol, 1, 1);
            }
          }
        }
      }
    };

    // --- 0..3: 4-Frame Heroic Breathing Idle (Clean Capeless Back!) ---
    [0, 1, 2, 3].forEach((i) => {
      renderSpartanFrame(i, {
        hipY: i === 2 ? 1 : 0,
        torsoCompress: i === 1 || i === 2 ? -0.4 : 0,
        backLeg: { hipDx: -2, kneeDx: -3, kneeDy: 6, footDx: -5, footDy: 14 - (i === 2 ? 1 : 0) },
        frontLeg: { hipDx: 2, kneeDx: 4, kneeDy: 6, footDx: 4, footDy: 14 - (i === 2 ? 1 : 0) },
        rElbowDx: -3,
        rElbowDy: 4,
        rHandDx: 3,
        rHandDy: 5 + (i % 2 === 1 ? 0.5 : 0),
        spearTilt: 0.12,
      });
    });

    // --- 4..11: 8-Frame Sturdy Spartan Run Cycle ---
    const runKeyframes = [
      { hipY: 0, lean: 2.2, backLeg: { hipDx: -1, kneeDx: -5, kneeDy: 5, footDx: -9, footDy: 12 }, frontLeg: { hipDx: 2, kneeDx: 6, kneeDy: 5, footDx: 8, footDy: 13 }, rElbowDx: -5, rElbowDy: 3, rHandDx: 1, rHandDy: 5, lElbowDx: 5, lHandDx: 9, crestWhip: 1.4 },
      { hipY: 1, lean: 2.5, backLeg: { hipDx: -1, kneeDx: -3, kneeDy: 6, footDx: -7, footDy: 9 }, frontLeg: { hipDx: 2, kneeDx: 5, kneeDy: 6, footDx: 5, footDy: 13 }, rElbowDx: -3, rElbowDy: 4, rHandDx: 3, rHandDy: 6, lElbowDx: 3, lHandDx: 6, crestWhip: 1.7 },
      { hipY: 0, lean: 2.2, backLeg: { hipDx: 0, kneeDx: 3, kneeDy: 4, footDx: -1, footDy: 10 }, frontLeg: { hipDx: 1, kneeDx: 2, kneeDy: 6, footDx: 1, footDy: 14 }, rElbowDx: -1, rElbowDy: 4, rHandDx: 5, rHandDy: 5, lElbowDx: 1, lHandDx: 3, crestWhip: 1.1 },
      { hipY: -1, lean: 2.8, backLeg: { hipDx: 1, kneeDx: 7, kneeDy: 3, footDx: 6, footDy: 11 }, frontLeg: { hipDx: 0, kneeDx: -3, kneeDy: 6, footDx: -6, footDy: 14 }, rElbowDx: 2, rElbowDy: 3, rHandDx: 7, rHandDy: 4, lElbowDx: -3, lHandDx: -1, crestWhip: 2.0 },
      { hipY: 0, lean: 2.2, backLeg: { hipDx: 2, kneeDx: 6, kneeDy: 5, footDx: 8, footDy: 13 }, frontLeg: { hipDx: -1, kneeDx: -5, kneeDy: 5, footDx: -9, footDy: 12 }, rElbowDx: 3, rElbowDy: 3, rHandDx: 8, rHandDy: 4, lElbowDx: -4, lHandDx: -2, crestWhip: 1.4 },
      { hipY: 1, lean: 2.5, backLeg: { hipDx: 2, kneeDx: 5, kneeDy: 6, footDx: 5, footDy: 13 }, frontLeg: { hipDx: -1, kneeDx: -3, kneeDy: 6, footDx: -7, footDy: 9 }, rElbowDx: 1, rElbowDy: 4, rHandDx: 6, rHandDy: 5, lElbowDx: -2, lHandDx: 2, crestWhip: 1.7 },
      { hipY: 0, lean: 2.2, backLeg: { hipDx: 1, kneeDx: 2, kneeDy: 6, footDx: 1, footDy: 14 }, frontLeg: { hipDx: 0, kneeDx: 3, kneeDy: 4, footDx: -1, footDy: 10 }, rElbowDx: -2, rElbowDy: 4, rHandDx: 4, rHandDy: 5, lElbowDx: 2, lHandDx: 5, crestWhip: 1.1 },
      { hipY: -1, lean: 2.8, backLeg: { hipDx: 0, kneeDx: -3, kneeDy: 6, footDx: -6, footDy: 14 }, frontLeg: { hipDx: 1, kneeDx: 7, kneeDy: 3, footDx: 6, footDy: 11 }, rElbowDx: -4, rElbowDy: 3, rHandDx: 2, rHandDy: 5, lElbowDx: 4, lHandDx: 8, crestWhip: 2.0 },
    ];
    runKeyframes.forEach((kf, idx) => {
      renderSpartanFrame(4 + idx, { ...kf, spearTilt: 0.05 });
    });

    // --- 12..13: Jump ---
    [0, 1].forEach((j) => {
      renderSpartanFrame(12 + j, {
        hipY: -2,
        lean: 1.5,
        crestWhip: 2.2,
        backLeg: { hipDx: -2, kneeDx: -3, kneeDy: 6, footDx: -6, footDy: 13 },
        frontLeg: { hipDx: 2, kneeDx: 6, kneeDy: 2, footDx: 4, footDy: 9 },
        rElbowDx: -3,
        rElbowDy: 2,
        rHandDx: 4,
        rHandDy: 2,
        spearTilt: -0.2,
      });
    });

    // --- 14..15: Fall / Glide Pose ---
    [0, 1].forEach((f) => {
      renderSpartanFrame(14 + f, {
        hipY: -1,
        lean: 1.0,
        crestWhip: -1.0,
        backLeg: { hipDx: -2, kneeDx: -4, kneeDy: 4, footDx: -5, footDy: 11 },
        frontLeg: { hipDx: 2, kneeDx: 5, kneeDy: 4, footDx: 4, footDy: 12 },
        rElbowDx: -4,
        rElbowDy: 2,
        rHandDx: 3,
        rHandDy: 4,
        spearTilt: 0.18,
      });
    });

    // --- 16..19: Wall Run ---
    [0, 1, 2, 3].forEach((w) => {
      const alt = w % 2 === 0;
      renderSpartanFrame(16 + w, {
        cx: 3,
        hipY: -1,
        lean: 3.0,
        wallPose: true,
        wallArmUp: alt ? 2 : -1,
        backLeg: alt
          ? { hipDx: 1, kneeDx: 6, kneeDy: 1, footDx: 7, footDy: 7 }
          : { hipDx: 0, kneeDx: 4, kneeDy: 6, footDx: 6, footDy: 13 },
        frontLeg: alt
          ? { hipDx: 1, kneeDx: 4, kneeDy: 6, footDx: 6, footDy: 13 }
          : { hipDx: 2, kneeDx: 6, kneeDy: 1, footDx: 7, footDy: 7 },
      });
    });

    // --- 20..21: Wall Slide ---
    [0, 1].forEach((s) => {
      renderSpartanFrame(20 + s, {
        cx: 3,
        lean: 2.0,
        wallPose: true,
        wallArmUp: 3,
        backLeg: { hipDx: 0, kneeDx: 4, kneeDy: 4, footDx: 6, footDy: 11 },
        frontLeg: { hipDx: 2, kneeDx: 6, kneeDy: 2, footDx: 7, footDy: 8 },
      });
    });

    // --- 22..25: 4-Frame Chained Spear Attack ---
    renderSpartanFrame(22, {
      cx: -2,
      lean: -1.5,
      spearMode: 'windup',
      backLeg: { hipDx: -3, kneeDx: -5, kneeDy: 6, footDx: -7, footDy: 14 },
      frontLeg: { hipDx: 2, kneeDx: 4, kneeDy: 6, footDx: 5, footDy: 14 },
    });
    renderSpartanFrame(23, {
      cx: 3,
      hipY: 1,
      lean: 3.5,
      spearMode: 'thrust',
      crestWhip: 2.2,
      backLeg: { hipDx: -3, kneeDx: -6, kneeDy: 6, footDx: -10, footDy: 13 },
      frontLeg: { hipDx: 3, kneeDx: 7, kneeDy: 5, footDx: 8, footDy: 13 },
    });
    renderSpartanFrame(24, {
      cx: 4,
      hipY: 1,
      lean: 4.0,
      spearMode: 'slash_peak',
      crestWhip: 2.6,
      backLeg: { hipDx: -3, kneeDx: -7, kneeDy: 6, footDx: -11, footDy: 13 },
      frontLeg: { hipDx: 3, kneeDx: 7, kneeDy: 5, footDx: 9, footDy: 13 },
    });
    renderSpartanFrame(25, {
      cx: 1,
      lean: 2.0,
      spearMode: 'thrust',
      backLeg: { hipDx: -2, kneeDx: -4, kneeDy: 6, footDx: -6, footDy: 14 },
      frontLeg: { hipDx: 2, kneeDx: 5, kneeDy: 6, footDx: 6, footDy: 14 },
    });

    // --- 26..29: 4-Frame Golden Fleece Parry Stance (260 ms active guard window) ---
    [0, 1, 2, 3].forEach((p) => {
      renderSpartanFrame(26 + p, {
        cx: p === 0 ? 0 : 1,
        hipY: p >= 1 ? 1 : 0,
        lean: 1.2 + p * 0.35,
        crestWhip: p * 0.4,
        frontLeftArm: true,
        parry: 'stance',
        parryPhase: p,
        backLeg: { hipDx: -3, kneeDx: -5, kneeDy: 6, footDx: -7, footDy: 13 },
        frontLeg: { hipDx: 3, kneeDx: 6, kneeDy: 5, footDx: 7, footDy: 13 },
        rElbowDx: -5,
        rElbowDy: 3,
        rHandDx: -1,
        rHandDy: 5,
        spearTilt: -0.12,
      });
    });

    // --- 30..37: 8-Frame Synchronized Golden Fleece Parry Counter (8 × 141 ms = 1,128 ms exact!) ---
    const parryCounterKeyframes = [
      // 30 (0..141ms): Shield Impact Catch (Hitstop Freeze)
      { cx: -1, hipY: 1, lean: 0.8, crestWhip: -1.2, backLeg: { hipDx: -3, kneeDx: -6, kneeDy: 6, footDx: -8, footDy: 13 }, frontLeg: { hipDx: 3, kneeDx: 5, kneeDy: 5, footDx: 6, footDy: 13 }, rElbowDx: -6, rElbowDy: 3, rHandDx: -2, rHandDy: 5, spearTilt: -0.18 },
      // 31 (141..282ms): Deep Orichalcum Charge Coil
      { cx: 0, hipY: 2, torsoCompress: -0.5, lean: 2.0, crestWhip: -0.5, backLeg: { hipDx: -3, kneeDx: -6, kneeDy: 5, footDx: -9, footDy: 12 }, frontLeg: { hipDx: 3, kneeDx: 6, kneeDy: 4, footDx: 7, footDy: 12 }, rElbowDx: -6, rElbowDy: 2, rHandDx: -3, rHandDy: 4, spearTilt: -0.22 },
      // 32 (282..423ms): Explosive Solar Shield Bash Peak!
      { cx: 4, hipY: 1, lean: 3.8, crestWhip: 2.8, backLeg: { hipDx: -3, kneeDx: -7, kneeDy: 6, footDx: -11, footDy: 13 }, frontLeg: { hipDx: 3, kneeDx: 8, kneeDy: 5, footDx: 9, footDy: 13 }, rElbowDx: -4, rElbowDy: 2, rHandDx: 1, rHandDy: 4, spearTilt: 0.02 },
      // 33 (423..564ms): Full Solar Shockwave Extension
      { cx: 4, hipY: 1, lean: 3.4, crestWhip: 2.4, backLeg: { hipDx: -3, kneeDx: -7, kneeDy: 6, footDx: -10, footDy: 13 }, frontLeg: { hipDx: 3, kneeDx: 7, kneeDy: 5, footDx: 9, footDy: 13 }, rElbowDx: -4, rElbowDy: 3, rHandDx: 1, rHandDy: 4, spearTilt: 0.04 },
      // 34 (564..705ms): Golden Reverberation & Crest Settle
      { cx: 3, hipY: 1, lean: 2.6, crestWhip: 1.4, backLeg: { hipDx: -3, kneeDx: -6, kneeDy: 6, footDx: -9, footDy: 13 }, frontLeg: { hipDx: 3, kneeDx: 7, kneeDy: 5, footDx: 8, footDy: 13 }, rElbowDx: -4, rElbowDy: 3, rHandDx: 2, rHandDy: 5, spearTilt: 0.06 },
      // 35 (705..846ms): Drawing Shield Back to Guard
      { cx: 2, hipY: 1, lean: 2.0, crestWhip: 0.6, backLeg: { hipDx: -2, kneeDx: -5, kneeDy: 6, footDx: -7, footDy: 13 }, frontLeg: { hipDx: 2, kneeDx: 6, kneeDy: 5, footDx: 7, footDy: 13 }, rElbowDx: -4, rElbowDy: 4, rHandDx: 2, rHandDy: 5, spearTilt: 0.08 },
      // 36 (846..987ms): Spear Empowerment Condensing
      { cx: 1, hipY: 0, lean: 1.3, crestWhip: 0.2, backLeg: { hipDx: -2, kneeDx: -4, kneeDy: 6, footDx: -6, footDy: 14 }, frontLeg: { hipDx: 2, kneeDx: 5, kneeDy: 6, footDx: 6, footDy: 14 }, rElbowDx: -3, rElbowDy: 4, rHandDx: 3, rHandDy: 5, spearTilt: 0.10 },
      // 37 (987..1128ms): Heroic Ready Stance Completion
      { cx: 0, hipY: 0, lean: 0.6, crestWhip: 0, backLeg: { hipDx: -2, kneeDx: -3, kneeDy: 6, footDx: -5, footDy: 14 }, frontLeg: { hipDx: 2, kneeDx: 4, kneeDy: 6, footDx: 5, footDy: 14 }, rElbowDx: -3, rElbowDy: 4, rHandDx: 3, rHandDy: 5, spearTilt: 0.12 },
    ];
    parryCounterKeyframes.forEach((kf, idx) => {
      renderSpartanFrame(30 + idx, {
        ...kf,
        frontLeftArm: true,
        parry: 'counter',
        parryPhase: idx,
      });
    });

    // --- 38..39: Hurt ---
    [0, 1].forEach((h) => {
      renderSpartanFrame(38 + h, {
        cx: -3,
        lean: -2.2,
        headDx: -2,
        hurt: true,
        backLeg: { hipDx: -2, kneeDx: -4, kneeDy: 5, footDx: -5, footDy: 12 },
        frontLeg: { hipDx: 2, kneeDx: 4, kneeDy: 4, footDx: 5, footDy: 11 },
      });
    });

    addSheetTexture(scene, 'drakon', canvas, FW, FH);

    // Also generate the 4-frame deployable Wings of Icarus ('wings_icaro', 68x48)
    this.generateIcarusWingsSheet(scene);
  }

  /**
   * Deployable 16-Bit Wings of Icarus ('wings_icaro', 68x48, 4 frames)
   * Frame 0: Unfurling from back | Frames 1..3: Majestic flapping/gliding span!
   * Hidden completely when Drakon is not gliding so his Spartan silhouette stays clean.
   */
  static generateIcarusWingsSheet(scene) {
    const W = 68;
    const H = 48;
    const { canvas, ctx } = makeCanvas(W * 4, H);

    const configs = [
      { span: 13, lift: -3, droop: 6 },  // 0: Unfurling burst
      { span: 25, lift: -11, droop: 4 }, // 1: High majestic upstroke
      { span: 27, lift: -5, droop: 7 },  // 2: Wide heroic glide
      { span: 23, lift: 2, droop: 11 },  // 3: Powerful downstroke
    ];

    configs.forEach((cfg, f) => {
      const ox = f * W;
      const anchorX = ox + 36; // Aligns right behind Drakon's shoulder blades
      const anchorY = 21;

      const drawWing = (dirSign, isBackWing) => {
        const span = isBackWing ? Math.round(cfg.span * 0.72) : cfg.span;
        const xShift = isBackWing ? 4 : -2;

        // Golden-bronze mechanical Daedalus/Icarus top pinion arch + layered white/gold feathers!
        for (let i = 0; i <= span; i++) {
          const t = i / span;
          const wx = Math.round(anchorX + xShift + dirSign * i);
          const archY = Math.round(
            anchorY + cfg.lift * Math.sin(t * Math.PI * 0.85) + (t > 0.7 ? (t - 0.7) * 8 : 0)
          );
          const featherLen = Math.max(
            3,
            Math.round((1 - t * 0.55) * (8 + cfg.droop * Math.sin(t * Math.PI)))
          );

          // Dark crisp outline top & bottom
          px(ctx, wx, archY - 1, '#09070C', 1, featherLen + 3);
          // Golden Orichalcum mechanical wingbone along top edge
          px(ctx, wx, archY, isBackWing ? '#9E6218' : '#FFD25A', 1, 2);
          if (!isBackWing && i % 3 === 0) px(ctx, wx, archY, '#FFF6C2', 1, 1);

          // Layered wax-amber & ivory-white feathers hanging below bone
          for (let fy = 2; fy <= featherLen; fy++) {
            const ft = fy / featherLen;
            let fCol = isBackWing ? '#CBD5E1' : '#FFFFFF';
            if (ft < 0.35) fCol = isBackWing ? '#DF9B28' : '#FFE082'; // Wax-gold upper coverts
            else if (ft > 0.82 && i % 2 === 1) continue; // Individual primaries separation!
            else if (isBackWing) fCol = '#94A3B8';
            px(ctx, wx, archY + fy, fCol, 1, 1);
          }
        }
      };

      // Front wing sweeps majestically behind Drakon (-1), secondary wing peeks forward (+1)
      drawWing(1, true);
      drawWing(-1, false);
    });

    addSheetTexture(scene, 'wings_icaro', canvas, W, H);
  }

  // =========================================================================
  // 5. ENEMIES (All drawn facing RIGHT by default for consistent flipX)
  // =========================================================================
  static generateEnemies(scene) {
    // 5.1 Bioluminescent Tayos Bat ('enemy_bat', 32x32, 4 frames)
    {
      const FW = 32;
      const FH = 32;
      const { canvas, ctx } = makeCanvas(FW * 4, FH);
      const wingAngles = [-6, 0, 6, -3];
      wingAngles.forEach((wy, f) => {
        const ox = f * FW;
        const cx = ox + 16;
        const cy = 16;
        // Wings
        for (let w = 4; w <= 13; w++) {
          const yOff = Math.floor((w / 13) * wy);
          // Left & right leathery wings
          px(ctx, cx - w, cy + yOff - 3, '#090C14', 2, 7);
          px(ctx, cx + w - 1, cy + yOff - 3, '#090C14', 2, 7);
          px(ctx, cx - w, cy + yOff - 2, '#1E293B', 1, 5);
          px(ctx, cx + w - 1, cy + yOff - 2, '#1E293B', 1, 5);
          if (w % 4 === 0) {
            px(ctx, cx - w, cy + yOff - 1, '#00F5D4', 1, 3);
            px(ctx, cx + w - 1, cy + yOff - 1, '#00F5D4', 1, 3);
          }
        }
        // Furry abyssal body
        outlinedRect(ctx, cx - 5, cy - 5, 10, 10, '#251E3E', '#080A10', '#3F3366');
        // Ears
        px(ctx, cx - 4, cy - 8, '#1E1B2E', 2, 3);
        px(ctx, cx + 2, cy - 8, '#1E1B2E', 2, 3);
        // Glowing cyan eyes + fangs (facing right bias)
        px(ctx, cx - 1, cy - 2, f === 3 ? '#FF4D6D' : '#00F5D4', 2, 2);
        px(ctx, cx + 2, cy - 2, f === 3 ? '#FF4D6D' : '#00F5D4', 2, 2);
        px(ctx, cx, cy + 2, '#FFFFFF', 1, 2);
        px(ctx, cx + 3, cy + 2, '#FFFFFF', 1, 2);
      });
      addSheetTexture(scene, 'enemy_bat', canvas, FW, FH);
    }

    // 5.2 Coangos Cavern Spider ('enemy_spider', 36x28, 4 frames)
    {
      const FW = 36;
      const FH = 28;
      const { canvas, ctx } = makeCanvas(FW * 4, FH);
      for (let f = 0; f < 4; f++) {
        const ox = f * FW;
        const by = f === 3 ? 13 : 15; // Lunge raises body
        // Abdomen (back left)
        outlinedRect(ctx, ox + 5, by - 5, 14, 11, '#1B4332', '#07090E', '#2D6A4F', '#0F291E');
        px(ctx, ox + 9, by - 2, '#00F5D4', 4, 2);
        px(ctx, ox + 11, by + 1, '#E5A93C', 3, 2);
        // Cephalothorax + mandibles (front right)
        outlinedRect(ctx, ox + 17, by - 3, 10, 9, '#233545', '#07090E', '#3B556E');
        // Glowing crimson/cyan eyes facing right
        px(ctx, ox + 23, by - 1, '#FF3B3B', 2, 2);
        px(ctx, ox + 25, by + 1, '#00F5D4', 2, 1);
        px(ctx, ox + 27, by + 2, '#E5A93C', 2, 3); // Mandible
        // Articulated 8 legs
        for (let l = 0; l < 4; l++) {
          const step = ((f + l) % 2 === 0 ? -2 : 2);
          const lx = ox + 10 + l * 4;
          px(ctx, lx, by + 4, '#090C12', 2, 5);
          px(ctx, lx + step, by + 8, '#334155', 2, 4);
        }
      }
      addSheetTexture(scene, 'enemy_spider', canvas, FW, FH);
    }

    // 5.3 Orichalcum Ranged Sentinel ('enemy_sentinel', 48x48, 5 frames)
    // Frames: 0..1 idle, 2 telegraph charge, 3 fire, 4 stunned
    {
      const FW = 48;
      const FH = 48;
      const { canvas, ctx } = makeCanvas(FW * 5, FH);
      for (let f = 0; f < 5; f++) {
        const ox = f * FW;
        const bob = f === 1 ? 1 : 0;
        const stunTilt = f === 4 ? -2 : 0;
        const cx = ox + 22 + stunTilt;

        // Stone/Bronze Pedestal Legs
        outlinedRect(ctx, cx - 10, 35, 8, 11, '#2D3748', '#080A10', '#4A5568');
        outlinedRect(ctx, cx + 2, 35, 8, 11, '#2D3748', '#080A10', '#4A5568');
        // Heavy Megalithic Torso with Orichalcum Pegs
        outlinedRect(ctx, cx - 11, 14 + bob, 22, 22, '#334155', '#080A10', '#64748B', '#1E293B');
        // Golden Orichalcum Pegs & Core
        px(ctx, cx - 13, 17 + bob, '#E5A93C', 3, 5);
        px(ctx, cx + 10, 17 + bob, '#E5A93C', 3, 5);
        const coreColor = f === 2 ? '#FFFFFF' : f === 4 ? '#475569' : '#00F5D4';
        outlinedRect(ctx, cx - 4, 20 + bob, 8, 8, '#8F5929', '#080A10', '#E5A93C');
        px(ctx, cx - 2, 22 + bob, coreColor, 4, 4);

        // Automaton Helmet Head
        outlinedRect(ctx, cx - 7, 4 + bob, 14, 11, '#8F5929', '#080A10', '#E5A93C', '#4F2E15');
        px(ctx, cx - 2, 8 + bob, f === 2 ? '#FFE082' : f === 4 ? '#94A3B8' : '#00F5D4', 7, 3);

        // Right-facing Orichalcum Bow / Cannon Arm
        outlinedRect(ctx, cx + 9, 19 + bob, 12, 7, '#8F5929', '#080A10', '#E5A93C');
        if (f === 2) {
          // Bright unmistakable CHARGE TELEGRAPH orb at muzzle!
          outlinedRect(ctx, cx + 20, 16, 11, 11, '#00F5D4', '#E5A93C', '#FFFFFF');
          px(ctx, cx + 23, 13, '#FFE082', 5, 17);
          px(ctx, cx + 17, 19, '#FFE082', 17, 5);
        } else if (f === 3) {
          px(ctx, cx + 21, 19, '#FFF3B0', 8, 7);
        }
      }
      addSheetTexture(scene, 'enemy_sentinel', canvas, FW, FH);
    }

    // 5.4 Melee Stone Guardian ('enemy_guardian', 48x48, 4 frames)
    // Frames: 0..1 walk, 2 melee strike telegraph/swing, 3 stunned
    {
      const FW = 48;
      const FH = 48;
      const { canvas, ctx } = makeCanvas(FW * 4, FH);
      for (let f = 0; f < 4; f++) {
        const ox = f * FW;
        const cx = ox + 20;
        const step = f === 1 ? 2 : 0;
        outlinedRect(ctx, cx - 9 + step, 35, 7, 11, '#1E293B', '#080A10', '#475569');
        outlinedRect(ctx, cx + 2 - step, 35, 7, 11, '#1E293B', '#080A10', '#475569');
        outlinedRect(ctx, cx - 10, 13, 20, 23, '#3B4252', '#080A10', '#64748B', '#1F2430');
        px(ctx, cx - 6, 18, '#E5A93C', 12, 3);
        px(ctx, cx - 2, 21, f === 3 ? '#64748B' : '#D9383A', 4, 8);
        outlinedRect(ctx, cx - 6, 4, 12, 10, '#4C566A', '#080A10', '#E5A93C');
        px(ctx, cx, 8, f === 3 ? '#94A3B8' : '#FF5A5F', 5, 2);

        // Heavy Bronze Halberd
        if (f === 2) {
          // Horizontal cleave forward
          px(ctx, cx + 4, 21, '#8F5929', 22, 3);
          outlinedRect(ctx, cx + 20, 15, 7, 14, '#E5A93C', '#080A10', '#FFFFFF');
        } else {
          px(ctx, cx + 9, 6, '#8F5929', 3, 36);
          outlinedRect(ctx, cx + 8, 5, 8, 11, '#C88A4B', '#080A10', '#FFE082');
        }
      }
      addSheetTexture(scene, 'enemy_guardian', canvas, FW, FH);
    }
  }

  // =========================================================================
  // 6. PROJECTILES ('proj_sentinel' & Reflected 'proj_solar')
  // =========================================================================
  static generateProjectiles(scene) {
    // Enemy Energy Orb (20x20, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(40, 20);
      for (let f = 0; f < 2; f++) {
        const ox = f * 20;
        px(ctx, ox + 4, 4, '#080A10', 12, 12);
        px(ctx, ox + 3, 6, '#0077B6', 14, 8);
        px(ctx, ox + 6, 3, '#0077B6', 8, 14);
        px(ctx, ox + 5, 5, '#00F5D4', 10, 10);
        px(ctx, ox + 7 + f, 7, '#FFFFFF', 5, 5);
        px(ctx, ox + 2, 9, '#E5A93C', 2, 2);
        px(ctx, ox + 16, 9, '#E5A93C', 2, 2);
      }
      addSheetTexture(scene, 'proj_sentinel', canvas, 20, 20);
    }

    // Reflected Solar Orichalcum Sphere (24x24, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(48, 24);
      for (let f = 0; f < 2; f++) {
        const ox = f * 24;
        px(ctx, ox + 4, 4, '#8F5929', 16, 16);
        px(ctx, ox + 2, 9, '#E5A93C', 20, 6);
        px(ctx, ox + 9, 2, '#E5A93C', 6, 20);
        px(ctx, ox + 5, 5, '#FFE082', 14, 14);
        px(ctx, ox + 7, 7, '#FFFFFF', 10, 10);
        if (f === 1) {
          px(ctx, ox + 1, 11, '#FFFFFF', 22, 2);
          px(ctx, ox + 11, 1, '#FFFFFF', 2, 22);
        }
      }
      addSheetTexture(scene, 'proj_solar', canvas, 24, 24);
    }
  }

  // =========================================================================
  // 7. COLLECTIBLES, RELIC ALTARS, CHECKPOINTS & PORTALS
  // =========================================================================
  static generateItemsAndProps(scene) {
    // 7.1 Golden Drachma Coin ('item_dracma', 16x16, 4 spin frames)
    {
      const { canvas, ctx } = makeCanvas(64, 16);
      const widths = [10, 6, 3, 6];
      widths.forEach((w, f) => {
        const ox = f * 16 + Math.floor((16 - w) / 2);
        outlinedRect(ctx, ox, 2, w, 12, '#E5A93C', '#080A10', '#FFF3B0', '#8F5929');
        if (w >= 6) {
          px(ctx, ox + Math.floor(w / 2) - 1, 5, '#FFF8D6', 2, 6);
        }
      });
      addSheetTexture(scene, 'item_dracma', canvas, 16, 16);
    }

    // 7.2 Tayos Golden Orichalcum Plate ('item_plancha', 24x24, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(48, 24);
      for (let f = 0; f < 2; f++) {
        const ox = f * 24;
        outlinedRect(ctx, ox + 3, 2, 18, 20, '#E5A93C', '#080A10', '#FFF8D6', '#8F5929');
        // Engraved unknown Tayos script lines
        for (let y = 6; y <= 16; y += 3) {
          px(ctx, ox + 6, y, '#5C3A10', 12, 1);
        }
        px(ctx, ox + 10, 9, f === 0 ? '#00F5D4' : '#FFFFFF', 4, 5);
      }
      addSheetTexture(scene, 'item_plancha', canvas, 24, 24);
    }

    // 7.3 Amphora of Ambrosia ('item_ambrosia', 24x24, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(48, 24);
      for (let f = 0; f < 2; f++) {
        const ox = f * 24;
        // Neck & handles
        outlinedRect(ctx, ox + 9, 3, 6, 5, '#C88A4B', '#080A10', '#FFE082');
        px(ctx, ox + 5, 7, '#E5A93C', 3, 6);
        px(ctx, ox + 16, 7, '#E5A93C', 3, 6);
        // Greek Crimson/Gold Vessel Body
        outlinedRect(ctx, ox + 6, 7, 12, 13, '#9E2A2B', '#080A10', '#E53E3E', '#5E1316');
        px(ctx, ox + 7, 12, '#FFE082', 10, 2); // Gold band
        px(ctx, ox + 9, 20, '#8F5929', 6, 3);
        if (f === 1) {
          px(ctx, ox + 11, 1, '#FFFFFF', 2, 2);
          px(ctx, ox + 4, 4, '#FFE082', 2, 2);
        }
      }
      addSheetTexture(scene, 'item_ambrosia', canvas, 24, 24);
    }

    // 7.4 Daedalus Wings Relic ('item_wings', 24x24, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(48, 24);
      for (let f = 0; f < 2; f++) {
        const ox = f * 24;
        const lift = f === 1 ? -1 : 0;
        // Left & Right Mechanical Bronze/Gold Wings
        for (let i = 0; i < 8; i++) {
          px(ctx, ox + 3 + i, 6 + i + lift, '#8F5929', 2, 8 - Math.floor(i / 2));
          px(ctx, ox + 3 + i, 5 + i + lift, '#FFE082', 2, 2);
          px(ctx, ox + 19 - i, 6 + i + lift, '#8F5929', 2, 8 - Math.floor(i / 2));
          px(ctx, ox + 19 - i, 5 + i + lift, '#FFE082', 2, 2);
        }
        outlinedRect(ctx, ox + 9, 9, 6, 8, '#E5A93C', '#080A10', '#FFFFFF');
      }
      addSheetTexture(scene, 'item_wings', canvas, 24, 24);
    }

    // 7.5 Altar of the Golden Fleece ('prop_fleece_altar', 48x56, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(96, 56);
      for (let f = 0; f < 2; f++) {
        const ox = f * 48;
        // Stepped Greek Stone & Orichalcum Pedestal
        outlinedRect(ctx, ox + 6, 46, 36, 10, '#2D3748', '#080A10', '#64748B');
        outlinedRect(ctx, ox + 12, 30, 24, 17, '#334155', '#080A10', '#E5A93C');
        px(ctx, ox + 22, 34, '#00F5D4', 4, 10);

        if (f === 0) {
          // Floating Radiant Golden Fleece Ram Shield above pedestal
          outlinedRect(ctx, ox + 14, 8, 20, 18, '#E5A93C', '#080A10', '#FFFFFF', '#8F5929');
          px(ctx, ox + 16, 11, '#FFF3B0', 5, 6); // Left horn curl
          px(ctx, ox + 27, 11, '#FFF3B0', 5, 6); // Right horn curl
          px(ctx, ox + 21, 13, '#FFFFFF', 6, 8);
          px(ctx, ox + 19, 15, '#00F5D4', 2, 2);
          px(ctx, ox + 27, 15, '#00F5D4', 2, 2);
          // Aura rays
          px(ctx, ox + 23, 2, '#FFE082', 2, 4);
          px(ctx, ox + 9, 16, '#FFE082', 4, 2);
          px(ctx, ox + 35, 16, '#FFE082', 4, 2);
        } else {
          // Claimed state: glowing cyan/gold rune flame
          px(ctx, ox + 21, 18, '#00F5D4', 6, 10);
          px(ctx, ox + 23, 15, '#FFF3B0', 2, 12);
        }
      }
      addSheetTexture(scene, 'prop_fleece_altar', canvas, 48, 56);
    }

    // 7.6 Estela del Logos Checkpoint ('prop_checkpoint', 36x64, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(72, 64);
      for (let active = 0; active < 2; active++) {
        const ox = active * 36;
        outlinedRect(ctx, ox + 4, 54, 28, 10, '#252E3D', '#080A10', '#475569');
        outlinedRect(ctx, ox + 8, 10, 20, 45, '#2E384A', '#080A10', active ? '#E5A93C' : '#475569', '#1A202C');
        // Pointed obelisk apex
        outlinedRect(ctx, ox + 11, 4, 14, 7, active ? '#E5A93C' : '#3B475C', '#080A10', '#FFF3B0');
        const runeCol = active ? '#00F5D4' : '#4A5568';
        const goldCol = active ? '#FFE082' : '#64748B';
        px(ctx, ox + 17, 15, runeCol, 2, 32);
        for (let y = 18; y <= 42; y += 8) {
          px(ctx, ox + 13, y, goldCol, 10, 2);
        }
        if (active) {
          px(ctx, ox + 15, 24, '#FFFFFF', 6, 6);
        }
      }
      addSheetTexture(scene, 'prop_checkpoint', canvas, 36, 64);
    }

    // 7.7 Megalithic Orichalcum Goal Portal ('prop_portal', 64x80, 3 frames)
    {
      const { canvas, ctx } = makeCanvas(192, 80);
      for (let f = 0; f < 3; f++) {
        const ox = f * 64;
        // Base steps
        outlinedRect(ctx, ox + 4, 70, 56, 10, '#2B3344', '#080A10', '#E5A93C');
        // Left & Right Pillars
        outlinedRect(ctx, ox + 8, 14, 11, 56, '#3B4254', '#080A10', '#E5A93C', '#1D222E');
        outlinedRect(ctx, ox + 45, 14, 11, 56, '#3B4254', '#080A10', '#E5A93C', '#1D222E');
        // Top Lintel Cornice
        outlinedRect(ctx, ox + 4, 4, 56, 12, '#8F5929', '#080A10', '#FFE082', '#4F2E15');
        px(ctx, ox + 28, 7, '#00F5D4', 8, 6);

        // Swirling Dimensional Orichalcum Vortex Inside Gate
        for (let y = 16; y < 70; y++) {
          for (let x = 19; x < 45; x++) {
            const dx = x - 32;
            const dy = (y - 43) * 0.65;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const ring = Math.floor(dist + f * 2) % 6;
            if (dist < 14) {
              ctx.fillStyle = ring < 2 ? '#00F5D4' : ring < 4 ? '#E5A93C' : '#0E2439';
              if (dist < 4) ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(ox + x, y, 1, 1);
            }
          }
        }
      }
      addSheetTexture(scene, 'prop_portal', canvas, 64, 80);
    }

    // 7.8 Breakable Ceramic Urn ('prop_urn', 24x28, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(48, 28);
      // Frame 0: Intact
      outlinedRect(ctx, 7, 3, 10, 5, '#8F5929', '#080A10', '#E5A93C');
      outlinedRect(ctx, 4, 8, 16, 17, '#A85832', '#080A10', '#D97F52', '#6B341B');
      px(ctx, 5, 14, '#111827', 14, 3);
      px(ctx, 6, 15, '#E5A93C', 12, 1);
      // Frame 1: Broken shards
      outlinedRect(ctx, 24 + 3, 21, 7, 6, '#A85832', '#080A10');
      outlinedRect(ctx, 24 + 13, 22, 8, 5, '#8F5929', '#080A10');
      addSheetTexture(scene, 'prop_urn', canvas, 24, 28);
    }
  }

  // =========================================================================
  // 8. HUD PORTRAITS & RELIC BOX ICONS
  // =========================================================================
  static generateHUDAssets(scene) {
    // Fallback Drakon HUD Portrait (only used if external portrait assets failed to load)
    if (!scene.textures.exists('hud_portrait_drakon')) {
      const { canvas, ctx } = makeCanvas(38, 38);
      outlinedRect(ctx, 0, 0, 38, 38, '#19222E', '#E5A93C', '#243047');
      outlinedRect(ctx, 4, 28, 30, 9, '#DF9B28', '#080A10', '#FFD25A', '#9E6218');
      px(ctx, 8, 27, '#175E6B', 22, 3);
      px(ctx, 11, 28, '#FFF6C2', 4, 3);
      for (let x = 8; x <= 28; x++) {
        const arch = Math.round((1 - ((x - 18) / 11) ** 2) * 5);
        px(ctx, x, 8 - arch, '#630E14', 1, arch + 4);
        px(ctx, x, 8 - arch, '#C92228', 1, 3);
      }
      outlinedRect(ctx, 11, 9, 16, 18, '#DF9B28', '#080A10', '#FFF6C2', '#9E6218');
      px(ctx, 14, 15, '#080A10', 10, 3);
      px(ctx, 18, 15, '#FFD25A', 2, 5);
      addSingleTexture(scene, 'hud_portrait_drakon', canvas);
    }

    if (!scene.textures.exists('hud_icon_drakon')) {
      scene.textures.addCanvas(
        'hud_icon_drakon',
        scene.textures.get('hud_portrait_drakon').getSourceImage()
      );
    }

    if (!scene.textures.exists('hud_portrait_drakon_fierce')) {
      scene.textures.addCanvas(
        'hud_portrait_drakon_fierce',
        scene.textures.get('hud_portrait_drakon').getSourceImage()
      );
    }

    if (!scene.textures.exists('hud_icon_drakon_fierce')) {
      scene.textures.addCanvas(
        'hud_icon_drakon_fierce',
        scene.textures.get('hud_portrait_drakon_fierce').getSourceImage()
      );
    }

    // Fallback Arkhon Hyperion Portrait (only used if external portrait asset failed to load)
    if (!scene.textures.exists('hud_portrait_hyperion')) {
      const { canvas, ctx } = makeCanvas(38, 38);
      outlinedRect(ctx, 0, 0, 38, 38, '#19222E', '#E5A93C', '#291F38');
      px(ctx, 7, 5, '#2A1F4A', 24, 30);
      outlinedRect(ctx, 12, 9, 14, 19, '#9C8A78', '#080A10', '#FFF3B0', '#4A3E35');
      px(ctx, 14, 15, '#FFD447', 4, 2);
      px(ctx, 20, 15, '#FFD447', 4, 2);
      addSingleTexture(scene, 'hud_portrait_hyperion', canvas);
    }

    // Relic Icon: Golden Fleece (24x24)
    {
      const { canvas, ctx } = makeCanvas(24, 24);
      outlinedRect(ctx, 3, 3, 18, 18, '#E5A93C', '#080A10', '#FFFFFF', '#8F5929');
      px(ctx, 5, 6, '#FFF3B0', 4, 5);
      px(ctx, 15, 6, '#FFF3B0', 4, 5);
      px(ctx, 9, 8, '#FFFFFF', 6, 8);
      px(ctx, 7, 10, '#00F5D4', 2, 2);
      px(ctx, 15, 10, '#00F5D4', 2, 2);
      addSingleTexture(scene, 'icon_fleece', canvas);
    }

    // Relic Icon: Daedalus Wings (24x24)
    {
      const { canvas, ctx } = makeCanvas(24, 24);
      for (let i = 0; i < 7; i++) {
        px(ctx, 2 + i, 5 + i, '#E5A93C', 3, 8 - Math.floor(i / 2));
        px(ctx, 19 - i, 5 + i, '#E5A93C', 3, 8 - Math.floor(i / 2));
      }
      outlinedRect(ctx, 9, 8, 6, 9, '#FFF3B0', '#080A10');
      addSingleTexture(scene, 'icon_wings', canvas);
    }
  }

  // =========================================================================
  // 9. REGISTER ANIMATIONS
  // =========================================================================
  static registerAnimations(scene) {
    const safeCreate = (config) => {
      if (!scene.anims.exists(config.key)) {
        scene.anims.create(config);
      }
    };

    // Drakon (40 organic articulated frames — Parry Counter locked to exact 1,128ms audio duration!)
    safeCreate({ key: 'drakon_idle', frames: scene.anims.generateFrameNumbers('drakon', { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    safeCreate({ key: 'drakon_run', frames: scene.anims.generateFrameNumbers('drakon', { start: 4, end: 11 }), frameRate: 14, repeat: -1 });
    safeCreate({ key: 'drakon_jump', frames: scene.anims.generateFrameNumbers('drakon', { start: 12, end: 13 }), frameRate: 8, repeat: -1 });
    safeCreate({ key: 'drakon_fall', frames: scene.anims.generateFrameNumbers('drakon', { start: 14, end: 15 }), frameRate: 8, repeat: -1 });
    safeCreate({ key: 'drakon_wall_run', frames: scene.anims.generateFrameNumbers('drakon', { start: 16, end: 19 }), frameRate: 15, repeat: -1 });
    safeCreate({ key: 'drakon_wall_slide', frames: scene.anims.generateFrameNumbers('drakon', { start: 20, end: 21 }), frameRate: 8, repeat: -1 });
    safeCreate({ key: 'drakon_spear_attack', frames: scene.anims.generateFrameNumbers('drakon', { start: 22, end: 25 }), frameRate: 22, repeat: 0 });
    safeCreate({ key: 'drakon_parry_stance', frames: scene.anims.generateFrameNumbers('drakon', { start: 26, end: 29 }), duration: 260, repeat: 0 });
    safeCreate({ key: 'drakon_parry_counter', frames: scene.anims.generateFrameNumbers('drakon', { start: 30, end: 37 }), duration: 1128, repeat: 0 });
    safeCreate({ key: 'drakon_hurt', frames: scene.anims.generateFrameNumbers('drakon', { start: 38, end: 39 }), frameRate: 10, repeat: -1 });

    // Deployable Wings of Icarus (only shown while gliding in mid-air!)
    safeCreate({ key: 'icaro_deploy', frames: scene.anims.generateFrameNumbers('wings_icaro', { start: 0, end: 1 }), frameRate: 16, repeat: 0 });
    safeCreate({ key: 'icaro_glide', frames: scene.anims.generateFrameNumbers('wings_icaro', { start: 1, end: 3 }), frameRate: 10, repeat: -1 });

    // Enemies
    safeCreate({ key: 'bat_fly', frames: scene.anims.generateFrameNumbers('enemy_bat', { start: 0, end: 2 }), frameRate: 9, repeat: -1 });
    safeCreate({ key: 'bat_dive', frames: [{ key: 'enemy_bat', frame: 3 }], frameRate: 1 });

    safeCreate({ key: 'spider_walk', frames: scene.anims.generateFrameNumbers('enemy_spider', { start: 0, end: 2 }), frameRate: 9, repeat: -1 });
    safeCreate({ key: 'spider_lunge', frames: [{ key: 'enemy_spider', frame: 3 }], frameRate: 1 });

    safeCreate({ key: 'sentinel_idle', frames: scene.anims.generateFrameNumbers('enemy_sentinel', { start: 0, end: 1 }), frameRate: 3, repeat: -1 });
    safeCreate({ key: 'sentinel_charge', frames: [{ key: 'enemy_sentinel', frame: 2 }], frameRate: 1 });
    safeCreate({ key: 'sentinel_fire', frames: [{ key: 'enemy_sentinel', frame: 3 }], frameRate: 1 });
    safeCreate({ key: 'sentinel_stun', frames: [{ key: 'enemy_sentinel', frame: 4 }], frameRate: 1 });

    safeCreate({ key: 'guardian_walk', frames: scene.anims.generateFrameNumbers('enemy_guardian', { start: 0, end: 1 }), frameRate: 5, repeat: -1 });
    safeCreate({ key: 'guardian_attack', frames: [{ key: 'enemy_guardian', frame: 2 }], frameRate: 1 });
    safeCreate({ key: 'guardian_stun', frames: [{ key: 'enemy_guardian', frame: 3 }], frameRate: 1 });

    // Projectiles & Collectibles
    safeCreate({ key: 'proj_sentinel_anim', frames: scene.anims.generateFrameNumbers('proj_sentinel', { start: 0, end: 1 }), frameRate: 10, repeat: -1 });
    safeCreate({ key: 'proj_solar_anim', frames: scene.anims.generateFrameNumbers('proj_solar', { start: 0, end: 1 }), frameRate: 14, repeat: -1 });
    safeCreate({ key: 'dracma_spin', frames: scene.anims.generateFrameNumbers('item_dracma', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    safeCreate({ key: 'plancha_glow', frames: scene.anims.generateFrameNumbers('item_plancha', { start: 0, end: 1 }), frameRate: 4, repeat: -1 });
    safeCreate({ key: 'ambrosia_glow', frames: scene.anims.generateFrameNumbers('item_ambrosia', { start: 0, end: 1 }), frameRate: 4, repeat: -1 });
    safeCreate({ key: 'wings_glow', frames: scene.anims.generateFrameNumbers('item_wings', { start: 0, end: 1 }), frameRate: 5, repeat: -1 });
    safeCreate({ key: 'portal_swirl', frames: scene.anims.generateFrameNumbers('prop_portal', { start: 0, end: 2 }), frameRate: 8, repeat: -1 });
  }
}

export default PixelArtFactory;
