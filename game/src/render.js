// Ember Beacon — all canvas drawing, pixel-art edition. One job: paint the game.
// Every draw call here works in the low-resolution buffer (320x200, one buffer
// pixel per game pixel after the 4x upscale). Sprites are hand-drawn pixel maps,
// text is a 5x7 bitmap font, the sky is a Bayer-dithered gradient, and the beam
// is a chunky dithered bar. The game logic still lives in 960x600 coordinates;
// this file is the only place that converts (divide by 3, snap to whole pixels).
'use strict';

var BeaconRender = (function () {
  var P = BeaconPixel.PALETTE;
  var BW = BeaconPixel.BW;
  var BH = BeaconPixel.BH;
  var CX = 160;
  var CY = 100;
  var LAMP_X = 160;
  var LAMP_Y = 76;

  function drawBackground(ctx, t) {
    BeaconPixel.drawSky(ctx);

    // Stars, twinkling one pixel at a time — kept dim so wisps win the eye.
    ctx.fillStyle = '#ffffff';
    for (var i = 0; i < 55; i++) {
      var sx = Math.round(((i * 137.5) % 960) / 3);
      var sy = Math.round(((i * 89.3) % 330) / 3);
      var tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.globalAlpha = tw * 0.5;
      ctx.fillRect(sx, sy, 1, 1);
    }
    ctx.globalAlpha = 1;

    // The moon, small and dimmed: it must never outshine the nearest threat.
    ctx.globalAlpha = 0.6;
    BeaconPixel.fillCircle(ctx, 288, 30, 7, P.moonShade);
    BeaconPixel.fillCircle(ctx, 286, 28, 2, P.moonShade);
    ctx.globalAlpha = 1;

    // Slow wave dashes on the sea.
    ctx.fillStyle = P.seaLine;
    ctx.globalAlpha = 0.5;
    for (var r = 0; r < 4; r++) {
      var baseY = 143 + r * 14;
      for (var bx = 0; bx < BW; bx += 3) {
        var y = baseY + Math.round(Math.sin(bx * 0.06 + t * 0.9 + r * 1.7) * 2);
        ctx.fillRect(bx, y, 2, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawIsland(ctx) {
    // Rocky island under the lighthouse, two chunky layers.
    BeaconPixel.fillEllipse(ctx, CX, 109, 40, 15, P.islandDark);
    BeaconPixel.fillEllipse(ctx, CX, 106, 32, 11, P.islandLight);
    BeaconPixel.px(ctx, 140, 98, P.islandTop);
    BeaconPixel.px(ctx, 141, 97, P.islandTop);
    BeaconPixel.px(ctx, 180, 98, P.islandTop);
    BeaconPixel.px(ctx, 179, 97, P.islandTop);
    // The danger ring: the line a wisp must not cross. Dashed so it reads as a boundary.
    BeaconPixel.plotCircle(ctx, CX, CY, 50, P.ring, 4);
  }

  function drawLighthouse(ctx) {
    // Dithered warm glow behind the lamp, wide then tight.
    ctx.fillStyle = BeaconPixel.ditherPattern(P.lamp);
    for (var dy = -13; dy <= 13; dy++) {
      var dx = Math.floor(Math.sqrt(13 * 13 - dy * dy));
      ctx.fillRect(LAMP_X - dx, LAMP_Y + dy, dx * 2 + 1, 1);
    }
    ctx.fillStyle = BeaconPixel.ditherPattern(P.lampHot);
    for (var dy2 = -6; dy2 <= 6; dy2++) {
      var dx2 = Math.floor(Math.sqrt(6 * 6 - dy2 * dy2));
      ctx.fillRect(LAMP_X - dx2, LAMP_Y + dy2, dx2 * 2 + 1, 1);
    }
    // Tower: striped, dark outline, slightly narrower at the top.
    for (var y = 79; y <= 99; y++) {
      var x0 = y <= 81 ? 157 : 156;
      var w = y <= 81 ? 7 : 9;
      var stripe = (y >= 83 && y <= 86) || (y >= 92 && y <= 95);
      for (var x = x0; x < x0 + w; x++) {
        if (x === x0 || x === x0 + w - 1) ctx.fillStyle = P.towerDark;
        else if (stripe) ctx.fillStyle = P.towerRed;
        else ctx.fillStyle = P.towerCream;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Lamp room: dark frame, hot lamp inside.
    ctx.fillStyle = P.towerDark;
    ctx.fillRect(154, 74, 13, 1);
    ctx.fillRect(154, 78, 13, 1);
    ctx.fillRect(154, 75, 1, 3);
    ctx.fillRect(166, 75, 1, 3);
    ctx.fillStyle = P.lamp;
    ctx.fillRect(155, 75, 11, 3);
    ctx.fillStyle = P.lampHot;
    ctx.fillRect(158, 75, 5, 3);
    // Roof cap, stepped like stacked pixels.
    ctx.fillStyle = P.towerDark;
    ctx.fillRect(154, 73, 13, 1);
    ctx.fillRect(155, 72, 11, 1);
    ctx.fillRect(156, 71, 9, 1);
    ctx.fillRect(157, 70, 7, 1);
    ctx.fillRect(159, 69, 3, 1);
  }

  function drawBeam(ctx, state) {
    if (!state.beamFiring) return;
    var angle = state.beamAngle;
    var len = Math.round(BeaconConfig.BEAM_LENGTH / 3);
    ctx.save();
    ctx.translate(LAMP_X, LAMP_Y);
    ctx.rotate(angle);
    // Wide dithered halo, bright chunky core, white-hot centre line.
    ctx.fillStyle = BeaconPixel.ditherPattern(P.beamHalo);
    ctx.fillRect(0, -5, len, 11);
    ctx.fillStyle = P.beamCore;
    ctx.fillRect(0, -2, len, 5);
    ctx.fillStyle = P.lampHot;
    ctx.fillRect(0, -1, len, 2);
    ctx.restore();
  }

  function drawWisp(ctx, w) {
    // Game coordinates in, buffer pixels out; snap to whole pixels so the
    // sprite never straddles a pixel and stays crisp after the upscale.
    // Sprites are drawn 2x: at contact-sheet scale the old 1x wisps were
    // unreadable pale dots lost against the starfield.
    var bx = Math.round(w.x / 3);
    var by = Math.round(w.y / 3);
    var spr = BeaconPixel.WISPS[w.type] || BeaconPixel.WISPS.ember;
    var flash = w.flash > 0;
    var scale = 2;
    var halfW = 0;
    for (var ri = 0; ri < spr.rows.length; ri++) {
      if (spr.rows[ri].length > halfW) halfW = spr.rows[ri].length;
    }
    halfW = Math.round((halfW * scale) / 2);

    // Glow halo so the wisp pops against the starfield and dithered sky.
    ctx.globalAlpha = flash ? 0.5 : 0.32;
    BeaconPixel.fillCircle(ctx, bx, by, halfW + 3, w.color);
    ctx.globalAlpha = 1;

    // Wisps near the red ring pulse a white dashed halo: the threat reads
    // before it breaches.
    var dLight = Math.hypot(w.x - BeaconConfig.LIGHTHOUSE_X,
      w.y - BeaconConfig.LIGHTHOUSE_Y);
    if (dLight < BeaconConfig.DANGER_RADIUS + 60) {
      var pulse = Math.round(2 + 2 * Math.sin(Date.now() / 180));
      BeaconPixel.plotCircle(ctx, bx, by, halfW + 3 + pulse, '#ffffff', 2);
    }

    BeaconPixel.drawSpriteScaled(ctx, spr.rows, bx, by, {
      O: flash ? '#ffffff' : P.outline,
      B: flash ? '#ffffff' : w.color,
      C: flash ? '#ffffff' : spr.core
    }, scale, scale);
    // White-hot centre block, so every type reads at thumbnail scale.
    if (!flash) {
      var cw = w.type === 'bulwark' ? 3 : 2;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - Math.floor(cw / 2), by - Math.floor(cw / 2), cw, cw);
    }
    // Bulwarks show their remaining armour as lit dots around the sprite.
    if (w.maxHits > 1) {
      var n = 12;
      var lit = Math.round(n * (w.hits / w.maxHits));
      var rr = halfW + 3;
      for (var i = 0; i < lit; i++) {
        var a = (i / n) * Math.PI * 2 - Math.PI / 2;
        BeaconPixel.px(
          ctx,
          Math.round(bx + Math.cos(a) * rr),
          Math.round(by + Math.sin(a) * rr),
          '#ffffff'
        );
      }
    }
    // Eyes, looking toward the lighthouse.
    var ex = CX - bx;
    var ey = CY - by;
    var d = Math.hypot(ex, ey) || 1;
    var ox = Math.round((ex / d) * 4);
    var oy = Math.round((ey / d) * 4);
    BeaconPixel.px(ctx, bx + ox - 4, by + oy, P.outline);
    BeaconPixel.px(ctx, bx + ox + 4, by + oy, P.outline);
  }

  function drawHud(ctx, state) {
    // Score, dead centre at the top.
    BeaconPixel.drawText(ctx, 'SCORE ' + state.score, CX, 6, 2, P.hudScore, 'center');

    // Lives: little pixel lanterns in the top-left corner.
    BeaconPixel.drawText(ctx, 'LIVES', 5, 8, 1, P.white, 'left');
    for (var i = 0; i < state.lives; i++) {
      BeaconPixel.drawSprite(ctx, BeaconPixel.LANTERN, 42 + i * 10, 12, {
        O: P.towerDark,
        C: P.lamp
      });
    }

    // Wave number, top-right corner.
    BeaconPixel.drawText(ctx, 'WAVE ' + state.wave, BW - 5, 8, 1, P.hudWave, 'right');

    // Chain multiplier, under the score when it is live.
    if (state.chain > 1) {
      BeaconPixel.drawText(ctx, 'CHAIN x' + state.chain, CX, 24, 1, P.hudChain, 'center');
    }

    // Heat gauge, bottom centre on its own row: 22 chunky segments, red when
    // it locks out. Label above the bar, controls line well below it.
    var segs = 22;
    var lit = Math.round(segs * Math.min(1, state.heat / 100));
    var gx = 127;
    var gy = 177;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(gx - 1, gy - 1, 68, 6);
    for (var s = 0; s < segs; s++) {
      if (s < lit) {
        ctx.fillStyle = state.overheated ? '#ff4040'
          : (state.heat > 75 ? '#ff9a3c' : '#ffd166');
        ctx.fillRect(gx + s * 3, gy, 2, 4);
      }
    }
    BeaconPixel.drawText(
      ctx,
      state.overheated ? 'OVERHEATED - WAIT' : 'BEAM HEAT',
      CX, 168, 1, P.white, 'center'
    );

    // Controls reminder, bottom-left, shortened so it never meets the gauge.
    BeaconPixel.drawText(
      ctx, 'MOUSE AIM - HOLD CLICK TO FIRE', 4, 190, 1,
      'rgba(255,255,255,0.55)', 'left'
    );
  }

  function drawBanner(ctx, text, subtext) {
    ctx.fillStyle = 'rgba(6,10,36,0.72)';
    ctx.fillRect(0, 78, BW, 44);
    BeaconPixel.drawText(ctx, text, CX, 86, 2, P.hudScore, 'center');
    if (subtext) {
      BeaconPixel.drawText(ctx, subtext, CX, 106, 1, P.white, 'center');
    }
  }

  function drawTitle(ctx, state, t) {
    drawBackground(ctx, t);
    drawIsland(ctx);
    drawLighthouse(ctx);
    // Dark plate behind the bottom text block so the taglines and
    // instructions read over the sea instead of over the lamp glow.
    ctx.fillStyle = 'rgba(6,10,36,0.72)';
    ctx.fillRect(0, 124, BW, 72);
    // A couple of idle wisps drifting past at the sides, clear of all text,
    // so the title already looks alive.
    var w1 = {
      x: 90 + Math.sin(t * 0.4) * 15, y: 180, radius: 13,
      color: '#ff9a3c', flash: 0, maxHits: 1, hits: 1
    };
    var w2 = {
      x: 870 + Math.cos(t * 0.3) * 15, y: 180, radius: 9,
      color: '#7fe7ff', flash: 0, maxHits: 1, hits: 1
    };
    drawWisp(ctx, w1);
    drawWisp(ctx, w2);

    BeaconPixel.drawText(ctx, 'EMBER BEACON', CX, 22, 3, P.hudScore, 'center');
    if (state.best > 0) {
      BeaconPixel.drawText(ctx, 'BEST SCORE ' + state.best, CX, 48, 1, P.hudScore, 'center');
    }
    BeaconPixel.drawText(ctx, 'KEEP THE LIGHT ALIVE.', CX, 128, 1, P.white, 'center');
    BeaconPixel.drawText(
      ctx, 'ZAP THE GLOOM BEFORE IT REACHES THE TOWER.', CX, 138, 1, P.white, 'center'
    );
    BeaconPixel.drawText(
      ctx, 'MOUSE AIMS THE BEAM - HOLD CLICK OR SPACE TO FIRE', CX, 148, 1,
      P.hudWave, 'center'
    );
    BeaconPixel.drawText(
      ctx, 'KILLS NEAR THE TOWER PAY DOUBLE.', CX, 158, 1, P.hudWave, 'center'
    );
    BeaconPixel.drawText(ctx, 'CHAIN KILLS TO MULTIPLY.', CX, 168, 1, P.hudWave, 'center');
    if (Math.floor(t * 2) % 2 === 0) {
      BeaconPixel.drawText(ctx, 'CLICK OR PRESS ENTER TO START', CX, 184, 1, P.white, 'center');
    }
  }

  function drawGameOver(ctx, state) {
    // Hide the HUD footer (heat gauge + controls line) under a solid strip.
    ctx.fillStyle = '#0a1238';
    ctx.fillRect(0, 168, BW, 32);
    // Solid dark plate behind the text so it reads cleanly, never over the
    // lighthouse tower or the red ring.
    ctx.fillStyle = '#060a24';
    ctx.fillRect(8, 44, 304, 118);
    ctx.fillStyle = '#2a3f8f';
    ctx.fillRect(8, 44, 304, 1);
    ctx.fillRect(8, 161, 304, 1);
    ctx.fillRect(8, 44, 1, 118);
    ctx.fillRect(311, 44, 1, 118);
    BeaconPixel.drawText(ctx, 'THE LIGHT WENT OUT', CX, 52, 2, P.hudScore, 'center');
    BeaconPixel.drawText(ctx, 'FINAL SCORE  ' + state.score, CX, 80, 1, P.white, 'center');
    BeaconPixel.drawText(
      ctx, 'WAVES SURVIVED  ' + (state.wave - 1), CX, 92, 1, P.white, 'center'
    );
    BeaconPixel.drawText(ctx, 'WISPS ZAPPED  ' + state.kills, CX, 104, 1, P.white, 'center');
    if (state.score >= state.best && state.score > 0) {
      BeaconPixel.drawText(ctx, 'NEW BEST!', CX, 120, 2, P.hudChain, 'center');
    } else {
      BeaconPixel.drawText(ctx, 'BEST  ' + state.best, CX, 122, 1, P.hudScore, 'center');
    }
    BeaconPixel.drawText(
      ctx, 'PRESS R TO PLAY AGAIN - INSTANTLY', CX, 140, 1, P.white, 'center'
    );
    BeaconPixel.drawText(
      ctx, 'THE GLOOM ALWAYS COMES BACK. SO DOES THE KEEPER.', CX, 152, 1,
      'rgba(255,255,255,0.6)', 'center'
    );
  }

  return {
    drawBackground: drawBackground,
    drawIsland: drawIsland,
    drawLighthouse: drawLighthouse,
    drawBeam: drawBeam,
    drawWisp: drawWisp,
    drawHud: drawHud,
    drawBanner: drawBanner,
    drawTitle: drawTitle,
    drawGameOver: drawGameOver
  };
})();
