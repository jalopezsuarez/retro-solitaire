/*
 * Windows 3.11 Notepad (NOTEPAD.EXE)
 * Pixel-perfect clone of Windows 3.11 Notepad:
 * VGASYS.FON multi-line editor, I-beam selection, Word Wrap, Undo/Cut/Copy/Paste/Delete,
 * Time/Date (F5), .LOG auto-timestamp, Find & Find Next (F3), Page Setup, and C:\WINDOWS file dialogs.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var STATE_KEY = 'win311_notepad_state_v1';
  var FS_KEY = 'win311_notepad_fs_v1';
  var LINE_H = 16;
  var PAD_X = 4;
  var PAD_Y = 2;
  var TAB_SPACES = '    ';

  var DEFAULT_FILES = {
    'README.TXT': [
      'Microsoft Windows Version 3.11',
      '==============================',
      '',
      'Welcome to the Windows 3.11 Desktop Environment!',
      '',
      'Included Applications:',
      '  - Program Manager (PROGMAN.EXE)',
      '  - Solitaire       (SOL.EXE)',
      '  - Minesweeper     (WINMINE.EXE)',
      '  - Bang! Bang!     (BANGBANG.EXE)',
      '  - Notepad         (NOTEPAD.EXE)',
      '  - Calculator      (CALC.EXE)',
      '  - Paintbrush      (PBRUSH.EXE)',
      '  - Clock           (CLOCK.EXE)',
      '  - Task List       (TASKMAN.EXE - Ctrl+Esc)',
      '',
      'Tip: Toggle Zoom 2x above About in any app menu to scale that',
      'application independently! Press F5 in Notepad for Time/Date.'
    ].join('\n'),
    'WIN.INI': [
      '[windows]',
      'load=',
      'run=',
      'Beep=yes',
      'Spooler=yes',
      'BorderWidth=3',
      'CursorBlinkRate=530',
      'DoubleClickSpeed=452',
      '',
      '[Desktop]',
      'Pattern=(None)',
      'Wallpaper=(None)',
      'GridGranularity=0',
      'IconSpacing=75',
      '',
      '[SciCalc]',
      'layout=1'
    ].join('\n'),
    'SYSTEM.INI': [
      '[boot]',
      'shell=progman.exe',
      'system.drv=system.drv',
      'drivers=mmsystem.dll',
      'user.exe=user.exe',
      'gdi.exe=gdi.exe',
      'sound.drv=mmsound.drv',
      'comm.drv=comm.drv',
      ' mouse.drv=mouse.drv',
      'keyboard.drv=keyboard.drv',
      'display.drv=vga.drv',
      '',
      '[386Enh]',
      'display=*vddvga'
    ].join('\n'),
    'TIMELOG.TXT': '.LOG\n'
  };

  var virtualFs = {};

  var doc = {
    fileName: '', // '' => '(untitled)'
    text: '',
    selStart: 0,
    selEnd: 0,
    preferredX: -1,
    scrollTop: 0,
    scrollX: 0,
    wordWrap: false,
    dirty: false,
    undoSnap: null
  };

  var pageSetup = {
    header: '&f',
    footer: 'Page &p',
    left: '0.75',
    right: '0.75',
    top: '1',
    bottom: '1'
  };

  var findState = {
    query: '',
    matchCase: false,
    dir: 'down' // 'up' | 'down'
  };

  // Layout cache updated every drawClient
  var view = {
    clientRect: { x: 0, y: 0, w: 380, h: 210 },
    textRect: { x: 0, y: 0, w: 360, h: 190 },
    vBar: null,
    hBar: null,
    lines: [], // [{ start, end, str, width }]
    maxLineW: 0,
    visibleRows: 10,
    maxScrollTop: 0,
    maxScrollX: 0
  };

  // Pointer interaction state
  var dragMode = null; // null | 'select' | 'vthumb' | 'hthumb' | 'vbtn' | 'hbtn'
  var sbPress = { axis: null, part: null, startPos: 0, startVal: 0 };
  var lastTextClick = { time: 0, idx: -1 };

  var HELP_TOPICS = {
    contents: {
      heading: 'Notepad Help Index',
      rows: [
        'Notepad is a text editor for creating and editing',
        'ASCII text files (.TXT and .INI).',
        '',
        { label: 'Editing & Selecting Text', link: 'editing' },
        { label: 'Searching for Text (Find & F3)', link: 'searching' },
        { label: 'Using Time/Date & .LOG Files', link: 'timelog' },
        { label: 'Keyboard Shortcuts', link: 'keys' },
        { label: 'How to Use Help', link: 'howto' }
      ]
    },
    search: {
      heading: 'Search Notepad Help:',
      rows: [
        'Select a topic below to view instructions:',
        '',
        { label: 'Cut, Copy, Paste & Undo', link: 'editing' },
        { label: 'Word Wrap', link: 'editing' },
        { label: 'Find & Find Next (F3)', link: 'searching' },
        { label: 'Automatic .LOG Time Stamps', link: 'timelog' },
        { label: 'Keyboard Shortcuts', link: 'keys' }
      ]
    },
    editing: {
      heading: 'Editing & Word Wrap',
      rows: [
        '- Drag across text with the I-beam cursor or hold',
        '  Shift with Arrow/Home/End keys to select text.',
        '- Double-click a word to select the entire word.',
        '- Check Word Wrap on the Edit menu to wrap long',
        '  lines automatically within the Notepad window.',
        '',
        { label: 'Back to Notepad Help Index', link: 'contents' }
      ]
    },
    searching: {
      heading: 'Searching for Text',
      rows: [
        '1. Choose Find from the Search menu.',
        '2. Type the text to find, choose Match Case or',
        '   Up/Down direction, and click Find Next.',
        '3. Press F3 at any time to repeat the search.',
        '',
        { label: 'Back to Notepad Help Index', link: 'contents' }
      ]
    },
    timelog: {
      heading: 'Time/Date & .LOG Files',
      rows: [
        '- Press F5 (or Edit -> Time/Date) to insert the',
        '  current time and date at the insertion point.',
        '- Type .LOG in uppercase at the very top-left of',
        '  a file: every time Notepad opens that file, it',
        '  automatically appends the current time & date!',
        '',
        { label: 'Back to Notepad Help Index', link: 'contents' }
      ]
    },
    keys: {
      heading: 'Notepad Keyboard Shortcuts',
      rows: [
        'Ctrl+Z: Undo            F5: Insert Time/Date',
        'Ctrl+X: Cut             F3: Find Next',
        'Ctrl+C: Copy            Del: Delete selection',
        'Ctrl+V: Paste           Ctrl+Home/End: Top/Bottom',
        '',
        { label: 'Back to Notepad Help Index', link: 'contents' }
      ]
    },
    howto: {
      heading: 'How to Use Help',
      rows: [
        'Click any green underlined topic to jump to it.',
        'Use Back to return to the previous topic, or',
        'Contents for the Notepad Help Index.',
        '',
        { label: 'Return to Notepad Help Index', link: 'contents' }
      ]
    }
  };

  function requestRedraw() {
    if (window.USER) window.USER.requestRedraw();
  }

  function resetCaret() {
    if (window.USER && window.USER.resetCaretBlink) {
      window.USER.resetCaretBlink();
    }
  }

  function formatWin31TimeDate() {
    var d = new Date();
    var hrs = d.getHours();
    var ampm = hrs >= 12 ? 'PM' : 'AM';
    var h12 = hrs % 12;
    if (h12 === 0) h12 = 12;
    var mins = d.getMinutes();
    var minStr = mins < 10 ? ('0' + mins) : String(mins);
    return h12 + ':' + minStr + ' ' + ampm + ' ' + (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear();
  }

  // =========================================================================
  // 1. PERSISTENCE & VIRTUAL C:\WINDOWS FILESYSTEM
  // =========================================================================

  function loadFs() {
    virtualFs = {};
    var k;
    for (k in DEFAULT_FILES) {
      if (DEFAULT_FILES.hasOwnProperty(k)) {
        virtualFs[k] = DEFAULT_FILES[k];
      }
    }
    try {
      var raw = window.localStorage.getItem(FS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (k in parsed) {
            if (parsed.hasOwnProperty(k) && typeof parsed[k] === 'string') {
              virtualFs[k.toUpperCase()] = parsed[k];
            }
          }
        }
      }
    } catch (e) {}
  }

  function saveFs() {
    try {
      window.localStorage.setItem(FS_KEY, JSON.stringify(virtualFs));
    } catch (e) {}
  }

  function saveAppState() {
    try {
      var payload = {
        v: 1,
        fileName: doc.fileName,
        text: doc.text,
        wordWrap: doc.wordWrap,
        dirty: doc.dirty,
        pageSetup: pageSetup
      };
      window.localStorage.setItem(STATE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function loadAppState() {
    try {
      var raw = window.localStorage.getItem(STATE_KEY);
      if (!raw) return false;
      var p = JSON.parse(raw);
      if (!p || p.v !== 1) return false;
      doc.fileName = typeof p.fileName === 'string' ? p.fileName : '';
      doc.text = typeof p.text === 'string' ? p.text : '';
      doc.wordWrap = !!p.wordWrap;
      doc.dirty = !!p.dirty;
      doc.selStart = 0;
      doc.selEnd = 0;
      doc.scrollTop = 0;
      doc.scrollX = 0;
      if (p.pageSetup) {
        pageSetup.header = p.pageSetup.header || '&f';
        pageSetup.footer = p.pageSetup.footer || 'Page &p';
        pageSetup.left = p.pageSetup.left || '0.75';
        pageSetup.right = p.pageSetup.right || '0.75';
        pageSetup.top = p.pageSetup.top || '1';
        pageSetup.bottom = p.pageSetup.bottom || '1';
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 2. LINE LAYOUT, MEASUREMENT & CARET NAVIGATION
  // =========================================================================

  function expandTabsForRender(str) {
    if (str.indexOf('\t') === -1) return str;
    return str.replace(/\t/g, TAB_SPACES);
  }

  function measureSubstr(str) {
    if (!str) return 0;
    return window.GDI.measureText(expandTabsForRender(str), false);
  }

  function computeVisualLines(maxWrapW) {
    var text = doc.text;
    var out = [];
    var len = text.length;
    var pos = 0;

    while (pos <= len) {
      var nl = text.indexOf('\n', pos);
      var paraEnd = nl === -1 ? len : nl;
      var para = text.slice(pos, paraEnd);

      if (!doc.wordWrap || para.length === 0 || maxWrapW < 32) {
        out.push({
          start: pos,
          end: paraEnd,
          str: para,
          width: measureSubstr(para)
        });
      } else {
        var subStart = 0;
        while (subStart < para.length) {
          var bestEnd = subStart + 1;
          var lastSpaceEnd = -1;
          for (var i = subStart + 1; i <= para.length; i++) {
            var sub = para.slice(subStart, i);
            var w = measureSubstr(sub);
            if (para.charAt(i - 1) === ' ') {
              lastSpaceEnd = i;
            }
            if (w > maxWrapW && i > subStart + 1) {
              bestEnd = lastSpaceEnd > subStart ? lastSpaceEnd : (i - 1);
              break;
            }
            bestEnd = i;
          }
          var seg = para.slice(subStart, bestEnd);
          out.push({
            start: pos + subStart,
            end: pos + bestEnd,
            str: seg,
            width: measureSubstr(seg)
          });
          subStart = bestEnd;
        }
      }

      if (nl === -1) break;
      pos = nl + 1;
      if (pos === len) {
        out.push({ start: len, end: len, str: '', width: 0 });
        break;
      }
    }

    if (out.length === 0) {
      out.push({ start: 0, end: 0, str: '', width: 0 });
    }
    return out;
  }

  function notepadZoom() {
    return (window.USER && window.USER.isWindowZoomed && window.USER.isWindowZoomed('notepad')) ? 2 : 1;
  }

  function rebuildLayout(cr) {
    var G = window.GDI;
    var S = notepadZoom();
    view.clientRect = { x: cr.x, y: cr.y, w: cr.w, h: cr.h };
    var showHBar = !doc.wordWrap;
    var textW = Math.max(24, cr.w - 16);
    var textH = Math.max(16, cr.h - (showHBar ? 16 : 0));
    var logW = Math.max(16, Math.floor(textW / S));
    var logH = Math.max(16, Math.floor(textH / S));

    view.zoom = S;
    view.logTextW = logW;
    view.logTextH = logH;
    view.textRect = { x: cr.x, y: cr.y, w: textW, h: textH };
    var wrapW = Math.max(24, logW - PAD_X * 2 - 4);
    view.lines = computeVisualLines(wrapW);

    var maxW = 0;
    for (var i = 0; i < view.lines.length; i++) {
      if (view.lines[i].width > maxW) maxW = view.lines[i].width;
    }
    view.maxLineW = maxW;
    view.visibleRows = Math.max(1, Math.floor((logH - PAD_Y) / LINE_H));
    view.maxScrollTop = Math.max(0, view.lines.length - view.visibleRows);
    view.maxScrollX = showHBar ? Math.max(0, maxW + PAD_X * 2 + 12 - logW) : 0;

    if (doc.scrollTop > view.maxScrollTop) doc.scrollTop = view.maxScrollTop;
    if (doc.scrollTop < 0) doc.scrollTop = 0;
    if (doc.scrollX > view.maxScrollX) doc.scrollX = view.maxScrollX;
    if (doc.scrollX < 0) doc.scrollX = 0;

    view.vBar = G.computeScrollBarParts(
      cr.x + cr.w - 16,
      cr.y - 1,
      textH + (showHBar ? 2 : 1),
      true,
      doc.scrollTop,
      view.maxScrollTop,
      false
    );
    view.hBar = showHBar
      ? G.computeScrollBarParts(
          cr.x - 1,
          cr.y + cr.h - 16,
          textW + 2,
          false,
          doc.scrollX,
          view.maxScrollX,
          false
        )
      : null;
  }

  function findLineColForIndex(idx) {
    var lines = view.lines;
    if (!lines || lines.length === 0) return { row: 0, xPx: 0 };
    var clamped = Math.max(0, Math.min(doc.text.length, idx));
    for (var r = 0; r < lines.length; r++) {
      var ln = lines[r];
      var isLast = r === lines.length - 1;
      if (clamped >= ln.start && (clamped < ln.end || isLast || doc.text.charAt(ln.end) === '\n' && clamped === ln.end)) {
        var prefix = doc.text.slice(ln.start, clamped);
        return { row: r, xPx: measureSubstr(prefix) };
      }
    }
    var last = lines[lines.length - 1];
    return { row: lines.length - 1, xPx: measureSubstr(doc.text.slice(last.start, clamped)) };
  }

  function indexFromVisualPoint(px, py) {
    var tr = view.textRect;
    var S = view.zoom || 1;
    var lines = view.lines;
    if (!lines || lines.length === 0) return 0;
    var lx = Math.floor((px - tr.x) / S);
    var ly = Math.floor((py - tr.y) / S);
    var relRow = Math.floor((ly - PAD_Y) / LINE_H);
    var r = Math.max(0, Math.min(lines.length - 1, doc.scrollTop + relRow));
    var ln = lines[r];
    var targetX = (lx - PAD_X) + doc.scrollX;
    if (targetX <= 0) return ln.start;

    var bestIdx = ln.start;
    var prevW = 0;
    for (var i = ln.start + 1; i <= ln.end; i++) {
      var curW = measureSubstr(doc.text.slice(ln.start, i));
      if (targetX < (prevW + curW) * 0.5) {
        return bestIdx;
      }
      bestIdx = i;
      prevW = curW;
    }
    return bestIdx;
  }

  function indexAtRowAndTargetX(row, targetX) {
    var lines = view.lines;
    var r = Math.max(0, Math.min(lines.length - 1, row));
    var ln = lines[r];
    if (targetX <= 0) return ln.start;
    var bestIdx = ln.start;
    var prevW = 0;
    for (var i = ln.start + 1; i <= ln.end; i++) {
      var curW = measureSubstr(doc.text.slice(ln.start, i));
      if (targetX < (prevW + curW) * 0.5) {
        return bestIdx;
      }
      bestIdx = i;
      prevW = curW;
    }
    return bestIdx;
  }

  function ensureCaretVisible() {
    rebuildLayout(view.clientRect);
    var pos = findLineColForIndex(doc.selEnd);
    if (pos.row < doc.scrollTop) {
      doc.scrollTop = pos.row;
    } else if (pos.row >= doc.scrollTop + view.visibleRows) {
      doc.scrollTop = Math.max(0, pos.row - view.visibleRows + 1);
    }

    if (!doc.wordWrap) {
      var availW = Math.max(24, (view.logTextW || view.textRect.w) - PAD_X * 2 - 4);
      if (pos.xPx < doc.scrollX) {
        doc.scrollX = Math.max(0, pos.xPx - 16);
      } else if (pos.xPx > doc.scrollX + availW) {
        doc.scrollX = Math.min(view.maxScrollX, pos.xPx - availW + 16);
      }
    } else {
      doc.scrollX = 0;
    }
  }

  // =========================================================================
  // 3. EDITING OPERATIONS (UNDO, REPLACE, CLIPBOARD, .LOG)
  // =========================================================================

  function getOrderedSel() {
    var a = doc.selStart;
    var b = doc.selEnd;
    return a <= b ? { start: a, end: b } : { start: b, end: a };
  }

  function hasSelection() {
    return doc.selStart !== doc.selEnd;
  }

  function recordUndo() {
    doc.undoSnap = {
      text: doc.text,
      selStart: doc.selStart,
      selEnd: doc.selEnd
    };
  }

  function performUndo() {
    if (!doc.undoSnap) return;
    var cur = {
      text: doc.text,
      selStart: doc.selStart,
      selEnd: doc.selEnd
    };
    doc.text = doc.undoSnap.text;
    doc.selStart = doc.undoSnap.selStart;
    doc.selEnd = doc.undoSnap.selEnd;
    doc.undoSnap = cur;
    doc.preferredX = -1;
    doc.dirty = true;
    ensureCaretVisible();
    resetCaret();
    saveAppState();
    requestRedraw();
  }

  function replaceSelection(insertStr) {
    recordUndo();
    var sel = getOrderedSel();
    doc.text = doc.text.slice(0, sel.start) + insertStr + doc.text.slice(sel.end);
    var caret = sel.start + insertStr.length;
    doc.selStart = caret;
    doc.selEnd = caret;
    doc.preferredX = -1;
    doc.dirty = true;
    ensureCaretVisible();
    resetCaret();
    saveAppState();
    requestRedraw();
  }

  function applyDotLogIfPresent() {
    if (doc.text.slice(0, 4) === '.LOG' && (doc.text.length === 4 || doc.text.charAt(4) === '\n' || doc.text.charAt(4) === '\r')) {
      var prefix = doc.text.length > 0 && doc.text.charAt(doc.text.length - 1) !== '\n' ? '\n' : '';
      doc.text = doc.text + prefix + formatWin31TimeDate() + '\n';
      doc.selStart = doc.text.length;
      doc.selEnd = doc.text.length;
      doc.dirty = true;
    }
  }

  function copySelection() {
    if (!hasSelection()) return;
    var sel = getOrderedSel();
    var sub = doc.text.slice(sel.start, sel.end);
    if (window.USER && window.USER.setClipboardText) {
      window.USER.setClipboardText(sub);
    }
  }

  function cutSelection() {
    if (!hasSelection()) return;
    copySelection();
    replaceSelection('');
  }

  function pasteClipboard() {
    var clip = (window.USER && window.USER.getClipboardText) ? window.USER.getClipboardText() : '';
    if (!clip) return;
    var clean = clip.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    replaceSelection(clean);
  }

  // =========================================================================
  // 4. FILE & SEARCH DIALOGS (NEW, OPEN, SAVE, SAVE AS, FIND, PAGE SETUP)
  // =========================================================================

  function confirmSaveIfDirty(onProceed) {
    if (!doc.dirty) {
      onProceed();
      return;
    }
    var nameLabel = doc.fileName || '(untitled)';
    window.USER.openMessageBox({
      ownerId: 'notepad',
      caption: 'Notepad',
      icon: window.GDI.icons.exclamation,
      lines: [
        'The text in the ' + nameLabel + ' file has changed.',
        '',
        'Do you want to save the changes?'
      ],
      buttons: [
        { id: 'yes', label: '&Yes' },
        { id: 'no', label: '&No' },
        { id: 'cancel', label: 'Cancel' }
      ],
      onResult: function (res) {
        if (res === 'yes') {
          saveFile(false, onProceed);
        } else if (res === 'no') {
          onProceed();
        }
      }
    });
  }

  function startNewDocument() {
    doc.fileName = '';
    doc.text = '';
    doc.selStart = 0;
    doc.selEnd = 0;
    doc.preferredX = -1;
    doc.scrollTop = 0;
    doc.scrollX = 0;
    doc.dirty = false;
    doc.undoSnap = null;
    saveAppState();
    resetCaret();
    requestRedraw();
  }

  function openNamedFile(rawName) {
    var clean = String(rawName || '').replace(/^\s+|\s+$/g, '');
    clean = clean.replace(/^[a-z]:\\([^\\]+\\)*/i, '').toUpperCase();
    if (!clean) return false;
    if (clean.indexOf('.') === -1) clean += '.TXT';

    if (!virtualFs.hasOwnProperty(clean)) {
      window.USER.openMessageBox({
        ownerId: 'notepad',
        caption: 'Notepad',
        icon: window.GDI.icons.exclamation,
        lines: [
          'Cannot find the ' + clean + ' file.',
          '',
          'Do you want to create a new file?'
        ],
        buttons: [
          { id: 'yes', label: '&Yes' },
          { id: 'no', label: '&No' }
        ],
        onResult: function (res) {
          if (res === 'yes') {
            doc.fileName = clean;
            doc.text = '';
            doc.selStart = 0;
            doc.selEnd = 0;
            doc.scrollTop = 0;
            doc.scrollX = 0;
            doc.dirty = false;
            doc.undoSnap = null;
            virtualFs[clean] = '';
            saveFs();
            saveAppState();
            requestRedraw();
          }
        }
      });
      return false;
    }

    doc.fileName = clean;
    doc.text = virtualFs[clean];
    doc.selStart = 0;
    doc.selEnd = 0;
    doc.preferredX = -1;
    doc.scrollTop = 0;
    doc.scrollX = 0;
    doc.dirty = false;
    doc.undoSnap = null;
    applyDotLogIfPresent();
    ensureCaretVisible();
    saveAppState();
    resetCaret();
    requestRedraw();
    return true;
  }

  function openFileDialog(isSaveAs, afterSaveCb) {
    var G = window.GDI;
    var U = window.USER;
    var files = Object.keys(virtualFs).sort();
    var initialName = isSaveAs ? (doc.fileName || 'UNTITLED.TXT') : '*.TXT';
    var selIdx = files.indexOf(doc.fileName);

    U.openModal({
      kind: isSaveAs ? 'notepad_saveas' : 'notepad_open',
      ownerId: 'notepad',
      caption: isSaveAs ? 'Save As' : 'Open',
      w: 332,
      h: 204,
      fileName: initialName,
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
          G.drawTextOn(c, this.files[fi].toLowerCase(), rr.x + 6, rr.y + 1, sel ? G.COLORS.white : G.COLORS.black, false);
        }

        var okRect = { x: cl.cx + cl.cw - 88, y: cl.cy + 12, w: 76, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 88, y: cl.cy + 42, w: 76, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', false, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);

        this._L = { eRect: eRect, lRect: lRect, okRect: okRect, canRect: canRect };
      },
      getEditField: function () {
        return U.editField(this, 'fileName', 24, this._L && this._L.eRect);
      },
      commit: function () {
        var chosen = this.fileName.replace(/^\s+|\s+$/g, '');
        if (!chosen || chosen.indexOf('*') !== -1) {
          if (this.files[this.selectedIdx]) {
            chosen = this.files[this.selectedIdx];
          } else {
            return;
          }
        }
        chosen = chosen.replace(/^[a-z]:\\([^\\]+\\)*/i, '').toUpperCase();
        if (chosen.indexOf('.') === -1) chosen += '.TXT';
        U.closeModal();

        if (isSaveAs) {
          doc.fileName = chosen;
          virtualFs[chosen] = doc.text;
          doc.dirty = false;
          saveFs();
          saveAppState();
          requestRedraw();
          if (afterSaveCb) afterSaveCb();
        } else {
          openNamedFile(chosen);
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
        if (this._rows) {
          for (var i = 0; i < this._rows.length; i++) {
            if (U.ptInRect(px, py, this._rows[i])) {
              var idx = this._rows[i].idx;
              var now = Date.now();
              this.selectedIdx = idx;
              this.fileName = this.files[idx].toLowerCase();
              this.selectAll = true;
              if (now - this.lastClickTime < 380) {
                this.commit();
                return;
              }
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
        var L = this._L;
        if (pb && L) {
          if (pb === 'ok' && U.ptInRect(px, py, L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.canRect)) { U.closeModal(); return; }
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
          return;
        }
        if (code === 40 && this.files.length > 0) {
          e.preventDefault();
          this.selectedIdx = Math.min(this.files.length - 1, this.selectedIdx + 1);
          if (this.selectedIdx >= this.scrollIdx + 5) this.scrollIdx = this.selectedIdx - 4;
          this.fileName = this.files[this.selectedIdx].toLowerCase();
          this.selectAll = true;
          requestRedraw();
          return;
        }
        if (code === 8) {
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

  function saveFile(forceSaveAs, afterSaveCb) {
    if (forceSaveAs || !doc.fileName) {
      openFileDialog(true, afterSaveCb);
      return;
    }
    virtualFs[doc.fileName] = doc.text;
    doc.dirty = false;
    saveFs();
    saveAppState();
    requestRedraw();
    if (afterSaveCb) afterSaveCb();
  }

  function executeFindNext() {
    var q = findState.query;
    if (!q) {
      openFindDialog();
      return;
    }
    var hay = findState.matchCase ? doc.text : doc.text.toLowerCase();
    var needle = findState.matchCase ? q : q.toLowerCase();
    var sel = getOrderedSel();
    var found = -1;

    if (findState.dir === 'down') {
      var from = hasSelection() ? sel.start + 1 : sel.end;
      found = hay.indexOf(needle, from);
    } else {
      var before = sel.start - 1;
      if (before >= 0) {
        found = hay.lastIndexOf(needle, before);
      }
    }

    if (found === -1) {
      window.USER.openMessageBox({
        ownerId: 'notepad',
        caption: 'Notepad',
        icon: window.GDI.icons.info,
        lines: ['Cannot find "' + q + '"'],
        buttons: [{ id: 'ok', label: 'OK' }]
      });
      return;
    }

    doc.selStart = found;
    doc.selEnd = found + q.length;
    ensureCaretVisible();
    requestRedraw();
  }

  function openFindDialog() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'notepad_find',
      ownerId: 'notepad',
      caption: 'Find',
      w: 356,
      h: 128,
      query: findState.query,
      matchCase: findState.matchCase,
      dir: findState.dir,
      selectAll: true,
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        G.drawTextOn(c, 'Fi&nd What:', cl.cx + 10, cl.cy + 13, G.COLORS.black, true);
        var qRect = { x: cl.cx + 88, y: cl.cy + 10, w: 160, h: 22 };
        G.drawEditBox(c, qRect.x, qRect.y, qRect.w, qRect.h, this.query, true, caretOn, this.selectAll);

        var mcRect = { x: cl.cx + 10, y: cl.cy + 58, w: 104, h: 18 };
        G.drawCheckBox(c, mcRect.x, mcRect.y, 'Match &Case', this.matchCase, false, false);

        G.drawGroupBox(c, cl.cx + 122, cl.cy + 40, 126, 48, 'Direction', G.COLORS.white);
        var upRect = { x: cl.cx + 130, y: cl.cy + 60, w: 48, h: 16 };
        var dnRect = { x: cl.cx + 182, y: cl.cy + 60, w: 60, h: 16 };
        G.drawRadioButton(c, upRect.x, upRect.y, '&Up', this.dir === 'up', false, false);
        G.drawRadioButton(c, dnRect.x, dnRect.y, '&Down', this.dir === 'down', false, false);

        var fnRect = { x: cl.cx + cl.cw - 88, y: cl.cy + 10, w: 78, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 88, y: cl.cy + 40, w: 78, h: 24 };
        G.drawPushButton(c, fnRect.x, fnRect.y, fnRect.w, fnRect.h, '&Find Next', true, this.pressedBtn === 'find', false, this.query.length === 0);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);

        this._L = { qRect: qRect, mcRect: mcRect, upRect: upRect, dnRect: dnRect, fnRect: fnRect, canRect: canRect };
      },
      getEditField: function () {
        return U.editField(this, 'query', 40, this._L && this._L.qRect);
      },
      commit: function () {
        if (!this.query) return;
        findState.query = this.query;
        findState.matchCase = this.matchCase;
        findState.dir = this.dir;
        U.closeModal();
        executeFindNext();
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.qRect)) this.selectAll = false;
        else if (U.ptInRect(px, py, L.mcRect)) this.matchCase = !this.matchCase;
        else if (U.ptInRect(px, py, L.upRect)) this.dir = 'up';
        else if (U.ptInRect(px, py, L.dnRect)) this.dir = 'down';
        else if (this.query.length > 0 && U.ptInRect(px, py, L.fnRect)) this.pressedBtn = 'find';
        else if (U.ptInRect(px, py, L.canRect)) this.pressedBtn = 'cancel';
        requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var L = this._L;
        if (pb && L) {
          if (pb === 'find' && U.ptInRect(px, py, L.fnRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.canRect)) { U.closeModal(); return; }
        }
        requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 13) { e.preventDefault(); this.commit(); return; }
        if (code === 8) {
          e.preventDefault();
          if (this.selectAll) { this.query = ''; this.selectAll = false; }
          else this.query = this.query.slice(0, -1);
          requestRedraw();
        } else if (key && key.length === 1 && !e.ctrlKey && !e.altKey && this.query.length < 40) {
          e.preventDefault();
          if (this.selectAll) { this.query = key; this.selectAll = false; }
          else this.query += key;
          requestRedraw();
        }
      }
    });
  }

  function openPageSetupDialog() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'notepad_pagesetup',
      ownerId: 'notepad',
      caption: 'Page Setup',
      w: 336,
      h: 176,
      header: pageSetup.header,
      footer: pageSetup.footer,
      left: pageSetup.left,
      right: pageSetup.right,
      top: pageSetup.top,
      bottom: pageSetup.bottom,
      focusField: 'header',
      selectAll: true,
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        G.drawTextOn(c, '&Header:', cl.cx + 12, cl.cy + 12, G.COLORS.black, true);
        var hRect = { x: cl.cx + 72, y: cl.cy + 9, w: 156, h: 22 };
        G.drawEditBox(c, hRect.x, hRect.y, hRect.w, hRect.h, this.header, this.focusField === 'header', caretOn, this.selectAll && this.focusField === 'header');

        G.drawTextOn(c, '&Footer:', cl.cx + 12, cl.cy + 40, G.COLORS.black, true);
        var fRect = { x: cl.cx + 72, y: cl.cy + 37, w: 156, h: 22 };
        G.drawEditBox(c, fRect.x, fRect.y, fRect.w, fRect.h, this.footer, this.focusField === 'footer', caretOn, this.selectAll && this.focusField === 'footer');

        G.drawGroupBox(c, cl.cx + 12, cl.cy + 68, 216, 72, 'Margins', G.COLORS.white);
        G.drawTextOn(c, '&Left:', cl.cx + 22, cl.cy + 88, G.COLORS.black, true);
        var lRect = { x: cl.cx + 64, y: cl.cy + 85, w: 44, h: 20 };
        G.drawEditBox(c, lRect.x, lRect.y, lRect.w, lRect.h, this.left, this.focusField === 'left', caretOn, this.selectAll && this.focusField === 'left');

        G.drawTextOn(c, '&Right:', cl.cx + 118, cl.cy + 88, G.COLORS.black, true);
        var rRect = { x: cl.cx + 168, y: cl.cy + 85, w: 44, h: 20 };
        G.drawEditBox(c, rRect.x, rRect.y, rRect.w, rRect.h, this.right, this.focusField === 'right', caretOn, this.selectAll && this.focusField === 'right');

        G.drawTextOn(c, '&Top:', cl.cx + 22, cl.cy + 114, G.COLORS.black, true);
        var tRect = { x: cl.cx + 64, y: cl.cy + 111, w: 44, h: 20 };
        G.drawEditBox(c, tRect.x, tRect.y, tRect.w, tRect.h, this.top, this.focusField === 'top', caretOn, this.selectAll && this.focusField === 'top');

        G.drawTextOn(c, '&Bottom:', cl.cx + 118, cl.cy + 114, G.COLORS.black, true);
        var bRect = { x: cl.cx + 168, y: cl.cy + 111, w: 44, h: 20 };
        G.drawEditBox(c, bRect.x, bRect.y, bRect.w, bRect.h, this.bottom, this.focusField === 'bottom', caretOn, this.selectAll && this.focusField === 'bottom');

        var okRect = { x: cl.cx + cl.cw - 86, y: cl.cy + 10, w: 74, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 86, y: cl.cy + 40, w: 74, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', false, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);

        this._L = { hRect: hRect, fRect: fRect, lRect: lRect, rRect: rRect, tRect: tRect, bRect: bRect, okRect: okRect, canRect: canRect };
      },
      getEditField: function () {
        var L = this._L;
        var rects = L ? { header: L.hRect, footer: L.fRect, left: L.lRect, right: L.rRect, top: L.tRect, bottom: L.bRect } : {};
        return U.editField(this, this.focusField, 24, rects[this.focusField]);
      },
      commit: function () {
        pageSetup.header = this.header;
        pageSetup.footer = this.footer;
        pageSetup.left = this.left || '0.75';
        pageSetup.right = this.right || '0.75';
        pageSetup.top = this.top || '1';
        pageSetup.bottom = this.bottom || '1';
        saveAppState();
        U.closeModal();
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.hRect)) { this.focusField = 'header'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.fRect)) { this.focusField = 'footer'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.lRect)) { this.focusField = 'left'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.rRect)) { this.focusField = 'right'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.tRect)) { this.focusField = 'top'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.bRect)) { this.focusField = 'bottom'; this.selectAll = true; }
        else if (U.ptInRect(px, py, L.okRect)) this.pressedBtn = 'ok';
        else if (U.ptInRect(px, py, L.canRect)) this.pressedBtn = 'cancel';
        requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var L = this._L;
        if (pb && L) {
          if (pb === 'ok' && U.ptInRect(px, py, L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.canRect)) { U.closeModal(); return; }
        }
        requestRedraw();
      },
      onKey: function (e, code, key) {
        var fields = ['header', 'footer', 'left', 'right', 'top', 'bottom'];
        if (code === 9) {
          e.preventDefault();
          var idx = fields.indexOf(this.focusField);
          this.focusField = fields[(idx + (e.shiftKey ? 5 : 1)) % 6];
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
        } else if (key && key.length === 1 && !e.ctrlKey && !e.altKey && this[prop].length < 24) {
          e.preventDefault();
          if (this.selectAll) { this[prop] = key; this.selectAll = false; }
          else this[prop] += key;
          requestRedraw();
        }
      }
    });
  }

  function openHelp(topic) {
    window.USER.openWinHelpModal({
      ownerId: 'notepad',
      caption: 'Notepad Help',
      initialTopic: topic || 'contents',
      topics: HELP_TOPICS
    });
  }

  // =========================================================================
  // 5. MENUS, RENDERING & INPUT ROUTING
  // =========================================================================

  function getMenus() {
    return [
      { id: 'file', label: '&File' },
      { id: 'edit', label: '&Edit' },
      { id: 'search', label: '&Search' },
      { id: 'help', label: '&Help' }
    ];
  }

  function getMenuItems(win, menuId) {
    var sel = hasSelection();
    var clip = (window.USER && window.USER.getClipboardText) ? window.USER.getClipboardText() : '';

    if (menuId === 'file') {
      return [
        { id: 'new', label: '&New', accel: '', enabled: true },
        { id: 'open', label: '&Open...', accel: '', enabled: true },
        { id: 'save', label: '&Save', accel: '', enabled: true },
        { id: 'saveas', label: 'Save &As...', accel: '', enabled: true },
        { sep: true },
        { id: 'print', label: '&Print', accel: '', enabled: true },
        { id: 'pagesetup', label: 'Page Se&tup...', accel: '', enabled: true },
        { id: 'printsetup', label: 'P&rint Setup...', accel: '', enabled: true },
        { sep: true },
        { id: 'exit', label: 'E&xit', accel: '', enabled: true }
      ];
    }
    if (menuId === 'edit') {
      return [
        { id: 'undo', label: '&Undo', accel: 'Ctrl+Z', enabled: !!doc.undoSnap },
        { sep: true },
        { id: 'cut', label: 'Cu&t', accel: 'Ctrl+X', enabled: sel },
        { id: 'copy', label: '&Copy', accel: 'Ctrl+C', enabled: sel },
        { id: 'paste', label: '&Paste', accel: 'Ctrl+V', enabled: clip.length > 0 },
        { id: 'delete', label: 'De&lete', accel: 'Del', enabled: sel },
        { sep: true },
        { id: 'selectall', label: 'Select &All', accel: '', enabled: doc.text.length > 0 },
        { id: 'timedate', label: 'Time/&Date', accel: 'F5', enabled: true },
        { sep: true },
        { id: 'wordwrap', label: '&Word Wrap', accel: '', enabled: true, checked: doc.wordWrap }
      ];
    }
    if (menuId === 'search') {
      return [
        { id: 'find', label: '&Find...', accel: '', enabled: true },
        { id: 'findnext', label: 'Find &Next', accel: 'F3', enabled: true }
      ];
    }
    if (menuId === 'help') {
      return [
        { id: 'help_contents', label: '&Contents', accel: 'F1', enabled: true },
        { id: 'help_search', label: '&Search for Help on...', accel: '', enabled: true },
        { id: 'help_howto', label: '&How to Use Help', accel: '', enabled: true },
        { sep: true },
        { id: 'about', label: '&About Notepad...', accel: '', enabled: true }
      ];
    }
    return [];
  }

  function onMenuCommand(win, cmdId) {
    if (cmdId === 'new') {
      confirmSaveIfDirty(startNewDocument);
    } else if (cmdId === 'open') {
      confirmSaveIfDirty(function () { openFileDialog(false); });
    } else if (cmdId === 'save') {
      saveFile(false);
    } else if (cmdId === 'saveas') {
      saveFile(true);
    } else if (cmdId === 'pagesetup') {
      openPageSetupDialog();
    } else if (cmdId === 'print' || cmdId === 'printsetup') {
      window.USER.openMessageBox({
        ownerId: 'notepad',
        caption: 'Notepad',
        icon: window.GDI.icons.printman,
        lines: [
          cmdId === 'print'
            ? ('Now printing ' + (doc.fileName || '(untitled)') + ' on LPT1:...')
            : 'Default Printer: Generic / Text Only on LPT1:'
        ],
        buttons: [{ id: 'ok', label: 'OK' }]
      });
    } else if (cmdId === 'exit') {
      window.USER.closeWindow('notepad');
    } else if (cmdId === 'undo') {
      performUndo();
    } else if (cmdId === 'cut') {
      cutSelection();
    } else if (cmdId === 'copy') {
      copySelection();
    } else if (cmdId === 'paste') {
      pasteClipboard();
    } else if (cmdId === 'delete') {
      if (hasSelection()) replaceSelection('');
    } else if (cmdId === 'selectall') {
      doc.selStart = 0;
      doc.selEnd = doc.text.length;
      requestRedraw();
    } else if (cmdId === 'timedate') {
      replaceSelection(formatWin31TimeDate());
    } else if (cmdId === 'wordwrap') {
      doc.wordWrap = !doc.wordWrap;
      doc.scrollX = 0;
      ensureCaretVisible();
      saveAppState();
      requestRedraw();
    } else if (cmdId === 'find') {
      openFindDialog();
    } else if (cmdId === 'findnext') {
      executeFindNext();
    } else if (cmdId === 'help_contents') {
      openHelp('contents');
    } else if (cmdId === 'help_search') {
      openHelp('search');
    } else if (cmdId === 'help_howto') {
      openHelp('howto');
    } else if (cmdId === 'about') {
      window.USER.openAboutModal({
        ownerId: 'notepad',
        caption: 'About Notepad',
        icon: window.GDI.icons.notepad,
        lines: [
          'Microsoft Windows Notepad',
          'Version 3.11',
          'Copyright (c) 1985-1993 Microsoft Corp.',
          ''
        ]
      });
    }
  }

  function drawClient(ctx, win, cr, isActive) {
    var G = window.GDI;
    rebuildLayout(cr);

    var tr = view.textRect;
    ctx.fillStyle = G.COLORS.white;
    ctx.fillRect(cr.x, cr.y, cr.w, cr.h);

    // Draw corner box if both scrollbars are shown (always 1x Windows 3.11 chrome)
    if (view.hBar && view.vBar) {
      ctx.fillStyle = G.COLORS.btnFace;
      ctx.fillRect(cr.x + cr.w - 16, cr.y + cr.h - 16, 16, 16);
      ctx.fillStyle = G.COLORS.black;
      ctx.fillRect(cr.x + cr.w - 16, cr.y + cr.h - 16, 1, 16);
      ctx.fillRect(cr.x + cr.w - 16, cr.y + cr.h - 16, 16, 1);
    }

    function paintTextEditor(tCtx, trBox) {
      tCtx.fillStyle = G.COLORS.white;
      tCtx.fillRect(trBox.x, trBox.y, trBox.w, trBox.h);

      var sel = getOrderedSel();
      var hasSel = sel.start !== sel.end;
      var baseX = trBox.x + PAD_X - doc.scrollX;
      var maxVis = view.visibleRows + 1;

      for (var i = 0; i < maxVis; i++) {
        var r = doc.scrollTop + i;
        if (r >= view.lines.length) break;
        var ln = view.lines[r];
        var ry = trBox.y + PAD_Y + i * LINE_H;
        if (ry >= trBox.y + trBox.h) break;

        var expanded = expandTabsForRender(ln.str);
        if (hasSel && isActive && sel.end > ln.start && sel.start <= ln.end) {
          var s0 = Math.max(ln.start, sel.start);
          var s1 = Math.min(ln.end, sel.end);
          var preStr = doc.text.slice(ln.start, s0);
          var midStr = doc.text.slice(s0, s1);
          var postStr = doc.text.slice(s1, ln.end);

          var preW = measureSubstr(preStr);
          var midW = measureSubstr(midStr);
          // Include newline highlight stub when selection spans past end of line
          var nlStub = (sel.end > ln.end && doc.text.charAt(ln.end) === '\n') ? 4 : 0;

          if (preStr) {
            G.drawTextOn(tCtx, expandTabsForRender(preStr), baseX, ry, G.COLORS.black, false);
          }
          tCtx.fillStyle = G.COLORS.activeCaption;
          tCtx.fillRect(baseX + preW - 1, ry + 1, midW + nlStub + 2, LINE_H - 1);
          if (midStr) {
            G.drawTextOn(tCtx, expandTabsForRender(midStr), baseX + preW, ry, G.COLORS.white, false);
          }
          if (postStr) {
            G.drawTextOn(tCtx, expandTabsForRender(postStr), baseX + preW + midW + (midW > 0 ? 2 : 0), ry, G.COLORS.black, false);
          }
        } else if (expanded) {
          G.drawTextOn(tCtx, expanded, baseX, ry, G.COLORS.black, false);
        }
      }

      // Blinking vertical I-beam insertion caret when active & no range selection
      if (isActive && !hasSel && !window.USER.hasModal() && !window.USER.hasOpenMenu() && window.USER.isCaretVisible()) {
        var cPos = findLineColForIndex(doc.selEnd);
        if (cPos.row >= doc.scrollTop && cPos.row <= doc.scrollTop + view.visibleRows) {
          var cx = baseX + cPos.xPx;
          var cy = trBox.y + PAD_Y + (cPos.row - doc.scrollTop) * LINE_H + 1;
          tCtx.fillStyle = G.COLORS.black;
          tCtx.fillRect(cx, cy, 1, LINE_H - 2);
        }
      }
    }

    if (view.zoom === 2 && window.USER.drawZoomedRect) {
      window.USER.drawZoomedRect(ctx, tr, paintTextEditor);
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.rect(tr.x, tr.y, tr.w, tr.h);
      ctx.clip();
      paintTextEditor(ctx, tr);
      ctx.restore();
    }

    // ScrollBars (always crisp 1x Windows 3.11 controls)
    G.drawScrollBar(ctx, view.vBar, sbPress.axis === 'v' ? sbPress.part : null);
    if (view.hBar) {
      G.drawScrollBar(ctx, view.hBar, sbPress.axis === 'h' ? sbPress.part : null);
    }
  }

  function handleScrollBarDown(axis, bar, px, py) {
    var U = window.USER;
    if (!bar || bar.disabled) return false;
    if (!U.ptInRect(px, py, bar.rect)) return false;

    if (U.ptInRect(px, py, bar.decRect)) {
      sbPress = { axis: axis, part: 'dec', startPos: 0, startVal: 0 };
      dragMode = axis === 'v' ? 'vbtn' : 'hbtn';
      if (axis === 'v') doc.scrollTop = Math.max(0, doc.scrollTop - 1);
      else doc.scrollX = Math.max(0, doc.scrollX - 16);
      requestRedraw();
      return true;
    }
    if (U.ptInRect(px, py, bar.incRect)) {
      sbPress = { axis: axis, part: 'inc', startPos: 0, startVal: 0 };
      dragMode = axis === 'v' ? 'vbtn' : 'hbtn';
      if (axis === 'v') doc.scrollTop = Math.min(view.maxScrollTop, doc.scrollTop + 1);
      else doc.scrollX = Math.min(view.maxScrollX, doc.scrollX + 16);
      requestRedraw();
      return true;
    }
    if (bar.thumbRect && U.ptInRect(px, py, bar.thumbRect)) {
      sbPress = {
        axis: axis,
        part: 'thumb',
        startPos: axis === 'v' ? py : px,
        startVal: axis === 'v' ? doc.scrollTop : doc.scrollX
      };
      dragMode = axis === 'v' ? 'vthumb' : 'hthumb';
      requestRedraw();
      return true;
    }
    if (bar.thumbRect) {
      var coord = axis === 'v' ? py : px;
      var tStart = axis === 'v' ? bar.thumbRect.y : bar.thumbRect.x;
      if (coord < tStart) {
        sbPress = { axis: axis, part: 'pageDec', startPos: 0, startVal: 0 };
        dragMode = axis === 'v' ? 'vbtn' : 'hbtn';
        if (axis === 'v') doc.scrollTop = Math.max(0, doc.scrollTop - Math.max(1, view.visibleRows - 1));
        else doc.scrollX = Math.max(0, doc.scrollX - 80);
      } else {
        sbPress = { axis: axis, part: 'pageInc', startPos: 0, startVal: 0 };
        dragMode = axis === 'v' ? 'vbtn' : 'hbtn';
        if (axis === 'v') doc.scrollTop = Math.min(view.maxScrollTop, doc.scrollTop + Math.max(1, view.visibleRows - 1));
        else doc.scrollX = Math.min(view.maxScrollX, doc.scrollX + 80);
      }
      requestRedraw();
      return true;
    }
    return true;
  }

  function selectWordAt(idx) {
    var t = doc.text;
    if (!t) return;
    var p = Math.max(0, Math.min(t.length - 1, idx));
    var isWord = function (ch) { return /[A-Za-z0-9_.]/.test(ch); };
    if (!isWord(t.charAt(p))) {
      doc.selStart = idx;
      doc.selEnd = Math.min(t.length, idx + 1);
      return;
    }
    var s = p;
    var e = p + 1;
    while (s > 0 && isWord(t.charAt(s - 1))) s--;
    while (e < t.length && isWord(t.charAt(e))) e++;
    doc.selStart = s;
    doc.selEnd = e;
  }

  function onPointerDown(win, localPt, screenPt, button) {
    if (button === 2) return;
    var px = screenPt.x;
    var py = screenPt.y;
    if (handleScrollBarDown('v', view.vBar, px, py)) return;
    if (handleScrollBarDown('h', view.hBar, px, py)) return;

    if (window.USER.ptInRect(px, py, view.textRect)) {
      var idx = indexFromVisualPoint(px, py);
      var now = Date.now();
      if (now - lastTextClick.time < 360 && Math.abs(idx - lastTextClick.idx) <= 1) {
        selectWordAt(idx);
        lastTextClick = { time: 0, idx: -1 };
        dragMode = null;
      } else {
        doc.selStart = idx;
        doc.selEnd = idx;
        doc.preferredX = -1;
        lastTextClick = { time: now, idx: idx };
        dragMode = 'select';
      }
      resetCaret();
      requestRedraw();
    }
  }

  function onPointerMove(win, localPt, screenPt) {
    var px = screenPt.x;
    var py = screenPt.y;
    if (dragMode === 'select') {
      var tr = view.textRect;
      if (py < tr.y && doc.scrollTop > 0) doc.scrollTop--;
      else if (py >= tr.y + tr.h && doc.scrollTop < view.maxScrollTop) doc.scrollTop++;
      if (!doc.wordWrap) {
        if (px < tr.x && doc.scrollX > 0) doc.scrollX = Math.max(0, doc.scrollX - 12);
        else if (px >= tr.x + tr.w && doc.scrollX < view.maxScrollX) doc.scrollX = Math.min(view.maxScrollX, doc.scrollX + 12);
      }
      doc.selEnd = indexFromVisualPoint(px, py);
      resetCaret();
      requestRedraw();
    } else if (dragMode === 'vthumb' && view.vBar && view.vBar.thumbTravel > 0) {
      var dy = py - sbPress.startPos;
      var nextTop = Math.round(sbPress.startVal + (dy / view.vBar.thumbTravel) * view.maxScrollTop);
      doc.scrollTop = Math.max(0, Math.min(view.maxScrollTop, nextTop));
      requestRedraw();
    } else if (dragMode === 'hthumb' && view.hBar && view.hBar.thumbTravel > 0) {
      var dx = px - sbPress.startPos;
      var nextX = Math.round(sbPress.startVal + (dx / view.hBar.thumbTravel) * view.maxScrollX);
      doc.scrollX = Math.max(0, Math.min(view.maxScrollX, nextX));
      requestRedraw();
    }
  }

  function onPointerUp() {
    if (dragMode || sbPress.axis) {
      dragMode = null;
      sbPress = { axis: null, part: null, startPos: 0, startVal: 0 };
      requestRedraw();
    }
  }

  function getCursor(win, localPt, screenPt) {
    if (window.USER.ptInRect(screenPt.x, screenPt.y, view.textRect)) {
      return window.GDI.cursors.ibeam;
    }
    return window.GDI.cursors.arrow;
  }

  function moveCaret(newIdx, extendSelection, keepPrefX) {
    var clamped = Math.max(0, Math.min(doc.text.length, newIdx));
    if (extendSelection) {
      doc.selEnd = clamped;
    } else {
      doc.selStart = clamped;
      doc.selEnd = clamped;
    }
    if (!keepPrefX) doc.preferredX = -1;
    ensureCaretVisible();
    resetCaret();
    requestRedraw();
  }

  function stepWordLeft(from) {
    var i = Math.max(0, from - 1);
    while (i > 0 && /\s/.test(doc.text.charAt(i))) i--;
    while (i > 0 && !/\s/.test(doc.text.charAt(i - 1))) i--;
    return i;
  }

  function stepWordRight(from) {
    var n = doc.text.length;
    var i = from;
    while (i < n && !/\s/.test(doc.text.charAt(i))) i++;
    while (i < n && /\s/.test(doc.text.charAt(i))) i++;
    return i;
  }

  function onKeyDown(win, e, code, key) {
    var shift = !!e.shiftKey;
    var ctrl = !!(e.ctrlKey || e.metaKey);

    if (code === 112) { // F1
      e.preventDefault();
      openHelp('contents');
      return true;
    }
    if (code === 114) { // F3
      e.preventDefault();
      executeFindNext();
      return true;
    }
    if (code === 116) { // F5
      e.preventDefault();
      replaceSelection(formatWin31TimeDate());
      return true;
    }

    // Ctrl / Shift+Del / Shift+Ins / Alt+Backspace shortcuts
    if ((ctrl && (key === 'z' || key === 'Z')) || (e.altKey && code === 8)) {
      e.preventDefault();
      performUndo();
      return true;
    }
    if ((ctrl && (key === 'x' || key === 'X')) || (shift && code === 46)) {
      e.preventDefault();
      cutSelection();
      return true;
    }
    if ((ctrl && (key === 'c' || key === 'C')) || (ctrl && code === 45)) {
      e.preventDefault();
      copySelection();
      return true;
    }
    if ((ctrl && (key === 'v' || key === 'V')) || (shift && code === 45)) {
      if (window.USER && window.USER.getClipboardText && window.USER.getClipboardText().length > 0) {
        e.preventDefault();
        pasteClipboard();
      }
      return true;
    }
    if (ctrl && (key === 'a' || key === 'A')) {
      e.preventDefault();
      doc.selStart = 0;
      doc.selEnd = doc.text.length;
      requestRedraw();
      return true;
    }

    // Navigation keys
    if (code === 37) { // Left
      e.preventDefault();
      if (!shift && hasSelection() && !ctrl) {
        moveCaret(getOrderedSel().start, false, false);
      } else {
        moveCaret(ctrl ? stepWordLeft(doc.selEnd) : (doc.selEnd - 1), shift, false);
      }
      return true;
    }
    if (code === 39) { // Right
      e.preventDefault();
      if (!shift && hasSelection() && !ctrl) {
        moveCaret(getOrderedSel().end, false, false);
      } else {
        moveCaret(ctrl ? stepWordRight(doc.selEnd) : (doc.selEnd + 1), shift, false);
      }
      return true;
    }
    if (code === 38 || code === 40 || code === 33 || code === 34) { // Up / Down / PgUp / PgDn
      e.preventDefault();
      var pos = findLineColForIndex(doc.selEnd);
      if (doc.preferredX < 0) doc.preferredX = pos.xPx;
      var delta = code === 38 ? -1 : (code === 40 ? 1 : (code === 33 ? -Math.max(1, view.visibleRows - 1) : Math.max(1, view.visibleRows - 1)));
      var targetRow = Math.max(0, Math.min(view.lines.length - 1, pos.row + delta));
      moveCaret(indexAtRowAndTargetX(targetRow, doc.preferredX), shift, true);
      return true;
    }
    if (code === 36) { // Home
      e.preventDefault();
      if (ctrl) {
        moveCaret(0, shift, false);
      } else {
        var hp = findLineColForIndex(doc.selEnd);
        moveCaret(view.lines[hp.row].start, shift, false);
      }
      return true;
    }
    if (code === 35) { // End
      e.preventDefault();
      if (ctrl) {
        moveCaret(doc.text.length, shift, false);
      } else {
        var ep = findLineColForIndex(doc.selEnd);
        moveCaret(view.lines[ep.row].end, shift, false);
      }
      return true;
    }

    // Editing keys
    if (code === 8) { // Backspace
      e.preventDefault();
      if (hasSelection()) {
        replaceSelection('');
      } else if (doc.selEnd > 0) {
        doc.selStart = doc.selEnd - 1;
        replaceSelection('');
      }
      return true;
    }
    if (code === 46) { // Delete
      e.preventDefault();
      if (hasSelection()) {
        replaceSelection('');
      } else if (doc.selEnd < doc.text.length) {
        doc.selStart = doc.selEnd;
        doc.selEnd = doc.selEnd + 1;
        replaceSelection('');
      }
      return true;
    }
    if (code === 13) { // Enter
      e.preventDefault();
      replaceSelection('\n');
      return true;
    }
    if (code === 9) { // Tab
      e.preventDefault();
      replaceSelection('\t');
      return true;
    }

    if (!ctrl && !e.altKey && key && key.length === 1) {
      var cc = key.charCodeAt(0);
      if (cc >= 32 && cc <= 255) {
        e.preventDefault();
        replaceSelection(key);
        return true;
      }
    }

    return false;
  }

  // On-screen keyboard (touch devices): the editor takes what is typed as a stream of changes at
  // the caret: `del` characters removed before it, then `ins` inserted (see USER's keyboard bridge)
  function typeFromKeyboard(del, ins) {
    if (del > 0 && !hasSelection()) doc.selStart = Math.max(0, doc.selEnd - del);
    if (hasSelection() || ins) replaceSelection(ins);
  }

  function getEditField() {
    var tr = view.textRect;
    var S = view.zoom || 1;
    var pos = findLineColForIndex(doc.selEnd);
    var row = Math.max(0, Math.min(view.visibleRows - 1, pos.row - doc.scrollTop));
    return {
      stream: true,
      rect: tr,
      caret: {
        x: tr.x + (PAD_X - doc.scrollX + pos.xPx) * S,
        y: tr.y + (PAD_Y + row * LINE_H) * S,
        h: LINE_H * S
      },
      type: typeFromKeyboard
    };
  }

  function init() {
    loadFs();
    var restored = loadAppState();
    if (!restored) {
      startNewDocument();
    }

    window.USER.registerWindow({
      id: 'notepad',
      title: 'Notepad',
      getTitle: function () {
        return 'Notepad - ' + (doc.fileName || '(untitled)');
      },
      iconKey: 'notepad',
      x: 52,
      y: 44,
      w: 388,
      h: 264,
      minW: 216,
      minH: 136,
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
        if (!doc.dirty) return true;
        confirmSaveIfDirty(function () {
          doc.dirty = false;
          saveAppState();
          window.USER.closeWindow('notepad', true);
        });
        return false;
      },
      drawClient: drawClient,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      getCursor: getCursor,
      onKeyDown: onKeyDown,
      getEditField: getEditField,
      saveAppState: saveAppState
    });
  }

  window.NOTEPAD = {
    init: init,
    openHelp: openHelp,
    openFile: function (name) {
      window.USER.launchApp('notepad', false);
      confirmSaveIfDirty(function () {
        openNamedFile(name);
      });
    },
    confirmCanExit: function (onOk) {
      var w = window.USER.getWindow('notepad');
      if (!w || w.closed || !doc.dirty) {
        onOk();
        return;
      }
      confirmSaveIfDirty(onOk);
    }
  };
})();
