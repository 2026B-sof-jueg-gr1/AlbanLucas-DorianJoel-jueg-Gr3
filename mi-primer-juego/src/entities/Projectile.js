import Phaser from 'phaser';
import { PLAYER_CONFIG } from '../config/constants.js';
import soundManager from '../systems/SoundManager.js';

/**
 * Projectile — Energy orbs fired by Orichalcum Sentinels & the Jaguar Boss's Prehensile Tail!
 * Supports:
 *  - Straight / diagonal aimed energy shots (`allowGravity: false`)
 *  - Parabolic bouncing energy spheres (`gravityY > 0`, `bouncesLeft > 0`)
 *  - Full Golden Fleece Parry reflection (`reflectFromParry`) turning any orb into a 2x-speed
 *    Solar Orichalcum Sphere aimed directly back at the shooter (Sentinel or Jaguar Boss!).
 */
export class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, vx, vy, shooter = null, options = {}) {
    const texKey = options.textureKey || 'proj_sentinel';
    super(scene, x, y, texKey, 0);
    this.scene = scene;
    this.shooter = shooter;
    this.isReflected = false;
    this.isBossOrb = Boolean(options.isBossOrb);
    this.damage = options.damage ?? 1;
    this.bossReflectDamage = options.bossReflectDamage ?? 2.5;
    this.baseSpeed = Math.hypot(vx, vy) || 185;
    this.velX = vx;
    this.velY = vy;
    this.bouncesLeft = options.bouncesLeft ?? 0;
    this.customGravityY = options.gravityY ?? 0;
    this.lifeTimer = options.lifeMs ?? 4800;
    this.trailTimer = 0;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(18);
    if (options.scale) {
      this.setScale(options.scale);
    }

    if (this.customGravityY > 0) {
      this.body.setAllowGravity(true);
      this.body.setGravityY(this.customGravityY - PLAYER_CONFIG.GRAVITY_Y);
    } else {
      this.body.setAllowGravity(false);
    }

    if (texKey === 'proj_jaguar_orb') {
      this.body.setCircle(14, 10, 10);
    } else {
      this.body.setCircle(7, 3, 3);
    }

    this.body.setVelocity(vx, vy);
    const animKey = options.animKey || (texKey === 'proj_jaguar_orb' ? 'proj_jaguar_orb_anim' : 'proj_sentinel_anim');
    this.play(animKey);
  }

  /**
   * Handles bouncing off floor/walls when `bouncesLeft > 0` (Jaguar Parabolic Tail Orbs!).
   * Returns true if the orb bounced and should stay alive; false if it should shatter.
   */
  handleSurfaceBounce() {
    if (this.isReflected || this.bouncesLeft <= 0) {
      return false;
    }
    this.bouncesLeft--;
    if (this.body.blocked.down || this.body.touching.down) {
      this.velY = -Math.max(195, Math.abs(this.velY) * 0.74);
      this.body.setVelocityY(this.velY);
    } else if (this.body.blocked.left || this.body.blocked.right) {
      this.velX = -this.velX * 0.85;
      this.body.setVelocityX(this.velX);
    } else {
      this.velY = -195;
      this.body.setVelocityY(this.velY);
    }
    soundManager.playSFX('ui_click', { volume: 0.35 });
    if (this.scene && this.scene.spawnParticleBurst) {
      this.scene.spawnParticleBurst(this.x, this.y + 4, 'vfx_spark', 5, {
        speed: 75,
        lifespan: 210,
      });
    }
    return true;
  }

  /**
   * Converts enemy/boss projectile into a high-speed Solar Orichalcum Sphere aimed back at shooter!
   */
  reflectFromParry(player) {
    if (this.isReflected) return;
    this.isReflected = true;
    this.bouncesLeft = 0;
    this.customGravityY = 0;
    this.body.setAllowGravity(false);
    this.body.setGravityY(0);
    this.damage = PLAYER_CONFIG.PARRY_REFLECT_DAMAGE;

    const reflectedSpeed = Math.max(290, this.baseSpeed * PLAYER_CONFIG.PARRY_REFLECT_MULTIPLIER);

    let dirX = player.facing;
    let dirY = 0;

    if (this.shooter && this.shooter.active && !this.shooter.isDead && !this.shooter.isDefeated) {
      const dx = this.shooter.x - this.x;
      const dy = this.shooter.y - 6 - this.y;
      const len = Math.hypot(dx, dy) || 1;
      dirX = dx / len;
      dirY = dy / len;
    } else {
      dirX = this.velX !== 0 ? -Math.sign(this.velX) : player.facing;
      dirY = -this.velY * 0.25;
      const len = Math.hypot(dirX, dirY) || 1;
      dirX /= len;
      dirY /= len;
    }

    this.velX = dirX * reflectedSpeed;
    this.velY = dirY * reflectedSpeed;
    this.lifeTimer = 3800;

    if (this.isBossOrb && this.scene.textures.exists('proj_jaguar_orb')) {
      this.setTexture('proj_jaguar_orb', 4);
      this.play('proj_jaguar_orb_anim');
      this.setScale(0.68);
      this.setTint(0xffffff);
      this.body.setCircle(14, 10, 10);
    } else {
      this.setTexture('proj_solar', 0);
      this.play('proj_solar_anim');
      this.setScale(1.25);
      this.body.setCircle(9, 3, 3);
    }
    this.body.setVelocity(this.velX, this.velY);
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.active) return;

    if (!this.scene.physics.world.isPaused) {
      if (this.customGravityY > 0 && !this.isReflected) {
        this.body.setVelocityX(this.velX);
        this.velY = this.body.velocity.y;
      } else {
        this.body.setVelocity(this.velX, this.velY);
      }
    }

    this.lifeTimer -= delta;
    this.trailTimer += delta;

    if (this.trailTimer >= (this.isReflected ? 30 : 55)) {
      this.trailTimer = 0;
      if (this.scene.spawnParticleBurst) {
        this.scene.spawnParticleBurst(
          this.x,
          this.y,
          this.isReflected || this.isBossOrb ? 'vfx_spark' : 'vfx_spore',
          1,
          { speed: 26, lifespan: 210, scale: this.isReflected ? 1.1 : 0.8 }
        );
      }
    }

    if (this.lifeTimer <= 0) {
      this.destroyProjectile(false);
    }
  }

  destroyProjectile(withImpact = true) {
    if (!this.active) return;
    if (withImpact && this.scene && this.scene.spawnParticleBurst) {
      this.scene.spawnParticleBurst(
        this.x,
        this.y,
        this.isReflected || this.isBossOrb ? 'vfx_spark' : 'vfx_spore',
        this.isReflected ? 10 : 6,
        { speed: this.isReflected ? 115 : 75, lifespan: 280 }
      );
    }
    this.destroy();
  }
}

export default Projectile;
