// A guide animal that looks as if the game had gone wrong: a capybara that stays calm while everything about it breaks. A ladybug, a real bug, does it on purpose with a red button. explore/mascot-glitch.ts says what goes wrong and when.
import * as THREE from "three";
import { clay, egg, onSkin, rod } from "./mascot-clay.mjs";
import { eye, googly, joint, mesh, plain, puff, seam, sharp, smooth } from "./mascot-parts.mjs";

const both = [1, -1];

/** A box in pink and black squares, like a picture that a game can't find. Each square has its own corners, so they stay sharp. */
function missing(wide, high, deep, x, y, z) {
  const at = [], colors = [], index = [], size = [wide, high, deep], tile = 0.058, pink = new THREE.Color("#ff2fd2"), black = new THREE.Color("#17121a"), middle = [x, y, z];
  for (let axis = 0; axis < 3; axis++) for (const s of both) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, n = Math.max(1, Math.round(size[u] / tile)), m = Math.max(1, Math.round(size[v] / tile));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const from = at.length / 3, c = (i + j) % 2 ? pink : black;
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = [0, 0, 0]; p[axis] = (s * size[axis]) / 2; p[u] = ((i + a) / n - 0.5) * size[u]; p[v] = ((j + b) / m - 0.5) * size[v]; at.push(...p.map((q, k) => q + middle[k])); colors.push(c.r, c.g, c.b); }
      index.push(...(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((k) => k + from));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3)); g.setIndex(index); g.computeVertexNormals();
  return mesh(g, plain("#ffffff", 0.9, { vertexColors: true }));
}

/** A cap with a propeller. Its rim lies at 0. */
function propeller(parent, r) {
  const cap = joint(parent, 0, 0, 0), colors = ["#e5453b", "#ffc526", "#2f7fd6"], n = 6;
  for (let i = 0; i < n; i++) cap.add(mesh(new THREE.SphereGeometry(r, 8, 9, (i / n) * Math.PI * 2, (Math.PI * 2) / n, 0, Math.PI / 2).scale(1, 0.78, 1), plain(colors[i % 3], 0.7, { side: THREE.DoubleSide })));
  const rim = mesh(new THREE.TorusGeometry(r, r * 0.09, 8, 36).rotateX(Math.PI / 2), plain("#2f7fd6", 0.7)), stick = mesh(new THREE.CylinderGeometry(r * 0.06, r * 0.06, r * 0.42, 8), plain("#8d939b", 0.3)); stick.position.y = r * 0.95; cap.add(rim, stick);
  const spin = joint(cap, 0, r * 1.16, 0, mesh(new THREE.SphereGeometry(r * 0.13, 12, 9), plain("#ffc526", 0.3)));
  for (const s of both) { const blade = mesh(new THREE.SphereGeometry(1, 16, 8).scale(r * 0.44, r * 0.045, r * 0.19), plain(s > 0 ? "#e5453b" : "#fff6e3", 0.4)); blade.position.x = s * r * 0.5; blade.rotation.x = s * 0.45; spin.add(blade); }
  return { cap, spin };
}

