/*
 * Windows 3.11 Clock (CLOCK.EXE)
 * Pixel-perfect clone of Microsoft Windows 3.11 Clock:
 * Analog mode with 3D beveled Teal (#008080) diamond hands, 12 3D Teal hour markers,
 * 48 recessed 3D minute dots, elliptical dial scaling, and 1px Bresenham second hand;
 * Digital mode with sunken 3D panels, bi-level Win3.1 TrueType / System / LCD fonts,
 * Set Font dialog, No Title frameless drag mode, Always on Top, and live 32x32 minimized icon.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'win311_clock_state_v1';

  var FONT_FAMILIES = [
    { id: 'System', label: 'System', kind: 'vgasys' },
    { id: 'Arial', label: 'Arial', css: 'Arial, Helvetica, sans-serif', kind: 'bilevel' },
    { id: 'Times New Roman', label: 'Times New Roman', css: '"Times New Roman", Times, Georgia, serif', kind: 'bilevel' },
    { id: 'Courier New', label: 'Courier New', css: '"Courier New", Courier, monospace', kind: 'bilevel' },
    { id: 'Digital LCD', label: 'Digital LCD', kind: 'lcd' }
  ];

  var FONT_STYLES = [
    { id: 'regular', label: 'Regular', bold: false, italic: false },
    { id: 'italic', label: 'Italic', bold: false, italic: true },
    { id: 'bold', label: 'Bold', bold: true, italic: false },
    { id: 'bolditalic', label: 'Bold Italic', bold: true, italic: true }
  ];

  // Exact 12 hour-dot positions inside the genuine 32x32 Windows 3.11 CLOCK.EXE icon
  var ICON_HOUR_DOTS = [
    [15, 5], [20, 6], [24, 10], [25, 15],
    [24, 20], [20, 24], [15, 25], [10, 24],
    [6, 20], [5, 15], [6, 10], [10, 6]
  ];

  // 3x5 miniature pixel digits for live 32x32 Digital minimized icon
  var MINI_DIGITS = {
    '0': [7, 5, 5, 5, 7],
    '1': [2, 6, 2, 2, 7],
    '2': [7, 1, 7, 4, 7],
    '3': [7, 1, 7, 1, 7],
    '4': [5, 5, 7, 1, 1],
    '5': [7, 4, 7, 1, 7],
    '6': [7, 4, 7, 5, 7],
    '7': [7, 1, 1, 2, 2],
    '8': [7, 5, 7, 5, 7],
    '9': [7, 5, 7, 1, 7]
  };

  var settings = {
    mode: 'analog',      // 'analog' | 'digital'
    showSeconds: true,
    showDate: true,
    noTitle: false,
    fontFamily: 'Times New Roman',
    fontStyle: 'bold'
  };

  var lastTickSec = -1;
  var lastTapTime = 0;
  var lastTapX = -999;
  var lastTapY = -999;

  var liveIconCanvas = null;
  var liveIconKey = '';

  // Scratch canvas & 1-entry cache for bi-level (non-antialiased) digital text rasterization
  var textScratch = null;
  var textScratchCtx = null;
  var bilevelCache = {};
  var bilevelCacheKeys = [];

  var HELP_TOPICS = {
    contents: {
      heading: 'Clock Help Index',
      rows: [
        'Clock displays the current system time and date in',
        'either Analog or Digital format.',
        '',
        { label: 'Switching Between Analog & Digital', link: 'modes' },
        { label: 'Changing the Digital Font', link: 'fonts' },
        { label: 'Using No Title & Always on Top', link: 'notitle' },
        { label: 'Minimized Desktop Clock Icon', link: 'icon' }
      ]
    },
    search: {
      heading: 'Search Clock Help:',
      rows: [
        'Select a topic below:',
        '',
        { label: 'Analog & Digital Modes', link: 'modes' },
        { label: 'Set Font (Digital Mode)', link: 'fonts' },
        { label: 'No Title & Always on Top', link: 'notitle' },
        { label: 'Live Minimized Desktop Icon', link: 'icon' }
      ]
    },
    modes: {
      heading: 'Analog and Digital Modes',
      rows: [
        '- Choose Analog or Digital from the Settings menu.',
        '- Check or clear Seconds to show or hide seconds.',
        '- Check or clear Date to display the current date',
        '  (in the title bar for Analog, or below the time',
        '  for Digital).',
        '',
        { label: 'Back to Clock Help Index', link: 'contents' }
      ]
    },
    fonts: {
      heading: 'Changing the Digital Font',
      rows: [
        '1. Switch to Digital on the Settings menu.',
        '2. Choose Set Font from the Settings menu.',
        '3. Select a Font and Font Style, then click OK.',
        '   Digital digits resize automatically as you',
        '   resize the Clock window.',
        '',
        { label: 'Back to Clock Help Index', link: 'contents' }
      ]
    },
    notitle: {
      heading: 'No Title & Always on Top',
      rows: [
        '- Double-click the clock face (or choose No Title',
        '  on the Settings menu) to hide the title bar and',
        '  menu bar. Drag anywhere on the clock to move it;',
        '  double-click again (or press Esc) to restore.',
        '- Choose Always on Top from the Control menu to',
        '  keep Clock visible above other windows.',
        '',
        { label: 'Back to Clock Help Index', link: 'contents' }
      ]
    },
    icon: {
      heading: 'Minimized Desktop Clock',
      rows: [
        'When minimized to an icon at the bottom of the',
        'desktop, Clock continues running and updates its',
        '32x32 icon live in Analog or Digital mode!',
        '',
        { label: 'Back to Clock Help Index', link: 'contents' }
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
        mode: settings.mode,
        showSeconds: settings.showSeconds,
        showDate: settings.showDate,
        noTitle: settings.noTitle,
        fontFamily: settings.fontFamily,
        fontStyle: settings.fontStyle
      }));
    } catch (e) {}
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var p = JSON.parse(raw);
      if (!p || p.v !== 1) return;
      if (p.mode === 'analog' || p.mode === 'digital') settings.mode = p.mode;
      settings.showSeconds = p.showSeconds !== false;
      settings.showDate = p.showDate !== false;
      settings.noTitle = !!p.noTitle;
      if (typeof p.fontFamily === 'string') settings.fontFamily = p.fontFamily;
      if (typeof p.fontStyle === 'string') settings.fontStyle = p.fontStyle;
    } catch (e) {}
  }

  function formatShortDate(d) {
    return (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear();
  }

  function formatDigitalTime(d, showSec) {
    var hrs = d.getHours();
    var ampm = hrs >= 12 ? 'PM' : 'AM';
    var h12 = hrs % 12;
    if (h12 === 0) h12 = 12;
    var mins = d.getMinutes();
    var secs = d.getSeconds();
    var mStr = mins < 10 ? ('0' + mins) : String(mins);
    var sStr = secs < 10 ? ('0' + secs) : String(secs);
    // In Windows 3.11 CLOCK.EXE, when Seconds are hidden, the colon blinks each second
    var sep = (!showSec && (secs & 1) === 1) ? ' ' : ':';
    if (showSec) {
      return h12 + ':' + mStr + ':' + sStr + ' ' + ampm;
    }
    return h12 + sep + mStr + ' ' + ampm;
  }

  // =========================================================================
  // 1. INTEGER PIXEL RASTERIZERS (ZERO ANTI-ALIASING 16-COLOR VGA GDI)
  // =========================================================================

  function drawLineInt(ctx, x0, y0, x1, y1, color) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    ctx.fillStyle = color;
    var dx = Math.abs(x1 - x0);
    var sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0);
    var sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    while (true) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      var e2 = err * 2;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  function fillPolygonInt(ctx, pts, color) {
    var n = pts.length;
    if (n < 3) return;
    var minY = pts[0].y;
    var maxY = pts[0].y;
    var i;
    for (i = 1; i < n; i++) {
      if (pts[i].y < minY) minY = pts[i].y;
      if (pts[i].y > maxY) maxY = pts[i].y;
    }
    minY |= 0;
    maxY |= 0;
    ctx.fillStyle = color;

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
        var xStart = Math.round(nodes[i]);
        var xEnd = Math.round(nodes[i + 1]);
        if (xEnd >= xStart) {
          ctx.fillRect(xStart, y, xEnd - xStart + 1, 1);
        }
      }
    }
  }

  // Authentic Windows 3.11 CLOCK.C DrawFatHand: 3D beveled Teal (#008080) 4-gon kite hand
  function drawFatHand(ctx, cx, cy, rx, ry, angle, tipFrac, sideFrac, tailFrac) {
    var cosA = Math.cos(angle);
    var sinA = Math.sin(angle);
    var perpX = -sinA;
    var perpY = cosA;

    var pts = [
      {
        x: Math.round(cx + cosA * rx * tipFrac),
        y: Math.round(cy + sinA * ry * tipFrac)
      },
      {
        x: Math.round(cx + perpX * rx * sideFrac),
        y: Math.round(cy + perpY * ry * sideFrac)
      },
      {
        x: Math.round(cx - cosA * rx * tailFrac),
        y: Math.round(cy - sinA * ry * tailFrac)
      },
      {
        x: Math.round(cx - perpX * rx * sideFrac),
        y: Math.round(cy - perpY * ry * sideFrac)
      }
    ];

    fillPolygonInt(ctx, pts, '#008080');

    // Light comes from top-left (-1, -1). Outward normal of clockwise edge (p0 -> p1) is (dy, -dx).
    for (var i = 0; i < 4; i++) {
      var a = pts[i];
      var b = pts[(i + 1) % 4];
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var nx = dy;
      var ny = -dx;
      var edgeCol = (nx + ny <= 0) ? '#ffffff' : '#000000';
      drawLineInt(ctx, a.x, a.y, b.x, b.y, edgeCol);
    }
  }

  // =========================================================================
  // 2. LIVE 32x32 MINIMIZED DESKTOP ICON
  // =========================================================================

  function getLiveMinimizedIcon() {
    var G = window.GDI;
    var baseIcon = G && G.icons && G.icons.clock;
    if (!baseIcon) return null;

    var now = new Date();
    var h = now.getHours();
    var m = now.getMinutes();
    var key = settings.mode + ':' + h + ':' + m;
    if (liveIconCanvas && liveIconKey === key) {
      return liveIconCanvas;
    }
    liveIconKey = key;

    if (!liveIconCanvas) {
      liveIconCanvas = G.makeCanvas(32, 32);
    }
    var ic = liveIconCanvas.getContext('2d');
    ic.imageSmoothingEnabled = false;
    ic.clearRect(0, 0, 32, 32);

    // Copy original 32x32 CLOCK.EXE red rounded bezel, then clear inner 24x24 dial face
    ic.drawImage(baseIcon, 0, 0);
    ic.fillStyle = '#c0c0c0';
    ic.fillRect(4, 4, 24, 24);

    if (settings.mode === 'analog') {
      // Restore all 12 genuine 2x2 3D hour dots (top-left white, rest black)
      for (var i = 0; i < ICON_HOUR_DOTS.length; i++) {
        var dx = ICON_HOUR_DOTS[i][0];
        var dy = ICON_HOUR_DOTS[i][1];
        ic.fillStyle = '#000000';
        ic.fillRect(dx, dy, 2, 2);
        ic.fillStyle = '#ffffff';
        ic.fillRect(dx, dy, 1, 1);
      }

      var hAng = (((h % 12) + m / 60) * Math.PI * 2) / 12 - Math.PI / 2;
      var mAng = (m * Math.PI * 2) / 60 - Math.PI / 2;
      drawLineInt(ic, 16, 16, Math.round(16 + Math.cos(hAng) * 6), Math.round(16 + Math.sin(hAng) * 6), '#000000');
      drawLineInt(ic, 16, 16, Math.round(16 + Math.cos(mAng) * 9), Math.round(16 + Math.sin(mAng) * 9), '#000000');
    } else {
      // Sunken digital mini-readout inside the red bezel
      G.drawBevel(ic, 5, 9, 22, 13, 1, false, '#ffffff', '#808080');
      var h12 = h % 12;
      if (h12 === 0) h12 = 12;
      var hStr = String(h12);
      var mStr = m < 10 ? ('0' + m) : String(m);
      var totalW = hStr.length * 4 + 2 + 8 - 1;
      var sx = 16 - (totalW >> 1);
      var sy = 13;

      ic.fillStyle = '#000000';
      for (var hi = 0; hi < hStr.length; hi++) {
        drawMiniDigit(ic, hStr.charAt(hi), sx, sy);
        sx += 4;
      }
      ic.fillRect(sx, sy + 1, 1, 1);
      ic.fillRect(sx, sy + 3, 1, 1);
      sx += 2;
      drawMiniDigit(ic, mStr.charAt(0), sx, sy);
      drawMiniDigit(ic, mStr.charAt(1), sx + 4, sy);
    }

    return liveIconCanvas;
  }

  function drawMiniDigit(ctx, ch, x, y) {
    var rows = MINI_DIGITS[ch];
    if (!rows) return;
    for (var r = 0; r < 5; r++) {
      var bits = rows[r];
      if (bits & 4) ctx.fillRect(x, y + r, 1, 1);
      if (bits & 2) ctx.fillRect(x + 1, y + r, 1, 1);
      if (bits & 1) ctx.fillRect(x + 2, y + r, 1, 1);
    }
  }

  // =========================================================================
  // 3. DIGITAL CLOCK BI-LEVEL / BITMAP / 7-SEG FONT RASTERIZER
  // =========================================================================

  function findFontDef(id) {
    for (var i = 0; i < FONT_FAMILIES.length; i++) {
      if (FONT_FAMILIES[i].id === id) return FONT_FAMILIES[i];
    }
    return FONT_FAMILIES[1];
  }

  function findStyleDef(id) {
    for (var i = 0; i < FONT_STYLES.length; i++) {
      if (FONT_STYLES[i].id === id) return FONT_STYLES[i];
    }
    return FONT_STYLES[2];
  }

  // 7-segment LCD vector drawer (pure integer rectangles, crisp at any window size)
  var LCD_MAP = {
    '0': 0x3f, '1': 0x06, '2': 0x5b, '3': 0x4f, '4': 0x66,
    '5': 0x6d, '6': 0x7d, '7': 0x07, '8': 0x7f, '9': 0x6f,
    'A': 0x77, 'P': 0x73, 'M': 0x37, '-': 0x40, '/': 0x52
  };

  function drawLcdString(ctx, str, boxX, boxY, boxW, boxH, color, italic) {
    if (!str) return;
    var units = 0;
    var i, ch;
    for (i = 0; i < str.length; i++) {
      ch = str.charAt(i);
      units += (ch === ':' || ch === ' ' || ch === '/') ? 0.55 : 1.0;
    }
    var maxCharH = Math.max(10, boxH - 6);
    var charW = Math.max(5, Math.min(Math.floor((boxW - 8) / Math.max(1, units * 1.22)), Math.floor(maxCharH * 0.56)));
    var charH = Math.max(9, Math.min(maxCharH, Math.round(charW * 1.78)));
    var gap = Math.max(2, Math.round(charW * 0.22));
    var thick = Math.max(1, Math.round(Math.min(charW, charH) * 0.16));

    var totalW = 0;
    for (i = 0; i < str.length; i++) {
      ch = str.charAt(i);
      var wItem = (ch === ':' || ch === ' ') ? Math.max(2, Math.round(charW * 0.45)) : charW;
      totalW += wItem + (i + 1 < str.length ? gap : 0);
    }

    var cx = boxX + ((boxW - totalW) >> 1);
    var cy = boxY + ((boxH - charH) >> 1);
    var midY = cy + (charH >> 1);
    var botY = cy + charH - thick;
    var halfH = (charH - thick) >> 1;
    var slant = italic ? Math.max(1, Math.round(charW * 0.12)) : 0;

    ctx.fillStyle = color;
    for (i = 0; i < str.length; i++) {
      ch = str.charAt(i).toUpperCase();
      if (ch === ' ') {
        cx += Math.max(2, Math.round(charW * 0.45)) + gap;
        continue;
      }
      if (ch === ':') {
        var cwCol = Math.max(2, Math.round(charW * 0.45));
        var dxCol = cx + ((cwCol - thick) >> 1);
        ctx.fillRect(dxCol + (slant >> 1), cy + Math.round(charH * 0.28), thick, thick);
        ctx.fillRect(dxCol, cy + Math.round(charH * 0.66), thick, thick);
        cx += cwCol + gap;
        continue;
      }
      if (ch === '/') {
        drawLineInt(ctx, cx + charW - 2, cy + 1, cx + 1, cy + charH - 2, color);
        if (thick > 1) drawLineInt(ctx, cx + charW - 1, cy + 1, cx + 2, cy + charH - 2, color);
        cx += charW + gap;
        continue;
      }
      var mask = LCD_MAP[ch] || 0;
      if (mask & 0x01) ctx.fillRect(cx + thick + slant, cy, charW - thick * 2, thick);
      if (mask & 0x02) ctx.fillRect(cx + charW - thick + slant, cy + thick, thick, halfH - thick);
      if (mask & 0x04) ctx.fillRect(cx + charW - thick, midY + (thick >> 1), thick, halfH - thick);
      if (mask & 0x08) ctx.fillRect(cx + thick, botY, charW - thick * 2, thick);
      if (mask & 0x10) ctx.fillRect(cx, midY + (thick >> 1), thick, halfH - thick);
      if (mask & 0x20) ctx.fillRect(cx + slant, cy + thick, thick, halfH - thick);
      if (mask & 0x40) ctx.fillRect(cx + thick + (slant >> 1), midY - (thick >> 1), charW - thick * 2, thick);
      if (ch === 'M') {
        var midX = cx + (charW >> 1);
        ctx.fillRect(midX, cy + thick, thick, halfH);
      }
      cx += charW + gap;
    }
  }

  function getBilevelTextSprite(str, fontDef, styleDef, pxSize, colorHex) {
    var key = [str, fontDef.id, styleDef.id, pxSize, colorHex].join('|');
    if (bilevelCache[key]) return bilevelCache[key];

    var G = window.GDI;
    var sprite;

    if (fontDef.kind === 'vgasys') {
      var tw = G.measureText(str, false) + (styleDef.bold ? str.length : 0) + (styleDef.italic ? 4 : 0);
      var rawCan = G.makeCanvas(Math.max(1, tw + 2), 16);
      var rctx = rawCan.getContext('2d');
      G.drawTextOn(rctx, str, 0, 0, colorHex, false);
      if (styleDef.bold) {
        G.drawTextOn(rctx, str, 1, 0, colorHex, false);
      }
      if (styleDef.italic) {
        var slCan = G.makeCanvas(rawCan.width + 4, 16);
        var slCtx = slCan.getContext('2d');
        for (var ry = 0; ry < 16; ry++) {
          var shift = Math.floor((15 - ry) / 4);
          slCtx.drawImage(rawCan, 0, ry, rawCan.width, 1, shift, ry, rawCan.width, 1);
        }
        sprite = slCan;
      } else {
        sprite = rawCan;
      }
    } else {
      if (!textScratch) {
        textScratch = G.makeCanvas(640, 200);
        textScratchCtx = textScratch.getContext('2d');
      }
      var fontSpec = (styleDef.italic ? 'italic ' : '') + (styleDef.bold ? 'bold ' : '') + pxSize + 'px ' + fontDef.css;
      textScratchCtx.font = fontSpec;
      var mWidth = Math.ceil(textScratchCtx.measureText(str).width) + Math.ceil(pxSize * 0.35) + 4;
      var mHeight = Math.ceil(pxSize * 1.28) + 4;
      if (textScratch.width < mWidth) textScratch.width = mWidth;
      if (textScratch.height < mHeight) textScratch.height = mHeight;

      textScratchCtx.clearRect(0, 0, mWidth, mHeight);
      textScratchCtx.font = fontSpec;
      textScratchCtx.textBaseline = 'middle';
      textScratchCtx.fillStyle = '#000000';
      textScratchCtx.fillText(str, 2, mHeight >> 1);

      var img = textScratchCtx.getImageData(0, 0, mWidth, mHeight);
      var d = img.data;
      var rCol = parseInt(colorHex.slice(1, 3), 16);
      var gCol = parseInt(colorHex.slice(3, 5), 16);
      var bCol = parseInt(colorHex.slice(5, 7), 16);

      var minX = mWidth, minY = mHeight, maxX = -1, maxY = -1;
      for (var y = 0; y < mHeight; y++) {
        for (var x = 0; x < mWidth; x++) {
          var off = (y * mWidth + x) * 4;
          if (d[off + 3] >= 116) {
            d[off] = rCol;
            d[off + 1] = gCol;
            d[off + 2] = bCol;
            d[off + 3] = 255;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          } else {
            d[off + 3] = 0;
          }
        }
      }

      if (maxX < minX) {
        sprite = G.makeCanvas(1, 1);
      } else {
        textScratchCtx.putImageData(img, 0, 0);
        var cw = maxX - minX + 1;
        var ch = maxY - minY + 1;
        sprite = G.makeCanvas(cw, ch);
        sprite.getContext('2d').drawImage(textScratch, minX, minY, cw, ch, 0, 0, cw, ch);
      }
    }

    if (bilevelCacheKeys.length > 36) {
      var oldest = bilevelCacheKeys.shift();
      delete bilevelCache[oldest];
    }
    bilevelCache[key] = sprite;
    bilevelCacheKeys.push(key);
    return sprite;
  }

  function drawScaledDigitalText(ctx, str, boxX, boxY, boxW, boxH, colorHex) {
    if (!str || boxW < 8 || boxH < 8) return;
    var fontDef = findFontDef(settings.fontFamily);
    var styleDef = findStyleDef(settings.fontStyle);

    if (fontDef.kind === 'lcd') {
      drawLcdString(ctx, str, boxX, boxY, boxW, boxH, colorHex, styleDef.italic);
      return;
    }

    if (fontDef.kind === 'vgasys') {
      var baseSpr = getBilevelTextSprite(str, fontDef, styleDef, 16, colorHex);
      var scale = Math.max(1, Math.min(Math.floor((boxW - 6) / Math.max(1, baseSpr.width)), Math.floor((boxH - 2) / 14)));
      var dw = baseSpr.width * scale;
      var dh = baseSpr.height * scale;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(baseSpr, 0, 0, baseSpr.width, baseSpr.height, boxX + ((boxW - dw) >> 1), boxY + ((boxH - dh) >> 1), dw, dh);
      return;
    }

    // Estimate fitting pixel height for bi-level TrueType
    var estPx = Math.max(11, Math.min(Math.floor(boxH * 0.78), Math.floor((boxW * 1.55) / Math.max(4, str.length))));
    var spr = getBilevelTextSprite(str, fontDef, styleDef, estPx, colorHex);
    if (spr.width > boxW - 8 && estPx > 11) {
      estPx = Math.max(11, Math.floor(estPx * ((boxW - 8) / spr.width)));
      spr = getBilevelTextSprite(str, fontDef, styleDef, estPx, colorHex);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, boxX + ((boxW - spr.width) >> 1), boxY + ((boxH - spr.height) >> 1));
  }

  // =========================================================================
  // 4. MAIN CLOCK CLIENT RENDERER (ANALOG & DIGITAL)
  // =========================================================================

  function drawClient(ctx, win, cr) {
    var G = window.GDI;
    ctx.fillStyle = G.COLORS.btnFace;
    ctx.fillRect(cr.x, cr.y, cr.w, cr.h);

    var now = new Date();

    if (settings.mode === 'analog') {
      var cx = cr.x + (cr.w >> 1);
      var cy = cr.y + (cr.h >> 1);
      var pad = Math.max(6, Math.min(12, Math.floor(Math.min(cr.w, cr.h) * 0.06)));
      var rx = Math.max(14, (cr.w >> 1) - pad);
      var ry = Math.max(14, (cr.h >> 1) - pad);
      var minR = Math.min(rx, ry);
      var hrBlock = Math.max(3, Math.min(7, Math.round(minR / 13)));

      // 60 dial perimeter markers
      for (var i = 0; i < 60; i++) {
        var ang = (i * Math.PI * 2) / 60 - Math.PI / 2;
        var mx = Math.round(cx + Math.cos(ang) * rx);
        var my = Math.round(cy + Math.sin(ang) * ry);

        if (i % 5 === 0) {
          var bx = mx - (hrBlock >> 1);
          var by = my - (hrBlock >> 1);
          ctx.fillStyle = '#008080';
          ctx.fillRect(bx, by, hrBlock, hrBlock);
          G.drawBevel(ctx, bx, by, hrBlock, hrBlock, 1, true, '#ffffff', '#000000');
        } else if (minR >= 34) {
          ctx.fillStyle = '#808080';
          ctx.fillRect(mx - 1, my - 1, 1, 1);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(mx, my, 1, 1);
        }
      }

      var hrs = now.getHours() % 12;
      var mins = now.getMinutes();
      var secs = now.getSeconds();

      var hourAngle = ((hrs + mins / 60) * Math.PI * 2) / 12 - Math.PI / 2;
      var minAngle = ((mins + secs / 60) * Math.PI * 2) / 60 - Math.PI / 2;

      drawFatHand(ctx, cx, cy, rx, ry, hourAngle, 0.58, 0.078, 0.15);
      drawFatHand(ctx, cx, cy, rx, ry, minAngle, 0.81, 0.056, 0.19);

      if (settings.showSeconds) {
        var secAngle = (secs * Math.PI * 2) / 60 - Math.PI / 2;
        var sx0 = Math.round(cx - Math.cos(secAngle) * rx * 0.12);
        var sy0 = Math.round(cy - Math.sin(secAngle) * ry * 0.12);
        var sx1 = Math.round(cx + Math.cos(secAngle) * rx * 0.83);
        var sy1 = Math.round(cy + Math.sin(secAngle) * ry * 0.83);
        drawLineInt(ctx, sx0, sy0, sx1, sy1, '#000000');
      }
      return;
    }

    // Digital Mode: classic Windows 3.11 sunken 3D readout panels
    var margin = Math.max(4, Math.min(10, Math.floor(Math.min(cr.w, cr.h) * 0.06)));
    var innerX = cr.x + margin;
    var innerY = cr.y + margin;
    var innerW = Math.max(20, cr.w - margin * 2);
    var innerH = Math.max(20, cr.h - margin * 2);

    var timeStr = formatDigitalTime(now, settings.showSeconds);

    if (settings.showDate && innerH >= 44) {
      var gapY = Math.max(4, Math.round(innerH * 0.05));
      var timeH = Math.max(18, Math.round((innerH - gapY) * 0.64));
      var dateH = Math.max(14, innerH - gapY - timeH);
      var dateY = innerY + timeH + gapY;

      G.drawBevel(ctx, innerX, innerY, innerW, timeH, 1, false, '#ffffff', '#808080');
      drawScaledDigitalText(ctx, timeStr, innerX + 2, innerY + 2, innerW - 4, timeH - 4, '#000000');

      var dateStr = formatShortDate(now);
      G.drawBevel(ctx, innerX, dateY, innerW, dateH, 1, false, '#ffffff', '#808080');
      drawScaledDigitalText(ctx, dateStr, innerX + 2, dateY + 2, innerW - 4, dateH - 4, '#000000');
    } else {
      G.drawBevel(ctx, innerX, innerY, innerW, innerH, 1, false, '#ffffff', '#808080');
      drawScaledDigitalText(ctx, timeStr, innerX + 2, innerY + 2, innerW - 4, innerH - 4, '#000000');
    }
  }

  // =========================================================================
  // 5. MENUS, SET FONT DIALOG, NO TITLE TOGGLE & INPUT
  // =========================================================================

  function toggleNoTitle() {
    var prevChromeH = settings.noTitle ? 8 : 46;
    settings.noTitle = !settings.noTitle;
    saveState();
    if (window.USER && window.USER.refreshWindowChrome) {
      window.USER.refreshWindowChrome('clock', prevChromeH);
    } else {
      requestRedraw();
    }
  }

  function openSetFontModal() {
    var G = window.GDI;
    var U = window.USER;
    var famIdx = 0;
    var styIdx = 0;
    var i;
    for (i = 0; i < FONT_FAMILIES.length; i++) {
      if (FONT_FAMILIES[i].id === settings.fontFamily) { famIdx = i; break; }
    }
    for (i = 0; i < FONT_STYLES.length; i++) {
      if (FONT_STYLES[i].id === settings.fontStyle) { styIdx = i; break; }
    }

    U.openModal({
      kind: 'clock_font',
      ownerId: 'clock',
      caption: 'Font',
      w: 344,
      h: 214,
      famIdx: famIdx,
      styIdx: styIdx,
      pressedBtn: null,
      draw: function (c, cl) {
        G.drawTextOn(c, '&Font:', cl.cx + 12, cl.cy + 8, G.COLORS.black, true);
        var fBox = { x: cl.cx + 12, y: cl.cy + 26, w: 132, h: 92 };
        G.drawBox(c, fBox.x, fBox.y, fBox.w, fBox.h, G.COLORS.black);
        this._famRows = [];
        for (var fi = 0; fi < FONT_FAMILIES.length; fi++) {
          var fr = { x: fBox.x + 1, y: fBox.y + 1 + fi * 18, w: fBox.w - 2, h: 18, idx: fi };
          this._famRows.push(fr);
          var fSel = fi === this.famIdx;
          if (fSel) {
            c.fillStyle = G.COLORS.activeCaption;
            c.fillRect(fr.x, fr.y, fr.w, fr.h);
          }
          G.drawTextOn(c, FONT_FAMILIES[fi].label, fr.x + 5, fr.y + 1, fSel ? G.COLORS.white : G.COLORS.black, false);
        }

        G.drawTextOn(c, 'Font St&yle:', cl.cx + 154, cl.cy + 8, G.COLORS.black, true);
        var sBox = { x: cl.cx + 154, y: cl.cy + 26, w: 94, h: 74 };
        G.drawBox(c, sBox.x, sBox.y, sBox.w, sBox.h, G.COLORS.black);
        this._styRows = [];
        for (var si = 0; si < FONT_STYLES.length; si++) {
          var sr = { x: sBox.x + 1, y: sBox.y + 1 + si * 18, w: sBox.w - 2, h: 18, idx: si };
          this._styRows.push(sr);
          var sSel = si === this.styIdx;
          if (sSel) {
            c.fillStyle = G.COLORS.activeCaption;
            c.fillRect(sr.x, sr.y, sr.w, sr.h);
          }
          G.drawTextOn(c, FONT_STYLES[si].label, sr.x + 5, sr.y + 1, sSel ? G.COLORS.white : G.COLORS.black, false);
        }

        // Sample GroupBox
        G.drawGroupBox(c, cl.cx + 12, cl.cy + 124, 236, 54, 'Sample', G.COLORS.white);
        var prevFam = settings.fontFamily;
        var prevSty = settings.fontStyle;
        settings.fontFamily = FONT_FAMILIES[this.famIdx].id;
        settings.fontStyle = FONT_STYLES[this.styIdx].id;
        drawScaledDigitalText(c, '12:00:00 PM', cl.cx + 20, cl.cy + 138, 220, 34, '#000000');
        settings.fontFamily = prevFam;
        settings.fontStyle = prevSty;

        var okRect = { x: cl.cx + cl.cw - 78, y: cl.cy + 14, w: 68, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 78, y: cl.cy + 44, w: 68, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        this._L = { okRect: okRect, canRect: canRect };
      },
      commit: function () {
        settings.fontFamily = FONT_FAMILIES[this.famIdx].id;
        settings.fontStyle = FONT_STYLES[this.styIdx].id;
        saveState();
        U.closeModal();
        requestRedraw();
      },
      onDown: function (px, py) {
        var k;
        if (this._famRows) {
          for (k = 0; k < this._famRows.length; k++) {
            if (U.ptInRect(px, py, this._famRows[k])) {
              this.famIdx = k;
              requestRedraw();
              return;
            }
          }
        }
        if (this._styRows) {
          for (k = 0; k < this._styRows.length; k++) {
            if (U.ptInRect(px, py, this._styRows[k])) {
              this.styIdx = k;
              requestRedraw();
              return;
            }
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
        if (code === 13) { e.preventDefault(); this.commit(); }
        else if (code === 38) { e.preventDefault(); this.famIdx = (this.famIdx - 1 + FONT_FAMILIES.length) % FONT_FAMILIES.length; requestRedraw(); }
        else if (code === 40) { e.preventDefault(); this.famIdx = (this.famIdx + 1) % FONT_FAMILIES.length; requestRedraw(); }
      }
    });
  }

  function openHelp(topic) {
    window.USER.openWinHelpModal({
      ownerId: 'clock',
      caption: 'Clock Help',
      initialTopic: topic || 'contents',
      topics: HELP_TOPICS
    });
  }

  function getMenus() {
    return [
      { id: 'settings', label: '&Settings' }
    ];
  }

  function getMenuItems(win, menuId) {
    if (menuId === 'settings') {
      return [
        { id: 'analog', label: '&Analog', accel: '', enabled: true, checked: settings.mode === 'analog' },
        { id: 'digital', label: '&Digital', accel: '', enabled: true, checked: settings.mode === 'digital' },
        { sep: true },
        { id: 'setfont', label: 'Set &Font...', accel: '', enabled: settings.mode === 'digital' },
        { id: 'notitle', label: 'No &Title', accel: '', enabled: true, checked: settings.noTitle },
        { sep: true },
        { id: 'seconds', label: '&Seconds', accel: '', enabled: true, checked: settings.showSeconds },
        { id: 'date', label: 'Da&te', accel: '', enabled: true, checked: settings.showDate },
        { sep: true },
        { id: 'about', label: '&About Clock...', accel: '', enabled: true }
      ];
    }
    return [];
  }

  function onMenuCommand(win, cmdId) {
    switch (cmdId) {
      case 'analog':
        settings.mode = 'analog';
        liveIconKey = '';
        saveState();
        window.USER.refreshFavicon('clock');
        break;
      case 'digital':
        settings.mode = 'digital';
        liveIconKey = '';
        saveState();
        window.USER.refreshFavicon('clock');
        break;
      case 'setfont':
        if (settings.mode === 'digital') openSetFontModal();
        break;
      case 'notitle':
        toggleNoTitle();
        break;
      case 'seconds':
        settings.showSeconds = !settings.showSeconds;
        saveState();
        break;
      case 'date':
        settings.showDate = !settings.showDate;
        saveState();
        break;
      case 'about':
        window.USER.openAboutModal({
          ownerId: 'clock',
          caption: 'About Clock',
          icon: window.GDI.icons.clock,
          lines: [
            'Microsoft Windows Clock',
            'Version 3.11',
            'Copyright (c) 1985-1993 Microsoft Corp.',
            ''
          ]
        });
        break;
    }
    requestRedraw();
  }

  function onPointerDown(win, localPt, screenPt, button, modifiers, isTouch, rawScreenPt) {
    if (button !== 0) return;
    var rx = rawScreenPt ? rawScreenPt.x : screenPt.x;
    var ry = rawScreenPt ? rawScreenPt.y : screenPt.y;
    var now = Date.now();
    if (now - lastTapTime < 380 && Math.abs(rx - lastTapX) < 18 && Math.abs(ry - lastTapY) < 18) {
      lastTapTime = 0;
      toggleNoTitle();
      return;
    }
    lastTapTime = now;
    lastTapX = rx;
    lastTapY = ry;

    // In No Title mode, dragging the clock face moves the window across the desktop
    if (settings.noTitle && !win.maximized && window.USER && window.USER.startWindowMove) {
      window.USER.startWindowMove('clock', rx, ry);
    }
  }

  function onKeyDown(win, e, code) {
    if (code === 112) {
      e.preventDefault();
      openHelp('contents');
      return true;
    }
    if (settings.noTitle && (code === 27 || code === 13 || code === 32)) {
      e.preventDefault();
      toggleNoTitle();
      return true;
    }
    return false;
  }

  function onTick(win) {
    if (win.closed) return;
    var now = new Date();
    var sec = now.getSeconds();
    if (sec !== lastTickSec) {
      lastTickSec = sec;
      if (win.minimized) {
        // Redraw minimized desktop icon whenever minute (or mode) updates
        var prevKey = liveIconKey;
        getLiveMinimizedIcon();
        if (liveIconKey !== prevKey) {
          requestRedraw();
        }
      } else {
        window.USER.refreshFavicon('clock');
        requestRedraw();
      }
    }
  }

  function init() {
    loadState();

    window.USER.registerWindow({
      id: 'clock',
      title: 'Clock',
      getTitle: function () {
        if (settings.mode === 'analog' && settings.showDate) {
          return 'Clock - ' + formatShortDate(new Date());
        }
        return 'Clock';
      },
      iconKey: 'clock',
      getIcon: function () {
        return getLiveMinimizedIcon();
      },
      isNoChrome: function () {
        return settings.noTitle;
      },
      canAlwaysOnTop: true,
      alwaysOnTop: false,
      x: 410,
      y: 120,
      w: 204,
      h: settings.noTitle ? 182 : 220,
      minW: 112,
      minH: 116,
      resizable: true,
      maximizable: true,
      minimizable: true,
      closed: true,
      getMenus: getMenus,
      getMenuItems: getMenuItems,
      onMenuCommand: onMenuCommand,
      drawClient: drawClient,
      onPointerDown: onPointerDown,
      onKeyDown: onKeyDown,
      onTick: onTick,
      saveAppState: saveState
    });
  }

  window.CLOCK = {
    init: init,
    openHelp: openHelp
  };
})();
