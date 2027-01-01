import type { Eye, Googly, Joint } from "./mascot-shape.ts";
import { blink, during, ease, mix, out, part, squash, TAU, wobble } from "./mascot-time.ts";

// What the capybara does, or rather what happens to it. It looks like a broken game on purpose: a ladybug presses a red button, and each time something else goes wrong. Nothing here is a real error. Every joint only follows the time, like in the other jokes.
// site/scripts/art/mascot-glitcher.mjs makes its shape.
type Capybara = { root: Joint; flip: Joint; whole: Joint; body: Joint; trunk: Joint; head: Joint; mouth: Joint; eyes: Eye[]; ears: Joint[]; stalk: Joint; arms: Joint[]; legs: Joint[]; cap: Joint; spin: Joint; broken: Joint[]; ring: Joint; dots: Joint[]; dust: Joint[]; waves: Joint[]; stand: Joint; button: Joint; bug: Joint; face: Joint; grin: Joint; peeks: Googly[] };

/** When each thing goes wrong, in seconds. To tune the joke, change these. `pose`, `sink`, `blocks`, `fling` and `own` begin with a press of the button. */
export const AT = { pose: 1.3, sink: 3.9, blocks: 7.3, fling: 9.0, load: 12.4, fine: 13.4, own: 14.4, back: 15.7 };
export const LONG = 16.9;
const PRESSES = [AT.pose, AT.sink, AT.blocks, AT.fling, AT.own];
/** Where the bug waits, and where its button stands. */
const HOME = [0.51, 0.17], BUTTON = [0.37, 0.17, 0.066];
/** A number from -1 to 1 that looks like chance, and is the same each time. */
const chance = (i: number) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

