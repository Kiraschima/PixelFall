// Canvas fallback for machines without WebGL 2. Draw small blocks into one
// backing store instead of switching fillStyle for each individual particle.
export function createCanvasParticles(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const image = document.createElement('canvas');
  const sample = image.getContext('2d', { willReadFrequently: true });
  let state, colors, frame, background;
  function setGrid(cols, rows) {
    image.width = cols;
    image.height = rows;
    state = new Float32Array(cols * rows * 5);
  }
  function upload(source) {
    const { width, height } = image;
    sample.clearRect(0, 0, width, height);
    sample.drawImage(source, 0, 0, width, height);
    colors = sample.getImageData(0, 0, width, height).data;
  }
  function draw(view, params, step) {
    const { width, height } = canvas;
    const { width: cols, height: rows } = image;
    if (frame?.width !== width || frame.height !== height) {
      frame = ctx.createImageData(width, height);
      background = new Uint32Array(frame.data.buffer);
    }
    background.fill(0xff0a0807);
    if (step.reset) state.fill(0);
    const { action, dt, x, y } = step;
    const { strength, radius, gravity, returnRate } = params;
    const pitch = view.h / rows;
    const size = Math.max(1, Math.ceil(pitch * params.size));
    const drag = Math.exp(-1.85 * dt);
    const spring = Math.exp(-10 * returnRate * dt);
    const floor = (height - view.y - 2) / view.h;
    const flow = step.ambient * (.92 + Math.sin(step.time) * .08);
    for (let i = 0; i < cols * rows; i++) {
      const row = Math.floor(i / cols), col = i % cols;
      const c = (row * cols + (step.mirrored ? cols - col - 1 : col)) * 4;
      if (colors[c + 3] < 16 || (step.demo && (colors[c] | colors[c+1] | colors[c+2]) < 8)) continue;
      const k = i * 5;
      const hx = ((col + .5) / cols - .5) * view.aspect;
      const hy = (row + .5) / rows - .5;
      const rand = (i * 16807 % 65521) / 65521;
      const jitter = ((i * 48271 % 32749) / 32749) - .5;
      let ox = state[k], oy = state[k+1], vx = state[k+2], vy = state[k+3];
      let life = Math.max(0, state[k+4] - dt);
      const dx = hx + ox - x, dy = hy + oy - y;
      const d = Math.sqrt(dx * dx + dy * dy) || .0001;
      const held = action === 2 && d < radius * 4.5;
      if (action === 1 && d < radius) {
        vx += (.36 * dx / d + jitter * .4) * strength;
        vy += .32 * strength;
        life = (.27 + rand * .48) / returnRate;
      } else if (action === 4 || (action === 3 && d < 3.8 * radius)) {
        vx = (dx / d + jitter) * strength * (rand + .7);
        vy = (dy / d + rand - .5) * strength * (jitter + 1.2);
        life = (.4 + rand * .45) / returnRate;
      }
      if (held) {
        vx = (vx - (dx + jitter * .065) * 112 * dt) * Math.exp(-11 * dt);
        vy = (vy - (dy + (rand - .5) * .065) * 112 * dt) * Math.exp(-11 * dt);
        life = .23;
      } else if (life > 0) {
        vx *= drag;
        vy = (vy + gravity * dt) * drag;
      } else {
        const force = 45 * returnRate * returnRate * dt;
        vx = (vx - ox * force) * spring;
        vy = (vy - oy * force) * spring;
      }
      ox += vx * dt;
      oy += vy * dt;
      if (hy + oy > floor && vy > 0) {
        oy = floor - hy;
        vy *= -.38;
      }
      state[k] = ox;
      state[k+1] = oy;
      state[k+2] = vx;
      state[k+3] = vy;
      state[k+4] = life;
      const drift = flow * Math.max(0, rand + Math.max(0, hx) * 1.28 - .98) ** 2;
      const px = Math.floor(view.x + (hx + ox + drift * .74) * view.h - size / 2);
      const py = Math.floor(view.y + (hy + oy + drift * jitter) * view.h - size / 2);
      if (px < 0 || py < 0 || px + size > width || py + size > height) continue;
      const color = 0xff000000 | (colors[c+2] << 16) | (colors[c+1] << 8) | colors[c];
      for (let j = 0; j < size; j++) {
        const start = (py + j) * width + px;
        for (let a = 0; a < size; a++) background[start + a] = color;
      }
    }
    ctx.putImageData(frame, 0, 0);
  }
  return { setGrid, upload, draw };
}
