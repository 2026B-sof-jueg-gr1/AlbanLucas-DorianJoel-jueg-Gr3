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
  if (scene.textures.exists(key)) return; // Preserve preloaded 32-bit HD PNG assets!
  scene.textures.addCanvas(key, canvas);
}

function addSheetTexture(scene, key, canvas, frameWidth, frameHeight) {
  if (scene.textures.exists(key)) return; // Preserve preloaded 32-bit HD spritesheets!
  scene.textures.addSpriteSheet(key, canvas, { frameWidth, frameHeight });
}

export class PixelArtFactory {
  static generateAll(scene) {
    this.generateVFX(scene);
    // Skip legacy 16-bit parallax generator when 32-bit PNG layers are loaded
    if (!scene.textures.exists('bg_cave_far')) {
      this.generateParallaxBackgrounds(scene);
    }
    // Always run generateTiles so helper props (tile_bridge, tile_barrier, tile_brazier,
    // tile_crystal_deco, deco_ledge_clamp) exist; preloaded 64x64 32-bit tiles are preserved!
    this.generateTiles(scene);
    if (!scene.textures.exists('drakon_base')) {
      this.generateDrakonSheet(scene);
    } else {
      // Ensure deployable Icarus Wings exist alongside 32-bit Drakon sheets
      this.generateIcarusWingsSheet(scene);
    }
    if (!scene.textures.exists('boss_jaguar') || !scene.textures.exists('enemy_bat')) {
      this.generateEnemies(scene);
    }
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
  // 2. MULTI-LAYER 16-BIT PARALLAX ENVIRONMENTS (512 x 360 seamless X)
  //    Inspired by classic SNES 16-bit multi-plane depth (Mega Man X2 craft):
  //    - Strict dark-to-bright atmospheric value hierarchy so foreground pops
  //    - Colossal shadowed background vaults, stepped diagonal Atlantean conduits,
  //      catenary hanging bronze chains/cables, glowing energy nodes, and biome depth
  // =========================================================================
  static generateParallaxBackgrounds(scene) {
    const drawCatenary = (ctx, x0, y0, x1, y1, sag, colDark, colMid, colHi) => {
      const steps = Math.max(12, Math.abs(x1 - x0));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = Math.round(x0 + (x1 - x0) * t);
        const y = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag);
        px(ctx, x, y + 2, colDark, 2, 2);
        px(ctx, x, y, colMid, 2, 2);
        if (s % 2 === 0) px(ctx, x, y, colHi, 1, 1);
      }
    };

