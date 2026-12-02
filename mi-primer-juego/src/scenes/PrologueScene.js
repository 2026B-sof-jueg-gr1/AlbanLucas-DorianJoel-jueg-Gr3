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
    this.dialogueBoxGeom = {
      boxX: 14,
      boxY: 255,
      boxW: GAME_WIDTH - 28,
      boxH: 96,
    };
    const { boxX, boxY, boxW, boxH } = this.dialogueBoxGeom;

    // Ornate 16-bit Dialogue Frame + Speaker Ribbon + Portrait Well
    this.dialogueChromeGfx = this.add.graphics().setDepth(10);

    // Character Portrait inside left sculpted 72x72 frame
    this.prologuePortrait = this.add
      .image(boxX + 46, boxY + 48, 'prologue_portrait_drakon')
      .setDisplaySize(72, 72)
      .setDepth(11);

    this.portraitFrameGfx = this.add.graphics().setDepth(12);

    // Chapter Header Pill (top-left over fresco frame)
    const headerBg = this.add.graphics().setDepth(12);
    headerBg.fillStyle(0x080b12, 0.86);
    headerBg.fillRoundedRect(20, 14, 285, 22, 4);
    headerBg.lineStyle(1.5, 0xe5a93c, 0.9);
    headerBg.strokeRoundedRect(20, 14, 285, 22, 4);

    this.chapterText = this.add
      .text(30, 25, '', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '11px',
        fontStyle: '700',
        color: '#FFE082',
      })
      .setOrigin(0, 0.5)
      .setDepth(13);

    // Speaker Nameplate inside header ribbon
    this.speakerText = this.add
      .text(boxX + 104, boxY + 10, '', {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '11px',
        fontStyle: '700',
        color: '#FFE082',
        letterSpacing: 1,
      })
      .setDepth(13);

    // Slide progress indicator (`ESCENA 1 / 6`) aligned right on header ribbon
    this.progressText = this.add
      .text(boxX + boxW - 14, boxY + 12, 'ESCENA 1 / 6', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '6.5px',
        color: '#FFE082',
      })
      .setOrigin(1, 0)
      .setDepth(13);

    // Narrative Typewriter Text
    this.dialogueText = this.add
      .text(boxX + 96, boxY + 31, '', {
        fontFamily: 'Georgia, "Cinzel", serif',
        fontSize: '11.5px',
        color: '#F8FAFC',
        lineSpacing: 3.5,
        wordWrap: { width: boxW - 210 },
      })
      .setDepth(12);

    this.drawPrologueDialogueChrome('prologue_portrait_drakon');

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
      this.prologuePortrait.setDisplaySize(72, 72);
    }
  }

  drawPrologueDialogueChrome(portraitKey) {
    const { boxX, boxY, boxW, boxH } = this.dialogueBoxGeom;
    const isHyperion = String(portraitKey).includes('hyperion');
    const isFierce = String(portraitKey).includes('fierce');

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

    // 1. Outer silhouette & Slate-Abyssal Dialogue Chamber
    this.dialogueChromeGfx.fillStyle(0x04060b, 0.98);
    this.dialogueChromeGfx.fillRect(boxX - 1, boxY - 1, boxW + 2, boxH + 2);
    this.dialogueChromeGfx.fillStyle(0x131b27, 0.97);
    this.dialogueChromeGfx.fillRect(boxX, boxY, boxW, boxH);
    this.dialogueChromeGfx.fillStyle(0x0c121b, 0.97);
    this.dialogueChromeGfx.fillRect(boxX + 4, boxY + 26, boxW - 8, boxH - 30);

    // 2. Double-Beveled Orichalcum Border
    this.dialogueChromeGfx.lineStyle(2, theme.outerGold, 1);
    this.dialogueChromeGfx.strokeRect(boxX + 1, boxY + 1, boxW - 2, boxH - 2);
    this.dialogueChromeGfx.lineStyle(1, theme.innerRim, 0.65);
    this.dialogueChromeGfx.strokeRect(boxX + 4, boxY + 4, boxW - 8, boxH - 8);

    this.dialogueChromeGfx.fillStyle(0xfff0a8, 0.85);
    this.dialogueChromeGfx.fillRect(boxX + 2, boxY + 1, boxW - 4, 1);

    // 3. Speaker Header Ribbon (to the right of portrait well)
    const rx = boxX + 92;
    const ry = boxY + 7;
    const rw = boxW - 100;
    const rh = 19;
    this.dialogueChromeGfx.fillStyle(theme.ribbonFill, 0.96);
    this.dialogueChromeGfx.fillRect(rx, ry, rw, rh);
    this.dialogueChromeGfx.lineStyle(1, theme.ribbonTrim, 0.85);
    this.dialogueChromeGfx.strokeRect(rx, ry, rw, rh);

    // Spartan / Atlantean Medallion Emblem on Ribbon Left
    this.dialogueChromeGfx.fillStyle(theme.emblemCol, 1);
    this.dialogueChromeGfx.fillRect(rx + 4, ry + 7, 5, 5);
    this.dialogueChromeGfx.fillStyle(0x080b10, 1);
    this.dialogueChromeGfx.fillRect(rx + 6, ry + 9, 1, 1);

    // Subtle Greek Meander (Greca) pattern dynamically spaced between speaker title and scene counter
    const minMeanderX = this.speakerText
      ? Math.max(rx + 250, Math.ceil(this.speakerText.x + this.speakerText.width + 14))
      : rx + 250;
    const maxMeanderX = this.progressText
      ? Math.floor(this.progressText.x - this.progressText.width - 14)
      : boxX + boxW - 105;
    this.dialogueChromeGfx.fillStyle(theme.outerGold, 0.45);
    for (let mx = minMeanderX; mx <= maxMeanderX - 6; mx += 10) {
      this.dialogueChromeGfx.fillRect(mx, ry + 5, 6, 1);
      this.dialogueChromeGfx.fillRect(mx + 5, ry + 5, 1, 5);
      this.dialogueChromeGfx.fillRect(mx + 2, ry + 9, 4, 1);
      this.dialogueChromeGfx.fillRect(mx + 2, ry + 10, 1, 3);
      this.dialogueChromeGfx.fillRect(mx, ry + 13, 6, 1);
    }

    // 4 Corner Clasps on Dialogue Box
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

    // 5. Recessed Portrait Well & Chiseled Gold Frame (72x72 centered at boxX+46, boxY+48)
    const px = boxX + 10;
    const py = boxY + 12;
    const ps = 72;

    this.dialogueChromeGfx.fillStyle(0x19222e, 1);
    this.dialogueChromeGfx.fillRect(px, py, ps, ps);

    this.portraitFrameGfx.lineStyle(2, theme.outerGold, 1);
    this.portraitFrameGfx.strokeRect(px - 1, py - 1, ps + 2, ps + 2);
    this.portraitFrameGfx.lineStyle(1, 0x06080d, 0.92);
    this.portraitFrameGfx.strokeRect(px, py, ps, ps);

    // 4 Corner Rivets on Portrait Frame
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

    // Update UI headers & Character Portrait
    this.chapterText.setText(`${slide.roman}  •  ${slide.title}`);
    this.progressText.setText(`ESCENA ${index + 1} / ${PROLOGUE_SLIDES.length}`);
    this.nextBtnLabel.setText(index === PROLOGUE_SLIDES.length - 1 ? 'DESPERTAR >' : 'SIGUIENTE >');
    this.midSwitched = false;
    this.applySpeakerAndPortrait(slide.speaker, slide.portrait);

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
    this.startTypewriter(slide);
  }

  startTypewriter(slide) {
    if (this.typewriterTimer) {
      this.typewriterTimer.remove(false);
    }
    const text = slide.text;
    this.fullSlideText = text;
    this.charIndex = 0;
    this.isTyping = true;
    this.dialogueText.setText('');

    this.typewriterTimer = this.time.addEvent({
      delay: 20,
      repeat: text.length - 1,
      callback: () => {
        this.charIndex++;
        if (
          !this.midSwitched &&
          slide.midSwitchAtChar &&
          this.charIndex >= slide.midSwitchAtChar
        ) {
          this.midSwitched = true;
          this.applySpeakerAndPortrait(slide.midSpeaker, slide.midPortrait);
        }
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
      if (
        !this.midSwitched &&
        this.currentSlide &&
        this.currentSlide.midSwitchAtChar
      ) {
        this.midSwitched = true;
        this.applySpeakerAndPortrait(
          this.currentSlide.midSpeaker,
          this.currentSlide.midPortrait
        );
      }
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
