/*
 * Windows 3.11 Paintbrush (PBRUSH.EXE)
 * Pixel-perfect clone of ZSoft / Microsoft Windows 3.11 Paintbrush:
 * 18-tool 2x9 Toolbox (Scissors, Pick, Airbrush, Text 'abc', Color Eraser, Eraser,
 * Paint Roller, Brush, Curve, Line, Box, Filled Box, Rounded Box, Filled Rounded Box,
 * Circle/Ellipse, Filled Circle/Ellipse, Polygon, Filled Polygon), 8-level Line Size box,
 * 28-color Palette with Foreground/Background indicator & Edit Colors RGB mixer,
 * 6 Brush Shapes, Fat-Bits Zoom In (8x pixel grid + 1:1 corner preview), View Picture,
 * Cursor Position readout, Cutout transparency/sweep/flip/invert/tilt/shrink+grow,
 * Text tool with Bold/Italic/Underline/Outline/Shadow, and C:\WINDOWS .BMP filesystem.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var STATE_KEY = 'win311_pbrush_state_v1';
  var FS_KEY = 'win311_pbrush_fs_v1';

  var DEFAULT_BMP_W = 464;
  var DEFAULT_BMP_H = 304;

  var LINE_SIZES = [1, 2, 3, 4, 5, 6, 7, 8];

  var DEFAULT_PALETTE = [
    // Top row (14 swatches)
    '#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080',
    '#800080', '#808040', '#004040', '#0080ff', '#004080', '#8000ff', '#804000',
    // Bottom row (14 swatches)
    '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff',
    '#ff00ff', '#ffff80', '#00ff80', '#80ffff', '#8080ff', '#ff0080', '#ff8040'
  ];

  // Exact 2x9 Windows 3.11 PBRUSH.EXE tool order
  var TOOL_IDS = [
    'scissors',     'pick',
    'airbrush',     'text',
    'color_eraser', 'eraser',
    'roller',       'brush',
    'curve',        'line',
    'box',          'fbox',
    'rbox',         'frbox',
    'ellipse',      'fellipse',
    'poly',         'fpoly'
  ];

  // Authentic 16x16 pixel-art tool icons (note 'abc' for Win 3.11 Paintbrush Text tool!)
  var TOOL_GRIDS = {
    scissors: [
      '..#.#.#.........',
      '.#.....#........',
      '#......#........',
      '.#....#...##.##.',
      '..#.#.....##.##.',
      '...........###..',
      '...........###..',
      '..........##.##.',
      '.........##...##',
      '........##....##',
      '.......###...###',
      '......#..#..#..#',
      '......#..#..#..#',
      '.......##....##.',
      '................',
      '................'
    ],
    pick: [
      '................',
      '.##.##.##.##.##.',
      '.#............#.',
      '................',
      '.#............#.',
      '.#............#.',
      '................',
      '.#............#.',
      '.#............#.',
      '................',
      '.#............#.',
      '.#............#.',
      '................',
      '.#............#.',
      '.##.##.##.##.##.',
      '................'
    ],
    airbrush: [
      '..#.#...........',
      '.#.#.#...###....',
      '..#.#.....#.....',
      '.#.#....#####...',
      '.......##WWW##..',
      '.......#WWWWW#..',
      '.......#######..',
      '.......#CCCCC#..',
      '.......#CCCCC#..',
      '.......#CCCCC#..',
      '.......#CCCCC#..',
      '.......#CCCCC#..',
      '.......#######..',
      '................',
      '................',
      '................'
    ],
    text: [
      '................',
      '......##........',
      '......#.........',
      '......#.........',
      '.###..###...###.',
      '....#.#..#.#...#',
      '.####.#..#.#....',
      '#...#.#..#.#....',
      '#...#.#..#.#...#',
      '.####.###...###.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    color_eraser: [
      '.R.Y.B..........',
      '..R.Y...######..',
      '.B.G...#WWWWWW#.',
      '......#WWWWWW##.',
      '.....#WWWWWW#g#.',
      '....#WWWWWW#gg#.',
      '...########gg#..',
      '...#WWWWWW#g#...',
      '...#WWWWWW##....',
      '...########.....',
      '................',
      '..W..W..W..W....',
      '...W..W..W......',
      '................',
      '................',
      '................'
    ],
    eraser: [
      '................',
      '................',
      '........######..',
      '.......#WWWWWW#.',
      '......#WWWWWW##.',
      '.....#WWWWWW#g#.',
      '....#WWWWWW#gg#.',
      '...########gg#..',
      '...#WWWWWW#g#...',
      '...#WWWWWW##....',
      '...########.....',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    roller: [
      '....########....',
      '...#CCCCCCCC#...',
      '...#CCCCCCCC##..',
      '....########.#..',
      '..CC.........#..',
      '.CCC.....#####..',
      '.CC......#......',
      '.C......###.....',
      '........###.....',
      '........###.....',
      '........###.....',
      '........###.....',
      '.........#......',
      '................',
      '................',
      '................'
    ],
    brush: [
      '.......###......',
      '.......###......',
      '.......###......',
      '.......###......',
      '.......###......',
      '......#####.....',
      '.....#######....',
      '.....#WWWWW#....',
      '.....#######....',
      '.....#######....',
      '....#########...',
      '....##.#.#.##...',
      '...###.#.#.###..',
      '...##.#.#.#.##..',
      '................',
      '................'
    ],
    curve: [
      '................',
      '..........####..',
      '........##......',
      '.......#........',
      '.......#........',
      '.......#........',
      '........#.......',
      '.........#......',
      '..........#.....',
      '..........#.....',
      '..........#.....',
      '.........#......',
      '.......##.......',
      '...####.........',
      '................',
      '................'
    ],
    line: [
      '................',
      '..#.............',
      '...#............',
      '....#...........',
      '.....#..........',
      '......#.........',
      '.......#........',
      '........#.......',
      '.........#......',
      '..........#.....',
      '...........#....',
      '............#...',
      '.............#..',
      '..............#.',
      '................',
      '................'
    ],
    box: [
      '................',
      '................',
      '.##############.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.##############.',
      '................',
      '................',
      '................'
    ],
    fbox: [
      '................',
      '................',
      '.##############.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.##############.',
      '................',
      '................',
      '................'
    ],
    rbox: [
      '................',
      '................',
      '...##########...',
      '..#..........#..',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '..#..........#..',
      '...##########...',
      '................',
      '................',
      '................'
    ],
    frbox: [
      '................',
      '................',
      '...##########...',
      '..#gggggggggg#..',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '..#gggggggggg#..',
      '...##########...',
      '................',
      '................',
      '................'
    ],
    ellipse: [
      '................',
      '................',
      '.....######.....',
      '...##......##...',
      '..#..........#..',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '..#..........#..',
      '...##......##...',
      '.....######.....',
      '................',
      '................',
      '................'
    ],
    fellipse: [
      '................',
      '................',
      '.....######.....',
      '...##gggggg##...',
      '..#gggggggggg#..',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '..#gggggggggg#..',
      '...##gggggg##...',
      '.....######.....',
      '................',
      '................',
      '................'
    ],
    poly: [
      '................',
      '.....#######....',
      '....#......#....',
      '...#......#.....',
      '..#......#......',
      '.#.......######.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.#............#.',
      '.##############.',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    fpoly: [
      '................',
      '.....#######....',
      '....#gggggg#....',
      '...#gggggg#.....',
      '..#gggggg#......',
      '.#ggggggg######.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.#gggggggggggg#.',
      '.##############.',
      '................',
      '................',
      '................',
      '................',
      '................'
    ]
  };

  var BRUSH_SHAPES = ['square', 'circle', 'slash', 'backslash', 'vert', 'horiz'];

  var toolSprites = {};

  var state = {
    fileName: '',
    dirty: false,
    bmpW: DEFAULT_BMP_W,
    bmpH: DEFAULT_BMP_H,
    isMono: false,
    tool: 'brush',
    brushShape: 'square',
    lineSizeIdx: 0, // 0..7 -> LINE_SIZES[idx]
    palette: DEFAULT_PALETTE.slice(),
    fgIdx: 0,       // Black (#000000)
    bgIdx: 14,      // White (#ffffff)
    fgColor: '#000000',
    bgColor: '#ffffff',
    scrollX: 0,
    scrollY: 0,
    showTools: true,
    showPalette: true,
    showCursorPos: false,
    zoomMode: 'normal', // 'normal' | 'pick_zoom' | 'fatbits' | 'view_pic'
    fatX: 0,
    fatY: 0,
    fatScale: 8,
    textBold: false,
    textItalic: false,
    textUnderline: false,
    textOutline: false,
    textShadow: false,
    textScale: 1
  };

  // Offscreen drawing bitmap + preview + undo + internal cutout clipboard
  var bmpCanvas = null;
  var bmpCtx = null;
  var previewCanvas = null;
  var previewCtx = null;
  var hasPreview = false;
  var undoImageData = null;
  var cutoutClip = null; // { canvas, w, h }

  // Virtual C:\WINDOWS\*.BMP filesystem
  var bmpFs = {};

  // Active interaction states
  var pointerPos = { x: 0, y: 0, inCanvas: false };
  var activeStroke = null;
  var curveState = null; // { step: 1|2|3, x0, y0, x3, y3, x1, y1, x2, y2, fg, size, dragging }
  var polyState = null;  // { filled: bool, pts: [{x,y}], curPt: {x,y}, fg, bg, size, dragging, lastClick }
  var cutout = null;     // { x, y, w, h, origX, origY, canvas, maskPts, lifted, dragging, dragDX, dragDY, transparent, shrinkGrow }
  var textEntry = null;  // { x, y, lines: [''], color }

  var sbDrag = null;     // { axis: 'h'|'v', part, startPos, startVal }
  var lastToolTap = { id: '', time: 0 };
  var lastSwatchTap = { idx: -1, time: 0 };

  var uiLayout = {
    clientRect: { x: 0, y: 0, w: 540, h: 336 },
    toolRects: [],
    lineSizeRect: null,
    lineRows: [],
    colorIndRect: null,
    swatchRects: [],
    viewFrameRect: { x: 0, y: 0, w: 400, h: 260 },
    canvasViewRect: { x: 0, y: 0, w: 400, h: 260 },
    hBar: null,
    vBar: null,
    maxScrollX: 0,
    maxScrollY: 0,
    fatThumbRect: null
  };

  var HELP_TOPICS = {
    contents: {
      heading: 'Paintbrush Help Index',
      rows: [
        'Use Paintbrush to create and edit color or black-and-',
        'white bitmapped illustrations (.BMP files).',
        '',
        { label: 'Using the 18 Drawing & Painting Tools', link: 'tools' },
        { label: 'Foreground & Background Colors', link: 'colors' },
        { label: 'Working with Cutouts (Pick & Scissors)', link: 'cutouts' },
        { label: 'Zoom In (Fat-Bits) & Keyboard Shortcuts', link: 'zoom' }
      ]
    },
    search: {
      heading: 'Search Paintbrush Help:',
      rows: [
        'Select a topic below:',
        '',
        { label: 'Drawing Tools, Line Size & Brush Shapes', link: 'tools' },
        { label: 'Foreground (Left) vs. Background (Right) Color', link: 'colors' },
        { label: 'Cutouts: Transparent/Opaque Move, Sweep & Flip', link: 'cutouts' },
        { label: 'Zoom In (Ctrl+N), Zoom Out (Ctrl+O) & Shortcuts', link: 'zoom' }
      ]
    },
    tools: {
      heading: 'Paintbrush Tools & Shapes',
      rows: [
        '- Brush / Airbrush / Paint Roller / Line / Curve:',
        '  Paint with selected Foreground (Left) or Background',
        '  (Right) color at the current Line Size.',
        '- Double-click Brush to choose from 6 Brush Shapes;',
        '  double-click Eraser to clear the entire image.',
        '- Filled Shapes fill with Foreground color and draw',
        '  their border in the selected Background color!',
        '- Color Eraser replaces Foreground with Background.',
        '',
        { label: 'Back to Paintbrush Help Index', link: 'contents' }
      ]
    },
    colors: {
      heading: 'Selecting & Editing Colors',
      rows: [
        '- Left-click any palette swatch to set the inner',
        '  Foreground / Fill color.',
        '- Right-click (or Ctrl+click) any swatch to set the',
        '  outer Background / Border color.',
        '- Double-click any swatch (or choose Edit Colors on',
        '  the Options menu) to mix custom RGB colors.',
        '',
        { label: 'Back to Paintbrush Help Index', link: 'contents' }
      ]
    },
    cutouts: {
      heading: 'Cutouts (Pick & Scissors)',
      rows: [
        '- Drag with Pick (rectangle) or Scissors (freeform)',
        '  to define a cutout.',
        '- Left-drag moves transparently (Background color',
        '  pixels are see-through); Right-drag moves opaquely.',
        '- Hold Shift while dragging to sweep a trail of',
        '  copies; hold Ctrl on initial drag to copy.',
        '- Use the Pick menu to Flip, Invert, Tilt, or Clear.',
        '',
        { label: 'Back to Paintbrush Help Index', link: 'contents' }
      ]
    },
    zoom: {
      heading: 'Zoom In & Keyboard Shortcuts',
      rows: [
        'Ctrl+N: Zoom In (click target box to edit pixels',
        '        with a live 1:1 preview in the corner)',
        'Ctrl+O: Zoom Out        Ctrl+P: View Picture',
        'Ctrl+Z: Undo            Ctrl+X/C/V: Cut/Copy/Paste',
        'Ctrl+B/I/U: Bold / Italic / Underline Text',
        'Shift + Line/Box/Ellipse: Constrain 45 deg / Square',
        '',
        { label: 'Back to Paintbrush Help Index', link: 'contents' }
      ]
    }
  };

  function requestRedraw() {
    if (window.USER) window.USER.requestRedraw();
  }

  function hexToRgb(hex) {
    var h = String(hex || '#000000');
    return {
      r: parseInt(h.slice(1, 3), 16) || 0,
      g: parseInt(h.slice(3, 5), 16) || 0,
      b: parseInt(h.slice(5, 7), 16) || 0
    };
  }

  function rgbToHex(r, g, b) {
    function h2(v) {
      var s = Math.max(0, Math.min(255, v | 0)).toString(16);
      return s.length < 2 ? ('0' + s) : s;
    }
    return '#' + h2(r) + h2(g) + h2(b);
  }

  function getLineSize() {
    return LINE_SIZES[state.lineSizeIdx] || 1;
  }

  // =========================================================================
  // 1. BITMAP BUFFER, BUILT-IN WINDOWS 3.11 .BMP ART & PERSISTENCE
  // =========================================================================

  function ensureBitmaps(w, h, clearCol) {
    var G = window.GDI;
    state.bmpW = Math.max(16, Math.min(1024, w | 0));
    state.bmpH = Math.max(16, Math.min(1024, h | 0));
    if (!bmpCanvas) {
      bmpCanvas = G.makeCanvas(state.bmpW, state.bmpH);
      bmpCtx = bmpCanvas.getContext('2d');
      previewCanvas = G.makeCanvas(state.bmpW, state.bmpH);
      previewCtx = previewCanvas.getContext('2d');
    } else if (bmpCanvas.width !== state.bmpW || bmpCanvas.height !== state.bmpH) {
      var old = G.makeCanvas(bmpCanvas.width, bmpCanvas.height);
      old.getContext('2d').drawImage(bmpCanvas, 0, 0);
      bmpCanvas.width = state.bmpW;
      bmpCanvas.height = state.bmpH;
      previewCanvas.width = state.bmpW;
      previewCanvas.height = state.bmpH;
      bmpCtx.fillStyle = clearCol || state.bgColor;
      bmpCtx.fillRect(0, 0, state.bmpW, state.bmpH);
      bmpCtx.drawImage(old, 0, 0);
      return;
    }
    if (clearCol) {
      bmpCtx.fillStyle = clearCol;
      bmpCtx.fillRect(0, 0, state.bmpW, state.bmpH);
    }
  }

  function buildClassicSampleBmps() {
    var G = window.GDI;
    function makePatternBmp(w, h, painter) {
      var c = G.makeCanvas(w, h);
      var cx = c.getContext('2d');
      cx.imageSmoothingEnabled = false;
      painter(cx, w, h);
      try { return c.toDataURL('image/png'); } catch (e) { return ''; }
    }

    // Classic Windows 3.11 TARTAN.BMP plaid weave
    bmpFs['TARTAN.BMP'] = makePatternBmp(160, 120, function (c, w, h) {
      c.fillStyle = '#800000';
      c.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 32) {
        c.fillStyle = '#000000';
        c.fillRect(0, y + 8, w, 6);
        c.fillStyle = '#ff0000';
        c.fillRect(0, y + 18, w, 4);
        c.fillStyle = '#ffff00';
        c.fillRect(0, y + 26, w, 1);
      }
      for (var x = 0; x < w; x += 32) {
        c.fillStyle = '#000000';
        for (var py = 0; py < h; py += 2) {
          c.fillRect(x + 8 + (py & 1), py, 6, 1);
        }
        c.fillStyle = '#ff0000';
        c.fillRect(x + 18, 0, 3, h);
        c.fillStyle = '#ffff00';
        c.fillRect(x + 26, 0, 1, h);
      }
    });

    // Classic Windows 3.11 ARCHES.BMP aqueduct stone brickwork
    bmpFs['ARCHES.BMP'] = makePatternBmp(160, 120, function (c, w, h) {
      c.fillStyle = '#c0c0c0';
      c.fillRect(0, 0, w, h);
      for (var ay = 0; ay < h; ay += 40) {
        c.fillStyle = '#808080';
        c.fillRect(0, ay, w, 3);
        c.fillStyle = '#ffffff';
        c.fillRect(0, ay + 3, w, 1);
        for (var ax = 0; ax < w; ax += 40) {
          c.fillStyle = '#000000';
          c.fillRect(ax + 8, ay + 14, 24, 26);
          c.fillStyle = '#808080';
          c.fillRect(ax + 10, ay + 12, 20, 4);
          c.fillStyle = '#800000';
          c.fillRect(ax + 12, ay + 16, 16, 24);
          c.fillStyle = '#ffffff';
          c.fillRect(ax + 7, ay + 14, 1, 26);
        }
      }
    });

    // Classic Windows 3.11 CHITZ.BMP stepped pyramid geometric motif
    bmpFs['CHITZ.BMP'] = makePatternBmp(160, 120, function (c, w, h) {
      c.fillStyle = '#008080';
      c.fillRect(0, 0, w, h);
      for (var cy = 0; cy < h; cy += 40) {
        for (var cx = 0; cx < w; cx += 40) {
          for (var s = 0; s < 4; s++) {
            var pad = s * 4 + 2;
            c.fillStyle = (s & 1) ? '#000080' : '#c0c0c0';
            c.fillRect(cx + pad, cy + pad, 40 - pad * 2, 40 - pad * 2);
            G.drawBevel(c, cx + pad, cy + pad, 40 - pad * 2, 40 - pad * 2, 1, true, '#ffffff', '#000000');
          }
        }
      }
    });

    // Classic Windows 3.11 MARBLE.BMP dithered stone veins
    bmpFs['MARBLE.BMP'] = makePatternBmp(160, 120, function (c, w, h) {
      c.fillStyle = '#000080';
      c.fillRect(0, 0, w, h);
      var seed = 12345;
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          seed = (seed * 1103515245 + 12345) & 0x7fffffff;
          var v = Math.sin(x * 0.09 + Math.sin(y * 0.08) * 2.4) + ((seed & 255) / 255) * 0.5;
          if (v > 1.12) {
            c.fillStyle = '#ffffff';
            c.fillRect(x, y, 1, 1);
          } else if (v > 0.72) {
            c.fillStyle = '#c0c0c0';
            c.fillRect(x, y, 1, 1);
          } else if (v > 0.25) {
            c.fillStyle = '#008080';
            c.fillRect(x, y, 1, 1);
          }
        }
      }
    });
  }

  function loadFs() {
    bmpFs = {};
    buildClassicSampleBmps();
    try {
      var raw = window.localStorage.getItem(FS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (var k in parsed) {
            if (parsed.hasOwnProperty(k) && typeof parsed[k] === 'string') {
              bmpFs[k.toUpperCase()] = parsed[k];
            }
          }
        }
      }
    } catch (e) {}
  }

  function saveFs() {
    try {
      window.localStorage.setItem(FS_KEY, JSON.stringify(bmpFs));
    } catch (e) {}
  }

  function saveAppState() {
    try {
      var dataUrl = '';
      try {
        if (bmpCanvas) dataUrl = bmpCanvas.toDataURL('image/png');
      } catch (e2) {}
      window.localStorage.setItem(STATE_KEY, JSON.stringify({
        v: 1,
        fileName: state.fileName,
        dirty: state.dirty,
        bmpW: state.bmpW,
        bmpH: state.bmpH,
        isMono: state.isMono,
        tool: state.tool,
        brushShape: state.brushShape,
        lineSizeIdx: state.lineSizeIdx,
        palette: state.palette,
        fgIdx: state.fgIdx,
        bgIdx: state.bgIdx,
        fgColor: state.fgColor,
        bgColor: state.bgColor,
        showTools: state.showTools,
        showPalette: state.showPalette,
        showCursorPos: state.showCursorPos,
        textBold: state.textBold,
        textItalic: state.textItalic,
        textUnderline: state.textUnderline,
        textOutline: state.textOutline,
        textShadow: state.textShadow,
        textScale: state.textScale,
        bmpData: dataUrl
      }));
    } catch (e) {}
  }

  function loadAppState() {
    try {
      var raw = window.localStorage.getItem(STATE_KEY);
      if (!raw) return false;
      var p = JSON.parse(raw);
      if (!p || p.v !== 1) return false;
      state.fileName = typeof p.fileName === 'string' ? p.fileName : '';
      state.dirty = !!p.dirty;
      state.bmpW = Math.max(16, Math.min(1024, p.bmpW | 0 || DEFAULT_BMP_W));
      state.bmpH = Math.max(16, Math.min(1024, p.bmpH | 0 || DEFAULT_BMP_H));
      state.isMono = !!p.isMono;
      if (TOOL_IDS.indexOf(p.tool) !== -1) state.tool = p.tool;
      if (BRUSH_SHAPES.indexOf(p.brushShape) !== -1) state.brushShape = p.brushShape;
      state.lineSizeIdx = Math.max(0, Math.min(7, p.lineSizeIdx | 0));
      if (Array.isArray(p.palette) && p.palette.length === 28) state.palette = p.palette.slice();
      state.fgIdx = Math.max(0, Math.min(27, p.fgIdx | 0));
      state.bgIdx = Math.max(0, Math.min(27, p.bgIdx === undefined ? 14 : (p.bgIdx | 0)));
      state.fgColor = p.fgColor || state.palette[state.fgIdx];
      state.bgColor = p.bgColor || state.palette[state.bgIdx];
      state.showTools = p.showTools !== false;
      state.showPalette = p.showPalette !== false;
      state.showCursorPos = !!p.showCursorPos;
      state.textBold = !!p.textBold;
      state.textItalic = !!p.textItalic;
      state.textUnderline = !!p.textUnderline;
      state.textOutline = !!p.textOutline;
      state.textShadow = !!p.textShadow;
      state.textScale = Math.max(1, Math.min(3, p.textScale | 0 || 1));

      ensureBitmaps(state.bmpW, state.bmpH, '#ffffff');
      if (p.bmpData && p.bmpData.indexOf('data:image') === 0) {
        var img = new Image();
        img.onload = function () {
          bmpCtx.drawImage(img, 0, 0);
          requestRedraw();
        };
        img.src = p.bmpData;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function recordUndo() {
    if (!bmpCtx) return;
    undoImageData = bmpCtx.getImageData(0, 0, state.bmpW, state.bmpH);
  }

  function performUndo() {
    commitTransientToolState(false);
    if (!undoImageData || !bmpCtx) return;
    var cur = bmpCtx.getImageData(0, 0, state.bmpW, state.bmpH);
    if (undoImageData.width !== state.bmpW || undoImageData.height !== state.bmpH) {
      ensureBitmaps(undoImageData.width, undoImageData.height, '#ffffff');
    }
    bmpCtx.putImageData(undoImageData, 0, 0);
    undoImageData = cur;
    state.dirty = true;
    saveAppState();
    requestRedraw();
  }

  // =========================================================================
  // 2. INTEGER PIXEL DRAWING PRIMITIVES (NO ANTI-ALIASING)
  // =========================================================================

  function clearPreview() {
    if (hasPreview && previewCtx) {
      previewCtx.clearRect(0, 0, state.bmpW, state.bmpH);
      hasPreview = false;
    }
  }

  function stampBrushNib(targetCtx, cx, cy, size, shape, color) {
    cx |= 0; cy |= 0;
    targetCtx.fillStyle = color;
    if (size <= 1) {
      targetCtx.fillRect(cx, cy, 1, 1);
      return;
    }
    var half = size >> 1;
    var i;
    if (shape === 'square') {
      targetCtx.fillRect(cx - half, cy - half, size, size);
    } else if (shape === 'circle') {
      var r = (size - 1) * 0.5;
      var r2 = r * r + 0.25;
      for (var dy = 0; dy < size; dy++) {
        var yy = dy - r;
        for (var dx = 0; dx < size; dx++) {
          var xx = dx - r;
          if (xx * xx + yy * yy <= r2) {
            targetCtx.fillRect(cx - half + dx, cy - half + dy, 1, 1);
          }
        }
      }
    } else if (shape === 'slash') {
      for (i = 0; i < size; i++) {
        targetCtx.fillRect(cx - half + i, cy + half - i, 1, 1);
        if (size >= 4 && i + 1 < size) targetCtx.fillRect(cx - half + i + 1, cy + half - i, 1, 1);
      }
    } else if (shape === 'backslash') {
      for (i = 0; i < size; i++) {
        targetCtx.fillRect(cx - half + i, cy - half + i, 1, 1);
        if (size >= 4 && i + 1 < size) targetCtx.fillRect(cx - half + i + 1, cy - half + i, 1, 1);
      }
    } else if (shape === 'vert') {
      targetCtx.fillRect(cx, cy - half, Math.max(1, size >> 2), size);
    } else if (shape === 'horiz') {
      targetCtx.fillRect(cx - half, cy, size, Math.max(1, size >> 2));
    }
  }

  function drawLineWithNib(targetCtx, x0, y0, x1, y1, size, shape, color) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    var dx = Math.abs(x1 - x0);
    var sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0);
    var sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    while (true) {
      stampBrushNib(targetCtx, x0, y0, size, shape, color);
      if (x0 === x1 && y0 === y1) break;
      var e2 = err * 2;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  function constrainLineEnd(x0, y0, x1, y1) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var adx = Math.abs(dx);
    var ady = Math.abs(dy);
    if (adx > ady * 2) return { x: x1, y: y0 };
    if (ady > adx * 2) return { x: x0, y: y1 };
    var d = Math.max(adx, ady);
    return { x: x0 + (dx < 0 ? -d : d), y: y0 + (dy < 0 ? -d : d) };
  }

  function constrainSquareEnd(x0, y0, x1, y1) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var d = Math.max(Math.abs(dx), Math.abs(dy));
    return { x: x0 + (dx < 0 ? -d : d), y: y0 + (dy < 0 ? -d : d) };
  }

  function drawRectPrimitive(targetCtx, x0, y0, x1, y1, filled, borderCol, fillCol, size) {
    var lx = Math.min(x0, x1) | 0;
    var rx = Math.max(x0, x1) | 0;
    var ty = Math.min(y0, y1) | 0;
    var by = Math.max(y0, y1) | 0;
    var w = rx - lx + 1;
    var h = by - ty + 1;

    if (filled) {
      targetCtx.fillStyle = fillCol;
      targetCtx.fillRect(lx, ty, w, h);
    }
    var t = Math.min(size, Math.ceil(Math.min(w, h) / 2));
    targetCtx.fillStyle = borderCol;
    targetCtx.fillRect(lx, ty, w, t);
    targetCtx.fillRect(lx, by - t + 1, w, t);
    targetCtx.fillRect(lx, ty, t, h);
    targetCtx.fillRect(rx - t + 1, ty, t, h);
  }

  function drawRoundedRectPrimitive(targetCtx, x0, y0, x1, y1, filled, borderCol, fillCol, size) {
    var lx = Math.min(x0, x1) | 0;
    var rx = Math.max(x0, x1) | 0;
    var ty = Math.min(y0, y1) | 0;
    var by = Math.max(y0, y1) | 0;
    var w = rx - lx + 1;
    var h = by - ty + 1;
    var rad = Math.min(10, Math.floor(Math.min(w, h) / 4));
    if (rad < 2) {
      drawRectPrimitive(targetCtx, lx, ty, rx, by, filled, borderCol, fillCol, size);
      return;
    }

    if (filled) {
      targetCtx.fillStyle = fillCol;
      for (var fy = ty; fy <= by; fy++) {
        var inset = 0;
        if (fy < ty + rad) {
          var dyT = (ty + rad) - fy;
          inset = rad - Math.round(Math.sqrt(Math.max(0, rad * rad - dyT * dyT)));
        } else if (fy > by - rad) {
          var dyB = fy - (by - rad);
          inset = rad - Math.round(Math.sqrt(Math.max(0, rad * rad - dyB * dyB)));
        }
        if (w - inset * 2 > 0) {
          targetCtx.fillRect(lx + inset, fy, w - inset * 2, 1);
        }
      }
    }

    // Horizontal & vertical straight spans
    drawLineWithNib(targetCtx, lx + rad, ty, rx - rad, ty, size, 'circle', borderCol);
    drawLineWithNib(targetCtx, lx + rad, by, rx - rad, by, size, 'circle', borderCol);
    drawLineWithNib(targetCtx, lx, ty + rad, lx, by - rad, size, 'circle', borderCol);
    drawLineWithNib(targetCtx, rx, ty + rad, rx, by - rad, size, 'circle', borderCol);

    // Midpoint quarter-circle corner arcs
    var cx = 0;
    var cy = rad;
    var d = 1 - rad;
    while (cx <= cy) {
      stampBrushNib(targetCtx, lx + rad - cx, ty + rad - cy, size, 'circle', borderCol);
      stampBrushNib(targetCtx, lx + rad - cy, ty + rad - cx, size, 'circle', borderCol);
      stampBrushNib(targetCtx, rx - rad + cx, ty + rad - cy, size, 'circle', borderCol);
      stampBrushNib(targetCtx, rx - rad + cy, ty + rad - cx, size, 'circle', borderCol);
      stampBrushNib(targetCtx, lx + rad - cx, by - rad + cy, size, 'circle', borderCol);
      stampBrushNib(targetCtx, lx + rad - cy, by - rad + cx, size, 'circle', borderCol);
      stampBrushNib(targetCtx, rx - rad + cx, by - rad + cy, size, 'circle', borderCol);
      stampBrushNib(targetCtx, rx - rad + cy, by - rad + cx, size, 'circle', borderCol);
      if (d < 0) {
        d += 2 * cx + 3;
      } else {
        d += 2 * (cx - cy) + 5;
        cy--;
      }
      cx++;
    }
  }

  function drawEllipsePrimitive(targetCtx, x0, y0, x1, y1, filled, borderCol, fillCol, size) {
    var lx = Math.min(x0, x1) | 0;
    var rx = Math.max(x0, x1) | 0;
    var ty = Math.min(y0, y1) | 0;
    var by = Math.max(y0, y1) | 0;
    var w = rx - lx;
    var h = by - ty;

    if (w < 2 || h < 2) {
      drawRectPrimitive(targetCtx, lx, ty, rx, by, filled, borderCol, fillCol, size);
      return;
    }

    var cx = (lx + rx) * 0.5;
    var cy = (ty + by) * 0.5;
    var a = w * 0.5;
    var b = h * 0.5;

    if (filled) {
      targetCtx.fillStyle = fillCol;
      for (var y = ty; y <= by; y++) {
        var ny = (y - cy) / b;
        if (Math.abs(ny) <= 1) {
          var halfSpan = a * Math.sqrt(Math.max(0, 1 - ny * ny));
          var sx = Math.round(cx - halfSpan);
          var ex = Math.round(cx + halfSpan);
          if (ex >= sx) targetCtx.fillRect(sx, y, ex - sx + 1, 1);
        }
      }
    }

    var steps = Math.max(32, Math.ceil((a + b) * 3));
    var prevX = Math.round(cx + a);
    var prevY = Math.round(cy);
    for (var i = 1; i <= steps; i++) {
      var ang = (i * Math.PI * 2) / steps;
      var px = Math.round(cx + Math.cos(ang) * a);
      var py = Math.round(cy + Math.sin(ang) * b);
      drawLineWithNib(targetCtx, prevX, prevY, px, py, size, 'circle', borderCol);
      prevX = px;
      prevY = py;
    }
  }

  function drawBezierCurvePrimitive(targetCtx, p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y, size, color) {
    var steps = 40;
    var prevX = p0x | 0;
    var prevY = p0y | 0;
    for (var i = 1; i <= steps; i++) {
      var t = i / steps;
      var mt = 1 - t;
      var mt2 = mt * mt;
      var t2 = t * t;
      var bx = Math.round(mt2 * mt * p0x + 3 * mt2 * t * p1x + 3 * mt * t2 * p2x + t2 * t * p3x);
      var by = Math.round(mt2 * mt * p0y + 3 * mt2 * t * p1y + 3 * mt * t2 * p2y + t2 * t * p3y);
      drawLineWithNib(targetCtx, prevX, prevY, bx, by, size, 'circle', color);
      prevX = bx;
      prevY = by;
    }
  }

  function fillPolygonScanline(targetCtx, pts, color) {
    var n = pts.length;
    if (n < 3) return;
    var minY = pts[0].y;
    var maxY = pts[0].y;
    var i;
    for (i = 1; i < n; i++) {
      if (pts[i].y < minY) minY = pts[i].y;
      if (pts[i].y > maxY) maxY = pts[i].y;
    }
    minY = Math.max(0, minY | 0);
    maxY = Math.min(state.bmpH - 1, maxY | 0);
    targetCtx.fillStyle = color;

    for (var y = minY; y <= maxY; y++) {
      var nodes = [];
      var j = n - 1;
      for (i = 0; i < n; i++) {
        var yi = pts[i].y;
        var yj = pts[j].y;
        var xi = pts[i].x;
        var xj = pts[j].x;
        if ((yi < y + 0.5 && yj >= y + 0.5) || (yj < y + 0.5 && yi >= y + 0.5)) {
          nodes.push(xi + ((y + 0.5 - yi) / (yj - yi)) * (xj - xi));
        }
        j = i;
      }
      nodes.sort(function (a, b) { return a - b; });
      for (i = 0; i + 1 < nodes.length; i += 2) {
        var xs = Math.round(nodes[i]);
        var xe = Math.round(nodes[i + 1]);
        if (xe >= xs) targetCtx.fillRect(xs, y, xe - xs + 1, 1);
      }
    }
  }

  function eraseColorAlongSegment(x0, y0, x1, y1, radius, matchHex, replaceHex) {
    var lx = Math.max(0, Math.min(x0, x1) - radius);
    var ty = Math.max(0, Math.min(y0, y1) - radius);
    var rx = Math.min(state.bmpW - 1, Math.max(x0, x1) + radius);
    var by = Math.min(state.bmpH - 1, Math.max(y0, y1) + radius);
    var w = rx - lx + 1;
    var h = by - ty + 1;
    if (w <= 0 || h <= 0) return;

    var img = bmpCtx.getImageData(lx, ty, w, h);
    var d = img.data;
    var mRgb = hexToRgb(matchHex);
    var rRgb = hexToRgb(replaceHex);

    function stampAt(cx, cy) {
      var sx0 = Math.max(0, cx - radius - lx);
      var sy0 = Math.max(0, cy - radius - ty);
      var sx1 = Math.min(w - 1, cx + radius - lx);
      var sy1 = Math.min(h - 1, cy + radius - ty);
      for (var py = sy0; py <= sy1; py++) {
        for (var px = sx0; px <= sx1; px++) {
          var off = (py * w + px) * 4;
          if (d[off] === mRgb.r && d[off + 1] === mRgb.g && d[off + 2] === mRgb.b) {
            d[off] = rRgb.r;
            d[off + 1] = rRgb.g;
            d[off + 2] = rRgb.b;
            d[off + 3] = 255;
          }
        }
      }
    }

    var dx = Math.abs(x1 - x0);
    var sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0);
    var sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    var cx = x0 | 0;
    var cy = y0 | 0;
    while (true) {
      stampAt(cx, cy);
      if (cx === (x1 | 0) && cy === (y1 | 0)) break;
      var e2 = err * 2;
      if (e2 >= dy) { err += dy; cx += sx; }
      if (e2 <= dx) { err += dx; cy += sy; }
    }

    bmpCtx.putImageData(img, lx, ty);
  }

  function floodFillBitmap(startX, startY, fillHex) {
    var x0 = startX | 0;
    var y0 = startY | 0;
    var W = state.bmpW;
    var H = state.bmpH;
    if (x0 < 0 || x0 >= W || y0 < 0 || y0 >= H) return;

    var img = bmpCtx.getImageData(0, 0, W, H);
    var d = img.data;
    var fRgb = hexToRgb(fillHex);
    var startOff = (y0 * W + x0) * 4;
    var tr = d[startOff];
    var tg = d[startOff + 1];
    var tb = d[startOff + 2];

    if (tr === fRgb.r && tg === fRgb.g && tb === fRgb.b) return;

    recordUndo();
    var stack = [x0, y0];
    while (stack.length > 0) {
      var cy = stack.pop();
      var cx = stack.pop();
      var lx = cx;
      while (lx >= 0) {
        var oL = (cy * W + lx) * 4;
        if (d[oL] !== tr || d[oL + 1] !== tg || d[oL + 2] !== tb) break;
        lx--;
      }
      lx++;
      var rx = cx;
      while (rx < W) {
        var oR = (cy * W + rx) * 4;
        if (d[oR] !== tr || d[oR + 1] !== tg || d[oR + 2] !== tb) break;
        rx++;
      }
      rx--;

      var spanUp = false;
      var spanDn = false;
      for (var x = lx; x <= rx; x++) {
        var o = (cy * W + x) * 4;
        d[o] = fRgb.r;
        d[o + 1] = fRgb.g;
        d[o + 2] = fRgb.b;
        d[o + 3] = 255;

        if (cy > 0) {
          var oU = ((cy - 1) * W + x) * 4;
          var matchU = (d[oU] === tr && d[oU + 1] === tg && d[oU + 2] === tb);
          if (!spanUp && matchU) {
            stack.push(x, cy - 1);
            spanUp = true;
          } else if (spanUp && !matchU) {
            spanUp = false;
          }
        }
        if (cy < H - 1) {
          var oD = ((cy + 1) * W + x) * 4;
          var matchD = (d[oD] === tr && d[oD + 1] === tg && d[oD + 2] === tb);
          if (!spanDn && matchD) {
            stack.push(x, cy + 1);
            spanDn = true;
          } else if (spanDn && !matchD) {
            spanDn = false;
          }
        }
      }
    }

    bmpCtx.putImageData(img, 0, 0);
    state.dirty = true;
    saveAppState();
  }

  function sprayAirbrush(cx, cy, color) {
    var rad = 3 + getLineSize() * 2;
    var count = 6 + getLineSize() * 3;
    bmpCtx.fillStyle = color;
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var dist = Math.sqrt(Math.random()) * rad;
      var px = Math.round(cx + Math.cos(ang) * dist);
      var py = Math.round(cy + Math.sin(ang) * dist);
      if (px >= 0 && px < state.bmpW && py >= 0 && py < state.bmpH) {
        bmpCtx.fillRect(px, py, 1, 1);
      }
    }
    state.dirty = true;
  }

  // =========================================================================
  // 3. TEXT TOOL & CUTOUT ENGINE (PICK / SCISSORS / TRANSPARENCY / SWEEP)
  // =========================================================================

  function renderStyledTextLines(targetCtx, x, y, lines, fgHex, bgHex) {
    var G = window.GDI;
    var scale = state.textScale;
    var lineH = 16 * scale;

    for (var li = 0; li < lines.length; li++) {
      var str = lines[li];
      if (!str) continue;
      var tw = G.measureText(str, false) + (state.textBold ? 2 : 0) + (state.textItalic ? 4 : 0) + 4;
      var tmp = G.makeCanvas(Math.max(1, tw), 18);
      var tctx = tmp.getContext('2d');

      function stampBase(col, ox, oy) {
        // Draw text in white onto a tiny alpha mask then tint to exact arbitrary palette RGB!
        var mCan = G.makeCanvas(tw, 18);
        var mCtx = mCan.getContext('2d');
        G.drawTextOn(mCtx, str, 0, 0, G.COLORS.black, false);
        if (state.textBold) G.drawTextOn(mCtx, str, 1, 0, G.COLORS.black, false);
        if (state.textUnderline) {
          var uw = G.measureText(str, false) + (state.textBold ? 1 : 0);
          mCtx.fillStyle = G.COLORS.black;
          mCtx.fillRect(0, 14, uw, 1);
        }
        if (state.textItalic) {
          var iCan = G.makeCanvas(tw, 18);
          var iCtx = iCan.getContext('2d');
          for (var ry = 0; ry < 16; ry++) {
            iCtx.drawImage(mCan, 0, ry, tw, 1, Math.floor((15 - ry) / 4), ry, tw, 1);
          }
          mCan = iCan;
          mCtx = iCtx;
        }
        mCtx.globalCompositeOperation = 'source-in';
        mCtx.fillStyle = col;
        mCtx.fillRect(0, 0, tw, 18);
        tctx.drawImage(mCan, ox, oy);
      }

      if (state.textShadow) {
        stampBase(bgHex, 2, 2);
      }
      if (state.textOutline) {
        stampBase(bgHex, 0, 1);
        stampBase(bgHex, 2, 1);
        stampBase(bgHex, 1, 0);
        stampBase(bgHex, 1, 2);
        stampBase(fgHex, 1, 1);
      } else {
        stampBase(fgHex, 1, 1);
      }

      targetCtx.imageSmoothingEnabled = false;
      targetCtx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x - scale, y + li * lineH - scale, tmp.width * scale, tmp.height * scale);
    }
  }

  function commitTextEntry() {
    if (!textEntry) return;
    var hasChars = false;
    for (var i = 0; i < textEntry.lines.length; i++) {
      if (textEntry.lines[i].length > 0) { hasChars = true; break; }
    }
    if (hasChars) {
      recordUndo();
      renderStyledTextLines(bmpCtx, textEntry.x, textEntry.y, textEntry.lines, textEntry.color, state.bgColor);
      state.dirty = true;
      saveAppState();
    }
    textEntry = null;
  }

  function buildCutoutFromRect(rx, ry, rw, rh, maskPts) {
    var G = window.GDI;
    var x = Math.max(0, Math.min(state.bmpW - 1, rx | 0));
    var y = Math.max(0, Math.min(state.bmpH - 1, ry | 0));
    var w = Math.max(1, Math.min(state.bmpW - x, rw | 0));
    var h = Math.max(1, Math.min(state.bmpH - y, rh | 0));

    var c = G.makeCanvas(w, h);
    var cctx = c.getContext('2d');
    cctx.drawImage(bmpCanvas, x, y, w, h, 0, 0, w, h);

    var maskCanvas = null;
    if (maskPts && maskPts.length >= 3) {
      maskCanvas = G.makeCanvas(w, h);
      var mctx = maskCanvas.getContext('2d');
      var localPts = [];
      for (var i = 0; i < maskPts.length; i++) {
        localPts.push({ x: maskPts[i].x - x, y: maskPts[i].y - y });
      }
      fillPolygonScanline(mctx, localPts, '#ffffff');
      cctx.globalCompositeOperation = 'destination-in';
      cctx.drawImage(maskCanvas, 0, 0);
      cctx.globalCompositeOperation = 'source-over';
    }

    return {
      x: x,
      y: y,
      w: w,
      h: h,
      origX: x,
      origY: y,
      canvas: c,
      maskPts: maskPts || null,
      maskCanvas: maskCanvas,
      lifted: false,
      dragging: false,
      transparent: true,
      dragDX: 0,
      dragDY: 0
    };
  }

  function liftCutoutIfNeeded(co, leaveCopy) {
    if (!co || co.lifted) return;
    recordUndo();
    if (!leaveCopy) {
      if (co.maskPts && co.maskPts.length >= 3) {
        fillPolygonScanline(bmpCtx, co.maskPts, state.bgColor);
      } else {
        bmpCtx.fillStyle = state.bgColor;
        bmpCtx.fillRect(co.origX, co.origY, co.w, co.h);
      }
    }
    co.lifted = true;
    state.dirty = true;
  }

  function stampCutoutToCanvas(targetCtx, co, dx, dy, transparent) {
    if (!co || !co.canvas) return;
    targetCtx.imageSmoothingEnabled = false;
    if (!transparent) {
      targetCtx.drawImage(co.canvas, 0, 0, co.canvas.width, co.canvas.height, dx, dy, co.w, co.h);
      return;
    }
    var G = window.GDI;
    var tmp = G.makeCanvas(co.canvas.width, co.canvas.height);
    var tctx = tmp.getContext('2d');
    tctx.drawImage(co.canvas, 0, 0);
    var img = tctx.getImageData(0, 0, tmp.width, tmp.height);
    var d = img.data;
    var bg = hexToRgb(state.bgColor);
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 0 && d[i] === bg.r && d[i + 1] === bg.g && d[i + 2] === bg.b) {
        d[i + 3] = 0;
      }
    }
    tctx.putImageData(img, 0, 0);
    targetCtx.drawImage(tmp, 0, 0, tmp.width, tmp.height, dx, dy, co.w, co.h);
  }

  function commitCutout() {
    if (!cutout) return;
    if (cutout.lifted) {
      stampCutoutToCanvas(bmpCtx, cutout, cutout.x, cutout.y, cutout.transparent);
      state.dirty = true;
      saveAppState();
    }
    cutout = null;
  }

  function commitTransientToolState(discardIncomplete) {
    commitTextEntry();
    commitCutout();
    if (curveState) {
      if (!discardIncomplete) {
        recordUndo();
        drawBezierCurvePrimitive(
          bmpCtx,
          curveState.x0, curveState.y0,
          curveState.x1, curveState.y1,
          curveState.x2, curveState.y2,
          curveState.x3, curveState.y3,
          curveState.size, curveState.fg
        );
        state.dirty = true;
        saveAppState();
      }
      curveState = null;
    }
    if (polyState) {
      if (!discardIncomplete && polyState.pts.length >= 2) {
        finalizePolygon();
      }
      polyState = null;
    }
    clearPreview();
  }

  function finalizePolygon() {
    if (!polyState || polyState.pts.length < 2) {
      polyState = null;
      clearPreview();
      return;
    }
    recordUndo();
    var pts = polyState.pts;
    if (polyState.filled && pts.length >= 3) {
      fillPolygonScanline(bmpCtx, pts, polyState.fg);
    }
    var edgeCol = polyState.filled ? polyState.bg : polyState.fg;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i];
      var b = pts[(i + 1) % pts.length];
      drawLineWithNib(bmpCtx, a.x, a.y, b.x, b.y, polyState.size, 'circle', edgeCol);
    }
    polyState = null;
    clearPreview();
    state.dirty = true;
    saveAppState();
  }

  // =========================================================================
  // 4. PICK MENU TRANSFORMATIONS & CLIPBOARD
  // =========================================================================

  function transformCutout(kind) {
    if (!cutout) return;
    var G = window.GDI;
    liftCutoutIfNeeded(cutout, false);
    var sw = cutout.canvas.width;
    var sh = cutout.canvas.height;

    if (kind === 'flip_h') {
      var ch = G.makeCanvas(sw, sh);
      var chCtx = ch.getContext('2d');
      for (var x = 0; x < sw; x++) {
        chCtx.drawImage(cutout.canvas, x, 0, 1, sh, sw - 1 - x, 0, 1, sh);
      }
      cutout.canvas = ch;
    } else if (kind === 'flip_v') {
      var cv = G.makeCanvas(sw, sh);
      var cvCtx = cv.getContext('2d');
      for (var y = 0; y < sh; y++) {
        cvCtx.drawImage(cutout.canvas, 0, y, sw, 1, 0, sh - 1 - y, sw, 1);
      }
      cutout.canvas = cv;
    } else if (kind === 'inverse') {
      var cctx = cutout.canvas.getContext('2d');
      var img = cctx.getImageData(0, 0, sw, sh);
      var d = img.data;
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 0) {
          d[i] = 255 - d[i];
          d[i + 1] = 255 - d[i + 1];
          d[i + 2] = 255 - d[i + 2];
        }
      }
      cctx.putImageData(img, 0, 0);
    } else if (kind === 'tilt') {
      var shear = Math.max(4, Math.round(sh * 0.35));
      var ct = G.makeCanvas(sw + shear, sh);
      var ctCtx = ct.getContext('2d');
      for (var ty = 0; ty < sh; ty++) {
        var offX = Math.round(((sh - 1 - ty) / Math.max(1, sh - 1)) * shear);
        ctCtx.drawImage(cutout.canvas, 0, ty, sw, 1, offX, ty, sw, 1);
      }
      cutout.canvas = ct;
      cutout.w = ct.width;
    } else if (kind === 'shrink_grow') {
      // Scale cutout 1.5x cleanly (or toggle back if huge)
      var factor = cutout.w > state.bmpW * 0.6 ? 0.5 : 1.5;
      cutout.w = Math.max(4, Math.round(cutout.w * factor));
      cutout.h = Math.max(4, Math.round(cutout.h * factor));
    } else if (kind === 'clear') {
      cutout = null;
    }
    requestRedraw();
  }

  function copyCutout() {
    if (!cutout) return;
    var G = window.GDI;
    var c = G.makeCanvas(cutout.w, cutout.h);
    var cctx = c.getContext('2d');
    cctx.imageSmoothingEnabled = false;
    cctx.drawImage(cutout.canvas, 0, 0, cutout.canvas.width, cutout.canvas.height, 0, 0, cutout.w, cutout.h);
    cutoutClip = { canvas: c, w: cutout.w, h: cutout.h };
  }

  function cutCutout() {
    if (!cutout) return;
    copyCutout();
    liftCutoutIfNeeded(cutout, false);
    cutout = null;
    saveAppState();
    requestRedraw();
  }

  function pasteCutout() {
    if (textEntry && window.USER && window.USER.getClipboardText) {
      var clipStr = window.USER.getClipboardText();
      if (clipStr) {
        var parts = clipStr.replace(/\r\n/g, '\n').split('\n');
        textEntry.lines[textEntry.lines.length - 1] += parts[0];
        for (var i = 1; i < parts.length; i++) textEntry.lines.push(parts[i]);
        requestRedraw();
        return;
      }
    }
    if (!cutoutClip) return;
    commitTransientToolState(false);
    state.tool = 'pick';
    var G = window.GDI;
    var c = G.makeCanvas(cutoutClip.w, cutoutClip.h);
    c.getContext('2d').drawImage(cutoutClip.canvas, 0, 0);
    cutout = {
      x: state.scrollX,
      y: state.scrollY,
      w: cutoutClip.w,
      h: cutoutClip.h,
      origX: state.scrollX,
      origY: state.scrollY,
      canvas: c,
      maskPts: null,
      lifted: true,
      dragging: false,
      transparent: true,
      dragDX: 0,
      dragDY: 0
    };
    requestRedraw();
  }

  // =========================================================================
  // 5. DIALOGS (OPEN/SAVE .BMP, IMAGE ATTRIBUTES, BRUSH SHAPES, EDIT COLORS, FONTS)
  // =========================================================================

  function confirmSaveIfDirty(onProceed) {
    commitTransientToolState(false);
    if (!state.dirty) {
      onProceed();
      return;
    }
    var label = state.fileName || '(Untitled)';
    window.USER.openMessageBox({
      ownerId: 'pbrush',
      caption: 'Paintbrush',
      icon: window.GDI.icons.exclamation,
      lines: ['Save changes to ' + label + '?'],
      buttons: [
        { id: 'yes', label: '&Yes' },
        { id: 'no', label: '&No' },
        { id: 'cancel', label: 'Cancel' }
      ],
      onResult: function (res) {
        if (res === 'yes') saveBmpFile(false, onProceed);
        else if (res === 'no') onProceed();
      }
    });
  }

  function startNewImage() {
    commitTransientToolState(true);
    recordUndo();
    state.fileName = '';
    state.dirty = false;
    state.scrollX = 0;
    state.scrollY = 0;
    state.zoomMode = 'normal';
    bmpCtx.fillStyle = state.bgColor;
    bmpCtx.fillRect(0, 0, state.bmpW, state.bmpH);
    saveAppState();
    requestRedraw();
  }

  function openNamedBmp(rawName) {
    var clean = String(rawName || '').replace(/^\s+|\s+$/g, '');
    clean = clean.replace(/^[a-z]:\\([^\\]+\\)*/i, '').toUpperCase();
    if (!clean) return;
    if (clean.indexOf('.') === -1) clean += '.BMP';

    if (!bmpFs.hasOwnProperty(clean)) {
      window.USER.openMessageBox({
        ownerId: 'pbrush',
        caption: 'Paintbrush',
        icon: window.GDI.icons.exclamation,
        lines: ['Cannot find file ' + clean + '.'],
        buttons: [{ id: 'ok', label: 'OK' }]
      });
      return;
    }

    var img = new Image();
    img.onload = function () {
      commitTransientToolState(true);
      var nw = Math.max(16, img.width || DEFAULT_BMP_W);
      var nh = Math.max(16, img.height || DEFAULT_BMP_H);
      bmpCanvas.width = nw;
      bmpCanvas.height = nh;
      previewCanvas.width = nw;
      previewCanvas.height = nh;
      state.bmpW = nw;
      state.bmpH = nh;
      bmpCtx.fillStyle = '#ffffff';
      bmpCtx.fillRect(0, 0, nw, nh);
      bmpCtx.drawImage(img, 0, 0);
      state.fileName = clean;
      state.dirty = false;
      state.scrollX = 0;
      state.scrollY = 0;
      state.zoomMode = 'normal';
      undoImageData = null;
      saveAppState();
      requestRedraw();
    };
    img.src = bmpFs[clean];
  }

  function saveBmpFile(forceSaveAs, afterCb) {
    commitTransientToolState(false);
    if (forceSaveAs || !state.fileName) {
      openBmpFileDialog(true, afterCb);
      return;
    }
    try {
      bmpFs[state.fileName] = bmpCanvas.toDataURL('image/png');
      state.dirty = false;
      saveFs();
      saveAppState();
    } catch (e) {}
    requestRedraw();
    if (afterCb) afterCb();
  }

  function openBmpFileDialog(isSaveAs, afterCb) {
    var G = window.GDI;
    var U = window.USER;
    var files = Object.keys(bmpFs).sort();
    var initName = isSaveAs ? (state.fileName || 'UNTITLED.BMP') : '*.BMP';
    var selIdx = files.indexOf(state.fileName);

    U.openModal({
      kind: isSaveAs ? 'pbrush_saveas' : 'pbrush_open',
      ownerId: 'pbrush',
      caption: isSaveAs ? 'Save As' : 'Open',
      w: 332,
      h: 204,
      fileName: initName,
      files: files,
      selectedIdx: selIdx >= 0 ? selIdx : 0,
      scrollIdx: 0,
      selectAll: true,
      lastClickTime: 0,
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        G.drawTextOn(c, 'File &Name:', cl.cx + 12, cl.cy + 10, G.COLORS.black, true);
        var eRect = { x: cl.cx + 12, y: cl.cy + 28, w: 204, h: 22 };
        G.drawEditBox(c, eRect.x, eRect.y, eRect.w, eRect.h, this.fileName, true, caretOn, this.selectAll);
        G.drawTextOn(c, 'Directory:  c:\\windows', cl.cx + 12, cl.cy + 56, G.COLORS.black, false);

        var lRect = { x: cl.cx + 12, y: cl.cy + 76, w: 204, h: 92 };
        G.drawBox(c, lRect.x, lRect.y, lRect.w, lRect.h, G.COLORS.black);
        this._rows = [];
        for (var i = 0; i < 5; i++) {
          var fi = this.scrollIdx + i;
          if (fi >= this.files.length) break;
          var rr = { x: lRect.x + 1, y: lRect.y + 1 + i * 18, w: lRect.w - 2, h: 18, idx: fi };
          this._rows.push(rr);
          var sel = fi === this.selectedIdx;
          if (sel) {
            c.fillStyle = G.COLORS.activeCaption;
            c.fillRect(rr.x, rr.y, rr.w, rr.h);
          }
          G.drawTextOn(c, this.files[fi].toLowerCase(), rr.x + 6, rr.y + 1, sel ? G.COLORS.white : G.COLORS.black, false);
        }

        var okRect = { x: cl.cx + cl.cw - 88, y: cl.cy + 12, w: 76, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 88, y: cl.cy + 42, w: 76, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', false, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        this._L = { eRect: eRect, okRect: okRect, canRect: canRect };
      },
      getEditField: function () {
        return U.editField(this, 'fileName', 24, this._L && this._L.eRect);
      },
      commit: function () {
        var chosen = this.fileName.replace(/^\s+|\s+$/g, '');
        if (!chosen || chosen.indexOf('*') !== -1) {
          if (this.files[this.selectedIdx]) chosen = this.files[this.selectedIdx];
          else return;
        }
        chosen = chosen.replace(/^[a-z]:\\([^\\]+\\)*/i, '').toUpperCase();
        if (chosen.indexOf('.') === -1) chosen += '.BMP';
        U.closeModal();
        if (isSaveAs) {
          state.fileName = chosen;
          try { bmpFs[chosen] = bmpCanvas.toDataURL('image/png'); } catch (e) {}
          state.dirty = false;
          saveFs();
          saveAppState();
          requestRedraw();
          if (afterCb) afterCb();
        } else {
          openNamedBmp(chosen);
        }
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.eRect)) { this.selectAll = false; requestRedraw(); return; }
        if (this._rows) {
          for (var i = 0; i < this._rows.length; i++) {
            if (U.ptInRect(px, py, this._rows[i])) {
              var idx = this._rows[i].idx;
              var now = Date.now();
              this.selectedIdx = idx;
              this.fileName = this.files[idx].toLowerCase();
              this.selectAll = true;
              if (now - this.lastClickTime < 380) { this.commit(); return; }
              this.lastClickTime = now;
              requestRedraw();
              return;
            }
          }
        }
        if (U.ptInRect(px, py, L.okRect)) this.pressedBtn = 'ok';
        else if (U.ptInRect(px, py, L.canRect)) this.pressedBtn = 'cancel';
        requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb && this._L) {
          if (pb === 'ok' && U.ptInRect(px, py, this._L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, this._L.canRect)) { U.closeModal(); return; }
        }
        requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 13) { e.preventDefault(); this.commit(); return; }
        if (code === 38 && this.files.length > 0) {
          e.preventDefault();
          this.selectedIdx = Math.max(0, this.selectedIdx - 1);
          if (this.selectedIdx < this.scrollIdx) this.scrollIdx = this.selectedIdx;
          this.fileName = this.files[this.selectedIdx].toLowerCase();
          this.selectAll = true;
          requestRedraw();
        } else if (code === 40 && this.files.length > 0) {
          e.preventDefault();
          this.selectedIdx = Math.min(this.files.length - 1, this.selectedIdx + 1);
          if (this.selectedIdx >= this.scrollIdx + 5) this.scrollIdx = this.selectedIdx - 4;
          this.fileName = this.files[this.selectedIdx].toLowerCase();
          this.selectAll = true;
          requestRedraw();
        } else if (code === 8) {
          e.preventDefault();
          if (this.selectAll) { this.fileName = ''; this.selectAll = false; }
          else this.fileName = this.fileName.slice(0, -1);
          requestRedraw();
        } else if (key && key.length === 1 && !e.ctrlKey && !e.altKey && this.fileName.length < 24) {
          e.preventDefault();
          if (this.selectAll) { this.fileName = key; this.selectAll = false; }
          else this.fileName += key;
          requestRedraw();
        }
      }
    });
  }

  function openBrushShapesModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'pbrush_shapes',
      ownerId: 'pbrush',
      caption: 'Brush Shapes',
      w: 254,
      h: 112,
      selectedShape: state.brushShape,
      pressedBtn: null,
      lastClickTime: 0,
      draw: function (c, cl) {
        this._boxes = [];
        for (var i = 0; i < BRUSH_SHAPES.length; i++) {
          var bx = cl.cx + 12 + i * 26;
          var by = cl.cy + 24;
          var br = { x: bx, y: by, w: 24, h: 24, shape: BRUSH_SHAPES[i] };
          this._boxes.push(br);
          var sel = this.selectedShape === br.shape;
          c.fillStyle = G.COLORS.white;
          c.fillRect(bx, by, 24, 24);
          G.drawBox(c, bx, by, 24, 24, G.COLORS.black);
          if (sel) {
            G.drawBox(c, bx + 1, by + 1, 22, 22, G.COLORS.black);
          }
          stampBrushNib(c, bx + 12, by + 12, 8, br.shape, G.COLORS.black);
        }

        var okRect = { x: cl.cx + cl.cw - 72, y: cl.cy + 10, w: 62, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 72, y: cl.cy + 40, w: 62, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        this._L = { okRect: okRect, canRect: canRect };
      },
      commit: function () {
        state.brushShape = this.selectedShape;
        saveAppState();
        U.closeModal();
        requestRedraw();
      },
      onDown: function (px, py) {
        for (var i = 0; i < this._boxes.length; i++) {
          if (U.ptInRect(px, py, this._boxes[i])) {
            var now = Date.now();
            if (this.selectedShape === this._boxes[i].shape && now - this.lastClickTime < 380) {
              this.commit();
              return;
            }
            this.selectedShape = this._boxes[i].shape;
            this.lastClickTime = now;
            requestRedraw();
            return;
          }
        }
        if (this._L) {
          if (U.ptInRect(px, py, this._L.okRect)) this.pressedBtn = 'ok';
          else if (U.ptInRect(px, py, this._L.canRect)) this.pressedBtn = 'cancel';
          requestRedraw();
        }
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb && this._L) {
          if (pb === 'ok' && U.ptInRect(px, py, this._L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, this._L.canRect)) { U.closeModal(); return; }
        }
        requestRedraw();
      },
      onKey: function (e, code) {
        var idx = BRUSH_SHAPES.indexOf(this.selectedShape);
        if (code === 37) { e.preventDefault(); this.selectedShape = BRUSH_SHAPES[(idx + 5) % 6]; requestRedraw(); }
        else if (code === 39) { e.preventDefault(); this.selectedShape = BRUSH_SHAPES[(idx + 1) % 6]; requestRedraw(); }
        else if (code === 13) { e.preventDefault(); this.commit(); }
      }
    });
  }

  function openEditColorsModal(targetIdx) {
    var G = window.GDI;
    var U = window.USER;
    var swIdx = typeof targetIdx === 'number' ? targetIdx : state.fgIdx;
    var origHex = state.palette[swIdx] || '#000000';
    var initRgb = hexToRgb(origHex);

    U.openModal({
      kind: 'pbrush_editcolors',
      ownerId: 'pbrush',
      caption: 'Edit Colors',
      w: 332,
      h: 162,
      r: initRgb.r,
      g: initRgb.g,
      b: initRgb.b,
      dragCh: null,
      pressedBtn: null,
      draw: function (c, cl) {
        var labels = [['&Red:', 'r'], ['&Green:', 'g'], ['&Blue:', 'b']];
        this._bars = {};
        for (var i = 0; i < 3; i++) {
          var chKey = labels[i][1];
          var ry = cl.cy + 16 + i * 26;
          G.drawTextOn(c, labels[i][0], cl.cx + 10, ry, G.COLORS.black, true);
          var vBox = { x: cl.cx + 62, y: ry - 2, w: 32, h: 20 };
          G.drawBox(c, vBox.x, vBox.y, vBox.w, vBox.h, G.COLORS.black);
          G.drawTextOn(c, String(this[chKey]), vBox.x + 4, ry, G.COLORS.black, false);

          var sb = G.computeScrollBarParts(cl.cx + 100, ry, 128, false, this[chKey], 255, false);
          G.drawScrollBar(c, sb, null);
          this._bars[chKey] = sb;
        }

        // Color preview box
        var prevRect = { x: cl.cx + 238, y: cl.cy + 14, w: 72, h: 42 };
        c.fillStyle = rgbToHex(this.r, this.g, this.b);
        c.fillRect(prevRect.x, prevRect.y, prevRect.w, prevRect.h);
        G.drawBox(c, prevRect.x, prevRect.y, prevRect.w, prevRect.h, G.COLORS.black);

        var okRect = { x: cl.cx + 38, y: cl.cy + cl.ch - 34, w: 72, h: 24 };
        var canRect = { x: cl.cx + 124, y: cl.cy + cl.ch - 34, w: 72, h: 24 };
        var resRect = { x: cl.cx + 210, y: cl.cy + cl.ch - 34, w: 72, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        G.drawPushButton(c, resRect.x, resRect.y, resRect.w, resRect.h, '&Reset', false, this.pressedBtn === 'reset', false, false);
        this._L = { okRect: okRect, canRect: canRect, resRect: resRect };
      },
      commit: function () {
        var newHex = rgbToHex(this.r, this.g, this.b);
        state.palette[swIdx] = newHex;
        if (state.fgIdx === swIdx) state.fgColor = newHex;
        if (state.bgIdx === swIdx) state.bgColor = newHex;
        saveAppState();
        U.closeModal();
        requestRedraw();
      },
      onDown: function (px, py) {
        var chs = ['r', 'g', 'b'];
        for (var i = 0; i < 3; i++) {
          var k = chs[i];
          var sb = this._bars && this._bars[k];
          if (sb && U.ptInRect(px, py, sb.rect)) {
            if (U.ptInRect(px, py, sb.decRect)) {
              this[k] = Math.max(0, this[k] - 5);
            } else if (U.ptInRect(px, py, sb.incRect)) {
              this[k] = Math.min(255, this[k] + 5);
            } else {
              this.dragCh = k;
              var ratio = (px - sb.trackStart - 8) / Math.max(1, sb.thumbTravel);
              this[k] = Math.max(0, Math.min(255, Math.round(ratio * 255)));
            }
            requestRedraw();
            return;
          }
        }
        if (this._L) {
          if (U.ptInRect(px, py, this._L.okRect)) this.pressedBtn = 'ok';
          else if (U.ptInRect(px, py, this._L.canRect)) this.pressedBtn = 'cancel';
          else if (U.ptInRect(px, py, this._L.resRect)) this.pressedBtn = 'reset';
          requestRedraw();
        }
      },
      onMove: function (px) {
        if (this.dragCh && this._bars && this._bars[this.dragCh]) {
          var sb = this._bars[this.dragCh];
          var ratio = (px - sb.trackStart - 8) / Math.max(1, sb.thumbTravel);
          this[this.dragCh] = Math.max(0, Math.min(255, Math.round(ratio * 255)));
          requestRedraw();
        }
      },
      onUp: function (px, py) {
        this.dragCh = null;
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb && this._L) {
          if (pb === 'ok' && U.ptInRect(px, py, this._L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, this._L.canRect)) { U.closeModal(); return; }
          if (pb === 'reset' && U.ptInRect(px, py, this._L.resRect)) {
            this.r = initRgb.r;
            this.g = initRgb.g;
            this.b = initRgb.b;
          }
        }
        requestRedraw();
      },
      onKey: function (e, code) {
        if (code === 13) { e.preventDefault(); this.commit(); }
      }
    });
  }

  function openImageAttributesModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'pbrush_attrs',
      ownerId: 'pbrush',
      caption: 'Image Attributes',
      w: 312,
      h: 168,
      wVal: String(state.bmpW),
      hVal: String(state.bmpH),
      isMono: state.isMono,
      focusField: 'wVal',
      selectAll: true,
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        G.drawTextOn(c, '&Width:', cl.cx + 14, cl.cy + 16, G.COLORS.black, true);
        var wRect = { x: cl.cx + 68, y: cl.cy + 13, w: 58, h: 22 };
        G.drawEditBox(c, wRect.x, wRect.y, wRect.w, wRect.h, this.wVal, this.focusField === 'wVal', caretOn, this.selectAll && this.focusField === 'wVal');

        G.drawTextOn(c, '&Height:', cl.cx + 136, cl.cy + 16, G.COLORS.black, true);
        var hRect = { x: cl.cx + 190, y: cl.cy + 13, w: 58, h: 22 };
        G.drawEditBox(c, hRect.x, hRect.y, hRect.w, hRect.h, this.hVal, this.focusField === 'hVal', caretOn, this.selectAll && this.focusField === 'hVal');

        G.drawTextOn(c, 'Units: Pels (Pixels)', cl.cx + 14, cl.cy + 44, G.COLORS.black, false);

        G.drawGroupBox(c, cl.cx + 14, cl.cy + 66, 178, 62, 'Colors', G.COLORS.white);
        var bwRect = { x: cl.cx + 24, y: cl.cy + 84, w: 148, h: 16 };
        var colRect = { x: cl.cx + 24, y: cl.cy + 104, w: 148, h: 16 };
        G.drawRadioButton(c, bwRect.x, bwRect.y, '&Black and White', this.isMono, false, false);
        G.drawRadioButton(c, colRect.x, colRect.y, '&Colors', !this.isMono, false, false);

        var okRect = { x: cl.cx + cl.cw - 86, y: cl.cy + 48, w: 74, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 86, y: cl.cy + 76, w: 74, h: 24 };
        var defRect = { x: cl.cx + cl.cw - 86, y: cl.cy + 104, w: 74, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', false, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        G.drawPushButton(c, defRect.x, defRect.y, defRect.w, defRect.h, '&Default', false, this.pressedBtn === 'default', false, false);

        this._L = { wRect: wRect, hRect: hRect, bwRect: bwRect, colRect: colRect, okRect: okRect, canRect: canRect, defRect: defRect };
      },
      getEditField: function () {
        var L = this._L;
        return U.editField(this, this.focusField, 4, L && (this.focusField === 'wVal' ? L.wRect : L.hRect), true);
      },
      commit: function () {
        var nw = Math.max(32, Math.min(1024, parseInt(this.wVal, 10) || DEFAULT_BMP_W));
        var nh = Math.max(32, Math.min(1024, parseInt(this.hVal, 10) || DEFAULT_BMP_H));
        state.isMono = this.isMono;
        if (state.isMono) {
          state.fgColor = '#000000';
          state.bgColor = '#ffffff';
        }
        recordUndo();
        ensureBitmaps(nw, nh, state.bgColor);
        saveAppState();
        U.closeModal();
        requestRedraw();
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.wRect)) { this.focusField = 'wVal'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.hRect)) { this.focusField = 'hVal'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.bwRect)) this.isMono = true;
        else if (U.ptInRect(px, py, L.colRect)) this.isMono = false;
        else if (U.ptInRect(px, py, L.okRect)) this.pressedBtn = 'ok';
        else if (U.ptInRect(px, py, L.canRect)) this.pressedBtn = 'cancel';
        else if (U.ptInRect(px, py, L.defRect)) this.pressedBtn = 'default';
        requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var L = this._L;
        if (pb && L) {
          if (pb === 'ok' && U.ptInRect(px, py, L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.canRect)) { U.closeModal(); return; }
          if (pb === 'default' && U.ptInRect(px, py, L.defRect)) {
            this.wVal = String(DEFAULT_BMP_W);
            this.hVal = String(DEFAULT_BMP_H);
          }
        }
        requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 9) {
          e.preventDefault();
          this.focusField = this.focusField === 'wVal' ? 'hVal' : 'wVal';
          this.selectAll = true;
          requestRedraw();
          return;
        }
        if (code === 13) { e.preventDefault(); this.commit(); return; }
        var prop = this.focusField;
        if (code === 8) {
          e.preventDefault();
          if (this.selectAll) { this[prop] = ''; this.selectAll = false; }
          else this[prop] = this[prop].slice(0, -1);
          requestRedraw();
        } else if (key >= '0' && key <= '9' && this[prop].length < 4) {
          e.preventDefault();
          if (this.selectAll) { this[prop] = key; this.selectAll = false; }
          else this[prop] += key;
          requestRedraw();
        }
      }
    });
  }

  function openTextFontModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'pbrush_font',
      ownerId: 'pbrush',
      caption: 'Font',
      w: 274,
      h: 150,
      scaleVal: state.textScale,
      boldVal: state.textBold,
      italicVal: state.textItalic,
      underVal: state.textUnderline,
      pressedBtn: null,
      draw: function (c, cl) {
        G.drawGroupBox(c, cl.cx + 10, cl.cy + 6, 166, 62, 'Size', G.COLORS.white);
        var s1 = { x: cl.cx + 18, y: cl.cy + 24, w: 46, h: 16 };
        var s2 = { x: cl.cx + 68, y: cl.cy + 24, w: 46, h: 16 };
        var s3 = { x: cl.cx + 118, y: cl.cy + 24, w: 50, h: 16 };
        G.drawRadioButton(c, s1.x, s1.y, '&12pt', this.scaleVal === 1, false, false);
        G.drawRadioButton(c, s2.x, s2.y, '&24pt', this.scaleVal === 2, false, false);
        G.drawRadioButton(c, s3.x, s3.y, '&36pt', this.scaleVal === 3, false, false);
        G.drawTextOn(c, 'Font: System (VGASYS)', cl.cx + 18, cl.cy + 46, G.COLORS.black, false);

        var bChk = { x: cl.cx + 14, y: cl.cy + 78, w: 72, h: 16 };
        var iChk = { x: cl.cx + 92, y: cl.cy + 78, w: 72, h: 16 };
        var uChk = { x: cl.cx + 14, y: cl.cy + 98, w: 96, h: 16 };
        G.drawCheckBox(c, bChk.x, bChk.y, '&Bold', this.boldVal, false, false);
        G.drawCheckBox(c, iChk.x, iChk.y, '&Italic', this.italicVal, false, false);
        G.drawCheckBox(c, uChk.x, uChk.y, '&Underline', this.underVal, false, false);

        var okRect = { x: cl.cx + cl.cw - 78, y: cl.cy + 12, w: 68, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 78, y: cl.cy + 42, w: 68, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        this._L = { s1: s1, s2: s2, s3: s3, bChk: bChk, iChk: iChk, uChk: uChk, okRect: okRect, canRect: canRect };
      },
      commit: function () {
        state.textScale = this.scaleVal;
        state.textBold = this.boldVal;
        state.textItalic = this.italicVal;
        state.textUnderline = this.underVal;
        saveAppState();
        U.closeModal();
        requestRedraw();
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.s1)) this.scaleVal = 1;
        else if (U.ptInRect(px, py, L.s2)) this.scaleVal = 2;
        else if (U.ptInRect(px, py, L.s3)) this.scaleVal = 3;
        else if (U.ptInRect(px, py, L.bChk)) this.boldVal = !this.boldVal;
        else if (U.ptInRect(px, py, L.iChk)) this.italicVal = !this.italicVal;
        else if (U.ptInRect(px, py, L.uChk)) this.underVal = !this.underVal;
        else if (U.ptInRect(px, py, L.okRect)) this.pressedBtn = 'ok';
        else if (U.ptInRect(px, py, L.canRect)) this.pressedBtn = 'cancel';
        requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb && this._L) {
          if (pb === 'ok' && U.ptInRect(px, py, this._L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, this._L.canRect)) { U.closeModal(); return; }
        }
        requestRedraw();
      },
      onKey: function (e, code) {
        if (code === 13) { e.preventDefault(); this.commit(); }
      }
    });
  }

  function openHelp(topic) {
    window.USER.openWinHelpModal({
      ownerId: 'pbrush',
      caption: 'Paintbrush Help',
      initialTopic: topic || 'contents',
      topics: HELP_TOPICS
    });
  }

  // =========================================================================
  // 6. MENUS & COMMANDS
  // =========================================================================

  function getMenus() {
    return [
      { id: 'file', label: '&File' },
      { id: 'edit', label: '&Edit' },
      { id: 'view', label: '&View' },
      { id: 'text', label: '&Text' },
      { id: 'pick', label: '&Pick' },
      { id: 'options', label: '&Options' },
      { id: 'help', label: '&Help' }
    ];
  }

  function getMenuItems(win, menuId) {
    var hasCutout = !!cutout;
    var inFat = state.zoomMode === 'fatbits';
    if (menuId === 'file') {
      return [
        { id: 'new', label: '&New', accel: '', enabled: true },
        { id: 'open', label: '&Open...', accel: '', enabled: true },
        { id: 'save', label: '&Save', accel: '', enabled: true },
        { id: 'saveas', label: 'Save &As...', accel: '', enabled: true },
        { sep: true },
        { id: 'pagesetup', label: 'Page Se&tup...', accel: '', enabled: true },
        { id: 'print', label: '&Print...', accel: '', enabled: true },
        { sep: true },
        { id: 'exit', label: 'E&xit', accel: '', enabled: true }
      ];
    }
    if (menuId === 'edit') {
      return [
        { id: 'undo', label: '&Undo', accel: 'Ctrl+Z', enabled: !!undoImageData },
        { sep: true },
        { id: 'cut', label: 'Cu&t', accel: 'Ctrl+X', enabled: hasCutout },
        { id: 'copy', label: '&Copy', accel: 'Ctrl+C', enabled: hasCutout },
        { id: 'paste', label: '&Paste', accel: 'Ctrl+V', enabled: !!cutoutClip || !!textEntry },
        { sep: true },
        { id: 'copyto', label: 'Copy &To...', accel: '', enabled: hasCutout },
        { id: 'pastefrom', label: 'Paste &From...', accel: '', enabled: true }
      ];
    }
    if (menuId === 'view') {
      return [
        { id: 'zoomin', label: 'Zoom &In', accel: 'Ctrl+N', enabled: !inFat },
        { id: 'zoomout', label: 'Zoom &Out', accel: 'Ctrl+O', enabled: inFat || state.zoomMode === 'pick_zoom' },
        { id: 'viewpic', label: '&View Picture', accel: 'Ctrl+P', enabled: true },
        { sep: true },
        { id: 'toggle_tools', label: '&Tools and Linesize', accel: '', enabled: true, checked: state.showTools },
        { id: 'toggle_pal', label: '&Palette', accel: '', enabled: true, checked: state.showPalette },
        { id: 'toggle_pos', label: '&Cursor Position', accel: '', enabled: true, checked: state.showCursorPos }
      ];
    }
    if (menuId === 'text') {
      var isPlain = !state.textBold && !state.textItalic && !state.textUnderline && !state.textOutline && !state.textShadow;
      return [
        { id: 'txt_reg', label: '&Regular', accel: '', enabled: true, checked: isPlain },
        { id: 'txt_bold', label: '&Bold', accel: 'Ctrl+B', enabled: true, checked: state.textBold },
        { id: 'txt_italic', label: '&Italic', accel: 'Ctrl+I', enabled: true, checked: state.textItalic },
        { id: 'txt_under', label: '&Underline', accel: 'Ctrl+U', enabled: true, checked: state.textUnderline },
        { sep: true },
        { id: 'txt_outline', label: '&Outline', accel: '', enabled: true, checked: state.textOutline },
        { id: 'txt_shadow', label: '&Shadow', accel: '', enabled: true, checked: state.textShadow },
        { sep: true },
        { id: 'txt_fonts', label: '&Fonts...', accel: '', enabled: true }
      ];
    }
    if (menuId === 'pick') {
      return [
        { id: 'pick_fliph', label: 'Flip &Horizontal', accel: '', enabled: hasCutout },
        { id: 'pick_flipv', label: 'Flip &Vertical', accel: '', enabled: hasCutout },
        { id: 'pick_inv', label: '&Inverse', accel: '', enabled: hasCutout },
        { id: 'pick_sg', label: '&Shrink + Grow', accel: '', enabled: hasCutout },
        { id: 'pick_tilt', label: '&Tilt', accel: '', enabled: hasCutout },
        { sep: true },
        { id: 'pick_clear', label: '&Clear', accel: '', enabled: hasCutout }
      ];
    }
    if (menuId === 'options') {
      return [
        { id: 'opt_attrs', label: '&Image Attributes...', accel: '', enabled: true },
        { id: 'opt_brushes', label: '&Brush Shapes...', accel: '', enabled: true },
        { id: 'opt_colors', label: '&Edit Colors...', accel: '', enabled: !state.isMono },
        { id: 'opt_defpal', label: '&Reset Default Colors', accel: '', enabled: !state.isMono }
      ];
    }
    if (menuId === 'help') {
      return [
        { id: 'help_contents', label: '&Contents', accel: 'F1', enabled: true },
        { id: 'help_search', label: '&Search for Help on...', accel: '', enabled: true },
        { id: 'help_howto', label: '&How to Use Help', accel: '', enabled: true },
        { sep: true },
        { id: 'about', label: '&About Paintbrush...', accel: '', enabled: true }
      ];
    }
    return [];
  }

  function onMenuCommand(win, cmdId) {
    switch (cmdId) {
      case 'new':
        confirmSaveIfDirty(startNewImage);
        break;
      case 'open':
        confirmSaveIfDirty(function () { openBmpFileDialog(false); });
        break;
      case 'save':
        saveBmpFile(false);
        break;
      case 'saveas':
        saveBmpFile(true);
        break;
      case 'pagesetup':
      case 'print':
        window.USER.openMessageBox({
          ownerId: 'pbrush',
          caption: 'Paintbrush',
          icon: window.GDI.icons.printman,
          lines: [cmdId === 'print' ? ('Printing ' + (state.fileName || '(Untitled)') + ' on LPT1:...') : 'Page Margins: 0.50 in (Standard VGA Bitmap)'],
          buttons: [{ id: 'ok', label: 'OK' }]
        });
        break;
      case 'exit':
        window.USER.closeWindow('pbrush', false);
        break;
      case 'undo':
        performUndo();
        break;
      case 'cut':
        cutCutout();
        break;
      case 'copy':
      case 'copyto':
        copyCutout();
        break;
      case 'paste':
      case 'pastefrom':
        pasteCutout();
        break;
      case 'zoomin':
        commitTransientToolState(false);
        state.zoomMode = 'pick_zoom';
        break;
      case 'zoomout':
        commitTransientToolState(false);
        state.zoomMode = 'normal';
        break;
      case 'viewpic':
        commitTransientToolState(false);
        state.zoomMode = 'view_pic';
        break;
      case 'toggle_tools':
        state.showTools = !state.showTools;
        saveAppState();
        break;
      case 'toggle_pal':
        state.showPalette = !state.showPalette;
        saveAppState();
        break;
      case 'toggle_pos':
        state.showCursorPos = !state.showCursorPos;
        saveAppState();
        break;
      case 'txt_reg':
        state.textBold = false;
        state.textItalic = false;
        state.textUnderline = false;
        state.textOutline = false;
        state.textShadow = false;
        saveAppState();
        break;
      case 'txt_bold':
        state.textBold = !state.textBold;
        saveAppState();
        break;
      case 'txt_italic':
        state.textItalic = !state.textItalic;
        saveAppState();
        break;
      case 'txt_under':
        state.textUnderline = !state.textUnderline;
        saveAppState();
        break;
      case 'txt_outline':
        state.textOutline = !state.textOutline;
        if (state.textOutline) state.textShadow = false;
        saveAppState();
        break;
      case 'txt_shadow':
        state.textShadow = !state.textShadow;
        if (state.textShadow) state.textOutline = false;
        saveAppState();
        break;
      case 'txt_fonts':
        openTextFontModal();
        break;
      case 'pick_fliph':
        transformCutout('flip_h');
        break;
      case 'pick_flipv':
        transformCutout('flip_v');
        break;
      case 'pick_inv':
        transformCutout('inverse');
        break;
      case 'pick_sg':
        transformCutout('shrink_grow');
        break;
      case 'pick_tilt':
        transformCutout('tilt');
        break;
      case 'pick_clear':
        transformCutout('clear');
        break;
      case 'opt_attrs':
        openImageAttributesModal();
        break;
      case 'opt_brushes':
        openBrushShapesModal();
        break;
      case 'opt_colors':
        openEditColorsModal(state.fgIdx);
        break;
      case 'opt_defpal':
        state.palette = DEFAULT_PALETTE.slice();
        state.fgColor = state.palette[state.fgIdx];
        state.bgColor = state.palette[state.bgIdx];
        saveAppState();
        break;
      case 'help_contents':
        openHelp('contents');
        break;
      case 'help_search':
      case 'help_howto':
        openHelp('search');
        break;
      case 'about':
        window.USER.openAboutModal({
          ownerId: 'pbrush',
          caption: 'About Paintbrush',
          icon: window.GDI.icons.pbrush,
          lines: [
            'Microsoft Windows Paintbrush',
            'Version 3.11',
            'Copyright (c) 1985-1993 Microsoft Corp.',
            'Portions Copyright ZSoft Corp.'
          ]
        });
        break;
    }
    requestRedraw();
  }

  // =========================================================================
  // 7. UI LAYOUT & PIXEL-PERFECT CLIENT RENDERING
  // =========================================================================

  function drawDashedMarquee(ctx, x, y, w, h) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    if (w <= 0 || h <= 0) return;
    var k;
    for (k = 0; k < w; k++) {
      ctx.fillStyle = ((k >> 2) & 1) ? '#ffffff' : '#000000';
      ctx.fillRect(x + k, y, 1, 1);
      ctx.fillRect(x + k, y + h - 1, 1, 1);
    }
    for (k = 0; k < h; k++) {
      ctx.fillStyle = ((k >> 2) & 1) ? '#ffffff' : '#000000';
      ctx.fillRect(x, y + k, 1, 1);
      ctx.fillRect(x + w - 1, y + k, 1, 1);
    }
  }

  function rebuildUiLayout(cr) {
    var G = window.GDI;
    uiLayout.clientRect = { x: cr.x, y: cr.y, w: cr.w, h: cr.h };
    uiLayout.toolRects = [];
    uiLayout.lineRows = [];
    uiLayout.swatchRects = [];
    uiLayout.lineSizeRect = null;
    uiLayout.colorIndRect = null;
    uiLayout.fatThumbRect = null;

    if (state.zoomMode === 'view_pic') {
      uiLayout.viewFrameRect = { x: cr.x, y: cr.y, w: cr.w, h: cr.h };
      uiLayout.canvasViewRect = { x: cr.x, y: cr.y, w: cr.w, h: cr.h };
      uiLayout.hBar = null;
      uiLayout.vBar = null;
      return;
    }

    var leftW = state.showTools ? 52 : 0;
    var botH = state.showPalette ? 35 : 0;
    var topAreaH = Math.max(40, cr.h - botH);

    // 1. Left Column: 2x9 Toolbox + 8-row Line Size Box
    if (state.showTools) {
      var cellW = 24;
      var cellH = Math.max(14, Math.min(22, Math.floor((topAreaH - 64) / 9)));
      var tbX = cr.x + 1;
      var tbY = cr.y + 1;
      for (var i = 0; i < TOOL_IDS.length; i++) {
        var col = i & 1;
        var row = i >> 1;
        uiLayout.toolRects.push({
          id: TOOL_IDS[i],
          x: tbX + col * cellW,
          y: tbY + row * cellH,
          w: cellW + 1,
          h: cellH + 1
        });
      }

      var lsY = tbY + 9 * cellH + 3;
      var lsH = Math.max(44, Math.min(78, (cr.y + topAreaH) - lsY - 2));
      uiLayout.lineSizeRect = { x: tbX, y: lsY, w: 49, h: lsH };
      var rowStep = (lsH - 4) / 8;
      for (var li = 0; li < 8; li++) {
        uiLayout.lineRows.push({
          idx: li,
          x: tbX + 1,
          y: Math.round(lsY + 2 + li * rowStep),
          w: 47,
          h: Math.max(4, Math.ceil(rowStep))
        });
      }
    }

    // 2. Bottom Bar: Foreground/Background Indicator + 2x14 Color Swatches
    if (state.showPalette) {
      var palY = cr.y + cr.h - 34;
      uiLayout.colorIndRect = { x: cr.x + 1, y: palY, w: 49, h: 33 };
      var swBaseX = cr.x + 53;
      var swW = Math.max(12, Math.min(16, Math.floor((cr.w - 56) / 14)));
      for (var si = 0; si < 28; si++) {
        var sRow = (si / 14) | 0;
        var sCol = si % 14;
        uiLayout.swatchRects.push({
          idx: si,
          x: swBaseX + sCol * swW,
          y: palY + sRow * 16,
          w: swW + 1,
          h: 17
        });
      }
    }

    // 3. Drawing Workspace + ScrollBars (1x controls; canvas content scales by pbrushZoom)
    var S = pbrushZoom();
    uiLayout.zoom = S;
    var wfX = cr.x + leftW;
    var wfY = cr.y + 1;
    var wfW = Math.max(32, cr.w - leftW - 1);
    var wfH = Math.max(32, topAreaH - 2);
    uiLayout.viewFrameRect = { x: wfX, y: wfY, w: wfW, h: wfH };

    var innerW = Math.max(16, wfW - 2 - 16);
    var innerH = Math.max(16, wfH - 2 - 16);
    var logInnerW = Math.max(8, Math.ceil(innerW / S));
    var logInnerH = Math.max(8, Math.ceil(innerH / S));
    uiLayout.canvasViewRect = { x: wfX + 1, y: wfY + 1, w: innerW, h: innerH };
    uiLayout.logCanvasW = logInnerW;
    uiLayout.logCanvasH = logInnerH;
    uiLayout.fatThumbScreenRect = null;

    if (state.zoomMode === 'fatbits') {
      var visCols = Math.max(1, Math.floor(logInnerW / state.fatScale));
      var visRows = Math.max(1, Math.floor(logInnerH / state.fatScale));
      uiLayout.maxScrollX = Math.max(0, state.bmpW - visCols);
      uiLayout.maxScrollY = Math.max(0, state.bmpH - visRows);
      state.fatX = Math.max(0, Math.min(uiLayout.maxScrollX, state.fatX));
      state.fatY = Math.max(0, Math.min(uiLayout.maxScrollY, state.fatY));

      uiLayout.vBar = G.computeScrollBarParts(wfX + wfW - 16, wfY, wfH - 15, true, state.fatY, uiLayout.maxScrollY, false);
      uiLayout.hBar = G.computeScrollBarParts(wfX, wfY + wfH - 16, wfW - 15, false, state.fatX, uiLayout.maxScrollX, false);
      uiLayout.fatThumbRect = {
        x: wfX + 3,
        y: wfY + 3,
        w: Math.min(visCols, 72) + 2,
        h: Math.min(visRows, 54) + 2,
        cols: Math.min(visCols, 72),
        rows: Math.min(visRows, 54)
      };
      uiLayout.fatThumbScreenRect = {
        x: (wfX + 1) + 2 * S,
        y: (wfY + 1) + 2 * S,
        w: uiLayout.fatThumbRect.w * S,
        h: uiLayout.fatThumbRect.h * S
      };
    } else {
      uiLayout.maxScrollX = Math.max(0, state.bmpW - logInnerW);
      uiLayout.maxScrollY = Math.max(0, state.bmpH - logInnerH);
      state.scrollX = Math.max(0, Math.min(uiLayout.maxScrollX, state.scrollX));
      state.scrollY = Math.max(0, Math.min(uiLayout.maxScrollY, state.scrollY));

      uiLayout.vBar = G.computeScrollBarParts(wfX + wfW - 16, wfY, wfH - 15, true, state.scrollY, uiLayout.maxScrollY, false);
      uiLayout.hBar = G.computeScrollBarParts(wfX, wfY + wfH - 16, wfW - 15, false, state.scrollX, uiLayout.maxScrollX, false);
    }
  }

  function pbrushZoom() {
    return (window.USER && window.USER.isWindowZoomed && window.USER.isWindowZoomed('pbrush')) ? 2 : 1;
  }

  function drawClient(ctx, win, cr, isActive) {
    var G = window.GDI;
    rebuildUiLayout(cr);
    var Z = uiLayout.zoom || 1;

    ctx.fillStyle = G.COLORS.btnFace;
    ctx.fillRect(cr.x, cr.y, cr.w, cr.h);

    if (state.zoomMode === 'view_pic') {
      if (Z === 2 && window.USER.drawZoomedRect) {
        window.USER.drawZoomedRect(ctx, cr, function (vCtx, vBox) {
          vCtx.fillStyle = G.COLORS.btnFace;
          vCtx.fillRect(vBox.x, vBox.y, vBox.w, vBox.h);
          var zvx = vBox.x + Math.max(0, ((vBox.w - state.bmpW) >> 1));
          var zvy = vBox.y + Math.max(0, ((vBox.h - state.bmpH) >> 1));
          vCtx.drawImage(bmpCanvas, zvx, zvy);
          G.drawBox(vCtx, zvx - 1, zvy - 1, state.bmpW + 2, state.bmpH + 2, G.COLORS.black);
        });
      } else {
        ctx.fillStyle = G.COLORS.btnFace;
        ctx.fillRect(cr.x, cr.y, cr.w, cr.h);
        var vx = cr.x + Math.max(0, ((cr.w - state.bmpW) >> 1));
        var vy = cr.y + Math.max(0, ((cr.h - state.bmpH) >> 1));
        ctx.drawImage(bmpCanvas, vx, vy);
        G.drawBox(ctx, vx - 1, vy - 1, state.bmpW + 2, state.bmpH + 2, G.COLORS.black);
      }
      return;
    }

    // 1. Draw 2x9 Toolbox (1x Windows 3.11 controls)
    if (state.showTools) {
      for (var ti = 0; ti < uiLayout.toolRects.length; ti++) {
        var tr = uiLayout.toolRects[ti];
        var isSel = state.tool === tr.id;
        G.drawBox(ctx, tr.x, tr.y, tr.w, tr.h, G.COLORS.black);
        if (isSel) {
          ctx.fillStyle = G.COLORS.white;
          ctx.fillRect(tr.x + 1, tr.y + 1, tr.w - 2, tr.h - 2);
          ctx.fillStyle = G.COLORS.btnFace;
          for (var py = tr.y + 1; py < tr.y + tr.h - 1; py++) {
            for (var px = tr.x + 1 + (py & 1); px < tr.x + tr.w - 1; px += 2) {
              ctx.fillRect(px, py, 1, 1);
            }
          }
          G.drawBevel(ctx, tr.x + 1, tr.y + 1, tr.w - 2, tr.h - 2, 1, false, G.COLORS.btnHighlight, G.COLORS.btnShadow);
        } else {
          ctx.fillStyle = G.COLORS.btnFace;
          ctx.fillRect(tr.x + 1, tr.y + 1, tr.w - 2, tr.h - 2);
          G.drawBevel(ctx, tr.x + 1, tr.y + 1, tr.w - 2, tr.h - 2, 1, true, G.COLORS.btnHighlight, G.COLORS.btnShadow);
        }
        var spr = toolSprites[tr.id];
        if (spr) {
          var ix = tr.x + ((tr.w - 16) >> 1) + (isSel ? 1 : 0);
          var iy = tr.y + ((tr.h - 16) >> 1) + (isSel ? 1 : 0);
          ctx.drawImage(spr, ix, iy);
        }
      }

      // 2. Draw Line Size Box (1x control)
      var lsr = uiLayout.lineSizeRect;
      if (lsr) {
        ctx.fillStyle = G.COLORS.white;
        ctx.fillRect(lsr.x, lsr.y, lsr.w, lsr.h);
        G.drawBox(ctx, lsr.x, lsr.y, lsr.w, lsr.h, G.COLORS.black);
        for (var li = 0; li < uiLayout.lineRows.length; li++) {
          var lr = uiLayout.lineRows[li];
          var thick = LINE_SIZES[li];
          var cy = lr.y + (lr.h >> 1);
          ctx.fillStyle = G.COLORS.black;
          ctx.fillRect(lsr.x + 14, cy - (thick >> 1), lsr.w - 19, thick);
          if (li === state.lineSizeIdx) {
            // Classic Windows 3.11 Paintbrush right-pointing arrow indicator
            ctx.fillRect(lsr.x + 3, cy, 7, 1);
            ctx.fillRect(lsr.x + 7, cy - 1, 2, 3);
            ctx.fillRect(lsr.x + 6, cy - 2, 1, 5);
            ctx.fillRect(lsr.x + 5, cy - 3, 1, 7);
          }
        }
      }
    }

    // 3. Draw Bottom Color Palette & Foreground/Background Indicator (1x control)
    if (state.showPalette && uiLayout.colorIndRect) {
      var ind = uiLayout.colorIndRect;
      ctx.fillStyle = G.COLORS.white;
      ctx.fillRect(ind.x, ind.y, ind.w, ind.h);
      G.drawBox(ctx, ind.x, ind.y, ind.w, ind.h, G.COLORS.black);

      // Outer rectangle = Background / Border color
      ctx.fillStyle = state.bgColor;
      ctx.fillRect(ind.x + 6, ind.y + 4, ind.w - 12, ind.h - 8);
      G.drawBox(ctx, ind.x + 6, ind.y + 4, ind.w - 12, ind.h - 8, G.COLORS.black);

      // Inner centered rectangle = Foreground / Fill color
      ctx.fillStyle = state.fgColor;
      ctx.fillRect(ind.x + 14, ind.y + 9, ind.w - 28, ind.h - 18);
      G.drawBox(ctx, ind.x + 14, ind.y + 9, ind.w - 28, ind.h - 18, G.COLORS.black);

      for (var si = 0; si < uiLayout.swatchRects.length; si++) {
        var sw = uiLayout.swatchRects[si];
        var colHex = state.isMono ? ((si & 1) ? '#ffffff' : '#000000') : state.palette[si];
        G.drawBox(ctx, sw.x, sw.y, sw.w, sw.h, G.COLORS.black);
        ctx.fillStyle = colHex;
        ctx.fillRect(sw.x + 1, sw.y + 1, sw.w - 2, sw.h - 2);
      }
    }

    // 4. Draw Canvas Workspace, ScrollBars & Active Tool Overlays
    var wf = uiLayout.viewFrameRect;
    var cvRaw = uiLayout.canvasViewRect;
    G.drawBox(ctx, wf.x, wf.y, wf.w - 15, wf.h - 15, G.COLORS.black);
    ctx.fillStyle = G.COLORS.btnFace;
    ctx.fillRect(cvRaw.x, cvRaw.y, cvRaw.w, cvRaw.h);

    function paintCanvasViewport(cCtx, cv) {
      cCtx.fillStyle = G.COLORS.btnFace;
      cCtx.fillRect(cv.x, cv.y, cv.w, cv.h);

      if (state.zoomMode === 'fatbits') {
        // 8x Fat-Bits Pixel Grid + 1:1 Corner Thumbnail
        var S = state.fatScale;
        var cols = Math.min(state.bmpW - state.fatX, Math.ceil(cv.w / S));
        var rows = Math.min(state.bmpH - state.fatY, Math.ceil(cv.h / S));
        if (cols > 0 && rows > 0) {
          var sub = bmpCtx.getImageData(state.fatX, state.fatY, cols, rows);
          var sd = sub.data;
          for (var fy = 0; fy < rows; fy++) {
            var pyScreen = cv.y + fy * S;
            for (var fx = 0; fx < cols; fx++) {
              var pxScreen = cv.x + fx * S;
              var off = (fy * cols + fx) * 4;
              cCtx.fillStyle = rgbToHex(sd[off], sd[off + 1], sd[off + 2]);
              cCtx.fillRect(pxScreen, pyScreen, S - 1, S - 1);
              cCtx.fillStyle = '#808080';
              cCtx.fillRect(pxScreen + S - 1, pyScreen, 1, S);
              cCtx.fillRect(pxScreen, pyScreen + S - 1, S, 1);
            }
          }
        }
        if (uiLayout.fatThumbRect) {
          var ft = uiLayout.fatThumbRect;
          cCtx.fillStyle = G.COLORS.black;
          cCtx.fillRect(ft.x - 1, ft.y - 1, ft.w + 2, ft.h + 2);
          cCtx.fillStyle = G.COLORS.white;
          cCtx.fillRect(ft.x, ft.y, ft.w, ft.h);
          cCtx.drawImage(bmpCanvas, state.fatX, state.fatY, ft.cols, ft.rows, ft.x + 1, ft.y + 1, ft.cols, ft.rows);
        }
      } else {
        // Bitmap View (1x or 2x via drawZoomedRect)
        var drawW = Math.min(cv.w, state.bmpW - state.scrollX);
        var drawH = Math.min(cv.h, state.bmpH - state.scrollY);
        if (drawW > 0 && drawH > 0) {
          cCtx.drawImage(bmpCanvas, state.scrollX, state.scrollY, drawW, drawH, cv.x, cv.y, drawW, drawH);
          if (hasPreview) {
            cCtx.drawImage(previewCanvas, state.scrollX, state.scrollY, drawW, drawH, cv.x, cv.y, drawW, drawH);
          }
          // 1px black edge right outside bitmap bounds if bitmap is smaller than viewport
          cCtx.fillStyle = G.COLORS.black;
          if (drawW < cv.w) cCtx.fillRect(cv.x + drawW, cv.y, 1, drawH + 1);
          if (drawH < cv.h) cCtx.fillRect(cv.x, cv.y + drawH, drawW + 1, 1);
        }

        // Active Floating Cutout + Dashed Marquee
        if (cutout) {
          var cox = cv.x + cutout.x - state.scrollX;
          var coy = cv.y + cutout.y - state.scrollY;
          if (cutout.lifted) {
            stampCutoutToCanvas(cCtx, cutout, cox, coy, cutout.transparent);
          }
          drawDashedMarquee(cCtx, cox, coy, cutout.w, cutout.h);
        }

        // Active Selection Drag Marquee (Pick / Scissors)
        if (activeStroke && activeStroke.kind === 'pick_drag') {
          var mx0 = cv.x + Math.min(activeStroke.x0, activeStroke.x1) - state.scrollX;
          var my0 = cv.y + Math.min(activeStroke.y0, activeStroke.y1) - state.scrollY;
          var mw = Math.abs(activeStroke.x1 - activeStroke.x0) + 1;
          var mh = Math.abs(activeStroke.y1 - activeStroke.y0) + 1;
          drawDashedMarquee(cCtx, mx0, my0, mw, mh);
        } else if (activeStroke && activeStroke.kind === 'scissors_drag' && activeStroke.pts.length > 1) {
          for (var sp = 1; sp < activeStroke.pts.length; sp++) {
            drawLineWithNib(
              cCtx,
              cv.x + activeStroke.pts[sp - 1].x - state.scrollX,
              cv.y + activeStroke.pts[sp - 1].y - state.scrollY,
              cv.x + activeStroke.pts[sp].x - state.scrollX,
              cv.y + activeStroke.pts[sp].y - state.scrollY,
              1, 'square', (sp & 1) ? '#000000' : '#ffffff'
            );
          }
        }

        // Active Text Tool Entry & Blinking Caret
        if (textEntry) {
          var txScreen = cv.x + textEntry.x - state.scrollX;
          var tyScreen = cv.y + textEntry.y - state.scrollY;
          renderStyledTextLines(cCtx, txScreen, tyScreen, textEntry.lines, textEntry.color, state.bgColor);
          if (isActive && !window.USER.hasModal() && !window.USER.hasOpenMenu() && window.USER.isCaretVisible()) {
            var lastLine = textEntry.lines[textEntry.lines.length - 1] || '';
            var caretOffX = G.measureText(lastLine, false) * state.textScale;
            var caretOffY = (textEntry.lines.length - 1) * 16 * state.textScale;
            cCtx.fillStyle = G.COLORS.black;
            cCtx.fillRect(txScreen + caretOffX, tyScreen + caretOffY, 1, 15 * state.textScale);
          }
        }

        // Eraser / Color Eraser square cursor outline on canvas
        if (pointerPos.inCanvas && (state.tool === 'eraser' || state.tool === 'color_eraser')) {
          var erRad = 2 + getLineSize();
          var ex = cv.x + pointerPos.x - state.scrollX - erRad;
          var ey = cv.y + pointerPos.y - state.scrollY - erRad;
          var es = erRad * 2 + 1;
          cCtx.fillStyle = state.bgColor;
          cCtx.fillRect(ex + 1, ey + 1, es - 2, es - 2);
          G.drawBox(cCtx, ex, ey, es, es, G.COLORS.black);
        }

        // Zoom In target-finder box following cursor (Ctrl+N mode)
        if (state.zoomMode === 'pick_zoom' && pointerPos.inCanvas) {
          var zCols = Math.max(8, Math.floor(cv.w / state.fatScale));
          var zRows = Math.max(8, Math.floor(cv.h / state.fatScale));
          var zx = Math.max(0, Math.min(Math.max(0, state.bmpW - zCols), pointerPos.x - (zCols >> 1)));
          var zy = Math.max(0, Math.min(Math.max(0, state.bmpH - zRows), pointerPos.y - (zRows >> 1)));
          drawDashedMarquee(cCtx, cv.x + zx - state.scrollX, cv.y + zy - state.scrollY, zCols, zRows);
        }
      }
    }

    if (Z === 2 && window.USER.drawZoomedRect) {
      window.USER.drawZoomedRect(ctx, cvRaw, paintCanvasViewport);
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.rect(cvRaw.x, cvRaw.y, cvRaw.w, cvRaw.h);
      ctx.clip();
      paintCanvasViewport(ctx, cvRaw);
      ctx.restore();
    }

    // Scrollbars + bottom-right corner square (always 1x Windows 3.11 controls)
    ctx.fillStyle = G.COLORS.btnFace;
    ctx.fillRect(wf.x + wf.w - 16, wf.y + wf.h - 16, 16, 16);
    G.drawScrollBar(ctx, uiLayout.vBar, sbDrag && sbDrag.axis === 'v' ? sbDrag.part : null);
    G.drawScrollBar(ctx, uiLayout.hBar, sbDrag && sbDrag.axis === 'h' ? sbDrag.part : null);

    // Optional floating Cursor Position Box (View -> Cursor Position, 1x control)
    if (state.showCursorPos) {
      var posStr = pointerPos.x + ', ' + pointerPos.y;
      var boxW = 74;
      var boxH = 20;
      var boxX = wf.x + wf.w - 16 - boxW - 4;
      var boxY = wf.y + 4;
      ctx.fillStyle = G.COLORS.white;
      ctx.fillRect(boxX, boxY, boxW, boxH);
      G.drawBox(ctx, boxX, boxY, boxW, boxH, G.COLORS.black);
      var twPos = G.measureText(posStr, false);
      G.drawTextOn(ctx, posStr, boxX + ((boxW - twPos) >> 1), boxY + 2, G.COLORS.black, false);
    }
  }

  // =========================================================================
  // 8. POINTER & KEYBOARD INPUT ROUTING
  // =========================================================================

  function screenToBmpCoords(sx, sy) {
    var cv = uiLayout.canvasViewRect;
    var Z = uiLayout.zoom || 1;
    var lx = Math.floor((sx - cv.x) / Z);
    var ly = Math.floor((sy - cv.y) / Z);
    if (state.zoomMode === 'fatbits') {
      return {
        x: Math.max(0, Math.min(state.bmpW - 1, state.fatX + Math.floor(lx / state.fatScale))),
        y: Math.max(0, Math.min(state.bmpH - 1, state.fatY + Math.floor(ly / state.fatScale)))
      };
    }
    return {
      x: Math.max(0, Math.min(state.bmpW - 1, state.scrollX + lx)),
      y: Math.max(0, Math.min(state.bmpH - 1, state.scrollY + ly))
    };
  }

  function handleScrollBarClick(axis, bar, px, py) {
    var U = window.USER;
    if (!bar || !U.ptInRect(px, py, bar.rect)) return false;
    var isFat = state.zoomMode === 'fatbits';
    var curVal = axis === 'v' ? (isFat ? state.fatY : state.scrollY) : (isFat ? state.fatX : state.scrollX);
    var maxVal = axis === 'v' ? uiLayout.maxScrollY : uiLayout.maxScrollX;
    var step = isFat ? 2 : 16;
    var page = isFat ? 10 : 80;

    function setScroll(v) {
      var clamped = Math.max(0, Math.min(maxVal, v | 0));
      if (axis === 'v') {
        if (isFat) state.fatY = clamped; else state.scrollY = clamped;
      } else {
        if (isFat) state.fatX = clamped; else state.scrollX = clamped;
      }
    }

    if (U.ptInRect(px, py, bar.decRect)) {
      sbDrag = { axis: axis, part: 'dec' };
      setScroll(curVal - step);
    } else if (U.ptInRect(px, py, bar.incRect)) {
      sbDrag = { axis: axis, part: 'inc' };
      setScroll(curVal + step);
    } else if (bar.thumbRect && U.ptInRect(px, py, bar.thumbRect)) {
      sbDrag = { axis: axis, part: 'thumb', startPos: axis === 'v' ? py : px, startVal: curVal };
    } else if (bar.thumbRect) {
      var c = axis === 'v' ? py : px;
      var ts = axis === 'v' ? bar.thumbRect.y : bar.thumbRect.x;
      if (c < ts) {
        sbDrag = { axis: axis, part: 'pageDec' };
        setScroll(curVal - page);
      } else {
        sbDrag = { axis: axis, part: 'pageInc' };
        setScroll(curVal + page);
      }
    }
    requestRedraw();
    return true;
  }

  function renderShapePreview(tool, x0, y0, x1, y1, shiftHeld, useRight) {
    clearPreview();
    hasPreview = true;
    var size = getLineSize();
    var fg = useRight ? state.bgColor : state.fgColor;
    var bg = useRight ? state.fgColor : state.bgColor;

    if (tool === 'line') {
      var le = shiftHeld ? constrainLineEnd(x0, y0, x1, y1) : { x: x1, y: y1 };
      drawLineWithNib(previewCtx, x0, y0, le.x, le.y, size, 'circle', fg);
      return;
    }
    var se = shiftHeld ? constrainSquareEnd(x0, y0, x1, y1) : { x: x1, y: y1 };
    if (tool === 'box') {
      drawRectPrimitive(previewCtx, x0, y0, se.x, se.y, false, fg, bg, size);
    } else if (tool === 'fbox') {
      // Authentic Windows 3.11 Paintbrush: Filled shapes fill with Foreground and outline with Background!
      drawRectPrimitive(previewCtx, x0, y0, se.x, se.y, true, bg, fg, size);
    } else if (tool === 'rbox') {
      drawRoundedRectPrimitive(previewCtx, x0, y0, se.x, se.y, false, fg, bg, size);
    } else if (tool === 'frbox') {
      drawRoundedRectPrimitive(previewCtx, x0, y0, se.x, se.y, true, bg, fg, size);
    } else if (tool === 'ellipse') {
      drawEllipsePrimitive(previewCtx, x0, y0, se.x, se.y, false, fg, bg, size);
    } else if (tool === 'fellipse') {
      drawEllipsePrimitive(previewCtx, x0, y0, se.x, se.y, true, bg, fg, size);
    }
  }

  function selectTool(newTool) {
    if (state.tool !== newTool) {
      commitTransientToolState(false);
      state.tool = newTool;
      saveAppState();
      requestRedraw();
    }
  }

  function onPointerDown(win, localPt, screenPt, button, modifiers) {
    var U = window.USER;
    var sx = screenPt.x;
    var sy = screenPt.y;
    var isRight = button === 2 || !!(modifiers && modifiers.ctrl && button === 0 && !U.ptInRect(sx, sy, uiLayout.canvasViewRect));

    if (state.zoomMode === 'view_pic') {
      state.zoomMode = 'normal';
      requestRedraw();
      return;
    }

    // 1. Scrollbars
    if (button === 0) {
      if (handleScrollBarClick('v', uiLayout.vBar, sx, sy)) return;
      if (handleScrollBarClick('h', uiLayout.hBar, sx, sy)) return;
    }

    // 2. Toolbox buttons
    var i;
    if (button === 0 && state.showTools) {
      for (i = 0; i < uiLayout.toolRects.length; i++) {
        var tr = uiLayout.toolRects[i];
        if (U.ptInRect(sx, sy, tr)) {
          var nowT = Date.now();
          var isDblTool = (lastToolTap.id === tr.id && nowT - lastToolTap.time < 380);
          lastToolTap = { id: tr.id, time: nowT };
          if (state.zoomMode === 'fatbits' && tr.id !== 'brush') {
            state.zoomMode = 'normal';
          }
          selectTool(tr.id);
          if (isDblTool) {
            lastToolTap.time = 0;
            if (tr.id === 'brush') openBrushShapesModal();
            else if (tr.id === 'eraser') confirmSaveIfDirty(startNewImage);
          }
          return;
        }
      }

      // 3. Line Size rows
      for (i = 0; i < uiLayout.lineRows.length; i++) {
        if (U.ptInRect(sx, sy, uiLayout.lineRows[i])) {
          state.lineSizeIdx = uiLayout.lineRows[i].idx;
          saveAppState();
          requestRedraw();
          return;
        }
      }
    }

    // 4. Palette swatches (Left = Foreground, Right / Ctrl+Left = Background, Double-click = Edit Colors)
    if (state.showPalette) {
      for (i = 0; i < uiLayout.swatchRects.length; i++) {
        var sw = uiLayout.swatchRects[i];
        if (U.ptInRect(sx, sy, sw)) {
          var colVal = state.isMono ? ((sw.idx & 1) ? '#ffffff' : '#000000') : state.palette[sw.idx];
          if (isRight) {
            state.bgIdx = sw.idx;
            state.bgColor = colVal;
          } else {
            var nowS = Date.now();
            if (!state.isMono && lastSwatchTap.idx === sw.idx && nowS - lastSwatchTap.time < 380) {
              lastSwatchTap.time = 0;
              openEditColorsModal(sw.idx);
              return;
            }
            lastSwatchTap = { idx: sw.idx, time: nowS };
            state.fgIdx = sw.idx;
            state.fgColor = colVal;
            if (textEntry) textEntry.color = colVal;
          }
          saveAppState();
          requestRedraw();
          return;
        }
      }
    }

    // 5. Drawing Canvas Area
    if (!U.ptInRect(sx, sy, uiLayout.canvasViewRect)) return;
    if (uiLayout.fatThumbScreenRect && U.ptInRect(sx, sy, uiLayout.fatThumbScreenRect)) return;

    var bp = screenToBmpCoords(sx, sy);
    pointerPos = { x: bp.x, y: bp.y, inCanvas: true };

    if (state.zoomMode === 'pick_zoom') {
      var lw = uiLayout.logCanvasW || uiLayout.canvasViewRect.w;
      var lh = uiLayout.logCanvasH || uiLayout.canvasViewRect.h;
      var zCols = Math.max(8, Math.floor(lw / state.fatScale));
      var zRows = Math.max(8, Math.floor(lh / state.fatScale));
      state.fatX = Math.max(0, Math.min(Math.max(0, state.bmpW - zCols), bp.x - (zCols >> 1)));
      state.fatY = Math.max(0, Math.min(Math.max(0, state.bmpH - zRows), bp.y - (zRows >> 1)));
      state.zoomMode = 'fatbits';
      requestRedraw();
      return;
    }

    if (state.zoomMode === 'fatbits') {
      recordUndo();
      var fatCol = button === 2 ? state.bgColor : state.fgColor;
      bmpCtx.fillStyle = fatCol;
      bmpCtx.fillRect(bp.x, bp.y, 1, 1);
      activeStroke = { kind: 'fatbits', color: fatCol };
      state.dirty = true;
      requestRedraw();
      return;
    }

    var drawCol = button === 2 ? state.bgColor : state.fgColor;
    var t = state.tool;

    // Cutout drag or new Pick / Scissors selection
    if (t === 'pick' || t === 'scissors') {
      if (cutout && U.ptInRect(bp.x, bp.y, { x: cutout.x, y: cutout.y, w: cutout.w, h: cutout.h })) {
        var cloneCopy = !!(modifiers && modifiers.ctrl && !cutout.lifted);
        liftCutoutIfNeeded(cutout, cloneCopy);
        cutout.dragging = true;
        cutout.transparent = (button !== 2);
        cutout.dragDX = bp.x - cutout.x;
        cutout.dragDY = bp.y - cutout.y;
        requestRedraw();
        return;
      }
      commitCutout();
      if (button !== 0) return;
      if (t === 'pick') {
        activeStroke = { kind: 'pick_drag', x0: bp.x, y0: bp.y, x1: bp.x, y1: bp.y };
      } else {
        activeStroke = { kind: 'scissors_drag', pts: [{ x: bp.x, y: bp.y }] };
      }
      requestRedraw();
      return;
    }

    if (t === 'text') {
      if (button !== 0) return;
      commitTextEntry();
      textEntry = { x: bp.x, y: bp.y, lines: [''], color: state.fgColor };
      if (window.USER && window.USER.resetCaretBlink) window.USER.resetCaretBlink();
      requestRedraw();
      return;
    }

    if (t === 'roller') {
      floodFillBitmap(bp.x, bp.y, drawCol);
      requestRedraw();
      return;
    }

    if (t === 'brush') {
      recordUndo();
      stampBrushNib(bmpCtx, bp.x, bp.y, getLineSize(), state.brushShape, drawCol);
      activeStroke = { kind: 'brush', prevX: bp.x, prevY: bp.y, color: drawCol };
      state.dirty = true;
      requestRedraw();
      return;
    }

    if (t === 'eraser') {
      recordUndo();
      var eRad = 2 + getLineSize();
      bmpCtx.fillStyle = state.bgColor;
      bmpCtx.fillRect(bp.x - eRad, bp.y - eRad, eRad * 2 + 1, eRad * 2 + 1);
      activeStroke = { kind: 'eraser', prevX: bp.x, prevY: bp.y, rad: eRad };
      state.dirty = true;
      requestRedraw();
      return;
    }

    if (t === 'color_eraser') {
      recordUndo();
      var ceRad = 2 + getLineSize();
      eraseColorAlongSegment(bp.x, bp.y, bp.x, bp.y, ceRad, state.fgColor, state.bgColor);
      activeStroke = { kind: 'color_eraser', prevX: bp.x, prevY: bp.y, rad: ceRad };
      state.dirty = true;
      requestRedraw();
      return;
    }

    if (t === 'airbrush') {
      recordUndo();
      sprayAirbrush(bp.x, bp.y, drawCol);
      activeStroke = { kind: 'airbrush', x: bp.x, y: bp.y, color: drawCol };
      requestRedraw();
      return;
    }

    if (t === 'curve') {
      if (!curveState) {
        curveState = {
          step: 1,
          x0: bp.x, y0: bp.y,
          x3: bp.x, y3: bp.y,
          x1: bp.x, y1: bp.y,
          x2: bp.x, y2: bp.y,
          fg: drawCol,
          size: getLineSize(),
          dragging: true
        };
      } else if (curveState.step === 2) {
        curveState.x1 = bp.x;
        curveState.y1 = bp.y;
        curveState.x2 = bp.x;
        curveState.y2 = bp.y;
        curveState.dragging = true;
      } else if (curveState.step === 3) {
        curveState.x2 = bp.x;
        curveState.y2 = bp.y;
        curveState.dragging = true;
      }
      clearPreview();
      hasPreview = true;
      drawBezierCurvePrimitive(
        previewCtx,
        curveState.x0, curveState.y0,
        curveState.x1, curveState.y1,
        curveState.x2, curveState.y2,
        curveState.x3, curveState.y3,
        curveState.size, curveState.fg
      );
      requestRedraw();
      return;
    }

    if (t === 'poly' || t === 'fpoly') {
      var nowP = Date.now();
      if (!polyState) {
        polyState = {
          filled: t === 'fpoly',
          pts: [{ x: bp.x, y: bp.y }],
          curPt: { x: bp.x, y: bp.y },
          fg: button === 2 ? state.bgColor : state.fgColor,
          bg: button === 2 ? state.fgColor : state.bgColor,
          size: getLineSize(),
          dragging: true,
          lastClick: nowP
        };
      } else {
        var p0 = polyState.pts[0];
        var nearStart = polyState.pts.length >= 2 && Math.abs(bp.x - p0.x) <= 6 && Math.abs(bp.y - p0.y) <= 6;
        var isDblPoly = (nowP - polyState.lastClick < 360);
        polyState.lastClick = nowP;
        if (nearStart || isDblPoly || button === 2) {
          finalizePolygon();
          requestRedraw();
          return;
        }
        polyState.curPt = { x: bp.x, y: bp.y };
        polyState.dragging = true;
      }
      renderPolyPreview();
      requestRedraw();
      return;
    }

    // Line / Box / Filled Box / Rounded Box / Filled Rounded Box / Ellipse / Filled Ellipse
    activeStroke = {
      kind: 'shape',
      tool: t,
      x0: bp.x,
      y0: bp.y,
      x1: bp.x,
      y1: bp.y,
      useRight: button === 2
    };
    renderShapePreview(t, bp.x, bp.y, bp.x, bp.y, !!(modifiers && modifiers.shift), button === 2);
    requestRedraw();
  }

  function renderPolyPreview() {
    if (!polyState) return;
    clearPreview();
    hasPreview = true;
    var pts = polyState.pts;
    var edgeCol = polyState.filled ? polyState.bg : polyState.fg;
    for (var i = 1; i < pts.length; i++) {
      drawLineWithNib(previewCtx, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, polyState.size, 'circle', polyState.fg);
    }
    var last = pts[pts.length - 1];
    if (polyState.curPt) {
      drawLineWithNib(previewCtx, last.x, last.y, polyState.curPt.x, polyState.curPt.y, polyState.size, 'circle', edgeCol || polyState.fg);
    }
  }

  function onPointerMove(win, localPt, screenPt, modifiers) {
    var U = window.USER;
    var sx = screenPt.x;
    var sy = screenPt.y;

    if (sbDrag && sbDrag.part === 'thumb') {
      var bar = sbDrag.axis === 'v' ? uiLayout.vBar : uiLayout.hBar;
      var maxVal = sbDrag.axis === 'v' ? uiLayout.maxScrollY : uiLayout.maxScrollX;
      if (bar && bar.thumbTravel > 0) {
        var delta = (sbDrag.axis === 'v' ? sy : sx) - sbDrag.startPos;
        var next = Math.round(sbDrag.startVal + (delta / bar.thumbTravel) * maxVal);
        var clamped = Math.max(0, Math.min(maxVal, next));
        if (state.zoomMode === 'fatbits') {
          if (sbDrag.axis === 'v') state.fatY = clamped; else state.fatX = clamped;
        } else {
          if (sbDrag.axis === 'v') state.scrollY = clamped; else state.scrollX = clamped;
        }
        requestRedraw();
      }
      return;
    }

    var inCv = U.ptInRect(sx, sy, uiLayout.canvasViewRect);
    var bp = screenToBmpCoords(sx, sy);
    var posChanged = (pointerPos.x !== bp.x || pointerPos.y !== bp.y || pointerPos.inCanvas !== inCv);
    pointerPos = { x: bp.x, y: bp.y, inCanvas: inCv };

    if (cutout && cutout.dragging) {
      var nx = bp.x - cutout.dragDX;
      var ny = bp.y - cutout.dragDY;
      if (modifiers && modifiers.shift) {
        // Famous Windows 3.11 Paintbrush Shift+drag cutout sweep trail!
        stampCutoutToCanvas(bmpCtx, cutout, nx, ny, cutout.transparent);
        state.dirty = true;
      }
      cutout.x = nx;
      cutout.y = ny;
      requestRedraw();
      return;
    }

    if (curveState && curveState.dragging) {
      if (curveState.step === 1) {
        curveState.x3 = bp.x; curveState.y3 = bp.y;
        curveState.x1 = bp.x; curveState.y1 = bp.y;
        curveState.x2 = bp.x; curveState.y2 = bp.y;
      } else if (curveState.step === 2) {
        curveState.x1 = bp.x; curveState.y1 = bp.y;
        curveState.x2 = bp.x; curveState.y2 = bp.y;
      } else if (curveState.step === 3) {
        curveState.x2 = bp.x; curveState.y2 = bp.y;
      }
      clearPreview();
      hasPreview = true;
      drawBezierCurvePrimitive(
        previewCtx,
        curveState.x0, curveState.y0,
        curveState.x1, curveState.y1,
        curveState.x2, curveState.y2,
        curveState.x3, curveState.y3,
        curveState.size, curveState.fg
      );
      requestRedraw();
      return;
    }

    if (polyState && polyState.dragging) {
      polyState.curPt = { x: bp.x, y: bp.y };
      renderPolyPreview();
      requestRedraw();
      return;
    }

    if (activeStroke) {
      if (activeStroke.kind === 'fatbits') {
        bmpCtx.fillStyle = activeStroke.color;
        bmpCtx.fillRect(bp.x, bp.y, 1, 1);
      } else if (activeStroke.kind === 'brush') {
        drawLineWithNib(bmpCtx, activeStroke.prevX, activeStroke.prevY, bp.x, bp.y, getLineSize(), state.brushShape, activeStroke.color);
        activeStroke.prevX = bp.x;
        activeStroke.prevY = bp.y;
      } else if (activeStroke.kind === 'eraser') {
        drawLineWithNib(bmpCtx, activeStroke.prevX, activeStroke.prevY, bp.x, bp.y, activeStroke.rad * 2 + 1, 'square', state.bgColor);
        activeStroke.prevX = bp.x;
        activeStroke.prevY = bp.y;
      } else if (activeStroke.kind === 'color_eraser') {
        eraseColorAlongSegment(activeStroke.prevX, activeStroke.prevY, bp.x, bp.y, activeStroke.rad, state.fgColor, state.bgColor);
        activeStroke.prevX = bp.x;
        activeStroke.prevY = bp.y;
      } else if (activeStroke.kind === 'airbrush') {
        activeStroke.x = bp.x;
        activeStroke.y = bp.y;
        sprayAirbrush(bp.x, bp.y, activeStroke.color);
      } else if (activeStroke.kind === 'pick_drag') {
        activeStroke.x1 = bp.x;
        activeStroke.y1 = bp.y;
      } else if (activeStroke.kind === 'scissors_drag') {
        var lastPt = activeStroke.pts[activeStroke.pts.length - 1];
        if (lastPt.x !== bp.x || lastPt.y !== bp.y) {
          activeStroke.pts.push({ x: bp.x, y: bp.y });
        }
      } else if (activeStroke.kind === 'shape') {
        activeStroke.x1 = bp.x;
        activeStroke.y1 = bp.y;
        renderShapePreview(activeStroke.tool, activeStroke.x0, activeStroke.y0, bp.x, bp.y, !!(modifiers && modifiers.shift), activeStroke.useRight);
      }
      requestRedraw();
      return;
    }

    if (posChanged && (state.showCursorPos || state.zoomMode === 'pick_zoom' || state.tool === 'eraser' || state.tool === 'color_eraser')) {
      requestRedraw();
    }
  }

  function onPointerUp(win, localPt, screenPt, button, modifiers) {
    if (sbDrag) {
      sbDrag = null;
      requestRedraw();
      return;
    }

    if (cutout && cutout.dragging) {
      cutout.dragging = false;
      saveAppState();
      requestRedraw();
      return;
    }

    if (curveState && curveState.dragging) {
      curveState.dragging = false;
      if (curveState.step === 1) {
        if (curveState.x0 === curveState.x3 && curveState.y0 === curveState.y3) {
          curveState = null;
          clearPreview();
        } else {
          curveState.step = 2;
        }
      } else if (curveState.step === 2) {
        curveState.step = 3;
      } else {
        recordUndo();
        drawBezierCurvePrimitive(
          bmpCtx,
          curveState.x0, curveState.y0,
          curveState.x1, curveState.y1,
          curveState.x2, curveState.y2,
          curveState.x3, curveState.y3,
          curveState.size, curveState.fg
        );
        curveState = null;
        clearPreview();
        state.dirty = true;
        saveAppState();
      }
      requestRedraw();
      return;
    }

    if (polyState && polyState.dragging) {
      polyState.dragging = false;
      if (polyState.curPt) {
        var lastP = polyState.pts[polyState.pts.length - 1];
        if (lastP.x !== polyState.curPt.x || lastP.y !== polyState.curPt.y) {
          polyState.pts.push({ x: polyState.curPt.x, y: polyState.curPt.y });
        }
      }
      renderPolyPreview();
      requestRedraw();
      return;
    }

    if (!activeStroke) return;
    var st = activeStroke;
    activeStroke = null;

    if (st.kind === 'pick_drag') {
      var px = Math.min(st.x0, st.x1);
      var py = Math.min(st.y0, st.y1);
      var pw = Math.abs(st.x1 - st.x0) + 1;
      var ph = Math.abs(st.y1 - st.y0) + 1;
      if (pw >= 2 && ph >= 2) {
        cutout = buildCutoutFromRect(px, py, pw, ph, null);
      }
    } else if (st.kind === 'scissors_drag') {
      if (st.pts.length >= 3) {
        var minX = st.pts[0].x, maxX = st.pts[0].x;
        var minY = st.pts[0].y, maxY = st.pts[0].y;
        for (var i = 1; i < st.pts.length; i++) {
          if (st.pts[i].x < minX) minX = st.pts[i].x;
          if (st.pts[i].x > maxX) maxX = st.pts[i].x;
          if (st.pts[i].y < minY) minY = st.pts[i].y;
          if (st.pts[i].y > maxY) maxY = st.pts[i].y;
        }
        if (maxX - minX >= 2 && maxY - minY >= 2) {
          cutout = buildCutoutFromRect(minX, minY, maxX - minX + 1, maxY - minY + 1, st.pts);
        }
      }
    } else if (st.kind === 'shape') {
      recordUndo();
      renderShapePreview(st.tool, st.x0, st.y0, st.x1, st.y1, !!(modifiers && modifiers.shift), st.useRight);
      bmpCtx.drawImage(previewCanvas, 0, 0);
      clearPreview();
      state.dirty = true;
      saveAppState();
    } else {
      saveAppState();
    }
    requestRedraw();
  }

  function onTwoFingerTap(win, localPt, screenPt) {
    var U = window.USER;
    if (state.showPalette) {
      for (var i = 0; i < uiLayout.swatchRects.length; i++) {
        var sw = uiLayout.swatchRects[i];
        if (U.ptInRect(screenPt.x, screenPt.y, sw)) {
          state.bgIdx = sw.idx;
          state.bgColor = state.isMono ? ((sw.idx & 1) ? '#ffffff' : '#000000') : state.palette[sw.idx];
          saveAppState();
          requestRedraw();
          return;
        }
      }
    }
  }

  function getCursor(win, localPt, screenPt) {
    var G = window.GDI;
    if (state.zoomMode === 'view_pic') return G.cursors.arrow;
    if (window.USER.ptInRect(screenPt.x, screenPt.y, uiLayout.canvasViewRect)) {
      if (state.tool === 'text' && state.zoomMode === 'normal') return G.cursors.ibeam;
      return G.cursors.cross || G.cursors.arrow;
    }
    return G.cursors.arrow;
  }

  function onKeyDown(win, e, code, key) {
    var ctrl = !!(e.ctrlKey || e.metaKey);

    if (state.zoomMode === 'view_pic') {
      e.preventDefault();
      state.zoomMode = 'normal';
      requestRedraw();
      return true;
    }

    if (code === 112) { e.preventDefault(); openHelp('contents'); return true; }

    // Escape cancels incomplete curve/polygon/pick_zoom or commits cutout/text
    if (code === 27) {
      e.preventDefault();
      if (state.zoomMode === 'pick_zoom') state.zoomMode = 'normal';
      else commitTransientToolState(true);
      requestRedraw();
      return true;
    }

    if ((ctrl && (key === 'z' || key === 'Z')) || (e.altKey && code === 8)) {
      e.preventDefault();
      performUndo();
      return true;
    }
    if (ctrl && (key === 'n' || key === 'N')) {
      e.preventDefault();
      if (state.zoomMode !== 'fatbits') onMenuCommand(win, 'zoomin');
      return true;
    }
    if (ctrl && (key === 'o' || key === 'O')) {
      e.preventDefault();
      if (state.zoomMode !== 'normal') onMenuCommand(win, 'zoomout');
      return true;
    }
    if (ctrl && (key === 'p' || key === 'P')) {
      e.preventDefault();
      onMenuCommand(win, 'viewpic');
      return true;
    }
    if (ctrl && (key === 'b' || key === 'B')) { e.preventDefault(); onMenuCommand(win, 'txt_bold'); return true; }
    if (ctrl && (key === 'i' || key === 'I')) { e.preventDefault(); onMenuCommand(win, 'txt_italic'); return true; }
    if (ctrl && (key === 'u' || key === 'U')) { e.preventDefault(); onMenuCommand(win, 'txt_under'); return true; }

    if (cutout) {
      if (ctrl && (key === 'x' || key === 'X')) { e.preventDefault(); cutCutout(); return true; }
      if (ctrl && (key === 'c' || key === 'C')) { e.preventDefault(); copyCutout(); return true; }
      if (code === 46) { e.preventDefault(); transformCutout('clear'); return true; }
    }
    if (ctrl && (key === 'v' || key === 'V')) {
      e.preventDefault();
      pasteCutout();
      return true;
    }

    // Direct canvas typing when Text ('abc') cursor is active
    if (textEntry && !ctrl && !e.altKey) {
      if (code === 8) {
        e.preventDefault();
        var curIdx = textEntry.lines.length - 1;
        if (textEntry.lines[curIdx].length > 0) {
          textEntry.lines[curIdx] = textEntry.lines[curIdx].slice(0, -1);
        } else if (curIdx > 0) {
          textEntry.lines.pop();
        }
        if (window.USER && window.USER.resetCaretBlink) window.USER.resetCaretBlink();
        requestRedraw();
        return true;
      }
      if (code === 13) {
        e.preventDefault();
        textEntry.lines.push('');
        if (window.USER && window.USER.resetCaretBlink) window.USER.resetCaretBlink();
        requestRedraw();
        return true;
      }
      if (key && key.length === 1) {
        var cc = key.charCodeAt(0);
        if (cc >= 32 && cc <= 255) {
          e.preventDefault();
          textEntry.lines[textEntry.lines.length - 1] += key;
          if (window.USER && window.USER.resetCaretBlink) window.USER.resetCaretBlink();
          requestRedraw();
          return true;
        }
      }
    }

    return false;
  }

  function getEditField() {
    if (!textEntry || state.zoomMode !== 'normal') return null;
    var G = window.GDI;
    var Z = uiLayout.zoom || 1;
    var cv = uiLayout.canvasViewRect;
    var lastLine = textEntry.lines[textEntry.lines.length - 1] || '';
    var cx = cv.x + (textEntry.x - state.scrollX + G.measureText(lastLine, false) * state.textScale) * Z;
    var cy = cv.y + (textEntry.y - state.scrollY + (textEntry.lines.length - 1) * 16 * state.textScale) * Z;
    return {
      stream: true,
      rect: cv,
      caret: { x: cx, y: cy, h: 16 * state.textScale * Z },
      type: function (del, ins) {
        if (!textEntry) return;
        while (del > 0) {
          var li = textEntry.lines.length - 1;
          if (textEntry.lines[li].length > 0) {
            textEntry.lines[li] = textEntry.lines[li].slice(0, -1);
          } else if (li > 0) {
            textEntry.lines.pop();
          }
          del--;
        }
        if (ins) {
          for (var i = 0; i < ins.length; i++) {
            var ch = ins.charAt(i);
            if (ch === '\n') textEntry.lines.push('');
            else textEntry.lines[textEntry.lines.length - 1] += ch;
          }
        }
        if (window.USER && window.USER.resetCaretBlink) window.USER.resetCaretBlink();
        requestRedraw();
      }
    };
  }

  function onTick(win) {
    if (win.closed || win.minimized) return;
    if (activeStroke && activeStroke.kind === 'airbrush') {
      sprayAirbrush(activeStroke.x, activeStroke.y, activeStroke.color);
      requestRedraw();
    }
  }

  function buildToolSprites() {
    var G = window.GDI;
    for (var i = 0; i < TOOL_IDS.length; i++) {
      var id = TOOL_IDS[i];
      toolSprites[id] = G.spriteFromGrid(TOOL_GRIDS[id]);
    }
  }

  function init() {
    buildToolSprites();
    loadFs();
    var restored = loadAppState();
    if (!restored) {
      ensureBitmaps(DEFAULT_BMP_W, DEFAULT_BMP_H, '#ffffff');
    }

    window.USER.registerWindow({
      id: 'pbrush',
      title: 'Paintbrush',
      getTitle: function () {
        return 'Paintbrush - ' + (state.fileName || '(Untitled)');
      },
      iconKey: 'pbrush',
      x: 34,
      y: 24,
      w: 548,
      h: 382,
      minW: 320,
      minH: 250,
      handlesOwnZoom: true,
      keepContainerOnZoom: true,
      resizable: true,
      maximizable: true,
      minimizable: true,
      closed: true,
      getMenus: getMenus,
      getMenuItems: getMenuItems,
      onMenuCommand: onMenuCommand,
      onCloseRequest: function () {
        commitTransientToolState(false);
        if (!state.dirty) return true;
        confirmSaveIfDirty(function () {
          state.dirty = false;
          saveAppState();
          window.USER.closeWindow('pbrush', true);
        });
        return false;
      },
      drawClient: drawClient,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      onTwoFingerTap: onTwoFingerTap,
      getCursor: getCursor,
      onKeyDown: onKeyDown,
      getEditField: getEditField,
      onTick: onTick,
      saveAppState: saveAppState
    });
  }

  window.PBRUSH = {
    init: init,
    openHelp: openHelp,
    openFile: function (name) {
      window.USER.launchApp('pbrush', false);
      confirmSaveIfDirty(function () {
        openNamedBmp(name);
      });
    }
  };
})();
