import type { Eye, Googly, Joint, Reacher, Skin, Tool, Wig } from "./mascot-shape.ts";

// What the guide animals do. Everything follows from the time, so a joke looks the same each time. `time` always runs, for breathing and blinking, and `t` counts the seconds of the joke. It is null while the animal only waits.
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), ease = (x: number) => x * x * (3 - 2 * x), out = (x: number) => 1 - (1 - x) ** 3, mix = (a: number, b: number, k: number) => a + (b - a) * k, TAU = Math.PI * 2;
const wobble = (t: number, from: number, fast: number, soft: number) => (t < from ? 0 : Math.sin((t - from) * fast) * Math.exp(-(t - from) * soft)), during = (t: number, a: number, b: number, soft = 0.12) => ease(part(t, a, a + soft)) * (1 - ease(part(t, b - soft, b)));
const blink = (time: number, every: number, shift = 0) => { const p = (time + shift) % every; return p < 0.14 ? 1 - Math.abs(p / 0.07 - 1) : 0; };
const squash = (o: Joint, k: number) => o.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5);

type Spot = [x: number, y: number, z: number];
type Duck = { root: Joint; body: Joint; head: Joint; wings: Joint[]; lower: Joint; eyes: Eye[]; hat: Joint; more: Joint[]; giant: Joint; kid: Duck; legs: Joint[] };
type Corgi = { root: Joint; body: Joint; trunk: Skin; head: Joint; tail: Joint; mouth: Joint; tongue: Joint; eyes: Eye[]; happy: Joint[]; ears: Joint[]; hat: Joint; spare: Joint; front: Joint[]; hind: Joint[] };
type Chick = { root: Joint; body: Joint; head: Joint; wings: Joint[]; lower: Joint; eyes: Googly[]; tuft: Joint; hair: Wig; spare: Wig; legs: Joint[]; ball: Joint; stares: Googly[] };
type Frog = { root: Joint; body: Joint; skin: Skin; mouth: Joint; mark: Joint; eyes: Googly[]; hat: Joint; legs: Joint[]; arms: Reacher[]; tongue: Reacher; tool: Tool; fly: Joint; wings: Joint[] };
type Cat = { root: Joint; spin: Joint; body: Joint; head: Joint; eyes: Eye[]; ears: Joint[]; yawn: Joint; hat: Joint; skirt: Joint; arms: Joint[]; legs: Joint[]; tail: Joint; loose: Joint; spare: Joint; middle: number };

