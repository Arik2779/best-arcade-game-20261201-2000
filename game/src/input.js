// Keyboard + mouse input for VOID HARVEST.
// Tracks held keys, edge-triggered presses, and the mouse position in canvas
// coordinates, so the ship can be steered by keys, by mouse, or by both.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = canvas.width / 2;
    this.mouseY = canvas.height / 2;
    this.mouseDown = false;
    this.mouseSeen = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouseSeen = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button === 0) this.mouseDown = true;
      this.mouseSeen = true;
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  held(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  wasPressed(...codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  firing() {
    return this.held('Space') || this.mouseDown;
  }

  // Steering vector from keys, normalised; (0,0) when no key is held.
  steerVector() {
    let x = 0;
    let y = 0;
    if (this.held('ArrowLeft', 'KeyA')) x -= 1;
    if (this.held('ArrowRight', 'KeyD')) x += 1;
    if (this.held('ArrowUp', 'KeyW')) y -= 1;
    if (this.held('ArrowDown', 'KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  endFrame() {
    this.pressed.clear();
  }
}
