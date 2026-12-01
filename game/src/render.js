// Ember Beacon — all canvas drawing. One job: paint the game. The night sea, the rocky
// island, the lighthouse and its sweeping beam, the wisps, and the arcade HUD: score at
// the top, lives in a corner, the wave number, and the heat gauge.
'use strict';

var BeaconRender = (function () {
  var W = BeaconConfig.WIDTH;
  var H = BeaconConfig.HEIGHT;
  var CX = BeaconConfig.LIGHTHOUSE_X;
  var CY = BeaconConfig.LIGHTHOUSE_Y;

  function drawBackground(ctx, t) {
    // Deep night sea with a slow vertical gradient.
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#060a24');
    g.addColorStop(0.6, '#0a1238');
    g.addColorStop(1, '#0d1a4a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (var i = 0; i < 70; i++) {
      var sx = (i * 137.5) % W;
      var sy = (i * 89.3) % (H * 0.55);
      var tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // The moon, high and out of the way.
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(860, 70, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9d4b8';
    ctx.beginPath();
    ctx.arc(852, 64, 6, 0, Math.PI * 2);
    ctx.arc(868, 78, 4, 0, Math.PI * 2);
    ctx.fill();

    // Slow wave lines on the sea.
    ctx.strokeStyle = 'rgba(90,140,255,0.18)';
    ctx.lineWidth = 2;
    for (var r = 0; r < 4; r++) {
      ctx.beginPath();
      var baseY = 430 + r * 42;
      for (var x = 0; x <= W; x += 16) {
        var y = baseY + Math.sin(x * 0.02 + t * 0.9 + r * 1.7) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function drawIsland(ctx) {
    // Rocky island under the lighthouse.
    ctx.fillStyle = '#1d2438';
    ctx.beginPath();
    ctx.ellipse(CX, CY + 26, 120, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a3350';
    ctx.beginPath();
    ctx.ellipse(CX, CY + 18, 96, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // The danger ring: the line a wisp must not cross. Dashed so it reads as a boundary.
    ctx.strokeStyle = 'rgba(255,90,90,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(CX, CY, BeaconConfig.DANGER_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawLighthouse(ctx) {
    // Tower: striped, with a glowing lamp room on top.
    ctx.fillStyle = '#e8e3d3';
    ctx.fillRect(CX - 13, CY - 66, 26, 66);
    ctx.fillStyle = '#d84a4a';
    ctx.fillRect(CX - 13, CY - 52, 26, 12);
    ctx.fillRect(CX - 13, CY - 26, 26, 12);
    ctx.fillStyle = '#2a3350';
    ctx.fillRect(CX - 16, CY - 78, 32, 12);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(CX, CY - 72, 9, 0, Math.PI * 2);
    ctx.fill();
    // Warm glow around the lamp.
    var glow = ctx.createRadialGradient(CX, CY - 72, 4, CX, CY - 72, 60);
    glow.addColorStop(0, 'rgba(255,209,102,0.55)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(CX, CY - 72, 60, 0, Math.PI * 2);
    ctx.fill();
    // Roof cap.
    ctx.fillStyle = '#2a3350';
    ctx.beginPath();
    ctx.moveTo(CX - 18, CY - 78);
    ctx.lineTo(CX, CY - 94);
    ctx.lineTo(CX + 18, CY - 78);
    ctx.closePath();
    ctx.fill();
  }

  function drawBeam(ctx, state) {
    if (!state.beamFiring) return;
    var angle = state.beamAngle;
    var baseY = CY - BeaconConfig.LAMP_DY;
    var tipX = CX + Math.cos(angle) * BeaconConfig.BEAM_LENGTH;
    var tipY = baseY + Math.sin(angle) * BeaconConfig.BEAM_LENGTH;
    // Wide soft halo, then the bright core.
    ctx.strokeStyle = 'rgba(255,209,102,0.25)';
    ctx.lineWidth = BeaconConfig.BEAM_WIDTH * 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(CX, baseY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,150,0.95)';
    ctx.lineWidth = BeaconConfig.BEAM_WIDTH;
    ctx.beginPath();
    ctx.moveTo(CX, baseY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }

  function drawWisp(ctx, w) {
    // Body: a glowing blob with a darker core and two eyes that face the light.
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = w.color;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = w.flash > 0 ? '#ffffff' : w.color;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.fill();
    // Bulwarks show their remaining armour as an outer ring.
    if (w.maxHits > 1) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius + 4, 0, Math.PI * 2 * (w.hits / w.maxHits));
      ctx.stroke();
    }
    // Eyes, looking toward the lighthouse.
    var ex = (CX - w.x) / Math.hypot(CX - w.x, CY - w.y);
    var ey = (CY - w.y) / Math.hypot(CX - w.x, CY - w.y);
    ctx.fillStyle = '#101020';
    ctx.beginPath();
    ctx.arc(w.x + ex * 4 - 4, w.y + ey * 4 - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(w.x + ex * 4 + 4, w.y + ey * 4 - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHud(ctx, state) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Score, dead centre at the top.
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SCORE ' + state.score, W / 2, 38);

    // Lives: little lanterns in the top-left corner.
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('LIVES', 16, 30);
    for (var i = 0; i < state.lives; i++) {
      var lx = 82 + i * 26;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(lx, 24, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a3350';
      ctx.fillRect(lx - 3, 14, 6, 4);
    }

    // Wave number, top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7fe7ff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('WAVE ' + state.wave, W - 16, 32);

    // Chain multiplier, under the score when it is live.
    if (state.chain > 1) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff9a3c';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('CHAIN x' + state.chain, W / 2, 62);
    }

    // Heat gauge, bottom centre: firing fills it, red when it is about to lock out.
    var gw = 220;
    var gx = (W - gw) / 2;
    var gy = H - 26;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(gx, gy, gw, 12);
    var heatFrac = state.heat / 100;
    ctx.fillStyle = state.overheated ? '#ff4040' : (heatFrac > 0.75 ? '#ff9a3c' : '#ffd166');
    ctx.fillRect(gx, gy, gw * heatFrac, 12);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(gx, gy, gw, 12);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px monospace';
    ctx.fillText(state.overheated ? 'OVERHEATED — WAIT' : 'BEAM HEAT', W / 2, gy - 6);

    // Controls reminder, bottom-left, small.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '12px monospace';
    ctx.fillText('MOUSE aim + hold to fire   SPACE fire   M mute', 12, H - 12);
  }

  function drawBanner(ctx, text, subtext) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,10,36,0.72)';
    ctx.fillRect(0, H / 2 - 74, W, 148);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 44px monospace';
    ctx.fillText(text, W / 2, H / 2 - 8);
    if (subtext) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '18px monospace';
      ctx.fillText(subtext, W / 2, H / 2 + 30);
    }
  }

  function drawTitle(ctx, state, t) {
    drawBackground(ctx, t);
    drawIsland(ctx);
    drawLighthouse(ctx);
    // A couple of idle wisps drifting past so the title already looks alive.
    ctx.globalAlpha = 0.8;
    var w1 = { x: 180 + Math.sin(t * 0.4) * 20, y: 180, radius: 13, color: '#ff9a3c', flash: 0, maxHits: 1, hits: 1 };
    var w2 = { x: 760 + Math.cos(t * 0.3) * 24, y: 420, radius: 9, color: '#7fe7ff', flash: 0, maxHits: 1, hits: 1 };
    drawWisp(ctx, w1);
    drawWisp(ctx, w2);
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px monospace';
    ctx.fillText('EMBER BEACON', W / 2, 130);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px monospace';
    ctx.fillText('Keep the light alive. Zap the gloom before it reaches the tower.', W / 2, 168);
    ctx.fillStyle = '#7fe7ff';
    ctx.font = '16px monospace';
    ctx.fillText('MOUSE aims the beam — hold CLICK or SPACE to fire', W / 2, 470);
    ctx.fillText('Kills near the tower pay double. Chain kills to multiply.', W / 2, 494);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px monospace';
    if (Math.floor(t * 2) % 2 === 0) {
      ctx.fillText('— CLICK OR PRESS ENTER TO START —', W / 2, 540);
    }
    if (state.best > 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = '16px monospace';
      ctx.fillText('BEST SCORE ' + state.best, W / 2, 200);
    }
  }

  function drawGameOver(ctx, state) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 52px monospace';
    ctx.fillText('THE LIGHT WENT OUT', W / 2, 180);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px monospace';
    ctx.fillText('FINAL SCORE  ' + state.score, W / 2, 240);
    ctx.fillText('WAVES SURVIVED  ' + (state.wave - 1), W / 2, 276);
    ctx.fillText('WISPS ZAPPED  ' + state.kills, W / 2, 312);
    if (state.score >= state.best && state.score > 0) {
      ctx.fillStyle = '#ff9a3c';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('NEW BEST!', W / 2, 352);
    } else {
      ctx.fillStyle = '#ffd166';
      ctx.font = '18px monospace';
      ctx.fillText('BEST  ' + state.best, W / 2, 352);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('Press R to play again — instantly', W / 2, 420);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '15px monospace';
    ctx.fillText('The gloom always comes back. So does the keeper.', W / 2, 452);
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
