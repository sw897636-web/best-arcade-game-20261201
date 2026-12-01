// Ember Beacon — the gloom wisps. One job: spawn, move and hold the enemies that drift
// in from the edges toward the lighthouse light. A wisp that reaches the danger ring
// breaches the light and costs the keeper a life.
'use strict';

var BeaconEnemies = (function () {
  var wisps = [];
  var spawnTimer = 0;

  function mixForWave(wave) {
    var mix = ['ember'];
    var cfg = BeaconConfig.WAVE_MIX;
    for (var i = 0; i < cfg.length; i++) {
      if (wave >= cfg[i].wave) mix = cfg[i].types;
    }
    return mix;
  }

  function spawnPoint() {
    var side = Math.floor(Math.random() * 4);
    var margin = 30;
    var w = BeaconConfig.WIDTH;
    var h = BeaconConfig.HEIGHT;
    if (side === 0) return { x: -margin, y: Math.random() * h };
    if (side === 1) return { x: w + margin, y: Math.random() * h };
    if (side === 2) return { x: Math.random() * w, y: -margin };
    return { x: Math.random() * w, y: h + margin };
  }

  function spawnOne(wave) {
    var mix = mixForWave(wave);
    var type = mix[Math.floor(Math.random() * mix.length)];
    var def = BeaconConfig.WISP_TYPES[type];
    var p = spawnPoint();
    var cx = BeaconConfig.LIGHTHOUSE_X;
    var cy = BeaconConfig.LIGHTHOUSE_Y;
    var angle = Math.atan2(cy - p.y, cx - p.x);
    // Later waves drift faster; each wisp keeps its own slight wobble.
    var speed = def.speed * (1 + (wave - 1) * 0.06) * (0.9 + Math.random() * 0.2);
    wisps.push({
      type: type,
      x: p.x,
      y: p.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: def.radius,
      hits: def.hits,
      maxHits: def.hits,
      score: def.score,
      color: def.color,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 1 + Math.random() * 2,
      flash: 0
    });
  }

  function spawnWave(wave) {
    var count = BeaconConfig.WISPS_PER_WAVE_START + (wave - 1) * 3;
    var interval = Math.max(
      BeaconConfig.WAVE_SPAWN_INTERVAL_MIN,
      BeaconConfig.WAVE_SPAWN_INTERVAL_START - (wave - 1) * 0.12
    );
    return { remaining: count, interval: interval, timer: 0 };
  }

  // Move every wisp one step toward the light, with a sideways wobble so paths are readable.
  function update(dt, wave) {
    var cx = BeaconConfig.LIGHTHOUSE_X;
    var cy = BeaconConfig.LIGHTHOUSE_Y;
    for (var i = 0; i < wisps.length; i++) {
      var w = wisps[i];
      w.wobble += w.wobbleSpeed * dt;
      var px = -Math.sin(Math.atan2(w.vy, w.vx)) * Math.sin(w.wobble) * 12 * dt;
      var py = Math.cos(Math.atan2(w.vy, w.vx)) * Math.sin(w.wobble) * 12 * dt;
      w.x += w.vx * dt + px;
      w.y += w.vy * dt + py;
      if (w.flash > 0) w.flash -= dt;
    }
    // Return the wisps that reached the light; the caller turns them into lost lives.
    var breached = [];
    for (var j = wisps.length - 1; j >= 0; j--) {
      var d = Math.hypot(wisps[j].x - cx, wisps[j].y - cy);
      if (d < BeaconConfig.DANGER_RADIUS) {
        breached.push(wisps[j]);
        wisps.splice(j, 1);
      }
    }
    return breached;
  }

  // Distance from a point to a line segment, for the beam's hit test.
  function distToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    var t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    var cx = x1 + t * dx;
    var cy = y1 + t * dy;
    return Math.hypot(px - cx, py - cy);
  }

  // Damage every wisp the beam segment touches, once each per call. A wisp with hits
  // left only flashes; a wisp at zero hits dies and is returned, nearest the beam's
  // base first, so the chain counter pays in the order the beam met them.
  function strikeBeam(x1, y1, x2, y2, width) {
    var killed = [];
    for (var i = wisps.length - 1; i >= 0; i--) {
      var w = wisps[i];
      if (distToSegment(w.x, w.y, x1, y1, x2, y2) < width + w.radius) {
        w.hits -= 1;
        w.flash = 0.12;
        if (w.hits <= 0) {
          killed.push(w);
          wisps.splice(i, 1);
          if (w.type === 'splitter') {
            for (var k = 0; k < 2; k++) {
              var moteDef = BeaconConfig.WISP_TYPES.mote;
              wisps.push({
                type: 'mote',
                x: w.x + (k === 0 ? -14 : 14),
                y: w.y,
                vx: w.vx * 0.6 + (k === 0 ? -25 : 25),
                vy: w.vy * 0.6,
                radius: moteDef.radius,
                hits: 1,
                maxHits: 1,
                score: moteDef.score,
                color: moteDef.color,
                wobble: Math.random() * Math.PI * 2,
                wobbleSpeed: 2,
                flash: 0
              });
            }
          }
        }
      }
    }
    // Order by distance from the beam's base so chains read near-to-far.
    killed.sort(function (a, b) {
      var da = Math.hypot(a.x - x1, a.y - y1);
      var db = Math.hypot(b.x - x1, b.y - y1);
      return da - db;
    });
    return killed;
  }

  function count() {
    return wisps.length;
  }

  function clear() {
    wisps = [];
  }

  function list() {
    return wisps;
  }

  return {
    spawnOne: spawnOne,
    spawnWave: spawnWave,
    update: update,
    strikeBeam: strikeBeam,
    count: count,
    clear: clear,
    list: list
  };
})();
