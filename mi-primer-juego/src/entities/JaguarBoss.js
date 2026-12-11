import Phaser from 'phaser';
import soundManager from '../systems/SoundManager.js';

/**
 * JaguarBoss — El Jaguar Guardián de los Tayos (Jefe del Mundo 1)
 *
 * Implementación completa según `assets/Jaguar/Ataques.md` y `SpritesJaguar.jpeg` (46 frames):
 *  - Movilidad Ágil (IDLE & ROAR / STALKING & RUN): acecho bajo, carrera veloz y saltos hacia repisas.
 *  - Ataque 1 — Zarpazo de Oricalco (Orichalcum Claw Slash): salto medio con doble barrido frontal de garras
 *    doradas (aturdible 1.5s mediante Parry Solar).
 *  - Ataque 2 — Disparo de Energía por la Cola (Pulse Tail Shot): estilo Neon Tiger (MMX3), carga esfera en la
 *    cola prensil y lanza ráfagas directas (1-3 esferas) o disparos parabólicos que rebotan en la arena
 *    (reflejables contra el Jaguar mediante Parry Solar).
 *  - Ataque 3 — Salto Meteorito / Embestida en Caída (Meteor Leap / Pounce): trepa a las repisas superiores
 *    y cae en picada diagonal aplastante generando onda de choque y ventana vulnerable al Golpe Descendente Aéreo.
 *  - Ataque 4 — Rugido Sísmico (Golden Roar / Seismic Burst): se planta en el centro de la arena liberando ondas
 *    concéntricas doradas y desprendiendo estalactitas y rocas del techo.
 *  - Derrota (12 HP -> 0 HP): ruge en sumisión, sus marcas se apaciguan y deja caer el Vellocino de Oro.
 */
export class JaguarBoss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, arenaBounds) {
    super(scene, x, y, 'boss_jaguar', 0);
    this.scene = scene;
    this.arenaBounds = arenaBounds;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(16);
    // 224x144 native 32-bit pixels rendered at 0.5x -> 112x72 world units!
    this.setScale(0.5);
    this.body.setAllowGravity(true);
    this.body.setCollideWorldBounds(true);
    // Symmetric 62x36 world hitbox (124x72 unscaled px) centered at X=112, feet at GROUND_Y=132!
    this.body.setSize(124, 72);
    this.body.setOffset(50, 60);
    this.body.setMaxVelocity(520, 620);

    this.maxHP = 18;
    this.hp = this.maxHP;
    this.phase = 1;
    this.facing = -1;
    this.isActive = false;
    this.isDefeated = false;

    this.state = 'IDLE';
    this.stateTimer = 650;
    this.stunTimer = 0;
    this.hurtFlashTimer = 0;
    this.hurtAnimTimer = 0;
    this.invulnTimer = 0;

    // Attack sequencing & sub-phase state
    this.attackCounter = 0;
    this.tailVariantCounter = 0;
    this.tailShotsRemaining = 0;
    this.tailShotIntervalTimer = 0;
    this.tailMode = 'DIRECT'; // 'DIRECT' | 'PARABOLIC'
    this.targetPerch = null;
    this.diveTargetX = x;
    this.diveTargetY = y;
    this.seismicPulseHitDone = false;

