import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, SCENES, PLAYER_CONFIG, RELICS } from '../config/constants.js';
import soundManager from '../systems/SoundManager.js';

/**
 * HUDScene — Parallel 16-Bit Bronze-Punk Heads-Up Display
 *
 * Features:
 *  - Segmented 5-Hit Bronze/Crimson Health Bar with white flash & drain animation per lost segment.
 *  - Super Mario World-style Relic Item Box (Golden Fleece active + Daedalus Wings reserve).
 *  - Level Title, Drachmas, Score, Planchas de Oricalco (0/3), and Pause button `[||]`.
 *  - Contextual bottom dialogue banner for Hyperion Checkpoint transmissions & Relic awakenings.
 *  - "Fin de la Demo — Mundo 1 Completado" interactive summary screen at end of Level 1-2.
 */
export class HUDScene extends Phaser.Scene {
  constructor() {
    super(SCENES.HUD);
    this.displayedHP = PLAYER_CONFIG.MAX_HP;
    this.maxHP = PLAYER_CONFIG.MAX_HP;
    this.segmentFlashIndex = -1;
    this.segmentFlashAlpha = 0;
    this.bannerTimer = null;
  }

  create() {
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
    });
  }

  createTopBar() {
    // Subtle dark header strip for crisp readability
    const barBg = this.add.graphics().setDepth(1);
    barBg.fillStyle(0x070a11, 0.78);
    barBg.fillRect(0, 0, GAME_WIDTH, 44);
    barBg.lineStyle(1, 0xe5a93c, 0.45);
    barBg.lineBetween(0, 44, GAME_WIDTH, 44);

    // 1. Left: Drakon Portrait + 5-Segment Bronze/Crimson Health Bar + Drachmas
    this.add.image(24, 22, 'hud_portrait_drakon').setDepth(3);

    this.hpGfx = this.add.graphics().setDepth(4);

    this.dracmaIcon = this.add.sprite(52, 33, 'item_dracma', 0).setScale(0.85).setDepth(3);
    this.dracmasText = this.add
      .text(62, 29, 'x000  PTS:00000', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6.5px',
        color: '#FFE082',
      })
      .setDepth(3);

    // 2. Center: Super Mario World Relic Item Box
    const boxX = GAME_WIDTH / 2;
    const boxY = 22;
    const itemFrame = this.add.graphics().setDepth(2);
    itemFrame.fillStyle(0x101624, 0.94);
    itemFrame.fillRoundedRect(boxX - 28, 4, 56, 36, 4);
    itemFrame.lineStyle(2, 0xe5a93c, 0.95);
    itemFrame.strokeRoundedRect(boxX - 28, 4, 56, 36, 4);
    itemFrame.lineStyle(1, 0xffe082, 0.35);
    itemFrame.strokeRoundedRect(boxX - 25, 7, 50, 30, 3);

    this.activeRelicSprite = this.add.image(boxX, boxY - 3, 'icon_fleece').setDepth(4);
    this.reserveRelicSprite = this.add
      .image(boxX + 18, boxY - 7, 'icon_wings')
      .setScale(0.58)
      .setAlpha(0.9)
      .setDepth(4)
      .setVisible(false);

    this.relicHintText = this.add
      .text(boxX, 34, 'K / X', {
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
      .text(GAME_WIDTH - 86, 24, 'PLANCHAS 0/3', {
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
    pBg.fillRoundedRect(GAME_WIDTH - 34, 8, 26, 26, 4);
    pBg.lineStyle(1.5, 0xe5a93c, 0.9);
    pBg.strokeRoundedRect(GAME_WIDTH - 34, 8, 26, 26, 4);

    this.add
      .text(GAME_WIDTH - 21, 21, '||', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px',
        color: '#FFE082',
      })
      .setOrigin(0.5)
      .setDepth(4);

    const pZone = this.add
      .zone(GAME_WIDTH - 21, 21, 28, 28)
      .setOrigin(0.5)
      .setDepth(5)
      .setInteractive({ useHandCursor: true });

    pZone.on('pointerdown', () => {
      const gameScene = this.scene.get(SCENES.GAME);
      if (gameScene && this.scene.isActive(SCENES.GAME)) {
        gameScene.openPauseMenu();
      }
    });

    this.renderSegmentedHealthBar();
  }

  /**
   * Draws 5 distinct 16-bit Bronze-Framed Crimson Health Segments!
   */
  renderSegmentedHealthBar() {
    this.hpGfx.clear();
    const startX = 48;
    const startY = 8;
    const segW = 22;
    const segH = 13;
    const gap = 4;

    for (let i = 0; i < this.maxHP; i++) {
      const sx = startX + i * (segW + gap);
      const filled = i < this.displayedHP;

      // Outer dark + bronze frame
      this.hpGfx.fillStyle(0x090b10, 1);
      this.hpGfx.fillRect(sx - 1, startY - 1, segW + 2, segH + 2);
      this.hpGfx.lineStyle(1.5, filled ? 0xe5a93c : 0x5c3d1e, 1);
      this.hpGfx.strokeRect(sx, startY, segW, segH);

      if (filled) {
        // Rich Spartan Crimson fill + specular highlight
        this.hpGfx.fillStyle(0x9e2a2b, 1);
        this.hpGfx.fillRect(sx + 1, startY + 1, segW - 2, segH - 2);
        this.hpGfx.fillStyle(0xe53e3e, 1);
        this.hpGfx.fillRect(sx + 2, startY + 2, segW - 4, 4);
        this.hpGfx.fillStyle(0xff9b9b, 0.85);
        this.hpGfx.fillRect(sx + 3, startY + 2, segW - 8, 2);
      } else {
        // Drained abyssal slot
        this.hpGfx.fillStyle(0x161b26, 0.95);
        this.hpGfx.fillRect(sx + 1, startY + 1, segW - 2, segH - 2);
      }

      // White flash + drain animation on newly lost segment
      if (i === this.segmentFlashIndex && this.segmentFlashAlpha > 0) {
        this.hpGfx.fillStyle(0xffffff, this.segmentFlashAlpha);
        this.hpGfx.fillRect(sx + 1, startY + 1, (segW - 2) * this.segmentFlashAlpha, segH - 2);
      }
    }
  }

  applyFullState(data) {
    const prevHP = this.displayedHP;
    this.maxHP = data.maxHP ?? PLAYER_CONFIG.MAX_HP;
    this.displayedHP = data.hp ?? this.maxHP;

    if (data.wasDamaged && this.displayedHP < prevHP) {
      this.triggerSegmentDrainAnim(this.displayedHP);
    } else {
      this.renderSegmentedHealthBar();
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

    if (data.wasDamaged && this.displayedHP < prevHP) {
      this.triggerSegmentDrainAnim(this.displayedHP);
    } else {
      this.renderSegmentedHealthBar();
    }

    this.updateCountersAndRelics(data);
  }

  triggerSegmentDrainAnim(lostIndex) {
    this.segmentFlashIndex = lostIndex;
    this.segmentFlashAlpha = 1.0;
    this.renderSegmentedHealthBar();

    this.tweens.add({
      targets: this,
      segmentFlashAlpha: 0,
      duration: 340,
      ease: 'Cubic.easeOut',
      onUpdate: () => this.renderSegmentedHealthBar(),
      onComplete: () => {
        this.segmentFlashIndex = -1;
        this.renderSegmentedHealthBar();
      },
    });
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
    const y = 21;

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
  // FLOATING NARRATIVE / HYPERION BANNER
  // =========================================================================
  createBannerBox() {
    this.bannerContainer = this.add.container(0, 0).setDepth(15).setVisible(false);

    const bx = 54;
    const by = GAME_HEIGHT - 64;
    const bw = GAME_WIDTH - 108;
    const bh = 54;

    const bg = this.add.graphics();
    bg.fillStyle(0x080b13, 0.92);
    bg.fillRoundedRect(bx, by, bw, bh, 5);
    bg.lineStyle(1.5, 0xe5a93c, 0.95);
    bg.strokeRoundedRect(bx, by, bw, bh, 5);

    this.bannerPortrait = this.add.image(bx + 25, by + 27, 'hud_portrait_hyperion');

    this.bannerSpeaker = this.add.text(bx + 50, by + 8, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '6.5px',
      color: '#FFE082',
    });

    this.bannerBody = this.add.text(bx + 50, by + 21, '', {
      fontFamily: 'Georgia, serif',
      fontSize: '11.5px',
      color: '#F1F5F9',
      wordWrap: { width: bw - 62 },
      lineSpacing: 2,
    });

    this.bannerContainer.add([bg, this.bannerPortrait, this.bannerSpeaker, this.bannerBody]);
  }

  showNarrativeBanner({ speaker, text, portraitKey, durationMs = 3800 }) {
    if (this.bannerTimer) {
      this.bannerTimer.remove(false);
    }
    this.bannerPortrait.setTexture(portraitKey || 'hud_portrait_drakon');
    this.bannerSpeaker.setText(speaker || '');
    this.bannerBody.setText(text || '');
    this.bannerContainer.setVisible(true);
    this.bannerContainer.setAlpha(0);

    this.tweens.add({
      targets: this.bannerContainer,
      alpha: 1,
      duration: 180,
    });

    this.bannerTimer = this.time.delayedCall(durationMs, () => {
      this.tweens.add({
        targets: this.bannerContainer,
        alpha: 0,
        duration: 240,
        onComplete: () => this.bannerContainer.setVisible(false),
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
