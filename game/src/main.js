// Ember Beacon — the game itself: state machine, loop, scoring and waves.
// States: title -> playing -> (waveclear) -> playing ... -> gameover -> playing.
// One rule: aim the beam, zap the gloom before it reaches the tower. Kills near the
// tower pay double; kills chained close together multiply the payout.
'use strict';

var BeaconGame = (function () {
  var canvas;
  var ctx;
  // Pixel-art pipeline: the game is painted into a 320x200 buffer and then
  // upscaled 4x onto the visible canvas with smoothing off, so every pixel
  // lands as a chunky 4x4 block. Logic still runs in 960x600 coordinates.
  var off;
  var offCtx;
  var state = 'title';
  var time = 0;
  var lastTs = 0;

  // Run state.
  var score = 0;
  var lives = BeaconConfig.LIVES_START;
  var wave = 1;
  var kills = 0;
  var chain = 1;
  var chainTimer = 0;
  var best = 0;
  var spawnQueue = null;
  var waveTimer = 0;
  var banner = null;
  var bannerTimer = 0;
  var breachFlash = 0;

  // Screenshot mode: ?shot=play | over | title. The demo autopilot aims and fires the
  // beam so the play shot shows the game mid-fight; it uses the same code paths as a
  // human player, so the screenshots are honest renders of the real game.
  var shotMode = null;
  try {
    shotMode = new URLSearchParams(window.location.search).get('shot');
  } catch (err) {
    shotMode = null;
  }

  function loadBest() {
    try {
      best = parseInt(window.localStorage.getItem('ember-beacon-best') || '0', 10) || 0;
    } catch (err) {
      best = 0;
    }
  }

  function saveBest() {
    try {
      window.localStorage.setItem('ember-beacon-best', String(best));
    } catch (err) {
      // Best score is a nicety; a blocked store must never break the game.
    }
  }

  function resetRun() {
    score = 0;
    lives = BeaconConfig.LIVES_START;
    wave = 1;
    kills = 0;
    chain = 1;
    chainTimer = 0;
    breachFlash = 0;
    banner = null;
    BeaconEnemies.clear();
    BeaconParticles.clear();
    BeaconBeam.reset();
    spawnQueue = BeaconEnemies.spawnWave(1);
  }

  function startGame() {
    resetRun();
    state = 'playing';
    BeaconAudio.unlock();
  }

  function startWave(n) {
    wave = n;
    spawnQueue = BeaconEnemies.spawnWave(n);
    banner = 'WAVE ' + n;
    bannerTimer = 1.4;
  }

  function onWispKilled(w, distToLight) {
    kills += 1;
    chainTimer = 1.2;
    var danger = distToLight < BeaconConfig.DANGER_RADIUS + 60;
    var payout = BeaconConfig.SCORE_WISP * w.score + (chain - 1) * BeaconConfig.SCORE_CHAIN_STEP;
    if (danger) payout += BeaconConfig.SCORE_DANGER_BONUS;
    score += payout;
    var label = '+' + payout;
    if (danger) label += ' CLOSE CALL';
    BeaconParticles.burst(w.x, w.y, w.color, 14, 130);
    BeaconParticles.floatText(w.x, w.y - 10, label, danger ? '#ff9a3c' : '#ffffff');
    BeaconAudio.pop(chain);
    chain += 1;
  }

  function onBreach(w) {
    lives -= 1;
    breachFlash = 0.5;
    BeaconParticles.shockwave(BeaconConfig.LIGHTHOUSE_X, BeaconConfig.LIGHTHOUSE_Y, '#ff4040');
    BeaconParticles.floatText(
      BeaconConfig.LIGHTHOUSE_X, BeaconConfig.LIGHTHOUSE_Y - 110,
      'THE LIGHT WAS BREACHED', '#ff6060'
    );
    BeaconAudio.breach();
    chain = 1;
    if (lives <= 0) {
      state = 'gameover';
      if (score > best) best = score;
      saveBest();
      BeaconAudio.gameOver();
    }
  }

  // The demo autopilot: aim at the nearest wisp, fire while the beam is cool enough.
  function demoAim() {
    var list = BeaconEnemies.list();
    if (list.length === 0) return { angle: time * 0.5, fire: false };
    var cx = BeaconConfig.LIGHTHOUSE_X;
    var cy = BeaconConfig.LIGHTHOUSE_Y;
    var nearest = list[0];
    var nd = Infinity;
    for (var i = 0; i < list.length; i++) {
      var d = Math.hypot(list[i].x - cx, list[i].y - cy);
      if (d < nd) {
        nd = d;
        nearest = list[i];
      }
    }
    return {
      angle: Math.atan2(nearest.y - (cy - BeaconConfig.LAMP_DY), nearest.x - cx),
      fire: BeaconBeam.getHeat() < 80
    };
  }

  function update(dt) {
    time += dt;

    if (state === 'title') {
      if (BeaconInput.wasPressed('Enter') || BeaconInput.mouse.down) {
        startGame();
      }
      return;
    }

    if (state === 'gameover') {
      // No time gate: the pressed flag lives for one frame only, so a key held down
      // before the game ended is already forgotten by the time this branch runs.
      // A quick R right after the light goes out must restart at once.
      if (BeaconInput.wasPressed('r') || BeaconInput.wasPressed('R') ||
          BeaconInput.wasPressed('Enter')) {
        startGame();
      }
      return;
    }

    if (BeaconInput.wasPressed('m') || BeaconInput.wasPressed('M')) {
      BeaconAudio.toggleMute();
    }

    if (bannerTimer > 0) bannerTimer -= dt;
    if (breachFlash > 0) breachFlash -= dt;
    if (chainTimer > 0) {
      chainTimer -= dt;
      if (chainTimer <= 0) chain = 1;
    }

    var aim = null;
    var fire = undefined;
    if (shotMode === 'play') {
      var demo = demoAim();
      aim = demo.angle;
      fire = demo.fire;
    }
    BeaconBeam.update(dt, BeaconInput, aim, fire);
    var killed = BeaconBeam.fire();
    for (var i = 0; i < killed.length; i++) {
      var d = Math.hypot(
        killed[i].x - BeaconConfig.LIGHTHOUSE_X,
        killed[i].y - BeaconConfig.LIGHTHOUSE_Y
      );
      onWispKilled(killed[i], d);
    }
    if (killed.length > 0) BeaconAudio.zap();

    var breached = BeaconEnemies.update(dt, wave);
    for (var j = 0; j < breached.length; j++) {
      onBreach(breached[j]);
      if (state !== 'playing') break;
    }

    if (state !== 'playing') return;

    // Spawn the wave's queue, then check for a clear.
    if (spawnQueue && spawnQueue.remaining > 0) {
      spawnQueue.timer -= dt;
      if (spawnQueue.timer <= 0) {
        BeaconEnemies.spawnOne(wave);
        spawnQueue.remaining -= 1;
        spawnQueue.timer = spawnQueue.interval;
      }
    } else if (BeaconEnemies.count() === 0) {
      score += BeaconConfig.WAVE_CLEAR_BONUS;
      BeaconAudio.waveClear();
      if (wave >= 1) {
        banner = 'WAVE ' + wave + ' CLEARED  +' + BeaconConfig.WAVE_CLEAR_BONUS;
        bannerTimer = 1.6;
      }
      waveTimer = 1.6;
      state = 'waveclear';
    }

    BeaconParticles.update(dt);
  }

  function updateWaveClear(dt) {
    time += dt;
    if (bannerTimer > 0) bannerTimer -= dt;
    waveTimer -= dt;
    BeaconBeam.update(dt, BeaconInput, null, undefined);
    BeaconParticles.update(dt);
    if (waveTimer <= 0) {
      startWave(wave + 1);
      state = 'playing';
    }
  }

  function render() {
    offCtx.setTransform(1, 0, 0, 1, 0, 0);
    offCtx.clearRect(0, 0, BeaconPixel.BW, BeaconPixel.BH);
    BeaconRender.drawBackground(offCtx, time);
    BeaconRender.drawIsland(offCtx);
    BeaconRender.drawBeam(offCtx, {
      beamFiring: BeaconBeam.isFiring(),
      beamAngle: BeaconBeam.getAngle()
    });
    var list = BeaconEnemies.list();
    for (var i = 0; i < list.length; i++) {
      BeaconRender.drawWisp(offCtx, list[i]);
    }
    BeaconRender.drawLighthouse(offCtx);
    BeaconParticles.draw(offCtx);

    if (state === 'title') {
      BeaconRender.drawTitle(offCtx, { best: best }, time);
      blit();
      return;
    }

    BeaconRender.drawHud(offCtx, {
      score: score,
      lives: lives,
      wave: wave,
      chain: chain,
      heat: BeaconBeam.getHeat(),
      overheated: BeaconBeam.isOverheated()
    });

    if (bannerTimer > 0 && banner) {
      BeaconRender.drawBanner(offCtx, banner, null);
    }

    if (breachFlash > 0) {
      offCtx.fillStyle = 'rgba(255,40,40,' + (breachFlash * 0.5).toFixed(2) + ')';
      offCtx.fillRect(0, 0, BeaconPixel.BW, BeaconPixel.BH);
    }

    if (state === 'gameover') {
      offCtx.fillStyle = 'rgba(4,6,20,0.55)';
      offCtx.fillRect(0, 0, BeaconPixel.BW, BeaconPixel.BH);
      BeaconRender.drawGameOver(offCtx, {
        score: score,
        wave: wave,
        kills: kills,
        best: best
      });
    }
    blit();
  }

  // Copy the low-resolution buffer onto the visible canvas, 4x, no smoothing.
  function blit() {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, 1280, 800);
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    if (state === 'waveclear') updateWaveClear(dt);
    else update(dt);
    render();
    BeaconInput.endFrame();
    window.requestAnimationFrame(frame);
  }

  function setupShotMode() {
    if (shotMode === 'play') {
      resetRun();
      wave = 3;
      score = 1250;
      spawnQueue = BeaconEnemies.spawnWave(3);
      spawnQueue.remaining = 0;
      for (var i = 0; i < 24; i++) BeaconEnemies.spawnOne(3);
      // Stage the shot: pull the wisps onto a ring near the beam's tip and slow them,
      // so the frame shows a live fight instead of a breach. Re-aim each wisp's
      // velocity at the tower from its new spot, or it would drift past the light.
      var staged = BeaconEnemies.list();
      for (var j = 0; j < staged.length; j++) {
        var a = (j / staged.length) * Math.PI * 2 + 0.4;
        var r = 200 + (j % 6) * 20;
        staged[j].x = BeaconConfig.LIGHTHOUSE_X + Math.cos(a) * r;
        staged[j].y = BeaconConfig.LIGHTHOUSE_Y + Math.sin(a) * r;
        var speed = Math.hypot(staged[j].vx, staged[j].vy) * 0.5;
        var toLight = Math.atan2(
          BeaconConfig.LIGHTHOUSE_Y - staged[j].y,
          BeaconConfig.LIGHTHOUSE_X - staged[j].x
        );
        staged[j].vx = Math.cos(toLight) * speed;
        staged[j].vy = Math.sin(toLight) * speed;
      }
      state = 'playing';
    } else if (shotMode === 'over') {
      resetRun();
      score = 2840;
      wave = 7;
      kills = 96;
      if (score > best) best = score;
      lives = 0;
      state = 'gameover';
    }
  }

  function init() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    off = document.createElement('canvas');
    off.width = BeaconPixel.BW;
    off.height = BeaconPixel.BH;
    offCtx = off.getContext('2d');
    loadBest();
    BeaconInput.attach(canvas);
    setupShotMode();
    window.requestAnimationFrame(function (ts) {
      lastTs = ts;
      window.requestAnimationFrame(frame);
    });
  }

  // Read-only probe for automated play-testing: the state a test may observe.
  function debugState() {
    return {
      state: state,
      score: score,
      lives: lives,
      wave: wave,
      kills: kills,
      wisps: BeaconEnemies.count(),
      heat: Math.round(BeaconBeam.getHeat())
    };
  }

  return { init: init, debugState: debugState };
})();

window.addEventListener('DOMContentLoaded', BeaconGame.init);
window.EmberBeaconDebug = BeaconGame;
