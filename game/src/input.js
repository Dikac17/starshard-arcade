// Keyboard and mouse, read once per frame. The game plays with WASD or the
// arrow keys to move, the mouse to aim, click (or Space) to fire, Shift to
// dash, P to pause, M to mute, R or Enter to restart after game over.
import { FIELD } from './config.js';

const KEYS = new Set();

export function attachInput(canvas) {
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    KEYS.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  addEventListener('keyup', (e) => {
    KEYS.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  addEventListener('blur', () => KEYS.clear());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * FIELD.width;
    input.mouseY = ((e.clientY - r.top) / r.height) * FIELD.height;
    input.mouseSeen = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) input.mouseDown = true;
    if (e.button === 2) input.dashQueued = true;
  });
  addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export const input = {
  mouseX: FIELD.width / 2,
  mouseY: FIELD.height / 3,
  mouseSeen: false,
  mouseDown: false,
  dashQueued: false,
};

function down(...names) {
  return names.some((n) => KEYS.has(n));
}

/** A fresh, plain snapshot of what the player is asking for this frame. */
export function readInput() {
  const moveX = (down('d', 'ArrowRight') ? 1 : 0) - (down('a', 'ArrowLeft') ? 1 : 0);
  const moveY = (down('s', 'ArrowDown') ? 1 : 0) - (down('w', 'ArrowUp') ? 1 : 0);
  const snap = {
    moveX,
    moveY,
    firing: input.mouseDown || down(' '),
    dash: down('Shift') || input.dashQueued,
    pause: down('p', 'P'),
    mute: down('m', 'M'),
    restart: down('r', 'R', 'Enter'),
    anyKey: KEYS.size > 0 || input.mouseDown,
    mouseX: input.mouseX,
    mouseY: input.mouseY,
    mouseSeen: input.mouseSeen,
  };
  input.dashQueued = false;
  return snap;
}

/** Edge-triggered helpers: true only on the frame the key first goes down. */
const pressed = new Set();
export function pressedOnce(name) {
  const isDown = KEYS.has(name) || KEYS.has(name.toLowerCase());
  if (isDown && !pressed.has(name)) {
    pressed.add(name);
    return true;
  }
  if (!isDown) pressed.delete(name);
  return false;
}
