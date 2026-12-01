// Keyboard and mouse, translated into game intentions. Held keys steer,
// one-shot presses queue up so a tap between frames is never lost.

export const PRESS = {
  confirm: 1,
  pause: 2,
  build: 4,
  eat: 8,
  help: 16,
  restart: 32,
  mute: 64,
  swing: 128,
};

const MOVE_KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function createInput(canvas) {
  const held = { up: false, down: false, left: false, right: false, sprint: false, gather: false };
  let presses = 0;
  let buildChoice = -1;
  let wheelSteps = 0;
  const mouse = { x: 640, y: 360, down: false, clicked: null, rightClicked: false };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) held[move] = true;
    else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') held.sprint = true;
    else if (event.code === 'KeyE') held.gather = true;
    else if (!event.repeat) {
      if (event.code === 'Space' || event.code === 'Enter') presses |= PRESS.confirm | PRESS.swing;
      else if (event.code === 'KeyP' || event.code === 'Escape') presses |= PRESS.pause;
      else if (event.code === 'KeyB') presses |= PRESS.build;
      else if (event.code === 'KeyQ' || event.code === 'KeyF') presses |= PRESS.eat;
      else if (event.code === 'KeyH') presses |= PRESS.help;
      else if (event.code === 'KeyR') presses |= PRESS.restart;
      else if (event.code === 'KeyM') presses |= PRESS.mute;
      else if (/^Digit[1-5]$/.test(event.code)) buildChoice = Number(event.code.slice(5)) - 1;
      else return;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) held[move] = false;
    else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') held.sprint = false;
    else if (event.code === 'KeyE') held.gather = false;
  });
  window.addEventListener('blur', () => {
    held.up = held.down = held.left = held.right = held.sprint = held.gather = false;
    mouse.down = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    if (event.button === 2) {
      mouse.rightClicked = true;
      return;
    }
    mouse.down = true;
    mouse.clicked = p;
    presses |= PRESS.confirm | PRESS.swing;
  });
  canvas.addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  // The wheel cycles the build menu's recipe, one notch per step.
  canvas.addEventListener('wheel', (event) => {
    wheelSteps += event.deltaY > 0 ? 1 : -1;
    event.preventDefault();
  }, { passive: false });

  return {
    held,
    mouse,
    takePresses() {
      const taken = presses;
      presses = 0;
      return taken;
    },
    takeBuildChoice() {
      const choice = buildChoice;
      buildChoice = -1;
      return choice;
    },
    takeWheel() {
      const steps = wheelSteps;
      wheelSteps = 0;
      return steps;
    },
    takeClick() {
      const click = mouse.clicked;
      mouse.clicked = null;
      return click;
    },
    takeRightClick() {
      const taken = mouse.rightClicked;
      mouse.rightClicked = false;
      return taken;
    },
    moveVector() {
      const x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      const y = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, moving: x !== 0 || y !== 0 };
    },
  };
}
