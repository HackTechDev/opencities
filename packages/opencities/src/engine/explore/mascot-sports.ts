import type { Eye, Joint, Skin } from "./mascot-shape.ts";
import { blink, clamp, during, ease, mix, out, part, squash, TAU, wobble } from "./mascot-time.ts";

// What the turtle and the pig do. site/scripts/art/mascot-athletes.mjs makes their shapes.
type Turtle = { root: Joint; body: Joint; head: Joint; face: Skin; smile: Joint; gasp: Joint; eyes: Eye[]; goggles: Joint; arms: Joint[]; legs: Joint[]; whirl: Joint; shell: Joint; trail: Joint; steam: Joint[]; dust: Joint[] };
type Arm = { up: Joint; big: Joint; fore: Joint; thick: Joint };
type Pig = { root: Joint; turn: Joint; body: Joint; fat: Joint; fit: Joint; head: Joint; face: Skin; snout: Joint; jaw: Joint; smile: Joint; cheeks: Joint[]; eyes: Eye[]; ears: Joint[]; sweat: Joint; arms: Arm[]; legs: Joint[]; tail: Joint; belt: Joint; halves: Joint[]; buckle: Joint; hotdog: Joint; bites: Joint[]; drool: Joint; burp: Joint };

const RED: [number, number, number] = [0.93, 0.13, 0.13], BLUSH: [number, number, number] = [1, 0.3, 0.36];

