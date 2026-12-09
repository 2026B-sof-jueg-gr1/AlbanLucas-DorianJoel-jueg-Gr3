import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, RENDER_SCALE, SCENES } from '../config/constants.js';
import soundManager from '../systems/SoundManager.js';

/**
 * PauseScene — Functional Pause Overlay (`P` or `ESC`)
 * Supports both keyboard navigation and mouse clicks:
 *  - Reanudar Partida (`P` / `ESC`)
 *  - Sonido: ON / OFF
 *  - Reiniciar Nivel Actual
 *  - Volver al Menú Principal
 */
export class PauseScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PAUSE);
    this.selectedIndex = 0;
    this.buttons = [];
  }

  init(data) {
    this.levelId = (data && data.levelId) || '1-1';
  }

  create() {
    this.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.selectedIndex = 0;
    this.buttons = [];

    // Translucent dark shroud
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05070d, 0.82)
      .setInteractive();

    // Ornate Greek Bronze-Punk Pause Panel
    const pw = 330;
    const ph = 262;
    const px0 = (GAME_WIDTH - pw) / 2;
    const py0 = (GAME_HEIGHT - ph) / 2;

    const panel = this.add.graphics();
    panel.fillStyle(0x0c1220, 0.98);
    panel.fillRoundedRect(px0, py0, pw, ph, 6);
    panel.lineStyle(2, 0xe5a93c, 1);
    panel.strokeRoundedRect(px0, py0, pw, ph, 6);
    panel.lineStyle(1, 0xffe082, 0.35);
    panel.strokeRoundedRect(px0 + 4, py0 + 4, pw - 8, ph - 8, 4);

    this.add
      .text(GAME_WIDTH / 2, py0 + 26, 'PAUSA DE BATALLA', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '18px',
        fontStyle: '700',
        color: '#FFE082',
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        py0 + 48,
        '[J/Z] Atacar  •  [S/↓+J/Z] Golpe Aéreo  •  [E] Atriles  •  [1/2] Armas',
        {
          fontFamily: 'monospace',
          fontSize: '9.5px',
          color: '#94A3B8',
        }
      )
      .setOrigin(0.5);

    const options = [
      {
        label: () => '▶  REANUDAR [P / ESC]',
        action: () => this.resumeGame(),
      },
      {
        label: () => `♪  SONIDO: ${soundManager.isMuted() ? 'OFF' : 'ON'}`,
        action: () => {
          soundManager.toggleMute();
          if (!soundManager.isMuted()) {
            soundManager.playSFX('ui_click');
            soundManager.playBGM('level1_tayos');
          }
          this.refreshVisuals();
        },
      },
      {
        label: () => '↺  REINICIAR NIVEL',
        action: () => {
          soundManager.playSFX('ui_click');
          const gameScene = this.scene.get(SCENES.GAME);
          this.scene.stop(SCENES.PAUSE);
          if (gameScene) {
            gameScene.scene.restart({ levelId: this.levelId });
          }
        },
      },
      {
        label: () => '⌂  MENÚ PRINCIPAL',
        action: () => {
          soundManager.playSFX('ui_click');
          this.scene.stop(SCENES.PAUSE);
          this.scene.stop(SCENES.HUD);
          this.scene.stop(SCENES.GAME);
          this.scene.start(SCENES.MENU);
        },
      },
    ];

    const startY = py0 + 86;
    const gapY = 40;
    const btnW = 246;
    const btnH = 30;

    options.forEach((opt, idx) => {
      const y = startY + idx * gapY;
      const container = this.add.container(GAME_WIDTH / 2, y);
      const bg = this.add.graphics();
      const txt = this.add
        .text(0, 0, opt.label(), {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '7.5px',
          color: '#FFF8D6',
        })
        .setOrigin(0.5);

      const zone = this.add
        .zone(0, 0, btnW, btnH)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      zone.on('pointerover', () => {
        if (this.selectedIndex !== idx) {
          this.selectedIndex = idx;
          soundManager.playSFX('ui_click');
          this.refreshVisuals();
        }
      });

      zone.on('pointerdown', () => {
        this.selectedIndex = idx;
        this.refreshVisuals();
        opt.action();
      });

      container.add([bg, txt, zone]);
      this.buttons.push({ container, bg, txt, opt, btnW, btnH });
    });

    this.refreshVisuals();

    // Keyboard controls
    this.input.keyboard.on('keydown', (ev) => {
      if (ev.code === 'Escape' || ev.code === 'KeyP') {
        ev.preventDefault();
        this.resumeGame();
      } else if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this.selectedIndex = (this.selectedIndex - 1 + this.buttons.length) % this.buttons.length;
        soundManager.playSFX('ui_click');
        this.refreshVisuals();
      } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        this.selectedIndex = (this.selectedIndex + 1) % this.buttons.length;
        soundManager.playSFX('ui_click');
        this.refreshVisuals();
      } else if (ev.code === 'Enter' || ev.code === 'Space') {
        this.buttons[this.selectedIndex].opt.action();
      }
    });
  }

  refreshVisuals() {
    this.buttons.forEach((b, idx) => {
      const active = idx === this.selectedIndex;
      b.bg.clear();
      b.bg.fillStyle(active ? 0x261a0b : 0x131b2c, 0.96);
      b.bg.fillRoundedRect(-b.btnW / 2, -b.btnH / 2, b.btnW, b.btnH, 4);
      b.bg.lineStyle(active ? 2 : 1, active ? 0xffe082 : 0x64748b, 1);
      b.bg.strokeRoundedRect(-b.btnW / 2, -b.btnH / 2, b.btnW, b.btnH, 4);

      b.txt.setText(b.opt.label());
      b.txt.setColor(active ? '#FFE082' : '#CBD5E1');
      b.container.setScale(active ? 1.03 : 1.0);
    });
  }

  resumeGame() {
    soundManager.playSFX('ui_click');
    this.scene.resume(SCENES.GAME);
    this.scene.stop(SCENES.PAUSE);
  }
}

export default PauseScene;
