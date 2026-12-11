import { TILE_SIZE, RELICS } from '../config/constants.js';

/**
 * Tile Legend Codes:
 *  0 = Empty air
 *  1 = 'tile_moss_top'       (Solid Andean cave moss top)
 *  2 = 'tile_cave_rock'      (Solid deep cave rock fill)
 *  3 = 'tile_wall_grip'      (Solid Wall-Run / Wall-Jump runic stone)
 *  4 = 'tile_megalith_top'   (Solid Metallic Library top block)
 *  5 = 'tile_megalith_fill'  (Solid Metallic Library fill block)
 *  6 = 'tile_megalith_wall'  (Solid Metallic Library Wall-Run plate)
 *  7 = 'tile_spikes_up'      (Hazard floor spikes)
 *  8 = 'tile_spikes_down'    (Hazard ceiling stalactites)
 */

function createGrid(cols, rows) {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

function fillRect(grid, c1, r1, c2, r2, tileId) {
  const maxR = grid.length - 1;
  const maxC = grid[0].length - 1;
  for (let r = Math.max(0, r1); r <= Math.min(maxR, r2); r++) {
    for (let c = Math.max(0, c1); c <= Math.min(maxC, c2); c++) {
      grid[r][c] = tileId;
    }
  }
}

function buildGroundSection(grid, c1, c2, topRow, topTile = 1, fillTile = 2) {
  fillRect(grid, c1, topRow, c2, topRow, topTile);
  fillRect(grid, c1, topRow + 1, c2, grid.length - 1, fillTile);
}

export function buildLevel1_1Data() {
  const cols = 145; // 145 * 32 = 4640 px (~4600 px)
  const rows = 24;  // 24 * 32 = 768 px
  const grid = createGrid(cols, rows);

  // Left boundary wall
  fillRect(grid, 0, 0, 1, rows - 1, 2);
  // Right boundary wall
  fillRect(grid, cols - 2, 0, cols - 1, rows - 1, 5);

  // Atmospheric cave ceiling in natural cavern sections
  fillRect(grid, 2, 0, 44, 1, 2);

  // =========================================================================
  // ZONA 1: INICIO SEGURO — MOVIMIENTO, SALTO VARIABLE Y LANZA (Cols 2..38)
  // =========================================================================
  buildGroundSection(grid, 2, 25, 19, 1, 2);

  // Small 3-tile spike pit (96 px gap -> easily cleared by 172 px normal jump)
  buildGroundSection(grid, 26, 28, 21, 2, 2);
  fillRect(grid, 26, 20, 28, 20, 7);

  buildGroundSection(grid, 29, 39, 19, 1, 2);

  // Stepped platforms leading to Secret Plancha #1 (each rise = 2 tiles = 64 px < 80.8 px max jump!)
  fillRect(grid, 14, 17, 17, 17, 1);
  fillRect(grid, 19, 15, 23, 15, 1);
  fillRect(grid, 25, 13, 28, 13, 1); // Optional upper branch
  fillRect(grid, 18, 11, 22, 11, 1); // Holds Plancha #1

  // =========================================================================
  // ZONA 2: POZO DE APRENDIZAJE DE WALL JUMP DE UN SOLO USO (Cols 40..68)
  // =========================================================================
  // Part 2A: Single Tall Wall (proves you CANNOT climb one single wall infinitely)
  buildGroundSection(grid, 40, 55, 19, 1, 2);
  // Single wall at col 46..47 from row 6..15, with a 3-tile high walkway underneath (rows 16..18 open!)
  fillRect(grid, 46, 6, 47, 15, 3);
  fillRect(grid, 45, 5, 48, 5, 1); // Top cap way out of single-wall reach

  // Part 2B: Mandatory Parallel Wall-Jump Shaft (4-tile / 128 px interior air: cols 52..55)
  // Left wall at col 50..51 (rows 8..15), leaving rows 16..18 open to walk into shaft!
  fillRect(grid, 50, 9, 50, 15, 2);
  fillRect(grid, 51, 8, 51, 15, 3); // Grip runes facing right into shaft
  // Secret upper-left reward ledge off top of Left Wall (holds Plancha #2 & Ambrosia)
  fillRect(grid, 43, 8, 50, 8, 1);

  // Right wall at col 56 (rows 10..18) blocking forward ground path -> forces Wall Run + alternating Wall Jump!
  fillRect(grid, 56, 10, 56, 18, 3); // Grip runes facing left into shaft
  fillRect(grid, 57, 10, 66, 10, 1);
  fillRect(grid, 57, 11, 66, rows - 1, 2);

  // Stepped descent from shaft summit (col 66, row 10) down to Zone 3 Sanctuary (row 16)
  buildGroundSection(grid, 67, 69, 12, 1, 2);
  buildGroundSection(grid, 70, 72, 14, 1, 2);

  // =========================================================================
  // ZONA 3: EL PUENTE DEL CENTINELA (Cols 73..102)
  //         Drakon cruza usando el pilar intermedio y su Lanza / Golpe Descendente
  //         para derrotar al Centinela y materializar el puente megalítico.
  // =========================================================================
  // Platform (cols 73..82, row 16)
  buildGroundSection(grid, 73, 82, 16, 1, 2);

  // Chasm (cols 83..88) with spikes at bottom + mid-chasm stepping stone (cols 85..86, row 16)
  // so Drakon can leap cleanly across BEFORE obtaining the Golden Fleece from the Jaguar Boss!
  buildGroundSection(grid, 83, 88, 21, 2, 2);
  fillRect(grid, 83, 20, 88, 20, 7);
  fillRect(grid, 85, 16, 86, 16, 4);
  fillRect(grid, 85, 17, 86, 20, 5);

  // Elevated Orichalcum Sentinel Pedestal across the chasm (cols 89..92, row 15; cols 93..102, row 16)
  buildGroundSection(grid, 89, 92, 15, 4, 5);
  buildGroundSection(grid, 93, 103, 16, 4, 5);
  // Roof above energy gate so player cannot leap over the barrier
  fillRect(grid, 92, 6, 95, 10, 5);

  // =========================================================================
  // ZONA 4: CHECKPOINT DE HYPERION + TRANSICIÓN MEGALÍTICA + META (Cols 104..143)
  // =========================================================================
  // Megalithic architecture takes over completely
  fillRect(grid, 104, 0, cols - 3, 2, 5);

  // Gap 1 (3 tiles: cols 104..106)
  buildGroundSection(grid, 104, 106, 20, 5, 5);
  fillRect(grid, 104, 19, 106, 19, 7);

  // Megalithic terrace 1 (cols 107..114, row 16) + Daedalus Wings pedestal at row 13
  buildGroundSection(grid, 107, 114, 16, 4, 5);
  fillRect(grid, 109, 14, 112, 14, 4);

  // Gap 2 (3 tiles: cols 115..117) -> Megalithic terrace 2 (cols 118..125, row 15)
  buildGroundSection(grid, 115, 117, 20, 5, 5);
  fillRect(grid, 115, 19, 117, 19, 7);
  buildGroundSection(grid, 118, 125, 15, 4, 5);

  // Optional parallel megalithic wall-jump chimney (cols 125..130) leading up to Plancha #3 (row 9)
  // Leaves 3-tile (96 px) archways underneath both col 125 (rows 12..14) and col 130 (rows 13..15)!
  fillRect(grid, 125, 8, 125, 11, 6);  // Left megalith wall
  fillRect(grid, 130, 9, 130, 12, 6);  // Right megalith wall (4-tile gap cols 126..129)
  fillRect(grid, 130, 9, 134, 9, 4);   // Plancha #3 high sanctuary shelf

  // Lower main road under/past chimney to Final Portal Terrace (cols 126..142, row 16)
  buildGroundSection(grid, 126, 128, 15, 4, 5);
  // 2-tile spike hop (cols 129..130)
  buildGroundSection(grid, 129, 130, 19, 5, 5);
  fillRect(grid, 129, 18, 130, 18, 7);
  buildGroundSection(grid, 131, 142, 16, 4, 5);

  const T = TILE_SIZE;

  return {
    id: '1-1',
    name: '1-1: LA GARGANTA DE COANGOS',
    subtitle: 'Mundo 1 • Cueva de los Tayos',
    nextLevelId: '1-2',
    cols,
    rows,
    width: cols * T,
    height: rows * T,
    grid,

    playerSpawn: { x: 4.5 * T, y: 18 * T - 2 },

    // Decorative props (non-solid visual richness + warm lighting cues)
    decorations: [
      { x: 6 * T, y: 18.5 * T, key: 'tile_crystal_deco' },
      { x: 16 * T, y: 18.5 * T, key: 'tile_crystal_deco' },
      { x: 33 * T, y: 18.5 * T, key: 'tile_crystal_deco' },
      { x: 53 * T, y: 18.5 * T, key: 'tile_crystal_deco' },
      { x: 61 * T, y: 9.5 * T, key: 'tile_crystal_deco' },
      { x: 76 * T, y: 15.5 * T, key: 'tile_brazier' },
      { x: 81 * T, y: 15.5 * T, key: 'tile_brazier' },
      { x: 97 * T, y: 15.5 * T, key: 'tile_brazier' },
      { x: 102 * T, y: 15.5 * T, key: 'tile_brazier' },
      { x: 119 * T, y: 14.5 * T, key: 'tile_brazier' },
      { x: 136 * T, y: 15.5 * T, key: 'tile_brazier' },
      { x: 141 * T, y: 15.5 * T, key: 'tile_brazier' },
    ],

    // Atriles Informativos (Escenarios Reales y Cultura — interactuar con [E])
    lecterns: [
      { id: 'atril_01', x: 8 * T, y: 18.44 * T },
      { id: 'atril_02', x: 34 * T, y: 18.44 * T },
      { id: 'atril_03', x: 110.5 * T, y: 15.44 * T },
    ],

    // Contextual non-intrusive world tutorial plaques
    tutorialSigns: [
      {
        x: 10.5 * T,
        y: 16.2 * T,
        text: '[A/D] MOVER • [W/ESPACIO] SALTO • [J/Z] LANZA • [K/X] DEFENSA\n[S/↓ + J/Z] GOLPE DESCENDENTE AÉREO • [E] LEER ATRIL',
      },
      {
        x: 43 * T,
        y: 16.2 * T,
        text: 'REGLA DE ORO: El Salto de Pared es de 1 SOLO USO por muro.\nNo puedes escalar una sola pared; usa paredes OPUESTAS →',
      },
      {
        x: 53.5 * T,
        y: 16.2 * T,
        text: 'POZO VERTICAL: Salta al muro derecho → [ESPACIO] al izquierdo → ¡Sube!',
      },
      {
        x: 78 * T,
        y: 12.8 * T,
        text: 'CENTINELA DE ORICALCO: Salta por el pilar central y derríbalo\ncon tu Lanza [J/Z] o Golpe Descendente [S/↓ + J/Z] para abrir la barrera.',
      },
    ],

    // Breakable ceramic urns (drop Drachmas when struck with spear)
    urns: [
      { x: 11.5 * T, y: 18.56 * T },
      { x: 12.5 * T, y: 18.56 * T },
      { x: 35.5 * T, y: 18.56 * T },
      { x: 63.5 * T, y: 9.56 * T },
      { x: 113.5 * T, y: 15.56 * T },
    ],

    // El Vellocino de Oro ahora lo entrega el Jaguar Guardián en 1-3
    fleeceAltar: null,

    // Energy Gates & Extendable Bridges unlocked by defeating linked Sentinel
    gates: [
      {
        gateId: 'gate_parry_1_1',
        barrierTiles: [
          { c: 93, r: 11 },
          { c: 93, r: 12 },
          { c: 93, r: 13 },
          { c: 93, r: 14 },
          { c: 93, r: 15 },
        ],
        bridgeTiles: [
          { c: 83, r: 16 },
          { c: 84, r: 16 },
          { c: 87, r: 16 },
          { c: 88, r: 16 },
        ],
      },
    ],

    // Checkpoints (Estelas del Logos with Hyperion narrative dialogue)
    checkpoints: [
      {
        id: 'cp_1_1_main',
        x: 99.5 * T,
        y: 15 * T,
        speaker: 'ARKHON HYPERION',
        dialogue:
          '¿Aún respiras, Drakon? Estos muros de los Tayos fueron tallados con el mismo Oricalco que te desterró. Avanza, si tu bronce aún resiste.',
      },
    ],

    // Collectibles: Drachmas, 3 Planchas de Oricalco, Ambrosia Amphoras, Secondary Relic
    dracmas: [
      // Zone 1 arc & steps
      { x: 9 * T, y: 17.8 * T },
      { x: 10 * T, y: 17.8 * T },
      { x: 15.5 * T, y: 15.8 * T },
      { x: 21 * T, y: 13.8 * T },
      { x: 26.5 * T, y: 16.5 * T },
      { x: 27.5 * T, y: 16.0 * T },
      { x: 28.5 * T, y: 16.5 * T },
      // Zone 2 single wall teaser + parallel shaft zigzag guide!
      { x: 45.2 * T, y: 14.5 * T },
      { x: 55.2 * T, y: 16.0 * T },
      { x: 53.8 * T, y: 14.2 * T },
      { x: 52.3 * T, y: 12.8 * T },
      { x: 54.0 * T, y: 11.0 * T },
      { x: 55.3 * T, y: 9.5 * T },
      // Zone 3 & 4
      { x: 68 * T, y: 10.8 * T },
      { x: 71 * T, y: 12.8 * T },
      { x: 105.5 * T, y: 14.2 * T },
      { x: 116.5 * T, y: 13.5 * T },
      { x: 122 * T, y: 13.8 * T },
      { x: 127.5 * T, y: 12.0 * T },
      { x: 134 * T, y: 14.8 * T },
      { x: 135.5 * T, y: 14.8 * T },
    ],

    planchas: [
      { id: 'p_1_1_1', x: 20 * T, y: 9.8 * T },   // Zone 1 high mossy ledge
      { id: 'p_1_1_2', x: 45 * T, y: 6.8 * T },   // Zone 2 secret vault off Left Wall top
      { id: 'p_1_1_3', x: 132.5 * T, y: 7.8 * T }, // Zone 4 high megalithic Wall-Jump chimney
    ],

    ambrosias: [
      { x: 48 * T, y: 6.9 * T, heal: 2 },
      { x: 96 * T, y: 14.9 * T, heal: 2 },
    ],

    // Las Alas de Ícaro ahora son entregadas por Dédalo al inicio del Mundo 2 (Subsuelo de Giza)
    relicPickups: [],

    // Enemies
    enemies: [
      { type: 'spider', x: 21 * T, y: 18 * T, minX: 16 * T, maxX: 24.5 * T },
      { type: 'bat', x: 32 * T, y: 14.5 * T, minX: 29 * T, maxX: 37 * T },
      { type: 'spider', x: 36 * T, y: 18 * T, minX: 30 * T, maxX: 38.5 * T },
      { type: 'bat', x: 62 * T, y: 6.5 * T, minX: 58 * T, maxX: 66 * T },
      { type: 'spider', x: 75 * T, y: 15 * T, minX: 73.5 * T, maxX: 80 * T },
      // Zone 3 Mandatory Parry Sentinel!
      {
        type: 'sentinel',
        id: 'sentinel_gate_1_1',
        unlocksGateId: 'gate_parry_1_1',
        x: 90.5 * T,
        y: 13.7 * T,
        facing: -1,
        hp: 3,
        fireIntervalMs: 2100,
        projectileSpeed: 170,
        initialDelayMs: 650,
      },
      // Zone 4 Megalithic Guards
      { type: 'spider', x: 121 * T, y: 14 * T, minX: 118.5 * T, maxX: 124.5 * T },
      {
        type: 'sentinel',
        x: 134.5 * T,
        y: 14.7 * T,
        facing: -1,
        hp: 3,
        fireIntervalMs: 2400,
        projectileSpeed: 168,
      },
    ],

    // Goal Portal -> Loads Level 1-2
    portal: {
      x: 139.5 * T,
      y: 14.75 * T,
    },
  };
}

export default buildLevel1_1Data;
