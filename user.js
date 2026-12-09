/*
 * Windows 3.11 Window Manager, Desktop, Menus, Dialogs & Task Switcher (USER.EXE + TASKMAN.EXE + WINHELP.EXE)
 * Multi-window Z-order, active/inactive captions, minimized desktop icons, WS_THICKFRAME XOR move/resize,
 * Task List, WinHelp hypertext viewer, shared Clipboard, and crisp integer/Retina viewport.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var DESKTOP_STORAGE_KEY = 'win311_desktop_state_v2';
  var ZOOM_STORAGE_KEY = 'win311_zoom2x_v1';

  var canvas = null;
  var displayCtx = null;
  var fbCanvas = null;
  var fbCtx = null;
  var prescaleCanvas = null;
  var prescaleCtx = null;
  var zoomBufCanvas = null;
  var zoomBufCtx = null;
  var ctx = null;
  var useSharpPrescale = false;

  var deskW = 640;
  var deskH = 480;

  // Registered windows in Z-order (0 = backmost, length-1 = topmost)
  var windows = [];
  var windowMap = {};

  // Focus state: { kind: 'window' | 'icon' | 'none', id: string }
  var focusTarget = { kind: 'none', id: null };

  // Open menu state: { winId: string, menuId: string } | null
  var openMenu = null;
  var hoverMenuIndex = -1;
  var menuBarDrag = false;

  // Titlebar / Menu-bar button press tracking
  var titleBtnDrag = null; // { winId, btn: 'min'|'max'|'mdi_restore', pressed: boolean }

  // Window XOR move / resize tracking
  var winTrack = null; // { winId, mode: 'move'|'resize', dir, startMX, startMY, origRect, curRect }

  // Minimized desktop icon drag tracking
  var iconDrag = null; // { winId, startMX, startMY, origX, origY, moved }

  // Client pointer capture (SetCapture / ReleaseCapture)
  var captureWinId = null;
  var mouseButtonsMask = 0;

  // Double-click / tap timers
  var lastSysClick = { id: null, time: 0 };
  var lastMdiSysClick = { id: null, time: 0 };
  var lastTitleTap = { id: null, time: 0 };
  var lastIconTap = { id: null, time: 0 };
  var lastDesktopTapTime = 0;
  var lastDesktopTapX = -999;
  var lastDesktopTapY = -999;
  var twoFingerTapCandidate = false;
  var twoFingerPt = { x: 0, y: 0 };

  // Active Modal Dialog & shared Windows Clipboard
  var modal = null;
  var clipboardText = '';
  var caretVisible = true;
  var caretAccMs = 0;

  // On-screen keyboard bridge for touch devices (invisible #win31-softkbd <input>): a dialog edit
  // box is mirrored into it, a window editor (Notepad) receives what is typed as a stream
  var SOFT_KBD_MARK = '\u200b';
  var softKbd = null;
  var softKbdBox = '';
  var softKbdMode = '';
  var softKbdPrev = '';
  var softKbdShown = false;
  var softKbdComposing = false;
  var lastPointerWasTouch = false;

  // Main animation loop accumulators
  var booted = false;
  var lastRafTime = 0;
  var tick250Acc = 0;
  var tick1000Acc = 0;
  var needsRedraw = true;

  var lastFaviconWinId = null;

  function requestRedraw() {
    needsRedraw = true;
  }

  function resetCaretBlink() {
    caretVisible = true;
    caretAccMs = 0;
  }

  function getClipboardText() {
    return clipboardText;
  }

  function setClipboardText(str) {
    clipboardText = str == null ? '' : String(str);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        var p = navigator.clipboard.writeText(clipboardText);
        if (p && typeof p['catch'] === 'function') p['catch'](function () {});
      }
    } catch (e) {}
  }

  function ptInRect(px, py, r) {
    return !!r && px >= r.x && py >= r.y && px < r.x + r.w && py < r.y + r.h;
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // =========================================================================
  // 1. WINDOW REGISTRATION, Z-ORDER & DESKTOP ICON PLACEMENT
  // =========================================================================

  function registerWindow(spec) {
    var initW = spec.w || 400;
    var initH = spec.h || 300;
    var initMinW = spec.minW || 160;
    var initMinH = spec.minH || 120;
    var w = {
      id: spec.id,
      title: spec.title || '',
      getTitle: spec.getTitle || null,
      iconKey: spec.iconKey || 'progman',
      getIcon: spec.getIcon || null,
      x: spec.x || 20,
      y: spec.y || 20,
      w: initW,
      h: initH,
      minW: initMinW,
      minH: initMinH,
      baseMinW: initMinW,
      baseMinH: initMinH,
      logicalOuterW: initW,
      logicalOuterH: initH,
      zoom2x: false,
      handlesOwnZoom: !!spec.handlesOwnZoom,
      keepContainerOnZoom: !!spec.keepContainerOnZoom,
      unzoomedClient: null,
      unzoomedRect: null,
      borderStyle: spec.borderStyle || null,
      isNoChrome: spec.isNoChrome || null,
      canAlwaysOnTop: !!spec.canAlwaysOnTop,
      alwaysOnTop: !!spec.alwaysOnTop,
      onAlwaysOnTopChange: spec.onAlwaysOnTopChange || null,
      resizable: spec.resizable !== false,
      maximizable: spec.maximizable !== false,
      minimizable: spec.minimizable !== false,
      maximized: !!spec.maximized,
      wasMaximized: !!spec.maximized,
      minimized: !!spec.minimized,
      closed: !!spec.closed,
      iconX: typeof spec.iconX === 'number' ? spec.iconX : -1,
      iconY: typeof spec.iconY === 'number' ? spec.iconY : -1,
      getMenus: spec.getMenus || function () { return []; },
      getMdiMaximizedChild: spec.getMdiMaximizedChild || function () { return null; },
      getMenuItems: spec.getMenuItems || function () { return []; },
      onMenuCommand: spec.onMenuCommand || function () {},
      onCloseRequest: spec.onCloseRequest || null,
      onLaunch: spec.onLaunch || null,
      drawClient: spec.drawClient || function () {},
      drawOverlay: spec.drawOverlay || null,
      onPointerDown: spec.onPointerDown || null,
      onPointerMove: spec.onPointerMove || null,
      onPointerUp: spec.onPointerUp || null,
      onTwoFingerTap: spec.onTwoFingerTap || null,
      onKeyDown: spec.onKeyDown || null,
      getEditField: spec.getEditField || null,
      onTick: spec.onTick || null,
      onWindowResize: spec.onWindowResize || null,
      getCursor: spec.getCursor || null,
      saveAppState: spec.saveAppState || null
    };
    windows.push(w);
    windowMap[w.id] = w;
    return w;
  }

  function getWindow(id) {
    return windowMap[id] || null;
  }

  function getWindowTitle(w) {
    return w.getTitle ? w.getTitle(w) : w.title;
  }

  function getWindowIcon(w) {
    if (w.getIcon) {
      var custom = w.getIcon(w);
      if (custom) return custom;
    }
    return (window.GDI && window.GDI.icons && window.GDI.icons[w.iconKey]) || null;
  }

  function isWindowNoChrome(w) {
    return !!(w && w.isNoChrome && w.isNoChrome(w));
  }

  function getWindowChromeSize(w) {
    var frame = (w.resizable || w.borderStyle === 'dialog') ? 4 : 1;
    if (isWindowNoChrome(w)) {
      return { w: frame * 2, h: frame * 2 };
    }
    var menus = w.getMenus(w);
    var menuH = (menus && menus.length > 0) ? 19 : 0;
    return { w: frame * 2, h: frame * 2 + 19 + menuH };
  }

  function syncWindowZoomBounds(w) {
    if (!w) return;
    var ch = getWindowChromeSize(w);
    var S = w.zoom2x ? 2 : 1;
    if (w.resizable) {
      var fullChromeH = ((w.resizable || w.borderStyle === 'dialog') ? 8 : 2) + 19 + ((w.getMenus(w) || []).length > 0 ? 19 : 0);
      var minCW = Math.max(24, w.baseMinW - ch.w);
      var minCH = Math.max(24, w.baseMinH - fullChromeH);
      w.minW = minCW + ch.w;
      w.minH = minCH + ch.h;
    } else {
      var cw = Math.max(10, w.logicalOuterW - ch.w);
      var chH = Math.max(10, w.logicalOuterH - ch.h);
      w.w = cw * S + ch.w;
      w.h = chH * S + ch.h;
      w.minW = w.w;
      w.minH = w.h;
    }
  }

  function toClientPoints(w, parts, px, py) {
    var cr = parts.clientRect;
    if (!w || !w.zoom2x || w.handlesOwnZoom) {
      return {
        local: { x: px - cr.x, y: py - cr.y },
        screen: { x: px, y: py },
        raw: { x: px, y: py }
      };
    }
    var lx = Math.floor((px - cr.x) / 2);
    var ly = Math.floor((py - cr.y) / 2);
    return {
      local: { x: lx, y: ly },
      screen: { x: cr.x + lx, y: cr.y + ly },
      raw: { x: px, y: py }
    };
  }

  function clientToDesktopPt(winId, pt) {
    var w = windowMap[winId];
    if (!w || !pt || !w.zoom2x || w.handlesOwnZoom) return pt;
    var cr = getWindowParts(w).clientRect;
    return {
      x: cr.x + (pt.x - cr.x) * 2,
      y: cr.y + (pt.y - cr.y) * 2
    };
  }

  function winFieldDesktopRect(w, r) {
    if (!w || !r || !w.zoom2x || w.handlesOwnZoom) return r;
    var cr = getWindowParts(w).clientRect;
    return {
      x: cr.x + (r.x - cr.x) * 2,
      y: cr.y + (r.y - cr.y) * 2,
      w: r.w * 2,
      h: r.h * 2
    };
  }

  function winCaretDesktop(w, caret) {
    if (!w || !caret || !w.zoom2x || w.handlesOwnZoom) return caret;
    var cr = getWindowParts(w).clientRect;
    return {
      x: cr.x + (caret.x - cr.x) * 2,
      y: cr.y + (caret.y - cr.y) * 2,
      h: caret.h * 2
    };
  }

  function getWindowRect(w) {
    if (w.maximized && w.maximizable) {
      return { x: 0, y: 0, w: deskW, h: deskH, frame: 0 };
    }
    var frame = (w.resizable || w.borderStyle === 'dialog') ? 4 : 1;
    return { x: w.x | 0, y: w.y | 0, w: w.w | 0, h: w.h | 0, frame: frame };
  }

  function getWindowParts(w) {
    var wr = getWindowRect(w);
    var noCh = isWindowNoChrome(w);
    var mdiChild = (!noCh && w.getMdiMaximizedChild) ? w.getMdiMaximizedChild(w) : null;
    return window.GDI.computeWindowParts(wr, {
      noChrome: noCh,
      minimizable: w.minimizable,
      maximizable: w.maximizable,
      menus: noCh ? [] : w.getMenus(w),
      mdiMaximizedChild: mdiChild
    });
  }

  function getTopOpenWindow() {
    for (var i = windows.length - 1; i >= 0; i--) {
      var w = windows[i];
      if (!w.closed && !w.minimized) return w;
    }
    return null;
  }

  function getActiveWindow() {
    if (focusTarget.kind !== 'window' || !focusTarget.id) return null;
    var w = windowMap[focusTarget.id];
    if (!w || w.closed || w.minimized) return null;
    return w;
  }

  function syncFocusFallback() {
    var topOpen = getTopOpenWindow();
    if (topOpen) {
      focusTarget = { kind: 'window', id: topOpen.id };
    } else {
      for (var i = windows.length - 1; i >= 0; i--) {
        if (!windows[i].closed && windows[i].minimized) {
          focusTarget = { kind: 'icon', id: windows[i].id };
          return;
        }
      }
      focusTarget = { kind: 'none', id: null };
    }
  }

  function bringToFront(w) {
    var idx = windows.indexOf(w);
    if (idx !== -1) windows.splice(idx, 1);
    if (w.alwaysOnTop) {
      windows.push(w);
      return;
    }
    var insertAt = windows.length;
    for (var i = 0; i < windows.length; i++) {
      if (windows[i].alwaysOnTop && !windows[i].closed && !windows[i].minimized) {
        insertAt = i;
        break;
      }
    }
    windows.splice(insertAt, 0, w);
  }

  function activateWindow(id) {
    var w = windowMap[id];
    if (!w || w.closed || w.minimized) return;
    bringToFront(w);
    focusTarget = { kind: 'window', id: w.id };
    updateFavicon(w, false);
    saveDesktopState();
    requestRedraw();
  }

  function updateFavicon(w, force) {
    if (!w || (!force && w.id === lastFaviconWinId)) return;
    var ic = getWindowIcon(w);
    if (!ic) return;
    var fav = document.getElementById('app-favicon');
    if (fav) {
      try {
        fav.href = ic.toDataURL('image/png');
        lastFaviconWinId = w.id;
      } catch (e) {}
    }
  }

  function getDesktopIconSlotRect(w) {
    var slotW = 74;
    var lines = window.GDI.wrapIconLabel(w.title, 78);
    var slotH = 38 + lines.length * 14;
    var ix = w.iconX;
    var iy = w.iconY;
    if (ix < 0 || iy < 0) {
      var autoPos = findFreeDesktopIconPos(w.id);
      ix = autoPos.x;
      iy = autoPos.y;
    }
    ix = Math.max(4, Math.min(deskW - slotW - 4, ix));
    iy = Math.max(4, Math.min(deskH - slotH - 2, iy));
    return { x: ix | 0, y: iy | 0, w: slotW, h: slotH };
  }

  function findFreeDesktopIconPos(excludeWinId) {
    var stepX = 82;
    var stepY = 68;
    var baseY = deskH - 70;
    for (var row = 0; row < 5; row++) {
      var sy = baseY - row * stepY;
      if (sy < 8) sy = 8;
      for (var col = 0; col < Math.max(1, Math.floor((deskW - 20) / stepX)); col++) {
        var sx = 12 + col * stepX;
        var cand = { x: sx, y: sy, w: 74, h: 62 };
        var conflict = false;
        for (var i = 0; i < windows.length; i++) {
          var other = windows[i];
          if (other.id === excludeWinId || other.closed || !other.minimized) continue;
          if (other.iconX < 0 || other.iconY < 0) continue;
          var oRect = { x: other.iconX, y: other.iconY, w: 74, h: 62 };
          if (rectsOverlap(cand, oRect)) {
            conflict = true;
            break;
          }
        }
        if (!conflict) {
          return { x: sx, y: sy };
        }
      }
    }
    return { x: 12, y: Math.max(8, baseY) };
  }

  function minimizeWindow(id, keepFocusOnNextWindow) {
    var w = windowMap[id];
    if (!w || w.closed || w.minimized) return;
    openMenu = null;
    hoverMenuIndex = -1;
    w.wasMaximized = w.maximized;
    w.minimized = true;
    if (w.iconX < 0 || w.iconY < 0) {
      var pos = findFreeDesktopIconPos(w.id);
      w.iconX = pos.x;
      w.iconY = pos.y;
    }
    if (keepFocusOnNextWindow) {
      syncFocusFallback();
    } else {
      var topOpen = getTopOpenWindow();
      if (topOpen) {
        focusTarget = { kind: 'window', id: topOpen.id };
        updateFavicon(topOpen);
      } else {
        focusTarget = { kind: 'icon', id: w.id };
      }
    }
    updateViewportSize();
    saveDesktopState();
    requestRedraw();
  }

  function restoreWindow(id, clearMaximized) {
    var w = windowMap[id];
    if (!w) return;
    openMenu = null;
    hoverMenuIndex = -1;
    var wasMin = w.minimized;
    w.closed = false;
    w.minimized = false;
    if (clearMaximized) {
      w.maximized = false;
      w.wasMaximized = false;
    } else if (wasMin) {
      w.maximized = !!(w.wasMaximized && w.maximizable);
    }
    updateViewportSize();
    clampWindowToDesktop(w);
    activateWindow(w.id);
  }

  function maximizeWindow(id) {
    var w = windowMap[id];
    if (!w || !w.maximizable) return;
    openMenu = null;
    hoverMenuIndex = -1;
    w.closed = false;
    w.minimized = false;
    w.maximized = true;
    w.wasMaximized = true;
    activateWindow(w.id);
    if (w.onWindowResize) w.onWindowResize(w);
  }

  function toggleMaximizeWindow(id) {
    var w = windowMap[id];
    if (!w || !w.maximizable) return;
    if (w.maximized) {
      w.maximized = false;
      w.wasMaximized = false;
    } else {
      w.maximized = true;
      w.wasMaximized = true;
    }
    saveDesktopState();
    if (w.onWindowResize) w.onWindowResize(w);
    requestRedraw();
  }

  function closeWindow(id, forceImmediate) {
    var w = windowMap[id];
    if (!w || w.closed) return;
    openMenu = null;
    hoverMenuIndex = -1;
    if (!forceImmediate && w.onCloseRequest) {
      var allow = w.onCloseRequest(w);
      if (allow === false) {
        requestRedraw();
        return;
      }
    }
    w.closed = true;
    w.minimized = false;
    w.maximized = false;
    w.wasMaximized = false;
    if (w.saveAppState) w.saveAppState();
    updateViewportSize();
    syncFocusFallback();
    var topOpen = getActiveWindow();
    if (topOpen) updateFavicon(topOpen);
    saveDesktopState();
    requestRedraw();
  }

  function launchApp(id, runMinimized) {
    var w = windowMap[id];
    if (!w) return false;
    openMenu = null;
    hoverMenuIndex = -1;
    var wasClosed = w.closed;
    w.closed = false;
    if (wasClosed && w.onLaunch) {
      w.onLaunch(w);
    }
    if (runMinimized) {
      w.minimized = true;
      if (w.iconX < 0 || w.iconY < 0) {
        var pos = findFreeDesktopIconPos(w.id);
        w.iconX = pos.x;
        w.iconY = pos.y;
      }
      updateViewportSize();
      saveDesktopState();
      requestRedraw();
      return true;
    }
    w.minimized = false;
    updateViewportSize();
    clampWindowToDesktop(w);
    activateWindow(w.id);
    return true;
  }

  function setWindowSize(id, newW, newH) {
    var w = windowMap[id];
    if (!w) return;
    if (!w.resizable) {
      w.logicalOuterW = newW | 0;
      w.logicalOuterH = newH | 0;
      syncWindowZoomBounds(w);
    } else {
      w.w = newW | 0;
      w.h = newH | 0;
    }
    updateViewportSize();
    if (w.x + w.w > deskW - 2) {
      w.x = Math.max(2, deskW - w.w - 4);
    }
    if (w.y + w.h > deskH - 2) {
      w.y = Math.max(2, deskH - w.h - 4);
    }
    clampWindowToDesktop(w);
    saveDesktopState();
    requestRedraw();
  }

  function setWindowZoom(id, enable2x) {
    var w = windowMap[id];
    if (!w) return;
    var next = !!enable2x;
    if (w.zoom2x === next) return;

    var ch = getWindowChromeSize(w);
    if (w.keepContainerOnZoom) {
      w.zoom2x = next;
      syncWindowZoomBounds(w);
    } else if (w.resizable) {
      if (next) {
        w.unzoomedRect = { x: w.x, y: w.y, w: w.w, h: w.h };
        var curCW = Math.max(24, w.w - ch.w);
        var curCH = Math.max(24, w.h - ch.h);
        w.zoom2x = true;
        syncWindowZoomBounds(w);
        if (!w.maximized) {
          w.w = Math.min(Math.max(w.minW, deskW - 4), Math.max(w.minW, curCW * 2 + ch.w));
          w.h = Math.min(Math.max(w.minH, deskH - 4), Math.max(w.minH, curCH * 2 + ch.h));
        }
      } else {
        w.zoom2x = false;
        syncWindowZoomBounds(w);
        if (!w.maximized) {
          if (w.unzoomedRect) {
            w.x = w.unzoomedRect.x;
            w.y = w.unzoomedRect.y;
            w.w = Math.max(w.minW, w.unzoomedRect.w);
            w.h = Math.max(w.minH, w.unzoomedRect.h);
          } else {
            w.w = Math.max(w.minW, Math.round((w.w - ch.w) / 2) + ch.w);
            w.h = Math.max(w.minH, Math.round((w.h - ch.h) / 2) + ch.h);
          }
        }
        w.unzoomedRect = null;
      }
    } else {
      w.zoom2x = next;
      syncWindowZoomBounds(w);
    }

    if (!w.keepContainerOnZoom && !w.maximized) {
      if (w.x + w.w > deskW - 2) {
        w.x = Math.max(2, deskW - w.w - 4);
      }
      if (w.y + w.h > deskH - 2) {
        w.y = Math.max(2, deskH - w.h - 4);
      }
      clampWindowToDesktop(w);
    }
    if (w.onWindowResize) w.onWindowResize(w);
    saveZoomState();
    saveDesktopState();
    requestRedraw();
  }

  function toggleWindowZoom(id) {
    var w = windowMap[id];
    if (!w) return;
    setWindowZoom(id, !w.zoom2x);
  }

  function isWindowZoomed(id) {
    var w = windowMap[id];
    return !!(w && w.zoom2x);
  }

  function refreshWindowChrome(id, prevChromeH) {
    var w = windowMap[id];
    if (!w) return;
    var ch = getWindowChromeSize(w);
    syncWindowZoomBounds(w);
    if (typeof prevChromeH === 'number' && !w.maximized) {
      var deltaH = ch.h - prevChromeH;
      w.h = Math.max(w.minH, w.h + deltaH);
      w.y = Math.max(0, w.y - deltaH);
    }
    clampWindowToDesktop(w);
    if (w.onWindowResize) w.onWindowResize(w);
    saveDesktopState();
    requestRedraw();
  }

  function startWindowMove(id, px, py) {
    var w = windowMap[id];
    if (!w || w.maximized || w.minimized || w.closed) return;
    captureWinId = null;
    var wrMove = getWindowRect(w);
    winTrack = {
      winId: w.id,
      mode: 'move',
      startMX: px,
      startMY: py,
      origRect: { x: wrMove.x, y: wrMove.y, w: wrMove.w, h: wrMove.h },
      curRect: { x: wrMove.x, y: wrMove.y, w: wrMove.w, h: wrMove.h }
    };
    requestRedraw();
  }

  function cascadeWindows() {
    var openWins = [];
    for (var i = 0; i < windows.length; i++) {
      if (!windows[i].closed && !windows[i].minimized) {
        openWins.push(windows[i]);
      }
    }
    var step = 24;
    for (var k = 0; k < openWins.length; k++) {
      var w = openWins[k];
      w.maximized = false;
      w.wasMaximized = false;
      w.x = 8 + k * step;
      w.y = 8 + k * step;
      if (w.resizable) {
        var prefW = w.zoom2x ? 920 : 540;
        var prefH = w.zoom2x ? 640 : 380;
        w.w = Math.max(w.minW, Math.min(prefW, deskW - w.x - 16));
        w.h = Math.max(w.minH, Math.min(prefH, deskH - w.y - 64));
      }
      clampWindowToDesktop(w);
      if (w.onWindowResize) w.onWindowResize(w);
    }
    if (openWins.length > 0) {
      activateWindow(openWins[openWins.length - 1].id);
    }
    saveDesktopState();
    requestRedraw();
  }

  function tileWindows() {
    var openWins = [];
    for (var i = 0; i < windows.length; i++) {
      if (!windows[i].closed && !windows[i].minimized) {
        openWins.push(windows[i]);
      }
    }
    var n = openWins.length;
    if (n === 0) return;
    var availH = Math.max(240, deskH - 64);
    var cols = n === 1 ? 1 : 2;
    var colW = Math.floor(deskW / cols);

    for (var k = 0; k < n; k++) {
      var w = openWins[k];
      w.maximized = false;
      w.wasMaximized = false;
      var col = k % cols;
      var itemsInCol = Math.ceil((n - col) / cols);
      var row = Math.floor(k / cols);
      var cellH = Math.floor(availH / itemsInCol);
      w.x = col * colW;
      w.y = row * cellH;
      if (w.resizable) {
        w.w = Math.max(w.minW, colW);
        w.h = Math.max(w.minH, cellH);
      }
      clampWindowToDesktop(w);
      if (w.onWindowResize) w.onWindowResize(w);
    }
    saveDesktopState();
    requestRedraw();
  }

  function arrangeDesktopIcons() {
    var stepX = 82;
    var idx = 0;
    for (var i = 0; i < windows.length; i++) {
      var w = windows[i];
      if (!w.closed && w.minimized) {
        w.iconX = 12 + idx * stepX;
        w.iconY = deskH - 70;
        idx++;
      }
    }
    saveDesktopState();
    requestRedraw();
  }

  // =========================================================================
  // 2. SYSTEM MENUS & DROPDOWN MENUS
  // =========================================================================

  function getSystemMenuItems(w) {
    var canRestore = w.maximized || w.minimized;
    var canMove = !w.maximized;
    var canSize = w.resizable && !w.maximized && !w.minimized;
    var canMin = w.minimizable !== false && !w.minimized;
    var canMax = w.maximizable !== false && !w.maximized;
    var items = [
      { id: 'sys_restore', label: '&Restore', accel: '', enabled: canRestore },
      { id: 'sys_move', label: '&Move', accel: '', enabled: canMove },
      { id: 'sys_size', label: '&Size', accel: '', enabled: canSize },
      { id: 'sys_minimize', label: 'Mi&nimize', accel: '', enabled: canMin },
      { id: 'sys_maximize', label: 'Ma&ximize', accel: '', enabled: canMax },
      { sep: true },
      { id: 'sys_close', label: '&Close', accel: 'Alt+F4', enabled: true },
      { sep: true },
      { id: 'sys_switch', label: 'S&witch To...', accel: 'Ctrl+Esc', enabled: true }
    ];
    if (w.canAlwaysOnTop) {
      items.push({ sep: true });
      items.push({ id: 'sys_ontop', label: 'Always on &Top', accel: '', enabled: true, checked: !!w.alwaysOnTop });
    }
    return items;
  }

  // Standardized Zoom 2x section always placed directly above About in every application
  function getEffectiveMenuItems(w, menuId) {
    var raw = w.getMenuItems(w, menuId) || [];
    if (menuId === 'mdi_sys') return raw;
    var aboutIdx = -1;
    for (var i = 0; i < raw.length; i++) {
      var it = raw[i];
      if (!it.sep && (it.id === 'about' || it.id === 'help_about')) {
        aboutIdx = i;
        break;
      }
    }
    if (aboutIdx === -1) return raw;

    var out = [];
    var hasSepBeforeAbout = aboutIdx > 0 && !!raw[aboutIdx - 1].sep;
    var copyUntil = hasSepBeforeAbout ? (aboutIdx - 1) : aboutIdx;
    for (var k = 0; k < copyUntil; k++) {
      out.push(raw[k]);
    }
    if (out.length > 0 && !out[out.length - 1].sep) {
      out.push({ sep: true });
    }
    out.push({
      id: 'sys_zoom2x',
      label: '&Zoom 2x',
      accel: '',
      enabled: true,
      checked: !!w.zoom2x
    });
    out.push({ sep: true });
    for (var r = aboutIdx; r < raw.length; r++) {
      out.push(raw[r]);
    }
    return out;
  }

  function getOpenMenuPopup() {
    if (!openMenu) return null;
    var w = windowMap[openMenu.winId];
    if (!w || w.closed) return null;

    var items = [];
    var ax = 4;
    var ay = 4;

    if (openMenu.menuId === 'icon_sys') {
      if (!w.minimized) return null;
      items = getSystemMenuItems(w);
      var ic = getDesktopIconSlotRect(w);
      var tempPop = window.GDI.computeMenuPopupRect(items, ic.x, 2, deskW, deskH);
      ax = ic.x;
      ay = Math.max(2, ic.y - tempPop.h - 2);
      return window.GDI.computeMenuPopupRect(items, ax, ay, deskW, deskH);
    }

    if (w.minimized) return null;
    var parts = getWindowParts(w);

    if (openMenu.menuId === 'sys') {
      items = getSystemMenuItems(w);
      ax = parts.sysBtnRect ? parts.sysBtnRect.x : parts.innerX;
      ay = parts.sysBtnRect ? (parts.sysBtnRect.y + parts.sysBtnRect.h + 1) : parts.innerY;
    } else if (openMenu.menuId === 'mdi_sys' && parts.mdiSysRect) {
      items = getEffectiveMenuItems(w, 'mdi_sys');
      ax = parts.mdiSysRect.x;
      ay = parts.mdiSysRect.y + parts.mdiSysRect.h + 1;
    } else {
      items = getEffectiveMenuItems(w, openMenu.menuId);
      for (var i = 0; i < parts.menuTabs.length; i++) {
        if (parts.menuTabs[i].id === openMenu.menuId) {
          ax = parts.menuTabs[i].rect.x;
          ay = parts.menuBarRect.y + parts.menuBarRect.h;
          break;
        }
      }
    }

    return window.GDI.computeMenuPopupRect(items, ax, ay, deskW, deskH);
  }

  function dispatchMenuCommand(winId, cmdId) {
    var w = windowMap[winId];
    openMenu = null;
    hoverMenuIndex = -1;
    menuBarDrag = false;
    if (!w) return;

    switch (cmdId) {
      case 'sys_restore':
        restoreWindow(w.id, true);
        break;
      case 'sys_minimize':
        minimizeWindow(w.id, false);
        break;
      case 'sys_maximize':
        maximizeWindow(w.id);
        break;
      case 'sys_close':
        closeWindow(w.id, false);
        break;
      case 'sys_switch':
        openTaskListModal();
        break;
      case 'sys_ontop':
        w.alwaysOnTop = !w.alwaysOnTop;
        bringToFront(w);
        if (w.onAlwaysOnTopChange) w.onAlwaysOnTopChange(w, w.alwaysOnTop);
        saveDesktopState();
        break;
      case 'sys_zoom2x':
        toggleWindowZoom(w.id);
        break;
      case 'sys_move':
      case 'sys_size':
        break;
      default:
        w.onMenuCommand(w, cmdId);
        break;
    }
    requestRedraw();
  }

  // =========================================================================
  // 3. MODAL DIALOGS (CUSTOM APP MODALS + TASKMAN + WINHELP + ABOUT + MSGBOX)
  // =========================================================================

  function centerDialog(w, h, ownerId, centerOnDesktop) {
    var owner = (!centerOnDesktop && ownerId) ? windowMap[ownerId] : (!centerOnDesktop ? getActiveWindow() : null);
    var base = (!owner || owner.minimized || owner.closed)
      ? { x: 0, y: 0, w: deskW, h: deskH }
      : getWindowRect(owner);
    var x = base.x + ((base.w - w) >> 1);
    var y = base.y + ((base.h - h) >> 1);
    x = Math.max(4, Math.min(deskW - w - 4, x));
    y = Math.max(4, Math.min(deskH - h - 4, y));
    return { x: x | 0, y: y | 0 };
  }

  function modalScale(m) {
    return (m && m.scale > 1) ? m.scale : 1;
  }

  function toModalLogicalPt(m, px, py) {
    var S = modalScale(m);
    if (S === 1) return { x: px, y: py };
    return {
      x: m.x + Math.floor((px - m.x) / S),
      y: m.y + Math.floor((py - m.y) / S)
    };
  }

  function modalFieldDesktopRect(m, r) {
    if (!m || !r) return r;
    var S = modalScale(m);
    if (S === 1) return r;
    return {
      x: m.x + (r.x - m.x) * S,
      y: m.y + (r.y - m.y) * S,
      w: r.w * S,
      h: r.h * S
    };
  }

  function openModal(spec) {
    openMenu = null;
    hoverMenuIndex = -1;
    menuBarDrag = false;
    var S = modalScale(spec);
    var pos = (typeof spec.x === 'number' && typeof spec.y === 'number')
      ? { x: spec.x | 0, y: spec.y | 0 }
      : centerDialog(spec.w * S, spec.h * S, spec.ownerId, !!spec.centerOnDesktop);
    spec.x = pos.x;
    spec.y = pos.y;
    spec.sysPressed = false;
    spec.dragging = null;
    caretVisible = true;
    caretAccMs = 0;
    modal = spec;
    syncSoftKeyboard(true);
    requestRedraw();
    return modal;
  }

  function closeModal() {
    modal = null;
    syncSoftKeyboard(false);
    requestRedraw();
  }

  // The native text field behind the on-screen keyboard. It is built here, with inline styles, so
  // it never depends on a cached copy of the page or its stylesheet (which disables text selection).
  function createSoftKeyboardField() {
    var el = document.createElement('input');
    el.type = 'text';
    el.id = 'win31-softkbd';
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('autocomplete', 'off');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('spellcheck', 'false');
    // 16px keeps iOS Safari from zooming in on focus; the caret is the one drawn on the canvas
    el.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;margin:0;padding:0;' +
      'box-sizing:border-box;border:0;border-radius:0;outline:0;background:transparent;color:transparent;' +
      'caret-color:transparent;opacity:0;font-size:16px;pointer-events:none;' +
      '-webkit-appearance:none;-webkit-user-select:text;user-select:text;';
    canvas.parentNode.appendChild(el);
    return el;
  }

  // The text target of the on-screen keyboard while fingers drive the desktop: the focused edit
  // box of the open dialog, else the editor of the active window (getEditField() on either)
  function getSoftKbdField() {
    if (!lastPointerWasTouch) return null;
    if (modal) return modal.getEditField ? modal.getEditField() : null;
    var w = getActiveWindow();
    return (w && w.getEditField) ? w.getEditField(w) : null;
  }

  // Lays the native field exactly over that edit box or editor (desktop pixels -> CSS pixels), so
  // a tap on it lands on a real text field: the one gesture every touch browser answers with its
  // keyboard. Without a text target the field is parked, unreachable, in the corner.
  function placeSoftKeyboardField() {
    var field = getSoftKbdField();
    var actW = modal ? null : getActiveWindow();
    var r = field
      ? (modal ? modalFieldDesktopRect(modal, field.rect) : winFieldDesktopRect(actW, field.rect))
      : null;
    var caret = (field && field.caret)
      ? (modal ? field.caret : winCaretDesktop(actW, field.caret))
      : null;
    var mode = field ? (field.stream ? 'stream' : 'mirror') : '';
    if (mode !== softKbdMode) {
      softKbdMode = mode;
      if (mode === 'stream') resetSoftKbdStream();
    }
    if (!field && document.activeElement === softKbd) softKbd.blur();

    var x = 0, y = 0, w = 1, h = 1, padL = 0, padT = 0, padB = 0;
    if (r) {
      var sx = canvas.offsetWidth / deskW;
      var sy = canvas.offsetHeight / deskH;
      x = Math.round(canvas.offsetLeft + r.x * sx);
      y = Math.round(canvas.offsetTop + r.y * sy);
      w = Math.max(1, Math.round(r.w * sx));
      h = Math.max(1, Math.round(r.h * sy));
      if (caret) {
        // Inner padding leaves the native caret where the editor draws its own: that is the spot
        // the browser keeps clear of its keyboard
        padL = Math.max(0, Math.min(w - 1, Math.round((caret.x - r.x) * sx)));
        padT = Math.max(0, Math.min(h - 1, Math.round((caret.y - r.y) * sy)));
        padB = Math.max(0, h - padT - Math.max(1, Math.round(caret.h * sy)));
      }
    }
    // An editor gets its own touches back (caret, selection) once the keyboard is known to be up
    var reach = (r && !openMenu && !(field.stream && softKbdShown)) ? 'auto' : 'none';
    var box = [x, y, w, h, padL, padT, padB, reach].join(',');
    if (box === softKbdBox) return;
    softKbdBox = box;
    softKbd.style.left = x + 'px';
    softKbd.style.top = y + 'px';
    softKbd.style.width = w + 'px';
    softKbd.style.height = h + 'px';
    softKbd.style.padding = padT + 'px 0 ' + padB + 'px ' + padL + 'px';
    softKbd.style.pointerEvents = reach;
  }

  // Touch devices only show their on-screen keyboard while a real text field has focus, so the
  // focused edit box of a dialog exposing getEditField() is mirrored into the native field.
  // The keyboard appears when summoned (dialog opened) or when a tap lands on the text target.
  function syncSoftKeyboard(summon, tapX, tapY) {
    var field = getSoftKbdField();
    placeSoftKeyboardField();
    if (!field) return;
    var actW = modal ? null : getActiveWindow();
    var hitRect = modal ? modalFieldDesktopRect(modal, field.rect) : winFieldDesktopRect(actW, field.rect);
    var focused = document.activeElement === softKbd;
    if (field.stream) {
      if (!focused && ptInRect(tapX, tapY, hitRect)) softKbd.focus();
      return;
    }
    if (!focused && !summon && !ptInRect(tapX, tapY, hitRect)) return;
    if (!focused || summon) {
      // Digits-only fields ask for the numeric keypad (pattern is what iOS 12 understands)
      if (field.numeric) {
        softKbd.setAttribute('inputmode', 'numeric');
        softKbd.setAttribute('pattern', '[0-9]*');
      } else {
        softKbd.removeAttribute('inputmode');
        softKbd.removeAttribute('pattern');
      }
      // The keyboard covers the lower part of the screen (well over half of it on a phone held
      // sideways): keep the dialog in the upper third
      var mh = modal.h * modalScale(modal);
      modal.y = Math.min(modal.y, Math.max(4, Math.floor(deskH / 3) - mh));
    }
    if (!focused) softKbd.focus();
    // A fully selected value is mirrored as empty, so the first typed character replaces it
    var mirror = field.selectAll ? '' : field.text;
    softKbd.maxLength = field.maxLen;
    if (softKbd.value !== mirror) softKbd.value = mirror;
  }

  // An editor is typed into through a one-character marker kept in the native field: what the
  // keyboard does to it is the keystroke (with the marker in place even Backspace on an empty
  // line produces an 'input' event, on every keyboard)
  function resetSoftKbdStream() {
    softKbd.removeAttribute('maxlength');
    softKbd.removeAttribute('inputmode');
    softKbd.removeAttribute('pattern');
    if (softKbd.value !== SOFT_KBD_MARK) softKbd.value = SOFT_KBD_MARK;
    softKbdPrev = SOFT_KBD_MARK;
  }

  function pumpSoftKbdStream(field) {
    var v = softKbd.value;
    var same = 0;
    var n = Math.min(v.length, softKbdPrev.length);
    while (same < n && v.charAt(same) === softKbdPrev.charAt(same)) same++;
    var del = softKbdPrev.length - same;
    var ins = softKbdChars(v.slice(same));
    // A marker replaced by text was not a character of the document
    if (same === 0 && ins) del--;
    softKbdPrev = v;
    if (!openMenu && (del > 0 || ins)) field.type(del, ins);
    // A word still being composed stays in the field until the keyboard commits it
    if (!softKbdComposing) resetSoftKbdStream();
  }

  // The system font draws Latin-1 only: the typographic punctuation a phone keyboard substitutes
  // becomes its plain form, and whatever else the font cannot draw is left out
  function softKbdChars(str) {
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c === 0x2018 || c === 0x2019 || c === 0x201A || c === 0x2032) out += '\'';
      else if (c === 0x201C || c === 0x201D || c === 0x201E || c === 0x2033) out += '"';
      else if (c === 0x2013) out += '-';
      else if (c === 0x2014) out += '--';
      else if (c === 0x2026) out += '...';
      else if (c === 0xA0) out += ' ';
      else if ((c >= 32 && c <= 126) || (c >= 161 && c <= 255)) out += str.charAt(i);
    }
    return out;
  }

  // Describes a dialog's focused edit box (a string property plus its selectAll flag) for getEditField()
  function editField(dlg, prop, maxLen, rect, numeric) {
    return {
      text: dlg[prop],
      maxLen: maxLen,
      selectAll: !!dlg.selectAll,
      rect: rect,
      numeric: !!numeric,
      setText: function (v) { dlg[prop] = v; dlg.selectAll = false; }
    };
  }

  function openAboutModal(opts) {
    var lines = opts.lines || [];
    var w = 368;
    var h = 200;
    openModal({
      kind: 'about',
      ownerId: opts.ownerId,
      caption: opts.caption || 'About Windows',
      icon: opts.icon || window.GDI.icons.progman,
      lines: lines,
      w: w,
      h: h,
      pressedBtn: null,
      draw: function (c, cl) {
        var G = window.GDI;
        if (this.icon) {
          c.drawImage(this.icon, cl.cx + 16, cl.cy + 14);
        }
        var tx = cl.cx + 62;
        for (var i = 0; i < this.lines.length; i++) {
          G.drawTextOn(c, this.lines[i], tx, cl.cy + 10 + i * 18, G.COLORS.black, false);
        }
        var sepY = cl.cy + 14 + this.lines.length * 18;
        c.fillStyle = G.COLORS.black;
        c.fillRect(tx, sepY, cl.cw - 76, 1);

        G.drawTextOn(c, '386 Enhanced Mode', tx, sepY + 8, G.COLORS.black, false);
        G.drawTextOn(c, 'Memory: 16,384 KB Free', tx, sepY + 26, G.COLORS.black, false);
        G.drawTextOn(c, 'System Resources: 86% Free', tx, sepY + 44, G.COLORS.black, false);

        var okRect = { x: cl.cx + cl.cw - 84, y: cl.cy + 12, w: 70, h: 24 };
        this._okRect = okRect;
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);
      },
      onDown: function (px, py) {
        if (ptInRect(px, py, this._okRect)) {
          this.pressedBtn = 'ok';
          requestRedraw();
        }
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb === 'ok' && ptInRect(px, py, this._okRect)) {
          closeModal();
        }
        requestRedraw();
      },
      onKey: function (e, code) {
        if (code === 13 || code === 32) {
          e.preventDefault();
          closeModal();
        }
      }
    });
  }

  function openMessageBox(opts) {
    var G = window.GDI;
    var lines = opts.lines || [opts.text || ''];
    var buttons = opts.buttons || [{ id: 'ok', label: 'OK', isDefault: true }];
    var icon = opts.icon || null;
    var maxLineW = 0;
    for (var i = 0; i < lines.length; i++) {
      var lw = G.measureText(lines[i], false);
      if (lw > maxLineW) maxLineW = lw;
    }
    var textOffset = icon ? 62 : 20;
    var w = Math.max(244, Math.min(deskW - 16, textOffset + maxLineW + 28));
    var h = Math.max(118, 66 + Math.max(icon ? 36 : 20, lines.length * 18) + 26);

    openModal({
      kind: 'msgbox',
      ownerId: opts.ownerId,
      caption: opts.caption || 'Windows',
      w: w,
      h: h,
      icon: icon,
      lines: lines,
      buttons: buttons,
      focusIdx: 0,
      pressedBtn: null,
      onResult: opts.onResult || function () {},
      draw: function (c, cl) {
        if (this.icon) {
          c.drawImage(this.icon, cl.cx + 16, cl.cy + 14);
        }
        var tx = this.icon ? (cl.cx + 60) : (cl.cx + ((cl.cw - maxLineW) >> 1));
        var ty = cl.cy + 16;
        for (var k = 0; k < this.lines.length; k++) {
          var lineX = this.icon ? tx : (cl.cx + ((cl.cw - G.measureText(this.lines[k], false)) >> 1));
          G.drawTextOn(c, this.lines[k], lineX, ty + k * 18, G.COLORS.black, false);
        }
        var btnW = 76;
        var btnH = 24;
        var gap = 12;
        var totalBtnW = this.buttons.length * btnW + (this.buttons.length - 1) * gap;
        var startX = cl.cx + ((cl.cw - totalBtnW) >> 1);
        var by = cl.cy + cl.ch - 34;
        this._btnRects = [];
        for (var b = 0; b < this.buttons.length; b++) {
          var br = { x: startX + b * (btnW + gap), y: by, w: btnW, h: btnH, btn: this.buttons[b], idx: b };
          this._btnRects.push(br);
          G.drawPushButton(
            c,
            br.x,
            br.y,
            br.w,
            br.h,
            br.btn.label,
            this.focusIdx === b,
            this.pressedBtn === br.btn.id,
            this.focusIdx === b,
            false
          );
        }
      },
      onDown: function (px, py) {
        if (!this._btnRects) return;
        for (var b = 0; b < this._btnRects.length; b++) {
          if (ptInRect(px, py, this._btnRects[b])) {
            this.focusIdx = b;
            this.pressedBtn = this._btnRects[b].btn.id;
            requestRedraw();
            return;
          }
        }
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb && this._btnRects) {
          for (var b = 0; b < this._btnRects.length; b++) {
            if (this._btnRects[b].btn.id === pb && ptInRect(px, py, this._btnRects[b])) {
              var cb = this.onResult;
              closeModal();
              cb(pb);
              return;
            }
          }
        }
        requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 9 || code === 37 || code === 39) {
          e.preventDefault();
          var dir = (code === 37) ? -1 : 1;
          this.focusIdx = (this.focusIdx + dir + this.buttons.length) % this.buttons.length;
          requestRedraw();
          return;
        }
        if (code === 13 || code === 32) {
          e.preventDefault();
          var chosen = this.buttons[this.focusIdx];
          var cb2 = this.onResult;
          closeModal();
          cb2(chosen.id);
          return;
        }
        if (key && key.length === 1) {
          var low = key.toLowerCase();
          for (var b = 0; b < this.buttons.length; b++) {
            if (G.stripMnemonic(this.buttons[b].label).mnemonicChar === low) {
              e.preventDefault();
              var cb3 = this.onResult;
              var bid = this.buttons[b].id;
              closeModal();
              cb3(bid);
              return;
            }
          }
        }
      }
    });
  }

  function openExitWindowsModal() {
    openMessageBox({
      ownerId: 'progman',
      caption: 'Exit Windows',
      icon: window.GDI.icons.exclamation,
      lines: [
        'This system is a replica of Microsoft',
        'Windows 3.11 running in your browser.',
        'There is no Windows session to end.'
      ],
      buttons: [{ id: 'ok', label: 'OK' }]
    });
  }

  // Authentic Windows 3.11 TASKMAN.EXE Task List (Ctrl+Esc or double-click empty desktop)
  function openTaskListModal() {
    var running = [];
    for (var i = windows.length - 1; i >= 0; i--) {
      if (!windows[i].closed) {
        running.push(windows[i]);
      }
    }
    var w = 344;
    var h = 198;
    openModal({
      kind: 'task_list',
      centerOnDesktop: true,
      caption: 'Task List',
      w: w,
      h: h,
      tasks: running,
      selectedIdx: 0,
      lastRowClickTime: 0,
      pressedBtn: null,
      draw: function (c, cl) {
        var G = window.GDI;
        var listRect = { x: cl.cx + 11, y: cl.cy + 10, w: cl.cw - 22, h: 90 };
        G.drawBox(c, listRect.x, listRect.y, listRect.w, listRect.h, G.COLORS.black);
        this._listRect = listRect;
        this._rowRects = [];

        for (var k = 0; k < this.tasks.length; k++) {
          var ry = listRect.y + 1 + k * 18;
          if (ry + 18 > listRect.y + listRect.h) break;
          var rr = { x: listRect.x + 1, y: ry, w: listRect.w - 2, h: 18, idx: k };
          this._rowRects.push(rr);
          var sel = k === this.selectedIdx;
          if (sel) {
            c.fillStyle = G.COLORS.activeCaption;
            c.fillRect(rr.x, rr.y, rr.w, rr.h);
          }
          G.drawTextOn(c, getWindowTitle(this.tasks[k]), rr.x + 6, rr.y + 1, sel ? G.COLORS.white : G.COLORS.black, false);
        }

        var bw = 104;
        var bh = 24;
        var gapX = 6;
        var sx = cl.cx + ((cl.cw - (3 * bw + 2 * gapX)) >> 1);
        var r1Y = cl.cy + 110;
        var r2Y = cl.cy + 138;

        this._btns = [
          { id: 'switch', label: '&Switch To', x: sx, y: r1Y, w: bw, h: bh, def: true },
          { id: 'end', label: '&End Task', x: sx + bw + gapX, y: r1Y, w: bw, h: bh },
          { id: 'cancel', label: 'Cancel', x: sx + 2 * (bw + gapX), y: r1Y, w: bw, h: bh },
          { id: 'cascade', label: '&Cascade', x: sx, y: r2Y, w: bw, h: bh },
          { id: 'tile', label: '&Tile', x: sx + bw + gapX, y: r2Y, w: bw, h: bh },
          { id: 'arrange', label: '&Arrange Icons', x: sx + 2 * (bw + gapX), y: r2Y, w: bw, h: bh }
        ];

        for (var b = 0; b < this._btns.length; b++) {
          var bt = this._btns[b];
          G.drawPushButton(c, bt.x, bt.y, bt.w, bt.h, bt.label, !!bt.def, this.pressedBtn === bt.id, !!bt.def, false);
        }
      },
      execTaskAction: function (id) {
        var target = this.tasks[this.selectedIdx];
        closeModal();
        if (id === 'switch' && target) {
          restoreWindow(target.id, false);
        } else if (id === 'end' && target) {
          closeWindow(target.id, false);
        } else if (id === 'cascade') {
          cascadeWindows();
        } else if (id === 'tile') {
          tileWindows();
        } else if (id === 'arrange') {
          arrangeDesktopIcons();
        }
      },
      onDown: function (px, py) {
        if (this._rowRects) {
          for (var i = 0; i < this._rowRects.length; i++) {
            if (ptInRect(px, py, this._rowRects[i])) {
              var now = Date.now();
              if (this.selectedIdx === i && now - this.lastRowClickTime < 380) {
                this.execTaskAction('switch');
                return;
              }
              this.selectedIdx = i;
              this.lastRowClickTime = now;
              requestRedraw();
              return;
            }
          }
        }
        if (this._btns) {
          for (var b = 0; b < this._btns.length; b++) {
            if (ptInRect(px, py, this._btns[b])) {
              this.pressedBtn = this._btns[b].id;
              requestRedraw();
              return;
            }
          }
        }
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb && this._btns) {
          for (var b = 0; b < this._btns.length; b++) {
            if (this._btns[b].id === pb && ptInRect(px, py, this._btns[b])) {
              if (pb === 'cancel') closeModal();
              else this.execTaskAction(pb);
              return;
            }
          }
        }
        requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 38 && this.tasks.length > 0) {
          e.preventDefault();
          this.selectedIdx = (this.selectedIdx - 1 + this.tasks.length) % this.tasks.length;
          requestRedraw();
        } else if (code === 40 && this.tasks.length > 0) {
          e.preventDefault();
          this.selectedIdx = (this.selectedIdx + 1) % this.tasks.length;
          requestRedraw();
        } else if (code === 13) {
          e.preventDefault();
          this.execTaskAction('switch');
        } else if (key && key.length === 1 && this._btns) {
          var low = key.toLowerCase();
          for (var b = 0; b < this._btns.length; b++) {
            if (window.GDI.stripMnemonic(this._btns[b].label).mnemonicChar === low) {
              e.preventDefault();
              this.execTaskAction(this._btns[b].id);
              return;
            }
          }
        }
      }
    });
  }

  // Reusable authentic Windows 3.11 WINHELP.EXE Hypertext Help Viewer
  function openWinHelpModal(opts) {
    var w = Math.min(468, deskW - 16);
    var h = Math.min(344, deskH - 16);
    var startTopic = opts.initialTopic || 'contents';
    openModal({
      kind: 'winhelp',
      ownerId: opts.ownerId,
      caption: opts.caption || 'Windows Help',
      w: w,
      h: h,
      topic: startTopic,
      history: [startTopic],
      topics: opts.topics || {},
      pressedBtn: null,
      links: [],
      draw: function (c, cl) {
        var G = window.GDI;
        var barH = 28;
        c.fillStyle = G.COLORS.btnFace;
        c.fillRect(cl.cx, cl.cy, cl.cw, barH);
        c.fillStyle = G.COLORS.black;
        c.fillRect(cl.cx, cl.cy + barH, cl.cw, 1);

        var bContents = { x: cl.cx + 6, y: cl.cy + 3, w: 74, h: 22 };
        var bSearch = { x: cl.cx + 84, y: cl.cy + 3, w: 68, h: 22 };
        var bBack = { x: cl.cx + 156, y: cl.cy + 3, w: 60, h: 22 };
        var bClose = { x: cl.cx + cl.cw - 70, y: cl.cy + 3, w: 64, h: 22 };
        var canBack = this.history.length > 1;

        G.drawPushButton(c, bContents.x, bContents.y, bContents.w, bContents.h, '&Contents', false, this.pressedBtn === 'contents', false, false);
        G.drawPushButton(c, bSearch.x, bSearch.y, bSearch.w, bSearch.h, '&Search', false, this.pressedBtn === 'search', false, false);
        G.drawPushButton(c, bBack.x, bBack.y, bBack.w, bBack.h, '&Back', false, this.pressedBtn === 'back', false, !canBack);
        G.drawPushButton(c, bClose.x, bClose.y, bClose.w, bClose.h, 'Close', true, this.pressedBtn === 'close', false, false);

        this._bar = { bContents: bContents, bSearch: bSearch, bBack: bBack, bClose: bClose, canBack: canBack };
        this.links = [];

        var page = this.topics[this.topic] || this.topics.contents;
        if (!page) return;

        var tx = cl.cx + 14;
        var ty = cl.cy + barH + 10;
        if (page.heading) {
          G.drawTextOn(c, page.heading, tx, ty, G.COLORS.helpGreen, false);
          ty += 24;
        }
        var rows = page.rows || [];
        for (var i = 0; i < rows.length; i++) {
          var row = rows[i];
          if (typeof row === 'string') {
            if (row.length > 0) {
              G.drawTextOn(c, row, tx, ty, G.COLORS.black, false);
            }
            ty += 17;
          } else if (row && row.link) {
            var lw = G.drawTextOn(c, row.label, tx, ty, G.COLORS.helpGreen, false);
            c.fillStyle = G.COLORS.helpGreen;
            c.fillRect(tx, ty + 14, lw, 1);
            this.links.push({ x: tx, y: ty, w: lw, h: 16, topic: row.link });
            ty += 21;
          }
        }
      },
      onDown: function (px, py) {
        var B = this._bar;
        if (!B) return;
        if (ptInRect(px, py, B.bContents)) { this.pressedBtn = 'contents'; requestRedraw(); }
        else if (ptInRect(px, py, B.bSearch)) { this.pressedBtn = 'search'; requestRedraw(); }
        else if (B.canBack && ptInRect(px, py, B.bBack)) { this.pressedBtn = 'back'; requestRedraw(); }
        else if (ptInRect(px, py, B.bClose)) { this.pressedBtn = 'close'; requestRedraw(); }
        else if (this.links) {
          for (var i = 0; i < this.links.length; i++) {
            if (ptInRect(px, py, this.links[i])) {
              var nt = this.links[i].topic;
              this.topic = nt;
              this.history.push(nt);
              requestRedraw();
              return;
            }
          }
        }
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var B = this._bar;
        if (pb && B) {
          if (pb === 'contents' && ptInRect(px, py, B.bContents)) {
            this.topic = 'contents';
            this.history.push('contents');
          } else if (pb === 'search' && ptInRect(px, py, B.bSearch)) {
            this.topic = this.topics.search ? 'search' : 'contents';
            this.history.push(this.topic);
          } else if (pb === 'back' && B.canBack && ptInRect(px, py, B.bBack)) {
            this.history.pop();
            this.topic = this.history[this.history.length - 1] || 'contents';
          } else if (pb === 'close' && ptInRect(px, py, B.bClose)) {
            closeModal();
            return;
          }
        }
        requestRedraw();
      },
      getCursor: function (px, py) {
        if (this.links) {
          for (var i = 0; i < this.links.length; i++) {
            if (ptInRect(px, py, this.links[i])) return window.GDI.cursors.hand;
          }
        }
        return window.GDI.cursors.arrow;
      },
      onKey: function (e, code) {
        if (code === 13) {
          e.preventDefault();
          closeModal();
        } else if (code === 8 && this.history.length > 1) {
          e.preventDefault();
          this.history.pop();
          this.topic = this.history[this.history.length - 1] || 'contents';
          requestRedraw();
        }
      }
    });
  }

  // =========================================================================
  // 4. PERSISTENCE (LOCALSTORAGE)
  // =========================================================================

  function saveZoomState() {
    if (!booted) return;
    try {
      var prefs = {};
      for (var i = 0; i < windows.length; i++) {
        prefs[windows[i].id] = !!windows[i].zoom2x;
      }
      window.localStorage.setItem(ZOOM_STORAGE_KEY, JSON.stringify({ v: 1, zoom: prefs }));
    } catch (e) {}
  }

  function loadZoomState() {
    try {
      var raw = window.localStorage.getItem(ZOOM_STORAGE_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== 1 || !parsed.zoom) return false;
      for (var i = 0; i < windows.length; i++) {
        var w = windows[i];
        w.zoom2x = !!parsed.zoom[w.id];
        syncWindowZoomBounds(w);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function saveDesktopState() {
    if (!booted) return;
    try {
      var order = [];
      var states = {};
      for (var i = 0; i < windows.length; i++) {
        var w = windows[i];
        order.push(w.id);
        states[w.id] = {
          x: w.x,
          y: w.y,
          w: w.w,
          h: w.h,
          maximized: w.maximized,
          wasMaximized: w.wasMaximized,
          minimized: w.minimized,
          closed: w.closed,
          alwaysOnTop: !!w.alwaysOnTop,
          iconX: w.iconX,
          iconY: w.iconY
        };
      }
      var payload = {
        v: 1,
        order: order,
        focusTarget: focusTarget,
        states: states
      };
      window.localStorage.setItem(DESKTOP_STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function saveAllStates() {
    saveZoomState();
    saveDesktopState();
    for (var i = 0; i < windows.length; i++) {
      if (windows[i].saveAppState) {
        windows[i].saveAppState();
      }
    }
  }

  function loadDesktopState() {
    try {
      var raw = window.localStorage.getItem(DESKTOP_STORAGE_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== 1 || !parsed.states) return false;

      for (var i = 0; i < windows.length; i++) {
        var w = windows[i];
        var st = parsed.states[w.id];
        if (st) {
          if (typeof st.x === 'number') w.x = st.x | 0;
          if (typeof st.y === 'number') w.y = st.y | 0;
          if (w.resizable) {
            if (typeof st.w === 'number') w.w = Math.max(w.minW, st.w | 0);
            if (typeof st.h === 'number') w.h = Math.max(w.minH, st.h | 0);
          }
          w.maximized = !!(st.maximized && w.maximizable);
          w.wasMaximized = !!(st.wasMaximized && w.maximizable);
          w.minimized = !!st.minimized;
          w.closed = !!st.closed;
          if (w.canAlwaysOnTop && typeof st.alwaysOnTop === 'boolean') {
            w.alwaysOnTop = st.alwaysOnTop;
          }
          if (typeof st.iconX === 'number') w.iconX = st.iconX | 0;
          if (typeof st.iconY === 'number') w.iconY = st.iconY | 0;
        }
      }

      // Program Manager is always running in a fresh Windows session
      if (windowMap.progman && windowMap.progman.closed) {
        windowMap.progman.closed = false;
      }

      if (Array.isArray(parsed.order)) {
        var sorted = [];
        for (var k = 0; k < parsed.order.length; k++) {
          var mw = windowMap[parsed.order[k]];
          if (mw && sorted.indexOf(mw) === -1) sorted.push(mw);
        }
        for (var r = 0; r < windows.length; r++) {
          if (sorted.indexOf(windows[r]) === -1) sorted.push(windows[r]);
        }
        windows = sorted;
      }

      if (parsed.focusTarget && parsed.focusTarget.kind) {
        focusTarget = parsed.focusTarget;
      }
      var act = getActiveWindow();
      if (!act && !(focusTarget.kind === 'icon' && windowMap[focusTarget.id] && windowMap[focusTarget.id].minimized)) {
        syncFocusFallback();
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 5. VIEWPORT SIZING & RENDER PIPELINE
  // =========================================================================

  function clampWindowToDesktop(w) {
    if (w.resizable) {
      if (w.w > deskW) w.w = Math.max(Math.min(w.minW, deskW), deskW);
      if (w.h > deskH) w.h = Math.max(Math.min(w.minH, deskH), deskH);
    }
    if (w.x + 48 > deskW) w.x = Math.max(0, deskW - w.w);
    if (w.y + 28 > deskH) w.y = Math.max(0, deskH - w.h);
    if (w.x < -w.w + 48) w.x = 0;
    if (w.y < 0) w.y = 0;
  }

  function updateViewportSize() {
    var vw = window.innerWidth || document.documentElement.clientWidth || 640;
    var vh = window.innerHeight || document.documentElement.clientHeight || 480;
    var dpr = window.devicePixelRatio || 1;

    // Fixed Windows 3.11 640x480 VGA desktop baseline: Zoom 2x NEVER alters the desktop container or 1x chrome scale
    var cssW, cssH;
    if (vw >= 600 && vh >= 440) {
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

    for (var i = 0; i < windows.length; i++) {
      clampWindowToDesktop(windows[i]);
    }
    requestRedraw();
  }

  function drawZoomedRect(targetCtx, destRect, drawFn) {
    if (!destRect || destRect.w <= 0 || destRect.h <= 0) return;
    var lw = Math.max(1, Math.ceil(destRect.w / 2));
    var lh = Math.max(1, Math.ceil(destRect.h / 2));
    if (zoomBufCanvas.width < lw) zoomBufCanvas.width = lw;
    if (zoomBufCanvas.height < lh) zoomBufCanvas.height = lh;
    zoomBufCtx.save();
    zoomBufCtx.imageSmoothingEnabled = false;
    zoomBufCtx.beginPath();
    zoomBufCtx.rect(0, 0, lw, lh);
    zoomBufCtx.clip();
    zoomBufCtx.translate(-destRect.x, -destRect.y);
    drawFn(zoomBufCtx, { x: destRect.x, y: destRect.y, w: lw, h: lh });
    zoomBufCtx.restore();

    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.rect(destRect.x, destRect.y, destRect.w, destRect.h);
    targetCtx.clip();
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.drawImage(zoomBufCanvas, 0, 0, lw, lh, destRect.x, destRect.y, lw * 2, lh * 2);
    targetCtx.restore();
  }

  function renderFrame() {
    var G = window.GDI;
    ctx.imageSmoothingEnabled = false;

    // 1. Official Windows 3.11 #c0c0c0 Desktop
    ctx.fillStyle = G.COLORS.desktop;
    ctx.fillRect(0, 0, deskW, deskH);

    // 2. Minimized Desktop Icons (bottom of Z-order on the desktop surface)
    for (var i = 0; i < windows.length; i++) {
      var iw = windows[i];
      if (!iw.closed && iw.minimized) {
        var slot = getDesktopIconSlotRect(iw);
        var icSelected = !modal && focusTarget.kind === 'icon' && focusTarget.id === iw.id;
        G.drawIconWithLabel(ctx, getWindowIcon(iw), iw.title, slot.x, slot.y, slot.w, icSelected);
      }
    }

    // 3. Open Windows in Z-order (bottom to top)
    var activeWin = getActiveWindow();
    for (var k = 0; k < windows.length; k++) {
      var w = windows[k];
      if (w.closed || w.minimized) continue;

      var parts = getWindowParts(w);
      var isWinActive = !modal && activeWin === w;
      var sysInv = !!(openMenu && openMenu.winId === w.id && openMenu.menuId === 'sys');
      var mdiSysInv = !!(openMenu && openMenu.winId === w.id && openMenu.menuId === 'mdi_sys');
      var minPr = !!(titleBtnDrag && titleBtnDrag.winId === w.id && titleBtnDrag.btn === 'min' && titleBtnDrag.pressed);
      var maxPr = !!(titleBtnDrag && titleBtnDrag.winId === w.id && titleBtnDrag.btn === 'max' && titleBtnDrag.pressed);
      var mdiRestPr = !!(titleBtnDrag && titleBtnDrag.winId === w.id && titleBtnDrag.btn === 'mdi_restore' && titleBtnDrag.pressed);
      var openMenuForWin = (openMenu && openMenu.winId === w.id) ? openMenu.menuId : null;

      G.drawWindowFrameAndChrome(ctx, parts, {
        active: isWinActive,
        title: getWindowTitle(w),
        maximized: w.maximized,
        borderStyle: w.borderStyle,
        sysInverted: sysInv,
        mdiSysInverted: mdiSysInv,
        minPressed: minPr,
        maxPressed: maxPr,
        mdiRestorePressed: mdiRestPr,
        openMenuId: openMenuForWin
      });

      if (parts.clientRect.w > 0 && parts.clientRect.h > 0) {
        if (w.zoom2x && !w.handlesOwnZoom) {
          drawZoomedRect(ctx, parts.clientRect, function (zCtx, logicalRect) {
            w.drawClient(zCtx, w, logicalRect, isWinActive);
          });
        } else {
          ctx.save();
          ctx.beginPath();
          ctx.rect(parts.clientRect.x, parts.clientRect.y, parts.clientRect.w, parts.clientRect.h);
          ctx.clip();
          w.drawClient(ctx, w, parts.clientRect, isWinActive);
          ctx.restore();
        }
      }

      if (w.drawOverlay) {
        w.drawOverlay(ctx, w, parts, isWinActive);
      }
    }

    // 4. Open Dropdown Menu (Top-level or Icon System Menu)
    if (openMenu) {
      var pop = getOpenMenuPopup();
      if (pop) {
        G.drawDropdownMenu(ctx, pop, hoverMenuIndex);
      }
    }

    // 5. Modal Dialog
    if (modal) {
      var mScale = modalScale(modal);
      if (mScale > 1) {
        ctx.save();
        ctx.translate(modal.x, modal.y);
        ctx.scale(mScale, mScale);
        ctx.translate(-modal.x, -modal.y);
        ctx.imageSmoothingEnabled = false;
      }
      var cl = G.drawDialogFrame(ctx, modal);
      modal._client = cl;
      if (modal.draw) {
        modal.draw(ctx, cl, caretVisible);
      }
      if (mScale > 1) {
        ctx.restore();
      }
    }
    placeSoftKeyboardField();

    // 6. Windows 3.11 4px Checkerboard XOR Tracking Frame (Move / Resize)
    if (winTrack && winTrack.curRect) {
      G.drawXorTrackingRect(ctx, winTrack.curRect, null);
    }
    if (modal && modal.dragging && modal.dragging.curRect) {
      G.drawXorTrackingRect(ctx, modal.dragging.curRect, null);
    }

    flushPrescale();
  }

  function flushPrescale() {
    if (useSharpPrescale) {
      prescaleCtx.imageSmoothingEnabled = false;
      prescaleCtx.drawImage(fbCanvas, 0, 0, deskW, deskH, 0, 0, prescaleCanvas.width, prescaleCanvas.height);
      displayCtx.imageSmoothingEnabled = true;
      displayCtx.drawImage(prescaleCanvas, 0, 0, prescaleCanvas.width, prescaleCanvas.height, 0, 0, canvas.width, canvas.height);
    }
  }

  // =========================================================================
  // 6. INPUT HIT-TESTING & EVENT ROUTING
  // =========================================================================

  function getResizeEdgeForWindow(w, px, py, isTouch) {
    if (!w || !w.resizable || w.maximized || w.minimized || w.closed) return null;
    var wr = getWindowRect(w);
    var pad = isTouch ? 6 : 0;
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

  function findTopHitWindow(px, py, isTouch) {
    for (var i = windows.length - 1; i >= 0; i--) {
      var w = windows[i];
      if (w.closed || w.minimized) continue;
      var wr = getWindowRect(w);
      if (ptInRect(px, py, wr) || getResizeEdgeForWindow(w, px, py, isTouch)) {
        return w;
      }
    }
    return null;
  }

  function findHitDesktopIcon(px, py) {
    for (var i = windows.length - 1; i >= 0; i--) {
      var w = windows[i];
      if (w.closed || !w.minimized) continue;
      var slot = getDesktopIconSlotRect(w);
      if (ptInRect(px, py, slot)) return w;
    }
    return null;
  }

  function updateMouseCursor(px, py) {
    var G = window.GDI;
    if (!G || !G.cursors.arrow) return;

    if (modal) {
      if (modal.getCursor) {
        var mpt = toModalLogicalPt(modal, px, py);
        canvas.style.cursor = modal.getCursor(mpt.x, mpt.y) || G.cursors.arrow;
      } else {
        canvas.style.cursor = G.cursors.arrow;
      }
      return;
    }

    if (openMenu || winTrack || captureWinId) return;

    var hitWin = findTopHitWindow(px, py, false);
    if (hitWin) {
      var edge = getResizeEdgeForWindow(hitWin, px, py, false);
      if (edge === 'n' || edge === 's') { canvas.style.cursor = G.cursors.ns; return; }
      if (edge === 'e' || edge === 'w') { canvas.style.cursor = G.cursors.ew; return; }
      if (edge === 'nw' || edge === 'se') { canvas.style.cursor = G.cursors.nwse; return; }
      if (edge === 'ne' || edge === 'sw') { canvas.style.cursor = G.cursors.nesw; return; }

      var parts = getWindowParts(hitWin);
      if (ptInRect(px, py, parts.clientRect) && hitWin.getCursor) {
        var cPts = toClientPoints(hitWin, parts, px, py);
        var customCur = hitWin.getCursor(hitWin, cPts.local, cPts.screen, cPts.raw);
        if (customCur) {
          canvas.style.cursor = customCur;
          return;
        }
      }
    }
    canvas.style.cursor = G.cursors.arrow;
  }

  function handleModalPointerDown(px, py, button) {
    if (!modal || !modal._client) return;
    if (button === 2) return;
    var c = modal._client;
    var S = modalScale(modal);
    var lpt = toModalLogicalPt(modal, px, py);

    if (ptInRect(lpt.x, lpt.y, c.sysRect)) {
      modal.sysPressed = true;
      requestRedraw();
      return;
    }
    if (ptInRect(lpt.x, lpt.y, c.titleRect)) {
      modal.dragging = {
        startMX: px,
        startMY: py,
        origX: modal.x,
        origY: modal.y,
        curRect: { x: modal.x, y: modal.y, w: modal.w * S, h: modal.h * S }
      };
      requestRedraw();
      return;
    }
    if (modal.onDown) {
      modal.onDown(lpt.x, lpt.y, button);
    }
    syncSoftKeyboard(false, px, py);
  }

  function handleModalPointerMove(px, py) {
    if (!modal) return;
    if (modal.dragging) {
      var S = modalScale(modal);
      var mw = modal.w * S;
      var mh = modal.h * S;
      var nx = modal.dragging.origX + (px - modal.dragging.startMX);
      var ny = modal.dragging.origY + (py - modal.dragging.startMY);
      nx = Math.max(0, Math.min(deskW - mw, nx));
      ny = Math.max(0, Math.min(deskH - mh, ny));
      modal.dragging.curRect = { x: nx, y: ny, w: mw, h: mh };
      requestRedraw();
    } else if (modal.onMove) {
      var lpt = toModalLogicalPt(modal, px, py);
      modal.onMove(lpt.x, lpt.y);
    }
    updateMouseCursor(px, py);
  }

  function handleModalPointerUp(px, py, button) {
    if (!modal) return;
    if (modal.dragging) {
      modal.x = modal.dragging.curRect.x;
      modal.y = modal.dragging.curRect.y;
      modal.dragging = null;
      requestRedraw();
      return;
    }
    var lpt = toModalLogicalPt(modal, px, py);
    if (modal.sysPressed) {
      modal.sysPressed = false;
      if (modal._client && ptInRect(lpt.x, lpt.y, modal._client.sysRect)) {
        if (modal.onCancel) modal.onCancel();
        else closeModal();
      }
      requestRedraw();
      return;
    }
    if (modal.onUp) {
      modal.onUp(lpt.x, lpt.y, button);
    }
  }

  function onPointerDown(px, py, button, modifiers, isTouch) {
    if (modal) {
      handleModalPointerDown(px, py, button);
      return;
    }

    // If a client window already holds capture (e.g. holding Left then pressing Right for Minesweeper chord!)
    if (captureWinId) {
      var capWin = windowMap[captureWinId];
      if (capWin && !capWin.closed && !capWin.minimized && capWin.onPointerDown) {
        var capParts = getWindowParts(capWin);
        var capPts = toClientPoints(capWin, capParts, px, py);
        capWin.onPointerDown(
          capWin,
          capPts.local,
          capPts.screen,
          button,
          modifiers,
          isTouch,
          capPts.raw
        );
      }
      return;
    }

    // 1. Open Dropdown Menu handling
    if (openMenu) {
      var pop = getOpenMenuPopup();
      if (pop && ptInRect(px, py, pop)) {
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

      // Clicking menu bar / sys button of the same window while menu is open
      var menuOwner = windowMap[openMenu.winId];
      if (menuOwner && !menuOwner.closed && !menuOwner.minimized) {
        var mp = getWindowParts(menuOwner);
        if (ptInRect(px, py, mp.sysBtnRect)) {
          var nowSys = Date.now();
          if (openMenu.menuId === 'sys' && lastSysClick.id === menuOwner.id && nowSys - lastSysClick.time < 380) {
            lastSysClick.time = 0;
            openMenu = null;
            closeWindow(menuOwner.id, false);
            return;
          }
          lastSysClick = { id: menuOwner.id, time: nowSys };
          openMenu = openMenu.menuId === 'sys' ? null : { winId: menuOwner.id, menuId: 'sys' };
          hoverMenuIndex = -1;
          requestRedraw();
          return;
        }
        if (mp.mdiSysRect && ptInRect(px, py, mp.mdiSysRect)) {
          var nowMdi = Date.now();
          if (openMenu.menuId === 'mdi_sys' && lastMdiSysClick.id === menuOwner.id && nowMdi - lastMdiSysClick.time < 380) {
            lastMdiSysClick.time = 0;
            openMenu = null;
            menuOwner.onMenuCommand(menuOwner, 'mdi_close');
            requestRedraw();
            return;
          }
          lastMdiSysClick = { id: menuOwner.id, time: nowMdi };
          openMenu = openMenu.menuId === 'mdi_sys' ? null : { winId: menuOwner.id, menuId: 'mdi_sys' };
          hoverMenuIndex = -1;
          requestRedraw();
          return;
        }
        for (var t = 0; t < mp.menuTabs.length; t++) {
          if (ptInRect(px, py, mp.menuTabs[t].rect)) {
            var mTab = mp.menuTabs[t];
            if (mTab.enabled === false) {
              openMenu = null;
              hoverMenuIndex = -1;
              menuBarDrag = false;
              requestRedraw();
              return;
            }
            if (mTab.isCommand) {
              dispatchMenuCommand(menuOwner.id, mTab.id);
              return;
            }
            var tid = mTab.id;
            openMenu = openMenu.menuId === tid ? null : { winId: menuOwner.id, menuId: tid };
            hoverMenuIndex = -1;
            requestRedraw();
            return;
          }
        }
      }

      openMenu = null;
      hoverMenuIndex = -1;
      menuBarDrag = false;
      requestRedraw();
    }

    // 2. Check Top-most Hit Open Window
    var hitWin = findTopHitWindow(px, py, isTouch);
    if (hitWin) {
      activateWindow(hitWin.id);

      // Right or Middle mouse button goes straight to client area if inside clientRect
      if (button !== 0) {
        var rcParts = getWindowParts(hitWin);
        if (ptInRect(px, py, rcParts.clientRect) && hitWin.onPointerDown) {
          var rcPts = toClientPoints(hitWin, rcParts, px, py);
          captureWinId = hitWin.id;
          hitWin.onPointerDown(
            hitWin,
            rcPts.local,
            rcPts.screen,
            button,
            modifiers,
            isTouch,
            rcPts.raw
          );
        }
        return;
      }

      // Resize border check
      var resizeDir = getResizeEdgeForWindow(hitWin, px, py, isTouch);
      if (resizeDir) {
        var wr0 = getWindowRect(hitWin);
        winTrack = {
          winId: hitWin.id,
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

      var parts = getWindowParts(hitWin);

      // Control-Menu Button
      if (ptInRect(px, py, parts.sysBtnRect)) {
        var nowS2 = Date.now();
        if (lastSysClick.id === hitWin.id && nowS2 - lastSysClick.time < 380) {
          lastSysClick.time = 0;
          closeWindow(hitWin.id, false);
          return;
        }
        lastSysClick = { id: hitWin.id, time: nowS2 };
        openMenu = { winId: hitWin.id, menuId: 'sys' };
        hoverMenuIndex = -1;
        menuBarDrag = true;
        requestRedraw();
        return;
      }

      // Minimize / Maximize Buttons
      if (parts.minBtnRect && ptInRect(px, py, parts.minBtnRect)) {
        titleBtnDrag = { winId: hitWin.id, btn: 'min', pressed: true };
        requestRedraw();
        return;
      }
      if (parts.maxBtnRect && ptInRect(px, py, parts.maxBtnRect)) {
        titleBtnDrag = { winId: hitWin.id, btn: 'max', pressed: true };
        requestRedraw();
        return;
      }

      // Title Bar Caption Area (double-click toggles maximize if maximizable; drag moves when not maximized)
      if (ptInRect(px, py, parts.captionAreaRect)) {
        var nowTb = Date.now();
        if (hitWin.maximizable && lastTitleTap.id === hitWin.id && nowTb - lastTitleTap.time < 380) {
          lastTitleTap.time = 0;
          toggleMaximizeWindow(hitWin.id);
          return;
        }
        lastTitleTap = { id: hitWin.id, time: nowTb };
        if (!hitWin.maximized) {
          var wrMove = getWindowRect(hitWin);
          winTrack = {
            winId: hitWin.id,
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

      // Maximized MDI Child buttons on Program Manager's Menu Bar
      if (parts.mdiSysRect && ptInRect(px, py, parts.mdiSysRect)) {
        var nowM2 = Date.now();
        if (lastMdiSysClick.id === hitWin.id && nowM2 - lastMdiSysClick.time < 380) {
          lastMdiSysClick.time = 0;
          hitWin.onMenuCommand(hitWin, 'mdi_close');
          requestRedraw();
          return;
        }
        lastMdiSysClick = { id: hitWin.id, time: nowM2 };
        openMenu = { winId: hitWin.id, menuId: 'mdi_sys' };
        hoverMenuIndex = -1;
        menuBarDrag = true;
        requestRedraw();
        return;
      }
      if (parts.mdiRestoreRect && ptInRect(px, py, parts.mdiRestoreRect)) {
        titleBtnDrag = { winId: hitWin.id, btn: 'mdi_restore', pressed: true };
        requestRedraw();
        return;
      }

      // Menu Bar Tabs
      for (var m = 0; m < parts.menuTabs.length; m++) {
        if (ptInRect(px, py, parts.menuTabs[m].rect)) {
          var hitTab = parts.menuTabs[m];
          if (hitTab.enabled === false) {
            requestRedraw();
            return;
          }
          if (hitTab.isCommand) {
            dispatchMenuCommand(hitWin.id, hitTab.id);
            return;
          }
          openMenu = { winId: hitWin.id, menuId: hitTab.id };
          hoverMenuIndex = -1;
          menuBarDrag = true;
          requestRedraw();
          return;
        }
      }

      // Client Area
      if (ptInRect(px, py, parts.clientRect) && hitWin.onPointerDown) {
        var downPts = toClientPoints(hitWin, parts, px, py);
        captureWinId = hitWin.id;
        hitWin.onPointerDown(
          hitWin,
          downPts.local,
          downPts.screen,
          button,
          modifiers,
          isTouch,
          downPts.raw
        );
        return;
      }
      return;
    }

    // 3. Check Minimized Desktop Icons
    if (button === 0) {
      var hitIconWin = findHitDesktopIcon(px, py);
      if (hitIconWin) {
        focusTarget = { kind: 'icon', id: hitIconWin.id };
        var nowIc = Date.now();
        if (lastIconTap.id === hitIconWin.id && nowIc - lastIconTap.time < 400) {
          lastIconTap.time = 0;
          restoreWindow(hitIconWin.id, false);
          return;
        }
        lastIconTap = { id: hitIconWin.id, time: nowIc };
        var icSlot = getDesktopIconSlotRect(hitIconWin);
        iconDrag = {
          winId: hitIconWin.id,
          startMX: px,
          startMY: py,
          origX: icSlot.x,
          origY: icSlot.y,
          moved: false
        };
        requestRedraw();
        return;
      }

      // 4. Empty Desktop: Double-click opens Windows 3.11 Task List!
      var nowDesk = Date.now();
      if (
        nowDesk - lastDesktopTapTime < 380 &&
        Math.abs(px - lastDesktopTapX) < 20 &&
        Math.abs(py - lastDesktopTapY) < 20
      ) {
        lastDesktopTapTime = 0;
        openTaskListModal();
        return;
      }
      lastDesktopTapTime = nowDesk;
      lastDesktopTapX = px;
      lastDesktopTapY = py;
      syncFocusFallback();
      requestRedraw();
    }
  }

  function onPointerMove(px, py, modifiers) {
    if (modal) {
      handleModalPointerMove(px, py);
      return;
    }

    if (iconDrag) {
      var icWin = windowMap[iconDrag.winId];
      if (icWin) {
        var dxIc = px - iconDrag.startMX;
        var dyIc = py - iconDrag.startMY;
        if (Math.abs(dxIc) > 3 || Math.abs(dyIc) > 3) {
          iconDrag.moved = true;
          icWin.iconX = Math.max(4, Math.min(deskW - 78, iconDrag.origX + dxIc));
          icWin.iconY = Math.max(4, Math.min(deskH - 64, iconDrag.origY + dyIc));
          requestRedraw();
        }
      }
      return;
    }

    if (openMenu) {
      var mw = windowMap[openMenu.winId];
      if (mw && !mw.closed && !mw.minimized && openMenu.menuId !== 'icon_sys') {
        var mp = getWindowParts(mw);
        if (ptInRect(px, py, mp.sysBtnRect) && openMenu.menuId !== 'sys') {
          openMenu = { winId: mw.id, menuId: 'sys' }; hoverMenuIndex = -1; requestRedraw();
        } else if (mp.mdiSysRect && ptInRect(px, py, mp.mdiSysRect) && openMenu.menuId !== 'mdi_sys') {
          openMenu = { winId: mw.id, menuId: 'mdi_sys' }; hoverMenuIndex = -1; requestRedraw();
        } else {
          for (var t = 0; t < mp.menuTabs.length; t++) {
            if (!mp.menuTabs[t].isCommand && mp.menuTabs[t].enabled !== false &&
                ptInRect(px, py, mp.menuTabs[t].rect) && openMenu.menuId !== mp.menuTabs[t].id) {
              openMenu = { winId: mw.id, menuId: mp.menuTabs[t].id };
              hoverMenuIndex = -1;
              requestRedraw();
              break;
            }
          }
        }
      }

      var pop = getOpenMenuPopup();
      var newHover = -1;
      if (pop && ptInRect(px, py, pop)) {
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

    if (titleBtnDrag) {
      var tw = windowMap[titleBtnDrag.winId];
      if (tw) {
        var tp = getWindowParts(tw);
        var targetR = titleBtnDrag.btn === 'min'
          ? tp.minBtnRect
          : (titleBtnDrag.btn === 'max' ? tp.maxBtnRect : tp.mdiRestoreRect);
        var inside = ptInRect(px, py, targetR);
        if (inside !== titleBtnDrag.pressed) {
          titleBtnDrag.pressed = inside;
          requestRedraw();
        }
      }
      return;
    }

    if (winTrack) {
      var trWin = windowMap[winTrack.winId];
      if (trWin) {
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
            rw = Math.max(trWin.minW, Math.min(deskW - rx, o.w + dmx));
          }
          if (dir.indexOf('s') !== -1) {
            rh = Math.max(trWin.minH, Math.min(deskH - ry, o.h + dmy));
          }
          if (dir.indexOf('w') !== -1) {
            var newLeft = Math.max(0, Math.min(o.x + o.w - trWin.minW, o.x + dmx));
            rw = o.x + o.w - newLeft;
            rx = newLeft;
          }
          if (dir.indexOf('n') !== -1) {
            var newTop = Math.max(0, Math.min(o.y + o.h - trWin.minH, o.y + dmy));
            rh = o.y + o.h - newTop;
            ry = newTop;
          }
          winTrack.curRect = { x: rx, y: ry, w: rw, h: rh };
        }
        requestRedraw();
      }
      return;
    }

    if (captureWinId) {
      var cw = windowMap[captureWinId];
      if (cw && !cw.closed && !cw.minimized && cw.onPointerMove) {
        var cp = getWindowParts(cw);
        var movePts = toClientPoints(cw, cp, px, py);
        cw.onPointerMove(
          cw,
          movePts.local,
          movePts.screen,
          modifiers,
          movePts.raw
        );
      }
      return;
    }

    // Hover notification for top window (e.g. XYZZY pixel in Minesweeper!)
    var hoverWin = findTopHitWindow(px, py, false);
    if (hoverWin && hoverWin.onPointerMove) {
      var hp = getWindowParts(hoverWin);
      if (ptInRect(px, py, hp.clientRect)) {
        var hovPts = toClientPoints(hoverWin, hp, px, py);
        hoverWin.onPointerMove(
          hoverWin,
          hovPts.local,
          hovPts.screen,
          modifiers,
          hovPts.raw
        );
      }
    }

    updateMouseCursor(px, py);
  }

  function onPointerUp(px, py, button, modifiers) {
    if (modal) {
      handleModalPointerUp(px, py, button);
      return;
    }

    if (iconDrag) {
      var icId = iconDrag.winId;
      var wasMoved = iconDrag.moved;
      iconDrag = null;
      if (wasMoved) {
        saveDesktopState();
      } else {
        var icW = windowMap[icId];
        if (icW && icW.minimized) {
          openMenu = (openMenu && openMenu.winId === icId && openMenu.menuId === 'icon_sys')
            ? null
            : { winId: icId, menuId: 'icon_sys' };
          hoverMenuIndex = -1;
        }
      }
      requestRedraw();
      return;
    }

    if (openMenu && menuBarDrag) {
      menuBarDrag = false;
      var pop = getOpenMenuPopup();
      if (pop && ptInRect(px, py, pop) && hoverMenuIndex >= 0) {
        var chosen = pop.itemRects[hoverMenuIndex].item;
        if (chosen && !chosen.sep && chosen.enabled !== false) {
          dispatchMenuCommand(openMenu.winId, chosen.id);
        }
      }
      requestRedraw();
      return;
    }

    if (titleBtnDrag) {
      var tbd = titleBtnDrag;
      titleBtnDrag = null;
      if (tbd.pressed) {
        if (tbd.btn === 'min') {
          minimizeWindow(tbd.winId, false);
        } else if (tbd.btn === 'max') {
          toggleMaximizeWindow(tbd.winId);
        } else if (tbd.btn === 'mdi_restore') {
          var mw = windowMap[tbd.winId];
          if (mw) mw.onMenuCommand(mw, 'mdi_restore');
        }
      }
      requestRedraw();
      return;
    }

    if (winTrack) {
      var wt = winTrack;
      winTrack = null;
      var targetWin = windowMap[wt.winId];
      if (targetWin && wt.curRect) {
        targetWin.x = wt.curRect.x;
        targetWin.y = wt.curRect.y;
        targetWin.w = wt.curRect.w;
        targetWin.h = wt.curRect.h;
        if (wt.mode === 'resize') {
          targetWin.unzoomedClient = null;
        }
        saveDesktopState();
        if (wt.mode === 'resize' && targetWin.onWindowResize) {
          targetWin.onWindowResize(targetWin);
        }
      }
      requestRedraw();
      return;
    }

    if (captureWinId) {
      var cw = windowMap[captureWinId];
      if (mouseButtonsMask === 0) {
        captureWinId = null;
      }
      if (cw && !cw.closed && !cw.minimized && cw.onPointerUp) {
        var cp = getWindowParts(cw);
        var upPts = toClientPoints(cw, cp, px, py);
        cw.onPointerUp(
          cw,
          upPts.local,
          upPts.screen,
          button,
          modifiers,
          upPts.raw
        );
      }
      updateMouseCursor(px, py);
    }
  }

  function onKeyDown(e) {
    var key = e.key || '';
    var code = e.keyCode || 0;

    if (modal) {
      if (code === 27) {
        e.preventDefault();
        if (modal.onCancel) modal.onCancel();
        else closeModal();
        return;
      }
      if (modal.onKey) {
        if (isSoftKbdTyping(e, code)) return;
        modal.onKey(e, code, key);
        syncSoftKeyboard(false);
      }
      return;
    }

    // Open Dropdown Menu keyboard navigation
    if (openMenu) {
      var pop = getOpenMenuPopup();
      if (!pop) {
        openMenu = null;
        return;
      }
      if (code === 27) {
        e.preventDefault();
        openMenu = null;
        hoverMenuIndex = -1;
        requestRedraw();
        return;
      }
      if (code === 38 || code === 40) {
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
      if ((code === 37 || code === 39) && openMenu.menuId !== 'icon_sys') {
        e.preventDefault();
        var mw = windowMap[openMenu.winId];
        if (mw) {
          var order = ['sys'];
          if (mw.getMdiMaximizedChild && mw.getMdiMaximizedChild(mw)) {
            order.push('mdi_sys');
          }
          var mTabs = mw.getMenus(mw);
          for (var t = 0; t < mTabs.length; t++) {
            if (!mTabs[t].isCommand && mTabs[t].enabled !== false) order.push(mTabs[t].id);
          }
          var curIdx = order.indexOf(openMenu.menuId);
          if (curIdx !== -1) {
            var nextId = order[(curIdx + (code === 39 ? 1 : order.length - 1)) % order.length];
            openMenu = { winId: mw.id, menuId: nextId };
            hoverMenuIndex = 0;
            requestRedraw();
          }
        }
        return;
      }
      if (code === 13 && hoverMenuIndex >= 0) {
        e.preventDefault();
        var selIt = pop.itemRects[hoverMenuIndex].item;
        if (selIt && !selIt.sep && selIt.enabled !== false) {
          dispatchMenuCommand(openMenu.winId, selIt.id);
        }
        return;
      }
      if (key && key.length === 1) {
        var low = key.toLowerCase();
        for (var m = 0; m < pop.itemRects.length; m++) {
          var cand = pop.itemRects[m].item;
          if (!cand.sep && cand.enabled !== false && window.GDI.stripMnemonic(cand.label).mnemonicChar === low) {
            e.preventDefault();
            dispatchMenuCommand(openMenu.winId, cand.id);
            return;
          }
        }
      }
      return;
    }

    // Global Windows 3.11 shortcuts: Ctrl+Esc -> Task List
    if (e.ctrlKey && code === 27) {
      e.preventDefault();
      openTaskListModal();
      return;
    }

    // If a minimized desktop icon is currently selected, Enter restores it, Alt+Space opens its menu!
    if (focusTarget.kind === 'icon' && focusTarget.id) {
      var icW = windowMap[focusTarget.id];
      if (icW && !icW.closed && icW.minimized) {
        if (code === 13) {
          e.preventDefault();
          restoreWindow(icW.id, false);
          return;
        }
        if (e.altKey && code === 32) {
          e.preventDefault();
          openMenu = { winId: icW.id, menuId: 'icon_sys' };
          hoverMenuIndex = 0;
          requestRedraw();
          return;
        }
      }
    }

    var activeWin = getActiveWindow();
    if (!activeWin) return;

    // Alt+F4 -> Close active window
    if (e.altKey && (code === 115 || key === 'F4')) {
      e.preventDefault();
      closeWindow(activeWin.id, false);
      return;
    }

    // Alt+Space -> Open active window Control Menu
    if (e.altKey && code === 32) {
      e.preventDefault();
      openMenu = { winId: activeWin.id, menuId: 'sys' };
      hoverMenuIndex = 0;
      requestRedraw();
      return;
    }

    // Alt+<Mnemonic> -> Open active window top-level menu (or fire top-level command item like &Aim!)
    if (e.altKey && !e.ctrlKey && !e.shiftKey && key && key.length === 1) {
      var mLow = key.toLowerCase();
      var tabs = activeWin.getMenus(activeWin);
      for (var ti = 0; ti < tabs.length; ti++) {
        if (window.GDI.stripMnemonic(tabs[ti].label).mnemonicChar === mLow) {
          e.preventDefault();
          if (tabs[ti].enabled === false) return;
          if (tabs[ti].isCommand) {
            dispatchMenuCommand(activeWin.id, tabs[ti].id);
            return;
          }
          openMenu = { winId: activeWin.id, menuId: tabs[ti].id };
          hoverMenuIndex = 0;
          requestRedraw();
          return;
        }
      }
    }

    // F10 -> Open first menu of active window
    if ((code === 121 || key === 'F10') && !e.altKey && !e.shiftKey) {
      var firstTabs = activeWin.getMenus(activeWin);
      if (firstTabs.length > 0) {
        e.preventDefault();
        openMenu = { winId: activeWin.id, menuId: firstTabs[0].id };
        hoverMenuIndex = 0;
        requestRedraw();
        return;
      }
    }

    // Delegate to active application
    if (activeWin.onKeyDown && !isSoftKbdTyping(e, code)) {
      activeWin.onKeyDown(activeWin, e, code, key);
    }
  }

  // While the native field of the on-screen keyboard has focus it does the typing itself and the
  // result arrives through its 'input' listener (the only event every keyboard, dictation and
  // paste produce). Only keys that are not text entry are routed on to the dialog or application:
  // Tab, Enter, Esc, navigation, Insert/Delete, function keys, shortcuts, and Backspace over a
  // fully selected (mirrored as empty) value.
  function isSoftKbdTyping(e, code) {
    if (e.target !== softKbd || e.ctrlKey || e.altKey || e.metaKey) return false;
    if (code === 8) return softKbd.value !== '';
    return !(code === 9 || code === 13 || code === 27 || (code >= 33 && code <= 40) || code === 45 ||
      code === 46 || (code >= 112 && code <= 123));
  }

  // =========================================================================
  // 7. DOM EVENT BINDINGS & MAIN LOOP
  // =========================================================================

  function clientToDesktopCoords(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var x = (clientX - rect.left) * (deskW / rect.width);
    var y = (clientY - rect.top) * (deskH / rect.height);
    return { x: Math.floor(x), y: Math.floor(y) };
  }

  function buttonBit(btn) {
    if (btn === 0) return 1;
    if (btn === 2) return 2;
    if (btn === 1) return 4;
    return 0;
  }

  function bindEvents() {
    var ignoreSyntheticMouseUntil = 0;

    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    }, false);

    canvas.addEventListener('mousedown', function (e) {
      if (Date.now() < ignoreSyntheticMouseUntil) return;
      lastPointerWasTouch = false;
      e.preventDefault();
      if (typeof e.buttons === 'number') {
        mouseButtonsMask = e.buttons;
      } else {
        mouseButtonsMask |= buttonBit(e.button);
      }
      var pt = clientToDesktopCoords(e.clientX, e.clientY);
      onPointerDown(pt.x, pt.y, e.button, {
        ctrl: e.ctrlKey,
        alt: e.altKey,
        shift: e.shiftKey,
        buttons: mouseButtonsMask
      }, false);
    }, false);

    window.addEventListener('mousemove', function (e) {
      if (Date.now() < ignoreSyntheticMouseUntil) return;
      if (typeof e.buttons === 'number') {
        mouseButtonsMask = e.buttons;
      }
      var pt = clientToDesktopCoords(e.clientX, e.clientY);
      onPointerMove(pt.x, pt.y, {
        ctrl: e.ctrlKey,
        alt: e.altKey,
        shift: e.shiftKey,
        buttons: mouseButtonsMask
      });
    }, false);

    window.addEventListener('mouseup', function (e) {
      if (Date.now() < ignoreSyntheticMouseUntil) return;
      if (typeof e.buttons === 'number') {
        mouseButtonsMask = e.buttons;
      } else {
        mouseButtonsMask &= ~buttonBit(e.button);
      }
      var pt = clientToDesktopCoords(e.clientX, e.clientY);
      onPointerUp(pt.x, pt.y, e.button, {
        ctrl: e.ctrlKey,
        alt: e.altKey,
        shift: e.shiftKey,
        buttons: mouseButtonsMask
      });
    }, false);

    // iOS 12 Safari Touch Support
    canvas.addEventListener('touchstart', function (e) {
      ignoreSyntheticMouseUntil = Date.now() + 800;
      lastPointerWasTouch = true;
      if (e.cancelable) e.preventDefault();

      if (e.touches.length === 2) {
        twoFingerTapCandidate = true;
        var midX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        var midY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
        twoFingerPt = clientToDesktopCoords(midX, midY);
        mouseButtonsMask = 0;
        captureWinId = null;
        requestRedraw();
        return;
      }

      twoFingerTapCandidate = false;
      if (e.touches.length === 1) {
        mouseButtonsMask = 1;
        var t = e.touches[0];
        var pt = clientToDesktopCoords(t.clientX, t.clientY);
        onPointerDown(pt.x, pt.y, 0, { ctrl: false, alt: false, shift: false, buttons: 1 }, true);
        if (!modal) syncSoftKeyboard(false, pt.x, pt.y);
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
        onPointerMove(pt.x, pt.y, { ctrl: false, alt: false, shift: false, buttons: 1 });
      }
    }, { passive: false });

    canvas.addEventListener('touchend', function (e) {
      ignoreSyntheticMouseUntil = Date.now() + 800;
      if (e.cancelable) e.preventDefault();

      if (twoFingerTapCandidate && e.touches.length === 0) {
        twoFingerTapCandidate = false;
        mouseButtonsMask = 0;
        if (!modal && !openMenu) {
          var hitW = findTopHitWindow(twoFingerPt.x, twoFingerPt.y, true);
          if (hitW && hitW.onTwoFingerTap) {
            activateWindow(hitW.id);
            var hp = getWindowParts(hitW);
            var tfPts = toClientPoints(hitW, hp, twoFingerPt.x, twoFingerPt.y);
            hitW.onTwoFingerTap(
              hitW,
              tfPts.local,
              tfPts.screen,
              tfPts.raw
            );
          }
        }
        return;
      }

      if (e.changedTouches && e.changedTouches.length > 0 && e.touches.length === 0) {
        mouseButtonsMask = 0;
        var t = e.changedTouches[0];
        var pt = clientToDesktopCoords(t.clientX, t.clientY);
        onPointerUp(pt.x, pt.y, 0, { ctrl: false, alt: false, shift: false, buttons: 0 });
      }
    }, { passive: false });

    canvas.addEventListener('touchcancel', function () {
      mouseButtonsMask = 0;
      captureWinId = null;
      winTrack = null;
      iconDrag = null;
      titleBtnDrag = null;
      requestRedraw();
    }, false);

    window.addEventListener('keydown', onKeyDown, false);

    // On-screen keyboard: whatever the native field holds becomes the dialog's edit box text
    // (a window editor instead reads the change as keystrokes, see pumpSoftKbdStream)
    softKbd.addEventListener('input', function () {
      softKbdShown = true;
      var field = getSoftKbdField();
      if (!field) return;
      if (field.stream) {
        pumpSoftKbdStream(field);
        return;
      }
      var text = softKbdChars(softKbd.value);
      if (field.numeric) text = text.replace(/[^0-9]/g, '');
      if (text.length > field.maxLen) text = text.slice(0, field.maxLen);
      if (softKbd.value !== text) softKbd.value = text;
      field.setText(text);
      requestRedraw();
    }, false);
    softKbd.addEventListener('compositionstart', function () {
      softKbdComposing = true;
    }, false);
    softKbd.addEventListener('compositionend', function () {
      softKbdComposing = false;
      // The composed text is delivered just before or just after this event, depending on the browser
      setTimeout(function () {
        var field = getSoftKbdField();
        if (field && field.stream && !softKbdComposing) pumpSoftKbdStream(field);
      }, 0);
    }, false);
    softKbd.addEventListener('blur', function () {
      softKbdShown = false;
      softKbdComposing = false;
      // iOS 12 Safari can leave the page shifted after the keyboard is dismissed
      window.scrollTo(0, 0);
      requestRedraw();
    }, false);
    // A tap that reached the native field is the one case in which the keyboard is surely up
    softKbd.addEventListener('click', function () {
      softKbdShown = true;
      requestRedraw();
    }, false);

    // A touch on the native field (it lies over the edit box or editor) is still a touch on the
    // desktop. A tap is not cancelled: the device has to deliver it to the field to bring up its
    // keyboard. A drag is: it selects text on the canvas and must not scroll the page.
    var fieldTouch = { x: 0, y: 0, drag: false };
    softKbd.addEventListener('touchstart', function (e) {
      ignoreSyntheticMouseUntil = Date.now() + 800;
      lastPointerWasTouch = true;
      if (e.touches.length !== 1) return;
      var t = e.touches[0];
      fieldTouch = { x: t.clientX, y: t.clientY, drag: false };
      mouseButtonsMask = 1;
      var pt = clientToDesktopCoords(t.clientX, t.clientY);
      onPointerDown(pt.x, pt.y, 0, { ctrl: false, alt: false, shift: false, buttons: 1 }, true);
      if (!modal) syncSoftKeyboard(false, pt.x, pt.y);
    }, false);
    softKbd.addEventListener('touchmove', function (e) {
      ignoreSyntheticMouseUntil = Date.now() + 800;
      if (e.touches.length !== 1) return;
      var t = e.touches[0];
      if (Math.abs(t.clientX - fieldTouch.x) > 8 || Math.abs(t.clientY - fieldTouch.y) > 8) fieldTouch.drag = true;
      if (fieldTouch.drag && e.cancelable) e.preventDefault();
      var pt = clientToDesktopCoords(t.clientX, t.clientY);
      onPointerMove(pt.x, pt.y, { ctrl: false, alt: false, shift: false, buttons: 1 });
    }, { passive: false });
    softKbd.addEventListener('touchend', function (e) {
      ignoreSyntheticMouseUntil = Date.now() + 800;
      if (e.touches.length !== 0) return;
      mouseButtonsMask = 0;
      var t = e.changedTouches[0];
      var pt = clientToDesktopCoords(t.clientX, t.clientY);
      onPointerUp(pt.x, pt.y, 0, { ctrl: false, alt: false, shift: false, buttons: 0 });
    }, false);

    // Canvas edit boxes keep their caret at the end of the text: so does the native field,
    // wherever the tap landed on it
    document.addEventListener('selectionchange', function () {
      var end = softKbd.value.length;
      if (softKbdComposing || document.activeElement !== softKbd) return;
      if (softKbd.selectionStart !== end || softKbd.selectionEnd !== end) {
        softKbd.setSelectionRange(end, end);
      }
    }, false);

    window.addEventListener('paste', function (e) {
      if (!e.clipboardData || !e.clipboardData.getData) return;
      var txt = e.clipboardData.getData('text/plain');
      if (typeof txt === 'string' && txt.length > 0) {
        clipboardText = txt;
        if (!modal && !openMenu) {
          var actW = getActiveWindow();
          if (actW && (actW.id === 'notepad' || actW.id === 'calc' || actW.id === 'pbrush') && actW.onMenuCommand) {
            e.preventDefault();
            actW.onMenuCommand(actW, 'paste');
          }
        }
      }
    }, false);
    window.addEventListener('resize', updateViewportSize, false);
    window.addEventListener('orientationchange', function () {
      setTimeout(updateViewportSize, 80);
    }, false);

    window.addEventListener('pagehide', saveAllStates, false);
    window.addEventListener('beforeunload', saveAllStates, false);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) saveAllStates();
    }, false);
  }

  function mainLoop(timestamp) {
    if (!lastRafTime) lastRafTime = timestamp;
    var dtMs = timestamp - lastRafTime;
    if (dtMs > 250) dtMs = 250;
    lastRafTime = timestamp;

    var activeWin = getActiveWindow();

    // Blinking text-caret timer (500ms) for modal dialogs, Notepad editor & Paintbrush Text tool
    if (modal || (activeWin && (activeWin.id === 'notepad' || activeWin.id === 'pbrush'))) {
      caretAccMs += dtMs;
      if (caretAccMs >= 500) {
        caretAccMs %= 500;
        caretVisible = !caretVisible;
        requestRedraw();
      }
    }

    var steps250 = 0;
    tick250Acc += dtMs;
    while (tick250Acc >= 250) {
      tick250Acc -= 250;
      steps250++;
    }

    var steps1000 = 0;
    tick1000Acc += dtMs;
    while (tick1000Acc >= 1000) {
      tick1000Acc -= 1000;
      steps1000++;
    }

    for (var i = 0; i < windows.length; i++) {
      var w = windows[i];
      if (w.onTick) {
        w.onTick(w, dtMs, steps250, steps1000, !modal && activeWin === w);
      }
    }

    if (needsRedraw) {
      needsRedraw = false;
      renderFrame();
    }

    window.requestAnimationFrame(mainLoop);
  }

  function applyInitialDefaultDesktopLayout() {
    var allRegs = windows.slice();
    var pm = windowMap.progman;
    var sol = windowMap.sol;
    var mine = windowMap.winmine;
    var np = windowMap.notepad;
    var cl = windowMap.calc;
    var pb = windowMap.pbrush;
    var ck = windowMap.clock;

    if (pm) {
      var pmCh = getWindowChromeSize(pm);
      var pmS = pm.zoom2x ? 2 : 1;
      pm.w = Math.min((436 - pmCh.w) * pmS + pmCh.w, deskW - 24);
      pm.h = Math.min((286 - pmCh.h) * pmS + pmCh.h, deskH - 90);
      pm.x = 6;
      pm.y = 6;
      pm.closed = false;
      pm.minimized = false;
    }

    if (sol) {
      var solCh = getWindowChromeSize(sol);
      var solS = sol.zoom2x ? 2 : 1;
      sol.w = Math.min((560 - solCh.w) * solS + solCh.w, deskW - 36);
      sol.h = Math.min((384 - solCh.h) * solS + solCh.h, deskH - 96);
      sol.x = Math.max(22, Math.min(deskW - sol.w - 10, 26));
      sol.y = 22;
      sol.closed = false;
      sol.minimized = false;
    }

    if (mine) {
      mine.x = Math.max(36, deskW - mine.w - 14);
      mine.y = 48;
      mine.closed = false;
      mine.minimized = false;
    }

    // Place minimized Notepad, Calculator, Paintbrush & live Clock icons cleanly at the bottom-left
    windows = [];
    for (var r = 0; r < allRegs.length; r++) {
      var rw = allRegs[r];
      if (rw !== pm && rw !== sol && rw !== mine && rw !== np && rw !== cl && rw !== pb && rw !== ck) {
        rw.closed = true;
        rw.minimized = false;
        windows.push(rw);
      }
    }
    var minApps = [np, cl, pb, ck];
    for (var mi = 0; mi < minApps.length; mi++) {
      var ma = minApps[mi];
      if (!ma) continue;
      ma.closed = false;
      ma.minimized = true;
      ma.iconX = -1;
      ma.iconY = -1;
      windows.push(ma);
      var maPos = findFreeDesktopIconPos(ma.id);
      ma.iconX = maPos.x;
      ma.iconY = maPos.y;
    }

    // Order open windows bottom-to-top: Program Manager -> Solitaire -> Minesweeper
    if (pm) windows.push(pm);
    if (sol) windows.push(sol);
    if (mine) windows.push(mine);

    var top = getTopOpenWindow();
    if (top) {
      focusTarget = { kind: 'window', id: top.id };
    }
  }

  function boot() {
    if (booted) return;
    canvas = document.getElementById('win31-canvas');
    softKbd = createSoftKeyboardField();
    displayCtx = canvas.getContext('2d', { alpha: false });
    fbCanvas = document.createElement('canvas');
    fbCtx = fbCanvas.getContext('2d', { alpha: false });
    prescaleCanvas = document.createElement('canvas');
    prescaleCtx = prescaleCanvas.getContext('2d', { alpha: false });
    zoomBufCanvas = document.createElement('canvas');
    zoomBufCanvas.width = 640;
    zoomBufCanvas.height = 480;
    zoomBufCtx = zoomBufCanvas.getContext('2d', { alpha: false });
    ctx = displayCtx;

    updateViewportSize();
    window.GDI.init(ctx);
    canvas.style.cursor = window.GDI.cursors.arrow;

    window.CARDS.init(function () {
      if (window.PROGMAN && window.PROGMAN.init) window.PROGMAN.init();
      if (window.SOL && window.SOL.init) window.SOL.init();
      if (window.WINMINE && window.WINMINE.init) window.WINMINE.init();
      if (window.BANGBANG && window.BANGBANG.init) window.BANGBANG.init();
      if (window.NOTEPAD && window.NOTEPAD.init) window.NOTEPAD.init();
      if (window.CALC && window.CALC.init) window.CALC.init();
      if (window.PBRUSH && window.PBRUSH.init) window.PBRUSH.init();
      if (window.CLOCK && window.CLOCK.init) window.CLOCK.init();

      loadZoomState();
      var hadDesktopSave = loadDesktopState();
      if (!hadDesktopSave) {
        applyInitialDefaultDesktopLayout();
      }
      updateViewportSize();

      booted = true;
      var act = getActiveWindow();
      if (act) updateFavicon(act, true);
      saveZoomState();
      saveDesktopState();
      bindEvents();
      requestRedraw();
      window.requestAnimationFrame(mainLoop);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, false);
  } else {
    boot();
  }

  window.USER = {
    registerWindow: registerWindow,
    getWindow: getWindow,
    getDesktopSize: function () { return { w: deskW, h: deskH }; },
    getActiveWindow: getActiveWindow,
    hasModal: function () { return !!modal; },
    hasOpenMenu: function () { return !!openMenu; },
    activateWindow: activateWindow,
    minimizeWindow: minimizeWindow,
    restoreWindow: restoreWindow,
    maximizeWindow: maximizeWindow,
    toggleMaximizeWindow: toggleMaximizeWindow,
    closeWindow: closeWindow,
    launchApp: launchApp,
    setWindowSize: setWindowSize,
    setWindowZoom: setWindowZoom,
    toggleWindowZoom: toggleWindowZoom,
    isWindowZoomed: isWindowZoomed,
    refreshWindowChrome: refreshWindowChrome,
    startWindowMove: startWindowMove,
    clientToDesktopPt: clientToDesktopPt,
    drawZoomedRect: drawZoomedRect,
    refreshFavicon: function (id) {
      var act = getActiveWindow();
      if (act && act.id === id) updateFavicon(act, true);
    },
    cascadeWindows: cascadeWindows,
    tileWindows: tileWindows,
    arrangeDesktopIcons: arrangeDesktopIcons,
    openModal: openModal,
    closeModal: closeModal,
    editField: editField,
    openAboutModal: openAboutModal,
    openMessageBox: openMessageBox,
    openExitWindowsModal: openExitWindowsModal,
    openTaskListModal: openTaskListModal,
    openWinHelpModal: openWinHelpModal,
    getClipboardText: getClipboardText,
    setClipboardText: setClipboardText,
    isCaretVisible: function () { return caretVisible; },
    resetCaretBlink: resetCaretBlink,
    requestRedraw: requestRedraw,
    saveDesktopState: saveDesktopState,
    ptInRect: ptInRect
  };
})();
