// Two guide animals that do sports: a turtle that is too fast for its shell, and a pig that is strong until lunch. Made like those in mascot-shapes.mjs.
import * as THREE from "three";
import { clay, cut, egg, rod } from "./mascot-clay.mjs";
import { dark, eye, joint, mesh, shine, smooth } from "./mascot-parts.mjs";

const plain = (color, roughness = 0.8, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more }), both = [1, -1];
/** A little cloud of steam or dust. */
const puff = (r, color = "#fbfaf6") => { const g = new THREE.Group(), white = plain(color, 1); for (const [x, y, z, k] of [[0, 0, 0, 1], [0.85, 0.2, 0, 0.66], [-0.85, 0.05, 0.1, 0.7], [0.25, 0.6, -0.1, 0.62]]) { const o = mesh(new THREE.SphereGeometry(r * k, 14, 10), white); o.position.set(x * r, y * r, z * r); g.add(o); } return g; };
/** Keeps the pattern of a shape sharp, also where the shape itself is plain. */
const sharp = (m, paint = 0.14) => { m.userData.paint = paint; return m; };
/** A mouth that smiles, and one that gasps. */
const smileOf = (r, thick, wide = Math.PI * 0.8) => new THREE.Mesh(new THREE.TorusGeometry(r, thick, 6, 18, wide).rotateZ(-Math.PI / 2 - wide / 2), dark);

/** A round seam along some spots. */
const seam = (spots, r, color, roughness = 0.6) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spots), spots.length * 2, r, 6), plain(color, roughness));

/** An egg-shaped room, as how far a spot is outside of it. */
const room = (c, r) => { const e = egg(c, r, "#000"); return e.far; };

