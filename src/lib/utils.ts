import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Default UI spring: critically damped, no overshoot. */
export const spring = { type: "spring", bounce: 0, duration: 0.35 } as const;

/** Spring for motion that follows a flick or a drag release. */
export const momentumSpring = {
  type: "spring",
  bounce: 0.2,
  duration: 0.4,
} as const;

/** Distance (px) that a release velocity (px/s) carries, like scroll deceleration. */
export function project(velocity: number, decelerationRate = 0.998) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** "smooth" unless the user asks for reduced motion. */
export function scrollBehavior(): ScrollBehavior {
  if (typeof window === "undefined") return "auto";
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}
