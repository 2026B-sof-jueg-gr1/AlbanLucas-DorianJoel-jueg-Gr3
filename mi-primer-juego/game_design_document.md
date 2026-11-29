# Game Design Document (GDD)
## Aeterna: El Códice de Oricalco

---

## 1. Portada y Ficha Técnica (High Concept)

| Campo | Especificación |
| :--- | :--- |
| **Título del Proyecto** | **Aeterna: El Códice de Oricalco** *(Logo principal en Menú: **AETERNA**)* |
| **Autor y Roles (Entrega Individual)** | **Dorian Joel Albán Lucas** — Game Designer, Programador Principal (Phaser 3), Technical Artist 16-Bits y Diseñador de Niveles. |
| **Institución / Contexto** | Proyecto Universitario — Ingeniería de Software (Escuela Politécnica Nacional). |
| **Género** | Plataformas 2D de Acción y Aventura (*Action-Platformer* clásico). |
| **Plataforma Objetivo** | Web (HTML5 / Navegadores de escritorio con teclado y mouse) compilado con **Vite 6** para despliegue en **GitHub Pages** e **Itch.io**. |
| **Público Objetivo** | Jugadores de **12 a 35 años** aficionados a los plataformeros clásicos de precisión (*Super Mario World*, *Mega Man X*, *Castlevania: SotN*, *Celeste*), entusiastas del Pixel Art 16-bits y amantes de la mitología antigua. |
| **Estilo Visual** | **Pixel Art de 16 bits de alto detalle** (inspirado en *Super Mario World* + sombreado metálico e iluminación atmosférica de *Blasphemous* / *Castlevania: Symphony of the Night*) con estética **"Bronze-Punk"** y dirección cinematográfica de presentación inspirada en *God of War II* y *God of War III*. |
| **Motor y Stack Técnico** | **Phaser 3.87** (`Arcade Physics`) + **Vite 6** (JavaScript ES6+ Modules) + **Web Audio API** (síntesis chiptune 16-bits híbrida) + **HTML5 Canvas** procedural (`PixelArtFactory.js`). |
| **Clasificación Indicativa** | **ESRB E10+ / PEGI 12** (Violencia fantástica pixelada contra criaturas mitológicas y autómatas; temática épica y filosófica). |

### Elevator Pitch
> **Aeterna: El Códice de Oricalco** es un plataformero de acción en **16 bits** donde **Drakon**, un capitán espartano traicionado en el incendio de la Biblioteca de Alejandría, despierta siglos después en las entrañas de la **Cueva de los Tayos (Ecuador)** portando cicatrices doradas de Oricalco. Combinando **Wall Run & Wall Jump de un solo uso**, estocadas con lanza encadenada, el **Parry solar del Vellocino de Oro** (estilo *God of War II*) y las **Alas de Ícaro**, deberá abrirse paso desde la Garganta de Coangos hasta el Archivo Metálico para frustrar el plan de **Arkhon Hyperion**, un sabio inmortal que busca someter a la humanidad mediante el dolor compartido.

---

## 2. Pilares de Diseño y Experiencia (Enfoque MDA)

El diseño de **Aeterna** se rige por el marco **MDA** (*Mechanics, Dynamics, Aesthetics*), garantizando que cada regla física programada refuerce la fantasía heroica de un soldado espartano desafiando templos subterráneos imposibles.

### Los 3 Pilares de Diseño (Reglas Innegociables)
1. **Agilidad Táctica y Precisión en 16 Bits:** El movimiento es inmediato, responsivo y justo. La combinación de salto variable, *coyote time*, *jump buffer* y el **Salto de Pared de Un Solo Uso (*Wall Run & Wall Jump*)** exige ritmo y lectura del entorno, impidiendo explotar rebotes infinitos sobre un mismo muro para romper el diseño vertical de los niveles.
2. **Mitología Aplicada a la Jugabilidad (Resonancia Ludonarrativa):** Cada reliquia convierte un mito clásico en una mecánica tangible: el **Vellocino de Oro** ejecuta un *Parry* solar contra proyectiles y golpes cuerpo a cuerpo; las **Alas de Ícaro** (almacenadas en la reserva del *Item Box* estilo *Super Mario World*) se despliegan en la espalda de Drakon únicamente al planear en el aire; y las **Ánforas de Ambrosía** restauran su resistencia espartana.
3. **Combate Activo de Riesgo-Recompensa:** Drakon enfrenta activamente a las criaturas abisales y autómatas de Oricalco con su lanza encadenada y contraataques cronometrados, premiando el *timing* exacto del **Parry** con reflejo solar devastador (`2x` velocidad, daño masivo) y aturdimiento de enemigos para desbloquear rutas y puentes megalíticos.

