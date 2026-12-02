import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, SCENES, PLAYER_CONFIG, RELICS } from '../config/constants.js';
import soundManager from '../systems/SoundManager.js';

/**
 * HUDScene — Parallel 16-Bit Bronze-Punk Heads-Up Display
 *
 * Features:
 *  - High-Detail Top-Left Spartan Player Portrait Icon (reacts dynamically to damage, low HP & Parry).
 *  - Single-Line Undivided Continuous Spartan Crimson Health Bar with smooth damage trail.
 *  - Super Mario World-style Relic Item Box (Golden Fleece active + Daedalus Wings reserve).
 *  - Level Title, Drachmas, Score, Planchas de Oricalco (0/3), and Pause button `[||]`.
 *  - Ornate Portrait-Driven Dialogue Box with Greek meander trim, speaker ribbon & typewriter reveal.
 *  - "Fin de la Demo — Mundo 1 Completado" interactive summary screen at end of Level 1-2.
 */
export class HUDScene extends Phaser.Scene {
  constructor() {
    super(SCENES.HUD);
    this.displayedHP = PLAYER_CONFIG.MAX_HP;
    this.maxHP = PLAYER_CONFIG.MAX_HP;
    this.displayedRatio = 1;
    this.trailRatio = 1;
    this.isFiercePortrait = false;
    this.fierceResetTimer = null;
    this.bannerTimer = null;
    this.bannerTypeTimer = null;
  }

