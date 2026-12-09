# Game Design Document (GDD)
## Aeterna: El Códice de Oricalco

> **Guía narrativa complementaria:** Para el desarrollo detallado del guion, el Prólogo Jugable en Alejandría, las tres etapas visuales de Drakon, la cosmovisión del Jefe Jaguar, el encuentro con Dédalo en Giza y el catálogo completo de Atriles Informativos, consultar [MODO_HISTORIA.md](./MODO_HISTORIA.md).

---

## 1. Portada y Ficha Técnica (High Concept)

| Campo | Especificación |
| :--- | :--- |
| **Título del Proyecto** | **Aeterna: El Códice de Oricalco** *(Logo principal en Menú: **AETERNA**)* |
| **Autor y Roles (Entrega Individual)** | **Dorian Joel Albán Lucas** — Game Designer, Programador Principal (Phaser 3), Technical Artist 16-Bits y Diseñador de Niveles. |
| **Institución / Contexto** | Proyecto Universitario — Ingeniería de Software (Escuela Politécnica Nacional). |
| **Género** | Plataformas 2D de Acción, Aventura y Exploración Cultural (*Action-Platformer* clásico). |
| **Plataforma Objetivo** | Web (HTML5 / Navegadores de escritorio con teclado y mouse) compilado con **Vite 6** para despliegue en **GitHub Pages** e **Itch.io**. |
| **Público Objetivo** | Jugadores de **12 a 35 años** aficionados a los plataformeros clásicos de precisión (*Mega Man X2*, *Castlevania: SotN*, *Celeste*), entusiastas del Pixel Art 16-bits y amantes de la mitología antigua y el patrimonio cultural ecuatoriano. |
| **Estilo Visual** | **Pixel Art de 16 bits de alto detalle** inspirado en las proporciones, el contraste y los fondos multicapa de *Mega Man X2*, con sombreado metálico e iluminación atmosférica **"Bronze-Punk"** aplicada a Alejandría, la Cueva de los Tayos y el Subsuelo de Giza. |
| **Motor y Stack Técnico** | **Phaser 3.90** (`Arcade Physics`) + **Vite 6** (JavaScript ES6+ Modules) + **Web Audio API** (síntesis DSP y audio híbrido) + **HTML5 Canvas** procedural (`PixelArtFactory.js`). |
| **Clasificación Indicativa** | **ESRB E10+ / PEGI 12** (Violencia fantástica pixelada contra criaturas mitológicas y autómatas; temática épica, cultural y filosófica). |

### Elevator Pitch
> **Aeterna: El Códice de Oricalco** es un plataformero de acción en **16 bits** que inicia con un **prólogo jugable dinámico en Alejandría (48 a.C.)**, donde **Drakon** —como Soldado Espartano con casco corintio y capa escarlata— descubre la traición de **Arkhon Hyperion** antes de ser desterrado en el tiempo. Al despertar en la **Cueva de los Tayos (Ecuador)** ya sin casco ni capa y marcado con cicatrices doradas de Oricalco, combina **Wall Run & Wall Jump de un solo uso**, **Lanza Encadenada `[1]`**, **Golpe Descendente en el Aire (`Abajo + Ataque`)** y **Atriles Informativos** hasta enfrentar al **Jaguar Guardián**, quien le otorga el **Vellocino de Oro**, una nueva apariencia y el **Parry Solar** permanente. En el **Mundo 2 (Subsuelo de Giza)**, **Dédalo** le entrega las **Alas de Ícaro** y el **Khopesh de Oricalco `[2]`**, permitiendo alternar entre ambas armas para dominar combate y plataformas.

---

## 2. Pilares de Diseño y Experiencia (Enfoque MDA)

El diseño de **Aeterna** se rige por el marco **MDA** (*Mechanics, Dynamics, Aesthetics*), garantizando que cada regla física, cambio de arma y detalle narrativo refuerce la evolución del protagonista y el descubrimiento cultural.

