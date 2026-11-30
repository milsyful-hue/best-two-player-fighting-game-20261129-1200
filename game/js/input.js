// input.js — keyboard and mouse input for both players, plus the debug scene hook.
// One job: turn key presses and clicks into a per-frame control state.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', launcher: 'KeyV', special: 'KeyB', taunt: 'KeyT',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  light: 'KeyK', heavy: 'KeyL', launcher: 'Semicolon', special: 'KeyP', taunt: 'KeyO',
};

export function makeInput() {
  return {
    held: new Set(),       // codes currently held down
    pressed: new Set(),    // codes pressed since the last frame was read
    mouse: { x: 0, y: 0, clicked: false },
    anyKey: false,
  };
}

// Attach listeners to the window; call readControls once per frame to consume
// the pressed set. `onFirstInteraction` fires the first time the player
// presses a key or clicks, so the title screen can start.
export function attachInput(input, onFirstInteraction) {
  let fired = false;
  const fire = () => {
    if (!fired) { fired = true; onFirstInteraction(); }
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault(); // keep the page from scrolling on arrow keys
    }
    if (!e.repeat) {
      input.held.add(e.code);
      input.pressed.add(e.code);
      input.anyKey = true;
      fire();
    }
  });
  window.addEventListener('keyup', (e) => {
    input.held.delete(e.code);
  });
  window.addEventListener('blur', () => {
    input.held.clear();
  });
  window.addEventListener('mousedown', (e) => {
    input.mouse.x = e.clientX;
    input.mouse.y = e.clientY;
    input.mouse.clicked = true;
    fire();
  });
}

// Per-frame control state for one player, from a key map.
export function readControls(input, keys) {
  const held = (code) => input.held.has(code);
  const pressed = (code) => input.pressed.has(code);
  return {
    left: held(keys.left),
    right: held(keys.right),
    jump: pressed(keys.jump),
    block: held(keys.block),
    light: pressed(keys.light),
    heavy: pressed(keys.heavy),
    launcher: pressed(keys.launcher),
    special: pressed(keys.special),
    taunt: pressed(keys.taunt),
  };
}

export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
  input.anyKey = false;
}

// ?scene=title|fight|ko|splash — deterministic starting scenes for
// screenshots and testing. Returns 'title' when the parameter is absent.
export function sceneFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene');
  return scene === 'fight' || scene === 'ko' || scene === 'splash' || scene === 'title' ? scene : 'title';
}