  create() {
    this.displayedHP = PLAYER_CONFIG.MAX_HP;
    this.maxHP = PLAYER_CONFIG.MAX_HP;
    this.displayedRatio = 1;
    this.trailRatio = 1;
    this.isFiercePortrait = false;

    this.createTopBar();
    this.createBannerBox();
    this.createVictoryModal();

    const onInit = (payload) => this.applyFullState(payload);
    const onUpdate = (payload) => this.applyPartialState(payload);
    const onBanner = (payload) => this.showNarrativeBanner(payload);
    const onVictory = (payload) => this.showDemoVictory(payload);

    this.game.events.on('hud-init', onInit);
    this.game.events.on('hud-update', onUpdate);
    this.game.events.on('hud-banner', onBanner);
    this.game.events.on('hud-victory', onVictory);

    this.events.once('shutdown', () => {
      this.game.events.off('hud-init', onInit);
      this.game.events.off('hud-update', onUpdate);
      this.game.events.off('hud-banner', onBanner);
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

    // 2. Center: Super Mario World Relic Item Box
    const boxX = GAME_WIDTH / 2;
    const boxY = 23;
    const itemFrame = this.add.graphics().setDepth(2);
    itemFrame.fillStyle(0x101624, 0.94);
    itemFrame.fillRoundedRect(boxX - 28, 5, 56, 36, 4);
    itemFrame.lineStyle(2, 0xe5a93c, 0.95);
    itemFrame.strokeRoundedRect(boxX - 28, 5, 56, 36, 4);
    itemFrame.lineStyle(1, 0xffe082, 0.35);
    itemFrame.strokeRoundedRect(boxX - 25, 8, 50, 30, 3);

    this.activeRelicSprite = this.add.image(boxX, boxY - 3, 'icon_fleece').setDepth(4);
    this.reserveRelicSprite = this.add
      .image(boxX + 18, boxY - 7, 'icon_wings')
      .setScale(0.58)
      .setAlpha(0.9)
      .setDepth(4)
      .setVisible(false);

    this.relicHintText = this.add
      .text(boxX, 35, 'K / X', {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#FFE082',
      })
      .setOrigin(0.5)
      .setDepth(5);

    // 3. Right: Level Title + Pixel-Art Planchas de Oricalco Slots + Pause `[||]` Button
    this.levelTitleText = this.add
      .text(GAME_WIDTH - 42, 8, '1-1: LA GARGANTA DE COANGOS', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6px',
        color: '#E5A93C',
      })
      .setOrigin(1, 0)
      .setDepth(3);

    this.planchasGfx = this.add.graphics().setDepth(4);
    this.planchasText = this.add
      .text(GAME_WIDTH - 86, 25, 'PLANCHAS 0/3', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6px',
        color: '#00F5D4',
      })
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

  updatePlayerPortraitState(temporaryFierce = false) {
    if (this.fierceResetTimer) {
      this.fierceResetTimer.remove(false);
      this.fierceResetTimer = null;
    }

    const lowHP = this.displayedHP > 0 && this.displayedHP <= 2;
    const shouldBeFierce = lowHP || temporaryFierce;
    this.isFiercePortrait = shouldBeFierce;

    const texKey = shouldBeFierce ? 'hud_icon_drakon_fierce' : 'hud_icon_drakon';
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
          const nextKey = stillLow ? 'hud_icon_drakon_fierce' : 'hud_icon_drakon';
          if (this.playerIcon && this.textures.exists(nextKey)) {
            this.playerIcon.setTexture(nextKey);
            this.playerIcon.setDisplaySize(38, 38);
          }
          this.drawPlayerIconFrame(stillLow);
        }
      );
    }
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
    this.victoryContainer.setVisible(false);
  }

  applyPartialState(data) {
    const prevHP = this.displayedHP;
    if (typeof data.maxHP === 'number') this.maxHP = data.maxHP;
    if (typeof data.hp === 'number') this.displayedHP = data.hp;
    const targetRatio = this.maxHP > 0 ? this.displayedHP / this.maxHP : 0;

    const damagedNow = Boolean(data.wasDamaged && this.displayedHP < prevHP);
    if (typeof data.hp === 'number' || typeof data.maxHP === 'number') {
      this.animateHealthTo(targetRatio, damagedNow);
    }

    if (damagedNow || data.empowered) {
      this.updatePlayerPortraitState(true);
    } else if (typeof data.hp === 'number') {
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
      const maxP = data.maxLevelPlanchas || 3;
      const got = Math.min(maxP, data.levelPlanchas);
      this.planchasText.setText(`PLANCHAS ${got}/${maxP}`);
      this.renderPlanchaSlots(got, maxP);
    }

    if (data.activeRelic) {
      this.activeRelicSprite.setTexture(
        data.activeRelic === RELICS.DAEDALUS_WINGS ? 'icon_wings' : 'icon_fleece'
      );
      this.relicHintText.setText(
        data.activeRelic === RELICS.DAEDALUS_WINGS ? 'PLANEO' : 'K / X'
      );
    }

    if ('reserveRelic' in data) {
      if (data.reserveRelic) {
        this.reserveRelicSprite.setVisible(true);
        this.reserveRelicSprite.setTexture(
          data.reserveRelic === RELICS.DAEDALUS_WINGS ? 'icon_wings' : 'icon_fleece'
        );
      } else {
        this.reserveRelicSprite.setVisible(false);
      }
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

    // Character signature palette derived from the 3 pixel-art portraits
    const theme = isHyperion
      ? {
          ribbonFill: 0x2b1e4a, // Hyperion's royal indigo/violet hood & collar
          ribbonTrim: 0x9f7aea,
          outerGold: 0xe5a93c,
          innerRim: 0x6b46c1,
          speakerHex: '#F3E8FF',
          emblemCol: 0xffd447,
        }
      : isFierce
        ? {
            ribbonFill: 0x451a14, // Blazing Orichalcum scars & battle fury
            ribbonTrim: 0xffd447,
            outerGold: 0xffc93c,
            innerRim: 0xd97706,
            speakerHex: '#FFF3B0',
            emblemCol: 0xfffbeb,
          }
        : {
            ribbonFill: 0x133b43, // Drakon's Spartan petrol-teal cloak & golden brooch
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
  // WORLD 1 DEMO COMPLETION MODAL (End of Level 1-2)
  // =========================================================================
  createVictoryModal() {
    this.victoryContainer = this.add.container(0, 0).setDepth(40).setVisible(false);

    const shade = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05070d, 0.88)
      .setInteractive();

    const panel = this.add.graphics();
    panel.fillStyle(0x0c1220, 0.98);
    panel.fillRoundedRect(80, 38, GAME_WIDTH - 160, GAME_HEIGHT - 76, 6);
    panel.lineStyle(2, 0xe5a93c, 1);
    panel.strokeRoundedRect(80, 38, GAME_WIDTH - 160, GAME_HEIGHT - 76, 6);

    const title = this.add
      .text(GAME_WIDTH / 2, 72, 'FIN DE LA DEMO — MUNDO 1 COMPLETADO', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '18px',
        fontStyle: '700',
        color: '#FFE082',
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(
        GAME_WIDTH / 2,
        98,
        'Niveles 1-1 (Garganta de Coangos) y 1-2 (El Archivo Metálico) Superados',
        {
          fontFamily: 'Georgia, serif',
          fontSize: '11.5px',
          color: '#CBD5E1',
        }
      )
      .setOrigin(0.5);

    this.victoryStatsText = this.add
      .text(GAME_WIDTH / 2, 175, '', {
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
      this.registry.set('hasIcarusWings', false);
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
