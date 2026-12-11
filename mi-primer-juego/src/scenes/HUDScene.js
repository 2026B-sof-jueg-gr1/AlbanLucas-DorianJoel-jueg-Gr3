import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  RENDER_SCALE,
  SCENES,
  PLAYER_CONFIG,
  WEAPONS,
  APPEARANCES,
} from '../config/constants.js';
import soundManager from '../systems/SoundManager.js';

/**
 * HUDScene — Parallel 16-Bit Bronze-Punk Heads-Up Display
 *
 * Features:
 *  - Dynamic Top-Left Drakon Portrait Icon (matches Soldado Inicial / Estado Base / Fierce state).
 *  - Single-Line Undivided Continuous Spartan Crimson Health Bar with smooth damage trail.
 *  - NO Item Box: Compact Permanent Weapon Selector (`[1]` Lanza / `[2]` Khopesh) + Golden Fleece badge.
 *  - Dedicated Boss Health Bar (`El Jaguar Guardián de los Tayos`).
 *  - Interactive Cultural/Mythological Lectern Modal (`[E]`).
 *  - Ornate Portrait-Driven Dialogue Box with Greek meander trim (Drakon, Hyperion, Jaguar).
 *  - World 1 Completion Victory Modal (Levels 1-1, 1-2 & 1-3 Boss Defeated + Golden Fleece).
 */
export class HUDScene extends Phaser.Scene {
  constructor() {
    super(SCENES.HUD);
    this.displayedHP = PLAYER_CONFIG.MAX_HP;
    this.maxHP = PLAYER_CONFIG.MAX_HP;
    this.displayedRatio = 1;
    this.trailRatio = 1;
    this.isFiercePortrait = false;
    this.playerAppearance = APPEARANCES.BASE;
    this.activeWeapon = WEAPONS.SPEAR;
    this.hasGoldenFleece = false;
    this.hasKhopesh = false;
    this.lecternVisible = false;
    this.fierceResetTimer = null;
    this.bannerTimer = null;
    this.bannerTypeTimer = null;
  }

  create() {
    this.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.displayedHP = PLAYER_CONFIG.MAX_HP;
    this.maxHP = PLAYER_CONFIG.MAX_HP;
    this.displayedRatio = 1;
    this.trailRatio = 1;
    this.isFiercePortrait = false;
    this.playerAppearance = APPEARANCES.BASE;
    this.activeWeapon = WEAPONS.SPEAR;
    this.hasGoldenFleece = Boolean(this.registry.get('hasGoldenFleece'));
    this.hasKhopesh = Boolean(this.registry.get('hasKhopesh'));
    this.lecternVisible = false;

    this.createTopBar();
    this.createBossHealthBar();
    this.createBannerBox();
    this.createLecternModal();
    this.createVictoryModal();

    const onInit = (payload) => this.applyFullState(payload);
    const onUpdate = (payload) => this.applyPartialState(payload);
    const onBanner = (payload) => this.showNarrativeBanner(payload);
    const onBossUpdate = (payload) => this.updateBossBar(payload);
    const onLectern = (payload) => this.showLecternModal(payload);
    const onVictory = (payload) => this.showDemoVictory(payload);

    this.game.events.on('hud-init', onInit);
    this.game.events.on('hud-update', onUpdate);
    this.game.events.on('hud-banner', onBanner);
    this.game.events.on('hud-boss-update', onBossUpdate);
    this.game.events.on('hud-lectern', onLectern);
    this.game.events.on('hud-victory', onVictory);

    // Keyboard close shortcut for Lectern Modal (`E` / `ESC` / `SPACE` / `ENTER`)
    this.input.keyboard.on('keydown', (ev) => {
      if (!this.lecternVisible) return;
      if (
        ev.code === 'KeyE' ||
        ev.code === 'Escape' ||
        ev.code === 'Space' ||
        ev.code === 'Enter'
      ) {
        ev.preventDefault();
        this.closeLecternModal();
      }
    });

    this.events.once('shutdown', () => {
      this.game.events.off('hud-init', onInit);
      this.game.events.off('hud-update', onUpdate);
      this.game.events.off('hud-banner', onBanner);
      this.game.events.off('hud-boss-update', onBossUpdate);
      this.game.events.off('hud-lectern', onLectern);
      this.game.events.off('hud-victory', onVictory);
      if (this.fierceResetTimer) this.fierceResetTimer.remove(false);
      if (this.bannerTimer) this.bannerTimer.remove(false);
      if (this.bannerTypeTimer) this.bannerTypeTimer.remove(false);
    });
  }

  createTopBar() {
    // Dark slate-abyssal header strip
    const barBg = this.add.graphics().setDepth(1);
    barBg.fillStyle(0x070a12, 0.84);
    barBg.fillRect(0, 0, GAME_WIDTH, 46);
    barBg.lineStyle(1, 0xe5a93c, 0.48);
    barBg.lineBetween(0, 46, GAME_WIDTH, 46);

    // 1. Top-Left: Sculpted Orichalcum Medallion Frame + High-Detail Drakon Icon (38x38)
    this.playerFrameGfx = this.add.graphics().setDepth(3);
    this.playerIcon = this.add
      .image(27, 23, 'hud_icon_drakon')
      .setDisplaySize(38, 38)
      .setDepth(4);
    this.playerFrameOverlayGfx = this.add.graphics().setDepth(5);
    this.drawPlayerIconFrame(false);

    // Single-line undivided continuous Health Bar graphics layer
    this.hpGfx = this.add.graphics().setDepth(4);

    // Drachmas & Score counter beneath the single-line health bar
    this.dracmaIcon = this.add.sprite(61, 33, 'item_dracma', 0).setScale(0.85).setDepth(3);
    this.dracmasText = this.add
      .text(71, 29, 'x000  PTS:00000', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6.5px',
        color: '#FFE082',
      })
      .setDepth(3);

