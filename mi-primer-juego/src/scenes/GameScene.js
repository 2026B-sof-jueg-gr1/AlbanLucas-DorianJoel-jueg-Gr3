import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  TILE_SIZE,
  SCENES,
  PLAYER_CONFIG,
  RELICS,
} from '../config/constants.js';
import { buildLevel1_1Data } from '../levels/Level1_1Data.js';
import { buildLevel1_2Data } from '../levels/Level1_2Data.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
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
};

export class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENES.GAME);
  }

  init(data) {
    this.currentLevelId = (data && data.levelId) || '1-1';
    this.carryOverRelic = (data && data.activeRelic) || RELICS.GOLDEN_FLEECE;
    this.carryOverReserve = (data && data.reserveRelic) || null;
  }

  create() {
    soundManager.bindScene(this);

    // Ensure HTML background layers from Menu / Prologue are hidden during gameplay
    const menuBg = document.getElementById('menu-bg-layer');
    const prolBg = document.getElementById('prologue-bg-layer');
    if (menuBg) menuBg.classList.remove('active');
    if (prolBg) prolBg.classList.remove('active');

    this.cameras.main.setBackgroundColor('#0A0D14');
    this.physics.world.gravity.y = PLAYER_CONFIG.GRAVITY_Y;
    if (this.physics.world.isPaused) {
      this.physics.world.resume();
    }

    // Load level definition dynamically
    this.levelData =
      this.currentLevelId === '1-2' ? buildLevel1_2Data() : buildLevel1_1Data();

    this.physics.world.setBounds(0, 0, this.levelData.width, this.levelData.height + 96);
    this.cameras.main.setBounds(0, 0, this.levelData.width, this.levelData.height);

    // Runtime state
    this.levelCompleted = false;
    this.respawning = false;
    this.hitstopRemainingMs = 0;
    this.checkpointPos = {
      x: this.levelData.playerSpawn.x,
      y: this.levelData.playerSpawn.y,
    };
    this.activatedCheckpoints = new Set();
    this.levelPlanchasCount = 0;
    this.maxLevelPlanchas = this.levelData.planchas.length;

    // Build visual & physics world layers
    this.createParallaxBackground();
    this.createAmbientSpores();
    this.buildTileWorld();
    this.buildDecorationsAndLighting();
    this.buildTutorialPlaques();
    this.buildGatesAndBridges();
    this.buildInteractivePropsAndItems();

    // Create Captain Drakon
    this.player = new Player(
      this,
      this.levelData.playerSpawn.x,
      this.levelData.playerSpawn.y
    );
    this.player.activeRelic = this.carryOverRelic;
    this.player.reserveRelic = this.carryOverReserve;

    // Create Enemies & Projectiles
    this.enemiesGroup = this.physics.add.group({ runChildUpdate: false });
    this.projectilesGroup = this.physics.add.group({ runChildUpdate: false });
    this.spawnLevelEnemies();

    // Register Colliders & Overlaps
    this.setupPhysicsInteractions();

    // Camera follow
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12, 0, 12);
    this.cameras.main.fadeIn(360, 8, 10, 16);

    // Pause shortcut (`P` or `ESC`)
    this.pauseKeyP = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.pauseKeyEsc = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // Launch parallel HUDScene
    if (!this.scene.isActive(SCENES.HUD)) {
      this.scene.launch(SCENES.HUD);
    }
    this.time.delayedCall(25, () => this.broadcastFullHUD(false));

    // Level intro banner
    this.time.delayedCall(250, () => {
      this.game.events.emit('hud-banner', {
        speaker: this.levelData.subtitle.toUpperCase(),
        text: this.levelData.name,
        portraitKey: 'hud_portrait_drakon',
        durationMs: 2800,
      });
    });

    soundManager.playBGM('level1_tayos');

    this.events.once('shutdown', () => {
      if (this.physics && this.physics.world && this.physics.world.isPaused) {
        this.physics.world.resume();
      }
    });
  }

  // =========================================================================
  // WORLD CONSTRUCTION
  // =========================================================================
  createParallaxBackground() {
    this.bgFar = this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg_cave_far')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);

    this.bgMid = this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg_megalith_mid')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(1)
      .setAlpha(this.currentLevelId === '1-2' ? 0.95 : 0.72);

    this.bgNear = this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg_crystals_near')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(2)
      .setAlpha(this.currentLevelId === '1-2' ? 0.55 : 0.85);
  }

  createAmbientSpores() {
    this.ambientSpores = [];
    for (let i = 0; i < 24; i++) {
      const s = this.add
        .image(
          Phaser.Math.Between(0, GAME_WIDTH),
          Phaser.Math.Between(0, GAME_HEIGHT),
          i % 3 === 0 ? 'vfx_spark' : 'vfx_spore'
        )
        .setScrollFactor(0)
        .setDepth(3)
        .setAlpha(Phaser.Math.FloatBetween(0.22, 0.55))
        .setScale(Phaser.Math.FloatBetween(0.6, 1.1));
      this.ambientSpores.push({
        sprite: s,
        vx: Phaser.Math.FloatBetween(-8, 8),
        vy: Phaser.Math.FloatBetween(-14, -5),
      });
    }
  }

  buildTileWorld() {
    this.solidTiles = this.physics.add.staticGroup();
    this.spikeTiles = this.physics.add.staticGroup();

    const grid = this.levelData.grid;
    for (let r = 0; r < this.levelData.rows; r++) {
      for (let c = 0; c < this.levelData.cols; c++) {
        const code = grid[r][c];
        if (!code) continue;

        const wx = c * TILE_SIZE + TILE_SIZE / 2;
        const wy = r * TILE_SIZE + TILE_SIZE / 2;
        const texKey = TILE_KEY_MAP[code];

        if (code === 7 || code === 8) {
          // Spikes: slightly forgiving inner hitbox so edge landings feel fair
          const spike = this.spikeTiles.create(wx, wy, texKey).setDepth(10);
          spike.body.setSize(22, 13);
          spike.body.setOffset(5, code === 7 ? 17 : 2);
        } else {
          this.solidTiles.create(wx, wy, texKey).setDepth(10);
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
    return code >= 1 && code <= 6;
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
      speaker: 'DRAKON — PODER DE ORICALCO',
      text: '¡Centinela destruido con el Vellocino! El paso megalítico se ha abierto.',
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

    // 5. Goal Portal
    const pt = this.levelData.portal;
    this.portalSprite = this.physics.add
      .staticSprite(pt.x, pt.y, 'prop_portal', 0)
      .setDepth(12);
    this.portalSprite.body.setSize(32, 62);
    this.portalSprite.play('portal_swirl');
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

    // Projectiles vs Solid Walls
    this.physics.add.collider(this.projectilesGroup, this.solidTiles, (proj) => {
      if (proj && proj.destroyProjectile) proj.destroyProjectile(true);
    });

    // Spike Hazards vs Player
    this.physics.add.overlap(this.player, this.spikeTiles, (player, spike) => {
      player.takeDamage(1, spike.x);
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

    // Goal Portal
    this.physics.add.overlap(this.player, this.portalSprite, () => {
      this.handleGoalPortalReached();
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
    for (const enemy of this.enemiesGroup.getChildren()) {
      if (!enemy.active || enemy.isDead || hitSet.has(enemy)) continue;
      const eb = enemy.body;
      const eRect = new Phaser.Geom.Rectangle(eb.x, eb.y, eb.width, eb.height);
      if (Phaser.Geom.Intersects.RectangleToRectangle(rect, eRect)) {
        hitSet.add(enemy);
        enemy.takeDamage(damage, knockDir, false);
      }
    }
  }

  smashUrnsInRect(rect, hitSet) {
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
        // Spawn bonus Drachma right out of smashed urn!
        const coin = this.dracmasGroup
          .create(u.sprite.x, u.sprite.y - 8, 'item_dracma', 0)
          .setDepth(13);
        coin.play('dracma_spin');
      }
    }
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

    // 2. Camera Zoom Punch & Shake
    const cam = this.cameras.main;
    cam.shake(180, 0.0095);
    cam.zoomTo(1.065, 85, 'Quad.easeOut', true, (_camera, progress) => {
      if (progress === 1) {
        cam.zoomTo(1.0, 220, 'Quad.easeInOut', true);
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
      activeRelic: this.player ? this.player.activeRelic : RELICS.GOLDEN_FLEECE,
      reserveRelic: this.player ? this.player.reserveRelic : null,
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

        // Respawn gating Sentinels if their gate wasn't unlocked yet so player is never softlocked
        this.ensureGateSentinelsAlive();

        this.cameras.main.fadeIn(260, 8, 10, 16);
        this.respawning = false;
      });
    });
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
      // Transition cleanly from Level 1-1 -> Level 1-2!
      this.game.events.emit('hud-banner', {
        speaker: 'PORTAL DE ORICALCO ACTIVADO',
        text: '¡Nivel 1-1 superado! Descendiendo a 1-2: El Archivo Metálico...',
        portraitKey: 'hud_portrait_drakon',
        durationMs: 1800,
      });

      this.time.delayedCall(1250, () => {
        this.cameras.main.fadeOut(420, 8, 10, 16);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.restart({
            levelId: this.levelData.nextLevelId,
            activeRelic: this.player.activeRelic,
            reserveRelic: this.player.reserveRelic,
          });
        });
      });
    } else {
      // Completed Level 1-2 -> Show World 1 Demo Completion Summary!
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
    if (this.levelCompleted || this.respawning) return;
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
  }

  // =========================================================================
  // MAIN FRAME LOOP
  // =========================================================================
  update(time, delta) {
    if (
      Phaser.Input.Keyboard.JustDown(this.pauseKeyP) ||
      Phaser.Input.Keyboard.JustDown(this.pauseKeyEsc)
    ) {
      this.openPauseMenu();
      return;
    }

    // Parallax scrolling
    const camX = this.cameras.main.scrollX;
    this.bgFar.tilePositionX = camX * 0.12;
    this.bgMid.tilePositionX = camX * 0.28;
    this.bgNear.tilePositionX = camX * 0.52;

    // Ambient floating bioluminescent spores
    const dt = delta / 1000;
    for (const sp of this.ambientSpores) {
      sp.sprite.x += sp.vx * dt;
      sp.sprite.y += sp.vy * dt;
      if (sp.sprite.y < -6) {
        sp.sprite.y = GAME_HEIGHT + 6;
        sp.sprite.x = Phaser.Math.Between(0, GAME_WIDTH);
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
}

export default GameScene;
