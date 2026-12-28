export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));

export const smooth = (from, to, x) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** A smooth curve through rows of [time, ...fields] (cubic, with the slope of the neighbours at each row). */
export function pose({ fields, rows }, time) {
  const at = clamp(time, rows[0][0], rows.at(-1)[0]);
  const last = Math.max(0, rows.findIndex((row) => row[0] >= at) - 1);
  const [a, b] = [rows[last], rows[last + 1]];
  const before = rows[last - 1] ?? a;
  const after = rows[last + 2] ?? b;
  const span = b[0] - a[0];
  const t = (at - a[0]) / span;
  const value = (k) => {
    const from = before === a ? 0 : ((b[k] - before[k]) / (b[0] - before[0])) * span;
    const to = after === b ? 0 : ((after[k] - a[k]) / (after[0] - a[0])) * span;
    const rest = b[k] - a[k];
    return a[k] + t * (from + t * (3 * rest - 2 * from - to + t * (from + to - 2 * rest)));
  };
  return Object.fromEntries(fields.map((name, k) => [name, value(k + 1)]));
}

// A number that follows its target without a jerk, even when the target jumps (a critically damped spring).
// time = about how many seconds it is behind
export function spring() {
  let value = 0;
  let speed = 0;
  const jump = (target) => {
    value = target;
    speed = 0;
  };
  return {
    get value() {
      return value;
    },
    get direction() {
      return speed < 0 ? -1 : 1;
    },
    jump,
    step(target, dt, time) {
      const rate = 2 / time;
      const keep = Math.exp(-rate * dt);
      const away = value - target;
      const push = (speed + rate * away) * dt;
      speed = (speed - rate * push) * keep;
      value = target + (away + push) * keep;
      if (Math.abs(value - target) < 0.0005 && Math.abs(speed) < 0.005) jump(target);
    },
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

/** Resolves once `part` (0 to 1) of the element has been on the screen. */
export const whenSeen = (el, part) =>
  new Promise((resolve) => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.intersectionRatio >= part)) return;
      observer.disconnect();
      resolve();
    }, { threshold: part });
    observer.observe(el);
  });
