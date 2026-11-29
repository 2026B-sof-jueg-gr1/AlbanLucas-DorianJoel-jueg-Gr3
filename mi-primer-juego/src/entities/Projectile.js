import Phaser from 'phaser';
import { PLAYER_CONFIG } from '../config/constants.js';

/**
 * Projectile — Energy orbs fired by Orichalcum Sentinels.
 * Can be reflected by Drakon's Golden Fleece Parry into a blazing Solar Orichalcum Sphere
 * traveling at 2x speed and dealing massive damage to enemies.
 */
export class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, vx, vy, shooter = null) {
    super(scene, x, y, 'proj_sentinel', 0);
    this.scene = scene;
    this.shooter = shooter;
    this.isReflected = false;
    this.damage = 1;
    this.baseSpeed = Math.hypot(vx, vy) || 165;
    this.velX = vx;
    this.velY = vy;
    this.lifeTimer = 4800;
    this.trailTimer = 0;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(18);
    this.body.setAllowGravity(false);
    this.body.setCircle(7, 3, 3);
    this.body.setVelocity(vx, vy);
    this.play('proj_sentinel_anim');
  }

  /**
   * Converts enemy projectile into a high-speed Solar Orichalcum Sphere aimed back at enemies.
   */
  reflectFromParry(player) {
    if (this.isReflected) return;
    this.isReflected = true;
    this.damage = PLAYER_CONFIG.PARRY_REFLECT_DAMAGE;

    const reflectedSpeed = this.baseSpeed * PLAYER_CONFIG.PARRY_REFLECT_MULTIPLIER;

    let dirX = player.facing;
    let dirY = 0;

    if (this.shooter && this.shooter.active && !this.shooter.isDead) {
      const dx = this.shooter.x - this.x;
      const dy = this.shooter.y - this.y;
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

    this.setTexture('proj_solar', 0);
    this.play('proj_solar_anim');
    this.setScale(1.25);
    this.body.setCircle(9, 3, 3);
    this.body.setVelocity(this.velX, this.velY);
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.active) return;

    // Keep velocity intact after hitstop unpauses
    if (!this.scene.physics.world.isPaused) {
      this.body.setVelocity(this.velX, this.velY);
    }

    this.lifeTimer -= delta;
    this.trailTimer += delta;

    if (this.trailTimer >= (this.isReflected ? 32 : 65)) {
      this.trailTimer = 0;
      if (this.scene.spawnParticleBurst) {
        this.scene.spawnParticleBurst(
          this.x,
          this.y,
          this.isReflected ? 'vfx_spark' : 'vfx_spore',
          1,
          { speed: 24, lifespan: 220, scale: this.isReflected ? 1.1 : 0.8 }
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
        this.isReflected ? 'vfx_spark' : 'vfx_spore',
        this.isReflected ? 10 : 5,
        { speed: this.isReflected ? 110 : 65, lifespan: 280 }
      );
    }
    this.destroy();
  }
}

export default Projectile;
