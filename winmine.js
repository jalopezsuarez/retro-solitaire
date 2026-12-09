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

  // Genuine 1:1 original WINMINE.EXE resource bitmaps (Color + Monochrome)
  var WINMINE_BMPS = {
    blocks: 'fM7fL78ff7J88ff7J88ff7J88ff7J88ff7J88ff7J88ff7J88ff7J88ff7J88ff7J88ff7J88ff7J88f78L78MfM7fL78ff7J88ff7C997C88ff7A9B7C88ff779C7C88ff7A9B7C88ff7C997C88ff7D07C88ff7D07C88ff7B0B7B88ff770F7788ff770F7788ff7J88f78L78MfM7fL78ff7J88ff7B0B7B88ff7A0077007A88ff7A0077007A88ff7E007A88ff7D007B88ff7C007C88ff7C007C88ff7J88ff7C007C88ff7C007C88ff7J88f78L78X8D9M89E09E89E09E89A090C909A89B0E9B89A00ff0C9A89A00ff0C9A890K989A0G9A89A0G9A89B0E9B89A090C909A89E09E89E09E89M8O7M87E07E87997B07B9978779970C7997787A990C997A87A099f009907A87A0099099007A870C9A0C787A0A9A0A7A87A0099099007A87B990A997B87A990C997A877997A07A997787997B07B99787M8O7M87E07E87E07E87A070C707A87B0E7B87A00ff0C7A87A00ff0C7A870K787A0G7A87A0G7A87B0E7B87A070C707A87E07E87E07E87M8O7M87M87M87D0B7C87C0077007B87C0077007B87G007B87F007C87E007D87E007D87M87E007D87E007D87M87M8O7M87M87A8F7B8778H7A8778A7B8A7A8778A7B8A7A87A8F7B87A8F7B8778A7B8A7A8778A7B8A7A8778H7A87A8F7B87M87M87M8O7M87M8770H7A8770H7A87G0A7A87G0A7A87F0A7B87F0A7B87E0A7C87E0A7C87D0A7D87D0A7D87M87M87M8O7M87M87A6F7B8776G7B8776A7H87776A7H8776G7B8776H7A8776A7B6A7A8776A7B6A7A8776H7A87A6F7B87M87M87M8O7M87M8771H7A8771H7A8771A7H8771A7H8771G7B8771H7A87G1A7A87G1A7A8771H7A8771G7B87M87M87M8O7M87M87B4A74A7B87B4A74A7B87A4A774A7B87A4A774A7B8774H7A8774H7A87F4A7B87F4A7B87F4A7B87F4A7B87M87M87M8O7M87M8779G7B8779H7A87G9A7A87G9A7A87C9D7B87C9D7B87G9A7A87G9A7A8779H7A8779G7B87M87M87M8O7M87M87A2F7B8772H7A8772A7B2A7A87G2A7A87E2B7B87C2C7C87A2C7E8772B7G8772H7A8772H7A87M87M87M8O7M87M87Ecc7D87DcA7D87CcB7D87BcC7D87DcA7D87DcA7D87DcA7D87DcA7D87BcE7B87BcE7B87M87M87M8O7M87M87M87M87M87M87M87M87M87M87M87M87M87M87M',
    blocksbw: 'fL00f0f0f0f0f0f0f0Aff0f0f0f0f0f0Bf0f0f0f0f0f0f0Aff0f0f0f0f0f0Bf0f0f0f0f0f0f0Aff0f0f0f0f0f0Bf0f0f0f0f0f0f0Aff0f0f0f0f0f0Bf0f0f0f0f0f0f0Aff0f0f0f0f0f0Bf0f0f0f0f0f0f0Aff0f0f0f0f0f0Bf0X0SfL00f0f0f0f0f0f0f0Aff0f0f0Af0f0Bf0f0Cf0f0f0Aff0Ef0f0Bf0ff0Bf0f0f0Aff0f0f0Af0f0Bf0f0f0f0f0f0f0Aff0f0f0Af0f0Bf0f0f0Cf0f0Aff0Gf0Bf0f0Gf0Aff0f0f0f0f0f0Bf0X0SfL00f0f0f0f0f0f0f0Aff0f0Cf0f0Bf0f0Af0Af0f0Aff0f0Af0Af0Bf0f0f0f0Af0f0Aff0f0f0Af0f0Bf0f0f0Af0f0f0Aff0f0f0Af0f0Bf0f0f0f0f0f0f0Aff0f0f0Af0f0Bf0f0f0Af0f0f0Aff0f0f0f0f0f0Bf0X0X00f0Mf0If0fC0f0FfE0Fff00fC0Eff00fC0CfK0CfG0EfG0FfE0Ff0fC0f0If0Mf0X0X0BfM0fE0fE0ff0fB0fB0ff0ff00ff0f0ff00ff0fA00ff0ff00fA0fB0Af0AfB0fA0f0Cf0fA0f00f0f0Af0f00f0fA0f0Cf0fA0fB0Af0AfB0fB00f0f00fB0fA00f0f0f00fA0ff00fA0fA00ff0ff0fB0fB0ff0fM0OfM0fE0fE0fE0fE0fA0f0Cf0fA0fB0EfB0fA00ff0CfA0fA00ff0CfA0f0Kf0fA0GfA0fA0GfA0fB0EfB0fA0f0Cf0fA0fE0fE0fE0fE0fM0OfM0fM0fM0fD0BfC0fC00ff00fB0fC00ff00fB0fG00fB0fF00fC0fE00fD0fE00fD0fM0fE00fD0fE00fD0fM0fM0OfM0fM0fA0FfB0ff0HfA0ff0AfB0AfA0ff0AfB0AfA0fA0FfB0fA0FfB0ff0AfB0AfA0ff0AfB0AfA0ff0HfA0fA0FfB0fM0fM0fM0OfM0fM0ff0HfA0ff0HfA0fG0AfA0fG0AfA0fF0AfB0fF0AfB0fE0AfC0fE0AfC0fD0AfD0fD0AfD0fM0fM0fM0OfM0fM0fA0FfB0ff0GfB0ff0AfH0ff0AfH0ff0GfB0ff0HfA0ff0AfB0AfA0ff0AfB0AfA0ff0HfA0fA0FfB0fM0fM0fM0OfM0fM0ff0HfA0ff0HfA0ff0AfH0ff0AfH0ff0GfB0ff0HfA0fG0AfA0fG0AfA0ff0HfA0ff0GfB0fM0fM0fM0OfM0fM0fB0Af0AfB0fB0Af0AfB0fA0Aff0AfB0fA0Aff0AfB0ff0HfA0ff0HfA0fF0AfB0fF0AfB0fF0AfB0fF0AfB0fM0fM0fM0OfM0fM0ff0GfB0ff0HfA0fG0AfA0fG0AfA0fC0DfB0fC0DfB0fG0AfA0fG0AfA0ff0HfA0ff0GfB0fM0fM0fM0OfM0fM0fA0FfB0ff0HfA0ff0AfB0AfA0fG0AfA0fE0BfB0fC0CfC0fA0CfE0ff0BfG0ff0HfA0ff0HfA0fM0fM0fM0OfM0fM0fE00fD0fD0AfD0fC0BfD0fB0CfD0fD0AfD0fD0AfD0fD0AfD0fD0AfD0fB0EfB0fB0EfB0fM0fM0fM0OfM0fM0fM0fM0fM0fM0fM0fM0fM0fM0fM0fM0fM0fM0fM0O',
    button: '8W7U87U87U87U87H0C7F87F00bC007D87E0bG07C87D0bI07B87C0bK07A87C0bA00bA00bA07A87B0bB00bA00bB07787B0bM07787B0bM07787B0bM07787B0bA0bE0bA07787C0bA0bC0bA07A87C0bB0CbB07A87D0bI07B87E0bG07C87F00bC007D87H0C7F87U87UfU7fT78ff7R88ff7R88ff7F0C7E88ff7D00bC007C88ff7C0bG07B88ff7B0bI07A88ff7A0bK07788ff7A0bb0Gbb07788ff770bb0Cb0Cbb0788ff770b0b0Bb0Bb0b0788ff7700bb300bA003bb00788ff770bM0788ff770bM0788ff7A0bA0bC0bA07788ff7A0bB0CbB07788ff7B0bI07A88ff7C0bG07B88ff7D00bC007C88ff7F0C7E88ff7R88f78T78UfU7fT78ff7R88ff7R88ff7F0C7E88ff7D00bC007C88ff7C0bG07B88ff7B0bI07A88ff7A0bb0b0bA0b0bb07788ff7A0bA0bC0bA07788ff770bA0b0bA0b0bA0788ff770bM0788ff770bM0788ff770bM0788ff770bC0CbC0788ff7A0bA0bC0bA07788ff7A0bb0bE0bb07788ff7B0bI07A88ff7C0bG07B88ff7D00bC007C88ff7F0C7E88ff7R88f78T78UfU7fT78ff7R88ff7R88ff7F0C7E88ff7D00bC007C88ff7C0bG07B88ff7B0bI07A88ff7A0bb303bA303bb07788ff7A0bb0AbA0Abb07788ff770bA303bA303bA0788ff770bM0788ff770bM0788ff770bD0AbD0788ff770bC30b03bC0788ff7A0bB0bA0bB07788ff7A0bB30b03bB07788ff7B0bB0AbB07A88ff7C0bG07B88ff7D00bC007C88ff7F0C7E88ff7R88f78T78UfU7fT78ff7R88ff7R88ff7F0C7E88ff7D00bC007C88ff7C0bG07B88ff7B0bI07A88ff7A0bK07788ff7A0bA00bA00bA07788ff770bB00bA00bB0788ff770bM07788ff770bM0788ff770bM0788ff770bA0bE0bA0788ff7A0bA0bC0bA07788ff7A0bB0CbB07788ff7B0bI07A88ff7C0bG07B88ff7D00bC007C88ff7F0C7E88ff7R88f78T78U',
    buttonbw: '0Xf0f0f0f0f0f0f0f0f0f0f00f0f0f0f0f0f0f0f0f0f0f0f00f0f0f0f0f0f0f0f0f0f0f00f0f0f0f0f0f0f0f0f0f0f0f00f0f0f0f0f0Cf0f0f0f00f0f0f0f0AfC0Af0f0f00f0f0f00fG00f0f00f0f0f00fI00f0f00f0f00fK00f00f0f0f0fA00fA00fA0f0f00f0f0fB00fA00fB0f00f0f00fM00f00f0f0fM0f00f0f00fM00f00f0f0fA0fE0fA0f00f0f0f0fA0fC0fA0f0f00f0f00fB0CfB00f00f0f0f00fI00f0f00f0f0f00fG00f0f00f0f0f0f0AfC0Af0f0f00f0f0f0f0f0Cf0f0f0f00f0f0f0f0f0f0f0f0f0f0f0f00f0f0f0f0f0f0f0f0f0f0f0XfT00f0f0f0f0f0f0f0f0f0f0f0Aff0f0f0f0f0f0f0f0f0f0Bf0f0f0f0f0Cf0f0f0f0Aff0f0f0AfC0Af0f0Bf0f0f00fG00f0f0Aff0f00fI00f0Bf0f00fK00f0Aff0f0ff0Gff0f0Bf0f0ff0Cf0Cff0f0Aff00f0f0Bf0Bf0f0Cf0f00ff0AfA0Aff00f0Aff00fM0Cf0f0fM0f0Aff0f0fA0fC0fA0f0Bf0f00fB0CfB00f0Aff0f00fI00f0Bf0f0f00fG00f0f0Aff0f0f0AfC0Af0f0Bf0f0f0f0f0Cf0f0f0f0Aff0f0f0f0f0f0f0f0f0f0Bf0X0X0QfT00f0f0f0f0f0f0f0f0f0f0f0Aff0f0f0f0f0f0f0f0f0f0Bf0f0f0f0f0Cf0f0f0f0Aff0f0f0AfC0Af0f0Bf0f0f00fG00f0f0Aff0f00fI00f0Bf0f00ff0f0fA0f0ff00f0Aff0f0fA0fC0fA0f0Bf0f0fA0f0fA0f0fA0f0Aff00fM0Cf0f0fM0f0Aff00fM0Cf0f0fC0CfC0f0Aff0f0fA0fC0fA0f0Bf0f00ff0fE0ff00f0Aff0f00fI00f0Bf0f0f00fG00f0f0Aff0f0f0AfC0Af0f0Bf0f0f0f0f0Cf0f0f0f0Aff0f0f0f0f0f0f0f0f0f0Bf0X0X0QfT00f0f0f0f0f0f0f0f0f0f0f0Aff0f0f0f0f0f0f0f0f0f0Bf0f0f0f0f0Cf0f0f0f0Aff0f0f0AfC0Af0f0Bf0f0f00fG00f0f0Aff0f00fI00f0Bf0f00ff0AfA0Aff00f0Aff0f0ff0AfA0Aff0f0Bf0f0fA0AfA0AfA0f0Aff00fM0Cf0f0fM0f0Aff00fD0AfD0Cf0f0fC00f00fC0f0Aff0f0fB0fA0fB0f0Bf0f00fB00f00fB00f0Aff0f00fB0AfB00f0Bf0f0f00fG00f0f0Aff0f0f0AfC0Af0f0Bf0f0f0f0f0Cf0f0f0f0Aff0f0f0f0f0f0f0f0f0f0Bf0X0X0Of0fT00f0f0f0f0f0f0f0f0f0f0f0Aff0f0f0f0f0f0f0f0f0f0Bf0f0f0f0f0Cf0f0f0f0Aff0f0f0AfC0Af0f0Bf0f0f00fG00f0f0Aff0f00fI00f0Bf0f00fK00f0Aff0f0fA00fA00fA0f0Bf0f0fB00fA00fB0f0Aff00fM0Cf0f0fM0f0Aff00fM0Cf0f0fA0fE0fA0f0Aff0f0fA0fC0fA0f0Bf0f00fB0CfB00f0Aff0f00fI00f0Bf0f0f00fG00f0f0Aff0f0f0AfC0Af0f0Bf0f0f0f0f0Cf0f0f0f0Aff0f0f0f0f0f0f0f0f0f0Bf0Tf0U',
    led: '0N10101010B100101010010A1001010010A1010C1010A10E10A1010C1010A10E10A1010C1010A10E10A109E010A9G0A109E010A10E10A1010C1010A10E10A1010C1010A10E10A1010C1010A1001010010A100101010010B10101010X0D10101010B100101010010A1001010010A1010C1010A10E10A1010C1010A10E10A1010C1010A10E10A100101010010B10101010B100101010010A10E10A1010C1010A10E10A1010C1010A10E10A1010C1010A1001010010A100101010010B10101010X0C9G0A909E09009909C099009A0C9A009A0C9A009A0C9A009A0C9A009A0C9A00990E9900909E090A9G0A109E090A10E99001010C9A0A10D9A001010C9A0A10D9A001010C9A0A109C09900109E090A9G0X0B9G0A909E09009909C099009A0C9A009A0C9A009A0C9A009A0C9A009A0C9A00990E9900909E090A9G0A909E0900990E99009A0C9A009A0C9A009A0C9A009A0C9A009A0C9A009909C09900909E090A9G0X0B9G0A109E090A109C099001010C9A0A10D9A001010C9A0A10D9A001010C9A0A10E9900100101010090B10101010B100101010090A10E99001010C9A0A10D9A001010C9A0A10D9A001010C9A0A100101009900100101010090B10101010X0C9G0A909E01009909C010A9A0C101009A0D10A9A0C101009A0D10A9A0C10100990E10A909E010A9G0A909E0900990E99009A0C9A009A0C9A009A0C9A009A0C9A009A0C9A009909C09900909E090A9G0X0B9G0A909E01009909C010A9A0C101009A0D10A9A0C101009A0D10A9A0C10100990E10A909E010A9G0A109E090A10E99001010C9A0A10D9A001010C9A0A10D9A001010C9A0A109C09900109E090A9G0X0C10101010B900101010090099001010099009A0C9A009A0C9A009A0C9A009A0C9A009A0C9A00990E9900909E090A9G0A109E090A10E99001010C9A0A10D9A001010C9A0A10D9A001010C9A0A100101009900100101010090B10101010X0C9G0A109E090A109C099001010C9A0A10D9A001010C9A0A10D9A001010C9A0A10E9900109E090A9G0A109E090A10E99001010C9A0A10D9A001010C9A0A10D9A001010C9A0A109C09900109E090A9G0X0B9G0A109E090A109C099001010C9A0A10D9A001010C9A0A10D9A001010C9A0A10E9900109E090A9G0A909E0100990E10A9A0C101009A0D10A9A0C101009A0D10A9A0C101009909C010A909E010A9G0X0C10101010B100101010090A1001010099001010C9A0A10D9A001010C9A0A10D9A001010C9A0A10E9900100101010090B10101010B100101010090A10E99001010C9A0A10D9A001010C9A0A10D9A001010C9A0A100101009900100101010090B10101010X0C9G0A909E09009909C099009A0C9A009A0C9A009A0C9A009A0C9A009A0C9A00990E9900900101010090B10101010B9001010100900990E99009A0C9A009A0C9A009A0C9A009A0C9A009A0C9A009909C09900909E090A9G0M',
    ledbw: '0X0X0X0X0X0AfE0CfG0CfE0X0X0X0X0X0X0X0X0X0X0X0X0X0X0X0X0CfG0Af0fE0f00ff0fC0ff00fA0CfA00fA0CfA00fA0CfA00fA0CfA00fA0CfA00ff0Eff00f0fE0f0AfG0CfE0f0Iff0HfA0HfA0HfA0HfA0HfA0CfC0ff0BfE0f0AfG0X0BfG0Af0fE0f00ff0fC0ff00fA0CfA00fA0CfA00fA0CfA00fA0CfA00fA0CfA00ff0Eff00f0fE0f0AfG0Af0fE0f00ff0Eff00fA0CfA00fA0CfA00fA0CfA00fA0CfA00fA0CfA00ff0fC0ff00f0fE0f0AfG0X0BfG0CfE0f0CfC0ff0HfA0HfA0HfA0HfA0HfA0Iff0Jf0Wf0Iff0HfA0HfA0HfA0HfA0HfA0Iff0Jf0X0NfG0Af0fE0Bff0fC0CfA0HfA0HfA0HfA0HfA0Hff0If0fE0CfG0Af0fE0f00ff0Eff00fA0CfA00fA0CfA00fA0CfA00fA0CfA00fA0CfA00ff0fC0ff00f0fE0f0AfG0X0BfG0Af0fE0Bff0fC0CfA0HfA0HfA0HfA0HfA0Hff0If0fE0CfG0CfE0f0Iff0HfA0HfA0HfA0HfA0HfA0CfC0ff0BfE0f0AfG0X0Nf0Gf00ff0Eff00fA0CfA00fA0CfA00fA0CfA00fA0CfA00fA0CfA00ff0Eff00f0fE0f0AfG0CfE0f0Iff0HfA0HfA0HfA0HfA0HfA0Iff0Jf0X0NfG0CfE0f0CfC0ff0HfA0HfA0HfA0HfA0HfA0Iff0BfE0f0AfG0CfE0f0Iff0HfA0HfA0HfA0HfA0HfA0CfC0ff0BfE0f0AfG0X0BfG0CfE0f0CfC0ff0HfA0HfA0HfA0HfA0HfA0Iff0BfE0f0AfG0Af0fE0Bff0IfA0HfA0HfA0HfA0HfA0Hff0fC0Cf0fE0CfG0X0Xf0Iff0HfA0HfA0HfA0HfA0HfA0Iff0Jf0Wf0Iff0HfA0HfA0HfA0HfA0HfA0Iff0Jf0X0NfG0Af0fE0f00ff0fC0ff00fA0CfA00fA0CfA00fA0CfA00fA0CfA00fA0CfA00ff0Eff00f0Gf0Mf0Gf00ff0Eff00fA0CfA00fA0CfA00fA0CfA00fA0CfA00fA0CfA00ff0fC0ff00f0fE0f0AfG0M'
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

    var blocksSheet = G.spriteFromRle(16, 256, isColor ? WINMINE_BMPS.blocks : WINMINE_BMPS.blocksbw);
    var buttonSheet = G.spriteFromRle(24, 120, isColor ? WINMINE_BMPS.button : WINMINE_BMPS.buttonbw);
    var ledSheet = G.spriteFromRle(13, 276, isColor ? WINMINE_BMPS.led : WINMINE_BMPS.ledbw);

    function sliceSprite(sheet, w, h, idx) {
      var c = G.makeCanvas(w, h);
      c.getContext('2d').drawImage(sheet, 0, idx * h, w, h, 0, 0, w, h);
      return c;
    }

    function sliceFace(idx) {
      var c = G.makeCanvas(26, 26);
      var fctx = c.getContext('2d');
      fctx.fillStyle = isColor ? '#808080' : '#000000';
      fctx.fillRect(0, 0, 26, 26);
      fctx.drawImage(buttonSheet, 0, idx * 24, 24, 24, 1, 1, 24, 24);
      return c;
    }

    set.cells.covered = sliceSprite(blocksSheet, 16, 16, 0);
    set.cells.flag = sliceSprite(blocksSheet, 16, 16, 1);
    set.cells.question = sliceSprite(blocksSheet, 16, 16, 2);
    set.cells.exploded = sliceSprite(blocksSheet, 16, 16, 3);
    set.cells.wrongFlag = sliceSprite(blocksSheet, 16, 16, 4);
    set.cells.mine = sliceSprite(blocksSheet, 16, 16, 5);
    set.cells.questionDown = sliceSprite(blocksSheet, 16, 16, 6);
    set.cells.empty = sliceSprite(blocksSheet, 16, 16, 15);
    for (var n = 1; n <= 8; n++) {
      set.cells['n' + n] = sliceSprite(blocksSheet, 16, 16, 15 - n);
    }

    set.leds['-'] = sliceSprite(ledSheet, 13, 23, 0);
    set.leds[' '] = sliceSprite(ledSheet, 13, 23, 1);
    for (var d = 0; d <= 9; d++) {
      set.leds[String(d)] = sliceSprite(ledSheet, 13, 23, 11 - d);
    }

    set.faces.smilePressed = sliceFace(0);
    set.faces.cool = sliceFace(1);
    set.faces.dead = sliceFace(2);
    set.faces.oooh = sliceFace(3);
    set.faces.smile = sliceFace(4);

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
            tileSpr = cell.state === 3 ? spr.cells.question : spr.cells.covered;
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
