let frame;

export function celebrate(canvas) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  cancelAnimationFrame(frame);

  const width = canvas.width = canvas.clientWidth;
  const height = canvas.height = canvas.clientHeight;
  const colors = ['#DFBF7D', '#C2E5DF', '#C5B6D4', '#78AABF', '#EF907F'];
  const particles = Array.from({ length: 150 }, (_, index) => ({
    delay: (index % 3) * 0.22,
    x: width * (index % 2 ? 0.23 : 0.77),
    vx: (Math.random() - 0.5) * width,
    vy: height * (0.8 + Math.random() * 0.65),
    spin: Math.random() * 8 - 4,
    color: colors[index % colors.length],
    shape: index % 5
  }));

  const start = performance.now();
  function draw(now) {
    const elapsed = (now - start) / 1000;
    ctx.clearRect(0, 0, width, height);
    if (elapsed > 3.2) return;
    for (const particle of particles) {
      const t = elapsed - particle.delay;
      if (t < 0) continue;
      const y = height - particle.vy * t + height * 0.47 * t * t;
      if (y > height + 20) continue;
      ctx.save();
      ctx.translate(particle.x + particle.vx * t, y);
      ctx.rotate(particle.spin * t);
      ctx.fillStyle = particle.color;
      ctx.font = '15px serif';
      if (particle.shape < 2) {
        ctx.fillRect(-3, -3, particle.shape ? 17 : 7, 5);
      } else {
        ctx.fillText(['❋', '❧', '✦'][particle.shape - 2], -6, 5);
      }
      ctx.restore();
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
}
