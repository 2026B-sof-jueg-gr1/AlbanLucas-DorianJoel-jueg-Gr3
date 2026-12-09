/**
 * Catálogo de Atriles Informativos (Escenarios Reales y Mitología)
 * Aeterna: El Códice de Oricalco
 */
export const LECTERNS_CATALOG = {
  atril_01: {
    id: 'atril_01',
    category: 'ESCENARIO REAL — ECUADOR',
    title: 'La Cueva de los Tayos',
    subtitle: 'Morona Santiago • Cordillera del Cóndor',
    body:
      'Sistema cavernoso real ubicado en la provincia de Morona Santiago, en las estribaciones amazónicas de la Cordillera del Cóndor (Ecuador). Su nombre proviene de los tayos (Steatornis caripensis), aves nocturnas que habitan y anidan en sus galerías subterráneas de más de 60 metros de profundidad.',
  },
  atril_02: {
    id: 'atril_02',
    category: 'ESCENARIO REAL — ECUADOR',
    title: 'El Río Coangos y los Guácharos',
    subtitle: 'Territorio Ancestral Shuar',
    body:
      'El acceso tradicional a la cueva sigue el curso del río Coangos, en pleno territorio ancestral del pueblo Shuar. En la oscuridad absoluta de las bóvedas, los tayos o guácharos se orientan mediante ecolocalización, emitiendo chasquidos audibles que resuenan entre los muros de piedra caliza.',
  },
  atril_03: {
    id: 'atril_03',
    category: 'HISTORIA Y CULTURA — ECUADOR',
    title: 'La Leyenda de la Biblioteca Metálica',
    subtitle: 'Expedición Ecuatoriano-Británica de 1976',
    body:
      'Entre las décadas de 1960 y 1976, la Cueva de los Tayos captó atención mundial por relatos sobre presuntas planchas metálicas grabadas. En 1976 una expedición científica ecuatoriano-británica —con participación de Neil Armstrong— documentó su extraordinaria riqueza geológica, biológica y arqueológica.',
  },
  atril_04: {
    id: 'atril_04',
    category: 'MITOLOGÍA E HISTORIA CLÁSICA',
    title: 'El Oricalco en la Antigüedad',
    subtitle: 'Diálogo Critias de Platón (Siglo IV a.C.)',
    body:
      'Descrito por Platón en su diálogo Critias, el orichalcum ("cobre de montaña") era un metal legendario de resplandor rojizo-dorado casi tan valioso como el oro. Se asociaba a los muros y templos de la mítica Atlántida y a antiguas aleaciones de bronce y latón del Mediterráneo.',
  },
  atril_05: {
    id: 'atril_05',
    category: 'HISTORIA REAL — EGIPTO ANTIGUO',
    title: 'Alejandría y el Serapeo',
    subtitle: 'Incendio del Puerto • 48 a.C.',
    body:
      'Fundada en el siglo III a.C., la Gran Biblioteca de Alejandría y su templo anexo, el Serapeo, reunieron cientos de miles de rollos de todo el mundo antiguo. Durante la guerra civil romana en el 48 a.C., un incendio en el puerto marcó el inicio de la pérdida progresiva de aquel archivo universal.',
  },
  atril_06: {
    id: 'atril_06',
    category: 'COSMOVISIÓN REAL — AMAZONÍA',
    title: 'El Jaguar en la Cosmovisión Shuar',
    subtitle: 'Guardián Espiritual de la Selva',
    body:
      'Para el pueblo Shuar y las culturas amazónicas, el jaguar es un ser tutelar de inmenso poder espiritual, símbolo de valentía, sabiduría ancestral y equilibrio con la selva. Custodia los umbrales sagrados subterráneos y pone a prueba la fortaleza interior de quien se adentra en la cueva.',
  },
  atril_07: {
    id: 'atril_07',
    category: 'MITOLOGÍA GRIEGA',
    title: 'El Vellocino de Oro',
    subtitle: 'Símbolo de Protección Solar',
    body:
      'En la mitología griega, el Vellocino de Oro pertenecía al carnero alado Crisómalo y fue el objetivo de Jasón y los Argonautas en la Cólquide. Encarna la protección divina y el poder solar; al recibirlo del Jaguar Guardián, Drakon lo integra de forma permanente a su armadura para el Parry Solar.',
  },
};

export function getLecternById(id) {
  return LECTERNS_CATALOG[id] || null;
}

export default LECTERNS_CATALOG;
