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
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px monospace';
    for (var j = 0; j < floats.length; j++) {
      var f = floats[j];
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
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
