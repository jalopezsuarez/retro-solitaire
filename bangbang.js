/*
 * Windows 3.0 / 3.11 Bang! Bang! (BANGBANG.EXE)
 * Pixel-perfect recreation of David B. Lutton II's classic 1990 Windows artillery game:
 * Authentic 16-color VGA resource bitmaps (Sun, Clouds, Birds, Flags, Cannons, CannonBall,
 * Bang!, Kaboom! & Rubble), cosine mountain/valley generator, wind shielding & divot craters,
 * GREEN/RED Cannon Fire Control panel, Configuration (Fine/Medium/Coarse accuracy, Wind,
 * Divots, 1 Player), C:\WINDOWS .SAV game files, WinHelp, Sound effects, and Zoom 2x mode.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var STATE_KEY = 'win311_bangbang_state_v1';
  var SAVES_KEY = 'win311_bangbang_saves_v1';

  var LOGICAL_W = 512;
  var LOGICAL_H = 410;
  var PLAY_H = 390;

  // Window chrome: 1px left/right WS_BORDER (+2w), 1px top/bottom + 19px caption + 19px menu (+40h)
  var CHROME_W = 2;
  var CHROME_H = 40;

  var STEP_VALUES = [0.1, 1, 10];
  var ACCURACY_RADII = [4, 8, 16]; // Fine, Medium, Coarse
  var DIVOT_PROFILE = [1, 4, 6, 7, 7, 8, 8, 8, 9, 8, 8, 8, 7, 7, 6, 4];

  // Genuine 1:1 original BANGBANG.EXE (07-October-1990) 16-color VGA resource bitmaps
  var RAW_SPRITES = {
    Sun: [64, 64, '.X.X.X.Pb.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.Mb.Sb.Rb.Sb.Rb.Qb.Ub.Qb.Pb.Wb.Pb.Ob.X.b.X.Fb.X.Ab.J0F.Jb.X.Cb.F0AbF0A.Fb.X.Eb.C00bL00.Cb.X.Gb.A0bP0.Ab.X.J00bR00.X.K0bV0.X.J0bV0.X.I0bX0.X.G0bXbb0.X.F0bXbb0.X.E0bXbB0.X.D0bXbB0.X.D0bXbB0.X.C0bXbD0.X.B0bXbD0.X.B0bXbD0.X.B0bXbD0.NbK.0bXbD0.bK.N0bXbD0.X.B0bXbD0.X.C0bXbB0.X.D0bXbB0.X.D0bXbB0.X.E0bXbb0.X.F0bXbb0.X.G0bX0.X.I0bV0.X.J0bV0.X.K00bR00.X.N0bP0.X.Lb.B00bL00.Bb.X.Gb.E0AbF0A.Eb.X.Eb.I0F.Ib.X.Cb.X.Db.X.Ab.Ob.Nb.X.b.Pb.Ob.Wb.Qb.Pb.Ub.Rb.Qb.Sb.Sb.Rb.X.Nb.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.X.Ib.X.X.X.O'],
    Cloud1: [64, 32, '.L0I.B0H.X.H0AfI0BfH0A.C0E.M0DfN0fL0..00fE00.J0fXfJ00fI0.H0fXfK0fK0.F0fXfXff0.F0fM0EfXfD0.F0fK00fE00fXfB0.F0fJ0fI0fXff0.G0fJ0fI0fXff0.H0fH0fXfE0fD0f0A.F0fG0fXfF00fG0.F0AfD0fXfH0fG0.F0fF0fXfG0fH0.D0fG0fXfH0fH0.C0fH00fXfF0fH0.C0fXfR0fH0.C0fXfQ0fH0.E0fQ0fV0fG0.G0fA0fM00fR00fG0.I0AfP0DfE0EfF0A.L0fXfP00.N0fXfR0.N0fXfR0.N0fXfR0.N0fR0fW0.O0fP00fV0.Q00fM0.0fU0.T0AfG0A.A00fQ00.X0G.F0BfI0B.X.U0I.X.X.X..'],
    Cloud2: [32, 16, '.K0B.S0EfB0.A0D.H0fE0fB0AfD00.E0fL0fG0.C0fX0.A0fXf0.A0fE0AfO0.A0fD0fA0fN0.A0fC0fC0fL0.B0fJ0fD0fB00.D0fP0C.G0fC0fH0.M0fC0fG0.N0EfE0.V0fC0.X0C.K'],
    Cloud3: [64, 32, '.W0L.X.R0BfL0B.X.K0AfT0A.A0E.V00fXff0AfE0A.R0fXfO0.P0fXfQ0.N0fXfS0.L0fP0FfU0.K0fN00fF00fS0.K0fM0fJ0fS0.J0fL0fL0fR0.J0fK0fN0fQ0.K0fI0fP0fP0.I0BfG0fXfJ0.E0BfB0fF0fXfJ0.C00fG00fXfQ0.B0fXfXfD0.A0fXfXfD0.A0fXfXfE0..0fXfXfF0.0fXfXfF0..0fXfXfE0.A0fXfP00fJ0.B0fXfP0BfE0A.C0fXfP0.A0E.G0fXfO0.R0fXfM0.T0fT00fM0.V0fS00fL0.X00fO00..0fJ0.X.A0BfG0B.C00fF00.X.F0G.I0F.W'],
    Bird: [16, 8, '.P0C.A0C..0.B00.00.B0.E0A.K0A.L0.X.K'],
    GreenFlag: [32, 64, '.V0A.X..0fA0.X.0fA0.X..0A.M0M70.L00aI0.070.L0aI0..070.L0aI0..070.L00aH0..070.L0AaG0..070.L0AaG0..070.L0AaG0..070.C0Ha0aG0..070.C0aH0aG0..070.C00aG0aG0..070.D00aF0aH0.070.E00aE0L70.F00aD0.J070.G00aC0.J070.F00aD0.J070.E00aE0.J070.D00aF0.J070.C00aG0.J070.C0aG00.J070.C0I.K070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.C'],
    RedFlag: [32, 64, '.V0A.X..0fA0.X.0fA0.X..0A.M0M70.L009I0.070.L09I0..070.L09I0..070.L009H0..070.L0A9G0..070.L0A9G0..070.L0A9G0..070.C0H909G0..070.C09H09G0..070.C009G09G0..070.D009F09H0.070.E009E0L70.F009D0.J070.G009C0.J070.F009D0.J070.E009E0.J070.D009F0.J070.C009G0.J070.C09G00.J070.C0I.K070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.X.A070.C'],
    Bang: [16, 16, '.E9.M99.L99.E99.C9b9.C9.9C.9b9.B9.A9bb9Ab99.9A.B9bD99b9.D9bb9bA9A.D99bb9b9b9.D99bb9b9bb9.C9Cbb9b9.D99..9Ab9b9.B9.B99.9Ab9.E9A.A9A.E99.D99.D9.G9'],
    Kaboom: [64, 64, 'eXeXeXeXeXeXeXeXeXeXeXeG9eXeD99eXee9AeXeB9bb9eX9bb9eXeB9bb9eX9b99eXeC9b9eXbb9eXeE99eX99eXeH9eV9eXeXeXeW9eT9eXeXeXeXeXeH9eXeU9eK9eF9AeXeW99eE99b99eXeV99eE9bb99eXeF9eL99eE99b99eXeG9eL99eE9b99eXeG99eK9AeE9AeW9eH99eK9AeXeG9eH99eJ9BeC9eXeA9eG9AeJ9BeB9eXeB99eF9BeH9BeXeH99eF9BeH9BeB9eXeC9AeD9CeG9CeXeH9AeD9CeG9CeXeG9CeC9CeF9DeK9eS9CeB9DeF9DeJ99eS9CeB9DeE9EeI99eK9eF9DeA9DeE9DeI9AeK99eE9Dee9FeC9EeH9BeK99eE9Ee9FeC9EeH9AeL9AeD9Ee9FeB9Bb9AeG9BeM9AeC9NeB9Bb9AeF9CeM9AeC9NeA9Bbb9AeE9CeN9BeB9NeA9Bbb9AeD9DeN9Cee9Oee9Cbb99eD9EeN9Cee9Bb9Jee9Cbb99eC9EeO9De9Bbb9Hb9DbA99eB9FeP9Hbb9Hb9DbA99eA9GeP9HbA9Gb9DbA99ee9GeQ9HbA9FbA9CbA99ee9GeQ9Bb9CbB9EbA9BbB9ee9HeQ9Bbb9BbB9EbA9BbB9e9HeR9BbA9AbC9DbA9BbB9JeF9eI9BbB99bC9CbB9AbD9Fb99eE99ee9eG9AbI9CbB9AbD9Ebb9eE9Aee99eF9AbJ9BbC99bD9Db9b9eD9Bee9BeD9AbF9bA9BbC99bD9Db9b9eC9Cee9CeC9BbE99bA99bB9b9bC9b9CbA9eB9Eee9DeB9BbE9Abb99bB9b9bC9b9BbB9eA9FeA9DeA9BbF9Abb9bB9AbB99b9AbC9ee9Eb9eA9EeA9AbF9DbB99bC99b99bDee9DbA9eA9Cb9Ae9AbF9DbB99bB9Ab9bEe9DbA99eA9Db9DbA99bA9Ebb9AbB9Ab9bC9b9CbC99eA9DbA9BbA9Bbb9Eb9Bbb9CbC99b9BbD99eA9DbB9AbB9Obb9CbB99b9AbE9AeA9EbB99bB9Ob9Dbb9Bb99bF9AeA9EbH9Vb9CbI9AeB9EbG9X9AbI9BeB9EbH9X99bI9BeB9FbG9X9bJ9B'],
    Cannon: [32, 32, '.X.X.X.X.X.X.P0.X.B080.X..08A0.X08C0.V08A78A0.T08A7f78A0.R08A7f7A8A0.P08A7f7A8C0.I00.A08A7f7A8E0.G0..0.08A7f7A8G0.J08A7f7A8I0.H08A7f7A8K0.F08A7f7A8L0.E08A7f7A8L0.F0887f7A8L0.F08Af7A8L0.G0887B8L0.H0887A8L0.I08878Cff8F0.J08878A00ff008C0.K08C0F8A0.M08A0H80.N0880J.P0M.P0L.P0L.P0L.M'],
    Rubble: [64, 64, 'eXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeXeU0AeXeXeC9ee0fA0eXeXeB9ee0fA0eXeXeB99ee0AeXeXeB9B0070eXeXeB9bb0A70eXeXeA99b00e070eXeXeA9b080e070eXeXeA90080e070eH9eXeQ0880e070eH99eXeP0080e070eG9AeXeQ080e070eG9b9eXeQ0880070eG9AeXeP00880070eH9eXeQ0880e070eXeXeA00880e070eXeXeA08A0e070eXeXeA08080e070eXeXeA0A80e070eXeXeA0e0Ae070eXeXeA0e0e0e070eG9eXeQ0e0e0e070eG9eXeS0eA070eF99eXeW070eE99eXeX070eE99eXeX070eE99eXeX070eE99eXeP9eE070eE9AeXeO9eE070eE9b99eXeN9eE070eE9bb99eXeM99eB9e070eE9b9b99eXeK9AeB9e070eD99b9bb9eXeJ99b99ee99e070eD99b9bb9eXeI99bb99ee9A070eC99bb9bb99eXeG9Abb99e99b9970eC9bb9Ab99eXeG99b9bb9e9bA990eC9bb9Ab99eXeG99b99b9e9b9bb99eC99bb9bb99eXeG99b99b9e9b99bb9eD9Abb9Aee0AeXeB99b99b9Ab99bb9eA0B99b9AeA0700eXeA99b99bb99b9bb99e0A88009BeA00770eXeA99bb9bA9bb9A0A8C0099eB07A00eXee9AbA9E7008E0De07B0eXeA9Bb9A0B7008F08B007B00eM0BeF0A9B0A770B8F08C07C00eK0DeD0880D7E008E08C007C00eI0FeB08C007H08E08D07D0eC0AeA0FeB08D007G008D08D07D00eA08A0e'],
    CannonBall: [16, 16, '.C0D.F008D00.C08A7A8B0.A0887E8A0..0887fA7A8A0.08877fA7B8A008877fA7B8A00887G8A008A7E8B008A7E8B008C7A8D0.08J0..08J0.A08H0.C008D00.F0D.C']
  };

  var sprites = null;
  var playBuf = null;
  var playCtx = null;

  var settings = {
    accuracy: 1,     // 0=Fine (4px), 1=Medium (8px), 2=Coarse (16px)
    wind: true,
    divots: true,
    onePlayer: false,
    vsComputer: true, // Play GREEN (human) vs RED (computer AI)
    cpuLevel: 1,      // 0=Novice, 1=Skilled, 2=Ace
    sound: false
  };

  var cpuMemory = {
    baseAngle: 56,
    shots: 0,
    errAngle: 0,
    errVel: 0
  };

  var game = {
    hasBattle: false,
    inProgress: false,
    curPlayer: 0,    // 0=GREEN (left), 1=RED (right)
    wind: 0,         // -50..+50 km/h (<0 left, >0 right)
    minTerrainY: 200,
    terrainY: [],    // length 512, screen Y of terrain contour (0..389)
    skyObjects: [],  // [{ kind, x, y }]
    cannons: [
      { x: 64, y: 300, muzzleX: 80, destroyed: false, angle: 45, velocity: 180, stepIdx: 1 },
      { x: 448, y: 300, muzzleX: 432, destroyed: false, angle: 45, velocity: 180, stepIdx: 1 }
    ],
    lastSaveName: ''
  };

  var virtualSaves = {};

  // Active shot animation state machine
  var anim = {
    phase: 'idle',   // 'idle' | 'cpu_aim' | 'muzzle' | 'flight' | 'settle' | 'impact' | 'kaboom'
    timerMs: 0,
    stepAcc: 0,
    shooter: 0,
    bx: 0,
    by: 0,
    vx: 0,
    vy: 0,
    dir: 1,
    windAccel: 0,
    impactX: 0,
    impactY: 0,
    directHit: false
  };

  var lastClientRect = { x: 0, y: 0, w: LOGICAL_W, h: LOGICAL_H };
  var activeFireDialog = null;
  var audioCtx = null;

  var HELP_TOPICS = {
    contents: {
      heading: 'Bang! Bang! Help Index',
      rows: [
        'Bang! Bang! - The Cannon-fire Game for Windows',
        'Object: Destroy the opposing cannon by choosing',
        'the right elevation Angle and muzzle Velocity!',
        '',
        { label: 'Aiming and Firing Your Cannon', link: 'aiming' },
        { label: 'Playing Against the Computer (CPU)', link: 'cpu' },
        { label: 'Wind, Mountains & Divots', link: 'physics' },
        { label: 'Configuring Bang! Bang!', link: 'configure' },
        { label: 'Saving and Recalling Games (.SAV)', link: 'files' },
        { label: 'How to Use Help', link: 'howto' }
      ]
    },
    search: {
      heading: 'Select a Bang! Bang! Help Topic:',
      rows: [
        'Choose a topic below:',
        '',
        { label: 'Aiming and Firing Your Cannon', link: 'aiming' },
        { label: 'Playing Against the Computer (CPU)', link: 'cpu' },
        { label: 'Wind, Mountains & Divots', link: 'physics' },
        { label: 'Hit Accuracy & 1 Player Practice', link: 'configure' },
        { label: 'Saving and Recalling Games (.SAV)', link: 'files' },
        { label: 'Zoom 2x Display Option', link: 'configure' }
      ]
    },
    aiming: {
      heading: 'Aiming and Firing Your Cannon',
      rows: [
        '1. Click Aim! on the menu bar (or press Alt+A,',
        '   Enter, Space, or click the active cannon).',
        '2. Set Angle (0 to 95 degrees) and Velocity',
        '   (50 to 900 km/h) by typing or clicking + / -.',
        '3. Select 0.1, 1, or 10 to choose the step size',
        '   added or subtracted by the + and - buttons.',
        '4. Click Fire! (or press Enter) to shoot!',
        '',
        { label: 'Back to Bang! Bang! Help Index', link: 'contents' }
      ]
    },
    cpu: {
      heading: 'Playing Against the Computer (CPU)',
      rows: [
        '- Check Game -> vs. Computer (or configure it in',
        '  Game -> Configure...) to command the GREEN',
        '  cannon against the computer\'s RED cannon.',
        '- Skill levels in Configure:',
        '  * Novice: Wide ranging shots, great for learning.',
        '  * Skilled: Brackets your cannon over 2-4 turns.',
        '  * Ace: Veteran artilleryman; dials in fast!',
        '- Uncheck vs. Computer for classic 2-player mode.',
        '',
        { label: 'Back to Bang! Bang! Help Index', link: 'contents' }
      ]
    },
    physics: {
      heading: 'Wind, Mountains & Divots',
      rows: [
        '- Look at the flags beside each cannon to see',
        '  which way the wind is blowing! Wind speed in',
        '  km/h is shown at the bottom-left status bar.',
        '- Mountains shield cannonballs traveling against',
        '  the wind until they rise above the peak.',
        '- When Divots are enabled, missed shots blast',
        '  craters out of the hillside.',
        '',
        { label: 'Back to Bang! Bang! Help Index', link: 'contents' }
      ]
    },
    configure: {
      heading: 'Configuring Bang! Bang!',
      rows: [
        'Choose Game -> Configure... to set:',
        '- Hit Accuracy: Fine (4 px, hardest), Medium',
        '  (8 px), or Coarse (16 px, easiest).',
        '- Wind: Enable random wind (-50 to +50 km/h).',
        '- Divots: Carve craters on terrain impacts.',
        '- 1 Player: Solo target practice without turns.',
        '- vs. Computer: Face Novice, Skilled, or Ace AI.',
        '- Help -> Zoom 2x: Pixel-double the battlefield',
        '  and the Cannon Fire Control panel.',
        '',
        { label: 'Back to Bang! Bang! Help Index', link: 'contents' }
      ]
    },
    files: {
      heading: 'Saving and Recalling Games',
      rows: [
        '- Choose File -> Save... during an active battle',
        '  to save the terrain, wind, and cannon settings',
        '  to a .SAV file in C:\\WINDOWS.',
        '- Choose File -> Open... to recall any saved',
        '  battle from C:\\WINDOWS.',
        '',
        { label: 'Back to Bang! Bang! Help Index', link: 'contents' }
      ]
    },
    howto: {
      heading: 'How to Use Help',
      rows: [
        'Click any green underlined topic to jump to it.',
        'Use Back to return to the previous topic, or',
        'Contents for the Bang! Bang! Help Index.',
        '',
        { label: 'Return to Bang! Bang! Help Index', link: 'contents' }
      ]
    }
  };

  function requestRedraw() {
    if (window.USER) window.USER.requestRedraw();
  }

  function zoomScale() {
    return (window.USER && window.USER.isWindowZoomed && window.USER.isWindowZoomed('bangbang')) ? 2 : 1;
  }

  function computeWindowDimensions() {
    // 1x outer dimensions (USER scales the client area automatically when Zoom 2x is active)
    return {
      w: LOGICAL_W + CHROME_W,
      h: LOGICAL_H + CHROME_H
    };
  }

  function randInt(n) {
    return Math.floor(Math.random() * n);
  }

  // Matches BANGBANG.EXE 5-character edit display ("45.00", "180.0")
  function formatFireNumber(v) {
    var num = Number(v);
    if (isNaN(num)) num = 0;
    num = Math.round(num * 100) / 100;
    if (Math.abs(num) >= 100) {
      var twoDec = num.toFixed(2);
      if (twoDec.charAt(twoDec.length - 1) === '0') {
        return num.toFixed(1);
      }
      return twoDec;
    }
    return num.toFixed(2);
  }

  // =========================================================================
  // 1. SPRITE DECODING & AUDIO EFFECTS
  // =========================================================================

  function flipCanvasX(src) {
    var c = window.GDI.makeCanvas(src.width, src.height);
    var cctx = c.getContext('2d');
    cctx.translate(src.width, 0);
    cctx.scale(-1, 1);
    cctx.drawImage(src, 0, 0);
    return c;
  }

  function ensureSprites() {
    if (sprites) return sprites;
    var G = window.GDI;
    var dec = function (key, transparentCyan) {
      var entry = RAW_SPRITES[key];
      var rle = transparentCyan ? entry[2].replace(/e/g, '.') : entry[2];
      return G.spriteFromRle(entry[0], entry[1], rle);
    };

    var greenFlagL = dec('GreenFlag', false);
    var redFlagL = dec('RedFlag', false);
    var cannonR = dec('Cannon', false);

    sprites = {
      Sun: dec('Sun', false),
      Cloud1: dec('Cloud1', false),
      Cloud2: dec('Cloud2', false),
      Cloud3: dec('Cloud3', false),
      Bird: dec('Bird', false),
      GreenFlagL: greenFlagL,
      GreenFlagR: flipCanvasX(greenFlagL),
      RedFlagL: redFlagL,
      RedFlagR: flipCanvasX(redFlagL),
      CannonR: cannonR,
      CannonL: flipCanvasX(cannonR),
      Bang: dec('Bang', false),
      Kaboom: dec('Kaboom', true),
      Rubble: dec('Rubble', true),
      CannonBall: dec('CannonBall', false)
    };

    playBuf = G.makeCanvas(LOGICAL_W, LOGICAL_H);
    playCtx = playBuf.getContext('2d', { alpha: false });
    return sprites;
  }

  function playSound(kind) {
    if (!settings.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var now = audioCtx.currentTime;

      if (kind === 'fire') {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (kind === 'impact') {
        var oscI = audioCtx.createOscillator();
        var gainI = audioCtx.createGain();
        oscI.type = 'square';
        oscI.frequency.setValueAtTime(130, now);
        oscI.frequency.exponentialRampToValueAtTime(38, now + 0.18);
        gainI.gain.setValueAtTime(0.10, now);
        gainI.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        oscI.connect(gainI);
        gainI.connect(audioCtx.destination);
        oscI.start(now);
        oscI.stop(now + 0.20);
      } else if (kind === 'kaboom') {
        var notes = [110, 72, 55, 523.25, 659.25, 783.99, 1046.5];
        var durs = [0.09, 0.11, 0.14, 0.09, 0.09, 0.09, 0.22];
        var t = now;
        for (var i = 0; i < notes.length; i++) {
          var o = audioCtx.createOscillator();
          var g = audioCtx.createGain();
          o.type = i < 3 ? 'sawtooth' : 'square';
          o.frequency.setValueAtTime(notes[i], t);
          g.gain.setValueAtTime(0.09, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + durs[i]);
          o.connect(g);
          g.connect(audioCtx.destination);
          o.start(t);
          o.stop(t + durs[i] + 0.01);
          t += durs[i] * 0.88;
        }
      } else if (kind === 'tick') {
        var oscT = audioCtx.createOscillator();
        var gainT = audioCtx.createGain();
        oscT.type = 'square';
        oscT.frequency.setValueAtTime(760, now);
        gainT.gain.setValueAtTime(0.04, now);
        gainT.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        oscT.connect(gainT);
        gainT.connect(audioCtx.destination);
        oscT.start(now);
        oscT.stop(now + 0.03);
      }
    } catch (e) {}
  }

  // =========================================================================
  // 2. PERSISTENCE & C:\WINDOWS .SAV FILES
  // =========================================================================

  function serializeGameSnapshot() {
    return {
      v: 1,
      curPlayer: game.curPlayer,
      wind: game.wind,
      minTerrainY: game.minTerrainY,
      terrainY: game.terrainY.slice(0, LOGICAL_W),
      skyObjects: game.skyObjects.slice(),
      cannons: [
        {
          x: game.cannons[0].x,
          y: game.cannons[0].y,
          muzzleX: game.cannons[0].muzzleX,
          destroyed: !!game.cannons[0].destroyed,
          angle: game.cannons[0].angle,
          velocity: game.cannons[0].velocity,
          stepIdx: game.cannons[0].stepIdx
        },
        {
          x: game.cannons[1].x,
          y: game.cannons[1].y,
          muzzleX: game.cannons[1].muzzleX,
          destroyed: !!game.cannons[1].destroyed,
          angle: game.cannons[1].angle,
          velocity: game.cannons[1].velocity,
          stepIdx: game.cannons[1].stepIdx
        }
      ],
      config: {
        accuracy: settings.accuracy,
        wind: settings.wind,
        divots: settings.divots,
        onePlayer: settings.onePlayer,
        vsComputer: settings.vsComputer,
        cpuLevel: settings.cpuLevel
      }
    };
  }

  function applyGameSnapshot(snap, markInProgress) {
    if (!snap || !Array.isArray(snap.terrainY) || snap.terrainY.length !== LOGICAL_W || !Array.isArray(snap.cannons) || snap.cannons.length !== 2) {
      return false;
    }
    game.hasBattle = true;
    game.inProgress = !!markInProgress;
    game.curPlayer = snap.curPlayer === 1 ? 1 : 0;
    game.wind = typeof snap.wind === 'number' ? (snap.wind | 0) : 0;
    game.terrainY = [];
    var minY = PLAY_H;
    for (var i = 0; i < LOGICAL_W; i++) {
      var ty = Math.max(4, Math.min(PLAY_H - 2, snap.terrainY[i] | 0));
      game.terrainY.push(ty);
      if (ty < minY) minY = ty;
    }
    game.minTerrainY = minY;
    game.skyObjects = Array.isArray(snap.skyObjects) ? snap.skyObjects.slice() : [];

    for (var p = 0; p < 2; p++) {
      var sc = snap.cannons[p] || {};
      var cx = typeof sc.x === 'number' ? (sc.x | 0) : (p === 0 ? 64 : 448);
      var cy = typeof sc.y === 'number' ? (sc.y | 0) : game.terrainY[cx];
      game.cannons[p] = {
        x: cx,
        y: cy,
        muzzleX: typeof sc.muzzleX === 'number' ? (sc.muzzleX | 0) : (p === 0 ? cx + 16 : cx - 16),
        destroyed: markInProgress ? false : !!sc.destroyed,
        angle: typeof sc.angle === 'number' ? sc.angle : 45,
        velocity: typeof sc.velocity === 'number' ? sc.velocity : 180,
        stepIdx: (sc.stepIdx === 0 || sc.stepIdx === 1 || sc.stepIdx === 2) ? sc.stepIdx : 1
      };
    }

    if (snap.config) {
      if (snap.config.accuracy === 0 || snap.config.accuracy === 1 || snap.config.accuracy === 2) {
        settings.accuracy = snap.config.accuracy;
      }
      if (typeof snap.config.wind === 'boolean') settings.wind = snap.config.wind;
      if (typeof snap.config.divots === 'boolean') settings.divots = snap.config.divots;
      if (typeof snap.config.onePlayer === 'boolean') settings.onePlayer = snap.config.onePlayer;
      if (typeof snap.config.vsComputer === 'boolean') settings.vsComputer = snap.config.vsComputer;
      if (snap.config.cpuLevel === 0 || snap.config.cpuLevel === 1 || snap.config.cpuLevel === 2) {
        settings.cpuLevel = snap.config.cpuLevel;
      }
    }

    resetCpuMemory();
    anim.phase = 'idle';
    return true;
  }

  function loadSaves() {
    virtualSaves = {};
    try {
      var raw = window.localStorage.getItem(SAVES_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (var k in parsed) {
            if (parsed.hasOwnProperty(k) && parsed[k] && typeof parsed[k] === 'object') {
              virtualSaves[k.toUpperCase()] = parsed[k];
            }
          }
        }
      }
    } catch (e) {}
  }

  function persistSaves() {
    try {
      window.localStorage.setItem(SAVES_KEY, JSON.stringify(virtualSaves));
    } catch (e) {}
  }

  function saveState() {
    try {
      var payload = {
        v: 1,
        settings: {
          accuracy: settings.accuracy,
          wind: settings.wind,
          divots: settings.divots,
          onePlayer: settings.onePlayer,
          vsComputer: settings.vsComputer,
          cpuLevel: settings.cpuLevel,
          sound: settings.sound
        },
        inProgress: game.inProgress,
        lastSaveName: game.lastSaveName,
        snapshot: game.hasBattle ? serializeGameSnapshot() : null
      };
      window.localStorage.setItem(STATE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STATE_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      if (!data || data.v !== 1) return false;

      if (data.settings) {
        if (data.settings.accuracy === 0 || data.settings.accuracy === 1 || data.settings.accuracy === 2) {
          settings.accuracy = data.settings.accuracy;
        }
        settings.wind = data.settings.wind !== false;
        settings.divots = data.settings.divots !== false;
        settings.onePlayer = !!data.settings.onePlayer;
        settings.vsComputer = (typeof data.settings.vsComputer === 'boolean')
          ? data.settings.vsComputer
          : !settings.onePlayer;
        if (settings.onePlayer) settings.vsComputer = false;
        if (data.settings.cpuLevel === 0 || data.settings.cpuLevel === 1 || data.settings.cpuLevel === 2) {
          settings.cpuLevel = data.settings.cpuLevel;
        }
        settings.sound = !!data.settings.sound;
      }
      game.lastSaveName = typeof data.lastSaveName === 'string' ? data.lastSaveName : '';

      if (data.snapshot && applyGameSnapshot(data.snapshot, !!data.inProgress)) {
        if (!data.inProgress && data.snapshot.cannons) {
          game.cannons[0].destroyed = !!data.snapshot.cannons[0].destroyed;
          game.cannons[1].destroyed = !!data.snapshot.cannons[1].destroyed;
        }
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 3. TERRAIN GENERATOR, BALLISTICS ENGINE & COMPUTER OPPONENT AI
  // =========================================================================

  function isCpuTurn() {
    return !!(game.inProgress && settings.vsComputer && !settings.onePlayer && game.curPlayer === 1);
  }

  function resetCpuMemory() {
    var lvl = settings.cpuLevel;
    var signV = Math.random() < 0.5 ? -1 : 1;
    var signA = Math.random() < 0.5 ? -1 : 1;
    var initVelSpan = lvl === 0 ? (34 + Math.random() * 32) : (lvl === 1 ? (16 + Math.random() * 20) : (4 + Math.random() * 10));
    var initAngSpan = lvl === 0 ? (1.8 + Math.random() * 2.2) : (lvl === 1 ? (0.7 + Math.random() * 1.3) : (0.1 + Math.random() * 0.4));

    cpuMemory.baseAngle = 48 + randInt(25); // 48..72 deg preferred arc for this battle
    cpuMemory.shots = 0;
    cpuMemory.errVel = signV * initVelSpan;
    cpuMemory.errAngle = signA * initAngSpan;
  }

  function simulateShot(shooterIdx, angleVal, velocityVal) {
    var shooter = game.cannons[shooterIdx];
    var dir = shooterIdx === 0 ? 1 : -1;
    var rad = (angleVal * Math.PI) / 180;
    var speed = velocityVal * 0.01;
    var bx = shooter.muzzleX;
    var by = (PLAY_H - shooter.y) + 32;
    var vx = dir * Math.cos(rad) * speed;
    var vy = Math.sin(rad) * speed;
    var windAccel = game.wind * 0.0001;

    for (var step = 0; step < 3200; step++) {
      by += vy;
      vy -= 0.01;
      bx += vx;

      var rx = Math.round(bx);
      var sy = PLAY_H - Math.round(by);
      if (sy < game.minTerrainY || (dir * windAccel) >= 0) {
        vx += windAccel;
      }

      if (by > 800.0) {
        return { hitTerrain: false, x: bx, y: sy, oobAlt: true };
      }
      if (rx - 8 < 0 || rx + 8 > LOGICAL_W) {
        return { hitTerrain: false, x: bx, y: sy, oobAlt: false };
      }

      var ix = Math.max(0, Math.min(LOGICAL_W - 1, rx));
      if (sy >= game.terrainY[ix]) {
        return { hitTerrain: true, x: bx, y: sy, oobAlt: false };
      }
    }
    return { hitTerrain: false, x: bx, y: PLAY_H - Math.round(by), oobAlt: false };
  }

  function findIdealCpuSolution(preferredAngle) {
    var target = game.cannons[0];
    var hitRadius = ACCURACY_RADII[settings.accuracy] || 8;
    var baseAngles = [preferredAngle, 58, 64, 50, 70, 44, 76, 38, 82, 32, 86, 26, 20];
    var best = { angle: 55, vel: 220, dist: 99999 };

    for (var ai = 0; ai < baseAngles.length; ai++) {
      var ang = Math.max(15, Math.min(88, baseAngles[ai]));
      var prevSim = null;
      var prevV = 50;

      for (var v = 50; v <= 896; v += 14) {
        var sim = simulateShot(1, ang, v);
        if (sim.oobAlt) {
          break;
        }
        var dist = Math.abs(sim.x - target.x);
        if (sim.hitTerrain && dist < best.dist) {
          best = { angle: ang, vel: v, dist: dist };
        }

        if (prevSim && !prevSim.oobAlt && ((prevSim.x >= target.x && sim.x <= target.x) || (prevSim.x <= target.x && sim.x >= target.x))) {
          var lo = prevV;
          var hi = v;
          var loRight = prevSim.x >= target.x;
          for (var iter = 0; iter < 14; iter++) {
            var mid = (lo + hi) * 0.5;
            var mSim = simulateShot(1, ang, mid);
            if (!mSim.oobAlt && mSim.hitTerrain) {
              var mDist = Math.abs(mSim.x - target.x);
              if (mDist < best.dist) {
                best = { angle: ang, vel: mid, dist: mDist };
              }
            }
            var midRight = !mSim.oobAlt && (mSim.x >= target.x);
            if (midRight === loRight) {
              lo = mid;
            } else {
              hi = mid;
            }
          }
          if (best.dist <= Math.max(1.2, hitRadius * 0.35)) {
            return best;
          }
        }
        prevSim = sim;
        prevV = v;
      }
    }
    return best;
  }

  function chooseCpuShot() {
    var lvl = settings.cpuLevel;
    var target = game.cannons[0];
    var hitRadius = ACCURACY_RADII[settings.accuracy] || 8;
    var ideal = findIdealCpuSolution(cpuMemory.baseAngle);

    if (cpuMemory.shots > 0) {
      var decay = 1 / (1 + cpuMemory.shots * 0.65);
      var shrink = lvl === 0
        ? (0.54 + Math.random() * 0.18)
        : (lvl === 1 ? (0.32 + Math.random() * 0.18) : (0.14 + Math.random() * 0.12));
      var jitterV = (Math.random() - 0.5) * (lvl === 0 ? 11 : (lvl === 1 ? 4.2 : 1.2)) * decay;
      var jitterA = (Math.random() - 0.5) * (lvl === 0 ? 1.0 : (lvl === 1 ? 0.35 : 0.1)) * decay;
      cpuMemory.errVel = -cpuMemory.errVel * shrink + jitterV;
      cpuMemory.errAngle = cpuMemory.errAngle * 0.32 + jitterA;
    }

    var chosenAngle = Math.max(5, Math.min(90, Math.round((ideal.angle + cpuMemory.errAngle) * 10) / 10));
    var chosenVel = Math.max(50, Math.min(900, Math.round((ideal.vel + cpuMemory.errVel) * 10) / 10));

    // Keep Novice & Skilled from scoring an accidental turn-1 snipe before the player gets a fair duel
    if (cpuMemory.shots === 0 && lvl < 2) {
      var firstSim = simulateShot(1, chosenAngle, chosenVel);
      if (firstSim.hitTerrain && Math.abs(firstSim.x - target.x) <= hitRadius + 5) {
        var nudge = cpuMemory.errVel >= 0 ? 20 : -20;
        chosenVel = Math.max(50, Math.min(900, Math.round((chosenVel + nudge) * 10) / 10));
      }
    }

    cpuMemory.shots++;
    return { angle: chosenAngle, velocity: chosenVel };
  }

  function recomputeMinTerrainY() {
    var minY = PLAY_H;
    for (var i = 0; i < LOGICAL_W; i++) {
      if (game.terrainY[i] < minY) minY = game.terrainY[i];
    }
    game.minTerrainY = minY;
  }

  function generateNewBattle() {
    anim.phase = 'idle';
    game.hasBattle = true;
    game.inProgress = true;
    game.curPlayer = randInt(2);
    game.wind = settings.wind ? (randInt(101) - 50) : 0;
    resetCpuMemory();

    var x1 = 78 + randInt(116);   // 78..193: end of left plateau
    var x2 = 318 + randInt(116);  // 318..433: start of right plateau
    var h0 = 8 + randInt(216);    // 8..223: left plateau elevation
    var h1 = 8 + randInt(216);    // 8..223: right plateau elevation

    var c0x = 32 + randInt(Math.max(1, x1 - 63));
    var c1x = x2 + 32 + randInt(Math.max(1, 448 - x2));

    var xPeak = x1 + 38 + randInt(Math.max(1, x2 - x1 - 75));
    var hPeak = 78 + randInt(223); // 78..300: mountain/valley height

    var hArr = new Array(LOGICAL_W);
    var x;
    for (x = 0; x <= x1; x++) hArr[x] = h0;
    for (x = x2; x < LOGICAL_W; x++) hArr[x] = h1;

    var amp1 = (hPeak - h0) >> 1;
    var amp2 = (hPeak - h1) >> 1;

    if (amp1 !== 0 || amp2 !== 0) {
      var span1 = Math.max(1, xPeak - x1);
      for (x = x1 + 1; x < xPeak; x++) {
        var t1 = -Math.PI + ((x - x1) / span1) * Math.PI;
        hArr[x] = (h0 + amp1) + Math.round(Math.cos(t1) * amp1);
      }
      hArr[xPeak] = hPeak;
      var span2 = Math.max(1, x2 - xPeak);
      for (x = xPeak + 1; x < x2; x++) {
        var t2 = ((x - xPeak) / span2) * Math.PI;
        hArr[x] = (h1 + amp2) + Math.round(Math.cos(t2) * amp2);
      }
    } else {
      var spanFlat = Math.max(1, x2 - x1);
      var ampF = (h0 - h1) >> 1;
      var midF = h1 + ampF;
      for (x = x1 + 1; x < x2; x++) {
        var tf = ((x - x1) / spanFlat) * Math.PI;
        hArr[x] = midF + Math.round(Math.cos(tf) * ampF);
      }
    }

    game.terrainY = new Array(LOGICAL_W);
    for (x = 0; x < LOGICAL_W; x++) {
      var clampedH = Math.max(8, Math.min(PLAY_H - 10, hArr[x] | 0));
      game.terrainY[x] = PLAY_H - clampedH;
    }
    recomputeMinTerrainY();

    // Sky scenery: Sun (fixed at 100, 40), Cloud1, Cloud3, 3x Cloud2, and 7x Bird
    var sky = [];
    sky.push({ kind: 'Sun', x: 100, y: 40 });
    sky.push({ kind: 'Cloud1', x: 32 + randInt(448), y: 16 + randInt(32) });
    sky.push({ kind: 'Cloud3', x: 32 + randInt(448), y: 16 + randInt(32) });
    var k;
    for (k = 0; k < 3; k++) {
      sky.push({ kind: 'Cloud2', x: 32 + randInt(448), y: 16 + randInt(32) });
    }
    for (k = 0; k < 7; k++) {
      sky.push({ kind: 'Bird', x: 16 + randInt(481), y: 16 + randInt(65) });
    }
    game.skyObjects = sky;

    // Reset cannon positions and reset aim defaults (45 deg, 180 km/h, step 1) for a fresh battle
    game.cannons[0] = {
      x: c0x,
      y: PLAY_H - h0,
      muzzleX: c0x + 16,
      destroyed: false,
      angle: 45,
      velocity: 180,
      stepIdx: 1
    };
    game.cannons[1] = {
      x: c1x,
      y: PLAY_H - h1,
      muzzleX: c1x - 16,
      destroyed: false,
      angle: 45,
      velocity: 180,
      stepIdx: 1
    };

    saveState();
    requestRedraw();
  }

  function stopBattle() {
    if (!game.inProgress) return;
    anim.phase = 'idle';
    game.inProgress = false;
    saveState();
    requestRedraw();
  }

  function startCannonShot(angleVal, velocityVal) {
    var p = game.curPlayer;
    var shooter = game.cannons[p];
    shooter.angle = angleVal;
    shooter.velocity = velocityVal;

    var dir = p === 0 ? 1 : -1;
    var rad = (angleVal * Math.PI) / 180;
    var speed = velocityVal * 0.01;

    anim.phase = 'muzzle';
    anim.timerMs = 300;
    anim.stepAcc = 0;
    anim.shooter = p;
    anim.dir = dir;
    anim.bx = shooter.muzzleX;
    anim.by = (PLAY_H - shooter.y) + 32;
    anim.vx = dir * Math.cos(rad) * speed;
    anim.vy = Math.sin(rad) * speed;
    anim.windAccel = game.wind * 0.0001;
    anim.impactX = 0;
    anim.impactY = 0;
    anim.directHit = false;

    playSound('fire');
    saveState();
    requestRedraw();
  }

  function carveDivot(impactBx, impactBy) {
    if (!settings.divots) return;
    var c0 = game.cannons[0];
    var c1 = game.cannons[1];
    var centerX = Math.round(impactBx);
    for (var k = 0; k < 16; k++) {
      var tx = centerX + k - 7;
      if (tx < 0 || tx >= LOGICAL_W) continue;
      // Preserve solid 64px bases beneath both cannons so cannons never float
      if ((tx >= c0.x - 32 && tx <= c0.x + 31) || (tx >= c1.x - 32 && tx <= c1.x + 31)) {
        continue;
      }
      var newY = Math.min(380, Math.round(PLAY_H - impactBy + DIVOT_PROFILE[k]));
      if (newY > game.terrainY[tx]) {
        game.terrainY[tx] = newY;
      }
    }
    recomputeMinTerrainY();
  }

  function finishMissedShot() {
    anim.phase = 'idle';
    if (!settings.onePlayer) {
      game.curPlayer = game.curPlayer === 0 ? 1 : 0;
    }
    saveState();
    requestRedraw();
  }

  function advanceShotAnimation(dtMs) {
    if (anim.phase === 'idle') return;

    if (anim.phase === 'cpu_aim') {
      if (!isCpuTurn()) {
        anim.phase = 'idle';
        requestRedraw();
        return;
      }
      if (window.USER && (window.USER.hasModal() || window.USER.hasOpenMenu())) {
        return;
      }
      anim.timerMs -= dtMs;
      if (anim.timerMs <= 0) {
        var cpuShot = chooseCpuShot();
        startCannonShot(cpuShot.angle, cpuShot.velocity);
      }
      return;
    }

    if (anim.phase === 'muzzle') {
      anim.timerMs -= dtMs;
      if (anim.timerMs <= 0) {
        anim.phase = 'flight';
        anim.stepAcc = 0;
      }
      requestRedraw();
      return;
    }

    if (anim.phase === 'flight') {
      // ~240 physics steps/sec matches classic 386/486 Windows 3.0 projectile speed
      anim.stepAcc += dtMs * 0.24;
      var steps = Math.floor(anim.stepAcc);
      if (steps <= 0) return;
      anim.stepAcc -= steps;
      if (steps > 48) steps = 48;

      var enemy = game.cannons[anim.shooter === 0 ? 1 : 0];
      var hitRadius = ACCURACY_RADII[settings.accuracy] || 8;

      for (var s = 0; s < steps; s++) {
        anim.by += anim.vy;
        anim.vy -= 0.01;
        anim.bx += anim.vx;

        var rx = Math.round(bxRound(anim.bx));
        var sy = PLAY_H - Math.round(anim.by);

        // Authentic BANGBANG.EXE wind shielding: headwind only acts above the highest terrain peak,
        // while tailwind acts at all altitudes
        if (sy < game.minTerrainY || (anim.dir * anim.windAccel) >= 0) {
          anim.vx += anim.windAccel;
        }

        // Left / right / extreme altitude out-of-bounds miss
        if (rx - 8 < 0 || rx + 8 > LOGICAL_W || anim.by > 800.0) {
          anim.phase = 'settle';
          anim.timerMs = 60;
          requestRedraw();
          return;
        }

        var ix = Math.max(0, Math.min(LOGICAL_W - 1, rx));
        if (sy >= game.terrainY[ix]) {
          anim.impactX = ix;
          anim.impactY = Math.min(PLAY_H - 8, Math.max(game.terrainY[ix], sy));
          anim.directHit = Math.abs(anim.bx - enemy.x) <= hitRadius;
          if (!anim.directHit) {
            carveDivot(anim.bx, anim.by);
          }
          anim.phase = 'impact';
          anim.timerMs = 300;
          playSound('impact');
          requestRedraw();
          return;
        }
      }

      requestRedraw();
      return;
    }

    if (anim.phase === 'settle') {
      anim.timerMs -= dtMs;
      if (anim.timerMs <= 0) {
        finishMissedShot();
      }
      return;
    }

    if (anim.phase === 'impact') {
      anim.timerMs -= dtMs;
      if (anim.timerMs <= 0) {
        if (anim.directHit) {
          anim.phase = 'kaboom';
          anim.timerMs = 520;
          playSound('kaboom');
          requestRedraw();
        } else {
          finishMissedShot();
        }
      }
      return;
    }

    if (anim.phase === 'kaboom') {
      anim.timerMs -= dtMs;
      if (anim.timerMs <= 0) {
        var enemyIdx = anim.shooter === 0 ? 1 : 0;
        var winnerIdx = anim.shooter;
        anim.phase = 'idle';
        game.cannons[enemyIdx].destroyed = true;
        game.inProgress = false;
        saveState();
        requestRedraw();
        openEndOfGameModal(winnerIdx);
      }
    }
  }

  function bxRound(v) {
    return Math.round(v);
  }

  // =========================================================================
  // 4. MODAL DIALOGS (FIRE CONTROL, CONFIGURE, END OF GAME, OPEN/SAVE, ABOUT)
  // =========================================================================

  function computeFireControlPos(S) {
    var U = window.USER;
    var desk = U.getDesktopSize();
    var bbWin = U.getWindow('bangbang');
    var clientX = lastClientRect.x;
    var clientY = lastClientRect.y;
    if (bbWin && !bbWin.closed && !bbWin.minimized) {
      clientX = bbWin.x + 1;
      clientY = bbWin.y + 39;
    }
    var offsetX = game.curPlayer === 0 ? 3 : (LOGICAL_W - 3 - 255);
    var px = clientX + offsetX * S;
    var py = clientY + 3 * S;
    px = Math.max(2, Math.min(desk.w - 255 * S - 2, px));
    py = Math.max(2, Math.min(desk.h - 121 * S - 2, py));
    return { x: px | 0, y: py | 0 };
  }

  function showBangErrorBox(msg, afterClose) {
    window.USER.openMessageBox({
      ownerId: 'bangbang',
      caption: 'Bang! Bang!',
      icon: window.GDI.icons.exclamation,
      lines: [msg],
      buttons: [{ id: 'ok', label: 'OK' }],
      onResult: function () {
        if (afterClose) afterClose();
      }
    });
  }

  function openFireControlModal(resumeState) {
    if (!game.inProgress || anim.phase !== 'idle' || isCpuTurn()) return;
    var G = window.GDI;
    var U = window.USER;
    var p = game.curPlayer;
    var can = game.cannons[p];
    var S = zoomScale();
    var pos = (resumeState && typeof resumeState.x === 'number')
      ? { x: resumeState.x, y: resumeState.y }
      : computeFireControlPos(S);

    var teamName = p === 0 ? 'GREEN' : 'RED';
    var teamColor = p === 0 ? '#00ff00' : '#ff0000';

    var dlg = U.openModal({
      kind: 'bangbang_fire',
      ownerId: 'bangbang',
      noCaption: true,
      borderColor: G.COLORS.teal,
      innerBorder: true,
      draggableTop: true,
      scale: S,
      x: pos.x,
      y: pos.y,
      w: 255,
      h: 121,
      angleStr: resumeState ? resumeState.angleStr : formatFireNumber(can.angle),
      velStr: resumeState ? resumeState.velStr : formatFireNumber(can.velocity),
      stepIdx: resumeState ? resumeState.stepIdx : can.stepIdx,
      focusCtrl: resumeState ? resumeState.focusCtrl : 'fire', // 'fire' | 'angle' | 'vel' | 'aPlus' | 'aMinus' | 'vPlus' | 'vMinus' | 'step'
      selectAll: resumeState ? !!resumeState.selectAll : false,
      pressedBtn: null,
      holdTimer: null,
      holdInterval: null,
      clearHold: function () {
        if (this.holdTimer) { clearTimeout(this.holdTimer); this.holdTimer = null; }
        if (this.holdInterval) { clearInterval(this.holdInterval); this.holdInterval = null; }
      },
      stepField: function (field, dir) {
        var step = STEP_VALUES[this.stepIdx] || 1;
        if (field === 'angle') {
          var curA = parseFloat(this.angleStr);
          if (isNaN(curA)) curA = can.angle;
          curA = Math.max(0, Math.min(95, Math.round((curA + dir * step) * 100) / 100));
          this.angleStr = formatFireNumber(curA);
        } else {
          var curV = parseFloat(this.velStr);
          if (isNaN(curV)) curV = can.velocity;
          curV = Math.max(50, Math.min(900, Math.round((curV + dir * step) * 100) / 100));
          this.velStr = formatFireNumber(curV);
        }
        playSound('tick');
        requestRedraw();
      },
      draw: function (c, cl, caretOn) {
        var title = teamName + ' Cannon Fire Control';
        var tw = G.measureText(title, false);
        G.drawTextOn(c, title, cl.cx + ((cl.cw - tw) >> 1), cl.cy + 3, G.COLORS.black, false);

        // Angle row
        var aLbl = 'Angle';
        G.drawTextOn(c, aLbl, cl.cx + 66 - G.measureText(aLbl, false), cl.cy + 25, G.COLORS.black, false);
        var aPlus = { x: cl.cx + 71, y: cl.cy + 22, w: 26, h: 21 };
        var aEdit = { x: cl.cx + 99, y: cl.cy + 22, w: 46, h: 21 };
        var aMinus = { x: cl.cx + 147, y: cl.cy + 22, w: 26, h: 21 };

        G.drawPushButton(c, aPlus.x, aPlus.y, aPlus.w, aPlus.h, '+', false, this.pressedBtn === 'aPlus', this.focusCtrl === 'aPlus', false);
        G.drawEditBox(c, aEdit.x, aEdit.y, aEdit.w, aEdit.h, this.angleStr, this.focusCtrl === 'angle', caretOn, this.selectAll && this.focusCtrl === 'angle');
        G.drawPushButton(c, aMinus.x, aMinus.y, aMinus.w, aMinus.h, '-', false, this.pressedBtn === 'aMinus', this.focusCtrl === 'aMinus', false);

        // Velocity row
        var vLbl = 'Velocity';
        G.drawTextOn(c, vLbl, cl.cx + 66 - G.measureText(vLbl, false), cl.cy + 51, G.COLORS.black, false);
        var vPlus = { x: cl.cx + 71, y: cl.cy + 48, w: 26, h: 21 };
        var vEdit = { x: cl.cx + 99, y: cl.cy + 48, w: 46, h: 21 };
        var vMinus = { x: cl.cx + 147, y: cl.cy + 48, w: 26, h: 21 };

        G.drawPushButton(c, vPlus.x, vPlus.y, vPlus.w, vPlus.h, '+', false, this.pressedBtn === 'vPlus', this.focusCtrl === 'vPlus', false);
        G.drawEditBox(c, vEdit.x, vEdit.y, vEdit.w, vEdit.h, this.velStr, this.focusCtrl === 'vel', caretOn, this.selectAll && this.focusCtrl === 'vel');
        G.drawPushButton(c, vMinus.x, vMinus.y, vMinus.w, vMinus.h, '-', false, this.pressedBtn === 'vMinus', this.focusCtrl === 'vMinus', false);

        // Increment step radio buttons (0.1, 1, 10)
        var r0 = { x: cl.cx + 186, y: cl.cy + 19, w: 48, h: 16 };
        var r1 = { x: cl.cx + 186, y: cl.cy + 36, w: 48, h: 16 };
        var r2 = { x: cl.cx + 186, y: cl.cy + 53, w: 48, h: 16 };
        G.drawRadioButton(c, r0.x, r0.y, '0.1', this.stepIdx === 0, this.focusCtrl === 'step' && this.stepIdx === 0, false);
        G.drawRadioButton(c, r1.x, r1.y, '1', this.stepIdx === 1, this.focusCtrl === 'step' && this.stepIdx === 1, false);
        G.drawRadioButton(c, r2.x, r2.y, '10', this.stepIdx === 2, this.focusCtrl === 'step' && this.stepIdx === 2, false);

        // Team color indicator boxes + Default Fire! button
        var leftBox = { x: cl.cx + 13, y: cl.cy + 77, w: 53, h: 26 };
        var fireRect = { x: cl.cx + 73, y: cl.cy + 77, w: 99, h: 26 };
        var rightBox = { x: cl.cx + 179, y: cl.cy + 77, w: 53, h: 26 };

        c.fillStyle = teamColor;
        c.fillRect(leftBox.x + 1, leftBox.y + 1, leftBox.w - 2, leftBox.h - 2);
        G.drawBox(c, leftBox.x, leftBox.y, leftBox.w, leftBox.h, G.COLORS.black);

        G.drawPushButton(c, fireRect.x, fireRect.y, fireRect.w, fireRect.h, 'Fire!', true, this.pressedBtn === 'fire', this.focusCtrl === 'fire', false);

        c.fillStyle = teamColor;
        c.fillRect(rightBox.x + 1, rightBox.y + 1, rightBox.w - 2, rightBox.h - 2);
        G.drawBox(c, rightBox.x, rightBox.y, rightBox.w, rightBox.h, G.COLORS.black);

        this._L = {
          aPlus: aPlus, aEdit: aEdit, aMinus: aMinus,
          vPlus: vPlus, vEdit: vEdit, vMinus: vMinus,
          radios: [r0, r1, r2],
          fireRect: fireRect
        };
      },
      getEditField: function () {
        if (!this._L) return null;
        if (this.focusCtrl === 'angle') {
          return U.editField(this, 'angleStr', 6, this._L.aEdit, false);
        }
        if (this.focusCtrl === 'vel') {
          return U.editField(this, 'velStr', 6, this._L.vEdit, false);
        }
        return null;
      },
      commitFire: function () {
        this.clearHold();
        can.stepIdx = this.stepIdx;
        var aVal = parseFloat(this.angleStr);
        var vVal = parseFloat(this.velStr);
        var saved = {
          x: this.x,
          y: this.y,
          angleStr: this.angleStr,
          velStr: this.velStr,
          stepIdx: this.stepIdx,
          focusCtrl: 'angle',
          selectAll: true
        };

        if (isNaN(aVal) || aVal < 0 || aVal > 95) {
          activeFireDialog = null;
          U.closeModal();
          showBangErrorBox('Invalid angle (must be 0\u00b0 - 95\u00b0)!', function () {
            openFireControlModal(saved);
          });
          return;
        }
        if (isNaN(vVal) || vVal < 50 || vVal > 900) {
          saved.focusCtrl = 'vel';
          activeFireDialog = null;
          U.closeModal();
          showBangErrorBox('Invalid velocity (must be 50 - 900 km/h)!', function () {
            openFireControlModal(saved);
          });
          return;
        }

        activeFireDialog = null;
        U.closeModal();
        startCannonShot(aVal, vVal);
      },
      onCancel: function () {
        this.clearHold();
        // Save any valid intermediate edits & step choice when dismissing with Esc
        can.stepIdx = this.stepIdx;
        var aVal = parseFloat(this.angleStr);
        var vVal = parseFloat(this.velStr);
        if (!isNaN(aVal) && aVal >= 0 && aVal <= 95) can.angle = aVal;
        if (!isNaN(vVal) && vVal >= 50 && vVal <= 900) can.velocity = vVal;
        activeFireDialog = null;
        saveState();
        U.closeModal();
      },
      startStepHold: function (btnId, field, dir) {
        var self = this;
        this.clearHold();
        this.pressedBtn = btnId;
        this.focusCtrl = btnId;
        this.stepField(field, dir);
        this.holdTimer = setTimeout(function () {
          self.holdInterval = setInterval(function () {
            if (self.pressedBtn === btnId) {
              self.stepField(field, dir);
            }
          }, 75);
        }, 340);
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        this.clearHold();
        if (U.ptInRect(px, py, L.aEdit)) {
          this.focusCtrl = 'angle';
          this.selectAll = true;
        } else if (U.ptInRect(px, py, L.vEdit)) {
          this.focusCtrl = 'vel';
          this.selectAll = true;
        } else if (U.ptInRect(px, py, L.aPlus)) {
          this.startStepHold('aPlus', 'angle', 1);
        } else if (U.ptInRect(px, py, L.aMinus)) {
          this.startStepHold('aMinus', 'angle', -1);
        } else if (U.ptInRect(px, py, L.vPlus)) {
          this.startStepHold('vPlus', 'vel', 1);
        } else if (U.ptInRect(px, py, L.vMinus)) {
          this.startStepHold('vMinus', 'vel', -1);
        } else if (U.ptInRect(px, py, L.fireRect)) {
          this.pressedBtn = 'fire';
          this.focusCtrl = 'fire';
        } else {
          for (var i = 0; i < L.radios.length; i++) {
            if (U.ptInRect(px, py, L.radios[i])) {
              this.stepIdx = i;
              can.stepIdx = i;
              this.focusCtrl = 'step';
              break;
            }
          }
        }
        requestRedraw();
      },
      onUp: function (px, py) {
        this.clearHold();
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb === 'fire' && this._L && U.ptInRect(px, py, this._L.fireRect)) {
          this.commitFire();
          return;
        }
        requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 9) {
          e.preventDefault();
          var order = ['fire', 'aPlus', 'angle', 'aMinus', 'vPlus', 'vel', 'vMinus', 'step'];
          var idx = order.indexOf(this.focusCtrl);
          if (idx === -1) idx = 0;
          this.focusCtrl = order[(idx + (e.shiftKey ? order.length - 1 : 1)) % order.length];
          this.selectAll = (this.focusCtrl === 'angle' || this.focusCtrl === 'vel');
          requestRedraw();
          return;
        }
        if (code === 13) {
          e.preventDefault();
          this.commitFire();
          return;
        }
        if (this.focusCtrl === 'angle' || this.focusCtrl === 'vel') {
          var prop = this.focusCtrl === 'angle' ? 'angleStr' : 'velStr';
          if (code === 38 || code === 40) {
            e.preventDefault();
            this.stepField(this.focusCtrl === 'angle' ? 'angle' : 'vel', code === 38 ? 1 : -1);
            this.selectAll = true;
            return;
          }
          if (code === 8) {
            e.preventDefault();
            if (this.selectAll) { this[prop] = ''; this.selectAll = false; }
            else this[prop] = this[prop].slice(0, -1);
            requestRedraw();
            return;
          }
          if (key && key.length === 1 && !e.ctrlKey && !e.altKey) {
            if ((key >= '0' && key <= '9') || (key === '.' && (this.selectAll || this[prop].indexOf('.') === -1))) {
              if (this.selectAll || this[prop].length < 6) {
                e.preventDefault();
                if (this.selectAll) { this[prop] = key; this.selectAll = false; }
                else this[prop] += key;
                requestRedraw();
              }
            }
          }
          return;
        }
        if (this.focusCtrl === 'step' && (code === 38 || code === 40 || code === 37 || code === 39)) {
          e.preventDefault();
          var d = (code === 40 || code === 39) ? 1 : 2;
          this.stepIdx = (this.stepIdx + d) % 3;
          can.stepIdx = this.stepIdx;
          requestRedraw();
          return;
        }
        if (code === 32) {
          e.preventDefault();
          if (this.focusCtrl === 'fire') this.commitFire();
          else if (this.focusCtrl === 'aPlus') this.stepField('angle', 1);
          else if (this.focusCtrl === 'aMinus') this.stepField('angle', -1);
          else if (this.focusCtrl === 'vPlus') this.stepField('vel', 1);
          else if (this.focusCtrl === 'vMinus') this.stepField('vel', -1);
        }
      }
    });

    activeFireDialog = dlg;
  }

  function openConfigureModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'bangbang_config',
      ownerId: 'bangbang',
      noCaption: true,
      borderColor: G.COLORS.teal,
      innerBorder: true,
      w: 298,
      h: 258,
      acc: settings.accuracy,
      wind: settings.wind,
      divots: settings.divots,
      onePlayer: settings.onePlayer,
      vsComputer: settings.vsComputer && !settings.onePlayer,
      cpuLevel: settings.cpuLevel,
      pressedBtn: null,
      draw: function (c, cl) {
        var heading = 'Bang! Bang! Configuration';
        G.drawTextOn(c, heading, cl.cx + ((cl.cw - G.measureText(heading, false)) >> 1), cl.cy + 6, G.COLORS.black, false);

        // Authentic 3px black horizontal separator bar under heading
        c.fillStyle = G.COLORS.black;
        c.fillRect(cl.cx + 10, cl.cy + 25, cl.cw - 20, 3);

        var g1 = { x: cl.cx + 10, y: cl.cy + 36, w: 150, h: 92 };
        var g2 = { x: cl.cx + 168, y: cl.cy + 36, w: 110, h: 92 };
        G.drawGroupBox(c, g1.x, g1.y, g1.w, g1.h, 'Hit Accuracy', G.COLORS.white);
        G.drawGroupBox(c, g2.x, g2.y, g2.w, g2.h, 'Options', G.COLORS.white);

        var rFine = { x: g1.x + 10, y: g1.y + 22, w: 130, h: 16 };
        var rMed = { x: g1.x + 10, y: g1.y + 42, w: 130, h: 16 };
        var rCoarse = { x: g1.x + 10, y: g1.y + 62, w: 130, h: 16 };
        G.drawRadioButton(c, rFine.x, rFine.y, '&Fine (Hardest)', this.acc === 0, false, false);
        G.drawRadioButton(c, rMed.x, rMed.y, '&Medium', this.acc === 1, false, false);
        G.drawRadioButton(c, rCoarse.x, rCoarse.y, 'Coarse (&Easiest)', this.acc === 2, false, false);

        var cWind = { x: g2.x + 10, y: g2.y + 22, w: 92, h: 16 };
        var cDivots = { x: g2.x + 10, y: g2.y + 42, w: 92, h: 16 };
        var cOneP = { x: g2.x + 10, y: g2.y + 62, w: 92, h: 16 };
        G.drawCheckBox(c, cWind.x, cWind.y, '&Wind', this.wind, false, false);
        G.drawCheckBox(c, cDivots.x, cDivots.y, '&Divots', this.divots, false, false);
        G.drawCheckBox(c, cOneP.x, cOneP.y, '1 &Player', this.onePlayer, false, false);

        var g3 = { x: cl.cx + 10, y: cl.cy + 134, w: 268, h: 68 };
        G.drawGroupBox(c, g3.x, g3.y, g3.w, g3.h, 'Computer Opponent (RED)', G.COLORS.white);

        var cVsCpu = { x: g3.x + 10, y: g3.y + 20, w: 140, h: 16 };
        G.drawCheckBox(c, cVsCpu.x, cVsCpu.y, '&vs. Computer', this.vsComputer, false, false);

        var cpuDis = !this.vsComputer;
        var rNovice = { x: g3.x + 10, y: g3.y + 42, w: 76, h: 16 };
        var rSkilled = { x: g3.x + 98, y: g3.y + 42, w: 80, h: 16 };
        var rAce = { x: g3.x + 188, y: g3.y + 42, w: 68, h: 16 };
        G.drawRadioButton(c, rNovice.x, rNovice.y, '&Novice', this.cpuLevel === 0, false, cpuDis);
        G.drawRadioButton(c, rSkilled.x, rSkilled.y, '&Skilled', this.cpuLevel === 1, false, cpuDis);
        G.drawRadioButton(c, rAce.x, rAce.y, '&Ace', this.cpuLevel === 2, false, cpuDis);

        var okRect = { x: cl.cx + 48, y: cl.cy + cl.ch - 36, w: 80, h: 25 };
        var canRect = { x: cl.cx + 160, y: cl.cy + cl.ch - 36, w: 80, h: 25 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, '&OK', true, this.pressedBtn === 'ok', true, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, '&Cancel', false, this.pressedBtn === 'cancel', false, false);

        this._L = {
          radios: [rFine, rMed, rCoarse],
          cWind: cWind, cDivots: cDivots, cOneP: cOneP,
          cVsCpu: cVsCpu,
          cpuRadios: [rNovice, rSkilled, rAce],
          okRect: okRect, canRect: canRect
        };
      },
      commit: function () {
        var prevWind = settings.wind;
        var prevLevel = settings.cpuLevel;
        settings.accuracy = this.acc;
        settings.wind = this.wind;
        settings.divots = this.divots;
        settings.onePlayer = this.onePlayer;
        settings.vsComputer = this.vsComputer && !this.onePlayer;
        settings.cpuLevel = this.cpuLevel;
        if (prevLevel !== settings.cpuLevel) {
          resetCpuMemory();
        }
        if (!settings.wind) {
          game.wind = 0;
        } else if (!prevWind && game.wind === 0 && game.inProgress) {
          game.wind = randInt(101) - 50;
        }
        saveState();
        U.closeModal();
        requestRedraw();
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        var i;
        for (i = 0; i < L.radios.length; i++) {
          if (U.ptInRect(px, py, L.radios[i])) {
            this.acc = i;
            requestRedraw();
            return;
          }
        }
        if (U.ptInRect(px, py, L.cWind)) { this.wind = !this.wind; requestRedraw(); return; }
        if (U.ptInRect(px, py, L.cDivots)) { this.divots = !this.divots; requestRedraw(); return; }
        if (U.ptInRect(px, py, L.cOneP)) {
          this.onePlayer = !this.onePlayer;
          if (this.onePlayer) this.vsComputer = false;
          requestRedraw();
          return;
        }
        if (U.ptInRect(px, py, L.cVsCpu)) {
          this.vsComputer = !this.vsComputer;
          if (this.vsComputer) this.onePlayer = false;
          requestRedraw();
          return;
        }
        if (this.vsComputer) {
          for (i = 0; i < L.cpuRadios.length; i++) {
            if (U.ptInRect(px, py, L.cpuRadios[i])) {
              this.cpuLevel = i;
              requestRedraw();
              return;
            }
          }
        }
        if (U.ptInRect(px, py, L.okRect)) { this.pressedBtn = 'ok'; requestRedraw(); return; }
        if (U.ptInRect(px, py, L.canRect)) { this.pressedBtn = 'cancel'; requestRedraw(); return; }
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
        if (code === 13 || code === 32) { e.preventDefault(); this.commit(); return; }
        var low = (key || '').toLowerCase();
        if (low === 'f') { e.preventDefault(); this.acc = 0; requestRedraw(); }
        else if (low === 'm') { e.preventDefault(); this.acc = 1; requestRedraw(); }
        else if (low === 'e') { e.preventDefault(); this.acc = 2; requestRedraw(); }
        else if (low === 'w') { e.preventDefault(); this.wind = !this.wind; requestRedraw(); }
        else if (low === 'd') { e.preventDefault(); this.divots = !this.divots; requestRedraw(); }
        else if (low === 'p') {
          e.preventDefault();
          this.onePlayer = !this.onePlayer;
          if (this.onePlayer) this.vsComputer = false;
          requestRedraw();
        }
        else if (low === 'v') {
          e.preventDefault();
          this.vsComputer = !this.vsComputer;
          if (this.vsComputer) this.onePlayer = false;
          requestRedraw();
        }
        else if (low === 'n' && this.vsComputer) { e.preventDefault(); this.cpuLevel = 0; requestRedraw(); }
        else if (low === 's' && this.vsComputer) { e.preventDefault(); this.cpuLevel = 1; requestRedraw(); }
        else if (low === 'a' && this.vsComputer) { e.preventDefault(); this.cpuLevel = 2; requestRedraw(); }
        else if (low === 'o') { e.preventDefault(); this.commit(); }
        else if (low === 'c') { e.preventDefault(); U.closeModal(); }
      }
    });
  }

  function openEndOfGameModal(winnerIdx) {
    var G = window.GDI;
    var U = window.USER;
    var teamName = winnerIdx === 0 ? 'GREEN' : 'RED';
    U.openModal({
      kind: 'bangbang_end',
      ownerId: 'bangbang',
      noCaption: true,
      borderColor: G.COLORS.teal,
      innerBorder: true,
      w: 256,
      h: 126,
      pressedBtn: null,
      draw: function (c, cl) {
        var l1 = '...And thus the battle ends!!';
        var l2 = 'The ' + teamName + ' team is victorious!';
        var l3 = 'To the victor goes the spoils.';
        G.drawTextOn(c, l1, cl.cx + ((cl.cw - G.measureText(l1, false)) >> 1), cl.cy + 10, G.COLORS.black, false);
        G.drawTextOn(c, l2, cl.cx + ((cl.cw - G.measureText(l2, false)) >> 1), cl.cy + 30, G.COLORS.black, false);
        G.drawTextOn(c, l3, cl.cx + ((cl.cw - G.measureText(l3, false)) >> 1), cl.cy + 50, G.COLORS.black, false);

        var okRect = { x: cl.cx + ((cl.cw - 88) >> 1), y: cl.cy + cl.ch - 34, w: 88, h: 24 };
        this._okRect = okRect;
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, '&OK', true, this.pressedBtn === 'ok', true, false);
      },
      onDown: function (px, py) {
        if (this._okRect && U.ptInRect(px, py, this._okRect)) {
          this.pressedBtn = 'ok';
          requestRedraw();
        }
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb === 'ok' && this._okRect && U.ptInRect(px, py, this._okRect)) {
          U.closeModal();
          return;
        }
        requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 13 || code === 32 || (key && key.toLowerCase() === 'o')) {
          e.preventDefault();
          U.closeModal();
        }
      }
    });
  }

  function openSharewareModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'bangbang_shareware',
      ownerId: 'bangbang',
      noCaption: true,
      borderColor: G.COLORS.teal,
      innerBorder: true,
      w: 348,
      h: 222,
      pressedBtn: null,
      draw: function (c, cl) {
        var tx = cl.cx + 16;
        var linesTop = [
          'This program is distributed as shareware.  It',
          'may be copied and distributed freely, providing',
          'no changes are made to the program.',
          '',
          'If you like this program, and intend to keep a',
          'copy of it, please be supportive of the author\'s',
          'efforts by sending a donation of $10 to:'
        ];
        for (var i = 0; i < linesTop.length; i++) {
          if (linesTop[i]) {
            G.drawTextOn(c, linesTop[i], tx, cl.cy + 10 + i * 15, G.COLORS.black, false);
          }
        }

        var addrBox = { x: tx, y: cl.cy + 122, w: 196, h: 54 };
        G.drawBox(c, addrBox.x, addrBox.y, addrBox.w, addrBox.h, G.COLORS.black);
        G.drawTextOn(c, 'David B. Lutton II', addrBox.x + 14, addrBox.y + 4, G.COLORS.black, false);
        G.drawTextOn(c, 'R.D. Box 1195', addrBox.x + 14, addrBox.y + 20, G.COLORS.black, false);
        G.drawTextOn(c, 'Cambridge,  VT   05444', addrBox.x + 14, addrBox.y + 36, G.COLORS.black, false);

        var okRect = { x: cl.cx + cl.cw - 88, y: cl.cy + 128, w: 66, h: 42 };
        this._okRect = okRect;
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);

        G.drawTextOn(c, 'Thank you for your support.', tx, cl.cy + 186, G.COLORS.black, false);
      },
      onDown: function (px, py) {
        if (this._okRect && U.ptInRect(px, py, this._okRect)) {
          this.pressedBtn = 'ok';
          requestRedraw();
        }
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb === 'ok' && this._okRect && U.ptInRect(px, py, this._okRect)) {
          U.closeModal();
          return;
        }
        requestRedraw();
      },
      onKey: function (e, code) {
        if (code === 13 || code === 32) {
          e.preventDefault();
          U.closeModal();
        }
      }
    });
  }

  function openAboutBangBangModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'bangbang_about',
      ownerId: 'bangbang',
      noCaption: true,
      borderColor: G.COLORS.teal,
      innerBorder: true,
      w: 298,
      h: 194,
      pressedBtn: null,
      draw: function (c, cl) {
        if (G.icons.bangbang) {
          c.drawImage(G.icons.bangbang, cl.cx + 16, cl.cy + 18);
        }
        var lines = [
          { t: 'Bang! Bang!', y: 12 },
          { t: 'The Cannon-fire Game for', y: 34 },
          { t: 'Microsoft Windows 3.0', y: 50 },
          { t: 'Version 1.00', y: 72 },
          { t: '(07-October-90)', y: 88 }
        ];
        for (var i = 0; i < lines.length; i++) {
          var wTxt = G.measureText(lines[i].t, false);
          G.drawTextOn(c, lines[i].t, cl.cx + ((cl.cw - wTxt) >> 1), cl.cy + lines[i].y, G.COLORS.black, false);
        }

        var okRect = { x: cl.cx + ((cl.cw - 124) >> 1), y: cl.cy + 116, w: 124, h: 25 };
        this._okRect = okRect;
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);

        var copyTxt = 'Copyright \u00a9 1990, David B. Lutton II';
        G.drawTextOn(c, copyTxt, cl.cx + ((cl.cw - G.measureText(copyTxt, false)) >> 1), cl.cy + 156, G.COLORS.black, false);
      },
      proceed: function () {
        U.closeModal();
        openSharewareModal();
      },
      onDown: function (px, py) {
        if (this._okRect && U.ptInRect(px, py, this._okRect)) {
          this.pressedBtn = 'ok';
          requestRedraw();
        }
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb === 'ok' && this._okRect && U.ptInRect(px, py, this._okRect)) {
          this.proceed();
          return;
        }
        requestRedraw();
      },
      onKey: function (e, code) {
        if (code === 13 || code === 32) {
          e.preventDefault();
          this.proceed();
        }
      }
    });
  }

  function openSavFileDialog(isSave) {
    var G = window.GDI;
    var U = window.USER;
    var files = Object.keys(virtualSaves).sort();
    var initialName = isSave ? (game.lastSaveName || 'BATTLE1.SAV') : '*.SAV';
    var selIdx = files.indexOf(game.lastSaveName);
    if (selIdx < 0) selIdx = files.length > 0 ? 0 : -1;

    U.openModal({
      kind: isSave ? 'bangbang_save' : 'bangbang_open',
      ownerId: 'bangbang',
      caption: isSave ? 'Save a Game' : 'Recall a Saved Game',
      w: 312,
      h: 214,
      fileName: initialName,
      files: files,
      selectedIdx: selIdx,
      scrollIdx: 0,
      selectAll: true,
      lastClickTime: 0,
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        G.drawTextOn(c, isSave ? 'Save File &Name:' : 'Open File &Name:', cl.cx + 12, cl.cy + 10, G.COLORS.black, true);
        var eRect = { x: cl.cx + 12, y: cl.cy + 28, w: 278, h: 22 };
        G.drawEditBox(c, eRect.x, eRect.y, eRect.w, eRect.h, this.fileName, true, caretOn, this.selectAll);

        G.drawTextOn(c, 'Path:   c:\\windows', cl.cx + 12, cl.cy + 56, G.COLORS.black, false);

        var lRect = { x: cl.cx + 12, y: cl.cy + 76, w: 172, h: 94 };
        G.drawBox(c, lRect.x, lRect.y, lRect.w, lRect.h, G.COLORS.black);
        this._rows = [];
        var maxVis = 5;
        for (var i = 0; i < maxVis; i++) {
          var fi = this.scrollIdx + i;
          if (fi >= this.files.length) break;
          var rr = { x: lRect.x + 1, y: lRect.y + 1 + i * 18, w: lRect.w - 2, h: 18, idx: fi };
          this._rows.push(rr);
          var sel = fi === this.selectedIdx;
          if (sel) {
            c.fillStyle = G.COLORS.activeCaption;
            c.fillRect(rr.x, rr.y, rr.w, rr.h);
          }
          G.drawTextOn(c, this.files[fi], rr.x + 6, rr.y + 1, sel ? G.COLORS.white : G.COLORS.black, false);
        }

        var okRect = { x: cl.cx + cl.cw - 96, y: cl.cy + 96, w: 82, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 96, y: cl.cy + 130, w: 82, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, isSave ? '&Save' : '&Open', true, this.pressedBtn === 'ok', false, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, '&Cancel', false, this.pressedBtn === 'cancel', false, false);

        this._L = { eRect: eRect, lRect: lRect, okRect: okRect, canRect: canRect };
      },
      getEditField: function () {
        return U.editField(this, 'fileName', 20, this._L && this._L.eRect, false);
      },
      commit: function () {
        var chosen = String(this.fileName || '').replace(/^\s+|\s+$/g, '');
        if ((!chosen || chosen.indexOf('*') !== -1 || chosen.indexOf('?') !== -1) && this.selectedIdx >= 0 && this.files[this.selectedIdx]) {
          chosen = this.files[this.selectedIdx];
        }
        chosen = chosen.replace(/^[a-z]:\\([^\\]+\\)*/i, '').toUpperCase();
        if (!chosen || chosen.indexOf('*') !== -1 || chosen.indexOf('?') !== -1 || /[\\/:<>|"]/.test(chosen)) {
          U.closeModal();
          showBangErrorBox('Invalid or missing file name!');
          return;
        }
        if (chosen.indexOf('.') === -1) chosen += '.SAV';

        U.closeModal();

        if (isSave) {
          var performWrite = function () {
            virtualSaves[chosen] = serializeGameSnapshot();
            game.lastSaveName = chosen;
            persistSaves();
            saveState();
            requestRedraw();
          };
          if (virtualSaves.hasOwnProperty(chosen)) {
            U.openMessageBox({
              ownerId: 'bangbang',
              caption: 'Bang! Bang!',
              icon: G.icons.question,
              lines: ['Overwrite existing save file?'],
              buttons: [
                { id: 'ok', label: 'OK' },
                { id: 'cancel', label: 'Cancel' }
              ],
              onResult: function (res) {
                if (res === 'ok') performWrite();
              }
            });
          } else {
            performWrite();
          }
        } else {
          if (!virtualSaves.hasOwnProperty(chosen)) {
            showBangErrorBox('Unable to open file!');
            return;
          }
          if (!applyGameSnapshot(virtualSaves[chosen], true)) {
            showBangErrorBox('Not a valid game file!');
            return;
          }
          game.lastSaveName = chosen;
          saveState();
          requestRedraw();
        }
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.eRect)) {
          this.selectAll = false;
          requestRedraw();
          return;
        }
        for (var i = 0; i < this._rows.length; i++) {
          if (U.ptInRect(px, py, this._rows[i])) {
            var idx = this._rows[i].idx;
            var now = Date.now();
            this.selectedIdx = idx;
            this.fileName = this.files[idx];
            this.selectAll = true;
            if (now - this.lastClickTime < 360) {
              this.lastClickTime = 0;
              this.commit();
              return;
            }
            this.lastClickTime = now;
            requestRedraw();
            return;
          }
        }
        if (U.ptInRect(px, py, L.okRect)) { this.pressedBtn = 'ok'; requestRedraw(); return; }
        if (U.ptInRect(px, py, L.canRect)) { this.pressedBtn = 'cancel'; requestRedraw(); return; }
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
        if ((code === 38 || code === 40) && this.files.length > 0) {
          e.preventDefault();
          var next = this.selectedIdx < 0 ? 0 : Math.max(0, Math.min(this.files.length - 1, this.selectedIdx + (code === 40 ? 1 : -1)));
          this.selectedIdx = next;
          this.fileName = this.files[next];
          this.selectAll = true;
          if (next < this.scrollIdx) this.scrollIdx = next;
          if (next >= this.scrollIdx + 5) this.scrollIdx = next - 4;
          requestRedraw();
          return;
        }
        if (code === 8) {
          e.preventDefault();
          if (this.selectAll) { this.fileName = ''; this.selectAll = false; }
          else this.fileName = this.fileName.slice(0, -1);
          requestRedraw();
          return;
        }
        if (key && key.length === 1 && !e.ctrlKey && !e.altKey && this.fileName.length < 20) {
          e.preventDefault();
          if (this.selectAll) { this.fileName = key; this.selectAll = false; }
          else this.fileName += key;
          requestRedraw();
        }
      }
    });
  }

  function requestOpenSavedGame() {
    if (anim.phase !== 'idle' && anim.phase !== 'cpu_aim') return;
    anim.phase = 'idle';
    if (game.inProgress) {
      window.USER.openMessageBox({
        ownerId: 'bangbang',
        caption: 'Bang! Bang!',
        icon: window.GDI.icons.question,
        lines: ['Abandon game in progress?'],
        buttons: [
          { id: 'ok', label: 'OK' },
          { id: 'cancel', label: 'Cancel' }
        ],
        onResult: function (res) {
          if (res === 'ok') {
            openSavFileDialog(false);
          }
        }
      });
    } else {
      openSavFileDialog(false);
    }
  }

  function openBangHelp(topicId) {
    window.USER.openWinHelpModal({
      ownerId: 'bangbang',
      title: 'Bang! Bang! Help - BANGBANG.HLP',
      initialTopic: topicId || 'contents',
      topics: HELP_TOPICS
    });
  }

  // =========================================================================
  // 5. MENUS, RENDERING & WINDOW CALLBACKS
  // =========================================================================

  function getMenus() {
    var canAim = game.inProgress && anim.phase === 'idle' && !isCpuTurn();
    return [
      { id: 'file', label: '&File' },
      { id: 'game', label: '&Game' },
      { id: 'aim', label: '&Aim!', isCommand: true, enabled: canAim },
      { id: 'help', label: '&Help', rightAlign: true }
    ];
  }

  function getMenuItems(win, menuId) {
    var busy = anim.phase !== 'idle' && anim.phase !== 'cpu_aim';
    if (menuId === 'file') {
      return [
        { id: 'open', label: '&Open...', accel: '', enabled: !busy },
        { id: 'save', label: '&Save...', accel: '', enabled: game.inProgress && !busy },
        { sep: true },
        { id: 'exit', label: 'E&xit', accel: '', enabled: true }
      ];
    }
    if (menuId === 'game') {
      return [
        { id: 'new', label: '&New', accel: 'F2', enabled: !busy },
        { id: 'stop', label: '&Stop', accel: '', enabled: game.inProgress && !busy },
        { id: 'configure', label: '&Configure...', accel: '', enabled: !busy },
        { sep: true },
        { id: 'vs_cpu', label: 'vs. &Computer', accel: '', enabled: !busy, checked: settings.vsComputer && !settings.onePlayer },
        { id: 'sound', label: '&Sound', accel: '', enabled: true, checked: settings.sound }
      ];
    }
    if (menuId === 'help') {
      return [
        { id: 'help_index', label: '&Index...', accel: 'F1', enabled: true },
        { id: 'help_using', label: '&Using Help...', accel: '', enabled: true },
        { sep: true },
        { id: 'about', label: '&About...', accel: '', enabled: true }
      ];
    }
    return [];
  }

  function onMenuCommand(win, id) {
    var canInterrupt = anim.phase === 'idle' || anim.phase === 'cpu_aim';
    switch (id) {
      case 'open':
        requestOpenSavedGame();
        break;
      case 'save':
        if (game.inProgress && canInterrupt) {
          anim.phase = 'idle';
          openSavFileDialog(true);
        }
        break;
      case 'exit':
        anim.phase = 'idle';
        window.USER.closeWindow('bangbang', false);
        break;
      case 'new':
        if (canInterrupt) {
          generateNewBattle();
        }
        break;
      case 'stop':
        stopBattle();
        break;
      case 'configure':
        if (canInterrupt) {
          anim.phase = 'idle';
          openConfigureModal();
        }
        break;
      case 'vs_cpu':
        if (canInterrupt) {
          settings.vsComputer = !(settings.vsComputer && !settings.onePlayer);
          if (settings.vsComputer) {
            settings.onePlayer = false;
            resetCpuMemory();
          } else if (anim.phase === 'cpu_aim') {
            anim.phase = 'idle';
          }
          saveState();
          requestRedraw();
        }
        break;
      case 'sound':
        settings.sound = !settings.sound;
        if (settings.sound) playSound('tick');
        saveState();
        break;
      case 'aim':
        openFireControlModal(null);
        break;
      case 'help_index':
        openBangHelp('contents');
        break;
      case 'help_using':
        openBangHelp('howto');
        break;
      case 'about':
        openAboutBangBangModal();
        break;
    }
  }

  function paintPlayfield1x(c) {
    var G = window.GDI;
    var spr = ensureSprites();

    // 1. Cyan sky (0..389)
    c.fillStyle = '#00ffff';
    c.fillRect(0, 0, LOGICAL_W, PLAY_H);

    if (game.hasBattle && game.terrainY.length === LOGICAL_W) {
      // 2. Sky scenery (Sun, Clouds, Birds) centered at (obj.x, obj.y)
      for (var s = 0; s < game.skyObjects.length; s++) {
        var obj = game.skyObjects[s];
        var sImg = spr[obj.kind];
        if (sImg) {
          c.drawImage(sImg, (obj.x - (sImg.width >> 1)) | 0, (obj.y - (sImg.height >> 1)) | 0);
        }
      }

      // 3. Green terrain fill + continuous 1px black GDI MoveTo/LineTo contour
      c.fillStyle = '#008000';
      var x;
      for (x = 0; x < LOGICAL_W; x++) {
        var ty = game.terrainY[x];
        if (ty < PLAY_H) {
          c.fillRect(x, ty, 1, PLAY_H - ty);
        }
      }

      c.fillStyle = '#000000';
      var prevY = game.terrainY[0];
      c.fillRect(0, prevY, 1, 1);
      for (x = 1; x < LOGICAL_W; x++) {
        var curY = game.terrainY[x];
        var topY = curY < prevY ? curY : prevY;
        var spanH = Math.abs(curY - prevY) + 1;
        c.fillRect(x, topY, 1, spanH);
        prevY = curY;
      }

      // 4. Flags & Cannons (or Rubble when destroyed)
      var windBlowsRight = game.wind >= 0;
      for (var p = 0; p < 2; p++) {
        var can = game.cannons[p];
        if (can.destroyed) {
          c.drawImage(spr.Rubble, (can.x - 32) | 0, (can.y - 64) | 0);
        } else {
          var flagSpr = p === 0
            ? (windBlowsRight ? spr.GreenFlagR : spr.GreenFlagL)
            : (windBlowsRight ? spr.RedFlagR : spr.RedFlagL);
          var canSpr = p === 0 ? spr.CannonR : spr.CannonL;
          c.drawImage(flagSpr, (can.x - 16) | 0, (can.y - 64) | 0);
          c.drawImage(canSpr, (can.x - 16) | 0, (can.y - 32) | 0);
        }
      }

      // 5. Active shot overlays (Muzzle Bang, Flying CannonBall, Impact Bang, Victory Kaboom)
      if (anim.phase === 'muzzle') {
        var sc = game.cannons[anim.shooter];
        c.drawImage(spr.Bang, (sc.muzzleX - 8) | 0, (sc.y - 32 - 8) | 0);
      } else if (anim.phase === 'flight') {
        var bxScreen = Math.round(anim.bx) - 8;
        var byScreen = PLAY_H - Math.round(anim.by) - 8;
        if (byScreen + 16 > 0 && byScreen < PLAY_H) {
          c.save();
          c.beginPath();
          c.rect(0, 0, LOGICAL_W, PLAY_H);
          c.clip();
          c.drawImage(spr.CannonBall, bxScreen | 0, byScreen | 0);
          c.restore();
        }
      } else if (anim.phase === 'impact') {
        c.save();
        c.beginPath();
        c.rect(0, 0, LOGICAL_W, PLAY_H);
        c.clip();
        c.drawImage(spr.Bang, (anim.impactX - 8) | 0, (anim.impactY - 8) | 0);
        c.restore();
      } else if (anim.phase === 'kaboom') {
        var victim = game.cannons[anim.shooter === 0 ? 1 : 0];
        c.save();
        c.beginPath();
        c.rect(0, 0, LOGICAL_W, PLAY_H);
        c.clip();
        c.drawImage(spr.Kaboom, (victim.x - 32) | 0, (victim.y - 64) | 0);
        c.restore();
      }
    }

    // 6. 1px black divider at y = 390 + White status bar (y = 391..409)
    c.fillStyle = '#000000';
    c.fillRect(0, PLAY_H, LOGICAL_W, 1);

    c.fillStyle = '#ffffff';
    c.fillRect(0, PLAY_H + 1, LOGICAL_W, LOGICAL_H - PLAY_H - 1);

    var windText = game.wind !== 0
      ? ('Wind speed is ' + Math.abs(game.wind) + ' km/h')
      : 'No wind';
    if (anim.phase === 'cpu_aim') {
      windText += '   (Computer aiming...)';
    }
    G.drawTextOn(c, windText, 4, PLAY_H + 3, G.COLORS.black, false);

    var nextLabel = (settings.vsComputer && !settings.onePlayer && game.curPlayer === 1)
      ? 'Next shot (CPU):'
      : 'Next shot:';
    var nextW = G.measureText(nextLabel, false);
    G.drawTextOn(c, nextLabel, 476 - nextW, PLAY_H + 3, G.COLORS.black, false);

    var boxCol = game.curPlayer === 0 ? '#00ff00' : '#ff0000';
    c.fillStyle = boxCol;
    c.fillRect(482, PLAY_H + 6, 27, 9);
    G.drawBox(c, 481, PLAY_H + 5, 29, 11, G.COLORS.black);
  }

  function drawClient(ctx, win, clientRect) {
    lastClientRect = { x: clientRect.x, y: clientRect.y, w: clientRect.w, h: clientRect.h };
    ensureSprites();
    paintPlayfield1x(playCtx);
    ctx.drawImage(playBuf, clientRect.x, clientRect.y);
  }

  function getCursor() {
    if (anim.phase !== 'idle') {
      return window.GDI.cursors.wait || window.GDI.cursors.arrow;
    }
    return window.GDI.cursors.arrow;
  }

  function onPointerDown(win, localPt, screenPt, button) {
    if (button !== 0 || !game.inProgress || anim.phase !== 'idle' || isCpuTurn()) return;
    var lx = localPt.x;
    var ly = localPt.y;
    var activeCan = game.cannons[game.curPlayer];
    // Clicking/tapping the active cannon or the bottom-right "Next shot:" indicator opens Aim!
    if (
      (Math.abs(lx - activeCan.x) <= 24 && ly >= activeCan.y - 66 && ly <= activeCan.y + 6) ||
      (lx >= 400 && ly >= PLAY_H)
    ) {
      openFireControlModal(null);
    }
  }

  function onKeyDown(win, e, code, key) {
    if (code === 112 || key === 'F1') {
      e.preventDefault();
      openBangHelp('contents');
      return;
    }
    if (code === 113 || key === 'F2') {
      if (anim.phase === 'idle' || anim.phase === 'cpu_aim') {
        e.preventDefault();
        generateNewBattle();
      }
      return;
    }
    if (anim.phase !== 'idle' || isCpuTurn()) return;

    if ((code === 13 || code === 32) && game.inProgress && !e.altKey && !e.ctrlKey) {
      e.preventDefault();
      openFireControlModal(null);
    }
  }

  function onTick(win, dtMs) {
    if (win.closed) return;
    if (anim.phase !== 'idle') {
      advanceShotAnimation(dtMs);
      return;
    }
    if (
      !win.minimized &&
      isCpuTurn() &&
      !(window.USER && (window.USER.hasModal() || window.USER.hasOpenMenu()))
    ) {
      anim.phase = 'cpu_aim';
      anim.timerMs = 680;
      requestRedraw();
    }
  }

  function onLaunch() {
    if (!game.hasBattle) {
      generateNewBattle();
    }
  }

  function init() {
    loadSaves();
    var restored = loadState();
    if (!restored) {
      generateNewBattle();
    }
    var dims = computeWindowDimensions();

    window.USER.registerWindow({
      id: 'bangbang',
      title: 'Bang! Bang!',
      iconKey: 'bangbang',
      x: 54,
      y: 16,
      w: dims.w,
      h: dims.h,
      minW: dims.w,
      minH: dims.h,
      closed: true,
      resizable: false,
      maximizable: false,
      minimizable: true,
      getMenus: getMenus,
      getMenuItems: getMenuItems,
      onMenuCommand: onMenuCommand,
      onLaunch: onLaunch,
      drawClient: drawClient,
      getCursor: getCursor,
      onPointerDown: onPointerDown,
      onKeyDown: onKeyDown,
      onTick: onTick,
      saveAppState: saveState
    });
  }

  window.BANGBANG = {
    init: init,
    openHelp: openBangHelp,
    getActiveFireDialog: function () { return activeFireDialog; }
  };
})();
