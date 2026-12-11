/**
 * Global Constants & Tuned 32-Bit HD Physics Parameters
 * Aeterna: El Códice de Oricalco
 */

export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
export const RENDER_SCALE = 2; // 32-Bit Native HD Pixel Art (1280x720 canvas with 2x pixel density)
export const RENDER_WIDTH = GAME_WIDTH * RENDER_SCALE;
export const RENDER_HEIGHT = GAME_HEIGHT * RENDER_SCALE;
export const TILE_SIZE = 32;
export const ASSET_VERSION = '32bit-20261210d';

export function versionedAssetUrl(url) {
  if (!url) return url;
  return url.includes('?') ? `${url}&v=${ASSET_VERSION}` : `${url}?v=${ASSET_VERSION}`;
}

export const SCENES = {
  BOOT: 'BootScene',
  MENU: 'MenuScene',
  PROLOGUE: 'PrologueScene',
  GAME: 'GameScene',
  HUD: 'HUDScene',
  PAUSE: 'PauseScene',
};

export const PALETTE = {
  ABYSS_BLACK: 0x0a0d14,
  ABYSS_HEX: '#0A0D14',
  JUNGLE_DARK: 0x1b4332,
  JUNGLE_HEX: '#1B4332',
  BIOLUM_CYAN: 0x00f5d4,
  BIOLUM_HEX: '#00F5D4',
  ORICHALCUM_GOLD: 0xe5a93c,
  ORICHALCUM_BRIGHT: 0xffdf7e,
  ORICHALCUM_HEX: '#E5A93C',
  SPARTAN_CRIMSON: 0x9e2a2b,
  CRIMSON_BRIGHT: 0xd9383a,
  CRIMSON_HEX: '#9E2A2B',
  BRONZE_LIGHT: 0xc88a4b,
  BRONZE_MID: 0x8f5929,
  BRONZE_DARK: 0x4f2e15,
  CLOAK_PETROL: 0x124e57,
  CLOAK_LIGHT: 0x1f727d,
  CLOAK_DARK: 0x092930,
  STONE_DARK: 0x1d2530,
  STONE_MID: 0x303c4d,
  STONE_LIGHT: 0x4b5c73,
  WHITE: 0xffffff,
};

/**
 * Physics & Combat Constants
 * Verified mathematically:
 * - Max normal jump height = v0^2 / (2 * g) = 398^2 / (2 * 980) ≈ 80.8 px (~2.52 tiles)
 * - Airtime on flat ground = 2 * (398 / 980) ≈ 0.812 s
 * - Max flat horizontal jump = 212 * 0.812 ≈ 172 px (~5.37 tiles)
 * - Wall Run upward burst = 250 ms at -155 px/s (~38.7 px climb)
 * - Wall Jump impulse = vx: ±258 px/s, vy: -392 px/s (reaches walls up to 180 px apart with +95~115 px net vertical gain per alternating wall)
 */