/** A turtle runs so fast that its shell can't keep up. Then it notices that it is naked. */
export function turtle(c: Turtle, time: number, t: number | null) {
  const j = t ?? -1, idle = t === null, off = 3.0, stop = 5.2, shy = 7.45, back = 9.35, hop = 10.5, home = 10.95, R = 0.56, lap = part(j, off, stop), runs = lap > 0 && lap < 1, bare = j >= off && j < home;
  // It starts to its left, runs five times around its own shell, and brakes beside it.
  const a = 1.5 + 29.2 * (1 - (1 - lap) ** 1.3), far = R * out(part(j, off, off + 0.22)), side = ease(part(j, back, hop)), jump = part(j, hop, home), from = [R * Math.sin(30.7), R * Math.cos(30.7)], beside = [-0.3, 0.1];
  const x = !bare ? 0 : runs ? far * Math.sin(a) : mix(mix(from[0], beside[0], side), 0, jump), z = !bare ? 0 : runs ? far * Math.cos(a) : mix(mix(from[1], beside[1], side), 0, jump);
  c.root.position.set(x, 0, z); c.root.rotation.set(0, 0, 0);
  const winds = during(j, 2.05, off + 0.02, 0.15), steps = side > 0 && side < 1 ? 1 : 0, hero = during(j, 5.45, 6.55, 0.15), sees = during(j, 6.55, 7.0, 0.1), looks = during(j, 6.95, shy, 0.1), hides = ease(part(j, shy, shy + 0.12)) * (1 - ease(part(j, hop, hop + 0.1))), shiver = hides * Math.sin(j * 70), lands = wobble(j, home, 26, 7), brakes = during(j, stop - 0.25, stop + 0.25, 0.12);
  // One step, as slowly as only a turtle can.
  const slow = ease(part(j, 0.45, 1.15)) * (1 - ease(part(j, 1.35, 1.95)));
  const heading = winds > 0.01 && j < off ? 1.5 * ease(part(j, 2.0, 2.3)) : runs ? a + Math.PI / 2 : 0, b = c.body; b.rotation.order = "YXZ";
  b.rotation.set(-0.3 * winds * (j < off ? 1 : 0) + (runs ? 0.42 - 0.8 * brakes : 0) - 0.08 * hero + 0.14 * hides, heading + 0.7 * looks * 0.6 + 0.3 * steps, 0.05 * slow + 0.03 * winds * Math.sin(j * 80) + 0.02 * shiver + 0.1 * steps * Math.sin(j * 26) + (idle ? 0.025 * Math.sin(time * 1.1) : 0));
  b.position.set(0, 0.085 + 0.006 * winds * Math.abs(Math.sin(j * 60)) + 0.02 * steps * Math.abs(Math.sin(j * 26)) + 4 * 0.33 * jump * (1 - jump) * (jump < 1 ? 1 : 0), 0); squash(b, 0.01 * Math.sin(time * 1.9) + 0.22 * lands + 0.1 * during(j, hop - 0.15, hop + 0.05, 0.08) - 0.12 * Math.sin(jump * Math.PI) + 0.25 * wobble(j, stop, 22, 7));
  // The shell stays where it is, spins, and only then falls down.
  const s = c.shell, falls = part(j, off + 0.5, off + 0.62) ** 2, thud = wobble(j, off + 0.62, 22, 4);
  if (bare) { s.position.set(-x, mix(0.1, 0.0, falls) + 0.02 * Math.sin(Math.min(j - off, 0.5) * 30) * (1 - falls), -z); s.rotation.set(0, 1.5 - TAU * 2.24 * out(part(j, off, off + 0.6)), 0.2 * thud); s.scale.set(1 + 0.1 * Math.abs(thud), 1 - 0.14 * Math.abs(thud), 1 + 0.1 * Math.abs(thud)); }
  else { s.position.copy(b.position); s.quaternion.copy(b.quaternion); s.scale.copy(b.scale); s.rotation.z += 0.05 * winds * Math.sin(j * 95); }
  // Legs, or what can still be seen of them.
  const blur = (winds > 0.5 && j < off) || (runs && lap < 0.93); c.whirl.visible = blur; c.whirl.rotation.order = "YXZ"; c.whirl.rotation.set(j * 31, heading, 0);
  c.legs.forEach((l, i) => { const q = i ? -1 : 1; l.visible = !blur; l.rotation.set(-0.75 * slow * (i ? 0 : 1) - 0.5 * brakes + 0.5 * steps * Math.sin(j * 26 + i * Math.PI), 0, q * (0.05 - 0.2 * hides + 0.12 * hero)); });
  // In its shell its arms come out of the holes. Without it they sit on its narrow body.
  const inside = bare ? Math.max(1 - part(j, off, off + 0.08), ease(jump)) : 1;
  c.arms.forEach((m, i) => { const q = i ? -1 : 1, fist = i ? 0 : hero; m.position.x = q * mix(0.08, 0.134, inside); m.rotation.set(0.55 * slow * (i ? -1 : 1) + (j < off ? winds * 1.3 * Math.sin(j * 24 + i * Math.PI) : 0) + (runs ? 1.15 - 2 * brakes : 0) - 0.95 * hides - 0.5 * sees, 0, q * (0.5 + 0.2 * inside + 2.2 * fist + (i ? 0.35 * hero : 0) - 1.02 * hides + 1.2 * Math.sin(jump * Math.PI) + (runs ? -0.1 : 0))); });
  // The head: to you, down at itself, to its shell, and to you again.
  const shame = ease(part(j, shy, shy + 0.15)) * (1 - ease(part(j, home + 0.25, home + 0.9))); c.head.position.y = 0.235 + 0.012 * hero - 0.02 * hides - 0.07 * Math.max(0, lands) + 0.05 * wobble(j, off - 0.9, 14, 5);
  c.head.rotation.set(-0.16 * hero + 0.62 * sees + 0.1 * slow - 0.1 * winds + 0.1 * shame, 1.15 * looks - 0.3 * steps + (idle ? 0.3 * Math.sin(time * 0.45) : 0), 0.05 * shiver + 0.06 * slow); squash(c.head, 0.18 * lands);
  // It blushes from the chin up, until steam comes out.
  const fill = mix(-0.06, 0.24, part(j, shy + 0.1, shy + 1.0)), fade = 1 - ease(part(j, home + 0.35, 12.4)), level = 0.9 * fade; c.face.tint(BLUSH, j > shy && fade > 0.001 ? (p) => level * clamp((fill - p.y) / 0.035) : null);
  const hot = part(j, shy + 1.0, back + 0.15); c.steam.forEach((o, i) => { const q = i ? -1 : 1, k = (hot * 3) % 1; o.visible = hot > 0 && hot < 1; o.position.set(q * (0.17 + 0.16 * k), 0.12 + 0.14 * k, 0.02); o.scale.setScalar(0.15 + 0.95 * Math.sin(Math.sqrt(k) * Math.PI)); });
  const puffs = part(j, off, off + 0.55); c.dust.forEach((o, i) => { o.visible = puffs > 0 && puffs < 1; o.position.set(-x - 0.1 - 0.1 * i - 0.12 * puffs, 0.05 + 0.05 * i * puffs, -z + 0.07 * (i - 1)); o.scale.setScalar(Math.sin(Math.sqrt(puffs) * Math.PI) * (1.3 - 0.2 * i)); });
  c.trail.visible = runs; c.trail.position.set(-x, 0, -z); c.trail.rotation.y = a; const k = Math.max(0.02, Math.min(part(j, off + 0.1, off + 0.4), 1 - part(j, stop - 0.35, stop))); c.trail.scale.set(far / R || 0.01, k, far / R || 0.01);
  // Goggles down for the run, and up again for the applause.
  const down = ease(part(j, 1.98, 2.1)) * (1 - ease(part(j, 5.4, 5.55))); c.goggles.rotation.x = -0.72 * (1 - down) + 0.1 * wobble(j, 2.1, 30, 8);
  const fright = Math.max(out(part(j, 6.9, 6.96)) * (1 - ease(part(j, 8.9, 9.1))), 0.75 * during(j, hop, home + 0.3, 0.05)), glad = hero > 0.5, shut = idle ? 0.34 + 0.6 * blink(time, 5.2, 1) : glad ? 1 : j < 2 ? 0.42 : Math.max(0.3 * steps, 0.5 * during(j, home + 0.9, 12.5, 0.15), blink(j, 50, 39.0));
  c.eyes.forEach((e) => { e.visible = down < 0.5; e.mood(shut, fright, looks > 0.5 && j < shy ? 0.5 : 0, 0); e.look(); });
  const gasps = fright > 0.3 && !steps; c.gasp.visible = gasps; c.gasp.scale.setScalar(0.6 + 0.5 * fright); c.smile.visible = !gasps; c.smile.scale.set(glad ? 1.3 : steps ? 1.25 : 1, glad ? 1.3 : steps ? 0.35 : j > home ? 0.5 : 0.8, 1);
}