### Los 4 Pilares de Diseño (Reglas Innegociables)
1. **Agilidad Táctica y Precisión en 16 Bits:** Movimiento inmediato, responsivo y justo. La combinación de salto variable, *coyote time*, *jump buffer*, **Salto de Pared de Un Solo Uso (*Wall Run & Wall Jump*)** y **Golpe Descendente en el Aire (`Abajo + Ataque`)** exige ritmo y dominio vertical en combate y plataformas.
2. **Reliquias Permanentes + Arsenal Dual Táctico (Sin *Item Box*):** Se elimina cualquier caja de reserva o intercambio de reliquias: el **Vellocino de Oro** (Mundo 1) y las **Alas de Ícaro** (Mundo 2) permanecen **siempre activos** desde sus propios controles. Paralelamente, las teclas **`[1]`** y **`[2]`** permiten alternar instantáneamente entre la **Lanza Encadenada** (alcance lineal preciso) y el **Khopesh de Oricalco** (tajo curvo amplio).
3. **Progresión Visual y Combate de Riesgo-Recompensa:** La apariencia de Drakon refleja su viaje (*Soldado Espartano Inicial* en el prólogo jugable → *Desterrado de Bronce* sin casco ni capa con cicatrices en Ecuador → *Portador del Vellocino de Oro* tras vencer al Jaguar Guardián). El **Parry Solar** (`1,128 ms`) y los ataques aéreos descendentes premian el *timing* exacto.
4. **Exploración Cultural e Histórica (Atriles Informativos):** El juego integra **Atriles Informativos interactivos (`[E]`)** en puntos clave que despliegan fichas claras sobre la **historia real, geografía y mitología** detrás de cada escenario (Cueva de los Tayos, Río Coangos, cosmovisión Shuar del Jaguar, Alejandría, Oricalco, Giza y mitos griegos).

### Análisis MDA (Mecánicas → Dinámicas → Estéticas)

| Capa MDA | Aplicación en *Aeterna: El Códice de Oricalco* |
| :--- | :--- |
| **Mecánicas (*Mechanics*)** | Barra de vida **continua en una sola línea** (`5 HP`), salto variable (*Coyote Time* + *Jump Buffer*), **Wall Run & Wall Jump de 1 uso/pared**, **Prólogo Jugable Dinámico**, **alternancia de armas `[1]` Lanza / `[2]` Khopesh de Oricalco**, **Golpe Descendente en el Aire (`Abajo + Ataque`)** diferenciado por arma, **Atriles Informativos (`[E]`)**, **Jefe Jaguar** (entrega **Vellocino de Oro** y nueva apariencia + **Parry Solar** `1,128 ms`), **Dédalo en Mundo 2** (entrega **Alas de Ícaro** permanentes + **Khopesh**), Estelas del Logos y portales megalíticos. |
| **Dinámicas (*Dynamics*)** | Encadenar rebotes alternados entre paredes opuestas y **golpes descendentes aéreos** (*pogo* con lanza o barrido curvo con khopesh) para dominar pozos y enemigos inferiores; elegir entre la precisión lineal de la **Lanza `[1]`** o el arco amplio del **Khopesh `[2]`** según el encuentro; consultar **Atriles** para conectar cada nivel con su patrimonio real; combinar planeo de las **Alas de Ícaro** y **Parry Solar** en el Mundo 2. |
| **Estéticas / Emociones (*Aesthetics*)** | **1) Desafío y Dominio (*Challenge*):** Satisfacción al dominar *Wall Jump*, *pogo* aéreo, cambio rápido de armas y *Parry* sincronizado.<br>**2) Descubrimiento y Aprendizaje (*Discovery*):** Narrativa jugable desde el prólogo y conocimiento real mediante Atriles culturales.<br>**3) Fantasía Heroica y Evolución (*Fantasy*):** Sentir el peso narrativo en la transformación física y el arsenal creciente de Drakon. |

---

## 3. Core Loop (Bucle Principal) y Mecánicas Exactas

### Diagrama del Core Loop
```mermaid
flowchart LR
    A[1. EXPLORAR Y APRENDER<br/>Prólogo jugable, cavernas y<br/>Atriles Informativos con E] --> B[2. COMBATIR Y MANIOBRAR<br/>Wall Jump 1 uso, Armas 1/2<br/>y Golpe Descendente Aéreo]
    B --> C[3. RECOLECTAR<br/>Dracmas, Planchas de<br/>Oricalco y Ambrosía]
    C --> D[4. SUPERAR HITOS<br/>Jefe Jaguar -> Vellocino M1<br/>Dédalo -> Alas + Khopesh M2]
    D --> E[5. EVOLUCIONAR Y AVANZAR<br/>Nueva apariencia, equipo<br/>permanente y Portales]
    E --> A
```

