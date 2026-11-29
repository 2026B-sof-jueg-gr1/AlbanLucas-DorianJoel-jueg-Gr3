# Aeterna: El Códice de Oricalco

Plataformero 2D de acción y aventura (*Action-Platformer*) en **Pixel Art de 16 bits** con estética **Bronze-Punk**, desarrollado con **Phaser 3** y **Vite 6**.

> **Autor:** Dorian Joel Albán Lucas  
> **Contexto:** Proyecto Universitario — Ingeniería de Software (Escuela Politécnica Nacional)  
> **Plataforma objetivo:** Web (HTML5 para navegadores de escritorio con teclado y ratón, preparado para despliegue estático en GitHub Pages e Itch.io)

---

## Sinopsis

En el año **48 a.C.**, durante el incendio de la Biblioteca de Alejandría, el capitán espartano **Drakon** descubre en el Serapeo Oculto que su maestro, **Arkhon Hyperion**, ha masacrado a la Guardia de Bronce con clavijas de Oricalco. Al activar el monolito atlante del *Logos*, Hyperion marca la carne de Drakon con cicatrices de oro ardiente y lo arroja siglos adelante en el tiempo.

Desterrado y marcado, Drakon despierta en las entrañas de la **Cueva de los Tayos (Ecuador)**, donde deberá dominar el movimiento de precisión, su lanza encadenada, el **Parry solar del Vellocino de Oro** y las **Alas de Ícaro** para ascender desde la *Garganta de Coangos* hasta *El Archivo Metálico*.

---

## Características Principales

- **Menú Principal estilo *God of War III* (`MenuScene`):** Fondo marino volcánico compuesto dinámicamente sobre WebGL con 4 barcos griegos ardiendo en movimiento, oleaje animado, lluvia diagonal, rayos eléctricos ramificados procedurales, título metálico dorado sobre mancha carmesí y modal interactivo de **Cómo Jugar**.
- **Prólogo Cinemático Interactivo (`PrologueScene`):** 6 ilustraciones en alta resolución (`ImagenesPrologo/`) con *crossfade*, efecto *Ken Burns* (zoom y paneo), partículas dedicadas por escena, sacudidas de cámara, destellos dorados y caja de diálogo con texto *typewriter* (omisible en cualquier momento).
- **Arte Procedural de 16 Bits (`PixelArtFactory.js`):** Hojas de sprites, tilesets y 3 capas *parallax* generadas directamente en `<canvas>` sobre un lienzo virtual de **`640 × 360 px`** (`16:9`, `Phaser.Scale.FIT`, `pixelArt: true`, `roundPixels: true`), incluyendo a **Drakon** (`64×48 px`, 32 frames) y las **Alas de Ícaro** desplegables (`68×48 px`, 4 frames, ocultas cuando no se planea).
- **Dos Niveles Completos del Mundo 1:**
  - **Nivel 1-1 — La Garganta de Coangos** (`4640 × 768 px`, `145 × 24` tiles): introducción al combate, urnas, pozos verticales con *Wall Jump* de un solo uso, altar del Vellocino de Oro y transición de caverna andina a arquitectura megalítica.
  - **Nivel 1-2 — El Archivo Metálico** (`5248 × 896 px`, `164 × 28` tiles): pilares sobre abismos con pinchos, corredor de Centinelas y Guardianes de Piedra, ascenso vertical por la Biblioteca de Oro y Gran Portal Megalítico con pantalla de **Fin de la Demo — Mundo 1 Completado**.
- **Sistema de Audio Híbrido (`SoundManager.js`):** Detección automática de pistas `.mp3`, `.wav` u `.ogg` en `assets/audio/` mediante `manifest-probe.json`, con **síntesis procedural chiptune de 16 bits vía Web Audio API** como respaldo inmediato sin errores cuando las carpetas de audio están vacías.

---

## Controles y Mecánicas

### Controles (Teclado y Ratón)