### Análisis MDA (Mecánicas → Dinámicas → Estéticas)

| Capa MDA | Aplicación en *Aeterna: El Códice de Oricalco* |
| :--- | :--- |
| **Mecánicas (*Mechanics*)** | Barra de vida segmentada de **5 golpes**, salto variable (*Coyote Time* + *Jump Buffer*), **Wall Run & Wall Jump de un solo uso por pared**, lanza encadenada frontal, **Parry del Vellocino de Oro** con *hitstop* de `140 ms` y onda expansiva, **Alas de Ícaro** desplegables al planear, *Item Box* de reserva, Estelas del Logos (*Checkpoints*) y portales/puentes desbloqueables. |
| **Dinámicas (*Dynamics*)** | Encadenar rebotes alternados entre paredes paralelas opuestas para escalar pozos verticales y alcanzar **Planchas de Oricalco** ocultas; leer el telegrafiado luminoso de Centinelas y Guardianes para devolver esferas solares mediante *Parry*; combinar planeo aéreo controlado con saltos de precisión sobre abismos con estalactitas. |
| **Estéticas / Emociones (*Aesthetics*)** | **1) Desafío y Dominio (*Challenge*):** Satisfacción visceral estilo *God of War* al ejecutar un *Parry* perfecto con congelamiento de impacto y devolver proyectiles.<br>**2) Descubrimiento (*Discovery*):** Transición orgánica desde cavernas húmedas bioluminiscentes hasta la arquitectura megalítica geométrica de la Biblioteca Metálica.<br>**3) Fantasía Heroica (*Fantasy*):** Encarnar a un guerrero espartano acorazado en oro y marcado por el Oricalco frente a una mente inmortal. |

---

## 3. Core Loop (Bucle Principal) y Mecánicas Exactas

### Diagrama del Core Loop
```mermaid
flowchart LR
    A[1. EXPLORAR<br/>Recorrer cavernas y<br/>pozos verticales] --> B[2. SUPERAR RETOS<br/>Wall Jump 1 uso/muro,<br/>Parry Solar y Lanza]
    B --> C[3. RECOLECTAR<br/>Dracmas, Planchas de<br/>Oricalco y Ambrosía]
    C --> D[4. DESPERTAR RELIQUIAS<br/>Vellocino de Oro y<br/>Alas de Ícaro en Item Box]
    D --> E[5. AVANZAR<br/>Activar Estela Checkpoint<br/>y cruzar Portal Megalítico]
    E --> A
```

### Tabla de Mecánicas y Parámetros Calibrados (`src/config/constants.js` & `src/entities/Player.js`)