### Tabla de Mecánicas y Parámetros (`src/config/constants.js` & `src/entities/Player.js`)

| Mecánica | Input (Teclado) | Regla Física / Especificación de Diseño | Estado Actual |
| :--- | :--- | :--- | :--- |
| **Movimiento Horizontal** | `A` / `D` o `←` / `→` | Velocidad máx. `212 px/s`; aceleración terrestre `1650 px/s²` (`drag = 1950 px/s²`); aérea `1250 px/s²`. Ciclo de carrera de **8 frames** (`14 fps`). | **Implementado** |
| **Salto Variable** | `W` / `Espacio` / `↑` | Impulso `-398 px/s`, gravedad `980 px/s²` (altura máx. `80.8 px ≈ 2.53 tiles`; salto plano `172.2 px ≈ 5.38 tiles`). Corte `0.46x`, **Coyote Time** (`100 ms`) y **Jump Buffer** (`100 ms`). | **Implementado** |
| **Wall Run & Wall Jump (1 Uso)** | Hacia muro + `W` / `Espacio` / `↑` | `WALL_RUN` (`250 ms` a `-155 px/s`) → `WALL_SLIDE` (`82 px/s`). Salto diagonal (`±258 px/s` X, `-392 px/s` Y, bloqueo `140 ms`). **Solo 1 uso por pared** hasta tocar suelo o muro opuesto. | **Implementado** |
| **Arma Principal: Lanza Encadenada** | `1` *(equipar)* + `J` / `Z` *(atacar)* | Estocada frontal rápida y precisa (`46 × 26 px`, duración `185 ms`, *cooldown* `250 ms`). Daño base `1` (`2` potenciado tras *Parry*). Gran alcance lineal enfocado y ruptura de urnas. | **Ataque implementado** *(tecla `[1]` por implementar)* |
| **Arma Secundaria: Khopesh de Oricalco** | `2` *(equipar)* + `J` / `Z` *(atacar)* | Entregada por **Dédalo** al inicio del **Mundo 2 (Giza)**. Ejecuta un **tajo curvo / barrido semicircular amplio** (`~38 × 40 px`, duración `~220 ms`, *cooldown* `~290 ms`), menor alcance lineal que la lanza pero cobertura vertical y diagonal superior para interceptar enemigos aéreos y grupos cercanos. | **Especificación por implementar** |
| **Golpe Descendente en el Aire** | En el aire: `S` / `↓` + `J` / `Z` | Ataque aéreo hacia abajo diferenciado por arma:<br>• **Con Lanza Encadenada `[1]`:** Estocada picada vertical concentrada; al impactar enemigos u objetos golpeables otorga un ligero **rebote vertical (*pogo*)** para encadenar maniobras aéreas y de plataformas.<br>• **Con Khopesh de Oricalco `[2]`:** Tajo creciente curvo descendente de mayor ancho horizontal bajo los pies de Drakon, ideal para despejar amenazas al caer o combinar con el planeo en Giza. | **Especificación por implementar** |
| **Parry Solar del Vellocino de Oro** | `K` o `X` *(permanente tras vencer al Jaguar)* | Desbloqueado permanentemente al derrotar al **Jaguar Guardián** (activando la **nueva apariencia con el Vellocino**). Guardia de `260 ms` (`4` frames); al bloquear activa *hitstop* (`141 ms`), animación de **8 frames (`1,128 ms`)** sincronizada `0 ms` con `parry_vellocino_aeterna.wav`, refleja proyectiles al `2.0x` (`10` daño) y aturde cuerpo a cuerpo (`1.5 s`). | **Parry y audio 1,128 ms implementados** *(entrega por Jefe Jaguar y nueva apariencia por implementar)* |
| **Alas de Ícaro (Planeo Permanente)** | Mantener `W` / `Espacio` / `↑` al caer | **Reubicadas al inicio del Mundo 2 (otorgadas por Dédalo junto al Khopesh)**; equipamiento permanente sin *Item Box*. Limita caída a `72 px/s` desplegando las alas (`wings_icaro`, `4` frames) solo al planear. | **Planeo implementado** *(reubicación desde 1-1 a Dédalo en Mundo 2 por implementar)* |
| **Interactuar con Atril Informativo** | `E` *(cerca de un Atril)* | Despliega un panel cultural/histórico ilustrado (pausando la acción) con datos reales sobre la Cueva de los Tayos, Río Coangos, cosmovisión Shuar, Alejandría, Oricalco, Giza y mitología griega. | **Especificación por implementar** |
| **Ánfora de Ambrosía y Estela del Logos** | Contacto físico | Ánforas restauran `+1` o `+2 HP` (hasta `5 HP`). Estelas guardan *checkpoint*, curan `+1 HP` y muestran transmisiones de **Arkhon Hyperion**. | **Implementado** |

