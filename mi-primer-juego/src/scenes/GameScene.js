import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  RENDER_SCALE,
  RENDER_WIDTH,
  RENDER_HEIGHT,
  TILE_SIZE,
  SCENES,
  PLAYER_CONFIG,
  RELICS,
  APPEARANCES,
} from '../config/constants.js';
import { getLecternById } from '../config/lecternsData.js';
import { HYPERION_TRANSITION_START_INDEX } from '../config/prologueData.js';
import { buildProloguePlayableData } from '../levels/ProloguePlayableData.js';
import { buildLevel1_1Data } from '../levels/Level1_1Data.js';
import { buildLevel1_2Data } from '../levels/Level1_2Data.js';
import { buildLevel1_3BossData } from '../levels/Level1_3BossData.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { JaguarBoss } from '../entities/JaguarBoss.js';
import { Projectile } from '../entities/Projectile.js';
import soundManager from '../systems/SoundManager.js';

const TILE_KEY_MAP = {
  1: 'tile_moss_top',
  2: 'tile_cave_rock',
  3: 'tile_wall_grip',
  4: 'tile_megalith_top',
  5: 'tile_megalith_fill',
  6: 'tile_megalith_wall',
  7: 'tile_spikes_up',
  8: 'tile_spikes_down',
  9: 'tile_alex_top',
  10: 'tile_alex_fill',
};