/** A capybara stays calm while everything about it breaks. */
export function capybara(c: Capybara, time: number, t: number | null) {
  const j = t ?? -1, idle = t === null, { pose, sink, blocks, fling, load, fine, own, back } = AT;
  const posed = j >= pose && j < sink, sunk = j >= sink && j < blocks, blocky = j >= blocks && j < fling;
  // 1. Somebody forgot its walk, so it glides with its arms out. It turns in one step, like a picture.
  const slide = part(j, pose + 0.4, sink - 0.2);
  // 2. The ground forgets to hold it. It swims around like a shark, and looks at you before it comes up.
  const dive = ease(part(j, sink + 0.15, sink + 0.75)), swim = ease(part(j, sink + 0.7, sink + 2.75)), a = TAU * 2 * swim, swims = sunk && swim > 0 && swim < 1;
  // 4. It shakes, flies off and comes back upside down.
  const leaves = fling + 1.0, falls = fling + 1.65, lands = fling + 1.77, shakes = j >= fling && j < leaves ? part(j, fling + 0.05, leaves) : 0, step = Math.floor(j * 30), up = part(j, leaves, leaves + 0.16), stuck = j >= lands && j < fine, away = j >= leaves + 0.16 && j < falls, over = j >= falls && j < fine, thud = wobble(j, lands, 30, 6), pop = wobble(j, fine, 24, 6) + wobble(j, blocks, 24, 7) + 0.6 * wobble(j, pose, 30, 9);
  const x = posed ? -0.5 * (1 - Math.abs(2 * slide - 1)) : swims ? -0.25 + 0.25 * Math.cos(a) : 0, z = swims ? 0.3 * Math.sin(a) : 0, yaw = posed && slide > 0.5 && slide < 1 ? -Math.PI / 2 : swims ? Math.atan2(-0.25 * Math.sin(a), 0.3 * Math.cos(a)) : 0;
  c.root.position.set(x, 0, z); c.root.rotation.set(0, 0, 0);
  const deep = sunk ? dive * (0.44 + 0.075 * during(j, sink + 0.75, sink + 2.5, 0.3) + 0.006 * Math.sin(j * 7)) : 0;
  c.flip.rotation.set(over ? Math.PI : up > 0 && up < 1 ? -2 * up : 0, yaw + (up > 0 && up < 1 ? 9 * up : 0), over ? 0.07 * thud : 0);
  c.flip.position.set(0.02 * shakes * chance(step), over ? mix(3.4, 0.05, part(j, falls, lands)) : 0.25 - deep + 3.2 * (up < 1 ? up * up : 0), 0.02 * shakes * chance(step + 50)); squash(c.flip, 0.16 * pop + 0.14 * thud);
  c.whole.visible = !blocky && !away;
  // The animal itself hardly moves. That is the joke.
  const b = c.body, rush = 1 - dive; b.rotation.set(0, 0, 0.16 * shakes * chance(step + 9) + (idle ? 0.018 * Math.sin(time * 0.9) : 0)); b.scale.set(1 + 0.3 * shakes * chance(step + 21), 1 + 0.35 * shakes * chance(step + 33), 1 + 0.3 * shakes * chance(step + 45)); squash(c.trunk, 0.012 * Math.sin(time * 1.6));
  const stiff = posed || (sunk && rush > 0), kicks = stuck && j < load ? 1 : 0;
  c.arms.forEach((m, i) => { const s = i ? -1 : 1; m.rotation.set(shakes * 3 * chance(step + 60 + i), 0, stiff ? s * (Math.PI / 2) : s * 0.42 + shakes * 3 * chance(step + 70 + i)); m.scale.set(1, 1 + 1.6 * shakes * Math.abs(chance(step + 80 + i)), 1); });
  c.legs.forEach((l, i) => { const s = i ? -1 : 1; l.rotation.set(shakes * 2 * chance(step + 90 + i) + kicks * 0.5 * Math.sin(j * 5 + i * 2.4), 0, s * (stiff ? 0 : 0.06) + (stuck ? s * 0.22 : 0)); l.scale.set(1, 1 + 1.2 * shakes * Math.abs(chance(step + 95 + i)), 1); });
  // It chews all the time, and it looks at the bug only once.
  const chews = !(j >= load && j < fine), jaw = chews ? Math.sin(time * 5.2) : 0, looks = during(j, own + 0.55, back - 0.05, 0.3), glance = during(j, sink + 2.75, blocks, 0.2), shut = blink(time, 4.6, 0.8);
  c.head.rotation.set(0.24 * looks, 0.75 * looks + (idle ? 0.22 * Math.sin(time * 0.4) : 0), 0.35 * shakes * chance(step + 12)); squash(c.head, 0.006 * jaw); c.mouth.position.x = 0.0035 * jaw; c.stalk.rotation.set(0, 0.1 * jaw, 0.16 * jaw);
  c.eyes.forEach((e) => { e.mood(Math.max(0.42 - 0.12 * glance, shut)); e.look(1.1); }); c.ears.forEach((e, i) => { const s = i ? -1 : 1, twitch = during((time + i * 1.7) % 5.3, 4.9, 5.2, 0.08); e.rotation.set(0, 0, -s * (0.5 + 0.5 * twitch)); });
  // 3. Its picture is missing, and then most of its corners too.
  const tick = Math.floor((j - blocks) * 7), cube = blocky && j > blocks + 0.85; c.broken.forEach((o, i) => { o.visible = blocky && (i === 1) === cube; o.position.set(0, 0.006, 0); o.rotation.set(0, (blocky && tick % 3 === 2 ? 0.35 : 0) * (i ? -1 : 1), 0); squash(o, 0.16 * (i ? wobble(j, blocks + 0.85, 24, 7) : pop)); });
  // The cap is always all right. It sits on whatever is left, and comes down late.
  const cap = c.cap, floats = part(j, lands + 0.25, lands + 1.35); cap.visible = !away && !(over && floats === 0); cap.scale.setScalar(1);
  if (blocky) { cap.position.set(0, cube ? 0.354 : 0.516, cube ? 0 : 0.02); cap.rotation.set(0, 0, 0); cap.position.y += 0.05 * Math.abs(pop); }
  else if (over) { cap.position.set(mix(-0.25 * Math.sin(floats * 9), 0.075, ease(floats)), mix(1.5, 0.303, 1 - (1 - floats) ** 1.4), -0.02); cap.rotation.set(0.1, 0, 0.3 * Math.sin(floats * 9 + 1) * (1 - floats) - 0.14 * floats + 0.2 * wobble(j, lands + 1.35, 20, 6)); }
  else { cap.position.set(0, 0.16, -0.02); cap.quaternion.identity(); for (const o of [c.head, c.body, c.whole, c.flip]) { cap.position.multiply(o.scale).applyQuaternion(o.quaternion).add(o.position); cap.quaternion.premultiply(o.quaternion); } }
  const fast = swims || shakes > 0 || (over && floats > 0 && floats < 1); c.spin.rotation.y = fast ? j * 34 : idle ? time * 1.3 : j * 1.3 + 2.2 * out(part(j, fine, fine + 1)) * 3;
  // Waves in the pavement, and dust where it lands.
  c.waves.forEach((o, i) => { const k = (j * 1.1 + i * 0.5) % 1; o.visible = sunk && dive > 0.3; o.position.set(0, 0.008, 0); o.scale.set(0.6 + 1.1 * k, Math.max(0.05, 1 - k), 0.6 + 1.1 * k); });
  const cloud = part(j, lands, lands + 0.6); c.dust.forEach((o, i) => { const q = (i / 4) * TAU + 0.5; o.visible = cloud > 0 && cloud < 1; o.position.set(Math.sin(q) * (0.14 + 0.2 * out(cloud)), 0.05 + 0.05 * cloud, Math.cos(q) * (0.14 + 0.2 * out(cloud))); o.scale.setScalar(Math.max(0.01, 1.3 * Math.sin(Math.sqrt(cloud) * Math.PI))); });
  // 5. Everything stops while it loads, and then it is fine again.
  c.ring.visible = j >= load && j < fine; c.ring.position.set(0, 0.52, 0); const turns = Math.floor((j - load) * 14); c.dots.forEach((o, i) => o.scale.setScalar(1.15 - 0.11 * ((((turns - i) % 8) + 8) % 8)));
  // The bug stays beside its button, whatever the capybara does.
  c.stand.position.set(-x, 0, -z); let hop = 0, high = 0, down = 0, laughs = 0;
  for (const p of PRESSES) { const there = part(j, p - 0.3, p), home = part(j, p + 0.14, p + 0.42); hop += there * (1 - home); high += 0.13 * 4 * (there * (1 - there) + home * (1 - home)); down += during(j, p - 0.03, p + 0.2, 0.05); if (p !== own) laughs += during(j, p + 0.45, p + 1.3, 0.1); }
  c.button.position.y = 0.036 - 0.018 * down;
  // The last press is one too many: the ground forgets the bug too, and the sky gives it back.
  const drop = part(j, own + 0.8, own + 1.1), again = part(j, back, back + 0.2), stands = drop === 0 || again > 0, bounce = wobble(j, back + 0.2, 26, 6), g = c.bug;
  g.visible = drop < 1 || again > 0; g.position.set(mix(HOME[0], BUTTON[0], ease(hop)), (BUTTON[2] - 0.018 * down) * hop + high + 0.018 * laughs * Math.abs(Math.sin(j * 17)) + (stands ? 1.9 * (drop > 0 ? 1 - again * again : 0) : -0.22 * drop * drop), mix(HOME[1], BUTTON[1], hop));
  const watches = during(j, pose + 0.3, own - 0.35, 0.15), sky = during(j, leaves + 0.05, falls, 0.08), worried = during(j, own + 0.45, own + 0.85, 0.05); g.rotation.set(0, -0.95 * watches * (1 - hop) - 0.25, 0.06 * laughs * Math.sin(j * 34)); squash(g, 0.22 * bounce + 0.1 * down);
  c.face.rotation.set(-0.6 * sky + 0.35 * worried, idle ? 0.25 * Math.sin(time * 0.7) : 0, 0); c.grin.scale.set(1 + 0.25 * laughs, worried ? -1 : 1 + 0.35 * laughs, 1);
  c.peeks.forEach((e) => { e.mood(idle ? blink(time, 3.1, 0.4) : laughs > 0.5 ? 0.35 : 0, idle ? -0.5 + 0.3 * Math.sin(time * 0.7) : watches ? -0.3 : 0, worried ? -0.9 : sky ? 0.8 : 0, worried ? 0.5 : 1); });
}
