/*
 * Windows 3.11 Klondike Solitaire (SOL.EXE + CARDS.DLL + USER.EXE)
 * Pixel-perfect pure Vanilla JS implementation (ES5/iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'win311_solitaire_state_v1';

  // Exact Windows 3.11 VGA/SVGA palette matching IMG_0445.png
  var COLORS = {
    desktop: '#c0c0c0',
    felt: '#00a854',
    black: '#000000',
    white: '#ffffff',
    btnFace: '#c0c0c0',
    btnShadow: '#808080',
    btnHighlight: '#ffffff',
    activeCaption: '#0000a8',
    inactiveCaption: '#ffffff',
    captionText: '#ffffff',
    inactiveCaptionText: '#000000',
    menuBg: '#ffffff',
    menuText: '#000000',
    menuHighlight: '#0000a8',
    menuHighlightText: '#ffffff',
    disabledText: '#808080',
    dlgBorder: '#0000a8',
    helpGreen: '#008000'
  };

  var CW = 71;
  var CH = 96;
  var MIN_WIN_W = 460;
  var MIN_WIN_H = 310;
  var DEFAULT_WIN_W = 590;
  var DEFAULT_WIN_H = 430;

  var canvas = document.getElementById('win31-canvas');
  var displayCtx = canvas.getContext('2d', { alpha: false });
  var fbCanvas = document.createElement('canvas');
  var fbCtx = fbCanvas.getContext('2d', { alpha: false });
  var prescaleCanvas = document.createElement('canvas');
  var prescaleCtx = prescaleCanvas.getContext('2d', { alpha: false });
  var ctx = displayCtx;
  var useSharpPrescale = false;

  var deskW = 640;
  var deskH = 480;
  var cssScaleX = 1;
  var cssScaleY = 1;

  // Pre-processed sprite canvases
  var spritesReady = false;
  var cardFaces = [];       // [0..51] (suit * 13 + rank - 1)
  var cardInverted = [];    // [0..51] NOTSRCCOPY inverted faces
  var cardBacks = [];       // [0..11] 12 backs in Select Card Back order
  var animFrames = {};      // { robot1, robot2, castle1, beach1, beach2, hand1, hand2 }
  var sprFoundation = null; // Empty foundation crosshatch
  var sprTalonO = null;     // Green O
  var sprTalonX = null;     // Red X
  var sprIcon = null;       // 32x32 SOL.EXE icon
  var xorPattern = null;    // 8x8 checkerboard pattern for Win 3.11 tracking frame
  var cursors = {};         // Data-URI CSS cursors for desktop mouse

  // Pre-rendered bitmap font sheets by color
  var fontSheets = {};
  var glyphMeta = {};       // code -> { x, w }

  // Microsoft C Runtime LCG (exact generator used by SOL.EXE)
  var rngSeed = (Date.now() ^ 0x5f3759df) >>> 0;
  function msRand() {
    rngSeed = (Math.imul ? Math.imul(rngSeed, 214013) : ((rngSeed * 214013) % 4294967296)) + 2531011;
    rngSeed = rngSeed >>> 0;
    return (rngSeed >>> 16) & 0x7fff;
  }

  function truncDiv(a, b) {
    return (a / b) | 0;
  }

  // Persistent Window & Application State
  var winState = {
    x: 2,
    y: 2,
    w: DEFAULT_WIN_W,
    h: DEFAULT_WIN_H,
    maximized: false,
    minimized: false,
    closed: false,
    iconX: 18,
    iconY: -1, // computed relative to bottom on first minimize if < 0
    iconSelected: true
  };

  var options = {
    drawCount: 3,           // 1 or 3
    scoring: 'standard',    // 'standard' | 'vegas' | 'none'
    timed: true,
    statusBar: true,
    outlineDragging: false,
    keepScore: false,
    deckIndex: 0            // 0..11 (0 = Red/Blue diagonal weave in IMG_0445.png)
  };

  var game = {
    stock: [],
    waste: [],
    found: [[], [], [], []],
    tab: [[], [], [], [], [], [], []],
    wasteShown: 0,
    passes: 1,
    score: 0,
    vegasBank: 0,
    time: 0,
    started: false,
    won: false,
    lastBonus: 0,
    undoState: null
  };

  // Transient UI state
  var activeTitleBtn = null;  // 'sys' | 'min' | 'max' | null
  var pressedTitleBtn = false;
  var openMenu = null;        // 'sys' | 'icon_sys' | 'game' | 'help' | null
  var hoverMenuIndex = -1;
  var menuBarDrag = false;

  // Window / Icon / Dialog Move & Resize state
  var winTrack = null;        // { mode: 'move'|'resize', dir, startMX, startMY, origRect, curRect }
  var iconDrag = null;        // { startMX, startMY, origX, origY, moved }

  // Card Dragging state
  var cardDrag = null;        // { cards, srcKind, srcIndex, srcCardIdx, x, y, grabDX, grabDY, startMX, startMY, active, hoverTarget }

  // Deal animation state (row-by-row SOL.EXE brisk deal)
  var dealAnim = null;        // { steps: [...], stepIdx, acc }

  // Auto-foundation right-click animation state
  var autoPlayTimer = 0;

  // Deck back animation state (driven by 250ms tick in SOL.EXE)
  var tick250Count = 0;
  var deckAnimFrame = 0;      // 0 = base, 1 = frame1, 2 = frame2

  // Victory Bouncing Cards Cascade state
  var cascade = null;         // { canvas, ctx, queue, cur, acc, tableW, tableH }

  // Modal Dialog state ('deck' | 'options' | 'deal_again' | 'about' | 'help' | 'task_list' | null)
  var modal = null;

  // Keyboard navigation cursor on the table
  var kbCursor = { active: false, pileIndex: 0, cardSubIdx: 0, held: null };

  // Touch double-tap & two-finger tracking (iOS 12 compatible)
  var lastTapTime = 0;
  var lastTapX = -999;
  var lastTapY = -999;
  var lastTitleTapTime = 0;
  var lastSysClickTime = 0;
  var lastIconTapTime = 0;
  var twoFingerTapCandidate = false;

  // Animation loop timestamps
  var lastRafTime = 0;
  var secAccumulator = 0;
  var tick250Accumulator = 0;
  var needsRedraw = true;

  function requestRedraw() {
    needsRedraw = true;
  }

  // =========================================================================
  // 1. SPRITE ATLAS, INVERTED CARDS, BITMAP FONT & WIN 3.11 CURSORS
  // =========================================================================

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function sliceSprite(atlasImg, sx, sy, sw, sh) {
    var c = makeCanvas(sw, sh);
    var cctx = c.getContext('2d');
    cctx.imageSmoothingEnabled = false;
    cctx.drawImage(atlasImg, sx, sy, sw, sh, 0, 0, sw, sh);
    return c;
  }

  function makeInvertedCard(cardCanvas) {
    var c = makeCanvas(CW, CH);
    var cctx = c.getContext('2d');
    cctx.drawImage(cardCanvas, 0, 0);
    var imgData = cctx.getImageData(0, 0, CW, CH);
    var d = imgData.data;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 0) {
        d[i] = 255 - d[i];
        d[i + 1] = 255 - d[i + 1];
        d[i + 2] = 255 - d[i + 2];
      }
    }
    cctx.putImageData(imgData, 0, 0);
    return c;
  }

  function buildFontSheets() {
    var rawFont = window.SOL_ASSETS.font;
    var codes = Object.keys(rawFont);
    var totalW = 0;
    var i, code, entry;

    for (i = 0; i < codes.length; i++) {
      code = codes[i];
      entry = rawFont[code];
      glyphMeta[code] = { x: totalW, w: entry[0], rows: entry[1] };
      totalW += entry[0] + 1;
    }

    var paletteKeys = [
      COLORS.black,
      COLORS.white,
      COLORS.disabledText,
      COLORS.helpGreen,
      COLORS.activeCaption
    ];

    for (var p = 0; p < paletteKeys.length; p++) {
      var hex = paletteKeys[p];
      var rCol = parseInt(hex.slice(1, 3), 16);
      var gCol = parseInt(hex.slice(3, 5), 16);
      var bCol = parseInt(hex.slice(5, 7), 16);

      var sheet = makeCanvas(Math.max(1, totalW), 16);
      var sctx = sheet.getContext('2d');
      var img = sctx.createImageData(sheet.width, 16);
      var data = img.data;

      for (i = 0; i < codes.length; i++) {
        code = codes[i];
        var meta = glyphMeta[code];
        var rows = meta.rows;
        for (var ry = 0; ry < 16; ry++) {
          var bits = rows[ry];
          if (!bits) continue;
          for (var bx = 0; bx < meta.w; bx++) {
            if ((bits >> bx) & 1) {
              var idx = (ry * sheet.width + (meta.x + bx)) * 4;
              data[idx] = rCol;
              data[idx + 1] = gCol;
              data[idx + 2] = bCol;
              data[idx + 3] = 255;
            }
          }
        }
      }
      sctx.putImageData(img, 0, 0);
      fontSheets[hex] = sheet;
    }
  }

  function buildXorPattern() {
    var pCan = makeCanvas(8, 8);
    var pCtx = pCan.getContext('2d');
    pCtx.fillStyle = '#ffffff';
    for (var y = 0; y < 8; y++) {
      for (var x = 0; x < 8; x++) {
        if (((x + y) & 1) === 0) {
          pCtx.fillRect(x, y, 1, 1);
        }
      }
    }
    xorPattern = ctx.createPattern(pCan, 'repeat');
  }

  function buildWin31Cursors() {
    function cursorFromGrid(grid, hotX, hotY) {
      var h = grid.length;
      var w = grid[0].length;
      var c = makeCanvas(w, h);
      var cctx = c.getContext('2d');
      for (var y = 0; y < h; y++) {
        var row = grid[y];
        for (var x = 0; x < w; x++) {
          var ch = row.charAt(x);
          if (ch === '#') {
            cctx.fillStyle = '#000000';
            cctx.fillRect(x, y, 1, 1);
          } else if (ch === 'W') {
            cctx.fillStyle = '#ffffff';
            cctx.fillRect(x, y, 1, 1);
          }
        }
      }
      return 'url(' + c.toDataURL('image/png') + ') ' + hotX + ' ' + hotY + ', default';
    }

    // Exact Windows 3.11 white arrow cursor (as seen in IMG_0445.png)
    cursors.arrow = cursorFromGrid([
      '#...........',
      '##..........',
      '#W#.........',
      '#WW#........',
      '#WWW#.......',
      '#WWWW#......',
      '#WWWWW#.....',
      '#WWWWWW#....',
      '#WWWWWWW#...',
      '#WWWWWWWW#..',
      '#WWWWWWWWW#.',
      '#WWWWWW#####',
      '#WWW#WW#....',
      '#WW##WW#....',
      '#W#..#WW#...',
      '##...#WW#...',
      '#.....#WW#..',
      '......#WW#..',
      '.......##...'
    ], 0, 0);

    cursors.ew = cursorFromGrid([
      '....##.......##....',
      '...#W#.......#W#...',
      '..#WW#########WW#..',
      '.#WWWWWWWWWWWWWWW#.',
      '#WWWWWWWWWWWWWWWWW#',
      '.#WWWWWWWWWWWWWWW#.',
      '..#WW#########WW#..',
      '...#W#.......#W#...',
      '....##.......##....'
    ], 9, 4);

    cursors.ns = cursorFromGrid([
      '....#....',
      '...#W#...',
      '..#WWW#..',
      '.#WWWWW#.',
      '#WWWWWWW#',
      '###WWW###',
      '..#WWW#..',
      '..#WWW#..',
      '..#WWW#..',
      '..#WWW#..',
      '..#WWW#..',
      '..#WWW#..',
      '..#WWW#..',
      '###WWW###',
      '#WWWWWWW#',
      '.#WWWWW#.',
      '..#WWW#..',
      '...#W#...',
      '....#....'
    ], 4, 9);

    cursors.nwse = cursorFromGrid([
      '#######........',
      '#WWWWWW#.......',
      '#WWWW#.........',
      '#WWWWW#........',
      '#WW#WWW#.......',
      '#W#.#WWW#......',
      '##...#WWW#.....',
      '......#WWW#..##',
      '.......#WWW##W#',
      '........#WWWWW#',
      '.........#WWWW#',
      '........#WWWWW#',
      '.......#WWWWWW#',
      '........#######'
    ], 7, 7);

    cursors.nesw = cursorFromGrid([
      '........#######',
      '.......#WWWWWW#',
      '.........#WWWW#',
      '........#WWWWW#',
      '.......#WWW#WW#',
      '......#WWW#.#W#',
      '.....#WWW#...##',
      '##..#WWW#......',
      '#W##WWW#.......',
      '#WWWWW#........',
      '#WWWW#.........',
      '#WWWWW#........',
      '#WWWWWW#.......',
      '#######........'
    ], 7, 7);

    cursors.hand = cursorFromGrid([
      '.....##.........',
      '....#WW#........',
      '....#WW#........',
      '....#WW#........',
      '....#WW###......',
      '....#WW#WW###...',
      '.###WW#WW#WW##..',
      '#WW#WW#WW#WW#W#.',
      '#WWW#WWWWWWWWWW#',
      '.#WWWWWWWWWWWWW#',
      '..#WWWWWWWWWWWW#',
      '..#WWWWWWWWWWWW#',
      '...#WWWWWWWWWW#.',
      '...#WWWWWWWWWW#.',
      '....##########..'
    ], 5, 0);

    canvas.style.cursor = cursors.arrow;
  }

  function initAssets(callback) {
    var fav = document.getElementById('app-favicon');
    if (fav && window.SOL_ASSETS && window.SOL_ASSETS.iconSrc) {
      fav.href = window.SOL_ASSETS.iconSrc;
    }

    buildFontSheets();
    buildXorPattern();
    buildWin31Cursors();

    var atlasImg = new Image();
    atlasImg.onload = function () {
      for (var s = 0; s < 4; s++) {
        for (var r = 0; r < 13; r++) {
          var face = sliceSprite(atlasImg, r * CW, s * CH, CW, CH);
          cardFaces.push(face);
          cardInverted.push(makeInvertedCard(face));
        }
      }
      for (var d = 0; d < 12; d++) {
        cardBacks.push(sliceSprite(atlasImg, d * CW, 4 * CH, CW, CH));
      }
      sprFoundation = sliceSprite(atlasImg, 12 * CW, 4 * CH, CW, CH);

      animFrames.robot1 = sliceSprite(atlasImg, 0 * CW, 5 * CH, CW, CH);
      animFrames.robot2 = sliceSprite(atlasImg, 1 * CW, 5 * CH, CW, CH);
      animFrames.castle1 = sliceSprite(atlasImg, 2 * CW, 5 * CH, CW, CH);
      animFrames.beach1 = sliceSprite(atlasImg, 3 * CW, 5 * CH, CW, CH);
      animFrames.beach2 = sliceSprite(atlasImg, 4 * CW, 5 * CH, CW, CH);
      animFrames.hand1 = sliceSprite(atlasImg, 5 * CW, 5 * CH, CW, CH);
      animFrames.hand2 = sliceSprite(atlasImg, 6 * CW, 5 * CH, CW, CH);

      sprTalonO = sliceSprite(atlasImg, 7 * CW, 5 * CH, CW, CH);
      sprTalonX = sliceSprite(atlasImg, 8 * CW, 5 * CH, CW, CH);
      sprIcon = sliceSprite(atlasImg, 9 * CW, 5 * CH, 32, 32);

      spritesReady = true;
      callback();
    };
    atlasImg.src = window.SOL_ASSETS.atlasSrc;
  }

  // =========================================================================
  // 2. BITMAP TEXT & WINDOWS 3.11 GDI PRIMITIVES
  // =========================================================================

  var GLYPH_GAP = 2;
  var SPACE_WIDTH = 4;

  function stripMnemonic(str) {
    var plain = '';
    var mnemonicIndex = -1;
    var mnemonicChar = '';
    for (var i = 0; i < str.length; i++) {
      if (str.charAt(i) === '&' && i + 1 < str.length) {
        if (str.charAt(i + 1) === '&') {
          plain += '&';
          i++;
        } else {
          mnemonicIndex = plain.length;
          mnemonicChar = str.charAt(i + 1).toLowerCase();
        }
      } else {
        plain += str.charAt(i);
      }
    }
    return { plain: plain, mnemonicIndex: mnemonicIndex, mnemonicChar: mnemonicChar };
  }

  function measureText(str, hasMnemonics) {
    var text = hasMnemonics ? stripMnemonic(str).plain : str;
    if (!text || text.length === 0) return 0;
    var w = 0;
    for (var i = 0; i < text.length; i++) {
      var code = text.charCodeAt(i);
      if (code === 32) {
        w += SPACE_WIDTH;
      } else {
        var g = glyphMeta[String(code)];
        w += (g ? g.w : 5) + GLYPH_GAP;
      }
    }
    return Math.max(0, w - GLYPH_GAP);
  }

  function drawTextOn(targetCtx, text, x, y, color, hasMnemonics) {
    var sheet = fontSheets[color] || fontSheets[COLORS.black];
    var parsed = hasMnemonics ? stripMnemonic(text) : { plain: text, mnemonicIndex: -1 };
    var plain = parsed.plain;
    var cx = x | 0;
    var cy = y | 0;

    for (var i = 0; i < plain.length; i++) {
      var code = plain.charCodeAt(i);
      var adv = SPACE_WIDTH;
      var gw = SPACE_WIDTH;
      if (code !== 32) {
        var g = glyphMeta[String(code)];
        if (g) {
          gw = g.w;
          targetCtx.drawImage(sheet, g.x, 0, gw, 16, cx, cy, gw, 16);
          adv = gw + GLYPH_GAP;
        } else {
          gw = 5;
          adv = 5 + GLYPH_GAP;
        }
      }
      if (i === parsed.mnemonicIndex) {
        targetCtx.fillStyle = color;
        targetCtx.fillRect(cx - 1, cy + 13, gw + 2, 1);
      }
      cx += adv;
    }
    return cx - (x | 0);
  }

  function drawText(text, x, y, color, hasMnemonics) {
    return drawTextOn(ctx, text, x, y, color, hasMnemonics);
  }

  function drawBox(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
  }

  function drawDottedFocus(x, y, w, h) {
    ctx.fillStyle = COLORS.black;
    var k;
    for (k = 0; k < w; k += 2) {
      ctx.fillRect(x + k, y, 1, 1);
      ctx.fillRect(x + k, y + h - 1, 1, 1);
    }
    for (k = 0; k < h; k += 2) {
      ctx.fillRect(x, y + k, 1, 1);
      ctx.fillRect(x + w - 1, y + k, 1, 1);
    }
  }

  // Exact Windows 3.11 3D PushButton (with rounded/notched 1px black border, 1px white highlight, 2px dark shadow)
  function drawPushButton(x, y, w, h, label, isDefault, isPressed, isFocused, isDisabled) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    ctx.fillStyle = COLORS.btnFace;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

    // Outer 1px black border (missing the 4 extreme corners on standard Win 3.11 pushbuttons)
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(x + 1, y, w - 2, 1);
    ctx.fillRect(x + 1, y + h - 1, w - 2, 1);
    ctx.fillRect(x, y + 1, 1, h - 2);
    ctx.fillRect(x + w - 1, y + 1, 1, h - 2);

    var bx = x + 1;
    var by = y + 1;
    var bw = w - 2;
    var bh = h - 2;

    if (isDefault) {
      // Default button gets extra 1px inner black frame + corner pixels
      ctx.fillRect(x, y, w, 1);
      ctx.fillRect(x, y + h - 1, w, 1);
      ctx.fillRect(x, y, 1, h);
      ctx.fillRect(x + w - 1, y, 1, h);
      drawBox(bx, by, bw, bh, COLORS.black);
      bx += 1; by += 1; bw -= 2; bh -= 2;
    }

    if (isPressed) {
      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(bx, by, bw, 1);
      ctx.fillRect(bx, by, 1, bh);
    } else {
      // 2px highlight top/left, 2px dark gray shadow bottom/right
      ctx.fillStyle = COLORS.btnHighlight;
      ctx.fillRect(bx, by, bw - 1, 1);
      ctx.fillRect(bx + 1, by + 1, bw - 3, 1);
      ctx.fillRect(bx, by, 1, bh - 1);
      ctx.fillRect(bx + 1, by + 1, 1, bh - 3);

      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(bx + 1, by + bh - 1, bw - 1, 1);
      ctx.fillRect(bx + 2, by + bh - 2, bw - 2, 1);
      ctx.fillRect(bx + bw - 1, by + 1, 1, bh - 1);
      ctx.fillRect(bx + bw - 2, by + 2, 1, bh - 2);
    }

    if (label) {
      var tw = measureText(label, true);
      var off = isPressed ? 1 : 0;
      var tx = x + ((w - tw) >> 1) + off;
      var ty = y + ((h - 15) >> 1) + off;
      drawText(label, tx, ty, isDisabled ? COLORS.disabledText : COLORS.black, true);
      if (isFocused && !isDisabled) {
        drawDottedFocus(tx - 4, ty + 1, tw + 8, 15);
      }
    }
  }

  // Exact Windows 3.11 CheckBox (13x13 box, 1px black border, crisp diagonal cross when checked)
  function drawCheckBox(x, y, label, checked, focused, disabled) {
    var by = y + 2;
    ctx.fillStyle = disabled ? COLORS.btnFace : COLORS.white;
    ctx.fillRect(x, by, 13, 13);
    drawBox(x, by, 13, 13, disabled ? COLORS.disabledText : COLORS.black);
    if (checked) {
      ctx.fillStyle = disabled ? COLORS.disabledText : COLORS.black;
      for (var k = 2; k <= 10; k++) {
        ctx.fillRect(x + k, by + k, 1, 1);
        ctx.fillRect(x + k, by + k - 1, 1, 1);
        ctx.fillRect(x + 12 - k, by + k, 1, 1);
        ctx.fillRect(x + 12 - k, by + k - 1, 1, 1);
      }
    }
    var col = disabled ? COLORS.disabledText : COLORS.black;
    drawText(label, x + 19, y, col, true);
    if (focused && !disabled) {
      var tw = measureText(label, true);
      drawDottedFocus(x + 17, y + 1, tw + 5, 15);
    }
  }

  // Exact Windows 3.11 RadioButton (12x12 pixel circle + 6x6 dot)
  var RADIO_RING = [
    '....####....',
    '..##WWWW##..',
    '.#WWWWWWWW#.',
    '.#WWWWWWWW#.',
    '#WWWWWWWWWW#',
    '#WWWWWWWWWW#',
    '#WWWWWWWWWW#',
    '#WWWWWWWWWW#',
    '.#WWWWWWWW#.',
    '.#WWWWWWWW#.',
    '..##WWWW##..',
    '....####....'
  ];
  var RADIO_DOT = [
    '............',
    '............',
    '............',
    '....####....',
    '...######...',
    '...######...',
    '...######...',
    '...######...',
    '....####....',
    '............',
    '............',
    '............'
  ];

  function drawRadioButton(x, y, label, selected, focused, disabled) {
    var by = y + 2;
    for (var ry = 0; ry < 12; ry++) {
      var row = RADIO_RING[ry];
      for (var rx = 0; rx < 12; rx++) {
        var ch = row.charAt(rx);
        if (ch === '#') {
          ctx.fillStyle = disabled ? COLORS.disabledText : COLORS.black;
          ctx.fillRect(x + rx, by + ry, 1, 1);
        } else if (ch === 'W') {
          ctx.fillStyle = disabled ? COLORS.btnFace : COLORS.white;
          ctx.fillRect(x + rx, by + ry, 1, 1);
        }
      }
      if (selected) {
        var drow = RADIO_DOT[ry];
        for (var dx = 0; dx < 12; dx++) {
          if (drow.charAt(dx) === '#') {
            ctx.fillStyle = disabled ? COLORS.disabledText : COLORS.black;
            ctx.fillRect(x + dx, by + ry, 1, 1);
          }
        }
      }
    }
    drawText(label, x + 18, y, disabled ? COLORS.disabledText : COLORS.black, true);
    if (focused && !disabled) {
      var tw = measureText(label, true);
      drawDottedFocus(x + 16, y + 1, tw + 5, 15);
    }
  }

  function drawGroupBox(x, y, w, h, label) {
    var gy = y + 7;
    drawBox(x, gy, w, h - 7, COLORS.black);
    if (label) {
      var tw = measureText(label, true);
      ctx.fillStyle = COLORS.white;
      ctx.fillRect(x + 7, gy, tw + 6, 1);
      drawText(label, x + 10, y, COLORS.black, true);
    }
  }

  // Exact Control-Menu Button (18x18 flat #c0c0c0 with raised bar + shadow, inverted when pressed/open)
  function drawControlMenuButton(x, y, inverted) {
    ctx.fillStyle = COLORS.btnFace;
    ctx.fillRect(x, y, 18, 18);
    // 11x3 white bar with black outline at (3,7), 1px #808080 drop shadow
    ctx.fillStyle = COLORS.btnShadow;
    ctx.fillRect(x + 14, y + 8, 1, 3);
    ctx.fillRect(x + 4, y + 10, 11, 1);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(x + 3, y + 7, 11, 3);
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(x + 4, y + 8, 9, 1);

    if (inverted) {
      ctx.save();
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, 18, 18);
      ctx.restore();
    }
  }

  // Exact Minimize / Maximize / Restore 18x18 Win 3.11 Caption Buttons
  function drawTitleButton(x, y, kind, pressed) {
    ctx.fillStyle = COLORS.btnFace;
    ctx.fillRect(x, y, 18, 18);

    if (pressed) {
      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(x, y, 18, 1);
      ctx.fillRect(x, y, 1, 18);
    } else {
      ctx.fillStyle = COLORS.btnHighlight;
      ctx.fillRect(x, y, 17, 1);
      ctx.fillRect(x, y, 1, 17);
      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(x + 16, y + 1, 2, 17);
      ctx.fillRect(x + 1, y + 16, 17, 2);
    }

    var ox = pressed ? 1 : 0;
    var oy = pressed ? 1 : 0;
    ctx.fillStyle = COLORS.black;

    if (kind === 'min') {
      // Downward 7->5->3->1 triangle at y+7..10
      ctx.fillRect(x + 5 + ox, y + 7 + oy, 7, 1);
      ctx.fillRect(x + 6 + ox, y + 8 + oy, 5, 1);
      ctx.fillRect(x + 7 + ox, y + 9 + oy, 3, 1);
      ctx.fillRect(x + 8 + ox, y + 10 + oy, 1, 1);
    } else if (kind === 'max') {
      // Upward 1->3->5->7 triangle at y+7..10
      ctx.fillRect(x + 8 + ox, y + 7 + oy, 1, 1);
      ctx.fillRect(x + 7 + ox, y + 8 + oy, 3, 1);
      ctx.fillRect(x + 6 + ox, y + 9 + oy, 5, 1);
      ctx.fillRect(x + 5 + ox, y + 10 + oy, 7, 1);
    } else if (kind === 'restore') {
      // Double stacked triangles (up at y+3..6, down at y+10..13)
      ctx.fillRect(x + 8 + ox, y + 3 + oy, 1, 1);
      ctx.fillRect(x + 7 + ox, y + 4 + oy, 3, 1);
      ctx.fillRect(x + 6 + ox, y + 5 + oy, 5, 1);
      ctx.fillRect(x + 5 + ox, y + 6 + oy, 7, 1);

      ctx.fillRect(x + 5 + ox, y + 10 + oy, 7, 1);
      ctx.fillRect(x + 6 + ox, y + 11 + oy, 5, 1);
      ctx.fillRect(x + 7 + ox, y + 12 + oy, 3, 1);
      ctx.fillRect(x + 8 + ox, y + 13 + oy, 1, 1);
    }
  }

  // =========================================================================
  // 3. WINDOW GEOMETRY & TABLE LAYOUT METRICS
  // =========================================================================

  function getWindowRect() {
    if (winState.maximized) {
      return { x: 0, y: 0, w: deskW, h: deskH, frame: 0 };
    }
    return { x: winState.x | 0, y: winState.y | 0, w: winState.w | 0, h: winState.h | 0, frame: 4 };
  }

  function getWindowParts() {
    var wr = getWindowRect();
    var f = wr.frame;
    var innerX = wr.x + f;
    var innerY = wr.y + f;
    var innerW = wr.w - f * 2;
    var innerH = wr.h - f * 2;

    var titleRect = { x: innerX, y: innerY, w: innerW, h: 18 };
    var sysBtnRect = { x: innerX, y: innerY, w: 18, h: 18 };
    var maxBtnRect = { x: innerX + innerW - 18, y: innerY, w: 18, h: 18 };
    var minBtnRect = { x: innerX + innerW - 37, y: innerY, w: 18, h: 18 };
    var captionAreaRect = { x: innerX + 19, y: innerY, w: innerW - 57, h: 18 };

    var menuBarY = innerY + 19; // after 1px black line under titlebar
    var menuBarRect = { x: innerX, y: menuBarY, w: innerW, h: 18 };

    var gameMenuTabW = measureText('Game', false) + 16; // 8px pad each side
    var helpMenuTabW = measureText('Help', false) + 16;
    var gameTabRect = { x: innerX + 2, y: menuBarY, w: gameMenuTabW, h: 18 };
    var helpTabRect = { x: innerX + 2 + gameMenuTabW, y: menuBarY, w: helpMenuTabW, h: 18 };

    var statusH = options.statusBar ? 17 : 0; // 1px black top border + 16px white bar
    var feltY = menuBarY + 19;                // after 1px black line under menubar
    var feltH = Math.max(10, (innerY + innerH) - feltY - statusH);
    var feltRect = { x: innerX, y: feltY, w: innerW, h: feltH };
    var statusRect = options.statusBar
      ? { x: innerX, y: feltY + feltH, w: innerW, h: 17 }
      : null;

    return {
      wr: wr,
      innerX: innerX,
      innerY: innerY,
      innerW: innerW,
      innerH: innerH,
      titleRect: titleRect,
      sysBtnRect: sysBtnRect,
      minBtnRect: minBtnRect,
      maxBtnRect: maxBtnRect,
      captionAreaRect: captionAreaRect,
      menuBarRect: menuBarRect,
      gameTabRect: gameTabRect,
      helpTabRect: helpTabRect,
      feltRect: feltRect,
      statusRect: statusRect
    };
  }

  function getTableLayout(feltRect) {
    var w = feltRect.w;
    var h = feltRect.h;
    var rawGap = (w - 7 * CW) / 8;
    var margin = Math.min(rawGap, 18);
    if (margin < 2) margin = 2;
    var gap = (w - 2 * margin - 7 * CW) / 6;

    var colX = [];
    for (var i = 0; i < 7; i++) {
      colX.push(feltRect.x + Math.round(margin + i * (CW + gap)));
    }

    var topY = feltRect.y + 6;
    var tabY = topY + CH + 6;

    var found = [];
    for (var f = 0; f < 4; f++) {
      found.push({ x: colX[3 + f], y: topY });
    }

    return {
      felt: feltRect,
      colX: colX,
      topY: topY,
      tabY: tabY,
      stock: { x: colX[0], y: topY },
      waste: { x: colX[1], y: topY },
      found: found
    };
  }

  function getStackThickness(count) {
    var step = Math.min(Math.floor(Math.max(count - 1, 0) / 10), 3);
    return { dx: step * 2, dy: step };
  }

  function getColumnCardYs(layout, pile) {
    var downDY = 3;
    var upDY = 15;
    var maxBottom = layout.felt.y + layout.felt.h - 2;

    function calcHeight(dStep, uStep) {
      if (pile.length === 0) return CH;
      var h = 0;
      for (var i = 0; i < pile.length - 1; i++) {
        h += pile[i].up ? uStep : dStep;
      }
      return h + CH;
    }

    while (layout.tabY + calcHeight(downDY, upDY) > maxBottom && upDY > 6) {
      upDY--;
    }
    while (layout.tabY + calcHeight(downDY, upDY) > maxBottom && downDY > 1) {
      downDY--;
    }

    var ys = [];
    var cy = layout.tabY;
    for (var k = 0; k < pile.length; k++) {
      ys.push(cy);
      cy += pile[k].up ? upDY : downDY;
    }
    return ys;
  }

  function getPileRenderedCards(layout, kind, index) {
    var out = [];
    var i, th;
    if (kind === 'stock') {
      for (i = 0; i < game.stock.length; i++) {
        th = getStackThickness(i + 1);
        out.push({ x: layout.stock.x + th.dx, y: layout.stock.y + th.dy, card: game.stock[i], idx: i });
      }
    } else if (kind === 'found') {
      var fp = game.found[index];
      for (i = 0; i < fp.length; i++) {
        th = getStackThickness(i + 1);
        out.push({ x: layout.found[index].x + th.dx, y: layout.found[index].y + th.dy, card: fp[i], idx: i });
      }
    } else if (kind === 'waste') {
      var wp = game.waste;
      if (wp.length > 0) {
        var fanCount = options.drawCount === 3 ? Math.min(Math.max(game.wasteShown, 1), wp.length) : 1;
        var firstFanned = wp.length - fanCount;
        for (i = 0; i < wp.length; i++) {
          var baseIdx = Math.min(i, firstFanned);
          th = getStackThickness(baseIdx + 1);
          var fanStep = i > firstFanned ? (i - firstFanned) : 0;
          out.push({
            x: layout.waste.x + th.dx + fanStep * 14,
            y: layout.waste.y + th.dy + fanStep, // exact (+14, +1) fan offset from IMG_0445.png!
            card: wp[i],
            idx: i
          });
        }
      }
    } else if (kind === 'tab') {
      var tp = game.tab[index];
      var ys = getColumnCardYs(layout, tp);
      for (i = 0; i < tp.length; i++) {
        out.push({ x: layout.colX[index], y: ys[i], card: tp[i], idx: i });
      }
    }
    return out;
  }

  // =========================================================================
  // 4. LOCAL STORAGE PERSISTENCE
  // =========================================================================

  function clonePile(p) {
    var res = [];
    for (var i = 0; i < p.length; i++) {
      res.push({ rank: p[i].rank, suit: p[i].suit, up: !!p[i].up });
    }
    return res;
  }

  function saveState() {
    try {
      var payload = {
        v: 1,
        options: {
          drawCount: options.drawCount,
          scoring: options.scoring,
          timed: options.timed,
          statusBar: options.statusBar,
          outlineDragging: options.outlineDragging,
          keepScore: options.keepScore,
          deckIndex: options.deckIndex
        },
        winState: {
          x: winState.x,
          y: winState.y,
          w: winState.w,
          h: winState.h,
          maximized: winState.maximized,
          minimized: winState.minimized,
          closed: winState.closed,
          iconX: winState.iconX,
          iconY: winState.iconY
        },
        game: {
          stock: clonePile(game.stock),
          waste: clonePile(game.waste),
          found: [
            clonePile(game.found[0]),
            clonePile(game.found[1]),
            clonePile(game.found[2]),
            clonePile(game.found[3])
          ],
          tab: [
            clonePile(game.tab[0]),
            clonePile(game.tab[1]),
            clonePile(game.tab[2]),
            clonePile(game.tab[3]),
            clonePile(game.tab[4]),
            clonePile(game.tab[5]),
            clonePile(game.tab[6])
          ],
          wasteShown: game.wasteShown,
          passes: game.passes,
          score: game.score,
          vegasBank: game.vegasBank,
          time: game.time,
          started: game.started,
          won: game.won,
          lastBonus: game.lastBonus,
          undoState: game.undoState
        }
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      // Ignore storage errors (e.g. iOS 12 Private Browsing)
    }
  }

  function validateSavedCards(g) {
    if (!g || !Array.isArray(g.stock) || !Array.isArray(g.waste) ||
        !Array.isArray(g.found) || g.found.length !== 4 ||
        !Array.isArray(g.tab) || g.tab.length !== 7) {
      return false;
    }
    var seen = {};
    var count = 0;
    function checkPile(p) {
      if (!Array.isArray(p)) return false;
      for (var i = 0; i < p.length; i++) {
        var c = p[i];
        if (!c || typeof c.rank !== 'number' || typeof c.suit !== 'number') return false;
        if (c.rank < 1 || c.rank > 13 || c.suit < 0 || c.suit > 3) return false;
        var key = c.suit + ':' + c.rank;
        if (seen[key]) return false;
        seen[key] = true;
        count++;
      }
      return true;
    }
    if (!checkPile(g.stock) || !checkPile(g.waste)) return false;
    var k;
    for (k = 0; k < 4; k++) if (!checkPile(g.found[k])) return false;
    for (k = 0; k < 7; k++) if (!checkPile(g.tab[k])) return false;
    return count === 52;
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== 1 || !validateSavedCards(parsed.game)) return false;

      if (parsed.options) {
        options.drawCount = parsed.options.drawCount === 1 ? 1 : 3;
        if (parsed.options.scoring === 'standard' || parsed.options.scoring === 'vegas' || parsed.options.scoring === 'none') {
          options.scoring = parsed.options.scoring;
        }
        options.timed = !!parsed.options.timed;
        options.statusBar = parsed.options.statusBar !== false;
        options.outlineDragging = !!parsed.options.outlineDragging;
        options.keepScore = !!parsed.options.keepScore;
        if (typeof parsed.options.deckIndex === 'number' && parsed.options.deckIndex >= 0 && parsed.options.deckIndex < 12) {
          options.deckIndex = parsed.options.deckIndex | 0;
        }
      }

      if (parsed.winState) {
        winState.x = typeof parsed.winState.x === 'number' ? (parsed.winState.x | 0) : 2;
        winState.y = typeof parsed.winState.y === 'number' ? (parsed.winState.y | 0) : 2;
        winState.w = Math.max(MIN_WIN_W, (parsed.winState.w | 0) || DEFAULT_WIN_W);
        winState.h = Math.max(MIN_WIN_H, (parsed.winState.h | 0) || DEFAULT_WIN_H);
        winState.maximized = !!parsed.winState.maximized;
        winState.minimized = !!parsed.winState.minimized;
        winState.closed = false; // Always open ready to play when reopening browser
        if (typeof parsed.winState.iconX === 'number') winState.iconX = parsed.winState.iconX | 0;
        if (typeof parsed.winState.iconY === 'number') winState.iconY = parsed.winState.iconY | 0;
      }

      var g = parsed.game;
      game.stock = clonePile(g.stock);
      game.waste = clonePile(g.waste);
      for (var f = 0; f < 4; f++) game.found[f] = clonePile(g.found[f]);
      for (var t = 0; t < 7; t++) game.tab[t] = clonePile(g.tab[t]);
      game.wasteShown = g.wasteShown | 0;
      game.passes = Math.max(1, g.passes | 0);
      game.score = g.score | 0;
      game.vegasBank = g.vegasBank | 0;
      game.time = Math.max(0, Math.min(9999, g.time | 0));
      game.started = !!g.started && !g.won;
      game.won = !!g.won;
      game.lastBonus = g.lastBonus | 0;
      game.undoState = g.undoState && validateSavedCards(g.undoState) ? g.undoState : null;
      return true;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 5. KLONDIKE GAME ENGINE, SCORING & UNDO (SOL.EXE EXACT)
  // =========================================================================

  function cardSpriteIndex(card) {
    return card.suit * 13 + (card.rank - 1);
  }

  function isRedCard(card) {
    return card.suit === 1 || card.suit === 2;
  }

  function createSnapshot() {
    return {
      stock: clonePile(game.stock),
      waste: clonePile(game.waste),
      found: [
        clonePile(game.found[0]),
        clonePile(game.found[1]),
        clonePile(game.found[2]),
        clonePile(game.found[3])
      ],
      tab: [
        clonePile(game.tab[0]),
        clonePile(game.tab[1]),
        clonePile(game.tab[2]),
        clonePile(game.tab[3]),
        clonePile(game.tab[4]),
        clonePile(game.tab[5]),
        clonePile(game.tab[6])
      ],
      wasteShown: game.wasteShown,
      passes: game.passes,
      score: game.score,
      vegasBank: game.vegasBank
    };
  }

  function pushUndo() {
    game.undoState = createSnapshot();
  }

  function canUndo() {
    return !!game.undoState && !game.won && !cascade && !dealAnim;
  }

  function performUndo() {
    if (!canUndo()) return false;
    var s = game.undoState;
    game.stock = s.stock;
    game.waste = s.waste;
    game.found = s.found;
    game.tab = s.tab;
    game.wasteShown = s.wasteShown;
    game.passes = s.passes;
    game.score = s.score;
    game.vegasBank = s.vegasBank;
    game.undoState = null;
    saveState();
    requestRedraw();
    return true;
  }

  function addScore(delta) {
    if (options.scoring === 'none') return;
    game.score += delta;
    if (options.scoring === 'standard' && game.score < 0) {
      game.score = 0;
    }
    if (options.scoring === 'vegas') {
      game.vegasBank = game.score;
    }
  }

  function ensureClockStarted() {
    if (!game.started && !game.won) {
      game.started = true;
      secAccumulator = 0;
    }
  }

  function finishDealInstantly() {
    if (!dealAnim) return;
    while (dealAnim.stepIdx < dealAnim.steps.length) {
      var st = dealAnim.steps[dealAnim.stepIdx++];
      var c = game.stock.pop();
      if (c) {
        c.up = st.up;
        game.tab[st.col].push(c);
      }
    }
    dealAnim = null;
    saveState();
    requestRedraw();
  }

  function startNewDeal(animate) {
    stopCascade(false);
    modal = null;
    openMenu = null;
    cardDrag = null;
    autoPlayTimer = 0;

    // Build 52-card deck and perform SOL.EXE's 5-pass MS LCG shuffle (seg5:0e89)
    var deck = [];
    var s, r, pass, i, j, tmp;
    for (s = 0; s < 4; s++) {
      for (r = 1; r <= 13; r++) {
        deck.push({ rank: r, suit: s, up: false });
      }
    }
    for (pass = 0; pass < 5; pass++) {
      for (i = 0; i < 52; i++) {
        j = msRand() % 52;
        tmp = deck[i];
        deck[i] = deck[j];
        deck[j] = tmp;
      }
    }

    game.stock = deck; // all 52 in stock initially; 28 dealt row-by-row onto tableau
    game.waste = [];
    game.found = [[], [], [], []];
    game.tab = [[], [], [], [], [], [], []];
    game.wasteShown = 0;
    game.passes = 1;
    game.time = 0;
    game.started = false;
    game.won = false;
    game.lastBonus = 0;
    game.undoState = null;

    if (options.scoring === 'vegas') {
      var carry = options.keepScore ? game.vegasBank : 0;
      game.score = carry - 52;
      game.vegasBank = game.score;
    } else {
      game.score = 0;
      if (!options.keepScore) game.vegasBank = 0;
    }

    // Row-by-row order from SOL.EXE disassembly (seg4:0f19)
    var steps = [];
    for (var row = 0; row < 7; row++) {
      for (var col = row; col < 7; col++) {
        steps.push({ col: col, up: col === row });
      }
    }

    dealAnim = { steps: steps, stepIdx: 0, acc: 0 };
    if (animate === false) {
      finishDealInstantly();
    } else {
      requestRedraw();
    }
  }

  function canRecycleStock() {
    if (game.stock.length > 0 || game.waste.length === 0) return false;
    if (options.scoring === 'vegas') {
      var maxPasses = options.drawCount === 1 ? 1 : 3;
      return game.passes < maxPasses;
    }
    return true;
  }

  function clickStock(forceSingleDraw) {
    if (game.won || cascade) return;
    if (dealAnim) finishDealInstantly();

    if (game.stock.length > 0) {
      pushUndo();
      ensureClockStarted();
      var nDraw = forceSingleDraw ? 1 : options.drawCount;
      var count = Math.min(nDraw, game.stock.length);
      for (var i = 0; i < count; i++) {
        var c = game.stock.pop();
        c.up = true;
        game.waste.push(c);
      }
      game.wasteShown = count;
      saveState();
      requestRedraw();
    } else if (game.waste.length > 0) {
      if (!canRecycleStock()) return;
      pushUndo();
      ensureClockStarted();
      while (game.waste.length > 0) {
        var wc = game.waste.pop();
        wc.up = false;
        game.stock.push(wc);
      }
      game.wasteShown = 0;
      game.passes++;
      if (options.scoring === 'standard') {
        if (options.drawCount === 1 && game.passes >= 2) {
          addScore(-100);
        } else if (options.drawCount === 3 && game.passes >= 4) {
          addScore(-20);
        }
      }
      saveState();
      requestRedraw();
    }
  }

  function canDropCards(cards, destKind, destIndex) {
    if (!cards || cards.length === 0) return false;
    var lead = cards[0];
    if (destKind === 'found') {
      if (cards.length !== 1) return false;
      var fp = game.found[destIndex];
      if (fp.length === 0) {
        return lead.rank === 1;
      }
      var fTop = fp[fp.length - 1];
      return lead.suit === fTop.suit && lead.rank === fTop.rank + 1;
    }
    if (destKind === 'tab') {
      var tp = game.tab[destIndex];
      if (tp.length === 0) {
        return lead.rank === 13;
      }
      var tTop = tp[tp.length - 1];
      if (!tTop.up) return false;
      return isRedCard(lead) !== isRedCard(tTop) && lead.rank === tTop.rank - 1;
    }
    return false;
  }

  function executeMove(srcKind, srcIndex, srcCardIdx, destKind, destIndex) {
    if (srcKind === destKind && srcIndex === destIndex) return false;

    var moving = [];
    if (srcKind === 'waste') {
      if (game.waste.length === 0) return false;
      moving = [game.waste[game.waste.length - 1]];
    } else if (srcKind === 'found') {
      var sfp = game.found[srcIndex];
      if (sfp.length === 0) return false;
      moving = [sfp[sfp.length - 1]];
    } else if (srcKind === 'tab') {
      var stp = game.tab[srcIndex];
      if (srcCardIdx < 0 || srcCardIdx >= stp.length || !stp[srcCardIdx].up) return false;
      moving = stp.slice(srcCardIdx);
    }

    if (!canDropCards(moving, destKind, destIndex)) return false;

    pushUndo();
    ensureClockStarted();

    // Remove from source
    if (srcKind === 'waste') {
      game.waste.pop();
      if (game.wasteShown > 1) {
        game.wasteShown--;
      } else {
        game.wasteShown = game.waste.length > 0 ? 1 : 0;
      }
    } else if (srcKind === 'found') {
      game.found[srcIndex].pop();
    } else if (srcKind === 'tab') {
      game.tab[srcIndex].length = srcCardIdx;
    }

    // Place on destination
    var destPile = destKind === 'found' ? game.found[destIndex] : game.tab[destIndex];
    for (var i = 0; i < moving.length; i++) {
      destPile.push(moving[i]);
    }

    // Scoring (exact SOL.EXE table)
    if (options.scoring === 'standard') {
      if (srcKind === 'waste' && destKind === 'tab') addScore(5);
      else if ((srcKind === 'waste' || srcKind === 'tab') && destKind === 'found') addScore(10);
      else if (srcKind === 'found' && destKind === 'tab') addScore(-15);
    } else if (options.scoring === 'vegas') {
      if (destKind === 'found' && srcKind !== 'found') addScore(5);
      else if (srcKind === 'found' && destKind !== 'found') addScore(-5);
    }

    checkVictory();
    saveState();
    requestRedraw();
    return true;
  }

  function flipTopTableauCard(colIdx) {
    if (game.won || cascade) return false;
    var tp = game.tab[colIdx];
    if (tp.length === 0) return false;
    var top = tp[tp.length - 1];
    if (top.up) return false;

    pushUndo();
    ensureClockStarted();
    top.up = true;
    if (options.scoring === 'standard') {
      addScore(5);
    }
    saveState();
    requestRedraw();
    return true;
  }

  function tryAutoFoundationSingle(srcKind, srcIndex) {
    var card = null;
    var srcCardIdx = 0;
    if (srcKind === 'waste') {
      if (game.waste.length === 0) return false;
      srcCardIdx = game.waste.length - 1;
      card = game.waste[srcCardIdx];
    } else if (srcKind === 'tab') {
      var tp = game.tab[srcIndex];
      if (tp.length === 0) return false;
      srcCardIdx = tp.length - 1;
      card = tp[srcCardIdx];
      if (!card.up) return false;
    } else {
      return false;
    }

    for (var f = 0; f < 4; f++) {
      if (canDropCards([card], 'found', f)) {
        return executeMove(srcKind, srcIndex, srcCardIdx, 'found', f);
      }
    }
    return false;
  }

  // Right-click (or two-finger tap): send every currently eligible card up to foundations
  function stepAutoPlayFoundations() {
    if (game.won || cascade || dealAnim) return false;
    if (tryAutoFoundationSingle('waste', 0)) return true;
    for (var t = 0; t < 7; t++) {
      if (tryAutoFoundationSingle('tab', t)) return true;
    }
    return false;
  }

  function triggerRightClickAutoPlay() {
    if (stepAutoPlayFoundations()) {
      autoPlayTimer = 65;
    }
  }

  // Wes Cherry's Alt+Shift+2 Easter Egg instant win!
  function triggerInstantWinCheat() {
    if (game.won || cascade) return;
    if (dealAnim) finishDealInstantly();
    pushUndo();
    ensureClockStarted();

    var cardsMoved = 0;
    for (var f = 0; f < 4; f++) {
      cardsMoved += (13 - game.found[f].length);
      game.found[f] = [];
      for (var r = 1; r <= 13; r++) {
        game.found[f].push({ rank: r, suit: f, up: true });
      }
    }
    game.stock = [];
    game.waste = [];
    game.wasteShown = 0;
    for (var t = 0; t < 7; t++) game.tab[t] = [];

    if (options.scoring === 'standard') addScore(cardsMoved * 10);
    else if (options.scoring === 'vegas') addScore(cardsMoved * 5);

    checkVictory();
    saveState();
    requestRedraw();
  }

  // =========================================================================
  // 6. VICTORY CASCADE ANIMATION (DISASSEMBLY-EXACT seg4:1439)
  // =========================================================================

  function checkVictory() {
    for (var f = 0; f < 4; f++) {
      if (game.found[f].length !== 13) return false;
    }
    game.won = true;
    game.started = false;
    game.undoState = null;

    if (options.scoring === 'standard' && options.timed) {
      var bonus = game.time >= 30 ? truncDiv(700000, game.time) : 0;
      game.lastBonus = bonus;
      addScore(bonus);
    } else {
      game.lastBonus = 0;
    }

    startCascade();
    return true;
  }

  function startCascade() {
    var parts = getWindowParts();
    var felt = parts.feltRect;
    var layout = getTableLayout(felt);

    var cCan = makeCanvas(felt.w, felt.h);
    var cCtx = cCan.getContext('2d', { alpha: false });
    cCtx.imageSmoothingEnabled = false;

    // Render initial finished board onto the persistent trail buffer
    cCtx.fillStyle = COLORS.felt;
    cCtx.fillRect(0, 0, felt.w, felt.h);

    // Empty stock marker (O in standard/none, O or X in Vegas)
    var stockMarker = options.scoring === 'vegas' && game.passes >= (options.drawCount === 1 ? 1 : 3)
      ? sprTalonX : sprTalonO;
    if (stockMarker) {
      cCtx.drawImage(stockMarker, layout.stock.x - felt.x, layout.stock.y - felt.y);
    }

    for (var f = 0; f < 4; f++) {
      var fx = layout.found[f].x - felt.x;
      var fy = layout.found[f].y - felt.y;
      var fPile = game.found[f];
      for (var i = 0; i < fPile.length; i++) {
        var th = getStackThickness(i + 1);
        cCtx.drawImage(cardFaces[cardSpriteIndex(fPile[i])], fx + th.dx, fy + th.dy);
      }
    }

    var queue = [];
    for (var rank = 13; rank >= 1; rank--) {
      for (var fi = 0; fi < 4; fi++) {
        var card = game.found[fi][rank - 1];
        if (card) {
          queue.push({
            card: card,
            fIndex: fi,
            underRank: rank - 1,
            x: layout.found[fi].x - felt.x,
            y: layout.found[fi].y - felt.y
          });
        }
      }
    }

    cascade = {
      canvas: cCan,
      ctx: cCtx,
      queue: queue,
      cur: null,
      acc: 0,
      tableW: felt.w,
      tableH: felt.h,
      foundRel: [
        { x: layout.found[0].x - felt.x, y: layout.found[0].y - felt.y },
        { x: layout.found[1].x - felt.x, y: layout.found[1].y - felt.y },
        { x: layout.found[2].x - felt.x, y: layout.found[2].y - felt.y },
        { x: layout.found[3].x - felt.x, y: layout.found[3].y - felt.y }
      ]
    };
    requestRedraw();
  }

  function launchNextCascadeCard() {
    if (!cascade) return;
    if (cascade.queue.length === 0) {
      stopCascade(true);
      return;
    }
    var nxt = cascade.queue.shift();

    // Redraw the foundation slot without the launched card so underlying cards reveal down to empty crosshatch
    var fPos = cascade.foundRel[nxt.fIndex];
    cascade.ctx.fillStyle = COLORS.felt;
    cascade.ctx.fillRect(fPos.x, fPos.y, CW + 6, CH + 3);
    if (nxt.underRank <= 0) {
      cascade.ctx.drawImage(sprFoundation, fPos.x, fPos.y);
    } else {
      for (var i = 0; i < nxt.underRank; i++) {
        var th = getStackThickness(i + 1);
        var underCard = game.found[nxt.fIndex][i];
        cascade.ctx.drawImage(cardFaces[cardSpriteIndex(underCard)], fPos.x + th.dx, fPos.y + th.dy);
      }
    }

    var dx = (msRand() % 110) - 65;
    if (Math.abs(dx) < 15) dx = -20;
    var dy = (msRand() % 110) - 75;

    var startTh = getStackThickness(nxt.underRank + 1);
    cascade.cur = {
      sprite: cardFaces[cardSpriteIndex(nxt.card)],
      x: nxt.x + startTh.dx,
      y: nxt.y + startTh.dy,
      dx: dx,
      dy: dy
    };
  }

  function stepCascade(dtSeconds) {
    if (!cascade) return;
    cascade.acc += dtSeconds * 90; // 90 simulation steps per second
    var guard = 0;
    while (cascade && cascade.acc >= 1 && guard < 240) {
      guard++;
      cascade.acc -= 1;
      if (!cascade.cur) {
        launchNextCascadeCard();
        if (!cascade) return;
      }
      var p = cascade.cur;
      if (p.x <= -CW || p.x >= cascade.tableW) {
        cascade.cur = null;
        continue;
      }
      cascade.ctx.drawImage(p.sprite, p.x, p.y);
      p.x += truncDiv(p.dx, 10);
      p.y += truncDiv(p.dy, 10);
      p.dy += 3;
      if (p.y > cascade.tableH - CH && p.dy > 0) {
        p.y = cascade.tableH - CH;
        p.dy = truncDiv(p.dy * 8, -10);
      }
    }
    requestRedraw();
  }

  function stopCascade(openPrompt) {
    if (cascade) {
      cascade = null;
      requestRedraw();
    }
    if (openPrompt) {
      openDealAgainModal();
    }
  }

  // =========================================================================
  // 7. MENUS & MODAL DIALOGS (WINDOWS 3.11 PIXEL-EXACT)
  // =========================================================================

  function getMenuItems(menuKind) {
    if (menuKind === 'sys' || menuKind === 'icon_sys') {
      var canRestore = winState.maximized || winState.minimized;
      var canMove = !winState.maximized;
      var canSize = !winState.maximized && !winState.minimized;
      var canMin = !winState.minimized;
      var canMax = !winState.maximized;
      return [
        { id: 'restore', label: '&Restore', accel: '', enabled: canRestore },
        { id: 'move', label: '&Move', accel: '', enabled: canMove },
        { id: 'size', label: '&Size', accel: '', enabled: canSize },
        { id: 'minimize', label: 'Mi&nimize', accel: '', enabled: canMin },
        { id: 'maximize', label: 'Ma&ximize', accel: '', enabled: canMax },
        { sep: true },
        { id: 'close', label: '&Close', accel: 'Alt+F4', enabled: true },
        { sep: true },
        { id: 'switch', label: 'S&witch To...', accel: 'Ctrl+Esc', enabled: true }
      ];
    }
    if (menuKind === 'game') {
      return [
        { id: 'deal', label: '&Deal', accel: 'F2', enabled: true },
        { sep: true },
        { id: 'undo', label: '&Undo', accel: '', enabled: canUndo() },
        { id: 'deck', label: 'De&ck...', accel: '', enabled: true },
        { id: 'options', label: '&Options...', accel: '', enabled: true },
        { sep: true },
        { id: 'exit', label: 'E&xit', accel: '', enabled: true }
      ];
    }
    if (menuKind === 'help') {
      return [
        { id: 'help_contents', label: '&Contents', accel: 'F1', enabled: true },
        { id: 'help_search', label: '&Search for Help on...', accel: '', enabled: true },
        { id: 'help_howto', label: '&How to Use Help', accel: '', enabled: true },
        { sep: true },
        { id: 'about', label: '&About Solitaire...', accel: '', enabled: true }
      ];
    }
    return [];
  }

  function getMenuPopupRect(menuKind) {
    var items = getMenuItems(menuKind);
    var maxLabelW = 0;
    var maxAccelW = 0;
    var totalH = 2; // 1px top & bottom border

    for (var i = 0; i < items.length; i++) {
      if (items[i].sep) {
        totalH += 7;
      } else {
        totalH += 18;
        var lw = measureText(items[i].label, true);
        if (lw > maxLabelW) maxLabelW = lw;
        if (items[i].accel) {
          var aw = measureText(items[i].accel, false);
          if (aw > maxAccelW) maxAccelW = aw;
        }
      }
    }

    var w = 18 + maxLabelW + (maxAccelW > 0 ? 20 + maxAccelW : 0) + 14;
    var x = 0;
    var y = 0;

    if (menuKind === 'icon_sys') {
      var ic = getMinimizedIconRect();
      x = ic.x;
      y = ic.y - totalH - 2;
      if (y < 2) y = 2;
    } else {
      var parts = getWindowParts();
      if (menuKind === 'sys') {
        x = parts.sysBtnRect.x;
        y = parts.sysBtnRect.y + parts.sysBtnRect.h + 1;
      } else if (menuKind === 'game') {
        x = parts.gameTabRect.x;
        y = parts.menuBarRect.y + parts.menuBarRect.h;
      } else if (menuKind === 'help') {
        x = parts.helpTabRect.x;
        y = parts.menuBarRect.y + parts.menuBarRect.h;
      }
    }

    if (x + w > deskW - 2) x = Math.max(2, deskW - 2 - w);
    if (y + totalH > deskH - 2) y = Math.max(2, deskH - 2 - totalH);

    var itemRects = [];
    var cy = y + 1;
    for (var k = 0; k < items.length; k++) {
      if (items[k].sep) {
        itemRects.push({ x: x + 1, y: cy, w: w - 2, h: 7, item: items[k] });
        cy += 7;
      } else {
        itemRects.push({ x: x + 1, y: cy, w: w - 2, h: 18, item: items[k] });
        cy += 18;
      }
    }

    return { x: x, y: y, w: w, h: totalH, items: items, itemRects: itemRects };
  }

  function executeMenuCommand(id) {
    openMenu = null;
    hoverMenuIndex = -1;
    menuBarDrag = false;

    if (cascade && id !== 'about') {
      stopCascade(false);
    }

    switch (id) {
      case 'deal':
        startNewDeal(true);
        break;
      case 'undo':
        performUndo();
        break;
      case 'deck':
        openDeckModal();
        break;
      case 'options':
        openOptionsModal();
        break;
      case 'exit':
      case 'close':
        winState.closed = true;
        winState.minimized = false;
        saveState();
        break;
      case 'restore':
        winState.minimized = false;
        winState.maximized = false;
        winState.closed = false;
        saveState();
        break;
      case 'minimize':
        winState.minimized = true;
        winState.iconSelected = true;
        if (winState.iconY < 0) {
          winState.iconX = 18;
          winState.iconY = deskH - 64;
        }
        saveState();
        break;
      case 'maximize':
        winState.minimized = false;
        winState.maximized = true;
        saveState();
        break;
      case 'move':
      case 'size':
        // Visual cue handled naturally via titlebar/border drag
        break;
      case 'switch':
        openTaskListModal();
        break;
      case 'help_contents':
        openHelpModal('contents');
        break;
      case 'help_search':
        openHelpModal('search');
        break;
      case 'help_howto':
        openHelpModal('howto');
        break;
      case 'about':
        openAboutModal();
        break;
    }
    requestRedraw();
  }

  function centerDialog(w, h) {
    var base = winState.minimized ? { x: 0, y: 0, w: deskW, h: deskH } : getWindowRect();
    var x = base.x + ((base.w - w) >> 1);
    var y = base.y + ((base.h - h) >> 1);
    x = Math.max(4, Math.min(deskW - w - 4, x));
    y = Math.max(4, Math.min(deskH - h - 4, y));
    return { x: x | 0, y: y | 0 };
  }

  function openDeckModal() {
    var w = 368;
    var h = 228;
    var pos = centerDialog(w, h);
    modal = {
      type: 'deck',
      caption: 'Select Card Back',
      x: pos.x,
      y: pos.y,
      w: w,
      h: h,
      selectedDeck: options.deckIndex,
      focusControl: 'deck', // 'deck' | 'ok' | 'cancel'
      pressedBtn: null,
      sysPressed: false,
      dragging: null
    };
  }

  function openOptionsModal() {
    var w = 338;
    var h = 236;
    var pos = centerDialog(w, h);
    modal = {
      type: 'options',
      caption: 'Options',
      x: pos.x,
      y: pos.y,
      w: w,
      h: h,
      drawCount: options.drawCount,
      scoring: options.scoring,
      timed: options.timed,
      statusBar: options.statusBar,
      outlineDragging: options.outlineDragging,
      keepScore: options.keepScore,
      focusId: 'ok',
      pressedBtn: null,
      sysPressed: false,
      dragging: null
    };
  }

  function openDealAgainModal() {
    var w = 216;
    var h = 108;
    var pos = centerDialog(w, h);
    modal = {
      type: 'deal_again',
      caption: 'Solitaire',
      x: pos.x,
      y: pos.y,
      w: w,
      h: h,
      focusId: 'yes',
      pressedBtn: null,
      sysPressed: false,
      dragging: null
    };
  }

  function openAboutModal() {
    var w = 364;
    var h = 196;
    var pos = centerDialog(w, h);
    modal = {
      type: 'about',
      caption: 'About Solitaire',
      x: pos.x,
      y: pos.y,
      w: w,
      h: h,
      focusId: 'ok',
      pressedBtn: null,
      sysPressed: false,
      dragging: null
    };
  }

  function openTaskListModal() {
    var w = 264;
    var h = 166;
    var pos = centerDialog(w, h);
    modal = {
      type: 'task_list',
      caption: 'Task List',
      x: pos.x,
      y: pos.y,
      w: w,
      h: h,
      focusId: 'switch_btn',
      pressedBtn: null,
      sysPressed: false,
      dragging: null
    };
  }

  function openHelpModal(topic) {
    var w = Math.min(460, deskW - 16);
    var h = Math.min(340, deskH - 16);
    var pos = centerDialog(w, h);
    modal = {
      type: 'help',
      caption: 'Solitaire Help',
      x: pos.x,
      y: pos.y,
      w: w,
      h: h,
      topic: topic || 'contents',
      history: ['contents'],
      pressedBtn: null,
      sysPressed: false,
      dragging: null,
      links: []
    };
  }

  function commitDeckModal() {
    if (!modal || modal.type !== 'deck') return;
    options.deckIndex = modal.selectedDeck;
    deckAnimFrame = 0;
    modal = null;
    saveState();
    requestRedraw();
  }

  function commitOptionsModal() {
    if (!modal || modal.type !== 'options') return;
    var needRedeal = (
      modal.drawCount !== options.drawCount ||
      modal.scoring !== options.scoring ||
      modal.timed !== options.timed
    );

    var prevScoring = options.scoring;
    options.drawCount = modal.drawCount;
    options.scoring = modal.scoring;
    options.timed = modal.timed;
    options.statusBar = modal.statusBar;
    options.outlineDragging = modal.outlineDragging;
    options.keepScore = modal.keepScore;
    deckAnimFrame = 0;

    modal = null;

    if (needRedeal) {
      if (options.scoring !== 'vegas' || prevScoring !== 'vegas' || !options.keepScore) {
        game.vegasBank = 0;
      }
      startNewDeal(true);
    } else {
      saveState();
      requestRedraw();
    }
  }

  // =========================================================================
  // 8. DRAWING ENGINE (WINDOWS 3.11 DESKTOP, CHROME, CARDS, MENUS, DIALOGS)
  // =========================================================================

  function getActiveDeckSprite() {
    var base = cardBacks[options.deckIndex] || cardBacks[0];
    if (!options.timed || deckAnimFrame === 0) return base;

    // 6 = Robot, 9 = Spooky Castle, 10 = Palm Beach, 11 = Poker Hand
    if (options.deckIndex === 6) {
      return deckAnimFrame === 1 ? animFrames.robot1 : animFrames.robot2;
    }
    if (options.deckIndex === 9) {
      return deckAnimFrame === 1 ? animFrames.castle1 : base;
    }
    if (options.deckIndex === 10) {
      return deckAnimFrame === 1 ? animFrames.beach1 : animFrames.beach2;
    }
    if (options.deckIndex === 11) {
      return deckAnimFrame === 1 ? animFrames.hand1 : animFrames.hand2;
    }
    return base;
  }

  function getMinimizedIconRect() {
    var ix = winState.iconX;
    var iy = winState.iconY < 0 ? (deskH - 64) : winState.iconY;
    ix = Math.max(4, Math.min(deskW - 68, ix));
    iy = Math.max(4, Math.min(deskH - 56, iy));
    return { x: ix, y: iy, w: 64, h: 52 };
  }

  function drawDesktopIcon(label, selected) {
    var r = getMinimizedIconRect();
    if (sprIcon) {
      ctx.drawImage(sprIcon, r.x + 16, r.y + 2);
    }
    var tw = measureText(label, false);
    var lx = r.x + ((r.w - tw) >> 1);
    var ly = r.y + 36;
    if (selected) {
      ctx.fillStyle = COLORS.activeCaption;
      ctx.fillRect(lx - 3, ly, tw + 6, 16);
      drawText(label, lx, ly, COLORS.white, false);
    } else {
      drawText(label, lx, ly, COLORS.black, false);
    }
  }

  function drawWindowFrameAndChrome(parts, isWindowActive) {
    var wr = parts.wr;
    var f = wr.frame;

    if (f > 0) {
      // 4px Windows 3.11 WS_THICKFRAME: 1px black outer, 2px #c0c0c0, 1px black inner
      ctx.fillStyle = COLORS.btnFace;
      ctx.fillRect(wr.x, wr.y, wr.w, wr.h);
      drawBox(wr.x, wr.y, wr.w, wr.h, COLORS.black);
      drawBox(wr.x + 3, wr.y + 3, wr.w - 6, wr.h - 6, COLORS.black);

      // 8 Corner Sizing Ticks (exact positions verified from IMG_0445.png buttons_zoom.png)
      ctx.fillStyle = COLORS.black;
      // Top & bottom border vertical ticks at +22 and -23
      ctx.fillRect(wr.x + 22, wr.y + 1, 1, 2);
      ctx.fillRect(wr.x + wr.w - 23, wr.y + 1, 1, 2);
      ctx.fillRect(wr.x + 22, wr.y + wr.h - 3, 1, 2);
      ctx.fillRect(wr.x + wr.w - 23, wr.y + wr.h - 3, 1, 2);
      // Left & right border horizontal ticks at +22 and -23
      ctx.fillRect(wr.x + 1, wr.y + 22, 2, 1);
      ctx.fillRect(wr.x + wr.w - 3, wr.y + 22, 2, 1);
      ctx.fillRect(wr.x + 1, wr.y + wr.h - 23, 2, 1);
      ctx.fillRect(wr.x + wr.w - 3, wr.y + wr.h - 23, 2, 1);
    }

    // Title Bar
    var tb = parts.titleRect;
    ctx.fillStyle = isWindowActive ? COLORS.activeCaption : COLORS.inactiveCaption;
    ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(tb.x, tb.y + tb.h, tb.w, 1);

    // Control-Menu Box (left) + 1px black right separator
    var sysInverted = openMenu === 'sys' || (activeTitleBtn === 'sys' && pressedTitleBtn);
    drawControlMenuButton(parts.sysBtnRect.x, parts.sysBtnRect.y, sysInverted);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(parts.sysBtnRect.x + 18, tb.y, 1, 18);

    // Minimize & Maximize/Restore Buttons (right) + 1px black separators
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(parts.minBtnRect.x - 1, tb.y, 1, 18);
    drawTitleButton(parts.minBtnRect.x, parts.minBtnRect.y, 'min', activeTitleBtn === 'min' && pressedTitleBtn);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(parts.maxBtnRect.x - 1, tb.y, 1, 18);
    drawTitleButton(
      parts.maxBtnRect.x,
      parts.maxBtnRect.y,
      winState.maximized ? 'restore' : 'max',
      activeTitleBtn === 'max' && pressedTitleBtn
    );

    // Centered Title "Solitaire"
    var titleStr = 'Solitaire';
    var titleW = measureText(titleStr, false);
    var titleX = parts.captionAreaRect.x + ((parts.captionAreaRect.w - titleW) >> 1);
    drawText(
      titleStr,
      titleX,
      tb.y + 1,
      isWindowActive ? COLORS.captionText : COLORS.inactiveCaptionText,
      false
    );

    // Menu Bar (18px white bar + 1px black bottom line)
    var mb = parts.menuBarRect;
    ctx.fillStyle = COLORS.menuBg;
    ctx.fillRect(mb.x, mb.y, mb.w, mb.h);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(mb.x, mb.y + mb.h, mb.w, 1);

    // "Game" tab
    var gSel = openMenu === 'game';
    if (gSel) {
      ctx.fillStyle = COLORS.menuHighlight;
      ctx.fillRect(parts.gameTabRect.x, parts.gameTabRect.y, parts.gameTabRect.w, parts.gameTabRect.h);
    }
    drawText('&Game', parts.gameTabRect.x + 8, parts.gameTabRect.y + 1, gSel ? COLORS.menuHighlightText : COLORS.menuText, true);

    // "Help" tab
    var hSel = openMenu === 'help';
    if (hSel) {
      ctx.fillStyle = COLORS.menuHighlight;
      ctx.fillRect(parts.helpTabRect.x, parts.helpTabRect.y, parts.helpTabRect.w, parts.helpTabRect.h);
    }
    drawText('&Help', parts.helpTabRect.x + 8, parts.helpTabRect.y + 1, hSel ? COLORS.menuHighlightText : COLORS.menuText, true);
  }

  function formatStatusScore() {
    if (options.scoring === 'standard') {
      return 'Score: ' + game.score;
    }
    if (options.scoring === 'vegas') {
      if (game.score < 0) return 'Score: -$' + Math.abs(game.score);
      return 'Score: $' + game.score;
    }
    return '';
  }

  function drawStatusBar(parts) {
    if (!parts.statusRect) return;
    var sr = parts.statusRect;
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(sr.x, sr.y, sr.w, 1);
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(sr.x, sr.y + 1, sr.w, sr.h - 1);

    if (cascade) {
      var leftMsg = game.lastBonus > 0
        ? ('Bonus: ' + game.lastBonus + '   Click or press Esc to stop...')
        : 'Click or press Esc to stop...';
      drawText(leftMsg, sr.x + 6, sr.y + 1, COLORS.black, false);
    }

    var segments = [];
    var scText = formatStatusScore();
    if (scText) segments.push(scText);
    if (options.timed) segments.push('Time: ' + game.time);

    if (segments.length > 0) {
      var rightStr = segments.join(' ');
      var rw = measureText(rightStr, false);
      drawText(rightStr, sr.x + sr.w - rw - 8, sr.y + 1, COLORS.black, false);
    }
  }

  function isTargetHighlighted(kind, index, cardIdxInPile, pileLen) {
    if (!cardDrag || !cardDrag.active || !cardDrag.hoverTarget) return false;
    var ht = cardDrag.hoverTarget;
    if (ht.kind !== kind || ht.index !== index) return false;
    return cardIdxInPile === pileLen - 1;
  }

  function drawTableArea(parts) {
    var felt = parts.feltRect;
    ctx.save();
    ctx.beginPath();
    ctx.rect(felt.x, felt.y, felt.w, felt.h);
    ctx.clip();

    if (cascade) {
      ctx.fillStyle = COLORS.felt;
      ctx.fillRect(felt.x, felt.y, felt.w, felt.h);
      ctx.drawImage(cascade.canvas, felt.x, felt.y);
      ctx.restore();
      return;
    }

    ctx.fillStyle = COLORS.felt;
    ctx.fillRect(felt.x, felt.y, felt.w, felt.h);

    var layout = getTableLayout(felt);
    var backSprite = getActiveDeckSprite();
    var baseBackSprite = cardBacks[options.deckIndex] || cardBacks[0];
    var i, f, t, items, item, spr;

    // 1. Stock pile
    if (game.stock.length === 0) {
      var emptySpr = canRecycleStock() ? sprTalonO : (game.waste.length > 0 && options.scoring === 'vegas' ? sprTalonX : sprTalonO);
      if (options.scoring === 'vegas' && !canRecycleStock()) emptySpr = sprTalonX;
      ctx.drawImage(emptySpr, layout.stock.x, layout.stock.y);
    } else {
      items = getPileRenderedCards(layout, 'stock', 0);
      for (i = 0; i < items.length; i++) {
        // Animated card back draws on top card of stock!
        spr = (i === items.length - 1) ? backSprite : baseBackSprite;
        ctx.drawImage(spr, items[i].x, items[i].y);
      }
    }

    // 2. Waste pile
    items = getPileRenderedCards(layout, 'waste', 0);
    var hideWasteTop = cardDrag && cardDrag.active && !options.outlineDragging && cardDrag.srcKind === 'waste';
    var wasteDrawLen = hideWasteTop ? items.length - 1 : items.length;
    for (i = 0; i < wasteDrawLen; i++) {
      item = items[i];
      ctx.drawImage(cardFaces[cardSpriteIndex(item.card)], item.x, item.y);
    }

    // 3. Four Foundation piles
    for (f = 0; f < 4; f++) {
      ctx.drawImage(sprFoundation, layout.found[f].x, layout.found[f].y);
      items = getPileRenderedCards(layout, 'found', f);
      var hideFoundTop = cardDrag && cardDrag.active && !options.outlineDragging &&
        cardDrag.srcKind === 'found' && cardDrag.srcIndex === f;
      var foundDrawLen = hideFoundTop ? items.length - 1 : items.length;
      for (i = 0; i < foundDrawLen; i++) {
        item = items[i];
        var fInv = isTargetHighlighted('found', f, i, foundDrawLen);
        spr = fInv ? cardInverted[cardSpriteIndex(item.card)] : cardFaces[cardSpriteIndex(item.card)];
        ctx.drawImage(spr, item.x, item.y);
      }
    }

    // 4. Seven Tableau columns
    for (t = 0; t < 7; t++) {
      items = getPileRenderedCards(layout, 'tab', t);
      var tabDrawLen = items.length;
      if (cardDrag && cardDrag.active && !options.outlineDragging &&
          cardDrag.srcKind === 'tab' && cardDrag.srcIndex === t) {
        tabDrawLen = cardDrag.srcCardIdx;
      }
      for (i = 0; i < tabDrawLen; i++) {
        item = items[i];
        if (!item.card.up) {
          ctx.drawImage(baseBackSprite, item.x, item.y);
        } else {
          var tInv = isTargetHighlighted('tab', t, i, tabDrawLen);
          spr = tInv ? cardInverted[cardSpriteIndex(item.card)] : cardFaces[cardSpriteIndex(item.card)];
          ctx.drawImage(spr, item.x, item.y);
        }
      }
    }

    // 5. Keyboard navigation focus indicator (if active via arrow keys)
    if (kbCursor.active && !cardDrag && !openMenu && !modal) {
      var kr = getKeyboardCursorRect(layout);
      if (kr) {
        ctx.save();
        ctx.globalCompositeOperation = 'difference';
        drawDottedFocus(kr.x + 3, kr.y + 3, CW - 6, CH - 6);
        ctx.restore();
      }
    }

    // 6. Dragged Card(s) (Full-card dragging OR XOR Outline dragging)
    if (cardDrag && cardDrag.active) {
      var dx = cardDrag.x | 0;
      var dy = cardDrag.y | 0;
      var nCards = cardDrag.cards.length;
      if (options.outlineDragging) {
        var totalDragH = CH + (nCards - 1) * 15;
        ctx.save();
        ctx.globalCompositeOperation = 'difference';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(dx, dy, CW, 1);
        ctx.fillRect(dx, dy + totalDragH - 1, CW, 1);
        ctx.fillRect(dx, dy + 1, 1, totalDragH - 2);
        ctx.fillRect(dx + CW - 1, dy + 1, 1, totalDragH - 2);
        for (i = 1; i < nCards; i++) {
          ctx.fillRect(dx + 1, dy + i * 15, CW - 2, 1);
        }
        ctx.restore();
      } else {
        for (i = 0; i < nCards; i++) {
          ctx.drawImage(cardFaces[cardSpriteIndex(cardDrag.cards[i])], dx, dy + i * 15);
        }
      }
    }

    ctx.restore();
  }

  function drawOpenDropdownMenu() {
    if (!openMenu) return;
    var pop = getMenuPopupRect(openMenu);

    // Classic Win 3.11 flat 1px black-bordered white popup menu
    ctx.fillStyle = COLORS.menuBg;
    ctx.fillRect(pop.x, pop.y, pop.w, pop.h);
    drawBox(pop.x, pop.y, pop.w, pop.h, COLORS.black);

    for (var i = 0; i < pop.itemRects.length; i++) {
      var r = pop.itemRects[i];
      var it = r.item;
      if (it.sep) {
        ctx.fillStyle = COLORS.black;
        ctx.fillRect(pop.x + 1, r.y + 3, pop.w - 2, 1);
      } else {
        var isSel = i === hoverMenuIndex && it.enabled;
        if (isSel) {
          ctx.fillStyle = COLORS.menuHighlight;
          ctx.fillRect(r.x, r.y, r.w, r.h);
        }
        var txtCol = !it.enabled
          ? COLORS.disabledText
          : (isSel ? COLORS.menuHighlightText : COLORS.menuText);

        drawText(it.label, r.x + 16, r.y + 1, txtCol, true);
        if (it.accel) {
          var aw = measureText(it.accel, false);
          drawText(it.accel, r.x + r.w - aw - 12, r.y + 1, txtCol, false);
        }
      }
    }
  }

  // Authentic Windows 3.11 Modal Dialog Frame (WS_DLGFRAME: 1px black + 3px #0000A8 blue + 1px black)
  function drawDialogFrame(m) {
    var x = m.x;
    var y = m.y;
    var w = m.w;
    var h = m.h;

    ctx.fillStyle = COLORS.dlgBorder;
    ctx.fillRect(x, y, w, h);
    drawBox(x, y, w, h, COLORS.black);
    drawBox(x + 4, y + 4, w - 8, h - 8, COLORS.black);

    var cx = x + 5;
    var cy = y + 5;
    var cw = w - 10;

    // Caption bar
    ctx.fillStyle = COLORS.activeCaption;
    ctx.fillRect(cx, cy, cw, 18);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(cx, cy + 18, cw, 1);

    drawControlMenuButton(cx, cy, !!m.sysPressed);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(cx + 18, cy, 1, 18);

    var tw = measureText(m.caption, false);
    drawText(m.caption, cx + 19 + ((cw - 19 - tw) >> 1), cy + 1, COLORS.white, false);

    // Client area
    var clientY = cy + 19;
    var clientH = y + h - 5 - clientY;
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(cx, clientY, cw, clientH);

    return {
      cx: cx,
      cy: clientY,
      cw: cw,
      ch: clientH,
      sysRect: { x: cx, y: cy, w: 18, h: 18 },
      titleRect: { x: cx + 19, y: cy, w: cw - 19, h: 18 }
    };
  }

  function getDeckModalLayout(m, client) {
    var cards = [];
    var cardW = 47;
    var cardH = 66;
    var gapX = 9;
    var gapY = 8;
    var startX = client.cx + ((client.cw - (6 * cardW + 5 * gapX)) >> 1);
    var startY = client.cy + 12;

    for (var i = 0; i < 12; i++) {
      var col = i % 6;
      var row = (i / 6) | 0;
      cards.push({
        idx: i,
        x: startX + col * (cardW + gapX),
        y: startY + row * (cardH + gapY),
        w: cardW,
        h: cardH
      });
    }

    var btnW = 74;
    var btnH = 24;
    var btnY = client.cy + client.ch - 34;
    var okRect = { x: client.cx + (client.cw >> 1) - btnW - 12, y: btnY, w: btnW, h: btnH };
    var cancelRect = { x: client.cx + (client.cw >> 1) + 12, y: btnY, w: btnW, h: btnH };

    return { cards: cards, okRect: okRect, cancelRect: cancelRect };
  }

  function getOptionsModalLayout(m, client) {
    var cx = client.cx;
    var cy = client.cy;

    var drawGroup = { x: cx + 12, y: cy + 8, w: 142, h: 72 };
    var drawOneRect = { x: cx + 22, y: cy + 28, w: 120, h: 18 };
    var drawThreeRect = { x: cx + 22, y: cy + 50, w: 120, h: 18 };

    var scoreGroup = { x: cx + 166, y: cy + 8, w: 150, h: 92 };
    var stdRect = { x: cx + 176, y: cy + 28, w: 130, h: 18 };
    var vegasRect = { x: cx + 176, y: cy + 50, w: 130, h: 18 };
    var noneRect = { x: cx + 176, y: cy + 72, w: 130, h: 18 };

    var timedRect = { x: cx + 12, y: cy + 90, w: 142, h: 18 };
    var statusRect = { x: cx + 12, y: cy + 112, w: 142, h: 18 };
    var outlineRect = { x: cx + 12, y: cy + 134, w: 150, h: 18 };
    var keepRect = { x: cx + 176, y: cy + 112, w: 136, h: 18 };

    var btnW = 76;
    var btnH = 24;
    var btnY = cy + client.ch - 34;
    var okRect = { x: cx + (client.cw >> 1) - btnW - 14, y: btnY, w: btnW, h: btnH };
    var cancelRect = { x: cx + (client.cw >> 1) + 14, y: btnY, w: btnW, h: btnH };

    return {
      drawGroup: drawGroup,
      drawOneRect: drawOneRect,
      drawThreeRect: drawThreeRect,
      scoreGroup: scoreGroup,
      stdRect: stdRect,
      vegasRect: vegasRect,
      noneRect: noneRect,
      timedRect: timedRect,
      statusRect: statusRect,
      outlineRect: outlineRect,
      keepRect: keepRect,
      okRect: okRect,
      cancelRect: cancelRect
    };
  }

  function drawModalDialog() {
    if (!modal) return;
    var client = drawDialogFrame(modal);
    modal._client = client;

    if (modal.type === 'deck') {
      var dl = getDeckModalLayout(modal, client);
      modal._layout = dl;
      ctx.imageSmoothingEnabled = false;
      for (var i = 0; i < dl.cards.length; i++) {
        var slot = dl.cards[i];
        if (i === modal.selectedDeck) {
          ctx.fillStyle = COLORS.black;
          ctx.fillRect(slot.x - 3, slot.y - 3, slot.w + 6, slot.h + 6);
        }
        ctx.drawImage(cardBacks[i], 0, 0, CW, CH, slot.x, slot.y, slot.w, slot.h);
        drawBox(slot.x, slot.y, slot.w, slot.h, COLORS.black);
      }
      drawPushButton(dl.okRect.x, dl.okRect.y, dl.okRect.w, dl.okRect.h, 'OK', true, modal.pressedBtn === 'ok', modal.focusControl === 'ok', false);
      drawPushButton(dl.cancelRect.x, dl.cancelRect.y, dl.cancelRect.w, dl.cancelRect.h, 'Cancel', false, modal.pressedBtn === 'cancel', modal.focusControl === 'cancel', false);
    } else if (modal.type === 'options') {
      var ol = getOptionsModalLayout(modal, client);
      modal._layout = ol;

      drawGroupBox(ol.drawGroup.x, ol.drawGroup.y, ol.drawGroup.w, ol.drawGroup.h, '&Draw');
      drawRadioButton(ol.drawOneRect.x, ol.drawOneRect.y, 'Draw &One', modal.drawCount === 1, modal.focusId === 'draw1', false);
      drawRadioButton(ol.drawThreeRect.x, ol.drawThreeRect.y, 'Draw &Three', modal.drawCount === 3, modal.focusId === 'draw3', false);

      drawGroupBox(ol.scoreGroup.x, ol.scoreGroup.y, ol.scoreGroup.w, ol.scoreGroup.h, '&Scoring');
      drawRadioButton(ol.stdRect.x, ol.stdRect.y, 'St&andard', modal.scoring === 'standard', modal.focusId === 'std', false);
      drawRadioButton(ol.vegasRect.x, ol.vegasRect.y, '&Vegas', modal.scoring === 'vegas', modal.focusId === 'vegas', false);
      drawRadioButton(ol.noneRect.x, ol.noneRect.y, '&None', modal.scoring === 'none', modal.focusId === 'none', false);

      drawCheckBox(ol.timedRect.x, ol.timedRect.y, 'T&imed game', modal.timed, modal.focusId === 'timed', false);
      drawCheckBox(ol.statusRect.x, ol.statusRect.y, 'Status &bar', modal.statusBar, modal.focusId === 'status', false);
      drawCheckBox(ol.outlineRect.x, ol.outlineRect.y, 'Out&line dragging', modal.outlineDragging, modal.focusId === 'outline', false);

      // In SOL.EXE, "Keep score" is only shown/enabled when Vegas scoring is selected
      if (modal.scoring === 'vegas') {
        drawCheckBox(ol.keepRect.x, ol.keepRect.y, '&Keep score', modal.keepScore, modal.focusId === 'keep', false);
      }

      drawPushButton(ol.okRect.x, ol.okRect.y, ol.okRect.w, ol.okRect.h, 'OK', true, modal.pressedBtn === 'ok', modal.focusId === 'ok', false);
      drawPushButton(ol.cancelRect.x, ol.cancelRect.y, ol.cancelRect.w, ol.cancelRect.h, 'Cancel', false, modal.pressedBtn === 'cancel', modal.focusId === 'cancel', false);
    } else if (modal.type === 'deal_again') {
      var msg = 'Deal Again?';
      var mw = measureText(msg, false);
      drawText(msg, client.cx + ((client.cw - mw) >> 1), client.cy + 18, COLORS.black, false);

      var bw = 68;
      var bh = 24;
      var by = client.cy + client.ch - 34;
      var yesRect = { x: client.cx + (client.cw >> 1) - bw - 8, y: by, w: bw, h: bh };
      var noRect = { x: client.cx + (client.cw >> 1) + 8, y: by, w: bw, h: bh };
      modal._layout = { yesRect: yesRect, noRect: noRect };

      drawPushButton(yesRect.x, yesRect.y, yesRect.w, yesRect.h, '&Yes', modal.focusId === 'yes', modal.pressedBtn === 'yes', modal.focusId === 'yes', false);
      drawPushButton(noRect.x, noRect.y, noRect.w, noRect.h, '&No', modal.focusId === 'no', modal.pressedBtn === 'no', modal.focusId === 'no', false);
    } else if (modal.type === 'about') {
      if (sprIcon) {
        ctx.drawImage(sprIcon, client.cx + 16, client.cy + 14);
      }
      var tx = client.cx + 62;
      drawText('Microsoft Windows Solitaire', tx, client.cy + 10, COLORS.black, false);
      drawText('Version 3.11', tx, client.cy + 28, COLORS.black, false);
      drawText('Copyright (c) 1985-1993 Microsoft Corp.', tx, client.cy + 48, COLORS.black, false);
      drawText('Developed for Microsoft by Wes Cherry', tx, client.cy + 66, COLORS.black, false);

      ctx.fillStyle = COLORS.black;
      ctx.fillRect(tx, client.cy + 90, client.cw - 76, 1);

      drawText('386 Enhanced Mode', tx, client.cy + 98, COLORS.black, false);
      drawText('Memory: 16,384 KB Free', tx, client.cy + 116, COLORS.black, false);
      drawText('System Resources: 86% Free', tx, client.cy + 134, COLORS.black, false);

      var okAbout = { x: client.cx + client.cw - 84, y: client.cy + 12, w: 70, h: 24 };
      modal._layout = { okRect: okAbout };
      drawPushButton(okAbout.x, okAbout.y, okAbout.w, okAbout.h, 'OK', true, modal.pressedBtn === 'ok', true, false);
    } else if (modal.type === 'task_list') {
      // Authentic Windows 3.11 Ctrl+Esc Task List
      var listRect = { x: client.cx + 10, y: client.cy + 10, w: client.cw - 20, h: 86 };
      drawBox(listRect.x, listRect.y, listRect.w, listRect.h, COLORS.black);
      ctx.fillStyle = COLORS.activeCaption;
      ctx.fillRect(listRect.x + 1, listRect.y + 1, listRect.w - 2, 18);
      drawText('Solitaire', listRect.x + 6, listRect.y + 2, COLORS.white, false);

      var swRect = { x: client.cx + 14, y: client.cy + 106, w: 74, h: 24 };
      var endRect = { x: client.cx + 96, y: client.cy + 106, w: 74, h: 24 };
      var canRect = { x: client.cx + 178, y: client.cy + 106, w: 62, h: 24 };
      modal._layout = { listRect: listRect, swRect: swRect, endRect: endRect, canRect: canRect };

      drawPushButton(swRect.x, swRect.y, swRect.w, swRect.h, '&Switch To', true, modal.pressedBtn === 'sw', true, false);
      drawPushButton(endRect.x, endRect.y, endRect.w, endRect.h, '&End Task', false, modal.pressedBtn === 'end', false, false);
      drawPushButton(canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, modal.pressedBtn === 'cancel', false, false);
    } else if (modal.type === 'help') {
      drawWinHelpModal(modal, client);
    }
  }

  function drawWinHelpModal(m, client) {
    // Classic WINHELP.EXE button bar (#c0c0c0 with Contents | Search | Back | Close)
    var barH = 28;
    ctx.fillStyle = COLORS.btnFace;
    ctx.fillRect(client.cx, client.cy, client.cw, barH);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(client.cx, client.cy + barH, client.cw, 1);

    var bContents = { x: client.cx + 6, y: client.cy + 3, w: 74, h: 22 };
    var bSearch = { x: client.cx + 84, y: client.cy + 3, w: 68, h: 22 };
    var bBack = { x: client.cx + 156, y: client.cy + 3, w: 60, h: 22 };
    var bClose = { x: client.cx + client.cw - 70, y: client.cy + 3, w: 64, h: 22 };
    var canBack = m.history.length > 1;

    drawPushButton(bContents.x, bContents.y, bContents.w, bContents.h, '&Contents', false, m.pressedBtn === 'contents', false, false);
    drawPushButton(bSearch.x, bSearch.y, bSearch.w, bSearch.h, '&Search', false, m.pressedBtn === 'search', false, false);
    drawPushButton(bBack.x, bBack.y, bBack.w, bBack.h, '&Back', false, m.pressedBtn === 'back', false, !canBack);
    drawPushButton(bClose.x, bClose.y, bClose.w, bClose.h, 'Close', true, m.pressedBtn === 'close', false, false);

    m.links = [];
    m._layout = { bContents: bContents, bSearch: bSearch, bBack: bBack, bClose: bClose, canBack: canBack };

    var tx = client.cx + 14;
    var ty = client.cy + barH + 10;
    var lh = 18;

    function addGreenLink(label, targetTopic, x, y) {
      var lw = drawText(label, x, y, COLORS.helpGreen, false);
      ctx.fillStyle = COLORS.helpGreen;
      ctx.fillRect(x, y + 14, lw, 1);
      m.links.push({ x: x, y: y, w: lw, h: 16, topic: targetTopic });
    }

    if (m.topic === 'contents' || m.topic === 'search') {
      drawText(m.topic === 'search' ? 'Select a Help Topic:' : 'Solitaire Help Index', tx, ty, COLORS.helpGreen, false);
      ty += lh + 6;
      drawText('Object: Build all four suit stacks from Ace to King.', tx, ty, COLORS.black, false);
      ty += lh + 8;
      addGreenLink('How to Play Solitaire', 'rules', tx, ty); ty += lh + 3;
      addGreenLink('Keeping Score (Standard & Vegas)', 'scoring', tx, ty); ty += lh + 3;
      addGreenLink('Game Options & Card Backs', 'options_help', tx, ty); ty += lh + 3;
      addGreenLink('Keyboard & Mouse Shortcuts', 'keys', tx, ty); ty += lh + 3;
      addGreenLink('How to Use Help', 'howto', tx, ty);
    } else if (m.topic === 'rules') {
      drawText('How to Play Solitaire', tx, ty, COLORS.helpGreen, false); ty += lh + 6;
      var rLines = [
        '1. Build row stacks down in alternating colors',
        '   (for example, a red 9 on a black 10).',
        '2. Only a King (or stack led by a King) can fill',
        '   an empty row space.',
        '3. Click the deck at top-left to turn over cards.',
        '4. Click any exposed face-down card in a row stack',
        '   to turn it face up.',
        '5. Double-click a card to move it to its suit',
        '   stack, or right-click to send all eligible cards.'
      ];
      for (var i = 0; i < rLines.length; i++) {
        drawText(rLines[i], tx, ty, COLORS.black, false);
        ty += 17;
      }
    } else if (m.topic === 'scoring') {
      drawText('Keeping Score', tx, ty, COLORS.helpGreen, false); ty += lh + 4;
      var sLines = [
        'Standard Scoring:',
        '  Deck to row stack: +5     Turn over row card: +5',
        '  Any card to suit stack: +10   Suit to row: -15',
        '  Recycle deck (Draw One): -100 after 1st pass',
        '  Recycle deck (Draw Three): -20 after 3rd pass',
        '  Timed game: -2 every 10s; Win bonus: 700000 / sec',
        '',
        'Vegas Scoring:',
        '  Wager $52 per deal; win $5 per suit-stack card.',
        '  1 pass in Draw One, 3 passes in Draw Three.'
      ];
      for (var j = 0; j < sLines.length; j++) {
        drawText(sLines[j], tx, ty, COLORS.black, false);
        ty += 17;
      }
    } else if (m.topic === 'options_help') {
      drawText('Options & Card Backs', tx, ty, COLORS.helpGreen, false); ty += lh + 6;
      var oLines = [
        '- Deck: Choose from 12 classic card backs.',
        '  (Robot, Castle, Beach, and Hand animate in',
        '  Timed Games!)',
        '- Draw One / Draw Three: Cards turned per click.',
        '- Outline dragging: Drag XOR card outlines.',
        '- Keep score: Carry Vegas balance across deals.'
      ];
      for (var n = 0; n < oLines.length; n++) {
        drawText(oLines[n], tx, ty, COLORS.black, false);
        ty += 18;
      }
    } else if (m.topic === 'keys') {
      drawText('Keyboard & Touch Controls', tx, ty, COLORS.helpGreen, false); ty += lh + 6;
      var kLines = [
        'F2: Deal new game       F1: Solitaire Help',
        'Ctrl+Z / Alt+Bksp: Undo last move',
        'Arrow Keys: Move cursor across piles',
        'Space / Enter: Turn deck, flip, pick up, or drop',
        'Double-click / Double-tap: Send card to suit stack',
        'Right-click / 2-finger tap: Auto-send eligible cards'
      ];
      for (var mIdx = 0; mIdx < kLines.length; mIdx++) {
        drawText(kLines[mIdx], tx, ty, COLORS.black, false);
        ty += 18;
      }
    } else if (m.topic === 'howto') {
      drawText('How to Use Help', tx, ty, COLORS.helpGreen, false); ty += lh + 6;
      drawText('Click any green underlined topic to jump to that', tx, ty, COLORS.black, false); ty += 18;
      drawText('page. Choose Contents to return to the main index,', tx, ty, COLORS.black, false); ty += 18;
      drawText('or Back to revisit the previous topic.', tx, ty, COLORS.black, false); ty += 24;
      addGreenLink('Return to Solitaire Help Index', 'contents', tx, ty);
    }
  }

  // Authentic Windows 3.11 4px Checkerboard XOR Tracking Frame when moving/resizing window!
  function drawXorTrackingRect(r) {
    var x = r.x | 0;
    var y = r.y | 0;
    var w = r.w | 0;
    var h = r.h | 0;
    var t = 4;
    ctx.save();
    ctx.globalCompositeOperation = 'difference';
    ctx.fillStyle = xorPattern || '#ffffff';
    ctx.fillRect(x, y, w, t);
    ctx.fillRect(x, y + h - t, w, t);
    ctx.fillRect(x, y + t, t, h - t * 2);
    ctx.fillRect(x + w - t, y + t, t, h - t * 2);
    ctx.restore();
  }

  function renderFrame() {
    if (!spritesReady) return;
    ctx.imageSmoothingEnabled = false;

    // 1. Official Windows 3.11 Desktop (#c0c0c0)
    ctx.fillStyle = COLORS.desktop;
    ctx.fillRect(0, 0, deskW, deskH);

    if (winState.closed || winState.minimized) {
      drawDesktopIcon('Solitaire', winState.iconSelected);
    } else {
      var parts = getWindowParts();
      var isWinActive = !modal;
      drawWindowFrameAndChrome(parts, isWinActive);
      drawTableArea(parts);
      drawStatusBar(parts);
    }

    // 2. Open Dropdown Menu (System / Icon System / Game / Help)
    drawOpenDropdownMenu();

    // 3. Modal Dialog (Select Card Back / Options / Deal Again? / About / Help / Task List)
    drawModalDialog();

    // 4. Windows 3.11 XOR Move/Resize Tracking Frame
    if (winTrack && winTrack.curRect) {
      drawXorTrackingRect(winTrack.curRect);
    }
    if (modal && modal.dragging && modal.dragging.curRect) {
      drawXorTrackingRect(modal.dragging.curRect);
    }

    if (useSharpPrescale) {
      prescaleCtx.imageSmoothingEnabled = false;
      prescaleCtx.drawImage(fbCanvas, 0, 0, deskW, deskH, 0, 0, prescaleCanvas.width, prescaleCanvas.height);
      displayCtx.imageSmoothingEnabled = true;
      displayCtx.drawImage(prescaleCanvas, 0, 0, prescaleCanvas.width, prescaleCanvas.height, 0, 0, canvas.width, canvas.height);
    }
  }

  // =========================================================================
  // 9. POINTER, TOUCH (iOS 12) & KEYBOARD INPUT HANDLING
  // =========================================================================

  function ptInRect(px, py, r) {
    return !!r && px >= r.x && py >= r.y && px < r.x + r.w && py < r.y + r.h;
  }

  function rectsIntersectArea(a, b) {
    var x1 = Math.max(a.x, b.x);
    var y1 = Math.max(a.y, b.y);
    var x2 = Math.min(a.x + a.w, b.x + b.w);
    var y2 = Math.min(a.y + a.h, b.y + b.h);
    if (x2 <= x1 || y2 <= y1) return 0;
    return (x2 - x1) * (y2 - y1);
  }

  function findBestDropTarget(dragRect, cards, srcKind, srcIndex) {
    if (winState.minimized || winState.closed) return null;
    var parts = getWindowParts();
    var layout = getTableLayout(parts.feltRect);
    var best = null;
    var bestArea = 0;

    // Foundations
    for (var f = 0; f < 4; f++) {
      if (srcKind === 'found' && srcIndex === f) continue;
      if (!canDropCards(cards, 'found', f)) continue;
      var fItems = getPileRenderedCards(layout, 'found', f);
      var fBox = fItems.length > 0
        ? { x: fItems[fItems.length - 1].x, y: fItems[fItems.length - 1].y, w: CW, h: CH }
        : { x: layout.found[f].x, y: layout.found[f].y, w: CW, h: CH };
      var fArea = rectsIntersectArea(dragRect, fBox);
      if (fArea > bestArea) {
        bestArea = fArea;
        best = { kind: 'found', index: f };
      }
    }

    // Tableau columns
    for (var t = 0; t < 7; t++) {
      if (srcKind === 'tab' && srcIndex === t) continue;
      if (!canDropCards(cards, 'tab', t)) continue;
      var tItems = getPileRenderedCards(layout, 'tab', t);
      var tBox = tItems.length > 0
        ? { x: tItems[tItems.length - 1].x, y: tItems[tItems.length - 1].y, w: CW, h: CH }
        : { x: layout.colX[t], y: layout.tabY, w: CW, h: CH };
      var tArea = rectsIntersectArea(dragRect, tBox);
      if (tArea > bestArea) {
        bestArea = tArea;
        best = { kind: 'tab', index: t };
      }
    }

    return best;
  }

  function getResizeEdge(px, py, isTouch) {
    if (winState.maximized || winState.minimized || winState.closed) return null;
    var wr = getWindowRect();
    var pad = isTouch ? 8 : 0; // slightly wider outer touch grab halo on iOS 12
    var outer = { x: wr.x - pad, y: wr.y - pad, w: wr.w + pad * 2, h: wr.h + pad * 2 };
    var inner = { x: wr.x + 4, y: wr.y + 4, w: wr.w - 8, h: wr.h - 8 };

    if (!ptInRect(px, py, outer) || ptInRect(px, py, inner)) return null;

    var nearL = px < wr.x + 22;
    var nearR = px >= wr.x + wr.w - 22;
    var nearT = py < wr.y + 22;
    var nearB = py >= wr.y + wr.h - 22;

    if (nearT && nearL) return 'nw';
    if (nearT && nearR) return 'ne';
    if (nearB && nearL) return 'sw';
    if (nearB && nearR) return 'se';
    if (py < wr.y + 4) return 'n';
    if (py >= wr.y + wr.h - 4) return 's';
    if (px < wr.x + 4) return 'w';
    if (px >= wr.x + wr.w - 4) return 'e';
    return null;
  }

  function updateMouseCursor(px, py) {
    if (modal) {
      if (modal.type === 'help' && modal.links) {
        for (var i = 0; i < modal.links.length; i++) {
          if (ptInRect(px, py, modal.links[i])) {
            canvas.style.cursor = cursors.hand;
            return;
          }
        }
      }
      canvas.style.cursor = cursors.arrow;
      return;
    }
    if (openMenu || winTrack || cardDrag) return;

    var edge = getResizeEdge(px, py, false);
    if (edge === 'n' || edge === 's') canvas.style.cursor = cursors.ns;
    else if (edge === 'e' || edge === 'w') canvas.style.cursor = cursors.ew;
    else if (edge === 'nw' || edge === 'se') canvas.style.cursor = cursors.nwse;
    else if (edge === 'ne' || edge === 'sw') canvas.style.cursor = cursors.nesw;
    else canvas.style.cursor = cursors.arrow;
  }

  function hitTestTable(px, py) {
    var parts = getWindowParts();
    if (!ptInRect(px, py, parts.feltRect)) return null;
    var layout = getTableLayout(parts.feltRect);
    var i, items;

    // Stock
    items = getPileRenderedCards(layout, 'stock', 0);
    for (i = items.length - 1; i >= 0; i--) {
      if (ptInRect(px, py, { x: items[i].x, y: items[i].y, w: CW, h: CH })) {
        return { kind: 'stock', index: 0, cardIdx: i };
      }
    }
    if (ptInRect(px, py, { x: layout.stock.x, y: layout.stock.y, w: CW, h: CH })) {
      return { kind: 'stock', index: 0, cardIdx: -1 };
    }

    // Waste
    items = getPileRenderedCards(layout, 'waste', 0);
    for (i = items.length - 1; i >= 0; i--) {
      if (ptInRect(px, py, { x: items[i].x, y: items[i].y, w: CW, h: CH })) {
        return { kind: 'waste', index: 0, cardIdx: i };
      }
    }

    // Foundations
    for (var f = 0; f < 4; f++) {
      items = getPileRenderedCards(layout, 'found', f);
      for (i = items.length - 1; i >= 0; i--) {
        if (ptInRect(px, py, { x: items[i].x, y: items[i].y, w: CW, h: CH })) {
          return { kind: 'found', index: f, cardIdx: i };
        }
      }
      if (ptInRect(px, py, { x: layout.found[f].x, y: layout.found[f].y, w: CW, h: CH })) {
        return { kind: 'found', index: f, cardIdx: -1 };
      }
    }

    // Tableau columns
    for (var t = 0; t < 7; t++) {
      items = getPileRenderedCards(layout, 'tab', t);
      for (i = items.length - 1; i >= 0; i--) {
        if (ptInRect(px, py, { x: items[i].x, y: items[i].y, w: CW, h: CH })) {
          return { kind: 'tab', index: t, cardIdx: i, x: items[i].x, y: items[i].y };
        }
      }
      if (ptInRect(px, py, { x: layout.colX[t], y: layout.tabY, w: CW, h: CH })) {
        return { kind: 'tab', index: t, cardIdx: -1 };
      }
    }

    return { kind: 'felt' };
  }

  function handleModalDown(px, py) {
    if (!modal || !modal._client) return;
    var c = modal._client;

    if (ptInRect(px, py, c.sysRect)) {
      modal.sysPressed = true;
      requestRedraw();
      return;
    }

    if (ptInRect(px, py, c.titleRect)) {
      modal.dragging = {
        startMX: px,
        startMY: py,
        origX: modal.x,
        origY: modal.y,
        curRect: { x: modal.x, y: modal.y, w: modal.w, h: modal.h }
      };
      requestRedraw();
      return;
    }

    var L = modal._layout;
    if (!L) return;

    if (modal.type === 'deck') {
      for (var i = 0; i < L.cards.length; i++) {
        if (ptInRect(px, py, L.cards[i])) {
          var now = Date.now();
          if (modal.selectedDeck === i && now - (modal._lastDeckClick || 0) < 380) {
            commitDeckModal();
            return;
          }
          modal.selectedDeck = i;
          modal.focusControl = 'deck';
          modal._lastDeckClick = now;
          requestRedraw();
          return;
        }
      }
      if (ptInRect(px, py, L.okRect)) { modal.pressedBtn = 'ok'; modal.focusControl = 'ok'; requestRedraw(); }
      else if (ptInRect(px, py, L.cancelRect)) { modal.pressedBtn = 'cancel'; modal.focusControl = 'cancel'; requestRedraw(); }
    } else if (modal.type === 'options') {
      if (ptInRect(px, py, L.drawOneRect)) { modal.drawCount = 1; modal.focusId = 'draw1'; }
      else if (ptInRect(px, py, L.drawThreeRect)) { modal.drawCount = 3; modal.focusId = 'draw3'; }
      else if (ptInRect(px, py, L.stdRect)) { modal.scoring = 'standard'; modal.focusId = 'std'; }
      else if (ptInRect(px, py, L.vegasRect)) { modal.scoring = 'vegas'; modal.focusId = 'vegas'; }
      else if (ptInRect(px, py, L.noneRect)) { modal.scoring = 'none'; modal.focusId = 'none'; }
      else if (ptInRect(px, py, L.timedRect)) { modal.timed = !modal.timed; modal.focusId = 'timed'; }
      else if (ptInRect(px, py, L.statusRect)) { modal.statusBar = !modal.statusBar; modal.focusId = 'status'; }
      else if (ptInRect(px, py, L.outlineRect)) { modal.outlineDragging = !modal.outlineDragging; modal.focusId = 'outline'; }
      else if (modal.scoring === 'vegas' && ptInRect(px, py, L.keepRect)) { modal.keepScore = !modal.keepScore; modal.focusId = 'keep'; }
      else if (ptInRect(px, py, L.okRect)) { modal.pressedBtn = 'ok'; modal.focusId = 'ok'; }
      else if (ptInRect(px, py, L.cancelRect)) { modal.pressedBtn = 'cancel'; modal.focusId = 'cancel'; }
      requestRedraw();
    } else if (modal.type === 'deal_again') {
      if (ptInRect(px, py, L.yesRect)) { modal.pressedBtn = 'yes'; modal.focusId = 'yes'; requestRedraw(); }
      else if (ptInRect(px, py, L.noRect)) { modal.pressedBtn = 'no'; modal.focusId = 'no'; requestRedraw(); }
    } else if (modal.type === 'about') {
      if (ptInRect(px, py, L.okRect)) { modal.pressedBtn = 'ok'; requestRedraw(); }
    } else if (modal.type === 'task_list') {
      if (ptInRect(px, py, L.swRect)) { modal.pressedBtn = 'sw'; requestRedraw(); }
      else if (ptInRect(px, py, L.endRect)) { modal.pressedBtn = 'end'; requestRedraw(); }
      else if (ptInRect(px, py, L.canRect)) { modal.pressedBtn = 'cancel'; requestRedraw(); }
    } else if (modal.type === 'help') {
      if (ptInRect(px, py, L.bContents)) { modal.pressedBtn = 'contents'; requestRedraw(); }
      else if (ptInRect(px, py, L.bSearch)) { modal.pressedBtn = 'search'; requestRedraw(); }
      else if (L.canBack && ptInRect(px, py, L.bBack)) { modal.pressedBtn = 'back'; requestRedraw(); }
      else if (ptInRect(px, py, L.bClose)) { modal.pressedBtn = 'close'; requestRedraw(); }
      else if (modal.links) {
        for (var k = 0; k < modal.links.length; k++) {
          if (ptInRect(px, py, modal.links[k])) {
            var nextTopic = modal.links[k].topic;
            modal.topic = nextTopic;
            modal.history.push(nextTopic);
            requestRedraw();
            return;
          }
        }
      }
    }
  }

  function handleModalMove(px, py) {
    if (!modal) return;
    if (modal.dragging) {
      var nx = modal.dragging.origX + (px - modal.dragging.startMX);
      var ny = modal.dragging.origY + (py - modal.dragging.startMY);
      nx = Math.max(0, Math.min(deskW - modal.w, nx));
      ny = Math.max(0, Math.min(deskH - modal.h, ny));
      modal.dragging.curRect = { x: nx, y: ny, w: modal.w, h: modal.h };
      requestRedraw();
    }
    updateMouseCursor(px, py);
  }

  function handleModalUp(px, py) {
    if (!modal) return;
    if (modal.dragging) {
      modal.x = modal.dragging.curRect.x;
      modal.y = modal.dragging.curRect.y;
      modal.dragging = null;
      requestRedraw();
      return;
    }

    if (modal.sysPressed) {
      modal.sysPressed = false;
      if (modal._client && ptInRect(px, py, modal._client.sysRect)) {
        modal = null;
      }
      requestRedraw();
      return;
    }

    var pb = modal.pressedBtn;
    modal.pressedBtn = null;
    var L = modal._layout;
    if (!pb || !L) {
      requestRedraw();
      return;
    }

    if (modal.type === 'deck') {
      if (pb === 'ok' && ptInRect(px, py, L.okRect)) commitDeckModal();
      else if (pb === 'cancel' && ptInRect(px, py, L.cancelRect)) modal = null;
    } else if (modal.type === 'options') {
      if (pb === 'ok' && ptInRect(px, py, L.okRect)) commitOptionsModal();
      else if (pb === 'cancel' && ptInRect(px, py, L.cancelRect)) modal = null;
    } else if (modal.type === 'deal_again') {
      if (pb === 'yes' && ptInRect(px, py, L.yesRect)) {
        modal = null;
        startNewDeal(true);
      } else if (pb === 'no' && ptInRect(px, py, L.noRect)) {
        modal = null;
      }
    } else if (modal.type === 'about') {
      if (pb === 'ok' && ptInRect(px, py, L.okRect)) modal = null;
    } else if (modal.type === 'task_list') {
      if (pb === 'sw' && ptInRect(px, py, L.swRect)) {
        modal = null;
        winState.minimized = false;
        winState.closed = false;
        saveState();
      } else if (pb === 'end' && ptInRect(px, py, L.endRect)) {
        modal = null;
        winState.closed = true;
        winState.minimized = false;
        saveState();
      } else if (pb === 'cancel' && ptInRect(px, py, L.canRect)) {
        modal = null;
      }
    } else if (modal.type === 'help') {
      if (pb === 'contents' && ptInRect(px, py, L.bContents)) {
        modal.topic = 'contents';
        modal.history.push('contents');
      } else if (pb === 'search' && ptInRect(px, py, L.bSearch)) {
        modal.topic = 'search';
        modal.history.push('search');
      } else if (pb === 'back' && L.canBack && ptInRect(px, py, L.bBack)) {
        modal.history.pop();
        modal.topic = modal.history[modal.history.length - 1] || 'contents';
      } else if (pb === 'close' && ptInRect(px, py, L.bClose)) {
        modal = null;
      }
    }
    requestRedraw();
  }

  function onPointerDown(px, py, button, modifiers, isTouch) {
    kbCursor.active = false;

    // Right-click on desktop/table -> SOL.EXE auto-send to foundations
    if (button === 2) {
      if (!modal && !openMenu && !winState.minimized && !winState.closed) {
        var partsRC = getWindowParts();
        if (ptInRect(px, py, partsRC.feltRect)) {
          triggerRightClickAutoPlay();
        }
      }
      return;
    }

    if (modal) {
      handleModalDown(px, py);
      return;
    }

    // Open dropdown menu click handling
    if (openMenu) {
      var pop = getMenuPopupRect(openMenu);
      if (ptInRect(px, py, pop)) {
        for (var i = 0; i < pop.itemRects.length; i++) {
          if (ptInRect(px, py, pop.itemRects[i]) && !pop.itemRects[i].item.sep) {
            hoverMenuIndex = i;
            menuBarDrag = true;
            requestRedraw();
            return;
          }
        }
        return;
      }
      // Check if clicking another menu bar tab
      if (!winState.minimized && !winState.closed) {
        var mp = getWindowParts();
        if (ptInRect(px, py, mp.sysBtnRect)) {
          var nowSys = Date.now();
          if (openMenu === 'sys' && nowSys - lastSysClickTime < 380) {
            lastSysClickTime = 0;
            openMenu = null;
            executeMenuCommand('close');
            return;
          }
          lastSysClickTime = nowSys;
          openMenu = openMenu === 'sys' ? null : 'sys';
          hoverMenuIndex = -1;
          requestRedraw();
          return;
        }
        if (ptInRect(px, py, mp.gameTabRect)) {
          openMenu = openMenu === 'game' ? null : 'game';
          hoverMenuIndex = -1;
          requestRedraw();
          return;
        }
        if (ptInRect(px, py, mp.helpTabRect)) {
          openMenu = openMenu === 'help' ? null : 'help';
          hoverMenuIndex = -1;
          requestRedraw();
          return;
        }
      }
      openMenu = null;
      hoverMenuIndex = -1;
      menuBarDrag = false;
      requestRedraw();
      // Fall through if clicking outside menu
    }

    // Minimized or closed desktop icon handling
    if (winState.minimized || winState.closed) {
      var ic = getMinimizedIconRect();
      if (ptInRect(px, py, ic)) {
        winState.iconSelected = true;
        var nowIc = Date.now();
        if (nowIc - lastIconTapTime < 400) {
          lastIconTapTime = 0;
          winState.minimized = false;
          winState.closed = false;
          openMenu = null;
          saveState();
          requestRedraw();
          return;
        }
        lastIconTapTime = nowIc;
        iconDrag = { startMX: px, startMY: py, origX: ic.x, origY: ic.y, moved: false };
      } else {
        winState.iconSelected = false;
      }
      requestRedraw();
      return;
    }

    // Active cascade stops on any click inside the table/window
    if (cascade) {
      stopCascade(true);
      return;
    }

    if (dealAnim) {
      finishDealInstantly();
    }

    // Check window resize border first
    var resizeDir = getResizeEdge(px, py, isTouch);
    if (resizeDir) {
      var wr0 = getWindowRect();
      winTrack = {
        mode: 'resize',
        dir: resizeDir,
        startMX: px,
        startMY: py,
        origRect: { x: wr0.x, y: wr0.y, w: wr0.w, h: wr0.h },
        curRect: { x: wr0.x, y: wr0.y, w: wr0.w, h: wr0.h }
      };
      requestRedraw();
      return;
    }

    var parts = getWindowParts();

    // Title bar buttons
    if (ptInRect(px, py, parts.sysBtnRect)) {
      lastSysClickTime = Date.now();
      openMenu = 'sys';
      hoverMenuIndex = -1;
      menuBarDrag = true;
      requestRedraw();
      return;
    }
    if (ptInRect(px, py, parts.minBtnRect)) {
      activeTitleBtn = 'min';
      pressedTitleBtn = true;
      requestRedraw();
      return;
    }
    if (ptInRect(px, py, parts.maxBtnRect)) {
      activeTitleBtn = 'max';
      pressedTitleBtn = true;
      requestRedraw();
      return;
    }

    // Title bar caption area (double-click to toggle maximize, drag to move when restored)
    if (ptInRect(px, py, parts.captionAreaRect)) {
      var nowTb = Date.now();
      if (nowTb - lastTitleTapTime < 380) {
        lastTitleTapTime = 0;
        winState.maximized = !winState.maximized;
        saveState();
        requestRedraw();
        return;
      }
      lastTitleTapTime = nowTb;
      if (!winState.maximized) {
        var wrMove = getWindowRect();
        winTrack = {
          mode: 'move',
          startMX: px,
          startMY: py,
          origRect: { x: wrMove.x, y: wrMove.y, w: wrMove.w, h: wrMove.h },
          curRect: { x: wrMove.x, y: wrMove.y, w: wrMove.w, h: wrMove.h }
        };
        requestRedraw();
      }
      return;
    }

    // Menu bar tabs
    if (ptInRect(px, py, parts.gameTabRect)) {
      openMenu = 'game';
      hoverMenuIndex = -1;
      menuBarDrag = true;
      requestRedraw();
      return;
    }
    if (ptInRect(px, py, parts.helpTabRect)) {
      openMenu = 'help';
      hoverMenuIndex = -1;
      menuBarDrag = true;
      requestRedraw();
      return;
    }

    // Green table interactions
    var hit = hitTestTable(px, py);
    if (!hit) return;

    if (hit.kind === 'stock') {
      // Wes Cherry's secret: Ctrl+Alt+Shift draws 1 card even in Draw Three mode!
      var forceOne = !!(modifiers && modifiers.ctrl && modifiers.alt && modifiers.shift);
      clickStock(forceOne);
      return;
    }

    var nowTap = Date.now();
    var isDoubleTap = (
      nowTap - lastTapTime < 360 &&
      Math.abs(px - lastTapX) < 24 &&
      Math.abs(py - lastTapY) < 24
    );
    lastTapTime = nowTap;
    lastTapX = px;
    lastTapY = py;

    if (hit.kind === 'waste' && game.waste.length > 0 && hit.cardIdx === game.waste.length - 1) {
      if (isDoubleTap) {
        lastTapTime = 0;
        if (tryAutoFoundationSingle('waste', 0)) return;
      }
      var wItems = getPileRenderedCards(getTableLayout(parts.feltRect), 'waste', 0);
      var wTopPos = wItems[wItems.length - 1];
      cardDrag = {
        cards: [game.waste[game.waste.length - 1]],
        srcKind: 'waste',
        srcIndex: 0,
        srcCardIdx: game.waste.length - 1,
        x: wTopPos.x,
        y: wTopPos.y,
        grabDX: px - wTopPos.x,
        grabDY: py - wTopPos.y,
        startMX: px,
        startMY: py,
        active: !isTouch, // on mouse starts immediately; on touch activates on 3px move so double-tap stays clean
        hoverTarget: null
      };
      requestRedraw();
      return;
    }

    if (hit.kind === 'found' && hit.cardIdx >= 0 && hit.cardIdx === game.found[hit.index].length - 1) {
      var fItems = getPileRenderedCards(getTableLayout(parts.feltRect), 'found', hit.index);
      var fTopPos = fItems[fItems.length - 1];
      cardDrag = {
        cards: [game.found[hit.index][hit.cardIdx]],
        srcKind: 'found',
        srcIndex: hit.index,
        srcCardIdx: hit.cardIdx,
        x: fTopPos.x,
        y: fTopPos.y,
        grabDX: px - fTopPos.x,
        grabDY: py - fTopPos.y,
        startMX: px,
        startMY: py,
        active: true,
        hoverTarget: null
      };
      requestRedraw();
      return;
    }

    if (hit.kind === 'tab' && hit.cardIdx >= 0) {
      var tp = game.tab[hit.index];
      var clickedCard = tp[hit.cardIdx];

      // Top face-down card: click turns it face-up (+5 pts in Standard)
      if (!clickedCard.up) {
        if (hit.cardIdx === tp.length - 1) {
          flipTopTableauCard(hit.index);
        }
        return;
      }

      if (isDoubleTap && hit.cardIdx === tp.length - 1) {
        lastTapTime = 0;
        if (tryAutoFoundationSingle('tab', hit.index)) return;
      }

      cardDrag = {
        cards: tp.slice(hit.cardIdx),
        srcKind: 'tab',
        srcIndex: hit.index,
        srcCardIdx: hit.cardIdx,
        x: hit.x,
        y: hit.y,
        grabDX: px - hit.x,
        grabDY: py - hit.y,
        startMX: px,
        startMY: py,
        active: !isTouch,
        hoverTarget: null
      };
      requestRedraw();
    }
  }

  function onPointerMove(px, py) {
    if (modal) {
      handleModalMove(px, py);
      return;
    }

    if (iconDrag) {
      var dxIc = px - iconDrag.startMX;
      var dyIc = py - iconDrag.startMY;
      if (Math.abs(dxIc) > 3 || Math.abs(dyIc) > 3) {
        iconDrag.moved = true;
        winState.iconX = Math.max(4, Math.min(deskW - 68, iconDrag.origX + dxIc));
        winState.iconY = Math.max(4, Math.min(deskH - 56, iconDrag.origY + dyIc));
        requestRedraw();
      }
      return;
    }

    if (openMenu) {
      // Switch top-level menus smoothly when hovering across menu bar
      if (!winState.minimized && !winState.closed && openMenu !== 'icon_sys') {
        var mp = getWindowParts();
        if (ptInRect(px, py, mp.sysBtnRect) && openMenu !== 'sys') {
          openMenu = 'sys'; hoverMenuIndex = -1; requestRedraw();
        } else if (ptInRect(px, py, mp.gameTabRect) && openMenu !== 'game') {
          openMenu = 'game'; hoverMenuIndex = -1; requestRedraw();
        } else if (ptInRect(px, py, mp.helpTabRect) && openMenu !== 'help') {
          openMenu = 'help'; hoverMenuIndex = -1; requestRedraw();
        }
      }

      var pop = getMenuPopupRect(openMenu);
      var newHover = -1;
      if (ptInRect(px, py, pop)) {
        for (var i = 0; i < pop.itemRects.length; i++) {
          if (ptInRect(px, py, pop.itemRects[i]) && !pop.itemRects[i].item.sep) {
            newHover = i;
            break;
          }
        }
      }
      if (newHover !== hoverMenuIndex) {
        hoverMenuIndex = newHover;
        requestRedraw();
      }
      return;
    }

    if (activeTitleBtn) {
      var tpParts = getWindowParts();
      var btnR = activeTitleBtn === 'min' ? tpParts.minBtnRect : tpParts.maxBtnRect;
      var inside = ptInRect(px, py, btnR);
      if (inside !== pressedTitleBtn) {
        pressedTitleBtn = inside;
        requestRedraw();
      }
      return;
    }

    if (winTrack) {
      var dmx = px - winTrack.startMX;
      var dmy = py - winTrack.startMY;
      var o = winTrack.origRect;
      if (winTrack.mode === 'move') {
        var mx = Math.max(-o.w + 48, Math.min(deskW - 48, o.x + dmx));
        var my = Math.max(0, Math.min(deskH - 28, o.y + dmy));
        winTrack.curRect = { x: mx, y: my, w: o.w, h: o.h };
      } else {
        var rx = o.x;
        var ry = o.y;
        var rw = o.w;
        var rh = o.h;
        var dir = winTrack.dir;

        if (dir.indexOf('e') !== -1) {
          rw = Math.max(MIN_WIN_W, Math.min(deskW - rx, o.w + dmx));
        }
        if (dir.indexOf('s') !== -1) {
          rh = Math.max(MIN_WIN_H, Math.min(deskH - ry, o.h + dmy));
        }
        if (dir.indexOf('w') !== -1) {
          var newLeft = Math.max(0, Math.min(o.x + o.w - MIN_WIN_W, o.x + dmx));
          rw = o.x + o.w - newLeft;
          rx = newLeft;
        }
        if (dir.indexOf('n') !== -1) {
          var newTop = Math.max(0, Math.min(o.y + o.h - MIN_WIN_H, o.y + dmy));
          rh = o.y + o.h - newTop;
          ry = newTop;
        }
        winTrack.curRect = { x: rx, y: ry, w: rw, h: rh };
      }
      requestRedraw();
      return;
    }

    if (cardDrag) {
      if (!cardDrag.active) {
        if (Math.abs(px - cardDrag.startMX) > 3 || Math.abs(py - cardDrag.startMY) > 3) {
          cardDrag.active = true;
        } else {
          return;
        }
      }
      cardDrag.x = px - cardDrag.grabDX;
      cardDrag.y = py - cardDrag.grabDY;
      var dragBox = { x: cardDrag.x, y: cardDrag.y, w: CW, h: CH };
      cardDrag.hoverTarget = findBestDropTarget(dragBox, cardDrag.cards, cardDrag.srcKind, cardDrag.srcIndex);
      requestRedraw();
      return;
    }

    updateMouseCursor(px, py);
  }

  function onPointerUp(px, py) {
    if (modal) {
      handleModalUp(px, py);
      return;
    }

    if (iconDrag) {
      var wasMoved = iconDrag.moved;
      iconDrag = null;
      if (wasMoved) {
        saveState();
      } else if (winState.minimized) {
        // Single-clicking a minimized icon in Windows 3.11 opens its System Popup Menu!
        openMenu = openMenu === 'icon_sys' ? null : 'icon_sys';
        hoverMenuIndex = -1;
      }
      requestRedraw();
      return;
    }

    if (openMenu && menuBarDrag) {
      menuBarDrag = false;
      var pop = getMenuPopupRect(openMenu);
      if (ptInRect(px, py, pop) && hoverMenuIndex >= 0) {
        var chosen = pop.itemRects[hoverMenuIndex].item;
        if (chosen && !chosen.sep && chosen.enabled) {
          executeMenuCommand(chosen.id);
        }
      }
      requestRedraw();
      return;
    }

    if (activeTitleBtn) {
      var which = activeTitleBtn;
      var wasPressed = pressedTitleBtn;
      activeTitleBtn = null;
      pressedTitleBtn = false;
      if (wasPressed) {
        if (which === 'min') {
          executeMenuCommand('minimize');
        } else if (which === 'max') {
          winState.maximized = !winState.maximized;
          saveState();
        }
      }
      requestRedraw();
      return;
    }

    if (winTrack) {
      var cr = winTrack.curRect;
      winState.x = cr.x;
      winState.y = cr.y;
      winState.w = cr.w;
      winState.h = cr.h;
      winTrack = null;
      saveState();
      requestRedraw();
      return;
    }

    if (cardDrag) {
      var cd = cardDrag;
      cardDrag = null;
      if (cd.active) {
        var target = findBestDropTarget({ x: cd.x, y: cd.y, w: CW, h: CH }, cd.cards, cd.srcKind, cd.srcIndex);
        if (target) {
          executeMove(cd.srcKind, cd.srcIndex, cd.srcCardIdx, target.kind, target.index);
        }
      }
      requestRedraw();
    }
  }

  // =========================================================================
  // 10. KEYBOARD SHORTCUTS & ACCESSIBILITY (SOL.EXE + WIN 3.11)
  // =========================================================================

  function getKeyboardCursorRect(layout) {
    // Piles 0..12: 0=stock, 1=waste, 2..5=found 0..3, 6..12=tab 0..6
    var p = kbCursor.pileIndex;
    var items;
    if (p === 0) return { x: layout.stock.x, y: layout.stock.y };
    if (p === 1) {
      items = getPileRenderedCards(layout, 'waste', 0);
      return items.length > 0
        ? { x: items[items.length - 1].x, y: items[items.length - 1].y }
        : { x: layout.waste.x, y: layout.waste.y };
    }
    if (p >= 2 && p <= 5) {
      var fi = p - 2;
      items = getPileRenderedCards(layout, 'found', fi);
      return items.length > 0
        ? { x: items[items.length - 1].x, y: items[items.length - 1].y }
        : { x: layout.found[fi].x, y: layout.found[fi].y };
    }
    var ti = p - 6;
    items = getPileRenderedCards(layout, 'tab', ti);
    if (items.length === 0) return { x: layout.colX[ti], y: layout.tabY };
    var idx = Math.max(0, Math.min(items.length - 1, kbCursor.cardSubIdx));
    return { x: items[idx].x, y: items[idx].y };
  }

  function onKeyDown(e) {
    var key = e.key || '';
    var code = e.keyCode || 0;

    // Stop victory cascade on Esc / Space / Enter
    if (cascade) {
      e.preventDefault();
      stopCascade(true);
      return;
    }

    // Modal keyboard handling
    if (modal) {
      if (code === 27) { // Esc
        e.preventDefault();
        modal = null;
        requestRedraw();
        return;
      }
      if (code === 13) { // Enter
        e.preventDefault();
        if (modal.type === 'deck') {
          if (modal.focusControl === 'cancel') modal = null;
          else commitDeckModal();
        } else if (modal.type === 'options') {
          if (modal.focusId === 'cancel') modal = null;
          else commitOptionsModal();
        } else if (modal.type === 'deal_again') {
          if (modal.focusId === 'no') modal = null;
          else { modal = null; startNewDeal(true); }
        } else if (modal.type === 'about' || modal.type === 'help') {
          modal = null;
        } else if (modal.type === 'task_list') {
          modal = null;
          winState.minimized = false;
          winState.closed = false;
          saveState();
        }
        requestRedraw();
        return;
      }
      if (modal.type === 'deck' && (code >= 37 && code <= 40)) {
        e.preventDefault();
        if (code === 37) modal.selectedDeck = (modal.selectedDeck + 11) % 12;
        else if (code === 39) modal.selectedDeck = (modal.selectedDeck + 1) % 12;
        else if (code === 38 || code === 40) modal.selectedDeck = (modal.selectedDeck + 6) % 12;
        requestRedraw();
        return;
      }
      if (modal.type === 'deal_again' && (code === 37 || code === 39 || code === 9)) {
        e.preventDefault();
        modal.focusId = modal.focusId === 'yes' ? 'no' : 'yes';
        requestRedraw();
        return;
      }
      return;
    }

    // Wes Cherry's Alt+Shift+2 Instant Win Easter Egg!
    if (e.altKey && e.shiftKey && (code === 50 || key === '2' || key === '@')) {
      e.preventDefault();
      triggerInstantWinCheat();
      return;
    }

    // F2 -> Deal
    if (code === 113 || key === 'F2') {
      e.preventDefault();
      executeMenuCommand('deal');
      return;
    }

    // F1 -> Help Contents
    if (code === 112 || key === 'F1') {
      e.preventDefault();
      executeMenuCommand('help_contents');
      return;
    }

    // Ctrl+Z or Alt+Backspace -> Undo
    if ((e.ctrlKey && (code === 90 || key === 'z' || key === 'Z')) || (e.altKey && code === 8)) {
      e.preventDefault();
      performUndo();
      return;
    }

    // Alt+G / Alt+H -> Open Menus
    if (e.altKey && !e.ctrlKey) {
      if (code === 71 || key === 'g' || key === 'G') {
        e.preventDefault();
        openMenu = 'game';
        hoverMenuIndex = 0;
        requestRedraw();
        return;
      }
      if (code === 72 || key === 'h' || key === 'H') {
        e.preventDefault();
        openMenu = 'help';
        hoverMenuIndex = 0;
        requestRedraw();
        return;
      }
    }

    // Open Menu navigation
    if (openMenu) {
      var pop = getMenuPopupRect(openMenu);
      if (code === 27) { // Esc
        e.preventDefault();
        openMenu = null;
        hoverMenuIndex = -1;
        requestRedraw();
        return;
      }
      if (code === 38 || code === 40) { // Up / Down
        e.preventDefault();
        var dir = code === 40 ? 1 : -1;
        var len = pop.itemRects.length;
        var idx = hoverMenuIndex < 0 ? (dir > 0 ? -1 : len) : hoverMenuIndex;
        for (var step = 0; step < len; step++) {
          idx = (idx + dir + len) % len;
          if (!pop.itemRects[idx].item.sep) {
            hoverMenuIndex = idx;
            break;
          }
        }
        requestRedraw();
        return;
      }
      if (code === 37 || code === 39) { // Left / Right switch menu
        e.preventDefault();
        var order = ['sys', 'game', 'help'];
        var curM = order.indexOf(openMenu);
        if (curM !== -1) {
          openMenu = order[(curM + (code === 39 ? 1 : 2)) % 3];
          hoverMenuIndex = 0;
          requestRedraw();
        }
        return;
      }
      if (code === 13 && hoverMenuIndex >= 0) {
        e.preventDefault();
        var selIt = pop.itemRects[hoverMenuIndex].item;
        if (selIt && !selIt.sep && selIt.enabled) {
          executeMenuCommand(selIt.id);
        }
        return;
      }
      // Mnemonic letter inside open menu
      if (key && key.length === 1) {
        var low = key.toLowerCase();
        for (var m = 0; m < pop.itemRects.length; m++) {
          var cand = pop.itemRects[m].item;
          if (!cand.sep && cand.enabled && stripMnemonic(cand.label).mnemonicChar === low) {
            e.preventDefault();
            executeMenuCommand(cand.id);
            return;
          }
        }
      }
      return;
    }

    // F10 -> Toggle Game menu
    if (code === 121 || key === 'F10') {
      e.preventDefault();
      openMenu = openMenu ? null : 'game';
      hoverMenuIndex = openMenu ? 0 : -1;
      requestRedraw();
      return;
    }

    // Alt+F4 -> Close window
    if (e.altKey && (code === 115 || key === 'F4')) {
      e.preventDefault();
      executeMenuCommand('close');
      return;
    }

    // Ctrl+Esc -> Windows 3.11 Task List
    if (e.ctrlKey && code === 27) {
      e.preventDefault();
      executeMenuCommand('switch');
      return;
    }

    if (code === 27) {
      if (cardDrag) {
        cardDrag = null;
        requestRedraw();
      } else if (kbCursor.held) {
        kbCursor.held = null;
        requestRedraw();
      } else if (kbCursor.active) {
        kbCursor.active = false;
        requestRedraw();
      }
      return;
    }

    // Arrow keys & Space/Enter keyboard Klondike controls (when window is open)
    if (!winState.minimized && !winState.closed && !game.won) {
      if (code >= 37 && code <= 40) {
        e.preventDefault();
        kbCursor.active = true;
        if (code === 37) {
          kbCursor.pileIndex = (kbCursor.pileIndex + 12) % 13;
          if (kbCursor.pileIndex >= 6) {
            kbCursor.cardSubIdx = Math.max(0, game.tab[kbCursor.pileIndex - 6].length - 1);
          }
        } else if (code === 39) {
          kbCursor.pileIndex = (kbCursor.pileIndex + 1) % 13;
          if (kbCursor.pileIndex >= 6) {
            kbCursor.cardSubIdx = Math.max(0, game.tab[kbCursor.pileIndex - 6].length - 1);
          }
        } else if (code === 38) {
          if (kbCursor.pileIndex >= 6) {
            var tpUp = game.tab[kbCursor.pileIndex - 6];
            if (kbCursor.cardSubIdx > 0 && tpUp[kbCursor.cardSubIdx - 1] && tpUp[kbCursor.cardSubIdx - 1].up) {
              kbCursor.cardSubIdx--;
            } else {
              kbCursor.pileIndex = kbCursor.pileIndex === 6 ? 0 : (kbCursor.pileIndex === 7 ? 1 : kbCursor.pileIndex - 6);
            }
          } else {
            kbCursor.pileIndex = Math.min(12, kbCursor.pileIndex + 6);
            kbCursor.cardSubIdx = Math.max(0, game.tab[kbCursor.pileIndex - 6].length - 1);
          }
        } else if (code === 40) {
          if (kbCursor.pileIndex < 6) {
            kbCursor.pileIndex = Math.min(12, kbCursor.pileIndex === 0 ? 6 : (kbCursor.pileIndex === 1 ? 7 : kbCursor.pileIndex + 4));
            kbCursor.cardSubIdx = Math.max(0, game.tab[kbCursor.pileIndex - 6].length - 1);
          } else {
            var tpDn = game.tab[kbCursor.pileIndex - 6];
            if (kbCursor.cardSubIdx < tpDn.length - 1) {
              kbCursor.cardSubIdx++;
            }
          }
        }
        requestRedraw();
        return;
      }

      if ((code === 32 || code === 13) && kbCursor.active) {
        e.preventDefault();
        var pi = kbCursor.pileIndex;
        if (kbCursor.held) {
          var h = kbCursor.held;
          kbCursor.held = null;
          if (pi >= 2 && pi <= 5) {
            executeMove(h.srcKind, h.srcIndex, h.srcCardIdx, 'found', pi - 2);
          } else if (pi >= 6) {
            executeMove(h.srcKind, h.srcIndex, h.srcCardIdx, 'tab', pi - 6);
          }
          requestRedraw();
          return;
        }
        if (pi === 0) {
          clickStock(e.ctrlKey && e.altKey && e.shiftKey);
        } else if (pi === 1 && game.waste.length > 0) {
          kbCursor.held = { srcKind: 'waste', srcIndex: 0, srcCardIdx: game.waste.length - 1 };
        } else if (pi >= 2 && pi <= 5) {
          var fArr = game.found[pi - 2];
          if (fArr.length > 0) {
            kbCursor.held = { srcKind: 'found', srcIndex: pi - 2, srcCardIdx: fArr.length - 1 };
          }
        } else if (pi >= 6) {
          var tCol = pi - 6;
          var tArr = game.tab[tCol];
          if (tArr.length > 0) {
            if (!tArr[tArr.length - 1].up) {
              flipTopTableauCard(tCol);
              kbCursor.cardSubIdx = tArr.length - 1;
            } else {
              var sIdx = Math.max(0, Math.min(tArr.length - 1, kbCursor.cardSubIdx));
              if (tArr[sIdx].up) {
                kbCursor.held = { srcKind: 'tab', srcIndex: tCol, srcCardIdx: sIdx };
              }
            }
          }
        }
        requestRedraw();
      }
    }
  }

  // =========================================================================
  // 11. VIEWPORT SIZING (CRISP INTEGER PIXELS + iOS 12 RESPONSIVENESS)
  // =========================================================================

  function updateViewportSize() {
    var vw = window.innerWidth || document.documentElement.clientWidth || 640;
    var vh = window.innerHeight || document.documentElement.clientHeight || 480;
    var dpr = window.devicePixelRatio || 1;

    var cssW, cssH;
    if (vw >= 600 && vh >= 440) {
      // Desktop, laptop & iPad: pure exact integer pixel multiple (zero filtering!)
      useSharpPrescale = false;
      ctx = displayCtx;
      var intScale = Math.max(1, Math.floor(Math.min(vw / 640, vh / 480)));
      deskW = Math.floor(vw / intScale);
      deskH = Math.floor(vh / intScale);
      cssW = deskW * intScale;
      cssH = deskH * intScale;
      canvas.width = deskW;
      canvas.height = deskH;
      canvas.style.imageRendering = '';
    } else {
      // Compact mobile / iPhone screen: large readable 600x440+ desktop with 2x Sharp-Bilinear Retina prescale!
      useSharpPrescale = true;
      ctx = fbCtx;
      var fitScale = Math.min(vw / 600, vh / 440);
      deskW = Math.max(600, Math.round(vw / fitScale));
      deskH = Math.max(440, Math.round(vh / fitScale));
      cssW = vw;
      cssH = vh;

      fbCanvas.width = deskW;
      fbCanvas.height = deskH;
      prescaleCanvas.width = deskW * 2;
      prescaleCanvas.height = deskH * 2;
      canvas.width = Math.max(deskW, Math.round(vw * dpr));
      canvas.height = Math.max(deskH, Math.round(vh * dpr));
      canvas.style.imageRendering = 'auto';
    }

    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    canvas.style.left = Math.floor((vw - cssW) / 2) + 'px';
    canvas.style.top = Math.floor((vh - cssH) / 2) + 'px';

    cssScaleX = deskW / cssW;
    cssScaleY = deskH / cssH;

    // Keep restored window accessible inside the new desktop bounds
    if (winState.w > deskW) winState.w = Math.max(MIN_WIN_W, deskW);
    if (winState.h > deskH) winState.h = Math.max(MIN_WIN_H, deskH);
    if (winState.x + 48 > deskW) winState.x = Math.max(0, deskW - winState.w);
    if (winState.y + 28 > deskH) winState.y = Math.max(0, deskH - winState.h);
    if (winState.x < -winState.w + 48) winState.x = 0;
    if (winState.y < 0) winState.y = 0;

    requestRedraw();
  }

  function clientToDesktopCoords(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var x = (clientX - rect.left) * (deskW / rect.width);
    var y = (clientY - rect.top) * (deskH / rect.height);
    return { x: Math.floor(x), y: Math.floor(y) };
  }

  function bindEvents() {
    var ignoreSyntheticMouseUntil = 0;

    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    }, false);

    // Classic Mouse Events
    canvas.addEventListener('mousedown', function (e) {
      if (Date.now() < ignoreSyntheticMouseUntil) return;
      e.preventDefault();
      var pt = clientToDesktopCoords(e.clientX, e.clientY);
      onPointerDown(pt.x, pt.y, e.button, {
        ctrl: e.ctrlKey,
        alt: e.altKey,
        shift: e.shiftKey
      }, false);
    }, false);

    window.addEventListener('mousemove', function (e) {
      if (Date.now() < ignoreSyntheticMouseUntil) return;
      var pt = clientToDesktopCoords(e.clientX, e.clientY);
      onPointerMove(pt.x, pt.y);
    }, false);

    window.addEventListener('mouseup', function (e) {
      if (Date.now() < ignoreSyntheticMouseUntil) return;
      var pt = clientToDesktopCoords(e.clientX, e.clientY);
      onPointerUp(pt.x, pt.y);
    }, false);

    // iOS 12 Touch Events (with passive: false to prevent Safari elastic scroll / pinch / zoom)
    canvas.addEventListener('touchstart', function (e) {
      ignoreSyntheticMouseUntil = Date.now() + 800;
      if (e.cancelable) e.preventDefault();

      if (e.touches.length === 2) {
        twoFingerTapCandidate = true;
        if (cardDrag) {
          cardDrag = null;
          requestRedraw();
        }
        return;
      }
      twoFingerTapCandidate = false;
      if (e.touches.length === 1) {
        var t = e.touches[0];
        var pt = clientToDesktopCoords(t.clientX, t.clientY);
        onPointerDown(pt.x, pt.y, 0, { ctrl: false, alt: false, shift: false }, true);
      }
    }, { passive: false });

    canvas.addEventListener('touchmove', function (e) {
      ignoreSyntheticMouseUntil = Date.now() + 800;
      if (e.cancelable) e.preventDefault();
      if (e.touches.length > 1) {
        twoFingerTapCandidate = false;
        return;
      }
      if (e.touches.length === 1) {
        var t = e.touches[0];
        var pt = clientToDesktopCoords(t.clientX, t.clientY);
        onPointerMove(pt.x, pt.y);
      }
    }, { passive: false });

    canvas.addEventListener('touchend', function (e) {
      ignoreSyntheticMouseUntil = Date.now() + 800;
      if (e.cancelable) e.preventDefault();

      if (twoFingerTapCandidate && e.touches.length === 0) {
        twoFingerTapCandidate = false;
        if (!modal && !openMenu && !winState.minimized && !winState.closed) {
          triggerRightClickAutoPlay();
        }
        return;
      }

      if (e.changedTouches && e.changedTouches.length > 0 && e.touches.length === 0) {
        var t = e.changedTouches[0];
        var pt = clientToDesktopCoords(t.clientX, t.clientY);
        onPointerUp(pt.x, pt.y);
      }
    }, { passive: false });

    canvas.addEventListener('touchcancel', function () {
      cardDrag = null;
      winTrack = null;
      iconDrag = null;
      activeTitleBtn = null;
      pressedTitleBtn = false;
      requestRedraw();
    }, false);

    window.addEventListener('keydown', onKeyDown, false);
    window.addEventListener('resize', updateViewportSize, false);
    window.addEventListener('orientationchange', function () {
      setTimeout(updateViewportSize, 80);
    }, false);

    // Save state reliably when tab hides or closes (especially on iOS Safari!)
    window.addEventListener('pagehide', saveState, false);
    window.addEventListener('beforeunload', saveState, false);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) saveState();
    }, false);
  }

  // =========================================================================
  // 12. TIMERS, CARD BACK ANIMATIONS (Q66960) & MAIN LOOP
  // =========================================================================

  function stepDeckBackAnimation250ms() {
    tick250Count++;
    if (!options.timed || winState.minimized || winState.closed || modal || cascade || game.stock.length === 0) {
      if (deckAnimFrame !== 0) {
        deckAnimFrame = 0;
        requestRedraw();
      }
      return;
    }

    var prevFrame = deckAnimFrame;
    var dk = options.deckIndex;

    if (dk === 6) {
      // Robot: constant lights blinking & dial moving (cycles 0 -> 1 -> 2 -> 1 every 500ms)
      var rSeq = [0, 1, 2, 1];
      deckAnimFrame = rSeq[((tick250Count >> 1) % 4)];
    } else if (dk === 9) {
      // Spooky Castle: constant flapping bats (toggles 0 <-> 1 every 500ms)
      deckAnimFrame = ((tick250Count >> 1) & 1);
    } else if (dk === 11) {
      // Poker Hand: Ace pokes out of sleeve every 15 seconds (60 ticks of 250ms)
      var hCycle = (tick250Count + 42) % 60; // first peek occurs ~4.5s in, then every 15s!
      if (hCycle === 0 || hCycle === 1) deckAnimFrame = 1;
      else if (hCycle >= 2 && hCycle <= 5) deckAnimFrame = 2;
      else if (hCycle === 6 || hCycle === 7) deckAnimFrame = 1;
      else deckAnimFrame = 0;
    } else if (dk === 10) {
      // Palm Beach: Sun dons sunglasses & sticks tongue out every 30 seconds (120 ticks of 250ms)
      var bCycle = (tick250Count + 96) % 120; // first smile occurs ~6s in, then every 30s!
      if (bCycle >= 0 && bCycle <= 2) deckAnimFrame = 1;
      else if (bCycle >= 3 && bCycle <= 7) deckAnimFrame = 2;
      else if (bCycle >= 8 && bCycle <= 10) deckAnimFrame = 1;
      else deckAnimFrame = 0;
    } else {
      deckAnimFrame = 0;
    }

    if (deckAnimFrame !== prevFrame) {
      requestRedraw();
    }
  }

  function stepOneSecondClock() {
    if (!game.started || game.won || cascade || modal || winState.minimized || winState.closed || document.hidden) {
      return;
    }
    if (game.time < 9999) {
      game.time++;
      if (options.timed && options.scoring === 'standard' && (game.time % 10 === 0)) {
        addScore(-2);
      }
      saveState();
      if (options.timed && options.statusBar) {
        requestRedraw();
      }
    }
  }

  function mainLoop(timestamp) {
    if (!lastRafTime) lastRafTime = timestamp;
    var dtMs = timestamp - lastRafTime;
    if (dtMs > 250) dtMs = 250;
    lastRafTime = timestamp;

    // 1. Brisk row-by-row deal animation (~12ms per card, matching 386/486 GDI speed)
    if (dealAnim) {
      dealAnim.acc += dtMs;
      while (dealAnim && dealAnim.acc >= 12) {
        dealAnim.acc -= 12;
        if (dealAnim.stepIdx < dealAnim.steps.length) {
          var st = dealAnim.steps[dealAnim.stepIdx++];
          var c = game.stock.pop();
          if (c) {
            c.up = st.up;
            game.tab[st.col].push(c);
          }
          requestRedraw();
        } else {
          dealAnim = null;
          saveState();
          requestRedraw();
        }
      }
    }

    // 2. Right-click auto-play step
    if (autoPlayTimer > 0) {
      autoPlayTimer -= dtMs;
      if (autoPlayTimer <= 0) {
        if (stepAutoPlayFoundations()) {
          autoPlayTimer = 65;
        } else {
          autoPlayTimer = 0;
        }
      }
    }

    // 3. 250ms SOL.EXE timer for animated card backs
    tick250Accumulator += dtMs;
    while (tick250Accumulator >= 250) {
      tick250Accumulator -= 250;
      stepDeckBackAnimation250ms();
    }

    // 4. 1-second game clock & -2pt/10s penalty
    if (game.started && !game.won && !cascade && !modal && !winState.minimized && !winState.closed && !document.hidden) {
      secAccumulator += dtMs;
      while (secAccumulator >= 1000) {
        secAccumulator -= 1000;
        stepOneSecondClock();
      }
    }

    // 5. Victory cascade physics
    if (cascade) {
      stepCascade(dtMs / 1000);
    }

    if (needsRedraw) {
      needsRedraw = false;
      renderFrame();
    }

    window.requestAnimationFrame(mainLoop);
  }

  // =========================================================================
  // 13. BOOTSTRAP
  // =========================================================================

  function boot() {
    updateViewportSize();
    var restored = loadState();

    if (!restored) {
      // Position initial window nicely (top-left like IMG_0445.png on 640x480/small SVGA, or centered on larger screens)
      winState.w = Math.min(DEFAULT_WIN_W, deskW);
      winState.h = Math.min(DEFAULT_WIN_H, deskH);
      if (deskW <= 720 && deskH <= 540) {
        winState.x = 2;
        winState.y = 2;
      } else {
        winState.x = Math.max(2, (deskW - winState.w) >> 1);
        winState.y = Math.max(2, (deskH - winState.h) >> 1);
      }
    } else {
      updateViewportSize();
    }

    bindEvents();

    initAssets(function () {
      if (!restored) {
        startNewDeal(true);
      } else {
        requestRedraw();
      }
      window.requestAnimationFrame(mainLoop);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, false);
  } else {
    boot();
  }
})();