/** A polite duck lifts its helmet. Under it is another one, then another one, then a duckling that has had enough. Then all of it comes down again. */
function duck(d: Duck, time: number, t: number | null) {
  const j = t ?? -1, off = [0.75, 1.75, 2.55], down = [5.95, 6.35, 7.35], yell = part(j, 4.45, 5.35), yells = yell > 0 && yell < 1, big = j >= down[2] && j < 10.86, back = ease(part(j, 10.75, 10.95));
  const hits = off.concat(down.slice(0, 2)).reduce((sum, at) => sum + wobble(j, at, 26, 9), 0), breath = Math.sin(time * 2.6) * 0.012;
  // Under the giant helmet only its feet are left, and off they go, in a circle.
  const round = part(j, 8.35, 10.55), walks = round > 0 && round < 1, a = ease(round) * TAU, step = j * 3.4;
  d.root.position.set(big ? 0.34 * (Math.cos(a) - 1) : 0, 0, big ? 0.34 * Math.sin(a) : 0); d.root.rotation.set(0, big ? -a * (walks ? 1 : 0) : 0, 0);
  d.legs.forEach((l, i) => { const b = step * TAU + i * Math.PI; l.rotation.x = walks ? -0.6 * Math.sin(b) : 0; l.position.y = (big ? 0.28 : 0.12) + (walks ? 0.05 * Math.max(0, Math.sin(b)) : 0); l.scale.y = big ? 2.4 : 1; l.position.x = (i ? -1 : 1) * 0.062 * (big ? 1.5 : 1); });
  d.body.visible = !big; d.body.rotation.set(0.24 * during(j, 0.25, 0.75, 0.2) + (yells ? 0.18 : 0), 0, t === null ? 0.03 * Math.sin(time * 1.3) : 0); d.body.position.y = 0.1; squash(d.body, breath + 0.14 * hits + (yells ? 0.14 + 0.03 * Math.sin(j * 70) : 0));
  // First pleased, then puzzled, then bored, then it slowly looks up.
  const polite = during(j, 0.15, 0.95, 0.15), puzzled = during(j, 1.0, 1.8, 0.1), cross = during(j, 1.95, 3.35, 0.15), rolls = ease(part(j, 3.4, 3.95)) * (1 - ease(part(j, 5.5, 5.7))), idle = t === null ? Math.sin(time * 0.7) * 0.3 * ease(clamp(Math.sin(time * 0.43) * 2)) : 0;
  d.head.rotation.set(0.1 * polite - 0.05 * puzzled - 0.12 * rolls + 0.2 * hits + (yells ? 0.12 : 0), idle + 0.9 * wobble(j, 1.45, 30, 4) * (j < 1.8 ? 1 : 0) + (yells ? 0.05 * Math.sin(j * 80) : 0), 0.3 * puzzled * (1 - part(j, 1.4, 1.5)) + (t === null ? 0.08 * Math.sin(time * 0.9) : 0));
  d.head.position.y = 0.285 - 0.03 * hits - (yells ? 0.025 : 0);
  const fright = Math.max(out(part(j, 4.45, 4.55)) * (1 - ease(part(j, 5.35, 5.5))), out(part(j, 6.72, 6.8)) * (j < down[2] ? 1 : 0)), shut = t === null ? blink(time, 3.4) : j > 10.9 ? 0.5 * (1 - part(j, 11.25, 11.4)) : Math.max(0.5 * cross, 0.62 * during(j, 5.5, 6.75), blink(j, 9, 7.9));
  d.eyes.forEach((e) => { e.mood(shut, fright * (1 + (yells ? 0.08 * Math.sin(j * 60) : 0)), 0, j > 6 || rolls > 0 ? 0.95 : 0); e.look(rolls * 0.7); });
  // The helmets go up, one after the other. The higher they go, the later they come down.
  const fly = (h: Joint, y: number, k: number, from: number, to: number, sits: number) => { const up = part(j, from, from + 0.6), lands = part(j, to - 0.16, to), gone = up >= 1 && lands <= 0; h.visible = !gone; h.position.y = y + 2.7 * out(up) * (1 - lands) + (lands >= 1 ? sits - y : 0) * 1 + (lands > 0 && lands < 1 ? (1 - lands * lands) * 0.2 : 0); h.rotation.set(-0.1 * (lands > 0 ? 0 : 1) + up * 2.2 * (1 - lands), up * 7 * (1 - lands), 0.05 + 0.16 * wobble(j, to, 22, 6)); h.scale.setScalar(k); };
  fly(d.hat, 0.125, 1, off[0], 99, 0.125); if (j < 0 || back > 0) { d.hat.visible = j < 0 || back >= 1; d.hat.position.y = 0.125 + 0.05 * wobble(j, 10.78, 20, 6); d.hat.rotation.set(-0.1, 0, 0.05 + 0.2 * wobble(j, 10.78, 16, 5)); d.hat.scale.setScalar(1); }
  const calm = j < 0 || back > 0;
  d.more.forEach((h, i) => { fly(h, [0.132, 0.142][i], [0.82, 0.68][i], off[i + 1], down[1 - i], [0.29, 0.225][i]); if (calm || (i === 0 && j < off[0] - 0.02) || (i === 1 && j < off[1] - 0.02)) h.visible = false; });
  // The duckling: bored, then very loud, then bored again.
  const k = d.kid, there = j > off[2] - 0.05 && !calm; k.root.visible = there;
  if (there) {
    const rises = out(part(j, off[2], off[2] + 0.18)); k.root.position.y = 0.105 + 0.06 * rises - 0.03 * Math.max(0, wobble(j, down[0], 26, 9)); squash(k.body, 0.25 * wobble(j, off[2], 22, 8) - (yells ? 0.16 : 0) + 0.3 * Math.max(0, wobble(j, down[0], 24, 9))); k.root.rotation.y = 0;
    k.head.rotation.set(-0.42 * (yells ? 1 : 0) + 0.1 * during(j, 4.0, 4.45, 0.2), (yells ? 0.16 * Math.sin(j * 62) : 0), 0); k.head.scale.setScalar(1.17 * (1 + (yells ? 0.35 : 0) - 0.12 * during(j, 4.05, 4.45, 0.15)));
    k.lower.rotation.x = yells ? 1.05 + 0.12 * Math.sin(j * 55) : 0.04; k.hat.position.set(0, 0.125 + (yells ? 0.05 + 0.025 * Math.abs(Math.sin(j * 40)) : 0), -0.005); k.hat.rotation.set(-0.1, 0, yells ? 0.15 * Math.sin(j * 47) : 0.05); k.wings.forEach((w, i) => { w.rotation.set(0, 0, (i ? -1 : 1) * (yells ? 1.5 + 0.6 * Math.sin(j * 58) : 0.06)); });
    k.eyes.forEach((e) => e.mood(yells ? 1 : 0.5 + 0.5 * blink(j, 1.7)));
  }
  const drop = part(j, down[2] - 0.12, down[2]); d.giant.visible = drop > 0 && j < 10.95; d.giant.position.set(0, 0.325 - 0.18 * Math.exp(-Math.max(0, j - down[2]) * 7) + 1.9 * (1 - drop) + 0.012 * Math.abs(walks ? Math.sin(step * TAU) : 0), 0.02);
  const thud = wobble(j, down[2], 24, 7), size = 2.9 * (1 - back) + 1.18 * back; d.giant.scale.set(size * (1 + 0.16 * thud), size * (1 - 0.24 * thud), size * (1 + 0.16 * thud)); d.giant.rotation.set(0, 0.5 * during(j, 7.95, 8.3) * Math.sin(j * 9), walks ? 0.07 * Math.sin(step * TAU) : 0.05 * thud); if (back > 0) d.giant.position.y = 0.325 + 0.205 * back;
  d.wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.set(0, 0, s * (0.06 + breath + 0.7 * Math.abs(hits) + (yells ? 1.1 + 0.3 * Math.sin(j * 50) : 0))); });
  d.lower.rotation.x = 0.04 + 0.5 * fright + 0.25 * puzzled + (t === null && Math.sin(time * 0.9) > 0.93 ? 0.3 : 0);
}