| Mecánica | Input (Teclado) | Regla Física y Valores Exactos Implementados | Feedback al Jugador (Visual y Auditivo) |
| :--- | :--- | :--- | :--- |
| **Movimiento Horizontal** | `A` / `D` o `←` / `→` | Velocidad máxima `212 px/s`; aceleración terrestre `1650 px/s²` con frenado firme (`drag = 1950 px/s²`); aceleración aérea `1250 px/s²`. | Ciclo de carrera atlética de **8 frames** (`14 fps`) con inclinación de torso y reflejo dorado en la pechera. |
| **Salto Variable** | `W` / `Espacio` / `↑` | Impulso inicial `-398 px/s` bajo gravedad `980 px/s²` (altura máx. `80.8 px ≈ 2.53 tiles`; salto plano máx. `172.2 px ≈ 5.38 tiles`). Al soltar antes aplica corte `0.46x`. Incluye **Coyote Time** (`100 ms`) y **Jump Buffer** (`100 ms`). | Animación ascendente/descendente (`jump` / `fall`), partículas `vfx_dust` al despegar y SFX `jump`. |
| **Wall Run & Wall Jump de Un Solo Uso** | Saltar hacia muro + `W` / `Espacio` / `↑` | Al contactar un muro vertical en el aire (`blocked.left/right`), entra en `WALL_RUN` (`250 ms` trepando a `-155 px/s`) y pasa a `WALL_SLIDE` (caída máx. `82 px/s`). Saltar lanza en diagonal (`±258 px/s` X, `-392 px/s` Y, bloqueo horizontal `140 ms`, ganancia neta `+116.6 px` en pozos de `4` tiles).<br>**Restricción estricta (`lastWallSide` + `wallJumpUsedOnCurrentSide`):** Solo **1 uso por superficie**. No puede volver a sujetarse ni saltar en el mismo muro hasta **tocar el suelo** o **alcanzar una pared opuesta**. | Destello dorado en botas y cicatrices cuando el agarre está cargado; tono grisáceo apagado si ya consumió el uso en ese muro. Chispas + polvo al rozar + SFX `wall_run` y `wall_jump`. |
| **Ataque con Lanza Encadenada** | `J` o `Z` | Estocada frontal rápida (`46 × 26 px`, duración `185 ms`, *cooldown* `250 ms`). Daño base `1` (`2` en ataque potenciado tras *Parry*). Destruye enemigos y rompe urnas cerámicas que liberan Dracmas. | Animación de **4 frames** (preparación, embestida con cadena tensa, arco de barrido carmesí/oro y recuperación) + SFX `spear_attack`. |
| **Parry del Vellocino de Oro (Estilo *God of War II*)** | `K` o `X` | Ventana activa de `260 ms` alzando el escudo dorado (*cooldown* de `450 ms` si falla; `100 ms` si acierta). Al bloquear un golpe o proyectil:<br>1) **Hitstop** congelando físicas `140 ms` + zoom `1.0 → 1.06 → 1.0` + `camera.shake`.<br>2) **Contra Proyectiles:** Refleja el orbe al `2.0x` de velocidad como **Esfera Solar de Oricalco** (`10` de daño).<br>3) **Contra Enemigos Cuerpo a Cuerpo:** Empuja y aturde (`STUN`) durante `1.5 s` (`1500 ms`) otorgando invulnerabilidad durante el contraataque. | Destello solar radial blanco/oro + onda expansiva circular dorada (`shockwave`) + `18` chispas incandescentes + postura `parry_counter` + SFX `parry_activate`, `parry_success` y `parry_counter`. |
| **Alas de Ícaro (Planeo Dinámico)** | Mantener `W` / `Espacio` / `↑` al caer | Desbloqueado al recoger la reliquia de las **Alas de Ícaro** (`RELICS.DAEDALUS_WINGS`). Limita la velocidad de caída a `72 px/s` permitiendo cruzar abismos amplios con control aéreo. | **Comportamiento visual limpio:** Drakon **no usa capa**; las alas (`wings_icaro`, `4` frames) permanecen ocultas y **se despliegan detrás de su espalda únicamente al planear en el aire**, plegándose al aterrizar, soltar o sujetarse a un muro. |
| **Reserva de Reliquia (*Item Box*)** | `E` | Inspirado en *Super Mario World*. Muestra el **Vellocino de Oro** como reliquia activa (`[K/X]`) y almacena/alterna las **Alas de Ícaro** en el recuadro superior central del HUD. | Íconos dedicados (`icon_fleece`, `icon_wings`) en el marco dorado superior + SFX `collect_relic` / `ui_click`. |
| **Ánfora de Ambrosía** | Contacto físico | Restaura `+1` o `+2` segmentos de vida perdidos (hasta el máximo de `5` golpes). | Brillo dorado ascendente + chispas + SFX `collect_relic`. |
| **Estela del Logos (*Checkpoint*)** | Contacto físico | Obelisco que cambia sus runas de apagadas a cian/oro brillante, cura `+1` golpe, registra coordenadas de reaparición y muestra un diálogo contextual de **Arkhon Hyperion**. | Explosión de chispas doradas + banner narrativo inferior con retrato de Hyperion + SFX `checkpoint`. |

### Sistema de Salud (5 Golpes) y Condiciones de Victoria / Derrota
- **Barra de Vida Segmentada de 5 Golpes (`maxHP = 5`):** Renderizada en `HUDScene` como **5 bloques independientes con marco de bronce y relleno carmesí espartano**. Cada impacto recibido vacía un segmento con animación de destello blanco y drenaje progresivo, aplica *knockback* direccional (`195 px/s` en X, `-220 px/s` en Y), `1.2 s` de invulnerabilidad (parpadeo del sprite), `camera.shake` y SFX `hurt`.
- **Derrota y Reaparición Limpia:** Al llegar a `0/5` golpes o caer en un abismo mortal, Drakon ejecuta la animación de derrota y reaparece de forma limpia en la última **Estela del Logos (*Checkpoint*)** activada (o inicio del nivel) con los **5 golpes restaurados**, garantizando que los Centinelas que desbloquean portales sigan activos si su barrera aún no fue abierta para evitar bloqueos suaves (*softlocks*).
- **Condición de Victoria del Prototipo Actual (Mundo 1 — Niveles 1-1 y 1-2):**
  - Al cruzar el Portal de Oricalco al final de **1-1: La Garganta de Coangos**, se conservan las reliquias y puntaje acumulados y carga dinámicamente **1-2: El Archivo Metálico**.
  - Al atravesar el Gran Portal Megalítico al final de **1-2: El Archivo Metálico**, se despliega la pantalla de **"FIN DE LA DEMO — MUNDO 1 COMPLETADO"** con el resumen de Puntaje Final, Dracmas de Oro y Planchas de Oricalco (`0/6` totales entre ambos niveles) junto a los botones **Rejugar Mundo 1** y **Menú Principal**.

