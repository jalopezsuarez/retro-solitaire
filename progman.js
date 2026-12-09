/*
 * Windows 3.11 Program Manager (PROGMAN.EXE)
 * Pixel-perfect MDI shell with Program Groups (Main, Accessories, Games, StartUp),
 * movable/resizable/minimizable/maximizable MDI child group windows, draggable icons,
 * File (New, Open, Move, Copy, Delete, Properties, Run, Exit Windows), Options, Window, and Help menus.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'win311_progman_state_v2';
  var MIN_GROUP_W = 168;
  var MIN_GROUP_H = 104;

  var options = {
    autoArrange: true,
    minimizeOnUse: false,
    saveSettings: true
  };

  var groups = [];
  var activeGroupId = 'games';

  // Transient MDI UI state inside Program Manager
  var childBtnDrag = null;   // { groupId, btn: 'sys'|'min'|'max', pressed: boolean }
  var childTrack = null;     // { groupId, mode: 'move'|'resize', dir, startX, startY, origRect, curRect }
  var itemDrag = null;       // { kind: 'item'|'group_icon', groupId, itemIdx, startX, startY, origX, origY, curX, curY, moved }
  var childPopupMenu = null; // { groupId, pop, hoverIdx, fromIcon }
  var lastChildTitleTap = { id: null, time: 0 };
  var lastChildSysTap = { id: null, time: 0 };
  var lastItemTap = { key: null, time: 0 };
  var lastClientRect = { x: 0, y: 0, w: 400, h: 240 };

  var HELP_TOPICS = {
    contents: {
      heading: 'Program Manager Help Index',
      rows: [
        'Program Manager organizes your applications into',
        'groups so you can start programs quickly.',
        '',
        { label: 'Starting an Application', link: 'starting' },
        { label: 'Working with Group Windows', link: 'groups' },
        { label: 'Organizing Icons (New, Move, Copy, Delete)', link: 'organizing' },
        { label: 'Keyboard Shortcuts in Program Manager', link: 'keys' },
        { label: 'How to Use Help', link: 'howto' }
      ]
    },
    search: {
      heading: 'Search Program Manager Help:',
      rows: [
        'Select a topic below to view instructions:',
        '',
        { label: 'Starting Solitaire, Minesweeper, Notepad & Calc', link: 'starting' },
        { label: 'Minimizing, Maximizing & Tiling Groups', link: 'groups' },
        { label: 'Running Commands (SOL.EXE, WINMINE.EXE, CALC.EXE)', link: 'organizing' },
        { label: 'Keyboard Shortcuts', link: 'keys' }
      ]
    },
    starting: {
      heading: 'Starting an Application',
      rows: [
        '1. Open the program group (such as Games or',
        '   Accessories) by double-clicking its group icon.',
        '2. Double-click the program icon (for example,',
        '   Solitaire, Minesweeper, Notepad, or Calculator),',
        '   or select it and press Enter.',
        '3. Check Minimize on Use on the Options menu if',
        '   you want Program Manager to shrink to a',
        '   desktop icon whenever you start a program.',
        '',
        { label: 'Back to Help Index', link: 'contents' }
      ]
    },
    groups: {
      heading: 'Working with Group Windows',
      rows: [
        '- Drag a group title bar to move it inside',
        '  Program Manager, or drag its 4px border to',
        '  resize it.',
        '- Click the Minimize button to turn a group',
        '  into a Program Group icon along the bottom.',
        '- Choose Cascade (Shift+F5) or Tile (Shift+F4)',
        '  from the Window menu to arrange open groups.',
        '',
        { label: 'Back to Help Index', link: 'contents' }
      ]
    },
    organizing: {
      heading: 'Organizing Program Items',
      rows: [
        '- Drag icons inside a group or drop an icon',
        '  onto another group window/icon to move it.',
        '- File -> New creates a new item or group.',
        '- File -> Properties (Alt+Enter) edits an',
        '  item title, command line, or icon.',
        '- File -> Run runs SOL.EXE, WINMINE.EXE,',
        '  NOTEPAD.EXE, CALC.EXE, TASKMAN.EXE, or WINHELP.EXE.',
        '',
        { label: 'Back to Help Index', link: 'contents' }
      ]
    },
    keys: {
      heading: 'Program Manager Shortcuts',
      rows: [
        'Enter: Open selected item or restore group',
        'Alt+Enter: Properties    F7: Move    F8: Copy',
        'Del: Delete selected item or group',
        'Ctrl+F6 / Ctrl+Tab: Cycle between groups',
        'Shift+F5: Cascade groups  Shift+F4: Tile groups',
        'Ctrl+Esc: Task List       Alt+F4: Exit Windows',
        '',
        { label: 'Back to Help Index', link: 'contents' }
      ]
    },
    howto: {
      heading: 'How to Use Help',
      rows: [
        'Click any green underlined link to jump to',
        'that topic. Use Back to return to the previous',
        'topic, or Contents for the main index.',
        '',
        { label: 'Return to Program Manager Help Index', link: 'contents' }
      ]
    },
    tutorial: {
      heading: 'Microsoft Windows 3.11 Quick Tutorial',
      rows: [
        'Welcome to Microsoft Windows 3.11!',
        '- Click any window to bring it to the front.',
        '- Minimize windows to icons on the desktop;',
        '  single-click an icon for its Control menu,',
        '  or double-click an icon to restore it.',
        '- Double-click empty desktop space (or press',
        '  Ctrl+Esc) to open the Task List.',
        '',
        { label: 'Open Help Index', link: 'contents' }
      ]
    }
  };

  function createDefaultGroups() {
    return [
      {
        id: 'main',
        title: 'Main',
        file: 'MAIN.GRP',
        x: 12,
        y: 10,
        w: 344,
        h: 168,
        minimized: true,
        maximized: false,
        iconX: 10,
        iconY: -1,
        selectedIdx: 0,
        items: [
          { title: 'File Manager', cmd: 'WINFILE.EXE', iconKey: 'winfile', runMin: false },
          { title: 'Control Panel', cmd: 'CONTROL.EXE', iconKey: 'control', runMin: false },
          { title: 'Print Manager', cmd: 'PRINTMAN.EXE', iconKey: 'printman', runMin: false },
          { title: 'ClipBook Viewer', cmd: 'CLIPBRD.EXE', iconKey: 'clipbrd', runMin: false },
          { title: 'Windows Setup', cmd: 'WINSETUP.EXE', iconKey: 'winsetup', runMin: false },
          { title: 'Windows Tutorial', cmd: 'WINTUTOR.EXE', iconKey: 'wintutor', runMin: false },
          { title: 'Read Me', cmd: 'NOTEPAD.EXE README.TXT', iconKey: 'readme', runMin: false }
        ]
      },
      {
        id: 'accessories',
        title: 'Accessories',
        file: 'ACCESSOR.GRP',
        x: 24,
        y: 18,
        w: 356,
        h: 176,
        minimized: true,
        maximized: false,
        iconX: 88,
        iconY: -1,
        selectedIdx: 0,
        items: [
          { title: 'Notepad', cmd: 'NOTEPAD.EXE', iconKey: 'notepad', runMin: false },
          { title: 'Calculator', cmd: 'CALC.EXE', iconKey: 'calc', runMin: false },
          { title: 'Write', cmd: 'WRITE.EXE', iconKey: 'write', runMin: false },
          { title: 'Paintbrush', cmd: 'PBRUSH.EXE', iconKey: 'pbrush', runMin: false },
          { title: 'Terminal', cmd: 'TERMINAL.EXE', iconKey: 'terminal', runMin: false },
          { title: 'Recorder', cmd: 'RECORDER.EXE', iconKey: 'recorder', runMin: false },
          { title: 'Cardfile', cmd: 'CARDFILE.EXE', iconKey: 'cardfile', runMin: false },
          { title: 'Clock', cmd: 'CLOCK.EXE', iconKey: 'clock', runMin: false },
          { title: 'Object Packager', cmd: 'PACKAGER.EXE', iconKey: 'packager', runMin: false },
          { title: 'Character Map', cmd: 'CHARMAP.EXE', iconKey: 'charmap', runMin: false },
          { title: 'Media Player', cmd: 'MPLAYER.EXE', iconKey: 'mplayer', runMin: false },
          { title: 'Sound Recorder', cmd: 'SOUNDREC.EXE', iconKey: 'soundrec', runMin: false }
        ]
      },
      {
        id: 'startup',
        title: 'StartUp',
        file: 'STARTUP.GRP',
        x: 44,
        y: 42,
        w: 280,
        h: 140,
        minimized: true,
        maximized: false,
        iconX: 166,
        iconY: -1,
        selectedIdx: 0,
        items: []
      },
      {
        id: 'games',
        title: 'Games',
        file: 'GAMES.GRP',
        x: 8,
        y: 6,
        w: 292,
        h: 148,
        minimized: false,
        maximized: false,
        iconX: 244,
        iconY: -1,
        selectedIdx: 0,
        items: [
          { title: 'Solitaire', cmd: 'SOL.EXE', iconKey: 'sol', runMin: false, x: 12, y: 8 },
          { title: 'Minesweeper', cmd: 'WINMINE.EXE', iconKey: 'winmine', runMin: false, x: 90, y: 8 },
          { title: 'Bang! Bang!', cmd: 'BANGBANG.EXE', iconKey: 'bangbang', runMin: false, x: 168, y: 8 }
        ]
      }
    ];
  }

  function findGroup(id) {
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].id === id) return groups[i];
    }
    return null;
  }

  function getActiveGroup() {
    return findGroup(activeGroupId) || (groups.length > 0 ? groups[groups.length - 1] : null);
  }

  function activateGroup(id) {
    var g = findGroup(id);
    if (!g) return;
    var curActive = getActiveGroup();
    var inheritMax = !!(curActive && curActive.maximized && !curActive.minimized && !g.minimized);
    var idx = groups.indexOf(g);
    if (idx !== -1 && idx !== groups.length - 1) {
      groups.splice(idx, 1);
      groups.push(g);
    }
    if (inheritMax) {
      for (var i = 0; i < groups.length; i++) {
        if (groups[i] !== g) groups[i].maximized = false;
      }
      g.maximized = true;
    }
    activeGroupId = g.id;
    childPopupMenu = null;
    saveState();
    window.USER.requestRedraw();
  }

  function arrangeGroupItems(g, innerW) {
    if (!g || !g.items) return;
    var availW = Math.max(120, innerW || (g.w - 8));
    var cellW = 78;
    var cellH = 62;
    var cols = Math.max(1, Math.floor((availW - 12) / cellW));
    for (var i = 0; i < g.items.length; i++) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      g.items[i].x = 12 + col * cellW;
      g.items[i].y = 8 + row * cellH;
    }
  }

  function arrangeMinimizedGroupIcons(mdiW, mdiH) {
    var stepX = 78;
    var cols = Math.max(1, Math.floor((mdiW - 12) / stepX));
    var idx = 0;
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if (g.minimized) {
        var col = idx % cols;
        var row = Math.floor(idx / cols);
        g.iconX = 10 + col * stepX;
        g.iconY = Math.max(6, mdiH - 60 - row * 60);
        idx++;
      }
    }
  }

  function saveState() {
    if (!options.saveSettings) return;
    try {
      var payload = {
        v: 1,
        hasBangBang: true,
        options: options,
        activeGroupId: activeGroupId,
        groups: groups
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  // States saved by earlier versions may still hold the program item of a retired application
  function dropRetiredItems() {
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      var kept = [];
      for (var k = 0; g.items && k < g.items.length; k++) {
        if (!/^\s*(command(\.com)?|dos|dosprmpt\.pif)\s*$/i.test(g.items[k].cmd || '')) kept.push(g.items[k]);
      }
      if (g.items && kept.length !== g.items.length) {
        g.items = kept;
        g.selectedIdx = Math.max(0, Math.min(kept.length - 1, g.selectedIdx | 0));
        if (options.autoArrange) arrangeGroupItems(g, g.w - 8);
      }
    }
  }

  function migrateBangBangItem(parsed) {
    if (parsed && parsed.hasBangBang) return;
    for (var i = 0; i < groups.length; i++) {
      var items = groups[i].items || [];
      for (var k = 0; k < items.length; k++) {
        if (/bangbang/i.test(items[k].cmd || '')) return;
      }
    }
    var gamesGrp = findGroup('games') || groups[groups.length - 1];
    if (gamesGrp && Array.isArray(gamesGrp.items)) {
      gamesGrp.items.push({ title: 'Bang! Bang!', cmd: 'BANGBANG.EXE', iconKey: 'bangbang', runMin: false, x: 168, y: 8 });
      if (options.autoArrange) arrangeGroupItems(gamesGrp, gamesGrp.w - 8);
    }
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.groups) || parsed.groups.length === 0) {
        return false;
      }
      if (parsed.options) {
        options.autoArrange = parsed.options.autoArrange !== false;
        options.minimizeOnUse = !!parsed.options.minimizeOnUse;
        options.saveSettings = parsed.options.saveSettings !== false;
      }
      groups = parsed.groups;
      dropRetiredItems();
      migrateBangBangItem(parsed);
      activeGroupId = parsed.activeGroupId || groups[groups.length - 1].id;
      if (!findGroup(activeGroupId)) {
        activeGroupId = groups[groups.length - 1].id;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 1. COMMAND EXECUTION (LAUNCHING SOL.EXE, WINMINE.EXE, BANGBANG.EXE, ETC.)
  // =========================================================================

  function executeCommandLine(rawCmd, runMin) {
    var trimmed = String(rawCmd || '').replace(/^\s+|\s+$/g, '');
    var parts = trimmed.split(/\s+/);
    var first = (parts[0] || '').replace(/^[a-z]:\\([^\\]+\\)*/i, '').toLowerCase();
    var arg = parts.slice(1).join(' ');

    var launchedApp = false;
    if (first === 'sol' || first === 'sol.exe' || first === 'solitaire') {
      window.USER.launchApp('sol', !!runMin);
      launchedApp = true;
    } else if (first === 'winmine' || first === 'winmine.exe' || first === 'minesweeper') {
      window.USER.launchApp('winmine', !!runMin);
      launchedApp = true;
    } else if (first === 'bangbang' || first === 'bangbang.exe') {
      window.USER.launchApp('bangbang', !!runMin);
      launchedApp = true;
    } else if (first === 'notepad' || first === 'notepad.exe') {
      if (arg && window.NOTEPAD && window.NOTEPAD.openFile && !runMin) {
        window.NOTEPAD.openFile(arg);
      } else {
        window.USER.launchApp('notepad', !!runMin);
      }
      launchedApp = true;
    } else if (first === 'calc' || first === 'calc.exe' || first === 'scicalc' || first === 'scicalc.exe' || first === 'calculator') {
      window.USER.launchApp('calc', !!runMin);
      launchedApp = true;
    } else if (first === 'clock' || first === 'clock.exe') {
      window.USER.launchApp('clock', !!runMin);
      launchedApp = true;
    } else if (first === 'pbrush' || first === 'pbrush.exe' || first === 'paintbrush' || first === 'mspaint' || first === 'mspaint.exe' || first === 'paint') {
      if (arg && window.PBRUSH && window.PBRUSH.openFile && !runMin) {
        window.PBRUSH.openFile(arg);
      } else {
        window.USER.launchApp('pbrush', !!runMin);
      }
      launchedApp = true;
    } else if (/\.bmp$/i.test(first) && window.PBRUSH && window.PBRUSH.openFile) {
      window.PBRUSH.openFile(first);
      launchedApp = true;
    } else if (/\.txt$|\.ini$/i.test(first) && window.NOTEPAD && window.NOTEPAD.openFile) {
      window.NOTEPAD.openFile(first);
      launchedApp = true;
    } else if (first === 'progman' || first === 'progman.exe') {
      window.USER.launchApp('progman', !!runMin);
    } else if (first === 'taskman' || first === 'taskman.exe') {
      window.USER.openTaskListModal();
    } else if (first === 'wintutor' || first === 'wintutor.exe') {
      openProgmanHelp('tutorial');
    } else if (first === 'clipbrd' || first === 'clipbrd.exe' || first === 'clipbook.exe') {
      var clipTxt = (window.USER && window.USER.getClipboardText) ? window.USER.getClipboardText() : '';
      window.USER.openMessageBox({
        ownerId: 'progman',
        caption: 'ClipBook Viewer - [Clipboard]',
        icon: window.GDI.icons.clipbrd,
        lines: clipTxt
          ? ['Clipboard Text:', '"' + clipTxt.slice(0, 44) + (clipTxt.length > 44 ? '...' : '') + '"']
          : ['Clipboard is currently empty.'],
        buttons: [{ id: 'ok', label: 'OK' }]
      });
    } else if (first === 'winhelp' || first === 'winhelp.exe' || first === 'progman.hlp') {
      openProgmanHelp('contents');
    } else if (first === 'sol.hlp') {
      if (window.SOL && window.SOL.openHelp) window.SOL.openHelp('contents');
    } else if (first === 'winmine.hlp') {
      if (window.WINMINE && window.WINMINE.openHelp) window.WINMINE.openHelp('contents');
    } else if (first === 'bangbang.hlp') {
      if (window.BANGBANG && window.BANGBANG.openHelp) window.BANGBANG.openHelp('contents');
    } else if (first === 'notepad.hlp') {
      if (window.NOTEPAD && window.NOTEPAD.openHelp) window.NOTEPAD.openHelp('contents');
    } else if (first === 'calc.hlp') {
      if (window.CALC && window.CALC.openHelp) window.CALC.openHelp('contents');
    } else if (first === 'pbrush.hlp') {
      if (window.PBRUSH && window.PBRUSH.openHelp) window.PBRUSH.openHelp('contents');
    } else if (first === 'clock.hlp') {
      if (window.CLOCK && window.CLOCK.openHelp) window.CLOCK.openHelp('contents');
    } else {
      window.USER.openMessageBox({
        ownerId: 'progman',
        caption: 'Program Manager',
        icon: window.GDI.icons.exclamation,
        lines: [
          'Cannot find file ' + trimmed.toUpperCase() + ' (or one of its',
          'components). Check to ensure the path and',
          'filename are correct (SOL, WINMINE, BANGBANG, NOTEPAD, CALC, PBRUSH, CLOCK).'
        ],
        buttons: [{ id: 'ok', label: 'OK' }]
      });
      return false;
    }

    if (launchedApp && options.minimizeOnUse && !runMin) {
      window.USER.minimizeWindow('progman', true);
    }
    return true;
  }

  function openSelectedObject() {
    var g = getActiveGroup();
    if (!g) return;
    if (g.minimized) {
      g.minimized = false;
      if (options.autoArrange) arrangeGroupItems(g, g.w - 8);
      saveState();
      window.USER.requestRedraw();
      return;
    }
    if (g.items.length > 0 && g.selectedIdx >= 0 && g.selectedIdx < g.items.length) {
      var it = g.items[g.selectedIdx];
      executeCommandLine(it.cmd, !!it.runMin);
    }
  }

  // =========================================================================
  // 2. MENUS & DIALOGS (NEW, MOVE, COPY, DELETE, PROPERTIES, RUN, HELP)
  // =========================================================================

  function openProgmanHelp(topic) {
    window.USER.openWinHelpModal({
      ownerId: 'progman',
      caption: 'Program Manager Help',
      initialTopic: topic || 'contents',
      topics: HELP_TOPICS
    });
  }

  function getMdiMaximizedChild() {
    var ag = getActiveGroup();
    if (ag && !ag.minimized && ag.maximized) return ag;
    return null;
  }

  function getMenus() {
    return [
      { id: 'file', label: '&File' },
      { id: 'options', label: '&Options' },
      { id: 'window', label: '&Window' },
      { id: 'help', label: '&Help' }
    ];
  }

  function getMdiSystemMenuItems(g) {
    if (!g) return [];
    return [
      { id: 'mdi_restore', label: '&Restore', accel: '', enabled: g.maximized || g.minimized },
      { id: 'mdi_move', label: '&Move', accel: '', enabled: !g.maximized },
      { id: 'mdi_size', label: '&Size', accel: '', enabled: !g.maximized && !g.minimized },
      { id: 'mdi_minimize', label: 'Mi&nimize', accel: '', enabled: !g.minimized },
      { id: 'mdi_maximize', label: 'Ma&ximize', accel: '', enabled: !g.maximized },
      { sep: true },
      { id: 'mdi_close', label: '&Close', accel: 'Ctrl+F4', enabled: !g.minimized },
      { sep: true },
      { id: 'mdi_next', label: '&Next', accel: 'Ctrl+F6', enabled: groups.length > 1 }
    ];
  }

  function getMenuItems(win, menuId) {
    var ag = getActiveGroup();
    var hasItem = !!(ag && !ag.minimized && ag.items.length > 0 && ag.selectedIdx >= 0 && ag.selectedIdx < ag.items.length);

    if (menuId === 'mdi_sys') {
      return getMdiSystemMenuItems(ag);
    }
    if (menuId === 'file') {
      return [
        { id: 'file_new', label: '&New...', accel: '', enabled: true },
        { id: 'file_open', label: '&Open', accel: 'Enter', enabled: !!(ag && (ag.minimized || hasItem)) },
        { id: 'file_move', label: '&Move...', accel: 'F7', enabled: hasItem && groups.length > 1 },
        { id: 'file_copy', label: '&Copy...', accel: 'F8', enabled: hasItem },
        { id: 'file_delete', label: '&Delete', accel: 'Del', enabled: !!(hasItem || (ag && ag.minimized && groups.length > 1)) },
        { id: 'file_props', label: '&Properties...', accel: 'Alt+Enter', enabled: !!ag },
        { sep: true },
        { id: 'file_run', label: '&Run...', accel: '', enabled: true },
        { sep: true },
        { id: 'file_exit', label: 'E&xit Windows...', accel: '', enabled: true }
      ];
    }
    if (menuId === 'options') {
      return [
        { id: 'opt_auto', label: '&Auto Arrange', accel: '', enabled: true, checked: options.autoArrange },
        { id: 'opt_minuse', label: '&Minimize on Use', accel: '', enabled: true, checked: options.minimizeOnUse },
        { id: 'opt_saveset', label: '&Save Settings on Exit', accel: '', enabled: true, checked: options.saveSettings }
      ];
    }
    if (menuId === 'window') {
      var list = [
        { id: 'win_cascade', label: '&Cascade', accel: 'Shift+F5', enabled: true },
        { id: 'win_tile', label: '&Tile', accel: 'Shift+F4', enabled: true },
        { id: 'win_arrange', label: '&Arrange Icons', accel: '', enabled: true },
        { sep: true }
      ];
      // List groups in consistent alphabetical/creation order or current list
      for (var i = 0; i < groups.length; i++) {
        var g = groups[i];
        var num = i + 1;
        list.push({
          id: 'win_grp_' + g.id,
          label: '&' + num + ' ' + g.title,
          accel: '',
          enabled: true,
          checked: ag && ag.id === g.id
        });
      }
      return list;
    }
    if (menuId === 'help') {
      return [
        { id: 'help_contents', label: '&Contents', accel: 'F1', enabled: true },
        { id: 'help_search', label: '&Search for Help on...', accel: '', enabled: true },
        { id: 'help_howto', label: '&How to Use Help', accel: '', enabled: true },
        { id: 'help_tutorial', label: '&Windows Tutorial', accel: '', enabled: true },
        { sep: true },
        { id: 'help_about', label: '&About Program Manager...', accel: '', enabled: true }
      ];
    }
    return [];
  }

  function cascadeMdiGroups() {
    var openG = [];
    for (var i = 0; i < groups.length; i++) {
      if (!groups[i].minimized) openG.push(groups[i]);
    }
    var step = 22;
    for (var k = 0; k < openG.length; k++) {
      var g = openG[k];
      g.maximized = false;
      g.x = 6 + k * step;
      g.y = 6 + k * step;
      g.w = Math.max(MIN_GROUP_W, Math.min(310, lastClientRect.w - g.x - 8));
      g.h = Math.max(MIN_GROUP_H, Math.min(168, lastClientRect.h - g.y - 56));
      if (options.autoArrange) arrangeGroupItems(g, g.w - 8);
    }
    saveState();
    window.USER.requestRedraw();
  }

  function tileMdiGroups() {
    var openG = [];
    for (var i = 0; i < groups.length; i++) {
      if (!groups[i].minimized) openG.push(groups[i]);
    }
    var n = openG.length;
    if (n === 0) return;
    var hasMin = openG.length < groups.length;
    var availH = Math.max(MIN_GROUP_H, lastClientRect.h - (hasMin ? 60 : 4));
    var cols = n === 1 ? 1 : 2;
    var colW = Math.floor(lastClientRect.w / cols);
    for (var k = 0; k < n; k++) {
      var g = openG[k];
      g.maximized = false;
      var col = k % cols;
      var inCol = Math.ceil((n - col) / cols);
      var row = Math.floor(k / cols);
      var ch = Math.floor(availH / inCol);
      g.x = col * colW;
      g.y = row * ch;
      g.w = Math.max(MIN_GROUP_W, colW);
      g.h = Math.max(MIN_GROUP_H, ch);
      if (options.autoArrange) arrangeGroupItems(g, g.w - 8);
    }
    saveState();
    window.USER.requestRedraw();
  }

  function openRunModal() {
    var G = window.GDI;
    var U = window.USER;
    U.openModal({
      kind: 'progman_run',
      ownerId: 'progman',
      caption: 'Run',
      w: 334,
      h: 136,
      cmdText: 'WINMINE.EXE',
      selectAll: true,
      runMin: false,
      focusId: 'cmd', // 'cmd' | 'runmin' | 'ok' | 'cancel'
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        G.drawTextOn(c, '&Command Line:', cl.cx + 12, cl.cy + 12, G.COLORS.black, true);
        var editRect = { x: cl.cx + 12, y: cl.cy + 32, w: 218, h: 22 };
        G.drawEditBox(c, editRect.x, editRect.y, editRect.w, editRect.h, this.cmdText, this.focusId === 'cmd', caretOn, this.selectAll);

        var minRect = { x: cl.cx + 12, y: cl.cy + 66, w: 140, h: 18 };
        G.drawCheckBox(c, minRect.x, minRect.y, 'Run &Minimized', this.runMin, this.focusId === 'runmin', false);

        var okRect = { x: cl.cx + cl.cw - 84, y: cl.cy + 12, w: 72, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 84, y: cl.cy + 42, w: 72, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', this.focusId === 'ok', false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', this.focusId === 'cancel', false);

        this._L = { editRect: editRect, minRect: minRect, okRect: okRect, canRect: canRect };
      },
      getEditField: function () {
        if (this.focusId !== 'cmd') return null;
        return U.editField(this, 'cmdText', 38, this._L && this._L.editRect);
      },
      submit: function () {
        var cmd = this.cmdText;
        var rm = this.runMin;
        U.closeModal();
        if (cmd.replace(/\s+/g, '').length > 0) {
          executeCommandLine(cmd, rm);
        }
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.editRect)) {
          this.focusId = 'cmd';
          this.selectAll = false;
        } else if (U.ptInRect(px, py, L.minRect)) {
          this.runMin = !this.runMin;
          this.focusId = 'runmin';
        } else if (U.ptInRect(px, py, L.okRect)) {
          this.pressedBtn = 'ok';
          this.focusId = 'ok';
        } else if (U.ptInRect(px, py, L.canRect)) {
          this.pressedBtn = 'cancel';
          this.focusId = 'cancel';
        }
        U.requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var L = this._L;
        if (pb && L) {
          if (pb === 'ok' && U.ptInRect(px, py, L.okRect)) { this.submit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.canRect)) { U.closeModal(); return; }
        }
        U.requestRedraw();
      },
      getCursor: function (px, py) {
        if (this._L && U.ptInRect(px, py, this._L.editRect)) return G.cursors.ibeam;
        return G.cursors.arrow;
      },
      onKey: function (e, code, key) {
        if (code === 9) {
          e.preventDefault();
          var order = ['cmd', 'runmin', 'ok', 'cancel'];
          var idx = order.indexOf(this.focusId);
          this.focusId = order[(idx + (e.shiftKey ? 3 : 1)) % 4];
          U.requestRedraw();
          return;
        }
        if (code === 13) {
          e.preventDefault();
          if (this.focusId === 'cancel') U.closeModal();
          else this.submit();
          return;
        }
        if (this.focusId === 'runmin' && code === 32) {
          e.preventDefault();
          this.runMin = !this.runMin;
          U.requestRedraw();
          return;
        }
        if (this.focusId === 'cmd') {
          if (code === 8) {
            e.preventDefault();
            if (this.selectAll) { this.cmdText = ''; this.selectAll = false; }
            else this.cmdText = this.cmdText.slice(0, -1);
            U.requestRedraw();
          } else if (key && key.length === 1 && !e.ctrlKey && !e.altKey && this.cmdText.length < 38) {
            e.preventDefault();
            if (this.selectAll) { this.cmdText = key; this.selectAll = false; }
            else this.cmdText += key;
            U.requestRedraw();
          }
        }
      }
    });
  }

  function openNewObjectModal() {
    var G = window.GDI;
    var U = window.USER;
    var ag = getActiveGroup();
    var canItem = !!(ag && !ag.minimized);
    U.openModal({
      kind: 'progman_new',
      ownerId: 'progman',
      caption: 'New Program Object',
      w: 298,
      h: 138,
      choice: canItem ? 'item' : 'group',
      pressedBtn: null,
      draw: function (c, cl) {
        G.drawGroupBox(c, cl.cx + 12, cl.cy + 8, 182, 82, 'New');
        var grpRect = { x: cl.cx + 24, y: cl.cy + 30, w: 156, h: 18 };
        var itmRect = { x: cl.cx + 24, y: cl.cy + 56, w: 156, h: 18 };
        G.drawRadioButton(c, grpRect.x, grpRect.y, 'Program &Group', this.choice === 'group', false, false);
        G.drawRadioButton(c, itmRect.x, itmRect.y, 'Program &Item', this.choice === 'item', false, !canItem);

        var okRect = { x: cl.cx + cl.cw - 84, y: cl.cy + 14, w: 72, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 84, y: cl.cy + 44, w: 72, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        this._L = { grpRect: grpRect, itmRect: itmRect, okRect: okRect, canRect: canRect };
      },
      confirm: function () {
        var ch = this.choice;
        U.closeModal();
        if (ch === 'group') openGroupPropertiesModal(null);
        else openItemPropertiesModal(ag, -1);
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.grpRect)) this.choice = 'group';
        else if (canItem && U.ptInRect(px, py, L.itmRect)) this.choice = 'item';
        else if (U.ptInRect(px, py, L.okRect)) this.pressedBtn = 'ok';
        else if (U.ptInRect(px, py, L.canRect)) this.pressedBtn = 'cancel';
        U.requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var L = this._L;
        if (pb && L) {
          if (pb === 'ok' && U.ptInRect(px, py, L.okRect)) { this.confirm(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.canRect)) { U.closeModal(); return; }
        }
        U.requestRedraw();
      },
      onKey: function (e, code) {
        if (code === 38 || code === 40) {
          e.preventDefault();
          if (canItem) this.choice = this.choice === 'group' ? 'item' : 'group';
          U.requestRedraw();
        } else if (code === 13) {
          e.preventDefault();
          this.confirm();
        }
      }
    });
  }

  function openGroupPropertiesModal(existingGroup) {
    var G = window.GDI;
    var U = window.USER;
    var isNew = !existingGroup;
    U.openModal({
      kind: 'progman_grp_props',
      ownerId: 'progman',
      caption: 'Program Group Properties',
      w: 334,
      h: 132,
      desc: isNew ? 'Applications' : existingGroup.title,
      grpFile: isNew ? 'APPS.GRP' : (existingGroup.file || 'GROUP.GRP'),
      focusField: 'desc',
      selectAll: true,
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        G.drawTextOn(c, '&Description:', cl.cx + 12, cl.cy + 16, G.COLORS.black, true);
        var dRect = { x: cl.cx + 102, y: cl.cy + 13, w: 132, h: 22 };
        G.drawEditBox(c, dRect.x, dRect.y, dRect.w, dRect.h, this.desc, this.focusField === 'desc', caretOn, this.selectAll && this.focusField === 'desc');

        G.drawTextOn(c, '&Group File:', cl.cx + 12, cl.cy + 46, G.COLORS.black, true);
        var fRect = { x: cl.cx + 102, y: cl.cy + 43, w: 132, h: 22 };
        G.drawEditBox(c, fRect.x, fRect.y, fRect.w, fRect.h, this.grpFile, this.focusField === 'file', caretOn, this.selectAll && this.focusField === 'file');

        var okRect = { x: cl.cx + cl.cw - 82, y: cl.cy + 12, w: 70, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 82, y: cl.cy + 42, w: 70, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', false, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        this._L = { dRect: dRect, fRect: fRect, okRect: okRect, canRect: canRect };
      },
      getEditField: function () {
        var L = this._L;
        return this.focusField === 'desc'
          ? U.editField(this, 'desc', 24, L && L.dRect)
          : U.editField(this, 'grpFile', 24, L && L.fRect);
      },
      commit: function () {
        var title = this.desc.replace(/^\s+|\s+$/g, '') || 'Group';
        var file = this.grpFile.replace(/^\s+|\s+$/g, '').toUpperCase() || 'GROUP.GRP';
        if (isNew) {
          var newId = 'grp_' + Date.now();
          var ng = {
            id: newId,
            title: title,
            file: file,
            x: 20 + (groups.length * 14) % 80,
            y: 16 + (groups.length * 14) % 60,
            w: 260,
            h: 136,
            minimized: false,
            maximized: false,
            iconX: 10 + groups.length * 78,
            iconY: -1,
            selectedIdx: 0,
            items: []
          };
          groups.push(ng);
          activateGroup(newId);
        } else {
          existingGroup.title = title;
          existingGroup.file = file;
          saveState();
        }
        U.closeModal();
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.dRect)) { this.focusField = 'desc'; this.selectAll = false; }
        else if (U.ptInRect(px, py, L.fRect)) { this.focusField = 'file'; this.selectAll = false; }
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
          this.focusField = this.focusField === 'desc' ? 'file' : 'desc';
          this.selectAll = true;
          U.requestRedraw();
          return;
        }
        if (code === 13) { e.preventDefault(); this.commit(); return; }
        var prop = this.focusField === 'desc' ? 'desc' : 'grpFile';
        if (code === 8) {
          e.preventDefault();
          if (this.selectAll) { this[prop] = ''; this.selectAll = false; }
          else this[prop] = this[prop].slice(0, -1);
          U.requestRedraw();
        } else if (key && key.length === 1 && !e.ctrlKey && !e.altKey && this[prop].length < 24) {
          e.preventDefault();
          if (this.selectAll) { this[prop] = key; this.selectAll = false; }
          else this[prop] += key;
          U.requestRedraw();
        }
      }
    });
  }

  function openItemPropertiesModal(group, itemIdx) {
    if (!group) return;
    var G = window.GDI;
    var U = window.USER;
    var isNew = itemIdx < 0;
    var cur = isNew ? { title: 'Minesweeper', cmd: 'WINMINE.EXE', iconKey: 'winmine', runMin: false } : group.items[itemIdx];
    var iconOrder = [
      'sol', 'winmine', 'bangbang', 'notepad', 'calc', 'progman', 'pmitem', 'windows',
      'winfile', 'control', 'printman', 'clipbrd', 'winsetup', 'wintutor', 'readme',
      'write', 'pbrush', 'terminal', 'recorder', 'cardfile', 'clock',
      'packager', 'charmap', 'mplayer', 'soundrec', 'winhelp'
    ];

    U.openModal({
      kind: 'progman_item_props',
      ownerId: 'progman',
      caption: 'Program Item Properties',
      w: 356,
      h: 174,
      desc: cur.title,
      cmd: cur.cmd,
      iconKey: cur.iconKey || 'progman',
      runMin: !!cur.runMin,
      focusField: 'desc',
      selectAll: true,
      pressedBtn: null,
      draw: function (c, cl, caretOn) {
        G.drawTextOn(c, '&Description:', cl.cx + 12, cl.cy + 14, G.COLORS.black, true);
        var dRect = { x: cl.cx + 112, y: cl.cy + 11, w: 142, h: 22 };
        G.drawEditBox(c, dRect.x, dRect.y, dRect.w, dRect.h, this.desc, this.focusField === 'desc', caretOn, this.selectAll && this.focusField === 'desc');

        G.drawTextOn(c, '&Command Line:', cl.cx + 12, cl.cy + 44, G.COLORS.black, true);
        var cRect = { x: cl.cx + 112, y: cl.cy + 41, w: 142, h: 22 };
        G.drawEditBox(c, cRect.x, cRect.y, cRect.w, cRect.h, this.cmd, this.focusField === 'cmd', caretOn, this.selectAll && this.focusField === 'cmd');

        var minRect = { x: cl.cx + 112, y: cl.cy + 74, w: 138, h: 18 };
        G.drawCheckBox(c, minRect.x, minRect.y, 'Run &Minimized', this.runMin, false, false);

        var ic = G.icons[this.iconKey] || G.icons.progman;
        if (ic) c.drawImage(ic, cl.cx + 24, cl.cy + 98);

        var okRect = { x: cl.cx + cl.cw - 88, y: cl.cy + 12, w: 76, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 88, y: cl.cy + 42, w: 76, h: 24 };
        var chgRect = { x: cl.cx + cl.cw - 98, y: cl.cy + 102, w: 86, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', false, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        G.drawPushButton(c, chgRect.x, chgRect.y, chgRect.w, chgRect.h, 'Change &Icon', false, this.pressedBtn === 'icon', false, false);

        this._L = { dRect: dRect, cRect: cRect, minRect: minRect, okRect: okRect, canRect: canRect, chgRect: chgRect };
      },
      getEditField: function () {
        var L = this._L;
        return this.focusField === 'desc'
          ? U.editField(this, 'desc', 28, L && L.dRect)
          : U.editField(this, 'cmd', 28, L && L.cRect);
      },
      commit: function () {
        var title = this.desc.replace(/^\s+|\s+$/g, '') || 'Program';
        var cmd = this.cmd.replace(/^\s+|\s+$/g, '') || 'SOL.EXE';
        if (isNew) {
          group.items.push({ title: title, cmd: cmd, iconKey: this.iconKey, runMin: this.runMin });
          group.selectedIdx = group.items.length - 1;
          arrangeGroupItems(group, group.w - 8);
        } else {
          cur.title = title;
          cur.cmd = cmd;
          cur.iconKey = this.iconKey;
          cur.runMin = this.runMin;
        }
        saveState();
        U.closeModal();
      },
      onDown: function (px, py) {
        var L = this._L;
        if (!L) return;
        if (U.ptInRect(px, py, L.dRect)) { this.focusField = 'desc'; this.selectAll = false; }
        else if (U.ptInRect(px, py, L.cRect)) { this.focusField = 'cmd'; this.selectAll = false; }
        else if (U.ptInRect(px, py, L.minRect)) { this.runMin = !this.runMin; }
        else if (U.ptInRect(px, py, L.okRect)) this.pressedBtn = 'ok';
        else if (U.ptInRect(px, py, L.canRect)) this.pressedBtn = 'cancel';
        else if (U.ptInRect(px, py, L.chgRect)) this.pressedBtn = 'icon';
        U.requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        var L = this._L;
        if (pb && L) {
          if (pb === 'ok' && U.ptInRect(px, py, L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, L.canRect)) { U.closeModal(); return; }
          if (pb === 'icon' && U.ptInRect(px, py, L.chgRect)) {
            var idx = iconOrder.indexOf(this.iconKey);
            this.iconKey = iconOrder[(idx + 1) % iconOrder.length];
          }
        }
        U.requestRedraw();
      },
      onKey: function (e, code, key) {
        if (code === 9) {
          e.preventDefault();
          this.focusField = this.focusField === 'desc' ? 'cmd' : 'desc';
          this.selectAll = true;
          U.requestRedraw();
          return;
        }
        if (code === 13) { e.preventDefault(); this.commit(); return; }
        var prop = this.focusField === 'desc' ? 'desc' : 'cmd';
        if (code === 8) {
          e.preventDefault();
          if (this.selectAll) { this[prop] = ''; this.selectAll = false; }
          else this[prop] = this[prop].slice(0, -1);
          U.requestRedraw();
        } else if (key && key.length === 1 && !e.ctrlKey && !e.altKey && this[prop].length < 28) {
          e.preventDefault();
          if (this.selectAll) { this[prop] = key; this.selectAll = false; }
          else this[prop] += key;
          U.requestRedraw();
        }
      }
    });
  }

  function openMoveOrCopyModal(mode) {
    var srcGroup = getActiveGroup();
    if (!srcGroup || srcGroup.minimized || srcGroup.items.length === 0) return;
    var itemIdx = srcGroup.selectedIdx;
    var item = srcGroup.items[itemIdx];
    if (!item) return;

    var G = window.GDI;
    var U = window.USER;
    var targetIdx = 0;
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].id !== srcGroup.id) { targetIdx = i; break; }
    }

    U.openModal({
      kind: 'progman_movecopy',
      ownerId: 'progman',
      caption: mode === 'move' ? 'Move Program Item' : 'Copy Program Item',
      w: 328,
      h: 174,
      destIdx: targetIdx,
      pressedBtn: null,
      draw: function (c, cl) {
        var verb = mode === 'move' ? 'Move Item:' : 'Copy Item:';
        G.drawTextOn(c, verb + '  ' + item.title, cl.cx + 12, cl.cy + 10, G.COLORS.black, false);
        G.drawTextOn(c, 'From Group: ' + srcGroup.title, cl.cx + 12, cl.cy + 28, G.COLORS.black, false);
        G.drawTextOn(c, '&To Group:', cl.cx + 12, cl.cy + 50, G.COLORS.black, true);

        var listRect = { x: cl.cx + 12, y: cl.cy + 68, w: 204, h: 72 };
        G.drawBox(c, listRect.x, listRect.y, listRect.w, listRect.h, G.COLORS.black);
        this._rows = [];
        for (var k = 0; k < groups.length && k < 4; k++) {
          var rr = { x: listRect.x + 1, y: listRect.y + 1 + k * 17, w: listRect.w - 2, h: 17, idx: k };
          this._rows.push(rr);
          var sel = k === this.destIdx;
          if (sel) {
            c.fillStyle = G.COLORS.activeCaption;
            c.fillRect(rr.x, rr.y, rr.w, rr.h);
          }
          G.drawTextOn(c, groups[k].title, rr.x + 6, rr.y, sel ? G.COLORS.white : G.COLORS.black, false);
        }

        var okRect = { x: cl.cx + cl.cw - 84, y: cl.cy + 12, w: 72, h: 24 };
        var canRect = { x: cl.cx + cl.cw - 84, y: cl.cy + 42, w: 72, h: 24 };
        G.drawPushButton(c, okRect.x, okRect.y, okRect.w, okRect.h, 'OK', true, this.pressedBtn === 'ok', true, false);
        G.drawPushButton(c, canRect.x, canRect.y, canRect.w, canRect.h, 'Cancel', false, this.pressedBtn === 'cancel', false, false);
        this._L = { okRect: okRect, canRect: canRect };
      },
      commit: function () {
        var dest = groups[this.destIdx];
        if (dest) {
          var copyObj = { title: item.title, cmd: item.cmd, iconKey: item.iconKey, runMin: !!item.runMin };
          if (mode === 'move') {
            if (dest.id !== srcGroup.id) {
              srcGroup.items.splice(itemIdx, 1);
              srcGroup.selectedIdx = Math.max(0, Math.min(srcGroup.items.length - 1, srcGroup.selectedIdx));
              dest.items.push(copyObj);
              if (options.autoArrange) {
                arrangeGroupItems(srcGroup, srcGroup.w - 8);
                arrangeGroupItems(dest, dest.w - 8);
              } else {
                arrangeGroupItems(dest, dest.w - 8);
              }
            }
          } else {
            dest.items.push(copyObj);
            arrangeGroupItems(dest, dest.w - 8);
          }
          saveState();
        }
        U.closeModal();
      },
      onDown: function (px, py) {
        if (this._rows) {
          for (var i = 0; i < this._rows.length; i++) {
            if (U.ptInRect(px, py, this._rows[i])) {
              this.destIdx = this._rows[i].idx;
              U.requestRedraw();
              return;
            }
          }
        }
        if (this._L) {
          if (U.ptInRect(px, py, this._L.okRect)) this.pressedBtn = 'ok';
          else if (U.ptInRect(px, py, this._L.canRect)) this.pressedBtn = 'cancel';
        }
        U.requestRedraw();
      },
      onUp: function (px, py) {
        var pb = this.pressedBtn;
        this.pressedBtn = null;
        if (pb && this._L) {
          if (pb === 'ok' && U.ptInRect(px, py, this._L.okRect)) { this.commit(); return; }
          if (pb === 'cancel' && U.ptInRect(px, py, this._L.canRect)) { U.closeModal(); return; }
        }
        U.requestRedraw();
      },
      onKey: function (e, code) {
        if (code === 38) { e.preventDefault(); this.destIdx = (this.destIdx - 1 + groups.length) % groups.length; U.requestRedraw(); }
        else if (code === 40) { e.preventDefault(); this.destIdx = (this.destIdx + 1) % groups.length; U.requestRedraw(); }
        else if (code === 13) { e.preventDefault(); this.commit(); }
      }
    });
  }

  function confirmDeleteSelected() {
    var ag = getActiveGroup();
    if (!ag) return;
    if (ag.minimized) {
      if (groups.length <= 1) return;
      window.USER.openMessageBox({
        ownerId: 'progman',
        caption: 'Delete',
        icon: window.GDI.icons.exclamation,
        lines: ['Are you sure you want to delete the group', '\'' + ag.title + '\'?'],
        buttons: [{ id: 'yes', label: '&Yes' }, { id: 'no', label: '&No' }],
        onResult: function (res) {
          if (res === 'yes') {
            var idx = groups.indexOf(ag);
            if (idx !== -1) groups.splice(idx, 1);
            activeGroupId = groups[groups.length - 1].id;
            saveState();
            window.USER.requestRedraw();
          }
        }
      });
      return;
    }

    if (ag.items.length > 0 && ag.selectedIdx >= 0 && ag.selectedIdx < ag.items.length) {
      var item = ag.items[ag.selectedIdx];
      window.USER.openMessageBox({
        ownerId: 'progman',
        caption: 'Delete',
        icon: window.GDI.icons.exclamation,
        lines: ['Are you sure you want to delete the item', '\'' + item.title + '\'?'],
        buttons: [{ id: 'yes', label: '&Yes' }, { id: 'no', label: '&No' }],
        onResult: function (res) {
          if (res === 'yes') {
            ag.items.splice(ag.selectedIdx, 1);
            ag.selectedIdx = Math.max(0, Math.min(ag.items.length - 1, ag.selectedIdx));
            if (options.autoArrange) arrangeGroupItems(ag, ag.w - 8);
            saveState();
            window.USER.requestRedraw();
          }
        }
      });
    }
  }

  function executeMdiCommand(group, cmdId) {
    if (!group) return;
    childPopupMenu = null;
    if (cmdId === 'mdi_restore') {
      group.minimized = false;
      group.maximized = false;
      if (options.autoArrange) arrangeGroupItems(group, group.w - 8);
    } else if (cmdId === 'mdi_minimize' || cmdId === 'mdi_close') {
      // In Windows 3.11 PROGMAN.EXE, closing an MDI group window minimizes it to a group icon!
      group.maximized = false;
      group.minimized = true;
      arrangeMinimizedGroupIcons(lastClientRect.w, lastClientRect.h);
    } else if (cmdId === 'mdi_maximize') {
      group.minimized = false;
      group.maximized = true;
      if (options.autoArrange) arrangeGroupItems(group, lastClientRect.w);
    } else if (cmdId === 'mdi_next') {
      if (groups.length > 1) {
        var first = groups.shift();
        groups.push(first);
        activateGroup(groups[groups.length - 1].id);
      }
    }
    saveState();
    window.USER.requestRedraw();
  }

  function onMenuCommand(win, cmdId) {
    childPopupMenu = null;
    var ag = getActiveGroup();

    if (cmdId.indexOf('mdi_') === 0) {
      executeMdiCommand(ag, cmdId);
      return;
    }
    if (cmdId.indexOf('win_grp_') === 0) {
      var gid = cmdId.slice('win_grp_'.length);
      var target = findGroup(gid);
      if (target) {
        if (target.minimized) {
          target.minimized = false;
          if (options.autoArrange) arrangeGroupItems(target, target.w - 8);
        }
        activateGroup(target.id);
      }
      return;
    }

    switch (cmdId) {
      case 'file_new':
        openNewObjectModal();
        break;
      case 'file_open':
        openSelectedObject();
        break;
      case 'file_move':
        openMoveOrCopyModal('move');
        break;
      case 'file_copy':
        openMoveOrCopyModal('copy');
        break;
      case 'file_delete':
        confirmDeleteSelected();
        break;
      case 'file_props':
        if (ag) {
          if (ag.minimized || ag.items.length === 0) openGroupPropertiesModal(ag);
          else openItemPropertiesModal(ag, ag.selectedIdx);
        }
        break;
      case 'file_run':
        openRunModal();
        break;
      case 'file_exit':
        window.USER.openExitWindowsModal();
        break;
      case 'opt_auto':
        options.autoArrange = !options.autoArrange;
        if (options.autoArrange && ag && !ag.minimized) {
          arrangeGroupItems(ag, ag.maximized ? lastClientRect.w : (ag.w - 8));
        }
        saveState();
        break;
      case 'opt_minuse':
        options.minimizeOnUse = !options.minimizeOnUse;
        saveState();
        break;
      case 'opt_saveset':
        options.saveSettings = !options.saveSettings;
        if (options.saveSettings) saveState();
        break;
      case 'win_cascade':
        cascadeMdiGroups();
        break;
      case 'win_tile':
        tileMdiGroups();
        break;
      case 'win_arrange':
        if (ag && !ag.minimized) {
          arrangeGroupItems(ag, ag.maximized ? lastClientRect.w : (ag.w - 8));
        } else {
          arrangeMinimizedGroupIcons(lastClientRect.w, lastClientRect.h);
        }
        saveState();
        break;
      case 'help_contents':
        openProgmanHelp('contents');
        break;
      case 'help_search':
        openProgmanHelp('search');
        break;
      case 'help_howto':
        openProgmanHelp('howto');
        break;
      case 'help_tutorial':
        openProgmanHelp('tutorial');
        break;
      case 'help_about':
        window.USER.openAboutModal({
          ownerId: 'progman',
          caption: 'About Program Manager',
          icon: window.GDI.icons.progman,
          lines: [
            'Microsoft Windows Program Manager',
            'Version 3.11',
            'Copyright (c) 1985-1993 Microsoft Corp.',
            'Windows for Workgroups Shell'
          ]
        });
        break;
    }
  }

  // =========================================================================
  // 3. MDI GEOMETRY, RENDERING & POINTER INTERACTION
  // =========================================================================

  function progmanZoom() {
    return (window.USER && window.USER.isWindowZoomed && window.USER.isWindowZoomed('progman')) ? 2 : 1;
  }

  var grpSbDrag = null; // { groupId, part, startY, startVal, maxVal, thumbTravel }

  function getGroupScreenParts(g, mdiRect) {
    var wr = {
      x: mdiRect.x + (g.x | 0),
      y: mdiRect.y + (g.y | 0),
      w: g.w | 0,
      h: g.h | 0,
      frame: 4
    };
    return window.GDI.computeWindowParts(wr, {
      minimizable: true,
      maximizable: true,
      menus: []
    });
  }

  function getMinimizedGroupOrdinal(g) {
    var ord = 0;
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].id === g.id) return ord;
      if (groups[i].minimized) ord++;
    }
    return ord;
  }

  function getMinimizedGroupIconRect(g, mdiRect) {
    var S = progmanZoom();
    if (S === 2) {
      var ord = getMinimizedGroupOrdinal(g);
      var slotW = 144;
      var slotH = 104;
      var stepX = 148;
      var stepY = 106;
      var cols = Math.max(1, Math.floor((mdiRect.w - 8) / stepX));
      var col = ord % cols;
      var row = Math.floor(ord / cols);
      var zx = 4 + col * stepX;
      var zy = Math.max(4, mdiRect.h - slotH - 4 - row * stepY);
      return {
        x: mdiRect.x + zx,
        y: mdiRect.y + zy,
        w: slotW,
        h: slotH,
        relX: zx,
        relY: zy
      };
    }
    var iy = g.iconY < 0 ? Math.max(4, mdiRect.h - 58) : g.iconY;
    var ix = Math.max(4, Math.min(mdiRect.w - 72, g.iconX));
    iy = Math.max(4, Math.min(mdiRect.h - 54, iy));
    return {
      x: mdiRect.x + ix,
      y: mdiRect.y + iy,
      w: 72,
      h: 52,
      relX: ix,
      relY: iy
    };
  }

  function ensureItemCoords(g, innerW) {
    for (var i = 0; i < g.items.length; i++) {
      if (typeof g.items[i].x !== 'number' || typeof g.items[i].y !== 'number') {
        arrangeGroupItems(g, innerW);
        return;
      }
    }
  }

  function computeGroupItemView(g, rawRect) {
    var G = window.GDI;
    var S = progmanZoom();
    ensureItemCoords(g, rawRect.w);

    function buildPositions(availLogW) {
      var list = [];
      var maxBot = 0;
      if (S === 2 || options.autoArrange) {
        var cellW = 78;
        var cellH = 62;
        var cols = Math.max(1, Math.floor((Math.max(88, availLogW) - 8) / cellW));
        for (var i = 0; i < g.items.length; i++) {
          var col = i % cols;
          var row = Math.floor(i / cols);
          var px = 8 + col * cellW;
          var py = 6 + row * cellH;
          list.push({ x: px, y: py });
          if (py + 56 > maxBot) maxBot = py + 56;
        }
      } else {
        for (var k = 0; k < g.items.length; k++) {
          var ix = g.items[k].x | 0;
          var iy = g.items[k].y | 0;
          list.push({ x: ix, y: iy });
          if (iy + 56 > maxBot) maxBot = iy + 56;
        }
      }
      return { list: list, maxBot: maxBot };
    }

    var logH = Math.max(24, Math.floor(rawRect.h / S));
    var pass1 = buildPositions(Math.floor(rawRect.w / S));
    var needVBar = pass1.maxBot > logH && rawRect.w >= 56 && rawRect.h >= 36;
    var viewW = needVBar ? Math.max(24, rawRect.w - 16) : rawRect.w;
    var finalPos = needVBar ? buildPositions(Math.floor(viewW / S)) : pass1;
    var maxScrollY = needVBar ? Math.max(0, finalPos.maxBot - logH + 4) : 0;
    if (typeof g.scrollY !== 'number') g.scrollY = 0;
    if (g.scrollY > maxScrollY) g.scrollY = maxScrollY;
    if (g.scrollY < 0) g.scrollY = 0;

    var vBar = needVBar
      ? G.computeScrollBarParts(
          rawRect.x + rawRect.w - 16,
          rawRect.y - 1,
          rawRect.h + 2,
          true,
          g.scrollY,
          maxScrollY,
          false
        )
      : null;

    return {
      zoom: S,
      viewRect: { x: rawRect.x, y: rawRect.y, w: viewW, h: rawRect.h },
      positions: finalPos.list,
      scrollY: g.scrollY,
      maxScrollY: maxScrollY,
      vBar: vBar
    };
  }

  function drawGroupItems(ctx, g, rawContentRect, highlightSelected) {
    var G = window.GDI;
    var gv = computeGroupItemView(g, rawContentRect);
    var vr = gv.viewRect;

    function paintItems(iCtx, box) {
      iCtx.fillStyle = G.COLORS.windowBg;
      iCtx.fillRect(box.x, box.y, box.w, box.h);
      for (var i = 0; i < g.items.length; i++) {
        if (itemDrag && itemDrag.kind === 'item' && itemDrag.moved && itemDrag.groupId === g.id && itemDrag.itemIdx === i) {
          continue;
        }
        var it = g.items[i];
        var pos = gv.positions[i];
        var ic = G.icons[it.iconKey] || G.icons.progman;
        var isSel = highlightSelected && g.selectedIdx === i;
        G.drawIconWithLabel(iCtx, ic, it.title, box.x + pos.x, box.y + pos.y - gv.scrollY, 70, isSel);
      }
    }

    if (gv.zoom === 2 && window.USER.drawZoomedRect) {
      window.USER.drawZoomedRect(ctx, vr, paintItems);
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.rect(vr.x, vr.y, vr.w, vr.h);
      ctx.clip();
      paintItems(ctx, vr);
      ctx.restore();
    }

    if (gv.vBar) {
      var activePart = (grpSbDrag && grpSbDrag.groupId === g.id) ? grpSbDrag.part : null;
      G.drawScrollBar(ctx, gv.vBar, activePart);
    }
  }

  function drawClient(ctx, win, clientRect, isProgmanActive) {
    var G = window.GDI;
    var S = progmanZoom();
    lastClientRect = { x: clientRect.x, y: clientRect.y, w: clientRect.w, h: clientRect.h };

    // Initialize default minimized group icon Y relative to bottom of MDICLIENT on first paint
    var needsAutoIconArrange = false;
    for (var checkIdx = 0; checkIdx < groups.length; checkIdx++) {
      if (groups[checkIdx].minimized && groups[checkIdx].iconY < 0) {
        needsAutoIconArrange = true;
        break;
      }
    }
    if (needsAutoIconArrange) {
      arrangeMinimizedGroupIcons(clientRect.w, clientRect.h);
    }

    // MDICLIENT Workspace (#ffffff in Windows 3.11 Default scheme)
    ctx.fillStyle = G.COLORS.appWorkspace;
    ctx.fillRect(clientRect.x, clientRect.y, clientRect.w, clientRect.h);

    var ag = getActiveGroup();
    var maxChild = getMdiMaximizedChild();

    if (maxChild) {
      // Maximized MDI group fills entire MDICLIENT (1x scrollbar + 1x/2x icons)
      drawGroupItems(ctx, maxChild, clientRect, isProgmanActive);
    } else {
      // 1. Minimized Program Group icons at bottom of MDICLIENT (content -> 2x when zoomed)
      for (var i = 0; i < groups.length; i++) {
        var mg = groups[i];
        if (!mg.minimized) continue;
        var icR = getMinimizedGroupIconRect(mg, clientRect);
        var drawX = (itemDrag && itemDrag.kind === 'group_icon' && itemDrag.moved && itemDrag.groupId === mg.id)
          ? (clientRect.x + itemDrag.curX)
          : icR.x;
        var drawY = (itemDrag && itemDrag.kind === 'group_icon' && itemDrag.moved && itemDrag.groupId === mg.id)
          ? (clientRect.y + itemDrag.curY)
          : icR.y;
        var grpSel = isProgmanActive && ag === mg;
        if (S === 2 && window.USER.drawZoomedRect) {
          (function (dx, dy, sel, title) {
            window.USER.drawZoomedRect(ctx, { x: dx, y: dy, w: 144, h: 104 }, function (zCtx, zBox) {
              zCtx.fillStyle = G.COLORS.appWorkspace;
              zCtx.fillRect(zBox.x, zBox.y, zBox.w, zBox.h);
              G.drawIconWithLabel(zCtx, G.icons.group, title, zBox.x, zBox.y, 72, sel);
            });
          })(drawX, drawY, grpSel, mg.title);
        } else {
          G.drawIconWithLabel(ctx, G.icons.group, mg.title, drawX, drawY, icR.w, grpSel);
        }
      }

      // 2. Open Restored Program Group Child Windows in Z-order (frames, titlebars & buttons stay 1x!)
      for (var k = 0; k < groups.length; k++) {
        var og = groups[k];
        if (og.minimized) continue;
        var parts = getGroupScreenParts(og, clientRect);
        var isChildActive = isProgmanActive && ag === og;
        var sysInv = !!(childPopupMenu && childPopupMenu.groupId === og.id && !childPopupMenu.fromIcon);
        var minPr = !!(childBtnDrag && childBtnDrag.groupId === og.id && childBtnDrag.btn === 'min' && childBtnDrag.pressed);
        var maxPr = !!(childBtnDrag && childBtnDrag.groupId === og.id && childBtnDrag.btn === 'max' && childBtnDrag.pressed);

        G.drawWindowFrameAndChrome(ctx, parts, {
          active: isChildActive,
          title: og.title,
          maximized: false,
          isMdiChild: true,
          sysInverted: sysInv,
          minPressed: minPr,
          maxPressed: maxPr
        });

        ctx.fillStyle = G.COLORS.windowBg;
        ctx.fillRect(parts.clientRect.x, parts.clientRect.y, parts.clientRect.w, parts.clientRect.h);
        drawGroupItems(ctx, og, parts.clientRect, isChildActive);
      }
    }

    // 3. Floating Program Item while dragging inside MDICLIENT
    if (itemDrag && itemDrag.kind === 'item' && itemDrag.moved) {
      var dg = findGroup(itemDrag.groupId);
      if (dg && dg.items[itemDrag.itemIdx]) {
        var dit = dg.items[itemDrag.itemIdx];
        var dic = G.icons[dit.iconKey] || G.icons.progman;
        var fx = clientRect.x + itemDrag.curX;
        var fy = clientRect.y + itemDrag.curY;
        if (S === 2 && window.USER.drawZoomedRect) {
          window.USER.drawZoomedRect(ctx, { x: fx, y: fy, w: 140, h: 108 }, function (zCtx, zBox) {
            zCtx.fillStyle = G.COLORS.windowBg;
            zCtx.fillRect(zBox.x, zBox.y, zBox.w, zBox.h);
            G.drawIconWithLabel(zCtx, dic, dit.title, zBox.x, zBox.y, 70, true);
          });
        } else {
          G.drawIconWithLabel(ctx, dic, dit.title, fx, fy, 70, true);
        }
      }
    }

    // 4. MDI Child XOR Move / Resize Tracking Frame (clipped to MDICLIENT)
    if (childTrack && childTrack.curRect) {
      G.drawXorTrackingRect(ctx, {
        x: clientRect.x + childTrack.curRect.x,
        y: clientRect.y + childTrack.curRect.y,
        w: childTrack.curRect.w,
        h: childTrack.curRect.h
      }, clientRect);
    }
  }

  function drawOverlay(ctx) {
    if (childPopupMenu && childPopupMenu.pop) {
      window.GDI.drawDropdownMenu(ctx, childPopupMenu.pop, childPopupMenu.hoverIdx);
    }
  }

  function getChildResizeEdge(g, mdiRect, sx, sy, isTouch) {
    if (g.minimized || g.maximized) return null;
    var wr = { x: mdiRect.x + g.x, y: mdiRect.y + g.y, w: g.w, h: g.h };
    var pad = isTouch ? 5 : 0;
    var outer = { x: wr.x - pad, y: wr.y - pad, w: wr.w + pad * 2, h: wr.h + pad * 2 };
    var inner = { x: wr.x + 4, y: wr.y + 4, w: wr.w - 8, h: wr.h - 8 };
    if (!window.USER.ptInRect(sx, sy, outer) || window.USER.ptInRect(sx, sy, inner)) return null;

    var nearL = sx < wr.x + 22;
    var nearR = sx >= wr.x + wr.w - 22;
    var nearT = sy < wr.y + 22;
    var nearB = sy >= wr.y + wr.h - 22;

    if (nearT && nearL) return 'nw';
    if (nearT && nearR) return 'ne';
    if (nearB && nearL) return 'sw';
    if (nearB && nearR) return 'se';
    if (sy < wr.y + 4) return 'n';
    if (sy >= wr.y + wr.h - 4) return 's';
    if (sx < wr.x + 4) return 'w';
    if (sx >= wr.x + wr.w - 4) return 'e';
    return null;
  }

  function openChildSystemPopup(g, anchorX, anchorY, fromIcon) {
    var U = window.USER;
    var desk = U.getDesktopSize();
    var items = getMdiSystemMenuItems(g);
    var deskAnchor = U.clientToDesktopPt ? U.clientToDesktopPt('progman', { x: anchorX, y: anchorY }) : { x: anchorX, y: anchorY };
    var ax = deskAnchor.x;
    var ay = deskAnchor.y;
    if (fromIcon) {
      var tempPop = window.GDI.computeMenuPopupRect(items, ax, 2, desk.w, desk.h);
      ay = Math.max(2, deskAnchor.y - tempPop.h - 2);
    }
    var pop = window.GDI.computeMenuPopupRect(items, ax, ay, desk.w, desk.h);
    childPopupMenu = {
      groupId: g.id,
      pop: pop,
      hoverIdx: -1,
      fromIcon: !!fromIcon
    };
    U.requestRedraw();
  }

  function handleGroupScrollBarDown(g, gv, sx, sy) {
    var U = window.USER;
    var bar = gv.vBar;
    if (!bar || !U.ptInRect(sx, sy, bar.rect)) return false;
    var step = 20;
    var page = 62;
    if (U.ptInRect(sx, sy, bar.decRect)) {
      grpSbDrag = { groupId: g.id, part: 'dec' };
      g.scrollY = Math.max(0, gv.scrollY - step);
    } else if (U.ptInRect(sx, sy, bar.incRect)) {
      grpSbDrag = { groupId: g.id, part: 'inc' };
      g.scrollY = Math.min(gv.maxScrollY, gv.scrollY + step);
    } else if (bar.thumbRect && U.ptInRect(sx, sy, bar.thumbRect)) {
      grpSbDrag = {
        groupId: g.id,
        part: 'thumb',
        startY: sy,
        startVal: gv.scrollY,
        maxVal: gv.maxScrollY,
        thumbTravel: bar.thumbTravel
      };
    } else if (bar.thumbRect) {
      if (sy < bar.thumbRect.y) {
        grpSbDrag = { groupId: g.id, part: 'pageDec' };
        g.scrollY = Math.max(0, gv.scrollY - page);
      } else {
        grpSbDrag = { groupId: g.id, part: 'pageInc' };
        g.scrollY = Math.min(gv.maxScrollY, gv.scrollY + page);
      }
    }
    U.requestRedraw();
    return true;
  }

  function hitTestGroupItems(g, rawContentRect, sx, sy) {
    var U = window.USER;
    var gv = computeGroupItemView(g, rawContentRect);
    if (!U.ptInRect(sx, sy, gv.viewRect)) return { idx: -1, gv: gv };
    var S = gv.zoom;
    var lx = Math.floor((sx - gv.viewRect.x) / S);
    var ly = Math.floor((sy - gv.viewRect.y) / S) + gv.scrollY;
    for (var i = g.items.length - 1; i >= 0; i--) {
      var pos = gv.positions[i];
      if (lx >= pos.x && lx < pos.x + 70 && ly >= pos.y && ly < pos.y + 54) {
        return { idx: i, gv: gv, pos: pos };
      }
    }
    return { idx: -1, gv: gv };
  }

  function onPointerDown(win, localPt, screenPt, button, modifiers, isTouch, rawScreenPt) {
    if (button !== 0) return;
    var U = window.USER;
    var sx = screenPt.x;
    var sy = screenPt.y;
    var rx = rawScreenPt ? rawScreenPt.x : sx;
    var ry = rawScreenPt ? rawScreenPt.y : sy;
    var mdi = lastClientRect;

    // 1. Check open MDI child popup menu (drawn in 1x desktop overlay space)
    if (childPopupMenu && childPopupMenu.pop) {
      var pop = childPopupMenu.pop;
      if (U.ptInRect(rx, ry, pop)) {
        for (var p = 0; p < pop.itemRects.length; p++) {
          if (U.ptInRect(rx, ry, pop.itemRects[p]) && !pop.itemRects[p].item.sep) {
            var chosen = pop.itemRects[p].item;
            if (chosen.enabled !== false) {
              executeMdiCommand(findGroup(childPopupMenu.groupId), chosen.id);
            }
            return;
          }
        }
        return;
      }
      childPopupMenu = null;
      U.requestRedraw();
    }

    var maxChild = getMdiMaximizedChild();
    if (maxChild) {
      var mgv = computeGroupItemView(maxChild, mdi);
      if (handleGroupScrollBarDown(maxChild, mgv, sx, sy)) return;
      var mRes = hitTestGroupItems(maxChild, mdi, sx, sy);
      var mHit = mRes.idx;
      if (mHit >= 0) {
        maxChild.selectedIdx = mHit;
        var nowM = Date.now();
        var mKey = maxChild.id + ':' + mHit;
        if (lastItemTap.key === mKey && nowM - lastItemTap.time < 400) {
          lastItemTap.time = 0;
          openSelectedObject();
          return;
        }
        lastItemTap = { key: mKey, time: nowM };
        var mPosX = mRes.pos.x * mRes.gv.zoom;
        var mPosY = (mRes.pos.y - mRes.gv.scrollY) * mRes.gv.zoom;
        itemDrag = {
          kind: 'item',
          groupId: maxChild.id,
          itemIdx: mHit,
          startX: sx,
          startY: sy,
          origX: mPosX,
          origY: mPosY,
          curX: mPosX,
          curY: mPosY,
          offsetX: 0,
          offsetY: 0,
          moved: false
        };
        saveState();
        U.requestRedraw();
      }
      return;
    }

    // 2. Check Open MDI Group Child Windows (topmost first)
    for (var i = groups.length - 1; i >= 0; i--) {
      var g = groups[i];
      if (g.minimized) continue;
      var parts = getGroupScreenParts(g, mdi);
      var edge = getChildResizeEdge(g, mdi, sx, sy, isTouch);

      if (edge || U.ptInRect(sx, sy, parts.wr)) {
        activateGroup(g.id);

        if (edge) {
          childTrack = {
            groupId: g.id,
            mode: 'resize',
            dir: edge,
            startX: sx,
            startY: sy,
            origRect: { x: g.x, y: g.y, w: g.w, h: g.h },
            curRect: { x: g.x, y: g.y, w: g.w, h: g.h }
          };
          U.requestRedraw();
          return;
        }

        if (U.ptInRect(sx, sy, parts.sysBtnRect)) {
          var nowSys = Date.now();
          if (lastChildSysTap.id === g.id && nowSys - lastChildSysTap.time < 380) {
            lastChildSysTap.time = 0;
            executeMdiCommand(g, 'mdi_close');
            return;
          }
          lastChildSysTap = { id: g.id, time: nowSys };
          openChildSystemPopup(g, parts.sysBtnRect.x, parts.sysBtnRect.y + 19, false);
          return;
        }

        if (parts.minBtnRect && U.ptInRect(sx, sy, parts.minBtnRect)) {
          childBtnDrag = { groupId: g.id, btn: 'min', pressed: true };
          U.requestRedraw();
          return;
        }
        if (parts.maxBtnRect && U.ptInRect(sx, sy, parts.maxBtnRect)) {
          childBtnDrag = { groupId: g.id, btn: 'max', pressed: true };
          U.requestRedraw();
          return;
        }

        if (U.ptInRect(sx, sy, parts.captionAreaRect)) {
          var nowTb = Date.now();
          if (lastChildTitleTap.id === g.id && nowTb - lastChildTitleTap.time < 380) {
            lastChildTitleTap.time = 0;
            executeMdiCommand(g, 'mdi_maximize');
            return;
          }
          lastChildTitleTap = { id: g.id, time: nowTb };
          childTrack = {
            groupId: g.id,
            mode: 'move',
            startX: sx,
            startY: sy,
            origRect: { x: g.x, y: g.y, w: g.w, h: g.h },
            curRect: { x: g.x, y: g.y, w: g.w, h: g.h }
          };
          U.requestRedraw();
          return;
        }

        if (U.ptInRect(sx, sy, parts.clientRect)) {
          var gv = computeGroupItemView(g, parts.clientRect);
          if (handleGroupScrollBarDown(g, gv, sx, sy)) return;
          var hRes = hitTestGroupItems(g, parts.clientRect, sx, sy);
          var hitIdx = hRes.idx;
          if (hitIdx >= 0) {
            g.selectedIdx = hitIdx;
            var nowIt = Date.now();
            var itKey = g.id + ':' + hitIdx;
            if (lastItemTap.key === itKey && nowIt - lastItemTap.time < 400) {
              lastItemTap.time = 0;
              openSelectedObject();
              return;
            }
            lastItemTap = { key: itKey, time: nowIt };
            var startRelX = (parts.clientRect.x - mdi.x) + hRes.pos.x * hRes.gv.zoom;
            var startRelY = (parts.clientRect.y - mdi.y) + (hRes.pos.y - hRes.gv.scrollY) * hRes.gv.zoom;
            itemDrag = {
              kind: 'item',
              groupId: g.id,
              itemIdx: hitIdx,
              startX: sx,
              startY: sy,
              origX: startRelX,
              origY: startRelY,
              curX: startRelX,
              curY: startRelY,
              moved: false
            };
            saveState();
            U.requestRedraw();
          }
        }
        return;
      }
    }

    // 3. Check Minimized Program Group Icons along bottom of MDICLIENT
    for (var m = groups.length - 1; m >= 0; m--) {
      var mg = groups[m];
      if (!mg.minimized) continue;
      var icR = getMinimizedGroupIconRect(mg, mdi);
      if (U.ptInRect(sx, sy, icR)) {
        activateGroup(mg.id);
        var nowGr = Date.now();
        var grKey = 'grp:' + mg.id;
        if (lastItemTap.key === grKey && nowGr - lastItemTap.time < 400) {
          lastItemTap.time = 0;
          executeMdiCommand(mg, 'mdi_restore');
          return;
        }
        lastItemTap = { key: grKey, time: nowGr };
        itemDrag = {
          kind: 'group_icon',
          groupId: mg.id,
          startX: sx,
          startY: sy,
          origX: icR.relX,
          origY: icR.relY,
          curX: icR.relX,
          curY: icR.relY,
          moved: false
        };
        U.requestRedraw();
        return;
      }
    }
  }

  function onPointerMove(win, localPt, screenPt, modifiers, rawScreenPt) {
    var U = window.USER;
    var sx = screenPt.x;
    var sy = screenPt.y;
    var rx = rawScreenPt ? rawScreenPt.x : sx;
    var ry = rawScreenPt ? rawScreenPt.y : sy;
    var mdi = lastClientRect;

    if (grpSbDrag) {
      if (grpSbDrag.part === 'thumb' && grpSbDrag.thumbTravel > 0) {
        var sg = findGroup(grpSbDrag.groupId);
        if (sg) {
          var dySb = sy - grpSbDrag.startY;
          sg.scrollY = Math.max(0, Math.min(grpSbDrag.maxVal, Math.round(grpSbDrag.startVal + (dySb / grpSbDrag.thumbTravel) * grpSbDrag.maxVal)));
          U.requestRedraw();
        }
      }
      return;
    }

    if (childPopupMenu && childPopupMenu.pop) {
      var pop = childPopupMenu.pop;
      var nh = -1;
      if (U.ptInRect(rx, ry, pop)) {
        for (var i = 0; i < pop.itemRects.length; i++) {
          if (U.ptInRect(rx, ry, pop.itemRects[i]) && !pop.itemRects[i].item.sep) {
            nh = i;
            break;
          }
        }
      }
      if (nh !== childPopupMenu.hoverIdx) {
        childPopupMenu.hoverIdx = nh;
        U.requestRedraw();
      }
      return;
    }

    if (childBtnDrag) {
      var cg = findGroup(childBtnDrag.groupId);
      if (cg) {
        var cp = getGroupScreenParts(cg, mdi);
        var target = childBtnDrag.btn === 'min' ? cp.minBtnRect : cp.maxBtnRect;
        var inside = U.ptInRect(sx, sy, target);
        if (inside !== childBtnDrag.pressed) {
          childBtnDrag.pressed = inside;
          U.requestRedraw();
        }
      }
      return;
    }

    if (childTrack) {
      var dx = sx - childTrack.startX;
      var dy = sy - childTrack.startY;
      var o = childTrack.origRect;
      if (childTrack.mode === 'move') {
        var nx = Math.max(-o.w + 48, Math.min(mdi.w - 48, o.x + dx));
        var ny = Math.max(0, Math.min(mdi.h - 24, o.y + dy));
        childTrack.curRect = { x: nx, y: ny, w: o.w, h: o.h };
      } else {
        var rx2 = o.x, ry2 = o.y, rw = o.w, rh = o.h;
        var d = childTrack.dir;
        if (d.indexOf('e') !== -1) rw = Math.max(MIN_GROUP_W, Math.min(mdi.w - rx2, o.w + dx));
        if (d.indexOf('s') !== -1) rh = Math.max(MIN_GROUP_H, Math.min(mdi.h - ry2, o.h + dy));
        if (d.indexOf('w') !== -1) {
          var nl = Math.max(0, Math.min(o.x + o.w - MIN_GROUP_W, o.x + dx));
          rw = o.x + o.w - nl;
          rx2 = nl;
        }
        if (d.indexOf('n') !== -1) {
          var nt = Math.max(0, Math.min(o.y + o.h - MIN_GROUP_H, o.y + dy));
          rh = o.y + o.h - nt;
          ry2 = nt;
        }
        childTrack.curRect = { x: rx2, y: ry2, w: rw, h: rh };
      }
      U.requestRedraw();
      return;
    }

    if (itemDrag) {
      var idxX = sx - itemDrag.startX;
      var idxY = sy - itemDrag.startY;
      if (!itemDrag.moved && (Math.abs(idxX) > 3 || Math.abs(idxY) > 3)) {
        itemDrag.moved = true;
      }
      if (itemDrag.moved) {
        itemDrag.curX = Math.max(2, Math.min(mdi.w - 72, itemDrag.origX + idxX));
        itemDrag.curY = Math.max(2, Math.min(mdi.h - 54, itemDrag.origY + idxY));
        U.requestRedraw();
      }
    }
  }

  function onPointerUp(win, localPt, screenPt) {
    var U = window.USER;
    var sx = screenPt.x;
    var sy = screenPt.y;
    var mdi = lastClientRect;

    if (grpSbDrag) {
      grpSbDrag = null;
      U.requestRedraw();
      return;
    }

    if (childBtnDrag) {
      var cbd = childBtnDrag;
      childBtnDrag = null;
      var cg = findGroup(cbd.groupId);
      if (cg && cbd.pressed) {
        executeMdiCommand(cg, cbd.btn === 'min' ? 'mdi_minimize' : 'mdi_maximize');
        return;
      }
      U.requestRedraw();
      return;
    }

    if (childTrack) {
      var ct = childTrack;
      childTrack = null;
      var tg = findGroup(ct.groupId);
      if (tg && ct.curRect) {
        tg.x = ct.curRect.x;
        tg.y = ct.curRect.y;
        tg.w = ct.curRect.w;
        tg.h = ct.curRect.h;
        if (ct.mode === 'resize' && options.autoArrange) {
          arrangeGroupItems(tg, tg.w - 8);
        }
        saveState();
      }
      U.requestRedraw();
      return;
    }

    if (itemDrag) {
      var idg = itemDrag;
      itemDrag = null;
      var srcG = findGroup(idg.groupId);
      if (!srcG) { U.requestRedraw(); return; }

      if (idg.kind === 'group_icon') {
        if (idg.moved) {
          srcG.iconX = idg.curX;
          srcG.iconY = idg.curY;
          saveState();
        } else {
          // Single-click on minimized MDI group icon opens its MDI Control Menu!
          var icR = getMinimizedGroupIconRect(srcG, mdi);
          openChildSystemPopup(srcG, icR.x, icR.y, true);
          return;
        }
        U.requestRedraw();
        return;
      }

      if (idg.kind === 'item' && idg.moved) {
        var movedItem = srcG.items[idg.itemIdx];
        if (!movedItem) { U.requestRedraw(); return; }

        var maxChild = getMdiMaximizedChild();
        if (maxChild) {
          movedItem.x = idg.curX;
          movedItem.y = idg.curY;
          if (options.autoArrange) arrangeGroupItems(maxChild, mdi.w);
          saveState();
          U.requestRedraw();
          return;
        }

        // Check if dropped onto any open MDI group window (topmost first)
        for (var k = groups.length - 1; k >= 0; k--) {
          var destG = groups[k];
          if (destG.minimized) continue;
          var dp = getGroupScreenParts(destG, mdi);
          if (U.ptInRect(sx, sy, dp.wr)) {
            if (destG.id === srcG.id) {
              movedItem.x = Math.max(4, Math.min(dp.clientRect.w - 72, mdi.x + idg.curX - dp.clientRect.x));
              movedItem.y = Math.max(4, Math.min(dp.clientRect.h - 52, mdi.y + idg.curY - dp.clientRect.y));
              if (options.autoArrange) arrangeGroupItems(srcG, dp.clientRect.w);
            } else {
              srcG.items.splice(idg.itemIdx, 1);
              srcG.selectedIdx = Math.max(0, Math.min(srcG.items.length - 1, srcG.selectedIdx));
              movedItem.x = Math.max(4, sx - dp.clientRect.x - 32);
              movedItem.y = Math.max(4, sy - dp.clientRect.y - 20);
              destG.items.push(movedItem);
              destG.selectedIdx = destG.items.length - 1;
              if (options.autoArrange) {
                arrangeGroupItems(srcG, srcG.w - 8);
                arrangeGroupItems(destG, dp.clientRect.w);
              }
              activateGroup(destG.id);
            }
            saveState();
            U.requestRedraw();
            return;
          }
        }

        // Check if dropped onto a minimized MDI group icon!
        for (var mi = groups.length - 1; mi >= 0; mi--) {
          var minG = groups[mi];
          if (!minG.minimized || minG.id === srcG.id) continue;
          var minR = getMinimizedGroupIconRect(minG, mdi);
          if (U.ptInRect(sx, sy, minR)) {
            srcG.items.splice(idg.itemIdx, 1);
            srcG.selectedIdx = Math.max(0, Math.min(srcG.items.length - 1, srcG.selectedIdx));
            minG.items.push(movedItem);
            arrangeGroupItems(minG, minG.w - 8);
            if (options.autoArrange) arrangeGroupItems(srcG, srcG.w - 8);
            saveState();
            U.requestRedraw();
            return;
          }
        }
      }
      U.requestRedraw();
    }
  }

  function getCursor(win, localPt, screenPt) {
    if (getMdiMaximizedChild()) return window.GDI.cursors.arrow;
    for (var i = groups.length - 1; i >= 0; i--) {
      var g = groups[i];
      if (g.minimized) continue;
      var edge = getChildResizeEdge(g, lastClientRect, screenPt.x, screenPt.y, false);
      if (edge === 'n' || edge === 's') return window.GDI.cursors.ns;
      if (edge === 'e' || edge === 'w') return window.GDI.cursors.ew;
      if (edge === 'nw' || edge === 'se') return window.GDI.cursors.nwse;
      if (edge === 'ne' || edge === 'sw') return window.GDI.cursors.nesw;
      var parts = getGroupScreenParts(g, lastClientRect);
      if (window.USER.ptInRect(screenPt.x, screenPt.y, parts.wr)) break;
    }
    return window.GDI.cursors.arrow;
  }

  function onKeyDown(win, e) {
    var code = e.keyCode || 0;
    var key = e.key || '';

    if (childPopupMenu) {
      if (code === 27) {
        e.preventDefault();
        childPopupMenu = null;
        window.USER.requestRedraw();
      }
      return;
    }

    if (code === 112 || key === 'F1') {
      e.preventDefault();
      openProgmanHelp('contents');
      return;
    }
    if (e.shiftKey && (code === 116 || key === 'F5')) {
      e.preventDefault();
      cascadeMdiGroups();
      return;
    }
    if (e.shiftKey && (code === 115 || key === 'F4')) {
      e.preventDefault();
      tileMdiGroups();
      return;
    }
    if (e.ctrlKey && (code === 117 || key === 'F6' || code === 9)) {
      e.preventDefault();
      executeMdiCommand(getActiveGroup(), 'mdi_next');
      return;
    }
    if (e.ctrlKey && (code === 115 || key === 'F4')) {
      e.preventDefault();
      var cg = getActiveGroup();
      if (cg && !cg.minimized) executeMdiCommand(cg, 'mdi_close');
      return;
    }
    if (code === 118 || key === 'F7') {
      e.preventDefault();
      openMoveOrCopyModal('move');
      return;
    }
    if (code === 119 || key === 'F8') {
      e.preventDefault();
      openMoveOrCopyModal('copy');
      return;
    }
    if (code === 46 || key === 'Delete') {
      e.preventDefault();
      confirmDeleteSelected();
      return;
    }
    if (e.altKey && code === 13) {
      e.preventDefault();
      onMenuCommand(win, 'file_props');
      return;
    }
    if (code === 13) {
      e.preventDefault();
      openSelectedObject();
      return;
    }

    var ag = getActiveGroup();
    if (ag && !ag.minimized && ag.items.length > 0 && (code >= 37 && code <= 40)) {
      e.preventDefault();
      var delta = (code === 37 || code === 38) ? -1 : 1;
      ag.selectedIdx = (ag.selectedIdx + delta + ag.items.length) % ag.items.length;
      saveState();
      window.USER.requestRedraw();
    }
  }

  function init() {
    if (!loadState()) {
      groups = createDefaultGroups();
      activeGroupId = 'games';
    }

    window.USER.registerWindow({
      id: 'progman',
      title: 'Program Manager',
      getTitle: function () {
        var mc = getMdiMaximizedChild();
        return mc ? ('Program Manager - [' + mc.title + ']') : 'Program Manager';
      },
      iconKey: 'progman',
      x: 6,
      y: 6,
      w: 436,
      h: 286,
      minW: 260,
      minH: 180,
      handlesOwnZoom: true,
      keepContainerOnZoom: true,
      resizable: true,
      maximizable: true,
      minimizable: true,
      getMenus: getMenus,
      getMdiMaximizedChild: getMdiMaximizedChild,
      getMenuItems: getMenuItems,
      onMenuCommand: onMenuCommand,
      onCloseRequest: function () {
        window.USER.openExitWindowsModal();
        return false;
      },
      drawClient: drawClient,
      drawOverlay: drawOverlay,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      onKeyDown: onKeyDown,
      onWindowResize: function () {
        var mc = getMdiMaximizedChild();
        if (mc && options.autoArrange) {
          arrangeGroupItems(mc, lastClientRect.w);
        }
      },
      getCursor: getCursor,
      saveAppState: saveState
    });
  }

  window.PROGMAN = {
    init: init,
    openHelp: openProgmanHelp
  };
})();
