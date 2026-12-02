/*
 * Windows 3.11 Minesweeper (WINMINE.EXE)
 * Pixel-perfect clone of Robert Donner & Curt Johnson's classic Minesweeper:
 * 16x16 mitered 3D cells, 13x23 dithered 7-segment LEDs, 5-state 24x24 Smiley button,
 * Beginner / Intermediate / Expert / Custom fields, Marks (?), Color / Monochrome mode,
 * Sound effects, Fastest Mine Sweepers records, Chording, First-click safety, and XYZZY cheat.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'win311_winmine_state_v1';
  var CELL = 16;

  var PRESETS = {
    beginner: { cols: 9, rows: 9, mines: 10 },
    intermediate: { cols: 16, rows: 16, mines: 40 },
    expert: { cols: 30, rows: 16, mines: 99 }
  };

  var NUM_COLORS = [
    null,
    '#0000ff', // 1: Bright Blue
    '#008000', // 2: Green
    '#ff0000', // 3: Bright Red
    '#000080', // 4: Dark Navy
    '#800000', // 5: Maroon
    '#008080', // 6: Teal
    '#000000', // 7: Black
    '#808080'  // 8: Dark Gray
  ];

  // Crisp bold 10x11 WINMINE.EXE numeral bitmaps
  var DIGIT_BITMAPS = {
    1: [
      '....##....',
      '...###....',
      '..####....',
      '....##....',
      '....##....',
      '....##....',
      '....##....',
      '....##....',
      '....##....',
      '..######..',
      '..........'
    ],
    2: [
      '.#######..',
      '##.....##.',
      '.......##.',
      '......###.',
      '....####..',
      '..####....',
      '.###......',
      '##........',
      '#########.',
      '#########.',
      '..........'
    ],
    3: [
      '.#######..',
      '##.....##.',
      '.......##.',
      '......##..',
      '..#####...',
      '......##..',
      '.......##.',
      '##.....##.',
      '.#######..',
      '..........',
      '..........'
    ],
    4: [
      '.....###..',
      '....####..',
      '...##.##..',
      '..##..##..',
      '.##...##..',
      '#########.',
      '#########.',
      '......##..',
      '......##..',
      '......##..',
      '..........'
    ],
    5: [
      '#########.',
      '##........',
      '##........',
      '########..',
      '.......##.',
      '.......##.',
      '.......##.',
      '##.....##.',
      '.#######..',
      '..........',
      '..........'
    ],
    6: [
      '..######..',
      '.##.......',
      '##........',
      '########..',
      '###....##.',
      '##.....##.',
      '##.....##.',
      '###...###.',
      '.#######..',
      '..........',
      '..........'
    ],
    7: [
      '#########.',
      '#########.',
      '......###.',
      '.....###..',
      '....###...',
      '....##....',
      '...##.....',
      '...##.....',
      '...##.....',
      '..........',
      '..........'
    ],
    8: [
      '.#######..',
      '##.....##.',
      '##.....##.',
      '.#######..',
      '###...###.',
      '##.....##.',
      '##.....##.',
      '###...###.',
      '.#######..',
      '..........',
      '..........'
    ]
  };

  // 17x17 Smiley face interiors (centered inside 24x24 3D button)
  var FACE_BASE = [
    '.....#######.....',
    '...##YYYYYYY##...',
    '..#YYYYYYYYYYY#..',
    '.#YYYYYYYYYYYYY#.',
    '.#YYYYYYYYYYYYY#.',
    '#YYYYYYYYYYYYYYY#',
    '#YYYYYYYYYYYYYYY#',
    '#YYYYYYYYYYYYYYY#',
    '#YYYYYYYYYYYYYYY#',
    '#YYYYYYYYYYYYYYY#',
    '#YYYYYYYYYYYYYYY#',
    '#YYYYYYYYYYYYYYY#',
    '.#YYYYYYYYYYYYY#.',
    '.#YYYYYYYYYYYYY#.',
    '..#YYYYYYYYYYY#..',
    '...##YYYYYYY##...',
    '.....#######.....'
  ];

  // 7-segment bitmask: [a, b, c, d, e, f, g]
  var LED_SEGMENTS = {
    '0': [1, 1, 1, 1, 1, 1, 0],
    '1': [0, 1, 1, 0, 0, 0, 0],
    '2': [1, 1, 0, 1, 1, 0, 1],
    '3': [1, 1, 1, 1, 0, 0, 1],
    '4': [0, 1, 1, 0, 0, 1, 1],
    '5': [1, 0, 1, 1, 0, 1, 1],
    '6': [1, 0, 1, 1, 1, 1, 1],
    '7': [1, 1, 1, 0, 0, 0, 0],
    '8': [1, 1, 1, 1, 1, 1, 1],
    '9': [1, 1, 1, 1, 0, 1, 1],
    '-': [0, 0, 0, 0, 0, 0, 1],
    ' ': [0, 0, 0, 0, 0, 0, 0]
  };

  var settings = {
    level: 'beginner', // 'beginner' | 'intermediate' | 'expert' | 'custom'
    cols: 9,
    rows: 9,
    mines: 10,
    marks: true,
    color: true,
    sound: false,
    zoom: false, // Zoom 2x: pixel-doubles the client area only (window chrome stays 1x)
    bestTimes: {
      beginner: { time: 999, name: 'Anonymous' },
      intermediate: { time: 999, name: 'Anonymous' },
      expert: { time: 999, name: 'Anonymous' }
    }
  };

  // Cell state: { mine: bool, adj: 0..8, state: 0=covered, 1=revealed, 2=flag, 3=question, exploded: bool }
  var board = {
    cols: 9,
    rows: 9,
    mines: 10,
    cells: [],
    flagsCount: 0,
    revealedCount: 0,
    started: false,
    firstMoveDone: false,
    status: 'playing', // 'playing' | 'won' | 'lost'
    time: 0
  };

  // Pre-rendered sprite caches (rebuilt for Color vs Monochrome mode)
  var sprCache = { color: null, mono: null };

  // Transient UI state
  var lastClientRect = { x: 0, y: 0, w: 168, h: 211 };
  var smileyPressed = false;
  var smileyDragging = false;
  var gridPress = null;     // { col, row, chord: bool, isTouch: bool, holdMs: number, longFlagged: bool }
  var hoverCell = null;     // { col, row } for XYZZY cheat
  var lastCellTap = { col: -1, row: -1, time: 0 };
  var secAcc = 0;

  // Authentic XYZZY + Shift+Enter secret pixel cheat
  var xyzzySeq = '';
  var xyzzyArmed = false;
  var xyzzyActive = false;

  // Lazy Web Audio context for optional Sound effects
  var audioCtx = null;

  var HELP_TOPICS = {
    contents: {
      heading: 'Minesweeper Help Index',
      rows: [
        'Object: Find all mines as quickly as possible',
        'without uncovering any of them.',
        '',
        { label: 'How to Play Minesweeper', link: 'rules' },
        { label: 'Flags, Marks (?) & Chording', link: 'tactics' },
        { label: 'Difficulty Levels & Custom Fields', link: 'levels' },
        { label: 'Best Times & Scoring', link: 'times' },
        { label: 'How to Use Help', link: 'howto' }
      ]
    },
    search: {
      heading: 'Select a Minesweeper Help Topic:',
      rows: [
        'Choose a topic below:',
        '',
        { label: 'How to Play Minesweeper', link: 'rules' },
        { label: 'Flags, Marks (?) & Chording', link: 'tactics' },
        { label: 'Difficulty Levels & Custom Fields', link: 'levels' },
        { label: 'Best Times & Scoring', link: 'times' }
      ]
    },
    rules: {
      heading: 'How to Play Minesweeper',
      rows: [
        '1. Click any covered square to uncover it.',
        '   If it is a mine, you lose the game!',
        '2. A number (1 to 8) tells how many mines lie',
        '   in the eight surrounding squares.',
        '3. Click the yellow Smiley button (or press F2)',
        '   at any time to start a new game.',
        '4. Left LED shows remaining mines (Mines - Flags);',
        '   Right LED counts elapsed seconds up to 999.',
        '',
        { label: 'Back to Minesweeper Help Index', link: 'contents' }
      ]
    },
    tactics: {
      heading: 'Flags, Marks (?) & Chording',
      rows: [
        '- Right-click (or touch & hold) a covered square',
        '  to plant a red Flag where you suspect a mine.',
        '- With Marks (?) checked, right-clicking a Flag',
        '  places a question mark (?).',
        '- Chording: Click both Left+Right mouse buttons',
        '  together (or double-click / 2-finger tap) on a',
        '  number whose surrounding flags match it to',
        '  uncover all remaining neighbors at once!',
        '',
        { label: 'Back to Minesweeper Help Index', link: 'contents' }
      ]
    },
    levels: {
      heading: 'Levels & Custom Fields',
      rows: [
        '- Beginner:      9 x 9  field,  10 mines',
        '- Intermediate: 16 x 16 field,  40 mines',
        '- Expert:       30 x 16 field,  99 mines',
        '- Custom:       Height 8-24, Width 8-30,',
        '                Mines 10-667.',
        '- Toggle Color on the Game menu for classic',
        '  black-and-white monochrome mode!',
        '',
        { label: 'Back to Minesweeper Help Index', link: 'contents' }
      ]
    },
    times: {
      heading: 'Fastest Mine Sweepers',
      rows: [
        'Minesweeper records the fastest winning time',
        'for Beginner, Intermediate, and Expert levels.',
        'Choose Best Times on the Game menu to view',
        'records or reset all scores to 999 seconds.',
        '',
        { label: 'Back to Minesweeper Help Index', link: 'contents' }
      ]
    },
    howto: {
      heading: 'How to Use Help',
      rows: [
        'Click any green underlined topic to jump to',
        'that section. Click Back to return to the',
        'previous topic, or Contents for the main index.',
        '',
        { label: 'Return to Minesweeper Help Index', link: 'contents' }
      ]
    }
  };

  function requestRedraw() {
    if (window.USER) window.USER.requestRedraw();
  }

  // =========================================================================
  // 1. OPTIONAL WEB AUDIO PC-SPEAKER SOUND EFFECTS (Sound MENU)
  // =========================================================================

  function playSound(kind) {
    if (!settings.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended' && audioCtx.resume) {
        audioCtx.resume();
      }
      var now = audioCtx.currentTime;
      if (kind === 'tick') {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1100, now);
        gain.gain.setValueAtTime(0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.03);
      } else if (kind === 'boom') {
        var oscB = audioCtx.createOscillator();
        var gainB = audioCtx.createGain();
        oscB.type = 'sawtooth';
        oscB.frequency.setValueAtTime(150, now);
        oscB.frequency.exponentialRampToValueAtTime(38, now + 0.38);
        gainB.gain.setValueAtTime(0.09, now);
        gainB.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        oscB.connect(gainB);
        gainB.connect(audioCtx.destination);
        oscB.start(now);
        oscB.stop(now + 0.42);
      } else if (kind === 'win') {
        var notes = [523.25, 659.25, 783.99, 1046.5];
        for (var i = 0; i < notes.length; i++) {
          var o = audioCtx.createOscillator();
          var g = audioCtx.createGain();
          o.type = 'triangle';
          var t0 = now + i * 0.085;
          o.frequency.setValueAtTime(notes[i], t0);
          g.gain.setValueAtTime(0.06, t0);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
          o.connect(g);
          g.connect(audioCtx.destination);
          o.start(t0);
          o.stop(t0 + 0.15);
        }
      }
    } catch (e) {}
  }

  // =========================================================================
  // 2. PIXEL-PERFECT SPRITE GENERATOR (CELLS, 7-SEG LEDS, SMILEYS)
  // =========================================================================

  function buildSpriteSet(isColor) {
    var G = window.GDI;
    var set = {
      cells: {},
      leds: {},
      faces: {}
    };

    var faceBg = isColor ? '#c0c0c0' : '#ffffff';
    var shadowCol = isColor ? '#808080' : '#000000';
    var lightCol = '#ffffff';

    function makeDepressedCellBase(bgOverride) {
      var c = G.makeCanvas(16, 16);
      var cx = c.getContext('2d');
      cx.fillStyle = shadowCol;
      cx.fillRect(0, 0, 16, 1);
      cx.fillRect(0, 0, 1, 16);
      if (!isColor && !bgOverride) {
        cx.fillStyle = '#ffffff';
        cx.fillRect(1, 1, 15, 15);
      } else {
        cx.fillStyle = bgOverride || faceBg;
        cx.fillRect(1, 1, 15, 15);
      }
      return c;
    }

    function makeRaisedCellBase() {
      var c = G.makeCanvas(16, 16);
      var cx = c.getContext('2d');
      if (isColor) {
        cx.fillStyle = '#c0c0c0';
        cx.fillRect(0, 0, 16, 16);
      } else {
        cx.fillStyle = '#ffffff';
        cx.fillRect(0, 0, 16, 16);
        cx.fillStyle = '#000000';
        for (var y = 2; y < 14; y++) {
          for (var x = 2; x < 14; x++) {
            if (((x + y) & 1) === 0) cx.fillRect(x, y, 1, 1);
          }
        }
      }
      G.drawBevel(cx, 0, 0, 16, 16, 2, true, lightCol, shadowCol);
      return c;
    }

    function drawMineGlyph(cx) {
      cx.fillStyle = '#000000';
      // Orthogonal spikes
      cx.fillRect(7, 2, 2, 12);
      cx.fillRect(2, 7, 12, 2);
      // Main round body
      cx.fillRect(5, 4, 6, 8);
      cx.fillRect(4, 5, 8, 6);
      // Diagonal spikes
      cx.fillRect(4, 3, 1, 1);
      cx.fillRect(11, 3, 1, 1);
      cx.fillRect(4, 12, 1, 1);
      cx.fillRect(11, 12, 1, 1);
      cx.fillRect(3, 4, 1, 1);
      cx.fillRect(12, 4, 1, 1);
      cx.fillRect(3, 11, 1, 1);
      cx.fillRect(12, 11, 1, 1);
      // Specular 2x2 white gleam
      cx.fillStyle = '#ffffff';
      cx.fillRect(6, 6, 2, 2);
    }

    // Covered, Empty-0, Flag, Question raised & depressed
    set.cells.covered = makeRaisedCellBase();
    set.cells.empty = makeDepressedCellBase(null);

    // Flag
    var cFlag = makeRaisedCellBase();
    var fx = cFlag.getContext('2d');
    if (!isColor) {
      fx.fillStyle = '#ffffff';
      fx.fillRect(3, 3, 10, 10);
    }
    fx.fillStyle = isColor ? '#ff0000' : '#000000';
    fx.fillRect(8, 3, 1, 5);
    fx.fillRect(6, 4, 2, 3);
    fx.fillRect(4, 5, 2, 1);
    fx.fillStyle = '#000000';
    fx.fillRect(8, 8, 1, 2);
    fx.fillRect(6, 10, 5, 1);
    fx.fillRect(4, 11, 9, 2);
    set.cells.flag = cFlag;

    // Question mark (raised & depressed)
    function drawQuestionGlyph(qctx, ox, oy) {
      qctx.fillStyle = '#000000';
      qctx.fillRect(6 + ox, 3 + oy, 4, 1);
      qctx.fillRect(5 + ox, 4 + oy, 2, 2);
      qctx.fillRect(9 + ox, 4 + oy, 2, 2);
      qctx.fillRect(8 + ox, 6 + oy, 2, 1);
      qctx.fillRect(7 + ox, 7 + oy, 2, 2);
      qctx.fillRect(7 + ox, 11 + oy, 2, 2);
    }
    var cQ = makeRaisedCellBase();
    if (!isColor) {
      cQ.getContext('2d').fillStyle = '#ffffff';
      cQ.getContext('2d').fillRect(4, 3, 8, 10);
    }
    drawQuestionGlyph(cQ.getContext('2d'), 0, 0);
    set.cells.question = cQ;

    var cQD = makeDepressedCellBase(null);
    drawQuestionGlyph(cQD.getContext('2d'), 1, 1);
    set.cells.questionDown = cQD;

    // Mines (normal, exploded, wrongFlag)
    var cMine = makeDepressedCellBase(null);
    drawMineGlyph(cMine.getContext('2d'));
    set.cells.mine = cMine;

    var cBoom = makeDepressedCellBase(isColor ? '#ff0000' : '#000000');
    if (!isColor) {
      var bcx = cBoom.getContext('2d');
      bcx.fillStyle = '#ffffff';
      bcx.fillRect(2, 2, 13, 13);
    }
    drawMineGlyph(cBoom.getContext('2d'));
    set.cells.exploded = cBoom;

    var cWrong = makeDepressedCellBase(null);
    var wcx = cWrong.getContext('2d');
    drawMineGlyph(wcx);
    wcx.fillStyle = isColor ? '#ff0000' : '#000000';
    for (var k = 2; k <= 13; k++) {
      wcx.fillRect(k, k, 2, 1);
      wcx.fillRect(15 - k, k, 2, 1);
    }
    set.cells.wrongFlag = cWrong;

    // Numbers 1..8
    for (var n = 1; n <= 8; n++) {
      var cn = makeDepressedCellBase(null);
      var nctx = cn.getContext('2d');
      nctx.fillStyle = isColor ? NUM_COLORS[n] : '#000000';
      var bmp = DIGIT_BITMAPS[n];
      for (var ry = 0; ry < bmp.length; ry++) {
        var rStr = bmp[ry];
        for (var rx = 0; rx < rStr.length; rx++) {
          if (rStr.charAt(rx) === '#') {
            nctx.fillRect(3 + rx, 3 + ry, 1, 1);
          }
        }
      }
      set.cells['n' + n] = cn;
    }

    // 13x23 7-Segment LED Digits with authentic WINMINE.EXE dark-red dithered unlit bars
    function buildLedDigit(ch) {
      var segs = LED_SEGMENTS[ch] || LED_SEGMENTS[' '];
      var c = G.makeCanvas(13, 23);
      var lx = c.getContext('2d');
      lx.fillStyle = '#000000';
      lx.fillRect(0, 0, 13, 23);

      var litCol = isColor ? '#ff0000' : '#ffffff';
      var dimCol = isColor ? '#800000' : '#000000';

      function paintPix(px, py, lit) {
        if (lit) {
          lx.fillStyle = litCol;
          lx.fillRect(px, py, 1, 1);
        } else if (isColor && ((px + py) & 1) === 0) {
          lx.fillStyle = dimCol;
          lx.fillRect(px, py, 1, 1);
        }
      }

      // Segment a (top horizontal)
      var x, y;
      for (x = 2; x <= 10; x++) paintPix(x, 1, segs[0]);
      for (x = 3; x <= 9; x++) paintPix(x, 2, segs[0]);
      for (x = 4; x <= 8; x++) paintPix(x, 3, segs[0]);

      // Segment f (top-left vertical)
      for (y = 2; y <= 10; y++) paintPix(1, y, segs[5]);
      for (y = 3; y <= 9; y++) paintPix(2, y, segs[5]);
      for (y = 4; y <= 8; y++) paintPix(3, y, segs[5]);

      // Segment b (top-right vertical)
      for (y = 2; y <= 10; y++) paintPix(11, y, segs[1]);
      for (y = 3; y <= 9; y++) paintPix(10, y, segs[1]);
      for (y = 4; y <= 8; y++) paintPix(9, y, segs[1]);

      // Segment g (middle horizontal diamond)
      for (x = 3; x <= 9; x++) paintPix(x, 10, segs[6]);
      for (x = 2; x <= 10; x++) paintPix(x, 11, segs[6]);
      for (x = 3; x <= 9; x++) paintPix(x, 12, segs[6]);

      // Segment e (bottom-left vertical)
      for (y = 12; y <= 20; y++) paintPix(1, y, segs[4]);
      for (y = 13; y <= 19; y++) paintPix(2, y, segs[4]);
      for (y = 14; y <= 18; y++) paintPix(3, y, segs[4]);

      // Segment c (bottom-right vertical)
      for (y = 12; y <= 20; y++) paintPix(11, y, segs[2]);
      for (y = 13; y <= 19; y++) paintPix(10, y, segs[2]);
      for (y = 14; y <= 18; y++) paintPix(9, y, segs[2]);

      // Segment d (bottom horizontal)
      for (x = 4; x <= 8; x++) paintPix(x, 19, segs[3]);
      for (x = 3; x <= 9; x++) paintPix(x, 20, segs[3]);
      for (x = 2; x <= 10; x++) paintPix(x, 21, segs[3]);

      return c;
    }

    var ledKeys = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '-', ' '];
    for (var lk = 0; lk < ledKeys.length; lk++) {
      set.leds[ledKeys[lk]] = buildLedDigit(ledKeys[lk]);
    }

    // 26x26 Smiley Face Buttons (1px black outer border + 24x24 3D button + 17x17 face)
    function buildFaceSprite(kind, pressed) {
      var c = G.makeCanvas(26, 26);
      var fctx = c.getContext('2d');
      fctx.fillStyle = '#000000';
      fctx.fillRect(0, 0, 26, 26);
      fctx.fillStyle = faceBg;
      fctx.fillRect(1, 1, 24, 24);

      if (pressed) {
        fctx.fillStyle = shadowCol;
        fctx.fillRect(1, 1, 24, 2);
        fctx.fillRect(1, 1, 2, 24);
      } else {
        G.drawBevel(fctx, 1, 1, 24, 24, 2, true, lightCol, shadowCol);
      }

      var ox = (pressed ? 5 : 4);
      var oy = (pressed ? 5 : 4);
      var yellowFill = isColor ? '#ffff00' : '#ffffff';

      for (var y = 0; y < 17; y++) {
        var row = FACE_BASE[y];
        for (var x = 0; x < 17; x++) {
          var ch = row.charAt(x);
          if (ch === '#') {
            fctx.fillStyle = '#000000';
            fctx.fillRect(ox + x, oy + y, 1, 1);
          } else if (ch === 'Y') {
            fctx.fillStyle = yellowFill;
            fctx.fillRect(ox + x, oy + y, 1, 1);
          }
        }
      }

      fctx.fillStyle = '#000000';
      if (kind === 'smile') {
        // 2x2 eyes + classic smile
        fctx.fillRect(ox + 5, oy + 5, 2, 2);
        fctx.fillRect(ox + 10, oy + 5, 2, 2);
        fctx.fillRect(ox + 4, oy + 10, 1, 1);
        fctx.fillRect(ox + 12, oy + 10, 1, 1);
        fctx.fillRect(ox + 5, oy + 11, 1, 1);
        fctx.fillRect(ox + 11, oy + 11, 1, 1);
        fctx.fillRect(ox + 6, oy + 12, 5, 1);
      } else if (kind === 'oooh') {
        // Wide eyes + surprised O mouth
        fctx.fillRect(ox + 5, oy + 5, 2, 2);
        fctx.fillRect(ox + 10, oy + 5, 2, 2);
        fctx.fillRect(ox + 7, oy + 9, 3, 1);
        fctx.fillRect(ox + 6, oy + 10, 1, 3);
        fctx.fillRect(ox + 10, oy + 10, 1, 3);
        fctx.fillRect(ox + 7, oy + 13, 3, 1);
      } else if (kind === 'cool') {
        // Wrap-around sunglasses + smile
        fctx.fillRect(ox + 1, oy + 6, 15, 1);
        fctx.fillRect(ox + 3, oy + 5, 5, 3);
        fctx.fillRect(ox + 9, oy + 5, 5, 3);
        fctx.fillRect(ox + 4, oy + 8, 3, 1);
        fctx.fillRect(ox + 10, oy + 8, 3, 1);
        fctx.fillRect(ox + 5, oy + 11, 1, 1);
        fctx.fillRect(ox + 11, oy + 11, 1, 1);
        fctx.fillRect(ox + 6, oy + 12, 5, 1);
      } else if (kind === 'dead') {
        // X_X eyes + sad frown
        fctx.fillRect(ox + 4, oy + 4, 1, 1);
        fctx.fillRect(ox + 6, oy + 4, 1, 1);
        fctx.fillRect(ox + 5, oy + 5, 1, 1);
        fctx.fillRect(ox + 4, oy + 6, 1, 1);
        fctx.fillRect(ox + 6, oy + 6, 1, 1);

        fctx.fillRect(ox + 10, oy + 4, 1, 1);
        fctx.fillRect(ox + 12, oy + 4, 1, 1);
        fctx.fillRect(ox + 11, oy + 5, 1, 1);
        fctx.fillRect(ox + 10, oy + 6, 1, 1);
        fctx.fillRect(ox + 12, oy + 6, 1, 1);

        fctx.fillRect(ox + 6, oy + 11, 5, 1);
        fctx.fillRect(ox + 5, oy + 12, 1, 1);
        fctx.fillRect(ox + 11, oy + 12, 1, 1);
        fctx.fillRect(ox + 4, oy + 13, 1, 1);
        fctx.fillRect(ox + 12, oy + 13, 1, 1);
      }

      return c;
    }

    set.faces.smile = buildFaceSprite('smile', false);
    set.faces.smilePressed = buildFaceSprite('smile', true);
    set.faces.oooh = buildFaceSprite('oooh', false);
    set.faces.cool = buildFaceSprite('cool', false);
    set.faces.dead = buildFaceSprite('dead', false);

    return set;
  }

  function getSprites() {
    var key = settings.color ? 'color' : 'mono';
    if (!sprCache[key]) {
      sprCache[key] = buildSpriteSet(settings.color);
    }
    return sprCache[key];
  }

  // =========================================================================
  // 3. WINDOW SIZING & BOARD ENGINE (EXACT WINMINE.EXE RULES)
  // =========================================================================

  function zoomScale() {
    return settings.zoom ? 2 : 1;
  }

  function computeWindowDimensions(cols, rows) {
    // Client: cols * 16 + 24 wide, rows * 16 + 67 high (pixel-doubled with Zoom 2x);
    // Chrome: +2 wide (1px WS_BORDER), +40 high (never scaled)
    var S = zoomScale();
    return {
      w: (cols * CELL + 24) * S + 2,
      h: (rows * CELL + 67) * S + 40
    };
  }

  // Maps a desktop point into the unscaled 1x board space anchored at the client origin,
  // so all hit-testing keeps using the original WINMINE.EXE metrics under Zoom 2x.
  function toBoardPoint(screenPt) {
    var S = zoomScale();
    if (S === 1) return screenPt;
    return {
      x: lastClientRect.x + Math.floor((screenPt.x - lastClientRect.x) / S),
      y: lastClientRect.y + Math.floor((screenPt.y - lastClientRect.y) / S)
    };
  }

  function getBoardMetrics(clientRect) {
    var gridW = board.cols * CELL;
    var gridH = board.rows * CELL;
    var headerRect = { x: clientRect.x + 9, y: clientRect.y + 9, w: gridW + 6, h: 37 };
    var leftLedRect = { x: headerRect.x + 6, y: headerRect.y + 6, w: 41, h: 25 };
    var rightLedRect = { x: headerRect.x + headerRect.w - 6 - 41, y: headerRect.y + 6, w: 41, h: 25 };
    var faceRect = {
      x: headerRect.x + ((headerRect.w - 26) >> 1),
      y: headerRect.y + 5,
      w: 26,
      h: 26
    };
    var fieldFrameRect = { x: clientRect.x + 9, y: clientRect.y + 52, w: gridW + 6, h: gridH + 6 };
    var gridRect = { x: fieldFrameRect.x + 3, y: fieldFrameRect.y + 3, w: gridW, h: gridH };

    return {
      headerRect: headerRect,
      leftLedRect: leftLedRect,
      rightLedRect: rightLedRect,
      faceRect: faceRect,
      fieldFrameRect: fieldFrameRect,
      gridRect: gridRect
    };
  }

  function cellAt(col, row) {
    if (col < 0 || col >= board.cols || row < 0 || row >= board.rows) return null;
    return board.cells[row * board.cols + col];
  }

  function recomputeAdjacencies() {
    for (var r = 0; r < board.rows; r++) {
      for (var c = 0; c < board.cols; c++) {
        var cell = cellAt(c, r);
        if (cell.mine) {
          cell.adj = 0;
          continue;
        }
        var count = 0;
        for (var dr = -1; dr <= 1; dr++) {
          for (var dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            var nb = cellAt(c + dc, r + dr);
            if (nb && nb.mine) count++;
          }
        }
        cell.adj = count;
      }
    }
  }

  function startNewGame(resizeWindowNow) {
    var cols = Math.max(8, Math.min(30, settings.cols | 0));
    var rows = Math.max(8, Math.min(24, settings.rows | 0));
    var maxMines = Math.min(667, (cols - 1) * (rows - 1));
    var mines = Math.max(10, Math.min(maxMines, settings.mines | 0));

    settings.cols = cols;
    settings.rows = rows;
    settings.mines = mines;

    board.cols = cols;
    board.rows = rows;
    board.mines = mines;
    board.flagsCount = 0;
    board.revealedCount = 0;
    board.started = false;
    board.firstMoveDone = false;
    board.status = 'playing';
    board.time = 0;
    board.cells = [];
    secAcc = 0;
    gridPress = null;
    smileyPressed = false;
    smileyDragging = false;

    var total = cols * rows;
    for (var i = 0; i < total; i++) {
      board.cells.push({ mine: false, adj: 0, state: 0, exploded: false });
    }

    // Place mines uniformly at random
    var placed = 0;
    while (placed < mines) {
      var idx = Math.floor(Math.random() * total);
      if (!board.cells[idx].mine) {
        board.cells[idx].mine = true;
        placed++;
      }
    }
    recomputeAdjacencies();

    if (resizeWindowNow && window.USER && window.USER.getWindow('winmine')) {
      var dims = computeWindowDimensions(cols, rows);
      window.USER.setWindowSize('winmine', dims.w, dims.h);
    }
    saveState();
    requestRedraw();
  }

  // Exact WINMINE.EXE first-click protection: if first revealed square has a mine,
  // relocate it to the first non-mine square starting at top-left (0, 0) row-by-row!
  function ensureFirstClickSafe(col, row) {
    if (board.firstMoveDone) return;
    board.firstMoveDone = true;
    var target = cellAt(col, row);
    if (target && target.mine) {
      target.mine = false;
      for (var i = 0; i < board.cells.length; i++) {
        var r = (i / board.cols) | 0;
        var c = i % board.cols;
        if ((c !== col || r !== row) && !board.cells[i].mine) {
          board.cells[i].mine = true;
          break;
        }
      }
      recomputeAdjacencies();
    }
    if (!board.started) {
      board.started = true;
      board.time = 1;
      secAcc = 0;
    }
  }

  function revealCell(startCol, startRow) {
    if (board.status !== 'playing') return;
    var first = cellAt(startCol, startRow);
    if (!first || first.state === 1 || first.state === 2) return;

    ensureFirstClickSafe(startCol, startRow);

    if (first.mine) {
      first.exploded = true;
      first.state = 1;
      board.status = 'lost';
      board.started = false;
      playSound('boom');
      saveState();
      requestRedraw();
      return;
    }

    // Iterative flood-fill for 0-adjacency regions
    var stack = [[startCol, startRow]];
    while (stack.length > 0) {
      var cur = stack.pop();
      var cc = cur[0];
      var rr = cur[1];
      var cell = cellAt(cc, rr);
      if (!cell || cell.state === 1 || cell.state === 2 || cell.mine) continue;

      cell.state = 1;
      board.revealedCount++;

      if (cell.adj === 0) {
        for (var dr = -1; dr <= 1; dr++) {
          for (var dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            var nb = cellAt(cc + dc, rr + dr);
            if (nb && nb.state !== 1 && nb.state !== 2 && !nb.mine) {
              stack.push([cc + dc, rr + dr]);
            }
          }
        }
      }
    }

    checkWinCondition();
    saveState();
    requestRedraw();
  }

  function chordCell(col, row) {
    if (board.status !== 'playing') return;
    var center = cellAt(col, row);
    if (!center || center.state !== 1 || center.adj <= 0) return;

    var adjFlags = 0;
    var dr, dc, nb;
    for (dr = -1; dr <= 1; dr++) {
      for (dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        nb = cellAt(col + dc, row + dr);
        if (nb && nb.state === 2) adjFlags++;
      }
    }
    if (adjFlags !== center.adj) return;

    var hitMine = false;
    for (dr = -1; dr <= 1; dr++) {
      for (dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        var nc = col + dc;
        var nr = row + dr;
        nb = cellAt(nc, nr);
        if (!nb || nb.state === 1 || nb.state === 2) continue;
        if (nb.mine) {
          nb.exploded = true;
          nb.state = 1;
          hitMine = true;
        } else {
          revealCell(nc, nr);
        }
      }
    }

    if (hitMine) {
      board.status = 'lost';
      board.started = false;
      playSound('boom');
      saveState();
      requestRedraw();
    }
  }

  function cycleCellMark(col, row) {
    if (board.status !== 'playing') return;
    var cell = cellAt(col, row);
    if (!cell || cell.state === 1) return;

    if (cell.state === 0) {
      cell.state = 2; // Flag
      board.flagsCount++;
    } else if (cell.state === 2) {
      board.flagsCount--;
      cell.state = settings.marks ? 3 : 0; // Question (?) or Unmarked
    } else {
      cell.state = 0;
    }
    saveState();
    requestRedraw();
  }

  function checkWinCondition() {
    var safeTotal = board.cols * board.rows - board.mines;
    if (board.revealedCount < safeTotal) return;

    board.status = 'won';
    board.started = false;

    // Auto-flag all remaining unflagged mines (exact WINMINE.EXE behavior!)
    for (var i = 0; i < board.cells.length; i++) {
      if (board.cells[i].mine && board.cells[i].state !== 2) {
        board.cells[i].state = 2;
      }
    }
    board.flagsCount = board.mines;
    playSound('win');

    // Check record for Beginner, Intermediate, or Expert (unless XYZZY was activated!)
    var lv = settings.level;
    if (!xyzzyActive && (lv === 'beginner' || lv === 'intermediate' || lv === 'expert')) {
      var rec = settings.bestTimes[lv];
      var finishSec = Math.max(1, Math.min(999, board.time));
      if (finishSec < rec.time) {
        openNewRecordModal(lv, finishSec);
      }
    }
  }

  // =========================================================================
  // 4. PERSISTENCE (WINMINE.INI IN LOCALSTORAGE)
  // =========================================================================

  function saveState() {
    try {
      var payload = {
        v: 1,
        settings: settings,
        board: board
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== 1 || !parsed.settings) return false;

      var s = parsed.settings;
      if (s.level === 'beginner' || s.level === 'intermediate' || s.level === 'expert' || s.level === 'custom') {
        settings.level = s.level;
      }
      settings.cols = Math.max(8, Math.min(30, s.cols | 0 || 9));
      settings.rows = Math.max(8, Math.min(24, s.rows | 0 || 9));
      settings.mines = Math.max(10, Math.min(667, s.mines | 0 || 10));
      settings.marks = s.marks !== false;
      settings.color = s.color !== false;
      settings.sound = !!s.sound;
      settings.zoom = !!s.zoom;
      if (s.bestTimes) {
        if (s.bestTimes.beginner) settings.bestTimes.beginner = s.bestTimes.beginner;
        if (s.bestTimes.intermediate) settings.bestTimes.intermediate = s.bestTimes.intermediate;
        if (s.bestTimes.expert) settings.bestTimes.expert = s.bestTimes.expert;
      }

      if (parsed.board && Array.isArray(parsed.board.cells) && parsed.board.cells.length === settings.cols * settings.rows) {
        board = parsed.board;
        if (board.status !== 'playing') {
          board.started = false;
        }
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 5. MENUS & DIALOGS (CUSTOM FIELD, FASTEST MINE SWEEPERS, NEW RECORD, HELP)
  // =========================================================================

  function openMineHelp(topic) {
    window.USER.openWinHelpModal({
      ownerId: 'winmine',
      caption: 'Minesweeper Help',
      initialTopic: topic || 'contents',
      topics: HELP_TOPICS
    });
  }

  function openBestTimesModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'winmine_best',
      ownerId: 'winmine',
      caption: 'Fastest Mine Sweepers',
      w: 318,
      h: 162,
      pressedBtn: null,
      draw: function (c, cl) {
        var rows = [
          ['Beginner:', settings.bestTimes.beginner],
          ['Intermediate:', settings.bestTimes.intermediate],
          ['Expert:', settings.bestTimes.expert]
        ];
        for (var i = 0; i < rows.length; i++) {
          var y = cl.cy + 16 + i * 22;
          var rec = rows[i][1];
          G.drawTextOn(c, rows[i][0], cl.cx + 14, y, G.COLORS.black, false);
          G.drawTextOn(c, rec.time + ' seconds', cl.cx + 114, y, G.COLORS.black, false);
          G.drawTextOn(c, rec.name, cl.cx + 206, y, G.COLORS.black, false);
        }

        var resetRect = { x: cl.cx + 42, y: cl.cy + cl.ch - 36, w: 106, h: 24 };
        var okRect = { x: cl.cx + 180, y: cl.cy + cl.ch - 36, w: 76, h: 24 };
        G.drawPushButton(c, resetRect.x, resetRect.y, resetRect.w, resetRect.h, '&Reset Scores', false, this.pressedBtn === 'reset', false, false);
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);
        this._L = { resetRect: resetRect, okRect: okRect };
      },
      onDown: function (px, py) {
        if (!this._L) return;
        if (U.ptInRect(px, py, this._L.resetRect)) this.pressedBtn = 'reset';
        else if (U.ptInRect(px, py, this._L.okRect)) this.pressedBtn = 'ok';
        U.requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb && this._L) {
          if (pb === 'reset' && U.ptInRect(px, py, this._L.resetRect)) {
            settings.bestTimes.beginner = { time: 999, name: 'Anonymous' };
            settings.bestTimes.intermediate = { time: 999, name: 'Anonymous' };
            settings.bestTimes.expert = { time: 999, name: 'Anonymous' };
            saveState();
          } else if (pb === 'ok' && U.ptInRect(px, py, this._L.okRect)) {
            U.closeModal();
            return;
          }
        }
        U.requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 13 || code === 32) {
          e.preventDefault();
          U.closeModal();
        } else if (key && key.toLowerCase() === 'r') {
          e.preventDefault();
          settings.bestTimes.beginner = { time: 999, name: 'Anonymous' };
          settings.bestTimes.intermediate = { time: 999, name: 'Anonymous' };
          settings.bestTimes.expert = { time: 999, name: 'Anonymous' };
          saveState();
          U.requestRedraw();
        }
      }
    });
  }

  function openNewRecordModal(level, newTime) {
    var G = window.GDI;
    var U = window.USER;
    var prevName = settings.bestTimes[level].name || 'Anonymous';
    U.openModal({
      kind: 'winmine_record',
      ownerId: 'winmine',
      caption: 'Minesweeper',
      w: 248,
      h: 168,
      playerName: prevName,
      selectAll: true,
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        var l1 = 'You have the fastest time';
        var l2 = 'for ' + level + ' level.';
        var l3 = 'Please type your name.';
        G.drawTextOn(c, l1, cl.cx + ((cl.cw - G.measureText(l1, false)) >> 1), cl.cy + 12, G.COLORS.black, false);
        G.drawTextOn(c, l2, cl.cx + ((cl.cw - G.measureText(l2, false)) >> 1), cl.cy + 30, G.COLORS.black, false);
        G.drawTextOn(c, l3, cl.cx + ((cl.cw - G.measureText(l3, false)) >> 1), cl.cy + 48, G.COLORS.black, false);

        var editRect = { x: cl.cx + 24, y: cl.cy + 74, w: cl.cw - 48, h: 22 };
        G.drawEditBox(c, editRect.x, editRect.y, editRect.w, editRect.h, this.playerName, true, caretOn, this.selectAll);

        var okRect = { x: cl.cx + ((cl.cw - 74) >> 1), y: cl.cy + cl.ch - 34, w: 74, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', false, false);
        this._L = { editRect: editRect, okRect: okRect };
      },
      getEditField: function () {
        return U.editField(this, 'playerName', 18, this._L && this._L.editRect);
      },
      commit: function () {
        var finalName = this.playerName.replace(/^\s+|\s+$/g, '') || 'Anonymous';
        settings.bestTimes[level] = { time: newTime, name: finalName };
        saveState();
        U.closeModal();
        openBestTimesModal();
      },
      onDown: function (px, py) {
        if (!this._L) return;
        if (U.ptInRect(px, py, this._L.editRect)) this.selectAll = false;
        else if (U.ptInRect(px, py, this._L.okRect)) this.pressedBtn = 'ok';
        U.requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb === 'ok' && this._L && U.ptInRect(px, py, this._L.okRect)) {
          this.commit();
          return;
        }
        U.requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 13) {
          e.preventDefault();
          this.commit();
        } else if (code === 8) {
          e.preventDefault();
          if (this.selectAll) { this.playerName = ''; this.selectAll = false; }
          else this.playerName = this.playerName.slice(0, -1);
          U.requestRedraw();
        } else if (key && key.length === 1 && !e.ctrlKey && !e.altKey && this.playerName.length < 18) {
          e.preventDefault();
          if (this.selectAll) { this.playerName = key; this.selectAll = false; }
          else this.playerName += key;
          U.requestRedraw();
        }
      }
    });
  }

  function openCustomFieldModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'winmine_custom',
      ownerId: 'winmine',
      caption: 'Custom Field',
      w: 244,
      h: 146,
      hVal: String(settings.rows),
      wVal: String(settings.cols),
      mVal: String(settings.mines),
      focusField: 'hVal', // 'hVal' | 'wVal' | 'mVal'
      selectAll: true,
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        G.drawTextOn(c, '&Height:', cl.cx + 14, cl.cy + 18, G.COLORS.black, true);
        var hRect = { x: cl.cx + 76, y: cl.cy + 15, w: 52, h: 22 };
        G.drawEditBox(c, hRect.x, hRect.y, hRect.w, hRect.h, this.hVal, this.focusField === 'hVal', caretOn, this.selectAll && this.focusField === 'hVal');

        G.drawTextOn(c, '&Width:', cl.cx + 14, cl.cy + 48, G.COLORS.black, true);
        var wRect = { x: cl.cx + 76, y: cl.cy + 45, w: 52, h: 22 };
        G.drawEditBox(c, wRect.x, wRect.y, wRect.w, wRect.h, this.wVal, this.focusField === 'wVal', caretOn, this.selectAll && this.focusField === 'wVal');

        G.drawTextOn(c, '&Mines:', cl.cx + 14, cl.cy + 78, G.COLORS.black, true);
        var mRect = { x: cl.cx + 76, y: cl.cy + 75, w: 52, h: 22 };
        G.drawEditBox(c, mRect.x, mRect.y, mRect.w, mRect.h, this.mVal, this.focusField === 'mVal', caretOn, this.selectAll && this.focusField === 'mVal');

        var okRect = { x: cl.cx + cl.cw - 82, y: cl.cy + 16, w: 68, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 82, y: cl.cy + 68, w: 68, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', false, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);

        this._L = { hRect: hRect, wRect: wRect, mRect: mRect, okRect: okRect, canRect: canRect };
      },
      getEditField: function () {
        var L = this._L;
        var rects = L ? { hVal: L.hRect, wVal: L.wRect, mVal: L.mRect } : {};
        return U.editField(this, this.focusField, 4, rects[this.focusField], true);
      },
      commit: function () {
        var r = parseInt(this.hVal, 10);
        var c = parseInt(this.wVal, 10);
        var m = parseInt(this.mVal, 10);
        if (isNaN(r)) r = 9;
        if (isNaN(c)) c = 9;
        if (isNaN(m)) m = 10;
        settings.level = 'custom';
        settings.rows = Math.max(8, Math.min(24, r));
        settings.cols = Math.max(8, Math.min(30, c));
        settings.mines = Math.max(10, Math.min(667, Math.min((settings.rows - 1) * (settings.cols - 1), m)));
        U.closeModal();
        startNewGame(true);
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.hRect)) { this.focusField = 'hVal'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.wRect)) { this.focusField = 'wVal'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.mRect)) { this.focusField = 'mVal'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.okRect)) this.pressedBtn = 'ok';
        else if (U.ptInRect(px, py, L.canRect)) this.pressedBtn = 'cancel';
        U.requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var L = this._L;
        if (pb && L) {
          if (pb === 'ok' && U.ptInRect(px, py, L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.canRect)) { U.closeModal(); return; }
        }
        U.requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 9) {
          e.preventDefault();
          var fields = ['hVal', 'wVal', 'mVal'];
          var idx = fields.indexOf(this.focusField);
          this.focusField = fields[(idx + (e.shiftKey ? 2 : 1)) % 3];
          this.selectAll = true;
          U.requestRedraw();
          return;
        }
        if (code === 13) { e.preventDefault(); this.commit(); return; }
        var prop = this.focusField;
        if (code === 8) {
          e.preventDefault();
          if (this.selectAll) { this[prop] = ''; this.selectAll = false; }
          else this[prop] = this[prop].slice(0, -1);
          U.requestRedraw();
        } else if (key >= '0' && key <= '9' && this[prop].length < 4) {
          e.preventDefault();
          if (this.selectAll) { this[prop] = key; this.selectAll = false; }
          else this[prop] += key;
          U.requestRedraw();
        }
      }
    });
  }

  function getMenus() {
    return [
      { id: 'game', label: '&Game' },
      { id: 'help', label: '&Help' }
    ];
  }

  function getMenuItems(win, menuId) {
    if (menuId === 'game') {
      return [
        { id: 'new', label: '&New', accel: 'F2', enabled: true },
        { sep: true },
        { id: 'beginner', label: '&Beginner', accel: '', enabled: true, checked: settings.level === 'beginner' },
        { id: 'intermediate', label: '&Intermediate', accel: '', enabled: true, checked: settings.level === 'intermediate' },
        { id: 'expert', label: '&Expert', accel: '', enabled: true, checked: settings.level === 'expert' },
        { id: 'custom', label: '&Custom...', accel: '', enabled: true, checked: settings.level === 'custom' },
        { sep: true },
        { id: 'marks', label: '&Marks (?)', accel: '', enabled: true, checked: settings.marks },
        { id: 'color', label: 'Co&lor', accel: '', enabled: true, checked: settings.color },
        { id: 'sound', label: '&Sound', accel: '', enabled: true, checked: settings.sound },
        { id: 'zoom', label: '&Zoom 2x', accel: '', enabled: true, checked: settings.zoom },
        { sep: true },
        { id: 'best', label: 'Best &Times...', accel: '', enabled: true },
        { sep: true },
        { id: 'exit', label: 'E&xit', accel: '', enabled: true }
      ];
    }
    if (menuId === 'help') {
      return [
        { id: 'help_contents', label: '&Contents', accel: 'F1', enabled: true },
        { id: 'help_search', label: '&Search for Help on...', accel: '', enabled: true },
        { id: 'help_howto', label: '&How to Use Help', accel: '', enabled: true },
        { sep: true },
        { id: 'about', label: '&About Minesweeper...', accel: '', enabled: true }
      ];
    }
    return [];
  }

  function setPresetLevel(lv) {
    var p = PRESETS[lv];
    if (!p) return;
    settings.level = lv;
    settings.cols = p.cols;
    settings.rows = p.rows;
    settings.mines = p.mines;
    startNewGame(true);
  }

  function onMenuCommand(win, id) {
    switch (id) {
      case 'new':
        startNewGame(false);
        break;
      case 'beginner':
      case 'intermediate':
      case 'expert':
        setPresetLevel(id);
        break;
      case 'custom':
        openCustomFieldModal();
        break;
      case 'marks':
        settings.marks = !settings.marks;
        saveState();
        break;
      case 'color':
        settings.color = !settings.color;
        saveState();
        break;
      case 'sound':
        settings.sound = !settings.sound;
        if (settings.sound) playSound('tick');
        saveState();
        break;
      case 'zoom':
        settings.zoom = !settings.zoom;
        var zDims = computeWindowDimensions(board.cols, board.rows);
        window.USER.setWindowSize('winmine', zDims.w, zDims.h);
        saveState();
        break;
      case 'best':
        openBestTimesModal();
        break;
      case 'exit':
        window.USER.closeWindow('winmine', false);
        break;
      case 'help_contents':
        openMineHelp('contents');
        break;
      case 'help_search':
        openMineHelp('search');
        break;
      case 'help_howto':
        openMineHelp('howto');
        break;
      case 'about':
        window.USER.openAboutModal({
          ownerId: 'winmine',
          caption: 'About Minesweeper',
          icon: window.GDI.icons.winmine,
          lines: [
            'Microsoft Windows Minesweeper',
            'Version 3.11',
            'Copyright (c) 1990-1993 Microsoft Corp.',
            'by Robert Donner and Curt Johnson'
          ]
        });
        break;
    }
  }

  // =========================================================================
  // 6. DRAWING & INPUT HANDLING
  // =========================================================================

  function formatLedValue(val) {
    var clamped = Math.max(-99, Math.min(999, val | 0));
    if (clamped < 0) {
      var abs = Math.abs(clamped);
      return '-' + (abs < 10 ? ('0' + abs) : String(abs));
    }
    if (clamped < 10) return '00' + clamped;
    if (clamped < 100) return '0' + clamped;
    return String(clamped);
  }

  function drawLedCounter(ctx, sprSet, rect, value) {
    var G = window.GDI;
    var shadowCol = settings.color ? '#808080' : '#000000';
    G.drawBevel(ctx, rect.x, rect.y, rect.w, rect.h, 1, false, '#ffffff', shadowCol);
    var str = formatLedValue(value);
    for (var i = 0; i < 3; i++) {
      var dSpr = sprSet.leds[str.charAt(i)] || sprSet.leds['0'];
      ctx.drawImage(dSpr, rect.x + 1 + i * 13, rect.y + 1);
    }
  }

  function isCellDepressedPreview(c, r) {
    if (!gridPress || board.status !== 'playing' || gridPress.longFlagged) return false;
    var cell = cellAt(c, r);
    if (!cell || cell.state === 1 || cell.state === 2) return false;
    if (gridPress.chord) {
      return Math.abs(c - gridPress.col) <= 1 && Math.abs(r - gridPress.row) <= 1;
    }
    return c === gridPress.col && r === gridPress.row;
  }

  function drawClient(ctx, win, clientRect) {
    lastClientRect = { x: clientRect.x, y: clientRect.y, w: clientRect.w, h: clientRect.h };

    var S = zoomScale();
    if (S === 1) {
      paintBoard(ctx, clientRect);
      return;
    }

    // Zoom 2x: paint the untouched 1x board through a nearest-neighbour 2x transform
    ctx.save();
    ctx.translate(clientRect.x, clientRect.y);
    ctx.scale(S, S);
    ctx.imageSmoothingEnabled = false;
    paintBoard(ctx, { x: 0, y: 0, w: Math.round(clientRect.w / S), h: Math.round(clientRect.h / S) });
    ctx.restore();
  }

  function paintBoard(ctx, clientRect) {
    var G = window.GDI;

    var isColor = settings.color;
    var bgCol = isColor ? '#c0c0c0' : '#ffffff';
    var shadowCol = isColor ? '#808080' : '#000000';
    var spr = getSprites();

    // 1. Main Board Background + 3px Outer Raised Bevel
    ctx.fillStyle = bgCol;
    ctx.fillRect(clientRect.x, clientRect.y, clientRect.w, clientRect.h);
    G.drawBevel(ctx, clientRect.x, clientRect.y, clientRect.w, clientRect.h, 3, true, '#ffffff', shadowCol);

    var M = getBoardMetrics(clientRect);

    // 2. Sunken 2px Header Panel (Mine Counter | Smiley | Timer)
    G.drawBevel(ctx, M.headerRect.x, M.headerRect.y, M.headerRect.w, M.headerRect.h, 2, false, '#ffffff', shadowCol);
    drawLedCounter(ctx, spr, M.leftLedRect, board.mines - board.flagsCount);
    drawLedCounter(ctx, spr, M.rightLedRect, board.time);

    var faceSpr = spr.faces.smile;
    if (smileyPressed) {
      faceSpr = spr.faces.smilePressed;
    } else if (board.status === 'won') {
      faceSpr = spr.faces.cool;
    } else if (board.status === 'lost') {
      faceSpr = spr.faces.dead;
    } else if (gridPress && !gridPress.longFlagged) {
      faceSpr = spr.faces.oooh;
    }
    ctx.drawImage(faceSpr, M.faceRect.x, M.faceRect.y);

    // 3. Sunken 3px Minefield Frame + 16x16 Cells
    G.drawBevel(ctx, M.fieldFrameRect.x, M.fieldFrameRect.y, M.fieldFrameRect.w, M.fieldFrameRect.h, 3, false, '#ffffff', shadowCol);

    for (var r = 0; r < board.rows; r++) {
      var py = M.gridRect.y + r * CELL;
      for (var c = 0; c < board.cols; c++) {
        var px = M.gridRect.x + c * CELL;
        var cell = cellAt(c, r);
        var tileSpr;

        if (board.status === 'lost') {
          if (cell.exploded) {
            tileSpr = spr.cells.exploded;
          } else if (cell.state === 2 && !cell.mine) {
            tileSpr = spr.cells.wrongFlag;
          } else if (cell.mine && cell.state !== 2) {
            tileSpr = spr.cells.mine;
          } else if (cell.state === 2) {
            tileSpr = spr.cells.flag;
          } else if (cell.state === 3) {
            tileSpr = spr.cells.question;
          } else if (cell.state === 1) {
            tileSpr = cell.adj > 0 ? spr.cells['n' + cell.adj] : spr.cells.empty;
          } else {
            tileSpr = spr.cells.covered;
          }
        } else {
          if (cell.state === 1) {
            tileSpr = cell.adj > 0 ? spr.cells['n' + cell.adj] : spr.cells.empty;
          } else if (cell.state === 2) {
            tileSpr = spr.cells.flag;
          } else if (isCellDepressedPreview(c, r)) {
            tileSpr = cell.state === 3 ? spr.cells.questionDown : spr.cells.empty;
          } else if (cell.state === 3) {
            tileSpr = spr.cells.question;
          } else {
            tileSpr = spr.cells.covered;
          }
        }

        ctx.drawImage(tileSpr, px, py);
      }
    }
  }

  // Secret XYZZY + Shift+Enter 1x1 top-left desktop pixel!
  function drawOverlay(ctx) {
    if (!xyzzyActive || !hoverCell) return;
    var cell = cellAt(hoverCell.col, hoverCell.row);
    if (!cell) return;
    ctx.fillStyle = cell.mine ? '#000000' : '#ffffff';
    ctx.fillRect(0, 0, 1, 1);
  }

  function screenToGridCell(sx, sy) {
    var M = getBoardMetrics(lastClientRect);
    if (!window.USER.ptInRect(sx, sy, M.gridRect)) return null;
    return {
      col: Math.floor((sx - M.gridRect.x) / CELL),
      row: Math.floor((sy - M.gridRect.y) / CELL)
    };
  }

  function onPointerDown(win, localPt, screenPt, button, modifiers, isTouch) {
    var U = window.USER;
    var pt = toBoardPoint(screenPt);
    var sx = pt.x;
    var sy = pt.y;
    var M = getBoardMetrics(lastClientRect);
    var btns = modifiers ? (modifiers.buttons | 0) : 0;

    // Smiley button click
    if (button === 0 && U.ptInRect(sx, sy, M.faceRect)) {
      smileyDragging = true;
      smileyPressed = true;
      requestRedraw();
      return;
    }

    var gc = screenToGridCell(sx, sy);
    if (!gc) return;
    hoverCell = gc;

    if (board.status !== 'playing') return;

    // Simultaneous Left+Right (buttons === 3) or Middle button (button === 1) -> Chord!
    if (btns === 3 || button === 1) {
      gridPress = { col: gc.col, row: gc.row, chord: true, isTouch: false, holdMs: 0, longFlagged: false };
      requestRedraw();
      return;
    }

    // Right mouse button -> Instant Flag / Marks (?) cycle on mousedown!
    if (button === 2) {
      cycleCellMark(gc.col, gc.row);
      return;
    }

    if (button === 0) {
      var target = cellAt(gc.col, gc.row);
      var now = Date.now();
      var isDouble = (
        lastCellTap.col === gc.col &&
        lastCellTap.row === gc.row &&
        now - lastCellTap.time < 360
      );
      lastCellTap = { col: gc.col, row: gc.row, time: now };

      // Double-click or double-tap on a revealed number performs a chord!
      if (isDouble && target && target.state === 1 && target.adj > 0) {
        chordCell(gc.col, gc.row);
        return;
      }

      gridPress = {
        col: gc.col,
        row: gc.row,
        chord: false,
        isTouch: !!isTouch,
        holdMs: 0,
        longFlagged: false
      };
      requestRedraw();
    }
  }

  function onPointerMove(win, localPt, screenPt, modifiers) {
    var pt = toBoardPoint(screenPt);
    var sx = pt.x;
    var sy = pt.y;
    var M = getBoardMetrics(lastClientRect);
    var gc = screenToGridCell(sx, sy);

    if (xyzzyActive) {
      var changedHover = (!hoverCell && gc) || (hoverCell && !gc) ||
        (hoverCell && gc && (hoverCell.col !== gc.col || hoverCell.row !== gc.row));
      hoverCell = gc;
      if (changedHover) requestRedraw();
    } else {
      hoverCell = gc;
    }

    if (smileyDragging) {
      var inside = window.USER.ptInRect(sx, sy, M.faceRect);
      if (inside !== smileyPressed) {
        smileyPressed = inside;
        requestRedraw();
      }
      return;
    }

    if (gridPress && !gridPress.longFlagged) {
      var btns = modifiers ? (modifiers.buttons | 0) : 1;
      if (btns === 3) gridPress.chord = true;
      if (gc) {
        if (gc.col !== gridPress.col || gc.row !== gridPress.row) {
          gridPress.col = gc.col;
          gridPress.row = gc.row;
          gridPress.holdMs = 0; // Reset touch long-press if sliding across cells
          requestRedraw();
        }
      } else if (gridPress.col !== -99) {
        gridPress.col = -99;
        gridPress.row = -99;
        requestRedraw();
      }
    }
  }

  function onPointerUp(win, localPt, screenPt) {
    var pt = toBoardPoint(screenPt);
    var sx = pt.x;
    var sy = pt.y;
    var M = getBoardMetrics(lastClientRect);

    if (smileyDragging) {
      var wasPressed = smileyPressed;
      smileyDragging = false;
      smileyPressed = false;
      if (wasPressed && window.USER.ptInRect(sx, sy, M.faceRect)) {
        startNewGame(false);
        return;
      }
      requestRedraw();
      return;
    }

    if (gridPress) {
      var gp = gridPress;
      gridPress = null;
      if (!gp.longFlagged && board.status === 'playing') {
        var gc = screenToGridCell(sx, sy);
        if (gc) {
          if (gp.chord) {
            chordCell(gc.col, gc.row);
          } else {
            revealCell(gc.col, gc.row);
          }
          return;
        }
      }
      requestRedraw();
    }
  }

  function onTwoFingerTap(win, localPt, screenPt) {
    var pt = toBoardPoint(screenPt);
    var gc = screenToGridCell(pt.x, pt.y);
    if (!gc || board.status !== 'playing') return;
    var cell = cellAt(gc.col, gc.row);
    if (!cell) return;
    if (cell.state === 1 && cell.adj > 0) {
      chordCell(gc.col, gc.row);
    } else if (cell.state !== 1) {
      cycleCellMark(gc.col, gc.row);
    }
  }

  function onKeyDown(win, e) {
    var code = e.keyCode || 0;
    var key = e.key || '';

    if (code === 113 || key === 'F2') {
      e.preventDefault();
      startNewGame(false);
      return;
    }
    if (code === 112 || key === 'F1') {
      e.preventDefault();
      openMineHelp('contents');
      return;
    }

    // XYZZY + Shift+Enter Easter Egg tracking
    if (key && key.length === 1 && !e.ctrlKey && !e.altKey) {
      xyzzySeq = (xyzzySeq + key.toLowerCase()).slice(-5);
      if (xyzzySeq === 'xyzzy') {
        xyzzyArmed = true;
      }
    } else if (code === 13 && e.shiftKey && xyzzyArmed) {
      xyzzyActive = !xyzzyActive;
      requestRedraw();
    }
  }

  function onTick(win, dtMs, steps250, steps1000, isActive) {
    if (win.closed) return;

    // Touch long-press (~320ms) on covered square plants/cycles Flag!
    if (gridPress && gridPress.isTouch && !gridPress.longFlagged && gridPress.col >= 0 && board.status === 'playing') {
      var heldCell = cellAt(gridPress.col, gridPress.row);
      if (heldCell && heldCell.state !== 1) {
        gridPress.holdMs += dtMs;
        if (gridPress.holdMs >= 320) {
          gridPress.longFlagged = true;
          cycleCellMark(gridPress.col, gridPress.row);
        }
      }
    }

    // 1-second LED Timer (up to 999)
    if (isActive && board.started && board.status === 'playing' && !win.minimized && !window.USER.hasModal() && !document.hidden) {
      secAcc += dtMs;
      while (secAcc >= 1000) {
        secAcc -= 1000;
        if (board.time < 999) {
          board.time++;
          playSound('tick');
          saveState();
          requestRedraw();
        }
      }
    }
  }

  function init() {
    var restored = loadState();
    var dims = computeWindowDimensions(settings.cols, settings.rows);

    window.USER.registerWindow({
      id: 'winmine',
      title: 'Minesweeper',
      iconKey: 'winmine',
      x: 440,
      y: 48,
      w: dims.w,
      h: dims.h,
      minW: dims.w,
      minH: dims.h,
      resizable: false,
      maximizable: false,
      minimizable: true,
      getMenus: getMenus,
      getMenuItems: getMenuItems,
      onMenuCommand: onMenuCommand,
      drawClient: drawClient,
      drawOverlay: drawOverlay,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      onTwoFingerTap: onTwoFingerTap,
      onKeyDown: onKeyDown,
      onTick: onTick,
      saveAppState: saveState
    });

    if (!restored) {
      startNewGame(false);
    }
  }

  window.WINMINE = {
    init: init,
    openHelp: openMineHelp
  };
})();