---

## 4. Narrativa, Mundo y Personajes

### Premisa y Lore
En el año **48 a.C.**, mientras las flotas arden en el puerto de Alejandría, el capitán espartano **Drakon** desciende al Serapeo Oculto bajo la Gran Biblioteca y descubre que su propio maestro, el erudito **Arkhon Hyperion**, ha masacrado a la Guardia de Bronce con clavijas de **Oricalco** e incendiado el templo. Convencido de que el conocimiento humano solo perfecciona la guerra, Hyperion activa el monolito atlante del *Logos*, marcando la carne de Drakon con cicatrices de oro ardiente y arrojándolo siglos adelante en el tiempo.

Drakon despierta en las entrañas de la **Cueva de los Tayos (Ecuador)** —el primero de los nodos subterráneos conectados con Giza, Alejandría y el volcán de Thera—, donde debe dominar las reliquias ocultas para ascender por la **Garganta de Coangos** y atravesar **El Archivo Metálico (La Biblioteca de Oro)** antes de que Hyperion desate la *Resonancia del Logos*.

### Diseño Visual del Protagonista y Entidades Implementadas

| Entidad | Diseño 16-Bits & Rol | Patrones de Comportamiento y Estadísticas en Juego |
| :--- | :--- | :--- |
| **Drakon (*El Desterrado de Bronce*)** | Protagonista jugable (`64×48 px`, **32 frames**). Soldado espartano de proporciones heroicas 16-bits: **pechera muscular dorada esculpida** con bufanda verde petróleo y broche dorado, **casco corintio dorado** con visor en `T` y penacho escarlata segmentado, faldellín plisado verde petróleo con tiras púrpura, grebas doradas en las espinillas, sandalias espartanas y brazos musculosos con **cicatrices luminosas de Oricalco** y brazaletes dorados. **Sin capa** para lucir silueta limpia y permitir el despliegue de las **Alas de Ícaro** (`68×48 px`, 4 frames) solo al planear. | Combina movimiento de precisión, salto variable, **Wall Run & Wall Jump de 1 uso**, estocada de lanza encadenada (`4` frames), **Parry solar estilo GoW II** con el Vellocino de Oro y planeo con las Alas de Ícaro. |
| **Arkhon Hyperion** | Antagonista principal (Voz narrativa en Estelas del Logos). Retrato en HUD de `36×36 px` con túnica oscura y máscara atlante dorada de ojos incandescentes. | Interviene mediante transmisiones contextuales al activar las **Estelas del Logos (*Checkpoints*)** en los Niveles 1-1 y 1-2 sin interrumpir el flujo de juego. |
| **Murciélago Bioluminiscente (`bat`)** | Enemigo aéreo (`32×32 px`, 4 frames) con venas cian brillantes en las alas. | **HP:** `1`. Patrulla horizontalmente (`68 px/s`) con vuelo sinusoidal (`±20 px` de amplitud). Al entrar Drakon en radio horizontal `< 150 px` por debajo, ejecuta una picada diagonal (`135 px/s`, `125 px/s`) y recupera altura. **Valor:** `100 pts`. |
| **Araña Cavernaria de Coangos (`spider`)** | Enemigo terrestre patrullero (`36×28 px`, 4 frames) adaptado a plataformas de musgo y metal. | **HP:** `2`. Patrulla (`74 px/s`) detectando abismos y muros automáticamente para no caer al vacío. A menos de `92 px` realiza un brinco de embestida telegrafiado (`155 px/s`, `-185 px/s`). **Valor:** `120 pts`. |
| **Centinela de Oricalco (`sentinel`)** | Autómata atlante a distancia (`48×48 px`, 5 frames) con núcleo y cañón cian/dorado. | **HP:** `3`. Inmóvil (`speed = 0`). Cada `2050–2400 ms` entra en fase `CHARGE` (`680 ms` con telegrafiado luminoso y chispas cian en el cañón) y dispara un orbe de energía (`168–178 px/s`). **Es el blanco clave para el Parry Solar**: reflejar su orbe lo destruye instantáneamente y desbloquea barreras/puentes de Oricalco. **Valor:** `300 pts`. |
| **Guardián de Piedra (`guardian`)** | Autómata pesado cuerpo a cuerpo (`48×48 px`, 4 frames) armado con alabarda de bronce. | **HP:** `4`. Patrulla lentamente (`52 px/s`) protegiendo corredores del Nivel 1-2. A `< 68 px` carga con destello dorado (`380 ms`) y ejecuta una embestida de alabarda (`165 px/s`). Sus golpes pueden bloquearse con **Parry**, aturdiéndolo `1.5 s` con estrellas doradas orbitando. **Valor:** `350 pts`. |
| **Gólem de Supay / Talos *(Nivel 1-3 Post-Demo)*** | Jefe planificado del Mundo 1. | **HP:** `12` (2 fases: ondas sísmicas bajas y puños encadenados reflejables con el Vellocino). Reservado para la expansión del Nivel 1-3. |