/** A proud corgi walks off. Its behind doesn't. */
function corgi(c: Corgi, time: number, t: number | null) {
  const j = t ?? -1, twang = 5.15, home = part(j, 8.5, 10.0), turn = -1.0;
  const front = 1.55 * part(j, 0.65, 2.6) + 0.13 * during(j, 4.1, twang, 0.3), rear = 1.55 * part(j, twang, twang + 0.13) ** 1.6, slam = twang + 0.12, long = (front - rear) * (j < slam ? 1 : 0) + (j >= slam ? -0.2 * Math.exp(-(j - slam) * 4.5) * Math.cos((j - slam) * 24) : 0), slide = 0.16 * out(part(j, slam, slam + 0.35));
  // Where its behind is. At the end it trots home as if nothing had happened.
  const way = turn * ease(part(j, 0, 0.4)) - (j > 6 ? 1.84 * ease(part(j, 6.15, 6.6)) + (Math.PI - 1.84) * ease(part(j, 8.35, 8.6)) : 0) - (Math.PI + turn) * ease(part(j, 9.95, 10.2)), far = (rear + slide) * (1 - ease(home));
  c.root.position.set(Math.sin(turn) * far, 0, Math.cos(turn) * far); c.root.rotation.set(0, way, 0);
  const walks = j > 0.65 && j < 2.6 ? 1 : 0, strains = during(j, 4.1, twang, 0.2), trots = home > 0 && home < 1 ? 1 : 0, shakes = strains * Math.sin(j * 75), hum = j < slam ? wobble(j, 2.6, 30, 3) * 0.03 + strains * 0.014 * Math.sin(j * 90) : 0, breath = Math.sin(time * 3) * 0.01;
  // The middle of its body stretches, and gets thin.
  const thin = long > 0 ? 1 / Math.sqrt(1 + long * 1.9) : 1 - long * 1.5, wag = during(j, 3.0, 3.55, 0.1) + 1.7 * (during(j, 6.75, 7.3, 0.15) + during(j, 7.75, 8.35, 0.15));
  c.trunk.bend(Math.abs(long) < 1e-4 && Math.abs(hum) < 1e-5 ? null : (p) => { const s = ease(clamp(p.z / 0.3)), m = 4 * s * (1 - s), k = 1 + (thin - 1) * Math.min(1, m * 1.3); p.x = p.x * k + hum * m; p.y = 0.055 + (p.y - 0.055) * k - 0.035 * m * clamp(long) + hum * 0.6 * m; p.z += long * s; });
  const bang = j >= slam ? wobble(j, slam, 24, 6) : 0; c.body.position.set(0, 0.145 + 0.02 * trots * Math.abs(Math.sin(j * 20)), -0.17); c.body.rotation.set(0, 0, 0.0); squash(c.body, breath + 0.1 * bang);
  const swing = wag * Math.sin(j * 24); c.hind.forEach((l, i) => { const s = i ? -1 : 1; l.position.set(s * 0.072 + 0.025 * swing, 0.145, -0.17); l.scale.y = 1; l.rotation.set(trots * 0.85 * Math.sin(j * 20 + i * Math.PI) - 0.5 * strains + (j > twang && j < slam ? 1.2 : 0), 0, -0.16 * swing); });
  c.trunk.rotation.z = 0.12 * swing;
  c.front.forEach((l, i) => { l.position.set((i ? -1 : 1) * 0.068, 0.145, 0.15 + long); l.scale.y = 1; l.rotation.set(walks * 0.8 * Math.sin(j * 15 + i * Math.PI) + strains * 1.0 * Math.sin(j * 46 + i * Math.PI) + trots * 0.85 * Math.sin(j * 20 + i * Math.PI + 1.4), 0, 0); });
  // Off it goes with its nose up. Then it notices, looks back slowly, and looks at you.
  const proud = walks + trots, back = ease(part(j, 2.95, 3.25)) * (1 - ease(part(j, 3.6, 3.75))), you = ease(part(j, 3.6, 3.75)) * (1 - ease(part(j, 4.1, 4.2))), seeks = during(j, 6.2, 7.3, 0.15), stare = during(j, 7.35, 8.35, 0.15), dizzy = during(j, slam + 0.1, 6.2, 0.2), idle = t === null ? 1 : 0, tilt = idle * 0.26 * ease(clamp(Math.sin(time * 0.6) * 3 - 1));
  c.head.position.set(0, 0.225 + 0.02 * proud * Math.abs(Math.sin(j * 15)), 0.385 + long);
  c.head.rotation.set(-0.2 * proud + 0.32 * strains - 0.5 * bang, 2.75 * back + 1.25 * you + 2.65 * stare + seeks * Math.sin((j - 6.2) * 6.2) * 1.0 + idle * 0.35 * Math.sin(time * 0.5), tilt + 0.05 * shakes + 0.28 * dizzy * Math.sin((j - slam) * 11));
  // Its helmet flies off and comes down on the wrong end.
  const flies = part(j, slam, slam + 0.95), onBack = j > slam && j < 8.45, returns = part(j, 8.45, 8.8); c.hat.visible = !onBack; c.spare.visible = onBack;
  c.hat.position.set(0, 0.142 + 0.25 * Math.sin(returns * Math.PI) * (returns < 1 ? 1 : 0), -0.005); c.hat.rotation.set(-0.1 + 0.08 * proud * Math.sin(j * 30), returns > 0 && returns < 1 ? returns * TAU : 0, 0.05 + 0.03 * shakes);
  const s = c.spare; s.position.set(0.02 * swing, mix(0.38, 0.168, flies) + 1.05 * Math.sin(flies * Math.PI), mix(0.38, 0.03, flies)); s.rotation.set(-flies * TAU - 0.08 * flies, flies * Math.PI, 0.16 * swing + 0.25 * wobble(j, slam + 0.95, 18, 5));
  c.ears.forEach((e, i) => { const q = i ? -1 : 1; e.rotation.set(-0.12 - 0.5 * strains, q * 0.25, -q * (0.92 + 0.1 * Math.sin(time * 1.7 + i) * idle + 0.3 * bang + 0.14 * proud * Math.sin(j * 30) - 0.45 * (back + you))); });
  c.tail.rotation.set(0, 0, 0.12 * swing + (idle * 0.4 + 0.8 * wag + 0.4 * walks) * Math.sin(time * 21)); c.tail.position.x = 0.012 * swing;
  const fright = Math.max(out(part(j, 3.25, 3.33)) * (1 - ease(part(j, 4.1, 4.2))), out(part(j, twang, twang + 0.06)) * (1 - ease(part(j, 6.05, 6.2)))), pleased = proud > 0.5 || during(j, 0.2, 0.7) > 0.5;
  c.happy.forEach((h) => { h.visible = pleased && fright < 0.05; });
  c.eyes.forEach((e, i) => { const b = (j - slam) * 15 * (i ? -1 : 1); e.visible = !pleased || fright >= 0.05; e.mood(t === null ? blink(time, 4.1, 1) : strains > 0.3 ? 0.9 : 0.5 * stare, fright, dizzy ? 0.8 * Math.cos(b) : 0, dizzy ? 0.8 * Math.sin(b) : 0); e.look(); });
  c.mouth.rotation.x = 0.1 + 0.42 * Math.max(pleased ? 1 : 0, 0.3 * idle, dizzy) + 0.3 * strains + 0.1 * fright; c.tongue.rotation.set(0.35 * proud + 0.15, 0, 0.35 * dizzy * Math.sin(j * 9)); c.tongue.scale.set(1, 1, 0.45 + 0.8 * Math.max(pleased ? 1 : 0, dizzy, 0.25 * idle));
}

