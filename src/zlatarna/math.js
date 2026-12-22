export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));

export const smooth = (from, to, x) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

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