    // 2. Compact Permanent Weapon Switch Strip (`[1]` Lanza / `[2]` Khopesh) + Golden Fleece Emblem
    //    (Item Box completely removed: every obtained relic stays permanently active!)
    this.weaponStripGfx = this.add.graphics().setDepth(2);
    this.weapon1Icon = this.add.image(234, 18, 'icon_spear').setScale(0.88).setDepth(4);
    this.weapon1Label = this.add
      .text(234, 33, '1', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '5.5px',
        color: '#FFE082',
      })
      .setOrigin(0.5)
      .setDepth(5);

    this.weapon2Icon = this.add
      .image(266, 18, 'icon_khopesh')
      .setScale(0.88)
      .setAlpha(0.24)
      .setDepth(4);
    this.weapon2Label = this.add
      .text(266, 33, '2', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '5.5px',
        color: '#64748B',
      })
      .setOrigin(0.5)
      .setDepth(5);

    // Permanent Golden Fleece status emblem (illuminates permanently after defeating the Jaguar Boss!)
    this.fleeceBadgeIcon = this.add
      .image(304, 18, 'icon_fleece')
      .setScale(0.84)
      .setAlpha(0.18)
      .setDepth(4);
    this.fleeceBadgeLabel = this.add
      .text(304, 33, '---', {
        fontFamily: 'monospace',
        fontSize: '7.5px',
        fontStyle: 'bold',
        color: '#475569',
      })
      .setOrigin(0.5)
      .setDepth(5);
    this.renderWeaponAndRelicStrip();

    // 3. Right: Level Title + Pixel-Art Planchas de Oricalco Slots + Pause `[||]` Button
    this.levelTitleText = this.add
      .text(GAME_WIDTH - 42, 7, '1-1: LA GARGANTA DE COANGOS', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6px',
        color: '#E5A93C',
        padding: { top: 4, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(1, 0)
      .setDepth(3);

    this.planchasGfx = this.add.graphics().setDepth(4);
    this.planchasText = this.add
      .text(GAME_WIDTH - 86, 25, 'PLANCHAS 0/3', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6px',
        color: '#00F5D4',
        padding: { top: 3, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(1, 0)
      .setDepth(3);
    this.renderPlanchaSlots(0, 3);

    // Clickable Pause Button `[||]`
    const pBg = this.add.graphics().setDepth(3);
    pBg.fillStyle(0x1b2436, 0.95);
    pBg.fillRoundedRect(GAME_WIDTH - 34, 9, 26, 26, 4);
    pBg.lineStyle(1.5, 0xe5a93c, 0.9);
    pBg.strokeRoundedRect(GAME_WIDTH - 34, 9, 26, 26, 4);

    this.add
      .text(GAME_WIDTH - 21, 22, '||', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px',
        color: '#FFE082',
      })
      .setOrigin(0.5)
      .setDepth(4);

    const pZone = this.add
      .zone(GAME_WIDTH - 21, 22, 28, 28)
      .setOrigin(0.5)
      .setDepth(5)
      .setInteractive({ useHandCursor: true });

    pZone.on('pointerdown', () => {
      const gameScene = this.scene.get(SCENES.GAME);
      if (gameScene && this.scene.isActive(SCENES.GAME)) {
        gameScene.openPauseMenu();
      }
    });

    this.renderContinuousHealthBar();
  }

  /**
   * Draws the sculpted 16-bit Orichalcum & Dark Slate portrait frame around the top-left player icon.
   */
  drawPlayerIconFrame(fierce) {
    if (!this.playerFrameGfx || !this.playerFrameOverlayGfx) return;
    this.playerFrameGfx.clear();
    this.playerFrameOverlayGfx.clear();

    const fx = 6;
    const fy = 2;
    const fw = 42;
    const fh = 42;

    // Outer pixel shadow & dark slate backing (#19222E matching portrait art)
    this.playerFrameGfx.fillStyle(0x06080d, 1);
    this.playerFrameGfx.fillRect(fx - 1, fy - 1, fw + 2, fh + 2);
    this.playerFrameGfx.fillStyle(0x19222e, 1);
    this.playerFrameGfx.fillRect(fx, fy, fw, fh);

    // Chiseled Gold / Orichalcum bevel overlay + corner clasps
    const mainBorder = fierce ? 0xffd447 : 0xe5a93c;
    const topHi = fierce ? 0xffffff : 0xffe89e;
    const botShadow = fierce ? 0xb45309 : 0x6e4414;

    this.playerFrameOverlayGfx.lineStyle(2, mainBorder, 1);
    this.playerFrameOverlayGfx.strokeRect(fx + 1, fy + 1, fw - 2, fh - 2);

    // Top/left specular highlight & bottom/right bronze shadow
    this.playerFrameOverlayGfx.fillStyle(topHi, 0.9);
    this.playerFrameOverlayGfx.fillRect(fx + 1, fy + 1, fw - 2, 1);
    this.playerFrameOverlayGfx.fillRect(fx + 1, fy + 1, 1, fh - 2);

    this.playerFrameOverlayGfx.fillStyle(botShadow, 0.95);
    this.playerFrameOverlayGfx.fillRect(fx + 1, fy + fh - 2, fw - 2, 1);
    this.playerFrameOverlayGfx.fillRect(fx + fw - 2, fy + 1, 1, fh - 2);

    // 4 Corner Spartan rivets
    const rivetCol = fierce ? 0xfffbeb : 0xffe082;
    this.playerFrameOverlayGfx.fillStyle(rivetCol, 1);
    this.playerFrameOverlayGfx.fillRect(fx, fy, 3, 3);
    this.playerFrameOverlayGfx.fillRect(fx + fw - 3, fy, 3, 3);
    this.playerFrameOverlayGfx.fillRect(fx, fy + fh - 3, 3, 3);
    this.playerFrameOverlayGfx.fillRect(fx + fw - 3, fy + fh - 3, 3, 3);
  }

  resolveCalmPortraitKey() {
    if (this.playerAppearance === APPEARANCES.SOLDIER) {
      return 'hud_icon_drakon';
    }
    if (this.playerAppearance === APPEARANCES.FLEECE && this.textures.exists('hud_portrait_drakon_fleece')) {
      return 'hud_portrait_drakon_fleece';
    }
    return this.textures.exists('hud_portrait_drakon_base')
      ? 'hud_portrait_drakon_base'
      : 'hud_icon_drakon';
  }

  resolveFiercePortraitKey() {
    if (this.playerAppearance === APPEARANCES.SOLDIER) {
      return 'hud_icon_drakon_fierce';
    }
    if (this.playerAppearance === APPEARANCES.FLEECE && this.textures.exists('hud_portrait_drakon_fleece_fierce')) {
      return 'hud_portrait_drakon_fleece_fierce';
    }
    return this.textures.exists('hud_portrait_drakon_base_fierce')
      ? 'hud_portrait_drakon_base_fierce'
      : 'hud_icon_drakon_fierce';
  }

  updatePlayerPortraitState(temporaryFierce = false) {
    if (this.fierceResetTimer) {
      this.fierceResetTimer.remove(false);
      this.fierceResetTimer = null;
    }

    const lowHP = this.displayedHP > 0 && this.displayedHP <= 2;
    const shouldBeFierce = lowHP || temporaryFierce;
    this.isFiercePortrait = shouldBeFierce;

    const texKey = shouldBeFierce
      ? this.resolveFiercePortraitKey()
      : this.resolveCalmPortraitKey();
    if (this.playerIcon && this.textures.exists(texKey)) {
      this.playerIcon.setTexture(texKey);
      this.playerIcon.setDisplaySize(38, 38);
    }
    this.drawPlayerIconFrame(shouldBeFierce);

    if (temporaryFierce && !lowHP) {
      this.fierceResetTimer = this.time.delayedCall(
        PLAYER_CONFIG.PARRY_COUNTER_DURATION_MS || 1128,
        () => {
          const stillLow = this.displayedHP > 0 && this.displayedHP <= 2;
          this.isFiercePortrait = stillLow;
          const nextKey = stillLow
            ? this.resolveFiercePortraitKey()
            : this.resolveCalmPortraitKey();
          if (this.playerIcon && this.textures.exists(nextKey)) {
            this.playerIcon.setTexture(nextKey);
            this.playerIcon.setDisplaySize(38, 38);
          }
          this.drawPlayerIconFrame(stillLow);
        }
      );
    }
  }

  renderWeaponAndRelicStrip() {
    if (!this.weaponStripGfx) return;
    this.weaponStripGfx.clear();

    const w1Active = this.activeWeapon === WEAPONS.SPEAR;
    const w2Active = this.activeWeapon === WEAPONS.KHOPESH && this.hasKhopesh;

    // Weapon [1] Slot
    this.weaponStripGfx.fillStyle(w1Active ? 0x261b0b : 0x101624, 0.92);
    this.weaponStripGfx.fillRoundedRect(220, 7, 28, 32, 3);
    this.weaponStripGfx.lineStyle(w1Active ? 2 : 1, w1Active ? 0xffe082 : 0x475569, 0.95);
    this.weaponStripGfx.strokeRoundedRect(220, 7, 28, 32, 3);
    this.weapon1Icon.setAlpha(w1Active ? 1 : 0.65);
    this.weapon1Label.setColor(w1Active ? '#FFE082' : '#94A3B8');

    // Weapon [2] Slot (Khopesh — unlocked by Daedalus in World 2)
    this.weaponStripGfx.fillStyle(w2Active ? 0x261b0b : 0x0d121d, 0.9);
    this.weaponStripGfx.fillRoundedRect(252, 7, 28, 32, 3);
    this.weaponStripGfx.lineStyle(w2Active ? 2 : 1, w2Active ? 0x00f5d4 : 0x334155, 0.85);
    this.weaponStripGfx.strokeRoundedRect(252, 7, 28, 32, 3);
    this.weapon2Icon.setAlpha(this.hasKhopesh ? (w2Active ? 1 : 0.65) : 0.2);
    this.weapon2Label.setColor(this.hasKhopesh ? (w2Active ? '#00F5D4' : '#CBD5E1') : '#475569');

    // Defense / Parry Badge (`[K/X] DEF` bronze guard before Golden Fleece -> `[K/X] PARRY` gold after Jaguar!)
    this.weaponStripGfx.fillStyle(this.hasGoldenFleece ? 0x2b1d08 : 0x161d2b, 0.92);
    this.weaponStripGfx.fillRoundedRect(286, 7, 40, 32, 3);
    this.weaponStripGfx.lineStyle(
      this.hasGoldenFleece ? 1.5 : 1.2,
      this.hasGoldenFleece ? 0xffe082 : 0xc88a4b,
      0.95
    );
    this.weaponStripGfx.strokeRoundedRect(286, 7, 40, 32, 3);
    this.fleeceBadgeIcon.setX(306).setAlpha(this.hasGoldenFleece ? 1 : 0.42);
    this.fleeceBadgeLabel
      .setX(306)
      .setText(this.hasGoldenFleece ? 'K/X' : 'K DEF')
      .setColor(this.hasGoldenFleece ? '#FFE082' : '#E2C08D');
  }

  /**
   * Draws ONE single undivided continuous Spartan Crimson Health Bar (zero internal divisions).
   */
  renderContinuousHealthBar() {
    if (!this.hpGfx) return;
    this.hpGfx.clear();

    const barX = 56;
    const barY = 8;
    const barW = 142;
    const barH = 12;

    const innerX = barX + 2;
    const innerY = barY + 2;
    const innerW = barW - 4;
    const innerH = barH - 4;

    // 1. Decorative Spartan bronze end-studs
    this.hpGfx.fillStyle(0x06080d, 1);
    this.hpGfx.fillRect(barX - 3, barY + 2, 3, barH - 4);
    this.hpGfx.fillRect(barX + barW, barY + 2, 3, barH - 4);
    this.hpGfx.fillStyle(0xe5a93c, 1);
    this.hpGfx.fillRect(barX - 2, barY + 3, 2, barH - 6);
    this.hpGfx.fillRect(barX + barW, barY + 3, 2, barH - 6);

    // 2. Outer dark silhouette + Continuous sculpted Orichalcum frame
    this.hpGfx.fillStyle(0x06080d, 1);
    this.hpGfx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

    // Top/left gold highlight & bottom/right bronze bevel
    this.hpGfx.fillStyle(0xffe082, 1);
    this.hpGfx.fillRect(barX, barY, barW, 1);
    this.hpGfx.fillStyle(0xe5a93c, 1);
    this.hpGfx.fillRect(barX, barY + 1, barW, 1);
    this.hpGfx.fillRect(barX, barY, 2, barH);
    this.hpGfx.fillRect(barX + barW - 2, barY, 2, barH);
    this.hpGfx.fillStyle(0x7a4b1a, 1);
    this.hpGfx.fillRect(barX, barY + barH - 2, barW, 2);

    // 3. Unbroken abyssal recessed track
    this.hpGfx.fillStyle(0x131a24, 1);
    this.hpGfx.fillRect(innerX, innerY, innerW, innerH);
    this.hpGfx.fillStyle(0x0b0f17, 1);
    this.hpGfx.fillRect(innerX, innerY, innerW, 1);

    // 4. Smooth golden-ivory impact trail when taking damage
    const clampedTrail = Phaser.Math.Clamp(this.trailRatio, 0, 1);
    const clampedFill = Phaser.Math.Clamp(this.displayedRatio, 0, 1);
    const trailW = Math.round(innerW * clampedTrail);
    const fillW = Math.round(innerW * clampedFill);

    if (trailW > fillW && trailW > 0) {
      this.hpGfx.fillStyle(0xffe8a3, 0.92);
      this.hpGfx.fillRect(innerX, innerY, trailW, innerH);
    }

    // 5. Single Continuous Spartan Crimson Fill (zero segments or dividers)
    if (fillW > 0) {
      const lowPulse = this.displayedHP <= 2;
      const coreColor = lowPulse ? 0xdc2626 : 0xb91c1c;
      const topBandColor = lowPulse ? 0xf87171 : 0xe53e3e;

      // Deep lower bevel
      this.hpGfx.fillStyle(0x691418, 1);
      this.hpGfx.fillRect(innerX, innerY + innerH - 2, fillW, 2);

      // Continuous main crimson core
      this.hpGfx.fillStyle(coreColor, 1);
      this.hpGfx.fillRect(innerX, innerY + 2, fillW, innerH - 4);

      // Upper ruby band
      this.hpGfx.fillStyle(topBandColor, 1);
      this.hpGfx.fillRect(innerX, innerY + 1, fillW, 2);

      // Continuous 1px specular highlight along top
      this.hpGfx.fillStyle(0xfecaca, 0.9);
      this.hpGfx.fillRect(innerX, innerY, Math.max(1, fillW - 1), 1);

      // Subtle golden meniscus glow at current health tip when partially depleted
      if (fillW < innerW && fillW >= 2) {
        this.hpGfx.fillStyle(0xffe082, 0.95);
        this.hpGfx.fillRect(innerX + fillW - 1, innerY, 1, innerH);
      }
    }
  }

  animateHealthTo(targetRatio, wasDamaged) {
    this.tweens.killTweensOf(this);

    if (wasDamaged) {
      // Snap crimson bar slightly faster while golden-white trail glides smoothly behind it
      this.tweens.add({
        targets: this,
        displayedRatio: targetRatio,
        duration: 140,
        ease: 'Quad.easeOut',
        onUpdate: () => this.renderContinuousHealthBar(),
      });
      this.tweens.add({
        targets: this,
        trailRatio: targetRatio,
        delay: 90,
        duration: 420,
        ease: 'Cubic.easeOut',
        onUpdate: () => this.renderContinuousHealthBar(),
      });
    } else {
      this.trailRatio = targetRatio;
      this.tweens.add({
        targets: this,
        displayedRatio: targetRatio,
        duration: 240,
        ease: 'Sine.easeOut',
        onUpdate: () => this.renderContinuousHealthBar(),
        onComplete: () => {
          this.trailRatio = targetRatio;
          this.renderContinuousHealthBar();
        },
      });
    }
  }

  applyFullState(data) {
    const prevHP = this.displayedHP;
    this.maxHP = data.maxHP ?? PLAYER_CONFIG.MAX_HP;
    this.displayedHP = data.hp ?? this.maxHP;
    const targetRatio = this.maxHP > 0 ? this.displayedHP / this.maxHP : 0;

    if (data.appearance) {
      this.playerAppearance = data.appearance;
    }

    if (data.wasDamaged && this.displayedHP < prevHP) {
      this.animateHealthTo(targetRatio, true);
      this.updatePlayerPortraitState(true);
    } else {
      this.displayedRatio = targetRatio;
      this.trailRatio = targetRatio;
      this.renderContinuousHealthBar();
      this.updatePlayerPortraitState(false);
    }

    this.updateCountersAndRelics(data);
    if (data.levelName) {
      this.levelTitleText.setText(data.levelName);
    }
    this.updateBossBar({ visible: false });
    this.victoryContainer.setVisible(false);
  }

  applyPartialState(data) {
    const prevHP = this.displayedHP;
    if (typeof data.maxHP === 'number') this.maxHP = data.maxHP;
    if (typeof data.hp === 'number') this.displayedHP = data.hp;
    if (data.appearance) this.playerAppearance = data.appearance;
    const targetRatio = this.maxHP > 0 ? this.displayedHP / this.maxHP : 0;

    const damagedNow = Boolean(data.wasDamaged && this.displayedHP < prevHP);
    if (typeof data.hp === 'number' || typeof data.maxHP === 'number') {
      this.animateHealthTo(targetRatio, damagedNow);
    }

    if (damagedNow || data.empowered) {
      this.updatePlayerPortraitState(true);
    } else if (typeof data.hp === 'number' || data.appearance) {
      this.updatePlayerPortraitState(false);
    }

    this.updateCountersAndRelics(data);
  }

  updateCountersAndRelics(data) {
    if (typeof data.dracmas === 'number' || typeof data.score === 'number') {
      const d = String(data.dracmas ?? 0).padStart(3, '0');
      const s = String(data.score ?? 0).padStart(5, '0');
      this.dracmasText.setText(`x${d}  PTS:${s}`);
    }

    if (typeof data.levelPlanchas === 'number') {
      const maxP = data.maxLevelPlanchas || 0;
      if (maxP > 0) {
        const got = Math.min(maxP, data.levelPlanchas);
        this.planchasText.setVisible(true).setText(`PLANCHAS ${got}/${maxP}`);
        this.renderPlanchaSlots(got, maxP);
      } else {
        this.planchasText.setVisible(false);
        this.planchasGfx.clear();
      }
    }

    let stripDirty = false;
    if (data.activeWeapon) {
      this.activeWeapon = data.activeWeapon;
      stripDirty = true;
    }
    if (data.unlockedWeapons) {
      this.hasKhopesh = Boolean(data.unlockedWeapons[WEAPONS.KHOPESH]);
      stripDirty = true;
    }
    if (typeof data.hasGoldenFleece === 'boolean') {
      this.hasGoldenFleece = data.hasGoldenFleece;
      stripDirty = true;
    }
    if (stripDirty) {
      this.renderWeaponAndRelicStrip();
    }
  }

  renderPlanchaSlots(got, maxP = 3) {
    if (!this.planchasGfx) return;
    this.planchasGfx.clear();
    const rightEdge = GAME_WIDTH - 42;
    const slotW = 10;
    const slotH = 11;
    const gap = 3;
    const startX = rightEdge - (maxP * slotW + (maxP - 1) * gap);
    const y = 22;

    for (let i = 0; i < maxP; i++) {
      const sx = startX + i * (slotW + gap);
      const collected = i < got;
      this.planchasGfx.lineStyle(1, collected ? 0xffe082 : 0x00b4d8, 0.9);
      this.planchasGfx.strokeRect(sx, y, slotW, slotH);
      if (collected) {
        this.planchasGfx.fillStyle(0xe5a93c, 1);
        this.planchasGfx.fillRect(sx + 1, y + 1, slotW - 2, slotH - 2);
        this.planchasGfx.fillStyle(0x00f5d4, 1);
        this.planchasGfx.fillRect(sx + 3, y + 4, 4, 3);
      } else {
        this.planchasGfx.fillStyle(0x111827, 0.9);
        this.planchasGfx.fillRect(sx + 1, y + 1, slotW - 2, slotH - 2);
      }
    }
  }

  // =========================================================================
  // ORNATE 16-BIT PORTRAIT DIALOGUE BOX (Inspired by Reference Portraits)
  // =========================================================================
  createBannerBox() {
    this.bannerContainer = this.add.container(0, 0).setDepth(15).setVisible(false);

    this.bannerGeom = {
      bx: 30,
      by: GAME_HEIGHT - 78,
      bw: GAME_WIDTH - 60,
      bh: 68,
    };
    const { bx, by, bw } = this.bannerGeom;

    this.bannerBgGfx = this.add.graphics();

    // Portrait centered inside sculpted left medallion box (56x56 inside 60x60 frame)
    this.bannerPortrait = this.add
      .image(bx + 36, by + 34, 'hud_portrait_drakon')
      .setDisplaySize(56, 56);

    this.bannerPortraitFrameGfx = this.add.graphics();

    // Speaker Nameplate Title
    this.bannerSpeaker = this.add.text(bx + 82, by + 9, '', {
      fontFamily: '"Cinzel", Georgia, serif',
      fontSize: '11px',
      fontStyle: '700',
      color: '#FFE082',
      letterSpacing: 1,
    });

    // Main Dialogue Body Text
    this.bannerBody = this.add.text(bx + 76, by + 28, '', {
      fontFamily: 'Georgia, serif',
      fontSize: '11.5px',
      color: '#F1F5F9',
      wordWrap: { width: bw - 90 },
      lineSpacing: 3,
    });

    this.drawDialogueChrome('hud_portrait_drakon');

    this.bannerContainer.add([
      this.bannerBgGfx,
      this.bannerPortrait,
      this.bannerPortraitFrameGfx,
      this.bannerSpeaker,
      this.bannerBody,
    ]);
  }

  /**
   * Renders the double-beveled Bronze/Orichalcum frame, dark slate chamber, Greek meander
   * frieze, speaker ribbon, and recessed portrait frame tailored to the active character.
   */
  drawDialogueChrome(portraitKey) {
    const { bx, by, bw, bh } = this.bannerGeom;
    const isHyperion = portraitKey === 'hud_portrait_hyperion';
    const isFierce = portraitKey === 'hud_portrait_drakon_fierce';
    const isJaguar = portraitKey === 'hud_portrait_jaguar';

    // Character signature palette
    const theme = isHyperion
      ? {
          ribbonFill: 0x2b1e4a,
          ribbonTrim: 0x9f7aea,
          outerGold: 0xe5a93c,
          innerRim: 0x6b46c1,
          speakerHex: '#F3E8FF',
          emblemCol: 0xffd447,
        }
      : isJaguar
        ? {
            ribbonFill: 0x123326, // Sacred Shuar Amazon emerald + Orichalcum gold
            ribbonTrim: 0x00f5d4,
            outerGold: 0xe5a93c,
            innerRim: 0x2d6a4f,
            speakerHex: '#A8FFF0',
            emblemCol: 0x00f5d4,
          }
        : isFierce
          ? {
              ribbonFill: 0x451a14,
              ribbonTrim: 0xffd447,
              outerGold: 0xffc93c,
              innerRim: 0xd97706,
              speakerHex: '#FFF3B0',
              emblemCol: 0xfffbeb,
            }
          : {
              ribbonFill: 0x133b43,
              ribbonTrim: 0xe5a93c,
              outerGold: 0xe5a93c,
              innerRim: 0x1f727d,
              speakerHex: '#FFE082',
              emblemCol: 0xffe082,
            };

    this.bannerBgGfx.clear();
    this.bannerPortraitFrameGfx.clear();

    // 1. Drop shadow + Outer crisp dark pixel border
    this.bannerBgGfx.fillStyle(0x030509, 0.65);
    this.bannerBgGfx.fillRect(bx + 3, by + 4, bw, bh);
    this.bannerBgGfx.fillStyle(0x06080d, 0.98);
    this.bannerBgGfx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);

    // 2. Main Slate-Abyssal Dialogue Chamber (#141C28 -> #0E141E)
    this.bannerBgGfx.fillStyle(0x131b27, 0.96);
    this.bannerBgGfx.fillRect(bx, by, bw, bh);
    this.bannerBgGfx.fillStyle(0x0d131d, 0.96);
    this.bannerBgGfx.fillRect(bx + 4, by + 24, bw - 8, bh - 28);

    // 3. Double-Beveled Orichalcum Outer Frame
    this.bannerBgGfx.lineStyle(2, theme.outerGold, 1);
    this.bannerBgGfx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    this.bannerBgGfx.lineStyle(1, theme.innerRim, 0.65);
    this.bannerBgGfx.strokeRect(bx + 4, by + 4, bw - 8, bh - 8);

    // Top specular highlight along outer frame
    this.bannerBgGfx.fillStyle(0xfff0a8, 0.85);
    this.bannerBgGfx.fillRect(bx + 2, by + 1, bw - 4, 1);

    // 4. Character-Themed Speaker Header Ribbon (right of portrait well)
    const rx = bx + 72;
    const ry = by + 6;
    const rw = bw - 80;
    const rh = 18;
    this.bannerBgGfx.fillStyle(theme.ribbonFill, 0.95);
    this.bannerBgGfx.fillRect(rx, ry, rw, rh);
    this.bannerBgGfx.lineStyle(1, theme.ribbonTrim, 0.85);
    this.bannerBgGfx.strokeRect(rx, ry, rw, rh);

    // Golden Spartan brooch / Atlantean diamond emblem on ribbon left
    this.bannerBgGfx.fillStyle(theme.emblemCol, 1);
    this.bannerBgGfx.fillRect(rx + 4, ry + 6, 5, 5);
    this.bannerBgGfx.fillStyle(0x080b10, 1);
    this.bannerBgGfx.fillRect(rx + 6, ry + 8, 1, 1);

    // Subtle Greek Meander (Greca) motif dynamically spaced to never overlap long speaker titles
    const minBannerMeanderX = this.bannerSpeaker
      ? Math.max(bx + bw - 118, Math.ceil(this.bannerSpeaker.x + this.bannerSpeaker.width + 14))
      : bx + bw - 118;
    this.bannerBgGfx.fillStyle(theme.outerGold, 0.55);
    for (let mx = minBannerMeanderX; mx < bx + bw - 14; mx += 10) {
      this.bannerBgGfx.fillRect(mx, ry + 5, 6, 1);
      this.bannerBgGfx.fillRect(mx + 5, ry + 5, 1, 5);
      this.bannerBgGfx.fillRect(mx + 2, ry + 9, 4, 1);
      this.bannerBgGfx.fillRect(mx + 2, ry + 10, 1, 3);
      this.bannerBgGfx.fillRect(mx, ry + 12, 6, 1);
    }

    // 4 Sculpted Golden Corner Clasps on main dialogue box
    const drawCornerClasp = (cx, cy) => {
      this.bannerBgGfx.fillStyle(0x06080d, 1);
      this.bannerBgGfx.fillRect(cx - 1, cy - 1, 6, 6);
      this.bannerBgGfx.fillStyle(0xffe082, 1);
      this.bannerBgGfx.fillRect(cx, cy, 4, 4);
      this.bannerBgGfx.fillStyle(0x8f5929, 1);
      this.bannerBgGfx.fillRect(cx + 2, cy + 2, 2, 2);
    };
    drawCornerClasp(bx, by);
    drawCornerClasp(bx + bw - 4, by);
    drawCornerClasp(bx, by + bh - 4);
    drawCornerClasp(bx + bw - 4, by + bh - 4);

    // 5. Recessed Portrait Well & Chiseled Frame (56x56 portrait centered at bx+36, by+34)
    const px = bx + 8;
    const py = by + 6;
    const ps = 56;

    // Backing slate mat (#19222E) behind portrait
    this.bannerBgGfx.fillStyle(0x19222e, 1);
    this.bannerBgGfx.fillRect(px, py, ps, ps);

    // Overlay beveled gold portrait frame + 4 corner studs
    this.bannerPortraitFrameGfx.lineStyle(2, theme.outerGold, 1);
    this.bannerPortraitFrameGfx.strokeRect(px - 1, py - 1, ps + 2, ps + 2);
    this.bannerPortraitFrameGfx.lineStyle(1, 0x06080d, 0.9);
    this.bannerPortraitFrameGfx.strokeRect(px, py, ps, ps);

    this.bannerPortraitFrameGfx.fillStyle(0xfff3b0, 1);
    this.bannerPortraitFrameGfx.fillRect(px - 2, py - 2, 3, 3);
    this.bannerPortraitFrameGfx.fillRect(px + ps - 1, py - 2, 3, 3);
    this.bannerPortraitFrameGfx.fillRect(px - 2, py + ps - 1, 3, 3);
    this.bannerPortraitFrameGfx.fillRect(px + ps - 1, py + ps - 1, 3, 3);

    this.bannerSpeaker.setColor(theme.speakerHex);
  }

  showNarrativeBanner({ speaker, text, portraitKey, durationMs = 4000 }) {
    if (this.bannerTimer) {
      this.bannerTimer.remove(false);
      this.bannerTimer = null;
    }
    if (this.bannerTypeTimer) {
      this.bannerTypeTimer.remove(false);
      this.bannerTypeTimer = null;
    }
    this.tweens.killTweensOf(this.bannerContainer);

    const resolvedKey =
      portraitKey && this.textures.exists(portraitKey) ? portraitKey : 'hud_portrait_drakon';

    this.bannerSpeaker.setText(speaker || 'DRAKON');
    this.drawDialogueChrome(resolvedKey);
    this.bannerPortrait.setTexture(resolvedKey);
    this.bannerPortrait.setDisplaySize(56, 56);

    const fullText = text || '';
    this.bannerBody.setText('');

    this.bannerContainer.setVisible(true);
    this.bannerContainer.setAlpha(0);
    this.bannerContainer.setY(8);

    this.tweens.add({
      targets: this.bannerContainer,
      alpha: 1,
      y: 0,
      duration: 190,
      ease: 'Cubic.easeOut',
    });

    // Crisp fast typewriter reveal
    if (fullText.length > 0) {
      let idx = 0;
      this.bannerTypeTimer = this.time.addEvent({
        delay: 11,
        repeat: fullText.length - 1,
        callback: () => {
          idx++;
          this.bannerBody.setText(fullText.slice(0, idx));
        },
      });
    }

    const totalHold = Math.max(durationMs, fullText.length * 11 + 1800);
    this.bannerTimer = this.time.delayedCall(totalHold, () => {
      this.tweens.add({
        targets: this.bannerContainer,
        alpha: 0,
        y: 6,
        duration: 240,
        ease: 'Quad.easeIn',
        onComplete: () => {
          this.bannerContainer.setVisible(false);
          this.bannerContainer.setY(0);
        },
      });
    });
  }

  // =========================================================================
  // BOSS HEALTH BAR (EL JAGUAR GUARDIÁN DE LOS TAYOS)
  // =========================================================================
  createBossHealthBar() {
    this.bossBarContainer = this.add.container(0, 0).setDepth(14).setVisible(false);
    this.bossBarGfx = this.add.graphics();
    this.bossNameText = this.add
      .text(GAME_WIDTH / 2, 55, 'EL JAGUAR GUARDIÁN DE LOS TAYOS', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '10.5px',
        fontStyle: '700',
        color: '#FFE082',
        stroke: '#06080D',
        strokeThickness: 3,
        letterSpacing: 1,
      })
      .setOrigin(0.5);
    this.bossBarContainer.add([this.bossBarGfx, this.bossNameText]);
  }

  updateBossBar({ visible, name, hp = 0, maxHP = 12, phase = 1 } = {}) {
    if (!this.bossBarContainer) return;
    if (!visible) {
      this.bossBarContainer.setVisible(false);
      return;
    }

    this.bossBarContainer.setVisible(true);
    if (name) this.bossNameText.setText(name);
    this.bossNameText.setColor(phase === 2 ? '#A8FFF0' : '#FFE082');

    const w = 310;
    const h = 11;
    const x = Math.round((GAME_WIDTH - w) / 2);
    const y = 64;
    const ratio = maxHP > 0 ? Phaser.Math.Clamp(hp / maxHP, 0, 1) : 0;
    const fillW = Math.round((w - 4) * ratio);

    this.bossBarGfx.clear();
    this.bossBarGfx.fillStyle(0x06080d, 0.92);
    this.bossBarGfx.fillRect(x - 2, y - 2, w + 4, h + 4);
    this.bossBarGfx.lineStyle(1.5, phase === 2 ? 0x00f5d4 : 0xe5a93c, 1);
    this.bossBarGfx.strokeRect(x, y, w, h);
    this.bossBarGfx.fillStyle(0x131b26, 1);
    this.bossBarGfx.fillRect(x + 2, y + 2, w - 4, h - 4);

    if (fillW > 0) {
      this.bossBarGfx.fillStyle(phase === 2 ? 0xd97706 : 0xb91c1c, 1);
      this.bossBarGfx.fillRect(x + 2, y + 2, fillW, h - 4);
      this.bossBarGfx.fillStyle(phase === 2 ? 0xffe082 : 0xf87171, 0.95);
      this.bossBarGfx.fillRect(x + 2, y + 2, fillW, 2);
    }
  }

  // =========================================================================
  // CULTURAL / MYTHOLOGICAL LECTERN INFORMATION MODAL (`[E]`)
  // =========================================================================
  createLecternModal() {
    this.lecternContainer = this.add.container(0, 0).setDepth(35).setVisible(false);

    const shade = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x04070e, 0.84)
      .setInteractive();

    const pw = 492;
    const ph = 248;
    const px0 = Math.round((GAME_WIDTH - pw) / 2);
    const py0 = Math.round((GAME_HEIGHT - ph) / 2);

    const panel = this.add.graphics();
    panel.fillStyle(0x0d1420, 0.98);
    panel.fillRoundedRect(px0, py0, pw, ph, 6);
    panel.lineStyle(2, 0xe5a93c, 1);
    panel.strokeRoundedRect(px0, py0, pw, ph, 6);
    panel.lineStyle(1, 0x00f5d4, 0.42);
    panel.strokeRoundedRect(px0 + 5, py0 + 5, pw - 10, ph - 10, 4);

    // Header band
    panel.fillStyle(0x132b32, 0.95);
    panel.fillRect(px0 + 8, py0 + 8, pw - 16, 48);
    panel.lineStyle(1, 0xe5a93c, 0.7);
    panel.strokeRect(px0 + 8, py0 + 8, pw - 16, 48);

    const lecternArt = this.add.image(px0 + 34, py0 + 32, 'prop_lectern', 1).setScale(1.1);

    this.lecternCategory = this.add.text(px0 + 62, py0 + 14, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '6px',
      color: '#00F5D4',
    });

    this.lecternTitle = this.add.text(px0 + 62, py0 + 27, '', {
      fontFamily: '"Cinzel", Georgia, serif',
      fontSize: '15px',
      fontStyle: '700',
      color: '#FFE082',
    });

    this.lecternSubtitle = this.add.text(px0 + 18, py0 + 66, '', {
      fontFamily: 'Georgia, serif',
      fontSize: '10.5px',
      fontStyle: 'italic',
      color: '#94A3B8',
    });

    this.lecternBody = this.add.text(px0 + 18, py0 + 86, '', {
      fontFamily: 'Georgia, serif',
      fontSize: '12.5px',
      color: '#F1F5F9',
      wordWrap: { width: pw - 36 },
      lineSpacing: 5,
    });

    const closeBtnBg = this.add.graphics();
    closeBtnBg.fillStyle(0x1b4332, 0.96);
    closeBtnBg.fillRoundedRect(GAME_WIDTH / 2 - 115, py0 + ph - 36, 230, 24, 4);
    closeBtnBg.lineStyle(1.5, 0xffe082, 1);
    closeBtnBg.strokeRoundedRect(GAME_WIDTH / 2 - 115, py0 + ph - 36, 230, 24, 4);

    const closeBtnTxt = this.add
      .text(GAME_WIDTH / 2, py0 + ph - 24, 'CERRAR ATRIL [E / ESC]', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px',
        color: '#FFF8D6',
      })
      .setOrigin(0.5);

    const closeZone = this.add
      .zone(GAME_WIDTH / 2, py0 + ph - 24, 230, 24)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    closeZone.on('pointerdown', () => this.closeLecternModal());

    this.lecternContainer.add([
      shade,
      panel,
      lecternArt,
      this.lecternCategory,
      this.lecternTitle,
      this.lecternSubtitle,
      this.lecternBody,
      closeBtnBg,
      closeBtnTxt,
      closeZone,
    ]);
  }

  showLecternModal(entry) {
    if (!entry || !this.lecternContainer) return;
    this.lecternVisible = true;
    this.lecternCategory.setText(entry.category || 'ATRIL INFORMATIVO');
    this.lecternTitle.setText(entry.title || '');
    this.lecternSubtitle.setText(entry.subtitle || '');
    this.lecternBody.setText(entry.body || '');
    this.lecternContainer.setVisible(true);
    soundManager.playSFX('ui_click');
  }

  closeLecternModal() {
    if (!this.lecternVisible) return;
    this.lecternVisible = false;
    this.lecternContainer.setVisible(false);
    soundManager.playSFX('ui_click');
    this.game.events.emit('lectern-closed');
  }

  // =========================================================================
  // WORLD 1 DEMO COMPLETION MODAL (After defeating Jaguar & claiming Golden Fleece)
  // =========================================================================
  createVictoryModal() {
    this.victoryContainer = this.add.container(0, 0).setDepth(40).setVisible(false);

    const shade = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05070d, 0.88)
      .setInteractive();

    const panel = this.add.graphics();
    panel.fillStyle(0x0c1220, 0.98);
    panel.fillRoundedRect(70, 34, GAME_WIDTH - 140, GAME_HEIGHT - 68, 6);
    panel.lineStyle(2, 0xe5a93c, 1);
    panel.strokeRoundedRect(70, 34, GAME_WIDTH - 140, GAME_HEIGHT - 68, 6);

    const title = this.add
      .text(GAME_WIDTH / 2, 68, 'MUNDO 1 COMPLETADO — CUEVA DE LOS TAYOS', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '16.5px',
        fontStyle: '700',
        color: '#FFE082',
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(
        GAME_WIDTH / 2,
        96,
        'Jaguar Guardián superado • Vellocino de Oro obtenido • Rumbo a Giza (Mundo 2)',
        {
          fontFamily: 'Georgia, serif',
          fontSize: '11px',
          color: '#CBD5E1',
        }
      )
      .setOrigin(0.5);

    this.victoryStatsText = this.add
      .text(GAME_WIDTH / 2, 178, '', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '8.5px',
        color: '#00F5D4',
        align: 'center',
        lineSpacing: 12,
      })
      .setOrigin(0.5);

    // Replay Button
    const replayBtn = this.makeVictoryButton(GAME_WIDTH / 2 - 110, 278, 'REJUGAR MUNDO 1', 0x8f5929, () => {
      soundManager.playSFX('checkpoint');
      this.victoryContainer.setVisible(false);
      this.registry.set('score', 0);
      this.registry.set('dracmas', 0);
      this.registry.set('collectedPlanchas', []);
      this.registry.set('hasGoldenFleece', false);
      this.registry.set('hasIcarusWings', false);
      this.registry.set('hasKhopesh', false);
      const gameScene = this.scene.get(SCENES.GAME);
      if (gameScene) {
        gameScene.scene.restart({ levelId: '1-1' });
      }
    });

    // Main Menu Button
    const menuBtn = this.makeVictoryButton(GAME_WIDTH / 2 + 110, 278, 'MENÚ PRINCIPAL', 0x9e2a2b, () => {
      soundManager.playSFX('ui_click');
      this.victoryContainer.setVisible(false);
      this.scene.stop(SCENES.GAME);
      this.scene.stop(SCENES.HUD);
      this.scene.start(SCENES.MENU);
    });

    this.victoryContainer.add([
      shade,
      panel,
      title,
      sub,
      this.victoryStatsText,
      ...replayBtn,
      ...menuBtn,
    ]);
  }

  makeVictoryButton(x, y, label, fillHex, onClick) {
    const w = 188;
    const h = 30;
    const bg = this.add.graphics();
    bg.fillStyle(fillHex, 0.95);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 4);
    bg.lineStyle(1.5, 0xffe082, 1);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 4);

    const txt = this.add
      .text(x, y, label, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px',
        color: '#FFF8D6',
      })
      .setOrigin(0.5);

    const zone = this.add
      .zone(x, y, w, h)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    zone.on('pointerdown', onClick);
    return [bg, txt, zone];
  }

  showDemoVictory({ totalScore, totalDracmas, totalPlanchas, maxTotalPlanchas }) {
    this.bannerContainer.setVisible(false);
    this.victoryStatsText.setText(
      [
        `PUNTAJE FINAL: ${String(totalScore).padStart(6, '0')}`,
        `DRACMAS DE ORO: ${totalDracmas}`,
        `PLANCHAS DE ORICALCO: ${totalPlanchas} / ${maxTotalPlanchas}`,
      ].join('\n')
    );
    this.victoryContainer.setVisible(true);
  }
}

export default HUDScene;
