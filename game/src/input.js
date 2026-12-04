// Keyboard and mouse state. The game reads this, never the DOM events
// directly, so the autopilot can drive the same controls in screenshots.
const KEYMAP = {
  ArrowUp: 'thrust', KeyW: 'thrust',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'brake', KeyS: 'brake',
  KeyE: 'scan', Space: 'scan',
  KeyQ: 'ping',
  Enter: 'confirm',
  KeyR: 'restart',
  KeyM: 'mute',
  KeyP: 'pause',
};

/** Attach listeners to the window and return the live input state. */
export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const state = {
    held, pressed,
    mouseX: 0, mouseY: 0, mouseClicked: false,
    /** Edge-triggered: true once per physical key press. */
    wasPressed(action) {
      return pressed.has(action);
    },
    /** Level-triggered: true while the key is down. */
    isHeld(action) {
      return held.has(action);
    },
    /** Steering: -1 left, 0 straight, 1 right. */
    turn() {
      return (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    },
    /** Clear the edge-triggered set; called once per frame. */
    endFrame() {
      pressed.clear();
      state.mouseClicked = false;
    },
  };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) held.delete(action);
  });
  window.addEventListener('blur', () => held.clear());
  window.addEventListener('mousemove', (event) => {
    state.mouseX = event.clientX;
    state.mouseY = event.clientY;
  });
  window.addEventListener('mousedown', (event) => {
    state.mouseX = event.clientX;
    state.mouseY = event.clientY;
    state.mouseClicked = true;
  });
  return state;
}

/** A synthetic input state for the screenshot autopilot: same shape, no DOM. */
export function createPilotInput() {
  const held = new Set();
  return {
    held,
    pressed: new Set(),
    mouseX: 0, mouseY: 0, mouseClicked: false,
    wasPressed() { return false; },
    isHeld(action) { return held.has(action); },
    turn() {
      return (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    },
    endFrame() {},
    set(action, on) {
      if (on) held.add(action); else held.delete(action);
    },
  };
}