/** A chick shows off its hair and its basketball. The basketball turns out to be the better star. */
function chick(c: Chick, time: number, t: number | null) {
  const j = t ?? -1, idle = t === null, R = 0.085, hand: Spot = [-0.215, 0.2, 0.07], top: Spot = [0, 0.7, 0], floor: Spot = [-0.4, R, 0.16], hits = [4.3, 5.3], nod = wobble(j, hits[0], 26, 8) + wobble(j, hits[1], 26, 8);
  // A throw from one place to another, and how high it goes in between.
  const arc = (o: Joint, a: Spot, b: Spot, from: number, to: number, high: number) => { const p = part(j, from, to); o.position.set(mix(a[0], b[0], p), mix(a[1], b[1], p) + 4 * high * p * (1 - p), mix(a[2], b[2], p)); };
  const B = c.ball, taps = part(j, 0.2, 1.4), tap = taps > 0 && taps < 1 ? Math.abs(Math.cos(taps * Math.PI * 3)) : 1; B.position.set(hand[0] - 0.03 * (taps > 0 && taps < 1 ? 1 : 0), mix(R, hand[1], tap), hand[2]);
  if (j > 2.95) arc(B, hand, top, 2.95, hits[0], 2.3); if (j > hits[0]) arc(B, top, top, hits[0], hits[1], 0.7);
  if (j > hits[1]) arc(B, top, floor, hits[1], 6.0, 0.3); if (j > 6.0) arc(B, floor, floor, 6.0, 6.35, 0.13); if (j > 6.35) arc(B, floor, floor, 6.35, 6.55, 0.04);
  const flip = (a: number, b: number) => part(j, a, b) * (1 - part(j, b, b + 0.01)), mine = flip(1.5, 2.8), its = flip(7.85, 9.15), sway = (p: number) => Math.sin(p * TAU * 1.5) * Math.sin(p * Math.PI);
  // The ball lands with its back to you, gets the hair, and slowly turns around.
  const meets = ease(part(j, 6.95, 7.45)), goes = part(j, 10.2, 10.55), faces = j > 6.0 && j < 10.2, land = wobble(j, 6.7, 24, 7);
  B.rotation.set(j < 6 && j > 2.95 ? -(j - 2.95) * 9 : 0, faces ? Math.PI * (1 - meets) + 0.3 * during(j, 9.2, 9.7, 0.2) : 0, 0.42 * sway(its)); if (idle || j < 2.95) B.rotation.set(0.3, 0.5, 0.35);
  if (goes > 0) { arc(B, floor, hand, 10.2, 10.55, 0.3); B.rotation.set(0.3, 0.5 + goes * TAU, 0.35); }
  B.scale.set(1 + 0.12 * land, 1 - 0.2 * land, 1 + 0.12 * land);
  c.stares.forEach((e, i) => { e.visible = faces; e.mood(its ? 0.95 : j > 9.75 ? 0 : 0.5 + 0.5 * Math.max(during(j, 7.5, 7.68, 0.08), during(j, 9.3, 9.5, 0.08)), j > 9.2 && j < 9.75 ? 0.7 : 0.1 * (i ? 1 : -1), 0, j > 9.75 ? 0.6 : 1); });
  // The hair: swings, turns around when the ball hits, then leaves for somebody better.
  const away = j > hits[1] && j < 10.2, H = c.hair, S = c.spare, crooked = part(j, 10.2, 10.25) * (1 - ease(part(j, 11.0, 11.25)));
  H.visible = !away; c.tuft.visible = away; H.position.y = 0.1 + 0.03 * Math.max(0, nod); H.rotation.set(0.12 * crooked, j > hits[0] && j < hits[1] ? 3 * Math.PI * out(part(j, hits[0], hits[0] + 0.6)) : 0.7 * crooked, 0.34 * crooked);
  H.swing(0.55 * Math.abs(sway(mine)) + 0.35 * Math.abs(nod) + 0.2 * Math.max(0, wobble(j, 10.2, 22, 6)) + (idle ? 0.02 * Math.sin(time * 1.6) : 0), -0.45 * Math.sin((mine - 0.08) * TAU * 1.5) * Math.sin(mine * Math.PI));
  S.visible = away; const cap: Spot = [floor[0], floor[1] + 0.03, floor[2]]; S.scale.setScalar(0.62);
  if (j < 6.7) { arc(S, [0, 0.52, 0], cap, hits[1], 6.7, 1.0); S.rotation.set(0, Math.PI + part(j, hits[1], 6.7) * TAU * 2, 0.5 * Math.sin(part(j, hits[1], 6.7) * Math.PI)); S.scale.setScalar(mix(1.12, 0.62, part(j, hits[1], 6.7))); }
  else if (j < 9.8) { S.position.set(...cap); S.position.y -= 0.02 * land; S.rotation.copy(B.rotation); }
  else { const p = part(j, 9.8, 10.2); arc(S, cap, [0, 0.45, 0], 9.8, 10.2, 0.45); S.rotation.set(0, p * TAU, 0.34 * p); S.scale.setScalar(mix(0.62, 1.12, p)); }
  S.swing(0.6 * Math.abs(sway(its)) + 0.3 * Math.abs(land) + (j < 6.7 || j > 9.8 ? 0.35 : 0), -0.5 * Math.sin((its - 0.08) * TAU * 1.5) * Math.sin(its * Math.PI));
  // The chick itself. It is very cool, until it isn't.
  const pose = during(j, 3.15, hits[0], 0.15), sees = during(j, 6.75, 9.05, 0.2), shock = out(part(j, 7.4, 7.48)) * (1 - ease(part(j, 8.95, 9.1))), bare = out(part(j, hits[1] + 0.1, hits[1] + 0.18)) * (1 - ease(part(j, 6.6, 6.75))), you = during(j, 9.05, 9.75, 0.12), grabs = during(j, 9.75, 10.25, 0.1), beat = Math.sin(time * 4.2), shake = during(j, 10.85, 11.25, 0.08) * Math.sin(j * 50);
  squash(c.body, 0.012 * Math.sin(time * 2.8) + 0.26 * nod + 0.05 * (1 - tap)); c.body.position.y = 0.085; c.body.rotation.set(-0.1 * pose, -0.12 * sees, (idle ? 0.035 * beat : 0) + 0.12 * sway(mine));
  c.head.position.y = 0.235 - 0.05 * Math.max(0, nod); c.head.rotation.set(-0.12 * Math.sin(mine * Math.PI) - 0.1 * pose + 0.16 * sees + (idle ? 0.03 * beat : 0), -0.62 * sees - 0.4 * grabs + (idle ? 0.25 * Math.sin(time * 0.6) : 0) + 0.2 * shake, 0.42 * sway(mine) + 0.12 * pose + (idle ? 0.05 * beat : 0) + 0.1 * shake); squash(c.head, 0.2 * nod); c.head.scale.multiplyScalar(1.12);
  const wide = Math.max(shock, bare), shut = mine ? 0.92 : wide > 0.1 ? 0 : idle ? blink(time, 3.1, 0.7) : Math.max(0.5 * during(j, 0.1, 1.5), 0.5 * pose, 0.5 * you, 0.45 * during(j, 11.2, 12, 0.1), blink(j, 50, 43.1));
  c.eyes.forEach((e, i) => { const s = i ? -1 : 1, spin = during(j, hits[0], hits[1], 0.1), b = j * 16 * s; e.mood(shut, sees ? -0.12 * sees : spin ? 0.8 * Math.cos(b) : bare ? 0 : -0.22 * s, sees ? -0.35 * sees : spin ? 0.8 * Math.sin(b) : bare ? 0.6 * bare : (you || pose ? 0 : -0.12 * s), wide > 0.1 ? 0.55 : 1); e.scale.set(1 + 0.32 * wide, 1 + 0.32 * wide, 0.8 + 0.3 * wide); });
  c.lower.rotation.x = 0.06 + 0.75 * wide + (mine ? 0.15 : 0);
  c.wings.forEach((w, i) => { const s = i ? -1 : 1, holds = i && (j < 2.95 || j > 10.5), throws = i ? during(j, 2.85, 3.2, 0.08) : 0; w.rotation.set(holds ? -0.35 - 0.35 * (1 - tap) : 0, 0, s * (0.12 + (holds ? 0.3 : 0) + 2.2 * throws + 0.55 * pose + 1.5 * bare + 0.5 * Math.abs(nod) + 0.9 * shock + (i ? 1.3 * grabs : 0) + (i ? 0 : 0.9 * Math.sin(mine * Math.PI)))); });
  c.legs.forEach((l, i) => { l.rotation.set(0, (i ? -1 : 1) * 0.3, 0); l.scale.y = 1; });
}

