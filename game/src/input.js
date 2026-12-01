// Emberwood — keyboard and mouse state. One job: turn raw browser events
// into a small, testable input snapshot the game loop reads each tick.
export function createInput() {
  const keys = new Set();
  const pressedKeys = new Set();
  const input = {
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false,
  };

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function onKeyDown(event) {
    const name = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!keys.has(name)) pressedKeys.add(name);
    keys.add(name);
  }

  function onKeyUp(event) {
    keys.delete(keyName(event));
  }

  function onMouseMove(event) {
    const rect = event.target.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  }

  function onMouseDown(event) {
    if (event.button === 0) {
      input.mouseDown = true;
      input.clicked = true;
    }
  }

  function onMouseUp(event) {
    if (event.button === 0) input.mouseDown = false;
  }

  function attach(canvas) {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
  }

  function held(name) {
    return keys.has(name);
  }

  /** True once for the tick the key went down; edge-triggered. */
  function pressed(name) {
    return pressedKeys.has(name);
  }

  /** Movement vector from WASD or arrow keys, normalized. */
  function moveVector() {
    let x = 0;
    let y = 0;
    if (held('a') || held('ArrowLeft')) x -= 1;
    if (held('d') || held('ArrowRight')) x += 1;
    if (held('w') || held('ArrowUp')) y -= 1;
    if (held('s') || held('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  /** Clear edge-triggered flags at the end of each tick. */
  function endTick() {
    pressedKeys.clear();
    input.clicked = false;
  }

  // Return the SAME object the handlers mutate: spreading it would copy the
  // mouse fields by value and freeze them at 0/false while the handlers
  // updated the original, so clicks and mouse aim would silently do nothing.
  return Object.assign(input, { attach, held, pressed, moveVector, endTick });
}

/** A synthetic input snapshot, for the screenshot autopilot and tests. */
export function blankInput(overrides = {}) {
  return {
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false,
    held: () => false,
    pressed: () => false,
    moveVector: () => ({ x: 0, y: 0 }),
    endTick: () => {},
    ...overrides,
  };
}