/** The ladybug with its button and its sign. */
function prankster(root) {
  const stand = joint(root, 0, 0, 0), ink = "#1d1512", red = "#e0382e";
  const box = joint(stand, 0.37, 0, 0.17, mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.034, 28).translate(0, 0.017, 0), plain("#ffc526", 0.5)), mesh(new THREE.CylinderGeometry(0.049, 0.049, 0.006, 28).translate(0, 0.036, 0), plain("#33363f", 0.5)));
  const button = joint(box, 0, 0.036, 0, mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.03, 28).translate(0, 0.01, 0), plain(red, 0.25)), mesh(new THREE.SphereGeometry(0.038, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.3, 1).translate(0, 0.025, 0), plain(red, 0.25)));
  // A yellow warning sign with a bug that smiles.
  const sign = joint(stand, 0.47, 0, -0.03, mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.21, 8).translate(0, 0.105, 0), plain("#8d939b", 0.4))), plate = new THREE.Group(); plate.position.set(0, 0.265, 0.006); sign.add(plate); sign.rotation.y = -0.12;
  const square = (half, deep, z, color) => mesh(new THREE.BoxGeometry(half * 2, half * 2, deep).rotateZ(Math.PI / 4).translate(0, 0, z), plain(color, 0.5)), disc = (r, x, y, z, color, k = 1) => mesh(new THREE.SphereGeometry(r, 18, 10).scale(1, k, 0.16).translate(x, y, z), plain(color, 0.6));
  plate.add(square(0.066, 0.008, 0, ink), square(0.058, 0.008, 0.002, "#ffc526"), disc(0.036, 0, -0.006, 0.007, red), disc(0.021, 0, 0.026, 0.008, ink, 0.75), ...[[0.018, 0.008], [-0.018, 0.008], [0.023, -0.014], [-0.023, -0.014]].map(([x, y]) => disc(0.0055, x, y, 0.0125, ink)), ...both.map((s) => disc(0.0052, s * 0.008, 0.029, 0.012, "#ffffff")), mesh(new THREE.TorusGeometry(0.014, 0.0026, 6, 16, 2.4).rotateZ(-Math.PI / 2 - 1.2).translate(0, -0.013, 0.0135), plain(ink)));
  // The bug itself.
  const bug = joint(stand, 0, 0, 0), spots = [[0.5, 0.75, 0.1], [0.72, 0.45, -0.52], [0.3, 0.7, -0.65], [0.85, 0.3, 0.25]].flatMap(([x, y, z]) => both.map((s) => new THREE.Vector3(s * x, y, z).normalize())), dir = new THREE.Vector3(), black = new THREE.Color(ink);
  bug.add(sharp(mesh(clay([egg([0, 0.042, -0.01], [0.052, 0.046, 0.056], red)], 0.0062, (p, c) => { dir.set(p.x / 0.052, (p.y - 0.042) / 0.046, (p.z + 0.01) / 0.056).normalize(); const near = Math.min(...spots.map((a) => a.distanceTo(dir))); c.lerp(black, Math.max(smooth(0.3, 0.24, near), smooth(0.006, 0.003, Math.abs(p.x)) * smooth(0.04, 0.05, p.y), smooth(0.026, 0.02, p.y))); }), plain("#ffffff", 0.3, { vertexColors: true }))));
  for (const s of both) for (const z of [0.024, -0.008, -0.04]) bug.add(mesh(new THREE.CapsuleGeometry(0.0055, 0.024, 3, 8).rotateZ(s * 0.7).translate(s * 0.05, 0.014, z), plain(ink, 0.5)));
  const face = joint(bug, 0, 0.056, 0.042, mesh(new THREE.SphereGeometry(0.036, 24, 16), plain("#2a211f", 0.35)));
  for (const s of both) face.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.01, 0.03, 0), new THREE.Vector3(s * 0.018, 0.05, 0.004), new THREE.Vector3(s * 0.032, 0.058, 0.01)]), 8, 0.0028, 6), plain(ink)), mesh(new THREE.SphereGeometry(0.0068, 10, 8).translate(s * 0.033, 0.059, 0.01), plain(red, 0.3)));
  const grin = joint(face, 0, -0.008, 0.033, mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 16, 2.4).rotateZ(-Math.PI / 2 - 1.2), plain("#fff6e3", 0.5)));
  const peeks = both.map((s) => { const e = googly(0.0165, "#2a211f"); e.position.set(s * 0.0165, 0.012, 0.025); e.rotation.y = s * 0.2; face.add(e); return e; });
  return { stand, button, bug, face, grin, peeks };
}

