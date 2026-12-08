/*
 * Windows 3.11 Graphics Device Interface & System Font (GDI.EXE + VGASYS.FON)
 * Exact 16-color VGA palette, proportional System bitmap font, 3D controls,
 * WS_THICKFRAME / WS_BORDER / WS_DLGFRAME window chrome, cursors, and VGA icons.
 * Pure ES5 (iOS 12 Safari compatible, zero dependencies)
 */
(function () {
  'use strict';

  var COLORS = {
    desktop: '#c0c0c0',
    appWorkspace: '#ffffff',
    windowBg: '#ffffff',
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
    helpGreen: '#008000',
    red: '#ff0000',
    darkRed: '#800000',
    yellow: '#ffff00',
    olive: '#808000',
    lime: '#00ff00',
    green: '#008000',
    cyan: '#00ffff',
    teal: '#008080',
    blue: '#0000ff',
    navy: '#000080',
    magenta: '#ff00ff',
    purple: '#800080'
  };

  var VGA_GRID_PALETTE = {
    '#': '#000000',
    '-': '#000000',
    'v': '#000000',
    '^': '#000000',
    'W': '#ffffff',
    's': '#c0c0c0',
    'g': '#808080',
    'R': '#ff0000',
    'r': '#800000',
    'Y': '#ffff00',
    'y': '#808000',
    'G': '#00ff00',
    'e': '#008000',
    'C': '#00ffff',
    'c': '#008080',
    'B': '#0000ff',
    'b': '#000080',
    'M': '#ff00ff',
    'm': '#800080'
  };

  var VGASYS_FONT = {"33":[2,[0,0,3,3,3,3,3,3,3,0,3,3,0,0,0,0]],"34":[6,[0,0,51,51,51,51,0,0,0,0,0,0,0,0,0,0]],"35":[8,[0,0,108,108,254,108,108,54,54,127,54,54,0,0,0,0]],"36":[6,[0,0,12,30,51,51,3,30,48,48,51,30,12,0,0,0]],"37":[11,[0,0,1550,795,411,219,110,944,1752,1740,1734,899,0,0,0,0]],"38":[7,[0,0,28,54,54,54,28,14,91,115,51,126,0,0,0,0]],"39":[2,[0,0,3,3,3,3,0,0,0,0,0,0,0,0,0,0]],"40":[3,[0,0,6,3,3,3,3,3,3,3,3,3,3,3,6,0]],"41":[3,[0,0,3,6,6,6,6,6,6,6,6,6,6,6,3,0]],"42":[6,[0,0,12,63,12,30,18,0,0,0,0,0,0,0,0,0]],"43":[6,[0,0,0,0,12,12,12,63,12,12,12,0,0,0,0,0]],"44":[3,[0,0,0,0,0,0,0,0,0,0,6,6,3,0,0,0]],"45":[4,[0,0,0,0,0,0,0,15,0,0,0,0,0,0,0,0]],"46":[2,[0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0]],"47":[4,[12,12,12,12,6,6,6,6,3,3,3,3,0,0,0,0]],"48":[6,[0,0,30,51,51,51,51,51,51,51,51,30,0,0,0,0]],"49":[4,[0,0,12,15,12,12,12,12,12,12,12,12,0,0,0,0]],"50":[6,[0,0,30,51,51,48,24,12,6,3,3,63,0,0,0,0]],"51":[6,[0,0,30,51,48,48,28,48,48,48,51,30,0,0,0,0]],"52":[6,[0,0,48,56,60,60,54,54,51,63,48,48,0,0,0,0]],"53":[6,[0,0,63,3,3,3,31,51,48,48,51,30,0,0,0,0]],"54":[6,[0,0,30,51,3,3,31,51,51,51,51,30,0,0,0,0]],"55":[6,[0,0,63,48,24,24,12,12,12,6,6,6,0,0,0,0]],"56":[6,[0,0,30,51,51,51,30,51,51,51,51,30,0,0,0,0]],"57":[6,[0,0,30,51,51,51,51,62,48,48,51,30,0,0,0,0]],"58":[2,[0,0,0,0,3,3,0,0,0,0,3,3,0,0,0,0]],"59":[3,[0,0,0,0,6,6,0,0,0,0,6,6,3,0,0,0]],"60":[6,[0,0,0,48,24,12,6,3,6,12,24,48,0,0,0,0]],"61":[6,[0,0,0,0,0,63,0,0,63,0,0,0,0,0,0,0]],"62":[6,[0,0,0,3,6,12,24,48,24,12,6,3,0,0,0,0]],"63":[6,[0,0,30,51,51,48,24,12,12,0,12,12,0,0,0,0]],"64":[12,[0,240,924,1542,1766,3507,3507,3483,3291,3291,1974,6,1820,496,0,0]],"65":[8,[0,0,24,24,60,60,36,102,102,126,195,195,0,0,0,0]],"66":[8,[0,0,127,195,195,195,127,195,195,195,195,127,0,0,0,0]],"67":[7,[0,0,60,102,67,3,3,3,3,67,102,60,0,0,0,0]],"68":[8,[0,0,63,99,195,195,195,195,195,195,99,63,0,0,0,0]],"69":[8,[0,0,255,3,3,3,127,3,3,3,3,255,0,0,0,0]],"70":[8,[0,0,255,3,3,3,127,3,3,3,3,3,0,0,0,0]],"71":[8,[0,0,124,198,131,3,3,243,195,195,198,188,0,0,0,0]],"72":[8,[0,0,195,195,195,195,255,195,195,195,195,195,0,0,0,0]],"73":[4,[0,0,15,6,6,6,6,6,6,6,6,15,0,0,0,0]],"74":[6,[0,0,48,48,48,48,48,48,48,51,51,30,0,0,0,0]],"75":[8,[0,0,99,51,27,15,7,15,27,51,99,195,0,0,0,0]],"76":[7,[0,0,3,3,3,3,3,3,3,3,3,127,0,0,0,0]],"77":[10,[0,0,771,771,903,903,975,975,891,891,819,819,0,0,0,0]],"78":[8,[0,0,195,199,207,207,219,219,243,243,227,195,0,0,0,0]],"79":[8,[0,0,60,102,195,195,195,195,195,195,102,60,0,0,0,0]],"80":[8,[0,0,127,195,195,195,195,127,3,3,3,3,0,0,0,0]],"81":[8,[0,0,60,102,195,195,195,195,195,243,102,252,0,0,0,0]],"82":[9,[0,0,127,195,195,195,195,127,195,195,195,387,0,0,0,0]],"83":[7,[0,0,62,99,99,3,14,56,96,99,99,62,0,0,0,0]],"84":[8,[0,0,255,24,24,24,24,24,24,24,24,24,0,0,0,0]],"85":[8,[0,0,195,195,195,195,195,195,195,195,102,60,0,0,0,0]],"86":[8,[0,0,195,195,102,102,102,36,60,60,24,24,0,0,0,0]],"87":[14,[0,0,12483,12483,12483,6630,6630,3372,3900,1560,1560,1560,0,0,0,0]],"88":[9,[0,0,387,387,198,108,56,56,108,198,387,387,0,0,0,0]],"89":[10,[0,0,771,771,390,204,120,48,48,48,48,48,0,0,0,0]],"90":[9,[0,0,511,384,192,96,48,24,12,6,3,511,0,0,0,0]],"91":[3,[0,0,7,3,3,3,3,3,3,3,3,3,3,3,7,0]],"92":[4,[0,0,3,3,3,3,6,6,6,6,12,12,12,12,0,0]],"93":[3,[0,0,7,6,6,6,6,6,6,6,6,6,6,6,7,0]],"94":[5,[0,0,4,14,27,0,0,0,0,0,0,0,0,0,0,0]],"95":[8,[0,0,0,0,0,0,0,0,0,0,0,0,0,0,255,0]],"96":[4,[0,0,7,6,12,0,0,0,0,0,0,0,0,0,0,0]],"97":[6,[0,0,0,0,0,30,51,60,54,51,51,62,0,0,0,0]],"98":[6,[0,0,3,3,3,31,51,51,51,51,51,31,0,0,0,0]],"99":[6,[0,0,0,0,0,30,51,3,3,3,51,30,0,0,0,0]],"100":[6,[0,0,48,48,48,62,51,51,51,51,51,62,0,0,0,0]],"101":[6,[0,0,0,0,0,30,51,63,3,3,51,30,0,0,0,0]],"102":[4,[0,0,12,6,6,15,6,6,6,6,6,6,0,0,0,0]],"103":[6,[0,0,0,0,0,62,51,51,51,51,51,62,48,51,30,0]],"104":[6,[0,0,3,3,3,31,51,51,51,51,51,51,0,0,0,0]],"105":[2,[0,0,3,3,0,3,3,3,3,3,3,3,0,0,0,0]],"106":[3,[0,0,6,6,0,6,6,6,6,6,6,6,6,6,3,0]],"107":[6,[0,0,3,3,3,51,27,15,7,15,27,51,0,0,0,0]],"108":[2,[0,0,3,3,3,3,3,3,3,3,3,3,0,0,0,0]],"109":[10,[0,0,0,0,0,511,819,819,819,819,819,819,0,0,0,0]],"110":[6,[0,0,0,0,0,31,51,51,51,51,51,51,0,0,0,0]],"111":[6,[0,0,0,0,0,30,51,51,51,51,51,30,0,0,0,0]],"112":[6,[0,0,0,0,0,31,51,51,51,51,51,31,3,3,3,0]],"113":[6,[0,0,0,0,0,62,51,51,51,51,51,62,48,48,48,0]],"114":[4,[0,0,0,0,0,15,7,3,3,3,3,3,0,0,0,0]],"115":[6,[0,0,0,0,0,30,51,3,30,48,51,30,0,0,0,0]],"116":[4,[0,0,0,6,6,15,6,6,6,6,6,12,0,0,0,0]],"117":[6,[0,0,0,0,0,51,51,51,51,51,51,62,0,0,0,0]],"118":[8,[0,0,0,0,0,195,195,102,102,60,24,24,0,0,0,0]],"119":[10,[0,0,0,0,0,771,819,438,438,510,204,204,0,0,0,0]],"120":[8,[0,0,0,0,0,195,102,60,24,60,102,195,0,0,0,0]],"121":[8,[0,0,0,0,0,195,195,102,102,60,60,24,24,12,6,0]],"122":[6,[0,0,0,0,0,63,48,24,12,6,3,63,0,0,0,0]],"123":[4,[0,0,12,6,6,6,6,6,3,6,6,6,6,6,12,0]],"124":[2,[0,0,3,3,3,3,3,3,3,3,3,3,3,3,3,0]],"125":[4,[0,0,3,6,6,6,6,6,12,6,6,6,6,6,3,0]],"126":[5,[0,0,23,29,0,0,0,0,0,0,0,0,0,0,0,0]],"161":[2,[0,0,3,3,0,3,3,3,3,3,3,3,0,0,0,0]],"162":[6,[0,0,0,0,24,30,59,11,11,7,55,30,6,0,0,0]],"163":[6,[0,0,14,27,3,3,6,15,6,6,51,31,0,0,0,0]],"164":[6,[0,0,51,30,18,18,30,51,0,0,0,0,0,0,0,0]],"165":[8,[0,0,195,195,102,102,255,24,255,24,24,24,0,0,0,0]],"166":[2,[0,0,3,3,3,3,3,3,0,3,3,3,3,3,3,0]],"167":[6,[0,0,30,51,14,14,27,54,28,28,51,30,0,0,0,0]],"168":[5,[0,0,27,27,0,0,0,0,0,0,0,0,0,0,0,0]],"169":[10,[0,0,252,390,819,843,779,779,843,819,390,252,0,0,0,0]],"170":[3,[0,0,2,4,6,5,6,0,7,0,0,0,0,0,0,0]],"171":[7,[0,0,0,0,0,0,108,54,27,54,108,0,0,0,0,0]],"172":[7,[0,0,0,0,0,0,127,96,96,0,0,0,0,0,0,0]],"174":[10,[0,0,252,390,827,843,843,827,811,843,390,252,0,0,0,0]],"175":[8,[255,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],"176":[3,[0,0,7,5,5,7,0,0,0,0,0,0,0,0,0,0]],"177":[6,[0,0,0,0,0,12,12,63,12,12,0,63,0,0,0,0]],"178":[4,[0,0,6,13,12,6,15,0,0,0,0,0,0,0,0,0]],"179":[4,[0,0,6,13,6,13,6,0,0,0,0,0,0,0,0,0]],"180":[4,[0,14,6,3,0,0,0,0,0,0,0,0,0,0,0,0]],"181":[7,[0,0,0,0,51,51,51,51,51,51,51,127,3,3,3,0]],"182":[5,[0,0,30,31,31,31,31,30,24,24,24,24,0,0,0,0]],"183":[2,[0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0]],"184":[4,[0,0,0,0,0,0,0,0,0,0,0,0,6,12,7,0]],"185":[3,[0,0,6,7,6,6,6,0,0,0,0,0,0,0,0,0]],"186":[3,[0,0,7,5,5,5,7,0,7,0,0,0,0,0,0,0]],"187":[7,[0,0,0,0,0,0,27,54,108,54,27,0,0,0,0,0]],"188":[11,[0,0,1548,782,396,204,108,816,920,716,966,771,0,0,0,0]],"189":[11,[0,0,1548,782,396,204,108,432,856,780,390,963,0,0,0,0]],"190":[11,[0,0,1548,794,396,218,108,816,920,716,966,771,0,0,0,0]],"191":[6,[0,0,12,12,0,12,12,6,3,51,51,30,0,0,0,0]],"192":[8,[28,24,48,24,60,60,36,102,102,126,195,195,0,0,0,0]],"193":[8,[56,24,12,24,60,60,36,102,102,126,195,195,0,0,0,0]],"194":[8,[24,60,102,24,60,60,36,102,102,126,195,195,0,0,0,0]],"195":[8,[94,122,0,24,60,60,36,102,102,126,195,195,0,0,0,0]],"196":[8,[102,102,0,24,60,60,36,102,102,126,195,195,0,0,0,0]],"197":[8,[24,60,24,24,60,60,36,102,102,126,195,195,0,0,0,0]],"198":[12,[0,0,4088,120,108,108,2028,102,102,126,99,4067,0,0,0,0]],"199":[7,[0,0,60,102,67,3,3,3,3,67,102,60,24,48,28,0]],"200":[7,[28,24,48,127,3,3,3,63,3,3,3,127,0,0,0,0]],"201":[7,[56,24,12,127,3,3,3,63,3,3,3,127,0,0,0,0]],"202":[7,[24,60,102,127,3,3,3,63,3,3,3,127,0,0,0,0]],"203":[7,[108,108,0,127,3,3,3,63,3,3,3,127,0,0,0,0]],"204":[3,[3,6,0,6,6,6,6,6,6,6,6,6,0,0,0,0]],"205":[3,[6,3,0,3,3,3,3,3,3,3,3,3,0,0,0,0]],"206":[4,[6,9,0,6,6,6,6,6,6,6,6,6,0,0,0,0]],"207":[4,[9,0,0,6,6,6,6,6,6,6,6,6,0,0,0,0]],"208":[9,[0,0,126,198,390,390,415,390,390,390,198,126,0,0,0,0]],"209":[8,[94,122,0,199,199,207,219,219,243,243,227,195,0,0,0,0]],"210":[8,[28,24,48,60,102,195,195,195,195,195,102,60,0,0,0,0]],"211":[8,[56,24,12,60,102,195,195,195,195,195,102,60,0,0,0,0]],"212":[8,[24,60,102,60,102,195,195,195,195,195,102,60,0,0,0,0]],"213":[8,[94,122,0,60,102,195,195,195,195,195,102,60,0,0,0,0]],"214":[8,[102,102,0,60,102,195,195,195,195,195,102,60,0,0,0,0]],"215":[6,[0,0,0,0,0,0,51,30,12,30,51,0,0,0,0,0]],"216":[8,[0,0,252,102,227,243,219,219,207,199,102,63,0,0,0,0]],"217":[8,[28,24,48,195,195,195,195,195,195,195,102,60,0,0,0,0]],"218":[8,[56,24,12,195,195,195,195,195,195,195,102,60,0,0,0,0]],"219":[8,[24,60,102,0,195,195,195,195,195,195,102,60,0,0,0,0]],"220":[8,[102,102,0,195,195,195,195,195,195,195,102,60,0,0,0,0]],"221":[10,[112,48,24,771,771,390,204,120,48,48,48,48,0,0,0,0]],"222":[7,[0,0,3,3,63,99,99,99,99,63,3,3,0,0,0,0]],"223":[6,[0,0,30,51,51,51,27,51,51,51,51,27,0,0,0,0]],"224":[6,[0,14,12,24,0,30,51,60,54,51,51,62,0,0,0,0]],"225":[6,[0,28,12,6,0,30,51,60,54,51,51,62,0,0,0,0]],"226":[6,[0,12,30,51,0,30,51,60,54,51,51,62,0,0,0,0]],"227":[6,[0,0,47,61,0,30,51,60,54,51,51,62,0,0,0,0]],"228":[6,[0,0,51,51,0,30,51,60,54,51,51,62,0,0,0,0]],"229":[6,[0,12,30,12,0,30,51,60,54,51,51,62,0,0,0,0]],"230":[10,[0,0,0,0,0,510,819,1020,54,51,819,510,0,0,0,0]],"231":[6,[0,0,0,0,0,30,51,3,3,3,51,30,12,24,14,0]],"232":[6,[0,14,12,24,0,30,51,63,3,3,51,30,0,0,0,0]],"233":[6,[0,28,12,6,0,30,51,63,3,3,51,30,0,0,0,0]],"234":[6,[0,12,30,51,0,30,51,63,3,3,51,30,0,0,0,0]],"235":[6,[0,0,51,51,0,30,51,63,3,3,51,30,0,0,0,0]],"236":[4,[0,7,6,12,0,6,6,6,6,6,6,6,0,0,0,0]],"237":[4,[0,14,6,3,0,6,6,6,6,6,6,6,0,0,0,0]],"238":[4,[0,0,6,15,0,6,6,6,6,6,6,6,0,0,0,0]],"239":[4,[0,0,9,9,0,6,6,6,6,6,6,6,0,0,0,0]],"240":[6,[0,0,55,12,27,24,62,51,51,51,51,30,0,0,0,0]],"241":[6,[0,0,47,61,0,31,51,51,51,51,51,51,0,0,0,0]],"242":[6,[0,14,12,24,0,30,51,51,51,51,51,30,0,0,0,0]],"243":[6,[0,28,12,6,0,30,51,51,51,51,51,30,0,0,0,0]],"244":[6,[0,12,30,51,0,30,51,51,51,51,51,30,0,0,0,0]],"245":[6,[0,0,47,61,0,30,51,51,51,51,51,30,0,0,0,0]],"246":[6,[0,0,51,51,0,30,51,51,51,51,51,30,0,0,0,0]],"247":[4,[0,0,0,0,6,6,0,15,0,6,6,0,0,0,0,0]],"248":[6,[0,0,0,0,0,62,59,59,51,55,55,31,0,0,0,0]],"249":[6,[0,14,12,24,0,51,51,51,51,51,51,62,0,0,0,0]],"250":[6,[0,28,12,6,0,51,51,51,51,51,51,62,0,0,0,0]],"251":[6,[0,12,30,51,0,51,51,51,51,51,51,62,0,0,0,0]],"252":[6,[0,0,51,51,0,51,51,51,51,51,51,62,0,0,0,0]],"253":[8,[0,56,24,12,0,195,195,102,102,60,60,24,24,12,6,0]],"254":[6,[0,0,3,3,3,31,51,51,51,51,51,31,3,3,3,0]],"255":[8,[0,0,102,102,0,195,195,102,102,60,60,24,24,12,6,0]]};

  var VGA_PALETTE_16 = [
    [0, 0, 0],
    [128, 0, 0],
    [0, 128, 0],
    [128, 128, 0],
    [0, 0, 128],
    [128, 0, 128],
    [0, 128, 128],
    [192, 192, 192],
    [128, 128, 128],
    [255, 0, 0],
    [0, 255, 0],
    [255, 255, 0],
    [0, 0, 255],
    [255, 0, 255],
    [0, 255, 255],
    [255, 255, 255]
  ];

  // Genuine 32x32 16-color VGA icons extracted 1:1 from Windows 3.11 binaries
  var ICON_RLE = {
    "progman": ".B0T.H0eR08.G0T8.G04c4c4c4c4c4c4c4c4c4c08.G0c4ffc4c4c4c4c4c4c4c408.G04f4cfcfc4c4c4c4c4c4c08.G0cfc4c4c4c4c4c4c4c4c408.G04f4cfcfc40N.D0c4ffc4c4c0eL0.D04c4c4c4c40N8.C0c4c4c4c4c0fL08.C04c4c4c4c40fG0Bf08.0UfD08.0eS070Bf08.0U7fC08.0fS070Bf08.0fA0AfA0AfA880fA07fC08.0fA0f0fA060fA8c0fA070Bf08.0ff0Bff0Bff08800ff07fC08.0ff80AfA0Aff0Cff070Bf08.0fS07fC08.0ff0Bff0Cff0Bff070Bf08.0fS07fC08.0fB50ff0Cff0Bff0F8.0fA0f5ff00b0fA0ec0ff08F.0ff5A0fA00fB0Bff08.F0fS08.F0ff0Bff0Cff0Bff08.F0fS08.F0U8.G8U.X.L",
    "group": ".X.X.X.Q0X0B..0e7e7e7e7e7e7e7e7e7e7e7e7e7e708.07e7e7e7e7e7e7e7e7e7e7e7e7e7e08.0X0B8.0fXff08.0fXff08.0fB0AfD0AfC8A0fA08.0fA0ff0fC0660fC8cc0fA08.0ff0DfA06600fC8cc0fA08.0ff07B0fA800f0fB8C0ff08.0ff80CfC0AfB0Dff08.0fXff08.0ff0DfA0DfA0Dff08.0fXff08.0fXff08.0fD0fC0ff00fB0AfB08.0fC55fB0ff090fA0ece0fA08.0fB5f5fB0f0b0fB0ecc0fA08.0fA5050fC0b0fC0eA0fA08.0ff55ff55fB00fE0AfB08.0fXff08.0ff0DfA0DfA0Dff08.0fXff08.0fXff08.0X0B8..8X8B.X.X.X.P",
    "pmitem": ".X.X.X.X.X.0X0.B0fXf0..0f7X780.0f778U7780.0f780Uf780.0f780e7e7e7e7e7e7e7e7e7e7e0f780.0f7807e7e7e7e7e7e7e7e7e7e70f780.0f780Uf780.0f780fS0f780.0f780fS0f780.0f780fS0f780.0f780fS0f780.0f780fS0f780.0f780fS0f780.0f780fS0f780.0f780fS0f780.0f780fS0f780.0f780fS0f780.0f780fS0f780.0f780Uf780.0f77fU7780.0f7X780..08X80.B0X0.X.X.X.X.X",
    "windows": ".X.G0.L0F.G0..0.D0..0J.G00..0.0A.0L.F0..00.0A.0A199002240A.D9.B0..0.A009B002B00.D9..9.D9.009B002B00.F99..9.9A.009B002B00.F9..99.9A.009B002B00.D0.B9..9.A00910D4200.D0..0.D0.0L.F00..0.0A.0A4cc00bb30A.F0..00.0A.00cB00bB00.Dc.B0..0.A00cB00bB00.Dc..c.Dc.00cB00bB00.Fcc..c.cA.00cB00bB00.Fc..cc.cA.00c40D3b00.D0.Bc..c.A0L.D0..0.D0.0L.F00..0.0A.0B.D0B.F0..00.0A.00.H00.I0..0.X.X.A0.0.0.0..00..00.00.00.0C.C0A.00..0.0.0.0.0.0.0.0..0.D0.0.00..00..0.0..00.0.00.0.D0.0.0.0A.0.00..00.0..0..0.X.J0.0.0.0..0.00.A00..0.0.00.D0.0.0.00.0.0.0.0..0.0.0.0.E0A.0.0.00.0.0.0..0.0A..0.D0.0.0.0..0.00.A00..0.0.00.A",
    "sol": ".X.N0L.O0fL0.N08M0.N07L0.L0L8770.K0fL0870.K0ff1fF1ff0870.K0f1AfD1Af0870.K0f1AfD1Af0800.K0ff1fF1ff00880.I0D7fA0E88770.G007B077ff07Cf0770.G07070C770D7f800.I00704B004C07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J0704I07f880.J070K7f80.K07Mf0.L0O.G",
    "winmine": ".X.X.X.00.X.A0f00.X..0f00.X0F.P00..00fC7A00..00.I00f00fB7ff7ff7700f00.H0Bff7A8f7787A0C.I00ff7ff87D8770A.J0fB7G8870A.J0f7C88778870870A.I0ff78778F78080A.H0f7ff78770A8E0A.F0A77f87880ff808B080C.C0ff0ff878A0ff80080880B880.B0B7ff77880880B8080E.C0A7f7A8A0D88080C.F007A8C0D80C.H00877808080C8080B.I008088080880080D.J0A8008080880080C.K0B80080H.L0P.K080N80.J0R.K00.A0F.A00.S0080.X..0080.X.A00.X.X.X.",
    "bangbang": "0X0B..0eXee0..0eR0BeB0880eQ0ff780eA0880eP07f77880ee0880eP08778A0ee0880eP08D0ee0880eP08D0ee0880eQ08B0eA0880eJ9eE0BeB0880eJ9beL0880eJ9b9eK0880eG0ee9b9beJ0880eF080e9CeI0880eE08A0ee9bAeH0880eD08f7880e9CeG0880eC08f78B0eL0880eB08f78D0eK0880eA08f78F0eJ0880ee08f78F0eK0880ee0878F0eJ0A880ee08G0eI0A20880ee0080A8A0eH0A2A0880eA0D80eF0B2C0880eA0EeC0C2F0880eA0EeA0A2J0880M2L08802X2208802X220880X0B88..8X8B..8X8B",
    "notepad": ".X.M00.00.00.00.00.00.L0f00f00f00f00f00f0A.I0e0e707e0e707e0e707600.H07e7e7e7e7e7e7e7e760780.F07e7e7e7e7e7e7e7e7e60780.F0e7e7e7e7e7e7e7e7e607780.E0e7e70He7e7607780.E07e7e7e7e7e7e7e7e7607A80.D07e7e0H7e7e607A80.D0e7e7e7e7e7e7e7e7e608A780.C0e7e7e7e7e7e7e7e7e76077f780.C07e7e7e7e7e7e7e7e7607Af780.B07e7e7e7e7e7e7e7e7e608B780.B0e7e7e7e7e7e7e7e7e607Aff780.A0e7e7e7e7e7e7e7e7e7607Aff780.A07e7e7e7e7e7e7e7e7608D780..07e7e7e7e7e7e7e7e7e607AfA780..0e7e7e7e7e7e7e7e7e607BfA780..06P08E780.A0P7BfB780.H07LfB780.H08P780.H07KfC780.H07KfC780.H08P780.H07IfE780.H0fO7780.I07O880.J08O0.L0O.X.H",
    "calc": ".X.X.X.X.X.X.X.I0X0A..0eXee60.0e660M6H50.0e6607Ke6Hc0.0e660fKe6H50.0e660eL6Hc0.0e6X650.0e6A706f706f706f706f706f7066c0.0e66770677067706770677067706650.0e660A60A60A60A60A60A66c0.0e6X650.0e6A706f706f706f706f706f7066c0.0e66770677067706770677067706650.0e660A60A60A60A60A60A66c0.0e6X650.0e6A706f706f706f706fD066c0.0e667706770677067706f7C06650.0e660A60A60A60A60E66c0.0e6X650.0c5c5c5c5c5c5c5c5c5c5c5c5c5c5c0..0X0A.X.X.X.X.X.X.D",
    "winhelp": ".I0F.T00fbfbfbfb00.Q0bfbfbfbfbfbf0.O0Gbfbfbb0.M08bF80fbB0.K0bJ0bA70.J0bL0b7b80.H0bN0b8b0.H0bN88b80.G0bP08b0.G0bE0AbF0b80.F0bE080.0bE0880.F0bD08b0..0bD080.G0bD0b0.A0bD080.G0bD00.B0bD00.H0F.B0bD80.T0bE0.T0bE08I.I0bE008J.H8bD0b08J.G0bD80808J.G0bD08b0.B8F.G0bD0b0..8G.I0bD00808E.L0Fb008C.O0bD0808A.P0F8b088.Q0bD0b808.R0bD08b0.S0bD0b0.T0bD00.U0F.M",
    "wintutor": ".L0A.X.007A00.U007E00.Q007I0A.L007N00.H007R00.D007H0887I00..007I077807J00..007F070A7I00.D007C07L00.H007707K00.L007I0A.M0.0A7E00.A0.L0A..007A00..0B.K0880A..0A..007B0.J08808800.A007D0.J08808B0A7G0.H0880A8B7I0.H088bA8B7I0.H0880A8B7I0.H08A08C7I0.H0880A8B7G00.J00bA8B7F0.N0A8B7E0.O0A8B7D0.P0A8B7B00.Q0D87700.S0A.A0A.U0A.X.A0A.X.A0A.X.B0.T",
    "readme": ".X.X.W0I.Q0AfG00.N00f70AfD0870.K00ff700ff07B0B70.H00fA700fB0B7Af0A.E00fB7070fC7BfC00.B00fC7070fA5ff55fG00.0fD70f70fB55f5fI00fC70f70ff5Bf5fJ0.0fA70ff70fD55ffccfE0..0ff70ff70fD5fDccfC0.A070fA70fD5fAccfAccff0.B00fA70fAccfFccfC0.B0fB70fCccfAccfAccff0.B0fB70fAccfAccfAccfC0.B0fB70fCccfAccfAccff0.D0ff70fAccfAccfAccfC0.E0f70fCccfAccfAccff0.G00fAccfAccfAccfC0.H0fCccfAccfAccff0.H0fFccfAccfC0.H0fHccfAccff0.J00fHccfC0.L00fHccff0.O00fJ0.Q00fG0.T00fE0.V00fB0.X.00ff0.X.A00.I",
    "winfile": ".X.X.S0P.K07b7b7b7b7b7b7b7bf0.J07b7b7b7b7b7b7b7bf30.I07b7b7b7b7b7b7b7bf330.H0fO3A0.H0b7b7b7b7b7b7b7b773A0.H073K0b73A0.H0b3fJ0773A0.H073fb7b7b7b7b7b0b73A0.H0b3f7b0D7b70773A0.H073fb703B0b7b0b73A0.H0b3f7b03B07b70773A0.H073fb7fDb7b0b73A0.H0b3f7b7b7b7b7b70773A0.H073fb7b7b7b7b7b0b73A0.H0b0L773A0.H07b7b7b7b7b7b7b7b73A0.H0b3K0773A0.H073fJ0b73A0.H0b3f7b7b7b7b7b70773A0.H073fb70Db7b0b73A0.H0b3f7b03B07b70773A0.H073fb703B0b7b0b73A0.H0b3f7bfD7b70773A0.H073fb7b7b7b7b7b0b73A0.H0b3f7b7b7b7b7b7077330.I070Lb730.J0b7b7b7b7b7b7b7b770.K0P.X.M",
    "control": ".A0D.W07B880.U0fD780O.C0fB0fA807Lf80.B0fB0fA0fM880.B0fB0ff07N880.B0f0Cf0778J77880.B0fB0ff0780Jf7880.B0fE0780dE0dd0f7880.C0fD0780dD00dd0f7880.D0fB80780bC0b0bb0f7880.E0D780bB0Bbb0f7880.J0780bA0bA0bb0f7880.J0780e0Aee0Ae0f7880.J0780eH0f7880.J0780Jf7880.I0077fJ77880B.E0707N8088780.C07780O887880.B07U8A0.A0fU8B0.A0f7T8B0.A0807807807807807807807A8B0.A0f80f80f80f80f80f80f80E.A0f80f80f80f80f80f80f80fA0ff00.0f80880880880880880880F800fR0fE08007Q0fE0880T7fB8B0.S08F0.T07C800.V0D.C",
    "printman": ".X.P0N.N0fL0.N0fL0.M88fcHff88.M0fL0.M0ffcHff0.M0fL0.M88f8cG8f88.M0fL0.N0ffcHff0.J0CfL0F.B07B0N87Af80.A07Vf880..0fW8A0..0f7V8A0..0f7P9B778A0..0f7V8A0..0f7V8A0..0f7V8A0..0f7V880.A087V80.C08V00.D0V80.E08U0.E0f7R880.E0f7R880.E0f7R80.F08S0.G0T.X.X.P",
    "clipbrd": ".X.J0D.W0ff7A80..0A.M0Dff780Bb3b0K.0bB0ff77880bb303bK00b880ff7B880Ob00b8f0H87080A7AfC0300b8ff67H08f0800877fA0300b8ff6fG0b0ff08700877f0300b8ff6fG708fA087f00770300b86J708fB087f0770300b8ff6fG0b0fC07f0770300b8ff6fG708fafA07f0170300b86J708f2aff07f0170300b8ff6fG0b0fa2ff04f0770300b8ff6fG708f2aff04f0770300b86J708fa2ff04f0770300b8ff6fG0b0ffaff04f0270300b8ff6fG708fdfA07f0270300b86J708f8dff07f0270300b8ff6fG0b0fd8df07f0270300b8ff6fG708f8d8f07f0270300b86J708fd8df07f0270300b8ff6fG0b0f8d8f07f0770300b8ff6fG708ff88f07f0770300b80MfA8f07f0B300bb3M0fB07f03B0.0QfA07f0C.S0ff00f0.X0f0.00.X.00.X.C0.F",
    "winsetup": ".I0N.M07Lf80.K0fM880.J07N880.J0778J77880.J0780Jf7880.J0780cH0f7880.J0780cecF0f7880.J0780cecF0f7880.J0780cH0f7880.F00..0780cH0f7880.E070..0CcG0f7880.D0770.0fC04cE0f7880.C0778700fC0Hf7880.B07787A08C077fE77880B.0787A087B00887G80887800870C7A040K887880.00fC070440887J8A0..0fC004A077fI8B0..0E4B0887I8B0..0cC4B70880H78B0..0cC4A7708870Af0B878A0.A0cC447A0880F8C0.B0cC47B080bfbfbfb8C0.C0fC87B0M.D0fC87B0.R0fC87B0.R0fC87A0.E0H.B0fC8770.E0fbfbfbfb0.C0fC870.E0H.D0fC80.E0Cf0B.E0E.E0H.D",
    "write": ".X..0.X.B0c.X.A0cc.X..0ccf.X.0ccfcc.W0ccfcA.V0ccfcA4.V0cC4c.U00cB4c4c.S00f0cc4c4c4.R00f0Bc4c44.R0f0Dc4A.Q0b0F440.P0fbb0G.P0fbbf70D.Q0fbbf7730B.Q0fbbf773A00.Q0fbbf773A0.R0fbbf773A0.R0fbbf773A0.R0fbbf773A0.R0fb80E.J0A.C0f008.Q0C..0A.T00.0C.V00.A0B.U00.0A.0B.S0B.C0A.R00.X.B00.X.B00.X.B00.X.B",
    "pbrush": ".X.K0F.T007fD700.Q0fA7b7b7b7730.O0f7b7b7b7b7b7b30.I0.A0f7b7bdD7b7b30.H00..0fb7b7bdD5b730.H00.07f7b7bdE57b730.F0f0.0f7b7b7b5dD57b30.E0f00.0fb7b7b7b55dA55b7b30.D0B.0f7b7b7b7b75Bb7b730.C0B.0f7b7a2a7b7b7b7b7b7b730.A0f0.A0fb7a2a2a2b7b7b7b7b7b730.0f0.B0f7b2a2a2a2b7b7b7b7b7b730f0.C0fb2a2a2a227b7b7b773A70c00.C0f722a2a227b7b7b7730Bc0880.B0fb72C7b7b7b7b30..0c008730.A0f7b7b7b7b7b7b7b730.0c0.07A30..0fb7b7b79A7b7b7b300c0..07b730..0f7b7b79B17b7b7b300..07b7b730..0b7b79C1b7b7b7b30A7b7b7b30..07b7b9D1b7b7b7b7b7b7b7b730..0b7b719D1b7b7b7b7b7b7b7b30.A0b7b719A11b7b7cA7b7b7b7b730.A0fb7b71A7b7bcD4b7b7b7b30.B0fb7b7b7b7bcF4b7b7b330.C0fb7b7b7b7cF47b7b730.E0fb7b7b7b4cC447b7b7330.F08b7b7b7b4Cb7b7b7330.H0037b7b7b7b7b7b73A00.I0C3I0A.J00.B0I.G",
    "terminal": ".X.X.U0N.M07Lf80.K0fM880.J07N880.J0778J77880.J0780Jf7880.J0780cH0f7880.J0780cecF0f7880.J0780cecF0f7880.J0780cH0f7880.G0IcD0f7880.E00fbfbfbfbfbf804cA0f7880.D0bf3007bfb300bfb04cc0f7880.C0bf30703B0b03bf30Bf7880.C0fb30b0D703B07ff77880B..03A07b7b7b7b703A0887A8088f80.0B7b0b0b0b7b70H88f880.A07b7b0b0b7b73308B7Cf8A0..07b7b0b0b0b7b33087AfC8B0..0fI3A0887E8B0..0b7b7b7b7b7b3A08A7D8B0..07b7b7b7b7b7330A887D8A0.A0b7b7b7b7b7b30f80887D880.A0Lf8808G0.A0fL8A0H.B0f7K8A0.K0f997997997C880.L08M0.N0M.X.T",
    "recorder": ".X.D0.X.C00.0Q.H0f0fI087D0.D0..0707I08fD80.B070.0808I087D80C7f0.00.0I887D80f0f0f70.0..08I7E807070770.B0f7O807070770.B0f7O808080870.B0f7O808080870.B0f7O808080880.B0f997G07070780C880.B0f7O80.B080.B08Q0.C0.D0Q.X.X.C00.U00.B0bf00.R0bf00.0bfbfb00.O0bfbfb0bf808fbf00.L0bf8080bfb070bfbfb00.I0bfb0f0ffbf808fb808bf00.F0ffbf8003ffbfbfbf070fbf0.F03ffbfb03AfAbfb808bf00.F03AfA003Bffbfbfbf030.F003Bffb003BfAbf030.I003BfA003Bff030.L003Bff0A3A030.O003A030.00330.R00330.B00.U00.N",
    "cardfile": ".X.X.X.X.X.X.M0A84A80I.J0fAcCfH70.H08B0C84A8C770.G0fHcCfA7070.F08D4A880C8877070.E0fDcCfE707070.D0884A880C8D7707070.C0ffcCfI70707070.B08A0C8H770707070.A0fQ070707070.A0fQ070707070.A0fA6JfB070707070.A0fQ0707070700..0fA6KfA0707070B..0fQ0707070c40..0fA6JfB07070A40.A0fQ07070c40.B0fQ070A40.B4P077070c40.B0cP0070A40.C0R400c40.F04Q040.H0S.X.X.X.X.X.D",
    "clock": ".0X0B.09X9A10091X19100910X91009107V191009107If07I191009107Df07A007Af07D191009107D007F007D191009107V191009107J07I1910091077f07F07Ef0771910091077007F07E0077191009107J07I191009107J07I191009107J0707G191009107f07G007Ef07191009107007E0G77007191009107I007I191009107H0707I191009107G07707I1910091077f07Nf0771910091077007N0077191009107V191009107V191009107Df07Ff07D191009107D007Af07A007D191009107I007I191009107V191009101W91009X9A1001X1B0.0X0B.",
    "packager": ".H0F.R0C7dC0..0.M00eB0d7dA50..0.L0eB0A5d7d550..00.K06eB0A5d0508A0808E.C06AeA08050507ff0770fD0.B06E080A77ff07f07fC0.C006C087BfA07f07fC0.E0D8B7B087087B80.J877fB0A707fC0.E00.B8fC0a207fA00f80.D0ff0EfA02207ff03300.D0fB0fB007f70077f03A00.C0fC0fB0f07f7Af03B0.C0fD0fccf0B8C03A00.C08fB807fD087fA033030.D08ff87074cBf087fA030330.E03P003A0.F0fO3C0.F0f7b7b7b7b7b7b7b7b3C0.F0fb7b7b7b7b7b7b7b73C0.F0f7b7b7b7b7b7b7b7b3C0.F0fb7b7b7b7b7b7b7b73C0.F0f7b7b7b7b7b7b7b7b3C0.F0fb7b7b7b7b7b7b7b73C0.F0f7b7b7b7b7b7b7b7b3C0.F0fb7b7b7b7b7b7b7b73C0.F0f7b7b7b7b7b7b7b7b3B0.G0fb7b7b7b7b7b7b7b73A0.H0f7b7b7b7b7b7b7b7b330.I03P0.J0Q.G",
    "charmap": ".X.X.X.0A.X..07A0.W007C00.S007G00.O007K00.J0A7D1B7E0A.F07F1D7G0.E07ff7D1B7Ef780.D07Aff7Mf78A0.C07BfA7Iff8C0.B07EfB7CfA78E0.A07HfD78H0..07BcA7Dff78J0..07Dcc7Df8E0B8A007Ecc7Df8G008A007Fcc7Cf8F0808A007EcA7Cf8E08808A007Dcc7cc7Bf8D08E007BcA77cc7Bf8C08F007Hcc7Af8B08G0.007Fcc7Af8K0.B007EcA7f8I00.E007Gf8G00.I007Ef8E00.M007Cf8C00.Q007Af8A00.U007f800.X.0A.X.X.X",
    "mplayer": ".X.X.X.X.0I.O0BbfA0b0fAb0B.I00bff0Db0Dffb00.F0bff00f0f0Ab0Af0f00ffb0.D0JbA0J.C0bG0bb0bb0bG0.C0JbA0J.D0bff00f0f0Ab0Af0f00ffb0A.C0Abff0Db0Dffb0D.A0f0f0Cbff0b0fAb0Bf0f0f0.A0f00f0f0Kf0f00f0ff0.A0ff0Bf0f0f0f0f0f0Bff0Af0.B00fB0IfB0F.A0DfI0Gf00.B0Uf0f00.D0Q..00f00.H0J.B0f0B.V00f0f0A.T0Af0fA00.R00ff0fB0A.P00ff0ff0ff0A.O00ff0fC0B.Q0fD0f0A.S0fD0A.U0ff0f0A.W0ff0A.X.0B.X.X.Q",
    "soundrec": ".S0C.W0.0e0e00.W07767680.T00707060600.S0e770786880.S006070708008.R0e7687078808.R006060707008.Q0e0868A708A.P0f760080808088.O0e76860C8A.O0f768608F.N0e768608E.O0f70B8A.S0e70B8A.S0f70C88.S0e70D8.S0f760E.R0e7680I.M0f768608A0A80800.L0768608A..08C00.J0808608A.A008080808.I088008A.B08C0088.G08008B.C0080808088.F0808C.E0080808A.F008B.H0B8B.E0.8A.J07808A.E0..88.K078088.F0.8.L0D8.E0..8.L0f788088.D0.8.M0f788088.D0.8.M0D88.D",
    "exclamation": ".J0F.S0AbF0A.N00bL00.K0bC0FbC0.I0bD0FbD0.G0bE0FbE0.E0bF0FbF0.C0bG0FbG0.B0bG0FbG0.A0bH0FbH0..0bH0FbH0..0bH0FbH0.0bI0FbI00bI0FbI00bI0FbI00bI0FbI00bI0FbI00bI0FbI00bI0FbI00bI0FbI0.0bH0FbH0..0bXbb0..0bK00bK0.A0bH0DbH0.B0bH0DbH0.C0bF0FbF0.E0bE0FbE0.G0bE0DbE0.I0bD0DbD0.K00bD00bD00.N0AbF0A.S0F.J",
    "question": ".I8F.S8A7fD78A.N887fJ788.K87fN78.I8fR0.G8fE7cD7fE0.E8fE7c7ffcB7fE0.C87fEccfBcBfE70.B8fFcBffcBfF08..87fFcBf7cBfF708.8fG7cc7fcBfH08.8fK7cAfI08AfKcAfJ08AfKcc7fJ08AfKccfK08A7fX7088.8fI7cc7fI08A.87fHcBfH708A..8fHcBfH08A.B0fG7cc7fG08B.C0fR08B.E07fN708B.G007fJ7008B.I80A7fD70A8C.K8A0A7fA08E.N8B0fA08C.S80fA088.X0ff088.X.0f088.X..0088.X.A8A.X.B88.I",
    "info": ".I8F.S8A7fD78A.N887fJ788.K87fN78.I8fE7cB7fE0.G8fFcDfF0.E8fGcDfG0.C87fG7cB7fG70.B8fX08..87fX708.8fHcEfI08.8fJcCfI08AfJcCfI08AfJcCfI08AfJcCfI08A7fIcCfH7088.8fIcCfH08A.87fHcCfG708A..8fFcGfE08A.B0fT08B.C0fR08B.E07fN708B.G007fJ7008B.I80A7fD70A8C.K8A0A7fA08E.N8B0fA08C.S80fA088.X0ff088.X.0f088.X..0088.X.A8A.X.B88.I",
    "error": ".I1F.S1A9F1A.O19L1.L119N11.I19R1.G19T1.F19T18.D19Df9Hf9D18.B19DfA9FfA9D1.B19CfC9DfC9C18.A19DfC9BfC9D188.19FfC99fC9F18.19GfH9G18.19HfF9H18819IfD9I18819IfD9I18819HfF9H18819GfH9G18819FfC99fC9F188.19DfC9BfC9D18A.19CfC9DfC9C18A.19DfA9FfA9D188.A19Df9Hf9D18A.B19T18B.B19T18A.D19R18A.F119N118B.G819L18C.I81A9F1A8C.L881F8D.O8L.S8F.I"
  };

  var GLYPH_GAP = 2;
  var SPACE_WIDTH = 4;

  var fontSheets = {};
  var glyphMeta = {};
  var xorPattern = null;
  var sbTrackPattern = null;
  var sbTrackInvPattern = null;
  var cursors = {};
  var icons = {};

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function spriteFromGrid(grid, customPalette) {
    var pal = customPalette || VGA_GRID_PALETTE;
    var h = grid.length;
    var w = grid[0].length;
    var c = makeCanvas(w, h);
    var cctx = c.getContext('2d');
    for (var y = 0; y < h; y++) {
      var row = grid[y];
      for (var x = 0; x < w; x++) {
        var ch = row.charAt(x);
        if (ch !== '.' && pal[ch]) {
          cctx.fillStyle = pal[ch];
          cctx.fillRect(x, y, 1, 1);
        }
      }
    }
    return c;
  }

  function spriteFromRle(w, h, rle) {
    var c = makeCanvas(w, h);
    var cctx = c.getContext('2d');
    var img = cctx.createImageData(w, h);
    var data = img.data;
    var pos = 0;
    var i = 0;
    var len = rle.length;
    while (i < len) {
      var ch = rle.charAt(i);
      var cnt = 1;
      if (i + 1 < len) {
        var nc = rle.charCodeAt(i + 1);
        if (nc >= 65 && nc <= 88) {
          cnt = nc - 65 + 3;
          i += 2;
        } else {
          i += 1;
        }
      } else {
        i += 1;
      }
      var rgb = null;
      if (ch !== '.') {
        var pIdx = parseInt(ch, 16);
        rgb = VGA_PALETTE_16[pIdx];
      }
      for (var r = 0; r < cnt; r++) {
        if (rgb) {
          var off = pos * 4;
          data[off] = rgb[0];
          data[off + 1] = rgb[1];
          data[off + 2] = rgb[2];
          data[off + 3] = 255;
        }
        pos++;
      }
    }
    cctx.putImageData(img, 0, 0);
    return c;
  }

  function buildFontSheets() {
    var codes = Object.keys(VGASYS_FONT);
    var totalW = 0;
    var i, code, entry;

    for (i = 0; i < codes.length; i++) {
      code = codes[i];
      entry = VGASYS_FONT[code];
      glyphMeta[code] = { x: totalW, w: entry[0], rows: entry[1] };
      totalW += entry[0] + 1;
    }

    var paletteKeys = [
      COLORS.black,
      COLORS.white,
      COLORS.disabledText,
      COLORS.helpGreen,
      COLORS.activeCaption,
      COLORS.btnFace,
      COLORS.red,
      COLORS.darkRed,
      COLORS.lime,
      COLORS.blue,
      COLORS.navy,
      COLORS.teal,
      COLORS.cyan,
      COLORS.magenta,
      COLORS.purple,
      COLORS.yellow,
      COLORS.olive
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

  function buildXorPattern(ctx) {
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

    var sbCan = makeCanvas(2, 2);
    var sbCtx = sbCan.getContext('2d');
    sbCtx.fillStyle = COLORS.white;
    sbCtx.fillRect(0, 0, 2, 2);
    sbCtx.fillStyle = COLORS.btnFace;
    sbCtx.fillRect(0, 0, 1, 1);
    sbCtx.fillRect(1, 1, 1, 1);
    sbTrackPattern = ctx.createPattern(sbCan, 'repeat');

    var sbInvCan = makeCanvas(2, 2);
    var sbInvCtx = sbInvCan.getContext('2d');
    sbInvCtx.fillStyle = COLORS.black;
    sbInvCtx.fillRect(0, 0, 2, 2);
    sbInvCtx.fillStyle = '#3f3f3f';
    sbInvCtx.fillRect(0, 0, 1, 1);
    sbInvCtx.fillRect(1, 1, 1, 1);
    sbTrackInvPattern = ctx.createPattern(sbInvCan, 'repeat');
  }

  function buildWin31Cursors() {
    function cursorFromGrid(grid, hotX, hotY, fallback) {
      var c = spriteFromGrid(grid, { '#': '#000000', 'W': '#ffffff' });
      return 'url(' + c.toDataURL('image/png') + ') ' + hotX + ' ' + hotY + ', ' + (fallback || 'default');
    }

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
    ], 0, 0, 'default');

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
    ], 9, 4, 'ew-resize');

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
    ], 4, 9, 'ns-resize');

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
    ], 7, 7, 'nwse-resize');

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
    ], 7, 7, 'nesw-resize');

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
    ], 5, 0, 'pointer');

    cursors.ibeam = cursorFromGrid([
      '###.###',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '###.###'
    ], 3, 8, 'text');

    cursors.wait = cursorFromGrid([
      '##############',
      '#WWWWWWWWWWWW#',
      '##############',
      '.#WWWWWWWWWW#.',
      '.#W#W#W#W#WW#.',
      '..#WW#W#W#W#..',
      '..#WWWWWWWW#..',
      '...#WW#W#W#...',
      '....#WWWW#....',
      '.....#WW#.....',
      '.....#WW#.....',
      '....#WWWW#....',
      '...#WWWWWW#...',
      '..#WWW#WWWW#..',
      '..#WW#W#WWW#..',
      '.#WW#W#W#WWW#.',
      '.#W#W#W#W#WW#.',
      '##############',
      '#WWWWWWWWWWWW#',
      '##############'
    ], 7, 10, 'wait');

    cursors.cross = cursorFromGrid([
      '......WWW......',
      '......W#W......',
      '......W#W......',
      '......W#W......',
      '......W#W......',
      '......W#W......',
      'WWWWWWW#WWWWWWW',
      'W######.######W',
      'WWWWWWW#WWWWWWW',
      '......W#W......',
      '......W#W......',
      '......W#W......',
      '......W#W......',
      '......W#W......',
      '......WWW......'
    ], 7, 7, 'crosshair');
  }

  function buildIcons() {
    var keys = Object.keys(ICON_RLE);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      icons[k] = spriteFromRle(32, 32, ICON_RLE[k]);
    }
  }

  function init(ctx) {
    buildFontSheets();
    buildXorPattern(ctx);
    buildWin31Cursors();
    buildIcons();
  }

  function stripMnemonic(str) {
    var plain = '';
    var mnemonicIndex = -1;
    var mnemonicChar = '';
    if (!str) return { plain: '', mnemonicIndex: -1, mnemonicChar: '' };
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
    if (!text) return 0;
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
        if (g && sheet) {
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

  function drawBox(ctx, x, y, w, h, color) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
  }

  function drawDottedFocus(ctx, x, y, w, h, color) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    ctx.fillStyle = color || COLORS.black;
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

  // Exact mitered 3D bevel (used extensively by WINMINE.EXE & Windows 3.11 controls)
  function drawBevel(ctx, x, y, w, h, thickness, raised, lightOverride, darkOverride) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    var tl = raised ? (lightOverride || COLORS.btnHighlight) : (darkOverride || COLORS.btnShadow);
    var br = raised ? (darkOverride || COLORS.btnShadow) : (lightOverride || COLORS.btnHighlight);
    for (var i = 0; i < thickness; i++) {
      ctx.fillStyle = tl;
      ctx.fillRect(x + i, y + i, w - 1 - i * 2, 1);
      ctx.fillRect(x + i, y + i, 1, h - 1 - i * 2);
      ctx.fillStyle = br;
      ctx.fillRect(x + i + 1, y + h - 1 - i, w - 1 - i * 2, 1);
      ctx.fillRect(x + w - 1 - i, y + i + 1, 1, h - 1 - i * 2);
    }
  }

  function drawPushButton(ctx, x, y, w, h, label, isDefault, isPressed, isFocused, isDisabled) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    ctx.fillStyle = COLORS.btnFace;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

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
      ctx.fillRect(x, y, w, 1);
      ctx.fillRect(x, y + h - 1, w, 1);
      ctx.fillRect(x, y, 1, h);
      ctx.fillRect(x + w - 1, y, 1, h);
      drawBox(ctx, bx, by, bw, bh, COLORS.black);
      bx += 1; by += 1; bw -= 2; bh -= 2;
    }

    if (isPressed) {
      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(bx, by, bw, 1);
      ctx.fillRect(bx, by, 1, bh);
    } else {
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
      drawTextOn(ctx, label, tx, ty, isDisabled ? COLORS.disabledText : COLORS.black, true);
      if (isFocused && !isDisabled) {
        drawDottedFocus(ctx, tx - 4, ty + 1, tw + 8, 15, COLORS.black);
      }
    }
  }

  function drawCheckBox(ctx, x, y, label, checked, focused, disabled) {
    var by = y + 2;
    ctx.fillStyle = disabled ? COLORS.btnFace : COLORS.white;
    ctx.fillRect(x, by, 13, 13);
    drawBox(ctx, x, by, 13, 13, disabled ? COLORS.disabledText : COLORS.black);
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
    drawTextOn(ctx, label, x + 19, y, col, true);
    if (focused && !disabled) {
      var tw = measureText(label, true);
      drawDottedFocus(ctx, x + 17, y + 1, tw + 5, 15, COLORS.black);
    }
  }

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

  function drawRadioButton(ctx, x, y, label, selected, focused, disabled) {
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
    drawTextOn(ctx, label, x + 18, y, disabled ? COLORS.disabledText : COLORS.black, true);
    if (focused && !disabled) {
      var tw = measureText(label, true);
      drawDottedFocus(ctx, x + 16, y + 1, tw + 5, 15, COLORS.black);
    }
  }

  function drawGroupBox(ctx, x, y, w, h, label, bgCol) {
    var gy = y + 7;
    drawBox(ctx, x, gy, w, h - 7, COLORS.black);
    if (label) {
      var tw = measureText(label, true);
      ctx.fillStyle = bgCol || COLORS.white;
      ctx.fillRect(x + 7, gy, tw + 6, 1);
      drawTextOn(ctx, label, x + 10, y, COLORS.black, true);
    }
  }

  function drawEditBox(ctx, x, y, w, h, value, focused, caretVisible, selectAll) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(x, y, w, h);
    drawBox(ctx, x, y, w, h, COLORS.black);

    var str = value == null ? '' : String(value);
    var ty = y + ((h - 16) >> 1);
    var tx = x + 4;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, y + 1, w - 4, h - 2);
    ctx.clip();

    var tw = measureText(str, false);
    if (focused && selectAll && str.length > 0) {
      ctx.fillStyle = COLORS.activeCaption;
      ctx.fillRect(tx - 1, y + 2, tw + 2, h - 4);
      drawTextOn(ctx, str, tx, ty, COLORS.white, false);
    } else {
      drawTextOn(ctx, str, tx, ty, COLORS.black, false);
      if (focused && caretVisible) {
        ctx.fillStyle = COLORS.black;
        ctx.fillRect(tx + tw + 1, y + 3, 1, h - 6);
      }
    }
    ctx.restore();
  }

  function drawControlMenuButton(ctx, x, y, inverted, isMdiChild) {
    ctx.fillStyle = COLORS.btnFace;
    ctx.fillRect(x, y, 18, 18);
    if (isMdiChild) {
      // Authentic Windows 3.11 MDI child narrower dash (9x3 bar at x+4, y+7)
      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(x + 13, y + 8, 1, 3);
      ctx.fillRect(x + 5, y + 10, 9, 1);
      ctx.fillStyle = COLORS.black;
      ctx.fillRect(x + 4, y + 7, 9, 3);
      ctx.fillStyle = COLORS.white;
      ctx.fillRect(x + 5, y + 8, 7, 1);
    } else {
      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(x + 14, y + 8, 1, 3);
      ctx.fillRect(x + 4, y + 10, 11, 1);
      ctx.fillStyle = COLORS.black;
      ctx.fillRect(x + 3, y + 7, 11, 3);
      ctx.fillStyle = COLORS.white;
      ctx.fillRect(x + 4, y + 8, 9, 1);
    }

    if (inverted) {
      ctx.save();
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, 18, 18);
      ctx.restore();
    }
  }

  function drawTitleButton(ctx, x, y, kind, pressed) {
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
      ctx.fillRect(x + 5 + ox, y + 7 + oy, 7, 1);
      ctx.fillRect(x + 6 + ox, y + 8 + oy, 5, 1);
      ctx.fillRect(x + 7 + ox, y + 9 + oy, 3, 1);
      ctx.fillRect(x + 8 + ox, y + 10 + oy, 1, 1);
    } else if (kind === 'max') {
      ctx.fillRect(x + 8 + ox, y + 7 + oy, 1, 1);
      ctx.fillRect(x + 7 + ox, y + 8 + oy, 3, 1);
      ctx.fillRect(x + 6 + ox, y + 9 + oy, 5, 1);
      ctx.fillRect(x + 5 + ox, y + 10 + oy, 7, 1);
    } else if (kind === 'restore') {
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

  // Exact Windows 3.11 7x7 checkmark glyph for checked menu items
  function drawMenuCheckmark(ctx, x, y, color) {
    ctx.fillStyle = color;
    var pts = [
      [0, 3], [0, 4],
      [1, 4], [1, 5],
      [2, 5], [2, 6],
      [3, 4], [3, 5],
      [4, 3], [4, 4],
      [5, 2], [5, 3],
      [6, 1], [6, 2],
      [7, 0], [7, 1]
    ];
    for (var i = 0; i < pts.length; i++) {
      ctx.fillRect(x + pts[i][0], y + pts[i][1], 1, 1);
    }
  }

  function computeWindowParts(rect, opts) {
    var f = rect.frame;
    var innerX = rect.x + f;
    var innerY = rect.y + f;
    var innerW = Math.max(40, rect.w - f * 2);
    var innerH = Math.max(20, rect.h - f * 2);

    if (opts && opts.noChrome) {
      return {
        wr: rect,
        innerX: innerX,
        innerY: innerY,
        innerW: innerW,
        innerH: innerH,
        titleRect: null,
        sysBtnRect: null,
        minBtnRect: null,
        maxBtnRect: null,
        captionAreaRect: null,
        menuBarRect: null,
        menuTabs: [],
        mdiSysRect: null,
        mdiRestoreRect: null,
        clientRect: { x: innerX, y: innerY, w: innerW, h: innerH }
      };
    }

    var titleRect = { x: innerX, y: innerY, w: innerW, h: 18 };
    var sysBtnRect = { x: innerX, y: innerY, w: 18, h: 18 };
    var hasMin = opts.minimizable !== false;
    var hasMax = opts.maximizable !== false;

    var maxBtnRect = null;
    var minBtnRect = null;
    var rightButtonsStart = innerX + innerW;

    if (hasMax) {
      maxBtnRect = { x: innerX + innerW - 18, y: innerY, w: 18, h: 18 };
      rightButtonsStart = maxBtnRect.x - 1;
    }
    if (hasMin) {
      var minX = hasMax ? (innerX + innerW - 37) : (innerX + innerW - 18);
      minBtnRect = { x: minX, y: innerY, w: 18, h: 18 };
      rightButtonsStart = minBtnRect.x - 1;
    }

    var captionAreaRect = {
      x: innerX + 19,
      y: innerY,
      w: Math.max(0, rightButtonsStart - (innerX + 19)),
      h: 18
    };

    var curY = innerY + 19;
    var menuBarRect = null;
    var menuTabs = [];
    var mdiSysRect = null;
    var mdiRestoreRect = null;

    if (opts.menus && opts.menus.length > 0) {
      menuBarRect = { x: innerX, y: curY, w: innerW, h: 18 };
      var tabX = innerX + 2;
      var rightEdgeX = innerX + innerW - 2;
      if (opts.mdiMaximizedChild) {
        mdiSysRect = { x: innerX, y: curY, w: 18, h: 18 };
        mdiRestoreRect = { x: innerX + innerW - 18, y: curY, w: 18, h: 18 };
        tabX = innerX + 20;
        rightEdgeX = mdiRestoreRect.x - 2;
      }
      for (var i = 0; i < opts.menus.length; i++) {
        var m = opts.menus[i];
        var tw = measureText(m.label, true) + 16;
        var tx = tabX;
        if (m.rightAlign) {
          tx = Math.max(tabX, rightEdgeX - tw);
          rightEdgeX = tx;
        } else {
          tabX += tw;
        }
        menuTabs.push({
          id: m.id,
          label: m.label,
          isCommand: !!m.isCommand,
          enabled: m.enabled !== false,
          rightAlign: !!m.rightAlign,
          rect: { x: tx, y: curY, w: tw, h: 18 }
        });
      }
      curY += 19;
    }

    var clientRect = {
      x: innerX,
      y: curY,
      w: innerW,
      h: Math.max(0, (innerY + innerH) - curY)
    };

    return {
      wr: rect,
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
      menuTabs: menuTabs,
      mdiSysRect: mdiSysRect,
      mdiRestoreRect: mdiRestoreRect,
      clientRect: clientRect
    };
  }

  function drawWindowFrameAndChrome(ctx, parts, opts) {
    var wr = parts.wr;
    var f = wr.frame;
    var isActive = !!opts.active;

    if (f >= 4) {
      if (opts.borderStyle === 'dialog') {
        // 4px Windows 3.11 WS_DLGFRAME (e.g. CALC.EXE): solid blue/white frame without sizing ticks
        ctx.fillStyle = isActive ? COLORS.dlgBorder : COLORS.white;
        ctx.fillRect(wr.x, wr.y, wr.w, wr.h);
        drawBox(ctx, wr.x, wr.y, wr.w, wr.h, COLORS.black);
        drawBox(ctx, wr.x + 3, wr.y + 3, wr.w - 6, wr.h - 6, COLORS.black);
      } else {
        // 4px Windows 3.11 WS_THICKFRAME + 8 corner sizing ticks
        ctx.fillStyle = COLORS.btnFace;
        ctx.fillRect(wr.x, wr.y, wr.w, wr.h);
        drawBox(ctx, wr.x, wr.y, wr.w, wr.h, COLORS.black);
        drawBox(ctx, wr.x + 3, wr.y + 3, wr.w - 6, wr.h - 6, COLORS.black);

        ctx.fillStyle = COLORS.black;
        ctx.fillRect(wr.x + 22, wr.y + 1, 1, 2);
        ctx.fillRect(wr.x + wr.w - 23, wr.y + 1, 1, 2);
        ctx.fillRect(wr.x + 22, wr.y + wr.h - 3, 1, 2);
        ctx.fillRect(wr.x + wr.w - 23, wr.y + wr.h - 3, 1, 2);

        ctx.fillRect(wr.x + 1, wr.y + 22, 2, 1);
        ctx.fillRect(wr.x + wr.w - 3, wr.y + 22, 2, 1);
        ctx.fillRect(wr.x + 1, wr.y + wr.h - 23, 2, 1);
        ctx.fillRect(wr.x + wr.w - 3, wr.y + wr.h - 23, 2, 1);
      }
    } else if (f > 0) {
      // 1px black WS_BORDER (e.g. WINMINE.EXE, BANGBANG.EXE)
      drawBox(ctx, wr.x, wr.y, wr.w, wr.h, COLORS.black);
    }

    // Title Bar (omitted in CLOCK.EXE No Title mode)
    var tb = parts.titleRect;
    if (!tb) return;
    ctx.fillStyle = isActive ? COLORS.activeCaption : COLORS.inactiveCaption;
    ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(tb.x, tb.y + tb.h, tb.w, 1);

    // Control-Menu Box
    drawControlMenuButton(ctx, parts.sysBtnRect.x, parts.sysBtnRect.y, !!opts.sysInverted, !!opts.isMdiChild);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(parts.sysBtnRect.x + 18, tb.y, 1, 18);

    // Minimize & Maximize/Restore Buttons
    if (parts.minBtnRect) {
      ctx.fillStyle = COLORS.black;
      ctx.fillRect(parts.minBtnRect.x - 1, tb.y, 1, 18);
      drawTitleButton(ctx, parts.minBtnRect.x, parts.minBtnRect.y, 'min', !!opts.minPressed);
    }
    if (parts.maxBtnRect) {
      ctx.fillStyle = COLORS.black;
      ctx.fillRect(parts.maxBtnRect.x - 1, tb.y, 1, 18);
      drawTitleButton(
        ctx,
        parts.maxBtnRect.x,
        parts.maxBtnRect.y,
        opts.maximized ? 'restore' : 'max',
        !!opts.maxPressed
      );
    }

    // Centered Title Text (clipped to caption area)
    if (opts.title && parts.captionAreaRect.w > 4) {
      var titleW = measureText(opts.title, false);
      var titleX = parts.captionAreaRect.x + Math.max(2, ((parts.captionAreaRect.w - titleW) >> 1));
      ctx.save();
      ctx.beginPath();
      ctx.rect(parts.captionAreaRect.x, parts.captionAreaRect.y, parts.captionAreaRect.w, parts.captionAreaRect.h);
      ctx.clip();
      drawTextOn(
        ctx,
        opts.title,
        titleX,
        tb.y + 1,
        isActive ? COLORS.captionText : COLORS.inactiveCaptionText,
        false
      );
      ctx.restore();
    }

    // Menu Bar
    if (parts.menuBarRect) {
      var mb = parts.menuBarRect;
      ctx.fillStyle = COLORS.menuBg;
      ctx.fillRect(mb.x, mb.y, mb.w, mb.h);
      ctx.fillStyle = COLORS.black;
      ctx.fillRect(mb.x, mb.y + mb.h, mb.w, 1);

      if (parts.mdiSysRect) {
        drawControlMenuButton(ctx, parts.mdiSysRect.x, parts.mdiSysRect.y, !!opts.mdiSysInverted, true);
        ctx.fillStyle = COLORS.black;
        ctx.fillRect(parts.mdiSysRect.x + 18, mb.y, 1, 18);
      }
      if (parts.mdiRestoreRect) {
        ctx.fillStyle = COLORS.black;
        ctx.fillRect(parts.mdiRestoreRect.x - 1, mb.y, 1, 18);
        drawTitleButton(ctx, parts.mdiRestoreRect.x, parts.mdiRestoreRect.y, 'restore', !!opts.mdiRestorePressed);
      }

      for (var i = 0; i < parts.menuTabs.length; i++) {
        var tab = parts.menuTabs[i];
        var tabEnabled = tab.enabled !== false;
        var sel = opts.openMenuId === tab.id && tabEnabled;
        if (sel) {
          ctx.fillStyle = COLORS.menuHighlight;
          ctx.fillRect(tab.rect.x, tab.rect.y, tab.rect.w, tab.rect.h);
        }
        drawTextOn(
          ctx,
          tab.label,
          tab.rect.x + 8,
          tab.rect.y + 1,
          !tabEnabled ? COLORS.disabledText : (sel ? COLORS.menuHighlightText : COLORS.menuText),
          true
        );
      }
    }
  }

  function computeMenuPopupRect(items, anchorX, anchorY, deskW, deskH) {
    var maxLabelW = 0;
    var maxAccelW = 0;
    var totalH = 2;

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
    var x = anchorX | 0;
    var y = anchorY | 0;
    if (x + w > deskW - 2) x = Math.max(2, deskW - 2 - w);
    if (y + totalH > deskH - 2) y = Math.max(2, deskH - 2 - totalH);
    if (x < 2) x = 2;
    if (y < 2) y = 2;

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

  function drawDropdownMenu(ctx, pop, hoverIndex) {
    if (!pop) return;
    ctx.fillStyle = COLORS.menuBg;
    ctx.fillRect(pop.x, pop.y, pop.w, pop.h);
    drawBox(ctx, pop.x, pop.y, pop.w, pop.h, COLORS.black);

    for (var i = 0; i < pop.itemRects.length; i++) {
      var r = pop.itemRects[i];
      var it = r.item;
      if (it.sep) {
        ctx.fillStyle = COLORS.black;
        ctx.fillRect(pop.x + 1, r.y + 3, pop.w - 2, 1);
      } else {
        var enabled = it.enabled !== false;
        var isSel = i === hoverIndex && enabled;
        if (isSel) {
          ctx.fillStyle = COLORS.menuHighlight;
          ctx.fillRect(r.x, r.y, r.w, r.h);
        }
        var txtCol = !enabled
          ? COLORS.disabledText
          : (isSel ? COLORS.menuHighlightText : COLORS.menuText);

        if (it.checked) {
          drawMenuCheckmark(ctx, r.x + 5, r.y + 5, txtCol);
        }

        drawTextOn(ctx, it.label, r.x + 16, r.y + 1, txtCol, true);
        if (it.accel) {
          var aw = measureText(it.accel, false);
          drawTextOn(ctx, it.accel, r.x + r.w - aw - 12, r.y + 1, txtCol, false);
        }
      }
    }
  }

  function drawDialogFrame(ctx, m) {
    var x = m.x | 0;
    var y = m.y | 0;
    var w = m.w | 0;
    var h = m.h | 0;

    ctx.fillStyle = m.borderColor || COLORS.dlgBorder;
    ctx.fillRect(x, y, w, h);
    drawBox(ctx, x, y, w, h, COLORS.black);
    if (m.innerBorder !== false) {
      drawBox(ctx, x + 4, y + 4, w - 8, h - 8, COLORS.black);
    }

    var cx = x + 5;
    var cy = y + 5;
    var cw = w - 10;

    if (m.noCaption) {
      var ncH = h - 10;
      ctx.fillStyle = COLORS.white;
      ctx.fillRect(cx, cy, cw, ncH);
      return {
        cx: cx,
        cy: cy,
        cw: cw,
        ch: ncH,
        sysRect: null,
        titleRect: m.draggableTop ? { x: cx, y: cy, w: cw, h: 16 } : null
      };
    }

    ctx.fillStyle = COLORS.activeCaption;
    ctx.fillRect(cx, cy, cw, 18);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(cx, cy + 18, cw, 1);

    drawControlMenuButton(ctx, cx, cy, !!m.sysPressed, false);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(cx + 18, cy, 1, 18);

    var tw = measureText(m.caption || '', false);
    drawTextOn(ctx, m.caption || '', cx + 19 + ((cw - 19 - tw) >> 1), cy + 1, COLORS.white, false);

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

  function drawXorTrackingRect(ctx, r, clipRect) {
    var x = r.x | 0;
    var y = r.y | 0;
    var w = r.w | 0;
    var h = r.h | 0;
    var t = 4;
    ctx.save();
    if (clipRect) {
      ctx.beginPath();
      ctx.rect(clipRect.x, clipRect.y, clipRect.w, clipRect.h);
      ctx.clip();
    }
    ctx.globalCompositeOperation = 'difference';
    ctx.fillStyle = xorPattern || '#ffffff';
    ctx.fillRect(x, y, w, t);
    ctx.fillRect(x, y + h - t, w, t);
    ctx.fillRect(x, y + t, t, h - t * 2);
    ctx.fillRect(x + w - t, y + t, t, h - t * 2);
    ctx.restore();
  }

  function wrapIconLabel(label, maxW) {
    var limit = maxW || 72;
    if (!label) return [''];
    if (measureText(label, false) <= limit || label.indexOf(' ') === -1) {
      return [label];
    }
    var words = label.split(' ');
    var lines = [];
    var cur = words[0];
    for (var i = 1; i < words.length; i++) {
      var test = cur + ' ' + words[i];
      if (measureText(test, false) <= limit) {
        cur = test;
      } else {
        lines.push(cur);
        cur = words[i];
      }
    }
    lines.push(cur);
    return lines;
  }

  // Authentic Windows 3.11 32x32 Icon + wrapped centered caption (Desktop & Program Manager)
  function drawIconWithLabel(ctx, iconCanvas, label, slotX, slotY, slotW, activeHighlight) {
    var ix = (slotX + ((slotW - 32) >> 1)) | 0;
    var iy = (slotY + 2) | 0;
    if (iconCanvas) {
      ctx.drawImage(iconCanvas, ix, iy);
    }
    var lines = wrapIconLabel(label, Math.max(68, slotW + 8));
    var ly = slotY + 36;

    if (activeHighlight) {
      // Single cohesive blue highlight box around wrapped caption lines (exact Win 3.11 look)
      var maxLW = 0;
      for (var m = 0; m < lines.length; m++) {
        var mw = measureText(lines[m], false);
        if (mw > maxLW) maxLW = mw;
      }
      var bx = (slotX + ((slotW - maxLW) >> 1) - 3) | 0;
      ctx.fillStyle = COLORS.activeCaption;
      ctx.fillRect(bx, ly, maxLW + 6, lines.length * 14 + 2);
    }

    for (var i = 0; i < lines.length; i++) {
      var tw = measureText(lines[i], false);
      var lx = (slotX + ((slotW - tw) >> 1)) | 0;
      drawTextOn(ctx, lines[i], lx, ly + i * 14, activeHighlight ? COLORS.white : COLORS.black, false);
    }
  }

  // Authentic Windows 3.11 SCICALC RoundRect(x, y, x+w, y+h, 10, 20) white button with colored outline
  function drawCalcButton(ctx, x, y, w, h, label, textCol, borderCol, pressed, disabled) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    var fill = pressed ? COLORS.black : COLORS.white;
    var bCol = borderCol || COLORS.black;

    // Fill rounded interior
    ctx.fillStyle = fill;
    ctx.fillRect(x + 3, y + 1, w - 6, h - 2);
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillRect(x + 1, y + 3, w - 2, h - 6);

    // 1px RoundRect perimeter with 2px chamfered corners
    ctx.fillStyle = bCol;
    ctx.fillRect(x + 3, y, w - 6, 1);
    ctx.fillRect(x + 3, y + h - 1, w - 6, 1);
    ctx.fillRect(x, y + 3, 1, h - 6);
    ctx.fillRect(x + w - 1, y + 3, 1, h - 6);

    ctx.fillRect(x + 2, y + 1, 1, 1);
    ctx.fillRect(x + 1, y + 2, 1, 1);
    ctx.fillRect(x + w - 3, y + 1, 1, 1);
    ctx.fillRect(x + w - 2, y + 2, 1, 1);
    ctx.fillRect(x + 2, y + h - 2, 1, 1);
    ctx.fillRect(x + 1, y + h - 3, 1, 1);
    ctx.fillRect(x + w - 3, y + h - 2, 1, 1);
    ctx.fillRect(x + w - 2, y + h - 3, 1, 1);

    if (label) {
      var tw = measureText(label, false);
      var tx = x + ((w - tw) >> 1);
      var ty = y + ((h - 16) >> 1);
      var tCol = disabled ? COLORS.disabledText : (pressed ? COLORS.white : (textCol || COLORS.black));
      drawTextOn(ctx, label, tx, ty, tCol, false);
    }
  }

  // Authentic Windows 3.11 16px ScrollBar geometry & renderer (square 16x16 thumb + 50% dithered track)
  function computeScrollBarParts(x, y, len, vertical, val, maxVal, disabled) {
    x |= 0; y |= 0; len |= 0;
    var btnSize = Math.min(16, Math.max(8, len >> 1));
    var rect = vertical
      ? { x: x, y: y, w: 16, h: len }
      : { x: x, y: y, w: len, h: 16 };
    var decRect = vertical
      ? { x: x, y: y, w: 16, h: btnSize }
      : { x: x, y: y, w: btnSize, h: 16 };
    var incRect = vertical
      ? { x: x, y: y + len - btnSize, w: 16, h: btnSize }
      : { x: x + len - btnSize, y: y, w: btnSize, h: 16 };

    var trackStart = (vertical ? y : x) + btnSize - 1;
    var trackEnd = (vertical ? y + len : x + len) - btnSize + 1;
    var trackSpan = Math.max(0, trackEnd - trackStart);
    var trackRect = vertical
      ? { x: x, y: trackStart, w: 16, h: trackSpan }
      : { x: trackStart, y: y, w: trackSpan, h: 16 };

    var hasThumb = !disabled && maxVal > 0 && trackSpan >= 20;
    var thumbRect = null;
    var thumbTravel = Math.max(0, trackSpan - 16);
    if (hasThumb) {
      var clamped = Math.max(0, Math.min(maxVal, val));
      var pos = trackStart + Math.round((clamped / maxVal) * thumbTravel);
      thumbRect = vertical
        ? { x: x, y: pos, w: 16, h: 16 }
        : { x: pos, y: y, w: 16, h: 16 };
    }

    return {
      vertical: !!vertical,
      disabled: !!disabled,
      maxVal: maxVal,
      val: val,
      rect: rect,
      decRect: decRect,
      incRect: incRect,
      trackRect: trackRect,
      trackStart: trackStart,
      thumbTravel: thumbTravel,
      thumbRect: thumbRect
    };
  }

  function drawScrollArrowBtn(ctx, r, dir, pressed, disabled) {
    drawBox(ctx, r.x, r.y, r.w, r.h, COLORS.black);
    ctx.fillStyle = COLORS.btnFace;
    ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    if (pressed && !disabled) {
      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, 1);
      ctx.fillRect(r.x + 1, r.y + 1, 1, r.h - 2);
    } else {
      ctx.fillStyle = COLORS.btnHighlight;
      ctx.fillRect(r.x + 1, r.y + 1, r.w - 3, 1);
      ctx.fillRect(r.x + 1, r.y + 1, 1, r.h - 3);
      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(r.x + r.w - 3, r.y + 2, 2, r.h - 3);
      ctx.fillRect(r.x + 2, r.y + r.h - 3, r.w - 3, 2);
    }

    var ox = (pressed && !disabled) ? 1 : 0;
    var oy = (pressed && !disabled) ? 1 : 0;
    var cx = r.x + (r.w >> 1) + ox;
    var cy = r.y + (r.h >> 1) + oy;
    ctx.fillStyle = disabled ? COLORS.disabledText : COLORS.black;

    if (dir === 'up') {
      ctx.fillRect(cx - 1, cy - 3, 1, 1);
      ctx.fillRect(cx - 2, cy - 2, 3, 1);
      ctx.fillRect(cx - 3, cy - 1, 5, 1);
      ctx.fillRect(cx - 4, cy, 7, 1);
      ctx.fillRect(cx - 2, cy + 1, 3, 2);
    } else if (dir === 'down') {
      ctx.fillRect(cx - 2, cy - 3, 3, 2);
      ctx.fillRect(cx - 4, cy - 1, 7, 1);
      ctx.fillRect(cx - 3, cy, 5, 1);
      ctx.fillRect(cx - 2, cy + 1, 3, 1);
      ctx.fillRect(cx - 1, cy + 2, 1, 1);
    } else if (dir === 'left') {
      ctx.fillRect(cx - 3, cy - 1, 1, 1);
      ctx.fillRect(cx - 2, cy - 2, 1, 3);
      ctx.fillRect(cx - 1, cy - 3, 1, 5);
      ctx.fillRect(cx, cy - 4, 1, 7);
      ctx.fillRect(cx + 1, cy - 2, 2, 3);
    } else if (dir === 'right') {
      ctx.fillRect(cx - 3, cy - 2, 2, 3);
      ctx.fillRect(cx - 1, cy - 4, 1, 7);
      ctx.fillRect(cx, cy - 3, 1, 5);
      ctx.fillRect(cx + 1, cy - 2, 1, 3);
      ctx.fillRect(cx + 2, cy - 1, 1, 1);
    }
  }

  function drawScrollBar(ctx, parts, pressedPart) {
    if (!parts) return;
    var r = parts.rect;
    ctx.fillStyle = sbTrackPattern || COLORS.btnFace;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    drawBox(ctx, r.x, r.y, r.w, r.h, COLORS.black);

    if (parts.thumbRect && (pressedPart === 'pageDec' || pressedPart === 'pageInc')) {
      ctx.fillStyle = sbTrackInvPattern || COLORS.black;
      var tr = parts.trackRect;
      var th = parts.thumbRect;
      if (parts.vertical) {
        if (pressedPart === 'pageDec' && th.y > tr.y + 1) {
          ctx.fillRect(tr.x + 1, tr.y + 1, tr.w - 2, th.y - tr.y - 1);
        } else if (pressedPart === 'pageInc' && tr.y + tr.h - 1 > th.y + th.h) {
          ctx.fillRect(tr.x + 1, th.y + th.h, tr.w - 2, (tr.y + tr.h - 1) - (th.y + th.h));
        }
      } else {
        if (pressedPart === 'pageDec' && th.x > tr.x + 1) {
          ctx.fillRect(tr.x + 1, tr.y + 1, th.x - tr.x - 1, tr.h - 2);
        } else if (pressedPart === 'pageInc' && tr.x + tr.w - 1 > th.x + th.w) {
          ctx.fillRect(th.x + th.w, tr.y + 1, (tr.x + tr.w - 1) - (th.x + th.w), tr.h - 2);
        }
      }
    }

    drawScrollArrowBtn(ctx, parts.decRect, parts.vertical ? 'up' : 'left', pressedPart === 'dec', parts.disabled);
    drawScrollArrowBtn(ctx, parts.incRect, parts.vertical ? 'down' : 'right', pressedPart === 'inc', parts.disabled);

    if (parts.thumbRect) {
      var tb = parts.thumbRect;
      drawBox(ctx, tb.x, tb.y, tb.w, tb.h, COLORS.black);
      ctx.fillStyle = COLORS.btnFace;
      ctx.fillRect(tb.x + 1, tb.y + 1, tb.w - 2, tb.h - 2);
      ctx.fillStyle = COLORS.btnHighlight;
      ctx.fillRect(tb.x + 1, tb.y + 1, tb.w - 3, 1);
      ctx.fillRect(tb.x + 1, tb.y + 1, 1, tb.h - 3);
      ctx.fillStyle = COLORS.btnShadow;
      ctx.fillRect(tb.x + tb.w - 3, tb.y + 2, 2, tb.h - 3);
      ctx.fillRect(tb.x + 2, tb.y + tb.h - 3, tb.w - 3, 2);
    }
  }

  window.GDI = {
    COLORS: COLORS,
    cursors: cursors,
    icons: icons,
    init: init,
    makeCanvas: makeCanvas,
    spriteFromGrid: spriteFromGrid,
    spriteFromRle: spriteFromRle,
    stripMnemonic: stripMnemonic,
    measureText: measureText,
    drawTextOn: drawTextOn,
    drawBox: drawBox,
    drawDottedFocus: drawDottedFocus,
    drawBevel: drawBevel,
    drawPushButton: drawPushButton,
    drawCalcButton: drawCalcButton,
    drawCheckBox: drawCheckBox,
    drawRadioButton: drawRadioButton,
    drawGroupBox: drawGroupBox,
    drawEditBox: drawEditBox,
    computeScrollBarParts: computeScrollBarParts,
    drawScrollBar: drawScrollBar,
    drawControlMenuButton: drawControlMenuButton,
    drawTitleButton: drawTitleButton,
    drawMenuCheckmark: drawMenuCheckmark,
    computeWindowParts: computeWindowParts,
    drawWindowFrameAndChrome: drawWindowFrameAndChrome,
    computeMenuPopupRect: computeMenuPopupRect,
    drawDropdownMenu: drawDropdownMenu,
    drawDialogFrame: drawDialogFrame,
    drawXorTrackingRect: drawXorTrackingRect,
    wrapIconLabel: wrapIconLabel,
    drawIconWithLabel: drawIconWithLabel
  };
})();
