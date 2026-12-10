/**
 * Cinematic Prologue & Transition Slides Configuration
 * Acts III–VI use the exact 2720x1530 (16:9) Greek frescoes in `ImagenesPrologo/3.jpeg` .. `6.jpeg`
 * and play right after Drakon confronts Arkhon Hyperion in the Playable Alexandria Prologue.
 */

import { versionedAssetUrl } from './constants.js';

export const MENU_COVER_GIF = versionedAssetUrl(encodeURI('./ImagenesPrologo/PortadaJuego.gif'));

/** Index in PROLOGUE_SLIDES where the post-Hyperion transition begins (Acto III = index 2) */
export const HYPERION_TRANSITION_START_INDEX = 2;

export const PROLOGUE_SLIDES = [
  {
    id: 1,
    roman: 'ACTO I',
    key: 'prologue_1',
    title: 'EL SERAPEO OCULTO',
    epigraph:
      '«Alejandría, 48 a.C. • Bajo la Gran Biblioteca, la Guardia de Bronce custodia los misterios del Códice de Oricalco.»',
    src: versionedAssetUrl(encodeURI('./ImagenesPrologo/1. Serapero Oculto.jpg')),
    kenBurns: { fromScale: 1.01, toScale: 1.06, fromX: -0.8, toX: 0.8, fromY: 0, toY: -0.5 },
    particles: 'dust_gold',
    shake: false,
    flashOnEnter: false,
    impactSfx: false,
    beats: [
      {
        speaker: 'CAPITÁN DRAKON — GUARDIA DE BRONCE',
        portrait: 'hud_portrait_drakon',
        text: 'Bajo los salones de la Gran Biblioteca de Alejandría, juré proteger al sabio Arkhon Hyperion mientras descifraba las tablas atlantes del Oricalco.',
      },
    ],
  },
  {
    id: 2,
    roman: 'ACTO II',
    key: 'prologue_2',
    title: 'TRAICIÓN Y MASACRE',
    epigraph:
      '«La paz se quiebra desde adentro • El fuego devora el Serapeo mientras la Guardia de Bronce cae traicionada.»',
    src: versionedAssetUrl(encodeURI('./ImagenesPrologo/2. Traicion y Masacre.jpg')),
    kenBurns: { fromScale: 1.06, toScale: 1.01, fromX: 1.0, toX: -0.8, fromY: -0.5, toY: 0.4 },
    particles: 'embers',
    shake: false,
    flashOnEnter: false,
    impactSfx: false,
    beats: [
      {
        speaker: 'ARKHON HYPERION — LA TRAICIÓN',
        portrait: 'hud_portrait_hyperion',
        text: 'Embriagado por el poder del Logos, Hyperion sacrificó a sus propios escoltas con clavijas de Oricalco y prendió fuego a la memoria del mundo antiguo.',
      },
    ],
  },
  {
    id: 3,
    roman: 'ACTO III',
    key: 'prologue_3',
    title: 'CONFRONTACIÓN EN LAS LLAMAS',
    epigraph:
      '«Alejandría, 48 a.C. • Tras el aviso del soldado superviviente, el capitán Drakon encara al Arkhon Hyperion frente al Monolito del Logos en la biblioteca en llamas.»',
    src: versionedAssetUrl(encodeURI('./ImagenesPrologo/3.jpeg')),
    kenBurns: { fromScale: 1.01, toScale: 1.055, fromX: -0.9, toX: 0.9, fromY: 0.4, toY: -0.4 },
    particles: 'embers',
    shake: { duration: 300, intensity: 0.005 },
    flashOnEnter: { r: 255, g: 160, b: 64, duration: 380 },
    impactSfx: false,
    beats: [
      {
        speaker: 'CAPITÁN DRAKON — SOLDADO ESPARTANO',
        portrait: 'hud_portrait_drakon',
        text: '«¡Profanaste el honor de la Guardia de Bronce y bañaste Alejandría en sangre, Hyperion! ¡Mientras empuñe esta lanza, jamás despertarás ese monolito!»',
      },
      {
        speaker: 'ARKHON HYPERION — EL TRAIDOR',
        portrait: 'hud_portrait_hyperion',
        text: '«Tu lanza no puede detener el amanecer del Logos, capitán... Todo el mundo conocerá el dolor, incluyendo tu amada familia.»',
      },
    ],
  },
  {
    id: 4,
    roman: 'ACTO IV',
    key: 'prologue_4',
    title: 'LA ACTIVACIÓN DEL MONOLITO',
    epigraph:
      '«El despertar del Códice • Hyperion desata la resonancia del Logos, liberando torrentes de energía de Oricalco y relámpagos que fracturan el santuario.»',
    src: versionedAssetUrl(encodeURI('./ImagenesPrologo/4.jpeg')),
    kenBurns: { fromScale: 1.015, toScale: 1.065, fromX: 0.6, toX: -0.6, fromY: 0.5, toY: -0.6 },
    particles: 'orichalcum_sparks',
    shake: { duration: 520, intensity: 0.009 },
    flashOnEnter: { r: 255, g: 224, b: 120, duration: 520 },
    impactSfx: true,
    beats: [
      {
        speaker: 'ARKHON HYPERION — RESONANCIA DEL LOGOS',
        portrait: 'hud_portrait_hyperion',
        text: '«¡Despierta, Códice de Oricalco! ¡Que tu relámpago quiebre las columnas de este mundo y barra a todo aquel que se interponga!»',
      },
      {
        speaker: 'CAPITÁN DRAKON',
        portrait: 'hud_portrait_drakon_fierce',
        text: '«¡Agh...! ¡La onda expansiva está despedazando el santuario! ¡Resiste... por mis hermanos caídos... por mi familia, no cederé!»',
      },
    ],
  },
  {
    id: 5,
    roman: 'ACTO V',
    key: 'prologue_5',
    title: 'LA EXPLOSIÓN Y EL DESTIERRO',
    epigraph:
      '«El torbellino del tiempo • El casco y la capa de Drakon se deshacen en el vórtice mientras el Oricalco graba cicatrices ardientes en su piel y lo arroja al abismo dimensional.»',
    src: versionedAssetUrl(encodeURI('./ImagenesPrologo/5.jpeg')),
    kenBurns: { fromScale: 1.065, toScale: 1.015, fromX: -0.8, toX: 0.8, fromY: -0.4, toY: 0.5 },
    particles: 'orichalcum_sparks',
    shake: { duration: 680, intensity: 0.013 },
    flashOnEnter: { r: 255, g: 215, b: 96, duration: 720 },
    impactSfx: true,
    beats: [
      {
        speaker: 'EL VÓRTICE TEMPORAL — MARCA DE ORICALCO',
        portrait: 'hud_portrait_drakon_base_fierce',
        text: 'El estallido cósmico hace volar en pedazos su casco corintio y disuelve su capa escarlata, tatuando a fuego runas doradas de Oricalco en sus brazos y torso.',
      },
      {
        speaker: 'DRAKON — ARRASTRADO AL ABISMO',
        portrait: 'hud_portrait_drakon_base_fierce',
        text: '«¡Hyperion...! ¡Aunque me destierres más allá del tiempo, cruzaré cualquier abismo para volver a casa y salvar a mi familia!»',
      },
    ],
  },
  {
    id: 6,
    roman: 'ACTO VI',
    key: 'prologue_6',
    title: 'EL DESPERTAR EN LA CUEVA DE LOS TAYOS',
    epigraph:
      '«El Desterrado de Bronce • Siglos después, en las entrañas de la Amazonía ecuatoriana, Drakon despierta sin casco ni capa, marcado por las cicatrices doradas.»',
    src: versionedAssetUrl(encodeURI('./ImagenesPrologo/6.jpeg')),
    kenBurns: { fromScale: 1.055, toScale: 1.01, fromX: 0, toX: 0, fromY: -0.6, toY: 0.3 },
    particles: 'biolum_spores',
    shake: false,
    flashOnEnter: { r: 235, g: 186, b: 78, duration: 820 },
    impactSfx: false,
    beats: [
      {
        speaker: 'CUEVA DE LOS TAYOS — AMAZONÍA ECUATORIANA',
        portrait: 'hud_portrait_drakon_base',
        text: 'Bajo el haz solar de una chimenea subterránea a medio mundo y siglos de distancia, el silencio de la selva profunda recibe al guerrero caído.',
      },
      {
        speaker: 'DRAKON — EL DESTERRADO DE BRONCE',
        portrait: 'hud_portrait_drakon_base',
        text: '«Mi casco... mi capa... han desaparecido, y estas cicatrices de oro arden con la misma energía del monolito. Si aquí yace otro vestigio atlante... encontraré la forma de regresar.»',
      },
    ],
  },
];
