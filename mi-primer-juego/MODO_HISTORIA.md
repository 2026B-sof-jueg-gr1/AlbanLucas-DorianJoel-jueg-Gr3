# Guía del Modo Historia y Contexto Narrativo
## Aeterna: El Códice de Oricalco

> **Propósito de este documento:** Servir como guía narrativa, contexto histórico-cultural y referencia de diseño para el **Modo Historia**, la evolución visual de **Drakon**, el **Prólogo Jugable en Alejandría**, el enfrentamiento contra el **Jaguar Guardián de la Cueva de los Tayos**, el encuentro con **Dédalo en Giza** (entrega de las **Alas de Ícaro** y el **Khopesh de Oricalco**) y los **Atriles Informativos** distribuidos en los niveles.
>
> **Nota de estado de implementación (`32-Bits HD`):** En la versión actual (`src/`), ya se encuentran **completamente implementados** el rediseño en **Pixel Art de 32 Bits (`1280 × 720`)**, las **3 apariencias oficiales de Drakon**, el **Prólogo Jugable Dinámico en Alejandría (`ProloguePlayableData.js`)** con la transición cinemática de los **Actos III–VI (`ImagenesPrologo/3.jpeg`–`6.jpeg`)**, los **Atriles Informativos (`[E]`)**, el **Golpe Descendente Aéreo (`Abajo + Ataque`)** y la batalla completa contra **El Jaguar Guardián de los Tayos (`JaguarBoss.js`, Nivel `1-3`)** con entrega del **Vellocino de Oro**. El encuentro con **Dédalo en el Mundo 2 (Subsuelo de Giza)** permanece como la continuación de campaña (con el Khopesh `[2]` y las Alas de Ícaro ya soportados en el motor).

---

## 1. Premisa y Conflicto Central

**Aeterna: El Códice de Oricalco** conecta un episodio real de la Antigüedad —el incendio de Alejandría en el año **48 a.C.**— con uno de los enclaves naturales y culturales más enigmáticos del Ecuador: la **Cueva de los Tayos**, en la provincia de Morona Santiago, y con los grandes centros subterráneos del mundo antiguo (**Subsuelo de Giza** y **Volcán de Thera / Atlantis**).

La historia parte de una red milenaria de **nodos subterráneos** ocultos bajo distintas regiones del planeta, concebidos por antiguos arquitectos para custodiar el conocimiento humano en planchas incorruptibles de **Oricalco**.

El erudito **Arkhon Hyperion**, convencido de que el conocimiento solo perfecciona la guerra, traiciona a sus guardianes para activar la *Resonancia del Logos* y doblegar la voluntad humana mediante el dolor compartido. Frente a él se alza su antiguo campeón, el capitán espartano **Drakon**, arrojado siglos adelante hasta las cavernas amazónicas de Ecuador, donde deberá superar las pruebas de los guardianes ancestrales, aprender de las culturas y lugares reales que recorre y forjar alianzas con figuras míticas como **Dédalo**.

---

## 2. Prólogo Jugable Dinámico (Alejandría, 48 a.C.)

> **Estado:** *Especificación de diseño por implementar* *(actualmente el prototipo ejecuta la versión cinemática ilustrada de 6 actos en `PrologueScene.js`)*.

Tras pulsar **JUGAR** en el menú principal, en lugar de limitarse a una secuencia pasiva, el jugador toma el control directo de **Drakon** en un **prólogo jugable y dinámico** ambientado en Alejandría durante el incendio del **48 a.C.**:

1. **Inicio como Soldado Espartano Inicial:** Drakon aparece con su armadura espartana intacta, **casco corintio con penacho rojo**, **capa escarlata** ondeando tras su espalda y **sin cicatrices doradas**, portando su **Lanza Encadenada**.
2. **Avance hacia la Biblioteca / Serapeo Oculto:** El jugador avanza por los pórticos en llamas y pasillos interiores de Alejandría mientras las brasas y temblores del incendio anuncian la tragedia.
3. **Los Hermanos Caídos y el Soldado Superviviente:** En el camino hacia la bóveda, Drakon descubre a sus hermanos de la **Guardia de Bronce** derrotados y atravesados por clavijas de Oricalco. Allí dialoga con un **soldado superviviente**, quien con sus últimas fuerzas le advierte de la traición de **Arkhon Hyperion**, el hallazgo de la bóveda secreta bajo la biblioteca y el incendio desatado para arrasar todo el archivo.
4. **Confrontación, Detonación del Monolito y Destierro:** Drakon irrumpirá en la cámara del monolito frente a Hyperion. La activación y detonación del *Logos* envuelve a Drakon en oro líquido, destruye su casco y capa, graba las **cicatrices luminosas de Oricalco** en su piel y lo arroja por una grieta dimensional.
5. **Transición a Ecuador (Cueva de los Tayos):** La grieta se extingue siglos después en las profundidades de la **Cueva de los Tayos**, donde Drakon despierta ya en su **Estado Base (*El Desterrado de Bronce*)**: **sin casco ni capa, con cabello oscuro visible y cicatrices doradas de Oricalco**.

