import Phaser from 'phaser';
import { PLAYER_CONFIG, RELICS } from '../config/constants.js';
import soundManager from '../systems/SoundManager.js';

/**
 * Player — Capitán Drakon ("El Desterrado de Bronce")
 *
 * Core Mechanics:
 *  1. 5-Hit Segmented Health (`maxHP = 5`) with knockback + 1.2s invulnerability.
 *  2. Single-Use Wall Run & Wall Jump (`lastWallSide` + `wallJumpUsedOnCurrentSide`):
 *     - Climbs upward ~250ms (`WALL_RUN`) then slides (`WALL_SLIDE`).
 *     - Diagonal `WALL_JUMP` locks horizontal control ~140ms for crisp arc.
 *     - STRICT RULE: Once used on a wall side ('left' or 'right'), CANNOT grab/climb/jump
 *       on that same side again until touching ground (`body.blocked.down`) OR touching
 *       an OPPOSITE wall (`otherSide !== lastWallSide`).
 *  3. Golden Fleece Parry (`K` / `X` — God of War II Kratos Style):
 *     - 260ms active window, 450ms whiff cooldown.
 *     - On hit: radial solar flash, expanding circular golden shockwave, 140ms hitstop,
 *       camera zoom + shake, reflects projectiles at 2x speed as Solar Orichalcum Spheres,
 *       or stuns melee attackers for 1.5s.
 *  4. Chained Spear Attack (`J` / `Z`) + Variable Jump + Coyote Time + Jump Buffer + SMW Relic Item Box.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'drakon', 0);
    this.scene = scene;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(20);
    // Symmetric 16x34 hitbox centered at X=32 so flipX never shifts physics collision box
    this.body.setSize(16, 34);
    this.body.setOffset(24, 11);
    this.body.setMaxVelocity(340, PLAYER_CONFIG.MAX_FALL_SPEED);

    // Health & Relics
    this.maxHP = PLAYER_CONFIG.MAX_HP; // 5 hits
    this.hp = this.maxHP;
    this.activeRelic = RELICS.GOLDEN_FLEECE;
    this.reserveRelic = null;
    this.hasIcarusWings = Boolean(scene.registry.get('hasIcarusWings'));
    this.isGliding = false;
    this.glideFeatherTimer = 0;
    this.fleeceAwakenedBannerShown = false;

    // Facing & Movement State
    this.facing = 1;
    this.isDead = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isJumping = false;
    this.preStepVelX = 0;

    // Strict Single-Use Wall Run & Wall Jump State
    this.wallState = 'NONE'; // 'NONE' | 'WALL_RUN' | 'WALL_SLIDE'
    this.activeWallSide = null; // 'left' | 'right' | null
    this.lastWallSide = null; // 'left' | 'right' | null
    this.wallJumpUsedOnCurrentSide = false;
    this.wallRunTimer = 0;
    this.wallJumpLockTimer = 0;
    this.wallDetachHoldTimer = 0;
    this.wallParticleTimer = 0;

    // Combat: Chained Spear
    this.isAttacking = false;
    this.spearTimer = 0;
    this.spearCooldownTimer = 0;
    this.empoweredNextSpear = false;
    this.hitTargetsThisSwing = new Set();

    // Combat: Golden Fleece Parry (GoW II style)
    this.isParrying = false;
    this.parryWindowTimer = 0;
    this.parryCooldownTimer = 0;
    this.isParryCountering = false;
    this.parryCounterTimer = 0;

    // Damage & Invulnerability
    this.invulnTimer = 0;
    this.hurtStunTimer = 0;

    // Deployable Wings of Icarus companion sprite (strictly hidden unless actively gliding!)
    this.wingsSprite = scene.add
      .sprite(x, y, 'wings_icaro', 0)
      .setDepth(19)
      .setVisible(false);
    this.wingsSprite.on('animationcomplete-icaro_deploy', () => {
      if (this.isGliding && this.wingsSprite && this.wingsSprite.active) {
        this.wingsSprite.play('icaro_glide', true);
      }
    });

    // Visual aura/spear/boot-glow overlay
    this.auraGfx = scene.add.graphics().setDepth(21);

    this.setupInputs();
    this.play('drakon_idle');
  }

  setupInputs() {
    const kb = this.scene.input.keyboard;
    this.cursors = kb.createCursorKeys();
    this.keys = kb.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.W,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      attackJ: Phaser.Input.Keyboard.KeyCodes.J,
      attackZ: Phaser.Input.Keyboard.KeyCodes.Z,
      parryK: Phaser.Input.Keyboard.KeyCodes.K,
      parryX: Phaser.Input.Keyboard.KeyCodes.X,
      swapRelic: Phaser.Input.Keyboard.KeyCodes.E,
    });
  }

  update(time, delta) {
    if (this.isDead || !this.active) {
      this.auraGfx.clear();
      this.hideIcarusWings();
      return;
    }

    this.tickTimers(delta);

    const moveLeft = this.cursors.left.isDown || this.keys.left.isDown;
    const moveRight = this.cursors.right.isDown || this.keys.right.isDown;
    const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    const jumpJustPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space);

    const jumpHeld =
      this.cursors.up.isDown || this.keys.up.isDown || this.keys.space.isDown;

    const jumpJustReleased =
      Phaser.Input.Keyboard.JustUp(this.cursors.up) ||
      Phaser.Input.Keyboard.JustUp(this.keys.up) ||
      Phaser.Input.Keyboard.JustUp(this.keys.space);

    const attackJustPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.attackJ) ||
      Phaser.Input.Keyboard.JustDown(this.keys.attackZ);

    const parryJustPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.parryK) ||
      Phaser.Input.Keyboard.JustDown(this.keys.parryX);

    const swapJustPressed = Phaser.Input.Keyboard.JustDown(this.keys.swapRelic);

    if (swapJustPressed && this.reserveRelic) {
      this.swapRelicBox();
    }

    if (jumpJustPressed) {
      this.jumpBufferTimer = PLAYER_CONFIG.JUMP_BUFFER_MS;
    }

    const onGround = this.body.blocked.down;

    // 1. Ground Recharge of Coyote Time & Single-Use Wall State
    if (onGround) {
      this.coyoteTimer = PLAYER_CONFIG.COYOTE_TIME_MS;
      this.isJumping = false;
      if (this.wallState !== 'NONE') {
        this.exitWallState(false);
      }
      // Recharge wall capability completely on ground
      this.lastWallSide = null;
      this.wallJumpUsedOnCurrentSide = false;
    }

    // 2. Hurt knockback stun short-circuit
    if (this.hurtStunTimer > 0) {
      this.hideIcarusWings();
      this.renderVisualOverlays(time, false);
      this.updateAnimations(onGround, moveDir);
      this.preStepVelX = this.body.velocity.x;
      return;
    }

    // 3. Golden Fleece Parry Input (`K` / `X`)
    if (parryJustPressed && this.canStartParry()) {
      this.startParryStance();
    }

    // 4. Chained Spear Input (`J` / `Z`)
    if (attackJustPressed && this.canStartSpear()) {
      this.startSpearAttack();
    }

    // 5. Wall Run & Wall Slide Logic (Single-Use Strict Rule)
    let exhaustedWallTouch = false;
    if (!onGround && !this.isParrying && !this.isParryCountering && this.wallJumpLockTimer <= 0) {
      exhaustedWallTouch = this.updateWallMechanics(delta, moveDir);
    } else if (this.isParrying || this.isParryCountering) {
      if (this.wallState !== 'NONE') this.exitWallState(true);
    }

    // 6. Jump & Wall Jump Execution
    if (this.jumpBufferTimer > 0) {
      if (this.wallState === 'WALL_RUN' || this.wallState === 'WALL_SLIDE') {
        this.executeWallJump();
      } else if (this.coyoteTimer > 0 && !this.isParrying) {
        this.executeGroundJump();
      }
    }

    // Variable Jump Height Cut
    if (jumpJustReleased && this.isJumping && this.body.velocity.y < -150 && this.wallJumpLockTimer <= 0) {
      this.body.setVelocityY(this.body.velocity.y * PLAYER_CONFIG.JUMP_CUT_MULTIPLIER);
    }

    // 7. Horizontal Movement (locked during Parry Stance or initial 423ms Shield Bash peak)
    const inParryBashLock =
      this.isParryCountering &&
      PLAYER_CONFIG.PARRY_COUNTER_DURATION_MS - this.parryCounterTimer <
        PLAYER_CONFIG.PARRY_LOCK_DURATION_MS;

    if (this.wallState === 'NONE') {
      if (this.isParrying || inParryBashLock) {
        this.body.setAccelerationX(0);
        this.body.setDragX(2400);
      } else if (this.wallJumpLockTimer > 0) {
        this.body.setAccelerationX(0);
        this.body.setDragX(0);
      } else if (moveDir !== 0) {
        const accel = onGround ? PLAYER_CONFIG.ACCEL : PLAYER_CONFIG.AIR_ACCEL;
        this.body.setAccelerationX(moveDir * accel);
        this.body.setDragX(0);
        if (Math.abs(this.body.velocity.x) > PLAYER_CONFIG.SPEED) {
          this.body.setVelocityX(Math.sign(this.body.velocity.x) * PLAYER_CONFIG.SPEED);
        }
        if (!this.isAttacking) {
          this.facing = moveDir;
        }
      } else {
        this.body.setAccelerationX(0);
        this.body.setDragX(onGround ? PLAYER_CONFIG.DRAG : PLAYER_CONFIG.AIR_DRAG);
      }

      // Deployable Wings of Icarus: activate & unfold ONLY while actively gliding in mid-air!
      const canGlideNow =
        this.hasIcarusWings &&
        !onGround &&
        jumpHeld &&
        !this.isParrying &&
        !this.isParryCountering &&
        this.body.velocity.y > 16;

      if (canGlideNow) {
        if (this.body.velocity.y > PLAYER_CONFIG.GLIDE_MAX_FALL) {
          this.body.setVelocityY(PLAYER_CONFIG.GLIDE_MAX_FALL);
        }
        this.activateIcarusWings(delta);
      } else {
        this.hideIcarusWings();
      }
    } else {
      // On wall -> fold & hide wings cleanly
      this.hideIcarusWings();
    }

    // 8. Active Spear Hitbox Sweep
    if (this.isAttacking) {
      this.checkSpearHits();
    }

    // 9. Invulnerability Blink & Sprite Orientation
    if (this.invulnTimer > 0 && !this.isParryCountering) {
      this.setAlpha(Math.floor(time / 55) % 2 === 0 ? 0.38 : 1.0);
    } else {
      this.setAlpha(1.0);
    }

    if (this.wallState !== 'NONE') {
      // Drakon's wall pose is drawn leaning toward RIGHT (x+), so flipX when wall is on LEFT
      this.setFlipX(this.activeWallSide === 'left');
    } else {
      this.setFlipX(this.facing < 0);
    }

    // Keep deployed Wings of Icarus locked seamlessly onto Drakon's shoulder blades
    if (this.isGliding && this.wingsSprite) {
      this.wingsSprite.setPosition(this.x - this.facing * 2, this.y - 2);
      this.wingsSprite.setFlipX(this.facing < 0);
    }

    this.updateAnimations(onGround, moveDir);
    this.renderVisualOverlays(time, exhaustedWallTouch);
    this.preStepVelX = this.body.velocity.x;
  }

  tickTimers(delta) {
    if (this.coyoteTimer > 0) this.coyoteTimer -= delta;
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= delta;
    if (this.wallJumpLockTimer > 0) this.wallJumpLockTimer -= delta;
    if (this.invulnTimer > 0) this.invulnTimer -= delta;
    if (this.hurtStunTimer > 0) this.hurtStunTimer -= delta;
    if (this.spearCooldownTimer > 0) this.spearCooldownTimer -= delta;
    if (this.parryCooldownTimer > 0) this.parryCooldownTimer -= delta;

    if (this.isAttacking) {
      this.spearTimer -= delta;
      if (this.spearTimer <= 0) {
        this.isAttacking = false;
        this.empoweredNextSpear = false;
        this.hitTargetsThisSwing.clear();
      }
    }

    if (this.isParrying) {
      this.parryWindowTimer -= delta;
      if (this.parryWindowTimer <= 0) {
        // Parry whiffed -> apply 450ms cooldown to prevent button mashing
        this.isParrying = false;
        this.parryCooldownTimer = PLAYER_CONFIG.PARRY_COOLDOWN_MS;
      }
    }

    if (this.isParryCountering) {
      this.parryCounterTimer -= delta;
      if (this.parryCounterTimer <= 0) {
        this.parryCounterTimer = 0;
        this.isParryCountering = false;
      }
    }
  }

  /**
   * Keeps Drakon's 1,128ms Parry Counter clock, sprite frame, and Golden Fleece aura
   * advancing in exact 1:1 lockstep with real-time audio even while Arcade Physics is paused in hitstop!
   */
  tickParryDuringHitstop(time, delta) {
    if (!this.isParryCountering) return;
    this.parryCounterTimer = Math.max(0, this.parryCounterTimer - delta);
    if (this.parryCounterTimer <= 0) {
      this.isParryCountering = false;
    }
    const elapsed = PLAYER_CONFIG.PARRY_COUNTER_DURATION_MS - this.parryCounterTimer;
    const frameOffset = Math.min(7, Math.max(0, Math.floor(elapsed / 141)));
    this.anims.stop();
    this.setFrame(30 + frameOffset);
    this.renderVisualOverlays(time, false);
  }

  // =========================================================================
  // WALL RUN & SINGLE-USE WALL JUMP MECHANICS
  // =========================================================================
  canUseWallSide(side) {
    // If Drakon already consumed his wall run/jump on `side` without touching ground or an opposite wall, DENY!
    if (this.lastWallSide === side && this.wallJumpUsedOnCurrentSide) {
      return false;
    }
    return true;
  }

  updateWallMechanics(delta, moveDir) {
    const blockedLeft = this.body.blocked.left;
    const blockedRight = this.body.blocked.right;
    const contactSide = blockedLeft ? 'left' : blockedRight ? 'right' : null;

    if (this.wallState === 'NONE') {
      if (!contactSide) return false;

      const pushingIntoWall =
        (contactSide === 'left' && (moveDir < 0 || this.preStepVelX < -35)) ||
        (contactSide === 'right' && (moveDir > 0 || this.preStepVelX > 35));

      if (!this.canUseWallSide(contactSide)) {
        // Already spent on this same wall side -> no grip, fall normally, show dimmed tint!
        return true;
      }

      if (pushingIntoWall && this.body.velocity.y > -280) {
        // Opposite wall or fresh jump -> recharge & enter WALL_RUN!
        this.wallState = 'WALL_RUN';
        this.activeWallSide = contactSide;
        this.lastWallSide = contactSide;
        this.wallJumpUsedOnCurrentSide = false; // Will become true as soon as he jumps or detaches!
        this.wallRunTimer = PLAYER_CONFIG.WALL_RUN_DURATION_MS;
        this.wallDetachHoldTimer = 0;
        this.wallParticleTimer = 0;
        this.isAttacking = false;

        soundManager.playSFX('wall_run');
        if (this.scene.spawnParticleBurst) {
          const wx = contactSide === 'left' ? this.body.left : this.body.right;
          this.scene.spawnParticleBurst(wx, this.body.bottom - 4, 'vfx_spark', 6, {
            speed: 65,
            lifespan: 240,
          });
        }
      }
      return false;
    }

    // Currently in WALL_RUN or WALL_SLIDE
    const stillTouchingActive =
      (this.activeWallSide === 'left' && blockedLeft) ||
      (this.activeWallSide === 'right' && blockedRight);

    if (!stillTouchingActive) {
      // Left the wall (climbed over ledge or slid off bottom) -> mark side consumed!
      this.exitWallState(true);
      return false;
    }

    // Allow intentional release if holding away from wall
    const holdingAway =
      (this.activeWallSide === 'left' && moveDir > 0) ||
      (this.activeWallSide === 'right' && moveDir < 0);

    if (holdingAway) {
      this.wallDetachHoldTimer += delta;
      if (this.wallDetachHoldTimer >= 115) {
        this.body.setVelocityX(moveDir * 95);
        this.exitWallState(true);
        return false;
      }
    } else {
      this.wallDetachHoldTimer = 0;
    }

    // Keep gentle contact velocity into the wall so Arcade Physics maintains `blocked.left/right`
    this.body.setAccelerationX(0);
    this.body.setVelocityX(this.activeWallSide === 'left' ? -28 : 28);

    this.wallParticleTimer += delta;

    if (this.wallState === 'WALL_RUN') {
      this.wallRunTimer -= delta;
      this.body.setVelocityY(PLAYER_CONFIG.WALL_RUN_VELOCITY_Y);

      if (this.wallParticleTimer >= 55) {
        this.wallParticleTimer = 0;
        const wx = this.activeWallSide === 'left' ? this.body.left : this.body.right;
        if (this.scene.spawnParticleBurst) {
          this.scene.spawnParticleBurst(wx, this.body.bottom - 4, 'vfx_dust', 2, {
            speed: 45,
            lifespan: 220,
          });
          this.scene.spawnParticleBurst(wx, this.body.bottom - 6, 'vfx_spark', 1, {
            speed: 35,
            lifespan: 180,
          });
        }
      }

      if (this.wallRunTimer <= 0) {
        this.wallState = 'WALL_SLIDE';
      }
    } else if (this.wallState === 'WALL_SLIDE') {
      if (this.body.velocity.y > PLAYER_CONFIG.WALL_SLIDE_MAX_FALL) {
        this.body.setVelocityY(PLAYER_CONFIG.WALL_SLIDE_MAX_FALL);
      }
      if (this.wallParticleTimer >= 95) {
        this.wallParticleTimer = 0;
        const wx = this.activeWallSide === 'left' ? this.body.left : this.body.right;
        if (this.scene.spawnParticleBurst) {
          this.scene.spawnParticleBurst(wx, this.y + 8, 'vfx_dust', 2, {
            speed: 30,
            lifespan: 240,
          });
        }
      }
    }

    return false;
  }

  exitWallState(consumeCurrentSide = true) {
    if (consumeCurrentSide && this.activeWallSide) {
      this.lastWallSide = this.activeWallSide;
      this.wallJumpUsedOnCurrentSide = true;
    }
    this.wallState = 'NONE';
    this.activeWallSide = null;
    this.wallRunTimer = 0;
    this.wallDetachHoldTimer = 0;
  }

  executeGroundJump() {
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isJumping = true;
    this.body.setVelocityY(PLAYER_CONFIG.JUMP_VELOCITY);
    soundManager.playSFX('jump');

    if (this.scene.spawnParticleBurst) {
      this.scene.spawnParticleBurst(this.x, this.body.bottom, 'vfx_dust', 5, {
        speed: 55,
        lifespan: 240,
      });
    }
  }

  executeWallJump() {
    const wallSide = this.activeWallSide;
    const awayDir = wallSide === 'left' ? 1 : -1;

    // Strictly consume this wall side so Drakon CANNOT re-grab the same wall!
    this.lastWallSide = wallSide;
    this.wallJumpUsedOnCurrentSide = true;
    this.wallState = 'NONE';
    this.activeWallSide = null;

    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;
    this.isJumping = true;
    this.facing = awayDir;
    this.wallJumpLockTimer = PLAYER_CONFIG.WALL_JUMP_LOCK_MS;

    this.body.setVelocity(
      awayDir * PLAYER_CONFIG.WALL_JUMP_VEL_X,
      PLAYER_CONFIG.WALL_JUMP_VEL_Y
    );

    soundManager.playSFX('wall_jump');

    if (this.scene.spawnParticleBurst) {
      const wx = wallSide === 'left' ? this.body.left : this.body.right;
      this.scene.spawnParticleBurst(wx, this.body.bottom - 6, 'vfx_dust', 7, {
        speed: 85,
        lifespan: 280,
      });
      this.scene.spawnParticleBurst(wx, this.body.bottom - 6, 'vfx_spark', 5, {
        speed: 95,
        lifespan: 240,
      });
    }
  }

  // =========================================================================
  // GOLDEN FLEECE PARRY (GOD OF WAR II STYLE)
  // =========================================================================
  canStartParry() {
    const inCoreParryBash =
      this.isParryCountering &&
      PLAYER_CONFIG.PARRY_COUNTER_DURATION_MS - this.parryCounterTimer <
        PLAYER_CONFIG.PARRY_LOCK_DURATION_MS;
    return (
      !this.isParrying &&
      !inCoreParryBash &&
      this.parryCooldownTimer <= 0 &&
      this.hurtStunTimer <= 0
    );
  }

  startParryStance() {
    if (this.wallState !== 'NONE') {
      this.exitWallState(true);
    }
    this.isAttacking = false;
    this.isParryCountering = false;
    this.parryCounterTimer = 0;
    this.isParrying = true;
    this.parryWindowTimer = PLAYER_CONFIG.PARRY_WINDOW_MS; // 260 ms active window
    this.body.setVelocityX(this.body.velocity.x * 0.2);

    soundManager.playSFX('parry_activate');
    this.play('drakon_parry_stance', false);
  }

  /**
   * Invoked by GameScene when an enemy projectile or enemy melee hit collides during active Parry window!
   * Synchronizes the 8-frame Parry animation + Golden Fleece aura to exact 1,128.000 ms = audio length (0 ms drift).
   */
  triggerParrySuccess(sourceObj, sourceType = 'projectile') {
    this.isParrying = false;
    this.parryWindowTimer = 0;
    this.parryCooldownTimer = 100;

    this.isParryCountering = true;
    this.parryCounterTimer = PLAYER_CONFIG.PARRY_COUNTER_DURATION_MS; // Exact 1,128 ms!
    this.invulnTimer = Math.max(this.invulnTimer, PLAYER_CONFIG.PARRY_COUNTER_DURATION_MS);
    this.empoweredNextSpear = true;

    // Face the incoming threat
    if (sourceObj && typeof sourceObj.x === 'number') {
      this.facing = sourceObj.x >= this.x ? 1 : -1;
      this.setFlipX(this.facing < 0);
    }

    // Lock sprite onto Frame 30 (Phase 0 of 8) at exact t = 0.000 ms
    this.anims.stop();
    this.setFrame(30);

    // Fire 100% original copyright-free 1,128.000 ms WAV at exact t = 0.000 ms
    soundManager.playSFX('parry_success', { volume: 0.96 });

    // Trigger scene cinematic hitstop (140ms), solar burst, circular shockwave & camera punch
    const shieldX = this.x + this.facing * 14;
    const shieldY = this.y - 3;
    if (this.scene.executeGoWParryFX) {
      this.scene.executeGoWParryFX(shieldX, shieldY);
    }

    // Apply combat effect
    if (sourceType === 'projectile' && sourceObj && sourceObj.reflectFromParry) {
      sourceObj.reflectFromParry(this);
    } else if (sourceType === 'melee' && sourceObj && sourceObj.applyParryStun) {
      sourceObj.applyParryStun(PLAYER_CONFIG.PARRY_STUN_MS, this.facing);
    }

    // Flare Drakon's HUD portrait with Orichalcum battle aura
    this.scene.game.events.emit('hud-update', {
      hp: this.hp,
      maxHP: this.maxHP,
      empowered: true,
    });
  }

  // =========================================================================
  // CHAINED SPEAR ATTACK
  // =========================================================================
  canStartSpear() {
    return (
      !this.isAttacking &&
      !this.isParrying &&
      this.spearCooldownTimer <= 0 &&
      this.wallState === 'NONE'
    );
  }

  startSpearAttack() {
    this.isAttacking = true;
    this.spearTimer = PLAYER_CONFIG.SPEAR_DURATION_MS;
    this.spearCooldownTimer = PLAYER_CONFIG.SPEAR_COOLDOWN_MS;
    this.hitTargetsThisSwing.clear();
    soundManager.playSFX('spear_attack');
    this.play('drakon_spear_attack', true);
  }

  checkSpearHits() {
    const reach = PLAYER_CONFIG.SPEAR_RANGE_X;
    const height = PLAYER_CONFIG.SPEAR_RANGE_Y;
    const hx = this.facing > 0 ? this.body.right - 2 : this.body.left - reach + 2;
    const hy = this.y - height * 0.55;
    const spearRect = new Phaser.Geom.Rectangle(hx, hy, reach, height);

    const damage = this.empoweredNextSpear
      ? PLAYER_CONFIG.SPEAR_EMPOWERED_DAMAGE
      : PLAYER_CONFIG.SPEAR_DAMAGE;

    if (this.scene.damageEnemiesInRect) {
      this.scene.damageEnemiesInRect(spearRect, damage, this.facing, this.hitTargetsThisSwing);
    }
    if (this.scene.smashUrnsInRect) {
      this.scene.smashUrnsInRect(spearRect, this.hitTargetsThisSwing);
    }
  }

  // =========================================================================
  // HEALTH (5 HITS), DAMAGE, HEALING & RELIC BOX
  // =========================================================================
  takeDamage(amount = 1, sourceX = this.x) {
    if (this.isDead || this.invulnTimer > 0 || this.isParryCountering) return false;

    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = PLAYER_CONFIG.INVULN_DURATION_MS;
    this.hurtStunTimer = 210;
    this.isAttacking = false;
    this.isParrying = false;
    if (this.wallState !== 'NONE') this.exitWallState(true);

    const knockDir = this.x >= sourceX ? 1 : -1;
    this.body.setVelocity(knockDir * PLAYER_CONFIG.KNOCKBACK_X, PLAYER_CONFIG.KNOCKBACK_Y);

    soundManager.playSFX('hurt');
    this.scene.cameras.main.shake(170, 0.007);
    this.play('drakon_hurt', true);

    this.emitHUDUpdate(true);

    if (this.hp <= 0) {
      this.triggerDefeat();
    }
    return true;
  }

  heal(amount = 1) {
    if (this.isDead) return;
    const before = this.hp;
    this.hp = Math.min(this.maxHP, this.hp + amount);
    if (this.hp > before) {
      this.emitHUDUpdate(false);
    }
  }

  activateIcarusWings(delta) {
    if (!this.wingsSprite) return;
    if (!this.isGliding) {
      this.isGliding = true;
      this.glideFeatherTimer = 0;
      this.wingsSprite.setVisible(true);
      this.wingsSprite.setPosition(this.x - this.facing * 2, this.y - 2);
      this.wingsSprite.setFlipX(this.facing < 0);
      this.wingsSprite.play('icaro_deploy', true);
      if (this.scene.spawnParticleBurst) {
        this.scene.spawnParticleBurst(this.x, this.y - 6, 'vfx_spark', 5, {
          speed: 55,
          lifespan: 240,
        });
      }
    } else {
      this.glideFeatherTimer += delta;
      if (this.glideFeatherTimer >= 150) {
        this.glideFeatherTimer = 0;
        if (this.scene.spawnParticleBurst) {
          this.scene.spawnParticleBurst(this.x - this.facing * 8, this.y - 4, 'vfx_spark', 1, {
            speed: 25,
            lifespan: 260,
            scale: 0.75,
          });
        }
      }
    }
  }

  hideIcarusWings() {
    if (!this.isGliding && (!this.wingsSprite || !this.wingsSprite.visible)) return;
    this.isGliding = false;
    this.glideFeatherTimer = 0;
    if (this.wingsSprite) {
      this.wingsSprite.stop();
      this.wingsSprite.setVisible(false);
    }
  }

  collectRelic(relicKey) {
    if (relicKey === RELICS.DAEDALUS_WINGS) {
      this.hasIcarusWings = true;
      this.scene.registry.set('hasIcarusWings', true);
      if (!this.reserveRelic && this.activeRelic === RELICS.GOLDEN_FLEECE) {
        this.reserveRelic = RELICS.DAEDALUS_WINGS;
      }
    } else if (this.activeRelic !== relicKey) {
      this.reserveRelic = this.activeRelic;
      this.activeRelic = relicKey;
    }
    this.emitHUDUpdate(false);
  }

  swapRelicBox() {
    if (!this.reserveRelic) return;
    const tmp = this.activeRelic;
    this.activeRelic = this.reserveRelic;
    this.reserveRelic = tmp;
    soundManager.playSFX('ui_click');
    this.emitHUDUpdate(false);
  }

  emitHUDUpdate(wasDamaged = false) {
    this.scene.game.events.emit('hud-update', {
      hp: this.hp,
      maxHP: this.maxHP,
      wasDamaged,
      activeRelic: this.activeRelic,
      reserveRelic: this.reserveRelic,
    });
  }

  triggerDefeat() {
    if (this.isDead) return;
    this.isDead = true;
    this.auraGfx.clear();
    this.body.setVelocity(0, -180);
    this.setTint(0xd9383a);

    if (this.scene.spawnParticleBurst) {
      this.scene.spawnParticleBurst(this.x, this.y, 'vfx_spark', 18, {
        speed: 140,
        lifespan: 480,
      });
    }

    if (this.scene.onPlayerDefeated) {
      this.scene.onPlayerDefeated();
    }
  }

  respawnAt(x, y) {
    this.isDead = false;
    this.hideIcarusWings();
    this.clearTint();
    this.setAlpha(1);
    this.setPosition(x, y);
    this.body.reset(x, y);

    this.hp = this.maxHP;
    this.invulnTimer = 900;
    this.hurtStunTimer = 0;
    this.wallState = 'NONE';
    this.activeWallSide = null;
    this.lastWallSide = null;
    this.wallJumpUsedOnCurrentSide = false;
    this.isParrying = false;
    this.isParryCountering = false;
    this.isAttacking = false;

    this.play('drakon_idle', true);
    this.emitHUDUpdate(false);
  }

  // =========================================================================
  // ANIMATION & VISUAL FEEDBACK OVERLAYS
  // =========================================================================
  updateAnimations(onGround, moveDir) {
    if (this.hurtStunTimer > 0) {
      this.play('drakon_hurt', true);
      return;
    }
    if (this.isParryCountering) {
      const elapsed = PLAYER_CONFIG.PARRY_COUNTER_DURATION_MS - this.parryCounterTimer;
      const inCoreBash = elapsed < PLAYER_CONFIG.PARRY_LOCK_DURATION_MS;
      const playerMovingOrActing =
        this.isAttacking || !onGround || (moveDir !== 0 && Math.abs(this.body.velocity.x) > 22);

      // Drive exact frame 30..37 directly from elapsed ms (8 × 141 ms = 1,128 ms -> 0.000 ms drift!)
      if (inCoreBash || !playerMovingOrActing) {
        const frameOffset = Math.min(7, Math.max(0, Math.floor(elapsed / 141)));
        if (this.anims.isPlaying) this.anims.stop();
        this.setFrame(30 + frameOffset);
        return;
      }
    }
    if (this.isParrying) {
      const stanceElapsed = PLAYER_CONFIG.PARRY_WINDOW_MS - this.parryWindowTimer;
      const stanceIdx = Math.min(3, Math.max(0, Math.floor(stanceElapsed / 65)));
      if (this.anims.isPlaying) this.anims.stop();
      this.setFrame(26 + stanceIdx);
      return;
    }
    if (this.isAttacking) {
      this.play('drakon_spear_attack', true);
      return;
    }
    if (this.wallState === 'WALL_RUN') {
      this.play('drakon_wall_run', true);
      return;
    }
    if (this.wallState === 'WALL_SLIDE') {
      this.play('drakon_wall_slide', true);
      return;
    }
    if (!onGround) {
      if (this.body.velocity.y < 0) {
        this.play('drakon_jump', true);
      } else {
        this.play('drakon_fall', true);
      }
      return;
    }
    if (moveDir !== 0 && Math.abs(this.body.velocity.x) > 15) {
      this.play('drakon_run', true);
    } else {
      this.play('drakon_idle', true);
    }
  }

  renderVisualOverlays(time, exhaustedWallTouch) {
    this.auraGfx.clear();

    // Dimmed visual tone when touching the same wall whose single-use was already spent
    if (exhaustedWallTouch) {
      this.setTint(0x7c8798);
    } else if (!this.isDead) {
      this.clearTint();
    }

    // Golden boot & Orichalcum scar glow when wall grip is active or ready in air
    if (this.wallState === 'WALL_RUN' || this.wallState === 'WALL_SLIDE') {
      const pulse = 0.55 + Math.sin(time / 55) * 0.25;
      this.auraGfx.fillStyle(0xffe082, pulse);
      this.auraGfx.fillCircle(this.x + (this.activeWallSide === 'left' ? -5 : 5), this.body.bottom - 3, 6);
      this.auraGfx.fillStyle(0xffffff, pulse * 0.8);
      this.auraGfx.fillCircle(this.x + (this.activeWallSide === 'left' ? -5 : 5), this.body.bottom - 3, 3);
    } else if (!this.body.blocked.down && !this.wallJumpUsedOnCurrentSide) {
      // Subtle golden glint on boots indicating Wall Run is charged
      this.auraGfx.fillStyle(0xe5a93c, 0.32);
      this.auraGfx.fillCircle(this.x, this.body.bottom - 2, 4);
    }

    // Active Parry Stance Shield Golden Fleece Aura
    if (this.isParrying) {
      const sx = this.x + this.facing * 12;
      const sy = this.y - 3;
      const r = 13 + Math.sin(time / 35) * 2;
      this.auraGfx.lineStyle(2, 0xffe082, 0.92);
      this.auraGfx.strokeCircle(sx, sy, r);
      this.auraGfx.fillStyle(0xe5a93c, 0.24);
      this.auraGfx.fillCircle(sx, sy, r - 1);
    }

    // Synchronized 1,128ms Golden Fleece Parry Counter Aura (0.000 ms drift with audio!)
    if (this.isParryCountering && this.parryCounterTimer > 0) {
      const total = PLAYER_CONFIG.PARRY_COUNTER_DURATION_MS; // 1128 ms
      const elapsed = total - this.parryCounterTimer;
      const progress = Phaser.Math.Clamp(elapsed / total, 0, 1);
      const fade = Math.pow(1 - progress, 1.15);

      const sx = this.x + this.facing * (elapsed < 423 ? 15 : 11);
      const sy = this.y - 3;

      // Rotating 6-point Orichalcum Solar Crest around the Golden Fleece shield
      const haloR = 15 + Math.sin(progress * Math.PI * 3) * 3;
      this.auraGfx.lineStyle(2.2, 0xffdf7e, 0.92 * fade);
      this.auraGfx.strokeCircle(sx, sy, haloR);
      this.auraGfx.fillStyle(0xffe082, 0.26 * fade);
      this.auraGfx.fillCircle(sx, sy, haloR - 2);

      const rot = progress * Math.PI * 3.5 * this.facing;
      this.auraGfx.lineStyle(1.5, 0xffffff, 0.88 * fade);
      for (let k = 0; k < 6; k++) {
        const ang = rot + (k * Math.PI) / 3;
        const rIn = haloR - 4;
        const rOut = haloR + 5 * fade;
        this.auraGfx.strokeLineShape(
          new Phaser.Geom.Line(
            sx + Math.cos(ang) * rIn,
            sy + Math.sin(ang) * rIn,
            sx + Math.cos(ang) * rOut,
            sy + Math.sin(ang) * rOut
          )
        );
      }

      // Subtle golden Orichalcum body rim around Drakon fading out cleanly at exact 1,128 ms
      this.auraGfx.lineStyle(1.5, 0xe5a93c, 0.55 * fade);
      this.auraGfx.strokeCircle(this.x, this.y, 19 + progress * 4);
    }

    // Empowered Spear / Slash gleam
    if (this.isAttacking && this.empoweredNextSpear) {
      this.auraGfx.lineStyle(3, 0xffe082, 0.9);
      this.auraGfx.strokeLineShape(
        new Phaser.Geom.Line(this.x, this.y - 2, this.x + this.facing * 42, this.y - 2)
      );
    }
  }

  destroy(fromScene) {
    if (this.wingsSprite) {
      this.wingsSprite.destroy();
      this.wingsSprite = null;
    }
    if (this.auraGfx) {
      this.auraGfx.destroy();
      this.auraGfx = null;
    }
    super.destroy(fromScene);
  }
}

export default Player;
