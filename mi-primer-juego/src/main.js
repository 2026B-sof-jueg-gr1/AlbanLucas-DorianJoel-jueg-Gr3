import Phaser from 'phaser';
import { RENDER_WIDTH, RENDER_HEIGHT, PLAYER_CONFIG } from './config/constants.js';
import soundManager from './systems/SoundManager.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { PrologueScene } from './scenes/PrologueScene.js';
import { GameScene } from './scenes/GameScene.js';
import { HUDScene } from './scenes/HUDScene.js';
import { PauseScene } from './scenes/PauseScene.js';

async function bootstrapGame() {
  // Probe `assets/audio/` so any user-dropped .wav/.mp3/.ogg files load automatically
  await soundManager.discoverExternalAudio();

  const config = {
    type: Phaser.AUTO,
    parent: 'phaser-container',
    width: RENDER_WIDTH,
    height: RENDER_HEIGHT,
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    transparent: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: PLAYER_CONFIG.GRAVITY_Y },
        debug: false,
      },
    },
    scene: [BootScene, MenuScene, PrologueScene, GameScene, HUDScene, PauseScene],
  };

  // Unlock Web Audio API cleanly on first user gesture
  const unlockAudio = () => {
    soundManager.ensureContext();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);

  const game = new Phaser.Game(config);
  window.__AETERNA_GAME__ = game;
  return game;
}

bootstrapGame();
