// Ember Beacon — synthesized sound effects. No audio files: every sound is built with
// the Web Audio API at run time, so the game ships zero network requests and zero assets.
// The context is created lazily on the first user gesture; calls before that are no-ops.
'use strict';

var BeaconAudio = (function () {
  var ctx = null;
  var muted = false;

  function ensure() {
    if (!ctx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      } catch (err) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function unlock() {
    ensure();
  }

  // A short oscillator blip with a pitch slide and a quick fade.
  function blip(freqFrom, freqTo, duration, type, volume) {
    if (muted) return;
    var ac = ensure();
    if (!ac) return;
    try {
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freqFrom, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), ac.currentTime + duration);
      gain.gain.setValueAtTime(volume || 0.08, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + duration);
    } catch (err) {
      // Sound is garnish: never let it break the game.
    }
  }

  function zap() {
    blip(880, 220, 0.09, 'sawtooth', 0.05);
  }

  function pop(chain) {
    blip(320 + chain * 60, 90, 0.12, 'triangle', 0.12);
  }

  function breach() {
    blip(160, 40, 0.5, 'sawtooth', 0.16);
  }

  function waveClear() {
    blip(523, 523, 0.12, 'sine', 0.1);
    setTimeout(function () { blip(659, 659, 0.12, 'sine', 0.1); }, 110);
    setTimeout(function () { blip(784, 784, 0.2, 'sine', 0.1); }, 220);
  }

  function gameOver() {
    blip(392, 392, 0.18, 'sine', 0.12);
    setTimeout(function () { blip(311, 311, 0.18, 'sine', 0.12); }, 180);
    setTimeout(function () { blip(233, 180, 0.4, 'sine', 0.12); }, 360);
  }

  function overheat() {
    blip(1200, 300, 0.25, 'square', 0.06);
  }

  return {
    unlock: unlock,
    zap: zap,
    pop: pop,
    breach: breach,
    waveClear: waveClear,
    gameOver: gameOver,
    overheat: overheat,
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; }
  };
})();
