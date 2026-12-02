// Ember Beacon — particles and floating score text. One job: the juice. Bursts when a
// wisp pops, a red shockwave when the light is breached, and the points that float up
// from every kill so the player sees the score being paid.
'use strict';

var BeaconParticles = (function () {
  var particles = [];
  var floats = [];

  function burst(x, y, color, count, speed) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var v = (speed || 120) * (0.4 + Math.random() * 0.8);
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        size: 2 + Math.random() * 3,
        color: color
      });
    }
  }

  function shockwave(x, y, color) {
    particles.push({
      x: x, y: y, vx: 0, vy: 0,
      life: 0.6, maxLife: 0.6,
      size: 10, color: color, ring: true
    });
  }

  function floatText(x, y, text, color) {
    floats.push({ x: x, y: y, text: text, color: color, life: 1.0 });
  }

  function update(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      if (p.ring) p.size += 260 * dt;
    }
    for (var j = floats.length - 1; j >= 0; j--) {
      var f = floats[j];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) floats.splice(j, 1);
    }
  }

  function draw(ctx) {
    // Burst particles are chunky 1-2 px squares; the shockwave ring is a
    // dashed pixel circle. Game coordinates in, buffer pixels out.
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.ring) {
        BeaconPixel.plotCircle(
          ctx, Math.round(p.x / 3), Math.round(p.y / 3),
          Math.max(1, Math.round(p.size / 3)), p.color, 3
        );
      } else {
        var s = p.size >= 4 ? 2 : 1;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x / 3), Math.round(p.y / 3), s, s);
      }
    }
    ctx.globalAlpha = 1;
    var placed = [];
    for (var j = 0; j < floats.length; j++) {
      var f = floats[j];
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      // Outlined yellow/white text, clamped inside the frame: a kill near the
      // top edge used to clip the +score against the canvas edge.
      var fx = Math.round(f.x / 3);
      var fy = Math.round(f.y / 3);
      var fw = BeaconPixel.textWidth(f.text, 1);
      if (fx - Math.floor(fw / 2) < 2) fx = 2 + Math.floor(fw / 2);
      if (fx + Math.ceil(fw / 2) > BeaconPixel.BW - 2) {
        fx = BeaconPixel.BW - 2 - Math.ceil(fw / 2);
      }
      // Keep floats out of the HUD: below the SCORE/CHAIN lines at the top
      // (glyphs end at y=31) and above the heat-gauge label at the bottom.
      if (fy < 34) fy = 34;
      if (fy > 160) fy = 160;
      // Nudge until clear of every float already placed this frame: up
      // first, down if the top of the safe band is reached.
      var guard = 0;
      var dir = -1;
      for (var k = 0; k < placed.length && guard < 16; k++) {
        var q = placed[k];
        if (Math.abs(fx - q.x) < (fw + q.w) / 2 + 6 && Math.abs(fy - q.y) < 12) {
          var ny = fy + dir * 12;
          if (ny < 34 || ny > 160) {
            dir = -dir;
            ny = fy + dir * 12;
            if (ny < 34 || ny > 160) break;
          }
          fy = ny;
          guard++;
          k = -1;
        }
      }
      placed.push({ x: fx, y: fy, w: fw });
      BeaconPixel.drawTextOutlined(
        ctx, f.text, fx, fy, 1, f.color, '#101020', 'center'
      );
    }
    ctx.globalAlpha = 1;
  }

  function clear() {
    particles = [];
    floats = [];
  }

  return {
    burst: burst,
    shockwave: shockwave,
    floatText: floatText,
    update: update,
    draw: draw,
    clear: clear
  };
})();
