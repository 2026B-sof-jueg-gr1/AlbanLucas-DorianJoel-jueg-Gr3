<div align="center">

# ⚔️ AETERNA: EL CÓDICE DE ORICALCO

### *Plataformero 2D de Acción y Aventura en 16 Bits • Estética Bronze-Punk*

![Phaser](https://img.shields.io/badge/Phaser-3.90.0-e5a93c?style=for-the-badge&logo=javascript&logoColor=0a0d14)
![Vite](https://img.shields.io/badge/Vite-6.4.6-646cff?style=for-the-badge&logo=vite&logoColor=white)
![Pixel Art](https://img.shields.io/badge/Arte-16--Bit_Procedural-9e2a2b?style=for-the-badge)
![Audio](https://img.shields.io/badge/Audio-Web_Audio_DSP-00f5d4?style=for-the-badge)
![Deploy](https://img.shields.io/badge/GitHub_Pages-CI%2FCD-1b4332?style=for-the-badge&logo=github)

<br />

<p align="center">
  <img src="mi-primer-juego/assets/images/menu_principal.jpg" alt="Pantalla del Menú Principal de Aeterna: El Códice de Oricalco" width="840" />
</p>

*Menú principal interactivo en tiempo real: volcán en erupción, navíos griegos en llamas sobre oleaje tempestuoso, lluvia diagonal y rayos eléctricos procedurales.*

<br />

> *"Creíste que el fuego de Alejandría borraría tus culpas, Drakon. Pero el Códice recuerda cada herida... y en la oscuridad de los Tayos, tu bronce volverá a arder."*

[📖 Modo Historia](#-modo-historia-y-lore) • [🎬 Prólogo Ilustrado](#-prólogo-cinemático--galería-ilustrada) • [⚔️ Mecánicas y Combate](#️-características-y-mecánicas) • [🎮 Controles](#-controles) • [🚀 Instalación](#-requisitos-instalación-y-ejecución)

</div>

---

## 📖 Modo Historia y Lore

**Aeterna: El Códice de Oricalco** entrelaza la mitología clásica griega con los enigmas megalíticos andinos a través de una campaña centrada en la traición, el destierro temporal y la redención del guerrero espartano **Drakon**.

### El Origen de la Traición (Alejandría, 48 a.C.)
Mientras las flotas arden en el puerto de Alejandría, **Drakon**, capitán de la Guardia de Bronce, desciende al **Serapeo Oculto** bajo la Gran Biblioteca para proteger a su maestro, el sabio **Arkhon Hyperion**. Allí descubre la verdad: convencido de que la humanidad solo utiliza el conocimiento para perfeccionar la guerra, Hyperion ha sacrificado a la guardia entera con clavijas de **Oricalco** y despierta el monolito atlante del *Logos*.

Envuelto en torrentes de oro líquido, Drakon es marcado con **cicatrices ardientes de Oricalco** y arrojado siglos adelante a través de una grieta dimensional.

### El Despertar en la Cueva de los Tayos (Acto I — Mundo 1)
Drakon despierta en las profundidades de la **Cueva de los Tayos (Ecuador)**, uno de los nodos subterráneos ancestrales conectados con Giza, Alejandría y el volcán de Thera. A medida que avanza, la voz de **Arkhon Hyperion** resuena desde las **Estelas del Logos**, guiando e intentando quebrantar su voluntad mientras el guerrero reclama reliquias perdidas para detener la *Resonancia del Logos*.

- **Capítulo 1-1 — La Garganta de Coangos** (`4640 × 768 px`, `145 × 24` tiles): Cavernas húmedas bioluminiscentes habitadas por murciélagos y arañas abisales. Drakon aprende a dominar el *Wall Run & Wall Jump* de un solo uso, despierta las **Alas de Ícaro** y reclama el **Vellocino de Oro** frente al primer Centinela de Oricalco para cruzar el puente megalítico.
- **Capítulo 1-2 — El Archivo Metálico** (`5248 × 896 px`, `164 × 28` tiles): La transición desde la roca andina hacia la arquitectura geométrica de oro y bronce de la Biblioteca Subterránea. Exige precisión aérea sobre pilares suspendidos, combate táctico frente a **Guardianes de Piedra** con alabarda, un ascenso vertical de torre y el cruce por el **Gran Portal Megalítico** *(cierre de la Demo del Mundo 1)*.
- **Horizonte de la Campaña *(Expansión Planificada)*:** Descenso al **Nivel 1-3** (enfrentamiento contra el **Gólem de Supay / Talos**) y apertura de los nodos posteriores del **Subsuelo de Giza** y el **Volcán de Thera / Atlantis**.

### Protagonista y Antagonista

<div align="center">

| Drakon *(El Desterrado de Bronce)* | Drakon *(Furia de Oricalco)* | Arkhon Hyperion *(Señor del Logos)* |
| :---: | :---: | :---: |
| <img src="mi-primer-juego/assets/portraits/drakon_calm.png" alt="Retrato de Drakon Espartano" width="150" /> | <img src="mi-primer-juego/assets/portraits/drakon_fierce.png" alt="Retrato de Drakon con cicatrices de Oricalco" width="150" /> | <img src="mi-primer-juego/assets/portraits/hyperion.png" alt="Retrato de Arkhon Hyperion" width="150" /> |
| Capitán espartano de armadura dorada y penacho carmesí. Conserva la disciplina táctica de la Guardia de Bronce. | Estado desatado al ejecutar un **Parry Solar** o resistir con poca salud: su casco se agrieta y las vetas de Oricalco arden. | Antiguo sabio inmortal tras una máscara atlante dorada. Vigila cada paso de Drakon desde las Estelas del Logos. |

</div>

---

## 🎬 Prólogo Cinemático — Galería Ilustrada

Al iniciar la partida, `PrologueScene` narra los sucesos de Alejandría mediante **6 ilustraciones de alta resolución** con transiciones *crossfade*, efecto cinematográfico *Ken Burns*, partículas ambientales propias de cada escena, temblores sincronizados y cuadros de diálogo con retrato dinámico:

<table>
  <tr>
    <td width="50%" align="center">
      <img src="mi-primer-juego/ImagenesPrologo/1.%20Serapero%20Oculto.jpg" alt="Escena I: El Serapeo Oculto" width="100%" /><br />
      <strong>I • EL SERAPEO OCULTO</strong><br />
      <sub><em>Alejandría, 48 a.C. Arkhon Hyperion descifra el Códice de Oricalco bajo la custodia leal de Drakon.</em></sub>
    </td>
    <td width="50%" align="center">
      <img src="mi-primer-juego/ImagenesPrologo/2.%20Traicion%20y%20Masacre.jpg" alt="Escena II: Traición y Masacre" width="100%" /><br />
      <strong>II • TRAICIÓN Y MASACRE</strong><br />
      <sub><em>La paz se quiebra: Hyperion sacrifica a la Guardia de Bronce con clavijas de Oricalco para incendiar el templo.</em></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="mi-primer-juego/ImagenesPrologo/3.%20Confrontacion.jpg" alt="Escena III: Confrontación en las Llamas" width="100%" /><br />
      <strong>III • CONFRONTACIÓN EN LAS LLAMAS</strong><br />
      <sub><em>Entre el fuego de la Biblioteca, maestro y discípulo chocan sus visiones sobre la guerra y el dolor humano.</em></sub>
    </td>
    <td width="50%" align="center">
      <img src="mi-primer-juego/ImagenesPrologo/4.%20La%20Activaci%C3%B3n%20del%20Monolito.jpg" alt="Escena IV: La Activación del Monolito" width="100%" /><br />
      <strong>IV • LA ACTIVACIÓN DEL MONOLITO</strong><br />
      <sub><em>El Logos atlante despierta, desatando torrentes de oro líquido y relámpagos que sacuden los cimientos.</em></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="mi-primer-juego/ImagenesPrologo/5.%20La%20Explosi%C3%B3n%20y%20el%20Destierro.jpg" alt="Escena V: La Explosión y el Destierro" width="100%" /><br />
      <strong>V • LA EXPLOSIÓN Y EL DESTIERRO</strong><br />
      <sub><em>El Oricalco marca la carne del guerrero con cicatrices ardientes y lo arroja a un abismo dimensional.</em></sub>
    </td>
    <td width="50%" align="center">
      <img src="mi-primer-juego/ImagenesPrologo/6.%20El%20Despertar%20(La%20Cueva%20de%20los%20Tayos).jpg" alt="Escena VI: El Despertar en la Cueva de los Tayos" width="100%" /><br />
      <strong>VI • EL DESPERTAR — CUEVA DE LOS TAYOS</strong><br />
      <sub><em>Siglos después, en las entrañas del Ecuador, el Desterrado de Bronce abre los ojos frente a un portal agonizante.</em></sub>
    </td>
  </tr>
</table>

---

## ⚔️ Características y Mecánicas

- **Menú Principal Vivo (`MenuScene`):** Composición WebGL sobre lienzo `640 × 360 px` con volcán en erupción, 4 barcos griegos en llamas cabeceando sobre oleaje animado, lluvia diagonal, chispas incandescentes, rayos eléctricos ramificados en tiempo real y modal completo de **Cómo Jugar**.
- **HUD Espartano y Diálogos Ornamentados (`HUDScene`):**
  - **Icono superior izquierdo reactivo:** Medallón de bronce con el retrato de Drakon que cambia dinámicamente a su estado enfurecido de Oricalco al sufrir golpes, quedar con baja salud (`HP ≤ 2`) o ejecutar un *Parry*.
  - **Barra de vida continua en una sola línea:** Barra carmesí ininterrumpida con bisel dorado y estela suave de daño (sin divisiones internas).
  - **Cuadros de diálogo con retrato y greca griega:** Marco doble de Oricalco, cinta superior con paleta propia según el personaje (Drakon, Oricalco o Hyperion) y revelado *typewriter*.
  - **Item Box de Reliquias:** Recuadro superior central que muestra el **Vellocino de Oro** activo y almacena en reserva las **Alas de Ícaro**.
- **Parry del Vellocino de Oro Sincronizado (`0 ms` de Desfase):**
  - Ventana activa de `260 ms` (`4` frames de guardia) seguida de una **animación de contraataque de 8 fases (`1,128 ms` exactos)** dentro de la hoja de **40 frames** de Drakon.
  - Acoplado 1:1 con un **efecto de sonido original sintetizado mediante DSP** ([parry_vellocino_aeterna.wav](mi-primer-juego/assets/audio/sfx/parry_vellocino_aeterna.wav), `48 kHz`, `54,144` muestras = `1,128.000 ms`), libre de derechos de autor.
  - Incluye *hitstop* de `141 ms` con reloj sincronizado en tiempo real, onda expansiva solar, reflejo de proyectiles al `2.0x` de velocidad (`10` de daño) y aturdimiento cuerpo a cuerpo (`1.5 s`).
- **Plataformeo de Precisión en 16 Bits (`Player.js`):**
  - Salto de altura variable con *Coyote Time* (`100 ms`) y *Jump Buffer* (`100 ms`).
  - **Wall Run & Wall Jump de un solo uso por pared:** Permite trepar brevemente (`250 ms`) y rebotar en diagonal; solo se recarga al tocar el suelo o alcanzar una pared opuesta.
  - **Alas de Ícaro desplegables:** Ocultas en la espalda de Drakon al correr o combatir; se despliegan únicamente al mantener salto planeando en el aire (`72 px/s` de caída máxima).
- **Motor Audio Híbrido (`SoundManager.js`):** Carga automática mediante `manifest-probe.json` de cualquier archivo en `assets/audio/`, con **síntesis procedural chiptune 16-bits vía Web Audio API** como respaldo sin errores.

---

## 🎮 Controles

| Acción | Tecla(s) | Detalle |
| :--- | :--- | :--- |
| **Moverse** | `A` / `D` o `←` / `→` | Carrera atlética (`212 px/s`) con frenado firme. |
| **Saltar** | `W` / `Espacio` / `↑` | Altura variable; soltar antes corta el impulso ascendente. |
| **Wall Run & Wall Jump** | Hacia muro + `W` / `Espacio` / `↑` | **1 uso por superficie**; alterna entre paredes paralelas para escalar pozos. |
| **Planear (Alas de Ícaro)** | Mantener `W` / `Espacio` / `↑` en el aire | Despliega las alas en pleno vuelo tras conseguir la reliquia. |
| **Lanza Encadenada** | `J` o `Z` | Estocada frontal (`46 × 26 px`, daño `1`, o `2` potenciado tras Parry). Rompe urnas y derrota enemigos. |
| **Parry (Vellocino de Oro)** | `K` o `X` | Bloquea golpes cuerpo a cuerpo y devuelve orbes enemigos como **Esferas Solares de Oricalco**. |
| **Alternar Reliquia (Item Box)** | `E` | Alterna la reliquia exhibida en el recuadro superior del HUD. |
| **Pausa** | `P` o `ESC` | Reanudar, Sonido ON/OFF, Reiniciar Nivel o Volver al Menú Principal. |
| **Prólogo** | `Espacio` / `Enter` / Click • `ESC` / `Tab` | Avanza la narración/diapositiva (`SIGUIENTE >`) o salta al Nivel 1-1 (`OMITIR PRÓLOGO >>`). |

---

## 👾 Bestiario del Mundo 1

| Enemigo | Tipo | HP | Comportamiento | Puntos |
| :--- | :--- | :---: | :--- | :---: |
| **Murciélago Bioluminiscente (`bat`)** | Aéreo | `1` | Vuelo sinusoidal por cavernas; desciende en picada diagonal cuando Drakon cruza por debajo. | `100` |
| **Araña Cavernaria de Coangos (`spider`)** | Terrestre | `2` | Patrulla evitando abismos y ejecuta saltos de embestida telegrafiados a corta distancia. | `120` |
| **Centinela de Oricalco (`sentinel`)** | A distancia | `3` | Carga su cañón (`680 ms`) y dispara orbes de energía; reflejarlos con **Parry** desbloquea puentes y barreras. | `300` |
| **Guardián de Piedra (`guardian`)** | Cuerpo a cuerpo | `4` | Patrulla corredores del Nivel 1-2 y arremete con alabarda de bronce; aturdible `1.5 s` mediante **Parry**. | `350` |

---

## 🛠️ Stack Tecnológico

- **[Phaser 3](https://phaser.io/)** (`^3.87.0`, instalado `3.90.0`) — Motor 2D con `Arcade Physics` sobre lienzo virtual `640 × 360 px` (`16:9`, `pixelArt: true`)
- **[Vite 6](https://vite.dev/)** (`^6.0.0`, instalado `6.4.6`) — Servidor de desarrollo y empaquetado optimizado con plugin de manifiesto estático en `vite.config.js`
- **JavaScript (ES6+ Modules)** — Arquitectura limpia por escenas, entidades, niveles y sistemas
- **HTML5 Canvas & Web Audio API** — Generación procedural de spritesheets de 16 bits, síntesis de audio y despliegue automático en **GitHub Pages**

---

## 🚀 Requisitos, Instalación y Ejecución

### Requisitos Previos
- **Node.js** `v18+` (verificado con Node `v24.15.0` y `npm 11.12.1`)
- Navegador web moderno de escritorio con soporte WebGL / Canvas y Web Audio API

### Instalación y Ejecución Local

El código fuente de la aplicación se encuentra dentro de `mi-primer-juego/`:

```bash
cd mi-primer-juego
npm install
npm run dev
```

Abre `http://localhost:5173` en tu navegador.

### Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo de Vite (`http://localhost:5173`). |
| `npm run build` | Compila la versión de producción en `dist/`, copia `ImagenesPrologo/` y `assets/`, y genera `dist/assets/audio/manifest-probe.json`. |
| `npm run preview` | Previsualiza localmente el contenido generado en `dist/`. |

---

## 📁 Estructura del Repositorio

```text
.
├── .github/workflows/deploy.yml      # Pipeline CI/CD para despliegue automático en GitHub Pages
├── README.md                         # Portada principal del repositorio
└── mi-primer-juego/
    ├── index.html                    # Capas DOM (#prologue-bg-layer, #phaser-container)
    ├── package.json                  # Dependencias (Phaser, Vite) y scripts npm
    ├── package-lock.json             # Árbol de dependencias bloqueado
    ├── vite.config.js                # Plugin de recursos estáticos y manifest-probe.json
    ├── README.md                     # Documentación interna del proyecto
    ├── game_design_document.md       # Game Design Document (GDD) completo
    ├── ImagenesPrologo/              # 6 ilustraciones JPG del prólogo + PortadaJuego.gif
    ├── assets/
    │   ├── images/menu_principal.jpg # Captura oficial del Menú Principal
    │   ├── portraits/                # Retratos 16-bits (Drakon normal, Drakon Oricalco e Hyperion)
    │   └── audio/                    # SFX original del Parry + carpetas bgm/ y sfx/
    └── src/
        ├── main.js                   # Punto de entrada y configuración de Phaser 3
        ├── config/                   # Constantes físicas, paleta, manifiesto y datos del prólogo
        ├── graphics/                 # PixelArtFactory.js (40 frames de Drakon, Alas, enemigos y tiles)
        ├── systems/                  # SoundManager.js (audio híbrido + síntesis Web Audio)
        ├── entities/                 # Player.js, Enemy.js y Projectile.js
        ├── levels/                   # Level1_1Data.js y Level1_2Data.js
        └── scenes/                   # Boot, Menu, Prologue, Game, HUD y Pause
```

---

## 📚 Documentación Adicional

- **Game Design Document (GDD):** [mi-primer-juego/game_design_document.md](mi-primer-juego/game_design_document.md)
- **README del Módulo Juego:** [mi-primer-juego/README.md](mi-primer-juego/README.md)
- **Guía de Integración de Audio:** [mi-primer-juego/assets/audio/README_AUDIO.md](mi-primer-juego/assets/audio/README_AUDIO.md)

---

<div align="center">
  <sub>Desarrollado por <strong>Dorian Joel Albán Lucas</strong> • Ingeniería de Software — Escuela Politécnica Nacional</sub>
</div>
