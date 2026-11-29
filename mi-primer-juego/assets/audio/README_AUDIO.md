# Guía de Integración de Audio — Aeterna: El Códice de Oricalco

El sistema `src/systems/SoundManager.js` está preparado con **detección automática y síntesis retro de respaldo (Web Audio API 16-bits)**.

- **Si un archivo existe** en `assets/audio/bgm/` o `assets/audio/sfx/`, el juego lo carga y reproduce automáticamente con prioridad.
- **Si un archivo aún no existe**, `SoundManager` sintetiza en tiempo real un efecto o pista chiptune 16-bits sin generar errores fatales ni bloquear la carga.

---

## 1. Música de Fondo (`assets/audio/bgm/`)

Coloca tus pistas musicales en `assets/audio/bgm/` con cualquiera de estos nombres exactos (soporta `.mp3`, `.ogg` o `.wav`; por defecto busca `.mp3` primero):

| Clave Interna | Archivo Esperado en `assets/audio/bgm/` | Escena donde suena |
| :--- | :--- | :--- |
| `menu_theme` | `menu_theme.mp3` | Pantalla Principal (`MenuScene`) |
| `prologue_theme` | `prologue_theme.mp3` | Prólogo Cinemático (`PrologueScene`) |
| `level1_tayos` | `level1_tayos.mp3` | Mundo 1: Cueva de los Tayos (Niveles 1-1 y 1-2) |

---

## 2. Efectos de Sonido (`assets/audio/sfx/`)

Coloca tus efectos en `assets/audio/sfx/` respetando el nombre base que corresponda a cada acción (por defecto busca `.wav`, y también admite `.mp3` o `.ogg` si actualizas la extensión en `AUDIO_MANIFEST` de `src/config/constants.js` o usas `.wav`):

| Clave Interna | Archivo Esperado en `assets/audio/sfx/` | Acción / Evento en el Juego |
| :--- | :--- | :--- |
| `jump` | `jump.wav` | Salto normal de Drakon |
| `wall_run` | `wall_run.wav` | Fricción e impulso ascendente al correr por la pared |
| `wall_jump` | `wall_jump.wav` | Salto diagonal al impulsarse desde una pared |
| `spear_attack` | `spear_attack.wav` | Estocada frontal con la lanza encadenada |
| `parry_activate` | `parry_activate.wav` | Alzar el Vellocino de Oro (ventana activa de Parry) |
| `parry_success` | `parry_success.wav` | Impacto metálico/solar del Parry exitoso (estilo GoW II) |
| `parry_counter` | `parry_counter.wav` | Onda expansiva dorada / devolución de esfera solar |
| `hurt` | `hurt.wav` | Drakon recibe daño (pierde 1 segmento de vida) |
| `enemy_hit` | `enemy_hit.wav` | Enemigo golpeado o derrotado |
| `collect_coin` | `collect_coin.wav` | Recolectar Dracma de oro |
| `collect_relic` | `collect_relic.wav` | Recolectar Plancha de Oricalco, Ánfora de Ambrosía o Reliquia |
| `checkpoint` | `checkpoint.wav` | Activar Estela del Logos (Checkpoint) o Portal de Meta |
| `prologue_impact` | `prologue_impact.wav` | Impacto / explosión del monolito en el prólogo |
| `ui_click` | `ui_click.wav` | Navegación y clic en botones de menú y pausa |

---

## Notas Técnicas
1. No necesitas modificar código al agregar los archivos con los nombres exactos de las tablas anteriores (`menu_theme.mp3`, `jump.wav`, etc.).
2. Si deseas probar en local tras arrastrar nuevos audios, simplemente recarga el navegador (`F5`).
