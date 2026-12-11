import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, RENDER_SCALE, SCENES, versionedAssetUrl } from '../config/constants.js';
import { PROLOGUE_SLIDES, MENU_COVER_GIF } from '../config/prologueData.js';
import { PixelArtFactory } from '../graphics/PixelArtFactory.js';
import soundManager from '../systems/SoundManager.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  preload() {
    this.cameras.main.setBackgroundColor('#070A10');
    this.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);

    // Loading frame UI
    const barW = 280;
    const barH = 14;
    const bx = (GAME_WIDTH - barW) / 2;
    const by = GAME_HEIGHT / 2 + 12;

    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 22, 'FORJANDO EL CÓDICE DE ORICALCO (32-BIT)...', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '13px',
        color: '#E5A93C',
        letterSpacing: 2,
      })
      .setOrigin(0.5);

    const border = this.add.graphics();
    border.lineStyle(2, 0xe5a93c, 0.9);
    border.strokeRect(bx - 2, by - 2, barW + 4, barH + 4);

    const fill = this.add.graphics();

    this.load.on('progress', (val) => {
      fill.clear();
      fill.fillStyle(0xe5a93c, 1);
      fill.fillRect(bx, by, Math.floor(barW * val), barH);
    });

    // Preload static frame source of PortadaJuego.gif for dynamic MenuScene seascape compositing
    this.load.image('portada_static_src', MENU_COVER_GIF);

    // Preload all 6 Prologue illustrations so browser cache & Phaser texture cache have them ready
    for (const slide of PROLOGUE_SLIDES) {
      this.load.image(slide.key, slide.src);
    }

    // -----------------------------------------------------------------------
    // 32-BIT HD DRAKON SPRITESHEETS (144x112 per frame, 44 frames — exact user designs!)
    // -----------------------------------------------------------------------
    this.load.spritesheet('drakon_soldier', versionedAssetUrl('./assets/32bit/sprites/drakon_soldier.png'), {
      frameWidth: 144,
      frameHeight: 112,
    });
    this.load.spritesheet('drakon_base', versionedAssetUrl('./assets/32bit/sprites/drakon_base.png'), {
      frameWidth: 144,
      frameHeight: 112,
    });
    this.load.spritesheet('drakon_fleece', versionedAssetUrl('./assets/32bit/sprites/drakon_fleece.png'), {
      frameWidth: 144,
      frameHeight: 112,
    });

    // -----------------------------------------------------------------------
    // 32-BIT HD ARKHON HYPERION (6 frames, 144x128) & ATLANTEAN MONOLITH (2 frames, 128x224)
    // -----------------------------------------------------------------------
    this.load.spritesheet('npc_hyperion', versionedAssetUrl('./assets/32bit/sprites/npc_hyperion.png'), {
      frameWidth: 144,
      frameHeight: 128,
    });
    this.load.spritesheet('prop_monolith_32bit', versionedAssetUrl('./assets/32bit/sprites/prop_monolith_32bit.png'), {
      frameWidth: 128,
      frameHeight: 224,
    });

    // -----------------------------------------------------------------------
    // 32-BIT HD JAGUAR GUARDIAN BOSS (46 frames + Tail Orbs + Waves + Fleece Drop) & ENEMIES
    // -----------------------------------------------------------------------
    this.load.spritesheet('boss_jaguar', versionedAssetUrl('./assets/32bit/sprites/boss_jaguar.png'), {
      frameWidth: 224,
      frameHeight: 144,
    });
    this.load.spritesheet('proj_jaguar_orb', versionedAssetUrl('./assets/32bit/sprites/proj_jaguar_orb.png'), {
      frameWidth: 48,
      frameHeight: 48,
    });
    this.load.spritesheet('proj_jaguar_wave', versionedAssetUrl('./assets/32bit/sprites/proj_jaguar_wave.png'), {
      frameWidth: 96,
      frameHeight: 64,
    });
    this.load.spritesheet('item_golden_fleece', versionedAssetUrl('./assets/32bit/sprites/item_golden_fleece.png'), {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('enemy_bat', versionedAssetUrl('./assets/32bit/sprites/enemy_bat.png'), {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('enemy_spider', versionedAssetUrl('./assets/32bit/sprites/enemy_spider.png'), {
      frameWidth: 72,
      frameHeight: 56,
    });
    this.load.spritesheet('enemy_sentinel', versionedAssetUrl('./assets/32bit/sprites/enemy_sentinel.png'), {
      frameWidth: 96,
      frameHeight: 96,
    });
    this.load.spritesheet('enemy_guardian', versionedAssetUrl('./assets/32bit/sprites/enemy_guardian.png'), {
      frameWidth: 96,
      frameHeight: 96,
    });

    // -----------------------------------------------------------------------
    // 32-BIT MULTI-LAYER PARALLAX STAGE BACKGROUNDS (1024x720 seamless X)
    // -----------------------------------------------------------------------
    const bgKeys = [
      'bg_cave_far',
      'bg_conduits_far',
      'bg_megalith_mid',
      'bg_crystals_near',
      'bg_fg_overhang',
      'bg_archive_far',
      'bg_archive_mid',
      'bg_boss_far',
      'bg_boss_mid',
      'bg_alex_sky',
      'bg_alex_city',
      'bg_alex_mid',
      'bg_alex_near',
    ];
    for (const k of bgKeys) {
      this.load.image(k, versionedAssetUrl(`./assets/32bit/backgrounds/${k}.png`));
    }

    // -----------------------------------------------------------------------
    // 32-BIT STAGE TILES (64x64 normal-mapped pixel art)
    // -----------------------------------------------------------------------
    const tileKeys = [
      'tile_moss_top',
      'tile_cave_rock',
      'tile_cave_rock_b',
      'tile_wall_grip',
      'tile_megalith_top',
      'tile_megalith_fill',
      'tile_megalith_fill_b',
      'tile_megalith_wall',
      'tile_spikes_up',
      'tile_spikes_down',
      'tile_alex_top',
      'tile_alex_fill',
    ];
    for (const k of tileKeys) {
      this.load.image(k, versionedAssetUrl(`./assets/32bit/tiles/${k}.png`));
    }

    // -----------------------------------------------------------------------
    // 32-BIT CHARACTER PORTRAITS (96x96 directly from Drakon's exact art + Jaguar + Hyperion)
    // -----------------------------------------------------------------------
    this.load.image('hud_icon_drakon', versionedAssetUrl('./assets/32bit/portraits/portrait_drakon_soldier.png'));
    this.load.image('hud_portrait_drakon', versionedAssetUrl('./assets/32bit/portraits/portrait_drakon_soldier.png'));
    this.load.image('hud_icon_drakon_fierce', versionedAssetUrl('./assets/32bit/portraits/portrait_drakon_soldier_fierce.png'));
    this.load.image('hud_portrait_drakon_fierce', versionedAssetUrl('./assets/32bit/portraits/portrait_drakon_soldier_fierce.png'));
    this.load.image('hud_portrait_drakon_base', versionedAssetUrl('./assets/32bit/portraits/portrait_drakon_base.png'));
    this.load.image('hud_portrait_drakon_base_fierce', versionedAssetUrl('./assets/32bit/portraits/portrait_drakon_base_fierce.png'));
    this.load.image('hud_portrait_drakon_fleece', versionedAssetUrl('./assets/32bit/portraits/portrait_drakon_fleece.png'));
    this.load.image('hud_portrait_drakon_fleece_fierce', versionedAssetUrl('./assets/32bit/portraits/portrait_drakon_fleece_fierce.png'));
    this.load.image('hud_portrait_jaguar', versionedAssetUrl('./assets/32bit/portraits/portrait_jaguar.png'));

    // Keep prologue & Hyperion external portraits
    this.load.image('portrait_src_drakon_calm', versionedAssetUrl('./assets/portraits/drakon_calm.png'));
    this.load.image('portrait_src_drakon_fierce', versionedAssetUrl('./assets/portraits/drakon_fierce.png'));
    this.load.image('portrait_src_hyperion', versionedAssetUrl('./assets/portraits/hyperion.png'));

    // Preload 100% original copyright-free Golden Fleece Parry SFX (`1,128.000 ms` exact)
    this.load.audio('sfx_parry_success', versionedAssetUrl('./assets/audio/sfx/parry_vellocino_aeterna.wav'));

    // Enqueue any user-provided audio files discovered in `assets/audio/`
    soundManager.queuePhaserLoads(this);

    this.events.once('shutdown', () => {
      title.destroy();
      border.destroy();
      fill.destroy();
    });
  }

  create() {
    soundManager.bindScene(this);

    // Keep prologue & menu backdrop textures smooth in WebGL while gameplay stays crisp pixel art
    if (this.textures.exists('portada_static_src')) {
      this.textures.get('portada_static_src').setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    for (const slide of PROLOGUE_SLIDES) {
      if (this.textures.exists(slide.key)) {
        this.textures.get(slide.key).setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
    }

    // Build crisp multi-step downsampled textures for HUD icon & Dialogue portraits
    this.prepareCharacterPortraits();

    // Generate all 16-bit Pixel Art spritesheets, tiles, HUD portraits & parallax layers
    PixelArtFactory.generateAll(this);

    // Initialize shared run registry
    this.registry.set('score', 0);
    this.registry.set('dracmas', 0);
    this.registry.set('collectedPlanchas', []);

    this.scene.start(SCENES.MENU);
  }

  /**
   * Produces razor-sharp downsampled canvas textures from the 275x275 character portraits
   * using progressive 2x step-down sampling so lines, eyes, helmet bevels, Orichalcum veins,
   * and Greek meander robes read cleanly at HUD (38px), Banner (56px), and Prologue (72px) sizes.
   */
  prepareCharacterPortraits() {
    const buildSteppedCanvas = (srcImg, sx, sy, sw, sh, targetSize) => {
      let curW = sw;
      let curH = sh;
      let curCanvas = document.createElement('canvas');
      curCanvas.width = curW;
      curCanvas.height = curH;
      let curCtx = curCanvas.getContext('2d');
      curCtx.imageSmoothingEnabled = true;
      curCtx.imageSmoothingQuality = 'high';
      curCtx.drawImage(srcImg, sx, sy, sw, sh, 0, 0, curW, curH);

      while (curW * 0.5 > targetSize) {
        const nextW = Math.max(targetSize, Math.round(curW * 0.5));
        const nextH = Math.max(targetSize, Math.round(curH * 0.5));
        const stepCanvas = document.createElement('canvas');
        stepCanvas.width = nextW;
        stepCanvas.height = nextH;
        const stepCtx = stepCanvas.getContext('2d');
        stepCtx.imageSmoothingEnabled = true;
        stepCtx.imageSmoothingQuality = 'high';
        stepCtx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
        curCanvas = stepCanvas;
        curW = nextW;
        curH = nextH;
      }

      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = targetSize;
      finalCanvas.height = targetSize;
      const finalCtx = finalCanvas.getContext('2d');
      finalCtx.imageSmoothingEnabled = true;
      finalCtx.imageSmoothingQuality = 'high';
      finalCtx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, targetSize, targetSize);
      return finalCanvas;
    };

    const registerPortraitSet = (srcKey, iconKey, bannerKey, prologueKey, iconCrop = null) => {
      if (!this.textures.exists(srcKey)) return;
      const srcImg = this.textures.get(srcKey).getSourceImage();
      if (!srcImg || !srcImg.width) return;

      const w = srcImg.width;
      const h = srcImg.height;

      if (iconKey && !this.textures.exists(iconKey)) {
        const c = iconCrop || { x: 0, y: 0, w, h };
        const iconCanvas = buildSteppedCanvas(srcImg, c.x, c.y, c.w, c.h, 76);
        this.textures.addCanvas(iconKey, iconCanvas);
      }

      if (bannerKey && !this.textures.exists(bannerKey)) {
        const bannerCanvas = buildSteppedCanvas(srcImg, 0, 0, w, h, 112);
        this.textures.addCanvas(bannerKey, bannerCanvas);
      }

      if (prologueKey && !this.textures.exists(prologueKey)) {
        const prolCanvas = buildSteppedCanvas(srcImg, 0, 0, w, h, 144);
        this.textures.addCanvas(prologueKey, prolCanvas);
      }
    };

    // Heroic bust focus for top-left 38x38 HUD player icon (crest, helmet, eyes, brooch & shoulder scars)
    registerPortraitSet(
      'portrait_src_drakon_calm',
      'hud_icon_drakon',
      'hud_portrait_drakon',
      'prologue_portrait_drakon',
      { x: 20, y: 2, w: 238, h: 238 }
    );

    registerPortraitSet(
      'portrait_src_drakon_fierce',
      'hud_icon_drakon_fierce',
      'hud_portrait_drakon_fierce',
      'prologue_portrait_drakon_fierce',
      { x: 14, y: 2, w: 242, h: 242 }
    );

    registerPortraitSet(
      'portrait_src_hyperion',
      null,
      'hud_portrait_hyperion',
      'prologue_portrait_hyperion'
    );
  }
}

export default BootScene;