### Diferenciación Táctica del Arsenal Dual (`[1]` vs. `[2]`)

| Atributo | `[1]` Lanza Encadenada | `[2]` Khopesh de Oricalco *(Mundo 2 — Dédalo)* |
| :--- | :--- | :--- |
| **Disponibilidad** | Desde el Prólogo Jugable y todo el Mundo 1. | Entregada por **Dédalo** al inicio del **Mundo 2 (Subsuelo de Giza)**. |
| **Ataque Terrestre / Frontal** | Estocada recta rápida de largo alcance horizontal (`46 × 26 px`, `185 ms`, *cooldown* `250 ms`). | Tajo curvo en arco amplio superior-frontal (`~38 × 40 px`, `~220 ms`, *cooldown* `~290 ms`). |
| **Golpe Descendente Aéreo (`Abajo + Ataque`)** | Picada vertical enfocada con **rebote táctico (*pogo*)** sobre enemigos/objetos. | Media luna creciente descendente de **barrido ancho** para control aéreo/multitud. |
| **Rol Táctico** | Precisión a distancia, pasillos estrechos, remate potenciado tras *Parry* y *pogo* técnico. | Control de espacio cercano, intercepción de enemigos aéreos y sinergia con planeo en Giza. |

### Sistema de Salud (`5 HP` en Barra Continua) y Condiciones de Victoria / Derrota
- **Barra de Vida Continua de Una Sola Línea (`maxHP = 5`):** Renderizada en `HUDScene` como **una única línea horizontal ininterrumpida** de carmesí espartano con marco de bronce/oro y estela dorada de drenaje suave al recibir daño (sin divisiones ni segmentos internos).
- **Derrota y Reaparición Limpia:** Al llegar a `0 HP` o caer al abismo, Drakon reaparece en la última **Estela del Logos** con el `100 %` de salud restaurada.
- **Progresión de Campaña:** Prólogo Jugable (Alejandría) → Mundo 1 (*1-1 La Garganta de Coangos* → *1-2 El Archivo Metálico* → *Cámara del Jaguar*: entrega del **Vellocino de Oro** + nueva apariencia) → Mundo 2 (*Subsuelo de Giza*: encuentro con **Dédalo**, entrega de **Alas de Ícaro** y **Khopesh de Oricalco `[2]`**) → Mundo 3 (*Volcán de Thera / Atlantis*).

---

## 4. Narrativa, Mundo y Personajes

### Evolución Visual de Drakon y Entidades *(ver [MODO_HISTORIA.md](./MODO_HISTORIA.md))*