/** A capybara that nothing can upset. `whole` is how it should look, and `broken` what is left of it with too few triangles. */
export function capybara() {
  const root = new THREE.Group(), fur = "#b17c4f", deep = new THREE.Color("#7a4f32"), light = new THREE.Color("#d3a877"), paw = "#5d3d2a", flip = joint(root, 0, 0.25, 0), whole = joint(flip, 0, -0.25, 0), body = joint(whole, 0, 0.09, 0);
  const trunk = joint(body, 0, 0, 0, mesh(clay([egg([0, 0.145, -0.005], [0.132, 0.15, 0.118], fur), egg([0, 0.085, 0.012], [0.15, 0.108, 0.136], fur, { melt: 0.06 }), egg([0, 0.235, 0.002], [0.103, 0.08, 0.092], fur, { melt: 0.06 })], 0.0112, (p, c) => { c.lerp(light, 0.85 * smooth(0.04, 0.09, p.z) * smooth(0.125, 0.085, Math.hypot(p.x, (p.y - 0.105) * 0.8))); c.lerp(deep, 0.35 * smooth(-0.04, -0.1, p.z)); })));
  // A long, square face that ends in a dark nose.
  const form = [egg([0, 0.088, -0.015], [0.1, 0.088, 0.098], fur), ...both.flatMap((s) => [egg([s * 0.03, 0.082, 0.085], [0.05, 0.046, 0.072], fur, { melt: 0.035 }), egg([s * 0.033, 0.045, 0.078], [0.052, 0.046, 0.074], fur, { melt: 0.035 })])], end = onSkin(form, [0, 0.062, 0.05], [0, 0, 1]).z;
  const head = joint(body, 0, 0.262, 0.012, sharp(mesh(clay(form, 0.0092, (p, c) => { c.lerp(deep, 0.8 * smooth(end - 0.052, end - 0.012, p.z)); c.lerp(light, 0.5 * smooth(0.03, 0.012, p.y)); for (const s of both) c.lerp(new THREE.Color("#2b1a12"), smooth(0.0105, 0.006, Math.hypot((p.x - s * 0.027) * 0.75, (p.y - 0.092 + s * (p.x - s * 0.027) * 0.5) * 1.5)) * (p.z > 0.09 ? 1 : 0)); })), 0.08));
  const line = (spots) => seam(spots.map(([x, y]) => onSkin(form, [x * 0.5, y, 0.03], [x * 0.5, 0, 0.12])), 0.0032, "#2b1a12");
  const mouth = joint(head, 0, 0, 0, line([[-0.05, 0.034], [-0.03, 0.039], [-0.012, 0.041], [0, 0.043], [0.012, 0.041], [0.03, 0.039], [0.05, 0.034]]), line([[0, 0.043], [0, 0.056], [0, 0.07]]));
  const eyes = both.map((s) => { const e = eye(0.025, fur), at = onSkin(form, [s * 0.04, 0.134, 0], [s * 0.3, 0, 1]); e.position.copy(at); e.rotation.set(0, s * 0.4, -s * 0.42); head.add(e); return e; });
  const ears = both.map((s) => joint(head, s * 0.074, 0.15, -0.035, mesh(clay([egg([s * 0.006, 0.014, 0], [0.024, 0.027, 0.014], fur)], 0.0062, (p, c, n) => c.lerp(deep, 0.85 * smooth(0.35, 0.75, n.z))))));
  // A stalk of grass, because lunch goes on whatever happens.
  const stalk = joint(head, -0.036, 0.038, end - 0.008, mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.03, 0.004, 0.03), new THREE.Vector3(-0.072, -0.014, 0.05)]), 10, 0.0036, 6), plain("#6fa53c"))), ear = mesh(new THREE.SphereGeometry(0.011, 10, 8).scale(1.9, 0.75, 0.75).rotateZ(0.5).rotateY(0.6).translate(-0.082, -0.02, 0.055), plain("#a9c24b")); stalk.add(ear);
  const limb = (to, foot, size, thick) => mesh(clay([rod([0, 0, 0], to, thick, thick * 0.8, fur), egg(foot, size, paw, { melt: 0.012 })], 0.0078));
  const arms = both.map((s) => joint(body, s * 0.108, 0.212, 0.02, limb([0, -0.115, 0], [0, -0.133, 0.004], [0.03, 0.026, 0.032], 0.035))), legs = both.map((s) => joint(body, s * 0.066, 0.02, 0, limb([0, -0.06, 0], [0, -0.09, 0.016], [0.037, 0.021, 0.05], 0.04)));
  const broken = [joint(root, 0, 0, 0, missing(0.27, 0.25, 0.23, 0, 0.205, 0), missing(0.2, 0.16, 0.25, 0, 0.43, 0.04), ...both.flatMap((s) => [missing(0.06, 0.06, 0.06, s * 0.08, 0.535, -0.04), missing(0.07, 0.15, 0.07, s * 0.185, 0.235, 0), missing(0.09, 0.08, 0.12, s * 0.07, 0.04, 0.01)])), joint(root, 0, 0, 0, missing(0.35, 0.35, 0.35, 0, 0.175, 0))];
  const ring = joint(root, 0, 0, 0), dots = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return joint(ring, Math.sin(a) * 0.075, Math.cos(a) * 0.075, 0, mesh(new THREE.SphereGeometry(0.0165, 14, 10), plain("#2f8fe8", 0.5))); });
  const dust = [0, 1, 2, 3].map(() => joint(root, 0, 0, 0, puff(0.045, "#d9cfbd"))), waves = [0, 1].map(() => joint(root, 0, 0, 0, mesh(new THREE.TorusGeometry(0.15, 0.007, 6, 40).rotateX(Math.PI / 2), plain("#dff1f7", 0.4))));
  return { root, flip, whole, body, trunk, head, mouth, eyes, ears, stalk, arms, legs, ...propeller(root, 0.078), broken, ring, dots, dust, waves, ...prankster(root), high: 0.62 };
}
