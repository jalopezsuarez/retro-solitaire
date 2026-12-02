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

  var ICON_GRIDS = {
  "progman": [
    "................................",
    ".##############################.",
    ".#WW#bbbbbbbbbbbbbbbbbbbb#s#s##g",
    ".#--#bbbbWWbbWWbbWbbWWbbb#v#^##g",
    ".##############################g",
    ".#WWWWWWWWWWWWWWWWWWWWWWWWWWWW#g",
    ".#WW####################WWWWWW#g",
    ".#WW#W#bbbbbbbbbbbbbb#s#gWWWWW#g",
    ".#WW####################gWWWWW#g",
    ".#WW#WWWWWWWWWWWWWWWWWW#gWWWWW#g",
    ".#WW#WWCCCCWWWRRWWWWWWW#gWWWWW#g",
    ".#WW#WWCbbCWWWRRRWWWWWW#gWWWWW#g",
    ".#WW#WWCbbCWWYYYYYWWWWW#gWWWWW#g",
    ".#WW#WWCCCCWWYRRRYWWWWW#gWWWWW#g",
    ".#WW#WWWWWWWWYYYYYWWWWW#gWWWWW#g",
    ".#WW#WW####WWW###WWWWWW#gWWWWW#g",
    ".#WW#WWWWWWWWWWWWWWWWWW#gWWWWW#g",
    ".#WW####################gWWWWW#g",
    ".#WWWggggggggggggggggggggWWWWW#g",
    ".#WWWWWWWWWWWWWWWWWWWWWWWWWWWW#g",
    ".#WWWeeeeWWWWWBBBBWWWWWMMMMWWW#g",
    ".#WWWeGGeWWWWWBCCBWWWWWMYYMWWW#g",
    ".#WWWeGGeWWWWWBCCBWWWWWMYYMWWW#g",
    ".#WWWeeeeWWWWWBBBBWWWWWMMMMWWW#g",
    ".#WWWWWWWWWWWWWWWWWWWWWWWWWWWW#g",
    ".#WWW####WWWWW####WWWWW####WWW#g",
    ".#WWWWWWWWWWWWWWWWWWWWWWWWWWWW#g",
    ".##############################g",
    "..gggggggggggggggggggggggggggggg",
    "................................",
    "................................",
    "................................"
  ],
  "group": [
    "................................",
    "................................",
    "................................",
    "..############################..",
    "..#W#gggggggggggggggggggg#s#s#g.",
    "..#-#ggggWWWWgggggggggggg#v#^#g.",
    "..############################g.",
    "..#WWWWWWWWWWWWWWWWWWWWWWWWWW#g.",
    "..#WWWWWWWWWWWWWWWWWWWWWWWWWW#g.",
    "..#WWWRRRRWWWWeeeeWWWWBBBBWWW#g.",
    "..#WWWRYYRWWWWeGGeWWWWBCCBWWW#g.",
    "..#WWWRYYRWWWWeGGeWWWWBCCBWWW#g.",
    "..#WWWRRRRWWWWeeeeWWWWBBBBWWW#g.",
    "..#WWWWWWWWWWWWWWWWWWWWWWWWWW#g.",
    "..#WWW####WWWW####WWWW####WWW#g.",
    "..#WWWWWWWWWWWWWWWWWWWWWWWWWW#g.",
    "..#WWWWWWWWWWWWWWWWWWWWWWWWWW#g.",
    "..#WWWMMMMWWWWccccWWWWyyyyWWW#g.",
    "..#WWWMYYMWWWWcCCcWWWWyYYyWWW#g.",
    "..#WWWMYYMWWWWcCCcWWWWyYYyWWW#g.",
    "..#WWWMMMMWWWWccccWWWWyyyyWWW#g.",
    "..#WWWWWWWWWWWWWWWWWWWWWWWWWW#g.",
    "..#WWW####WWWW####WWWW####WWW#g.",
    "..#WWWWWWWWWWWWWWWWWWWWWWWWWW#g.",
    "..############################g.",
    "...gggggggggggggggggggggggggggg.",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................"
  ],
  "winmine": [
    "...............##...............",
    "..............#WW#..............",
    "..............#ss#..............",
    "..............#gg#..............",
    "....##........#gg#........##....",
    "...#WW#.....###gg###.....#ss#...",
    "....#ss#..##ssssssss##..#gg#....",
    ".....#gg##ssssWWWWssss##gg#.....",
    "......#g#sssWWWWWWWWsss#g#......",
    "......##ssWWWWssssssgggg##......",
    ".....##ssWWWsssssssssgggg##.....",
    ".....#ssWWssssssssssssgggg#.....",
    "....#ssWWssssssssssssssgggg#....",
    "....#ssWsssssss##ssssssgggg#....",
    ".####sssssssss#WW#sssssgggg####.",
    "#Wssggggssssss#ss#ssssggggggssg#",
    "#sggggggsssssss##sssssgggggggg##",
    ".####ggggssssssssssssgggggg####.",
    "....#ggggssssssssssssgggg##.....",
    "....#gggggssssssssssggggg##.....",
    ".....#gggggssssssssggggg##......",
    ".....##ggggggssssgggggg###......",
    "......##gggggggggggggg###.......",
    "......#g##gggggggggg###g#.......",
    ".....#gg#.##gggggg###..#gg#.....",
    "....#gg#....###gg###....#gg#....",
    "...#gg#.......#gg#.......#gg#...",
    "....##........#gg#........##....",
    "..............#gg#..............",
    "..............####..............",
    "................................",
    "................................"
  ],
  "msdos": [
    "................................",
    "..#######......#######..........",
    ".#YYYYYYY#....#RRRRRRR#.........",
    ".#YY###YY##..#RR####RR##........",
    ".#YY#.#YY##..#RR###.###.........",
    ".#YY#.#YY##...#RRRRR##..........",
    ".#YY#.#YY##.....###RRR##........",
    ".#YY#.#YY##..#RR####RR##........",
    ".#YY#.#YY##...#RRRRRRR##........",
    "..###..####....########.........",
    "................................",
    "................#####...........",
    "..#######......#CCCCC##...#####.",
    ".#BBBBBBB##...#CC###CC##.#MMMMM#",
    ".#BB###BBB##..#CC#.#CC##.#MM###.",
    ".#BB#..#BB##..#CC#.#CC##.#MMMM#.",
    ".#BB#..#BB##..#CC#.#CC##..###MM#",
    ".#BB###BBB##..#CC###CC##.#MMMMM#",
    ".#BBBBBBB##....#CCCCC##..######.",
    "..########......######..........",
    "................................",
    "...##########################...",
    "..#gggggggggggggggggggggggggg#..",
    "..#g###g#g#gWWWWWWWWggggggggg#..",
    "..#g#ggg###g########ggggggggg#..",
    "..#g###g#g#gggggggggggggggggg#..",
    "..#gggggggggggggggggggggggggg#..",
    "...##########################...",
    "................................",
    "................................",
    "................................",
    "................................"
  ],
  "taskman": [
    "................................",
    "..####################..........",
    "..#W#bbbbbbbbbbbbbb#s#g.........",
    "..#-#bbbbWWWWbbbbbb#v#g.........",
    "..####################g.........",
    "..#WWWWWWWWWWWWWWWWWW#g.........",
    "..#WWWWWWWWWWWWWWWWWW#g.........",
    "..#WWWWWW####################...",
    "..#WWWWWW#W#bbbbbbbbbbbbbb#s#g..",
    "..#WWWWWW#-#bbbbWWWWbbbbbb#v#g..",
    "..#WWWWWW####################g..",
    "..#WWWWWW#WWWWWWWWWWWWWWWWWW#g..",
    "..#WWWWWW#WWWbbbbbbbbbbbbWWW#g..",
    "..#WWWWWW#WWWbWWWWWWWWWWbWWW#g..",
    "..########WWWbbbbbbbbbbbbWWW#g..",
    "...gggggg#WWWWWWWWWWWWWWWWWW#g..",
    ".........#WWW############WWW#g..",
    ".........#WWWWWWWWWWWWWWWWWW#g..",
    ".........#WWW############WWW#g..",
    "....##...#WWWWWWWWWWWWWWWWWW#g..",
    "...#YY#..#WWWWWWWWWWWWWWWWWW#g..",
    "..#YYYY###WWWWWWWWWWWWWWWWWW#g..",
    ".#YYYYYYY#WWWWWWWWWWWWWWWWWW#g..",
    "..#YYYY###WWWWWWWWWWWWWWWWWW#g..",
    "...#YY#..####################g..",
    "....##....gggggggggggggggggggg..",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................"
  ],
  "winhelp": [
    "................................",
    "......##################........",
    "....##cccccccccccccccccc##......",
    "...#ccCCCCCCCCCCCCCCCCcc#W#.....",
    "...#ccCcccccccccccccccccc#W#....",
    "...#ccCcWWWWWWWWWWWWWWcc#WW#....",
    "...#ccCcWWWW######WWWWcc#WW#....",
    "...#ccCcWWW##YYYY##WWWcc#WW#....",
    "...#ccCcWW##YY##YY##WWcc#WW#....",
    "...#ccCcWW#YY#..#YY#WWcc#WW#....",
    "...#ccCcWW###...#YY#WWcc#WW#....",
    "...#ccCcWWWW...##YY#WWcc#WW#....",
    "...#ccCcWWWW..##YY##WWcc#WW#....",
    "...#ccCcWWWW..#YY##WWWcc#WW#....",
    "...#ccCcWWWW..####WWWWcc#WW#....",
    "...#ccCcWWWW..####WWWWcc#WW#....",
    "...#ccCcWWWW..#YY#WWWWcc#WW#....",
    "...#ccCcWWWW..#YY#WWWWcc#WW#....",
    "...#ccCcWWWW..####WWWWcc#WW#....",
    "...#ccCcWWWWWWWWWWWWWWcc#WW#....",
    "...#ccCcccccccccccccccccc#W#....",
    "...#ccccccccccccccccccccc#W#....",
    "...######################WW#....",
    "....#WWWWWWWWWWWWWWWWWWWWWW#....",
    "....#WWWWWWWWWWWWWWWWWWWWW#g....",
    ".....#####################gg....",
    "......ggggggggggggggggggggg.....",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................"
  ],
  "exclamation": [
    "................................",
    ".............######.............",
    "..........###YYYYYY###..........",
    "........##YYYYYYYYYYYY##........",
    ".......#YYYYYYYYYYYYYYYY#.......",
    "......#YYYYYYYYYYYYYYYYYY#g.....",
    ".....#YYYYYYYY####YYYYYYYY#g....",
    "....#YYYYYYYY######YYYYYYYY#g...",
    "...#YYYYYYYY########YYYYYYYY#g..",
    "...#YYYYYYYY########YYYYYYYY#g..",
    "..#YYYYYYYYY########YYYYYYYYY#g.",
    "..#YYYYYYYYY########YYYYYYYYY#g.",
    "..#YYYYYYYYYY######YYYYYYYYYY#g.",
    "..#YYYYYYYYYY######YYYYYYYYYY#g.",
    "..#YYYYYYYYYY######YYYYYYYYYY#g.",
    "..#YYYYYYYYYYY####YYYYYYYYYYY#g.",
    "..#YYYYYYYYYYY####YYYYYYYYYYY#g.",
    "..#YYYYYYYYYYY####YYYYYYYYYYY#g.",
    "..#YYYYYYYYYYYYYYYYYYYYYYYYYY#g.",
    "..#YYYYYYYYYYYYYYYYYYYYYYYYYY#g.",
    "...#YYYYYYYYYY####YYYYYYYYYY#g..",
    "...#YYYYYYYYY######YYYYYYYYY#g..",
    "....#YYYYYYYY######YYYYYYYY#g...",
    ".....#YYYYYYYY####YYYYYYYY#g....",
    "......#YYYYYYYYYYYYYYYYYY#g.....",
    ".......#YYYYYYYYYYYYYYYY#g......",
    "........##YYYYYYYYYYYY##g.......",
    "..........###YYYYYY###gg........",
    ".............######gggg.........",
    "................................",
    "................................",
    "................................"
  ],
  "question": [
    "................................",
    "..........############..........",
    "........##WWWWWWWWWWWW##........",
    "......##WWWWWWWWWWWWWWWW##......",
    ".....#WWWWWWWWWWWWWWWWWWWW#.....",
    "....#WWWWWW##########WWWWWW#g...",
    "...#WWWWWW##bbbbbbbb##WWWWWW#g..",
    "...#WWWWW##bb######bb##WWWWW#g..",
    "..#WWWWWW#bb##WWWW##bb#WWWWWW#g.",
    "..#WWWWWW###WWWWWWW#bb#WWWWWW#g.",
    "..#WWWWWWWWWWWWWWW##bb#WWWWWW#g.",
    "..#WWWWWWWWWWWWW###bb##WWWWWW#g.",
    "..#WWWWWWWWWWWW##bb###WWWWWWW#g.",
    "..#WWWWWWWWWWWW#bb##WWWWWWWWW#g.",
    "..#WWWWWWWWWWWW####WWWWWWWWWW#g.",
    "..#WWWWWWWWWWWWWWWWWWWWWWWWWW#g.",
    "..#WWWWWWWWWWWW####WWWWWWWWWW#g.",
    "...#WWWWWWWWWWW#bb#WWWWWWWWW#g..",
    "....#WWWWWWWWWW####WWWWWWWW#g...",
    ".....#WWWWWWWWWWWWWWWWWWWW#g....",
    "......##WWWWWWWWWWWWWWWW##g.....",
    "........##WWWWWWWWWWWW##gg......",
    "..........####WWWW#####gg.......",
    "..............#WW##gggg.........",
    ".............#WW##g.............",
    "............###gg...............",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................"
  ]
};

  var GLYPH_GAP = 2;
  var SPACE_WIDTH = 4;

  var fontSheets = {};
  var glyphMeta = {};
  var xorPattern = null;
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
      COLORS.lime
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
  }

  function buildIcons() {
    var keys = Object.keys(ICON_GRIDS);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      icons[k] = spriteFromGrid(ICON_GRIDS[k]);
    }
    if (window.CARDS && window.CARDS.getSolIcon && window.CARDS.getSolIcon()) {
      icons.sol = window.CARDS.getSolIcon();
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
      if (opts.mdiMaximizedChild) {
        mdiSysRect = { x: innerX, y: curY, w: 18, h: 18 };
        mdiRestoreRect = { x: innerX + innerW - 18, y: curY, w: 18, h: 18 };
        tabX = innerX + 20;
      }
      for (var i = 0; i < opts.menus.length; i++) {
        var m = opts.menus[i];
        var tw = measureText(m.label, true) + 16;
        menuTabs.push({
          id: m.id,
          label: m.label,
          rect: { x: tabX, y: curY, w: tw, h: 18 }
        });
        tabX += tw;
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
    } else if (f > 0) {
      // 1px black WS_BORDER (e.g. WINMINE.EXE)
      drawBox(ctx, wr.x, wr.y, wr.w, wr.h, COLORS.black);
    }

    // Title Bar
    var tb = parts.titleRect;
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
        var sel = opts.openMenuId === tab.id;
        if (sel) {
          ctx.fillStyle = COLORS.menuHighlight;
          ctx.fillRect(tab.rect.x, tab.rect.y, tab.rect.w, tab.rect.h);
        }
        drawTextOn(
          ctx,
          tab.label,
          tab.rect.x + 8,
          tab.rect.y + 1,
          sel ? COLORS.menuHighlightText : COLORS.menuText,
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

    ctx.fillStyle = COLORS.dlgBorder;
    ctx.fillRect(x, y, w, h);
    drawBox(ctx, x, y, w, h, COLORS.black);
    drawBox(ctx, x + 4, y + 4, w - 8, h - 8, COLORS.black);

    var cx = x + 5;
    var cy = y + 5;
    var cw = w - 10;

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

  window.GDI = {
    COLORS: COLORS,
    cursors: cursors,
    icons: icons,
    init: init,
    makeCanvas: makeCanvas,
    spriteFromGrid: spriteFromGrid,
    stripMnemonic: stripMnemonic,
    measureText: measureText,
    drawTextOn: drawTextOn,
    drawBox: drawBox,
    drawDottedFocus: drawDottedFocus,
    drawBevel: drawBevel,
    drawPushButton: drawPushButton,
    drawCheckBox: drawCheckBox,
    drawRadioButton: drawRadioButton,
    drawGroupBox: drawGroupBox,
    drawEditBox: drawEditBox,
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