| Entidad | Diseño 16-Bits & Rol | Patrones de Comportamiento y Estado |
| :--- | :--- | :--- |
| **Drakon — Etapa 1: Soldado Espartano Inicial** *(Diseño por implementar)* | Apariencia exclusiva del **Prólogo Jugable (Alejandría, 48 a.C.)**: **casco corintio con penacho rojo**, **capa escarlata**, armadura intacta y **sin cicatrices doradas**. | Avance jugable hacia la biblioteca, hallazgo de hermanos caídos y diálogo con el soldado superviviente antes de la detonación del monolito. |
| **Drakon — Etapa 2: Estado Base (*El Desterrado de Bronce*)** | Apariencia base al despertar en la **Cueva de los Tayos**: **sin casco ni capa, con cabello oscuro visible** y **cicatrices luminosas de Oricalco** en brazos y hombros. *(En el prototipo actual de código, el sprite de 40 frames aún porta casco corintio; la versión sin casco ni capa queda especificada como actualización de arte).* | Combate con **Lanza Encadenada `[1]`**, **Golpe Descendente Aéreo**, salto variable, **Wall Run & Wall Jump de 1 uso** e interacción con **Atriles (`[E]`)**. |
| **Drakon — Etapa 3: Portador del Vellocino de Oro** *(Diseño por implementar)* | **Nueva apariencia permanente tras derrotar al Jaguar**: integra el **Vellocino de Oro** visiblemente en su armadura (hombro/brazo izquierdo). En el **Mundo 2** suma las **Alas de Ícaro** (desplegables al planear) y el **Khopesh de Oricalco `[2]`**. | Desbloquea permanentemente el **Parry Solar (`1,128 ms`)** y, desde el Mundo 2, alterna en tiempo real entre **Lanza `[1]`** y **Khopesh `[2]`**. |
| **Soldado Superviviente** *(Diseño por implementar)* | Hermano de armas herido de la Guardia de Bronce en Alejandría. | NPC del Prólogo Jugable que advierte a Drakon sobre Hyperion, la bóveda secreta y el incendio de la biblioteca. |
| **Dédalo** *(Diseño por implementar)* | Artífice griego exiliado en el inicio del **Mundo 2 (Subsuelo de Giza)**. | NPC aliado que entrega a Drakon las **Alas de Ícaro** y el **Khopesh de Oricalco `[2]`**. |
| **Arkhon Hyperion** | Antagonista principal (`hyperion.png`). | Transmisiones contextuales en Estelas del Logos y confrontación en el prólogo y cierre de campaña. |
| **El Jaguar Guardián de los Tayos *(Jefe Mundo 1 — Por implementar)*** | Custodio sagrado de la Cueva de los Tayos (cosmovisión amazónica/Shuar) con vetas doradas de Oricalco. | **HP:** `12` (2 fases: saltos entre pilares, zarpazos, rugido sísmico y embestidas áureas). Al ser derrotado **entrega el Vellocino de Oro** y activa la nueva apariencia de Drakon. |
| **Enemigos del Mundo 1 (`bat`, `spider`, `sentinel`, `guardian`)** | Murciélago (`1 HP`, `100 pts`), Araña (`2 HP`, `120 pts`), Centinela (`3 HP`, `300 pts`) y Guardián de Piedra (`4 HP`, `350 pts`). | **Implementados** en `src/entities/Enemy.js`. |

---

## 5. Flujo de Escenas, Diseño de Niveles y Progresión

