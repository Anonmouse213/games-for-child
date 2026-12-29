// A burst of little tiles in the picture's own colours.

export function confetti(canvas, colours) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const ctx = canvas.getContext('2d');
  const w = canvas.width = innerWidth, h = canvas.height = innerHeight;
  const bits = Array.from({ length: 130 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return {
      x: side < 0 ? -10 : w + 10, y: h * (0.55 + Math.random() * 0.25),
      vx: -side * w * (0.15 + Math.random() * 0.65), vy: -h * (0.55 + Math.random() * 0.75),
      size: 9 + Math.random() * 13, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 11,
      wait: Math.random() * 0.5, colour: '#' + colours[i % colours.length],
    };
  });
  const began = performance.now();
  let frame = requestAnimationFrame(function draw(now) {
    const t = (now - began) / 1000;
    ctx.clearRect(0, 0, w, h);
    for (const b of bits) {
      const s = t - b.wait;
      if (s < 0) continue;
      ctx.save();
      ctx.translate(b.x + b.vx * s * (1 - s * 0.12), b.y + b.vy * s + h * 0.62 * s * s);
      ctx.rotate(b.turn + b.spin * s);
      ctx.scale(1, Math.cos(b.turn + s * 7)); // tumbling
      ctx.fillStyle = b.colour;
      ctx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size);
      ctx.restore();
    }
    if (t < 3.6) frame = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, w, h);
  });
  return () => { cancelAnimationFrame(frame); ctx.clearRect(0, 0, w, h); };
}
