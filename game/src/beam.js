// Ember Beacon — the lighthouse beam. One job: aim, fire and heat. The beam is the only
// weapon: it sweeps where the keeper points, kills what it touches, and builds heat while
// it fires. Firing too long overheats it and locks it out — the keeper must pulse it.
'use strict';

var BeaconBeam = (function () {
  var angle = -Math.PI / 2;
  var heat = 0;
  var overheated = false;
  var lockout = 0;
  var firing = false;

  function update(dt, input, demoAim, demoFire) {
    var cx = BeaconConfig.LIGHTHOUSE_X;
    var cy = BeaconConfig.LIGHTHOUSE_Y;

    // Aim: mouse wins when it has moved; arrow keys rotate; a demo autopilot may aim.
    if (demoAim !== null && demoAim !== undefined) {
      angle = demoAim;
    } else if (input.mouse.inside) {
      angle = Math.atan2(input.mouse.y - cy, input.mouse.x - cx);
    } else {
      if (input.isDown('ArrowLeft')) angle -= 2.6 * dt;
      if (input.isDown('ArrowRight')) angle += 2.6 * dt;
    }

    var wantFire = input.mouse.down || input.isDown(' ') || input.isDown('Spacebar');
    if (demoAim !== null && demoAim !== undefined) wantFire = !!demoFire;

    if (overheated) {
      lockout -= dt;
      firing = false;
      heat = Math.max(0, heat - BeaconConfig.HEAT_DRAIN_PER_SECOND * dt);
      if (lockout <= 0) overheated = false;
      return;
    }

    if (wantFire) {
      firing = true;
      heat += BeaconConfig.HEAT_PER_SECOND * dt;
      if (heat >= 100) {
        heat = 100;
        overheated = true;
        lockout = BeaconConfig.HEAT_OVERHEAT_LOCKOUT;
        firing = false;
        BeaconAudio.overheat();
      }
    } else {
      firing = false;
      heat = Math.max(0, heat - BeaconConfig.HEAT_DRAIN_PER_SECOND * dt);
    }
  }

  // Strike once along the whole beam segment: each wisp takes exactly one hit per
  // frame, so a three-hit bulwark needs three separate sweeps to kill. The segment
  // starts at the lamp room, exactly where the beam is drawn from, so the beam hits
  // what it visibly touches.
  function fire() {
    if (!firing) return [];
    var cx = BeaconConfig.LIGHTHOUSE_X;
    var cy = BeaconConfig.LIGHTHOUSE_Y - BeaconConfig.LAMP_DY;
    var tipX = cx + Math.cos(angle) * BeaconConfig.BEAM_LENGTH;
    var tipY = cy + Math.sin(angle) * BeaconConfig.BEAM_LENGTH;
    return BeaconEnemies.strikeBeam(cx, cy, tipX, tipY, BeaconConfig.BEAM_WIDTH);
  }

  function reset() {
    angle = -Math.PI / 2;
    heat = 0;
    overheated = false;
    lockout = 0;
    firing = false;
  }

  return {
    update: update,
    fire: fire,
    reset: reset,
    getAngle: function () { return angle; },
    getHeat: function () { return heat; },
    isFiring: function () { return firing; },
    isOverheated: function () { return overheated; }
  };
})();
