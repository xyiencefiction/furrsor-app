// The light of the room on the pet, and the shadow it throws on the floor. Numbers are in points of the room, 1,120 by 720.
const LIGHT = {
  day: { from: [0.1, 0.05], near: '#fffdf8', far: '#d9c0ab', to: [1.05, -0.36], shade: 'rgb(74 40 22 / .42)', aside: [-0.030, -0.022], thrown: 0.44, under: 0.60, colour: '58,32,16' },
  night: { from: [0.95, 0.15], near: '#ffe9cc', far: '#8f6a58', to: [-0.5, 0.9], shade: 'rgb(38 16 8 / .58)', aside: [0.034, -0.020], thrown: 0.50, under: 0.70, colour: '18,8,4' }
};
const FLOOR = { x: 16, y: 500, width: 720, height: 220 }, MIDDLE = [356, 463], RUG = [356, 591];
const lit = document.createElement('canvas'), around = document.createElement('canvas');

/// Draws the picture of the pet, `n` by `n` points, on `canvas` and its shadow on `floor`. `side`: how wide that picture is in the room.
export function paint(canvas, floor, pixels, n, side, isNight) {
  const L = LIGHT[isNight ? 'night' : 'day'];
  for (const c of [canvas, lit, around]) if (c.width !== n) c.width = c.height = n;
  lit.getContext('2d').putImageData(new ImageData(pixels, n, n), 0, 0);
  const g = canvas.getContext('2d'), a = around.getContext('2d'), glow = g.createRadialGradient(L.from[0] * n, L.from[1] * n, n * 0.12, L.from[0] * n, L.from[1] * n, n * 1.15);
  g.globalCompositeOperation = 'copy'; g.drawImage(lit, 0, 0);
  glow.addColorStop(0, L.near); glow.addColorStop(1, L.far); g.globalCompositeOperation = 'multiply'; g.fillStyle = glow; g.fillRect(0, 0, n, n);
  // Away from the light the coat gets darker towards its edge.
  a.globalCompositeOperation = 'copy'; a.fillStyle = '#000'; a.fillRect(0, 0, n, n); a.globalCompositeOperation = 'destination-out'; a.drawImage(lit, 0, 0);
  g.save(); g.shadowColor = L.shade; g.shadowBlur = n * 0.05 / side * 364; g.shadowOffsetX = 2 * n + L.aside[0] * n; g.shadowOffsetY = L.aside[1] * n; g.drawImage(around, -2 * n, 0); g.restore();
  g.globalCompositeOperation = 'destination-in'; g.drawImage(lit, 0, 0);

  const w = FLOOR.width / 2, h = FLOOR.height / 2, k = 0.5, c = floor.getContext('2d'); if (floor.width !== w) { floor.width = w; floor.height = h; }
  const left = MIDDLE[0] - side / 2 - FLOOR.x, top = MIDDLE[1] - side / 2 - FLOOR.y, ground = RUG[1] - FLOOR.y, dx = L.to[0], dy = L.to[1] * Math.sin(0.33), size = side / n;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.globalAlpha = L.thrown;
  // The pet itself, laid down on the floor away from the light, and a dark place right under it.
  c.setTransform(k * size, 0, -dx * k * size, -dy * k * size, k * (left + dx * (ground - top)), k * (ground + dy * (ground - top))); c.drawImage(lit, 0, 0);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-in'; c.fillStyle = `rgb(${L.colour})`; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(${L.colour},${L.under})`; c.beginPath(); c.ellipse(k * (RUG[0] - FLOOR.x), k * (ground + 2), k * 82, k * 19, 0, 0, 7); c.fill();
}
