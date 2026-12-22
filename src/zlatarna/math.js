export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));

export const smooth = (from, to, x) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

// Smooth curve through points that only go up, without a jerk at any of them
export function curve(xs, ys) {
  const last = xs.length - 1;
  const slope = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / Math.max(1, x - xs[i]));
  const tangent = xs.map((x, i) => {
    if (i === 0 || i === last || slope[i - 1] * slope[i] <= 0) return 0;
    return (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i]);
  });
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[last]) return ys[last];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return ys[i] * (2 * t3 - 3 * t2 + 1) + ys[i + 1] * (3 * t2 - 2 * t3) + h * tangent[i] * (t3 - 2 * t2 + t) + h * tangent[i + 1] * (t3 - t2);
  };
}

// Runs step(0 to 1) for `ms`, returns a function that cancels it
export function animate(ms, step) {
  const start = performance.now();
  let raf = 0;
  const tick = (now) => {
    const t = clamp((now - start) / ms);
    step(t);
    if (t < 1) raf = requestAnimationFrame(tick);
  };
  step(0);
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