| Acción | Tecla(s) | Descripción |
| :--- | :--- | :--- |
| **Moverse** | `A` / `D` o `←` / `→` | Desplazamiento horizontal (`212 px/s`) con aceleración y frenado preciso. |
| **Saltar** | `W` / `Espacio` / `↑` | Salto de altura variable (soltar antes corta el impulso). Incluye *Coyote Time* (`100 ms`) y *Jump Buffer* (`100 ms`). |
| **Wall Run & Wall Jump** | Hacia un muro + `W` / `Espacio` / `↑` | Trepa brevemente (`250 ms`) y salta en diagonal. **Solo 1 uso por pared** hasta tocar el suelo o alcanzar el muro opuesto. |
| **Planear (Alas de Ícaro)** | Mantener `W` / `Espacio` / `↑` en el aire | Despliega las Alas de Ícaro tras obtener la reliquia, limitando la caída a `72 px/s`. |
| **Lanza Encadenada** | `J` o `Z` | Estocada frontal rápida (`46 × 26 px`, daño base `1`, o `2` potenciado tras Parry). Rompe urnas y derrota enemigos. |
| **Parry (Vellocino de Oro)** | `K` o `X` | Ventana de `260 ms` estilo *God of War II*. Al acertar activa *hitstop* (`140 ms`), onda expansiva dorada, devuelve proyectiles al `2.0x` de velocidad (`10` de daño) y aturde enemigos cuerpo a cuerpo (`1.5 s`). |
| **Alternar Reliquia (Item Box)** | `E` | Alterna la reliquia mostrada en el recuadro superior del HUD (estilo *Super Mario World*). |
| **Pausa** | `P` o `ESC` | Abre el menú de pausa (Reanudar, Sonido ON/OFF, Reiniciar Nivel, Menú Principal). |
| **Prólogo** | `Espacio` / `Enter` / Click • `ESC` / `Tab` | Avanza la narración/diapositiva (`SIGUIENTE >`) o salta directamente al Nivel 1-1 (`OMITIR PRÓLOGO >>`). |

### Sistema de Progresión y Salud

- **Vida Segmentada (`5` golpes):** Barra espartana de 5 segmentos con *knockback*, `1.2 s` de invulnerabilidad tras daño y reaparición limpia en la última **Estela del Logos (*Checkpoint*)** activada.
- **Coleccionables y Reliquias:** **Dracmas de oro** (puntaje), **Ánforas de Ambrosía** (restauran vida), **Planchas de Oricalco** (`3` por nivel, `6` en total en la demo), **Vellocino de Oro** y **Alas de Ícaro**.

---

## Enemigos del Mundo 1

| Enemigo | Tipo | HP | Comportamiento | Puntos |
| :--- | :--- | :---: | :--- | :---: |
| **Murciélago Bioluminiscente (`bat`)** | Aéreo | `1` | Patrulla con vuelo sinusoidal y ejecuta picadas diagonales cuando Drakon pasa por debajo. | `100` |
| **Araña Cavernaria de Coangos (`spider`)** | Terrestre | `2` | Patrulla detectando bordes/muros y realiza un brinco de embestida telegrafiado a corta distancia. | `120` |
| **Centinela de Oricalco (`sentinel`)** | Autómata a distancia | `3` | Estático; carga su cañón (`680 ms`) y dispara orbes de energía reflejables con **Parry** para desbloquear barreras y puentes. | `300` |
| **Guardián de Piedra (`guardian`)** | Autómata cuerpo a cuerpo | `4` | Patrulla corredores del Nivel 1-2 y carga estocadas con alabarda de bronce; aturdible durante `1.5 s` con **Parry**. | `350` |

---

## Stack Tecnológico