| Escena / Nivel | Ubicación y Dimensiones | Diseño, Mecánicas y Retos Principales | Estado Actual |
| :--- | :--- | :--- | :--- |
| **Boot (`BootScene`)** | Carga y síntesis inicial | Precarga ilustraciones, retratos `assets/portraits/`, `parry_vellocino_aeterna.wav` y `PixelArtFactory`. | **Implementado** |
| **Menú Principal (`MenuScene`)** | Portada dinámica (`640×360 px`) | Volcán, 4 barcos griegos ardiendo sobre oleaje animado, lluvia diagonal, rayos procedurales y modal **Cómo Jugar**. | **Implementado** |
| **Prólogo Jugable Dinámico** | *Alejandría en Llamas (48 a.C.)* | Drakon (**Soldado Espartano Inicial** con casco, penacho rojo y capa escarlata, sin cicatrices) avanza hacia la biblioteca, encuentra a los soldados caídos, habla con el **soldado superviviente** sobre Hyperion y la bóveda, sufre la detonación y transiciona a Ecuador como **Desterrado de Bronce** (sin casco ni capa, cabello oscuro y cicatrices doradas). | **Especificación por implementar** *(actualmente cinemática de 6 pantallas en `PrologueScene.js`)* |
| **Nivel 1-1 (`Level1_1Data.js`)** | *La Garganta de Coangos* (`4640 × 768 px`) | Inicio en estado base sin casco ni capa, **Atriles #1–#3** (Cueva de los Tayos, Río Coangos y Biblioteca Metálica), combate con **Lanza `[1]`** y **Golpe Descendente Aéreo**, pozo vertical de *Wall Jump* de 1 uso, Estela de Hyperion y transición megalítica. *(Las Alas de Ícaro se reubican al Mundo 2 con Dédalo; en el prototipo actual aún existe el pickup temporal en 1-1).* | **Nivel base implementado** *(reubicación de Alas, Atriles y apariencia base por implementar)* |
| **Nivel 1-2 (`Level1_2Data.js`)** | *El Archivo Metálico* (`5248 × 896 px`) | Corredores de la Biblioteca de Oro, **Atriles #4–#6** (Oricalco, Alejandría y Cosmovisión Shuar del Jaguar), Centinelas, Guardianes de Piedra y ascenso vertical hasta la antesala del jefe. | **Nivel base implementado** *(Atriles por implementar)* |
| **Cámara del Jefe — Mundo 1** | *Santuario del Jaguar (Tayos)* | Combate de 2 fases contra **El Jaguar Guardián**. Su derrota entrega el **Vellocino de Oro**, activa la **nueva apariencia de Drakon** y habilita el **Parry Solar** permanente junto al **Atril #7** y el Gran Portal Megalítico. | **Especificación por implementar** |
| **Mundo 2 — Subsuelo de Giza** | *Catacumbas bajo las Pirámides (Egipto)* | Encuentro inicial con **Dédalo**, quien otorga las **Alas de Ícaro** y el **Khopesh de Oricalco `[2]`** (+ **Atril #8**). Niveles con abismos amplios y combate dual `[1]`/`[2]` + golpe descendente aéreo. | **Especificación / Expansión de Campaña** |
| **Mundo 3 — Thera / Atlantis** | *Volcán de Thera* | Clímax definitivo contra **Arkhon Hyperion** con el arsenal completo. | **Proyección Futura** |

### Verificación Matemática de Alcance y Colisiones (`constants.js`)
- **Altura máxima de salto normal:** $h_{\max} = \frac{398^2}{2 \times 980} \approx 80.82\text{ px}$ (`2.53` tiles).
- **Alcance horizontal máximo en salto plano:** $d_{\max} = 212 \times \frac{2 \times 398}{980} \approx 172.20\text{ px}$ (`5.38` tiles).
- **Rebote alterno en pozos verticales (`4` tiles = `128 px`):** Ganancia vertical neta **`+116.6 px` (`+3.64` tiles)**.

---

## 6. Dirección de Arte, Audio y UI/UX

### Especificaciones Gráficas (`PixelArtFactory.js`)
- **Resolución y Escalado:** Lienzo virtual de **`640 × 360 px`** (`16:9`, `Phaser.Scale.FIT`, `pixelArt: true`, `roundPixels: true`).
- **Entorno Multicapa Estilo *Mega Man X2* (`512 × 360 px` seamless):** 5 planos *parallax* (`bg_cave_far`, `bg_conduits_far`, `bg_megalith_mid`/`bg_archive_mid`, `bg_crystals_near`, `bg_fg_overhang`), *tileset* de alto contraste con rieles cian, conductos empotrados alternados, abrazaderas de bronce (`deco_ledge_clamp`) y cadenas catenarias.
- **Audio Híbrido (`SoundManager.js`):** Carga automática vía `manifest-probe.json` + respaldo Web Audio API + efecto original **`assets/audio/sfx/parry_vellocino_aeterna.wav`** (`1,128.000 ms`, `0 ms` de desfase). Ver [assets/audio/README_AUDIO.md](./assets/audio/README_AUDIO.md).

### Diseño del HUD (`HUDScene.js`) — Sin *Item Box*, Indicador de Arma `[1]/[2]` y Panel de Atril

```text
+-------------------------------------------------------------------------------+
| [RETRATO] [========================]               1-1: LA GARGANTA DE COANGOS |
|  DRAKON   (o) x004  PTS:00350  [1:LANZA | 2:KHOPESH]  PLANCHAS 0/3 [□][□][□] || |
+-------------------------------------------------------------------------------+
|                                                                               |
|                            ÁREA DE JUEGO (640 x 360)                          |
|                    *(Indicador [E] al acercarse a un Atril)*                  |
|                                                                               |
|  +-------------------------------------------------------------------------+  |
|  | [Retrato] | ■ ARKHON HYPERION                             ▒▒▒▒▒▒▒▒▒▒▒▒  |  |
|  |  56x56    | "¿Aún respiras, Drakon? El Códice resuena bajo tus pies..." |  |
|  +-------------------------------------------------------------------------+  |
+-------------------------------------------------------------------------------+
```

*(Nota: No existe `ITEM BOX` de reliquias; en su lugar, a partir del Mundo 2 un indicador compacto refleja únicamente el arma equipada con `[1]` o `[2]`.)*

```mermaid
flowchart TD
    B[BootScene] --> M[MenuScene<br/>Portada Dinámica + Cómo Jugar]
    M -->|JUGAR| PR[Prólogo Jugable Dinámico<br/>Alejandría 48 a.C.: Soldado Espartano<br/>+ Soldado Superviviente + Detonación]
    PR -->|Transición: Sin casco/capa + Cicatrices| L11[Mundo 1 — Nivel 1-1<br/>La Garganta de Coangos + Atriles]
    L11 -->|E en Atril| ATR[Panel Informativo Cultural]
    ATR --> L11
    L11 -->|Portal| L12[Mundo 1 — Nivel 1-2<br/>El Archivo Metálico + Atriles]
    L12 -->|Santuario| BOSS[Jefe Mundo 1: Jaguar Guardián<br/>Cosmovisión Cueva de los Tayos]
    BOSS -->|Derrota: Entrega Vellocino| VELL[Nueva Apariencia: Portador del Vellocino<br/>Parry Solar Permanente]
    VELL -->|Gran Portal Megalítico| M2[Mundo 2 — Subsuelo de Giza<br/>Dédalo entrega Alas de Ícaro + Khopesh 2]
    M2 -->|Campaña Completa| M3[Mundo 3 — Volcán de Thera / Atlantis<br/>Confrontación Final con Hyperion]
```

---

## 7. Arquitectura del Código y Matriz MoSCoW

### Estado de Implementación vs. Especificación de Diseño

| Prioridad | Funcionalidades | Estado Actual |
| :--- | :--- | :--- |
| **MUST HAVE — NÚCLEO IMPLEMENTADO**<br>*(Ya funcional en `src/`)* | • **Menú Principal dinámico** (volcán, barcos ardiendo, rayos procedurales y modal **Cómo Jugar**).<br>• **Prólogo cinemático de 6 actos** (`PrologueScene.js`) con retratos, *Ken Burns*, partículas y *typewriter*.<br>• **Niveles 1-1 y 1-2** con entorno multicapa de **5 planos *parallax*** y *tileset* estilo *Mega Man X2*.<br>• **Drakon de 40 frames**, lanza encadenada, *Wall Run & Wall Jump* de 1 uso, **Parry sincronizado (`1,128 ms`)** con audio original libre de copyright (`parry_vellocino_aeterna.wav`).<br>• **HUD renovado** con retrato reactivo superior izquierdo, **barra de vida continua**, cuadros de diálogo con greca griega y despliegue CI/CD en GitHub Pages. | **Implementado y Verificado** |
| **MUST HAVE — ESPECIFICACIÓN POR IMPLEMENTAR**<br>*(Nuevas mecánicas y lore documentados)* | • **Prólogo Jugable Dinámico (Alejandría, 48 a.C.)** con apariencia de **Soldado Espartano Inicial** (casco, penacho rojo, capa escarlata, sin cicatrices), soldados caídos, diálogo con el **soldado superviviente** y transición a **Estado Base** (sin casco ni capa, cabello oscuro y cicatrices doradas).<br>• **Eliminación del *Item Box*** del HUD (reliquias permanentes siempre activas).<br>• **Atriles Informativos interactivos (`[E]`)** con fichas reales de historia, geografía y mitología.<br>• **Golpe Descendente en el Aire (`Abajo [S/↓] + Ataque [J/Z]`)** diferenciado para Lanza (*pogo* vertical) y Khopesh (tajo creciente amplio).<br>• **Jefe de la Cueva de los Tayos: El Jaguar Guardián**, entrega del **Vellocino de Oro** y **nueva apariencia permanente de Drakon**.<br>• **Sistema de Alternancia de Armas (`[1]` Lanza / `[2]` Khopesh de Oricalco)** y **reubicación de las Alas de Ícaro** al encuentro con **Dédalo** al inicio del **Mundo 2 (Subsuelo de Giza)**. | **Documentado / Pendiente de Implementación en Código** |
| **COULD HAVE**<br>*(Pulido y Expansión)* | • Reemplazo de pistas BGM/SFX adicionales en `assets/audio/`, soporte para *Gamepad* y *Speedrun Timer*. | **Planificado** |
| **WON'T HAVE**<br>*(Fuera de esta versión)* | • Multijugador cooperativo y guardado en nube con backend. | **Fuera de Alcance** |