### Referencia de los 6 Actos Ilustrados *(Implementados actualmente en `PrologueScene.js`)*

| Acto | Título | Momento en el Arco del Prólogo |
| :---: | :--- | :--- |
| **I** | **El Serapeo Oculto** | Alejandría, 48 a.C.: Drakon custodia la bóveda junto a la Guardia de Bronce. |
| **II** | **Traición y Masacre** | Hallazgo de los hermanos soldados caídos con clavijas de Oricalco. |
| **III** | **Confrontación en las Llamas** | Advertencia del soldado superviviente y enfrentamiento ideológico con Arkhon Hyperion. |
| **IV** | **La Activación del Monolito** | Hyperion despierta el monolito atlante del *Logos* entre torrentes de oro líquido. |
| **V** | **La Explosión y el Destierro** | El Oricalco marca el cuerpo de Drakon con cicatrices doradas y lo destierra en el tiempo. |
| **VI** | **El Despertar — Cueva de los Tayos** | Transición hacia Ecuador: el Desterrado de Bronce despierta sin casco ni capa. |

---

## 3. Evolución de Personajes y Apariencias

### 3.1 Drakon — Tres Etapas Visuales y Narrativas

| Etapa | Momento en la Historia | Apariencia Visual | Equipamiento y Habilidades Activas |
| :--- | :--- | :--- | :--- |
| **1. Soldado Espartano Inicial** *(Diseño por implementar)* | **Prólogo Jugable** *(Alejandría, 48 a.C.)* | **Casco corintio dorado con penacho rojo**, **capa escarlata**, armadura espartana intacta y **sin cicatrices doradas**. | Movimiento básico, salto y **Lanza Encadenada `[1]`** durante el avance por Alejandría y el diálogo con el soldado superviviente. |
| **2. Estado Base — El Desterrado de Bronce** | **Mundo 1 — Cueva de los Tayos** *(Niveles 1-1 y 1-2, hasta derrotar al Jefe Jaguar)* | **Sin casco ni capa**, con **cabello oscuro visible**, armadura marcada por la batalla y **cicatrices luminosas de Oricalco** en brazos y hombros. | Movimiento de precisión, salto variable, **Wall Run & Wall Jump** (1 uso/muro), **Lanza Encadenada `[1]`**, **Golpe Descendente en el Aire (`Abajo + Ataque`)** e interacción con **Atriles (`[E]`)**. |
| **3. Portador del Vellocino de Oro** *(+ Arsenal de Dédalo en Mundo 2)* | **Tras derrotar al Jaguar Guardián** *(cierre del Mundo 1 → Mundos 2 y 3)* | Conserva su silueta base de Desterrado de Bronce e incorpora **de forma visible y permanente el Vellocino de Oro** en su hombro/brazo izquierdo acorazado con reflejos áureos constantes. En el **Mundo 2**, las **Alas de Ícaro** se despliegan en su espalda únicamente al planear. | Conserva permanentemente el **Parry Solar del Vellocino de Oro (`[K]` / `[X]`)** *(sin Item Box)*. Al iniciar el **Mundo 2 (Giza)**, **Dédalo** le otorga permanentemente las **Alas de Ícaro** y el **Khopesh de Oricalco `[2]`** (alternable al instante con `[1]` / `[2]`). |

> **Regla de diseño narrativo y jugable:** No existe *Item Box* ni caja de reserva para alternar reliquias. Las reliquias pasivas/activas (**Vellocino de Oro**, **Alas de Ícaro**) permanecen siempre equipadas y operativas desde sus propios controles. La alternancia con teclas **`[1]`** y **`[2]`** se reserva exclusivamente para el **cambio táctico instantáneo de armas** (**Lanza Encadenada** vs. **Khopesh de Oricalco**).

### 3.2 Arkhon Hyperion
Sabio inmortal que vigila el ascenso de Drakon a través de las **Estelas del Logos (*Checkpoints*)**. Sus transmisiones aparecen en el cuadro de diálogo inferior con su retrato enmascarado y cinta púrpura/oro, cuestionando la obstinación humana y revelando pistas sobre la red de archivos subterráneos.

