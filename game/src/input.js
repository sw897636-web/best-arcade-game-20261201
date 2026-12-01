// Ember Beacon — keyboard and mouse input. One job: turn raw events into game intent.
// Mouse aims the beam and fires it; arrow keys rotate the beam and Space fires, so the
// game is fully playable with keyboard alone or mouse alone.
'use strict';

var BeaconInput = (function () {
  var keys = {};
  var mouse = { x: 480, y: 120, down: false, inside: false };
  var pressed = {};

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) !== -1) {
      e.preventDefault();
    }
    if (!keys[e.key]) pressed[e.key] = true;
    keys[e.key] = true;
  }

  function onKeyUp(e) {
    keys[e.key] = false;
  }

  function onMouseMove(e) {
    var rect = e.target.getBoundingClientRect();
    var scaleX = 960 / rect.width;
    var scaleY = 600 / rect.height;
    mouse.x = (e.clientX - rect.left) * scaleX;
    mouse.y = (e.clientY - rect.top) * scaleY;
    mouse.inside = true;
  }

  function onMouseDown(e) {
    if (e.button === 0) mouse.down = true;
  }

  function onMouseUp(e) {
    if (e.button === 0) mouse.down = false;
  }

  function attach(canvas) {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('mouseleave', function () { mouse.inside = false; });
  }

  // True only on the frame the key went down (for menus, restart, pause).
  function wasPressed(key) {
    return !!pressed[key];
  }

  function isDown(key) {
    return !!keys[key];
  }

  // Called once per frame after the game has read the input.
  function endFrame() {
    pressed = {};
  }

  return {
    attach: attach,
    wasPressed: wasPressed,
    isDown: isDown,
    endFrame: endFrame,
    mouse: mouse,
    keys: keys
  };
})();
