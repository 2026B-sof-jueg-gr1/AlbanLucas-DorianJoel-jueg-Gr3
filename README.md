# Aeterna: El Códice de Oricalco

Plataformero 2D de acción y aventura (*Action-Platformer*) en **Pixel Art de 16 bits** con estética **Bronze-Punk**, desarrollado con **Phaser 3** y **Vite 6**.

> **Autor:** Dorian Joel Albán Lucas  
> **Contexto:** Proyecto Universitario — Ingeniería de Software (Escuela Politécnica Nacional)  
> **Plataforma objetivo:** Web (HTML5 para navegadores de escritorio con teclado y ratón, desplegado automáticamente en **GitHub Pages** mediante GitHub Actions)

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

---

## Instalación y Ejecución Local

El código fuente del proyecto se encuentra dentro del directorio `mi-primer-juego/`:

```bash
cd mi-primer-juego
npm install
npm run dev
```

Para compilar la versión de producción:

```bash
cd mi-primer-juego
npm run build
```

---

## Documentación Adicional

- **Game Design Document (GDD):** [mi-primer-juego/game_design_document.md](mi-primer-juego/game_design_document.md)
- **README del Proyecto:** [mi-primer-juego/README.md](mi-primer-juego/README.md)
- **Guía de Audio Híbrido:** [mi-primer-juego/assets/audio/README_AUDIO.md](mi-primer-juego/assets/audio/README_AUDIO.md)