/** A frog shoots its tongue at a fly, and gets its own plunger in the face. */
function frog(c: Frog, time: number, t: number | null) {
  const j = t ?? -1, idle = t === null, long = 0.44, held: Spot = [-0.27, 0, 0.17], top = 0.462, plop = 2.86, pop = 6.0, lands = 7.35, T = c.tool, stuck = j >= plop && j < pop, home = part(j, 10.7, 11.25);
  // It pulls three times, harder each time, and its face comes along.
  const tug = (a: number, b: number, k: number) => k * during(j, a, b, 0.22), pull = stuck ? tug(3.85, 4.4, 0.05) + tug(4.5, 5.1, 0.12) + 0.26 * ease(part(j, 5.2, 5.85)) + (j > 5.2 ? 0.008 * Math.sin(j * 80) : 0) : j >= pop ? 0.13 * Math.cos((j - pop) * 38) * Math.exp(-(j - pop) * 5) : 0, tries = stuck && j > 3.7 ? 1 : 0;
  c.skin.bend(Math.abs(pull) < 1e-4 ? null : (p) => { if (p.z > 0.02) p.z += pull * Math.exp(-(p.x ** 2 + (p.y - 0.25) ** 2) / 0.0062) * clamp((p.z - 0.02) / 0.06); });
  // The plunger: in its hand, on its face, in the air, on its helmet, and back.
  const boing = wobble(j, plop, 34, 2.6), sway = wobble(j, lands, 20, 3); T.visible = true;
  if (j < 2.7) { T.position.set(...held); T.rotation.set(0, 0, 0.05 * wobble(j, 2.36, 60, 5)); }
  else if (j < plop) { const k = part(j, 2.7, plop) ** 1.5; T.position.set(mix(held[0], 0, k), mix(held[1], 0.25, k) + 0.3 * Math.sin(k * Math.PI), mix(held[2], 0.155, k) + 0.25 * Math.sin(k * Math.PI)); T.rotation.set(mix(0, Math.PI / 2, k), 0, -TAU * k); }
  else if (j < pop) { T.position.set(0, 0.25, 0.146 + pull); T.rotation.set(Math.PI / 2 + 0.3 * boing + 0.03 * tries * Math.sin(j * 40), 0, 0.16 * wobble(j, plop, 27, 2.6)); }
  else if (j < lands) { const k = part(j, pop, lands); T.position.set(0, mix(0.25, top, k) + 4 * 1.35 * k * (1 - k), mix(0.42, -0.07, k)); T.rotation.set(Math.PI / 2 - (Math.PI / 2 + TAU * 2) * k, 0, 0); }
  else if (home <= 0) { T.position.set(0, top - 0.03 * Math.max(0, wobble(j, lands, 26, 8)), -0.07); T.rotation.set(-0.12, 0, 0.35 * sway); }
  else { T.position.set(mix(0, held[0], ease(home)), mix(top, held[1], ease(home)) + 0.35 * Math.sin(home * Math.PI), mix(-0.07, held[2], ease(home))); T.rotation.set(-0.12 * (1 - home), 0, TAU * home); }
  T.cup.scale.set(1 + 0.18 * Math.abs(boing) + 0.2 * Math.abs(wobble(j, lands, 26, 8)), 1 - 0.3 * Math.abs(boing) + pull * 1.2, 1 + 0.18 * Math.abs(boing) + 0.2 * Math.abs(wobble(j, lands, 26, 8)));
  // The fly comes, sits down on the handle, leaves just in time, and comes back later.
  const F = c.fly, sits = j > 1.55 && j < 2.34, rests = j > 8.5 && j < 10.6, tip: Spot = [held[0], long + 0.012, held[2]], high: Spot = [0, top + long + 0.01, -0.12]; F.visible = j > 0.1 && (j < 3.2 || j > 7.7) && j < 11.4;
  if (j < 1.55) { const k = part(j, 0.1, 1.55), r = 0.3 * (1 - k); F.position.set(mix(0.75, tip[0], ease(k)) + r * Math.sin(k * 13), mix(0.75, tip[1], ease(k)) + 0.5 * r * Math.sin(k * 21), mix(0.4, tip[2], k) + r * 0.6 * Math.cos(k * 13)); }
  else if (sits) F.position.set(...tip); else if (j < 5) { const k = j - 2.34; F.position.set(tip[0] - k * 1.2, tip[1] + k * 0.9 + 0.03 * Math.sin(k * 40), tip[2]); }
  else if (j < 8.5) { const k = part(j, 7.7, 8.5), r = 0.25 * (1 - k); F.position.set(mix(-0.8, high[0], ease(k)) + r * Math.sin(k * 12), high[1] + r * Math.cos(k * 17), mix(0.35, high[2], k)); } else if (rests) F.position.set(...high); else { const k = j - 10.6; F.position.set(high[0] + k * 1.6, high[1] + k * 0.9 + 0.03 * Math.sin(k * 40), high[2]); }
  F.rotation.y = rests ? 0.5 * Math.sin(Math.floor(j * 3)) : Math.sin(j * 5); c.wings.forEach((w, i) => { w.rotation.z = sits || rests ? 0.1 : (i ? -1 : 1) * 0.7 * Math.sin(j * 130); });
  // The tongue.
  const out1 = part(j, 2.28, 2.36), flop = ease(part(j, 9.55, 9.8)) * (1 - ease(part(j, 10.35, 10.5))); c.tongue.visible = (out1 > 0 && j < plop) || flop > 0.02;
  if (j < 2.7) c.tongue.reach(mix(0, tip[0], out1), mix(0.25, tip[1] - 0.03, out1), mix(0.15, tip[2] + 0.01, out1)); else if (j < plop) c.tongue.reach(T.position.x * 0.8, 0.25 + (T.position.y - 0.25) * 0.8 + 0.02, T.position.z + 0.03); else c.tongue.reach(0.012 * Math.sin(j * 6), 0.25 - 0.1 * flop, 0.15 + 0.03 * flop);
  // The frog.
  const falls = ease(part(j, pop, pop + 0.22)) * (1 - ease(part(j, 6.75, 7.1))), hit = wobble(j, plop, 26, 7) + 0.9 * wobble(j, lands, 26, 8), aims = during(j, 1.65, 2.28, 0.15), cool = during(j, 1.7, 2.28, 0.1), oh = during(j, 2.42, plop, 0.06), numb = during(j, plop, 3.75, 0.08), stare = during(j, 8.95, 10.6, 0.15), breath = Math.sin(time * 2.4) * 0.014;
  c.body.rotation.set(-1.32 * falls - 0.14 * aims + 0.1 * during(j, 2.28, 2.6, 0.05) - 0.35 * ease(part(j, 5.2, 5.9)) * (j < pop ? 1 : 0) + 0.12 * tries * pull * 4, 0, 0.02 * tries * Math.sin(j * 52)); c.body.position.set(0, 0.02 * falls, 0); squash(c.body, breath + 0.2 * hit);
  if (stuck) { T.position.applyQuaternion(c.body.quaternion); T.quaternion.premultiply(c.body.quaternion); }
  if (idle) c.body.position.y = 0; c.hat.rotation.set(-0.22 - 0.12 * Math.abs(hit), 0, 0.05 * Math.sin(j * 40) * tries); c.hat.position.y = 0.372;
  c.mouth.visible = !stuck; c.mouth.scale.y = 1 - 0.85 * stare; c.mouth.position.y = 0.262 * 0.85 * stare; c.mark.visible = j >= pop && j < 11.2; c.mark.scale.setScalar(1 + 0.1 * Math.max(0, pull)); c.mark.position.z = 0.142 + 0.9 * pull;
  const wide = Math.max(oh, 0.55 * numb, tries ? 0.35 + 2.4 * pull : 0, during(j, pop, 6.9, 0.05)), chase = !idle && j < 1.6, looksAt = [clamp((F.position.x - 0) * -1.6, -0.9, 0.9) * -1, clamp((F.position.y - 0.36) * 1.6, -0.6, 0.9)];
  const shut = idle ? blink(time, 3.7, 1.9) : wide > 0.1 ? blink(j, 50, 46.7) : Math.max(0.46 * cool, 0.5 * stare, blink(j, 50, 42.35));
  c.eyes.forEach((e, i) => { const s = i ? -1 : 1, b = j * 15 * s, dizzy = during(j, pop + 0.05, 7.2, 0.1), x = chase ? looksAt[0] : j < 2.42 && j > 0 ? -0.75 : oh ? -0.5 : numb || tries ? -0.6 * s : dizzy ? 0.7 * Math.cos(b) : j > 7.3 && j < 8.9 ? 0 : -0.2 * s, y = chase ? looksAt[1] : j < 2.42 && j > 0 ? 0.35 : numb || tries ? -0.3 : dizzy ? 0.7 * Math.sin(b) : j > 7.3 && j < 8.9 ? 0.95 : 0; e.mood(shut, x, y, wide > 0.1 ? 0.6 : 1); e.scale.set(1 + 0.4 * wide, 1 + 0.4 * wide, 0.8 + 0.5 * wide); });
  // Its hands: the right one holds the plunger, and both pull at it.
  const holds = j < 2.7 || home > 0.9; [1, -1].forEach((s, i) => {
    if (tries) c.arms[i].reach(s * 0.012, 0.25 + 0.012 * s, 0.146 + pull + 0.15 + 0.05 * i); else if (i && holds) c.arms[i].reach(held[0] + 0.014, 0.21, held[2]);
    else { const up = falls + 0.8 * during(j, pop, pop + 0.4, 0.05) + 0.7 * numb + 0.35 * oh; c.arms[i].reach(s * (0.185 + 0.06 * clamp(up)), 0.09 + 0.17 * clamp(up) + 0.004 * Math.sin(time * 2.4), 0.07 + 0.05 * clamp(up)); }
  });
  c.legs.forEach((l, i) => { l.rotation.set(falls * (0.5 * Math.sin(j * 26 + i * Math.PI) - 0.2) - 0.06 * tries * Math.sin(j * 60 + i), 0, 0); });
}