- **[Phaser 3](https://phaser.io/)** (`^3.87.0`, instalado `3.90.0`) — Motor de juego 2D con `Arcade Physics`
- **[Vite 6](https://vite.dev/)** (`^6.0.0`, instalado `6.4.6`) — Servidor de desarrollo rápido y empaquetador de producción
- **JavaScript (ES6+ Modules)** — Arquitectura modular por escenas, entidades, niveles y sistemas
- **HTML5 Canvas & Web Audio API** — Generación gráfica pixel art y síntesis de audio 16-bits

---

## Requisitos, Instalación y Ejecución

### Requisitos Previos

- **Node.js** `v18+` (verificado con Node `v24.15.0` y `npm 11.12.1`)
- Navegador web moderno de escritorio con soporte para WebGL / Canvas y Web Audio API

### Instalación de Dependencias

```bash
npm install
```

### Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo de Vite (por defecto en `http://localhost:5173`). |
| `npm run build` | Compila la aplicación para producción en la carpeta `dist/` copiando `ImagenesPrologo/`, `assets/` y generando `dist/assets/audio/manifest-probe.json`. |
| `npm run preview` | Sirve localmente el resultado de `dist/` para validar el build de producción antes de publicar. |

> **Nota de despliegue:** `vite.config.js` configura `base: './'`, por lo que el contenido generado en `dist/` funciona directamente en rutas relativas de **GitHub Pages** o empaquetado en `.zip` para **Itch.io**.

---

## Integración de Audio Personalizado

El proyecto incluye un plugin personalizado en `vite.config.js` que escanea `assets/audio/bgm/` y `assets/audio/sfx/`. Para sustituir la síntesis chiptune por grabaciones propias sin tocar código:

- **Música (`assets/audio/bgm/`):** `menu_theme.mp3`, `prologue_theme.mp3`, `level1_tayos.mp3`.
- **Efectos (`assets/audio/sfx/`):** `jump.wav`, `wall_run.wav`, `wall_jump.wav`, `spear_attack.wav`, `parry_activate.wav`, `parry_success.wav`, `parry_counter.wav`, `hurt.wav`, `enemy_hit.wav`, `collect_coin.wav`, `collect_relic.wav`, `checkpoint.wav`, `prologue_impact.wav`, `ui_click.wav`.

Consulta la guía completa en [assets/audio/README_AUDIO.md](assets/audio/README_AUDIO.md).

---

## Estructura del Proyecto

```text
.
├── index.html                        # Capas DOM (#prologue-bg-layer, #phaser-container)
├── package.json                      # Dependencias (Phaser, Vite) y scripts npm
├── package-lock.json                 # Árbol exacto de dependencias bloqueado
├── vite.config.js                    # Plugin de servicio estático y manifest-probe.json
├── README.md                         # Documentación principal del proyecto
├── game_design_document.md           # Game Design Document (GDD) completo
├── ImagenesPrologo/                  # 6 ilustraciones JPG del prólogo + PortadaJuego.gif
├── assets/
│   └── audio/
│       ├── README_AUDIO.md           # Guía de integración de BGM y SFX
│       ├── bgm/                      # Pistas de música de fondo (.mp3 / .wav / .ogg)
│       └── sfx/                      # Efectos de sonido (.wav / .mp3 / .ogg)
└── src/
    ├── main.js                       # Punto de entrada y configuración de Phaser 3
    ├── config/
    │   ├── constants.js              # Paleta, PLAYER_CONFIG, RELICS y AUDIO_MANIFEST
    │   └── prologueData.js           # Diapositivas, textos, Ken Burns y efectos del prólogo
    ├── graphics/
    │   └── PixelArtFactory.js        # Generador procedural 16-bits (Drakon, Alas, enemigos, tiles, parallax)
    ├── systems/
    │   └── SoundManager.js           # Motor de audio híbrido (externo + Web Audio 16-bits)
    ├── entities/
    │   ├── Player.js                 # Drakon: físicas, Wall Run/Jump 1 uso, lanza, Parry y Alas de Ícaro
    │   ├── Enemy.js                  # IA de murciélago, araña, centinela y guardián
    │   └── Projectile.js             # Orbes de energía y reflejo solar tras Parry
    ├── levels/
    │   ├── Level1_1Data.js           # Nivel 1-1: La Garganta de Coangos
    │   └── Level1_2Data.js           # Nivel 1-2: El Archivo Metálico
    └── scenes/
        ├── BootScene.js              # Precarga de assets y generación de PixelArtFactory
        ├── MenuScene.js              # Menú principal estilo God of War III y modal de ayuda
        ├── PrologueScene.js          # Prólogo cinematográfico de 6 pantallas
        ├── GameScene.js              # Motor de nivel dinámico, colisiones, hitstop y portales
        ├── HUDScene.js               # HUD paralelo (5 HP, Item Box, Planchas, banners y Fin de Demo)
        └── PauseScene.js             # Menú de pausa funcional
```

---

## Documentación de Diseño y Alcance

El diseño detallado (marco **MDA**, balanceo matemático de saltos, lore, paleta cromática y matriz **MoSCoW**) se encuentra en [game_design_document.md](game_design_document.md).

- **Estado actual:** Prototipo jugable completo del **Mundo 1 (Niveles 1-1 y 1-2)** con prólogo cinemático, sistema de combate con Parry, audio híbrido y pantalla de cierre de demo.
- **Expansión planificada post-demo:** Nivel 1-3 con jefe (*Gólem de Supay / Talos*), soporte para *Gamepad* y mundos posteriores (*Subsuelo de Giza* y *Volcán de Thera / Atlantis*).
