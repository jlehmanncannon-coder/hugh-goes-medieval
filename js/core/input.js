// Input: keyboard + mouse + gamepad, mapped to named actions.
// Use input.down(a), input.pressed(a) (this frame), input.buffered(a, ms) (consumes).
export const BINDINGS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  light: ['Mouse0', 'KeyJ'], heavy: ['KeyK'], block: ['Mouse2', 'KeyL'],
  dodge: ['Space'], sprint: ['ShiftLeft', 'ShiftRight'],
  interact: ['KeyF', 'KeyE'], heal: ['KeyQ'], lock: ['Tab', 'Mouse1'], reload: ['KeyR'],
  swap: ['KeyX'], weapon1: ['Digit1'], weapon2: ['Digit2'], weapon3: ['Digit3'], weapon4: ['Digit4'],
  tech: ['KeyT'], map: ['KeyM'], journal: ['KeyN'], inventory: ['KeyI'], pause: ['Escape', 'KeyP'],
  confirm: ['Enter', 'Space'], cancel: ['Escape'],
};
// Heavy attack = Shift+Mouse0 or K; (combat module decides combos)
const keys = new Set();
const virt = new Set();
const pressTime = new Map(); // action -> performance.now() of last press
const pressedFrame = new Set();
let frameTick = 0;
export const input = {
  mouse: { sx: 0, sy: 0, x: 0, y: 0, moved: 0 }, // screen and world coordinates
  gamepad: null, usingPad: false,
  enabled: true,
  down(a) { if (!this.enabled) return false; return (BINDINGS[a] || []).some(k => keys.has(k)) || padDown(a) || virt.has(a); },
  // Touch controls: setVirtual(action, isDown) for buttons, virtualStick = {x,y} for movement, virtualAim = angle|null
  setVirtual(a, on) { if (on && !virt.has(a)) { pressedFrame.add(a); pressTime.set(a, performance.now()); } on ? virt.add(a) : virt.delete(a); },
  virtualStick: null, virtualAim: null, usingTouch: false,
  pressed(a) { return this.enabled && pressedFrame.has(a); },
  buffered(a, ms = 150) { const t = pressTime.get(a); if (this.enabled && t && performance.now() - t <= ms) { pressTime.delete(a); return true; } return false; },
  consume(a) { pressTime.delete(a); pressedFrame.delete(a); },
  move() { // normalized movement vector
    let x = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0);
    let y = (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0);
    if (this.virtualStick && Math.hypot(this.virtualStick.x, this.virtualStick.y) > .15) { x = this.virtualStick.x; y = this.virtualStick.y; }
    const gp = this.gamepad; if (gp) { const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0; if (Math.hypot(ax, ay) > .2) { x = ax; y = ay; } }
    const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y };
  },
  aimStick() { if (this.virtualAim != null) return this.virtualAim; const gp = this.gamepad; if (!gp) return null; const ax = gp.axes[2] || 0, ay = gp.axes[3] || 0; return Math.hypot(ax, ay) > .3 ? Math.atan2(ay, ax) : null; },
  endFrame() { pressedFrame.clear(); frameTick++; },
  clear() { keys.clear(); pressedFrame.clear(); pressTime.clear(); },
};
function fire(code) {
  for (const a in BINDINGS) if (BINDINGS[a].includes(code)) { pressedFrame.add(a); pressTime.set(a, performance.now()); }
}
const PAD = { dodge: 0, interact: 1, light: 2, heavy: 3, block: 4, lock: 11, heal: 5, sprint: 10, reload: 2, swap: 12, pause: 9, tech: 8, map: 13 };
// gamepad: A dodge, B interact, X light, Y heavy, LB block, RB heal(item), L3 sprint, R3 lock, Start pause
let padPrev = [];
function padDown(a) { const gp = input.gamepad; if (!gp || PAD[a] == null) return false; const b = gp.buttons[PAD[a]]; return !!(b && b.pressed); }
export function pollGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = [...pads].find(p => p);
  input.gamepad = gp || null; if (!gp) return;
  gp.buttons.forEach((b, i) => { if (b.pressed && !padPrev[i]) { input.usingPad = true; for (const a in PAD) if (PAD[a] === i) { pressedFrame.add(a); pressTime.set(a, performance.now()); } } padPrev[i] = b.pressed; });
  // RT (7) = light, LT (6) = block handled as pressed above via mapping overrides
  if (gp.buttons[7]?.pressed && !padPrev.rt) { pressedFrame.add('light'); pressTime.set('light', performance.now()); } padPrev.rt = gp.buttons[7]?.pressed;
}
export function attachInput(canvas) {
  const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  addEventListener('keydown', e => {
    if (typing(e)) return;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    input.usingPad = false;
    if (!keys.has(e.code)) fire(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', e => { const r = canvas.getBoundingClientRect(); input.mouse.sx = e.clientX - r.left; input.mouse.sy = e.clientY - r.top; input.mouse.moved = performance.now(); input.usingPad = false; });
  canvas.addEventListener('mousedown', e => { e.preventDefault(); canvas.focus?.(); const c = 'Mouse' + e.button; fire(c); keys.add(c); });
  addEventListener('mouseup', e => keys.delete('Mouse' + e.button));
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { fire(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); }, { passive: true });
}
