import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, SCENES } from '../config/constants.js';
import { PROLOGUE_SLIDES } from '../config/prologueData.js';
import soundManager from '../systems/SoundManager.js';

/**
 * PrologueScene — Dynamic 6-Slide Greek Fresco Cinematic Prologue
 *
 * - Renders the 6 high-resolution Greek illustrations crisply in the synchronized `#prologue-bg-layer`
 *   with smooth crossfades + cinematic Ken Burns zoom/pan + synced impact shakes, while Phaser renders
 *   per-scene particles (embers, Orichalcum sparks, bioluminescent spores), golden flashes,
 *   Greek meander dialogue frame, typewriter text, `OMITIR PRÓLOGO >>` and `SIGUIENTE >` controls.
 */
export class PrologueScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PROLOGUE);
    this.slideIndex = 0;
    this.activeImgSlot = 'a';
    this.kenBurnsElapsed = 0;
    this.kenBurnsDuration = 8500;
    this.typewriterTimer = null;
    this.fullSlideText = '';
    this.charIndex = 0;
    this.isTyping = false;
    this.transitioningOut = false;
    this.particles = [];
    this.domShakeLeft = 0;
    this.domShakeIntensity = 0;
  }

  create() {
    soundManager.bindScene(this);
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');

    this.slideIndex = 0;
    this.transitioningOut = false;
    this.activeImgSlot = 'a';

    // Hide Menu GIF, show High-Res Prologue Stage
    const menuLayer = document.getElementById('menu-bg-layer');
    if (menuLayer) menuLayer.classList.remove('active');

    this.prologueLayer = document.getElementById('prologue-bg-layer');
    this.prologueFrame = document.getElementById('prologue-frame');
    this.slideImgA = document.getElementById('prologue-slide-a');
    this.slideImgB = document.getElementById('prologue-slide-b');

    if (this.prologueLayer) this.prologueLayer.classList.add('active');
    if (this.slideImgA) {
      this.slideImgA.classList.remove('visible');
      this.slideImgA.removeAttribute('src');
    }
    if (this.slideImgB) {
      this.slideImgB.classList.remove('visible');
      this.slideImgB.removeAttribute('src');
    }

    this.events.once('shutdown', () => {
      this.cleanupDOMAndTimers();
    });

    soundManager.playBGM('prologue_theme');

    this.createOverlayUI();
    this.createParticlePool();
    this.setupControls();

    this.cameras.main.fadeIn(420, 7, 9, 14);
    this.showSlide(0);
  }

  cleanupDOMAndTimers() {
    if (this.typewriterTimer) {
      this.typewriterTimer.remove(false);
      this.typewriterTimer = null;
    }
    if (this.prologueLayer) {
      this.prologueLayer.classList.remove('active');
    }
    if (this.prologueFrame) {
      this.prologueFrame.style.transform = '';
    }
  }

  createOverlayUI() {
    const ui = this.add.graphics().setDepth(10);

    // Lower semi-transparent dialogue frame (y: 256..352) leaving upper 70% clear for fresco
    const boxX = 16;
    const boxY = 258;
    const boxW = GAME_WIDTH - 32;
    const boxH = 92;

    ui.fillStyle(0x080b12, 0.93);
    ui.fillRoundedRect(boxX, boxY, boxW, boxH, 5);
    ui.lineStyle(2, 0xe5a93c, 0.95);
    ui.strokeRoundedRect(boxX, boxY, boxW, boxH, 5);
    ui.lineStyle(1, 0xffe082, 0.35);
    ui.strokeRoundedRect(boxX + 3, boxY + 3, boxW - 6, boxH - 6, 3);

    // Greek meander pattern along top of dialogue box
    ui.fillStyle(0xe5a93c, 0.72);
    for (let x = boxX + 10; x < boxX + boxW - 14; x += 12) {
      ui.fillRect(x, boxY + 5, 7, 2);
      ui.fillRect(x, boxY + 5, 2, 4);
    }

    // Chapter Header Pill (top-left over fresco frame)
    const headerBg = this.add.graphics().setDepth(12);
    headerBg.fillStyle(0x080b12, 0.82);
    headerBg.fillRoundedRect(20, 14, 275, 22, 4);
    headerBg.lineStyle(1, 0xe5a93c, 0.85);
    headerBg.strokeRoundedRect(20, 14, 275, 22, 4);

    this.chapterText = this.add
      .text(30, 25, '', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '11px',
        fontStyle: '700',
        color: '#FFE082',
      })
      .setOrigin(0, 0.5)
      .setDepth(13);

    // Slide progress indicator (`1 / 6`)
    this.progressText = this.add
      .text(boxX + 12, boxY + 16, 'I / VI', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px',
        color: '#E5A93C',
      })
      .setDepth(12);

    // Narrative Typewriter Text
    this.dialogueText = this.add
      .text(boxX + 12, boxY + 30, '', {
        fontFamily: 'Georgia, "Cinzel", serif',
        fontSize: '12px',
        color: '#F8FAFC',
        lineSpacing: 4,
        wordWrap: { width: boxW - 125 },
      })
      .setDepth(12);

    // `OMITIR PRÓLOGO >>` Button (Top-Right)
    const skipW = 148;
    const skipH = 22;
    const skipX = GAME_WIDTH - 20 - skipW / 2;
    const skipY = 25;

    const skipBg = this.add.graphics().setDepth(12);
    const drawSkip = (hover) => {
      skipBg.clear();
      skipBg.fillStyle(hover ? 0x9e2a2b : 0x161c29, 0.9);
      skipBg.fillRoundedRect(skipX - skipW / 2, skipY - skipH / 2, skipW, skipH, 4);
      skipBg.lineStyle(1.5, hover ? 0xffe082 : 0xe5a93c, 1);
      skipBg.strokeRoundedRect(skipX - skipW / 2, skipY - skipH / 2, skipW, skipH, 4);
    };
    drawSkip(false);

    this.add
      .text(skipX, skipY, 'OMITIR PRÓLOGO >>', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6.5px',
        color: '#FFE8A3',
      })
      .setOrigin(0.5)
      .setDepth(13);

    const skipZone = this.add
      .zone(skipX, skipY, skipW, skipH)
      .setOrigin(0.5)
      .setDepth(14)
      .setInteractive({ useHandCursor: true });

    skipZone.on('pointerover', () => drawSkip(true));
    skipZone.on('pointerout', () => drawSkip(false));
    skipZone.on('pointerdown', (pointer, localX, localY, event) => {
      if (event) event.stopPropagation();
      soundManager.playSFX('ui_click');
      this.startFirstLevel();
    });

    // `SIGUIENTE >` Button (Bottom-Right inside dialogue box)
    const nextW = 98;
    const nextH = 26;
    const nextX = boxX + boxW - nextW / 2 - 10;
    const nextY = boxY + boxH - nextH / 2 - 10;

    const nextBg = this.add.graphics().setDepth(12);
    const drawNext = (hover) => {
      nextBg.clear();
      nextBg.fillStyle(hover ? 0x8f5929 : 0x261a0b, 0.95);
      nextBg.fillRoundedRect(nextX - nextW / 2, nextY - nextH / 2, nextW, nextH, 4);
      nextBg.lineStyle(1.5, 0xffe082, 1);
      nextBg.strokeRoundedRect(nextX - nextW / 2, nextY - nextH / 2, nextW, nextH, 4);
    };
    drawNext(false);

    this.nextBtnLabel = this.add
      .text(nextX, nextY, 'SIGUIENTE >', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6.5px',
        color: '#FFF8D6',
      })
      .setOrigin(0.5)
      .setDepth(13);

    const nextZone = this.add
      .zone(nextX, nextY, nextW, nextH)
      .setOrigin(0.5)
      .setDepth(14)
      .setInteractive({ useHandCursor: true });

    nextZone.on('pointerover', () => drawNext(true));
    nextZone.on('pointerout', () => drawNext(false));
    nextZone.on('pointerdown', (pointer, localX, localY, event) => {
      if (event) event.stopPropagation();
      this.handleAdvanceInput();
    });

    // Click anywhere on dialogue box / screen to advance
    const screenZone = this.add
      .zone(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 24, GAME_WIDTH, GAME_HEIGHT - 48)
      .setDepth(9)
      .setInteractive();
    screenZone.on('pointerdown', () => this.handleAdvanceInput());
  }

  createParticlePool() {
    this.particles = [];
    for (let i = 0; i < 32; i++) {
      const p = this.add
        .image(
          Phaser.Math.Between(24, GAME_WIDTH - 24),
          Phaser.Math.Between(20, 248),
          'vfx_spark'
        )
        .setDepth(8)
        .setAlpha(0.75);
      this.particles.push({
        sprite: p,
        vx: 0,
        vy: -20,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  configureParticlesForSlide(mode) {
    this.currentParticleMode = mode;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (mode === 'embers') {
        p.sprite.setTexture('vfx_spark');
        p.sprite.setTint(i % 2 === 0 ? 0xff5a1f : 0xffb703);
        p.vx = Phaser.Math.FloatBetween(-20, 28);
        p.vy = Phaser.Math.FloatBetween(-58, -24);
        p.sprite.setScale(Phaser.Math.FloatBetween(0.7, 1.25));
      } else if (mode === 'orichalcum_sparks') {
        p.sprite.setTexture('vfx_spark');
        p.sprite.setTint(i % 3 === 0 ? 0x00f5d4 : 0xffe082);
        p.vx = Phaser.Math.FloatBetween(-45, 45);
        p.vy = Phaser.Math.FloatBetween(-75, -30);
        p.sprite.setScale(Phaser.Math.FloatBetween(0.8, 1.4));
      } else if (mode === 'biolum_spores') {
        p.sprite.setTexture('vfx_spore');
        p.sprite.clearTint();
        p.vx = Phaser.Math.FloatBetween(-10, 10);
        p.vy = Phaser.Math.FloatBetween(-18, -6);
        p.sprite.setScale(Phaser.Math.FloatBetween(0.8, 1.3));
      } else {
        // dust_gold (Serapeo library motes)
        p.sprite.setTexture('vfx_spark');
        p.sprite.setTint(0xe5a93c);
        p.vx = Phaser.Math.FloatBetween(-8, 12);
        p.vy = Phaser.Math.FloatBetween(-15, -5);
        p.sprite.setScale(Phaser.Math.FloatBetween(0.5, 0.85));
      }
    }
  }

  setupControls() {
    this.input.keyboard.on('keydown', (ev) => {
      if (this.transitioningOut) return;
      if (ev.code === 'Escape' || ev.code === 'Tab') {
        ev.preventDefault();
        soundManager.playSFX('ui_click');
        this.startFirstLevel();
      } else if (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'ArrowRight') {
        ev.preventDefault();
        this.handleAdvanceInput();
      }
    });
  }

  showSlide(index) {
    const slide = PROLOGUE_SLIDES[index];
    if (!slide) {
      this.startFirstLevel();
      return;
    }

    this.slideIndex = index;
    this.kenBurnsElapsed = 0;
    this.currentSlide = slide;

    // Crossfade high-res DOM image slots
    const incoming = this.activeImgSlot === 'a' ? this.slideImgA : this.slideImgB;
    const outgoing = this.activeImgSlot === 'a' ? this.slideImgB : this.slideImgA;
    this.activeImgElem = incoming;
    this.activeImgSlot = this.activeImgSlot === 'a' ? 'b' : 'a';

    if (incoming) {
      incoming.src = slide.src;
      incoming.style.transform = `scale(${slide.kenBurns.fromScale}) translate(${slide.kenBurns.fromX}%, ${slide.kenBurns.fromY}%)`;
      incoming.classList.add('visible');
    }
    if (outgoing) {
      outgoing.classList.remove('visible');
    }

    // Update UI headers
    this.chapterText.setText(`${slide.roman}  •  ${slide.title}`);
    this.progressText.setText(`ESCENA ${index + 1} / ${PROLOGUE_SLIDES.length}`);
    this.nextBtnLabel.setText(index === PROLOGUE_SLIDES.length - 1 ? 'DESPERTAR >' : 'SIGUIENTE >');

    // Particles, Flash, Shake & Sound Hooks
    this.configureParticlesForSlide(slide.particles);

    if (slide.flashOnEnter) {
      const f = slide.flashOnEnter;
      this.cameras.main.flash(f.duration, f.r, f.g, f.b, true);
    }

    if (slide.shake) {
      this.cameras.main.shake(slide.shake.duration, slide.shake.intensity);
      this.domShakeLeft = slide.shake.duration;
      this.domShakeIntensity = slide.shake.intensity * 320;
    }

    if (slide.impactSfx) {
      soundManager.playSFX('prologue_impact');
    } else if (index > 0) {
      soundManager.playSFX('ui_click');
    }

    // Start Typewriter Text
    this.startTypewriter(slide.text);
  }

  startTypewriter(text) {
    if (this.typewriterTimer) {
      this.typewriterTimer.remove(false);
    }
    this.fullSlideText = text;
    this.charIndex = 0;
    this.isTyping = true;
    this.dialogueText.setText('');

    this.typewriterTimer = this.time.addEvent({
      delay: 20,
      repeat: text.length - 1,
      callback: () => {
        this.charIndex++;
        this.dialogueText.setText(this.fullSlideText.slice(0, this.charIndex));
        if (this.charIndex >= this.fullSlideText.length) {
          this.isTyping = false;
        }
      },
    });
  }

  handleAdvanceInput() {
    if (this.transitioningOut) return;

    if (this.isTyping) {
      if (this.typewriterTimer) this.typewriterTimer.remove(false);
      this.isTyping = false;
      this.dialogueText.setText(this.fullSlideText);
      soundManager.playSFX('ui_click');
      return;
    }

    if (this.slideIndex < PROLOGUE_SLIDES.length - 1) {
      this.showSlide(this.slideIndex + 1);
    } else {
      this.startFirstLevel();
    }
  }

  startFirstLevel() {
    if (this.transitioningOut) return;
    this.transitioningOut = true;
    soundManager.playSFX('checkpoint');

    this.cameras.main.fadeOut(450, 7, 10, 16);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.cleanupDOMAndTimers();
      this.scene.start(SCENES.GAME, { levelId: '1-1' });
    });
  }

  update(time, delta) {
    // 1. Update smooth Ken Burns zoom/pan on active high-res illustration
    if (this.currentSlide && this.activeImgElem) {
      this.kenBurnsElapsed = Math.min(this.kenBurnsDuration, this.kenBurnsElapsed + delta);
      const t = this.kenBurnsElapsed / this.kenBurnsDuration;
      const kb = this.currentSlide.kenBurns;
      const scale = Phaser.Math.Linear(kb.fromScale, kb.toScale, t);
      const tx = Phaser.Math.Linear(kb.fromX, kb.toX, t);
      const ty = Phaser.Math.Linear(kb.fromY, kb.toY, t);
      this.activeImgElem.style.transform = `scale(${scale.toFixed(4)}) translate(${tx.toFixed(3)}%, ${ty.toFixed(3)}%)`;
    }

    // 2. Sync DOM fresco frame shake with Phaser camera shake
    if (this.domShakeLeft > 0 && this.prologueFrame) {
      this.domShakeLeft -= delta;
      if (this.domShakeLeft > 0) {
        const ox = (Math.random() * 2 - 1) * this.domShakeIntensity;
        const oy = (Math.random() * 2 - 1) * this.domShakeIntensity;
        this.prologueFrame.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px)`;
      } else {
        this.prologueFrame.style.transform = '';
      }
    }

    // 3. Animate floating scene particles within fresco frame area
    const dt = delta / 1000;
    for (const p of this.particles) {
      p.phase += dt * 3;
      p.sprite.x += (p.vx + Math.sin(p.phase) * 10) * dt;
      p.sprite.y += p.vy * dt;

      if (p.sprite.y < 14) {
        p.sprite.y = 248;
        p.sprite.x = Phaser.Math.Between(24, GAME_WIDTH - 24);
      }
      if (p.sprite.x < 18) p.sprite.x = GAME_WIDTH - 18;
      if (p.sprite.x > GAME_WIDTH - 18) p.sprite.x = 18;
    }
  }
}

export default PrologueScene;