    this.auraGfx = scene.add.graphics().setDepth(15);
    this.fxGfx = scene.add.graphics().setDepth(19);
    this.setFlipX(true);
    this.play('jaguar_idle');
  }

  activateFight() {
    if (this.isActive || this.isDefeated) return;
    this.isActive = true;
    this.state = 'INTRO_ROAR';
    this.stateTimer = 860;
    this.play('jaguar_intro_roar', true);
    this.scene.cameras.main.shake(300, 0.009);
    soundManager.playSFX('prologue_impact', { volume: 0.78 });
    this.emitBossHUD(true);
  }

  /**
   * Cleanly resets the Jaguar Guardian Boss when Drakon is defeated so the player
   * can re-enter the open archway and fight fresh from Phase 1 without softlock!
   */
  resetForRetry() {
    if (this.isDefeated || !this.active) return;
    const spawn =
      this.arenaBounds && this.arenaBounds.bossSpawn
        ? this.arenaBounds.bossSpawn
        : { x: this.x, y: this.y };
    this.hp = this.maxHP;
    this.phase = 1;
    this.isActive = false;
    this.state = 'IDLE';
    this.stateTimer = 650;
    this.stunTimer = 0;
    this.hurtFlashTimer = 0;
    this.hurtAnimTimer = 0;
    this.invulnTimer = 0;
    this.attackCounter = 0;
    this.tailVariantCounter = 0;
    this.tailShotsRemaining = 0;
    this.tailShotIntervalTimer = 0;
    this.targetPerch = null;
    this.seismicPulseHitDone = false;
    this.facing = -1;
    this.setFlipX(true);
    this.clearTint();
    this.setAlpha(1);
    this.body.setAllowGravity(true);
    this.setPosition(spawn.x, spawn.y);
    this.body.reset(spawn.x, spawn.y);
    this.play('jaguar_idle', true);
    if (this.auraGfx) this.auraGfx.clear();
    if (this.fxGfx) this.fxGfx.clear();
    this.emitBossHUD(false);
  }

  emitBossHUD(visible = true) {
    this.scene.game.events.emit('hud-boss-update', {
      visible,
      name:
        this.phase === 2
          ? 'JAGUAR GUARDIÁN — FURIA DE ORICALCO'
          : 'EL JAGUAR GUARDIÁN DE LOS TAYOS',
      hp: this.hp,
      maxHP: this.maxHP,
      phase: this.phase,
    });
  }

  /**
   * Returns true while the Jaguar's glowing golden claws are actively sweeping forward
   * (prime window for Drakon's Parry Solar -> 1.5s stun!).
   */
  isClawSlashing() {
    return this.state === 'CLAW_SWIPE_1' || this.state === 'CLAW_SWIPE_2';
  }

  /**
   * Extended frontal hitbox during Orichalcum Claw Slash double sweep.
   */
  getClawHitRect() {
    if (!this.isClawSlashing() || !this.body) return null;
    const reach = 28;
    const h = 38;
    const rx = this.facing > 0 ? this.body.right - 4 : this.body.left - reach + 4;
    const ry = this.body.bottom - h;
    return new Phaser.Geom.Rectangle(rx, ry, reach, h);
  }

  /**
   * Returns true during Meteor Leap recovery when Drakon can punish the Jaguar's back with Aerial Pogo!
   */
  isVulnerableToPogo() {
    return this.state === 'METEOR_RECOVER' || this.stunTimer > 0;
  }

  /**
   * Called by Player.triggerParrySuccess when Drakon parries the Jaguar's melee / claw attack!
   * Stuns the Jaguar for 1.5 seconds (`1500 ms`) per `Ataques.md`.
   */
  applyParryStun(durationMs = 1500, knockDir = 0) {
    if (this.isDefeated) return;
    this.stunTimer = durationMs;
    this.state = 'STUN';
    this.stateTimer = durationMs;
    this.body.setAllowGravity(true);
    this.body.setVelocity(knockDir * 115, -135);
    this.play('jaguar_stun', true);
  }

  /**
   * Deterministic QA helper to trigger any of the 4 attacks on demand.
   */
  forceAttack(attackName, player) {
    if (this.isDefeated || !this.active) return;
    if (!this.isActive) this.activateFight();
    this.stunTimer = 0;
    const p = player || this.scene.player;
    if (!p) return;
    const dx = p.x - this.x;
    this.facing = dx >= 0 ? 1 : -1;
    this.setFlipX(this.facing < 0);

    switch (attackName) {
      case 'CLAW':
        this.startClawSlash();
        break;
      case 'TAIL_DIRECT':
        this.startTailShot('DIRECT');
        break;
      case 'TAIL_PARABOLIC':
        this.startTailShot('PARABOLIC');
        break;
      case 'METEOR':
        this.startMeteorLeap(p);
        break;
      case 'SEISMIC':
        this.startSeismicRoar();
        break;
    }
  }

  update(time, delta, player) {
    if (!this.active) return;

    this.renderAuraAndFX(time);

    if (this.hurtFlashTimer > 0) {
      this.hurtFlashTimer -= delta;
      if (this.hurtFlashTimer <= 0) {
        this.clearTint();
      }
    }
    if (this.invulnTimer > 0) {
      this.invulnTimer -= delta;
      if (this.invulnTimer <= 0) {
        this.invulnTimer = 0;
        this.setAlpha(1);
      } else if (this.hurtFlashTimer <= 0) {
        this.setAlpha(Math.floor(time / 65) % 2 === 0 ? 0.52 : 1.0);
      }
    } else if (this.alpha < 1) {
      this.setAlpha(1);
    }
    if (this.hurtAnimTimer > 0) {
      this.hurtAnimTimer -= delta;
    }

    if (this.isDefeated) {
      this.body.setVelocityX(this.body.velocity.x * 0.84);
      return;
    }

    if (!this.isActive || !player || player.isDead) {
      this.body.setVelocityX(0);
      return;
    }

    // Clamp cleanly inside boss arena horizontal walls
    if (this.arenaBounds) {
      if (this.x < this.arenaBounds.minX + 24) {
        this.x = this.arenaBounds.minX + 24;
        if (this.body.velocity.x < 0) this.body.setVelocityX(0);
      } else if (this.x > this.arenaBounds.maxX - 24) {
        this.x = this.arenaBounds.maxX - 24;
        if (this.body.velocity.x > 0) this.body.setVelocityX(0);
      }
    }

    // Active 1.5s Parry Solar Stun
    if (this.stunTimer > 0) {
      this.stunTimer -= delta;
      this.body.setVelocityX(this.body.velocity.x * 0.88);
      this.play('jaguar_stun', true);
      if (this.stunTimer <= 0) {
        this.stunTimer = 0;
        this.enterStalkAndRun();
      }
      return;
    }

    const dx = player.x - this.x;
    const onGround = this.body.blocked.down;
    this.stateTimer -= delta;

    switch (this.state) {
      case 'INTRO_ROAR': {
        this.body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.enterStalkAndRun();
        }
        break;
      }

      case 'STALK': {
        this.facing = dx >= 0 ? 1 : -1;
        this.setFlipX(this.facing < 0);
        const stalkSpd = this.phase === 2 ? 115 : 88;
        this.body.setVelocityX(this.facing * stalkSpd);
        if (this.hurtAnimTimer <= 0) {
          this.play('jaguar_stalk', true);
        }
        if (this.stateTimer <= 0) {
          this.state = 'RUN';
          this.stateTimer = this.phase === 2 ? 560 : 760;
        }
        break;
      }

      case 'RUN': {
        this.facing = dx >= 0 ? 1 : -1;
        this.setFlipX(this.facing < 0);
        const runSpd = this.phase === 2 ? 228 : 176;
        this.body.setVelocityX(this.facing * runSpd);
        if (this.hurtAnimTimer <= 0) {
          this.play('jaguar_run', true);
        }

        // Agile feline hop over obstacles / between pillars while sprinting
        if (onGround && (this.body.blocked.left || this.body.blocked.right)) {
          this.body.setVelocityY(-340);
        }

        if (this.stateTimer <= 0 || Math.abs(dx) < 92) {
          this.chooseNextAttack(player);
        }
        break;
      }

      // =====================================================================
      // ATAQUE 1: ZARPAZO DE ORICALCO (Double Frontal Claw Sweep)
      // =====================================================================
      case 'CLAW_WINDUP': {
        this.body.setVelocityX(this.body.velocity.x * 0.76);
        this.facing = dx >= 0 ? 1 : -1;
        this.setFlipX(this.facing < 0);
        this.play('jaguar_claw_windup', true);
        if (this.stateTimer <= 0) {
          // Swipe 1: Left claw forward pounce
          this.state = 'CLAW_SWIPE_1';
          this.stateTimer = 240;
          const spd1 = this.phase === 2 ? 310 : 258;
          this.body.setVelocity(this.facing * spd1, -118);
          this.play('jaguar_claw_slash1', true);
          soundManager.playSFX('spear_attack');
          if (this.scene.spawnParticleBurst) {
            this.scene.spawnParticleBurst(this.x + this.facing * 24, this.y - 4, 'vfx_spark', 7, {
              speed: 95,
              lifespan: 220,
            });
          }
        }
        break;
      }

      case 'CLAW_SWIPE_1': {
        if (this.stateTimer <= 0) {
          // Swipe 2: Immediate right-claw cross sweep covering wide horizontal area!
          if (Math.abs(dx) < 120) {
            this.facing = dx >= 0 ? 1 : -1;
            this.setFlipX(this.facing < 0);
          }
          this.state = 'CLAW_SWIPE_2';
          this.stateTimer = 250;
          const spd2 = this.phase === 2 ? 265 : 218;
          this.body.setVelocity(this.facing * spd2, Math.min(this.body.velocity.y, -45));
          this.play('jaguar_claw_slash2', true);
          soundManager.playSFX('spear_attack');
          if (this.scene.spawnParticleBurst) {
            this.scene.spawnParticleBurst(this.x + this.facing * 28, this.y, 'vfx_spark', 8, {
              speed: 105,
              lifespan: 240,
            });
          }
        }
        break;
      }

      case 'CLAW_SWIPE_2': {
        if (this.stateTimer <= 0) {
          this.enterRecover(this.phase === 2 ? 390 : 540);
        }
        break;
      }

      // =====================================================================
      // ATAQUE 2: DISPARO DE ENERGÍA POR LA COLA (Direct Burst & Parabolic)
      // =====================================================================
      case 'TAIL_CHARGE': {
        this.body.setVelocityX(this.body.velocity.x * 0.78);
        this.facing = dx >= 0 ? 1 : -1;
        this.setFlipX(this.facing < 0);
        this.play('jaguar_tail_charge', true);
        if (this.stateTimer <= 0) {
          this.state = 'TAIL_FIRE';
          this.tailShotsRemaining =
            this.tailMode === 'DIRECT' ? (this.phase === 2 ? 3 : 2) : 2;
          this.tailShotIntervalTimer = 0;
          this.stateTimer = this.tailShotsRemaining * 185 + 210;
        }
        break;
      }

      case 'TAIL_FIRE': {
        this.body.setVelocityX(this.body.velocity.x * 0.82);
        this.tailShotIntervalTimer -= delta;
        if (this.tailShotsRemaining > 0 && this.tailShotIntervalTimer <= 0) {
          const shotIdx =
            (this.tailMode === 'DIRECT' ? (this.phase === 2 ? 3 : 2) : 2) -
            this.tailShotsRemaining;
          this.fireTailOrb(player, shotIdx);
          this.tailShotsRemaining--;
          this.tailShotIntervalTimer = this.phase === 2 ? 155 : 185;
        }
        if (this.stateTimer <= 0) {
          this.enterRecover(this.phase === 2 ? 400 : 560);
        }
        break;
      }

      // =====================================================================
      // ATAQUE 3: SALTO METEORITO / EMBESTIDA EN CAÍDA (Meteor Leap / Pounce)
      // =====================================================================
      case 'METEOR_CLIMB': {
        this.play('jaguar_leap_up', true);
        if (this.targetPerch) {
          const distPerch = Phaser.Math.Distance.Between(
            this.x,
            this.y,
            this.targetPerch.x,
            this.targetPerch.y
          );
          if (
            (distPerch < 34 && this.body.velocity.y >= -40) ||
            this.stateTimer <= 0
          ) {
            // Land cleanly atop the upper cavern ledge and aim down at Drakon!
            this.setPosition(this.targetPerch.x, this.targetPerch.y);
            this.body.setVelocity(0, 0);
            this.body.setAllowGravity(false);
            this.facing = player.x >= this.x ? 1 : -1;
            this.setFlipX(this.facing < 0);
            this.state = 'METEOR_PERCH';
            this.stateTimer = this.phase === 2 ? 290 : 380;
            this.play('jaguar_claw_windup', true);
            if (this.scene.spawnParticleBurst) {
              this.scene.spawnParticleBurst(this.x, this.y, 'vfx_spark', 8, {
                speed: 90,
                lifespan: 260,
              });
            }
          }
        }
        break;
      }

      case 'METEOR_PERCH': {
        this.facing = player.x >= this.x ? 1 : -1;
        this.setFlipX(this.facing < 0);
        this.diveTargetX = Phaser.Math.Clamp(
          player.x,
          this.arenaBounds.minX + 32,
          this.arenaBounds.maxX - 32
        );
        this.diveTargetY = this.arenaBounds.floorY - 18;

        if (this.stateTimer <= 0) {
          // Crushing diagonal meteor dive straight toward Drakon!
          this.state = 'METEOR_DIVE';
          this.stateTimer = 850;
          this.body.setAllowGravity(true);
          const ddx = this.diveTargetX - this.x;
          const ddy = Math.max(60, this.diveTargetY - this.y);
          const len = Math.hypot(ddx, ddy) || 1;
          const diveSpd = this.phase === 2 ? 455 : 400;
          this.body.setVelocity((ddx / len) * diveSpd, (ddy / len) * diveSpd);
          this.play('jaguar_meteor_dive', true);
          soundManager.playSFX('spear_attack');
        }
        break;
      }

      case 'METEOR_DIVE': {
        this.play('jaguar_meteor_dive', true);
        const reachedArenaFloor =
          onGround && this.y >= this.arenaBounds.floorY - 56;
        if (reachedArenaFloor || this.stateTimer <= 0) {
          // Ground-shattering impact shockwave & debris!
          this.body.setVelocity(this.facing * 45, 0);
          this.state = 'METEOR_SLAM';
          this.stateTimer = 210;
          this.play('jaguar_meteor_slam', true);
          this.scene.cameras.main.shake(240, 0.01);
          soundManager.playSFX('prologue_impact', { volume: 0.72 });

          if (this.scene.spawnParticleBurst) {
            this.scene.spawnParticleBurst(this.x, this.body.bottom, 'vfx_dust', 14, {
              speed: 140,
              lifespan: 340,
            });
            this.scene.spawnParticleBurst(this.x, this.body.bottom - 4, 'vfx_spark', 10, {
              speed: 120,
              lifespan: 280,
            });
          }
          // Spawn dual low shockwaves & debris left and right along the floor!
          if (this.scene.spawnJaguarWave) {
            const waveSpd = this.phase === 2 ? 215 : 175;
            this.scene.spawnJaguarWave(this.x + 26, this.body.bottom - 16, waveSpd);
            this.scene.spawnJaguarWave(this.x - 26, this.body.bottom - 16, -waveSpd);
          }
        }
        break;
      }

      case 'METEOR_SLAM': {
        this.body.setVelocityX(this.body.velocity.x * 0.8);
        if (this.stateTimer <= 0) {
          // Prime vulnerable window for Drakon's Aerial Downward Spear Pogo (`S/↓ + J/Z`)!
          this.state = 'METEOR_RECOVER';
          this.stateTimer = this.phase === 2 ? 760 : 940;
          this.play('jaguar_meteor_recover', true);
        }
        break;
      }

      case 'METEOR_RECOVER': {
        this.body.setVelocityX(this.body.velocity.x * 0.82);
        if (this.hurtAnimTimer <= 0) {
          this.play('jaguar_meteor_recover', true);
        }
        if (this.stateTimer <= 0) {
          this.enterStalkAndRun();
        }
        break;
      }

      // =====================================================================
      // ATAQUE 4: RUGIDO SÍSMICO (Golden Roar / Seismic Burst + Stalactites)
      // =====================================================================
      case 'SEISMIC_CENTER': {
        const centerX =
          this.arenaBounds.centerX ||
          (this.arenaBounds.minX + this.arenaBounds.maxX) * 0.5;
        const cdx = centerX - this.x;
        if (Math.abs(cdx) <= 28 || this.stateTimer <= 0) {
          this.body.setVelocityX(0);
          this.facing = dx >= 0 ? 1 : -1;
          this.setFlipX(this.facing < 0);
          this.state = 'SEISMIC_WINDUP';
          this.stateTimer = 420;
          this.play('jaguar_seismic_windup', true);
        } else {
          this.facing = cdx >= 0 ? 1 : -1;
          this.setFlipX(this.facing < 0);
          this.body.setVelocityX(this.facing * 245);
          this.play('jaguar_run', true);
        }
        break;
      }

      case 'SEISMIC_WINDUP': {
        this.body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.state = 'SEISMIC_BURST';
          this.stateTimer = 820;
          this.seismicPulseHitDone = false;
          this.play('jaguar_seismic_burst', true);
          this.scene.cameras.main.shake(460, 0.012);
          soundManager.playSFX('prologue_impact', { volume: 0.82 });

          if (this.scene.spawnBossStalactites) {
            this.scene.spawnBossStalactites(this.phase === 2 ? 6 : 4);
          }
          if (this.scene.spawnParticleBurst) {
            this.scene.spawnParticleBurst(this.x, this.y, 'vfx_spark', 16, {
              speed: 165,
              lifespan: 420,
            });
          }
        }
        break;
      }

      case 'SEISMIC_BURST': {
        this.body.setVelocityX(0);
        // Close-range concentric shockwave pulse damages/pushes Drakon if standing right next to roaring Jaguar
        if (!this.seismicPulseHitDone && this.stateTimer < 640) {
          const distP = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
          if (distP < 64) {
            this.seismicPulseHitDone = true;
            if (player.isParrying) {
              player.triggerParrySuccess(this, 'melee');
            } else {
              player.takeDamage(1, this.x);
            }
          }
        }
        if (this.stateTimer <= 0) {
          this.enterRecover(this.phase === 2 ? 360 : 480);
        }
        break;
      }

      case 'RECOVER': {
        this.body.setVelocityX(this.body.velocity.x * 0.82);
        if (this.hurtAnimTimer <= 0) {
          this.play('jaguar_idle', true);
        }
        if (this.stateTimer <= 0) {
          this.enterStalkAndRun();
        }
        break;
      }

      default:
        this.enterStalkAndRun();
        break;
    }
  }

  enterStalkAndRun() {
    this.body.setAllowGravity(true);
    this.state = 'STALK';
    this.stateTimer = this.phase === 2 ? 190 : 280;
  }

  enterRecover(ms) {
    this.body.setAllowGravity(true);
    this.state = 'RECOVER';
    this.stateTimer = ms;
  }

  /**
   * Cycles cleanly through all 4 signature attacks while adapting dynamically to Drakon's distance!
   */
  chooseNextAttack(player) {
    this.attackCounter++;
    const dx = player.x - this.x;
    const absDx = Math.abs(dx);
    const mod = this.attackCounter % 4;

    if (mod === 1) {
      if (absDx < 135) {
        this.startClawSlash();
      } else {
        this.startTailShot('DIRECT');
      }
    } else if (mod === 2) {
      this.tailVariantCounter++;
      this.startTailShot(this.tailVariantCounter % 2 === 1 ? 'DIRECT' : 'PARABOLIC');
    } else if (mod === 3) {
      this.startMeteorLeap(player);
    } else {
      this.startSeismicRoar();
    }
  }

  startClawSlash() {
    this.state = 'CLAW_WINDUP';
    this.stateTimer = this.phase === 2 ? 230 : 310;
    this.play('jaguar_claw_windup', true);
    if (this.scene.spawnParticleBurst) {
      this.scene.spawnParticleBurst(this.x + this.facing * 24, this.y - 8, 'vfx_spark', 6, {
        speed: 75,
        lifespan: 240,
      });
    }
  }

  startTailShot(mode = 'DIRECT') {
    this.tailMode = mode;
    this.state = 'TAIL_CHARGE';
    this.stateTimer = this.phase === 2 ? 320 : 410;
    this.play('jaguar_tail_charge', true);
    soundManager.playSFX('parry_activate', { volume: 0.45 });
  }

  fireTailOrb(player, shotIdx = 0) {
    if (!this.scene || !this.scene.spawnJaguarTailOrb) return;
    const dx = player.x - this.x;
    this.facing = dx >= 0 ? 1 : -1;
    this.setFlipX(this.facing < 0);

    const muzzleX = this.x + this.facing * 38;
    const muzzleY = this.y - 6;
    soundManager.playSFX('spear_attack', { volume: 0.75 });

    if (this.tailMode === 'PARABOLIC' || (this.phase === 2 && shotIdx === 2)) {
      // High-arc bouncing Orichalcum sphere!
      this.play('jaguar_tail_whip2', true);
      const vx = this.facing * (150 + shotIdx * 55);
      const vy = -235 - shotIdx * 35;
      this.scene.spawnJaguarTailOrb(muzzleX, muzzleY - 8, vx, vy, this, true);
    } else {
      // Fast direct / diagonal Neon-Tiger tail energy shot!
      this.play(shotIdx % 2 === 0 ? 'jaguar_tail_whip1' : 'jaguar_tail_whip2', true);
      const aimDx = player.x - muzzleX;
      const aimDy = player.y - 4 - muzzleY + (shotIdx - 0.5) * 18;
      const len = Math.hypot(aimDx, aimDy) || 1;
      const spd = this.phase === 2 ? 248 : 215;
      this.scene.spawnJaguarTailOrb(
        muzzleX,
        muzzleY,
        (aimDx / len) * spd,
        (aimDy / len) * spd,
        this,
        false
      );
    }

    if (this.scene.spawnParticleBurst) {
      this.scene.spawnParticleBurst(muzzleX, muzzleY, 'vfx_spark', 6, {
        speed: 85,
        lifespan: 210,
      });
    }
  }

  startMeteorLeap(player) {
    const perches = (this.arenaBounds && this.arenaBounds.perches) || [];
    if (perches.length === 0) {
      this.startClawSlash();
      return;
    }
    // Pick the upper ledge farther from Drakon for a dramatic diagonal dive across the cavern!
    let bestPerch = perches[0];
    let bestDist = -1;
    for (const p of perches) {
      const d = Math.abs(p.x - player.x);
      if (d > bestDist) {
        bestDist = d;
        bestPerch = p;
      }
    }
    this.targetPerch = bestPerch;
    this.facing = bestPerch.x >= this.x ? 1 : -1;
    this.setFlipX(this.facing < 0);

    // Ballistic jump trajectory toward upper cavern ledge
    const flightT = 0.58;
    const g = this.scene.physics.world.gravity.y || 980;
    const vx = Phaser.Math.Clamp((bestPerch.x - this.x) / flightT, -460, 460);
    const vy = Phaser.Math.Clamp(
      (bestPerch.y - this.y - 0.5 * g * flightT * flightT) / flightT,
      -580,
      -340
    );

    this.state = 'METEOR_CLIMB';
    this.stateTimer = 720;
    this.body.setVelocity(vx, vy);
    this.play('jaguar_leap_up', true);
    soundManager.playSFX('jump');
  }

  startSeismicRoar() {
    this.state = 'SEISMIC_CENTER';
    this.stateTimer = 780;
  }

  takeDamage(amount = 1, knockDir = 0, isPogoOrReflected = false) {
    if (this.isDefeated || !this.active || this.invulnTimer > 0) return false;

    // Bonus reward when punishing Meteor Leap recovery with Drakon's Aerial Downward Pogo!
    let finalDmg = amount;
    if (isPogoOrReflected && this.state === 'METEOR_RECOVER') {
      finalDmg = amount * 1.5;
    }

    this.hp = Math.max(0, Math.round((this.hp - finalDmg) * 10) / 10);
    // Meaningful boss i-frames after each hit so the Jaguar battle has rhythm & longevity
    this.invulnTimer = isPogoOrReflected ? 420 : 620;
    this.hurtFlashTimer = 140;
    this.hurtAnimTimer = 210;
    this.setTintFill(0xffffff);
    soundManager.playSFX('enemy_hit');

    if (
      this.state === 'RECOVER' ||
      this.state === 'STALK' ||
      this.state === 'METEOR_RECOVER'
    ) {
      this.play('jaguar_hurt', true);
      if (knockDir !== 0) {
        this.body.setVelocityX(knockDir * 75);
      }
    }

    if (this.scene.spawnParticleBurst) {
      this.scene.spawnParticleBurst(this.x, this.y - 6, 'vfx_spark', isPogoOrReflected ? 15 : 10, {
        speed: isPogoOrReflected ? 155 : 120,
        lifespan: 300,
      });
    }

    // Trigger Phase 2 ("Furia de Oricalco") at <= 50% HP!
    if (this.phase === 1 && this.hp > 0 && this.hp <= Math.floor(this.maxHP / 2)) {
      this.phase = 2;
      this.stunTimer = 0;
      this.body.setAllowGravity(true);
      this.state = 'INTRO_ROAR';
      this.stateTimer = 920;
      this.body.setVelocity(0, -130);
      this.play('jaguar_intro_roar', true);
      this.scene.cameras.main.flash(360, 229, 169, 60, true);
      this.scene.cameras.main.shake(340, 0.011);
      soundManager.playSFX('checkpoint');
      if (this.scene.spawnBossStalactites) {
        this.scene.spawnBossStalactites(4);
      }
      this.scene.game.events.emit('hud-banner', {
        speaker: 'EL JAGUAR GUARDIÁN — FURIA DE ORICALCO',
        text: '¡Las runas de Oricalco del guardián arden al máximo! ¡Cuidado con sus ráfagas triples de cola y su Salto Meteorito!',
        portraitKey: 'hud_portrait_jaguar',
        durationMs: 3400,
      });
    }

    this.emitBossHUD(true);

    if (this.hp <= 0) {
      this.triggerNobleSubmission();
      return true;
    }
    return false;
  }

  triggerNobleSubmission() {
    if (this.isDefeated) return;
    this.isDefeated = true;
    this.stunTimer = 0;
    this.state = 'DEFEAT';
    this.clearTint();
    this.body.setAllowGravity(true);
    this.body.setVelocity(0, 0);
    this.play('jaguar_defeat', true);
    this.emitBossHUD(false);

    if (this.scene.onJaguarDefeated) {
      this.scene.onJaguarDefeated(this);
    }
  }

  renderAuraAndFX(time) {
    this.auraGfx.clear();
    this.fxGfx.clear();
    if (!this.active) return;

    if (this.isDefeated) {
      const pulse = 0.3 + Math.sin(time / 240) * 0.12;
      this.auraGfx.fillStyle(0xffe082, pulse * 0.36);
      this.auraGfx.fillCircle(this.x, this.y + 8, 42);
      return;
    }

    // 1. Orbiting Golden Stun Stars during 1.5s Parry Solar Stun!
    if (this.stunTimer > 0) {
      for (let i = 0; i < 3; i++) {
        const ang = time / 140 + (i * Math.PI * 2) / 3;
        const sx = this.x + Math.cos(ang) * 22;
        const sy = this.y - 24 + Math.sin(ang) * 6;
        this.fxGfx.fillStyle(0xffe082, 0.95);
        this.fxGfx.fillCircle(sx, sy, 3);
        this.fxGfx.fillStyle(0xffffff, 0.95);
        this.fxGfx.fillCircle(sx, sy, 1.4);
      }
    }

    // 2. Concentric Golden Seismic Rings during SEISMIC_BURST!
    if (this.state === 'SEISMIC_BURST') {
      const elapsed = 820 - this.stateTimer;
      for (let k = 0; k < 3; k++) {
        const prog = ((elapsed / 820 + k * 0.33) % 1);
        const rad = 18 + prog * 68;
        const alpha = (1 - prog) * 0.85;
        this.fxGfx.lineStyle(2.5, k % 2 === 0 ? 0xffe082 : 0xe5a93c, alpha);
        this.fxGfx.strokeCircle(this.x, this.y + 2, rad);
      }
    }

    // 3. Diagonal Meteor Aim Telegraph Line while perched on upper cavern ledge!
    if (this.state === 'METEOR_PERCH') {
      this.fxGfx.lineStyle(1.5, 0xffe082, 0.45);
      this.fxGfx.strokeLineShape(
        new Phaser.Geom.Line(this.x, this.y, this.diveTargetX, this.diveTargetY)
      );
      this.fxGfx.strokeCircle(this.diveTargetX, this.diveTargetY, 14);
    }

    // 4. Subtle Orichalcum Rune Glow in Phase 2 or Windup
    if (
      this.phase === 2 ||
      this.state === 'CLAW_WINDUP' ||
      this.state === 'TAIL_CHARGE'
    ) {
      const pulse = 0.38 + Math.sin(time / 75) * 0.2;
      const rad = this.state === 'TAIL_CHARGE' ? 36 : 32;
      this.auraGfx.lineStyle(1.8, 0xffd25a, pulse * 0.75);
      this.auraGfx.strokeCircle(this.x, this.y + 4, rad);
    }
  }

  destroy(fromScene) {
    if (this.auraGfx) {
      this.auraGfx.destroy();
      this.auraGfx = null;
    }
    if (this.fxGfx) {
      this.fxGfx.destroy();
      this.fxGfx = null;
    }
    super.destroy(fromScene);
  }
}

export default JaguarBoss;
