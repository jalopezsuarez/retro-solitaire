/*
 * Windows 3.11 Calculator (CALC.EXE / SCICALC v3.11)
 * Pixel-perfect clone of Kraig Brockschmidt's Windows 3.11 Standard & Scientific Calculator:
 * Exact VGASYS.FON dialog coordinates, white RoundRect keys with colored borders & captions,
 * Standard (immediate execution) & Scientific (operator precedence + parentheses) modes,
 * Hex/Dec/Oct/Bin, Deg/Rad/Grad, Dword/Word/Byte, Inv/Hyp, Memory, Statistics Box, and Copy/Paste.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'win311_calc_state_v1';

  // Exact Windows 3.11 SCICALC color[8] table
  var CALC_COLORS = [
    '#ff0000', // 0: Red
    '#008080', // 1: Teal (Dark Cyan)
    '#0000ff', // 2: Blue
    '#0000ff', // 3: Blue
    '#ff00ff', // 4: Magenta
    '#ff0000', // 5: Red
    '#ffffff', // 6: White
    '#000000'  // 7: Black
  ];

  // Window outer sizes (including 4px WS_DLGFRAME on each side + 18px title + 1px line + 18px menu + 1px line = +8W, +46H)
  var STD_CLIENT_W = 256;
  var STD_CLIENT_H = 214;
  var SCI_CLIENT_W = 480;
  var SCI_CLIENT_H = 290;
  var CHROME_W = 8;
  var CHROME_H = 46;

  // type: 0 = Standard only, 1 = Scientific only, 2 = Both
  // Ordered column-by-column top-to-bottom, matching original CALC.C keys[]!
  var KEY_DEFS = [
    // Scientific Col 0: Stat keys
    { type: 1, tc: 7, kc: 2, id: 'sta', label: 'Sta' },
    { type: 1, tc: 7, kc: 2, id: 'ave', label: 'Ave' },
    { type: 1, tc: 7, kc: 2, id: 'sum', label: 'Sum' },
    { type: 1, tc: 7, kc: 2, id: 'dev', label: 's' },
    { type: 1, tc: 7, kc: 2, id: 'dat', label: 'Dat' },

    // Scientific Col 1
    { type: 1, tc: 7, kc: 1, id: 'fe',  label: 'F-E' },
    { type: 1, tc: 7, kc: 1, id: 'dms', label: 'dms' },
    { type: 1, tc: 7, kc: 1, id: 'sin', label: 'sin' },
    { type: 1, tc: 7, kc: 1, id: 'cos', label: 'cos' },
    { type: 1, tc: 7, kc: 1, id: 'tan', label: 'tan' },

    // Scientific Col 2
    { type: 1, tc: 7, kc: 7, id: 'lparen', label: '(' },
    { type: 1, tc: 7, kc: 1, id: 'exp', label: 'Exp' },
    { type: 1, tc: 7, kc: 1, id: 'pwr', label: 'x^y' },
    { type: 1, tc: 7, kc: 1, id: 'cub', label: 'x^3' },
    { type: 1, tc: 7, kc: 1, id: 'sqr_sci', label: 'x^2' },

    // Scientific Col 3
    { type: 1, tc: 7, kc: 7, id: 'rparen', label: ')' },
    { type: 1, tc: 7, kc: 1, id: 'ln',  label: 'ln' },
    { type: 1, tc: 7, kc: 1, id: 'log', label: 'log' },
    { type: 1, tc: 7, kc: 1, id: 'fac', label: 'n!' },
    { type: 1, tc: 7, kc: 1, id: 'rec_sci', label: '1/x' },

    // Memory Col (Std Col 0 / Sci Col 4)
    { type: 2, tc: 4, kc: 4, id: 'mc',  label: 'MC' },
    { type: 2, tc: 4, kc: 4, id: 'mr',  label: 'MR' },
    { type: 2, tc: 4, kc: 4, id: 'ms',  label: 'MS' },
    { type: 2, tc: 4, kc: 4, id: 'mplus', label: 'M+' },
    { type: 1, tc: 2, kc: 2, id: 'pi',  label: 'PI' },

    // Digits Col 1 (7, 4, 1, 0, A)
    { type: 2, tc: 2, kc: 2, id: 'd7',  label: '7' },
    { type: 2, tc: 2, kc: 2, id: 'd4',  label: '4' },
    { type: 2, tc: 2, kc: 2, id: 'd1',  label: '1' },
    { type: 2, tc: 2, kc: 2, id: 'd0',  label: '0' },
    { type: 1, tc: 2, kc: 2, id: 'da',  label: 'A' },

    // Digits Col 2 (8, 5, 2, +/-, B)
    { type: 2, tc: 2, kc: 2, id: 'd8',  label: '8' },
    { type: 2, tc: 2, kc: 2, id: 'd5',  label: '5' },
    { type: 2, tc: 2, kc: 2, id: 'd2',  label: '2' },
    { type: 2, tc: 2, kc: 2, id: 'sign', label: '+/-' },
    { type: 1, tc: 2, kc: 2, id: 'db',  label: 'B' },

    // Digits Col 3 (9, 6, 3, ., C)
    { type: 2, tc: 2, kc: 2, id: 'd9',  label: '9' },
    { type: 2, tc: 2, kc: 2, id: 'd6',  label: '6' },
    { type: 2, tc: 2, kc: 2, id: 'd3',  label: '3' },
    { type: 2, tc: 2, kc: 2, id: 'pnt', label: '.' },
    { type: 1, tc: 2, kc: 2, id: 'dc',  label: 'C' },

    // Operators Col (/, *, -, +, D)
    { type: 2, tc: 7, kc: 0, id: 'div', label: '/' },
    { type: 2, tc: 7, kc: 0, id: 'mul', label: '*' },
    { type: 2, tc: 7, kc: 0, id: 'sub', label: '-' },
    { type: 2, tc: 7, kc: 0, id: 'add', label: '+' },
    { type: 1, tc: 2, kc: 2, id: 'dd',  label: 'D' },

    // Std Col 5 / Sci Col 9
    { type: 1, tc: 7, kc: 0, id: 'mod', label: 'Mod' },
    { type: 1, tc: 7, kc: 0, id: 'or',  label: 'Or' },
    { type: 1, tc: 7, kc: 0, id: 'lsh', label: 'Lsh' },
    { type: 0, tc: 7, kc: 1, id: 'sqrt', label: 'sqrt' },
    { type: 0, tc: 7, kc: 1, id: 'pct', label: '%' },
    { type: 0, tc: 7, kc: 1, id: 'rec_std', label: '1/x' },
    { type: 2, tc: 7, kc: 0, id: 'equ', label: '=' },
    { type: 1, tc: 2, kc: 2, id: 'de',  label: 'E' },

    // Sci Col 10
    { type: 1, tc: 7, kc: 0, id: 'and', label: 'And' },
    { type: 1, tc: 7, kc: 0, id: 'xor', label: 'Xor' },
    { type: 1, tc: 7, kc: 0, id: 'not', label: 'Not' },
    { type: 1, tc: 7, kc: 0, id: 'int', label: 'Int' },
    { type: 1, tc: 2, kc: 2, id: 'df',  label: 'F' },

    // Top row: C, CE, Back (in exact Windows 3.11 left-to-right order!)
    { type: 2, tc: 0, kc: 0, id: 'clear', label: 'C', topRow: true },
    { type: 2, tc: 0, kc: 0, id: 'ce',    label: 'CE', topRow: true },
    { type: 2, tc: 0, kc: 0, id: 'back',  label: 'Back', topRow: true }
  ];

  var state = {
    isSci: false,           // false = Standard (layout=1), true = Scientific (layout=0)
    radix: 10,              // 16 | 10 | 8 | 2
    angleMode: 0,           // 0 = Deg, 1 = Rad, 2 = Grad
    wordMode: 0,            // 0 = Dword (32-bit), 1 = Word (16-bit), 2 = Byte (8-bit)
    inv: false,
    hyp: false,
    fe: false,
    mem: 0,

    // Entry & evaluation state
    curVal: 0,
    entryStr: '0',
    entering: false,
    hasDot: false,
    enteringExp: false,
    expSign: 1,
    expDigits: '',
    errorMsg: '',

    // Operator / parenthesis stacks
    opStack: [],            // [{ op: string, val: number }]
    parenStack: [],         // [{ opStack: [...] }]
    lastBinOp: null,
    lastRightVal: 0,

    // Scientific Statistics Box
    statOpen: false,
    statData: [],
    statSelIdx: 0
  };

  var pressedKeyId = null;
  var keyFlashTimer = null;
  var layoutCache = { buttons: [], radios: [], checks: [], statBtns: null };

  var HELP_TOPICS = {
    contents: {
      heading: 'Calculator Help Index',
      rows: [
        'Use Calculator in Standard mode for everyday math,',
        'or switch to Scientific mode for advanced functions.',
        '',
        { label: 'Performing Calculations', link: 'basic' },
        { label: 'Using Memory Keys (MC, MR, MS, M+)', link: 'memory' },
        { label: 'Scientific Mode, Number Bases & Statistics', link: 'sci' },
        { label: 'Keyboard Equivalents', link: 'keys' },
        { label: 'How to Use Help', link: 'howto' }
      ]
    },
    search: {
      heading: 'Search Calculator Help:',
      rows: [
        'Select a topic below to view instructions:',
        '',
        { label: 'Standard vs. Scientific View', link: 'sci' },
        { label: 'Hex, Dec, Oct & Bin Conversions', link: 'sci' },
        { label: 'Memory Functions (M)', link: 'memory' },
        { label: 'Statistics Box (Sta, Ave, Sum, s, Dat)', link: 'sci' },
        { label: 'Keyboard Shortcuts & Clipboard Paste', link: 'keys' }
      ]
    },
    basic: {
      heading: 'Performing Calculations',
      rows: [
        '1. Enter the first number, click an operator',
        '   (+, -, *, /), enter the next number, and',
        '   click = (or press Enter).',
        '2. Standard mode evaluates operations in the',
        '   order entered; Scientific mode observes',
        '   algebraic operator precedence and ( ).',
        '',
        { label: 'Back to Calculator Help Index', link: 'contents' }
      ]
    },
    memory: {
      heading: 'Using Calculator Memory',
      rows: [
        '- MS stores the displayed number in memory.',
        '- M+ adds the displayed number to memory.',
        '- MR recalls the value stored in memory.',
        '- MC clears memory (hides the M indicator).',
        '',
        { label: 'Back to Calculator Help Index', link: 'contents' }
      ]
    },
    sci: {
      heading: 'Scientific Mode & Statistics',
      rows: [
        '- Choose Scientific on the View menu for trig,',
        '  logarithms, powers, bitwise logic, and radix',
        '  conversions (Hex, Dec, Oct, Bin).',
        '- Check Inv for inverse functions (arcsin, 10^x,',
        '  e^x, y-th root, Rsh, Frac).',
        '- Click Sta to open the Statistics Box, then',
        '  click Dat to add numbers for Ave, Sum, and s.',
        '',
        { label: 'Back to Calculator Help Index', link: 'contents' }
      ]
    },
    keys: {
      heading: 'Calculator Keyboard Shortcuts',
      rows: [
        '0-9, A-F, . : Digits     F9: +/- sign',
        '+ - * / = Enter: Math    Esc: C   Del: CE',
        'Backspace: Back          Ctrl+C / Ctrl+V: Copy/Paste',
        '@: sqrt   %: Percent     r: 1/x   p: PI',
        'i: Inv    h: Hyp         s/o/t: sin/cos/tan',
        '',
        { label: 'Back to Calculator Help Index', link: 'contents' }
      ]
    },
    howto: {
      heading: 'How to Use Help',
      rows: [
        'Click any green underlined link to open that',
        'topic. Use Back to return to the previous page,',
        'or Contents for the main Help Index.',
        '',
        { label: 'Return to Calculator Help Index', link: 'contents' }
      ]
    }
  };

  function requestRedraw() {
    if (window.USER) window.USER.requestRedraw();
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        v: 1,
        isSci: state.isSci,
        mem: state.mem
      }));
    } catch (e) {}
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var p = JSON.parse(raw);
      if (p && p.v === 1) {
        state.isSci = !!p.isSci;
        state.mem = typeof p.mem === 'number' && isFinite(p.mem) ? p.mem : 0;
      }
    } catch (e) {}
  }

  // =========================================================================
  // 1. NUMBER FORMATTING, INTEGER WORD MASKS & MATH ENGINE
  // =========================================================================

  function getWordBits() {
    return state.wordMode === 2 ? 8 : (state.wordMode === 1 ? 16 : 32);
  }

  function maskIntUnsigned(n) {
    var bits = getWordBits();
    var v = Math.trunc ? Math.trunc(n) : (n < 0 ? Math.ceil(n) : Math.floor(n));
    var u32 = v >>> 0;
    if (bits === 8) return u32 & 0xff;
    if (bits === 16) return u32 & 0xffff;
    return u32;
  }

  function toSignedWord(u) {
    var bits = getWordBits();
    if (bits === 8) return (u & 0x80) ? (u - 0x100) : u;
    if (bits === 16) return (u & 0x8000) ? (u - 0x10000) : u;
    return (u | 0);
  }

  function parseCurrentEntry() {
    if (state.radix !== 10) {
      var parsedInt = parseInt(state.entryStr || '0', state.radix);
      if (isNaN(parsedInt)) parsedInt = 0;
      return toSignedWord(maskIntUnsigned(parsedInt));
    }
    var s = state.entryStr || '0';
    if (state.enteringExp) {
      var expNum = state.expDigits ? parseInt(state.expDigits, 10) : 0;
      s += 'e' + (state.expSign < 0 ? '-' : '+') + expNum;
    }
    var v = parseFloat(s);
    return isNaN(v) ? 0 : v;
  }

  function formatDisplayText() {
    if (state.errorMsg) return state.errorMsg;

    if (state.entering) {
      if (state.radix !== 10) {
        return (state.entryStr || '0').toUpperCase();
      }
      var disp = state.entryStr;
      if (disp.indexOf('.') === -1) disp += '.';
      if (state.enteringExp) {
        var ed = state.expDigits || '0';
        disp += 'e' + (state.expSign < 0 ? '-' : '+') + ed;
      }
      return disp;
    }

    var val = state.curVal;
    if (!isFinite(val)) {
      return 'Cannot divide by zero.';
    }

    if (state.radix !== 10) {
      var u = maskIntUnsigned(val);
      return u.toString(state.radix).toUpperCase();
    }

    if (Object.is ? Object.is(val, -0) : (val === 0)) val = 0;
    var absV = Math.abs(val);
    if (state.fe || (absV > 0 && (absV >= 1e15 || absV < 1e-12))) {
      var expStr = val.toExponential(10).replace(/(\.\d*?[1-9])0+e/, '$1e').replace(/\.0+e/, '.e');
      return expStr;
    }

    // Round tiny IEEE-754 noise (e.g. 0.1 + 0.2 -> 0.3) to 12 significant digits like SCICALC
    var clean = parseFloat(val.toPrecision(12));
    var out = String(clean);
    if (out.indexOf('e') !== -1) return out;
    if (out.indexOf('.') === -1) out += '.';
    return out;
  }

  function setError(msg) {
    state.errorMsg = msg;
    state.entering = false;
    state.enteringExp = false;
    state.opStack = [];
    state.parenStack = [];
    state.inv = false;
    state.hyp = false;
  }

  function clearAll() {
    state.curVal = 0;
    state.entryStr = '0';
    state.entering = false;
    state.hasDot = false;
    state.enteringExp = false;
    state.expSign = 1;
    state.expDigits = '';
    state.errorMsg = '';
    state.opStack = [];
    state.parenStack = [];
    state.lastBinOp = null;
    state.lastRightVal = 0;
    state.inv = false;
    state.hyp = false;
  }

  function clearEntry() {
    if (state.errorMsg) {
      clearAll();
      return;
    }
    state.curVal = 0;
    state.entryStr = '0';
    state.entering = false;
    state.hasDot = false;
    state.enteringExp = false;
    state.expSign = 1;
    state.expDigits = '';
  }

  function commitEntryIfNeeded() {
    if (state.entering) {
      state.curVal = parseCurrentEntry();
      state.entering = false;
      state.enteringExp = false;
    }
  }

  function opPrecedence(op) {
    if (!state.isSci) return 1; // Standard mode: immediate left-to-right!
    if (op === 'add' || op === 'sub' || op === 'or' || op === 'xor') return 1;
    if (op === 'mul' || op === 'div' || op === 'mod' || op === 'and') return 2;
    if (op === 'pwr' || op === 'root' || op === 'lsh' || op === 'rsh') return 3;
    return 1;
  }

  function evalBinary(op, a, b) {
    if (state.radix !== 10) {
      a = toSignedWord(maskIntUnsigned(a));
      b = toSignedWord(maskIntUnsigned(b));
    }
    var res = 0;
    if (op === 'add') res = a + b;
    else if (op === 'sub') res = a - b;
    else if (op === 'mul') res = a * b;
    else if (op === 'div') {
      if (b === 0) { setError('Cannot divide by zero.'); return 0; }
      res = state.radix !== 10 ? Math.trunc(a / b) : (a / b);
    } else if (op === 'mod') {
      if (b === 0) { setError('Cannot divide by zero.'); return 0; }
      res = a % b;
    } else if (op === 'pwr') {
      res = Math.pow(a, b);
    } else if (op === 'root') {
      if (b === 0) { setError('Invalid input for function.'); return 0; }
      if (a < 0 && Math.abs(b % 2) === 1) {
        res = -Math.pow(-a, 1 / b);
      } else {
        res = Math.pow(a, 1 / b);
      }
    } else if (op === 'and') {
      res = toSignedWord((maskIntUnsigned(a) & maskIntUnsigned(b)) >>> 0);
    } else if (op === 'or') {
      res = toSignedWord((maskIntUnsigned(a) | maskIntUnsigned(b)) >>> 0);
    } else if (op === 'xor') {
      res = toSignedWord((maskIntUnsigned(a) ^ maskIntUnsigned(b)) >>> 0);
    } else if (op === 'lsh') {
      res = toSignedWord(maskIntUnsigned(maskIntUnsigned(a) << (b & 31)));
    } else if (op === 'rsh') {
      res = toSignedWord(maskIntUnsigned(maskIntUnsigned(a) >>> (b & 31)));
    }

    if (!isFinite(res) || isNaN(res)) {
      setError('Invalid input for function.');
      return 0;
    }
    if (state.radix !== 10) {
      res = toSignedWord(maskIntUnsigned(res));
    }
    return res;
  }

  function pushBinaryOp(op) {
    commitEntryIfNeeded();
    var actualOp = op;
    if (op === 'pwr' && state.inv) actualOp = 'root';
    if (op === 'lsh' && state.inv) actualOp = 'rsh';
    state.inv = false;
    state.hyp = false;

    var prec = opPrecedence(actualOp);
    while (state.opStack.length > 0 && opPrecedence(state.opStack[state.opStack.length - 1].op) >= prec) {
      var top = state.opStack.pop();
      state.curVal = evalBinary(top.op, top.val, state.curVal);
      if (state.errorMsg) return;
    }
    state.opStack.push({ op: actualOp, val: state.curVal });
    state.lastBinOp = actualOp;
    state.lastRightVal = state.curVal;
  }

  function evaluateEquals() {
    commitEntryIfNeeded();
    state.inv = false;
    state.hyp = false;

    if (state.opStack.length === 0 && state.parenStack.length === 0) {
      if (state.lastBinOp) {
        state.curVal = evalBinary(state.lastBinOp, state.curVal, state.lastRightVal);
      }
      return;
    }

    state.lastRightVal = state.curVal;
    while (state.parenStack.length > 0 || state.opStack.length > 0) {
      while (state.opStack.length > 0) {
        var top = state.opStack.pop();
        state.lastBinOp = top.op;
        state.curVal = evalBinary(top.op, top.val, state.curVal);
        if (state.errorMsg) return;
      }
      if (state.parenStack.length > 0) {
        state.opStack = state.parenStack.pop().opStack;
      }
    }
  }

  function toRadians(v) {
    if (state.angleMode === 0) return v * Math.PI / 180;
    if (state.angleMode === 2) return v * Math.PI / 200;
    return v;
  }

  function fromRadians(r) {
    if (state.angleMode === 0) return r * 180 / Math.PI;
    if (state.angleMode === 2) return r * 200 / Math.PI;
    return r;
  }

  function applyTrig(kind) {
    commitEntryIfNeeded();
    var x = state.curVal;
    var inv = state.inv;
    var hyp = state.hyp;
    state.inv = false;
    state.hyp = false;

    var res = 0;
    if (!hyp && !inv) {
      var rad = toRadians(x);
      if (kind === 'sin') res = Math.sin(rad);
      else if (kind === 'cos') res = Math.cos(rad);
      else if (kind === 'tan') {
        var c = Math.cos(rad);
        if (Math.abs(c) < 1e-15) { setError('Invalid input for function.'); return; }
        res = Math.tan(rad);
      }
    } else if (!hyp && inv) {
      if ((kind === 'sin' || kind === 'cos') && (x < -1 || x > 1)) {
        setError('Invalid input for function.');
        return;
      }
      var a = kind === 'sin' ? Math.asin(x) : (kind === 'cos' ? Math.acos(x) : Math.atan(x));
      res = fromRadians(a);
    } else if (hyp && !inv) {
      var ex = Math.exp(x);
      var emx = Math.exp(-x);
      if (kind === 'sin') res = (ex - emx) * 0.5;
      else if (kind === 'cos') res = (ex + emx) * 0.5;
      else res = (ex - emx) / (ex + emx);
    } else {
      // Inverse hyperbolic
      if (kind === 'sin') {
        res = Math.log(x + Math.sqrt(x * x + 1));
      } else if (kind === 'cos') {
        if (x < 1) { setError('Invalid input for function.'); return; }
        res = Math.log(x + Math.sqrt(x * x - 1));
      } else {
        if (x <= -1 || x >= 1) { setError('Invalid input for function.'); return; }
        res = 0.5 * Math.log((1 + x) / (1 - x));
      }
    }

    if (!isFinite(res) || isNaN(res)) {
      setError('Result of function is undefined.');
      return;
    }
    state.curVal = res;
  }

  function isKeyDisabled(id) {
    if (id === 'ave' || id === 'sum' || id === 'dev' || id === 'dat') {
      return !state.statOpen;
    }
    if (id === 'da' || id === 'db' || id === 'dc' || id === 'dd' || id === 'de' || id === 'df') {
      return state.radix !== 16;
    }
    if (id === 'd8' || id === 'd9') {
      return state.radix < 10;
    }
    if (id === 'd2' || id === 'd3' || id === 'd4' || id === 'd5' || id === 'd6' || id === 'd7') {
      return state.radix < 8;
    }
    if (id === 'pnt' || id === 'fe' || id === 'exp' || id === 'dms' || id === 'sin' || id === 'cos' || id === 'tan' || id === 'pi') {
      return state.radix !== 10;
    }
    return false;
  }

  function appendDigitChar(ch) {
    if (state.errorMsg) return;
    if (state.enteringExp) {
      if (ch >= '0' && ch <= '9' && state.expDigits.length < 3) {
        state.expDigits += ch;
        state.curVal = parseCurrentEntry();
      }
      return;
    }
    var maxLen = state.radix === 2 ? 32 : (state.radix === 10 ? 16 : 12);
    if (!state.entering) {
      state.entering = true;
      state.entryStr = ch;
      state.hasDot = false;
    } else if (state.entryStr.replace('-', '').replace('.', '').length < maxLen) {
      if (state.entryStr === '0') state.entryStr = ch;
      else if (state.entryStr === '-0') state.entryStr = '-' + ch;
      else state.entryStr += ch;
    }
    state.curVal = parseCurrentEntry();
  }

  function handleKeyAction(id) {
    if (isKeyDisabled(id)) return;
    if (state.errorMsg && id !== 'clear' && id !== 'ce') return;

    // Clear / CE / Back
    if (id === 'clear') { clearAll(); requestRedraw(); return; }
    if (id === 'ce') { clearEntry(); requestRedraw(); return; }
    if (id === 'back') {
      if (state.entering) {
        if (state.enteringExp) {
          if (state.expDigits.length > 0) {
            state.expDigits = state.expDigits.slice(0, -1);
          } else {
            state.enteringExp = false;
          }
        } else if (state.entryStr.length > 1 && state.entryStr !== '-0') {
          var dropped = state.entryStr.charAt(state.entryStr.length - 1);
          if (dropped === '.') state.hasDot = false;
          state.entryStr = state.entryStr.slice(0, -1);
          if (state.entryStr === '-') state.entryStr = '0';
        } else {
          state.entryStr = '0';
          state.entering = false;
          state.hasDot = false;
        }
        state.curVal = parseCurrentEntry();
      }
      requestRedraw();
      return;
    }

    // Digits 0-9 & A-F
    if (id.charAt(0) === 'd' && id.length === 2) {
      var dc = id.charAt(1).toUpperCase();
      if ((dc >= '0' && dc <= '9') || (dc >= 'A' && dc <= 'F')) {
        appendDigitChar(dc);
        requestRedraw();
        return;
      }
    }

    if (id === 'pnt') {
      if (!state.entering) {
        state.entering = true;
        state.entryStr = '0.';
        state.hasDot = true;
      } else if (!state.hasDot && !state.enteringExp) {
        state.entryStr += '.';
        state.hasDot = true;
      }
      state.curVal = parseCurrentEntry();
      requestRedraw();
      return;
    }

    if (id === 'sign') {
      if (state.entering && state.enteringExp) {
        state.expSign = -state.expSign;
        state.curVal = parseCurrentEntry();
      } else if (state.entering && state.radix === 10) {
        if (state.entryStr.charAt(0) === '-') state.entryStr = state.entryStr.slice(1);
        else if (state.entryStr !== '0') state.entryStr = '-' + state.entryStr;
        state.curVal = parseCurrentEntry();
      } else {
        state.curVal = -state.curVal;
        if (state.radix !== 10) state.curVal = toSignedWord(maskIntUnsigned(state.curVal));
      }
      requestRedraw();
      return;
    }

    // Memory keys
    if (id === 'mc') { state.mem = 0; saveState(); requestRedraw(); return; }
    if (id === 'mr') { state.curVal = state.mem; state.entering = false; requestRedraw(); return; }
    if (id === 'ms') { commitEntryIfNeeded(); state.mem = state.curVal; saveState(); requestRedraw(); return; }
    if (id === 'mplus') { commitEntryIfNeeded(); state.mem += state.curVal; saveState(); requestRedraw(); return; }

    // Binary operators
    if (id === 'add' || id === 'sub' || id === 'mul' || id === 'div' || id === 'mod' || id === 'pwr' || id === 'and' || id === 'or' || id === 'xor' || id === 'lsh') {
      pushBinaryOp(id);
      requestRedraw();
      return;
    }
    if (id === 'equ') {
      evaluateEquals();
      requestRedraw();
      return;
    }

    // Parentheses
    if (id === 'lparen') {
      if (state.parenStack.length < 25) {
        state.parenStack.push({ opStack: state.opStack });
        state.opStack = [];
        state.entering = false;
      }
      requestRedraw();
      return;
    }
    if (id === 'rparen') {
      commitEntryIfNeeded();
      while (state.opStack.length > 0) {
        var top = state.opStack.pop();
        state.curVal = evalBinary(top.op, top.val, state.curVal);
        if (state.errorMsg) { requestRedraw(); return; }
      }
      if (state.parenStack.length > 0) {
        state.opStack = state.parenStack.pop().opStack;
      }
      requestRedraw();
      return;
    }

    // Standard & Scientific unary functions
    if (id === 'sqrt') {
      commitEntryIfNeeded();
      if (state.curVal < 0) setError('Invalid input for function.');
      else state.curVal = Math.sqrt(state.curVal);
      requestRedraw();
      return;
    }
    if (id === 'pct') {
      commitEntryIfNeeded();
      var base = state.opStack.length > 0 ? state.opStack[state.opStack.length - 1].val : 0;
      state.curVal = (base * state.curVal) / 100;
      requestRedraw();
      return;
    }
    if (id === 'rec_std' || id === 'rec_sci') {
      commitEntryIfNeeded();
      state.inv = false;
      if (state.curVal === 0) setError('Cannot divide by zero.');
      else state.curVal = 1 / state.curVal;
      requestRedraw();
      return;
    }
    if (id === 'sqr_sci') {
      commitEntryIfNeeded();
      if (state.inv) {
        state.inv = false;
        if (state.curVal < 0) setError('Invalid input for function.');
        else state.curVal = Math.sqrt(state.curVal);
      } else {
        state.curVal = state.curVal * state.curVal;
      }
      requestRedraw();
      return;
    }
    if (id === 'cub') {
      commitEntryIfNeeded();
      if (state.inv) {
        state.inv = false;
        state.curVal = state.curVal < 0 ? -Math.pow(-state.curVal, 1 / 3) : Math.pow(state.curVal, 1 / 3);
      } else {
        state.curVal = state.curVal * state.curVal * state.curVal;
      }
      requestRedraw();
      return;
    }
    if (id === 'ln') {
      commitEntryIfNeeded();
      if (state.inv) {
        state.inv = false;
        state.curVal = Math.exp(state.curVal);
        if (!isFinite(state.curVal)) setError('Result is too large.');
      } else if (state.curVal <= 0) {
        setError('Invalid input for function.');
      } else {
        state.curVal = Math.log(state.curVal);
      }
      requestRedraw();
      return;
    }
    if (id === 'log') {
      commitEntryIfNeeded();
      if (state.inv) {
        state.inv = false;
        state.curVal = Math.pow(10, state.curVal);
        if (!isFinite(state.curVal)) setError('Result is too large.');
      } else if (state.curVal <= 0) {
        setError('Invalid input for function.');
      } else {
        state.curVal = Math.log(state.curVal) / Math.LN10;
      }
      requestRedraw();
      return;
    }
    if (id === 'fac') {
      commitEntryIfNeeded();
      state.inv = false;
      var n = state.curVal;
      if (n < 0 || Math.floor(n) !== n || n > 170) {
        setError(n > 170 ? 'Result is too large.' : 'Invalid input for function.');
      } else {
        var f = 1;
        for (var k = 2; k <= n; k++) f *= k;
        state.curVal = f;
      }
      requestRedraw();
      return;
    }
    if (id === 'pi') {
      state.entering = false;
      state.curVal = state.inv ? (2 * Math.PI) : Math.PI;
      state.inv = false;
      requestRedraw();
      return;
    }
    if (id === 'fe') {
      commitEntryIfNeeded();
      state.fe = !state.fe;
      requestRedraw();
      return;
    }
    if (id === 'exp') {
      if (state.radix === 10) {
        if (!state.entering) {
          state.entering = true;
          state.entryStr = String(state.curVal || 0);
          state.hasDot = state.entryStr.indexOf('.') !== -1;
        }
        state.enteringExp = true;
        state.expSign = 1;
        state.expDigits = '';
      }
      requestRedraw();
      return;
    }
    if (id === 'dms') {
      commitEntryIfNeeded();
      var v = state.curVal;
      var sign = v < 0 ? -1 : 1;
      v = Math.abs(v);
      if (state.inv) {
        state.inv = false;
        var deg = Math.floor(v);
        var minAll = (v - deg) * 100;
        var mins = Math.floor(minAll + 1e-9);
        var secs = (minAll - mins) * 100;
        state.curVal = sign * (deg + mins / 60 + secs / 3600);
      } else {
        var d = Math.floor(v);
        var remM = (v - d) * 60;
        var m = Math.floor(remM + 1e-9);
        var s = (remM - m) * 60;
        state.curVal = sign * (d + m / 100 + s / 10000);
      }
      requestRedraw();
      return;
    }
    if (id === 'sin' || id === 'cos' || id === 'tan') {
      applyTrig(id);
      requestRedraw();
      return;
    }
    if (id === 'not') {
      commitEntryIfNeeded();
      state.inv = false;
      state.curVal = toSignedWord((~maskIntUnsigned(state.curVal)) >>> 0);
      requestRedraw();
      return;
    }
    if (id === 'int') {
      commitEntryIfNeeded();
      var iv = state.curVal < 0 ? Math.ceil(state.curVal) : Math.floor(state.curVal);
      if (state.inv) {
        state.inv = false;
        state.curVal = state.curVal - iv;
      } else {
        state.curVal = iv;
      }
      requestRedraw();
      return;
    }

    // Statistics keys (Sta, Dat, Ave, Sum, s)
    if (id === 'sta') {
      state.statOpen = !state.statOpen;
      resizeCalcWindow();
      requestRedraw();
      return;
    }
    if (id === 'dat' && state.statOpen) {
      commitEntryIfNeeded();
      state.statData.push(state.curVal);
      state.statSelIdx = state.statData.length - 1;
      requestRedraw();
      return;
    }
    if ((id === 'ave' || id === 'sum' || id === 'dev') && state.statOpen) {
      if (state.statData.length === 0) {
        setError('Invalid input for function.');
        requestRedraw();
        return;
      }
      var sum = 0;
      var sumSq = 0;
      var cnt = state.statData.length;
      for (var si = 0; si < cnt; si++) {
        var sv = state.statData[si];
        sum += sv;
        sumSq += sv * sv;
      }
      var mean = sum / cnt;
      if (id === 'ave') {
        state.curVal = state.inv ? (sumSq / cnt) : mean;
      } else if (id === 'sum') {
        state.curVal = state.inv ? sumSq : sum;
      } else if (id === 'dev') {
        var denom = state.inv ? cnt : (cnt - 1);
        if (denom <= 0) {
          setError('Cannot divide by zero.');
          requestRedraw();
          return;
        }
        var variance = 0;
        for (var vi = 0; vi < cnt; vi++) {
          var diff = state.statData[vi] - mean;
          variance += diff * diff;
        }
        state.curVal = Math.sqrt(variance / denom);
      }
      state.inv = false;
      state.entering = false;
      requestRedraw();
    }
  }

  function setRadix(newRadix) {
    commitEntryIfNeeded();
    state.radix = newRadix;
    state.inv = false;
    state.hyp = false;
    if (newRadix !== 10) {
      state.curVal = toSignedWord(maskIntUnsigned(state.curVal));
    }
    requestRedraw();
  }

  function resizeCalcWindow() {
    if (!window.USER) return;
    var cw = state.isSci ? SCI_CLIENT_W : STD_CLIENT_W;
    var ch = state.isSci ? (SCI_CLIENT_H + (state.statOpen ? 104 : 0)) : STD_CLIENT_H;
    window.USER.setWindowSize('calc', cw + CHROME_W, ch + CHROME_H);
  }

  function setViewMode(sci) {
    if (state.isSci === sci) return;
    commitEntryIfNeeded();
    state.isSci = sci;
    if (!sci) {
      state.radix = 10;
      state.inv = false;
      state.hyp = false;
      state.statOpen = false;
      state.parenStack = [];
    }
    saveState();
    resizeCalcWindow();
    requestRedraw();
  }

  function flashKey(id) {
    pressedKeyId = id;
    requestRedraw();
    if (keyFlashTimer) clearTimeout(keyFlashTimer);
    keyFlashTimer = setTimeout(function () {
      pressedKeyId = null;
      requestRedraw();
    }, 90);
  }

  // =========================================================================
  // 2. MENUS, CLIPBOARD PASTE & WINHELP
  // =========================================================================

  function openHelp(topic) {
    window.USER.openWinHelpModal({
      ownerId: 'calc',
      caption: 'Calculator Help',
      initialTopic: topic || 'contents',
      topics: HELP_TOPICS
    });
  }

  function pasteIntoCalc(text) {
    if (!text) return;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch >= '0' && ch <= '9') handleKeyAction('d' + ch);
      else if (ch >= 'a' && ch <= 'f' && state.radix === 16) handleKeyAction('d' + ch);
      else if (ch >= 'A' && ch <= 'F' && state.radix === 16) handleKeyAction('d' + ch.toLowerCase());
      else if (ch === '.') handleKeyAction('pnt');
      else if (ch === '+') handleKeyAction('add');
      else if (ch === '-') {
        if (!state.entering && state.opStack.length === 0 && i === 0) {
          state.entering = true;
          state.entryStr = '-0';
        } else {
          handleKeyAction('sub');
        }
      } else if (ch === '*') handleKeyAction('mul');
      else if (ch === '/') handleKeyAction('div');
      else if (ch === '=' || ch === '\n') handleKeyAction('equ');
      else if (ch === ':') clearAll();
      else if (ch === '\\' && state.statOpen) handleKeyAction('dat');
    }
    requestRedraw();
  }

  function getMenus() {
    return [
      { id: 'edit', label: '&Edit' },
      { id: 'view', label: '&View' },
      { id: 'help', label: '&Help' }
    ];
  }

  function getMenuItems(win, menuId) {
    var clip = (window.USER && window.USER.getClipboardText) ? window.USER.getClipboardText() : '';
    if (menuId === 'edit') {
      return [
        { id: 'copy', label: '&Copy', accel: 'Ctrl+C', enabled: !state.errorMsg },
        { id: 'paste', label: '&Paste', accel: 'Ctrl+V', enabled: clip.length > 0 }
      ];
    }
    if (menuId === 'view') {
      return [
        { id: 'sci', label: '&Scientific', accel: '', enabled: true, checked: state.isSci },
        { id: 'std', label: 'S&tandard', accel: '', enabled: true, checked: !state.isSci }
      ];
    }
    if (menuId === 'help') {
      return [
        { id: 'help_contents', label: '&Contents', accel: 'F1', enabled: true },
        { id: 'help_search', label: '&Search for Help on...', accel: '', enabled: true },
        { id: 'help_howto', label: '&How to Use Help', accel: '', enabled: true },
        { sep: true },
        { id: 'about', label: '&About Calculator...', accel: '', enabled: true }
      ];
    }
    return [];
  }

  function onMenuCommand(win, cmdId) {
    if (cmdId === 'copy') {
      if (!state.errorMsg && window.USER && window.USER.setClipboardText) {
        var str = formatDisplayText();
        if (state.radix === 10 && str.charAt(str.length - 1) === '.') {
          str = str.slice(0, -1);
        }
        window.USER.setClipboardText(str);
      }
    } else if (cmdId === 'paste') {
      var clip = (window.USER && window.USER.getClipboardText) ? window.USER.getClipboardText() : '';
      pasteIntoCalc(clip);
    } else if (cmdId === 'sci') {
      setViewMode(true);
    } else if (cmdId === 'std') {
      setViewMode(false);
    } else if (cmdId === 'help_contents') {
      openHelp('contents');
    } else if (cmdId === 'help_search') {
      openHelp('search');
    } else if (cmdId === 'help_howto') {
      openHelp('howto');
    } else if (cmdId === 'about') {
      window.USER.openAboutModal({
        ownerId: 'calc',
        caption: 'About Calculator',
        icon: window.GDI.icons.calc,
        lines: [
          'Microsoft Windows Calculator',
          'Version 3.11 (SciCalc)',
          'Copyright (c) 1985-1993 Microsoft Corp.',
          'Developed by Kraig Brockschmidt'
        ]
      });
    }
  }

  // =========================================================================
  // 3. PIXEL-PERFECT WINDOWS 3.11 SCICALC RENDERER & HIT TESTING
  // =========================================================================

  function drawWhiteBox(ctx, x, y, w, h) {
    ctx.fillStyle = window.GDI.COLORS.white;
    ctx.fillRect(x, y, w, h);
    window.GDI.drawBox(ctx, x, y, w, h, window.GDI.COLORS.black);
  }

  function drawClient(ctx, win, cr) {
    var G = window.GDI;
    ctx.fillStyle = G.COLORS.btnFace;
    ctx.fillRect(cr.x, cr.y, cr.w, cr.h);

    layoutCache.buttons = [];
    layoutCache.radios = [];
    layoutCache.checks = [];
    layoutCache.statBtns = null;

    var ox = cr.x;
    var oy = cr.y;
    var dispStr = formatDisplayText();

    if (state.isSci) {
      // 1. Display Box: rectx[6] = (188..470, 8..34)
      var dSci = { x: ox + 188, y: oy + 8, w: 282, h: 26 };
      drawWhiteBox(ctx, dSci.x, dSci.y, dSci.w, dSci.h);
      var dw = G.measureText(dispStr, false);
      G.drawTextOn(ctx, dispStr, dSci.x + dSci.w - dw - 6, dSci.y + 5, G.COLORS.black, false);

      // 2. Radix Box: rectx[1] = (8..248, 44..72)
      drawWhiteBox(ctx, ox + 8, oy + 44, 240, 28);
      var radSpecs = [
        { val: 16, label: 'Hex', x: ox + 14, y: oy + 50, w: 54 },
        { val: 10, label: 'Dec', x: ox + 72, y: oy + 50, w: 54 },
        { val: 8,  label: 'Oct', x: ox + 130, y: oy + 50, w: 54 },
        { val: 2,  label: 'Bin', x: ox + 188, y: oy + 50, w: 54 }
      ];
      for (var ri = 0; ri < radSpecs.length; ri++) {
        var rs = radSpecs[ri];
        G.drawRadioButton(ctx, rs.x, rs.y, rs.label, state.radix === rs.val, false, false);
        layoutCache.radios.push({ kind: 'radix', val: rs.val, rect: { x: rs.x, y: rs.y, w: rs.w, h: 16 } });
      }

      // 3. Angle / Word-size Box: rectx[0] = (260..470, 44..72)
      drawWhiteBox(ctx, ox + 260, oy + 44, 210, 28);
      var modeLabels = state.radix === 10 ? ['Deg', 'Rad', 'Grad'] : ['Dword', 'Word', 'Byte'];
      var curModeIdx = state.radix === 10 ? state.angleMode : state.wordMode;
      var mXs = [ox + 266, ox + 338, ox + 404];
      for (var mi = 0; mi < 3; mi++) {
        G.drawRadioButton(ctx, mXs[mi], oy + 50, modeLabels[mi], curModeIdx === mi, false, false);
        layoutCache.radios.push({ kind: 'submode', val: mi, rect: { x: mXs[mi], y: oy + 50, w: 62, h: 16 } });
      }

      // 4. Inv / Hyp Box: rectx[2] = (174..328, 76..104)
      drawWhiteBox(ctx, ox + 174, oy + 76, 154, 28);
      var invRect = { x: ox + 184, y: oy + 82, w: 58, h: 16 };
      var hypRect = { x: ox + 256, y: oy + 82, w: 62, h: 16 };
      G.drawCheckBox(ctx, invRect.x, invRect.y, 'Inv', state.inv, false, false);
      G.drawCheckBox(ctx, hypRect.x, hypRect.y, 'Hyp', state.hyp, false, state.radix !== 10);
      layoutCache.checks.push({ id: 'inv', rect: invRect });
      if (state.radix === 10) layoutCache.checks.push({ id: 'hyp', rect: hypRect });

      // 5. Indicator Boxes: STATTEXT (336..374), MEMTEXT (388..418), PARTEXT (432..470)
      drawWhiteBox(ctx, ox + 336, oy + 76, 38, 28);
      if (state.statOpen) {
        var stw = G.measureText('stat', false);
        G.drawTextOn(ctx, 'stat', ox + 336 + ((38 - stw) >> 1), oy + 82, G.COLORS.black, false);
      }

      drawWhiteBox(ctx, ox + 388, oy + 76, 30, 28);
      if (state.mem !== 0) {
        var mw = G.measureText('M', false);
        G.drawTextOn(ctx, 'M', ox + 388 + ((30 - mw) >> 1), oy + 82, G.COLORS.black, false);
      }

      drawWhiteBox(ctx, ox + 432, oy + 76, 38, 28);
      if (state.parenStack.length > 0) {
        var pStr = '(=' + state.parenStack.length;
        var pw = G.measureText(pStr, false);
        G.drawTextOn(ctx, pStr, ox + 432 + ((38 - pw) >> 1), oy + 82, G.COLORS.black, false);
      }
    } else {
      // Standard Mode:
      // 1. Display Box: (44..249, 8..34)
      var dStd = { x: ox + 44, y: oy + 8, w: 205, h: 26 };
      drawWhiteBox(ctx, dStd.x, dStd.y, dStd.w, dStd.h);
      var dsw = G.measureText(dispStr, false);
      G.drawTextOn(ctx, dispStr, dStd.x + dStd.w - dsw - 6, dStd.y + 5, G.COLORS.black, false);

      // 2. Memory [ M ] Box: (192..232, 40..68)
      drawWhiteBox(ctx, ox + 192, oy + 40, 40, 28);
      if (state.mem !== 0) {
        var smw = G.measureText('M', false);
        G.drawTextOn(ctx, 'M', ox + 192 + ((40 - smw) >> 1), oy + 46, G.COLORS.black, false);
      }
    }

    // 6. Key Matrix (exact Windows 3.11 SCIDRAW.C coordinates)
    var nCalc = state.isSci ? 0 : 1;
    var nRows = state.isSci ? 5 : 4;
    var tmw = state.isSci ? 38 : 37;
    var sep = 4;
    var leftBase = state.isSci ? 11 : 7;
    var row0Y = state.isSci ? 108 : 72;
    var topRowY = state.isSci ? 76 : 40;
    var keyH = 28;

    var col = 0;
    var row = 0;
    var topIdx = 0;

    for (var k = 0; k < KEY_DEFS.length; k++) {
      var kd = KEY_DEFS[k];
      if (kd.type === nCalc) continue; // type===0 is Std only, type===1 is Sci only

      var kx, ky, kw;
      if (kd.topRow) {
        kw = tmw + Math.floor(tmw / 3); // 50 in Sci, 49 in Std
        kx = ox + (state.isSci ? 8 : 7) + topIdx * (kw + sep);
        ky = oy + topRowY;
        topIdx++;
      } else {
        kw = tmw;
        kx = ox + leftBase + col * (tmw + sep);
        ky = oy + row0Y + row * (keyH + sep);
        row++;
        if (row >= nRows) {
          row = 0;
          col++;
        }
      }

      var disabled = isKeyDisabled(kd.id);
      G.drawCalcButton(
        ctx,
        kx,
        ky,
        kw,
        keyH,
        kd.label,
        CALC_COLORS[kd.tc],
        CALC_COLORS[kd.kc],
        pressedKeyId === kd.id,
        disabled
      );
      layoutCache.buttons.push({ id: kd.id, rect: { x: kx, y: ky, w: kw, h: keyH } });
    }

    // 7. Embedded Statistics Box (when Sta is active in Scientific mode)
    if (state.isSci && state.statOpen) {
      var sy = oy + SCI_CLIENT_H;
      ctx.fillStyle = G.COLORS.black;
      ctx.fillRect(ox + 8, sy - 2, SCI_CLIENT_W - 16, 1);

      G.drawTextOn(ctx, 'Statistics Box  (n=' + state.statData.length + ')', ox + 12, sy + 4, G.COLORS.black, false);
      var lRect = { x: ox + 12, y: sy + 22, w: 300, h: 74 };
      drawWhiteBox(ctx, lRect.x, lRect.y, lRect.w, lRect.h);

      var startIdx = Math.max(0, state.statData.length - 4);
      var statRows = [];
      for (var si = startIdx; si < state.statData.length; si++) {
        var rr = { x: lRect.x + 1, y: lRect.y + 1 + (si - startIdx) * 18, w: lRect.w - 2, h: 18, idx: si };
        statRows.push(rr);
        var sel = si === state.statSelIdx;
        if (sel) {
          ctx.fillStyle = G.COLORS.activeCaption;
          ctx.fillRect(rr.x, rr.y, rr.w, rr.h);
        }
        G.drawTextOn(ctx, String(state.statData[si]), rr.x + 6, rr.y + 1, sel ? G.COLORS.white : G.COLORS.black, false);
      }

      var bLoad = { id: 'stat_load', label: '&LOAD', x: ox + 324, y: sy + 22, w: 70, h: 24 };
      var bCd   = { id: 'stat_cd',   label: '&CD',   x: ox + 400, y: sy + 22, w: 70, h: 24 };
      var bCad  = { id: 'stat_cad',  label: 'C&AD',  x: ox + 324, y: sy + 52, w: 70, h: 24 };
      var bRet  = { id: 'stat_ret',  label: '&Close', x: ox + 400, y: sy + 52, w: 70, h: 24 };
      var sBtns = [bLoad, bCd, bCad, bRet];
      for (var bi = 0; bi < sBtns.length; bi++) {
        var sb = sBtns[bi];
        G.drawPushButton(ctx, sb.x, sb.y, sb.w, sb.h, sb.label, sb.id === 'stat_ret', pressedKeyId === sb.id, false, false);
      }
      layoutCache.statBtns = { rows: statRows, btns: sBtns };
    }
  }

  function onPointerDown(win, localPt, screenPt, button) {
    if (button === 2) return;
    var px = screenPt.x;
    var py = screenPt.y;
    var U = window.USER;
    var i;

    for (i = 0; i < layoutCache.radios.length; i++) {
      var r = layoutCache.radios[i];
      if (U.ptInRect(px, py, r.rect)) {
        if (r.kind === 'radix') {
          setRadix(r.val);
        } else if (state.radix === 10) {
          state.angleMode = r.val;
          requestRedraw();
        } else {
          state.wordMode = r.val;
          state.curVal = toSignedWord(maskIntUnsigned(state.curVal));
          requestRedraw();
        }
        return;
      }
    }

    for (i = 0; i < layoutCache.checks.length; i++) {
      var ch = layoutCache.checks[i];
      if (U.ptInRect(px, py, ch.rect)) {
        if (ch.id === 'inv') state.inv = !state.inv;
        else if (ch.id === 'hyp') state.hyp = !state.hyp;
        requestRedraw();
        return;
      }
    }

    if (layoutCache.statBtns) {
      for (i = 0; i < layoutCache.statBtns.rows.length; i++) {
        if (U.ptInRect(px, py, layoutCache.statBtns.rows[i])) {
          state.statSelIdx = layoutCache.statBtns.rows[i].idx;
          requestRedraw();
          return;
        }
      }
      for (i = 0; i < layoutCache.statBtns.btns.length; i++) {
        if (U.ptInRect(px, py, layoutCache.statBtns.btns[i])) {
          pressedKeyId = layoutCache.statBtns.btns[i].id;
          requestRedraw();
          return;
        }
      }
    }

    for (i = 0; i < layoutCache.buttons.length; i++) {
      var b = layoutCache.buttons[i];
      if (U.ptInRect(px, py, b.rect) && !isKeyDisabled(b.id)) {
        pressedKeyId = b.id;
        requestRedraw();
        return;
      }
    }
  }

  function onPointerUp(win, localPt, screenPt) {
    var pk = pressedKeyId;
    pressedKeyId = null;
    if (!pk) return;
    var px = screenPt.x;
    var py = screenPt.y;
    var U = window.USER;
    var i;

    if (layoutCache.statBtns) {
      for (i = 0; i < layoutCache.statBtns.btns.length; i++) {
        var sb = layoutCache.statBtns.btns[i];
        if (sb.id === pk && U.ptInRect(px, py, sb.rect)) {
          if (pk === 'stat_load' && state.statData[state.statSelIdx] !== undefined) {
            state.curVal = state.statData[state.statSelIdx];
            state.entering = false;
          } else if (pk === 'stat_cd' && state.statData.length > 0) {
            state.statData.splice(state.statSelIdx, 1);
            if (state.statSelIdx >= state.statData.length) {
              state.statSelIdx = Math.max(0, state.statData.length - 1);
            }
          } else if (pk === 'stat_cad') {
            state.statData = [];
            state.statSelIdx = 0;
          } else if (pk === 'stat_ret') {
            state.statOpen = false;
            resizeCalcWindow();
          }
          requestRedraw();
          return;
        }
      }
    }

    for (i = 0; i < layoutCache.buttons.length; i++) {
      var b = layoutCache.buttons[i];
      if (b.id === pk && U.ptInRect(px, py, b.rect)) {
        handleKeyAction(pk);
        return;
      }
    }
    requestRedraw();
  }

  function triggerWithFlash(id) {
    if (isKeyDisabled(id)) return;
    flashKey(id);
    handleKeyAction(id);
  }

  function onKeyDown(win, e, code, key) {
    var ctrl = !!(e.ctrlKey || e.metaKey);

    if (code === 112) { e.preventDefault(); openHelp('contents'); return true; }
    if (ctrl && (key === 'c' || key === 'C')) { e.preventDefault(); onMenuCommand(win, 'copy'); return true; }
    if (ctrl && (key === 'v' || key === 'V')) {
      if (window.USER && window.USER.getClipboardText && window.USER.getClipboardText().length > 0) {
        e.preventDefault();
        onMenuCommand(win, 'paste');
      }
      return true;
    }
    if (ctrl && (key === 'l' || key === 'L')) { e.preventDefault(); triggerWithFlash('mc'); return true; }
    if (ctrl && (key === 'r' || key === 'R')) { e.preventDefault(); triggerWithFlash('mr'); return true; }
    if (ctrl && (key === 'm' || key === 'M')) { e.preventDefault(); triggerWithFlash('ms'); return true; }
    if (ctrl && (key === 'p' || key === 'P')) { e.preventDefault(); triggerWithFlash('mplus'); return true; }

    if (state.isSci) {
      if (code === 116) { e.preventDefault(); setRadix(16); return true; } // F5: Hex
      if (code === 117) { e.preventDefault(); setRadix(10); return true; } // F6: Dec
      if (code === 118) { e.preventDefault(); setRadix(8); return true; }  // F7: Oct
      if (code === 119) { e.preventDefault(); setRadix(2); return true; }  // F8: Bin
    }

    if (code === 27) { e.preventDefault(); triggerWithFlash('clear'); return true; } // Esc -> C
    if (code === 46) { e.preventDefault(); triggerWithFlash('ce'); return true; }    // Del -> CE
    if (code === 8)  { e.preventDefault(); triggerWithFlash('back'); return true; }  // Backspace -> Back
    if (code === 13) { e.preventDefault(); triggerWithFlash('equ'); return true; }   // Enter -> =
    if (code === 120) { e.preventDefault(); triggerWithFlash('sign'); return true; } // F9 -> +/-

    if (!ctrl && !e.altKey && key && key.length === 1) {
      if (key >= '0' && key <= '9') { e.preventDefault(); triggerWithFlash('d' + key); return true; }
      var up = key.toUpperCase();
      if (state.isSci && state.radix === 16 && up >= 'A' && up <= 'F') {
        e.preventDefault();
        triggerWithFlash('d' + up.toLowerCase());
        return true;
      }
      if (key === '.' || key === ',') { e.preventDefault(); triggerWithFlash('pnt'); return true; }
      if (key === '+') { e.preventDefault(); triggerWithFlash('add'); return true; }
      if (key === '-') { e.preventDefault(); triggerWithFlash('sub'); return true; }
      if (key === '*') { e.preventDefault(); triggerWithFlash('mul'); return true; }
      if (key === '/') { e.preventDefault(); triggerWithFlash('div'); return true; }
      if (key === '=') { e.preventDefault(); triggerWithFlash('equ'); return true; }
      if (key === '%' && !state.isSci) { e.preventDefault(); triggerWithFlash('pct'); return true; }
      if (key === '@') { e.preventDefault(); triggerWithFlash(state.isSci ? 'sqr_sci' : 'sqrt'); return true; }
      if (key === 'r' || key === 'R') { e.preventDefault(); triggerWithFlash(state.isSci ? 'rec_sci' : 'rec_std'); return true; }

      if (state.isSci) {
        if (key === '(') { e.preventDefault(); triggerWithFlash('lparen'); return true; }
        if (key === ')') { e.preventDefault(); triggerWithFlash('rparen'); return true; }
        if (key === 'i' || key === 'I') { e.preventDefault(); state.inv = !state.inv; requestRedraw(); return true; }
        if (key === 'h' || key === 'H') { e.preventDefault(); state.hyp = !state.hyp; requestRedraw(); return true; }
        if (key === 's' || key === 'S') { e.preventDefault(); triggerWithFlash('sin'); return true; }
        if (key === 'o' || key === 'O') { e.preventDefault(); triggerWithFlash('cos'); return true; }
        if (key === 't' || key === 'T') { e.preventDefault(); triggerWithFlash('tan'); return true; }
        if (key === 'p' || key === 'P') { e.preventDefault(); triggerWithFlash('pi'); return true; }
        if (key === 'n' || key === 'N') { e.preventDefault(); triggerWithFlash('ln'); return true; }
        if (key === 'l' || key === 'L') { e.preventDefault(); triggerWithFlash('log'); return true; }
        if (key === '!') { e.preventDefault(); triggerWithFlash('fac'); return true; }
        if (key === 'y' || key === 'Y' || key === '^') { e.preventDefault(); triggerWithFlash('pwr'); return true; }
        if (key === '&') { e.preventDefault(); triggerWithFlash('and'); return true; }
        if (key === '|') { e.preventDefault(); triggerWithFlash('or'); return true; }
        if (key === '~') { e.preventDefault(); triggerWithFlash('not'); return true; }
        if (key === '<') { e.preventDefault(); triggerWithFlash('lsh'); return true; }
        if (key === ';') { e.preventDefault(); triggerWithFlash('int'); return true; }
      }
    }

    return false;
  }

  function init() {
    loadState();
    var initW = (state.isSci ? SCI_CLIENT_W : STD_CLIENT_W) + CHROME_W;
    var initH = (state.isSci ? SCI_CLIENT_H : STD_CLIENT_H) + CHROME_H;

    window.USER.registerWindow({
      id: 'calc',
      title: 'Calculator',
      iconKey: 'calc',
      x: 176,
      y: 64,
      w: initW,
      h: initH,
      minW: initW,
      minH: initH,
      borderStyle: 'dialog',
      resizable: false,
      maximizable: false,
      minimizable: true,
      closed: true,
      getMenus: getMenus,
      getMenuItems: getMenuItems,
      onMenuCommand: onMenuCommand,
      drawClient: drawClient,
      onPointerDown: onPointerDown,
      onPointerUp: onPointerUp,
      onKeyDown: onKeyDown,
      saveAppState: saveState
    });
  }

  window.CALC = {
    init: init,
    openHelp: openHelp,
    setViewMode: setViewMode
  };
})();
