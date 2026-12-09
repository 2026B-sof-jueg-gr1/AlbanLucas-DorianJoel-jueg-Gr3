import Phaser from 'phaser';
import soundManager from '../systems/SoundManager.js';

/**
 * Enemy — Unified AI Entity for World 1 (Cueva de los Tayos & El Archivo Metálico)
 * Types:
 *  - 'bat': Bioluminescent Bat (sinusoidal flight + swoop dive when player nears)
 *  - 'spider': Coangos Cavern Spider (platform edge-aware patrol + telegraphed lunge)
 *  - 'sentinel': Orichalcum Ranged Sentinel (clear golden/cyan charge telegraph + energy orb shot; prime Parry target)
 *  - 'guardian': Melee Stone Guardian (heavy bronze halberd patrol + telegraphed melee cleave; stunnable via Parry)
 */
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, config) {
    const texMap = {
      bat: 'enemy_bat',
      spider: 'enemy_spider',
      sentinel: 'enemy_sentinel',
      guardian: 'enemy_guardian',
    };
    const type = config.type || 'spider';
    super(scene, config.x, config.y, texMap[type] || 'enemy_spider', 0);

    this.scene = scene;
    this.enemyType = type;
    this.enemyId = config.id || null;
    this.unlocksGateId = config.unlocksGateId || null;

    this.spawnX = config.x;
    this.spawnY = config.y;
    this.patrolMinX = config.minX ?? config.x - 96;
    this.patrolMaxX = config.maxX ?? config.x + 96;
    this.facing = config.facing ?? -1;

    this.isDead = false;
    this.stunTimer = 0;
    this.hurtFlashTimer = 0;
    this.aiTimer = 0;
    this.statePhase = 'IDLE'; // IDLE | CHARGE | FIRE | LUNGE
    this.sinTime = Math.random() * Math.PI * 2;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(15);

    this.configureStats(config);

    // Stun stars graphic overlay
    this.stunGfx = scene.add.graphics().setDepth(22);
  }

  configureStats(config) {
    // All 32-bit enemy sheets are authored at 2x native pixel density -> 0.5x world scale!
    this.setScale(0.5);
    switch (this.enemyType) {
      case 'bat':
        this.maxHP = config.hp ?? 1;
        this.speed = 68;
        this.scoreValue = 100;
        this.body.setAllowGravity(false);
        this.body.setSize(44, 36);
        this.body.setOffset(10, 14);
        this.play('bat_fly');
        break;

      case 'spider':
        this.maxHP = config.hp ?? 2;
        this.speed = 74;
        this.scoreValue = 120;
        this.body.setAllowGravity(true);
        this.body.setSize(48, 36);
        this.body.setOffset(12, 16);
        this.play('spider_walk');
        break;

      case 'sentinel':
        this.maxHP = config.hp ?? 3;
        this.speed = 0;
        this.scoreValue = 300;
        this.fireIntervalMs = config.fireIntervalMs ?? 2300;
        this.chargeDurationMs = 680;
        this.projectileSpeed = config.projectileSpeed ?? 168;
        this.aiTimer = config.initialDelayMs ?? 900;
        this.body.setAllowGravity(true);
        this.body.setImmovable(true);
        this.body.setSize(48, 80);
        this.body.setOffset(24, 12);
        this.play('sentinel_idle');
        break;

      case 'guardian':
        this.maxHP = config.hp ?? 4;
        this.speed = 52;
        this.scoreValue = 350;
        this.body.setAllowGravity(true);
        this.body.setSize(48, 80);
        this.body.setOffset(20, 14);
        this.play('guardian_walk');
        break;
    }

    this.hp = this.maxHP;
    this.setFlipX(this.facing < 0);
  }

  update(time, delta, player) {
    if (this.isDead || !this.active) return;

    if (this.hurtFlashTimer > 0) {
      this.hurtFlashTimer -= delta;
      if (this.hurtFlashTimer <= 0) {
        this.clearTint();
      }
    }

    // Handle Parry Stun State (1.5s with orbiting golden stars)
    if (this.stunTimer > 0) {
      this.stunTimer -= delta;
      if (this.enemyType !== 'bat') {
        this.body.setVelocityX(this.body.velocity.x * 0.88);
      } else {
        this.body.setVelocity(0, 0);
      }
      this.renderStunStars(time);
      if (this.stunTimer <= 0) {
        this.stunGfx.clear();
        this.statePhase = 'IDLE';
        this.aiTimer = 700;
        this.restoreDefaultAnim();
      }
      return;
    } else {
      this.stunGfx.clear();
    }

    if (!player || player.isDead) return;

    switch (this.enemyType) {
      case 'bat':
        this.updateBat(delta, player);
        break;
      case 'spider':
        this.updateSpider(delta, player);
        break;
      case 'sentinel':
        this.updateSentinel(delta, player);
        break;
      case 'guardian':
        this.updateGuardian(delta, player);
        break;
    }

    // All enemy sprites are drawn facing RIGHT by default -> flipX when facing < 0
    this.setFlipX(this.facing < 0);
  }

  updateBat(delta, player) {
    this.sinTime += (delta / 1000) * 3.8;
    const dx = player.x - this.x;
    const dy = player.y - this.y;

    if (this.statePhase === 'IDLE') {
      // Patrol horizontally + sine hover
      if (this.x <= this.patrolMinX) this.facing = 1;
      if (this.x >= this.patrolMaxX) this.facing = -1;

      const targetY = this.spawnY + Math.sin(this.sinTime) * 20;
      this.body.setVelocityX(this.facing * this.speed);
      this.body.setVelocityY((targetY - this.y) * 4);

      if (Math.abs(dx) < 150 && dy > 8 && dy < 140) {
        this.statePhase = 'LUNGE';
        this.aiTimer = 650;
        this.facing = dx >= 0 ? 1 : -1;
        this.play('bat_dive', true);
        this.body.setVelocity(this.facing * 135, 125);
      }
    } else if (this.statePhase === 'LUNGE') {
      this.aiTimer -= delta;
      if (this.aiTimer <= 0 || this.body.blocked.down) {
        this.statePhase = 'RECOVER';
        this.aiTimer = 650;
        this.play('bat_fly', true);
      }
    } else if (this.statePhase === 'RECOVER') {
      this.aiTimer -= delta;
      this.body.setVelocityX(this.facing * 50);
      this.body.setVelocityY((this.spawnY - this.y) * 3.2);
      if (this.aiTimer <= 0) {
        this.statePhase = 'IDLE';
      }
    }
  }

  updateSpider(delta, player) {
    const dx = player.x - this.x;
    const dy = Math.abs(player.y - this.y);

    if (this.statePhase === 'LUNGE') {
      this.aiTimer -= delta;
      if (this.aiTimer <= 0 && this.body.blocked.down) {
        this.statePhase = 'IDLE';
        this.aiTimer = 900;
        this.play('spider_walk', true);
      }
      return;
    }

    if (this.aiTimer > 0) this.aiTimer -= delta;

    if (this.body.blocked.left || this.x <= this.patrolMinX) this.facing = 1;
    if (this.body.blocked.right || this.x >= this.patrolMaxX) this.facing = -1;

    // Edge cliff check so spider doesn't walk into pits blindly
    if (this.body.blocked.down && this.scene.isSolidWorldPoint) {
      const probeX = this.x + this.facing * 16;
      const probeY = this.body.bottom + 6;
      if (!this.scene.isSolidWorldPoint(probeX, probeY)) {
        this.facing *= -1;
      }
    }

    this.body.setVelocityX(this.facing * this.speed);

    // Small telegraphed pounce if Drakon is close
    if (this.body.blocked.down && this.aiTimer <= 0 && Math.abs(dx) < 92 && dy < 36) {
      this.facing = dx >= 0 ? 1 : -1;
      this.statePhase = 'LUNGE';
      this.aiTimer = 450;
      this.play('spider_lunge', true);
      this.body.setVelocity(this.facing * 155, -185);
    }
  }

  updateSentinel(delta, player) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (Math.abs(dx) > 8) {
      this.facing = dx >= 0 ? 1 : -1;
    }
    this.body.setVelocityX(0);

    // Only engage when player is within reasonable arena visibility
    if (dist > 460) {
      if (this.statePhase !== 'IDLE') {
        this.statePhase = 'IDLE';
        this.play('sentinel_idle', true);
      }
      return;
    }

    this.aiTimer -= delta;

    if (this.statePhase === 'IDLE') {
      if (this.aiTimer <= 0) {
        this.statePhase = 'CHARGE';
        this.aiTimer = this.chargeDurationMs;
        this.play('sentinel_charge', true);
        // Telegraph spark burst
        if (this.scene.spawnParticleBurst) {
          this.scene.spawnParticleBurst(this.x + this.facing * 18, this.y - 4, 'vfx_spore', 6, {
            speed: 55,
            lifespan: 340,
          });
        }
      }
    } else if (this.statePhase === 'CHARGE') {
      if (this.aiTimer <= 0) {
        this.statePhase = 'FIRE';
        this.aiTimer = 320;
        this.play('sentinel_fire', true);
        this.fireEnergyOrb(player);
      }
    } else if (this.statePhase === 'FIRE') {
      if (this.aiTimer <= 0) {
        this.statePhase = 'IDLE';
        this.aiTimer = this.fireIntervalMs;
        this.play('sentinel_idle', true);
      }
    }
  }

  fireEnergyOrb(player) {
    if (!this.scene || !this.scene.spawnEnemyProjectile) return;
    const muzzleX = this.x + this.facing * 20;
    const muzzleY = this.y - 4;

    // Aim mostly horizontally toward Drakon with slight vertical tracking (capped angle so easy to read & Parry)
    const dx = player.x - muzzleX;
    const dy = Phaser.Math.Clamp(player.y - muzzleY, -Math.abs(dx) * 0.42, Math.abs(dx) * 0.42);
    const len = Math.hypot(dx, dy) || 1;
    const vx = (dx / len) * this.projectileSpeed;
    const vy = (dy / len) * this.projectileSpeed;

    this.scene.spawnEnemyProjectile(muzzleX, muzzleY, vx, vy, this);
  }

  updateGuardian(delta, player) {
    const dx = player.x - this.x;
    const dy = Math.abs(player.y - this.y);

    if (this.statePhase === 'CHARGE') {
      this.body.setVelocityX(0);
      this.aiTimer -= delta;
      if (this.aiTimer <= 0) {
        this.statePhase = 'STRIKE';
        this.aiTimer = 280;
        this.play('guardian_attack', true);
        this.body.setVelocityX(this.facing * 165);
      }
      return;
    }

    if (this.statePhase === 'STRIKE') {
      this.aiTimer -= delta;
      if (this.aiTimer <= 0) {
        this.statePhase = 'IDLE';
        this.aiTimer = 1100;
        this.play('guardian_walk', true);
      }
      return;
    }

    if (this.aiTimer > 0) this.aiTimer -= delta;

    if (this.body.blocked.left || this.x <= this.patrolMinX) this.facing = 1;
    if (this.body.blocked.right || this.x >= this.patrolMaxX) this.facing = -1;

    if (this.body.blocked.down && this.scene.isSolidWorldPoint) {
      const probeX = this.x + this.facing * 18;
      const probeY = this.body.bottom + 6;
      if (!this.scene.isSolidWorldPoint(probeX, probeY)) {
        this.facing *= -1;
      }
    }

    this.body.setVelocityX(this.facing * this.speed);

    if (this.aiTimer <= 0 && Math.abs(dx) < 68 && dy < 40) {
      this.facing = dx >= 0 ? 1 : -1;
      this.statePhase = 'CHARGE';
      this.aiTimer = 380;
      this.setTint(0xffe082);
    }
  }

  /**
   * Stuns enemy for 1.5s when blocked by Drakon's Golden Fleece Parry.
   */
  applyParryStun(durationMs, pushDir) {
    if (this.isDead) return;
    this.stunTimer = durationMs;
    this.statePhase = 'STUN';
    if (!this.body.immovable) {
      this.body.setVelocity(pushDir * 170, this.enemyType === 'bat' ? -40 : -130);
    }
    if (this.enemyType === 'sentinel') this.play('sentinel_stun', true);
    if (this.enemyType === 'guardian') this.play('guardian_stun', true);
    this.takeDamage(1, pushDir, true);
  }

  renderStunStars(time) {
    this.stunGfx.clear();
    const topY = this.body.top - 10;
    for (let i = 0; i < 3; i++) {
      const angle = (time / 180) + (i * Math.PI * 2) / 3;
      const sx = this.x + Math.cos(angle) * 12;
      const sy = topY + Math.sin(angle) * 4;
      this.stunGfx.fillStyle(0xffe082, 1);
      this.stunGfx.fillRect(Math.floor(sx - 2), Math.floor(sy - 2), 4, 4);
      this.stunGfx.fillStyle(0xffffff, 1);
      this.stunGfx.fillRect(Math.floor(sx - 1), Math.floor(sy - 1), 2, 2);
    }
  }

  restoreDefaultAnim() {
    if (this.enemyType === 'bat') this.play('bat_fly', true);
    else if (this.enemyType === 'spider') this.play('spider_walk', true);
    else if (this.enemyType === 'sentinel') this.play('sentinel_idle', true);
    else if (this.enemyType === 'guardian') this.play('guardian_walk', true);
  }

  takeDamage(amount = 1, knockDir = 0, fromParry = false) {
    if (this.isDead || !this.active) return false;

    // Empowered damage if enemy is currently stunned by Parry!
    const finalDamage = this.stunTimer > 0 && !fromParry ? amount + 1 : amount;
    this.hp -= finalDamage;
    this.hurtFlashTimer = 140;
    this.setTintFill(0xffffff);
    soundManager.playSFX('enemy_hit');

    if (!this.body.immovable && knockDir !== 0 && !fromParry) {
      this.body.setVelocity(knockDir * 130, this.enemyType === 'bat' ? -30 : -110);
    }

    if (this.scene.spawnParticleBurst) {
      this.scene.spawnParticleBurst(this.x, this.y, 'vfx_spark', 7, {
        speed: 95,
        lifespan: 260,
      });
    }

    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  die() {
    if (this.isDead) return;
    this.isDead = true;
    this.stunGfx.clear();
    this.stunGfx.destroy();

    if (this.scene.spawnParticleBurst) {
      this.scene.spawnParticleBurst(this.x, this.y, 'vfx_spark', 14, {
        speed: 135,
        lifespan: 380,
      });
      this.scene.spawnParticleBurst(this.x, this.y, 'vfx_spore', 8, {
        speed: 85,
        lifespan: 420,
      });
    }

    if (this.scene.onEnemyDefeated) {
      this.scene.onEnemyDefeated(this);
    }

    this.destroy();
  }

  destroy(fromScene) {
    if (this.stunGfx) {
      this.stunGfx.destroy();
      this.stunGfx = null;
    }
    super.destroy(fromScene);
  }
}

export default Enemy;
