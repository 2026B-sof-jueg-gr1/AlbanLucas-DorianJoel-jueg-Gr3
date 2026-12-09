import { TILE_SIZE, RELICS } from '../config/constants.js';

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

function buildMegalithGround(grid, c1, c2, topRow) {
  fillRect(grid, c1, topRow, c2, topRow, 4);
  fillRect(grid, c1, topRow + 1, c2, grid.length - 1, 5);
}

/**
 * Level 1-2: El Archivo Metálico (Width: 164 * 32 = 5248 px, Height: 28 * 32 = 896 px)
 * Zones:
 *  1. Salto entre Pilares de Oricalco (Wall Run & Wall Jump rebounding across narrow columns over spikes)
 *  2. Corredor de Centinelas y Guardián de Piedra (Rhythmic Parry + Spear combat)
 *  3. Ascenso Vertical de la Biblioteca de Oro (Towering alternating Wall-Jump shaft with hazards)
 *  4. Santuario Superior & Gran Portal Megalítico (World 1 Demo Completion!)
 */
export function buildLevel1_2Data() {
  const cols = 164; // 5248 px (~5200 px)
  const rows = 28;  // 896 px
  const grid = createGrid(cols, rows);

  // Outer world walls
  fillRect(grid, 0, 0, 1, rows - 1, 5);
  fillRect(grid, cols - 2, 0, cols - 1, rows - 1, 5);

  // Upper ceiling over Zone 1 & 2
  fillRect(grid, 2, 0, 108, 1, 5);

  // =========================================================================
  // ZONA 1: SALTO ENTRE PILARES DE ORICALCO (Cols 2..49)
  // =========================================================================
  buildMegalithGround(grid, 2, 12, 22);

  // Spike abyss under pillars (cols 13..46)
  fillRect(grid, 13, 26, 46, 27, 5);
  fillRect(grid, 13, 25, 46, 25, 7);

  // Pillar 1 (col 16: jump right into col 16 wall -> Wall Run + Wall Jump left/right onto landing col 19..23!)
  // Wait: jumping right into col 16 means Wall Jump goes LEFT! Let's place a rebound pair or step!
  // Let's make Pillar Pair A: Landing pad at cols 15..18 (row 21, 3-tile jump from col 12!),
  // then a vertical Wall-Jump pair: Left Pillar col 21 (rows 15..20) & Right Pillar col 26 (rows 16..22, 4-tile gap cols 22..25!)
  // Player jumps from col 18 (row 21) -> across 3 tiles or under col 21 (rows 15..18, leaving 19..21 open!) into Right Pillar col 26 -> bounces col 26 -> col 21 -> lands on col 26..30 (row 16)!
  // Landing pad at cols 15..21 (row 21, 2-tile jump from col 12!)
  fillRect(grid, 15, 21, 21, 21, 4);
  fillRect(grid, 16, 22, 20, 25, 5);

  // Column Pair A (4-tile air gap cols 22..25 = 128 px):
  // Rows 18..20 open below col 21 (96 px archway) so player runs under col 21 & jumps 128 px to col 26!
  fillRect(grid, 21, 13, 21, 17, 6); // Left suspended Orichalcum column
  fillRect(grid, 26, 15, 26, 22, 6); // Right Orichalcum column
  fillRect(grid, 26, 15, 31, 15, 4); // Landing bridge atop Column Pair A!

  // Secret high crown for Plancha #1 (cols 17..21, row 12 -> reached by 1 extra rebound off col 26 -> col 21!)
  fillRect(grid, 17, 12, 21, 12, 4);

  // Column Pair B over spikes (from col 31, row 15 -> jump to platform cols 34..38 row 19 -> rebound col 42 & col 37 up to col 42..46 row 14)
  fillRect(grid, 34, 19, 38, 19, 4);
  fillRect(grid, 37, 12, 37, 15, 6); // Left wall (rows 16..18 = 96 px open doorway above row 19!)
  fillRect(grid, 42, 14, 42, 21, 6); // Right wall (4-tile gap cols 38..41 = 128 px!)
  fillRect(grid, 42, 14, 46, 14, 4); // Upper catwalk

  // Safe descent into Zone 2
  buildMegalithGround(grid, 47, 55, 21);
  fillRect(grid, 46, 17, 48, 17, 4);

  // =========================================================================
  // ZONA 2: CORREDOR DE CENTINELAS Y GUARDIÁN DE PIEDRA (Cols 56..109)
  // =========================================================================
  // Main combat hall floor
  buildMegalithGround(grid, 56, 79, 21);
  // Elevated Sentinel dais #1
  fillRect(grid, 73, 18, 78, 18, 4);
  fillRect(grid, 74, 19, 77, 20, 5);

  // 3-tile spike trench (cols 80..82)
  fillRect(grid, 80, 24, 82, 27, 5);
  fillRect(grid, 80, 23, 82, 23, 7);

  // Upper tactical catwalk with Plancha #2 (cols 64..70 row 15 & cols 83..88 row 14)
  fillRect(grid, 68, 19, 70, 19, 4);
  fillRect(grid, 63, 17, 66, 17, 4);
  fillRect(grid, 83, 14, 88, 14, 4);

  // Twin Sentinel Gauntlet Arena (cols 83..109)
  buildMegalithGround(grid, 83, 116, 21);
  // Staggered Sentinel pedestals
  fillRect(grid, 89, 19, 92, 19, 4);
  fillRect(grid, 89, 20, 92, 20, 5);

  fillRect(grid, 98, 18, 102, 18, 4);
  fillRect(grid, 98, 19, 102, 20, 5);

  // Overhead lintel for Gate 1-2 at col 103 (leaves 3-tile / 96 px clearance above row 18!)
  fillRect(grid, 102, 10, 104, 14, 5);

  // =========================================================================
  // ZONA 3: ASCENSO VERTICAL DE LA BIBLIOTECA DE ORO (Cols 110..146)
  // =========================================================================
  // Grand Vertical Shaft: Left Wall at col 117, 4-tile interior air (cols 118..121), Right Wall at col 122!
  // Climbs from row 21 (y = 672) all the way up to row 7 (y = 224)!

  // Base floor inside shaft (cols 116..121, row 21)
  buildMegalithGround(grid, 116, 121, 21);

  // Solid rock/metal behind Right Wall so player MUST ascend the Gold Library Tower!
  fillRect(grid, 123, 7, 134, rows - 1, 5);

  // Stage A of Tower (rows 21 -> 14):
  // Entry doorway on left at rows 18..20 (3 tiles = 96 px high!)
  fillRect(grid, 116, 9, 116, 17, 5);
  fillRect(grid, 117, 9, 117, 17, 6); // Continuous Left Megalith Wall-Run plate (rows 9..17)
  fillRect(grid, 122, 15, 122, 20, 6); // Lower Right Megalith Wall-Run plate (rows 15..20)

  // Mid-tower safety/rhythm alcove on Right side at row 14 (cols 122..126, rows 11..13 hollowed out!)
  fillRect(grid, 122, 14, 126, 14, 4);
  fillRect(grid, 123, 11, 126, 13, 0); // Hollow breather alcove!
  fillRect(grid, 126, 13, 126, 13, 7); // Warning spike at far back edge of alcove (col 126) so player stays sharp on cols 122..124!

  // Stage B of Tower (rows 14 -> 7):
  fillRect(grid, 122, 7, 122, 10, 6); // Upper Right Megalith Wall-Run plate (rows 7..10)
  // Ceiling stalactite hazard high above shaft (row 2, well clear of row 7 exit!)
  fillRect(grid, 115, 0, 162, 1, 5);
  fillRect(grid, 118, 2, 121, 2, 8);

  // Secret Top-Left Sanctuary Crown for Plancha #3 (cols 110..117, row 8)
  fillRect(grid, 110, 8, 117, 8, 4);

  // =========================================================================
  // ZONA 4: SANTUARIO SUPERIOR Y GRAN PORTAL MEGALÍTICO (Cols 122..162, Row 7)
  // =========================================================================
  fillRect(grid, 122, 7, 136, 7, 4);
  // Short final precision Wall-Jump/jump gap over ceiling-to-shelf spike pit (cols 137..139 = 3 tiles = 96 px!)
  fillRect(grid, 137, 10, 139, rows - 1, 5);
  fillRect(grid, 137, 9, 139, 9, 7);

  // Grand Portal Sanctuary Platform (cols 140..161, row 7 -> raised altar cols 152..161, row 6)
  fillRect(grid, 140, 7, 151, 7, 4);
  fillRect(grid, 140, 8, 151, rows - 1, 5);
  fillRect(grid, 152, 6, 161, 6, 4);
  fillRect(grid, 152, 7, 161, rows - 1, 5);

  const T = TILE_SIZE;

  return {
    id: '1-2',
    name: '1-2: EL ARCHIVO METÁLICO',
    subtitle: 'Mundo 1 • La Biblioteca de Oro',
    nextLevelId: '1-3', // Desciende a 1-3: La Cámara del Jaguar (Jefe del Mundo 1)
    cols,
    rows,
    width: cols * T,
    height: rows * T,
    grid,

    playerSpawn: { x: 4.5 * T, y: 21 * T - 2 },

    decorations: [
      { x: 7 * T, y: 21.5 * T, key: 'tile_brazier' },
      { x: 11 * T, y: 21.5 * T, key: 'tile_brazier' },
      { x: 29 * T, y: 14.5 * T, key: 'tile_brazier' },
      { x: 50 * T, y: 20.5 * T, key: 'tile_brazier' },
      { x: 58 * T, y: 20.5 * T, key: 'tile_brazier' },
      { x: 76 * T, y: 17.5 * T, key: 'tile_brazier' },
      { x: 95 * T, y: 20.5 * T, key: 'tile_brazier' },
      { x: 112 * T, y: 20.5 * T, key: 'tile_brazier' },
      { x: 129 * T, y: 6.5 * T, key: 'tile_brazier' },
      { x: 144 * T, y: 6.5 * T, key: 'tile_brazier' },
      { x: 153 * T, y: 5.5 * T, key: 'tile_brazier' },
      { x: 160 * T, y: 5.5 * T, key: 'tile_brazier' },
    ],

    // Atriles Informativos (Historia y Mitología Clásica — interactuar con [E])
    lecterns: [
      { id: 'atril_04', x: 6 * T, y: 21.44 * T },
      { id: 'atril_05', x: 56 * T, y: 20.44 * T },
    ],

    tutorialSigns: [
      {
        x: 8.5 * T,
        y: 19.2 * T,
        text: 'EL ARCHIVO METÁLICO: Encadena saltos y Wall Jumps alternos\nentre las columnas de Oricalco sobre el abismo. [E] Leer Atriles',
      },
      {
        x: 59 * T,
        y: 18.2 * T,
        text: 'COMBATE TÁCTICO: Usa el Golpe Descendente Aéreo [S/↓ + J/Z]\npara rebotar sobre los Guardianes y esquivar sus barridos.',
      },
      {
        x: 114 * T,
        y: 18.2 * T,
        text: 'TORRE DE LAS PLANCHAS DE ORO: Asciende hacia la Cámara del Jaguar.',
      },
    ],

    urns: [
      { x: 9.5 * T, y: 21.56 * T },
      { x: 54 * T, y: 20.56 * T },
      { x: 71.5 * T, y: 20.56 * T },
      { x: 114.5 * T, y: 20.56 * T },
      { x: 132 * T, y: 6.56 * T },
    ],

    fleeceAltar: null,

    gates: [
      {
        gateId: 'gate_parry_1_2',
        barrierTiles: [
          { c: 103, r: 15 },
          { c: 103, r: 16 },
          { c: 103, r: 17 },
          { c: 103, r: 18 },
          { c: 103, r: 19 },
          { c: 103, r: 20 },
        ],
        bridgeTiles: [],
      },
    ],

    checkpoints: [
      {
        id: 'cp_1_2_corridor',
        x: 51.5 * T,
        y: 20 * T,
        speaker: 'ARKHON HYPERION',
        dialogue:
          'Mis Centinelas custodian la memoria de un mundo que se destruyó a sí mismo. Tu lanza espartana solo confirma mi tesis, Drakon.',
      },
      {
        id: 'cp_1_2_tower',
        x: 108.5 * T,
        y: 20 * T,
        speaker: 'ARKHON HYPERION',
        dialogue:
          'Contempla la Biblioteca Metálica. Antes que Alejandría, antes que Atenas, el Códice de Oricalco ya aguardaba en la oscuridad.',
      },
    ],

    dracmas: [
      // Zone 1 Pillar arcs
      { x: 13.5 * T, y: 19.5 * T },
      { x: 17 * T, y: 19.8 * T },
      { x: 25.2 * T, y: 18.5 * T },
      { x: 22.3 * T, y: 16.2 * T },
      { x: 25.2 * T, y: 14.2 * T },
      { x: 35.5 * T, y: 15.8 * T },
      { x: 41.2 * T, y: 16.2 * T },
      { x: 38.3 * T, y: 14.5 * T },
      { x: 44 * T, y: 12.8 * T },
      // Zone 2 Combat Corridor
      { x: 64.5 * T, y: 15.8 * T },
      { x: 81.5 * T, y: 18.5 * T },
      { x: 90.5 * T, y: 17.5 * T },
      { x: 95.5 * T, y: 19.8 * T },
      // Zone 3 Gold Library Tower zigzag coins!
      { x: 121.2 * T, y: 18.5 * T },
      { x: 118.2 * T, y: 16.5 * T },
      { x: 121.2 * T, y: 14.5 * T },
      { x: 118.2 * T, y: 12.0 * T },
      { x: 121.2 * T, y: 9.8 * T },
      { x: 118.2 * T, y: 7.8 * T },
      // Zone 4 Sanctuary
      { x: 138.5 * T, y: 5.2 * T },
      { x: 148 * T, y: 5.8 * T },
      { x: 150 * T, y: 5.8 * T },
    ],

    planchas: [
      { id: 'p_1_2_1', x: 19 * T, y: 10.8 * T },   // Zone 1 high pillar crown
      { id: 'p_1_2_2', x: 85.5 * T, y: 12.8 * T }, // Zone 2 elevated vault above Sentinels
      { id: 'p_1_2_3', x: 113 * T, y: 6.8 * T },   // Zone 3 summit opposite shelf of Gold Tower
    ],

    ambrosias: [
      { x: 53 * T, y: 19.9 * T, heal: 2 },
      { x: 106.5 * T, y: 19.9 * T, heal: 2 },
      { x: 124 * T, y: 12.9 * T, heal: 1 },
    ],

    relicPickups: [],

    enemies: [
      // Zone 1 aerial pressure
      { type: 'bat', x: 32.5 * T, y: 12.5 * T, minX: 28 * T, maxX: 36 * T },
      // Zone 2 Corridor A: Stone Guardian + Ranged Orichalcum Sentinel
      { type: 'guardian', x: 65 * T, y: 19.6 * T, minX: 59 * T, maxX: 71 * T, hp: 4 },
      {
        type: 'sentinel',
        x: 75.5 * T,
        y: 16.7 * T,
        facing: -1,
        hp: 3,
        fireIntervalMs: 2200,
        projectileSpeed: 175,
      },
      // Zone 2 Corridor B: Spider + Staggered Twin Sentinels guarding Gate 1-2
      { type: 'spider', x: 86 * T, y: 20 * T, minX: 83.5 * T, maxX: 88.5 * T },
      {
        type: 'sentinel',
        x: 90.5 * T,
        y: 17.7 * T,
        facing: -1,
        hp: 3,
        fireIntervalMs: 2350,
        projectileSpeed: 172,
        initialDelayMs: 400,
      },
      {
        type: 'sentinel',
        id: 'sentinel_gate_1_2',
        unlocksGateId: 'gate_parry_1_2',
        x: 100 * T,
        y: 16.7 * T,
        facing: -1,
        hp: 3,
        fireIntervalMs: 2050,
        projectileSpeed: 178,
        initialDelayMs: 1150,
      },
      // Zone 4 Final Sanctuary Honour Guards
      { type: 'bat', x: 135 * T, y: 4.2 * T, minX: 128 * T, maxX: 139 * T },
      {
        type: 'guardian',
        x: 146 * T,
        y: 5.6 * T,
        minX: 141 * T,
        maxX: 150.5 * T,
        hp: 4,
      },
    ],

    portal: {
      x: 157.5 * T,
      y: 4.75 * T,
    },
  };
}

export default buildLevel1_2Data;