    // -----------------------------------------------------------------------
    // LAYER 0: DEEP ABYSSAL SUBTERRANEAN VAULT & DORMANT COLOSSUS BAY (512x360)
    // -----------------------------------------------------------------------
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);

      // Deep multi-stop atmospheric slate-abyss gradient (strictly low luminance)
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#050810');
      grad.addColorStop(0.32, '#0A1220');
      grad.addColorStop(0.68, '#0F1B2C');
      grad.addColorStop(1, '#142436');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle dithered horizon atmospheric bands
      ditherRect(ctx, 0, 148, W, 12, '#0B1525', '#0F1C2E');
      ditherRect(ctx, 0, 232, W, 16, '#0E1B2C', '#14263A');
      ditherRect(ctx, 0, 304, W, 18, '#112233', '#162C40');

      // Colossal Shadowed Recessed Chamber Bay (left-center, echoing SNES giant background bay!)
      {
        const bx = 28;
        const by = 36;
        const bw = 152;
        const bh = 186;
        px(ctx, bx, by, '#070B14', bw, bh);
        // Subtle hazard-carved stone border strips along chamber edges
        for (let hy = by; hy < by + bh; hy += 12) {
          px(ctx, bx - 6, hy, '#141E30', 6, 6);
          px(ctx, bx + bw, hy, '#141E30', 6, 6);
          px(ctx, bx - 5, hy + 1, '#1C2A40', 4, 2);
          px(ctx, bx + bw + 1, hy + 1, '#1C2A40', 4, 2);
        }
        // Dormant Ancient Bronze-Crimson Colossus / Atlantean Sentinel Silhouette in deep shadow
        px(ctx, bx + 42, by + 26, '#1E1420', 64, 58); // Giant domed helmet silhouette
        px(ctx, bx + 52, by + 18, '#2C1824', 44, 14); // Crest ridge
        px(ctx, bx + 26, by + 76, '#191C2B', 96, 98); // Massive armored shoulders
        px(ctx, bx + 46, by + 64, '#111623', 56, 22); // Visor recess
        // Subtle dim crimson/amber dormant core vents inside silhouette
        px(ctx, bx + 56, by + 70, '#5E1C28', 12, 4);
        px(ctx, bx + 80, by + 70, '#5E1C28', 12, 4);
        px(ctx, bx + 64, by + 106, '#3F281A', 20, 34);
        for (let vy = 112; vy <= 132; vy += 6) {
          px(ctx, bx + 68, by + vy, '#6E3224', 12, 2);
        }
        // Dark vertical bay shutter bars across chamber
        for (let sx = bx + 12; sx < bx + bw; sx += 24) {
          px(ctx, sx, by, '#0B101C', 3, bh);
        }
      }

      // Distant Subterranean Cathedral Arches & Glowing Cyan/Amber Fissure Shafts (right half)
      for (const ax of [228, 356]) {
        px(ctx, ax, 24, '#09101C', 96, 250);
        // Recessed arched alcove
        for (let y = 44; y < 230; y++) {
          const dy = Math.max(0, 76 - y);
          const halfW = Math.max(8, Math.round(36 - (dy * dy) / 36));
          px(ctx, ax + 48 - halfW, y, '#0C1828', halfW * 2, 1);
        }
        // Faint vertical subterranean waterfall / bioluminescent energy stream
        px(ctx, ax + 45, 56, '#0E2E42', 6, 190);
        ditherRect(ctx, ax + 46, 60, 4, 180, '#103E56', '#0D293B');
        px(ctx, ax + 47, 74, '#1A6B82', 2, 42);
        px(ctx, ax + 47, 152, '#1A6B82', 2, 36);
        // Tiny warm gold archival beacon lights
        px(ctx, ax + 22, 128, '#6B4E1B', 4, 2);
        px(ctx, ax + 70, 128, '#6B4E1B', 4, 2);
      }

      // Distant glowing subterranean mist & crystal star specks
      const glints = [
        [210, 62], [298, 92], [336, 48], [472, 86], [492, 146], [198, 178],
        [324, 206], [446, 198], [16, 120], [192, 254], [380, 266],
      ];
      for (const [gx, gy] of glints) {
        px(ctx, gx, gy, '#0D4A5E', 3, 3);
        px(ctx, gx + 1, gy + 1, '#38BDF8', 1, 1);
      }

      addSingleTexture(scene, 'bg_cave_far', canvas);
    }

    // -----------------------------------------------------------------------
    // LAYER 1: STEPPED DIAGONAL ATLANTEAN CONDUITS & FAR VIADUCTS (512x360)
    //          Directly echoes Mega Man X2's layered stepped background pipes!
    // -----------------------------------------------------------------------
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);

      // Helper: draws a multi-ribbed 16-bit beveled stone/bronze conduit pipe segment
      const drawConduitBand = (x, y, w, h, hasCyanGlow = false) => {
        px(ctx, x, y, '#0A0F1A', w, h);
        px(ctx, x, y + 1, '#25354B', w, 2); // Top bevel highlight
        px(ctx, x, y + 3, '#182436', w, Math.max(1, h - 6)); // Core slate metal
        px(ctx, x, y + h - 3, '#101826', w, 2); // Lower bevel shadow
        if (hasCyanGlow) {
          px(ctx, x, y + Math.floor(h * 0.5), '#0E4E5E', w, 2);
          ditherRect(ctx, x, y + Math.floor(h * 0.5), w, 1, '#198C9E', '#0E4E5E');
        }
      };

      // Upper continuous stepped aqueduct conduit (spans seamlessly 0..512)
      drawConduitBand(0, 54, 180, 18, false);
      drawConduitBand(0, 74, 172, 10, true);
      // 45-degree stepped diagonal descent (x: 172..228)
      for (let s = 0; s < 56; s += 2) {
        drawConduitBand(176 + s, 54 + s, 10, 18, false);
        drawConduitBand(168 + s, 74 + s, 10, 10, true);
      }
      // Mid-level horizontal conduit span (x: 230..416)
      drawConduitBand(230, 110, 188, 18, false);
      drawConduitBand(222, 130, 196, 10, true);
      // 45-degree stepped diagonal ascent back to y=54 (x: 416..472) for seamless loop!
      for (let s = 0; s < 56; s += 2) {
        drawConduitBand(414 + s, 110 - s, 10, 18, false);
        drawConduitBand(414 + s, 130 - s, 10, 10, true);
      }
      drawConduitBand(468, 54, 44, 18, false);
      drawConduitBand(468, 74, 44, 10, true);

      // Lower recessed Atlantean terrace viaduct (y = 212..258)
      drawConduitBand(0, 214, 148, 22, true);
      for (let s = 0; s < 36; s += 2) {
        drawConduitBand(146 + s, 214 - s, 8, 22, true);
      }
      drawConduitBand(180, 178, 200, 22, true);
      for (let s = 0; s < 36; s += 2) {
        drawConduitBand(378 + s, 178 + s, 8, 22, true);
      }
      drawConduitBand(412, 214, 100, 22, true);

      // Vertical recessed support columns with carved bronze frieze ribs
      for (const cx0 of [42, 252, 448]) {
        px(ctx, cx0, 0, '#0C121E', 28, H);
        px(ctx, cx0 + 2, 0, '#162234', 24, H);
        px(ctx, cx0 + 4, 0, '#22334A', 5, H);
        px(ctx, cx0 + 20, 0, '#101826', 6, H);
        for (let ry = 18; ry < H; ry += 32) {
          px(ctx, cx0 + 2, ry, '#090D16', 24, 2);
          px(ctx, cx0 + 2, ry + 2, '#2B3E58', 24, 1);
          px(ctx, cx0 + 12, ry + 10, '#6B4E1B', 4, 10);
          px(ctx, cx0 + 13, ry + 12, '#A67726', 2, 6);
        }
      }

      // Faint glowing cyan vent alcoves on the wall panels
      for (const [vx, vy] of [[104, 142], [312, 228], [486, 152]]) {
        px(ctx, vx - 1, vy - 1, '#080C14', 24, 10);
        px(ctx, vx, vy, '#112536', 22, 8);
        px(ctx, vx + 3, vy + 3, '#00B4D8', 16, 2);
        px(ctx, vx + 6, vy + 3, '#72F7E8', 10, 1);
      }

      addSingleTexture(scene, 'bg_conduits_far', canvas);
    }

    // -----------------------------------------------------------------------
    // LAYER 2A (LEVEL 1-1): TAYOS MEGALITHIC PILLARS, CHAINS & VINES (512x360)
    // -----------------------------------------------------------------------
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);

      // Upper ceiling megalithic frieze beam with bronze junction nodes & catenary cables
      px(ctx, 0, 0, '#0B101A', W, 24);
      px(ctx, 0, 2, '#1A2738', W, 16);
      px(ctx, 0, 18, '#2C3F56', W, 2);
      px(ctx, 0, 20, '#6E4B18', W, 3);
      px(ctx, 0, 23, '#070A10', W, 2);

      // Greek meander bronze inlays along upper lintel
      for (let x = 8; x < W; x += 24) {
        px(ctx, x, 6, '#7C541B', 14, 2);
        px(ctx, x, 6, '#7C541B', 2, 8);
        px(ctx, x + 5, 10, '#B88128', 4, 4);
      }

      // Catenary hanging bronze chains & ancient conduit cables (Mega Man X2 ceiling motif!)
      drawCatenary(ctx, 18, 22, 138, 22, 26, '#090D14', '#26384C', '#45617D');
      drawCatenary(ctx, 152, 22, 294, 22, 34, '#090D14', '#382B1C', '#8C6226');
      drawCatenary(ctx, 316, 22, 488, 22, 28, '#090D14', '#26384C', '#45617D');

      // Sculpted Megalithic Columns with Bronze Rivets, Recessed Orichalcum Circuits & Moss
      const pillars = [74, 298];
      for (const px0 of pillars) {
        // Outer outline & beveled shaft
        px(ctx, px0, 22, '#080B12', 52, H - 22);
        px(ctx, px0 + 2, 22, '#1A2536', 48, H - 22);
        px(ctx, px0 + 4, 22, '#27384F', 9, H - 22); // Left highlight plane
        px(ctx, px0 + 38, 22, '#121A26', 12, H - 22); // Right shadow plane

        // Stepped capital & frieze bands
        for (let y = 52; y < H; y += 54) {
          px(ctx, px0 - 2, y, '#080B12', 56, 10);
          px(ctx, px0, y + 1, '#2B3D54', 52, 3);
          px(ctx, px0, y + 4, '#172230', 52, 5);
          // Bronze rivets
          px(ctx, px0 + 4, y + 3, '#B88128', 3, 3);
          px(ctx, px0 + 45, y + 3, '#B88128', 3, 3);
        }

        // Recessed Orichalcum circuit channel down center of pillar
        px(ctx, px0 + 21, 28, '#0B1018', 10, H - 40);
        px(ctx, px0 + 25, 32, '#8F5D1C', 2, H - 52);
        for (let y = 78; y < H - 40; y += 54) {
          px(ctx, px0 + 17, y, '#A66F20', 18, 2);
          px(ctx, px0 + 23, y - 3, '#0E3B4A', 6, 8);
          px(ctx, px0 + 24, y - 2, '#00B4D8', 4, 6);
          px(ctx, px0 + 25, y - 1, '#72F7E8', 2, 2);
        }

        // Hanging Andean moss drapes on column edge
        px(ctx, px0 + 2, 24, '#1B4332', 12, 8);
        px(ctx, px0 + 3, 24, '#2D6A4F', 8, 4);
        px(ctx, px0 + 4, 32, '#1B4332', 3, 14);
        px(ctx, px0 + 10, 32, '#2D6A4F', 2, 9);
      }

      // Ornate Junction Medallion Hub on ceiling (reminiscent of X2 ceiling junction hubs!)
      for (const hx of [146, 404]) {
        outlinedRect(ctx, hx - 16, 4, 32, 20, '#223346', '#080B12', '#3F5C78', '#121B28');
        outlinedRect(ctx, hx - 7, 8, 14, 12, '#6E4B18', '#080B12', '#C98A2C');
        px(ctx, hx - 4, 11, '#00B4D8', 8, 6);
        px(ctx, hx - 2, 12, '#A8FFF0', 4, 3);
      }

      addSingleTexture(scene, 'bg_megalith_mid', canvas);
    }

    // -----------------------------------------------------------------------
    // LAYER 2B (LEVEL 1-2): EL ARCHIVO METÁLICO — GOLDEN LIBRARY VAULTS (512x360)
    // -----------------------------------------------------------------------
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);

      // Upper bronze-gold library cornice with illuminated Orichalcum rail
      px(ctx, 0, 0, '#090B12', W, 26);
      px(ctx, 0, 2, '#231F2C', W, 18);
      px(ctx, 0, 20, '#8F5929', W, 4);
      px(ctx, 0, 20, '#D4942A', W, 1);

      // Sweeping golden-bronze conduit cables under the archive ceiling
      drawCatenary(ctx, 24, 24, 196, 24, 26, '#090B12', '#5C3A16', '#B88128');
      drawCatenary(ctx, 224, 24, 464, 24, 30, '#090B12', '#362B4A', '#6D5494');

      // Monumental Metallic Library Bays stacked with Glowing Orichalcum Tablets!
      for (const bx of [36, 212, 380]) {
        // Bronze bay frame
        px(ctx, bx, 26, '#080A10', 96, H - 26);
        px(ctx, bx + 2, 26, '#1D1D2B', 92, H - 26);
        // Side gilded bronze pilasters
        px(ctx, bx + 2, 26, '#5E3B18', 10, H - 26);
        px(ctx, bx + 4, 26, '#9E6624', 3, H - 26);
        px(ctx, bx + 84, 26, '#5E3B18', 10, H - 26);
        px(ctx, bx + 86, 26, '#9E6624', 3, H - 26);

        // Recessed Library Shelves with Engraved Gold Planchas (Tablets)
        for (let sy = 54; sy < H - 24; sy += 44) {
          px(ctx, bx + 12, sy, '#0C0F18', 72, 32);
          // Shelf beam
          px(ctx, bx + 12, sy + 32, '#4A2E14', 72, 6);
          px(ctx, bx + 12, sy + 32, '#9E6624', 72, 2);

          // Row of vertical golden-bronze plates on each shelf
          for (let tx = bx + 16; tx < bx + 80; tx += 9) {
            const tall = 20 + ((tx * 7 + sy) % 8);
            const ty = sy + 32 - tall;
            px(ctx, tx, ty, '#3A2816', 7, tall);
            px(ctx, tx + 1, ty + 1, '#7A511D', 5, tall - 2);
            px(ctx, tx + 2, ty + 2, '#B88128', 2, tall - 5);
            if ((tx + sy) % 3 === 0) {
              px(ctx, tx + 3, ty + 6, '#00B4D8', 1, 5); // Subtle cyan rune glint
            }
          }
        }
      }

      addSingleTexture(scene, 'bg_archive_mid', canvas);
    }

    // -----------------------------------------------------------------------
    // LAYER 3: NEAR FRAMING TRUSSES, LIANAS & CRYSTAL GROTTOS (512x360)
    // -----------------------------------------------------------------------
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);

      // Vertical Megalithic Bronze Lattice Truss Towers (echoing X2's far-left vertical girder!)
      for (const tx of [18, 286]) {
        px(ctx, tx, 0, '#090D15', 26, H);
        px(ctx, tx + 2, 0, '#1B2536', 5, H);
        px(ctx, tx + 3, 0, '#2C3D56', 2, H);
        px(ctx, tx + 19, 0, '#1B2536', 5, H);
        px(ctx, tx + 20, 0, '#2C3D56', 2, H);
        // Diagonal cross-bracing inside truss
        for (let y = 0; y < H; y += 24) {
          px(ctx, tx + 6, y, '#223045', 14, 3);
          px(ctx, tx + 6, y, '#384D6B', 14, 1);
          for (let d = 0; d < 14; d++) {
            px(ctx, tx + 6 + d, y + 3 + Math.floor(d * 1.4), '#172233', 2, 2);
            px(ctx, tx + 19 - d, y + 3 + Math.floor(d * 1.4), '#172233', 2, 2);
          }
        }
      }

      // Hanging cave stalactites & lush jungle lianas along top
      for (let x = 0; x < W; x += 12) {
        const len = 10 + ((x * 23) % 28);
        px(ctx, x, 0, '#0C121D', 12, len);
        px(ctx, x + 2, 0, '#172334', 4, Math.max(2, len - 4));
        if (x % 48 === 0) {
          const vineLen = 42 + ((x * 13) % 58);
          px(ctx, x + 5, len - 2, '#133326', 2, vineLen);
          for (let vy = len + 2; vy < len + vineLen; vy += 9) {
            px(ctx, x + 2, vy, '#1F563E', 3, 3);
            px(ctx, x + 7, vy + 4, '#2D7A58', 3, 3);
          }
        }
      }

      // Lower silhouette rock buttresses with glowing bioluminescent crystal clusters
      for (const mx of [92, 364]) {
        px(ctx, mx, H - 56, '#0D1420', 84, 56);
        px(ctx, mx + 10, H - 70, '#131E2E', 64, 70);
        px(ctx, mx + 12, H - 70, '#22354D', 58, 2);
        // Multi-faceted cyan crystal cluster
        px(ctx, mx + 32, H - 88, '#0077B6', 5, 20);
        px(ctx, mx + 33, H - 87, '#00D9C0', 2, 17);
        px(ctx, mx + 34, H - 86, '#C8FFF8', 1, 7);
        px(ctx, mx + 40, H - 80, '#0096C7', 4, 13);
        px(ctx, mx + 41, H - 79, '#00F5D4', 2, 10);
        px(ctx, mx + 25, H - 78, '#0096C7', 4, 11);
        px(ctx, mx + 26, H - 77, '#00F5D4', 2, 8);
      }

      addSingleTexture(scene, 'bg_crystals_near', canvas);
    }

    // -----------------------------------------------------------------------
    // LAYER 4: EXTREME FOREGROUND CEILING SILHOUETTE OVERHANG (512x360)
    // -----------------------------------------------------------------------
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);
      for (const ox of [44, 240, 412]) {
        px(ctx, ox, 0, '#05080F', 42, 14);
        px(ctx, ox + 8, 14, '#05080F', 26, 8);
        px(ctx, ox + 16, 22, '#05080F', 10, 6);
      }
      addSingleTexture(scene, 'bg_fg_overhang', canvas);
    }

    // -----------------------------------------------------------------------
    // BIOME: ALEJANDRÍA EN LLAMAS (48 a.C.) — 4-LAYER BURNING PARALLAX (512x360)
    // -----------------------------------------------------------------------
    // Layer 0: Nocturnal Firelit Storm Sky & Distant Pharos of Alexandria Lighthouse
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#070610');
      grad.addColorStop(0.32, '#1A0E1B');
      grad.addColorStop(0.65, '#3A151B');
      grad.addColorStop(0.86, '#6B2418');
      grad.addColorStop(1, '#2B1012');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Dithered billowing smoke & ember haze bands
      ditherRect(ctx, 0, 126, W, 16, '#1E101D', '#2D131A');
      ditherRect(ctx, 0, 212, W, 18, '#4A1A19', '#612217');

      // Distant Pharos of Alexandria Lighthouse silhouette (x=340) with roaring fire beacon
      px(ctx, 326, 170, '#140B14', 44, 150);
      px(ctx, 332, 114, '#1B0E17', 32, 58);
      px(ctx, 338, 76, '#241219', 20, 40);
      px(ctx, 342, 60, '#180A12', 12, 18);
      // Glowing Pharos beacon fire
      px(ctx, 344, 62, '#FF7B00', 8, 12);
      px(ctx, 346, 64, '#FFE082', 4, 8);
      px(ctx, 347, 66, '#FFFFFF', 2, 4);
      // Warm horizontal horizon firelight from burning harbor
      for (const [fx, fw] of [[32, 86], [190, 96], [412, 74]]) {
        px(ctx, fx, 274, '#9E2A1C', fw, 26);
        px(ctx, fx + 12, 280, '#D9531E', fw - 24, 16);
        px(ctx, fx + 24, 286, '#F59E0B', Math.max(8, fw - 48), 8);
      }

      // Rising dark smoke plumes
      for (const sx of [64, 218, 438]) {
        for (let y = 30; y < 270; y += 8) {
          const sway = Math.round(Math.sin(y * 0.05 + sx) * 8);
          const w = 22 + Math.floor((270 - y) * 0.12);
          px(ctx, sx + sway - Math.floor(w / 2), y, '#140A12', w, 10);
        }
      }
      addSingleTexture(scene, 'bg_alex_sky', canvas);
    }

    // Layer 1: Distant Burning Alexandria Colonnades, Domes & Aqueduct Arches
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);
      // Stepped classical dome & temple rooflines silhouetted against orange fireglow
      px(ctx, 0, 216, '#1B111A', W, 144);
      // Great Library distant dome (x=80..210)
      for (let r = 0; r < 46; r++) {
        const hw = Math.round(Math.sqrt(Math.max(0, 46 * 46 - (46 - r) * (46 - r))) * 1.15);
        px(ctx, 144 - hw, 170 + r, '#24141D', hw * 2, 1);
      }
      px(ctx, 72, 212, '#331A20', 144, 8);
      px(ctx, 72, 212, '#A84323', 144, 2); // Fire rim on cornice

      // Distant classical aqueduct arches lit orange from inside
      for (let ax = 12; ax < W; ax += 48) {
        px(ctx, ax, 224, '#140C14', 34, 80);
        px(ctx, ax + 6, 236, '#7C2418', 22, 48);
        px(ctx, ax + 10, 246, '#C2410C', 14, 34);
        px(ctx, ax + 13, 258, '#F59E0B', 8, 18);
      }
      // Classical pediment temple on right (x=310..460)
      for (let row = 0; row < 28; row++) {
        const hw = Math.round((row / 28) * 76);
        px(ctx, 386 - hw, 184 + row, '#24141D', hw * 2, 1);
        px(ctx, 386 - hw, 184 + row, '#8C351C', 2, 1);
      }
      addSingleTexture(scene, 'bg_alex_city', canvas);
    }

    // Layer 2: Monumental Serapeum Ionic Marble Columns, Crimson Banners & Chains
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);
      // Upper classical entablature beam
      px(ctx, 0, 0, '#120C14', W, 28);
      px(ctx, 0, 2, '#33252C', W, 20);
      px(ctx, 0, 22, '#B87324', W, 3);
      px(ctx, 0, 25, '#09070C', W, 3);
      // Greek meander bronze trim along Alexandria ceiling frieze
      for (let x = 6; x < W; x += 20) {
        px(ctx, x, 7, '#B87324', 12, 2);
        px(ctx, x, 7, '#B87324', 2, 9);
        px(ctx, x + 5, 11, '#E5A93C', 4, 4);
      }

      drawCatenary(ctx, 18, 26, 178, 26, 24, '#09070C', '#5C3A16', '#C98A2C');
      drawCatenary(ctx, 212, 26, 468, 26, 28, '#09070C', '#5C3A16', '#C98A2C');

      // Fluted Marble Ionic Columns (x=68, x=232, x=402)
      for (const cx0 of [68, 232, 402]) {
        px(ctx, cx0, 26, '#0E0A10', 44, H - 26);
        px(ctx, cx0 + 2, 26, '#3D3136', 40, H - 26);
        px(ctx, cx0 + 4, 26, '#5E4B4C', 8, H - 26);
        px(ctx, cx0 + 32, 26, '#261C22', 10, H - 26);
        // Vertical classical fluting grooves
        for (let fx = cx0 + 9; fx < cx0 + 34; fx += 6) {
          px(ctx, fx, 40, '#231A20', 2, H - 48);
          px(ctx, fx + 2, 40, '#6E5754', 1, H - 48);
        }
        // Ionic volute capital
        outlinedRect(ctx, cx0 - 6, 26, 56, 14, '#4E3D3F', '#0E0A10', '#8C6E63', '#291E22');
        px(ctx, cx0 - 2, 30, '#D4942A', 6, 6);
        px(ctx, cx0 + 40, 30, '#D4942A', 6, 6);

        // Hanging Spartan / Alexandria Crimson Banner between pillars
        const bx = cx0 + 62;
        if (bx + 28 < W) {
          px(ctx, bx, 28, '#0E0A10', 26, 98);
          px(ctx, bx + 2, 28, '#7F161D', 22, 92);
          px(ctx, bx + 4, 28, '#A81D25', 8, 86);
          px(ctx, bx + 11, 44, '#E5A93C', 4, 24);
          px(ctx, bx + 7, 52, '#E5A93C', 12, 4);
          // Singed glowing ember bottom edge of banner
          px(ctx, bx + 3, 114, '#F59E0B', 18, 3);
        }
      }
      addSingleTexture(scene, 'bg_alex_mid', canvas);
    }

    // Layer 3: Near Cracked Marble Arches & Fire Haze
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);
      for (const px0 of [14, 278]) {
        px(ctx, px0, 0, '#120B10', 24, H);
        px(ctx, px0 + 2, 0, '#2B1F24', 16, H);
        px(ctx, px0 + 18, 0, '#6B2A1A', 4, H); // Warm fire rimlight on pillar edge!
      }
      // Subtle lower ember haze
      ditherRect(ctx, 0, H - 44, W, 24, 'rgba(180, 56, 20, 0.16)', 'rgba(0, 0, 0, 0)');
      addSingleTexture(scene, 'bg_alex_near', canvas);
    }

    // -----------------------------------------------------------------------
    // BIOME: SANTUARIO DEL JAGUAR (1-3 BOSS) — SHUAR-ATLANTEAN PARALLAX (512x360)
    // -----------------------------------------------------------------------
    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#04090E');
      grad.addColorStop(0.4, '#0B181E');
      grad.addColorStop(0.8, '#132624');
      grad.addColorStop(1, '#1A2D24');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Colossal Carved Stone Shuar Jaguar Totem Head centered in background vault!
      const jx = 256;
      const jy = 148;
      px(ctx, jx - 74, jy - 62, '#0A1318', 148, 136);
      px(ctx, jx - 66, jy - 54, '#13232A', 132, 120);
      // Jaguar ears
      px(ctx, jx - 66, jy - 76, '#13232A', 30, 26);
      px(ctx, jx + 36, jy - 76, '#13232A', 30, 26);
      px(ctx, jx - 58, jy - 68, '#1D363A', 14, 14);
      px(ctx, jx + 44, jy - 68, '#1D363A', 14, 14);
      // Glowing sacred emerald-gold Jaguar eyes
      px(ctx, jx - 42, jy - 18, '#081014', 28, 14);
      px(ctx, jx + 14, jy - 18, '#081014', 28, 14);
      px(ctx, jx - 38, jy - 14, '#E5A93C', 20, 6);
      px(ctx, jx + 18, jy - 14, '#E5A93C', 20, 6);
      px(ctx, jx - 32, jy - 13, '#00F5D4', 8, 4);
      px(ctx, jx + 24, jy - 13, '#00F5D4', 8, 4);
      // Golden Orichalcum sun-disc engraving on totem brow & jaws
      px(ctx, jx - 10, jy - 44, '#8F5929', 20, 20);
      px(ctx, jx - 6, jy - 40, '#E5A93C', 12, 12);
      px(ctx, jx - 2, jy - 36, '#00F5D4', 4, 4);
      // Carved nose & fangs
      px(ctx, jx - 16, jy + 10, '#1B3438', 32, 18);
      px(ctx, jx - 36, jy + 32, '#0A1318', 72, 24);
      px(ctx, jx - 26, jy + 32, '#8F5929', 8, 16);
      px(ctx, jx + 18, jy + 32, '#8F5929', 8, 16);

      addSingleTexture(scene, 'bg_boss_far', canvas);
    }

    {
      const W = 512;
      const H = 360;
      const { canvas, ctx } = makeCanvas(W, H);
      // Stepped ceremonial Orichalcum sanctuary pillars & jungle vines
      px(ctx, 0, 0, '#070E12', W, 24);
      px(ctx, 0, 18, '#9E6218', W, 4);
      px(ctx, 0, 20, '#FFE082', W, 1);
      drawCatenary(ctx, 16, 22, 232, 22, 32, '#070E12', '#1B4332', '#2D6A4F');
      drawCatenary(ctx, 260, 22, 492, 22, 32, '#070E12', '#5C3A16', '#C98A2C');

      for (const px0 of [42, 418]) {
        px(ctx, px0, 22, '#070D12', 52, H - 22);
        px(ctx, px0 + 2, 22, '#1B2A30', 48, H - 22);
        px(ctx, px0 + 4, 22, '#2B4248', 8, H - 22);
        for (let y = 52; y < H; y += 48) {
          px(ctx, px0 + 14, y, '#8F5929', 24, 6);
          px(ctx, px0 + 22, y + 1, '#00F5D4', 8, 4);
        }
      }
      addSingleTexture(scene, 'bg_boss_mid', canvas);
    }
  }

  // =========================================================================
  // 3. HIGH-CONTRAST 16-BIT 32x32 TILESET (Mega Man X2 Bevels + Energy Rails)
  // =========================================================================
  static generateTiles(scene) {
    // 3.1 Sunlit Andean Jade-Moss Stone Surface ('tile_moss_top')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      px(ctx, 0, 0, '#070A10', 32, 32);
      // Crisp bright-lit rock body beneath moss (high foreground readability!)
      px(ctx, 1, 8, '#2B3C52', 30, 23);
      ditherRect(ctx, 2, 12, 28, 9, '#354963', '#2B3C52');
      ditherRect(ctx, 2, 21, 28, 10, '#223044', '#2B3C52');
      // Sculpted stone relief plates & bronze rivets
      outlinedRect(ctx, 2, 12, 14, 17, '#344862', '#0D131D', '#4F6B8E', '#1C2838');
      outlinedRect(ctx, 16, 12, 14, 17, '#2F425B', '#0D131D', '#496385', '#192434');
      // Subtle inlaid cyan energy vein running horizontally (X2 floor conduit nod!)
      px(ctx, 0, 19, '#0D2633', 32, 3);
      px(ctx, 0, 20, '#00C8B8', 32, 1);
      px(ctx, 6, 20, '#A8FFF0', 5, 1);
      px(ctx, 21, 20, '#A8FFF0', 4, 1);

      // Bright lush SNES 16-bit moss lip with heavy under-shadow so floor POPS!
      px(ctx, 0, 0, '#071410', 32, 10);
      px(ctx, 0, 1, '#1B5E44', 32, 7);
      px(ctx, 0, 1, '#349C72', 32, 4);
      px(ctx, 0, 1, '#6EE7B7', 32, 2); // Crisp bright top rim
      px(ctx, 2, 1, '#D1FAE5', 10, 1); // Specular glint
      px(ctx, 19, 1, '#D1FAE5', 8, 1);
      // Sculpted overhanging moss tufts + deep shadow under lip
      px(ctx, 0, 8, '#091511', 32, 2);
      const drips = [2, 8, 15, 22, 28];
      drips.forEach((dx, i) => {
        const h = 3 + (i % 3) * 2;
        px(ctx, dx - 1, 7, '#091511', 4, h + 1);
        px(ctx, dx, 7, '#1B5E44', 2, h);
        px(ctx, dx, 7, '#52B788', 1, Math.max(1, h - 1));
      });
      addSingleTexture(scene, 'tile_moss_top', canvas);
    }

    // 3.2A Deep Subterranean Beveled Rock Panel ('tile_cave_rock')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      px(ctx, 0, 0, '#0C121C', 32, 32);
      outlinedRect(ctx, 1, 1, 30, 30, '#26364B', '#0B1019', '#3D5472', '#172232');
      outlinedRect(ctx, 4, 4, 24, 24, '#202E40', '#101824', '#31455E', '#141E2B');
      // Corner bronze rivets
      px(ctx, 3, 3, '#A67726', 2, 2);
      px(ctx, 27, 3, '#A67726', 2, 2);
      px(ctx, 3, 27, '#A67726', 2, 2);
      px(ctx, 27, 27, '#A67726', 2, 2);
      // Subtle diagonal stone fracture + lichen dot
      px(ctx, 10, 11, '#121A26', 8, 1);
      px(ctx, 16, 12, '#121A26', 5, 1);
      px(ctx, 11, 12, '#3D5472', 5, 1);
      addSingleTexture(scene, 'tile_cave_rock', canvas);
    }

    // 3.2B Recessed Orichalcum Circuitry Shaft Fill ('tile_cave_rock_b')
    //      Alternates with tile_cave_rock to create Mega Man X2 recessed circuit bays!
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      px(ctx, 0, 0, '#0B1019', 32, 32);
      // Side beveled stone framing walls
      px(ctx, 0, 0, '#2A3C54', 7, 32);
      px(ctx, 1, 0, '#445F80', 2, 32);
      px(ctx, 6, 0, '#090D15', 1, 32);
      px(ctx, 25, 0, '#2A3C54', 7, 32);
      px(ctx, 26, 0, '#445F80', 2, 32);
      px(ctx, 25, 0, '#090D15', 1, 32);
      // Deep recessed dark vertical circuitry shaft in center (x: 7..24)
      px(ctx, 7, 0, '#0E1522', 18, 32);
      for (let y = 2; y < 32; y += 8) {
        px(ctx, 9, y, '#1D2B3E', 14, 5);
        px(ctx, 11, y + 1, '#E5A93C', 3, 2); // Glowing Orichalcum relay node
        px(ctx, 17, y + 1, '#00F5D4', 4, 2); // Cyan Atlantean conduit indicator
      }
      addSingleTexture(scene, 'tile_cave_rock_b', canvas);
    }

    // 3.3 Wall-Run Grip Stone with High-Contrast Orichalcum Treads ('tile_wall_grip')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#2E3F56', '#080B11', '#516E91', '#1A2434');
      outlinedRect(ctx, 5, 2, 22, 28, '#233144', '#101723', '#394F6B', '#151E2B');
      // Bright gold side grip ladders (unmistakable Wall-Run surface!)
      for (let y = 2; y < 30; y += 6) {
        px(ctx, 0, y, '#080B11', 5, 4);
        px(ctx, 1, y + 1, '#E5A93C', 3, 2);
        px(ctx, 1, y + 1, '#FFF6C2', 2, 1);

        px(ctx, 27, y, '#080B11', 5, 4);
        px(ctx, 28, y + 1, '#E5A93C', 3, 2);
        px(ctx, 29, y + 1, '#FFF6C2', 2, 1);
      }
      // Glowing carved Atlantean chevron glyph
      px(ctx, 15, 5, '#C98A2C', 2, 22);
      px(ctx, 10, 9, '#FFE082', 12, 2);
      px(ctx, 10, 21, '#FFE082', 12, 2);
      px(ctx, 14, 14, '#00F5D4', 4, 4);
      px(ctx, 15, 15, '#FFFFFF', 2, 2);
      addSingleTexture(scene, 'tile_wall_grip', canvas);
    }

    // 3.4 Megalithic Golden Library Floor Block ('tile_megalith_top')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#2B3445', '#07090F', '#4E5D78', '#171C27');
      // Bright sculpted Orichalcum-Gold top deck (pops cleanly off dark library!)
      px(ctx, 0, 0, '#07090F', 32, 9);
      px(ctx, 0, 1, '#9E6218', 32, 7);
      px(ctx, 0, 1, '#E5A93C', 32, 4);
      px(ctx, 0, 1, '#FFF3B0', 32, 2); // Bright sunlit gold lip
      px(ctx, 3, 1, '#FFFFFF', 10, 1);
      // Glowing cyan Orichalcum energy rail just below top lip (Mega Man X2 glowing rail!)
      px(ctx, 0, 10, '#0B1A24', 32, 4);
      px(ctx, 0, 11, '#00D9C0', 32, 2);
      px(ctx, 4, 11, '#C8FFF8', 10, 1);
      px(ctx, 20, 11, '#C8FFF8', 8, 1);
      // Lower beveled bronze-slate architectural bay with Greek meander rivets
      outlinedRect(ctx, 3, 16, 26, 13, '#1E2534', '#0C1018', '#39455E', '#131823');
      px(ctx, 6, 21, '#C98A2C', 20, 2);
      px(ctx, 14, 19, '#FFE082', 4, 6);
      px(ctx, 15, 20, '#00F5D4', 2, 4);
      addSingleTexture(scene, 'tile_megalith_top', canvas);
    }

    // 3.5A Megalithic Metallic Library Fill Panel ('tile_megalith_fill')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#242B3A', '#080B12', '#3D4861', '#141822');
      outlinedRect(ctx, 4, 4, 24, 24, '#1C2230', '#0D1018', '#313B52', '#11151F');
      // Engraved bronze cross-circuit & glowing Orichalcum core
      px(ctx, 15, 0, '#8F5D1C', 2, 32);
      px(ctx, 0, 15, '#8F5D1C', 32, 2);
      px(ctx, 13, 13, '#E5A93C', 6, 6);
      px(ctx, 14, 14, '#FFF3B0', 4, 4);
      px(ctx, 15, 15, '#00F5D4', 2, 2);
      // Corner rivets
      px(ctx, 6, 6, '#C98A2C', 2, 2);
      px(ctx, 24, 6, '#C98A2C', 2, 2);
      px(ctx, 6, 24, '#C98A2C', 2, 2);
      px(ctx, 24, 24, '#C98A2C', 2, 2);
      addSingleTexture(scene, 'tile_megalith_fill', canvas);
    }

    // 3.5B Megalithic Recessed Energy Conduit Fill ('tile_megalith_fill_b')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      px(ctx, 0, 0, '#090C12', 32, 32);
      // Left & right gilded bronze vertical ribs
      px(ctx, 0, 0, '#2B3447', 6, 32);
      px(ctx, 1, 0, '#4A5975', 2, 32);
      px(ctx, 26, 0, '#2B3447', 6, 32);
      px(ctx, 27, 0, '#4A5975', 2, 32);
      // Deep recessed Atlantean archive core bay
      px(ctx, 7, 0, '#10141F', 18, 32);
      for (let y = 2; y < 32; y += 8) {
        px(ctx, 9, y, '#1E2436', 14, 5);
        px(ctx, 10, y + 1, '#00F5D4', 3, 2);
        px(ctx, 15, y + 1, '#E5A93C', 6, 2);
        px(ctx, 16, y + 1, '#FFF3B0', 2, 1);
      }
      addSingleTexture(scene, 'tile_megalith_fill_b', canvas);
    }

    // 3.6 Megalithic Vertical Wall-Run Plate ('tile_megalith_wall')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#312C3C', '#08090E', '#574E6B', '#1B1822');
      // High-contrast golden bronze grip cleats on both vertical sides
      px(ctx, 0, 0, '#08090E', 6, 32);
      px(ctx, 26, 0, '#08090E', 6, 32);
      px(ctx, 1, 1, '#9E6218', 4, 30);
      px(ctx, 27, 1, '#9E6218', 4, 30);
      for (let y = 2; y < 30; y += 5) {
        px(ctx, 1, y, '#FFE89E', 4, 2);
        px(ctx, 1, y, '#FFFFFF', 2, 1);
        px(ctx, 27, y, '#FFE89E', 4, 2);
        px(ctx, 29, y, '#FFFFFF', 2, 1);
      }
      // Central glowing Orichalcum rune
      px(ctx, 10, 6, '#E5A93C', 12, 2);
      px(ctx, 15, 6, '#E5A93C', 2, 20);
      px(ctx, 10, 24, '#E5A93C', 12, 2);
      px(ctx, 13, 13, '#00F5D4', 6, 6);
      px(ctx, 15, 15, '#FFFFFF', 2, 2);
      addSingleTexture(scene, 'tile_megalith_wall', canvas);
    }

    // 3.7 Golden Orichalcum Bridge Block ('tile_bridge')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 16, '#9E6218', '#080A10', '#FFF3B0', '#4F2E15');
      px(ctx, 2, 3, '#E5A93C', 28, 4);
      px(ctx, 3, 2, '#FFFFFF', 10, 1);
      for (let x = 4; x < 28; x += 8) {
        px(ctx, x, 8, '#00F5D4', 4, 3);
        px(ctx, x + 1, 9, '#FFFFFF', 2, 1);
      }
      px(ctx, 4, 16, '#4F2E15', 6, 10);
      px(ctx, 22, 16, '#4F2E15', 6, 10);
      addSingleTexture(scene, 'tile_bridge', canvas);
    }

    // 3.8 Orichalcum Energy Barrier ('tile_barrier')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      px(ctx, 8, 0, 'rgba(229, 169, 60, 0.32)', 16, 32);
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
        for (let row = 0; row < 20; row++) {
          const halfW = Math.max(1, Math.floor(((row + 2) / 20) * 4));
          px(ctx, bx + 4 - halfW, 12 + row, '#080A10', halfW * 2, 1);
          if (halfW > 1) {
            px(ctx, bx + 4 - halfW + 1, 12 + row, '#64748B', halfW * 2 - 2, 1);
            px(ctx, bx + 4 - halfW + 1, 12 + row, '#E2E8F0', 1, 1);
          }
        }
        px(ctx, bx + 3, 11, '#E53E3E', 2, 4);
        px(ctx, bx + 3, 10, '#FCA5A5', 1, 2);
        px(ctx, bx + 1, 29, '#9E6218', 6, 3);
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
          px(ctx, bx + 4 - halfW, row, '#080A10', halfW * 2, 1);
          if (halfW > 1) {
            px(ctx, bx + 4 - halfW + 1, row, '#475569', halfW * 2 - 2, 1);
            px(ctx, bx + 4 - halfW + 1, row, '#CBD5E1', 1, 1);
          }
        }
        px(ctx, bx + 3, 18, '#00F5D4', 2, 3);
      }
      addSingleTexture(scene, 'tile_spikes_down', canvas);
    }

    // 3.11 Decorative Bioluminescent Crystal Cluster ('tile_crystal_deco')
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      for (let y = 12; y < 30; y++) {
        px(ctx, 6 + Math.floor((y - 12) * 0.15), y, '#0077B6', 5, 1);
        px(ctx, 7 + Math.floor((y - 12) * 0.15), y, '#00F5D4', 2, 1);
      }
      for (let y = 4; y < 31; y++) {
        px(ctx, 13, y, '#0096C7', 6, 1);
        px(ctx, 14, y, '#00F5D4', 3, 1);
        px(ctx, 15, y, '#E0FFFA', 1, 1);
      }
      px(ctx, 14, 2, '#00F5D4', 4, 2);
      px(ctx, 15, 1, '#FFFFFF', 2, 1);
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
      px(ctx, 10, 22, '#4F2E15', 12, 3);
      px(ctx, 13, 25, '#8F5929', 6, 7);
      px(ctx, 9, 30, '#C88A4B', 14, 2);
      outlinedRect(ctx, 7, 16, 18, 7, '#9E6218', '#080A10', '#FFE082', '#4F2E15');
      px(ctx, 10, 9, '#D9383A', 12, 7);
      px(ctx, 11, 5, '#E5A93C', 10, 10);
      px(ctx, 13, 3, '#FFE58F', 6, 10);
      px(ctx, 15, 6, '#FFFFFF', 2, 6);
      addSingleTexture(scene, 'tile_brazier', canvas);
    }

    // 3.13 Sculpted Bronze Corner Ledge Clamp ('deco_ledge_clamp', 16x16)
    //      Echoes the riveted mechanical clamps gripping platform corners in Mega Man X2!
    {
      const { canvas, ctx } = makeCanvas(16, 16);
      outlinedRect(ctx, 1, 1, 14, 8, '#A67226', '#07090F', '#FFF0A8', '#59360E');
      px(ctx, 4, 3, '#00F5D4', 3, 3);
      px(ctx, 5, 3, '#FFFFFF', 1, 1);
      px(ctx, 10, 3, '#FFE082', 2, 2);
      // Lower grip claws
      outlinedRect(ctx, 2, 9, 4, 6, '#8F5929', '#07090F', '#FFE082');
      outlinedRect(ctx, 10, 9, 4, 6, '#8F5929', '#07090F', '#FFE082');
      addSingleTexture(scene, 'deco_ledge_clamp', canvas);
    }

    // 3.14 Alexandria Gilded Marble Floor Block ('tile_alex_top', code 9)
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#4A3C42', '#0B070C', '#7C6568', '#261C22');
      // Bright sun/fire-lit marble surface deck
      px(ctx, 0, 0, '#0B070C', 32, 9);
      px(ctx, 0, 1, '#B3988E', 32, 7);
      px(ctx, 0, 1, '#E2CFC3', 32, 4);
      px(ctx, 0, 1, '#FFF5EB', 32, 2);
      // Crimson & Gold Greek Meander frieze stripe
      px(ctx, 0, 10, '#6E141B', 32, 5);
      for (let x = 2; x < 30; x += 8) {
        px(ctx, x, 11, '#E5A93C', 5, 1);
        px(ctx, x + 4, 11, '#E5A93C', 1, 3);
        px(ctx, x + 2, 13, '#FFE082', 3, 1);
      }
      outlinedRect(ctx, 2, 17, 13, 13, '#544348', '#140E14', '#856E70', '#2E2328');
      outlinedRect(ctx, 17, 17, 13, 13, '#4B3B40', '#140E14', '#7A6466', '#291F24');
      addSingleTexture(scene, 'tile_alex_top', canvas);
    }

    // 3.15 Alexandria Carved Marble Wall/Fill Block ('tile_alex_fill', code 10)
    {
      const { canvas, ctx } = makeCanvas(32, 32);
      outlinedRect(ctx, 0, 0, 32, 32, '#3A2E34', '#0B070C', '#614E52', '#1F171C');
      outlinedRect(ctx, 3, 3, 26, 26, '#30252B', '#140E14', '#524045', '#1A1318');
      px(ctx, 14, 10, '#A66F20', 4, 12);
      px(ctx, 10, 14, '#A66F20', 12, 4);
      px(ctx, 15, 15, '#FFE082', 2, 2);
      addSingleTexture(scene, 'tile_alex_fill', canvas);
    }
  }

  // =========================================================================
  // 4. DRAKON SPRITESHEETS (3 Authentic Narrative Variants, 64x48, 44 Frames)
  //    - 'drakon_soldier' (Drakon - Soldado Inicial.jpg): Helmet + Plume + Flowing Crimson Cape, NO scars
  //    - 'drakon_base'    (Drakon - Estado Base.png):     NO Helmet, NO Cape, Dark Tousled Hair, Glowing Gold Scars
  //    - 'drakon_fleece'  (Drakon - Vellocino de Oro.png): Base + Sculpted Golden Ram-Head Pauldron & Golden Gauntlet
  //    Frames 0..39 core moveset + 40..41 Downward Aerial Attack + 42..43 Khopesh Curved Slash
  // =========================================================================
  static generateDrakonSheet(scene) {
    this.generateDrakonVariant(scene, 'drakon_soldier', 'soldier');
    this.generateDrakonVariant(scene, 'drakon_base', 'base');
    this.generateDrakonVariant(scene, 'drakon_fleece', 'fleece');
    // Alias 'drakon' -> 'drakon_base' for backwards compatibility
    if (scene.textures.exists('drakon')) scene.textures.remove('drakon');
    scene.textures.addSpriteSheet(
      'drakon',
      scene.textures.get('drakon_base').getSourceImage(),
      { frameWidth: 64, frameHeight: 48 }
    );

    // Also generate the 4-frame deployable Wings of Icarus ('wings_icaro', 68x48)
    this.generateIcarusWingsSheet(scene);
  }

  static generateDrakonVariant(scene, textureKey, variant = 'base') {
    const FW = 64;
    const FH = 48;
    const TOTAL = 44;
    const { canvas, ctx } = makeCanvas(FW * TOTAL, FH);

    const hasHelmet = variant === 'soldier';
    const hasCape = variant === 'soldier';
    const hasScars = variant === 'base' || variant === 'fleece';
    const hasFleeceGear = variant === 'fleece';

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

      // Rich 16-bit palettes matched directly to the 3 Drakon reference sprites!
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

      // Crimson Spartan skirt & cape palette (matching all 3 reference designs!)
      const crimsonCloth = { hi: '#E0343B', mid: '#B01E26', shade: '#7A1118', dark: '#47090E' };
      const hairPal = { hi: '#4A4958', mid: '#26252F', shade: '#17161D', dark: '#0D0C12' };
      const leather = { hi: '#8C522B', mid: '#5C3216', dark: '#331A0A' };

      const cx = 32 + (pose.cx || 0);
      const hipY = 30 + (pose.hipY || 0);
      const lean = pose.lean || 0;
      const shoulderX = cx + lean;
      const shoulderY = hipY - 9 + (pose.torsoCompress || 0);

      // ---------------------------------------------------------------------
      // 0. FLOWING CRIMSON SPARTAN CAPE (ONLY for 'soldier' variant in Prologue!)
      // ---------------------------------------------------------------------
      if (hasCape) {
        const billow = (pose.crestWhip || 0) * 1.45;
        for (let row = 0; row <= 18; row++) {
          const t = row / 18;
          const backEdge = shoulderX - 5 - t * (6 + billow) - Math.sin(t * Math.PI + frameIndex * 0.6) * 1.6;
          const frontEdge = shoulderX - 1 - t * (1.2 + billow * 0.25);
          const cy = shoulderY + 1 + row;
          for (let x = Math.floor(backEdge); x <= Math.ceil(frontEdge); x++) {
            let col = crimsonCloth.mid;
            if (x <= backEdge + 1.5) col = crimsonCloth.hi;
            else if (x >= frontEdge - 1.5 || row > 15) col = crimsonCloth.dark;
            else if ((Math.round(x) + Math.floor(row / 4)) % 3 === 0) col = crimsonCloth.shade;
            setP(x, cy, col, 1);
          }
        }
      }

      // ---------------------------------------------------------------------
      // 1. MEGA MAN X2-STYLE WIDE ATHLETIC LEGS & FLARED GOLDEN GREAVES (BOOTS)
      // ---------------------------------------------------------------------
      const drawSpartanLeg = (legPose, sPal, gPal, layerBase) => {
        const hx = cx + (legPose.hipDx || 0);
        const hy = hipY + 1;
        const kx = hx + legPose.kneeDx;
        const ky = hy + legPose.kneeDy;
        const ax = hx + legPose.footDx;
        const ay = hy + legPose.footDy;

        // Muscular tanned upper thigh
        drawCapsule(hx, hy, 2.9, kx, ky, 2.4, sPal, layerBase);

        // Flared Golden Spartan Greave with crimson trim accent
        drawCapsule(kx, ky, 2.5, ax, ay - 2, 3.2, gPal, layerBase + 1);
        setP(kx - 2, ky - 1, '#09070C', layerBase + 2);
        setP(kx - 1, ky - 1, '#09070C', layerBase + 2);
        setP(kx + 0, ky - 1, gPal.spec, layerBase + 2);
        setP(kx + 1, ky - 1, gPal.spec, layerBase + 2);
        setP(kx + 2, ky, gPal.hi, layerBase + 2);
        // Subtle crimson knee/inner trim matching references
        setP(kx - 1, ky + 1, crimsonCloth.mid, layerBase + 2);

        for (let t = 0.2; t <= 0.85; t += 0.16) {
          const sx = kx + (ax - kx) * t + 1;
          const sy = ky + (ay - 2 - ky) * t;
          setP(sx, sy, gPal.spec, layerBase + 2);
          setP(sx - 1, sy, gPal.hi, layerBase + 2);
        }

        // Armored bronze boot-sandal foot
        for (let fx = -3; fx <= 4; fx++) {
          setP(ax + fx, ay + 1, '#09070C', layerBase + 1);
          setP(ax + fx, ay, fx > 1 ? gPal.hi : fx > -2 ? gPal.mid : gPal.dark, layerBase + 2);
          if (fx >= -2 && fx <= 3) {
            setP(ax + fx, ay - 1, fx >= 1 ? gPal.spec : gPal.hi, layerBase + 2);
          }
        }
        setP(ax + 3, ay, leather.hi, layerBase + 2);
      };

      drawSpartanLeg(
        pose.backLeg || { hipDx: -2, kneeDx: -5, kneeDy: 6, footDx: -9, footDy: 14 },
        backSkinPal,
        backGold,
        2
      );

      // ---------------------------------------------------------------------
      // 2. BACK ARM (Muscular Arm + Bronze Bracer)
      // ---------------------------------------------------------------------
      if (!pose.frontLeftArm) {
        const lsx = shoulderX + 4;
        const lsy = shoulderY + 2;
        const lex = lsx + (pose.lElbowDx ?? 5);
        const ley = lsy + (pose.lElbowDy ?? 3);
        const lhx = lsx + (pose.lHandDx ?? 9);
        const lhy = lsy + (pose.lHandDy ?? 2);
        drawCapsule(lsx, lsy, 2.5, lex, ley, 2.2, backSkinPal, 2);
        drawCapsule(lex, ley, 2.5, lhx, lhy, 2.7, backGold, 3);
        setP(lhx, lhy - 1, backGold.spec, 3);
        setP(lhx + 1, lhy, backGold.hi, 3);
        setP(lex, ley, '#09070C', 3);
      }

      // ---------------------------------------------------------------------
      // 3. GOLDEN SPARTAN CUIRASS & CRIMSON PLEATED BATTLE SKIRT WITH GOLD STUDS
      // ---------------------------------------------------------------------
      for (let sy = 0; sy <= 4; sy++) {
        const flare = 5.8 + sy * 0.45;
        for (let sx = -Math.ceil(flare); sx <= Math.ceil(flare); sx++) {
          if (Math.abs(sx) > flare) continue;
          if (sy === 4 && Math.abs(sx) % 2 === 1) continue;

          let col = crimsonCloth.mid;
          if (sy === 3 && Math.abs(sx) % 3 === 1) {
            col = goldArmor.spec; // Golden pteruges studs matching reference sprites!
          } else if (Math.round(sx) % 2 === 0) {
            col = sx > 0 ? crimsonCloth.hi : crimsonCloth.shade;
          } else {
            col = crimsonCloth.dark;
          }
          setP(cx + sx, hipY + sy - 1, col, 4);
        }
      }

      // Heroic Burnished Golden Muscle Cuirass
      for (let row = 0; row <= 9; row++) {
        const t = row / 9;
        const rowX = shoulderX + (cx - shoulderX) * t;
        const rowY = shoulderY + row;
        const halfW = 6.0 - t * 1.1;

        for (let dx = -Math.ceil(halfW); dx <= Math.ceil(halfW); dx++) {
          if (Math.abs(dx) > halfW) continue;
          let col = goldArmor.mid;

          if (dx < -halfW + 1.6) col = goldArmor.dark;
          else if (dx < -halfW + 2.8) col = goldArmor.shade;
          else if (dx > halfW - 2.0 && row < 6) col = goldArmor.hi;

          if (row === 4 && dx >= -2 && dx <= 4) col = '#09070C';
          if ((row === 2 || row === 3) && dx >= 0 && dx <= 4) col = goldArmor.hi;
          if (row === 2 && (dx === 1 || dx === 2 || dx === 3)) col = goldArmor.spec;
          if (row >= 5 && row <= 7 && dx === 1) col = goldArmor.dark;
          if ((row === 5 || row === 7) && (dx === 0 || dx === 2 || dx === 3)) col = goldArmor.hi;

          // Glowing golden Orichalcum runic scars etched into chestplate (Base & Fleece ONLY!)
          if (hasScars && ((row === 3 && dx === 2) || (row === 5 && dx === 3) || (row === 6 && dx === 2))) {
            col = '#FFF9D6';
          }

          if (row === 8) col = '#09070C';
          if (row === 9) col = Math.abs(dx) <= 1 ? goldArmor.spec : goldArmor.hi;

          setP(rowX + dx, rowY, col, 5);
        }
      }

      // Collar / Cape Clasp (Crimson clasp for Soldier; Bronze collar + scarred neck for Base/Fleece)
      if (hasCape) {
        for (let nx = -5; nx <= 6; nx++) {
          setP(shoulderX + nx, shoulderY - 1, nx > 0 ? crimsonCloth.hi : crimsonCloth.mid, 6);
          setP(shoulderX + nx, shoulderY, nx > 1 ? crimsonCloth.mid : crimsonCloth.shade, 6);
          if (nx >= -4 && nx <= 5) setP(shoulderX + nx, shoulderY + 1, crimsonCloth.dark, 6);
        }
        setP(shoulderX - 1, shoulderY, goldArmor.spec, 7);
        setP(shoulderX + 0, shoulderY, goldArmor.hi, 7);
      } else {
        // Muscular neck + golden collar trim
        for (let nx = -2; nx <= 3; nx++) {
          setP(shoulderX + nx, shoulderY - 1, skinPal.mid, 6);
          setP(shoulderX + nx, shoulderY, goldArmor.hi, 6);
        }
        if (hasScars) {
          setP(shoulderX + 2, shoulderY - 1, '#FFF9D6', 7);
        }
      }

      // ---------------------------------------------------------------------
      // 4. FRONT LEG
      // ---------------------------------------------------------------------
      drawSpartanLeg(
        pose.frontLeg || { hipDx: 2, kneeDx: 4, kneeDy: 6, footDx: 5, footDy: 14 },
        skinPal,
        goldArmor,
        7
      );

      // ---------------------------------------------------------------------
      // 5. HEAD: EITHER CORINTHIAN HELMET (SOLDIER) OR DARK TOUSLED HAIR (BASE / FLEECE)
      // ---------------------------------------------------------------------
      const hx = shoulderX + 1 + (pose.headDx || 0);
      const hy = shoulderY - 7 + (pose.headDy || 0);
      const eyeGlow = Boolean(pose.parry);

      if (hasHelmet) {
        // --- SOLDADO INICIAL: Sweeping Crimson Plume + Golden Corinthian Helmet ---
        const crestWhip = pose.crestWhip || 0;
        for (let pxOff = -9; pxOff <= 5; pxOff++) {
          const norm = (pxOff + 2) / 7.5;
          const arch = Math.round((1 - norm * norm) * 6.2);
          if (arch <= 0) continue;
          const whipDrop = pxOff < -3 ? Math.round((-pxOff - 3) * (0.45 + crestWhip * 0.16)) : 0;
          const topY = hy - 8 - arch + Math.round(whipDrop * 0.4);
          const botY = hy - 3 + whipDrop;
          for (let py = topY; py <= botY; py++) {
            let c = '#B81D24';
            if (py === topY) c = '#FF7058';
            else if (py === topY + 1 || pxOff > 0) c = '#E6392E';
            else if (py >= botY - 1) c = '#5C0B12';
            if ((pxOff === -4 || pxOff === 0) && py > topY) c = '#8C141B';
            setP(hx + pxOff, py, c, 8);
          }
        }
        for (let rx = -5; rx <= 3; rx++) {
          setP(hx + rx, hy - 5, goldArmor.spec, 9);
          setP(hx + rx, hy - 4, goldArmor.mid, 9);
        }
        for (let py = -4; py <= 5; py++) {
          const leftW = py < -1 ? 6 : py <= 2 ? 7 : 6;
          const rightW = py < -1 ? 5 : py <= 2 ? 6 : 5;
          for (let pxOff = -leftW; pxOff <= rightW; pxOff++) {
            if (py === -4 && (pxOff < -4 || pxOff > 3)) continue;
            if (py === -3 && (pxOff < -5 || pxOff > 4)) continue;
            let c = goldArmor.mid;
            if (pxOff <= -5) c = goldArmor.dark;
            else if (pxOff <= -3) c = goldArmor.shade;
            else if (pxOff >= 1 && py <= -1) c = goldArmor.hi;
            if ((py === -3 || py === -2) && pxOff >= -2 && pxOff <= 2) c = goldArmor.spec;
            if (py === -2 && pxOff === 0) c = '#FFFFFF';
            setP(hx + pxOff, hy + py, c, 9);
          }
        }
        setP(hx - 7, hy + 2, goldArmor.dark, 9);
        setP(hx - 7, hy + 3, goldArmor.shade, 9);
        setP(hx - 6, hy + 4, goldArmor.mid, 9);

        for (let fy = -1; fy <= 4; fy++) {
          for (let fx = 1; fx <= 5; fx++) {
            let fc = skinPal.mid;
            if (fx >= 3 && fy <= 2) fc = skinPal.hi;
            if (fy === 4 || fx === 1) fc = skinPal.shade;
            setP(hx + fx, hy + fy, fc, 10);
          }
        }
        for (let bx = -1; bx <= 6; bx++) {
          setP(hx + bx, hy - 2, goldArmor.spec, 11);
          setP(hx + bx, hy - 1, '#09070C', 11);
        }
        if (pose.blink) {
          setP(hx + 2, hy + 1, '#09070C', 11);
          setP(hx + 3, hy + 1, '#09070C', 11);
          setP(hx + 4, hy + 1, '#09070C', 11);
        } else {
          setP(hx + 2, hy + 0, '#FFFFFF', 11);
          setP(hx + 3, hy + 0, '#FFFFFF', 11);
          setP(hx + 4, hy + 0, '#09070C', 11);
          setP(hx + 2, hy + 1, '#FFFFFF', 11);
          setP(hx + 3, hy + 1, '#09070C', 11);
          setP(hx + 4, hy + 1, '#09070C', 11);
        }
        setP(hx + 3, hy + 3, '#5E2B14', 11);
        setP(hx - 1, hy + 1, goldArmor.hi, 11);
        setP(hx + 0, hy + 1, goldArmor.spec, 11);
        setP(hx + 0, hy + 2, goldArmor.hi, 11);
        setP(hx + 0, hy + 3, goldArmor.mid, 11);
        setP(hx + 1, hy + 3, goldArmor.hi, 11);
        setP(hx + 1, hy + 4, goldArmor.spec, 11);
        setP(hx + 2, hy + 5, goldArmor.mid, 11);
        setP(hx + 5, hy + 0, goldArmor.spec, 11);
        setP(hx + 5, hy + 1, goldArmor.hi, 11);
      } else {
        // --- ESTADO BASE & VELLOCINO DE ORO: Headless Heroic Spartan with Dark Tousled Hair ---
        // Face & strong jaw silhouette (11x10 X2 heroic head!)
        for (let fy = -3; fy <= 5; fy++) {
          const minX = fy < 0 ? -3 : -2;
          const maxX = fy <= 3 ? 5 : 4;
          for (let fx = minX; fx <= maxX; fx++) {
            let fc = skinPal.mid;
            if (fx >= 2 && fy <= 2) fc = skinPal.hi;
            else if (fx <= -1 || fy >= 4) fc = skinPal.shade;
            setP(hx + fx, hy + fy, fc, 9);
          }
        }
        // Ear contour
        setP(hx - 2, hy + 1, skinPal.hi, 10);
        setP(hx - 2, hy + 2, skinPal.shade, 10);

        // Short Tousled Dark Charcoal Spartan Hair (matching Drakon - Estado Base.png!)
        for (let py = -6; py <= 2; py++) {
          const leftW = py <= -3 ? 5 : py <= 0 ? 7 : 6;
          const rightW = py <= -4 ? 4 : py <= -2 ? 6 : py === -1 ? 5 : -1;
          for (let pxOff = -leftW; pxOff <= rightW; pxOff++) {
            if (py === -6 && (pxOff < -3 || pxOff > 2)) continue;
            let hc = hairPal.mid;
            if (pxOff <= -5 || py >= 1) hc = hairPal.dark;
            else if (py === -5 || (py === -4 && pxOff >= -1 && pxOff <= 3)) hc = hairPal.hi;
            else if (pxOff <= -3) hc = hairPal.shade;
            setP(hx + pxOff, hy + py, hc, 10);
          }
        }
        // Tousled spiky hair locks in back & forehead bangs (dynamic with movement!)
        const hairBounce = Math.round((pose.crestWhip || 0) * 0.45);
        setP(hx - 7, hy - 2 + hairBounce, hairPal.mid, 10);
        setP(hx - 8, hy - 1 + hairBounce, hairPal.dark, 10);
        setP(hx - 7, hy + 1 + hairBounce, hairPal.dark, 10);
        setP(hx - 6, hy + 3, hairPal.shade, 10);
        setP(hx - 5, hy + 4, hairPal.dark, 10);
        // Forehead dark locks sweeping over brow
        setP(hx + 0, hy - 2, hairPal.mid, 11);
        setP(hx + 2, hy - 2, hairPal.shade, 11);
        setP(hx + 4, hy - 2, hairPal.dark, 11);
        setP(hx + 5, hy - 3, hairPal.hi, 11);
        setP(hx + 6, hy - 2, hairPal.mid, 11);

        // Expressive Furrowed Dark Eyebrow + Large Mega Man X2 White-Sclera Eye
        setP(hx + 1, hy - 1, '#09070C', 11);
        setP(hx + 2, hy - 1, '#09070C', 11);
        setP(hx + 3, hy - 1, '#09070C', 11);
        setP(hx + 4, hy - 1, '#09070C', 11);

        if (eyeGlow) {
          setP(hx + 1, hy + 0, '#FFFFFF', 11);
          setP(hx + 2, hy + 0, '#FFE082', 11);
          setP(hx + 3, hy + 0, '#FFFFFF', 11);
          setP(hx + 2, hy + 1, '#FFE082', 11);
          setP(hx + 3, hy + 1, '#FFFFFF', 11);
        } else if (pose.blink) {
          setP(hx + 1, hy + 1, '#09070C', 11);
          setP(hx + 2, hy + 1, '#09070C', 11);
          setP(hx + 3, hy + 1, '#09070C', 11);
        } else {
          setP(hx + 1, hy + 0, '#FFFFFF', 11);
          setP(hx + 2, hy + 0, '#FFFFFF', 11);
          setP(hx + 3, hy + 0, '#09070C', 11);
          setP(hx + 4, hy + 0, '#09070C', 11);
          setP(hx + 1, hy + 1, '#FFFFFF', 11);
          setP(hx + 2, hy + 1, '#09070C', 11);
          setP(hx + 3, hy + 1, '#09070C', 11);
        }
        // Subtle cheekbone scar & resolute mouth
        setP(hx + 2, hy + 3, pose.parry || pose.spearMode ? '#FFFFFF' : '#5E2B14', 11);
        setP(hx + 3, hy + 3, '#5E2B14', 11);
      }

      // ---------------------------------------------------------------------
      // 6. MUSCULAR RIGHT ARM (Scars on Base/Fleece + Golden Fleece Pauldron & Gauntlet on 'fleece') & WEAPON
      // ---------------------------------------------------------------------
      const addArmScarsAndBracer = (sx, sy, ex, ey, wx, wy, layer) => {
        if (hasScars) {
          // Luminous Golden Orichalcum runic scars on bicep, forearm & hand (matching Drakon - Estado Base.png!)
          setP((sx + ex) * 0.5, (sy + ey) * 0.5 - 1, '#FFF9D6', layer + 1);
          setP((sx + ex) * 0.5 - 1, (sy + ey) * 0.5, '#FFD25A', layer + 1);
          setP((sx + ex) * 0.5 + 1, (sy + ey) * 0.5 + 1, '#FFE082', layer + 1);
          setP(ex, ey, '#FFF9D6', layer + 1);
        }

        const dx = wx - ex;
        const dy = wy - ey;
        const bx = ex + dx * (hasFleeceGear ? 0.35 : 0.58);
        const by = ey + dy * (hasFleeceGear ? 0.35 : 0.58);

        if (hasFleeceGear) {
          // MASSIVE BLAZING GOLDEN FLEECE GAUNTLET (Drakon - Vellocino de Oro.png!)
          drawCapsule(bx, by, 3.2, wx, wy, 3.4, goldArmor, layer + 1);
          setP(bx, by, '#09070C', layer + 2);
          // Glowing solar runic filigree down the Golden Fleece gauntlet
          setP((bx + wx) * 0.5, (by + wy) * 0.5, '#FFFFFF', layer + 2);
          setP((bx + wx) * 0.5 + 1, (by + wy) * 0.5 - 1, '#FFE082', layer + 2);
          setP(wx, wy - 1, '#FFFFFF', layer + 2);
          setP(wx + 1, wy, '#00F5D4', layer + 2); // Subtle Orichalcum gem on gauntlet knuckle!

          // SCULPTED GOLDEN RAM-HEAD PAULDRON WITH SPIRAL HORNS on Right Shoulder!
          for (let py = -4; py <= 3; py++) {
            for (let px0 = -4; px0 <= 4; px0++) {
              if (px0 * px0 + py * py <= 14) {
                let col = goldArmor.mid;
                if (py <= -2) col = goldArmor.spec;
                else if (px0 >= 1) col = goldArmor.hi;
                else if (px0 <= -3) col = goldArmor.dark;
                setP(sx + px0, sy + py - 1, col, layer + 3);
              }
            }
          }
          // Spiraling Ram Horns & Glowing Ram Eye
          setP(sx - 4, sy - 3, '#FFF6C2', layer + 4);
          setP(sx - 5, sy - 2, '#FFD25A', layer + 4);
          setP(sx - 4, sy - 1, '#9E6218', layer + 4);
          setP(sx + 3, sy - 3, '#FFF6C2', layer + 4);
          setP(sx + 4, sy - 2, '#FFD25A', layer + 4);
          setP(sx + 0, sy - 1, '#FFFFFF', layer + 4);
          setP(sx + 1, sy - 1, '#00F5D4', layer + 4);
        } else {
          // Standard Spartan Bronze Wrist Bracer + Fist
          drawCapsule(bx, by, 2.3, wx, wy, 2.6, goldArmor, layer + 1);
          setP(bx, by, '#09070C', layer + 2);
          setP(wx, wy - 1, goldArmor.spec, layer + 2);
          setP(wx + 1, wy, hasScars ? '#FFF9D6' : goldArmor.hi, layer + 2);
        }
      };

      const rsx = shoulderX - 4;
      const rsy = shoulderY + 2;

      if (pose.downAttack) {
        // --- FRAMES 40..41: AERIAL DOWNWARD SPEAR PLUNGE (`Abajo + Ataque`) ---
        const thrustExt = pose.downAttack === 2 ? 17 : 13;
        drawCapsule(rsx, rsy, 2.7, rsx + 3, rsy + 5, 2.2, skinPal, 11);
        drawCapsule(rsx + 3, rsy + 5, 2.1, cx + 1, rsy + 9, 1.9, skinPal, 11);
        addArmScarsAndBracer(rsx, rsy, rsx + 3, rsy + 5, cx + 1, rsy + 9, 11);

        // Vertical Chained Spear plunging straight downward below Drakon's feet!
        drawLinePx(cx + 1, rsy - 6, cx + 1, rsy + 14 + thrustExt, '#A86B32', 12, 1);
        drawLinePx(cx + 2, rsy - 6, cx + 2, rsy + 14 + thrustExt, '#5E380E', 12, 1);
        // Blazing Spearhead pointing straight DOWN
        const tipY = Math.min(FH - 3, rsy + 14 + thrustExt);
        for (let s = 0; s < 6; s++) {
          const w = Math.max(1, 3 - Math.floor(s / 2));
          for (let dx = -w; dx <= w; dx++) {
            setP(cx + 1 + dx, tipY - 4 + s, dx === 0 ? '#FFFFFF' : '#FFE082', 13);
          }
        }
        // Downward golden shock-cone flash
        if (pose.downAttack === 2) {
          for (let a = -6; a <= 6; a++) {
            const dy = Math.round((1 - (a / 7) ** 2) * 4);
            setP(cx + 1 + a, tipY - 2 + dy, Math.abs(a) < 3 ? '#FFFFFF' : '#E5A93C', 14);
          }
        }
      } else if (pose.khopeshSlash) {
        // --- FRAMES 42..43: KHOPESH OF ORICHALCUM CURVED SWEEP (`[2]` ready) ---
        drawCapsule(rsx, rsy, 2.7, rsx + 6, rsy - 1, 2.2, skinPal, 11);
        drawCapsule(rsx + 6, rsy - 1, 2.1, rsx + 12, rsy + 2, 1.9, skinPal, 11);
        addArmScarsAndBracer(rsx, rsy, rsx + 6, rsy - 1, rsx + 12, rsy + 2, 11);
        // Curved Egyptian Orichalcum sickle blade + sweeping crescent arc
        for (let a = -12; a <= 12; a++) {
          const arcX = cx + 14 + Math.round(Math.cos((a / 13) * 1.4) * 12);
          const arcY = rsy + a;
          setP(arcX, arcY, '#E5A93C', 12);
          setP(arcX + 1, arcY, '#FFF6C2', 13);
          if (pose.khopeshSlash === 2) {
            setP(arcX + 2, arcY, '#00F5D4', 13);
            setP(arcX + 3, arcY, '#FFFFFF', 14);
          }
        }
      } else if (pose.spearMode === 'windup') {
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
        setP(x0 - 1, y0, goldArmor.hi, 10);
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
          const counterPoses = [
            { dx: 8, dy: 4, rx: 4.8, ry: 6.8, flash: true },
            { dx: 10, dy: 4, rx: 5.0, ry: 7.0, flash: false },
            { dx: 15, dy: 3, rx: 5.4, ry: 7.4, flash: true },
            { dx: 16, dy: 3, rx: 5.2, ry: 7.2, flash: false },
            { dx: 13, dy: 3, rx: 4.8, ry: 6.8, flash: false },
            { dx: 11, dy: 4, rx: 4.6, ry: 6.6, flash: false },
            { dx: 9, dy: 4, rx: 4.4, ry: 6.4, flash: false },
            { dx: 8, dy: 5, rx: 4.2, ry: 6.2, flash: false },
          ];
          const cp = counterPoses[Math.min(7, phase)];
          shieldX = cx + cp.dx;
          shieldY = shoulderY + cp.dy;
          rxScale = cp.rx;
          ryScale = cp.ry;
          whiteFlash = cp.flash;
        }

        drawCapsule(lsx, lsy, 2.6, shieldX - 2, shieldY, 2.2, skinPal, 12);
        setP((lsx + shieldX) * 0.5, lsy + 1, whiteFlash ? '#FFFFFF' : '#FFE082', 13);
        setP(shieldX - 3, shieldY, '#FFD25A', 13);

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

              if (pose.parry === 'stance' && Math.abs(pxOff + py - (phase * 3 - 4)) <= 1) {
                c = '#FFFFFF';
              }
              setP(shieldX + pxOff, shieldY + py, c, 13);
            }
          }
        }

        setP(shieldX - 1, shieldY - 2, '#FFF3B0', 14);
        setP(shieldX + 1, shieldY - 2, '#FFF3B0', 14);
        setP(shieldX, shieldY, whiteFlash ? '#FFFFFF' : '#00F5D4', 14);
        setP(shieldX + 2, shieldY - 1, '#FFFFFF', 14);

        if (pose.parry === 'counter') {
          if (phase === 0) {
            for (let r = 1; r <= 4; r++) {
              setP(shieldX + 4 + r, shieldY - r, '#FFFFFF', 15);
              setP(shieldX + 4 + r, shieldY + r, '#FFE082', 15);
            }
          } else if (phase === 1) {
            setP(shoulderX + 3, shoulderY - 5, '#FFFFFF', 15);
            for (let a = -6; a <= 6; a += 2) {
              setP(shieldX + 5, shieldY + a, '#FFE082', 15);
            }
          } else if (phase === 2 || phase === 3) {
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
            drawLinePx(cx - 8, shoulderY + 5, cx + 25, shoulderY + 4, '#FFE082', 14, 1);
          } else if (phase === 4 || phase === 5) {
            const lift = (phase - 3) * 2;
            setP(shieldX + 4, shieldY - 5 - lift, '#FFE082', 15);
            setP(shieldX + 7, shieldY - 2 - lift, '#FFFFFF', 15);
            setP(shieldX + 3, shieldY + 4 - lift, '#00F5D4', 15);
          } else if (phase === 6) {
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

    // --- 0..3: 4-Frame Mega Man X2 Wide Battle-Ready Breathing Idle (with Frame 3 Eye Blink!) ---
    [0, 1, 2, 3].forEach((i) => {
      renderSpartanFrame(i, {
        hipY: i === 2 ? 1 : 0,
        lean: 1.6,
        torsoCompress: i === 1 || i === 2 ? -0.4 : 0,
        blink: i === 3,
        crestWhip: i === 2 ? 0.5 : 0,
        backLeg: { hipDx: -2, kneeDx: -5, kneeDy: 6, footDx: -9, footDy: 14 - (i === 2 ? 1 : 0) },
        frontLeg: { hipDx: 2, kneeDx: 5, kneeDy: 6, footDx: 6, footDy: 14 - (i === 2 ? 1 : 0) },
        rElbowDx: -4,
        rElbowDy: 4,
        rHandDx: 3,
        rHandDy: 5 + (i % 2 === 1 ? 0.5 : 0),
        lElbowDx: 5,
        lElbowDy: 3,
        lHandDx: 9,
        lHandDy: 2 + (i === 2 ? 1 : 0),
        spearTilt: 0.1,
      });
    });

    // --- 4..11: 8-Frame Aggressive Mega Man X2 Forward-Lean Dash-Run Cycle ---
    const runKeyframes = [
      { hipY: 0, lean: 3.0, backLeg: { hipDx: -1, kneeDx: -6, kneeDy: 5, footDx: -11, footDy: 12 }, frontLeg: { hipDx: 2, kneeDx: 7, kneeDy: 5, footDx: 9, footDy: 13 }, rElbowDx: -5, rElbowDy: 3, rHandDx: 1, rHandDy: 5, lElbowDx: 6, lHandDx: 10, crestWhip: 2.0 },
      { hipY: 1, lean: 3.4, backLeg: { hipDx: -1, kneeDx: -4, kneeDy: 6, footDx: -8, footDy: 9 }, frontLeg: { hipDx: 2, kneeDx: 6, kneeDy: 6, footDx: 6, footDy: 13 }, rElbowDx: -3, rElbowDy: 4, rHandDx: 3, rHandDy: 6, lElbowDx: 4, lHandDx: 7, crestWhip: 2.4 },
      { hipY: 0, lean: 2.8, backLeg: { hipDx: 0, kneeDx: 3, kneeDy: 4, footDx: -1, footDy: 10 }, frontLeg: { hipDx: 1, kneeDx: 2, kneeDy: 6, footDx: 1, footDy: 14 }, rElbowDx: -1, rElbowDy: 4, rHandDx: 5, rHandDy: 5, lElbowDx: 1, lHandDx: 4, crestWhip: 1.5 },
      { hipY: -1, lean: 3.6, backLeg: { hipDx: 1, kneeDx: 8, kneeDy: 3, footDx: 7, footDy: 11 }, frontLeg: { hipDx: 0, kneeDx: -4, kneeDy: 6, footDx: -8, footDy: 14 }, rElbowDx: 2, rElbowDy: 3, rHandDx: 8, rHandDy: 4, lElbowDx: -3, lHandDx: -1, crestWhip: 2.8 },
      { hipY: 0, lean: 3.0, backLeg: { hipDx: 2, kneeDx: 7, kneeDy: 5, footDx: 9, footDy: 13 }, frontLeg: { hipDx: -1, kneeDx: -6, kneeDy: 5, footDx: -11, footDy: 12 }, rElbowDx: 3, rElbowDy: 3, rHandDx: 9, rHandDy: 4, lElbowDx: -4, lHandDx: -2, crestWhip: 2.0 },
      { hipY: 1, lean: 3.4, backLeg: { hipDx: 2, kneeDx: 6, kneeDy: 6, footDx: 6, footDy: 13 }, frontLeg: { hipDx: -1, kneeDx: -4, kneeDy: 6, footDx: -8, footDy: 9 }, rElbowDx: 1, rElbowDy: 4, rHandDx: 6, rHandDy: 5, lElbowDx: -2, lHandDx: 2, crestWhip: 2.4 },
      { hipY: 0, lean: 2.8, backLeg: { hipDx: 1, kneeDx: 2, kneeDy: 6, footDx: 1, footDy: 14 }, frontLeg: { hipDx: 0, kneeDx: 3, kneeDy: 4, footDx: -1, footDy: 10 }, rElbowDx: -2, rElbowDy: 4, rHandDx: 4, rHandDy: 5, lElbowDx: 2, lHandDx: 6, crestWhip: 1.5 },
      { hipY: -1, lean: 3.6, backLeg: { hipDx: 0, kneeDx: -4, kneeDy: 6, footDx: -8, footDy: 14 }, frontLeg: { hipDx: 1, kneeDx: 8, kneeDy: 3, footDx: 7, footDy: 11 }, rElbowDx: -4, rElbowDy: 3, rHandDx: 2, rHandDy: 5, lElbowDx: 5, lHandDx: 9, crestWhip: 2.8 },
    ];
    runKeyframes.forEach((kf, idx) => {
      renderSpartanFrame(4 + idx, { ...kf, spearTilt: 0.04 });
    });

    // --- 12..13: Jump ---
    [0, 1].forEach((j) => {
      renderSpartanFrame(12 + j, {
        hipY: -2,
        lean: 1.8,
        crestWhip: 2.6 + j * 0.4,
        backLeg: { hipDx: -2, kneeDx: -3, kneeDy: 7, footDx: -6, footDy: 14 },
        frontLeg: { hipDx: 2, kneeDx: 7, kneeDy: 1, footDx: 4, footDy: 8 },
        rElbowDx: -4,
        rElbowDy: 1,
        rHandDx: 4,
        rHandDy: -1,
        lElbowDx: 5,
        lElbowDy: -2,
        lHandDx: 8,
        lHandDy: -4,
        spearTilt: -0.22,
      });
    });

    // --- 14..15: Fall ---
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

    // --- 26..29: 4-Frame Golden Fleece Parry Stance ---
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
      { cx: -1, hipY: 1, lean: 0.8, crestWhip: -1.2, backLeg: { hipDx: -3, kneeDx: -6, kneeDy: 6, footDx: -8, footDy: 13 }, frontLeg: { hipDx: 3, kneeDx: 5, kneeDy: 5, footDx: 6, footDy: 13 }, rElbowDx: -6, rElbowDy: 3, rHandDx: -2, rHandDy: 5, spearTilt: -0.18 },
      { cx: 0, hipY: 2, torsoCompress: -0.5, lean: 2.0, crestWhip: -0.5, backLeg: { hipDx: -3, kneeDx: -6, kneeDy: 5, footDx: -9, footDy: 12 }, frontLeg: { hipDx: 3, kneeDx: 6, kneeDy: 4, footDx: 7, footDy: 12 }, rElbowDx: -6, rElbowDy: 2, rHandDx: -3, rHandDy: 4, spearTilt: -0.22 },
      { cx: 4, hipY: 1, lean: 3.8, crestWhip: 2.8, backLeg: { hipDx: -3, kneeDx: -7, kneeDy: 6, footDx: -11, footDy: 13 }, frontLeg: { hipDx: 3, kneeDx: 8, kneeDy: 5, footDx: 9, footDy: 13 }, rElbowDx: -4, rElbowDy: 2, rHandDx: 1, rHandDy: 4, spearTilt: 0.02 },
      { cx: 4, hipY: 1, lean: 3.4, crestWhip: 2.4, backLeg: { hipDx: -3, kneeDx: -7, kneeDy: 6, footDx: -10, footDy: 13 }, frontLeg: { hipDx: 3, kneeDx: 7, kneeDy: 5, footDx: 9, footDy: 13 }, rElbowDx: -4, rElbowDy: 3, rHandDx: 1, rHandDy: 4, spearTilt: 0.04 },
      { cx: 3, hipY: 1, lean: 2.6, crestWhip: 1.4, backLeg: { hipDx: -3, kneeDx: -6, kneeDy: 6, footDx: -9, footDy: 13 }, frontLeg: { hipDx: 3, kneeDx: 7, kneeDy: 5, footDx: 8, footDy: 13 }, rElbowDx: -4, rElbowDy: 3, rHandDx: 2, rHandDy: 5, spearTilt: 0.06 },
      { cx: 2, hipY: 1, lean: 2.0, crestWhip: 0.6, backLeg: { hipDx: -2, kneeDx: -5, kneeDy: 6, footDx: -7, footDy: 13 }, frontLeg: { hipDx: 2, kneeDx: 6, kneeDy: 5, footDx: 7, footDy: 13 }, rElbowDx: -4, rElbowDy: 4, rHandDx: 2, rHandDy: 5, spearTilt: 0.08 },
      { cx: 1, hipY: 0, lean: 1.3, crestWhip: 0.2, backLeg: { hipDx: -2, kneeDx: -4, kneeDy: 6, footDx: -6, footDy: 14 }, frontLeg: { hipDx: 2, kneeDx: 5, kneeDy: 6, footDx: 6, footDy: 14 }, rElbowDx: -3, rElbowDy: 4, rHandDx: 3, rHandDy: 5, spearTilt: 0.10 },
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

    // --- 40..41: Aerial Downward Attack (`Abajo + Ataque`) ---
    [1, 2].forEach((stage, idx) => {
      renderSpartanFrame(40 + idx, {
        hipY: -4,
        lean: 2.2,
        crestWhip: 2.0,
        downAttack: stage,
        backLeg: { hipDx: -3, kneeDx: -5, kneeDy: 3, footDx: -6, footDy: 9 },
        frontLeg: { hipDx: 3, kneeDx: 5, kneeDy: 3, footDx: 6, footDy: 9 },
        lElbowDx: -5,
        lElbowDy: -2,
        lHandDx: -7,
        lHandDy: -4,
      });
    });

    // --- 42..43: Khopesh of Orichalcum Curved Sweep (`[2]`) ---
    [1, 2].forEach((stage, idx) => {
      renderSpartanFrame(42 + idx, {
        cx: 2 + idx,
        hipY: 1,
        lean: 3.4,
        crestWhip: 2.2,
        khopeshSlash: stage,
        backLeg: { hipDx: -3, kneeDx: -6, kneeDy: 6, footDx: -9, footDy: 13 },
        frontLeg: { hipDx: 3, kneeDx: 7, kneeDy: 5, footDx: 8, footDy: 13 },
      });
    });

    addSheetTexture(scene, textureKey, canvas, FW, FH);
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

    // Jaguar Boss Phase-2 Sweeping Orichalcum Energy Wave (32x36, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(64, 36);
      for (let f = 0; f < 2; f++) {
        const ox = f * 32;
        for (let y = 2; y < 34; y++) {
          const norm = (y - 18) / 16;
          const arcX = Math.round((1 - norm * norm) * 14) + 8;
          px(ctx, ox + arcX - 4, y, '#8F5929', 4, 1);
          px(ctx, ox + arcX, y, '#E5A93C', 4, 1);
          px(ctx, ox + arcX + 3, y, f === 0 ? '#00F5D4' : '#FFF3B0', 3, 1);
          if (Math.abs(norm) < 0.7) {
            px(ctx, ox + arcX + 5, y, '#FFFFFF', 2, 1);
          }
        }
      }
      addSheetTexture(scene, 'proj_jaguar_wave', canvas, 32, 36);
    }

    // Falling Seismic Roar Stalactite Hazard ('prop_stalactite_fall', 20x32)
    {
      const { canvas, ctx } = makeCanvas(20, 32);
      for (let y = 0; y < 30; y++) {
        const halfW = Math.max(1, Math.round(((30 - y) / 30) * 8));
        px(ctx, 10 - halfW, y, '#090C12', halfW * 2, 1);
        if (halfW > 1) {
          px(ctx, 10 - halfW + 1, y, '#2B3A4E', halfW * 2 - 2, 1);
          px(ctx, 10 - halfW + 1, y, '#587494', 2, 1);
        }
      }
      px(ctx, 9, 25, '#E5A93C', 2, 5);
      px(ctx, 9, 28, '#FFFFFF', 2, 3);
      addSingleTexture(scene, 'prop_stalactite_fall', canvas);
    }

    // World 1 Boss — El Jaguar Guardián de los Tayos ('boss_jaguar', 96x64, 10 frames)
    this.generateJaguarBossSheet(scene);
  }

  /**
   * World 1 Boss: El Jaguar Guardián de los Tayos ('boss_jaguar', 96x64, 10 frames)
   * Drawn facing RIGHT (flipX when facing left).
   *  - 0..1: Prowl Idle (breathing, glowing Shuar-Orichalcum rosettes & emerald eyes)
   *  - 2..4: Agile Stalk / Run cycle
   *  - 5:    Crouched Telegraph Windup (coiled muscles, glowing gold crest)
   *  - 6:    Airborne High Pounce
   *  - 7:    Razor Claw Lunge Slash (extended front paw + golden slash arc)
   *  - 8:    Seismic Roar (head reared up, blazing golden jaws & sound rings)
   *  - 9:    Respectful Submission Bow (head lowered in sacred golden light before gifting Golden Fleece!)
   */
  static generateJaguarBossSheet(scene) {
    const FW = 96;
    const FH = 64;
    const TOTAL = 10;
    const { canvas, ctx } = makeCanvas(FW * TOTAL, FH);

    const drawJaguarFrame = (frameIdx, p) => {
      const buf = Array.from({ length: FH }, () => Array(FW).fill(null));
      const lbuf = Array.from({ length: FH }, () => Array(FW).fill(0));

      const setP = (x, y, col, layer = 1) => {
        const ix = Math.round(x);
        const iy = Math.round(y);
        if (ix < 0 || ix >= FW || iy < 0 || iy >= FH) return;
        if (layer >= lbuf[iy][ix]) {
          buf[iy][ix] = col;
          lbuf[iy][ix] = layer;
        }
      };

      const drawBlob = (cx, cy, rx, ry, pal, layer) => {
        for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) {
          for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
            const d = (dx / rx) ** 2 + (dy / ry) ** 2;
            if (d <= 1.0) {
              let col = pal.mid;
              if (dy < -ry * 0.35) col = pal.hi;
              else if (dy > ry * 0.45) col = pal.dark;
              else if (dx < -rx * 0.45) col = pal.shade;
              setP(cx + dx, cy + dy, col, layer);
            }
          }
        }
      };

      const drawLimb = (x0, y0, r0, x1, y1, r1, pal, layer) => {
        const steps = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const lx = x0 + (x1 - x0) * t;
          const ly = y0 + (y1 - y0) * t;
          const r = r0 + (r1 - r0) * t;
          drawBlob(lx, ly, r, r, pal, layer);
        }
      };

      // Rich Amazonian Golden-Ochre Jaguar Coat + Orichalcum Rosettes
      const fur = { hi: '#F4B942', mid: '#C98324', shade: '#8C5214', dark: '#4A280A' };
      const backFur = { hi: '#C98324', mid: '#8C5214', shade: '#5E340C', dark: '#331A06' };
      const goldTrim = { hi: '#FFF6C2', mid: '#E5A93C', shade: '#9E6218', dark: '#59320A' };

      const bx = 46 + (p.bx || 0);
      const by = 36 + (p.by || 0);

      // 1. Expressive Muscular Tail (sweeping S-curve behind back)
      const tailLift = p.tailLift || 0;
      for (let i = 0; i <= 22; i++) {
        const t = i / 22;
        const tx = bx - 18 - t * 18;
        const ty = by - 2 - Math.sin(t * Math.PI * 1.15) * (10 + tailLift) + t * 5;
        const tr = 2.6 - t * 0.9;
        drawBlob(tx, ty, tr, tr, i > 17 ? { hi: '#2B1B12', mid: '#140C08', shade: '#09070C', dark: '#09070C' } : fur, 2);
        if (i % 5 === 2 && i < 16) setP(tx, ty, '#FFE082', 3);
      }

      // 2. Back Legs
      const bl = p.backLeg || { x1: bx - 16, y1: by + 22, kx: bx - 20, ky: by + 11 };
      drawLimb(bx - 13, by + 3, 5.2, bl.kx, bl.ky, 3.8, backFur, 2);
      drawLimb(bl.kx, bl.ky, 3.6, bl.x1, bl.y1, 3.2, backFur, 2);
      const fl2 = p.backFrontLeg || { x1: bx + 13, y1: by + 22, kx: bx + 15, ky: by + 12 };
      drawLimb(bx + 12, by + 3, 4.8, fl2.kx, fl2.ky, 3.4, backFur, 2);
      drawLimb(fl2.kx, fl2.ky, 3.2, fl2.x1, fl2.y1, 3.0, backFur, 2);

      // 3. Powerful Sleek Jaguar Torso + Chest
      drawBlob(bx - 6, by, 17, 10, fur, 4);
      drawBlob(bx + 8, by - 1, 13, 11, fur, 5);
      // Cream-gold underbelly fur
      drawBlob(bx + 2, by + 7, 15, 3.5, { hi: '#FFE8B0', mid: '#E8C588', shade: '#C49A5A', dark: '#8C6834' }, 5);

      // Shuar-Orichalcum Sacred Rosettes (dark spots with glowing gold/cyan rune cores!)
      const spots = [
        [bx - 12, by - 2], [bx - 4, by - 4], [bx + 3, by - 1],
        [bx - 8, by + 3], [bx + 9, by - 4], [bx + 12, by + 2],
      ];
      for (const [sx, sy] of spots) {
        drawBlob(sx, sy, 2.6, 2.2, { hi: '#3B200B', mid: '#1E0F06', shade: '#140904', dark: '#0B0502' }, 6);
        setP(sx, sy, p.glow ? '#00F5D4' : '#FFE082', 7);
      }

      // Golden Orichalcum Ceremonial Collar & Shoulder Armor (connects to the Golden Fleece!)
      drawBlob(bx + 16, by - 4, 6.5, 9, goldTrim, 7);
      setP(bx + 17, by - 6, '#FFFFFF', 8);
      setP(bx + 18, by - 3, '#00F5D4', 8);

      // 4. Front Muscular Legs (foreground)
      const hind = p.hindLeg || { x1: bx - 10, y1: by + 23, kx: bx - 14, ky: by + 11 };
      drawLimb(bx - 9, by + 4, 5.8, hind.kx, hind.ky, 4.0, fur, 7);
      drawLimb(hind.kx, hind.ky, 3.8, hind.x1, hind.y1, 3.4, fur, 7);
      // Golden ankle cuff & sharp white claws
      drawBlob(hind.x1, hind.y1 - 2, 3.4, 2.0, goldTrim, 8);
      setP(hind.x1 + 3, hind.y1 + 1, '#FFFFFF', 8);

      const fore = p.foreLeg || { x1: bx + 18, y1: by + 23, kx: bx + 16, ky: by + 12 };
      drawLimb(bx + 14, by + 3, 5.2, fore.kx, fore.ky, 3.8, fur, 8);
      drawLimb(fore.kx, fore.ky, 3.6, fore.x1, fore.y1, 3.5, fur, 8);
      drawBlob(fore.x1, fore.y1 - 2, 3.5, 2.0, goldTrim, 9);
      setP(fore.x1 + 3, fore.y1, '#FFFFFF', 9);
      setP(fore.x1 + 4, fore.y1 + 1, '#FFE082', 9);

      // 5. Fierce Sculpted Jaguar Head, Ears, Fangs & Glowing Emerald-Gold Eyes
      const hx = bx + 23 + (p.headDx || 0);
      const hy = by - 9 + (p.headDy || 0);
      // Back & front pointed ears
      drawBlob(hx - 4, hy - 9, 3.5, 4.2, backFur, 8);
      drawBlob(hx - 1, hy - 9, 3.5, 4.2, fur, 10);
      setP(hx - 1, hy - 9, '#F7D29C', 11);
      // Head cranium & snout
      drawBlob(hx, hy, 9.5, 8.2, fur, 9);
      drawBlob(hx + 8, hy + 2, 6.2, 4.8, fur, 10);
      // Golden brow Shuar totem crest
      setP(hx + 2, hy - 5, '#FFF6C2', 11);
      setP(hx + 3, hy - 4, '#E5A93C', 11);
      setP(hx + 4, hy - 3, '#00F5D4', 11);
      // Dark nose & glowing fierce emerald-gold eye
      drawBlob(hx + 12, hy + 0, 2.0, 1.6, { hi: '#3B1E14', mid: '#1B0D09', shade: '#09070C', dark: '#09070C' }, 11);
      if (!p.bow) {
        setP(hx + 3, hy - 2, '#09070C', 11);
        setP(hx + 4, hy - 2, '#00F5D4', 11);
        setP(hx + 5, hy - 2, '#FFFFFF', 11);
        setP(hx + 4, hy - 1, '#FFE082', 11);
      } else {
        // Respectful closed eye during noble bow
        setP(hx + 3, hy - 1, '#09070C', 11);
        setP(hx + 4, hy - 1, '#09070C', 11);
        setP(hx + 5, hy - 1, '#09070C', 11);
      }

      // Open Roaring / Snarling Jaws & White Fangs
      if (p.roar || p.slash) {
        drawBlob(hx + 8, hy + 7, 5.5, 4.2, { hi: '#991B1B', mid: '#5E0C14', shade: '#2D060A', dark: '#140305' }, 11);
        setP(hx + 11, hy + 4, '#FFFFFF', 12);
        setP(hx + 11, hy + 5, '#FFFFFF', 12);
        setP(hx + 7, hy + 4, '#FFFFFF', 12);
        setP(hx + 10, hy + 9, '#FFFFFF', 12);
      }

      // Claw Lunge Slash Arc VFX (Frame 7)
      if (p.slash) {
        for (let a = -12; a <= 12; a++) {
          const sx = fore.x1 + 6 + Math.round((1 - (a / 13) ** 2) * 8);
          const sy = fore.y1 - 4 + a;
          setP(sx, sy, '#E5A93C', 12);
          setP(sx + 1, sy, '#FFE885', 13);
          setP(sx + 2, sy, '#FFFFFF', 13);
        }
      }

      // Seismic Roar Sonic Rings (Frame 8)
      if (p.roar) {
        for (let r = 0; r < 2; r++) {
          const rad = 11 + r * 6;
          for (let a = -8; a <= 8; a++) {
            const rx = hx + 13 + Math.round(Math.cos(a * 0.14) * rad * 0.5);
            const ry = hy + 2 + a;
            setP(rx, ry, r === 0 ? '#FFFFFF' : '#00F5D4', 13);
          }
        }
      }

      // Crisp 1px Dark Outline
      const ox = frameIdx * FW;
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let y = 0; y < FH; y++) {
        for (let x = 0; x < FW; x++) {
          if (buf[y][x]) {
            px(ctx, ox + x, y, buf[y][x], 1, 1);
          } else {
            for (const [dx, dy] of dirs) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < FW && ny >= 0 && ny < FH && buf[ny][nx]) {
                px(ctx, ox + x, y, '#080A10', 1, 1);
                break;
              }
            }
          }
        }
      }
    };

    // 0..1: Prowl Idle
    drawJaguarFrame(0, { by: 0, tailLift: 1 });
    drawJaguarFrame(1, { by: 1, tailLift: 4, headDy: 1 });

    // 2..4: Agile Stalk / Run
    drawJaguarFrame(2, {
      by: -1, tailLift: 3,
      hindLeg: { x1: 24, y1: 56, kx: 28, ky: 44 },
      foreLeg: { x1: 72, y1: 54, kx: 66, ky: 44 },
      backLeg: { x1: 40, y1: 58, kx: 34, ky: 47 },
      backFrontLeg: { x1: 55, y1: 57, kx: 57, ky: 47 },
    });
    drawJaguarFrame(3, {
      by: 1, tailLift: -1,
      hindLeg: { x1: 38, y1: 58, kx: 35, ky: 47 },
      foreLeg: { x1: 58, y1: 58, kx: 61, ky: 47 },
      backLeg: { x1: 26, y1: 56, kx: 30, ky: 45 },
      backFrontLeg: { x1: 70, y1: 55, kx: 65, ky: 44 },
    });
    drawJaguarFrame(4, {
      by: -2, tailLift: 5,
      hindLeg: { x1: 20, y1: 53, kx: 26, ky: 42 },
      foreLeg: { x1: 76, y1: 51, kx: 68, ky: 42 },
    });

    // 5: Crouched Telegraph Windup (coiled low, glowing emerald-gold runes!)
    drawJaguarFrame(5, {
      bx: -4, by: 5, headDx: 2, headDy: 4, tailLift: 7, glow: true,
      hindLeg: { x1: 26, y1: 59, kx: 22, ky: 48 },
      foreLeg: { x1: 62, y1: 59, kx: 56, ky: 50 },
    });

    // 6: Airborne High Pounce
    drawJaguarFrame(6, {
      by: -6, headDx: 4, headDy: -3, tailLift: -4, glow: true,
      hindLeg: { x1: 18, y1: 48, kx: 24, ky: 38 },
      foreLeg: { x1: 78, y1: 42, kx: 70, ky: 35 },
      backLeg: { x1: 22, y1: 50, kx: 28, ky: 40 },
      backFrontLeg: { x1: 74, y1: 46, kx: 67, ky: 38 },
    });

    // 7: Razor Claw Lunge Slash
    drawJaguarFrame(7, {
      bx: 4, by: 0, headDx: 3, headDy: 1, slash: true, glow: true,
      foreLeg: { x1: 80, y1: 38, kx: 70, ky: 34 },
      hindLeg: { x1: 30, y1: 59, kx: 32, ky: 46 },
    });

    // 8: Seismic Roar (rears head skyward!)
    drawJaguarFrame(8, {
      bx: -2, by: -3, headDx: -2, headDy: -9, roar: true, glow: true, tailLift: 8,
      foreLeg: { x1: 66, y1: 58, kx: 64, ky: 46 },
      hindLeg: { x1: 32, y1: 59, kx: 28, ky: 48 },
    });

    // 9: Respectful Submission Bow (head bowed gently before gifting Golden Fleece)
    drawJaguarFrame(9, {
      bx: -2, by: 6, headDx: 5, headDy: 11, bow: true, glow: true, tailLift: -2,
      foreLeg: { x1: 66, y1: 60, kx: 58, ky: 54 },
      hindLeg: { x1: 30, y1: 60, kx: 26, ky: 51 },
    });

    addSheetTexture(scene, 'boss_jaguar', canvas, FW, FH);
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

    // 7.9 Interactive Cultural/Mythological Lectern ('prop_lectern', 32x36, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(64, 36);
      for (let f = 0; f < 2; f++) {
        const ox = f * 32;
        // Stepped stone & bronze pedestal
        outlinedRect(ctx, ox + 6, 30, 20, 6, '#2A3446', '#080A10', '#586B87', '#141924');
        outlinedRect(ctx, ox + 12, 16, 8, 15, '#8F5929', '#080A10', '#E5A93C', '#4F2E15');
        px(ctx, ox + 15, 19, f === 1 ? '#00F5D4' : '#FFE082', 2, 9);
        // Slanted lectern reading desk
        outlinedRect(ctx, ox + 4, 10, 24, 8, '#6E4218', '#080A10', '#FFE082', '#3B220B');
        // Open Orichalcum Codex / Scroll resting on top
        outlinedRect(ctx, ox + 6, 5, 10, 7, '#FFF6D6', '#080A10', '#FFFFFF', '#D4A857');
        outlinedRect(ctx, ox + 16, 5, 10, 7, '#FFF6D6', '#080A10', '#FFFFFF', '#D4A857');
        px(ctx, ox + 8, 7, '#5C3A16', 6, 1);
        px(ctx, ox + 8, 9, '#5C3A16', 5, 1);
        px(ctx, ox + 18, 7, '#5C3A16', 6, 1);
        px(ctx, ox + 18, 9, '#00B4D8', 5, 1);
        if (f === 1) {
          // Bright interactive golden shimmer
          px(ctx, ox + 15, 1, '#FFFFFF', 2, 3);
          px(ctx, ox + 14, 2, '#FFE082', 4, 1);
        }
      }
      addSheetTexture(scene, 'prop_lectern', canvas, 32, 36);
    }

    // 7.10 Prologue Fallen Spartan Brother ('prop_fallen_spartan', 42x22)
    {
      const { canvas, ctx } = makeCanvas(42, 22);
      // Crimson Spartan cape spread on marble floor
      outlinedRect(ctx, 2, 12, 24, 9, '#8C141B', '#080A10', '#C92A32', '#47090E');
      // Fallen bronze cuirass & helmet
      outlinedRect(ctx, 10, 9, 16, 9, '#DF9B28', '#080A10', '#FFE082', '#7A4B16');
      outlinedRect(ctx, 25, 11, 10, 8, '#DF9B28', '#080A10', '#FFF6C2', '#7A4B16');
      px(ctx, 28, 8, '#B81D24', 6, 4); // Fallen red crest
      // Glowing Orichalcum betrayal pin piercing the armor
      px(ctx, 16, 2, '#080A10', 4, 14);
      px(ctx, 17, 3, '#00F5D4', 2, 11);
      px(ctx, 17, 2, '#FFFFFF', 2, 3);
      addSingleTexture(scene, 'prop_fallen_spartan', canvas);
    }

    // 7.11 Prologue Surviving Spartan Soldier NPC ('prop_survivor_spartan', 38x38, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(76, 38);
      for (let f = 0; f < 2; f++) {
        const ox = f * 38;
        const bob = f === 1 ? 1 : 0;
        // Kneeling crimson cape & greaves
        outlinedRect(ctx, ox + 5, 19 + bob, 14, 16 - bob, '#9E1B24', '#080A10', '#D9383A', '#47090E');
        outlinedRect(ctx, ox + 14, 27, 14, 9, '#DF9B28', '#080A10', '#FFE082', '#7A4B16');
        // Leaning bronze cuirass
        outlinedRect(ctx, ox + 11, 16 + bob, 13, 13, '#DF9B28', '#080A10', '#FFF3B0', '#7A4B16');
        // Corinthian helmet with cracked plume
        outlinedRect(ctx, ox + 13, 6 + bob, 11, 10, '#DF9B28', '#080A10', '#FFF6C2', '#7A4B16');
        px(ctx, ox + 11, 3 + bob, '#B81D24', 10, 4);
        px(ctx, ox + 19, 10 + bob, '#080A10', 4, 2);
        // Propped spear supporting him
        px(ctx, ox + 27, 4, '#8C5828', 2, 32);
        px(ctx, ox + 26, 2, '#E2E8F0', 4, 5);
        // Subtle [!] / speech glint
        if (f === 1) {
          px(ctx, ox + 18, 0, '#FFE082', 2, 2);
        }
      }
      addSheetTexture(scene, 'prop_survivor_spartan', canvas, 38, 38);
    }

    // 7.12 Prologue Climax — Arkhon Hyperion & Atlantean Monolith ('prop_monolith_hyperion', 76x98, 2 frames)
    {
      const { canvas, ctx } = makeCanvas(152, 98);
      for (let f = 0; f < 2; f++) {
        const ox = f * 76;
        // Towering Obsidian & Orichalcum Monolith of the Logos (right side)
        outlinedRect(ctx, ox + 36, 12, 32, 84, '#181C2C', '#080A10', '#384664', '#0B0E18');
        outlinedRect(ctx, ox + 42, 4, 20, 10, '#E5A93C', '#080A10', '#FFF6C2', '#8F5929');
        // Blazing vertical Orichalcum Logos core
        px(ctx, ox + 49, 18, '#E5A93C', 6, 70);
        px(ctx, ox + 51, 20, f === 0 ? '#00F5D4' : '#FFFFFF', 2, 66);
        for (let y = 26; y <= 76; y += 12) {
          px(ctx, ox + 42, y, f === 1 ? '#FFF6C2' : '#E5A93C', 20, 2);
        }
        // Arkhon Hyperion standing before Monolith in royal indigo cloak & golden mask!
        const lift = f === 1 ? -1 : 0;
        outlinedRect(ctx, ox + 12, 56 + lift, 18, 40 - lift, '#2B1E4A', '#080A10', '#5B3E94', '#160E29');
        px(ctx, ox + 15, 62 + lift, '#E5A93C', 12, 2);
        px(ctx, ox + 15, 72 + lift, '#E5A93C', 12, 2);
        // Hyperion Hood & Metallic Mask with blazing gold eyes
        outlinedRect(ctx, ox + 14, 42 + lift, 14, 15, '#2B1E4A', '#080A10', '#6B46C1', '#160E29');
        outlinedRect(ctx, ox + 16, 46 + lift, 9, 9, '#9C8A78', '#080A10', '#FFF3B0', '#4A3E35');
        px(ctx, ox + 17, 49 + lift, '#FFE082', 2, 2);
        px(ctx, ox + 21, 49 + lift, '#FFE082', 2, 2);
        // Raised summoning arms channeling energy into Monolith
        px(ctx, ox + 28, 52 + lift, '#5B3E94', 10, 4);
        px(ctx, ox + 36, 51 + lift, f === 1 ? '#FFFFFF' : '#FFE082', 5, 5);
      }
      addSheetTexture(scene, 'prop_monolith_hyperion', canvas, 76, 98);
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

    // Weapon Icon [1]: Chained Spear ('icon_spear', 24x24)
    {
      const { canvas, ctx } = makeCanvas(24, 24);
      for (let i = 0; i < 16; i++) {
        px(ctx, 3 + i, 19 - i, '#080A10', 3, 3);
        px(ctx, 4 + i, 19 - i, '#A86B32', 2, 2);
      }
      // Spearhead
      px(ctx, 16, 2, '#FFE082', 6, 2);
      px(ctx, 18, 4, '#FFFFFF', 4, 4);
      px(ctx, 20, 2, '#FFFFFF', 2, 3);
      // Chain link glint
      px(ctx, 12, 12, '#CBD5E1', 2, 2);
      px(ctx, 10, 15, '#E5A93C', 2, 2);
      addSingleTexture(scene, 'icon_spear', canvas);
    }

    // Weapon Icon [2]: Khopesh of Orichalcum ('icon_khopesh', 24x24)
    {
      const { canvas, ctx } = makeCanvas(24, 24);
      // Grip & pommel
      px(ctx, 4, 17, '#8F5929', 4, 4);
      px(ctx, 6, 15, '#E5A93C', 4, 4);
      // Curved sickle blade of Orichalcum
      px(ctx, 9, 11, '#E5A93C', 5, 5);
      px(ctx, 12, 6, '#FFD25A', 6, 6);
      px(ctx, 15, 3, '#FFF6C2', 6, 5);
      px(ctx, 14, 7, '#00F5D4', 2, 4);
      addSingleTexture(scene, 'icon_khopesh', canvas);
    }

    // Headless Drakon (Estado Base) HUD Portrait ('hud_portrait_drakon_base', 42x42)
    {
      const { canvas, ctx } = makeCanvas(42, 42);
      outlinedRect(ctx, 0, 0, 42, 42, '#19222E', '#080A10', '#243047');
      // Bronze shoulder cuirass + glowing Orichalcum chest scars
      outlinedRect(ctx, 5, 30, 32, 11, '#DF9B28', '#080A10', '#FFD25A', '#8C5214');
      px(ctx, 11, 33, '#FFF9D6', 4, 2);
      px(ctx, 14, 35, '#FFE082', 3, 2);
      px(ctx, 26, 34, '#FFF9D6', 3, 2);
      // Strong neck & tanned Spartan jaw
      outlinedRect(ctx, 16, 24, 10, 8, '#C97E54', '#080A10', '#F5BE96', '#8C4D2B');
      outlinedRect(ctx, 12, 10, 18, 17, '#D98E64', '#080A10', '#F5BE96', '#A65E3A');
      // Short tousled dark charcoal hair (matching Drakon - Estado Base.png!)
      px(ctx, 9, 5, '#17161D', 24, 9);
      px(ctx, 11, 4, '#26252F', 20, 6);
      px(ctx, 14, 5, '#4A4958', 12, 2);
      px(ctx, 10, 11, '#17161D', 4, 8);
      px(ctx, 28, 11, '#17161D', 4, 7);
      // Forehead tousled bangs
      px(ctx, 13, 12, '#26252F', 4, 3);
      px(ctx, 19, 11, '#17161D', 4, 3);
      px(ctx, 25, 12, '#26252F', 3, 3);
      // Determined brows & crisp eyes
      px(ctx, 14, 16, '#09070C', 5, 2);
      px(ctx, 23, 16, '#09070C', 5, 2);
      px(ctx, 15, 18, '#FFFFFF', 4, 2);
      px(ctx, 17, 18, '#09070C', 2, 2);
      px(ctx, 23, 18, '#FFFFFF', 4, 2);
      px(ctx, 25, 18, '#09070C', 2, 2);
      // Nose & stern mouth
      px(ctx, 20, 20, '#A65E3A', 2, 2);
      px(ctx, 18, 24, '#5E2B14', 6, 1);
      addSingleTexture(scene, 'hud_portrait_drakon_base', canvas);
    }

    // Headless Drakon Fierce Portrait ('hud_portrait_drakon_base_fierce', 42x42) — blazing gold eyes & scars!
    {
      const { canvas, ctx } = makeCanvas(42, 42);
      outlinedRect(ctx, 0, 0, 42, 42, '#241418', '#080A10', '#451A14');
      outlinedRect(ctx, 5, 30, 32, 11, '#E5A93C', '#080A10', '#FFF6C2', '#8C5214');
      // Blazing golden Orichalcum chest scars
      px(ctx, 9, 32, '#FFFFFF', 5, 2);
      px(ctx, 13, 34, '#FFE082', 5, 2);
      px(ctx, 25, 32, '#FFFFFF', 4, 2);
      px(ctx, 28, 35, '#FFE082', 4, 2);
      outlinedRect(ctx, 16, 24, 10, 8, '#C97E54', '#080A10', '#F5BE96', '#8C4D2B');
      outlinedRect(ctx, 12, 10, 18, 17, '#D98E64', '#080A10', '#F5BE96', '#A65E3A');
      px(ctx, 9, 5, '#17161D', 24, 9);
      px(ctx, 11, 4, '#26252F', 20, 6);
      px(ctx, 14, 5, '#4A4958', 12, 2);
      px(ctx, 10, 11, '#17161D', 4, 8);
      px(ctx, 28, 11, '#17161D', 4, 7);
      px(ctx, 13, 12, '#26252F', 4, 3);
      px(ctx, 19, 11, '#17161D', 4, 3);
      px(ctx, 25, 12, '#26252F', 3, 3);
      // Fierce furrowed brows & blazing golden Orichalcum battle eyes
      px(ctx, 14, 16, '#09070C', 5, 2);
      px(ctx, 23, 16, '#09070C', 5, 2);
      px(ctx, 15, 18, '#FFE082', 4, 2);
      px(ctx, 16, 18, '#FFFFFF', 2, 2);
      px(ctx, 23, 18, '#FFE082', 4, 2);
      px(ctx, 24, 18, '#FFFFFF', 2, 2);
      // Clenched battle grit teeth
      px(ctx, 17, 23, '#FFFFFF', 8, 2);
      px(ctx, 19, 23, '#5E2B14', 1, 2);
      px(ctx, 22, 23, '#5E2B14', 1, 2);
      addSingleTexture(scene, 'hud_portrait_drakon_base_fierce', canvas);
    }

    // Jaguar Guardian Boss Dialogue Portrait ('hud_portrait_jaguar', 42x42)
    {
      const { canvas, ctx } = makeCanvas(42, 42);
      outlinedRect(ctx, 0, 0, 42, 42, '#0D1C1A', '#080A10', '#1B4332');
      // Pointed ears
      outlinedRect(ctx, 6, 5, 9, 11, '#C98324', '#080A10', '#F4B942', '#6E3F0C');
      outlinedRect(ctx, 27, 5, 9, 11, '#C98324', '#080A10', '#F4B942', '#6E3F0C');
      // Sculpted Jaguar head
      outlinedRect(ctx, 8, 10, 26, 24, '#C98324', '#080A10', '#F4B942', '#7A4610');
      // Shuar Golden Forehead Sun Glyph
      px(ctx, 19, 12, '#FFE082', 4, 6);
      px(ctx, 20, 14, '#00F5D4', 2, 2);
      // Dark rosettes on cheeks
      px(ctx, 10, 16, '#261306', 3, 3);
      px(ctx, 29, 16, '#261306', 3, 3);
      px(ctx, 10, 25, '#261306', 3, 3);
      px(ctx, 29, 25, '#261306', 3, 3);
      // Fierce glowing emerald-gold eyes
      px(ctx, 13, 19, '#080A10', 6, 3);
      px(ctx, 23, 19, '#080A10', 6, 3);
      px(ctx, 14, 19, '#FFE082', 4, 2);
      px(ctx, 24, 19, '#FFE082', 4, 2);
      px(ctx, 16, 19, '#00F5D4', 2, 2);
      px(ctx, 24, 19, '#00F5D4', 2, 2);
      // Muzzle, nose & white fangs
      outlinedRect(ctx, 15, 24, 12, 9, '#E8C588', '#080A10', '#FFF3B0');
      px(ctx, 19, 24, '#1B0D09', 4, 3);
      px(ctx, 16, 31, '#FFFFFF', 2, 3);
      px(ctx, 24, 31, '#FFFFFF', 2, 3);
      addSingleTexture(scene, 'hud_portrait_jaguar', canvas);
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

    // Register full 44-frame animation set for ALL THREE Drakon Appearances + legacy alias!
    const registerDrakonSet = (prefix, texKey) => {
      safeCreate({ key: `${prefix}_idle`, frames: scene.anims.generateFrameNumbers(texKey, { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
      safeCreate({ key: `${prefix}_run`, frames: scene.anims.generateFrameNumbers(texKey, { start: 4, end: 9 }), frameRate: 11, repeat: -1 });
      safeCreate({ key: `${prefix}_jump`, frames: scene.anims.generateFrameNumbers(texKey, { start: 12, end: 13 }), frameRate: 8, repeat: -1 });
      safeCreate({ key: `${prefix}_fall`, frames: scene.anims.generateFrameNumbers(texKey, { start: 14, end: 15 }), frameRate: 8, repeat: -1 });
      safeCreate({ key: `${prefix}_wall_run`, frames: scene.anims.generateFrameNumbers(texKey, { start: 16, end: 19 }), frameRate: 15, repeat: -1 });
      safeCreate({ key: `${prefix}_wall_slide`, frames: scene.anims.generateFrameNumbers(texKey, { start: 20, end: 21 }), frameRate: 8, repeat: -1 });
      safeCreate({ key: `${prefix}_spear_attack`, frames: scene.anims.generateFrameNumbers(texKey, { start: 22, end: 25 }), frameRate: 22, repeat: 0 });
      safeCreate({ key: `${prefix}_parry_stance`, frames: scene.anims.generateFrameNumbers(texKey, { start: 26, end: 29 }), duration: 260, repeat: 0 });
      safeCreate({ key: `${prefix}_parry_counter`, frames: scene.anims.generateFrameNumbers(texKey, { start: 30, end: 37 }), duration: 1128, repeat: 0 });
      safeCreate({ key: `${prefix}_hurt`, frames: scene.anims.generateFrameNumbers(texKey, { start: 38, end: 39 }), frameRate: 10, repeat: -1 });
      safeCreate({ key: `${prefix}_down_attack`, frames: scene.anims.generateFrameNumbers(texKey, { start: 40, end: 41 }), frameRate: 10, repeat: -1 });
      safeCreate({ key: `${prefix}_khopesh_attack`, frames: scene.anims.generateFrameNumbers(texKey, { start: 42, end: 43 }), frameRate: 16, repeat: 0 });
    };

    registerDrakonSet('drakon_soldier', 'drakon_soldier');
    registerDrakonSet('drakon_base', 'drakon_base');
    registerDrakonSet('drakon_fleece', 'drakon_fleece');
    registerDrakonSet('drakon', 'drakon_base');

    // Jaguar Guardian Boss Animations (46-frame Neon-Tiger-inspired 32-bit spritesheet from assets/Jaguar!)
    safeCreate({ key: 'jaguar_idle', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 0, end: 1 }), frameRate: 4, repeat: -1 });
    safeCreate({ key: 'jaguar_intro_roar', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 2, end: 6 }), frameRate: 8, repeat: 0 });
    safeCreate({ key: 'jaguar_stalk', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 7, end: 9 }), frameRate: 8, repeat: -1 });
    safeCreate({ key: 'jaguar_run', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 10, end: 13 }), frameRate: 13, repeat: -1 });
    safeCreate({ key: 'jaguar_claw_windup', frames: [{ key: 'boss_jaguar', frame: 14 }], frameRate: 1 });
    safeCreate({ key: 'jaguar_claw_slash1', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 15, end: 17 }), frameRate: 14, repeat: 0 });
    safeCreate({ key: 'jaguar_claw_slash2', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 18, end: 20 }), frameRate: 13, repeat: 0 });
    safeCreate({ key: 'jaguar_tail_charge', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 21, end: 22 }), frameRate: 8, repeat: -1 });
    safeCreate({ key: 'jaguar_tail_whip1', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 23, end: 24 }), frameRate: 13, repeat: 0 });
    safeCreate({ key: 'jaguar_tail_whip2', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 25, end: 26 }), frameRate: 11, repeat: 0 });
    safeCreate({ key: 'jaguar_leap_up', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 27, end: 29 }), frameRate: 10, repeat: 0 });
    safeCreate({ key: 'jaguar_meteor_dive', frames: [{ key: 'boss_jaguar', frame: 30 }], frameRate: 1 });
    safeCreate({ key: 'jaguar_meteor_slam', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 31, end: 32 }), frameRate: 11, repeat: 0 });
    safeCreate({ key: 'jaguar_meteor_recover', frames: [{ key: 'boss_jaguar', frame: 33 }], frameRate: 1 });
    safeCreate({ key: 'jaguar_seismic_windup', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 34, end: 36 }), frameRate: 8, repeat: 0 });
    safeCreate({ key: 'jaguar_seismic_burst', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 37, end: 38 }), frameRate: 8, repeat: -1 });
    safeCreate({ key: 'jaguar_hurt', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 39, end: 40 }), frameRate: 10, repeat: 0 });
    safeCreate({ key: 'jaguar_stun', frames: [{ key: 'boss_jaguar', frame: 41 }], frameRate: 1 });
    safeCreate({ key: 'jaguar_defeat', frames: scene.anims.generateFrameNumbers('boss_jaguar', { start: 42, end: 45 }), frameRate: 5, repeat: 0 });
    safeCreate({ key: 'proj_jaguar_orb_anim', frames: scene.anims.generateFrameNumbers('proj_jaguar_orb', { start: 0, end: 4 }), frameRate: 14, repeat: -1 });
    safeCreate({ key: 'proj_jaguar_wave_anim', frames: scene.anims.generateFrameNumbers('proj_jaguar_wave', { start: 0, end: 2 }), frameRate: 12, repeat: -1 });
    safeCreate({ key: 'item_fleece_pulse', frames: scene.anims.generateFrameNumbers('item_golden_fleece', { start: 0, end: 1 }), frameRate: 4, repeat: -1 });

    // Prologue NPCs, 32-Bit Arkhon Hyperion & Atlantean Monolith
    safeCreate({ key: 'survivor_idle', frames: scene.anims.generateFrameNumbers('prop_survivor_spartan', { start: 0, end: 1 }), frameRate: 2.5, repeat: -1 });
    safeCreate({ key: 'monolith_pulse', frames: scene.anims.generateFrameNumbers('prop_monolith_hyperion', { start: 0, end: 1 }), frameRate: 3.5, repeat: -1 });
    safeCreate({ key: 'monolith_32bit_pulse', frames: scene.anims.generateFrameNumbers('prop_monolith_32bit', { start: 0, end: 1 }), frameRate: 3.5, repeat: -1 });
    safeCreate({ key: 'hyperion_idle', frames: [{ key: 'npc_hyperion', frame: 0 }], frameRate: 1 });
    safeCreate({ key: 'hyperion_hover', frames: [{ key: 'npc_hyperion', frame: 1 }], frameRate: 1 });
    safeCreate({ key: 'hyperion_cast', frames: [{ key: 'npc_hyperion', frame: 2 }], frameRate: 1 });
    safeCreate({ key: 'hyperion_invoke', frames: [{ key: 'npc_hyperion', frame: 3 }], frameRate: 1 });
    safeCreate({ key: 'hyperion_hurt', frames: [{ key: 'npc_hyperion', frame: 4 }], frameRate: 1 });
    safeCreate({ key: 'hyperion_ascend', frames: [{ key: 'npc_hyperion', frame: 5 }], frameRate: 1 });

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
