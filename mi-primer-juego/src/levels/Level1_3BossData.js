import { TILE_SIZE } from '../config/constants.js';

/**
 * Nivel 1-3: La Cámara del Jaguar (Jefe del Mundo 1 — Cueva de los Tayos)
 * Grid: 46 columns x 20 rows (1472 x 640 px)
 *
 * Estructura:
 *  - Antesala Ceremonial (cols 0..15): Atril Informativo #6 ("El Jaguar en la Cosmovisión Shuar"),
 *    Estela del Logos (Checkpoint) y Ánfora de Ambrosía (+2 HP).
 *  - Arena del Santuario del Jaguar (cols 16..43):
 *    * Dos columnas laterales con agarre de Wall-Run (`tile_megalith_wall`, cols 20 y 38) para
 *      esquivar embestidas y ejecutar el Golpe Descendente Aéreo (`Abajo + Ataque`).
 *    * Plataforma central elevada opcional + estalactitas que caen con el rugido sísmico.
 *    * Combate de 2 fases contra el Jaguar Guardián de los Tayos (12 HP).
 *    * Al derrotarlo: el Jaguar inclina su cabeza y entrega el VELLOCINO DE ORO -> Drakon adopta
 *      permanentemente su apariencia con el Vellocino (`drakon_fleece`), desbloquea el Parry Solar
 *      (`[K]/[X]`), aparece el Atril #7 ("El Vellocino de Oro") y se abre el Gran Portal Megalítico.
 */
export function buildLevel1_3BossData() {
  const cols = 46;
  const rows = 20;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));

  const fillRect = (c1, r1, c2, r2, code) => {
    for (let r = Math.max(0, r1); r <= Math.min(rows - 1, r2); r++) {
      for (let c = Math.max(0, c1); c <= Math.min(cols - 1, c2); c++) {
        grid[r][c] = code;
      }
    }
  };

  // Enclosing walls & grand vaulted ceiling
  fillRect(0, 0, 1, 19, 5);
  fillRect(44, 0, 45, 19, 5);
  fillRect(0, 0, 45, 2, 5);

  // Antechamber floor (cols 0..15, row 16..19)
  fillRect(0, 16, 15, 19, 5);
  fillRect(2, 16, 15, 16, 4);

  // Ceremonial Arena floor (cols 16..45, row 16..19)
  fillRect(16, 16, 45, 19, 5);
  fillRect(16, 16, 43, 16, 4);

  // Two tactical Wall-Jump / Pillar Grip columns flanking the Boss Arena (3-tile clearance underneath so Jaguar sprints freely below!)
  fillRect(21, 10, 21, 12, 6);
  fillRect(21, 9, 21, 9, 4);

  fillRect(37, 10, 37, 12, 6);
  fillRect(37, 9, 37, 9, 4);

  // Elevated side cavern ledges (3 tiles wide so the Jaguar Boss can perch on them for Meteor Leap / Pounce!)
  fillRect(17, 11, 19, 11, 4);
  fillRect(39, 11, 41, 11, 4);

  const cx = (col) => col * TILE_SIZE + TILE_SIZE / 2;
  const floorY = (rowTop) => rowTop * TILE_SIZE;

  return {
    id: '1-3',
    name: '1-3: LA CÁMARA DEL JAGUAR',
    subtitle: 'Mundo 1 — Santuario del Guardián Shuar',
    biome: 'jaguar_sanctuary',
    isBossLevel: true,
    nextLevelId: null, // Completes World 1 Demo after obtaining Golden Fleece & crossing Portal
    cols,
    rows,
    width: cols * TILE_SIZE,
    height: rows * TILE_SIZE,
    grid,
    playerSpawn: { x: cx(3), y: floorY(16) - 24 },

    // Arena bounds & Boss config
    bossArena: {
      triggerX: cx(19),
      lockWallCol: 15,
      lockWallRows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      minX: cx(16) + 18,
      maxX: cx(43) - 18,
      centerX: cx(29),
      floorY: floorY(16),
      bossSpawn: { x: cx(35), y: floorY(16) - 34 },
      perches: [
        { x: cx(18), y: floorY(11) - 22, side: 'left' },
        { x: cx(40), y: floorY(11) - 22, side: 'right' },
      ],
      stalactiteCols: [18, 21, 24, 27, 30, 33, 36, 40],
      rewardSpawn: { x: cx(30), y: floorY(16) - 24 },
      postBossLecternPos: { x: cx(25), y: floorY(16) - 18 },
      portalPos: { x: cx(41), y: floorY(16) - 40 },
    },

    lecterns: [
      { id: 'atril_06', x: cx(8), y: floorY(16) - 18 },
    ],

    checkpoints: [
      {
        id: 'cp_1_3_sanctuary',
        x: cx(12),
        y: floorY(16) - 32,
        speaker: 'ARKHON HYPERION — TRANSMISIÓN DEL LOGOS',
        dialogue:
          'Ante ti descansa el custodio ancestral de los Tayos. Si sobrevives a su juicio, el Vellocino de Oro despertará en tus manos.',
      },
    ],

    tutorialSigns: [
      {
        x: cx(5),
        y: floorY(16) - 68,
        text: 'EL JAGUAR GUARDIÁN\nMantén [K/X] para DEFENDERTE (daño mínimo) • [S/↓ + J/Z] Pogo Aéreo\nEsquiva sus disparos de cola y estalactitas',
      },
    ],

    decorations: [
      { key: 'tile_brazier', x: cx(6), y: floorY(16) - 16 },
      { key: 'tile_brazier', x: cx(14), y: floorY(16) - 16 },
      { key: 'tile_brazier', x: cx(18), y: floorY(16) - 16 },
      { key: 'tile_brazier', x: cx(29), y: floorY(16) - 16 },
      { key: 'tile_brazier', x: cx(41), y: floorY(16) - 16 },
      { key: 'tile_crystal_deco', x: cx(23), y: floorY(16) - 16 },
      { key: 'tile_crystal_deco', x: cx(35), y: floorY(16) - 16 },
    ],

    urns: [
      { x: cx(10), y: floorY(16) - 14 },
    ],

    ambrosias: [
      { x: cx(13), y: floorY(16) - 22, heal: 2 },
    ],

    dracmas: [
      { x: cx(17.5), y: floorY(11) - 18 },
      { x: cx(40.5), y: floorY(11) - 18 },
    ],

    planchas: [],
    gates: [],
    enemies: [],
    relicPickups: [],
    portal: null, // Materializes right after defeating the Jaguar & claiming the Golden Fleece!
  };
}

export default buildLevel1_3BossData;