### 3.3 El Jaguar Guardián de los Tayos *(Jefe del Mundo 1 — Diseño por implementar)*
- **Identidad y Cosmovisión:** El custodio supremo de la Cueva de los Tayos es un **Jaguar sagrado** imbuido en energía ancestral y vetas doradas de Oricalco, fiel a la **cosmovisión amazónica y del pueblo Shuar**, donde el jaguar encarna la fuerza de la selva, la sabiduría espiritual y la protección de los territorios sagrados subterráneos.
- **Rol en la Historia:** Percibe en Drakon a un forastero marcado por el fuego del *Logos* y lo somete a una prueba de combate en la cámara más profunda del Archivo Metálico para juzgar si su corazón busca destruir o proteger el conocimiento.
- **Resolución y Recompensa:** Al ser derrotado, el Jaguar reconoce la disciplina y nobleza de Drakon, inclina su cabeza y **le entrega el Vellocino de Oro**. Desde ese instante, **Drakon adopta su nueva apariencia portando el Vellocino de Oro** y desbloquea permanentemente el **Parry Solar** para cruzar el portal hacia Egipto.

### 3.4 Dédalo — El Artífice Exiliado *(Aliado en Mundo 2 — Diseño por implementar)*
- **Rol en la Historia:** Al llegar al **Mundo 2 — Subsuelo de Giza (Egipto)**, Drakon encuentra a **Dédalo**, el legendario inventor griego que sobrevivió al paso de los siglos estudiando los mecanismos antiguos bajo las pirámides.
- **Entrega de Equipo Clave:** Reconociendo en Drakon las cicatrices del *Logos* y el **Vellocino de Oro** obtenido en los Tayos, Dédalo le entrega dos creaciones forjadas para sobrevivir a las cámaras abisales de Giza:
  1. **Las Alas de Ícaro:** Reliquia permanente de planeo aéreo (desplegables limpiamente detrás de su espalda sin capa al mantener salto en el aire).
  2. **El Khopesh de Oricalco (`[2]`):** Hoja curva egipcia forjada con aleación de Oricalco, que combina la artesanía de Dédalo, el metal atlante y la tradición guerrera del antiguo Egipto, ofreciendo un tajo curvo amplio complementario a la estocada lineal de la **Lanza Encadenada (`[1]`)**.

---

## 4. Estructura Narrativa por Mundos

### Prólogo Jugable: *Alejandría en Llamas (48 a.C.)* *(Por implementar)*
- Drakon en su armadura intacta de **Soldado Espartano Inicial** (casco corintio con penacho rojo, capa escarlata, sin cicatrices) avanza hacia la Gran Biblioteca, halla a sus hermanos caídos, escucha la advertencia del **soldado superviviente** sobre Hyperion y la bóveda secreta, y sufre la detonación del monolito que lo destierra a Ecuador.

### Mundo 1: *La Cueva de los Tayos (Ecuador)*
- **Capítulo 1-1 — *La Garganta de Coangos*:** Drakon despierta en su **Estado Base (*El Desterrado de Bronce*)**, sin casco ni capa, con cabello oscuro visible y cicatrices doradas. A través de los primeros **Atriles Informativos** descubre el contexto real de la Cueva de los Tayos y el Río Coangos, domina la **Lanza Encadenada**, el **Golpe Descendente Aéreo (`Abajo + Ataque`)** y el **Wall Run & Wall Jump** de un solo uso, y recibe la primera transmisión de **Arkhon Hyperion**. *(Nota: las Alas de Ícaro ya no pertenecen narrativamente al Nivel 1-1, sino al encuentro con Dédalo en el Mundo 2).*
- **Capítulo 1-2 — *El Archivo Metálico*:** Descenso a los corredores megalíticos de la Biblioteca de Oro, defendidos por Centinelas y Guardianes de Piedra, con **Atriles** que conectan la leyenda de las planchas metálicas con Alejandría, el Oricalco y la cosmovisión Shuar.
- **Clímax del Mundo 1 — *La Cámara del Jaguar* *(Por implementar)*:** Combate de 2 fases contra el **Jaguar Guardián de los Tayos** (Fase 1: acecho selvático, saltos entre pilares y rugido sísmico; Fase 2: furia de Oricalco con embestidas diagonales). Al vencerlo, el Jaguar entrega el **Vellocino de Oro**, activando la **nueva apariencia visual de Drakon** y el **Parry Solar permanente** para abrir el **Gran Portal Megalítico** hacia Giza.

### Mundo 2: *Subsuelo de Giza (Egipto)* *(Diseño de Campaña)*
- **Encuentro con Dédalo (Inicio del Mundo 2):** Al emerger del portal en las catacumbas bajo las pirámides de Giza, Drakon (portando ya el **Vellocino de Oro**) se reúne con **Dédalo**, quien le entrega las **Alas de Ícaro** y el **Khopesh de Oricalco (`[2]`)**.
- **Dinámica Narrativa y Jugable:** Los abismos monumentales de Giza exigen combinar el planeo de las **Alas de Ícaro**, el **Parry Solar**, la alternancia rápida entre **Lanza Encadenada `[1]`** y **Khopesh de Oricalco `[2]`**, y el **Golpe Descendente Aéreo** con ambas armas, junto a nuevos atriles sobre la ingeniería y mitología egipcia.

