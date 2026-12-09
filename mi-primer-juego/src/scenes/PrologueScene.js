import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, RENDER_SCALE, SCENES } from '../config/constants.js';
import { PROLOGUE_SLIDES } from '../config/prologueData.js';
import soundManager from '../systems/SoundManager.js';

/**
 * PrologueScene — Full-Screen 16:9 Greek Fresco Cinematic Prologue & Tayos Transition
 *
 * Supports starting at any slide (`{ startIndex: 2 }` for Acts III–VI right after confronting
 * Arkhon Hyperion in the Playable Alexandria Prologue):
 *  - Acto III: Confrontación en las Llamas (`ImagenesPrologo/3.jpeg`)
 *  - Acto IV:  La Activación del Monolito (`ImagenesPrologo/4.jpeg`)
 *  - Acto V:   La Explosión y el Destierro (`ImagenesPrologo/5.jpeg`)
 *  - Acto VI:  El Despertar en la Cueva de los Tayos (`ImagenesPrologo/6.jpeg`) -> Nivel 1-1
 */
export class PrologueScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PROLOGUE);
    this.startIndex = 0;
    this.slideIndex = 0;
    this.beatIndex = 0;
    this.activeImgSlot = 'a';
    this.kenBurnsElapsed = 0;
    this.kenBurnsDuration = 9500;
    this.typewriterTimer = null;
    this.fullSlideText = '';
    this.charIndex = 0;
    this.isTyping = false;
    this.transitioningOut = false;
    this.particles = [];
    this.domShakeLeft = 0;
    this.domShakeIntensity = 0;
  }

  init(data) {
    this.startIndex =
      data && typeof data.startIndex === 'number'
        ? Phaser.Math.Clamp(data.startIndex, 0, PROLOGUE_SLIDES.length - 1)
        : 0;
  }

  create() {
    soundManager.bindScene(this);
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    this.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);

    // Ensure gameplay HUD overlay is stopped while viewing full-screen cinematic frescoes
    if (this.scene.isActive(SCENES.HUD)) {
      this.scene.stop(SCENES.HUD);
    }

    this.slideIndex = this.startIndex;
    this.beatIndex = 0;
    this.transitioningOut = false;
    this.activeImgSlot = 'a';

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
    this.showSlide(this.startIndex);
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
    this.dialogueBoxGeom = {
      boxX: 14,
      boxY: 262,
      boxW: GAME_WIDTH - 28,
      boxH: 90,
    };
    const { boxX, boxY, boxW, boxH } = this.dialogueBoxGeom;

    // 1. Top-Left Act Title Pill (dynamically sized per slide; leaves top-center clear for Roman numerals III–VI!)
    this.headerBg = this.add.graphics().setDepth(12);

    this.chapterText = this.add
      .text(24, 20.5, '', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '9px',
        fontStyle: '700',
        color: '#FFE082',
      })
      .setResolution(2)
      .setOrigin(0, 0.5)
      .setDepth(13);

    // 2. Subtle Epigraph Quote Ribbon floating directly above the dialogue chamber
    this.epigraphBg = this.add.graphics().setDepth(10);
    this.epigraphBg.fillStyle(0x06080e, 0.84);
    this.epigraphBg.fillRoundedRect(boxX, boxY - 29, boxW, 26, 3);
    this.epigraphBg.lineStyle(1, 0xe5a93c, 0.48);
    this.epigraphBg.strokeRoundedRect(boxX, boxY - 29, boxW, 26, 3);

    this.epigraphText = this.add
      .text(GAME_WIDTH / 2, boxY - 16, '', {
        fontFamily: 'Georgia, "Cinzel", serif',
        fontSize: '9.2px',
        fontStyle: 'italic',
        color: '#FDE68A',
        align: 'center',
        lineSpacing: 1.5,
        wordWrap: { width: boxW - 24 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(11);

    // 3. Translucent 32-Bit Orichalcum Dialogue Chamber + Portrait Well
    this.dialogueChromeGfx = this.add.graphics().setDepth(10);

    this.prologuePortrait = this.add
      .image(boxX + 44, boxY + 45, 'hud_portrait_drakon')
      .setDisplaySize(68, 68)
      .setDepth(11);

    this.portraitFrameGfx = this.add.graphics().setDepth(12);

    this.speakerText = this.add
      .text(boxX + 100, boxY + 9, '', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '10.5px',
        fontStyle: '700',
        color: '#FFE082',
        letterSpacing: 0.8,
      })
      .setResolution(2)
      .setDepth(13);

    this.progressText = this.add
      .text(boxX + boxW - 12, boxY + 11, '', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '5.8px',
        color: '#FFE082',
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(1, 0)
      .setDepth(13);

    this.dialogueText = this.add
      .text(boxX + 92, boxY + 29, '', {
        fontFamily: 'Georgia, "Cinzel", serif',
        fontSize: '11px',
        color: '#F8FAFC',
        lineSpacing: 3.2,
        wordWrap: { width: boxW - 208 },
      })
      .setResolution(2)
      .setDepth(12);

    this.drawPrologueDialogueChrome('hud_portrait_drakon');

    // 4. `OMITIR >>` Button (Top-Right)
    const skipW = 138;
    const skipH = 21;
    const skipX = GAME_WIDTH - 16 - skipW / 2;
    const skipY = 20.5;

    const skipBg = this.add.graphics().setDepth(12);
    const drawSkip = (hover) => {
      skipBg.clear();
      skipBg.fillStyle(hover ? 0x9e2a2b : 0x0d121d, 0.86);
      skipBg.fillRoundedRect(skipX - skipW / 2, skipY - skipH / 2, skipW, skipH, 4);
      skipBg.lineStyle(1.5, hover ? 0xffe082 : 0xe5a93c, 0.95);
      skipBg.strokeRoundedRect(skipX - skipW / 2, skipY - skipH / 2, skipW, skipH, 4);
    };
    drawSkip(false);

    this.add
      .text(skipX, skipY, 'OMITIR [TAB] >>', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '5.8px',
        color: '#FFE8A3',
        padding: { top: 2, bottom: 1 },
      })
      .setResolution(2)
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

    // 5. `SIGUIENTE >` / `DESPERTAR >` Button (Bottom-Right inside dialogue chamber)
    const nextW = 104;
    const nextH = 25;
    const nextX = boxX + boxW - nextW / 2 - 9;
    const nextY = boxY + boxH - nextH / 2 - 9;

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
        fontSize: '6px',
        color: '#FFF8D6',
        padding: { top: 2, bottom: 1 },
      })
      .setResolution(2)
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

    const screenZone = this.add
      .zone(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, GAME_WIDTH, GAME_HEIGHT - 42)
      .setDepth(9)
      .setInteractive();
    screenZone.on('pointerdown', () => this.handleAdvanceInput());
  }

  resolveProloguePortraitKey(desiredKey) {
    if (desiredKey && this.textures.exists(desiredKey)) return desiredKey;
    const fallbackMap = {
      prologue_portrait_drakon: 'hud_portrait_drakon',
      prologue_portrait_drakon_fierce: 'hud_portrait_drakon_fierce',
      prologue_portrait_hyperion: 'hud_portrait_hyperion',
    };
    const fb = fallbackMap[desiredKey];
    if (fb && this.textures.exists(fb)) return fb;
    return 'hud_portrait_drakon';
  }

  applySpeakerAndPortrait(speaker, portraitKey) {
    const resolved = this.resolveProloguePortraitKey(portraitKey);
    if (this.speakerText) {
      this.speakerText.setText(speaker || 'CÓDICE DE ORICALCO');
    }
    this.drawPrologueDialogueChrome(portraitKey || resolved);
    if (this.prologuePortrait && this.textures.exists(resolved)) {
      this.prologuePortrait.setTexture(resolved);
      this.prologuePortrait.setDisplaySize(68, 68);
    }
  }

  drawPrologueDialogueChrome(portraitKey) {
    const { boxX, boxY, boxW, boxH } = this.dialogueBoxGeom;
    const keyStr = String(portraitKey);
    const isHyperion = keyStr.includes('hyperion');
    const isFierce = keyStr.includes('fierce');

    const theme = isHyperion
      ? {
          ribbonFill: 0x2b1e4a,
          ribbonTrim: 0x9f7aea,
          outerGold: 0xe5a93c,
          innerRim: 0x6b46c1,
          speakerHex: '#F3E8FF',
          emblemCol: 0xffd447,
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

    this.dialogueChromeGfx.clear();
    this.portraitFrameGfx.clear();

    // Semi-translucent chamber so the full-bleed 16:9 Greek fresco breathes subtly behind it
    this.dialogueChromeGfx.fillStyle(0x04060b, 0.9);
    this.dialogueChromeGfx.fillRect(boxX - 1, boxY - 1, boxW + 2, boxH + 2);
    this.dialogueChromeGfx.fillStyle(0x111824, 0.88);
    this.dialogueChromeGfx.fillRect(boxX, boxY, boxW, boxH);
    this.dialogueChromeGfx.fillStyle(0x0a0f18, 0.9);
    this.dialogueChromeGfx.fillRect(boxX + 4, boxY + 25, boxW - 8, boxH - 29);

    this.dialogueChromeGfx.lineStyle(2, theme.outerGold, 0.96);
    this.dialogueChromeGfx.strokeRect(boxX + 1, boxY + 1, boxW - 2, boxH - 2);
    this.dialogueChromeGfx.lineStyle(1, theme.innerRim, 0.6);
    this.dialogueChromeGfx.strokeRect(boxX + 4, boxY + 4, boxW - 8, boxH - 8);

    const rx = boxX + 88;
    const ry = boxY + 6;
    const rw = boxW - 96;
    const rh = 18;
    this.dialogueChromeGfx.fillStyle(theme.ribbonFill, 0.94);
    this.dialogueChromeGfx.fillRect(rx, ry, rw, rh);
    this.dialogueChromeGfx.lineStyle(1, theme.ribbonTrim, 0.85);
    this.dialogueChromeGfx.strokeRect(rx, ry, rw, rh);

    this.dialogueChromeGfx.fillStyle(theme.emblemCol, 1);
    this.dialogueChromeGfx.fillRect(rx + 4, ry + 6, 5, 5);
    this.dialogueChromeGfx.fillStyle(0x080b10, 1);
    this.dialogueChromeGfx.fillRect(rx + 6, ry + 8, 1, 1);

    const drawCornerClasp = (cx, cy) => {
      this.dialogueChromeGfx.fillStyle(0x06080d, 1);
      this.dialogueChromeGfx.fillRect(cx - 1, cy - 1, 6, 6);
      this.dialogueChromeGfx.fillStyle(0xffe082, 1);
      this.dialogueChromeGfx.fillRect(cx, cy, 4, 4);
      this.dialogueChromeGfx.fillStyle(0x8f5929, 1);
      this.dialogueChromeGfx.fillRect(cx + 2, cy + 2, 2, 2);
    };
    drawCornerClasp(boxX, boxY);
    drawCornerClasp(boxX + boxW - 4, boxY);
    drawCornerClasp(boxX, boxY + boxH - 4);
    drawCornerClasp(boxX + boxW - 4, boxY + boxH - 4);

    // 68x68 Recessed 32-Bit Portrait Frame
    const px = boxX + 10;
    const py = boxY + 11;
    const ps = 68;
    this.dialogueChromeGfx.fillStyle(0x161f2b, 1);
    this.dialogueChromeGfx.fillRect(px, py, ps, ps);
    this.portraitFrameGfx.lineStyle(2, theme.outerGold, 1);
    this.portraitFrameGfx.strokeRect(px - 1, py - 1, ps + 2, ps + 2);
    this.portraitFrameGfx.lineStyle(1, 0x06080d, 0.92);
    this.portraitFrameGfx.strokeRect(px, py, ps, ps);

    this.portraitFrameGfx.fillStyle(0xfff3b0, 1);
    this.portraitFrameGfx.fillRect(px - 2, py - 2, 4, 4);
    this.portraitFrameGfx.fillRect(px + ps - 2, py - 2, 4, 4);
    this.portraitFrameGfx.fillRect(px - 2, py + ps - 2, 4, 4);
    this.portraitFrameGfx.fillRect(px + ps - 2, py + ps - 2, 4, 4);

    if (this.speakerText) {
      this.speakerText.setColor(theme.speakerHex);
    }
  }

  createParticlePool() {
    this.particles = [];
    for (let i = 0; i < 34; i++) {
      const p = this.add
        .image(
          Phaser.Math.Between(18, GAME_WIDTH - 18),
          Phaser.Math.Between(16, 250),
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
        p.vx = Phaser.Math.FloatBetween(-22, 28);
        p.vy = Phaser.Math.FloatBetween(-60, -24);
        p.sprite.setScale(Phaser.Math.FloatBetween(0.65, 1.2));
      } else if (mode === 'orichalcum_sparks') {
        p.sprite.setTexture('vfx_spark');
        p.sprite.setTint(i % 3 === 0 ? 0x00f5d4 : 0xffe082);
        p.vx = Phaser.Math.FloatBetween(-48, 48);
        p.vy = Phaser.Math.FloatBetween(-78, -32);
        p.sprite.setScale(Phaser.Math.FloatBetween(0.75, 1.35));
      } else if (mode === 'biolum_spores') {
        p.sprite.setTexture('vfx_spore');
        p.sprite.clearTint();
        p.vx = Phaser.Math.FloatBetween(-10, 10);
        p.vy = Phaser.Math.FloatBetween(-18, -6);
        p.sprite.setScale(Phaser.Math.FloatBetween(0.75, 1.25));
      } else {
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
      } else if (
        ev.code === 'Space' ||
        ev.code === 'Enter' ||
        ev.code === 'ArrowRight' ||
        ev.code === 'KeyE'
      ) {
        ev.preventDefault();
        this.handleAdvanceInput();
      }
    });
  }

  getSlideBeats(slide) {
    if (Array.isArray(slide.beats) && slide.beats.length > 0) {
      return slide.beats;
    }
    return [
      {
        speaker: slide.speaker || 'CÓDICE DE ORICALCO',
        portrait: slide.portrait || 'hud_portrait_drakon',
        text: slide.text || '',
      },
    ];
  }

  showSlide(index) {
    const slide = PROLOGUE_SLIDES[index];
    if (!slide) {
      this.startFirstLevel();
      return;
    }

    this.slideIndex = index;
    this.beatIndex = 0;
    this.kenBurnsElapsed = 0;
    this.currentSlide = slide;

    // Crossfade full-screen 16:9 2.7K frescoes smoothly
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

    this.chapterText.setText(`${slide.roman}  •  ${slide.title}`);
    if (this.headerBg) {
      const pillW = Math.max(180, Math.ceil(this.chapterText.width) + 18);
      this.headerBg.clear();
      this.headerBg.fillStyle(0x070a12, 0.86);
      this.headerBg.fillRoundedRect(16, 10, pillW, 21, 4);
      this.headerBg.lineStyle(1.5, 0xe5a93c, 0.92);
      this.headerBg.strokeRoundedRect(16, 10, pillW, 21, 4);
    }
    this.epigraphText.setText(slide.epigraph || '');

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
    } else if (index > this.startIndex) {
      soundManager.playSFX('ui_click');
    }

    this.showBeat(0);
  }

  showBeat(beatIdx) {
    const slide = this.currentSlide;
    if (!slide) return;
    const beats = this.getSlideBeats(slide);
    const beat = beats[beatIdx] || beats[0];
    this.beatIndex = beatIdx;

    const isFinalSlide = this.slideIndex === PROLOGUE_SLIDES.length - 1;
    const isFinalBeat = beatIdx >= beats.length - 1;

    this.progressText.setText(
      `${slide.roman} / VI  (${beatIdx + 1}/${beats.length})`
    );
    this.nextBtnLabel.setText(
      isFinalSlide && isFinalBeat ? 'DESPERTAR >' : 'SIGUIENTE >'
    );

    this.applySpeakerAndPortrait(beat.speaker, beat.portrait);
    this.startTypewriter(beat.text);
  }

  startTypewriter(text) {
    if (this.typewriterTimer) {
      this.typewriterTimer.remove(false);
    }
    this.fullSlideText = text;
    this.charIndex = 0;
    this.isTyping = true;
    this.dialogueText.setText('');

    if (!text || text.length === 0) {
      this.isTyping = false;
      return;
    }

    this.typewriterTimer = this.time.addEvent({
      delay: 18,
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
    if (this.transitioningOut || !this.currentSlide) return;

    if (this.isTyping) {
      if (this.typewriterTimer) this.typewriterTimer.remove(false);
      this.isTyping = false;
      this.dialogueText.setText(this.fullSlideText);
      soundManager.playSFX('ui_click');
      return;
    }

    const beats = this.getSlideBeats(this.currentSlide);
    if (this.beatIndex < beats.length - 1) {
      soundManager.playSFX('ui_click');
      this.showBeat(this.beatIndex + 1);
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

    this.cameras.main.fadeOut(480, 7, 10, 16);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.cleanupDOMAndTimers();
      this.scene.start(SCENES.GAME, { levelId: '1-1' });
    });
  }

  update(time, delta) {
    if (this.currentSlide && this.activeImgElem) {
      this.kenBurnsElapsed = Math.min(this.kenBurnsDuration, this.kenBurnsElapsed + delta);
      const t = this.kenBurnsElapsed / this.kenBurnsDuration;
      const kb = this.currentSlide.kenBurns;
      const scale = Phaser.Math.Linear(kb.fromScale, kb.toScale, t);
      const tx = Phaser.Math.Linear(kb.fromX, kb.toX, t);
      const ty = Phaser.Math.Linear(kb.fromY, kb.toY, t);
      this.activeImgElem.style.transform = `scale(${scale.toFixed(4)}) translate(${tx.toFixed(3)}%, ${ty.toFixed(3)}%)`;
    }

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

    const dt = delta / 1000;
    for (const p of this.particles) {
      p.phase += dt * 3;
      p.sprite.x += (p.vx + Math.sin(p.phase) * 10) * dt;
      p.sprite.y += p.vy * dt;

      if (p.sprite.y < 14) {
        p.sprite.y = 248;
        p.sprite.x = Phaser.Math.Between(18, GAME_WIDTH - 18);
      }
      if (p.sprite.x < 14) p.sprite.x = GAME_WIDTH - 14;
      if (p.sprite.x > GAME_WIDTH - 14) p.sprite.x = 14;
    }
  }
}

export default PrologueScene;