export const PLAYER_CONFIG = {
  MAX_HP: 5,
  SPEED: 212,
  ACCEL: 1650,
  DRAG: 1950,
  AIR_ACCEL: 1250,
  AIR_DRAG: 420,
  GRAVITY_Y: 980,
  MAX_FALL_SPEED: 460,

  JUMP_VELOCITY: -398,
  JUMP_CUT_MULTIPLIER: 0.46,
  COYOTE_TIME_MS: 100,
  JUMP_BUFFER_MS: 100,

  // Single-use Wall Run & Wall Jump
  WALL_RUN_DURATION_MS: 250,
  WALL_RUN_VELOCITY_Y: -155,
  WALL_SLIDE_MAX_FALL: 82,
  WALL_JUMP_VEL_X: 258,
  WALL_JUMP_VEL_Y: -392,
  WALL_JUMP_LOCK_MS: 140,

  // Chained Spear Attack [1] & Khopesh of Orichalcum [2]
  SPEAR_DURATION_MS: 185,
  SPEAR_COOLDOWN_MS: 250,
  SPEAR_RANGE_X: 46,
  SPEAR_RANGE_Y: 26,
  SPEAR_DAMAGE: 1,
  SPEAR_EMPOWERED_DAMAGE: 2,

  KHOPESH_DURATION_MS: 215,
  KHOPESH_COOLDOWN_MS: 290,
  KHOPESH_RANGE_X: 38,
  KHOPESH_RANGE_Y: 38,
  KHOPESH_DAMAGE: 1.5,
  KHOPESH_EMPOWERED_DAMAGE: 3,

  // Aerial Downward Attack (`S / ↓` + `J / Z` while airborne)
  DOWN_ATTACK_DURATION_MS: 205,
  DOWN_ATTACK_COOLDOWN_MS: 250,
  DOWN_ATTACK_POGO_VY: -345,

  // Golden Fleece Parry (Synchronized 1:1 with 1,128.000 ms original Parry WAV — 0 ms drift)
  PARRY_WINDOW_MS: 260,
  PARRY_COOLDOWN_MS: 450,
  PARRY_AUDIO_DURATION_MS: 1128, // 54,144 samples @ 48,000 Hz = 1,128.000 ms exact (8 × 141 ms)
  PARRY_HITSTOP_MS: 141,         // Frame 0 exact (141 ms)
  PARRY_LOCK_DURATION_MS: 423,   // Core 3-frame shield bash lock (3 × 141 ms), follow-through to 1128 ms
  PARRY_COUNTER_DURATION_MS: 1128,
  PARRY_STUN_MS: 1500,
  PARRY_REFLECT_MULTIPLIER: 2.0,
  PARRY_REFLECT_DAMAGE: 10,

  // Base Spartan Defense (Available BEFORE obtaining Golden Fleece — NO parry, minimal chip damage!)
  GUARD_CHIP_DAMAGE: 0.25,
  GUARD_INVULN_MS: 750,
  GUARD_KNOCKBACK_X: 95,
  GUARD_KNOCKBACK_Y: -55,

  // Damage & Invulnerability
  INVULN_DURATION_MS: 1650,
  KNOCKBACK_X: 195,
  KNOCKBACK_Y: -220,

  // Daedalus Icarus Wings Glide (Permanent relic granted by Daedalus at World 2 — Giza)
  GLIDE_MAX_FALL: 72,
};

export const WEAPONS = {
  SPEAR: 'spear',
  KHOPESH: 'khopesh',
};

export const APPEARANCES = {
  SOLDIER: 'soldier', // Prólogo Jugable (casco corintio, penacho rojo, capa escarlata, sin cicatrices)
  BASE: 'base',       // Estado Base — El Desterrado de Bronce (sin casco ni capa, cabello oscuro, cicatrices de Oricalco)
  FLEECE: 'fleece',   // Portador del Vellocino de Oro (tras derrotar al Jefe Jaguar)
};

export const RELICS = {
  GOLDEN_FLEECE: 'vellocino_oro',
  DAEDALUS_WINGS: 'plumas_dedalo',
};

export const AUDIO_MANIFEST = {
  bgm: {
    menu_theme: './assets/audio/bgm/menu_theme.mp3',
    prologue_theme: './assets/audio/bgm/prologue_theme.mp3',
    level1_tayos: './assets/audio/bgm/level1_tayos.mp3',
  },
  sfx: {
    jump: './assets/audio/sfx/jump.wav',
    wall_run: './assets/audio/sfx/wall_run.wav',
    wall_jump: './assets/audio/sfx/wall_jump.wav',
    spear_attack: './assets/audio/sfx/spear_attack.wav',
    parry_activate: './assets/audio/sfx/parry_activate.wav',
    parry_success: './assets/audio/sfx/parry_vellocino_aeterna.wav',
    parry_counter: './assets/audio/sfx/parry_counter.wav',
    hurt: './assets/audio/sfx/hurt.wav',
    enemy_hit: './assets/audio/sfx/enemy_hit.wav',
    collect_coin: './assets/audio/sfx/collect_coin.wav',
    collect_relic: './assets/audio/sfx/collect_relic.wav',
    checkpoint: './assets/audio/sfx/checkpoint.wav',
    prologue_impact: './assets/audio/sfx/prologue_impact.wav',
    ui_click: './assets/audio/sfx/ui_click.wav',
  },
};