/** A turtle in a racing hood. Its shell only holds as long as nobody runs too fast. */
export function turtle() {
  const root = new THREE.Group(), green = "#86c25a", tan = new THREE.Color(green), pale = "#f7e3c4", red = "#e0352f", white = new THREE.Color("#fff8ea");
  // Under the shell it has never seen the sun.
  const body = joint(root, 0, 0.085, 0), trunk = sharp(mesh(clay([egg([0, 0.11, 0], [0.084, 0.095, 0.072], pale), egg([0, 0.06, 0.008], [0.097, 0.075, 0.088], pale, { melt: 0.05 }), rod([0, 0.17, 0], [0, 0.25, 0.005], 0.046, 0.044, pale), egg([0, 0.03, -0.095], [0.019, 0.016, 0.03], green, { melt: 0.02 })], 0.0092, (p, c) => { c.lerp(tan, smooth(0.178, 0.19, p.y)); c.lerp(new THREE.Color("#d79a72"), smooth(0.0105, 0.006, Math.hypot(p.x, p.y - 0.062)) * (p.z > 0 ? 1 : 0)); }))); body.add(trunk);
  const head = joint(body, 0, 0.235, 0.01), face = mesh(clay([egg([0, 0.078, 0], [0.114, 0.1, 0.108], green), egg([0.055, 0.045, 0.045], [0.055, 0.047, 0.052], green, { melt: 0.045 }), egg([-0.055, 0.045, 0.045], [0.055, 0.047, 0.052], green, { melt: 0.045 }), egg([0, 0.05, 0.1], [0.052, 0.033, 0.036], green, { melt: 0.035 })], 0.0092, (p, c) => { for (const s of both) c.lerp(new THREE.Color("#2f4a22"), smooth(0.0068, 0.0035, Math.hypot(p.x - s * 0.014, p.y - 0.067)) * (p.z > 0.1 ? 1 : 0)); })); head.add(face);
  const smile = joint(head, 0, 0.048, 0.128, smileOf(0.026, 0.0034)), gasp = joint(head, 0, 0.033, 0.128, mesh(new THREE.SphereGeometry(0.02, 16, 12).scale(0.9, 1.1, 0.5), plain("#6d1f2c")));
  const eyes = both.map((s) => { const e = eye(0.0255, green); e.position.set(s * 0.05, 0.094, 0.096); e.rotation.y = s * 0.32; head.add(e); return e; });
  // The hood: a little larger than the head, with a hole for the face, a white stripe over the top and a tail for the wind.
  const over = room([0, 0.08, -0.006], [0.131, 0.117, 0.126]), hollow = room([0, 0.055, 0.125], [0.104, 0.083, 0.128]), open = (p) => -hollow(p);
  head.add(mesh(clay(cut([{ melt: 0.006, color: new THREE.Color(red), low: new THREE.Vector3(-0.14, -0.05, -0.14), high: new THREE.Vector3(0.14, 0.21, 0.13), far: (p) => Math.max(over(p), open(p)) }, { ...rod([0, 0.155, -0.075], [0, 0.185, -0.205], 0.034, 0.006, red), melt: 0.03 }], (p) => -0.005 - p.y), 0.0082, (p, c) => c.lerp(white, smooth(0.024, 0.017, Math.abs(p.x)) * smooth(0.1, 0.11, p.y))), plain("#ffffff", 0.5, { vertexColors: true })));
  // A white seam around the face, where the hood ends.
  const edge = (a) => { const at = new THREE.Vector3(); let low = 0, high = 0.13; for (let i = 0; i < 30; i++) { const k = (low + high) / 2, x = k * Math.cos(a), y = 0.055 + k * Math.sin(a); at.set(x, y, -0.006 + 0.126 * Math.sqrt(Math.max(0, 1 - (x / 0.131) ** 2 - ((y - 0.08) / 0.117) ** 2))); if (hollow(at) < 0) low = k; else high = k; } return at; };
  head.add(seam(Array.from({ length: 41 }, (_, i) => edge(-1.02 + (i / 40) * (Math.PI + 2.04))).filter((p) => p.y > 0.05), 0.0062, "#fff8ea"));
  const goggles = joint(head, 0, 0.085, 0), rim = plain("#33363f", 0.35), lens = plain("#86d9f2", 0.05);
  for (const s of both) { const o = joint(goggles, s * 0.048, 0.006, 0.112, new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0085, 10, 26), rim), mesh(new THREE.SphereGeometry(0.035, 20, 14).scale(1, 1, 0.42), lens)), spark = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6).scale(1.3, 0.8, 0.5), shine); spark.position.set(-0.012, 0.013, 0.0125); o.add(spark); o.rotation.y = s * 0.3; }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 6, 36, Math.PI * 2 - 1.3).rotateZ(Math.PI / 2 + 0.65).rotateX(Math.PI / 2).scale(0.133, 0.16, 0.128), rim), nose = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 8).scale(1.1, 0.6, 0.7), rim); nose.position.set(0, 0.008, 0.124); goggles.add(strap, nose);
  const limb = (to, foot) => mesh(clay([rod([0, 0, 0], to, 0.03, 0.025, green), egg(foot[0], foot[1], green, { melt: 0.02 })], 0.0078));
  const arms = both.map((s) => joint(body, s * 0.08, 0.155, 0.01, limb([0, -0.085, 0], [[0, -0.098, 0.004], [0.027, 0.024, 0.029]]))), legs = both.map((s) => joint(body, s * 0.05, 0.03, 0, limb([0, -0.075, 0], [[0, -0.092, 0.016], [0.034, 0.02, 0.046]])));
  /** Its feet when they turn so fast that nobody can count them. */
  const whirl = joint(root, 0, 0.055, 0); for (const s of both) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, foot = mesh(new THREE.SphereGeometry(0.03, 12, 9).scale(0.8, 0.5, 1.25), plain(i % 2 ? green : "#6ca544")); foot.position.set(s * 0.05, Math.cos(a) * 0.045, Math.sin(a) * 0.045); foot.rotation.x = a; whirl.add(foot); }
  // The shell is a barrel, and empty inside.
  const hull = room([0, 0.105, -0.012], [0.146, 0.132, 0.136]), hole = room([0, 0.105, -0.012], [0.122, 0.108, 0.112]), plates = [[0, 0.11, -1], [0.62, 0.11, -0.78], [-0.62, 0.11, -0.78], [0.33, 0.62, -0.72], [-0.33, 0.62, -0.72], [0.33, -0.42, -0.85], [-0.33, -0.42, -0.85], [0.85, 0.55, -0.15], [-0.85, 0.55, -0.15], [0.9, -0.35, -0.3], [-0.9, -0.35, -0.3], [1, 0.1, -0.12], [-1, 0.1, -0.12]].map((a) => new THREE.Vector3(...a).normalize()), dir = new THREE.Vector3();
  const shell = joint(root, 0, 0.085, 0, sharp(mesh(clay(cut([{ melt: 0.01, color: new THREE.Color("#6f8a36"), low: new THREE.Vector3(-0.15, -0.03, -0.155), high: new THREE.Vector3(0.15, 0.24, 0.13), far: (p) => Math.max(hull(p), -hole(p)) }], (p) => Math.max(0.002 - p.y, 0.062 - Math.hypot(p.x, p.z) - (p.y < 0.14 ? 1 : 0), 0.04 - Math.hypot(p.y - 0.155, p.z - 0.012) - (Math.abs(p.x) < 0.07 ? 1 : 0))), 0.0074, (p, c) => {
    if (hull(p) < -0.008) return void c.set("#4b3a25");
    if (p.z > 0.04) return void c.set("#f3dc9a");
    if (p.z > 0.018) return void c.set("#4f6425");
    dir.set(p.x / 0.146, (p.y - 0.105) / 0.132, (p.z + 0.012) / 0.136).normalize(); const near = plates.map((a) => a.distanceTo(dir)).sort((a, b) => a - b);
    c.lerp(new THREE.Color("#a9bd52"), 0.75 * smooth(0.34, 0.08, near[0])); c.lerp(new THREE.Color("#43551f"), smooth(0.12, 0.06, near[1] - near[0]));
  }))));
  // The lines on its belly are seams, which stay clean where paint would blur.
  const front = (x, y) => new THREE.Vector3(x, y, -0.012 + 0.136 * Math.sqrt(Math.max(0, 1 - (x / 0.146) ** 2 - ((y - 0.105) / 0.132) ** 2))), many = Array.from({ length: 17 }, (_, i) => i / 16);
  shell.add(seam(many.map((t) => front(0, 0.008 + 0.198 * t)), 0.0034, "#c08f45"), ...[0.065, 0.12, 0.175].map((y) => { const wide = 0.146 * Math.sqrt(1 - ((y - 0.105) / 0.132) ** 2 - (0.056 / 0.136) ** 2); return seam(many.map((t) => front(wide * Math.sin((t - 0.5) * Math.PI), y)), 0.0034, "#c08f45"); }));
  // Its edges around the neck and the arms are seams too.
  const around = (at) => Array.from({ length: 21 }, (_, i) => at((i / 20) * Math.PI * 2)), up = (u) => Math.sqrt(Math.max(0, 1 - u));
  shell.add(seam(around((a) => { const x = 0.062 * Math.sin(a), z = 0.062 * Math.cos(a); return new THREE.Vector3(x, 0.102 + 0.129 * up((x / 0.146) ** 2 + ((z + 0.012) / 0.136) ** 2), z); }), 0.0068, "#5b7329"), ...both.map((s) => seam(around((a) => { const y = 0.155 + 0.04 * Math.sin(a), z = 0.012 + 0.04 * Math.cos(a); return new THREE.Vector3(s * 0.143 * up(((y - 0.105) / 0.132) ** 2 + ((z + 0.012) / 0.136) ** 2), y, z); }), 0.0068, "#5b7329")));
  // The wind behind it: three ribbons that get thinner.
  const ribbon = (high, r, long, color) => { const n = 40, at = [], index = []; for (let i = 0; i <= n; i++) { const t = i / n, a = -0.12 - t * long, w = high * (1 - t) ** 0.7; at.push(Math.sin(a) * r, w / 2, Math.cos(a) * r, Math.sin(a) * r, -w / 2, Math.cos(a) * r); if (i) { const b = i * 2; index.push(b - 2, b - 1, b, b, b - 1, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); return mesh(g, plain(color, 0.9, { side: THREE.DoubleSide })); };
  const trail = joint(root, 0, 0, 0), stripes = [[0.05, 0.56, 2.5, red, 0.38], [0.035, 0.57, 2.0, "#fff3d6", 0.3], [0.05, 0.56, 2.2, "#ffb52e", 0.2], [0.03, 0.57, 1.6, "#fff3d6", 0.1]].map(([h, r, l, color, y]) => { const m = ribbon(h, r, l, color); m.position.y = y; return m; }); trail.add(...stripes);
  const steam = both.map(() => joint(head, 0, 0, 0, puff(0.042))), dust = [0, 1, 2].map(() => joint(root, 0, 0, 0, puff(0.045, "#d9cfbd")));
  return { root, body, head, face, smile, gasp, eyes, goggles, arms, legs, whirl, shell, trail, steam, dust, high: 0.52 };
}

/** A pig that trains hard. `fat` and `fit` are its two bodies. */
export function pig() {
  const root = new THREE.Group(), pink = "#f6a9ae", deep = new THREE.Color("#e27f8b"), light = new THREE.Color("#fccfcd"), hoof = "#8d5a55", turn = joint(root, 0, 0, 0), body = joint(turn, 0, 0.125, 0);
  const fat = joint(body, 0, 0, 0, mesh(clay([egg([0, 0.15, 0], [0.165, 0.16, 0.15], pink), egg([0, 0.115, 0.045], [0.168, 0.14, 0.15], pink, { melt: 0.06 }), egg([0, 0.26, 0], [0.12, 0.07, 0.1], pink, { melt: 0.06 })], 0.0115, (p, c) => { c.lerp(light, 0.9 * smooth(0.03, 0.09, p.z) * smooth(0.135, 0.1, Math.hypot(p.x, (p.y - 0.115) * 1.05))); c.lerp(deep, smooth(0.0125, 0.007, Math.hypot(p.x, p.y - 0.1)) * (p.z > 0 ? 1 : 0)); })));
  const fit = joint(body, 0, 0, 0, mesh(clay([egg([0, 0.055, 0], [0.092, 0.1, 0.07], pink), egg([0, 0.21, -0.012], [0.165, 0.095, 0.082], pink, { melt: 0.05 }), ...both.map((s) => egg([s * 0.1, 0.17, -0.01], [0.062, 0.09, 0.062], pink, { melt: 0.04, turn: [0, 0, -s * 0.28] })), ...both.map((s) => rod([s * 0.03, 0.315, -0.01], [s * 0.15, 0.255, -0.01], 0.042, 0.038, pink, { melt: 0.03 })),
    ...both.map((s) => egg([s * 0.07, 0.212, 0.05], [0.071, 0.052, 0.045], pink, { melt: 0.007, turn: [0, 0, s * 0.12] })), ...[0.04, 0.087, 0.134].flatMap((y) => both.map((s) => egg([s * 0.03, y, 0.06], [0.027, 0.0225, 0.022], pink, { melt: 0.006 })))], 0.0092, (p, c) => {
    if (p.z < 0.03) return;
    const abs = smooth(0.17, 0.155, p.y) * smooth(0.075, 0.06, Math.abs(p.x)), line = Math.max(smooth(0.0075, 0.003, Math.abs(p.x)) * smooth(0.262, 0.245, p.y), abs * Math.max(...[0.0635, 0.1105].map((y) => smooth(0.006, 0.0025, Math.abs(p.y - y)))), smooth(0.009, 0.003, Math.abs(p.y - 0.158 - Math.abs(Math.abs(p.x) - 0.07) * 0.25)) * smooth(0.14, 0.12, Math.abs(p.x)));
    c.lerp(deep, 0.85 * line); for (const s of both) c.lerp(new THREE.Color("#cf6676"), smooth(0.009, 0.006, Math.hypot(p.x - s * 0.085, p.y - 0.195)));
  })));
  const head = joint(body, 0, 0.3, 0.015), face = mesh(clay([egg([0, 0.085, 0], [0.126, 0.108, 0.112], pink), egg([0.06, 0.045, 0.035], [0.062, 0.052, 0.062], pink, { melt: 0.05 }), egg([-0.06, 0.045, 0.035], [0.062, 0.052, 0.062], pink, { melt: 0.05 })], 0.0102, (p, c) => { for (const s of both) c.lerp(deep, 0.7 * smooth(0.034, 0.014, Math.hypot(p.x - s * 0.09, p.y - 0.052, (p.z - 0.07) * 0.8))); })); head.add(face);
  const snout = joint(head, 0, 0.073, 0.105, mesh(clay([egg([0, 0, 0.005], [0.05, 0.038, 0.034], "#ef8f9a"), egg([0, 0, 0.024], [0.046, 0.035, 0.014], "#ef8f9a", { melt: 0.01 })], 0.0068, (p, c) => { for (const s of both) c.lerp(new THREE.Color("#a84a5a"), smooth(0.0115, 0.0075, Math.hypot(p.x - s * 0.018, (p.y - 0.002) * 0.72)) * (p.z > 0.02 ? 1 : 0)); })));
  const jaw = joint(head, 0, 0.033, 0.085, mesh(new THREE.SphereGeometry(0.03, 18, 12).scale(1.1, 0.9, 0.9), plain("#7c2434"))), smile = joint(head, 0, 0.042, 0.109, smileOf(0.036, 0.0036, Math.PI * 0.7)), cheeks = both.map((s) => joint(head, s * 0.085, 0.045, 0.05, mesh(new THREE.SphereGeometry(0.05, 20, 14), plain(pink))));
  smile.rotation.x = 0.25;
  const eyes = both.map((s) => { const e = eye(0.0225, pink); e.position.set(s * 0.055, 0.118, 0.094); e.rotation.y = s * 0.4; head.add(e); return e; });
  const ears = both.map((s) => joint(head, s * 0.075, 0.165, 0.0, mesh(clay([egg([0, 0.03, 0], [0.038, 0.048, 0.015], pink), egg([s * 0.006, 0.055, 0.03], [0.026, 0.026, 0.013], pink, { melt: 0.03, turn: [0.9, 0, 0] })], 0.0078, (p, c, n) => c.lerp(deep, 0.8 * smooth(0.3, 0.7, n.z) * smooth(0.03, 0.018, Math.abs(p.x)))))));
  // A sweatband instead of a hat.
  const band = mesh(new THREE.TorusGeometry(1, 0.13, 10, 44).rotateX(Math.PI / 2).scale(0.116, 0.16, 0.103), plain("#2f6fd0", 0.95)), line = mesh(new THREE.TorusGeometry(1.1, 0.045, 8, 44).rotateX(Math.PI / 2).scale(0.116, 0.16, 0.103), plain("#fff8ea", 0.95)); const sweat = joint(head, 0, 0.152, 0, band, line); sweat.rotation.x = -0.12;
  // An arm is an upper arm with its muscles, and a forearm that bends at the elbow.
  const muscle = (...e) => mesh(clay(e, 0.0085)), arms = both.map((s) => {
    const up = joint(body, s * 0.15, 0.235, 0, mesh(clay([rod([0, 0, 0], [0, -0.085, 0], 0.034, 0.03, pink)], 0.0085))), big = joint(up, 0, -0.04, 0, muscle(egg([0, 0.04, 0], [0.056, 0.05, 0.054], pink), egg([0, -0.004, 0.018], [0.042, 0.046, 0.042], pink, { melt: 0.014 }), egg([0, -0.006, -0.02], [0.04, 0.046, 0.036], pink, { melt: 0.014 })));
    const fore = joint(up, 0, -0.085, 0, mesh(clay([rod([0, 0, 0], [0, -0.066, 0], 0.029, 0.023, pink), egg([0, -0.084, 0], [0.026, 0.02, 0.026], hoof, { melt: 0.008 })], 0.0078))), thick = joint(fore, 0, -0.022, 0, muscle(egg([0, 0, 0], [0.039, 0.04, 0.039], pink)));
    return { up, big, fore, thick };
  });
  // It never trains its legs.
  const legs = both.map((s) => joint(turn, s * 0.062, 0.125, 0, mesh(clay([rod([0, 0.01, 0], [0, -0.075, 0], 0.045, 0.029, pink), egg([0, -0.102, 0.004], [0.032, 0.023, 0.034], hoof, { melt: 0.008 })], 0.0085))));
  const tail = joint(body, 0, 0.1, -0.14, mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => { const a = i * 0.62; return new THREE.Vector3(Math.sin(a) * 0.018, Math.cos(a) * 0.018, -i * 0.0045); })), 36, 0.0068, 7), plain("#ef8f9a")));
  // The belt is two halves and a buckle, for a waist of 1.
  const leather = plain("#5a3420", 0.6, { side: THREE.DoubleSide }), stitch = plain("#e9c27a", 0.8), belt = joint(body, 0, 0.1, 0), halves = both.map((s) => { const o = joint(belt, 0, 0, 0, mesh(new THREE.CylinderGeometry(1, 1, 0.056, 30, 1, true, s > 0 ? 0 : Math.PI, Math.PI), leather)); for (const y of [-0.021, 0.021]) { const t = mesh(new THREE.TorusGeometry(1.004, 0.016, 5, 30, Math.PI).rotateZ(-Math.PI / 2).rotateX(Math.PI / 2).scale(1, 0.18, 1), stitch); if (s < 0) t.geometry.rotateY(Math.PI); t.position.y = y; o.add(t); } return o; });
  const gold = plain("#f7b916", 0.2), buckle = joint(belt, 0, 0, 1, mesh(new THREE.TorusGeometry(0.03, 0.0075, 8, 4).rotateZ(Math.PI / 4).scale(1.15, 1, 0.8), gold), mesh(new THREE.BoxGeometry(0.03, 0.007, 0.012), gold));
  // A very large hot dog in six bites.
  const half = 0.33, step = (half * 2) / 6, hotdog = joint(root, 0, 0, 0), bites = Array.from({ length: 6 }, (_, i) => {
    const x = (i - 2.5) * step, slab = (p) => Math.abs(p.x - x) - step / 2 - 0.004, o = joint(hotdog, x, 0, 0), bun = "#dd9a4c", m = mesh(clay(cut([rod([-half + 0.075, 0.055, 0.05], [half - 0.075, 0.055, 0.05], 0.056, 0.056, bun, { melt: 0.012 }), rod([-half + 0.075, 0.055, -0.05], [half - 0.075, 0.055, -0.05], 0.056, 0.056, bun, { melt: 0.03 }), rod([-half + 0.048, 0.098, 0], [half - 0.048, 0.098, 0], 0.047, 0.047, "#b9432f", { melt: 0.005 })], slab), 0.0105, (p, c, n) => { if (Math.abs(n.x) > 0.8 && Math.abs(p.x) < half - 0.06 && Math.hypot(p.y - 0.098, p.z) > 0.05) c.set("#fbe7c0"); })); m.position.x = -x; o.add(m);
    const wave = Array.from({ length: 13 }, (_, k) => { const q = x - step / 2 + (k / 12) * step; return new THREE.Vector3(q - x, 0.146 - 0.35 * (0.024 * Math.sin(q * 48)) ** 2 / 0.024, 0.024 * Math.sin(q * 48)); });
    if (i && i < 5) o.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wave), 16, 0.0095, 7), plain("#ffce2b", 0.35))); return o;
  });
  const drool = joint(head, 0.022, 0.02, 0.112, mesh(new THREE.SphereGeometry(0.01, 12, 10).scale(0.9, 1.5, 0.8), plain("#bfe6f7", 0.05))), burp = joint(head, 0, 0.05, 0.18, puff(0.03, "#e6f2c8"));
  return { root, turn, body, fat, fit, head, face, snout, jaw, smile, cheeks, eyes, ears, sweat, arms, legs, tail, belt, halves, buckle, hotdog, bites, drool, burp, high: 0.62 };
}
