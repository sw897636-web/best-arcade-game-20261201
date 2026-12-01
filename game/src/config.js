// Ember Beacon — tuning constants. One place for every number the game balances on.
'use strict';

var BeaconConfig = {
  // Canvas playfield (internal resolution; CSS scales it).
  WIDTH: 960,
  HEIGHT: 600,

  // The lighthouse sits at the centre of the playfield.
  LIGHTHOUSE_X: 480,
  LIGHTHOUSE_Y: 300,
  LIGHTHOUSE_RADIUS: 34,
  // The lamp room sits this far above the tower's centre: the beam is drawn from,
  // aimed from and hits from the lamp, so all three agree on one origin.
  LAMP_DY: 72,
  // Wisps that cross this ring reach the light and cost a life.
  DANGER_RADIUS: 150,

  // Player.
  LIVES_START: 3,
  BEAM_LENGTH: 430,
  BEAM_WIDTH: 14,
  // Heat: firing fills the gauge, resting drains it. Overheat locks the beam.
  HEAT_PER_SECOND: 55,
  HEAT_DRAIN_PER_SECOND: 70,
  HEAT_OVERHEAT_LOCKOUT: 1.1,

  // Waves.
  WAVE_CLEAR_BONUS: 100,
  WAVE_SPAWN_INTERVAL_START: 1.5,
  WAVE_SPAWN_INTERVAL_MIN: 0.45,
  WISPS_PER_WAVE_START: 6,

  // Scoring.
  SCORE_WISP: 10,
  SCORE_DANGER_BONUS: 10,
  SCORE_CHAIN_STEP: 5,

  // Wisp types: speed (px/s), radius, hits to kill, score multiplier.
  WISP_TYPES: {
    ember:   { speed: 42, radius: 13, hits: 1, score: 1, color: '#ff9a3c' },
    dart:    { speed: 95, radius: 9,  hits: 1, score: 2, color: '#7fe7ff' },
    bulwark: { speed: 26, radius: 20, hits: 3, score: 3, color: '#c77dff' },
    splitter:{ speed: 36, radius: 15, hits: 1, score: 2, color: '#8dff6e' },
    mote:    { speed: 70, radius: 7,  hits: 1, score: 1, color: '#ffe066' }
  },

  // How the mix of wisp types changes as waves climb.
  WAVE_MIX: [
    { wave: 1, types: ['ember'] },
    { wave: 2, types: ['ember', 'dart'] },
    { wave: 3, types: ['ember', 'dart', 'splitter'] },
    { wave: 4, types: ['ember', 'dart', 'splitter', 'bulwark'] },
    { wave: 6, types: ['ember', 'dart', 'splitter', 'bulwark', 'mote'] }
  ]
};
