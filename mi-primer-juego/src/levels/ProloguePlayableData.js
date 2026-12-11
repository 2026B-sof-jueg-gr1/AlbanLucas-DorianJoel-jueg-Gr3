import { TILE_SIZE } from '../config/constants.js';

/**
 * Prólogo Jugable Dinámico — Alejandría en Llamas (48 a.C.)
 * Grid: 68 columns x 20 rows (2176 x 640 px)
 *
 * Recorrido Narrativo Jugable:
 *  - Zona 1 (cols 0..22):  Pórtico exterior de Alejandría en llamas. Drakon inicia como
 *                          Soldado Espartano Inicial (casco corintio, penacho rojo, capa escarlata,
 *                          sin cicatrices doradas) con su Lanza Encadenada [1].
 *  - Zona 2 (cols 23..43): Corredor del Serapeo con hermanos de la Guardia de Bronce caídos
 *                          y el Soldado Superviviente (diálogo con [E] o proximidad advierte
 *                          sobre Arkhon Hyperion, la bóveda secreta y el incendio).
 *  - Zona 3 (cols 44..67): Cámara del Monolito Atlante. Encuentro cara a cara con Arkhon Hyperion ->
 *                          detonación del Logos, marcas de Oricalco y destierro dimensional hacia
 *                          Nivel 1-1: La Garganta de Coangos (Ecuador) en Estado Base.
 */