/** A very serious cat dances, and does one back flip too many. */
function cat(c: Cat, time: number, t: number | null) {
  const j = t ?? -1, idle = t === null, up1 = 3.7, down1 = 4.4, up2 = 5.75, splat = 7.6, neck = 9.0, bonk = 9.75, back = ease(part(j, 11.45, 11.9));
  const curtsy = during(j, 0.15, 0.85, 0.25), toes = during(j, 0.85, 3.0, 0.25), turns = ease(part(j, 1.3, 2.9)), spins = turns > 0 && turns < 1 ? Math.sin(turns * Math.PI) : 0, crouch1 = during(j, 3.05, up1 + 0.04, 0.15), crouch2 = during(j, 5.15, up2 + 0.05, 0.2), tada = during(j, 4.45, 5.15, 0.1), end = during(j, 10.35, 11.45, 0.3);
  const f1 = part(j, up1, down1), f2 = part(j, up2, up2 + 1.0), flying = f2 > 0 && j < splat, falls = part(j, splat - 0.22, splat), gone = f2 >= 1 && falls <= 0, thud = wobble(j, down1, 24, 7);
  c.spin.visible = !gone; c.spin.position.set(0, c.middle + 4 * 0.42 * f1 * (1 - f1) + (falls > 0 ? 3 * (1 - falls) : 2.9 * f2 ** 1.5), 0);
  c.spin.rotation.set(j < 5 ? -TAU * ease(f1) * (f1 < 1 ? 1 : 0) : falls > 0 ? 0 : -TAU * 6 * f2 ** 1.35, TAU * 5 * turns * (turns < 1 ? 1 : 0), 0);
  // Flat as a pancake, and then not.
  const flat = j >= splat ? 1 - out(part(j, 8.5, 8.62)) : 0, spring = wobble(j, 8.6, 24, 6), clonk = wobble(j, bonk, 26, 8), press = 1 - 0.83 * flat; c.body.position.y = -c.middle + 0.02 * toes; c.body.scale.set(1, 1, 1); squash(c.body, 0.012 * Math.sin(time * 2.2) + 0.13 * crouch1 + 0.2 * crouch2 + 0.16 * thud - 0.2 * spring + 0.16 * clonk - 0.06 * toes);
  if (flat > 0) c.body.scale.set(1 + 0.75 * flat, press, 1 + 0.75 * flat);
  const wiggle = (crouch1 + crouch2) * Math.sin(j * 32); c.body.rotation.set(0.12 * curtsy + 0.08 * (crouch1 + crouch2), 0.12 * wiggle, 0.05 * wiggle + (idle ? 0.03 * Math.sin(time * 1.4) : 0) - 0.05 * end);
  // Arms: down and a little out, up over the head to dance, wide to finish.
  const over = Math.max(toes, 0.0), wideOf = Math.max(tada, end, 0.55 * curtsy), panics = flying && f2 > 0.3 ? 1 : 0;
  c.arms.forEach((a, i) => { const s = i ? -1 : 1, z = 0.5 + 2.15 * over + 1.55 * wideOf - 0.25 * (crouch1 + crouch2) + panics * (1.3 + 0.7 * Math.sin(j * 50 + i)) + 1.1 * flat + (f1 > 0 && f1 < 1 ? 1.9 : 0); a.rotation.set(-0.45 * over - 0.15 + 0.5 * (crouch1 + crouch2), 0, s * z); });
  c.legs.forEach((l, i) => { const s = i ? -1 : 1, lift = i ? during(j, 1.2, 2.95, 0.2) : 0, tuck = f1 > 0 && f1 < 1 ? Math.sin(f1 * Math.PI) : 0; l.position.y = 0.125 - 0.01 * lift; l.rotation.set(-0.9 * tuck + panics * 0.8 * Math.sin(j * 44 + i * 3) - (i ? 0 : 0.25 * curtsy) + (i ? 0.35 * curtsy : 0), 0, s * (0.1 + 1.0 * lift + 0.5 * end * i)); });
  c.head.position.y = 0.345; c.head.rotation.set(-0.16 * toes + 0.22 * curtsy - 0.15 * tada - 0.12 * end + 0.12 * (crouch1 + crouch2) - 0.3 * during(j, 8.65, neck, 0.05), idle ? 0.3 * Math.sin(time * 0.55) : 0, 0.1 * tada + 0.1 * end + (idle ? 0.06 * Math.sin(time * 0.8) : 0)); squash(c.head, 0.2 * clonk);
  // The tutu and the helmet come down by themselves, long after the cat.
  const lost = j > up2 + 1 && j < bonk, bare = f2 >= 1 && back < 1, drift = part(j, 6.95, neck), S = c.skirt, L = c.loose;
  S.visible = !(f2 >= 1 && back < 1); S.position.y = 0.2 + 0.02 * spins; S.rotation.set(0.03 * wiggle, 0.3 * wiggle, 0); S.scale.set(1 + 0.16 * spins, 1 - 0.5 * spins, 1 + 0.16 * spins);
  L.visible = bare; const mane = [0, 0.425, -0.012]; L.position.set(0.2 * Math.sin(drift * 9) * (1 - drift), mix(2.3, mane[1], drift ** 0.9), mane[2]); L.rotation.set(mix(0.1, 1.28, ease(part(drift, 0.8, 1))), 0, 0.3 * Math.cos(drift * 9) * (1 - drift)); L.scale.setScalar(1 + 0.36 * ease(part(drift, 0.5, 0.8)) - 0.36 * back + 0.1 * wobble(j, neck, 22, 6)); if (back > 0) { L.position.y = mix(mane[1], 0.2, back); L.rotation.x = 1.28 * (1 - back); }
  c.hat.visible = !lost; c.hat.position.y = 0.158 + 0.03 * Math.max(0, wobble(j, down1, 24, 7)); c.hat.rotation.set(-0.1, 0, 0.04 + 0.22 * wobble(j, bonk, 18, 4)); const H = c.spare, k = part(j, 9.45, bonk); H.visible = k > 0 && k < 1; H.position.set(0, mix(2.2, 0.51, k * k), 0); H.rotation.set(0, 0, 0.5 * (1 - k));
  // Dignity above all.
  const fright = Math.max(panics, falls > 0 && falls < 1 ? 1 : 0, 0.85 * during(j, splat, 8.0, 0.04)), serene = toes > 0.5 || curtsy > 0.6 || (tada > 0.5), shut = idle ? 0.28 + 0.7 * blink(time, 4.4, 2) : serene ? 1 : Math.max(0.5 * during(j, 8.05, 10.3, 0.1), 0.95 * end, blink(j, 50, 41.4), 0.28 * (crouch1 || crouch2 ? 0 : 1));
  c.eyes.forEach((e) => { e.mood(shut, fright, 0, 0); });
  c.yawn.visible = fright > 0.3; c.yawn.scale.setScalar(0.6 + 0.8 * fright);
  c.ears.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.set(-0.5 * (crouch1 + crouch2) * 0.6 - 0.5 * panics, 0, -s * (0.32 + 0.5 * fright + 0.15 * Math.abs(clonk))); });
  c.tail.rotation.set(0.15 * Math.sin(time * 1.7), 0.35 * Math.sin(time * 1.9) + 0.5 * wiggle, 0);
}

/** Every guide animal: how many seconds its joke takes, and how it moves. `KINDS` in builder/mascots.mjs lists the same names for the checks. */
export const ACTS: Record<string, { long: number; high: number; /** Where its joke takes it, in meters to its left and ahead. */ walks?: [left: number, ahead: number]; act: (parts: never, time: number, t: number | null) => void }> = {
  duck: { long: 11.4, high: 0.7, act: duck }, corgi: { long: 10.2, high: 0.72, walks: [-1.44, 0.92], act: corgi }, chick: { long: 12, high: 0.74, act: chick }, frog: { long: 11.8, high: 0.55, act: frog }, cat: { long: 12.4, high: 0.72, act: cat },
};
