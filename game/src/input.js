// input.js — keyboard + mouse state for Senja Cup. One clear job: turn
// browser events into a plain input frame the match simulation consumes.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 640, y: 400, down: false, clicked: null, rightClicked: null };
  let shotHeld = false;
  let shotStart = 0;
  let passPressed = false;
  let shootReleased = null;

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / 1280, r.height / 800);
    const ox = (r.width - 1280 * scale) / 2;
    const oy = (r.height - 800 * scale) / 2;
    return {
      x: (e.clientX - r.left - ox) / scale,
      y: (e.clientY - r.top - oy) / scale,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    if (e.key === ' ') {
      shotHeld = true;
      shotStart = performance.now();
    }
    if (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'x') passPressed = true;
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    if (e.key === ' ' && shotHeld) {
      shotHeld = false;
      shootReleased = { power: Math.min(1, (performance.now() - shotStart) / 900), target: { ...mouse } };
    }
  });
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toLogical(e);
    mouse.x = p.x;
    mouse.y = p.y;
    if (e.button === 0) mouse.clicked = { ...p };
    if (e.button === 2) mouse.rightClicked = { ...p };
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    keys,
    mouse,
    isDown(key) { return keys.has(key); },
    consumePass() {
      const v = passPressed;
      passPressed = false;
      return v;
    },
    consumeClick() {
      const v = mouse.clicked;
      mouse.clicked = null;
      return v;
    },
    consumeRightClick() {
      const v = mouse.rightClicked;
      mouse.rightClicked = null;
      return v;
    },
    consumeShootRelease() {
      const v = shootReleased;
      shootReleased = null;
      return v;
    },
    shotCharge() {
      if (!shotHeld) return 0;
      return Math.min(1, (performance.now() - shotStart) / 900);
    },
    // A fresh frame for updateMatch: movement vector, sprint, pass, shot.
    frame() {
      let mx = 0;
      let my = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('w') || keys.has('ArrowUp')) my -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) my += 1;
      const rel = this.consumeShootRelease();
      return {
        mx,
        my,
        sprint: keys.has('Shift'),
        pass: this.consumePass(),
        shootHeld: shotHeld,
        shootRelease: !!rel,
        shootPower: rel ? rel.power : 0,
        shootTarget: rel ? rel.target : null,
        click: this.consumeClick(),
        rightClick: this.consumeRightClick(),
      };
    },
  };
}
