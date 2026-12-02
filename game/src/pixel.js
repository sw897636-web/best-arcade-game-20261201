// Ember Beacon — pixel-art kit. One job: the retro look. A 5x7 bitmap font drawn
// in-canvas (no webfonts, no external assets), hand-drawn pixel sprites for every
// wisp type, chunky shape plotters, and a dithered night-sky backdrop. Everything
// here works in the low-resolution buffer (320x200); the game upscales it 4x.
'use strict';

var BeaconPixel = (function () {
  var BW = 320;
  var BH = 200;

  var PALETTE = {
    skyTop: '#060a24',
    skyMid: '#0a1238',
    skyLow: '#0d1a4a',
    seaLine: '#2a3f8f',
    moon: '#f4f1de',
    moonShade: '#d9d4b8',
    islandDark: '#1d2438',
    islandLight: '#2a3350',
    islandTop: '#3a4668',
    towerCream: '#e8e3d3',
    towerRed: '#d84a4a',
    towerDark: '#2a3350',
    lamp: '#ffd166',
    lampHot: '#fff3b0',
    beamCore: '#ffe696',
    beamHalo: '#ffd166',
    ring: '#ff5050',
    outline: '#101020',
    white: '#ffffff',
    hudScore: '#ffd166',
    hudWave: '#7fe7ff',
    hudChain: '#ff9a3c',
    hudDim: '#8fa3d9'
  };

  // 5x7 bitmap font. Each glyph is 7 rows of 5 bits. All game text is rendered
  // uppercase through drawText, so only capitals, digits and punctuation are needed.
  var FONT = {
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
    'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    'J': ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
    'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    'W': ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
    'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
    '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
    '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
    '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
    ',': ['00000', '00000', '00000', '00000', '00000', '01100', '01000'],
    ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
    '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
    "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
    '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
    '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
    ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
    '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
    '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
    '=': ['00000', '00000', '01110', '00000', '01110', '00000', '00000'],
    '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
    '*': ['00000', '00100', '10101', '01110', '10101', '00100', '00000']
  };

  function textWidth(text, scale) {
    return String(text).length * 6 * scale - scale;
  }

  // Draw text in the bitmap font. x, y are buffer pixels, y is the TOP of the
  // glyphs. align is 'left', 'center' or 'right' relative to x.
  function drawText(ctx, text, x, y, scale, color, align) {
    text = String(text).toUpperCase();
    var w = textWidth(text, scale);
    if (align === 'center') x -= Math.floor(w / 2);
    else if (align === 'right') x -= w;
    ctx.fillStyle = color;
    for (var i = 0; i < text.length; i++) {
      var g = FONT[text.charAt(i)] || FONT[' '];
      var cx = x + i * 6 * scale;
      for (var r = 0; r < 7; r++) {
        var row = g[r];
        for (var c = 0; c < 5; c++) {
          if (row.charAt(c) === '1') {
            ctx.fillRect(cx + c * scale, y + r * scale, scale, scale);
          }
        }
      }
    }
  }

  // Pixel sprites. Each row is a string; '.' is transparent, 'O' is the dark
  // outline, 'B' is the body colour, 'C' is the lighter core.
  var WISPS = {
    ember: {
      core: '#ffd166',
      rows: [
        '....OOO....',
        '..OOBBBBOO.',
        '.OOBBBBBBOO',
        '.OOBBCCBBBO',
        '.OBBCCCCBBO',
        'OBBCCCCCCBO',
        'OBBCCCCCCBO',
        '.OBBCCCCBBO',
        '.OOBBCCBBBO',
        '..OOBBBBOO.',
        '....OOO....'
      ]
    },
    dart: {
      core: '#e0fbff',
      rows: [
        '...O...',
        '..OBO..',
        '..OBO..',
        '.OBCBO.',
        '.OBCBO.',
        'OBCCCBO',
        'OBCCCBO',
        'OBCCCBO',
        '.OBCBO.',
        '.OBCBO.',
        '..OBO..',
        '..OBO..',
        '...O...'
      ]
    },
    bulwark: {
      core: '#e3b8ff',
      rows: [
        '....OOOOO....',
        '..OOBBBBBOO..',
        '.OBBBBBBBBBO.',
        '.OBBCCCCCCBO.',
        'OBBCCCCCCCCBO',
        'OBBCCCCCCCCBO',
        'OBBCCCCCCCCBO',
        'OBBCCCCCCCCBO',
        'OBBCCCCCCCCBO',
        '.OBBCCCCCCBO.',
        '.OBBCCCCCCBO.',
        '..OBBBBBBO..',
        '....OOOOO....'
      ]
    },
    splitter: {
      core: '#d2ffb0',
      rows: [
        '....OOO....',
        '..OOBBBOO..',
        '.OOBBBBBOO.',
        '.OBBCCCBBBO',
        '.OBCCCCCCBO',
        'OBBCCOOCCBO',
        'OBBCCOOCCBO',
        '.OBCCCCCCBO',
        '.OBBCCCBBBO',
        '..OOBBBBOO.',
        '....OOO....'
      ]
    },
    mote: {
      core: '#fff3b0',
      rows: [
        '...O...',
        '..OBO..',
        '.OBCBO.',
        'OBCCCBO',
        '.OBCBO.',
        '..OBO..',
        '...O...'
      ]
    }
  };

  // A little pixel lantern for the lives counter.
  var LANTERN = [
    '...O...',
    '..OOO..',
    '.OCCCO.',
    '.OCCCO.',
    '.OCCCO.',
    '..OOO..',
    '...O...',
    '..OOO..'
  ];

  // Draw a sprite centred on (cx, cy) in buffer pixels. colors maps each
  // sprite character to a fill colour; a missing key means transparent.
  function drawSprite(ctx, rows, cx, cy, colors) {
    var h = rows.length;
    var w = 0;
    var i, r, c;
    for (i = 0; i < h; i++) {
      if (rows[i].length > w) w = rows[i].length;
    }
    var x0 = Math.round(cx - w / 2);
    var y0 = Math.round(cy - h / 2);
    var keys = Object.keys(colors);
    for (var k = 0; k < keys.length; k++) {
      var ch = keys[k];
      ctx.fillStyle = colors[ch];
      for (r = 0; r < h; r++) {
        var row = rows[r];
        for (c = 0; c < row.length; c++) {
          if (row.charAt(c) === ch) ctx.fillRect(x0 + c, y0 + r, 1, 1);
        }
      }
    }
  }

  // Draw a sprite scaled up: each sprite pixel becomes an sx-by-sy block,
  // centred on (cx, cy) in buffer pixels. Same character map as drawSprite.
  function drawSpriteScaled(ctx, rows, cx, cy, colors, sx, sy) {
    var h = rows.length;
    var w = 0;
    var i, r, c;
    for (i = 0; i < h; i++) {
      if (rows[i].length > w) w = rows[i].length;
    }
    var x0 = Math.round(cx - (w * sx) / 2);
    var y0 = Math.round(cy - (h * sy) / 2);
    var keys = Object.keys(colors);
    for (var k = 0; k < keys.length; k++) {
      var ch = keys[k];
      ctx.fillStyle = colors[ch];
      for (r = 0; r < h; r++) {
        var row = rows[r];
        for (c = 0; c < row.length; c++) {
          if (row.charAt(c) === ch) {
            ctx.fillRect(x0 + c * sx, y0 + r * sy, sx, sy);
          }
        }
      }
    }
  }

  // Draw text with a 1-pixel outline: the outline colour in the 8 neighbours,
  // then the main colour on top. Same coordinates as drawText.
  function drawTextOutlined(ctx, text, x, y, scale, color, outline, align) {
    var ox, oy;
    for (ox = -1; ox <= 1; ox++) {
      for (oy = -1; oy <= 1; oy++) {
        if (ox === 0 && oy === 0) continue;
        drawText(ctx, text, x + ox, y + oy, scale, outline, align);
      }
    }
    drawText(ctx, text, x, y, scale, color, align);
  }

  // One pixel.
  function px(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  }

  // Filled circle, plotted as horizontal spans (chunky by construction).
  function fillCircle(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    for (var dy = -r; dy <= r; dy++) {
      var dx = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
    }
  }

  // Filled ellipse, same span trick.
  function fillEllipse(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    for (var dy = -ry; dy <= ry; dy++) {
      var dx = Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
      ctx.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
    }
  }

  // Dashed pixel circle. dash is the dash length in steps; 0 means solid.
  function plotCircle(ctx, cx, cy, r, color, dash) {
    ctx.fillStyle = color;
    var steps = Math.max(24, Math.floor(2 * Math.PI * r));
    for (var i = 0; i < steps; i++) {
      if (dash && Math.floor(i / dash) % 2 === 1) continue;
      var a = (i / steps) * Math.PI * 2;
      ctx.fillRect(
        Math.round(cx + Math.cos(a) * r),
        Math.round(cy + Math.sin(a) * r), 1, 1
      );
    }
  }

  // A 2x2 checkerboard pattern in one colour: a 50% dithered fill for glows.
  var patternCache = {};
  function ditherPattern(color) {
    if (patternCache[color]) return patternCache[color];
    var tile = document.createElement('canvas');
    tile.width = 2;
    tile.height = 2;
    var g = tile.getContext('2d');
    g.fillStyle = color;
    g.fillRect(0, 0, 1, 1);
    g.fillRect(1, 1, 1, 1);
    var pat = document.createElement('canvas').getContext('2d')
      .createPattern(tile, 'repeat');
    patternCache[color] = pat;
    return pat;
  }

  // The night sky, rendered once into a cached canvas: a vertical gradient
  // dithered with a 4x4 Bayer matrix and quantized to 17-step colour levels,
  // so the bands read as deliberate retro dithering instead of smooth chrome.
  var skyCache = null;
  var BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];
  function quant(v, th) {
    var step = 17;
    var q = Math.floor(v / step);
    var rem = (v - q * step) / step;
    if (rem > th) q += 1;
    if (q < 0) q = 0;
    if (q > 15) q = 15;
    return q * step;
  }
  function makeSky() {
    var c = document.createElement('canvas');
    c.width = BW;
    c.height = BH;
    var g = c.getContext('2d');
    var img = g.createImageData(BW, BH);
    var data = img.data;
    var stops = [[0, 6, 10, 36], [0.6, 10, 18, 56], [1, 13, 26, 74]];
    for (var y = 0; y < BH; y++) {
      var t = y / (BH - 1);
      var s = 0;
      while (s < stops.length - 2 && t > stops[s + 1][0]) s += 1;
      var a = stops[s];
      var b = stops[s + 1];
      var f = (t - a[0]) / (b[0] - a[0]);
      var r = a[1] + (b[1] - a[1]) * f;
      var gg = a[2] + (b[2] - a[2]) * f;
      var bb = a[3] + (b[3] - a[3]) * f;
      for (var x = 0; x < BW; x++) {
        var th = BAYER[y & 3][x & 3] / 16;
        var i = (y * BW + x) * 4;
        data[i] = quant(r, th);
        data[i + 1] = quant(gg, th);
        data[i + 2] = quant(bb, th);
        data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  function drawSky(ctx) {
    if (!skyCache) skyCache = makeSky();
    ctx.drawImage(skyCache, 0, 0);
  }

  return {
    BW: BW,
    BH: BH,
    PALETTE: PALETTE,
    WISPS: WISPS,
    LANTERN: LANTERN,
    textWidth: textWidth,
    drawText: drawText,
    drawTextOutlined: drawTextOutlined,
    drawSprite: drawSprite,
    drawSpriteScaled: drawSpriteScaled,
    px: px,
    fillCircle: fillCircle,
    fillEllipse: fillEllipse,
    plotCircle: plotCircle,
    ditherPattern: ditherPattern,
    drawSky: drawSky
  };
})();