/** A pig gets into shape in ten seconds, and a hot dog gets it out of shape in two. */
export function pig(c: Pig, time: number, t: number | null) {
  const j = t ?? -1, idle = t === null, floor = 2.3, flips = 4.65, up = 6.95, lunch = 9.05, grabs = 10.35, eats = 10.6, bite = 0.2, gulp = eats + 6 * bite + 0.15, burst = 12.75;
  // A muscle comes with each push-up, and the waist goes with each sit-up.
  const reps = (from: number, each: number, n: number) => { const k = clamp((j - from) / each, 0, n), i = Math.min(n - 1, Math.floor(k)); return { k, done: (i + ease(part(k - i, 0.45, 0.8))) / n, high: k > 0 && k < n ? 0.5 - 0.5 * Math.cos(k * TAU) : 0 }; };
  const push = reps(floor + 0.3, 0.4, 5), sit = reps(flips + 0.4, 0.45, 4), sags = ease(part(j, gulp + 0.1, burst - 0.1)), arm = push.done * (1 - sags), fit = sit.done * (1 - sags), lies = during(j, floor - 0.05, flips + 0.15, 0.25), rolls = during(j, flips - 0.05, up, 0.3);
  const spring = part(j, up - 0.1, up + 0.3), pose = during(j, 7.35, 8.3, 0.12), crab = during(j, 8.35, lunch, 0.12), flex = Math.abs(Math.sin((j - 7.35) * 9.5)) * (pose + crab), thud = wobble(j, lunch + 0.22, 24, 6), no = during(j, 9.55, 10.25, 0.12), peek = during(j, 9.95, 10.25, 0.06), eating = j > eats && j < gulp ? 1 : 0, chew = eating * Math.abs(Math.sin(((j - eats) / bite) * Math.PI)), bang = wobble(j, burst, 20, 3.6);
  const swell = 0.28 * ease(part(j, gulp + 0.1, burst)) * (1 - ease(part(j, burst + 0.3, 13.9))), pokes = wobble(j, 0.4, 26, 6) + wobble(j, 0.75, 26, 6), sighs = Math.sin(time * 2.1) * 0.012, tugs = during(j, 1.35, 2.0, 0.1), snap = ease(part(j, 1.85, 1.95)), worn = j > 1.02 && j < burst;
  c.root.position.set(0, 0.02 * Math.abs(thud), 0); c.root.rotation.set(0, 0, 0);
  // On the floor it is seen from the side.
  c.turn.rotation.y = 1.15 * lies + 1.15 * rolls * (1 - lies) + (spring > 0 && spring < 1 ? TAU * ease(spring) : 0) - (pose > 0 ? 0.12 * Math.sin((j - 7.35) * 3.3) * pose : 0); c.turn.position.y = 4 * 0.14 * spring * (1 - spring);
  const press = lies * (1 - 0.5 * rolls), girth = mix(0.17, 0.085, fit), low = girth - 0.055, tilt = press * (1.5 - 0.34 * push.high), sits = rolls * (1 - press) * -(1.42 - 1.05 * sit.high);
  const b = c.body; b.rotation.set(tilt + sits + 0.15 * crab, 0, (idle ? 0.03 * Math.sin(time * 1.2) : 0) + 0.05 * tugs * Math.sin(j * 26)); b.position.y = mix(0.125, low + 0.02, Math.max(press, rolls)); squash(b, sighs - 0.1 * during(j, 1.8, 2.05, 0.08) + 0.2 * thud - 0.08 * Math.sin(spring * Math.PI) + 0.05 * (crab + pose) * flex);
  c.legs.forEach((l, i) => { const s = i ? -1 : 1; l.position.y = b.position.y; l.rotation.set(1.45 * press - 1.15 * rolls * (1 - press), 0, s * (0.1 * (pose + crab) + 0.05)); });
  // The soft body shrinks into the hard one, and comes back.
  const F = c.fat, H = c.fit, wave = 0.05 * pokes + 0.11 * bang + 0.03 * eating * Math.sin(j * 30), thin = mix(1, 0.52, fit) * (1 - 0.12 * snap * (worn ? 1 : 0) * (1 - fit) * (1 - sags)); F.visible = fit < 0.97; F.scale.set(mix(thin, 0.64, fit) * (1 + swell + wave), mix(1, 0.9, fit) * (1 - 0.6 * wave), thin * (1 + 1.25 * swell + wave * 1.3)); H.visible = fit > 0.03; H.scale.set(mix(0.72, 1, fit), mix(0.9, 1, fit), mix(0.8, 1, fit) * (1 + 0.04 * flex));
  // Arms: upper arm, forearm, and what has grown on them.
  c.arms.forEach(({ up: u, big, fore, thick }, i) => {
    const s = i ? -1 : 1, grown = arm * (1 + 0.28 * flex + 0.5 * wobble(push.k, Math.round(push.k), 9, 3) * lies), helps = tugs + 0.9 * during(j, 1.02, 1.5, 0.1), holds = during(j, grabs, gulp, 0.12), pats = during(j, 13.2, 14.5, 0.2) + during(j, 0.25, 1.0, 0.1), begs = no * (1 - peek);
    u.position.set(s * mix(0.14, 0.185, fit), mix(0.235, 0.25, fit), mix(0.01, 0, fit)); u.scale.setScalar(mix(1, 1.18, clamp(arm))); big.visible = grown > 0.03; big.scale.setScalar(Math.max(0.01, mix(0.55, 1.05, grown))); thick.visible = grown > 0.03; thick.scale.setScalar(Math.max(0.01, mix(0.6, 1, grown)));
    const rest = (0.38 + 0.25 * fit) * (1 - 0.85 * holds), lift = pose * 1.3 + crab * 0.35 + rolls * (1 - press) * 1.9 - begs * 0.1;
    u.rotation.set(-1.5 * press + 0.45 * press * (1 - push.high) * 1.3 - 0.85 * helps - 0.62 * pats - 1.5 * holds - 0.55 * crab + 0.05 * no * Math.sin(j * 40), 0, s * (rest + lift - 0.3 * press + 0.05 * pats * Math.sin(j * 13) ));
    fore.rotation.set(-0.9 * press * (1 - push.high) * 1.1 - 0.75 * helps - 0.8 * pats - 0.35 * holds - 0.9 * crab - 0.15, 0, s * (1.3 * pose - 0.75 * crab - 0.55 * pats + 2.1 * rolls * (1 - press) - 0.5 * helps + 0.18 * flex * pose));
  });
  // The belt goes on over the belly, and leaves in three pieces.
  const B = c.belt, on = ease(part(j, 1.02, 1.5)), gone = part(j, burst, burst + 0.75), loose = 1.02 + 0.16 * (1 - snap) + 0.4 * sags * (1 - sags), wide = Math.max(0.184 * F.scale.x, 0.105) * loose, deep = Math.max(0.188 * F.scale.z, 0.087) * loose;
  B.visible = j > 1.02 && gone < 1; B.position.set(0, mix(-0.09, 0.1, on), mix(0.02 * F.scale.z, -0.002, fit)); B.scale.set(1, 1, 1); B.rotation.set(0.1 * tugs * Math.sin(j * 30), 0, 0.06 * tugs * Math.sin(j * 24) + 0.04 * sags * (gone > 0 ? 0 : 1) * Math.sin(j * 90));
  c.halves.forEach((o, i) => { const s = i ? -1 : 1; o.position.set(s * 0.75 * gone, 1.7 * gone * (0.72 - gone), 0.1 * gone); o.scale.set(wide, 1, deep); o.rotation.set(0.5 * gone, s * 3 * gone, -s * 6 * gone); });
  c.buckle.position.set(0, 1.9 * gone * (0.72 - gone), deep + 0.85 * gone); c.buckle.scale.setScalar(1 + 0.25 * sags * (1 - Math.min(1, gone * 9)) * Math.abs(Math.sin(j * 40)) + 0.5 * gone); c.buckle.rotation.set(gone * 17, 0, gone * 9);
  // Lunch falls from the sky. It slides into the mouth, one bite after the other.
  const D = c.hotdog, drop = part(j, lunch, lunch + 0.22), lift = ease(part(j, grabs, eats)), eaten = clamp((j - eats) / bite, 0, 6), n = Math.floor(eaten + 0.35); D.visible = drop > 0 && n < 6; const size = mix(1.3, 0.82, lift), mouth = b.position.y + 0.365;
  D.position.set(mix(0, (n < 6 ? (2.5 - Math.min(5.3, eaten)) * 0.11 : 0) * size, lift), mix(2.6 * (1 - drop * drop), 0, drop) + mix(0.012 * Math.max(0, thud), mouth - 0.07 * size, lift), mix(0.36, 0.245, lift)); D.rotation.set(0.25 * lift, 0, 0.05 * thud + 0.05 * eating * Math.sin(j * 40)); D.scale.set(size * (1 + 0.1 * Math.max(0, thud)), size * (1 - 0.3 * Math.max(0, thud)), size);
  c.bites.forEach((o, i) => { o.visible = i >= n; });
  // The head wants to be strong too.
  const wants = during(j, 9.3, 9.6, 0.08) + peek, nap = during(j, 13.15, 14.55, 0.25), d = c.head; d.position.set(0, mix(0.3, 0.325, fit) - 0.012 * Math.max(0, thud), mix(0.015, 0, fit)); d.scale.setScalar(mix(1, 0.88, fit) * (1 + 0.03 * chew));
  d.rotation.set(0.42 * during(j, 0.15, 1.0, 0.15) + 0.35 * tugs * (1 - snap) - 1.0 * press + 0.25 * rolls * (1 - press) - 0.1 * pose + 0.2 * crab + 0.22 * wants + 0.12 * eating * Math.sin((j / bite) * TAU) - 0.3 * during(j, gulp, gulp + 0.35, 0.1) + 0.3 * during(j, gulp + 0.5, burst, 0.1) - 0.2 * nap, 0.95 * no * (1 - 0.35 * peek) + (idle ? 0.3 * Math.sin(time * 0.6) : 0) - 0.3 * press, 0.1 * pose * Math.sin((j - 7.35) * 3.3) + 0.03 * no * Math.sin(j * 70));
  const effort = Math.max(press * push.high, rolls * (1 - press) * sit.high, tugs * (1 - snap)); c.face.tint(RED, effort > 0.01 || flex > 0.01 || no > 0.01 ? () => 0.3 * Math.max(effort, 0.6 * flex, 0.5 * no) : null); c.cheeks.forEach((o, i) => { const full = eating * (0.75 + 0.35 * Math.abs(Math.sin(j * 15 + i))) * Math.min(1, eaten / 1.5) + during(j, gulp - 0.1, gulp + 0.12, 0.08); o.scale.setScalar(0.85 + 0.5 * Math.min(1.1, full)); });
  const fright = Math.max(during(j, 9.28, 9.56, 0.05), peek, during(j, burst - 0.4, burst + 0.45, 0.06)), squints = effort > 0.35 || pose > 0.5 || crab > 0.5, shut = idle ? blink(time, 3.6, 0.6) : nap ? 1 : squints ? (crab > 0.5 ? 0.45 : 0.95) : no ? 0.95 : eating ? 0.95 : Math.max(0.45 * during(j, 0.15, 1.0, 0.1), blink(j, 50, 41.6), blink(j, 50, 35.5));
  c.eyes.forEach((e) => { e.mood(shut, fright, peek ? -0.95 : 0, j < 10 ? -0.5 : peek ? -0.4 : 0); e.look(); });
  const open = Math.max(eating * (1 - chew), 0.55 * wants, 0.6 * during(j, burst, burst + 0.45, 0.06), during(j, 13.3, 13.65, 0.05), 0.35 * crab); c.jaw.visible = open > 0.05; c.jaw.scale.set(1, 0.3 + 0.95 * open, 1); c.smile.visible = open <= 0.05; c.smile.scale.set(1, no || effort > 0.3 ? 0.25 : idle || pose > 0.5 || nap ? 1 : 0.6, 1);
  c.snout.position.y = 0.073 + 0.006 * chew; c.snout.rotation.x = -0.1 * open; const wet = during(j, 9.35, grabs, 0.05); c.drool.visible = wet > 0.05; const runsDown = part(j, 9.35, grabs); c.drool.position.y = 0.03 - 0.035 * runsDown; c.drool.scale.set(1, 0.6 + 1.8 * runsDown, 1);
  const B2 = part(j, 13.32, 13.95); c.burp.visible = B2 > 0 && B2 < 1; c.burp.position.set(0, 0.04 + 0.12 * B2, 0.17 + 0.14 * B2); c.burp.scale.setScalar(0.3 + 1.1 * Math.sin(Math.sqrt(B2) * Math.PI));
  c.ears.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.set(0.25 - 0.35 * fright + 0.3 * Math.abs(thud), 0, -s * (0.55 + 0.25 * sags * (1 - nap) + 0.2 * effort)); }); c.tail.rotation.z = 0.5 * Math.sin(time * 5) * (idle ? 0.5 : 1); c.sweat.rotation.z = 0.06 * thud;
}