### Mundo 3: *Volcán de Thera / Atlantis* *(Proyección de Cierre)*
- Enfrentamiento definitivo contra **Arkhon Hyperion** con todo el arsenal completo (Lanza, Khopesh, Vellocino de Oro y Alas de Ícaro) para sellar la *Resonancia del Logos* y preservar la memoria libre de la humanidad.

---

## 5. Catálogo Guía de Atriles Informativos (Escenarios Reales y Mitología)

En puntos seguros de los niveles se ubican **Atriles Informativos** con los que el jugador interactúa pulsando **`[E]`** *(especificación por implementar)*. Al activarlos se despliega una ficha ilustrada con información real sobre geografía, historia, cultura ecuatoriana, Egipto antiguo y mitología clásica:

| ID | Ubicación Sugerida | Título del Atril | Eje Temático | Contenido Informativo Guía (Base Real / Mitológica) |
| :--- | :--- | :--- | :--- | :--- |
| `atril_01` | Nivel 1-1 — Zona 1 *(Inicio)* | **La Cueva de los Tayos** | Escenario Real *(Ecuador)* | Sistema cavernoso real ubicado en **Morona Santiago**, en las estribaciones amazónicas de la Cordillera del Cóndor (Ecuador). Su nombre proviene de los **tayos** (*Steatornis caripensis*), aves nocturnas que anidan en sus galerías profundas. |
| `atril_02` | Nivel 1-1 — Zona 2 *(Garganta)* | **El Río Coangos y los Guácharos** | Escenario Real *(Ecuador)* | El acceso tradicional a la cueva sigue el curso del **río Coangos** en territorio ancestral Shuar. En la oscuridad total, los tayos o guácharos se orientan mediante **ecolocalización**, emitiendo chasquidos audibles que resuenan en las bóvedas. |
| `atril_03` | Nivel 1-1 — Zona 4 *(Transición)* | **La Leyenda de la Biblioteca Metálica** | Historia y Cultura *(Ecuador)* | Entre las décadas de 1960 y 1976, la Cueva de los Tayos captó atención mundial tras los relatos sobre presuntas planchas metálicas grabadas y la expedición científica ecuatoriano-británica de 1976 —con participación de **Neil Armstrong**—, que documentó su riqueza geológica, biológica y arqueológica. |
| `atril_04` | Nivel 1-2 — Zona 1 *(Entrada)* | **El Oricalco en la Antigüedad** | Mitología e Historia Clásica | Descrito por **Platón** en su diálogo *Critias* (siglo IV a.C.), el *orichalcum* ("cobre de montaña") era un metal legendario de resplandor rojizo-dorado casi tan valioso como el oro, asociado a los templos de la mítica Atlántida y a antiguas aleaciones de bronce. |
| `atril_05` | Nivel 1-2 — Zona 2 *(Archivo)* | **Alejandría y el Serapeo** | Historia Real *(Egipto Antiguo)* | Fundada en el siglo III a.C., la **Biblioteca de Alejandría** y su templo anexo, el **Serapeo**, reunieron cientos de miles de rollos de todo el Mediterráneo. Durante la guerra civil romana en el **48 a.C.**, un incendio en el puerto marcó el inicio de la pérdida progresiva de aquel archivo universal. |
| `atril_06` | Nivel 1-2 / Antes de la Cámara del Jefe | **El Jaguar en la Cosmovisión Shuar** | Cosmovisión Real *(Amazonía)* | Para el **pueblo Shuar** y las culturas amazónicas, el **jaguar** es un ser tutelar de enorme poder espiritual, símbolo de valentía, sabiduría ancestral y equilibrio con la selva. Custodia los umbrales sagrados y pone a prueba la fortaleza interior de quien se adentra en la cueva. |
| `atril_07` | Cámara del Jaguar *(Post-Combate)* | **El Vellocino de Oro** | Mitología Griega | En la mitología griega, el **Vellocino de Oro** pertenecía al carnero alado Crisómalo y fue el objetivo de **Jasón y los Argonautas** en la Cólquide. Simboliza protección divina y poder solar; al recibirlo del Jaguar, Drakon lo integra permanentemente a su armadura. |
| `atril_08` | Mundo 2 — Inicio *(Encuentro con Dédalo)* | **Dédalo, las Alas de Ícaro y el Khopesh** | Mitología Griega e Historia de Egipto | Une el mito del artesano **Dédalo** y las **Alas de Ícaro** (símbolo del ingenio y el equilibrio frente a la desmesura) con el **khopesh**, la histórica espada-hoz de bronce del Antiguo Egipto forjada aquí con aleación de Oricalco para el descenso al Subsuelo de Giza. |
