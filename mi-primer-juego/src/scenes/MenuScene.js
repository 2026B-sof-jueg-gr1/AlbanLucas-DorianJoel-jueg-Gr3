import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, RENDER_SCALE, SCENES } from '../config/constants.js';
import soundManager from '../systems/SoundManager.js';

/**
 * MenuScene — God of War III Inspired Main Menu
 *
 * Visual & Technical Features:
 *  1. NO ping-pong looping GIF: captures Frame 0 of `PortadaJuego.gif` onto a static canvas,
 *     cleanly removes the baked-in static lightning streaks, and keeps the volcano & horizon steady.
 *  2. Flooded Burning Ships (`barcos inundados en movimiento`): extracts the 4 burning Greek
 *     warships as independent layered sprites pitching, rolling, and heaving in stormy swells,
 *     with animated dark/foaming storm waves sloshing OVER their lower hulls and live flickering flames.
 *  3. Dynamic Procedural Lightning (`rayos dinámicos`): real-time branching jagged bolts striking
 *     across the storm clouds with multi-pulse flashes, cloud bloom, ocean reflections, and storm rain.
 *  4. God of War III Aesthetic: visceral dripping crimson blood-splatter war-swath in the upper-left,
 *     monumental chiseled gold `"AETERNA"` title, and left-aligned frameless crimson/ivory-gold options.
 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super(SCENES.MENU);
    this.selectedIndex = 0;
    this.howToModalOpen = false;
    this.buttons = [];
    this.ships = [];
    this.activeBolts = [];
    this.nextBoltTimer = 900;
    this.rainStreaks = [];
    this.embers = [];
  }

  create() {
    soundManager.bindScene(this);
    this.cameras.main.setBackgroundColor('#07090E');
    this.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);

    // Keep legacy HTML GIF overlay OFF so there is ZERO ping-pong ("va y vuelve") loop!
    const menuGifLayer = document.getElementById('menu-bg-layer');
    const prolLayer = document.getElementById('prologue-bg-layer');
    if (menuGifLayer) menuGifLayer.classList.remove('active');
    if (prolLayer) prolLayer.classList.remove('active');

    soundManager.playBGM('menu_theme');

    // Reset session progress when returning to Main Menu
    this.registry.set('score', 0);
    this.registry.set('dracmas', 0);
    this.registry.set('collectedPlanchas', []);
    this.registry.set('hasGoldenFleece', false);
    this.registry.set('hasIcarusWings', false);
    this.registry.set('hasKhopesh', false);

    // Optional direct stage jump via URL query (?level=1-3&fleece=1) for QA verification
    const params = new URLSearchParams(window.location.search);
    if (params.get('fleece') === '1') {
      this.registry.set('hasGoldenFleece', true);
    }
    const directSlides = params.get('slides');
    if (directSlides === 'transition') {
      this.scene.start(SCENES.PROLOGUE, { startIndex: 2 });
      return;
    }
    const directLevel = params.get('level');
    if (directLevel && ['prologue', '1-1', '1-2', '1-3'].includes(directLevel)) {
      this.scene.start(SCENES.GAME, { levelId: directLevel });
      return;
    }

    // Build decomposed static volcano + dynamic flooded ships + GoW3 blood splatter textures
    this.prepareMenuTextures();

    this.createDynamicSeascape();
    this.createGoW3TitleAndBloodSplatter();
    this.createGoW3MenuButtons();
    this.createHowToPlayModal();
    this.setupKeyboardNavigation();

    // Trigger an immediate dramatic lightning strike shortly after menu appears
    this.nextBoltTimer = 450;
  }

  // =========================================================================
  // 1. STATIC VOLCANO + SHIP EXTRACTION + GOW3 BLOOD SPLATTER TEXTURES
  // =========================================================================
  prepareMenuTextures() {
    const setLinear = (key) => {
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
    };

    if (!this.textures.exists('menu_volcano_static') && this.textures.exists('portada_static_src')) {
      const srcImg = this.textures.get('portada_static_src').getSourceImage();

      // Raw Frame 0 snapshot (640x360)
      const rawCanvas = document.createElement('canvas');
      rawCanvas.width = GAME_WIDTH;
      rawCanvas.height = GAME_HEIGHT;
      const rawCtx = rawCanvas.getContext('2d');
      rawCtx.drawImage(srcImg, 0, 0, GAME_WIDTH, GAME_HEIGHT);
      const rawData = rawCtx.getImageData(0, 0, GAME_WIDTH, GAME_HEIGHT);

      // A) Build Static Sky & Volcano Canvas — seamlessly inpainting ONLY bright lightning pixels
      //    using real neighboring cloud texture from the same scanline (zero blocky patches!)
      const baseCanvas = document.createElement('canvas');
      baseCanvas.width = GAME_WIDTH;
      baseCanvas.height = GAME_HEIGHT;
      const baseCtx = baseCanvas.getContext('2d');
      const baseImgData = baseCtx.createImageData(GAME_WIDTH, GAME_HEIGHT);
      baseImgData.data.set(rawData.data);
      const src = rawData.data;
      const d = baseImgData.data;

      // Build soft mask of the 2 painted lightning bolts (only bright cyan/white bolt & glow pixels)
      const mask = new Float32Array(GAME_WIDTH * GAME_HEIGHT);
      const boltZones = [
        { x1: 118, y1: 66, x2: 256, y2: 206, sampleOffset: -58 },
        { x1: 422, y1: 72, x2: 530, y2: 210, sampleOffset: 58 },
      ];

      for (const z of boltZones) {
        for (let y = z.y1; y <= z.y2; y++) {
          for (let x = z.x1; x <= z.x2; x++) {
            const p = (y * GAME_WIDTH + x) * 4;
            const r = src[p];
            const g = src[p + 1];
            const b = src[p + 2];
            // Only true lightning core & cyan glow (excludes dark storm clouds and warm orange lava!)
            if (b > 96 && b > r + 18 && g > r + 8) {
              const strength = Math.min(1, (b - 96) / 55);
              mask[y * GAME_WIDTH + x] = strength;
            }
          }
        }
      }

      // Dilate/feather the bolt mask slightly (4px radius) for smooth seamless cloud blending
      const smoothMask = new Float32Array(GAME_WIDTH * GAME_HEIGHT);
      for (let y = 64; y <= 214; y++) {
        for (let x = 112; x <= 536; x++) {
          let maxM = 0;
          for (let dy = -3; dy <= 3; dy++) {
            for (let dx = -4; dx <= 4; dx++) {
              const m = mask[(y + dy) * GAME_WIDTH + (x + dx)] || 0;
              if (m > maxM) maxM = m;
            }
          }
          smoothMask[y * GAME_WIDTH + x] = maxM;
        }
      }

      for (const z of boltZones) {
        for (let y = z.y1; y <= z.y2; y++) {
          for (let x = z.x1; x <= z.x2; x++) {
            const w = smoothMask[y * GAME_WIDTH + x];
            if (w <= 0.01) continue;
            // Clone real storm cloud pixel from clean sky outside the bolt
            const sx = Math.max(8, Math.min(GAME_WIDTH - 9, x + z.sampleOffset));
            const sp = (y * GAME_WIDTH + sx) * 4;
            const dp = (y * GAME_WIDTH + x) * 4;
            d[dp] = Math.round(d[dp] * (1 - w) + src[sp] * w);
            d[dp + 1] = Math.round(d[dp + 1] * (1 - w) + src[sp + 1] * w);
            d[dp + 2] = Math.round(d[dp + 2] * (1 - w) + src[sp + 2] * w);
          }
        }
      }

      // Also gently blend scanline sky/sea behind each ship's silhouette (no visible dark ovals!)
      const shipDefs = this.getShipCropDefinitions();
      for (const s of shipDefs) {
        for (let py = 0; py < s.h; py++) {
          const wy = s.y + py;
          const leftSampleX = Math.max(4, s.x - 6);
          const rightSampleX = Math.min(GAME_WIDTH - 5, s.x + s.w + 6);
          const lp = (wy * GAME_WIDTH + leftSampleX) * 4;
          const rp = (wy * GAME_WIDTH + rightSampleX) * 4;

          for (let px0 = 0; px0 < s.w; px0++) {
            const wx = s.x + px0;
            const t = px0 / Math.max(1, s.w - 1);
            const nx = (t - 0.5) * 2;
            const ny = (py / s.h - 0.52) * 2;
            const dist = Math.sqrt(nx * nx + ny * ny);
            if (dist > 0.88) continue;
            const blend = Math.min(1, (0.88 - dist) / 0.25);
            const dp = (wy * GAME_WIDTH + wx) * 4;
            const bgR = src[lp] * (1 - t) + src[rp] * t;
            const bgG = src[lp + 1] * (1 - t) + src[rp + 1] * t;
            const bgB = src[lp + 2] * (1 - t) + src[rp + 2] * t;
            d[dp] = Math.round(d[dp] * (1 - blend) + bgR * blend);
            d[dp + 1] = Math.round(d[dp + 1] * (1 - blend) + bgG * blend);
            d[dp + 2] = Math.round(d[dp + 2] * (1 - blend) + bgB * blend);
          }
        }
      }

      baseCtx.putImageData(baseImgData, 0, 0);
      this.textures.addCanvas('menu_volcano_static', baseCanvas);
      setLinear('menu_volcano_static');

      // B) Extract the 4 Burning Greek Ships with soft-feathered alpha masks
      shipDefs.forEach((s, idx) => {
        const sc = document.createElement('canvas');
        sc.width = s.w;
        sc.height = s.h;
        const sctx = sc.getContext('2d');
        const sub = rawCtx.getImageData(s.x, s.y, s.w, s.h);
        const sd = sub.data;

        for (let py = 0; py < s.h; py++) {
          for (let px0 = 0; px0 < s.w; px0++) {
            const nx = (px0 / s.w - 0.5) * 2; // -1..1
            const ny = (py / s.h - 0.52) * 2; // -1..1
            const ellip = Math.sqrt(nx * nx * 0.92 + ny * ny * 0.96);
            let alpha = 1.0;
            if (ellip > 0.72) {
              alpha = Math.max(0, 1 - (ellip - 0.72) / 0.28);
            }
            // Extra feather along bottom waterline so waves blend seamlessly over flooded hull
            if (py > s.h * 0.82) {
              const wl = 1 - (py - s.h * 0.82) / (s.h * 0.18);
              alpha = Math.min(alpha, Math.max(0, wl));
            }
            const pIdx = (py * s.w + px0) * 4;
            sd[pIdx + 3] = Math.round(sd[pIdx + 3] * alpha);
          }
        }
        sctx.putImageData(sub, 0, 0);
        const key = `menu_ship_${idx}`;
        this.textures.addCanvas(key, sc);
        setLinear(key);
      });

      // C) Extract Foreground Crashing Sea Band (`y: 248..360`) to wash IN FRONT of the flooded ships!
      const waveH = 116;
      const waveY = GAME_HEIGHT - waveH;
      const wc = document.createElement('canvas');
      wc.width = GAME_WIDTH;
      wc.height = waveH;
      const wctx = wc.getContext('2d');
      const wSub = rawCtx.getImageData(0, waveY, GAME_WIDTH, waveH);
      const wd = wSub.data;
      for (let py = 0; py < waveH; py++) {
        const crestFade = Math.min(1, py / 26);
        for (let px0 = 0; px0 < GAME_WIDTH; px0++) {
          wd[(py * GAME_WIDTH + px0) * 4 + 3] = Math.round(255 * crestFade);
        }
      }
      wctx.putImageData(wSub, 0, 0);
      this.textures.addCanvas('menu_fg_waves', wc);
      setLinear('menu_fg_waves');
    }

    // D) Generate High-Detail God of War III Jagged Torn-Blade Blood Swath (NO round polka dots!)
    if (!this.textures.exists('menu_gow3_blood')) {
      const bw = 390;
      const bh = 285;
      const bc = document.createElement('canvas');
      bc.width = bw;
      bc.height = bh;
      const ctx = bc.getContext('2d');

      let seed = 48048;
      const rnd = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      // 1. Jagged Chaos-Blade Polygon Silhouette behind "AETERNA"
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(18, 34);
      for (let x = 24; x <= 355; x += 9) {
        const taper = x > 280 ? ((x - 280) / 75) * 14 : 0;
        const jag = (rnd() - 0.5) * 14;
        ctx.lineTo(x, 30 + taper + jag);
      }
      ctx.lineTo(368, 42); // Sharp upward Chaos-Blade point on right!
      for (let x = 352; x >= 24; x -= 9) {
        const taper = x > 280 ? ((x - 280) / 75) * 18 : 0;
        const jag = (rnd() - 0.5) * 15;
        ctx.lineTo(x, 82 - taper + jag);
      }
      ctx.closePath();

      const bladeGrad = ctx.createLinearGradient(18, 25, 365, 85);
      bladeGrad.addColorStop(0, 'rgba(95, 8, 12, 0.95)');
      bladeGrad.addColorStop(0.35, 'rgba(150, 14, 20, 0.92)');
      bladeGrad.addColorStop(0.75, 'rgba(120, 10, 15, 0.90)');
      bladeGrad.addColorStop(1, 'rgba(195, 24, 28, 0.88)');
      ctx.fillStyle = bladeGrad;
      ctx.fill();
      ctx.restore();

      // 2. Dry-Brush Horizontal Blood Slashes & Ragged Fibrous Edges
      for (let i = 0; i < 290; i++) {
        const t = rnd();
        const bx = 16 + t * 340;
        const by = 56 + (rnd() - 0.5) * (t > 0.78 ? 22 : 46);
        const len = 8 + rnd() * 34;
        const thick = 0.8 + rnd() * 2.8;
        const angle = (rnd() - 0.5) * 0.28;

        const shade = rnd();
        ctx.strokeStyle =
          shade < 0.38
            ? 'rgba(32, 2, 5, 0.85)'
            : shade < 0.76
            ? 'rgba(138, 12, 18, 0.78)'
            : 'rgba(210, 26, 30, 0.68)';
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(angle) * len, by + Math.sin(angle) * len);
        ctx.stroke();
      }

      // 3. Left Blood Spine & Tapered Dripping Trails (matching GoW III left margin!)
      const dripCols = [22, 25, 29, 34, 39, 45, 53, 64, 92, 145, 262];
      dripCols.forEach((dx, idx) => {
        const isLeftSpine = idx < 6;
        const maxLen = isLeftSpine ? 135 + rnd() * 88 : 18 + rnd() * 28;
        const startY = isLeftSpine ? 32 + rnd() * 16 : 72;
        const width = isLeftSpine ? 2.2 + rnd() * 3.2 : 1.0 + rnd() * 1.4;

        const grad = ctx.createLinearGradient(dx, startY, dx, startY + maxLen);
        grad.addColorStop(0, 'rgba(128, 10, 16, 0.94)');
        grad.addColorStop(0.6, 'rgba(78, 5, 9, 0.82)');
        grad.addColorStop(1, 'rgba(35, 2, 5, 0.0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(dx, startY);
        ctx.lineTo(dx + width, startY);
        ctx.lineTo(dx + width * 0.35, startY + maxLen);
        ctx.closePath();
        ctx.fill();
      });

      // 4. Subtle Micro-Mist Spatter (tiny 0.5..1.2px specks, never large circles)
      for (let s = 0; s < 180; s++) {
        const onLeft = rnd() < 0.35;
        const sx = onLeft ? 14 + rnd() * 44 : 18 + rnd() * 355;
        const sy = onLeft ? 24 + rnd() * 215 : 22 + rnd() * 76;
        ctx.fillStyle = rnd() > 0.4 ? 'rgba(175, 18, 24, 0.78)' : 'rgba(48, 4, 8, 0.85)';
        ctx.fillRect(sx, sy, 1 + rnd() * 1.2, 1 + rnd() * 1.2);
      }

      // Dark burnt-iron core behind "AETERNA" letters for dramatic GoW III contrast
      const coreGrad = ctx.createRadialGradient(173, 56, 10, 173, 56, 138);
      coreGrad.addColorStop(0, 'rgba(18, 2, 4, 0.82)');
      coreGrad.addColorStop(0.68, 'rgba(36, 4, 7, 0.44)');
      coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGrad;
      ctx.fillRect(18, 24, 336, 66);

      this.textures.addCanvas('menu_gow3_blood', bc);
      setLinear('menu_gow3_blood');
    }

    // E) Soft radial firelight texture (no hard circle edge!) for flickering ship flames
    if (!this.textures.exists('menu_fire_halo')) {
      const fc = document.createElement('canvas');
      fc.width = 64;
      fc.height = 64;
      const fctx = fc.getContext('2d');
      const fg = fctx.createRadialGradient(32, 32, 2, 32, 32, 32);
      fg.addColorStop(0, 'rgba(255, 150, 40, 0.55)');
      fg.addColorStop(0.45, 'rgba(255, 90, 10, 0.20)');
      fg.addColorStop(1, 'rgba(255, 60, 0, 0)');
      fctx.fillStyle = fg;
      fctx.fillRect(0, 0, 64, 64);
      this.textures.addCanvas('menu_fire_halo', fc);
      setLinear('menu_fire_halo');
    }

    // F) Soft radial cloud-lightning bloom texture (eliminates hard circle edge at bolt origin)
    if (!this.textures.exists('menu_bolt_glow')) {
      const lc = document.createElement('canvas');
      lc.width = 96;
      lc.height = 96;
      const lctx = lc.getContext('2d');
      const lg = lctx.createRadialGradient(48, 48, 2, 48, 48, 48);
      lg.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
      lg.addColorStop(0.35, 'rgba(56, 189, 248, 0.32)');
      lg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      lctx.fillStyle = lg;
      lctx.fillRect(0, 0, 96, 96);
      this.textures.addCanvas('menu_bolt_glow', lc);
      setLinear('menu_bolt_glow');
    }
  }

  getShipCropDefinitions() {
    return [
      // 0: Foreground Left Burning Trireme
      { x: 38, y: 145, w: 194, h: 132, heaveAmp: 3.8, swayAmp: 2.6, rotAmp: 0.048, speed: 1.55, phase: 0.2 },
      // 1: Distant Left Flooded Ship
      { x: 215, y: 205, w: 64, h: 56, heaveAmp: 2.2, swayAmp: 1.5, rotAmp: 0.038, speed: 1.95, phase: 2.1 },
      // 2: Distant Right Flooded Ship
      { x: 366, y: 192, w: 80, h: 70, heaveAmp: 2.5, swayAmp: 1.8, rotAmp: 0.042, speed: 1.75, phase: 3.8 },
      // 3: Foreground Right Burning Trireme
      { x: 434, y: 143, w: 170, h: 135, heaveAmp: 4.1, swayAmp: 2.8, rotAmp: 0.052, speed: 1.42, phase: 1.35 },
    ];
  }

  // =========================================================================
  // 2. SEASCAPE LAYERS: STATIC VOLCANO + TOSSING SHIPS + LIGHTNING + WAVES
  // =========================================================================
  createDynamicSeascape() {
    // Layer 0: Rock-solid Static Sky & Erupting Volcano
    if (this.textures.exists('menu_volcano_static')) {
      this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu_volcano_static').setDepth(0);
    }

    // Layer 1: Dynamic Lightning Sky Flash & Procedural Bolts Graphics
    this.skyFlashRect = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xbae6fd, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1);

    this.boltOriginGlow = this.add
      .image(-200, -200, 'menu_bolt_glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.35)
      .setAlpha(0)
      .setDepth(2);

    this.lightningGfx = this.add.graphics().setDepth(2);

    // Layer 2: Subtle Volcano Crater Magma Pulse
    this.craterGlow = this.add
      .circle(319, 108, 34, 0xff6b00, 0.16)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(2);

    this.tweens.add({
      targets: this.craterGlow,
      alpha: 0.34,
      scaleX: 1.18,
      scaleY: 1.12,
      duration: 1350,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Layer 3: The 4 Independently Rocking, Heaving, Flooded Greek Ships!
    this.ships = [];
    const defs = this.getShipCropDefinitions();
    defs.forEach((d, idx) => {
      const key = `menu_ship_${idx}`;
      if (!this.textures.exists(key)) return;
      const baseX = d.x + d.w * 0.5;
      const baseY = d.y + d.h * 0.76;
      const sprite = this.add
        .image(baseX, baseY, key)
        .setOrigin(0.5, 0.76)
        .setDepth(idx === 0 || idx === 3 ? 4 : 3);

      const fireHalo = this.add
        .image(baseX, baseY - d.h * 0.12, 'menu_fire_halo')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale((d.w / 64) * 0.85)
        .setAlpha(0.35)
        .setDepth(5);

      this.ships.push({
        sprite,
        fireHalo,
        baseX,
        baseY,
        ...d,
      });
    });

    // Layer 5: Foreground Ocean Swell Band + Animated Flooding Wave Crests Over Ship Hulls
    if (this.textures.exists('menu_fg_waves')) {
      this.fgWaves = this.add
        .image(GAME_WIDTH / 2, GAME_HEIGHT - 56, 'menu_fg_waves')
        .setDepth(6);
    }
    this.floodWavesGfx = this.add.graphics().setDepth(7);

    // Layer 6: Diagonal Storm Rain & Rising Volcanic Sparks
    this.rainGfx = this.add.graphics().setDepth(8);
    this.rainStreaks = Array.from({ length: 55 }, () => ({
      x: Phaser.Math.Between(0, GAME_WIDTH),
      y: Phaser.Math.Between(0, GAME_HEIGHT),
      len: Phaser.Math.Between(10, 22),
      speed: Phaser.Math.FloatBetween(260, 390),
      alpha: Phaser.Math.FloatBetween(0.1, 0.26),
    }));

    this.embers = [];
    for (let i = 0; i < 26; i++) {
      const sp = this.add
        .image(
          Phaser.Math.Between(60, GAME_WIDTH - 60),
          Phaser.Math.Between(90, GAME_HEIGHT - 40),
          'vfx_spark'
        )
        .setDepth(8)
        .setTint(i % 2 === 0 ? 0xff7b00 : 0xffd166)
        .setAlpha(Phaser.Math.FloatBetween(0.35, 0.85))
        .setScale(Phaser.Math.FloatBetween(0.45, 0.95));

      this.embers.push({
        sprite: sp,
        vx: Phaser.Math.FloatBetween(-18, 24),
        vy: Phaser.Math.FloatBetween(-48, -20),
        sway: Math.random() * Math.PI * 2,
      });
    }

    // Layer 7: God of War III Dramatic Left & Edge Vignette
    const vignette = this.add.graphics().setDepth(9);
    vignette.fillGradientStyle(0x040508, 0x040508, 0x040508, 0x040508, 0.72, 0.0, 0.78, 0.0);
    vignette.fillRect(0, 0, 280, GAME_HEIGHT);
    vignette.fillGradientStyle(0x040508, 0x040508, 0x040508, 0x040508, 0.0, 0.0, 0.68, 0.68);
    vignette.fillRect(0, GAME_HEIGHT - 56, GAME_WIDTH, 56);
  }

  // =========================================================================
  // 3. PROCEDURAL BRANCHING LIGHTNING GENERATOR
  // =========================================================================
  spawnLightningStrike() {
    // Strike in left storm cell, right storm cell, or flanking volcano clouds
    const cells = [
      { x1: Phaser.Math.Between(95, 225), y1: Phaser.Math.Between(34, 72) },
      { x1: Phaser.Math.Between(415, 555), y1: Phaser.Math.Between(38, 76) },
      { x1: Phaser.Math.Between(225, 275), y1: Phaser.Math.Between(48, 82) },
      { x1: Phaser.Math.Between(375, 425), y1: Phaser.Math.Between(48, 82) },
    ];
    const cell = Phaser.Utils.Array.GetRandom(cells);
    const endX = cell.x1 + Phaser.Math.Between(-38, 38);
    const endY = Phaser.Math.Between(205, 254);

    const buildJaggedSegments = (x0, y0, x1, y1, displace, depth) => {
      if (depth <= 0) {
        return [{ x0, y0, x1, y1 }];
      }
      const mx = (x0 + x1) * 0.5 + (Math.random() - 0.5) * displace;
      const my = (y0 + y1) * 0.5 + (Math.random() - 0.5) * (displace * 0.25);
      return [
        ...buildJaggedSegments(x0, y0, mx, my, displace * 0.55, depth - 1),
        ...buildJaggedSegments(mx, my, x1, y1, displace * 0.55, depth - 1),
      ];
    };

    const trunk = buildJaggedSegments(cell.x1, cell.y1, endX, endY, 46, 4);
    const branches = [];

    // Spawn 4..7 forked secondary lightning branches off trunk nodes
    for (let i = 2; i < trunk.length - 2; i += 2) {
      if (Math.random() < 0.65) {
        const node = trunk[i];
        const dir = Math.random() < 0.5 ? -1 : 1;
        const bx = node.x1 + dir * Phaser.Math.Between(22, 58);
        const by = node.y1 + Phaser.Math.Between(24, 62);
        branches.push(...buildJaggedSegments(node.x1, node.y1, bx, by, 20, 3));
      }
    }

    this.activeBolts.push({
      originX: cell.x1,
      originY: cell.y1,
      hitX: endX,
      hitY: endY,
      trunk,
      branches,
      elapsed: 0,
      duration: Phaser.Math.Between(310, 440),
    });

    // Sky flash pulse
    this.skyFlashRect.setAlpha(0.22);
    this.tweens.add({
      targets: this.skyFlashRect,
      alpha: 0,
      duration: 280,
      ease: 'Quad.easeOut',
    });
  }

  renderActiveLightning(delta) {
    this.lightningGfx.clear();
    if (this.boltOriginGlow) this.boltOriginGlow.setAlpha(0);

    for (let i = this.activeBolts.length - 1; i >= 0; i--) {
      const b = this.activeBolts[i];
      b.elapsed += delta;
      if (b.elapsed >= b.duration) {
        this.activeBolts.splice(i, 1);
        continue;
      }

      // Realistic multi-pulse restrike flicker curve!
      const p = b.elapsed / b.duration;
      let intensity = 1.0;
      if (p < 0.18) intensity = 1.0;
      else if (p < 0.3) intensity = 0.25;
      else if (p < 0.52) intensity = 1.0;
      else intensity = Math.max(0, 1 - (p - 0.52) / 0.48);

      // Soft radial cloud bloom at bolt origin
      if (this.boltOriginGlow) {
        this.boltOriginGlow.setPosition(b.originX, b.originY);
        this.boltOriginGlow.setAlpha(intensity * 0.78);
      }

      // Draw outer electric glow + plasma sheath + white-hot core on trunk
      const strokeSet = (segs, glowW, coreW, alphaScale) => {
        this.lightningGfx.lineStyle(glowW, 0x38bdf8, intensity * 0.3 * alphaScale);
        for (const s of segs) this.lightningGfx.lineBetween(s.x0, s.y0, s.x1, s.y1);

        this.lightningGfx.lineStyle(Math.max(1.5, glowW * 0.45), 0xbae6fd, intensity * 0.72 * alphaScale);
        for (const s of segs) this.lightningGfx.lineBetween(s.x0, s.y0, s.x1, s.y1);

        this.lightningGfx.lineStyle(coreW, 0xffffff, intensity * alphaScale);
        for (const s of segs) this.lightningGfx.lineBetween(s.x0, s.y0, s.x1, s.y1);
      };

      strokeSet(b.trunk, 6, 1.6, 1.0);
      strokeSet(b.branches, 3.2, 1.0, 0.72);
    }
  }

  // =========================================================================
  // 4. GOD OF WAR III BLOOD SPLATTER + "AETERNA" LOGO + LEFT MENU
  // =========================================================================
  createGoW3TitleAndBloodSplatter() {
    // 1. Visceral Crimson Blood Splatter & Dripping Left Spine
    if (this.textures.exists('menu_gow3_blood')) {
      this.add
        .image(8, 8, 'menu_gow3_blood')
        .setOrigin(0, 0)
        .setDepth(12);
    }

    // Subtle forged bronze/omega sword accent behind center of AETERNA
    const emblem = this.add.graphics().setDepth(13);
    emblem.lineStyle(1.5, 0xc98a2c, 0.55);
    emblem.lineBetween(42, 82, 295, 82);
    emblem.fillStyle(0xffe082, 0.75);
    emblem.fillTriangle(168, 79, 174, 82, 168, 85);
    emblem.fillTriangle(180, 79, 174, 82, 180, 85);

    // 2. Deep Chiseled Bevel Shadow Layer behind "AETERNA"
    this.add
      .text(175, 59, 'AETERNA', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '44px',
        fontStyle: '900',
        color: '#160503',
        stroke: '#050202',
        strokeThickness: 7,
        letterSpacing: 3,
      })
      .setOrigin(0.5)
      .setDepth(13);

    // 3. Monumental Metallic Forged Gold "AETERNA" Title
    const mainTitle = this.add
      .text(173, 56, 'AETERNA', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '44px',
        fontStyle: '900',
        color: '#F5B942',
        stroke: '#4A2507',
        strokeThickness: 4,
        letterSpacing: 3,
      })
      .setOrigin(0.5)
      .setDepth(14);

    // Top-lit golden specular gradient across chiseled letters (GoW III style!)
    const grad = mainTitle.context.createLinearGradient(0, 6, 0, 46);
    grad.addColorStop(0, '#FFF6CC');
    grad.addColorStop(0.42, '#F5B942');
    grad.addColorStop(0.78, '#B8731B');
    grad.addColorStop(1, '#FFE082');
    mainTitle.setFill(grad);
    mainTitle.setShadow(0, 3, 'rgba(0,0,0,0.9)', 6, false, true);

    // Bottom-left minimalist prompt matching `(X) = SELECT` in God of War III
    this.add
      .text(28, GAME_HEIGHT - 20, '⏎ ENTER / CLICK  =  SELECCIONAR', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '10.5px',
        fontStyle: '700',
        color: '#E2E8F0',
        stroke: '#05070B',
        strokeThickness: 3,
        letterSpacing: 1,
      })
      .setOrigin(0, 0.5)
      .setDepth(14);
  }

  createGoW3MenuButtons() {
    this.buttons = [];
    const defs = [
      {
        label: () => 'JUGAR',
        action: () => {
          soundManager.playSFX('checkpoint');
          this.cameras.main.fadeOut(360, 6, 7, 12);
          this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start(SCENES.GAME, { levelId: 'prologue' });
          });
        },
      },
      {
        label: () => 'CÓMO JUGAR',
        action: () => {
          soundManager.playSFX('ui_click');
          this.toggleHowToModal(true);
        },
      },
      {
        label: () => `SONIDO: ${soundManager.isMuted() ? 'OFF' : 'ON'}`,
        action: () => {
          soundManager.toggleMute();
          if (!soundManager.isMuted()) {
            soundManager.playSFX('ui_click');
            soundManager.playBGM('menu_theme');
          }
          this.refreshButtonVisuals();
        },
      },
    ];

    const baseX = 56;
    const startY = 112;
    const spacingY = 30;

    defs.forEach((def, idx) => {
      const y = startY + idx * spacingY;
      const container = this.add.container(baseX, y).setDepth(15);

      // Subtle crimson/gold selection glow behind active text
      const glow = this.add.graphics();

      const txt = this.add
        .text(0, 0, def.label(), {
          fontFamily: '"Cinzel", Georgia, serif',
          fontSize: '16px',
          fontStyle: '700',
          color: '#C82328',
          stroke: '#060406',
          strokeThickness: 4,
          letterSpacing: 1.5,
        })
        .setOrigin(0, 0.5);

      txt.setShadow(0, 2, '#000000', 4, true, true);

      const hitZone = this.add
        .zone(85, 0, 195, 26)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerover', () => {
        if (this.howToModalOpen) return;
        if (this.selectedIndex !== idx) {
          this.selectedIndex = idx;
          soundManager.playSFX('ui_click');
          this.refreshButtonVisuals();
        }
      });

      hitZone.on('pointerdown', () => {
        if (this.howToModalOpen) return;
        this.selectedIndex = idx;
        this.refreshButtonVisuals();
        def.action();
      });

      container.add([glow, txt, hitZone]);
      this.buttons.push({ container, glow, txt, def, baseX });
    });

    this.refreshButtonVisuals();
  }

  refreshButtonVisuals() {
    this.buttons.forEach((b, idx) => {
      const selected = idx === this.selectedIndex;
      b.glow.clear();

      if (selected) {
        // Warm GoW III ivory-gold active highlight + subtle blood-ember smear behind
        b.glow.fillStyle(0x7f0d14, 0.42);
        b.glow.fillRoundedRect(-10, -11, 168, 22, 3);
        b.glow.fillStyle(0xe5a93c, 0.85);
        b.glow.fillTriangle(-8, -4, -2, 0, -8, 4);

        b.txt.setText(b.def.label());
        b.txt.setColor('#FFECC4');
        b.txt.setFontSize('17.5px');
        b.container.x = b.baseX + 5;
      } else {
        // Deep Spartan arterial crimson inactive items (matching GoW III LOAD / OPTIONS)
        b.txt.setText(b.def.label());
        b.txt.setColor('#C92228');
        b.txt.setFontSize('15.5px');
        b.container.x = b.baseX;
      }
    });
  }

  // =========================================================================
  // 5. HOW TO PLAY MODAL & INPUTS
  // =========================================================================
  createHowToPlayModal() {
    this.modalContainer = this.add.container(0, 0).setDepth(30).setVisible(false);

    const shade = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x04060b, 0.9)
      .setInteractive();

    const panel = this.add.graphics();
    const px0 = 36;
    const py0 = 22;
    const pw = GAME_WIDTH - 72;
    const ph = GAME_HEIGHT - 44;

    panel.fillStyle(0x0c0e17, 0.98);
    panel.fillRoundedRect(px0, py0, pw, ph, 6);
    panel.lineStyle(2, 0x9e2a2b, 1);
    panel.strokeRoundedRect(px0, py0, pw, ph, 6);
    panel.lineStyle(1, 0xe5a93c, 0.55);
    panel.strokeRoundedRect(px0 + 4, py0 + 4, pw - 8, ph - 8, 4);

    const header = this.add
      .text(GAME_WIDTH / 2, py0 + 20, 'CÓDICE DE GUERRA — CÓMO JUGAR', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '16px',
        fontStyle: '700',
        color: '#FFE082',
      })
      .setOrigin(0.5);

    const leftCol = [
      'CONTROLES DE DRAKON',
      '• [A / D] o [← / →]: Correr',
      '• [W / ESPACIO / ↑]: Salto Variable',
      '• [J] o [Z]: Atacar con Arma Activa',
      '• [S / ↓] + [J / Z] (aire): Golpe',
      '  Descendente Aéreo (rebote táctico)',
      '• [1] / [2]: Lanza / Khopesh (Mundo 2)',
      '• [K] o [X]: Parry Solar (al vencer',
      '  al Jaguar y obtener el Vellocino)',
      '• [E]: Leer Atriles / Hablar',
      '• [P] o [ESC]: Pausar Partida',
    ].join('\n');

    const rightCol = [
      'WALL RUN & JUMP (1 SOLO USO)',
      '• Salta hacia un muro vertical para',
      '  trepar brevemente y pulsa Salto',
      '  para rebotar en diagonal.',
      '• REGLA ESTRICTA: ¡1 solo uso por',
      '  pared! Solo se recarga al tocar el',
      '  SUELO o una PARED OPUESTA.',
      '',
      'ATRILES Y RELIQUIAS PERMANENTES',
      '• Sin Item Box: cada reliquia queda',
      '  siempre activa en su control.',
      '• Consulta Atriles [E] para conocer',
      '  la historia real y cosmovisión.',
    ].join('\n');

    const leftText = this.add.text(px0 + 18, py0 + 44, leftCol, {
      fontFamily: 'monospace',
      fontSize: '10.5px',
      color: '#E2E8F0',
      lineSpacing: 4,
    });

    const rightText = this.add.text(GAME_WIDTH / 2 + 8, py0 + 44, rightCol, {
      fontFamily: 'monospace',
      fontSize: '10.5px',
      color: '#FFE8A3',
      lineSpacing: 4,
    });

    const divider = this.add.graphics();
    divider.lineStyle(1, 0x9e2a2b, 0.55);
    divider.lineBetween(GAME_WIDTH / 2, py0 + 42, GAME_WIDTH / 2, py0 + ph - 44);

    const closeBtnBg = this.add.graphics();
    closeBtnBg.fillStyle(0x8f1118, 0.96);
    closeBtnBg.fillRoundedRect(GAME_WIDTH / 2 - 95, py0 + ph - 34, 190, 24, 4);
    closeBtnBg.lineStyle(1.5, 0xffe082, 1);
    closeBtnBg.strokeRoundedRect(GAME_WIDTH / 2 - 95, py0 + ph - 34, 190, 24, 4);

    const closeBtnTxt = this.add
      .text(GAME_WIDTH / 2, py0 + ph - 22, 'CERRAR [ESC / ENTER]', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);

    const closeZone = this.add
      .zone(GAME_WIDTH / 2, py0 + ph - 22, 190, 24)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    closeZone.on('pointerdown', () => {
      soundManager.playSFX('ui_click');
      this.toggleHowToModal(false);
    });

    this.modalContainer.add([
      shade,
      panel,
      divider,
      header,
      leftText,
      rightText,
      closeBtnBg,
      closeBtnTxt,
      closeZone,
    ]);
  }

  toggleHowToModal(open) {
    this.howToModalOpen = open;
    this.modalContainer.setVisible(open);
  }

  setupKeyboardNavigation() {
    this.input.keyboard.on('keydown', (ev) => {
      if (this.howToModalOpen) {
        if (ev.code === 'Escape' || ev.code === 'Enter' || ev.code === 'Space') {
          soundManager.playSFX('ui_click');
          this.toggleHowToModal(false);
        }
        return;
      }

      if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this.selectedIndex = (this.selectedIndex - 1 + this.buttons.length) % this.buttons.length;
        soundManager.playSFX('ui_click');
        this.refreshButtonVisuals();
      } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        this.selectedIndex = (this.selectedIndex + 1) % this.buttons.length;
        soundManager.playSFX('ui_click');
        this.refreshButtonVisuals();
      } else if (ev.code === 'Enter' || ev.code === 'Space') {
        this.buttons[this.selectedIndex].def.action();
      }
    });
  }

  // =========================================================================
  // 6. REAL-TIME ANIMATION LOOP (SHIPS, FLOODING WAVES, LIGHTNING & RAIN)
  // =========================================================================
  update(time, delta) {
    const t = time / 1000;
    const dt = delta / 1000;

    // 1. Animate the 4 Flooded Burning Ships pitching, rolling, and sinking/rising in waves!
    for (const s of this.ships) {
      const heave = Math.sin(t * s.speed + s.phase) * s.heaveAmp + Math.cos(t * s.speed * 2.1) * 0.9;
      const sway = Math.cos(t * (s.speed * 0.72) + s.phase) * s.swayAmp;
      const roll = Math.sin(t * (s.speed * 0.88) + s.phase + 0.7) * s.rotAmp;

      s.sprite.x = s.baseX + sway;
      s.sprite.y = s.baseY + heave + 2.5; // Submerged into foreground storm wave crest
      s.sprite.rotation = roll;

      if (s.fireHalo) {
        s.fireHalo.x = s.sprite.x;
        s.fireHalo.y = s.sprite.y - s.h * 0.12;
        s.fireHalo.alpha = 0.22 + Math.abs(Math.sin(t * 8.5 + s.phase * 3)) * 0.24;
      }
    }

    // 2. Foreground Ocean Swell & Animated Flooding Wave Foam Sloshing Over Ship Hulls
    if (this.fgWaves) {
      this.fgWaves.y = GAME_HEIGHT - 56 + Math.sin(t * 1.65) * 2.4;
      this.fgWaves.x = GAME_WIDTH / 2 + Math.cos(t * 1.15) * 3.0;
    }

    this.floodWavesGfx.clear();
    for (let band = 0; band < 3; band++) {
      const baseWaveY = 256 + band * 14;
      const speed = (band % 2 === 0 ? 1 : -1) * (1.8 + band * 0.45);
      this.floodWavesGfx.lineStyle(1.5, band === 0 ? 0x94a3b8 : 0x475569, 0.26 - band * 0.05);
      this.floodWavesGfx.beginPath();
      for (let x = 0; x <= GAME_WIDTH; x += 8) {
        const wy =
          baseWaveY +
          Math.sin(x * 0.032 + t * speed) * 3.4 +
          Math.cos(x * 0.07 - t * 2.2) * 1.6;
        if (x === 0) this.floodWavesGfx.moveTo(x, wy);
        else this.floodWavesGfx.lineTo(x, wy);
      }
      this.floodWavesGfx.strokePath();
    }

    // 3. Dynamic Procedural Lightning Strikes
    this.nextBoltTimer -= delta;
    if (this.nextBoltTimer <= 0) {
      this.spawnLightningStrike();
      // Occasional dramatic double-strike across opposite side of volcano!
      if (Math.random() < 0.42) {
        this.time.delayedCall(130, () => {
          if (this.scene.isActive(SCENES.MENU)) this.spawnLightningStrike();
        });
      }
      this.nextBoltTimer = Phaser.Math.Between(1400, 3200);
    }
    this.renderActiveLightning(delta);

    // 4. Diagonal Storm Rain (God of War III Tempest Feel)
    this.rainGfx.clear();
    for (const r of this.rainStreaks) {
      r.x -= r.speed * 0.24 * dt;
      r.y += r.speed * dt;
      if (r.y > GAME_HEIGHT + 16 || r.x < -16) {
        r.y = -12;
        r.x = Phaser.Math.Between(0, GAME_WIDTH + 90);
      }
      this.rainGfx.lineStyle(1, 0xcbd5e1, r.alpha);
      this.rainGfx.lineBetween(r.x, r.y, r.x - r.len * 0.24, r.y + r.len);
    }

    // 5. Volcanic Sparks & Embers
    for (const e of this.embers) {
      e.sway += dt * 2.8;
      e.sprite.x += (e.vx + Math.sin(e.sway) * 14) * dt;
      e.sprite.y += e.vy * dt;
      if (e.sprite.y < 30) {
        e.sprite.y = Phaser.Math.Between(210, 275);
        e.sprite.x = Phaser.Math.Between(70, GAME_WIDTH - 70);
      }
    }
  }
}

export default MenuScene;
