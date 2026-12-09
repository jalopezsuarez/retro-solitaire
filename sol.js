/*
 * Windows 3.11 Klondike Solitaire (SOL.EXE)
 * Pixel-perfect game engine, MS C Runtime LCG 5-pass shuffle, row-by-row deal,
 * Q66960 animated card backs, NOTSRCCOPY target inversion, XOR outline dragging,
 * Standard / Vegas / None scoring, and disassembly-exact bouncing cards victory cascade.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'win311_solitaire_state_v1';

  var MIN_WIN_W = 460;
  var MIN_WIN_H = 310;
  var DEFAULT_WIN_W = 560;
  var DEFAULT_WIN_H = 392;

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

  var options = {
    drawCount: 3,           // 1 or 3
    scoring: 'standard',    // 'standard' | 'vegas' | 'none'
    timed: true,
    statusBar: true,
    outlineDragging: false,
    keepScore: false,
    deckIndex: 0            // 0..11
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

  var lastClientRect = { x: 0, y: 0, w: 552, h: 346 };
  var cardDrag = null;
  var dealAnim = null;
  var autoPlayTimer = 0;
  var tick250Count = 0;
  var deckAnimFrame = 0;
  var cascade = null;
  var kbCursor = { active: false, pileIndex: 0, cardSubIdx: 0, held: null };

  var lastTapTime = 0;
  var lastTapX = -999;
  var lastTapY = -999;
  var secAccumulator = 0;

  var HELP_TOPICS = {
    contents: {
      heading: 'Solitaire Help Index',
      rows: [
        'Object: Build all four suit stacks from Ace to King.',
        '',
        { label: 'How to Play Solitaire', link: 'rules' },
        { label: 'Keeping Score (Standard & Vegas)', link: 'scoring' },
        { label: 'Game Options & Card Backs', link: 'options_help' },
        { label: 'Keyboard & Mouse Shortcuts', link: 'keys' },
        { label: 'How to Use Help', link: 'howto' }
      ]
    },
    search: {
      heading: 'Select a Solitaire Help Topic:',
      rows: [
        'Object: Build all four suit stacks from Ace to King.',
        '',
        { label: 'How to Play Solitaire', link: 'rules' },
        { label: 'Keeping Score (Standard & Vegas)', link: 'scoring' },
        { label: 'Game Options & Card Backs', link: 'options_help' },
        { label: 'Keyboard & Mouse Shortcuts', link: 'keys' }
      ]
    },
    rules: {
      heading: 'How to Play Solitaire',
      rows: [
        '1. Build row stacks down in alternating colors',
        '   (for example, a red 9 on a black 10).',
        '2. Only a King (or stack led by a King) can fill',
        '   an empty row space.',
        '3. Click the deck at top-left to turn over cards.',
        '4. Click any exposed face-down card in a row stack',
        '   to turn it face up.',
        '5. Double-click a card to move it to its suit',
        '   stack, or right-click to send all eligible cards.',
        '',
        { label: 'Back to Solitaire Help Index', link: 'contents' }
      ]
    },
    scoring: {
      heading: 'Keeping Score',
      rows: [
        'Standard Scoring:',
        '  Deck to row stack: +5     Turn over row card: +5',
        '  Any card to suit stack: +10   Suit to row: -15',
        '  Recycle deck (Draw One): -100 after 1st pass',
        '  Recycle deck (Draw Three): -20 after 3rd pass',
        '  Timed game: -2 every 10s; Win bonus: 700000 / sec',
        '',
        'Vegas Scoring:',
        '  Wager $52 per deal; win $5 per suit-stack card.',
        '  1 pass in Draw One, 3 passes in Draw Three.',
        '',
        { label: 'Back to Solitaire Help Index', link: 'contents' }
      ]
    },
    options_help: {
      heading: 'Options & Card Backs',
      rows: [
        '- Deck: Choose from 12 classic card backs.',
        '  (Robot, Castle, Beach, and Hand animate in',
        '  Timed Games!)',
        '- Draw One / Draw Three: Cards turned per click.',
        '- Outline dragging: Drag XOR card outlines.',
        '- Keep score: Carry Vegas balance across deals.',
        '',
        { label: 'Back to Solitaire Help Index', link: 'contents' }
      ]
    },
    keys: {
      heading: 'Keyboard & Touch Controls',
      rows: [
        'F2: Deal new game       F1: Solitaire Help',
        'Ctrl+Z / Alt+Bksp: Undo last move',
        'Arrow Keys: Move cursor across piles',
        'Space / Enter: Turn deck, flip, pick up, or drop',
        'Double-click / Double-tap: Send card to suit stack',
        'Right-click / 2-finger tap: Auto-send eligible cards',
        '',
        { label: 'Back to Solitaire Help Index', link: 'contents' }
      ]
    },
    howto: {
      heading: 'How to Use Help',
      rows: [
        'Click any green underlined topic to jump to that',
        'page. Choose Contents to return to the main index,',
        'or Back to revisit the previous topic.',
        '',
        { label: 'Return to Solitaire Help Index', link: 'contents' }
      ]
    }
  };

  function requestRedraw() {
    if (window.USER) window.USER.requestRedraw();
  }

  // =========================================================================
  // 1. TABLE METRICS & LAYOUT
  // =========================================================================

  function solZoom() {
    return (window.USER && window.USER.isWindowZoomed && window.USER.isWindowZoomed('sol')) ? 2 : 1;
  }

  function getSubRects(clientRect) {
    var S = solZoom();
    var statusH = options.statusBar ? 17 : 0;
    var rawFeltH = Math.max(10, clientRect.h - statusH);
    var rawFeltRect = { x: clientRect.x, y: clientRect.y, w: clientRect.w, h: rawFeltH };
    var feltRect = {
      x: clientRect.x,
      y: clientRect.y,
      w: Math.max(10, Math.ceil(clientRect.w / S)),
      h: Math.max(10, Math.ceil(rawFeltH / S))
    };
    var statusRect = options.statusBar
      ? { x: clientRect.x, y: clientRect.y + rawFeltH, w: clientRect.w, h: 17 }
      : null;
    return { feltRect: feltRect, rawFeltRect: rawFeltRect, statusRect: statusRect, zoom: S };
  }

  function toFeltPoint(screenPt) {
    var S = solZoom();
    if (S === 1) return screenPt;
    return {
      x: lastClientRect.x + Math.floor((screenPt.x - lastClientRect.x) / S),
      y: lastClientRect.y + Math.floor((screenPt.y - lastClientRect.y) / S)
    };
  }

  function getTableLayout(feltRect) {
    var CW = window.CARDS.CW;
    var CH = window.CARDS.CH;
    var w = feltRect.w;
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
    var CH = window.CARDS.CH;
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
            y: layout.waste.y + th.dy + fanStep,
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
  // 2. PERSISTENCE (BACKWARDS-COMPATIBLE WITH win311_solitaire_state_v1)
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
    } catch (e) {}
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
  // 3. KLONDIKE GAME ENGINE & VICTORY CASCADE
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
    cardDrag = null;
    autoPlayTimer = 0;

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

    game.stock = deck;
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
      if (fp.length === 0) return lead.rank === 1;
      var fTop = fp[fp.length - 1];
      return lead.suit === fTop.suit && lead.rank === fTop.rank + 1;
    }
    if (destKind === 'tab') {
      var tp = game.tab[destIndex];
      if (tp.length === 0) return lead.rank === 13;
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

    if (srcKind === 'waste') {
      game.waste.pop();
      if (game.wasteShown > 1) game.wasteShown--;
      else game.wasteShown = game.waste.length > 0 ? 1 : 0;
    } else if (srcKind === 'found') {
      game.found[srcIndex].pop();
    } else if (srcKind === 'tab') {
      game.tab[srcIndex].length = srcCardIdx;
    }

    var destPile = destKind === 'found' ? game.found[destIndex] : game.tab[destIndex];
    for (var i = 0; i < moving.length; i++) {
      destPile.push(moving[i]);
    }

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
    if (options.scoring === 'standard') addScore(5);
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
    var subs = getSubRects(lastClientRect);
    var felt = subs.feltRect;
    var layout = getTableLayout(felt);
    var C = window.CARDS;
    var G = window.GDI;

    var cCan = G.makeCanvas(Math.max(1, felt.w), Math.max(1, felt.h));
    var cCtx = cCan.getContext('2d', { alpha: false });
    cCtx.imageSmoothingEnabled = false;

    cCtx.fillStyle = G.COLORS.felt;
    cCtx.fillRect(0, 0, felt.w, felt.h);

    var stockMarker = options.scoring === 'vegas' && game.passes >= (options.drawCount === 1 ? 1 : 3)
      ? C.getTalonX() : C.getTalonO();
    if (stockMarker) {
      cCtx.drawImage(stockMarker, layout.stock.x - felt.x, layout.stock.y - felt.y);
    }

    for (var f = 0; f < 4; f++) {
      var fx = layout.found[f].x - felt.x;
      var fy = layout.found[f].y - felt.y;
      var fPile = game.found[f];
      for (var i = 0; i < fPile.length; i++) {
        var th = getStackThickness(i + 1);
        cCtx.drawImage(C.faces[cardSpriteIndex(fPile[i])], fx + th.dx, fy + th.dy);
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
    var C = window.CARDS;
    var nxt = cascade.queue.shift();
    var fPos = cascade.foundRel[nxt.fIndex];
    cascade.ctx.fillStyle = window.GDI.COLORS.felt;
    cascade.ctx.fillRect(fPos.x, fPos.y, C.CW + 6, C.CH + 3);
    if (nxt.underRank <= 0) {
      cascade.ctx.drawImage(C.getFoundation(), fPos.x, fPos.y);
    } else {
      for (var i = 0; i < nxt.underRank; i++) {
        var th = getStackThickness(i + 1);
        var underCard = game.found[nxt.fIndex][i];
        cascade.ctx.drawImage(C.faces[cardSpriteIndex(underCard)], fPos.x + th.dx, fPos.y + th.dy);
      }
    }

    var dx = (msRand() % 110) - 65;
    if (Math.abs(dx) < 15) dx = -20;
    var dy = (msRand() % 110) - 75;

    var startTh = getStackThickness(nxt.underRank + 1);
    cascade.cur = {
      sprite: C.faces[cardSpriteIndex(nxt.card)],
      x: nxt.x + startTh.dx,
      y: nxt.y + startTh.dy,
      dx: dx,
      dy: dy
    };
  }

  function stepCascade(dtSeconds) {
    if (!cascade) return;
    var CW = window.CARDS.CW;
    var CH = window.CARDS.CH;
    cascade.acc += dtSeconds * 90;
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
  // 4. MENUS & DIALOGS (DECK, OPTIONS, DEAL AGAIN, HELP, ABOUT)
  // =========================================================================

  function openSolHelp(topic) {
    window.USER.openWinHelpModal({
      ownerId: 'sol',
      caption: 'Solitaire Help',
      initialTopic: topic || 'contents',
      topics: HELP_TOPICS
    });
  }

  function openDeckModal() {
    var G = window.GDI;
    var U = window.USER;
    var C = window.CARDS;
    U.openModal({
      kind: 'sol_deck',
      ownerId: 'sol',
      caption: 'Select Card Back',
      w: 368,
      h: 228,
      selectedDeck: options.deckIndex,
      focusControl: 'deck',
      pressedBtn: null,
      lastDeckClick: 0,
      draw: function (c, cl) {
        var cards = [];
        var cardW = 47;
        var cardH = 66;
        var gapX = 9;
        var gapY = 8;
        var startX = cl.cx + ((cl.cw - (6 * cardW + 5 * gapX)) >> 1);
        var startY = cl.cy + 12;

        c.imageSmoothingEnabled = false;
        for (var i = 0; i < 12; i++) {
          var col = i % 6;
          var row = (i / 6) | 0;
          var slot = {
            idx: i,
            x: startX + col * (cardW + gapX),
            y: startY + row * (cardH + gapY),
            w: cardW,
            h: cardH
          };
          cards.push(slot);
          if (i === this.selectedDeck) {
            c.fillStyle = G.COLORS.black;
            c.fillRect(slot.x - 3, slot.y - 3, slot.w + 6, slot.h + 6);
          }
          c.drawImage(C.backs[i], 0, 0, C.CW, C.CH, slot.x, slot.y, slot.w, slot.h);
          G.drawBox(c, slot.x, slot.y, slot.w, slot.h, G.COLORS.black);
        }

        var btnW = 74;
        var btnH = 24;
        var btnY = cl.cy + cl.ch - 34;
        var okRect = { x: cl.cx + (cl.cw >> 1) - btnW - 12, y: btnY, w: btnW, h: btnH };
        var cancelRect = { x: cl.cx + (cl.cw >> 1) + 12, y: btnY, w: btnW, h: btnH };

        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', this.focusControl === 'ok', false);
        G.drawPushButton(c, cancelRect.x, cancelRect.y, cancelRect.w, cancelRect.h, 'Cancel', false, this.pressedBtn === 'cancel', this.focusControl === 'cancel', false);
        this._L = { cards: cards, okRect: okRect, cancelRect: cancelRect };
      },
      commit: function () {
        options.deckIndex = this.selectedDeck;
        deckAnimFrame = 0;
        saveState();
        U.closeModal();
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        for (var i = 0; i < L.cards.length; i++) {
          if (U.ptInRect(px, py, L.cards[i])) {
            var now = Date.now();
            if (this.selectedDeck === i && now - this.lastDeckClick < 380) {
              this.commit();
              return;
            }
            this.selectedDeck = i;
            this.focusControl = 'deck';
            this.lastDeckClick = now;
            U.requestRedraw();
            return;
          }
        }
        if (U.ptInRect(px, py, L.okRect)) { this.pressedBtn = 'ok'; this.focusControl = 'ok'; U.requestRedraw(); }
        else if (U.ptInRect(px, py, L.cancelRect)) { this.pressedBtn = 'cancel'; this.focusControl = 'cancel'; U.requestRedraw(); }
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var L = this._L;
        if (pb && L) {
          if (pb === 'ok' && U.ptInRect(px, py, L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.cancelRect)) { U.closeModal(); return; }
        }
        U.requestRedraw();
      },
      onKey: function (e, code) {
        if (code >= 37 && code <= 40) {
          e.preventDefault();
          if (code === 37) this.selectedDeck = (this.selectedDeck + 11) % 12;
          else if (code === 39) this.selectedDeck = (this.selectedDeck + 1) % 12;
          else this.selectedDeck = (this.selectedDeck + 6) % 12;
          U.requestRedraw();
        } else if (code === 13) {
          e.preventDefault();
          if (this.focusControl === 'cancel') U.closeModal();
          else this.commit();
        }
      }
    });
  }

  function openOptionsModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'sol_options',
      ownerId: 'sol',
      caption: 'Options',
      w: 338,
      h: 236,
      drawCount: options.drawCount,
      scoring: options.scoring,
      timed: options.timed,
      statusBar: options.statusBar,
      outlineDragging: options.outlineDragging,
      keepScore: options.keepScore,
      focusId: 'ok',
      pressedBtn: null,
      draw: function (c, cl) {
        var cx = cl.cx;
        var cy = cl.cy;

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
        var btnY = cy + cl.ch - 34;
        var okRect = { x: cx + (cl.cw >> 1) - btnW - 14, y: btnY, w: btnW, h: btnH };
        var cancelRect = { x: cx + (cl.cw >> 1) + 14, y: btnY, w: btnW, h: btnH };

        G.drawGroupBox(c, drawGroup.x, drawGroup.y, drawGroup.w, drawGroup.h, '&Draw');
        G.drawRadioButton(c, drawOneRect.x, drawOneRect.y, 'Draw &One', this.drawCount === 1, this.focusId === 'draw1', false);
        G.drawRadioButton(c, drawThreeRect.x, drawThreeRect.y, 'Draw &Three', this.drawCount === 3, this.focusId === 'draw3', false);

        G.drawGroupBox(c, scoreGroup.x, scoreGroup.y, scoreGroup.w, scoreGroup.h, '&Scoring');
        G.drawRadioButton(c, stdRect.x, stdRect.y, 'St&andard', this.scoring === 'standard', this.focusId === 'std', false);
        G.drawRadioButton(c, vegasRect.x, vegasRect.y, '&Vegas', this.scoring === 'vegas', this.focusId === 'vegas', false);
        G.drawRadioButton(c, noneRect.x, noneRect.y, '&None', this.scoring === 'none', this.focusId === 'none', false);

        G.drawCheckBox(c, timedRect.x, timedRect.y, 'T&imed game', this.timed, this.focusId === 'timed', false);
        G.drawCheckBox(c, statusRect.x, statusRect.y, 'Status &bar', this.statusBar, this.focusId === 'status', false);
        G.drawCheckBox(c, outlineRect.x, outlineRect.y, 'Out&line dragging', this.outlineDragging, this.focusId === 'outline', false);

        if (this.scoring === 'vegas') {
          G.drawCheckBox(c, keepRect.x, keepRect.y, '&Keep score', this.keepScore, this.focusId === 'keep', false);
        }

        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', this.focusId === 'ok', false);
        G.drawPushButton(c, cancelRect.x, cancelRect.y, cancelRect.w, cancelRect.h, 'Cancel', false, this.pressedBtn === 'cancel', this.focusId === 'cancel', false);

        this._L = {
          drawOneRect: drawOneRect, drawThreeRect: drawThreeRect,
          stdRect: stdRect, vegasRect: vegasRect, noneRect: noneRect,
          timedRect: timedRect, statusRect: statusRect, outlineRect: outlineRect, keepRect: keepRect,
          okRect: okRect, cancelRect: cancelRect
        };
      },
      commit: function () {
        var needRedeal = (
          this.drawCount !== options.drawCount ||
          this.scoring !== options.scoring ||
          this.timed !== options.timed
        );
        var prevScoring = options.scoring;
        options.drawCount = this.drawCount;
        options.scoring = this.scoring;
        options.timed = this.timed;
        options.statusBar = this.statusBar;
        options.outlineDragging = this.outlineDragging;
        options.keepScore = this.keepScore;
        deckAnimFrame = 0;
        U.closeModal();
        if (needRedeal) {
          if (options.scoring !== 'vegas' || prevScoring !== 'vegas' || !options.keepScore) {
            game.vegasBank = 0;
          }
          startNewDeal(true);
        } else {
          saveState();
          U.requestRedraw();
        }
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.drawOneRect)) { this.drawCount = 1; this.focusId = 'draw1'; }
        else if (U.ptInRect(px, py, L.drawThreeRect)) { this.drawCount = 3; this.focusId = 'draw3'; }
        else if (U.ptInRect(px, py, L.stdRect)) { this.scoring = 'standard'; this.focusId = 'std'; }
        else if (U.ptInRect(px, py, L.vegasRect)) { this.scoring = 'vegas'; this.focusId = 'vegas'; }
        else if (U.ptInRect(px, py, L.noneRect)) { this.scoring = 'none'; this.focusId = 'none'; }
        else if (U.ptInRect(px, py, L.timedRect)) { this.timed = !this.timed; this.focusId = 'timed'; }
        else if (U.ptInRect(px, py, L.statusRect)) { this.statusBar = !this.statusBar; this.focusId = 'status'; }
        else if (U.ptInRect(px, py, L.outlineRect)) { this.outlineDragging = !this.outlineDragging; this.focusId = 'outline'; }
        else if (this.scoring === 'vegas' && U.ptInRect(px, py, L.keepRect)) { this.keepScore = !this.keepScore; this.focusId = 'keep'; }
        else if (U.ptInRect(px, py, L.okRect)) { this.pressedBtn = 'ok'; this.focusId = 'ok'; }
        else if (U.ptInRect(px, py, L.cancelRect)) { this.pressedBtn = 'cancel'; this.focusId = 'cancel'; }
        U.requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var L = this._L;
        if (pb && L) {
          if (pb === 'ok' && U.ptInRect(px, py, L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.cancelRect)) { U.closeModal(); return; }
        }
        U.requestRedraw();
      },
      onKey: function (e, code) {
        if (code === 13) {
          e.preventDefault();
          if (this.focusId === 'cancel') U.closeModal();
          else this.commit();
        }
      }
    });
  }

  function openDealAgainModal() {
    window.USER.openMessageBox({
      ownerId: 'sol',
      caption: 'Solitaire',
      lines: ['Deal Again?'],
      buttons: [
        { id: 'yes', label: '&Yes' },
        { id: 'no', label: '&No' }
      ],
      onResult: function (res) {
        if (res === 'yes') {
          startNewDeal(true);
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
        { id: 'deal', label: '&Deal', accel: 'F2', enabled: true },
        { sep: true },
        { id: 'undo', label: '&Undo', accel: '', enabled: canUndo() },
        { id: 'deck', label: 'De&ck...', accel: '', enabled: true },
        { id: 'options', label: '&Options...', accel: '', enabled: true },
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
        { id: 'about', label: '&About Solitaire...', accel: '', enabled: true }
      ];
    }
    return [];
  }

  function onMenuCommand(win, id) {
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
        window.USER.closeWindow('sol', false);
        break;
      case 'help_contents':
        openSolHelp('contents');
        break;
      case 'help_search':
        openSolHelp('search');
        break;
      case 'help_howto':
        openSolHelp('howto');
        break;
      case 'about':
        window.USER.openAboutModal({
          ownerId: 'sol',
          caption: 'About Solitaire',
          icon: window.CARDS.getSolIcon(),
          lines: [
            'Microsoft Windows Solitaire',
            'Version 3.11',
            'Copyright (c) 1985-1993 Microsoft Corp.',
            'Developed for Microsoft by Wes Cherry'
          ]
        });
        break;
    }
  }

  // =========================================================================
  // 5. DRAWING & INPUT HANDLING
  // =========================================================================

  function getActiveDeckSprite() {
    var C = window.CARDS;
    var base = C.backs[options.deckIndex] || C.backs[0];
    if (!options.timed || deckAnimFrame === 0) return base;
    if (options.deckIndex === 6) {
      return deckAnimFrame === 1 ? C.animFrames.robot1 : C.animFrames.robot2;
    }
    if (options.deckIndex === 9) {
      return deckAnimFrame === 1 ? C.animFrames.castle1 : base;
    }
    if (options.deckIndex === 10) {
      return deckAnimFrame === 1 ? C.animFrames.beach1 : C.animFrames.beach2;
    }
    if (options.deckIndex === 11) {
      return deckAnimFrame === 1 ? C.animFrames.hand1 : C.animFrames.hand2;
    }
    return base;
  }

  function formatStatusScore() {
    if (options.scoring === 'standard') return 'Score: ' + game.score;
    if (options.scoring === 'vegas') {
      if (game.score < 0) return 'Score: -$' + Math.abs(game.score);
      return 'Score: $' + game.score;
    }
    return '';
  }

  function isTargetHighlighted(kind, index, cardIdxInPile, pileLen) {
    if (!cardDrag || !cardDrag.active || !cardDrag.hoverTarget) return false;
    var ht = cardDrag.hoverTarget;
    if (ht.kind !== kind || ht.index !== index) return false;
    return cardIdxInPile === pileLen - 1;
  }

  function getKeyboardCursorRect(layout) {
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

  function drawClient(ctx, win, clientRect, isActive) {
    var G = window.GDI;
    var C = window.CARDS;
    var CW = C.CW;
    var CH = C.CH;

    lastClientRect = { x: clientRect.x, y: clientRect.y, w: clientRect.w, h: clientRect.h };
    var subs = getSubRects(clientRect);

    function paintFelt(fCtx, felt) {
      fCtx.fillStyle = G.COLORS.felt;
      fCtx.fillRect(felt.x, felt.y, felt.w, felt.h);

      if (cascade) {
        fCtx.drawImage(cascade.canvas, felt.x, felt.y);
      } else {
        var layout = getTableLayout(felt);
        var backSprite = getActiveDeckSprite();
        var baseBackSprite = C.backs[options.deckIndex] || C.backs[0];
        var i, f, t, items, item, spr;

        // Stock
        if (game.stock.length === 0) {
          var emptySpr = canRecycleStock() ? C.getTalonO() : (game.waste.length > 0 && options.scoring === 'vegas' ? C.getTalonX() : C.getTalonO());
          if (options.scoring === 'vegas' && !canRecycleStock()) emptySpr = C.getTalonX();
          fCtx.drawImage(emptySpr, layout.stock.x, layout.stock.y);
        } else {
          items = getPileRenderedCards(layout, 'stock', 0);
          for (i = 0; i < items.length; i++) {
            spr = (i === items.length - 1) ? backSprite : baseBackSprite;
            fCtx.drawImage(spr, items[i].x, items[i].y);
          }
        }

        // Waste
        items = getPileRenderedCards(layout, 'waste', 0);
        var hideWasteTop = cardDrag && cardDrag.active && !options.outlineDragging && cardDrag.srcKind === 'waste';
        var wasteDrawLen = hideWasteTop ? items.length - 1 : items.length;
        for (i = 0; i < wasteDrawLen; i++) {
          item = items[i];
          fCtx.drawImage(C.faces[cardSpriteIndex(item.card)], item.x, item.y);
        }

        // Foundations
        for (f = 0; f < 4; f++) {
          fCtx.drawImage(C.getFoundation(), layout.found[f].x, layout.found[f].y);
          items = getPileRenderedCards(layout, 'found', f);
          var hideFoundTop = cardDrag && cardDrag.active && !options.outlineDragging &&
            cardDrag.srcKind === 'found' && cardDrag.srcIndex === f;
          var foundDrawLen = hideFoundTop ? items.length - 1 : items.length;
          for (i = 0; i < foundDrawLen; i++) {
            item = items[i];
            var fInv = isTargetHighlighted('found', f, i, foundDrawLen);
            spr = fInv ? C.inverted[cardSpriteIndex(item.card)] : C.faces[cardSpriteIndex(item.card)];
            fCtx.drawImage(spr, item.x, item.y);
          }
        }

        // Tableau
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
              fCtx.drawImage(baseBackSprite, item.x, item.y);
            } else {
              var tInv = isTargetHighlighted('tab', t, i, tabDrawLen);
              spr = tInv ? C.inverted[cardSpriteIndex(item.card)] : C.faces[cardSpriteIndex(item.card)];
              fCtx.drawImage(spr, item.x, item.y);
            }
          }
        }

        // Keyboard focus cursor
        if (isActive && kbCursor.active && !cardDrag && !window.USER.hasOpenMenu() && !window.USER.hasModal()) {
          var kr = getKeyboardCursorRect(layout);
          if (kr) {
            fCtx.save();
            fCtx.globalCompositeOperation = 'difference';
            G.drawDottedFocus(fCtx, kr.x + 3, kr.y + 3, CW - 6, CH - 6, '#ffffff');
            fCtx.restore();
          }
        }

        // Dragged Card(s)
        if (cardDrag && cardDrag.active) {
          var dx = cardDrag.x | 0;
          var dy = cardDrag.y | 0;
          var nCards = cardDrag.cards.length;
          if (options.outlineDragging) {
            var totalDragH = CH + (nCards - 1) * 15;
            fCtx.save();
            fCtx.globalCompositeOperation = 'difference';
            fCtx.fillStyle = '#ffffff';
            fCtx.fillRect(dx, dy, CW, 1);
            fCtx.fillRect(dx, dy + totalDragH - 1, CW, 1);
            fCtx.fillRect(dx, dy + 1, 1, totalDragH - 2);
            fCtx.fillRect(dx + CW - 1, dy + 1, 1, totalDragH - 2);
            for (i = 1; i < nCards; i++) {
              fCtx.fillRect(dx + 1, dy + i * 15, CW - 2, 1);
            }
            fCtx.restore();
          } else {
            for (i = 0; i < nCards; i++) {
              fCtx.drawImage(C.faces[cardSpriteIndex(cardDrag.cards[i])], dx, dy + i * 15);
            }
          }
        }
      }
    }

    // 1. Felt Table (2x when Zoom 2x is active)
    if (subs.zoom === 2 && window.USER.drawZoomedRect) {
      window.USER.drawZoomedRect(ctx, subs.rawFeltRect, paintFelt);
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.rect(subs.rawFeltRect.x, subs.rawFeltRect.y, subs.rawFeltRect.w, subs.rawFeltRect.h);
      ctx.clip();
      paintFelt(ctx, subs.feltRect);
      ctx.restore();
    }

    // 2. Status Bar (always 1x Windows 3.11 chrome)
    if (subs.statusRect) {
      var sr = subs.statusRect;
      ctx.fillStyle = G.COLORS.black;
      ctx.fillRect(sr.x, sr.y, sr.w, 1);
      ctx.fillStyle = G.COLORS.white;
      ctx.fillRect(sr.x, sr.y + 1, sr.w, sr.h - 1);

      if (cascade) {
        var leftMsg = game.lastBonus > 0
          ? ('Bonus: ' + game.lastBonus + '   Click or press Esc to stop...')
          : 'Click or press Esc to stop...';
        G.drawTextOn(ctx, leftMsg, sr.x + 6, sr.y + 1, G.COLORS.black, false);
      }

      var segments = [];
      var scText = formatStatusScore();
      if (scText) segments.push(scText);
      if (options.timed) segments.push('Time: ' + game.time);

      if (segments.length > 0) {
        var rightStr = segments.join(' ');
        var rw = G.measureText(rightStr, false);
        G.drawTextOn(ctx, rightStr, sr.x + sr.w - rw - 8, sr.y + 1, G.COLORS.black, false);
      }
    }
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
    var CW = window.CARDS.CW;
    var CH = window.CARDS.CH;
    var subs = getSubRects(lastClientRect);
    var layout = getTableLayout(subs.feltRect);
    var best = null;
    var bestArea = 0;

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

  function hitTestTable(px, py) {
    var CW = window.CARDS.CW;
    var CH = window.CARDS.CH;
    var U = window.USER;
    var subs = getSubRects(lastClientRect);
    if (!U.ptInRect(px, py, subs.feltRect)) return null;
    var layout = getTableLayout(subs.feltRect);
    var i, items;

    items = getPileRenderedCards(layout, 'stock', 0);
    for (i = items.length - 1; i >= 0; i--) {
      if (U.ptInRect(px, py, { x: items[i].x, y: items[i].y, w: CW, h: CH })) {
        return { kind: 'stock', index: 0, cardIdx: i };
      }
    }
    if (U.ptInRect(px, py, { x: layout.stock.x, y: layout.stock.y, w: CW, h: CH })) {
      return { kind: 'stock', index: 0, cardIdx: -1 };
    }

    items = getPileRenderedCards(layout, 'waste', 0);
    for (i = items.length - 1; i >= 0; i--) {
      if (U.ptInRect(px, py, { x: items[i].x, y: items[i].y, w: CW, h: CH })) {
        return { kind: 'waste', index: 0, cardIdx: i };
      }
    }

    for (var f = 0; f < 4; f++) {
      items = getPileRenderedCards(layout, 'found', f);
      for (i = items.length - 1; i >= 0; i--) {
        if (U.ptInRect(px, py, { x: items[i].x, y: items[i].y, w: CW, h: CH })) {
          return { kind: 'found', index: f, cardIdx: i };
        }
      }
      if (U.ptInRect(px, py, { x: layout.found[f].x, y: layout.found[f].y, w: CW, h: CH })) {
        return { kind: 'found', index: f, cardIdx: -1 };
      }
    }

    for (var t = 0; t < 7; t++) {
      items = getPileRenderedCards(layout, 'tab', t);
      for (i = items.length - 1; i >= 0; i--) {
        if (U.ptInRect(px, py, { x: items[i].x, y: items[i].y, w: CW, h: CH })) {
          return { kind: 'tab', index: t, cardIdx: i, x: items[i].x, y: items[i].y };
        }
      }
      if (U.ptInRect(px, py, { x: layout.colX[t], y: layout.tabY, w: CW, h: CH })) {
        return { kind: 'tab', index: t, cardIdx: -1 };
      }
    }

    return { kind: 'felt' };
  }

  function onPointerDown(win, localPt, screenPt, button, modifiers, isTouch) {
    kbCursor.active = false;
    var subs = getSubRects(lastClientRect);
    if (!window.USER.ptInRect(screenPt.x, screenPt.y, subs.rawFeltRect)) return;
    var fp = toFeltPoint(screenPt);
    var px = fp.x;
    var py = fp.y;

    if (button === 2) {
      if (window.USER.ptInRect(px, py, subs.feltRect)) {
        triggerRightClickAutoPlay();
      }
      return;
    }
    if (button !== 0) return;

    if (cascade) {
      stopCascade(true);
      return;
    }
    if (dealAnim) {
      finishDealInstantly();
    }

    var hit = hitTestTable(px, py);
    if (!hit) return;

    if (hit.kind === 'stock') {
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
      var wItems = getPileRenderedCards(getTableLayout(subs.feltRect), 'waste', 0);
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
        active: !isTouch,
        hoverTarget: null
      };
      requestRedraw();
      return;
    }

    if (hit.kind === 'found' && hit.cardIdx >= 0 && hit.cardIdx === game.found[hit.index].length - 1) {
      var fItems = getPileRenderedCards(getTableLayout(subs.feltRect), 'found', hit.index);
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

  function onPointerMove(win, localPt, screenPt) {
    if (!cardDrag) return;
    var fp = toFeltPoint(screenPt);
    var px = fp.x;
    var py = fp.y;
    if (!cardDrag.active) {
      if (Math.abs(px - cardDrag.startMX) > 3 || Math.abs(py - cardDrag.startMY) > 3) {
        cardDrag.active = true;
      } else {
        return;
      }
    }
    cardDrag.x = px - cardDrag.grabDX;
    cardDrag.y = py - cardDrag.grabDY;
    var dragBox = { x: cardDrag.x, y: cardDrag.y, w: window.CARDS.CW, h: window.CARDS.CH };
    cardDrag.hoverTarget = findBestDropTarget(dragBox, cardDrag.cards, cardDrag.srcKind, cardDrag.srcIndex);
    requestRedraw();
  }

  function onPointerUp(win, localPt, screenPt, button) {
    if (button !== 0 || !cardDrag) return;
    var cd = cardDrag;
    cardDrag = null;
    if (cd.active) {
      var target = findBestDropTarget({ x: cd.x, y: cd.y, w: window.CARDS.CW, h: window.CARDS.CH }, cd.cards, cd.srcKind, cd.srcIndex);
      if (target) {
        executeMove(cd.srcKind, cd.srcIndex, cd.srcCardIdx, target.kind, target.index);
      }
    }
    requestRedraw();
  }

  function onTwoFingerTap() {
    triggerRightClickAutoPlay();
  }

  function onKeyDown(win, e) {
    var key = e.key || '';
    var code = e.keyCode || 0;

    if (cascade) {
      e.preventDefault();
      stopCascade(true);
      return;
    }

    // Wes Cherry's Alt+Shift+2 Instant Win Easter Egg
    if (e.altKey && e.shiftKey && (code === 50 || key === '2' || key === '@')) {
      e.preventDefault();
      triggerInstantWinCheat();
      return;
    }

    if (code === 113 || key === 'F2') {
      e.preventDefault();
      startNewDeal(true);
      return;
    }

    if (code === 112 || key === 'F1') {
      e.preventDefault();
      openSolHelp('contents');
      return;
    }

    if ((e.ctrlKey && (code === 90 || key === 'z' || key === 'Z')) || (e.altKey && code === 8)) {
      e.preventDefault();
      performUndo();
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

    if (!game.won) {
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
  // 6. TIMERS & ANIMATIONS (Q66960 CARD BACKS + CLOCK + CASCADE)
  // =========================================================================

  function stepDeckBackAnimation250ms(win) {
    tick250Count++;
    if (!options.timed || win.minimized || win.closed || window.USER.hasModal() || cascade || game.stock.length === 0) {
      if (deckAnimFrame !== 0) {
        deckAnimFrame = 0;
        requestRedraw();
      }
      return;
    }

    var prevFrame = deckAnimFrame;
    var dk = options.deckIndex;

    if (dk === 6) {
      var rSeq = [0, 1, 2, 1];
      deckAnimFrame = rSeq[((tick250Count >> 1) % 4)];
    } else if (dk === 9) {
      deckAnimFrame = ((tick250Count >> 1) & 1);
    } else if (dk === 11) {
      var hCycle = (tick250Count + 42) % 60;
      if (hCycle === 0 || hCycle === 1) deckAnimFrame = 1;
      else if (hCycle >= 2 && hCycle <= 5) deckAnimFrame = 2;
      else if (hCycle === 6 || hCycle === 7) deckAnimFrame = 1;
      else deckAnimFrame = 0;
    } else if (dk === 10) {
      var bCycle = (tick250Count + 96) % 120;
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

  function onTick(win, dtMs, steps250, steps1000, isActive) {
    if (win.closed) return;

    // 1. Row-by-row deal animation (~12ms per card)
    if (dealAnim && !win.minimized) {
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
        if (stepAutoPlayFoundations()) autoPlayTimer = 65;
        else autoPlayTimer = 0;
      }
    }

    // 3. 250ms Q66960 animated card backs
    for (var s = 0; s < steps250; s++) {
      stepDeckBackAnimation250ms(win);
    }

    // 4. 1-second game clock (active when Solitaire is focused & unminimized)
    if (isActive && game.started && !game.won && !cascade && !win.minimized && !window.USER.hasModal() && !document.hidden) {
      secAccumulator += dtMs;
      while (secAccumulator >= 1000) {
        secAccumulator -= 1000;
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
    }

    // 5. Victory bouncing cards cascade
    if (cascade && !win.minimized) {
      stepCascade(dtMs / 1000);
    }
  }

  function init() {
    var restored = loadState();
    window.USER.registerWindow({
      id: 'sol',
      title: 'Solitaire',
      iconKey: 'sol',
      getIcon: function () { return window.CARDS.getSolIcon(); },
      x: 26,
      y: 26,
      w: DEFAULT_WIN_W,
      h: DEFAULT_WIN_H,
      minW: MIN_WIN_W,
      minH: MIN_WIN_H,
      handlesOwnZoom: true,
      resizable: true,
      maximizable: true,
      minimizable: true,
      getMenus: getMenus,
      getMenuItems: getMenuItems,
      onMenuCommand: onMenuCommand,
      onLaunch: function () {
        if (game.won) {
          startNewDeal(true);
        }
      },
      drawClient: drawClient,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      onTwoFingerTap: onTwoFingerTap,
      onKeyDown: onKeyDown,
      onTick: onTick,
      saveAppState: saveState
    });

    if (!restored) {
      startNewDeal(true);
    }
  }

  window.SOL = {
    init: init,
    openHelp: openSolHelp
  };
})();