export class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENES.GAME);
  }

  init(data) {
    this.currentLevelId = (data && data.levelId) || '1-1';
  }

  create() {
    soundManager.bindScene(this);

    // Ensure HTML background layers from Menu / Legacy Prologue are hidden during gameplay
    const menuBg = document.getElementById('menu-bg-layer');
    const prolBg = document.getElementById('prologue-bg-layer');
    if (menuBg) menuBg.classList.remove('active');
    if (prolBg) prolBg.classList.remove('active');

    this.cameras.main.setBackgroundColor('#0A0D14');
    this.cameras.main.setZoom(RENDER_SCALE);
    this.physics.world.gravity.y = PLAYER_CONFIG.GRAVITY_Y;
    if (this.physics.world.isPaused) {
      this.physics.world.resume();
    }

    // Load level definition dynamically ('prologue' | '1-1' | '1-2' | '1-3')
    if (this.currentLevelId === 'prologue') {
      this.levelData = buildProloguePlayableData();
    } else if (this.currentLevelId === '1-2') {
      this.levelData = buildLevel1_2Data();
    } else if (this.currentLevelId === '1-3') {
      this.levelData = buildLevel1_3BossData();
    } else {
      this.levelData = buildLevel1_1Data();
    }

    this.physics.world.setBounds(0, 0, this.levelData.width, this.levelData.height + 96);
    this.cameras.main.setBounds(0, 0, this.levelData.width, this.levelData.height);

    // Runtime state
    this.levelCompleted = false;
    this.respawning = false;
    this.lecternModalOpen = false;
    this.lecternCloseGuardMs = 0;
    this.hitstopRemainingMs = 0;
    this.checkpointPos = {
      x: this.levelData.playerSpawn.x,
      y: this.levelData.playerSpawn.y,
    };
    this.activatedCheckpoints = new Set();
    this.levelPlanchasCount = 0;
    this.maxLevelPlanchas = (this.levelData.planchas || []).length;

    // Prologue & Boss state
    this.fallenDiscoveryTriggered = false;
    this.survivorTalked = false;
    this.monolithTriggered = false;
    this.monolithDialogueActive = false;
    this.bossFightStarted = false;
    this.bossArenaBarriers = [];
    this.jaguarBoss = null;
    this.fleeceRewardSprite = null;

    // Build visual & physics world layers
    this.createParallaxBackground();
    this.createAmbientSpores();
    this.buildTileWorld();
    this.buildDecorationsAndLighting();
    this.buildTutorialPlaques();
    this.buildGatesAndBridges();
    this.buildInteractivePropsAndItems();
    this.buildLecterns();
    this.buildPrologueElements();

    // Determine Drakon's exact narrative appearance for this stage!
    const hasFleece = Boolean(this.registry.get('hasGoldenFleece'));
    const stageAppearance = this.levelData.isPrologue
      ? APPEARANCES.SOLDIER
      : hasFleece
        ? APPEARANCES.FLEECE
        : APPEARANCES.BASE;

    // Create Captain Drakon
    this.player = new Player(
      this,
      this.levelData.playerSpawn.x,
      this.levelData.playerSpawn.y,
      {
        appearance: stageAppearance,
        hasGoldenFleece: !this.levelData.isPrologue && hasFleece,
      }
    );

    // Create Enemies, Boss, Stalactites & Projectiles
    this.enemiesGroup = this.physics.add.group({ runChildUpdate: false });
    this.projectilesGroup = this.physics.add.group({ runChildUpdate: false });
    this.stalactitesGroup = this.physics.add.group({ runChildUpdate: false });
    this.bossWavesGroup = this.physics.add.group({ runChildUpdate: false });
    this.spawnLevelEnemies();
    this.buildBossArena();

    // Register Colliders & Overlaps
    this.setupPhysicsInteractions();

    // Camera follow
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12, 0, 12);
    this.cameras.main.fadeIn(360, 8, 10, 16);

    // Pause shortcut (`P` or `ESC`) & Prologue Skip (`TAB`)
    this.pauseKeyP = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.pauseKeyEsc = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.skipPrologueKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);

    // Listen for Lectern Modal close from HUDScene
    const onLecternClosed = () => {
      this.lecternModalOpen = false;
      this.lecternCloseGuardMs = 220; // Prevent same-frame ESC from opening PauseScene!
      if (this.physics && this.physics.world && this.physics.world.isPaused && !this.levelCompleted) {
        this.physics.world.resume();
      }
    };
    this.game.events.on('lectern-closed', onLecternClosed);

    // Launch parallel HUDScene
    if (!this.scene.isActive(SCENES.HUD)) {
      this.scene.launch(SCENES.HUD);
    }
    this.time.delayedCall(30, () => this.broadcastFullHUD(false));

    // Level intro banner
    const introPortrait = this.levelData.isPrologue
      ? 'hud_portrait_drakon'
      : hasFleece
        ? 'hud_portrait_drakon_fleece'
        : 'hud_portrait_drakon_base';
    this.time.delayedCall(260, () => {
      this.game.events.emit('hud-banner', {
        speaker: this.levelData.subtitle.toUpperCase(),
        text: this.levelData.name,
        portraitKey: introPortrait,
        durationMs: 2800,
      });
    });

    soundManager.playBGM(this.levelData.isPrologue ? 'prologue_theme' : 'level1_tayos');

    // Expose non-intrusive debug/testing bridge on window for automated verification
    window.__AETERNA_DEBUG__ = {
      loadLevel: (id) => this.scene.restart({ levelId: id }),
      setAppearance: (variant) => {
        if (this.player) this.player.setAppearance(variant);
      },
      grantFleece: () => {
        if (this.player) this.player.grantGoldenFleece();
      },
      playAnim: (suffix) => {
        if (this.player) this.player.play(this.player.animKey(suffix), true);
      },
      defeatBoss: () => {
        if (this.jaguarBoss && !this.jaguarBoss.isDefeated) {
          this.jaguarBoss.hp = 0;
          this.jaguarBoss.triggerNobleSubmission();
        }
      },
      triggerBossFight: () => {
        if (this.levelData.bossArena && !this.bossFightStarted) {
          this.player.setPosition(this.levelData.bossArena.triggerX + 36, this.levelData.bossArena.floorY - 24);
          this.startJaguarBossFight();
        }
      },
      forceJaguarAttack: (attackName) => {
        if (this.jaguarBoss && !this.jaguarBoss.isDefeated) {
          this.jaguarBoss.forceAttack(attackName, this.player);
        }
      },
      openFirstLectern: () => {
        if (this.lecterns && this.lecterns.length > 0) {
          this.openLectern(this.lecterns[0]);
        }
      },
      getState: () => ({
        levelId: this.currentLevelId,
        appearance: this.player ? this.player.appearance : null,
        hasGoldenFleece: this.player ? this.player.hasGoldenFleece : false,
        bossHP: this.jaguarBoss ? this.jaguarBoss.hp : null,
        bossState: this.jaguarBoss ? this.jaguarBoss.state : null,
        lecternOpen: this.lecternModalOpen,
      }),
    };

    this.events.once('shutdown', () => {
      this.game.events.off('lectern-closed', onLecternClosed);
      if (this.physics && this.physics.world && this.physics.world.isPaused) {
        this.physics.world.resume();
      }
    });
  }

  // =========================================================================
  // WORLD CONSTRUCTION
  // =========================================================================
  createParallaxBackground() {
    const biome = this.levelData.biome || (this.currentLevelId === '1-2' ? 'archive' : 'coangos');

    let farKey = 'bg_cave_far';
    let conduitsKey = 'bg_conduits_far';
    let midKey = 'bg_megalith_mid';
    let nearKey = 'bg_crystals_near';
    let conduitsAlpha = 0.88;
    let midAlpha = 0.88;
    let nearAlpha = 0.86;

    if (biome === 'alexandria') {
      farKey = 'bg_alex_sky';
      conduitsKey = 'bg_alex_city';
      midKey = 'bg_alex_mid';
      nearKey = 'bg_alex_near';
      conduitsAlpha = 0.96;
      midAlpha = 0.92;
      nearAlpha = 0.72;
    } else if (biome === 'jaguar_sanctuary') {
      farKey = 'bg_boss_far';
      conduitsKey = 'bg_conduits_far';
      midKey = 'bg_boss_mid';
      nearKey = 'bg_crystals_near';
      conduitsAlpha = 0.52;
      midAlpha = 0.94;
      nearAlpha = 0.68;
    } else if (biome === 'archive') {
      farKey = 'bg_archive_far';
      midKey = 'bg_archive_mid';
      conduitsAlpha = 0.85;
      midAlpha = 0.94;
      nearAlpha = 0.62;
    }

    // 32-Bit HD Camera (1280x720, zoom=2): scrollFactor(0) top-left maps to (GAME_WIDTH/2, GAME_HEIGHT/2)
    const sx0 = (RENDER_WIDTH - GAME_WIDTH) / 2;
    const sy0 = (RENDER_HEIGHT - GAME_HEIGHT) / 2;
    const invScale = 1 / RENDER_SCALE;

    // Layer 0: Deep Atmospheric Far Horizon / Vault (1024x720 32-bit seamless X)
    this.bgFar = this.add
      .tileSprite(sx0, sy0, RENDER_WIDTH, RENDER_HEIGHT, farKey)
      .setOrigin(0, 0)
      .setScale(invScale)
      .setScrollFactor(0)
      .setDepth(0);

    // Layer 1: Secondary Mid-Far Architecture / Cityscape / Conduits
    this.bgConduits = this.add
      .tileSprite(sx0, sy0, RENDER_WIDTH, RENDER_HEIGHT, conduitsKey)
      .setOrigin(0, 0)
      .setScale(invScale)
      .setScrollFactor(0)
      .setDepth(1)
      .setAlpha(conduitsAlpha);

    // Layer 2: Biome-Specific Columns / Serapeum / Archive / Sanctuary
    this.bgMid = this.add
      .tileSprite(sx0, sy0, RENDER_WIDTH, RENDER_HEIGHT, midKey)
      .setOrigin(0, 0)
      .setScale(invScale)
      .setScrollFactor(0)
      .setDepth(2)
      .setAlpha(midAlpha);

    // Layer 3: Closer Framing Trusses / Ember Pillars / Crystal Grottos
    this.bgNear = this.add
      .tileSprite(sx0, sy0, RENDER_WIDTH, RENDER_HEIGHT, nearKey)
      .setOrigin(0, 0)
      .setScale(invScale)
      .setScrollFactor(0)
      .setDepth(3)
      .setAlpha(nearAlpha);

    // Layer 4: Extreme Foreground Ceiling Silhouette Overhang (fast 1.16x depth cue)
    this.bgFgOverhang = this.add
      .tileSprite(sx0, sy0, RENDER_WIDTH, RENDER_HEIGHT, 'bg_fg_overhang')
      .setOrigin(0, 0)
      .setScale(invScale)
      .setScrollFactor(0)
      .setDepth(27)
      .setAlpha(biome === 'alexandria' ? 0.25 : 0.42);
  }

  createAmbientSpores() {
    this.ambientSpores = [];
    const isAlex = this.levelData.biome === 'alexandria';
    const count = isAlex ? 36 : 28;
    const sx0 = (RENDER_WIDTH - GAME_WIDTH) / 2;
    const sy0 = (RENDER_HEIGHT - GAME_HEIGHT) / 2;
    for (let i = 0; i < count; i++) {
      const isNear = i % 4 === 0;
      const key = isAlex ? 'vfx_spark' : i % 3 === 0 ? 'vfx_spark' : 'vfx_spore';
      const s = this.add
        .image(
          Phaser.Math.Between(sx0, sx0 + GAME_WIDTH),
          Phaser.Math.Between(sy0, sy0 + GAME_HEIGHT),
          key
        )
        .setScrollFactor(0)
        .setDepth(isNear ? 25 : 4)
        .setAlpha(isNear ? Phaser.Math.FloatBetween(0.38, 0.72) : Phaser.Math.FloatBetween(0.22, 0.48))
        .setScale(isNear ? Phaser.Math.FloatBetween(0.65, 1.05) : Phaser.Math.FloatBetween(0.4, 0.72));
      if (isAlex) {
        s.setTint(i % 2 === 0 ? 0xff7b00 : 0xffd166);
      }
      this.ambientSpores.push({
        sprite: s,
        vx: isAlex
          ? Phaser.Math.FloatBetween(-26, -6)
          : Phaser.Math.FloatBetween(-9, 9) * (isNear ? 1.4 : 0.7),
        vy: isAlex
          ? Phaser.Math.FloatBetween(-42, -16)
          : Phaser.Math.FloatBetween(-15, -5) * (isNear ? 1.3 : 0.8),
      });
    }
  }

  buildTileWorld() {
    this.solidTiles = this.physics.add.staticGroup();
    this.spikeTiles = this.physics.add.staticGroup();
    const trimGfx = this.add.graphics().setDepth(11);

    const grid = this.levelData.grid;
    const isSolid = (r, c) => {
      if (r < 0 || r >= this.levelData.rows || c < 0 || c >= this.levelData.cols) return false;
      const v = grid[r][c];
      return (v >= 1 && v <= 6) || v === 9 || v === 10;
    };

    for (let r = 0; r < this.levelData.rows; r++) {
      for (let c = 0; c < this.levelData.cols; c++) {
        const code = grid[r][c];
        if (!code) continue;

        const wx = c * TILE_SIZE + TILE_SIZE / 2;
        const wy = r * TILE_SIZE + TILE_SIZE / 2;
        let texKey = TILE_KEY_MAP[code];

        // Alternate solid fill tiles with recessed glowing Orichalcum circuitry shafts (X2 architectural depth!)
        if (code === 2 && c % 4 === 2) {
          texKey = 'tile_cave_rock_b';
        } else if (code === 5 && c % 4 === 2) {
          texKey = 'tile_megalith_fill_b';
        }

        if (code === 7 || code === 8) {
          // 32-Bit 64x64 Spikes rendered at 0.5x scale -> 32x32 world slot, forgiving inner hitbox
          const spike = this.spikeTiles
            .create(wx, wy, texKey)
            .setScale(1 / RENDER_SCALE)
            .refreshBody()
            .setDepth(10);
          spike.body.setSize(22, 13, false);
          spike.body.setOffset(5, code === 7 ? 17 : 2);
        } else {
          // 32-Bit 64x64 Stage Tile rendered at 0.5x scale -> exact 32x32 world collision box!
          this.solidTiles
            .create(wx, wy, texKey)
            .setScale(1 / RENDER_SCALE)
            .refreshBody()
            .setDepth(10);

          const hasAbove = isSolid(r - 1, c);
          const hasBelow = isSolid(r + 1, c);
          const hasLeft = isSolid(r, c - 1);
          const hasRight = isSolid(r, c + 1);

          // Sculpted bronze corner clamps gripping exposed top ledge edges!
          if ((code === 1 || code === 4) && !hasAbove) {
            if (!hasLeft && hasRight) {
              this.add.image(c * TILE_SIZE + 8, r * TILE_SIZE + 8, 'deco_ledge_clamp').setDepth(11);
            } else if (!hasRight && hasLeft) {
              this.add
                .image((c + 1) * TILE_SIZE - 8, r * TILE_SIZE + 8, 'deco_ledge_clamp')
                .setFlipX(true)
                .setDepth(11);
            }
          }

          // Crisp under-bevel & hanging bronze catenary cable under floating platform undersides
          if (!hasBelow) {
            const x0 = c * TILE_SIZE;
            const yBot = (r + 1) * TILE_SIZE;
            trimGfx.fillStyle(0x070a10, 0.95);
            trimGfx.fillRect(x0, yBot - 2, TILE_SIZE, 2);
            trimGfx.fillStyle(code >= 4 ? 0x9e6218 : 0x2d4a5e, 0.9);
            trimGfx.fillRect(x0 + 1, yBot - 4, TILE_SIZE - 2, 2);

            // Hang a curved bronze chain / vine loop across adjacent exposed underside tiles
            if (hasRight && !isSolid(r + 1, c + 1) && (c + r) % 3 === 0) {
              const span = TILE_SIZE;
              for (let s = 0; s <= span; s += 2) {
                const t = s / span;
                const sag = Math.round(Math.sin(t * Math.PI) * 9);
                trimGfx.fillStyle(0x070a10, 0.9);
                trimGfx.fillRect(x0 + TILE_SIZE / 2 + s, yBot + sag + 1, 2, 2);
                trimGfx.fillStyle(code >= 4 ? 0xc98a2c : 0x2d6a4f, 0.95);
                trimGfx.fillRect(x0 + TILE_SIZE / 2 + s, yBot + sag, 2, 2);
              }
            }
          }
        }
      }
    }
  }

  isSolidWorldPoint(worldX, worldY) {
    const col = Math.floor(worldX / TILE_SIZE);
    const row = Math.floor(worldY / TILE_SIZE);
    if (row < 0 || row >= this.levelData.rows || col < 0 || col >= this.levelData.cols) {
      return false;
    }
    const code = this.levelData.grid[row][col];
    return (code >= 1 && code <= 6) || code === 9 || code === 10;
  }

  buildDecorationsAndLighting() {
    const glowGfx = this.add.graphics().setDepth(5);

    for (const dec of this.levelData.decorations) {
      this.add.image(dec.x, dec.y, dec.key).setDepth(7);

      const isBrazier = dec.key === 'tile_brazier';
      const color = isBrazier ? 0xe5a93c : 0x00f5d4;
      glowGfx.fillStyle(color, 0.11);
      glowGfx.fillCircle(dec.x, dec.y - 4, 46);
      glowGfx.fillStyle(color, 0.2);
      glowGfx.fillCircle(dec.x, dec.y - 4, 22);
    }
  }

  buildTutorialPlaques() {
    for (const sign of this.levelData.tutorialSigns || []) {
      const box = this.add.graphics().setDepth(6);
      const padX = 8;
      const txt = this.add
        .text(sign.x, sign.y, sign.text, {
          fontFamily: 'monospace',
          fontSize: '9.5px',
          color: '#FFE8A3',
          align: 'center',
          lineSpacing: 3,
        })
        .setOrigin(0.5)
        .setDepth(7);

      const b = txt.getBounds();
      box.fillStyle(0x090d16, 0.78);
      box.fillRoundedRect(b.x - padX, b.y - 5, b.width + padX * 2, b.height + 10, 4);
      box.lineStyle(1, 0xe5a93c, 0.65);
      box.strokeRoundedRect(b.x - padX, b.y - 5, b.width + padX * 2, b.height + 10, 4);
    }
  }

  buildGatesAndBridges() {
    this.gateRegistry = new Map();
    this.barrierGroup = this.physics.add.staticGroup();

    for (const g of this.levelData.gates || []) {
      const barriers = [];
      for (const bt of g.barrierTiles) {
        const bx = bt.c * TILE_SIZE + TILE_SIZE / 2;
        const by = bt.r * TILE_SIZE + TILE_SIZE / 2;
        const tile = this.barrierGroup.create(bx, by, 'tile_barrier').setDepth(12);
        barriers.push(tile);
      }
      this.gateRegistry.set(g.gateId, {
        unlocked: false,
        barriers,
        bridgeTiles: g.bridgeTiles || [],
      });
    }
  }

  unlockGate(gateId) {
    const entry = this.gateRegistry.get(gateId);
    if (!entry || entry.unlocked) return;
    entry.unlocked = true;

    soundManager.playSFX('checkpoint');
    this.cameras.main.flash(320, 229, 169, 60, true);

    // Dissolve energy barriers
    for (const bar of entry.barriers) {
      this.spawnParticleBurst(bar.x, bar.y, 'vfx_spark', 6, { speed: 90, lifespan: 350 });
      bar.destroy();
    }

    // Materialize Golden Orichalcum Bridge tiles across chasm!
    for (const bt of entry.bridgeTiles) {
      this.levelData.grid[bt.r][bt.c] = 4;
      const bx = bt.c * TILE_SIZE + TILE_SIZE / 2;
      const by = bt.r * TILE_SIZE + TILE_SIZE / 2;
      const bridgeTile = this.solidTiles.create(bx, by, 'tile_bridge').setDepth(11);
      bridgeTile.refreshBody();
      this.spawnParticleBurst(bx, by, 'vfx_spark', 5, { speed: 70, lifespan: 320 });
    }

    this.game.events.emit('hud-banner', {
      speaker: 'DRAKON — PASO DESBLOQUEADO',
      text: '¡Centinela derribado! La barrera de Oricalco se ha disipado y el puente megalítico está abierto.',
      portraitKey: 'hud_portrait_drakon_fierce',
      durationMs: 3200,
    });
  }

  buildInteractivePropsAndItems() {
    // 1. Breakable Ceramic Urns
    this.urns = [];
    for (const u of this.levelData.urns || []) {
      const spr = this.add.sprite(u.x, u.y, 'prop_urn', 0).setDepth(11);
      this.urns.push({ sprite: spr, broken: false });
    }

    // 2. Golden Fleece Altar (Level 1-1 Zone 3)
    this.fleeceAltarSprite = null;
    if (this.levelData.fleeceAltar) {
      const a = this.levelData.fleeceAltar;
      this.fleeceAltarSprite = this.physics.add
        .staticSprite(a.x, a.y, 'prop_fleece_altar', 0)
        .setDepth(12);
      this.fleeceAltarSprite.claimed = false;
    }

    // 3. Checkpoints (Estelas del Logos)
    this.checkpointsGroup = this.physics.add.staticGroup();
    for (const cp of this.levelData.checkpoints || []) {
      const s = this.checkpointsGroup
        .create(cp.x, cp.y, 'prop_checkpoint', 0)
        .setDepth(11);
      s.cpData = cp;
    }

    // 4. Collectibles: Drachmas, Planchas de Oricalco, Ambrosia, Secondary Relics
    this.dracmasGroup = this.physics.add.staticGroup();
    for (const d of this.levelData.dracmas || []) {
      const c = this.dracmasGroup.create(d.x, d.y, 'item_dracma', 0).setDepth(13);
      c.play('dracma_spin');
    }

    const alreadyCollected = new Set(this.registry.get('collectedPlanchas') || []);
    this.planchasGroup = this.physics.add.staticGroup();
    for (const p of this.levelData.planchas || []) {
      const pl = this.planchasGroup.create(p.x, p.y, 'item_plancha', 0).setDepth(14);
      pl.planchaId = p.id;
      pl.play('plancha_glow');
      if (alreadyCollected.has(p.id)) {
        pl.setAlpha(0.55);
      }
    }

    this.ambrosiaGroup = this.physics.add.staticGroup();
    for (const am of this.levelData.ambrosias || []) {
      const item = this.ambrosiaGroup.create(am.x, am.y, 'item_ambrosia', 0).setDepth(13);
      item.healAmount = am.heal || 1;
      item.play('ambrosia_glow');
    }

    this.relicPickupGroup = this.physics.add.staticGroup();
    for (const rp of this.levelData.relicPickups || []) {
      const r = this.relicPickupGroup.create(rp.x, rp.y, 'item_wings', 0).setDepth(14);
      r.relicType = rp.relic;
      r.play('wings_glow');
    }

    // 5. Goal Portal (optional — Boss arena spawns it after defeating Jaguar & claiming Golden Fleece!)
    this.portalSprite = null;
    if (this.levelData.portal) {
      const pt = this.levelData.portal;
      this.portalSprite = this.physics.add
        .staticSprite(pt.x, pt.y, 'prop_portal', 0)
        .setDepth(12);
      this.portalSprite.body.setSize(32, 62);
      this.portalSprite.play('portal_swirl');
    }
  }

  // =========================================================================
  // INTERACTIVE CULTURAL/MYTHOLOGICAL LECTERNS (`[E]`)
  // =========================================================================
  buildLecterns() {
    this.lecterns = [];
    this.activePromptText = this.add
      .text(0, 0, '[E] LEER ATRIL', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6.5px',
        color: '#FFF8D6',
        backgroundColor: '#0A101C',
        padding: { x: 5, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    for (const loc of this.levelData.lecterns || []) {
      this.spawnLecternAt(loc.id, loc.x, loc.y);
    }
  }

  spawnLecternAt(lecternId, x, y) {
    const entry = getLecternById(lecternId);
    if (!entry) return null;
    const sprite = this.add.sprite(x, y, 'prop_lectern', 0).setDepth(12);
    const obj = { id: lecternId, entry, sprite, read: false };
    this.lecterns.push(obj);
    return obj;
  }

  openLectern(lecternObj) {
    if (!lecternObj || this.lecternModalOpen) return;
    this.lecternModalOpen = true;
    lecternObj.read = true;
    lecternObj.sprite.setFrame(1);
    this.activePromptText.setVisible(false);
    this.physics.world.pause();
    this.game.events.emit('hud-lectern', lecternObj.entry);
  }

  // =========================================================================
  // PLAYABLE DYNAMIC PROLOGUE (ALEJANDRÍA, 48 a.C.)
  // =========================================================================
  buildPrologueElements() {
    this.survivorSprite = null;
    this.monolithSprite = null;
    this.hyperionSprite = null;
    this.hyperionHoverTween = null;
    this.openingHyperionSprite = null;
    this.openingHyperionTween = null;
    this.openingHyperionTriggered = false;
    this.openingHyperionActive = false;
    if (!this.levelData.isPrologue) return;

    // Opening Appearance of Arkhon Hyperion right at the START of the Playable Prologue!
    if (this.levelData.openingHyperionEvent && this.textures.exists('npc_hyperion')) {
      const oh = this.levelData.openingHyperionEvent;
      this.openingHyperionBaseY = oh.y - 28;
      this.openingHyperionSprite = this.add
        .sprite(oh.x, this.openingHyperionBaseY, 'npc_hyperion', 1)
        .setScale(0.5)
        .setFlipX(true)
        .setDepth(14);
      this.openingHyperionSprite.play('hyperion_hover');
      this.openingHyperionTween = this.tweens.add({
        targets: this.openingHyperionSprite,
        y: this.openingHyperionBaseY - 7,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      // Trigger Hyperion's opening taunt shortly after the fade-in completes!
      this.time.delayedCall(520, () => {
        if (this.scene.isActive(SCENES.GAME) && !this.openingHyperionTriggered && !this.monolithTriggered) {
          this.triggerPrologueOpeningHyperion();
        }
      });
    }

    // Fallen Spartan Brothers of the Bronze Guard
    for (const f of this.levelData.fallenSoldiers || []) {
      this.add
        .image(f.x, f.y, 'prop_fallen_spartan')
        .setFlipX(Boolean(f.flipX))
        .setDepth(11);
    }

    // Surviving Spartan Soldier NPC
    if (this.levelData.survivorNpc) {
      const s = this.levelData.survivorNpc;
      this.survivorSprite = this.add
        .sprite(s.x, s.y, 'prop_survivor_spartan', 0)
        .setDepth(12);
      this.survivorSprite.play('survivor_idle');
    }

    // 32-Bit HD Arkhon Hyperion & Towering Atlantean Monolith of the Logos
    if (this.levelData.monolithEvent) {
      const m = this.levelData.monolithEvent;
      const daisFloorY = m.y + 48;

      if (this.textures.exists('prop_monolith_32bit')) {
        // 128x224 scaled at 0.5x = 64x112 world units (pedestal flush on daisFloorY)
        this.monolithSprite = this.add
          .sprite(m.x + 26, daisFloorY - 54, 'prop_monolith_32bit', 0)
          .setScale(0.5)
          .setDepth(11);
        this.monolithSprite.play('monolith_32bit_pulse');
      } else {
        this.monolithSprite = this.add
          .sprite(m.x, m.y, 'prop_monolith_hyperion', 0)
          .setDepth(12);
        this.monolithSprite.play('monolith_pulse');
      }

      if (this.textures.exists('npc_hyperion')) {
        // 144x128 scaled at 0.5x = 72x64 world units (GROUND_Y=120 -> center 28 world px above floor)
        // Starts facing the Monolith in Invoke pose channeling golden Logos energy until Drakon arrives!
        this.hyperionBaseY = daisFloorY - 28;
        this.hyperionSprite = this.add
          .sprite(m.x - 24, this.hyperionBaseY, 'npc_hyperion', 3)
          .setScale(0.5)
          .setFlipX(false)
          .setDepth(14);
        this.hyperionSprite.play('hyperion_invoke');
      }
    }
  }

  triggerPrologueOpeningHyperion() {
    if (this.openingHyperionTriggered || !this.levelData.openingHyperionEvent) return;
    this.openingHyperionTriggered = true;
    this.openingHyperionActive = true;
    if (this.player && this.player.active) {
      this.player.inputLocked = true;
      this.player.body.setVelocityX(0);
      this.player.facing = 1;
      this.player.setFlipX(false);
    }

    const ev = this.levelData.openingHyperionEvent;
    const lines = ev.dialogues || [];
    let currentIdx = 0;
    let autoTimer = null;
    let finished = false;

    const stopOpeningTween = () => {
      if (this.openingHyperionTween) {
        this.openingHyperionTween.stop();
        this.openingHyperionTween = null;
      }
      if (this.openingHyperionSprite && typeof this.openingHyperionBaseY === 'number') {
        this.openingHyperionSprite.setY(this.openingHyperionBaseY);
      }
    };

    const cleanupListeners = () => {
      if (autoTimer) {
        autoTimer.remove(false);
        autoTimer = null;
      }
      this.input.keyboard.off('keydown', onKeyAdvance);
      this.input.off('pointerdown', onPointerAdvance);
    };

    const finishOpeningSequence = () => {
      if (finished || !this.scene.isActive(SCENES.GAME)) return;
      finished = true;
      this.openingHyperionActive = false;
      cleanupListeners();

      // Hyperion teleports away in golden Orichalcum sparkles (`hyperion_ascend`)!
      if (this.openingHyperionSprite && this.openingHyperionSprite.active) {
        stopOpeningTween();
        this.openingHyperionSprite.play('hyperion_ascend', true);
        soundManager.playSFX('checkpoint');
        this.spawnParticleBurst(this.openingHyperionSprite.x, this.openingHyperionSprite.y, 'vfx_spark', 22, {
          speed: 145,
          lifespan: 620,
          scale: 1.25,
        });
        this.tweens.add({
          targets: this.openingHyperionSprite,
          y: this.openingHyperionBaseY - 26,
          alpha: 0,
          duration: 580,
          ease: 'Quad.easeIn',
          onComplete: () => {
            if (this.openingHyperionSprite) {
              this.openingHyperionSprite.destroy();
              this.openingHyperionSprite = null;
            }
          },
        });
      }

      if (this.player && this.player.active) {
        this.player.inputLocked = false;
      }

      if (ev.drakonReply) {
        this.game.events.emit('hud-banner', {
          speaker: ev.drakonReply.speaker,
          text: ev.drakonReply.text,
          portraitKey: ev.drakonReply.portraitKey || 'hud_portrait_drakon_fierce',
          durationMs: 3200,
        });
      }
    };

    const showStep = (idx) => {
      if (finished || !this.scene.isActive(SCENES.GAME)) return;
      if (idx >= lines.length) {
        finishOpeningSequence();
        return;
      }
      currentIdx = idx;
      const line = lines[idx];

      if (this.openingHyperionSprite && this.openingHyperionSprite.active) {
        if (line.pose === 'cast') {
          stopOpeningTween();
          this.openingHyperionSprite.play('hyperion_cast', true);
          this.spawnParticleBurst(this.openingHyperionSprite.x - 18, this.openingHyperionSprite.y - 4, 'vfx_spark', 16, {
            speed: 130,
            lifespan: 520,
          });
        } else {
          this.openingHyperionSprite.play('hyperion_hover', true);
        }
      }

      if (line.shake) {
        this.cameras.main.shake(300, 0.006);
      }

      this.game.events.emit('hud-banner', {
        speaker: line.speaker,
        text: line.text,
        portraitKey: line.portraitKey || 'hud_portrait_hyperion',
        durationMs: 4200,
      });

      if (autoTimer) autoTimer.remove(false);
      autoTimer = this.time.delayedCall(4200, () => {
        showStep(currentIdx + 1);
      });
    };

    const onKeyAdvance = (keyEv) => {
      if (
        keyEv.code === 'Space' ||
        keyEv.code === 'Enter' ||
        keyEv.code === 'KeyE' ||
        keyEv.code === 'KeyJ' ||
        keyEv.code === 'ArrowRight'
      ) {
        keyEv.preventDefault();
        soundManager.playSFX('ui_click');
        showStep(currentIdx + 1);
      }
    };

    const onPointerAdvance = () => {
      soundManager.playSFX('ui_click');
      showStep(currentIdx + 1);
    };

    this.input.keyboard.on('keydown', onKeyAdvance);
    this.input.on('pointerdown', onPointerAdvance);
    this.events.once('shutdown', () => {
      cleanupListeners();
      stopOpeningTween();
    });

    showStep(0);
  }

  triggerSurvivorDialogue() {
    if (this.survivorTalked || !this.levelData.survivorNpc) return;
    this.survivorTalked = true;
    const lines = this.levelData.survivorNpc.dialogues || [];
    let delay = 0;
    lines.forEach((line) => {
      this.time.delayedCall(delay, () => {
        if (!this.scene.isActive(SCENES.GAME)) return;
        this.game.events.emit('hud-banner', {
          speaker: line.speaker,
          text: line.text,
          portraitKey: line.portraitKey || 'hud_portrait_drakon',
          durationMs: 3600,
        });
      });
      delay += 3800;
    });
  }

  triggerPrologueMonolithClimax() {
    if (this.monolithTriggered || !this.levelData.monolithEvent) return;
    this.monolithTriggered = true;
    this.monolithDialogueActive = true;
    this.player.inputLocked = true;
    this.player.body.setVelocityX(0);
    this.player.facing = 1;
    this.player.setFlipX(false);

    // Frame Captain Drakon, Arkhon Hyperion, and the Atlantean Monolith together cinematically
    this.cameras.main.setFollowOffset(-72, 12);

    const stopHyperionTween = () => {
      if (this.hyperionHoverTween) {
        this.hyperionHoverTween.stop();
        this.hyperionHoverTween = null;
      }
      if (this.hyperionSprite && typeof this.hyperionBaseY === 'number') {
        this.hyperionSprite.setY(this.hyperionBaseY);
      }
    };

    const setHyperionPose = (animKey, hover = false) => {
      if (!this.hyperionSprite || !this.hyperionSprite.active) return;
      stopHyperionTween();
      this.hyperionSprite.setFlipX(true); // Face left toward Captain Drakon
      this.hyperionSprite.play(animKey, true);
      if (hover) {
        this.hyperionHoverTween = this.tweens.add({
          targets: this.hyperionSprite,
          y: this.hyperionBaseY - 7,
          duration: 620,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    };

    const lines = this.levelData.monolithEvent.dialogues || [];
    let currentIdx = 0;
    let autoTimer = null;
    let finished = false;

    const cleanupListeners = () => {
      if (autoTimer) {
        autoTimer.remove(false);
        autoTimer = null;
      }
      stopHyperionTween();
      this.input.keyboard.off('keydown', onKeyAdvance);
      this.input.off('pointerdown', onPointerAdvance);
    };

    const launchHyperionDetonationAndFrescoes = () => {
      if (finished || !this.scene.isActive(SCENES.GAME)) return;
      finished = true;
      this.monolithDialogueActive = false;
      cleanupListeners();

      // Hyperion raises twin golden Orichalcum circles to awaken the Monolith as Drakon charges!
      setHyperionPose('hyperion_invoke', false);

      // Drakon charges forward spear-first at Hyperion before the Monolith erupts!
      if (this.player && this.player.active) {
        this.player.play(this.player.animKey('spear_attack'), true);
        this.player.body.setVelocityX(145);
      }
      soundManager.playSFX('spear_attack');

      this.time.delayedCall(260, () => {
        if (!this.scene.isActive(SCENES.GAME)) return;
        if (this.player && this.player.body) {
          this.player.body.setVelocityX(0);
        }
        // Hyperion shimmers into golden Orichalcum Ascension as the Monolith detonates!
        setHyperionPose('hyperion_ascend', true);

        soundManager.playSFX('prologue_impact', { volume: 0.95 });
        this.cameras.main.shake(680, 0.018);
        this.cameras.main.flash(780, 255, 224, 130, true);

        if (this.hyperionSprite) {
          this.spawnParticleBurst(this.hyperionSprite.x, this.hyperionSprite.y, 'vfx_spark', 20, {
            speed: 170,
            lifespan: 700,
            scale: 1.3,
          });
        }
        if (this.monolithSprite) {
          this.spawnParticleBurst(this.monolithSprite.x, this.monolithSprite.y, 'vfx_spark', 32, {
            speed: 230,
            lifespan: 760,
            scale: 1.5,
          });
        }
        this.spawnParticleBurst(this.player.x, this.player.y, 'vfx_spark', 24, {
          speed: 180,
          lifespan: 680,
          scale: 1.3,
        });

        // Transition straight into Cinematic Prologue Acts III -> IV -> V -> VI (3.jpeg..6.jpeg)!
        this.time.delayedCall(760, () => {
          if (!this.scene.isActive(SCENES.GAME)) return;
          this.cameras.main.fadeOut(460, 8, 10, 16);
          this.cameras.main.once('camerafadeoutcomplete', () => {
            if (this.scene.isActive(SCENES.HUD)) {
              this.scene.stop(SCENES.HUD);
            }
            this.scene.start(SCENES.PROLOGUE, {
              startIndex: HYPERION_TRANSITION_START_INDEX,
            });
          });
        });
      });
    };

    const showDialogueStep = (idx) => {
      if (finished || !this.scene.isActive(SCENES.GAME)) return;
      if (idx >= lines.length) {
        launchHyperionDetonationAndFrescoes();
        return;
      }
      currentIdx = idx;
      const line = lines[idx];

      // Choreograph Arkhon Hyperion's 32-bit sprites across the 4 confrontation beats!
      if (idx === 0) {
        // Turns calmly to face Drakon with open hands
        setHyperionPose('hyperion_idle', false);
      } else if (idx === 1) {
        // Levitates menacingly while delivering his ideology
        setHyperionPose('hyperion_hover', true);
      } else if (idx === 2) {
        // Channels blazing single-hand Orichalcum orb while threatening Drakon's family!
        setHyperionPose('hyperion_cast', false);
        if (this.hyperionSprite) {
          this.spawnParticleBurst(this.hyperionSprite.x - 18, this.hyperionSprite.y - 4, 'vfx_spark', 16, {
            speed: 135,
            lifespan: 540,
          });
        }
      } else {
        // Twin golden magic circles invoking the Monolith of the Logos!
        setHyperionPose('hyperion_invoke', false);
      }

      this.game.events.emit('hud-banner', {
        speaker: line.speaker,
        text: line.text,
        portraitKey: line.portraitKey,
        durationMs: 5400,
      });
      if (line.shake) {
        this.cameras.main.shake(380, 0.007);
        if (this.monolithSprite) {
          this.spawnParticleBurst(this.monolithSprite.x, this.monolithSprite.y, 'vfx_spark', 12, {
            speed: 110,
            lifespan: 520,
          });
        }
      }
      if (autoTimer) autoTimer.remove(false);
      autoTimer = this.time.delayedCall(5400, () => {
        showDialogueStep(currentIdx + 1);
      });
    };

    const onKeyAdvance = (ev) => {
      if (
        ev.code === 'Space' ||
        ev.code === 'Enter' ||
        ev.code === 'KeyE' ||
        ev.code === 'KeyJ' ||
        ev.code === 'ArrowRight'
      ) {
        ev.preventDefault();
        soundManager.playSFX('ui_click');
        showDialogueStep(currentIdx + 1);
      }
    };

    const onPointerAdvance = () => {
      soundManager.playSFX('ui_click');
      showDialogueStep(currentIdx + 1);
    };

    this.input.keyboard.on('keydown', onKeyAdvance);
    this.input.on('pointerdown', onPointerAdvance);
    this.events.once('shutdown', cleanupListeners);

    showDialogueStep(0);
  }

  // =========================================================================
  // LEVEL 1-3 BOSS ARENA: EL JAGUAR GUARDIÁN DE LOS TAYOS
  // =========================================================================
  buildBossArena() {
    if (!this.levelData.isBossLevel || !this.levelData.bossArena) return;
    const arena = this.levelData.bossArena;
    this.jaguarBoss = new JaguarBoss(
      this,
      arena.bossSpawn.x,
      arena.bossSpawn.y,
      arena
    );
  }

  startJaguarBossFight() {
    if (this.bossFightStarted || !this.jaguarBoss || !this.levelData.bossArena) return;
    this.bossFightStarted = true;
    const arena = this.levelData.bossArena;

    // Seal entrance archway with glowing Orichalcum barriers during the duel
    this.bossArenaBarriers = [];
    for (const r of arena.lockWallRows || []) {
      const bx = arena.lockWallCol * TILE_SIZE + TILE_SIZE / 2;
      const by = r * TILE_SIZE + TILE_SIZE / 2;
      const bTile = this.barrierGroup.create(bx, by, 'tile_barrier').setDepth(12);
      this.bossArenaBarriers.push(bTile);
    }

    // Also ensure Drakon is cleanly inside arena bounds when the entrance barrier locks
    if (this.player.x < arena.minX + 14) {
      this.player.setX(arena.minX + 20);
    }

    this.game.events.emit('hud-banner', {
      speaker: 'EL JAGUAR GUARDIÁN DE LOS TAYOS',
      text: 'Forastero marcado por el oro... ¡Demuestra ante la selva profunda que eres digno de custodiar el Vellocino!',
      portraitKey: 'hud_portrait_jaguar',
      durationMs: 3600,
    });

    this.jaguarBoss.activateFight();
  }

  spawnBossStalactites(count = 3) {
    if (!this.levelData.bossArena) return;
    const cols = Phaser.Utils.Array.Shuffle([...this.levelData.bossArena.stalactiteCols]).slice(0, count);
    const ceilingY = 3 * TILE_SIZE + 8;

    cols.forEach((col, i) => {
      const sx = col * TILE_SIZE + TILE_SIZE / 2;
      // Glowing warning telegraph beam for 560 ms so player can step aside cleanly
      const warn = this.add.rectangle(sx, ceilingY + 180, 12, 360, 0xffe082, 0.2).setDepth(9);
      this.tweens.add({
        targets: warn,
        alpha: 0.45,
        duration: 140,
        yoyo: true,
        repeat: 2,
        onComplete: () => {
          warn.destroy();
          if (!this.scene.isActive(SCENES.GAME) || !this.jaguarBoss || this.jaguarBoss.isDefeated) return;
          const stal = this.stalactitesGroup.create(sx, ceilingY, 'prop_stalactite_fall').setDepth(17);
          stal.body.setAllowGravity(true);
          stal.body.setVelocityY(155 + i * 25);
          stal.body.setSize(14, 24);
        },
      });
    });
  }

  spawnJaguarTailOrb(x, y, vx, vy, shooter, isParabolic = false) {
    const proj = new Projectile(this, x, y, vx, vy, shooter, {
      textureKey: 'proj_jaguar_orb',
      animKey: 'proj_jaguar_orb_anim',
      scale: 0.5,
      isBossOrb: true,
      bouncesLeft: isParabolic ? 2 : 0,
      gravityY: isParabolic ? 460 : 0,
      bossReflectDamage: 2.5,
      lifeMs: 4400,
    });
    this.projectilesGroup.add(proj);
    return proj;
  }

  spawnJaguarWave(x, y, vx) {
    const wave = this.bossWavesGroup
      .create(x, y, 'proj_jaguar_wave', 0)
      .setScale(0.5)
      .setDepth(18);
    wave.body.setAllowGravity(false);
    wave.body.setVelocity(vx, 0);
    wave.body.setSize(52, 44);
    wave.body.setOffset(22, 12);
    wave.setFlipX(vx < 0);
    wave.play('proj_jaguar_wave_anim');
    this.time.delayedCall(2200, () => {
      if (wave && wave.active) wave.destroy();
    });
  }

  onJaguarDefeated(boss) {
    // Clear active boss hazards, tail orbs & open arena archway
    this.stalactitesGroup.clear(true, true);
    this.bossWavesGroup.clear(true, true);
    this.projectilesGroup.clear(true, true);
    for (const bar of this.bossArenaBarriers) {
      if (bar && bar.active) {
        this.spawnParticleBurst(bar.x, bar.y, 'vfx_spark', 5, { speed: 80, lifespan: 300 });
        bar.destroy();
      }
    }
    this.bossArenaBarriers = [];

    this.addScoreAndCoins(2500, 15);
    soundManager.playSFX('checkpoint');
    this.cameras.main.flash(520, 255, 224, 130, true);
    this.spawnParticleBurst(boss.x, boss.y, 'vfx_spark', 28, {
      speed: 175,
      lifespan: 640,
      scale: 1.35,
    });

    this.game.events.emit('hud-banner', {
      speaker: 'EL JAGUAR GUARDIÁN DE LOS TAYOS',
      text: 'Tu valor es digno, hijo de Esparta. Mis marcas se apaciguan... Toma el VELLOCINO DE ORO y despierta el Parry Solar.',
      portraitKey: 'hud_portrait_jaguar',
      durationMs: 4500,
    });

    // Drop the authentic 32-bit Radiant Golden Fleece right from the Jaguar onto the sanctuary floor!
    const arena = this.levelData.bossArena;
    if (arena && !this.fleeceRewardSprite) {
      const dropTex = this.textures.exists('item_golden_fleece')
        ? 'item_golden_fleece'
        : 'prop_fleece_altar';
      const targetX = Phaser.Math.Clamp(
        boss.x + (this.player.x >= boss.x ? -36 : 36),
        arena.minX + 48,
        arena.maxX - 48
      );
      const targetY = arena.floorY - 20;

      this.fleeceRewardSprite = this.physics.add
        .sprite(boss.x, boss.y - 14, dropTex, 0)
        .setScale(dropTex === 'item_golden_fleece' ? 0.56 : 1)
        .setDepth(17);
      this.fleeceRewardSprite.body.setAllowGravity(false);
      this.fleeceRewardSprite.body.setSize(48, 48);
      this.fleeceRewardSprite.claimed = false;
      this.fleeceRewardSprite.readyToClaim = false;
      if (dropTex === 'item_golden_fleece') {
        this.fleeceRewardSprite.play('item_fleece_pulse');
      }

      // Arc gently onto the sanctuary floor so the player sees the Golden Fleece drop before claiming!
      this.tweens.add({
        targets: this.fleeceRewardSprite,
        x: targetX,
        y: targetY,
        duration: 540,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!this.fleeceRewardSprite || !this.fleeceRewardSprite.active) return;
          this.fleeceRewardSprite.readyToClaim = true;
          this.tweens.add({
            targets: this.fleeceRewardSprite,
            y: targetY - 6,
            duration: 720,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        },
      });

      this.physics.add.overlap(this.player, this.fleeceRewardSprite, () => {
        if (this.fleeceRewardSprite && this.fleeceRewardSprite.readyToClaim) {
          this.claimGoldenFleeceFromJaguar();
        }
      });
    }
  }

  claimGoldenFleeceFromJaguar() {
    if (!this.fleeceRewardSprite || this.fleeceRewardSprite.claimed) return;
    this.fleeceRewardSprite.claimed = true;
    this.tweens.killTweensOf(this.fleeceRewardSprite);
    this.tweens.add({
      targets: this.fleeceRewardSprite,
      x: this.player.x,
      y: this.player.y - 6,
      scale: 0.1,
      alpha: 0,
      duration: 280,
      onComplete: () => {
        if (this.fleeceRewardSprite) {
          this.fleeceRewardSprite.destroy();
        }
      },
    });

    // Permanently grant Golden Fleece & transform Drakon into 'drakon_fleece' appearance!
    this.player.grantGoldenFleece();
    this.player.heal(this.player.maxHP);

    // Play the 1,128ms Golden Fleece signature sound + radial solar transformation wave!
    soundManager.playSFX('parry_success', { volume: 0.96 });
    this.cameras.main.flash(650, 255, 224, 130, true);
    this.cameras.main.shake(260, 0.009);
    this.spawnParticleBurst(this.player.x, this.player.y, 'vfx_spark', 28, {
      speed: 185,
      lifespan: 720,
      scale: 1.4,
    });

    this.game.events.emit('hud-banner', {
      speaker: 'VELLOCINO DE ORO OBTENIDO — NUEVA APARIENCIA',
      text: '¡El Vellocino de Oro se funde con tu armadura! Pulsa [K] o [X] en cualquier momento para ejecutar el PARRY SOLAR.',
      portraitKey: 'hud_portrait_drakon_fleece_fierce',
      durationMs: 4600,
    });

    const arena = this.levelData.bossArena;
    if (arena) {
      // Reveal Atril #7 ("El Vellocino de Oro")
      if (arena.postBossLecternPos) {
        this.spawnLecternAt('atril_07', arena.postBossLecternPos.x, arena.postBossLecternPos.y);
      }
      // Materialize the Grand Megalithic Portal to complete World 1!
      if (arena.portalPos && !this.portalSprite) {
        this.portalSprite = this.physics.add
          .staticSprite(arena.portalPos.x, arena.portalPos.y, 'prop_portal', 0)
          .setDepth(12);
        this.portalSprite.body.setSize(32, 62);
        this.portalSprite.play('portal_swirl');
        this.spawnParticleBurst(arena.portalPos.x, arena.portalPos.y, 'vfx_spore', 18, {
          speed: 120,
          lifespan: 500,
        });
        this.physics.add.overlap(this.player, this.portalSprite, () => {
          this.handleGoalPortalReached();
        });
      }
    }
  }

  spawnLevelEnemies() {
    for (const eData of this.levelData.enemies || []) {
      const enemy = new Enemy(this, eData);
      this.enemiesGroup.add(enemy);
    }
  }

  // =========================================================================
  // PHYSICS INTERACTIONS & COMBAT / PARRY RESOLUTION
  // =========================================================================
  setupPhysicsInteractions() {
    // World Collisions
    this.physics.add.collider(this.player, this.solidTiles);
    this.physics.add.collider(this.player, this.barrierGroup);
    this.physics.add.collider(this.enemiesGroup, this.solidTiles);
    this.physics.add.collider(this.enemiesGroup, this.barrierGroup);

    // Projectiles vs Solid Walls (parabolic Jaguar Tail Orbs bounce cleanly before expiring!)
    this.physics.add.collider(this.projectilesGroup, this.solidTiles, (proj) => {
      if (proj && proj.handleSurfaceBounce && proj.handleSurfaceBounce()) {
        return;
      }
      if (proj && proj.destroyProjectile) proj.destroyProjectile(true);
    });

    // Spike Hazards vs Player (floor spikes are unblockable by forearm guard!)
    this.physics.add.overlap(this.player, this.spikeTiles, (player, spike) => {
      player.takeDamage(1, spike.x, { unblockable: true });
    });

    // Enemy Melee / Body vs Player (Parryable with Golden Fleece!)
    this.physics.add.overlap(this.player, this.enemiesGroup, (player, enemy) => {
      if (!enemy.active || enemy.isDead || enemy.stunTimer > 0 || player.isDead) return;
      if (player.isParrying) {
        player.triggerParrySuccess(enemy, 'melee');
      } else {
        player.takeDamage(1, enemy.x);
      }
    });

    // Projectiles vs Player (Parryable -> Reflects at 2x speed as Solar Orichalcum Sphere!)
    this.physics.add.overlap(this.player, this.projectilesGroup, (player, proj) => {
      if (!proj.active || proj.isReflected || player.isDead) return;
      if (player.isParrying) {
        player.triggerParrySuccess(proj, 'projectile');
      } else {
        player.takeDamage(1, proj.x);
        proj.destroyProjectile(true);
      }
    });

    // Reflected Solar Projectiles vs Enemies
    this.physics.add.overlap(this.projectilesGroup, this.enemiesGroup, (proj, enemy) => {
      if (!proj.active || !proj.isReflected || !enemy.active || enemy.isDead) return;
      const knockDir = Math.sign(proj.velX) || 1;
      enemy.takeDamage(proj.damage, knockDir, true);
      this.cameras.main.shake(140, 0.008);
      proj.destroyProjectile(true);
    });

    // Golden Fleece Altar
    if (this.fleeceAltarSprite) {
      this.physics.add.overlap(this.player, this.fleeceAltarSprite, () => {
        if (this.fleeceAltarSprite.claimed) return;
        this.fleeceAltarSprite.claimed = true;
        this.fleeceAltarSprite.setFrame(1);
        soundManager.playSFX('collect_relic');
        this.player.heal(1);
        this.player.collectRelic(RELICS.GOLDEN_FLEECE);
        this.spawnParticleBurst(
          this.fleeceAltarSprite.x,
          this.fleeceAltarSprite.y - 12,
          'vfx_spark',
          16,
          { speed: 120, lifespan: 420 }
        );
        this.game.events.emit('hud-banner', {
          speaker: 'RELIQUIA DESPERTADA — VELLOCINO DE ORO',
          text: '¡Pulsa [K] o [X] justo al recibir el proyectil del Centinela para devolver una ESFERA SOLAR!',
          portraitKey: 'hud_portrait_drakon_fierce',
          durationMs: 4200,
        });
      });
    }

    // Checkpoints
    this.physics.add.overlap(this.player, this.checkpointsGroup, (player, cpSprite) => {
      const cp = cpSprite.cpData;
      if (!cp || this.activatedCheckpoints.has(cp.id)) return;
      this.activatedCheckpoints.add(cp.id);
      cpSprite.setFrame(1);
      this.checkpointPos = { x: cp.x, y: cp.y - 6 };
      player.heal(1);
      soundManager.playSFX('checkpoint');
      this.spawnParticleBurst(cp.x, cp.y - 16, 'vfx_spark', 14, { speed: 100, lifespan: 380 });

      this.game.events.emit('hud-banner', {
        speaker: cp.speaker,
        text: cp.dialogue,
        portraitKey: 'hud_portrait_hyperion',
        durationMs: 4600,
      });
    });

    // Collectibles
    this.physics.add.overlap(this.player, this.dracmasGroup, (player, coin) => {
      coin.destroy();
      soundManager.playSFX('collect_coin');
      this.addScoreAndCoins(25, 1);
      this.spawnParticleBurst(coin.x, coin.y, 'vfx_spark', 4, { speed: 55, lifespan: 220 });
    });

    this.physics.add.overlap(this.player, this.planchasGroup, (player, pl) => {
      const id = pl.planchaId;
      pl.destroy();
      soundManager.playSFX('collect_relic');
      this.levelPlanchasCount++;

      const list = Array.from(new Set([...(this.registry.get('collectedPlanchas') || []), id]));
      this.registry.set('collectedPlanchas', list);
      this.addScoreAndCoins(500, 0);
      this.spawnParticleBurst(pl.x, pl.y, 'vfx_spark', 14, { speed: 110, lifespan: 380 });

      this.game.events.emit('hud-banner', {
        speaker: 'PLANCHA DE ORICALCO DESCUBIERTA',
        text: `Has recuperado un fragmento del Códice (${this.levelPlanchasCount}/${this.maxLevelPlanchas} en este nivel).`,
        portraitKey: 'hud_portrait_drakon',
        durationMs: 2800,
      });
    });

    this.physics.add.overlap(this.player, this.ambrosiaGroup, (player, item) => {
      const healAmt = item.healAmount || 1;
      item.destroy();
      soundManager.playSFX('collect_relic');
      player.heal(healAmt);
      this.addScoreAndCoins(150, 0);
      this.spawnParticleBurst(item.x, item.y, 'vfx_spark', 10, { speed: 85, lifespan: 320 });
    });

    this.physics.add.overlap(this.player, this.relicPickupGroup, (player, rp) => {
      const relicType = rp.relicType;
      rp.destroy();
      soundManager.playSFX('collect_relic');
      player.collectRelic(relicType);
      this.addScoreAndCoins(250, 0);
      this.spawnParticleBurst(rp.x, rp.y, 'vfx_spark', 12, { speed: 95, lifespan: 350 });

      this.game.events.emit('hud-banner', {
        speaker: 'RELIQUIA OBTENIDA — ALAS DE ÍCARO',
        text: 'Mantén [ESPACIO / W / ↑] al caer en el aire para desplegar las alas y planear. Al soltar se ocultan.',
        portraitKey: 'hud_portrait_drakon',
        durationMs: 4000,
      });
    });

    // Goal Portal (if present on start)
    if (this.portalSprite) {
      this.physics.add.overlap(this.player, this.portalSprite, () => {
        this.handleGoalPortalReached();
      });
    }

    // Jaguar Guardian Boss Collisions, Reflected Tail Orbs & Hazards
    if (this.jaguarBoss) {
      this.physics.add.collider(this.jaguarBoss, this.solidTiles);
      this.physics.add.collider(this.jaguarBoss, this.barrierGroup);

      this.physics.add.overlap(this.player, this.jaguarBoss, (player, boss) => {
        if (!boss.active || boss.isDefeated || !boss.isActive || boss.stunTimer > 0 || player.isDead) return;
        if (player.isParrying) {
          player.triggerParrySuccess(boss, 'melee');
          boss.takeDamage(1.5, player.facing, true);
        } else {
          player.takeDamage(1, boss.x);
        }
      });

      // Reflected Solar Tail Orbs slam back into the Jaguar Boss to damage & shorten the fight!
      this.physics.add.overlap(this.jaguarBoss, this.projectilesGroup, (objA, objB) => {
        const proj = objA && objA.isReflected !== undefined ? objA : objB;
        const boss = proj === objA ? objB : objA;
        if (!proj || !proj.active || !proj.isReflected || !boss || !boss.active || boss.isDefeated) {
          return;
        }
        const knockDir = Math.sign(proj.velX) || 1;
        boss.takeDamage(proj.bossReflectDamage || 2.5, knockDir, true);
        this.cameras.main.shake(170, 0.009);
        proj.destroyProjectile(true);
      });
    }

    // Falling Boss Stalactites vs Solid Floor & Player
    this.physics.add.collider(this.stalactitesGroup, this.solidTiles, (stal) => {
      if (!stal || !stal.active) return;
      this.spawnParticleBurst(stal.x, stal.y, 'vfx_dust', 6, { speed: 85, lifespan: 260 });
      stal.destroy();
    });
    this.physics.add.overlap(this.player, this.stalactitesGroup, (player, stal) => {
      if (!stal || !stal.active || player.isDead) return;
      player.takeDamage(1, stal.x);
      this.spawnParticleBurst(stal.x, stal.y, 'vfx_dust', 6, { speed: 85, lifespan: 240 });
      stal.destroy();
    });

    // Jaguar Phase-2 Energy Waves vs Solid Walls & Player
    this.physics.add.collider(this.bossWavesGroup, this.solidTiles, (wave) => {
      if (wave && wave.active) {
        this.spawnParticleBurst(wave.x, wave.y, 'vfx_spark', 5, { speed: 70, lifespan: 220 });
        wave.destroy();
      }
    });
    this.physics.add.overlap(this.player, this.bossWavesGroup, (player, wave) => {
      if (!wave || !wave.active || player.isDead) return;
      player.takeDamage(1, wave.x);
      wave.destroy();
    });
  }

  // =========================================================================
  // COMBAT HELPERS, GOD OF WAR II PARRY FX & ENEMY HOOKS
  // =========================================================================
  spawnEnemyProjectile(x, y, vx, vy, shooter) {
    const proj = new Projectile(this, x, y, vx, vy, shooter);
    this.projectilesGroup.add(proj);
    return proj;
  }

  damageEnemiesInRect(rect, damage, knockDir, hitSet) {
    let hitAny = false;
    for (const enemy of this.enemiesGroup.getChildren()) {
      if (!enemy.active || enemy.isDead || hitSet.has(enemy)) continue;
      const eb = enemy.body;
      const eRect = new Phaser.Geom.Rectangle(eb.x, eb.y, eb.width, eb.height);
      if (Phaser.Geom.Intersects.RectangleToRectangle(rect, eRect)) {
        hitSet.add(enemy);
        enemy.takeDamage(damage, knockDir, false);
        hitAny = true;
      }
    }

    // Also allow striking the Jaguar Guardian Boss (including Aerial Downward Pogo back-punish!)
    if (
      this.jaguarBoss &&
      this.jaguarBoss.active &&
      this.jaguarBoss.isActive &&
      !this.jaguarBoss.isDefeated &&
      !hitSet.has(this.jaguarBoss)
    ) {
      const bb = this.jaguarBoss.body;
      const bRect = new Phaser.Geom.Rectangle(bb.x, bb.y, bb.width, bb.height);
      if (Phaser.Geom.Intersects.RectangleToRectangle(rect, bRect)) {
        hitSet.add(this.jaguarBoss);
        const isDownPogo = Boolean(this.player && this.player.isDownAttacking);
        this.jaguarBoss.takeDamage(damage, knockDir, isDownPogo);
        hitAny = true;
      }
    }
    return hitAny;
  }

  smashUrnsInRect(rect, hitSet) {
    let hitAny = false;
    for (const u of this.urns) {
      if (u.broken || hitSet.has(u)) continue;
      if (Phaser.Geom.Intersects.RectangleToRectangle(rect, u.sprite.getBounds())) {
        hitSet.add(u);
        u.broken = true;
        u.sprite.setFrame(1);
        soundManager.playSFX('enemy_hit');
        this.spawnParticleBurst(u.sprite.x, u.sprite.y, 'vfx_dust', 6, {
          speed: 75,
          lifespan: 260,
        });
        const coin = this.dracmasGroup
          .create(u.sprite.x, u.sprite.y - 8, 'item_dracma', 0)
          .setDepth(13);
        coin.play('dracma_spin');
        hitAny = true;
      }
    }
    return hitAny;
  }

  onEnemyDefeated(enemy) {
    this.addScoreAndCoins(enemy.scoreValue || 100, 0);
    if (enemy.unlocksGateId) {
      this.unlockGate(enemy.unlocksGateId);
    }
  }

  /**
   * Synchronized 1,128 ms Golden Fleece Parry FX (0 ms drift with parry_vellocino_aeterna.wav):
   *  - 0..141 ms:    Physics Hitstop + blinding impact star-flash on shield
   *  - 141..564 ms:  Dual expanding Orichalcum shockwave rings + camera zoom punch
   *  - 0..1,128 ms:  Rotating Greek Solar Sigil & golden corona decaying to 0 at exact 1,128 ms
   */
  executeGoWParryFX(x, y) {
    const totalMs = PLAYER_CONFIG.PARRY_COUNTER_DURATION_MS; // 1128 ms exact!

    // 1. 141 ms Hitstop (Frame 0 exact)
    this.hitstopRemainingMs = PLAYER_CONFIG.PARRY_HITSTOP_MS;
    this.physics.world.pause();

    // 2. Camera Zoom Punch & Shake (relative to 32-Bit RENDER_SCALE = 2.0!)
    const cam = this.cameras.main;
    cam.shake(180, 0.0095);
    cam.zoomTo(RENDER_SCALE * 1.065, 85, 'Quad.easeOut', true, (_camera, progress) => {
      if (progress === 1) {
        cam.zoomTo(RENDER_SCALE, 220, 'Quad.easeInOut', true);
      }
    });

    // 3. Synchronized 1,128 ms Multi-Stage Solar Shockwave & Rotating Orichalcum Sigil
    const waveGfx = this.add.graphics().setDepth(26);
    const fxState = { p: 0 };

    this.tweens.add({
      targets: fxState,
      p: 1,
      duration: totalMs, // Exact 1,128 ms matching parry_vellocino_aeterna.wav!
      ease: 'Linear',
      onUpdate: () => {
        waveGfx.clear();
        const p = fxState.p; // 0..1 across 1,128 ms
        const ms = p * totalMs;

        // Stage A (0..180 ms): Blinding white-gold shield catch star-flash
        if (ms < 180) {
          const fAlpha = 1 - ms / 180;
          waveGfx.fillStyle(0xffffff, fAlpha * 0.92);
          waveGfx.fillCircle(x, y, 22 * (0.6 + 0.4 * (ms / 180)));
          waveGfx.lineStyle(2.5, 0xffe082, fAlpha);
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const len = 14 + (ms / 180) * 20;
            waveGfx.strokeLineShape(
              new Phaser.Geom.Line(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len)
            );
          }
        }

        // Stage B (120..620 ms): Expanding Solar Shockwave Rings (aligns with 141ms sub-boom!)
        if (ms >= 110 && ms <= 640) {
          const wp = (ms - 110) / 530;
          const easeOut = 1 - Math.pow(1 - wp, 3);
          const rad = 10 + easeOut * 86;
          const wAlpha = (1 - wp) * 0.95;

          waveGfx.lineStyle(4, 0xe5a93c, wAlpha);
          waveGfx.strokeCircle(x, y, rad);
          waveGfx.lineStyle(2, 0xffffff, wAlpha * 0.9);
          waveGfx.strokeCircle(x, y, rad * 0.76);
        }

        // Stage C (0..1,128 ms): Rotating Orichalcum Solar Crest decaying cleanly to 0 at 1,128 ms
        const sigilAlpha = Math.pow(1 - p, 1.35) * 0.82;
        if (sigilAlpha > 0.01) {
          const sigilR = 16 + Math.sin(p * Math.PI) * 10;
          const rot = p * Math.PI * 2.5;
          waveGfx.lineStyle(1.6, 0xffe082, sigilAlpha);
          waveGfx.strokeCircle(x, y, sigilR);

          for (let k = 0; k < 8; k++) {
            const ang = rot + (k * Math.PI) / 4;
            waveGfx.strokeLineShape(
              new Phaser.Geom.Line(
                x + Math.cos(ang) * (sigilR - 3),
                y + Math.sin(ang) * (sigilR - 3),
                x + Math.cos(ang) * (sigilR + 4),
                y + Math.sin(ang) * (sigilR + 4)
              )
            );
          }
        }
      },
      onComplete: () => {
        waveGfx.destroy();
      },
    });

    // 4. Incandescent radial sparks + golden lingering embers up to 1,128 ms
    this.spawnParticleBurst(x, y, 'vfx_spark', 18, {
      speed: 195,
      lifespan: 480,
      scale: 1.35,
    });
    this.spawnParticleBurst(x, y, 'vfx_spark', 10, {
      speed: 68,
      lifespan: totalMs,
      scale: 0.95,
    });
  }

  spawnParticleBurst(x, y, key, count = 6, opts = {}) {
    const speed = opts.speed ?? 80;
    const lifespan = opts.lifespan ?? 260;
    const baseScale = opts.scale ?? 1.0;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      const vx = Math.cos(angle) * spd;
      const vy = Math.sin(angle) * spd;

      const p = this.add.image(x, y, key).setDepth(24).setScale(baseScale);
      this.tweens.add({
        targets: p,
        x: x + vx * (lifespan / 1000),
        y: y + vy * (lifespan / 1000),
        alpha: 0,
        scale: 0.2,
        duration: lifespan,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  // =========================================================================
  // SCORE, HUD SYNC, DEFEAT RESPAWN & LEVEL COMPLETION
  // =========================================================================
  addScoreAndCoins(scoreDelta, coinDelta) {
    const score = (this.registry.get('score') || 0) + scoreDelta;
    const dracmas = (this.registry.get('dracmas') || 0) + coinDelta;
    this.registry.set('score', score);
    this.registry.set('dracmas', dracmas);
    this.broadcastFullHUD(false);
  }

  broadcastFullHUD(wasDamaged = false) {
    this.game.events.emit('hud-init', {
      levelId: this.currentLevelId,
      levelName: this.levelData.name,
      hp: this.player ? this.player.hp : PLAYER_CONFIG.MAX_HP,
      maxHP: PLAYER_CONFIG.MAX_HP,
      wasDamaged,
      dracmas: this.registry.get('dracmas') || 0,
      score: this.registry.get('score') || 0,
      levelPlanchas: this.levelPlanchasCount,
      maxLevelPlanchas: this.maxLevelPlanchas,
      appearance: this.player ? this.player.appearance : APPEARANCES.BASE,
      activeWeapon: this.player ? this.player.activeWeapon : 'spear',
      unlockedWeapons: this.player ? this.player.unlockedWeapons : { spear: true, khopesh: false },
      hasGoldenFleece: this.player ? this.player.hasGoldenFleece : false,
      hasIcarusWings: this.player ? this.player.hasIcarusWings : false,
    });
  }

  onPlayerDefeated() {
    if (this.respawning) return;
    this.respawning = true;

    this.cameras.main.shake(260, 0.012);
    this.time.delayedCall(650, () => {
      this.cameras.main.fadeOut(240, 8, 10, 16);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        // Respawn cleanly at last activated Checkpoint (or start) restoring all 5 HP!
        this.player.respawnAt(this.checkpointPos.x, this.checkpointPos.y);

        // Reset Jaguar Boss Arena barriers, hazards, and Boss state so player can re-enter and retry cleanly!
        this.resetBossArenaForRetry();

        // Respawn gating Sentinels if their gate wasn't unlocked yet so player is never softlocked
        this.ensureGateSentinelsAlive();

        this.cameras.main.fadeIn(260, 8, 10, 16);
        this.respawning = false;
      });
    });
  }

  resetBossArenaForRetry() {
    if (!this.levelData.isBossLevel || !this.jaguarBoss || this.jaguarBoss.isDefeated) return;

    // Remove the entrance barrier tiles so Drakon is NEVER locked out of the Boss Arena after respawning!
    for (const bar of this.bossArenaBarriers) {
      if (bar && bar.active) {
        bar.destroy();
      }
    }
    this.bossArenaBarriers = [];

    if (this.stalactitesGroup) this.stalactitesGroup.clear(true, true);
    if (this.bossWavesGroup) this.bossWavesGroup.clear(true, true);
    if (this.projectilesGroup) this.projectilesGroup.clear(true, true);

    this.bossFightStarted = false;
    this.jaguarBoss.resetForRetry();
  }

  ensureGateSentinelsAlive() {
    for (const eData of this.levelData.enemies || []) {
      if (!eData.unlocksGateId) continue;
      const gateState = this.gateRegistry.get(eData.unlocksGateId);
      if (gateState && !gateState.unlocked) {
        const alive = this.enemiesGroup
          .getChildren()
          .some((e) => e.active && !e.isDead && e.unlocksGateId === eData.unlocksGateId);
        if (!alive) {
          this.enemiesGroup.add(new Enemy(this, eData));
        }
      }
    }
  }

  handleGoalPortalReached() {
    if (this.levelCompleted || this.player.isDead) return;
    this.levelCompleted = true;

    soundManager.playSFX('checkpoint');
    this.player.body.setVelocity(0, 0);
    this.player.body.setAllowGravity(false);
    this.addScoreAndCoins(1000 + this.player.hp * 100, 0);

    this.cameras.main.flash(420, 229, 169, 60, true);

    if (this.levelData.nextLevelId) {
      const nextMsg =
        this.levelData.nextLevelId === '1-2'
          ? '¡Nivel 1-1 superado! Descendiendo a 1-2: El Archivo Metálico...'
          : this.levelData.nextLevelId === '1-3'
            ? '¡Archivo Metálico superado! Adentrándose en 1-3: La Cámara del Jaguar...'
            : 'Portal de Oricalco activado...';
      this.game.events.emit('hud-banner', {
        speaker: 'PORTAL DE ORICALCO ACTIVADO',
        text: nextMsg,
        portraitKey: 'hud_portrait_drakon_base',
        durationMs: 1800,
      });

      this.time.delayedCall(1250, () => {
        this.cameras.main.fadeOut(420, 8, 10, 16);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.restart({
            levelId: this.levelData.nextLevelId,
          });
        });
      });
    } else {
      // Completed World 1 (Levels 1-1, 1-2 & Jaguar Boss 1-3 + Golden Fleece obtained!)
      const collectedAll = (this.registry.get('collectedPlanchas') || []).length;
      this.physics.world.pause();
      this.game.events.emit('hud-victory', {
        totalScore: this.registry.get('score') || 0,
        totalDracmas: this.registry.get('dracmas') || 0,
        totalPlanchas: collectedAll,
        maxTotalPlanchas: 6,
      });
    }
  }

  openPauseMenu() {
    if (this.levelCompleted || this.respawning || (this.levelData.isPrologue && this.monolithTriggered)) return;
    if (this.hitstopRemainingMs > 0) {
      this.hitstopRemainingMs = 0;
      this.physics.world.resume();
    }
    soundManager.playSFX('ui_click');
    this.scene.launch(SCENES.PAUSE, { levelId: this.currentLevelId });
    this.scene.pause(SCENES.GAME);
  }

  /**
   * Checks a generous frontal Golden Fleece shield hitbox while Drakon is parrying
   * so parrying enemy attacks or projectiles triggers `parry_vellocino_aeterna.wav` immediately on shield contact.
   */
  checkActiveParryShield() {
    const p = this.player;
    const shieldW = 30;
    const shieldH = 38;
    const sx = p.facing > 0 ? p.x - 4 : p.x - shieldW + 4;
    const sy = p.y - shieldH * 0.5;
    const shieldRect = new Phaser.Geom.Rectangle(sx, sy, shieldW, shieldH);

    // 1. Check enemy projectiles hitting the shield
    for (const proj of this.projectilesGroup.getChildren()) {
      if (!proj.active || proj.isReflected) continue;
      if (Phaser.Geom.Intersects.RectangleToRectangle(shieldRect, proj.getBounds())) {
        p.triggerParrySuccess(proj, 'projectile');
        return;
      }
    }

    // 2. Check melee enemies hitting the shield
    for (const enemy of this.enemiesGroup.getChildren()) {
      if (!enemy.active || enemy.isDead || enemy.stunTimer > 0) continue;
      const eb = enemy.body
        ? new Phaser.Geom.Rectangle(enemy.body.x, enemy.body.y, enemy.body.width, enemy.body.height)
        : enemy.getBounds();
      if (Phaser.Geom.Intersects.RectangleToRectangle(shieldRect, eb)) {
        p.triggerParrySuccess(enemy, 'melee');
        return;
      }
    }

    // 3. Check Jaguar Boss melee / Orichalcum Claw Slash hitting the shield -> 1.5s Parry Stun!
    if (
      this.jaguarBoss &&
      this.jaguarBoss.active &&
      this.jaguarBoss.isActive &&
      !this.jaguarBoss.isDefeated &&
      this.jaguarBoss.stunTimer <= 0
    ) {
      const bb = this.jaguarBoss.body;
      const bossRect = new Phaser.Geom.Rectangle(bb.x, bb.y, bb.width, bb.height);
      const clawRect = this.jaguarBoss.getClawHitRect();
      if (
        Phaser.Geom.Intersects.RectangleToRectangle(shieldRect, bossRect) ||
        (clawRect && Phaser.Geom.Intersects.RectangleToRectangle(shieldRect, clawRect))
      ) {
        p.triggerParrySuccess(this.jaguarBoss, 'melee');
        this.jaguarBoss.takeDamage(1.5, p.facing, true);
        return;
      }
    }

    // 4. Check Jaguar ground shockwaves hitting the shield
    for (const wave of this.bossWavesGroup.getChildren()) {
      if (!wave.active) continue;
      if (Phaser.Geom.Intersects.RectangleToRectangle(shieldRect, wave.getBounds())) {
        p.triggerParrySuccess(wave, 'melee');
        wave.destroy();
        return;
      }
    }
  }

  checkJaguarClawSlash() {
    if (
      !this.jaguarBoss ||
      !this.jaguarBoss.active ||
      this.jaguarBoss.isDefeated ||
      !this.jaguarBoss.isClawSlashing() ||
      !this.player ||
      this.player.isDead
    ) {
      return;
    }
    const clawRect = this.jaguarBoss.getClawHitRect();
    if (!clawRect) return;
    const pb = this.player.body;
    const pRect = new Phaser.Geom.Rectangle(pb.x, pb.y, pb.width, pb.height);
    if (Phaser.Geom.Intersects.RectangleToRectangle(clawRect, pRect)) {
      if (this.player.isParrying) {
        this.player.triggerParrySuccess(this.jaguarBoss, 'melee');
        this.jaguarBoss.takeDamage(1.5, this.player.facing, true);
      } else {
        this.player.takeDamage(1, this.jaguarBoss.x);
      }
    }
  }

  // =========================================================================
  // MAIN FRAME LOOP
  // =========================================================================
  update(time, delta) {
    // Do not advance gameplay while an informative Lectern modal is open
    if (this.lecternModalOpen) {
      return;
    }

    if (this.lecternCloseGuardMs > 0) {
      this.lecternCloseGuardMs -= delta;
    }

    if (
      this.lecternCloseGuardMs <= 0 &&
      (Phaser.Input.Keyboard.JustDown(this.pauseKeyP) ||
        Phaser.Input.Keyboard.JustDown(this.pauseKeyEsc))
    ) {
      this.openPauseMenu();
      return;
    }

    // Optional instant skip during Playable Prologue (`[TAB]`) -> enters Acts III–VI Tayos Transition (or press TAB again there for 1-1)
    if (
      this.levelData.isPrologue &&
      !this.monolithTriggered &&
      Phaser.Input.Keyboard.JustDown(this.skipPrologueKey)
    ) {
      this.monolithTriggered = true;
      soundManager.playSFX('ui_click');
      this.cameras.main.fadeOut(280, 8, 10, 16);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        if (this.scene.isActive(SCENES.HUD)) {
          this.scene.stop(SCENES.HUD);
        }
        this.scene.start(SCENES.PROLOGUE, {
          startIndex: HYPERION_TRANSITION_START_INDEX,
        });
      });
      return;
    }

    // Multi-Layer 5-Plane 32-Bit Parallax Scrolling (native 2x pixel precision!)
    const camX = this.cameras.main.scrollX;
    const camY = this.cameras.main.scrollY;
    this.bgFar.tilePositionX = camX * 0.06 * RENDER_SCALE;
    this.bgFar.tilePositionY = camY * 0.03 * RENDER_SCALE;
    this.bgConduits.tilePositionX = camX * 0.15 * RENDER_SCALE;
    this.bgConduits.tilePositionY = camY * 0.07 * RENDER_SCALE;
    this.bgMid.tilePositionX = camX * 0.32 * RENDER_SCALE;
    this.bgMid.tilePositionY = camY * 0.14 * RENDER_SCALE;
    this.bgNear.tilePositionX = camX * 0.56 * RENDER_SCALE;
    this.bgNear.tilePositionY = camY * 0.22 * RENDER_SCALE;
    if (this.bgFgOverhang) {
      this.bgFgOverhang.tilePositionX = camX * 1.16 * RENDER_SCALE;
    }

    // Ambient floating bioluminescent spores / burning Alexandria embers (mapped to zoomed scrollFactor(0) bounds)
    const dt = delta / 1000;
    const sx0 = (RENDER_WIDTH - GAME_WIDTH) / 2;
    const sy0 = (RENDER_HEIGHT - GAME_HEIGHT) / 2;
    for (const sp of this.ambientSpores) {
      sp.sprite.x += sp.vx * dt;
      sp.sprite.y += sp.vy * dt;
      if (sp.sprite.y < sy0 - 6) {
        sp.sprite.y = sy0 + GAME_HEIGHT + 6;
        sp.sprite.x = Phaser.Math.Between(sx0, sx0 + GAME_WIDTH);
      }
      if (sp.sprite.x < sx0 - 8) {
        sp.sprite.x = sx0 + GAME_WIDTH + 6;
      }
    }

    if (this.levelCompleted) return;

    // Handle active Golden Fleece Parry Hitstop Freeze-Frame (`141 ms`) while keeping 1,128ms Parry timer in 1:1 sync!
    if (this.hitstopRemainingMs > 0) {
      this.hitstopRemainingMs -= delta;
      if (this.player && !this.player.isDead) {
        this.player.tickParryDuringHitstop(time, delta);
      }
      if (this.hitstopRemainingMs <= 0) {
        this.hitstopRemainingMs = 0;
        if (this.physics.world.isPaused) {
          this.physics.world.resume();
        }
      } else {
        return;
      }
    }

    // Mortal abyss check
    if (!this.player.isDead && this.player.y > this.levelData.height + 24) {
      this.player.hp = 0;
      this.broadcastFullHUD(true);
      this.player.triggerDefeat();
      return;
    }

    this.player.update(time, delta);

    // Interactive `[E]` Checks: Cultural Lecterns & Prologue Surviving Spartan Soldier
    const interactPressed = this.player.consumeInteractPress();
    this.updateProximityInteractions(interactPressed);

    // Playable Prologue: Fallen Bronze Guard discovery beat + Monolith Confrontation Trigger
    if (
      this.levelData.isPrologue &&
      this.levelData.fallenDiscoveryEvent &&
      !this.fallenDiscoveryTriggered &&
      this.player.x >= this.levelData.fallenDiscoveryEvent.triggerX
    ) {
      this.fallenDiscoveryTriggered = true;
      const ev = this.levelData.fallenDiscoveryEvent;
      this.game.events.emit('hud-banner', {
        speaker: ev.speaker,
        text: ev.text,
        portraitKey: ev.portraitKey || 'hud_portrait_drakon',
        durationMs: 3600,
      });
    }

    if (
      this.levelData.isPrologue &&
      this.levelData.monolithEvent &&
      !this.monolithTriggered &&
      this.player.x >= this.levelData.monolithEvent.triggerX
    ) {
      this.triggerPrologueMonolithClimax();
    }

    // Level 1-3 Jaguar Boss Arena Trigger, AI Update & Extended Claw Hitbox Check
    if (this.levelData.isBossLevel && this.levelData.bossArena && this.jaguarBoss) {
      if (!this.bossFightStarted && this.player.x >= this.levelData.bossArena.triggerX) {
        this.startJaguarBossFight();
      }
      this.jaguarBoss.update(time, delta, this.player);
      this.checkJaguarClawSlash();
    }

    // Responsive frontal Golden Fleece Shield check against enemy projectiles & enemies while parrying
    if (this.player.isParrying && !this.player.isDead) {
      this.checkActiveParryShield();
    }

    for (const enemy of this.enemiesGroup.getChildren()) {
      if (enemy.active && !enemy.isDead) {
        enemy.update(time, delta, this.player);
      }
    }
  }

  updateProximityInteractions(interactPressed) {
    if (!this.activePromptText) return;
    let promptShown = false;

    // 1. Cultural/Mythological Lecterns (`[E] LEER ATRIL`)
    let nearestLectern = null;
    let nearestDist = 48;
    for (const lec of this.lecterns || []) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        lec.sprite.x,
        lec.sprite.y
      );
      lec.sprite.setFrame(dist < 48 || lec.read ? 1 : 0);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestLectern = lec;
      }
    }

    if (nearestLectern) {
      this.activePromptText
        .setText('[E] LEER ATRIL')
        .setPosition(nearestLectern.sprite.x, nearestLectern.sprite.y - 30)
        .setVisible(true);
      promptShown = true;
      if (interactPressed) {
        this.openLectern(nearestLectern);
        return;
      }
    }

    // 2. Prologue Surviving Spartan Soldier NPC (`[E] HABLAR` or auto-trigger on close approach)
    if (this.levelData.isPrologue && this.survivorSprite && this.levelData.survivorNpc) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.survivorSprite.x,
        this.survivorSprite.y
      );
      if (dist < this.levelData.survivorNpc.triggerRadius) {
        if (!this.survivorTalked) {
          this.triggerSurvivorDialogue();
        } else if (!promptShown) {
          this.activePromptText
            .setText('[E] ESCUCHAR')
            .setPosition(this.survivorSprite.x, this.survivorSprite.y - 30)
            .setVisible(true);
          promptShown = true;
          if (interactPressed) {
            this.survivorTalked = false;
            this.triggerSurvivorDialogue();
          }
        }
      }
    }

    if (!promptShown) {
      this.activePromptText.setVisible(false);
    }
  }
}

export default GameScene;