---

## 5. Flujo de Escenas, Diseño de Niveles y Progresión

### Secuencia Completa Implementada

| Escena / Nivel | Ubicación y Dimensiones | Diseño, Mecánicas y Retos Principales | Objetivo Jugable |
| :--- | :--- | :--- | :--- |
| **Boot (`BootScene`)** | Carga de recursos y generación procedural | Precarga las 6 ilustraciones de `ImagenesPrologo/`, la textura estática base de `PortadaJuego.gif`, sonda los audios disponibles en `assets/audio/` e invoca `PixelArtFactory.generateAll()` para sintetizar todas las hojas pixel art y capas parallax. | Preparar texturas y audio sin pantallas de error ni bloqueos `404`. |
| **Menú Principal (`MenuScene`)** | Portada interactiva inspirada en ***God of War III*** (`640×360 px`) | Fondo marino volcánico compuesto a partir del fotograma 0 estático de `PortadaJuego.gif` (eliminando el bucle ping-pong "va y vuelve"): el **volcán permanece estático** mientras los **4 barcos griegos ardiendo se mecen y hunden parcialmente** entre olas dinámicas, chispas, lluvia diagonal y **rayos eléctricos ramificados procedurales**. A la izquierda luce el título metálico dorado **`AETERNA`** sobre una **mancha de sangre carmesí rasgada con regueros**, y opciones sin recuadros (`JUGAR`, `CÓMO JUGAR` con modal completo de controles/mecánicas, `SONIDO: ON/OFF`). | Iniciar la partida hacia el prólogo, consultar la guía de controles o silenciar el audio. |
| **Prólogo Cinemático (`PrologueScene`)** | Alejandría (48 a.C.) → Cueva de los Tayos | **6 diapositivas ilustradas** en alta resolución (`ImagenesPrologo/1..6`) renderizadas en capa dedicada `#prologue-bg-layer` con *crossfade* suave, efecto **Ken Burns** (zoom/paneo cinematográfico), partículas propias por escena (polvo dorado, brasas, chispas de Oricalco, esporas bioluminiscentes), `camera.shake` y destellos dorados en los clímax, caja de diálogo inferior con meandro griego y texto *typewriter*. Controles: **`SIGUIENTE >`** (`Espacio`/`Enter`/Click) y **`OMITIR PRÓLOGO >>`** (`ESC`/`Tab`). | Presentar la traición de Arkhon Hyperion, el origen de las cicatrices de Drakon y su despertar en Ecuador. |
| **Nivel 1-1 (`Level1_1Data.js`)** | *La Garganta de Coangos* (`4640 × 768 px`, `145 × 24` tiles de `32×32 px`) | • **Zona 1 (Inicio seguro):** Movimiento, salto, combate con lanza frente a arañas/murciélagos, urnas cerámicas con Dracmas, Plancha #1 y altar elevado de las **Alas de Ícaro**.<br>• **Zona 2 (Pozo de Wall Jump de 1 uso):** Muro individual alto que demuestra la imposibilidad de escalar infinitamente una sola pared, seguido de un pozo paralelo obligatorio de `4` tiles (`128 px`) con monedas guía y cornisa secreta superior (Plancha #2 + Ambrosía).<br>• **Zona 3 (Altar del Vellocino y Prueba de Parry):** Altar del Vellocino de Oro frente a un Centinela de Oricalco tras un foso de `6` tiles; devolver su orbe con **Parry** lo derrota, desactiva la barrera y materializa el puente megalítico.<br>• **Zona 4 (Checkpoint y Transición Megalítica):** Estela de Hyperion, paso de roca andina musgosa a arquitectura megalítica de ángulo recto, chimenea vertical para Plancha #3 y Portal hacia el Nivel 1-2. | Dominar el *Wall Jump* de 1 uso y el *Parry* solar, recolectar hasta `3` Planchas de Oricalco y cruzar al Nivel 1-2. |
| **Nivel 1-2 (`Level1_2Data.js`)** | *El Archivo Metálico* (`5248 × 896 px`, `164 × 28` tiles de `32×32 px`) | • **Zona 1 (Pilares de Oricalco):** Columnas verticales suspendidas sobre abismos con pinchos que exigen encadenar saltos + *Wall Run & Wall Jump* alternados (Plancha #1 en la corona superior y reliquia de Alas de Ícaro).<br>• **Zona 2 (Corredor de Centinelas y Guardián):** Combate táctico contra **Guardián de Piedra** cuerpo a cuerpo y Centinelas escalonados para combinar lanza y *Parry* (Plancha #2 en pasarela alta y puerta de energía).<br>• **Zona 3 (Ascenso Vertical de la Biblioteca de Oro):** Torre vertical estrecha (`4` tiles de ancho interior) con muros megalíticos alternados Derecha ↔ Izquierda, alcoba intermedia de respiro con trampa de pinchos, estalactitas superiores y Plancha #3 en la cornisa opuesta.<br>• **Zona 4 (Meta):** Santuario superior custodiado por un Guardián de Piedra y el **Gran Portal Megalítico** que dispara la pantalla de Fin de la Demo. | Superar el ascenso vertical, dominar el *Parry* contra proyectiles y cuerpo a cuerpo, y completar la demo del Mundo 1. |
| **Nivel 1-3 y Mundos 2–3 *(Post-Demo)*** | *Archivo Profundo (Gólem)*, *Giza* y *Volcán de Thera / Atlantis* | Batalla contra el Gólem de Supay/Talos y expansión hacia los nodos de Egipto y Atlantis. | Expansión futura fuera del prototipo actual. |

### Verificación Matemática de Alcance y Colisiones (`constants.js` + `Level1_1` / `1-2`)
- **Altura máxima de salto normal:** $h_{\max} = \frac{398^2}{2 \times 980} \approx 80.82\text{ px}$ (`2.53` tiles), suficiente para superar escalones de `2` tiles (`64 px`) pero físicamente incapaz de eludir pozos verticales de `4+` tiles.
- **Alcance horizontal máximo en salto plano:** $d_{\max} = 212 \times \frac{2 \times 398}{980} \approx 172.20\text{ px}$ (`5.38` tiles), cubriendo fosos de `3` a `4` tiles (`96–128 px`) con margen seguro.
- **Rebote alterno en pozos verticales (`4` tiles = `128 px`, ancho útil `112 px`):** Tiempo de cruce $t \approx 434.1\text{ ms}$; ganancia vertical en arco de *Wall Jump* `77.8 px` + ascenso durante `250 ms` de *Wall Run* `38.8 px` = **`+116.6 px` (`+3.64` tiles) netos por rebote alterno**.

---

## 6. Dirección de Arte, Audio y UI/UX

### Especificaciones Gráficas y Paleta Principal (`PixelArtFactory.js`)
- **Resolución y Escalado:** Lienzo virtual de **`640 × 360 px`** (relación `16:9`, `Phaser.Scale.FIT`, `pixelArt: true`, `antialias: false`, `roundPixels: true`, `transparent: true`).
- **Arte Procedural 16-Bits en `<canvas>` Offscreen:**
  - Tileset de `32 × 32 px` (`tile_moss_top`, `tile_cave_rock`, `tile_wall_grip` con runas doradas indicadoras de *Wall Run*, `tile_megalith_top`, `tile_megalith_fill`, `tile_megalith_wall`, `tile_bridge`, `tile_barrier`, `tile_spikes_up`, `tile_spikes_down`, `tile_crystal_deco`, `tile_brazier`).
  - **3 Capas Parallax (`320 × 360 px` seamless):** Siluetas profundas de caverna (`bg_cave_far`), pilares megalíticos lejanos con circuitos dorados (`bg_megalith_mid`) y columnas con lianas y cristales cyan cercanos (`bg_crystals_near`), más esporas ambientales flotantes.
  - **Prólogo en Alta Nitidez:** La capa `#prologue-bg-layer` renderiza directamente las 6 ilustraciones JPG (`~1376 × 510 px`) sin pixelado forzado, conservando el trazo pictórico griego mientras la interfaz y partículas corren sobre el canvas superior de Phaser.

| Color | Código Hex | Rol Visual y Narrativo |
| :--- | :--- | :--- |
| **Negro Abisal** | `#0A0D14` | Fondo profundo de cavernas, sombras de arquitectura y contraste de HUD. |
| **Verde Selva / Petróleo** | `#1B4332` / `#175E6B` | Roca musgosa andina, lianas de Coangos, bufanda y faldellín espartano de Drakon. |
| **Cian Bioluminiscente** | `#00F5D4` | Cristales de la cueva de los Tayos, ojos abisales, runas activas y núcleos de Centinelas. |
| **Oro Oricalco** | `#E5A93C` / `#FFD25A` | Pechera, casco y grebas de Drakon, cicatrices en brazos, circuitos megalíticos, Planchas, Dracmas y bordes del HUD. |
| **Carmesí Espartano** | `#9E2A2B` / `#C92228` | Penacho de Drakon, barra de vida de 5 segmentos, mancha de sangre y opciones del Menú estilo *God of War III*. |

### Arquitectura de Audio Híbrida (`src/systems/SoundManager.js` + `assets/audio/`)
El motor de audio utiliza un manifiesto de carga automática servido por Vite (`assets/audio/manifest-probe.json`) con **síntesis procedural retro 16-bits vía Web Audio API como respaldo automático sin errores**:
- Si un archivo `.mp3` / `.wav` / `.ogg` está colocado en `assets/audio/bgm/` o `assets/audio/sfx/`, se reproduce con prioridad.
- Si el slot aún está vacío, `SoundManager` genera en tiempo real un tema o efecto chiptune equivalente para evitar silencios o errores en consola.

**Pistas BGM (`assets/audio/bgm/`):** `menu_theme.mp3`, `prologue_theme.mp3`, `level1_tayos.mp3`.

**Efectos SFX (`assets/audio/sfx/`):** `jump.wav`, `wall_run.wav`, `wall_jump.wav`, `spear_attack.wav`, `parry_activate.wav`, `parry_success.wav`, `parry_counter.wav`, `hurt.wav`, `enemy_hit.wav`, `collect_coin.wav`, `collect_relic.wav`, `checkpoint.wav`, `prologue_impact.wav`, `ui_click.wav`.

*(Documentación detallada para el reemplazo de archivos en [assets/audio/README_AUDIO.md](file:///c:/Juegos/AeternaGame/assets/audio/README_AUDIO.md)).*

### Diseño del HUD (`HUDScene.js`) y Navegación de Escenas

```text
+-------------------------------------------------------------------------------+
| [RETRATO] [■][■][■][■][■]     +------------+     1-1: LA GARGANTA DE COANGOS   |
|  DRAKON   (o) x004 PTS:00350  |  ITEM BOX  |     PLANCHAS 0/3  [□][□][□]  [||] |
|                               | [K/X]+Alas |                                  |
+-------------------------------+------------+----------------------------------+
|                                                                               |
|                            ÁREA DE JUEGO (640 x 360)                          |
|                                                                               |
|  +-------------------------------------------------------------------------+  |
|  | [Retrato] ARKHON HYPERION: "¿Aún respiras, Drakon?..."                  |  |
|  +-------------------------------------------------------------------------+  |
|   *(Banner contextual temporal en Checkpoints, Reliquias y Puertas)*          |
+-------------------------------------------------------------------------------+
```

```mermaid
flowchart TD
    B[BootScene<br/>Carga + PixelArtFactory] --> M[MenuScene<br/>Estética GoW III: Barcos + Rayos]
    M -->|CÓMO JUGAR| H[Modal Códice de Guerra<br/>Controles, Wall Jump y Parry]
    H -->|ESC / ENTER| M
    M -->|JUGAR| PR[PrologueScene<br/>6 Ilustraciones + Ken Burns]
    PR -->|OMITIR / FINALIZAR| L11[GameScene: Nivel 1-1<br/>La Garganta de Coangos]
    L11 <-->|Paralelo| HUD[HUDScene<br/>5 HP, Item Box, Planchas]
    L11 -->|Portal Meta| L12[GameScene: Nivel 1-2<br/>El Archivo Metálico]
    L12 <-->|Paralelo| HUD
    L11 -->|P / ESC / Botón Pausa| PA[PauseScene<br/>Reanudar, Sonido, Reiniciar, Menú]
    L12 -->|P / ESC / Botón Pausa| PA
    PA -->|Reanudar| L11
    PA -->|Reanudar| L12
    L12 -->|Gran Portal Megalítico| VIC[Fin de la Demo — Mundo 1<br/>Puntaje, Dracmas y Planchas 0/6]
    VIC -->|Rejugar Mundo 1| L11
    VIC -->|Menú Principal| M
```

---

## 7. Arquitectura del Código y Alcance del Prototipo

### Estructura Actual del Repositorio
```text
/
├── index.html                        # Capas DOM sincronizadas (#prologue-bg-layer, #phaser-container)
├── package.json                      # Phaser ^3.87.0 + Vite ^6.0.0
├── vite.config.js                    # Middleware UTF-8 para ImagenesPrologo/, assets/ y manifest-probe.json
├── game_design_document.md           # Este documento de diseño (GDD)
├── ImagenesPrologo/                  # 6 ilustraciones JPG del prólogo + PortadaJuego.gif
├── assets/
│   └── audio/
│       ├── README_AUDIO.md           # Guía de integración de pistas BGM y SFX
│       ├── bgm/                      # Carpeta para menu_theme, prologue_theme, level1_tayos
│       └── sfx/                      # Carpeta para los 14 efectos .wav / .mp3 / .ogg
└── src/
    ├── main.js                       # Arranque Phaser (640x360, pixelArt: true, Scale.FIT, transparent: true)
    ├── config/
    │   ├── constants.js              # Paleta, PLAYER_CONFIG, RELICS y AUDIO_MANIFEST
    │   └── prologueData.js           # Secuencia de 6 diapositivas, textos, Ken Burns y efectos
    ├── graphics/
    │   └── PixelArtFactory.js        # Generador procedural 16-bits (Drakon 32f, Alas Ícaro 4f, enemigos, tiles, parallax)
    ├── systems/
    │   └── SoundManager.js           # Reproductor híbrido externo + síntesis procedural Web Audio 16-bits
    ├── entities/
    │   ├── Player.js                 # 5 HP, Wall Run/Jump 1 uso, Lanza 4f, Parry GoW II, Alas de Ícaro desplegables
    │   ├── Enemy.js                  # Murciélago, Araña, Centinela a distancia y Guardián de Piedra + Stun
    │   └── Projectile.js             # Orbe enemigo reflejable a Esfera Solar de Oricalco (2x vel.)
    ├── levels/
    │   ├── Level1_1Data.js           # Nivel 1-1: La Garganta de Coangos (4640x768 px)
    │   └── Level1_2Data.js           # Nivel 1-2: El Archivo Metálico (5248x896 px)
    └── scenes/
        ├── BootScene.js              # Precarga de assets y generación PixelArtFactory
        ├── MenuScene.js              # Menú estilo GoW III (Aeterna con mancha de sangre, barcos y rayos dinámicos)
        ├── PrologueScene.js          # Prólogo cinematográfico interactivo de 6 pantallas
        ├── GameScene.js              # Motor de nivel dinámico (1-1 y 1-2), Parry FX, Checkpoints y Portales
        ├── HUDScene.js               # Barra de 5 golpes, Item Box, Planchas, Banners y Fin de Demo
        └── PauseScene.js             # Pausa funcional con P / ESC
```

### Matriz MoSCoW (Estado de Implementación del Prototipo)

| Prioridad | Funcionalidades | Estado Actual |
| :--- | :--- | :--- |
| **MUST HAVE**<br>*(Núcleo Jugable)* | • **Menú Principal** inspirado en *God of War III* (título *Aeterna* con mancha de sangre, barcos inundados en movimiento, rayos dinámicos y modal **Cómo Jugar**).<br>• **Prólogo de 6 pantallas** (`ImagenesPrologo/`) con Ken Burns, partículas, *typewriter* y botón **Omitir Prólogo**.<br>• **Niveles 1-1 y 1-2 completos** (*La Garganta de Coangos* y *El Archivo Metálico*) con transición cueva → arquitectura megalítica.<br>• **Drakon 16-bits** con pechera/casco/grebas doradas, cicatrices en brazos y **Alas de Ícaro** desplegables solo al planear.<br>• Físicas pulidas: salto variable, *coyote time*, **Wall Run & Wall Jump de 1 uso**, lanza encadenada y **Parry solar del Vellocino de Oro (GoW II)**.<br>• **4 tipos de enemigos**, trampas de pinchos, urnas, **Estelas Checkpoint** y **HUD** con barra de **5 golpes**, *Item Box* y Planchas.<br>• **Menú de Pausa** (`P`/`ESC`), audio híbrido sin errores y resumen de **Fin de Demo**. | **Implementado y Verificado** |
| **SHOULD HAVE**<br>*(Pulido e Integración)* | • Reemplazo directo de BGM y SFX por grabaciones finales en `assets/audio/` sin tocar código.<br>• Pipeline CI/CD automatizado con **GitHub Actions + Butler** hacia GitHub Pages / Itch.io. | **Arquitectura Lista** (`manifest-probe.json` + `SoundManager`) |
| **COULD HAVE**<br>*(Expansión Mundo 1)* | • **Nivel 1-3** y batalla contra el primer Jefe (**Gólem de Supay/Talos**) con remate final.<br>• Soporte para mando (*Gamepad API* de Phaser) y *Speedrun Timer* en `localStorage`. | **Planificado Post-Demo** |
| **WON'T HAVE**<br>*(Fuera de esta versión)* | • **Mundo 2** (*Subsuelo de Giza* / Quimera de Anubis) y **Mundo 3** (*Alejandría* / *Volcán de Atlantis* / Hyperion).<br>• Cinemática post-créditos con **Poseidón**, multijugador cooperativo y guardado en nube con backend. | **Fuera de Alcance MVP** |
