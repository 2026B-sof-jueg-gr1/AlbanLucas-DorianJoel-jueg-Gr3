import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, SCENES } from '../config/constants.js';
import { PROLOGUE_SLIDES, MENU_COVER_GIF } from '../config/prologueData.js';
import { PixelArtFactory } from '../graphics/PixelArtFactory.js';
import soundManager from '../systems/SoundManager.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  preload() {
    this.cameras.main.setBackgroundColor('#070A10');

    // Loading frame UI
    const barW = 280;
    const barH = 14;
    const bx = (GAME_WIDTH - barW) / 2;
    const by = GAME_HEIGHT / 2 + 12;

    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 22, 'FORJANDO EL CÓDICE DE ORICALCO...', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '14px',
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

    // Generate all 16-bit Pixel Art spritesheets, tiles, HUD portraits & parallax layers
    PixelArtFactory.generateAll(this);

    // Initialize shared run registry
    this.registry.set('score', 0);
    this.registry.set('dracmas', 0);
    this.registry.set('collectedPlanchas', []);

    this.scene.start(SCENES.MENU);
  }
}

export default BootScene;
