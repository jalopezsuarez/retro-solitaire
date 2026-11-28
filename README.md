# Retro Solitaire — Windows 3.11 Solitaire (Klondike) Pixel-Perfect Clone

Clon **pixel-perfect** del clásico **Solitaire (`SOL.EXE` + `CARDS.DLL`) de Microsoft Windows 3.11** construido únicamente con **HTML5, CSS3 y JavaScript puro (ES5)** sin dependencias externas y 100% compatible con **iOS 12 (Safari)** y navegadores modernos de escritorio y móvil.

- **Demo en vivo (GitHub Pages)**: https://jalopezsuarez.github.io/retro-solitaire/
- **Repositorio**: https://github.com/jalopezsuarez/retro-solitaire

## Características fieles al original

- **Decoración y gestor de ventana de Windows 3.11 (`USER.EXE` / `GDI.EXE`)**:
  - Escritorio oficial gris `#C0C0C0`, marco redimensionable de `4px` (`WS_THICKFRAME`) con las 8 muescas de esquina originales, marco de seguimiento XOR ajedrezado al mover o redimensionar, barra de título `#0000A8`, caja de menú de control (`—`), botones 3D de minimizar (`▼`) y maximizar/restaurar (`▲` / `▲▼`), e icono minimizado en el escritorio.
  - Tipografía bitmap proporcional original **`System` (`VGASYS.FON`)** renderizada pixel a pixel sin suavizado borroso.
  - Cursores clásicos pixelados de Windows 3.11.
- **Cartas y reversos originales (`CARDS.DLL`, 71×96 px, 16 colores VGA)**:
  - Las 52 cartas diseñadas por Susan Kare, los 12 reversos clásicos diseñados por Leslie Kooy, el patrón de rejilla de las fundaciones vacías y los marcadores `O` / `X` del mazo.
  - **Animaciones originales de los reversos (`cdtAnimate` / MS KB Q66960)** activas en partida cronometrada:
    - **Robot**: luces parpadeantes y aguja del medidor en movimiento continuo.
    - **Castillo encantado**: murciélagos aleteando continuamente frente a la luna.
    - **Mano de póker**: el As se asoma por la manga cada 15 segundos.
    - **Playa con palmera**: el sol se pone gafas de sol y saca la lengua cada 30 segundos.
- **Animación de victoria idéntica al desensamblado de `SOL.EXE`**:
  - Cascada física carta por carta desde los Reyes hasta los Ases dejando estela persistente sobre el tapete verde (`rebote al 80%`, interrumpible con clic, toque o `Esc` mostrando el diálogo `"Deal Again?"`).
- **Menús y diálogos completos en inglés original**:
  - `Game`: `Deal (F2)`, `Undo`, `Deck...` (`Select Card Back`), `Options...` (`Draw One / Draw Three`, `Standard / Vegas / None`, `Timed game`, `Status bar`, `Outline dragging`, `Keep score`), `Exit`.
  - `Help`: `Contents (F1)` (`Solitaire Help` estilo `WINHELP.EXE` con enlaces verdes subrayados), `Search for Help on...`, `How to Use Help`, `About Solitaire...`.
- **Persistencia automática en `localStorage`**:
  - Guarda automáticamente la posición exacta de las 52 cartas, estado de `Undo`, puntuación, acumulado Vegas, tiempo transcurrido, reverso elegido, opciones y posición/tamaño/estado de la ventana al cerrar y volver a abrir.
- **Controles táctiles (iOS 12+) y de escritorio**:
  - Arrastrar y soltar cartas o columnas (con resaltado invertido `NOTSRCCOPY` del destino válido y modo `Outline dragging` XOR opcional).
  - Doble clic / doble toque para subir carta a su fundación.
  - Clic derecho / toque con 2 dedos para subir automáticamente todas las cartas elegibles.
  - Atajos clásicos: `F2` (repartir), `Ctrl+Z` / `Alt+Backspace` (deshacer), `F1` (ayuda), `F10` / `Alt+G` / `Alt+H` (menús), flechas + `Espacio`/`Enter` (cursor de teclado), `Ctrl+Alt+Shift+Clic` en mazo (robar 1 carta en modo robar 3) y `Alt+Shift+2` (victoria instantánea original de Wes Cherry).

## Ejecución

No requiere compilación ni dependencias: basta con abrir `index.html` directamente en cualquier navegador o servir el directorio con cualquier servidor estático (`python3 -m http.server 8080`).