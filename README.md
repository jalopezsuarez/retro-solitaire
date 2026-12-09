# Retro Solitaire — Escritorio Windows 3.11 Pixel-Perfect

Recreación **pixel-perfect** del escritorio de **Microsoft Windows 3.11** con **Administrador de programas, Solitario, Buscaminas, Bang! Bang!, Bloc de notas, Calculadora, Paintbrush y Reloj**, hecha solo con **HTML5, CSS3 y JavaScript puro (ES5)**, sin dependencias externas y compatible con **iOS 12 (Safari)** y navegadores modernos.

- **Demo en vivo (GitHub Pages)**: https://jalopezsuarez.github.io/retro-solitaire/
- **Repositorio**: https://github.com/jalopezsuarez/retro-solitaire

## Arquitectura (un archivo por módulo original de Windows 3.11)

| Archivo | Original | Función |
|---|---|---|
| `gdi.js` | `GDI.EXE` | Paleta VGA de 16 colores, fuente `System` (`VGASYS.FON`), marcos, botones, barras de desplazamiento y los 31 iconos originales de 32×32 |
| `user.js` | `USER.EXE` / `TASKMAN.EXE` / `WINHELP.EXE` | Gestor de ventanas multiventana, modo `Zoom 2x` independiente por aplicación, orden Z (`Always on Top`), iconos minimizados, menús, diálogos, Lista de tareas, Ayuda y portapapeles compartido |
| `cards.js` | `CARDS.DLL` | Las 52 cartas y los 12 reversos animados originales |
| `progman.js` | `PROGMAN.EXE` | Administrador de programas MDI con los grupos `Main`, `Accessories`, `Games` y `StartUp` |
| `sol.js` | `SOL.EXE` | Solitario Klondike con la animación original de victoria |
| `winmine.js` | `WINMINE.EXE` | Buscaminas con los mapas de bits originales (`blocks.bmp`, `button.bmp`, `led.bmp`) |
| `bangbang.js` | `BANGBANG.EXE` | Clásico juego de artillería de David B. Lutton II (1990) con sus sprites originales VGA, modo contra la máquina (`vs. Computer`: `Novice` / `Skilled` / `Ace`), viento, cráteres (`Divots`), archivos `.SAV` y `Zoom 2x` |
| `notepad.js` | `NOTEPAD.EXE` | Bloc de notas: `Word Wrap`, Buscar, Hora/Fecha (`F5`), `.LOG`, Deshacer, Cortar/Copiar/Pegar y archivos virtuales en `C:\WINDOWS` |
| `calc.js` | `CALC.EXE` | Calculadora estándar y científica (teclas blancas con bordes de color al estilo de 3.11): Hex/Dec/Oct/Bin, trigonometría y cuadro de estadísticas |
| `pbrush.js` | `PBRUSH.EXE` | Paintbrush con las 18 herramientas originales, 8 grosores, paleta de 28 colores (`Edit Colors`), `Brush Shapes`, `Fat-Bits` (`Zoom In` 8×), recortes `Pick`/`Scissors` con barrido `Shift` y archivos `.BMP` en `C:\WINDOWS` |
| `clock.js` | `CLOCK.EXE` | Reloj analógico (manecillas 3D color turquesa y segundero) y digital (paneles 3D hundidos y `Set Font...`), modo sin título (`No Title`), `Always on Top` e icono minimizado animado en tiempo real |

## Características

- Cada aplicación tiene su propia ventana, su propio icono al minimizarse y su estado guardado en `localStorage`.
- **Modo `Zoom 2x` estandarizado por aplicación** (por defecto `1x`): disponible siempre en su propia sección justo encima de `About` en todas las aplicaciones y recordado de forma independiente en `localStorage`.
- Marco redimensionable `WS_THICKFRAME`, modo sin barra de título (`No Title` del Reloj) y marco de diálogo `WS_DLGFRAME` (Calculadora), con contorno de seguimiento XOR al mover o redimensionar.
- Portapapeles compartido entre aplicaciones (por ejemplo, copiar un resultado de la Calculadora y pegarlo en el Bloc de notas).
- Controles táctiles (iOS 12+) y atajos de teclado clásicos (`Alt+F4`, `Alt+Espacio`, `F10`, `Ctrl+Esc` para la Lista de tareas).
- `Exit Windows` reinicia la sesión en el Administrador de programas.

### Solitario (`SOL.EXE` + `CARDS.DLL`)

- Cartas de Susan Kare y reversos de Leslie Kooy con sus animaciones originales (robot, castillo, mano de póker, playa).
- Cascada de victoria idéntica a la original, opciones `Draw One/Three`, `Standard/Vegas/None`, `Timed game`, `Outline dragging`, deshacer y atajos (`F2`, `Ctrl+Z`, `Alt+Shift+2`).

### Bang! Bang! (`BANGBANG.EXE`)

- Mapas de bits originales en 16 colores VGA (cañones, banderas dinámicas según el viento, sol, nubes, pájaros, `Bang!`, `Kaboom!` y `Rubble`).
- **Modo contra la máquina (`vs. Computer`)** con IA de artillería por horquillado y 3 niveles de habilidad (`Novice`, `Skilled`, `Ace`), además del duelo clásico de 2 jugadores y el modo práctica `1 Player`.
- Física balística fiel al ejecutable original de 1990: apantallamiento del viento tras la montaña, cráteres (`Divots`), precisión configurable (`Fine`, `Medium`, `Coarse`), guardado/recuperación de partidas `.SAV`, sonido opcional y soporte completo de `Zoom 2x` (tanto en el campo de batalla como en el panel `Cannon Fire Control`).

## Ejecución

No necesita compilación ni dependencias. Basta con abrir `index.html` en cualquier navegador o servir la carpeta con un servidor estático (`python3 -m http.server 8080`).