export function buildProloguePlayableData() {
  const cols = 68;
  const rows = 20;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));

  const fillRect = (c1, r1, c2, r2, code) => {
    for (let r = Math.max(0, r1); r <= Math.min(rows - 1, r2); r++) {
      for (let c = Math.max(0, c1); c <= Math.min(cols - 1, c2); c++) {
        grid[r][c] = code;
      }
    }
  };

  // Tile codes 9 = Alexandria gilded marble top, 10 = Alexandria marble block fill
  // Left & Right enclosing walls
  fillRect(0, 0, 1, 19, 10);
  fillRect(66, 0, 67, 19, 10);
  // Vaulted Alexandria library roof (open sky at portico cols 2..20, vaulted hall from 21..65)
  fillRect(21, 0, 65, 2, 10);

  // Main continuous playable marble street & colonnade floor (row 16..19)
  fillRect(0, 16, 67, 19, 10);
  fillRect(2, 16, 65, 16, 9);

  // Sculpted marble steps ascending into the Serapeum portico (cols 14..24)
  fillRect(14, 15, 21, 15, 9);
  fillRect(18, 14, 21, 14, 9);
  fillRect(18, 15, 21, 15, 10);

  // Low fallen rubble step before the vault chamber (cols 41..43)
  fillRect(41, 15, 43, 15, 9);

  // Ceremonial dais for Arkhon Hyperion & Atlantean Monolith (cols 54..65)
  fillRect(54, 15, 65, 15, 9);
  fillRect(57, 14, 65, 14, 9);
  fillRect(57, 15, 65, 15, 10);

  const cx = (col) => col * TILE_SIZE + TILE_SIZE / 2;
  const floorY = (rowTop) => rowTop * TILE_SIZE;

  return {
    id: 'prologue',
    name: 'PRÓLOGO: ALEJANDRÍA EN LLAMAS (48 a.C.)',
    subtitle: 'El Serapeo Oculto — Guardia de Bronce',
    biome: 'alexandria',
    isPrologue: true,
    appearance: 'soldier',
    nextLevelId: '1-1',
    cols,
    rows,
    width: cols * TILE_SIZE,
    height: rows * TILE_SIZE,
    grid,
    playerSpawn: { x: cx(4), y: floorY(16) - 24 },

    // Opening Appearance of Arkhon Hyperion right at the START of the Playable Prologue!
    openingHyperionEvent: {
      x: cx(11),
      y: floorY(16),
      triggerX: cx(4) - 8,
      dialogues: [
        {
          speaker: 'ARKHON HYPERION — EL TRAIDOR',
          portraitKey: 'hud_portrait_hyperion',
          pose: 'hover',
          text: 'Demasiado tarde, Capitán Drakon... Las llamas ya devoran el Serapeo y tu Guardia de Bronce ha caído. [ESPACIO / ENTER]',
        },
        {
          speaker: 'ARKHON HYPERION — EL TRAIDOR',
          portraitKey: 'hud_portrait_hyperion',
          pose: 'cast',
          shake: true,
          text: 'Si aún osas desafiar el despertar del Logos, encuéntrame ante el Monolito en el corazón de la Biblioteca... [ESPACIO / ENTER]',
        },
      ],
      drakonReply: {
        speaker: 'CAPITÁN DRAKON — GUARDIA DE BRONCE',
        portraitKey: 'hud_portrait_drakon_fierce',
        text: '¡Maldito traidor! ¡No escaparás, Hyperion! ¡Atravesaré el fuego hasta detenerte!',
      },
    },

    // Fallen Spartan brothers of the Bronze Guard (visual storytelling)
    fallenSoldiers: [
      { x: cx(23), y: floorY(16) - 10, flipX: false },
      { x: cx(27), y: floorY(16) - 10, flipX: true },
      { x: cx(31), y: floorY(16) - 10, flipX: false },
      { x: cx(45), y: floorY(16) - 10, flipX: true },
    ],

    // Early environmental narrative beat upon discovering the first fallen Bronze Guard brother
    fallenDiscoveryEvent: {
      triggerX: cx(22),
      speaker: 'CAPITÁN DRAKON — GUARDIA DE BRONCE',
      portraitKey: 'hud_portrait_drakon',
      text: '¡Por los dioses...! ¿Mis propios escoltas abatidos en el corredor? Esas heridas arden con residuos de Oricalco...',
    },

    // Surviving Spartan Soldier NPC warning Drakon about Arkhon Hyperion & the fire
    survivorNpc: {
      x: cx(35),
      y: floorY(16) - 18,
      triggerRadius: 68,
      dialogues: [
        {
          speaker: 'SOLDADO SUPERVIVIENTE — GUARDIA DE BRONCE',
          portraitKey: 'hud_portrait_drakon',
          text: '¡Capitán Drakon... cof... Arkhon Hyperion nos traicionó! Halló el Monolito del Logos en la bóveda secreta bajo la Biblioteca.',
        },
        {
          speaker: 'SOLDADO SUPERVIVIENTE — GUARDIA DE BRONCE',
          portraitKey: 'hud_portrait_drakon',
          text: 'Masacró a la guardia e incendió el Serapeo para borrar todo rastro... ¡Está despertando el Códice más adelante! ¡Detenlo!',
        },
        {
          speaker: 'CAPITÁN DRAKON',
          portraitKey: 'hud_portrait_drakon',
          text: 'Resiste, hermano. Te juro que Hyperion responderá por cada vida caída mientras yo sostenga esta lanza.',
        },
      ],
    },

    // Climax encounter with Arkhon Hyperion & the Atlantean Monolith -> transitions to Acts III–VI frescoes!
    monolithEvent: {
      x: cx(60),
      y: floorY(14) - 48,
      triggerX: cx(51),
      dialogues: [
        {
          speaker: 'CAPITÁN DRAKON',
          portraitKey: 'hud_portrait_drakon',
          text: '¡Hyperion! ¡Masacraste a la Guardia de Bronce que juró protegerte y redujiste Alejandría a cenizas! ¡Apártate del Monolito! [ESPACIO / ENTER]',
        },
        {
          speaker: 'ARKHON HYPERION — EL TRAIDOR',
          portraitKey: 'hud_portrait_hyperion',
          text: 'Llegas tarde, Drakon. El conocimiento jamás curó la barbarie humana; solo a través de una agonía absoluta el mundo conocerá la paz. [ESPACIO / ENTER]',
        },
        {
          speaker: 'ARKHON HYPERION — EL TRAIDOR',
          portraitKey: 'hud_portrait_hyperion',
          shake: true,
          text: 'Despertaré el Logos sobre cada rincón de la tierra... Todo el mundo conocerá el dolor, incluyendo tu amada familia. [ESPACIO / ENTER]',
        },
        {
          speaker: 'CAPITÁN DRAKON',
          portraitKey: 'hud_portrait_drakon_fierce',
          text: '¡Maldito seas, Hyperion! ¡Ni te atrevas a pronunciar a mi familia! ¡Te atravesaré aquí mismo! [ESPACIO / ENTER]',
        },
      ],
    },

    tutorialSigns: [
      {
        x: cx(8),
        y: floorY(16) - 68,
        text: 'ALEJANDRÍA, 48 a.C.\nAvanza [D / →] hacia el Serapeo • [K/X] Defensa\n[J/Z] Lanza  •  [TAB] Saltar Prólogo',
      },
      {
        x: cx(35),
        y: floorY(16) - 72,
        text: 'HERMANO CAÍDO\nAcércate o pulsa [E] para hablar',
      },
    ],

    // Decorative burning braziers along the colonnade
    decorations: [
      { key: 'tile_brazier', x: cx(7), y: floorY(16) - 16 },
      { key: 'tile_brazier', x: cx(13), y: floorY(16) - 16 },
      { key: 'tile_brazier', x: cx(20), y: floorY(14) - 16 },
      { key: 'tile_brazier', x: cx(29), y: floorY(16) - 16 },
      { key: 'tile_brazier', x: cx(39), y: floorY(16) - 16 },
      { key: 'tile_brazier', x: cx(49), y: floorY(16) - 16 },
      { key: 'tile_brazier', x: cx(56), y: floorY(15) - 16 },
      { key: 'tile_brazier', x: cx(63), y: floorY(14) - 16 },
    ],

    // Breakable urns along the way to test the Chained Spear immediately
    urns: [
      { x: cx(11), y: floorY(16) - 14 },
      { x: cx(25), y: floorY(16) - 14 },
      { x: cx(47), y: floorY(16) - 14 },
    ],

    lecterns: [],
    checkpoints: [],
    gates: [],
    enemies: [],
    dracmas: [],
    planchas: [],
    ambrosias: [],
    relicPickups: [],
    portal: null,
  };
}

export default buildProloguePlayableData;
