import type { Joint } from "./mascot-shape.ts";

// How the jokes of the guide animals count time. Everything follows from it, so a joke looks the same each time. `time` always runs, for breathing and blinking, and `t` counts the seconds of the joke. It is null while the animal only waits.
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), ease = (x: number) => x * x * (3 - 2 * x), out = (x: number) => 1 - (1 - x) ** 3, mix = (a: number, b: number, k: number) => a + (b - a) * k, TAU = Math.PI * 2;
export const wobble = (t: number, from: number, fast: number, soft: number) => (t < from ? 0 : Math.sin((t - from) * fast) * Math.exp(-(t - from) * soft)), during = (t: number, a: number, b: number, soft = 0.12) => ease(part(t, a, a + soft)) * (1 - ease(part(t, b - soft, b)));
export const blink = (time: number, every: number, shift = 0) => { const p = (time + shift) % every; return p < 0.14 ? 1 - Math.abs(p / 0.07 - 1) : 0; };
export const squash = (o: Joint, k: number) => o.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5);
