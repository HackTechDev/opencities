// What several guide animals share: how to put them together, their eyes and their hats. mascot-shapes.mjs, mascot-athletes.mjs and mascot-glitcher.mjs use it.
import * as THREE from "three";

export const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), dark = new THREE.MeshStandardMaterial({ color: "#1d1512", roughness: 0.12 }), shine = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
const plastic = new THREE.MeshStandardMaterial({ color: "#ffb80c", roughness: 0.32, side: THREE.DoubleSide }), inside = new THREE.MeshStandardMaterial({ color: "#8a5d10", roughness: 0.9, side: THREE.BackSide });
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mesh = (geometry, material = skin) => new THREE.Mesh(geometry, material);
export const joint = (parent, x, y, z, ...parts) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parts.length) g.add(...parts); parent.add(g); return g; };

export const plain = (color, roughness = 0.8, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
/** A little cloud of steam or dust. */
export const puff = (r, color = "#fbfaf6") => { const g = new THREE.Group(), white = plain(color, 1); for (const [x, y, z, k] of [[0, 0, 0, 1], [0.85, 0.2, 0, 0.66], [-0.85, 0.05, 0.1, 0.7], [0.25, 0.6, -0.1, 0.62]]) { const o = mesh(new THREE.SphereGeometry(r * k, 14, 10), white); o.position.set(x * r, y * r, z * r); g.add(o); } return g; };
/** Keeps the pattern of a shape sharp, also where the shape itself is plain. */
export const sharp = (m, paint = 0.14) => { m.userData.paint = paint; return m; };
/** A round seam along some spots. */
export const seam = (spots, r, color, roughness = 0.6) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spots), spots.length * 2, r, 6), new THREE.MeshStandardMaterial({ color, roughness }));
/** A flat band along some spots on something round, whose middle is at `middle`. */
export function band(spots, middle, wide, thick, color) {
  const at = [], index = [], n = 8, t = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3(), p = new THREE.Vector3();
  spots.forEach((s, i) => {
    t.copy(spots[Math.min(i + 1, spots.length - 1)]).sub(spots[Math.max(i - 1, 0)]).normalize(); out.copy(s).sub(middle); out.addScaledVector(t, -out.dot(t)).normalize(); side.crossVectors(t, out);
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; p.copy(s).addScaledVector(side, Math.cos(a) * wide).addScaledVector(out, Math.sin(a) * thick); at.push(p.x, p.y, p.z); if (i) { const b = (i - 1) * n + k, c = (i - 1) * n + ((k + 1) % n); index.push(b, b + n, c, c, b + n, c + n); } }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  return mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }));
}

/** A builder's helmet for a head of about `r`, a good deal too big. Its rim lies at 0. */
export function helmet(r) {
  const g = new THREE.Group(), shape = (m) => { m.scale.set(1, 0.92, 1.1); return m; };
  g.add(shape(mesh(new THREE.SphereGeometry(r, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), plastic)), shape(mesh(new THREE.SphereGeometry(r * 0.96, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), inside)));
  // The brim, longer over the eyes.
  const rows = 5, n = 48, at = [], index = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, front = Math.max(0, Math.cos(a)) ** 1.6, w = r * (0.1 + 0.34 * front), t = j / rows, k = r + w * Math.sin(t * Math.PI * 0.5) - (t === 1 ? 0.002 : 0); at.push(Math.sin(a) * k, 0.004 - 0.014 * t * t - (t === 1 ? 0.008 : 0), Math.cos(a) * (k + r * 0.1)); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); index.push(a, a + n, b, b, a + n, b + n); }
  const brim = new THREE.BufferGeometry(); brim.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); brim.setIndex(index); brim.computeVertexNormals(); g.add(mesh(brim, plastic));
  for (const x of [-0.42, 0, 0.42]) { const s = Math.sqrt(1 - x * x), ridge = mesh(new THREE.TorusGeometry(r * s, r * (x ? 0.045 : 0.065), 8, 28, Math.PI * 0.86), plastic); ridge.rotation.set(0, Math.PI / 2, 0); ridge.geometry.rotateZ(Math.PI * 0.07); ridge.position.x = x * r; ridge.scale.set(1.1, 0.92, 1); g.add(ridge); }
  return g;
}
/** An eye with two lights in it. `look` moves them, and `shut` closes it. */
export function eye(r, skinColor = "#fff6e3") {
  const g = new THREE.Group(), ball = mesh(new THREE.SphereGeometry(r, 20, 14), dark), big = new THREE.Mesh(new THREE.SphereGeometry(r * 0.32, 10, 8), shine), small = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 8, 6), shine);
  ball.scale.set(0.86, 1.12, 0.6); g.add(ball, big, small);
  // A lid for a bored look, and a white eye with a tiny pupil for a fright.
  const lid = mesh(new THREE.SphereGeometry(r * 1.1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.82, side: THREE.DoubleSide })), fold = new THREE.Group(); fold.scale.set(0.9, 1.14, 0.72); fold.add(lid); g.add(fold);
  const lash = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, r * 0.09, 6, 24, 2.2).rotateZ(Math.PI / 2 - 1.1).rotateX(Math.PI / 2 + 0.3).scale(0.9, 1.14, 0.74), dark); g.add(lash);
  const wow = new THREE.Group(), rim = new THREE.Mesh(new THREE.SphereGeometry(r * 1.72, 22, 16), dark), white = new THREE.Mesh(new THREE.SphereGeometry(r * 1.6, 22, 16), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3 })), dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 12, 10), dark);
  rim.scale.z = 0.45; white.scale.z = 0.7; white.position.z = r * 0.25; dot.position.z = r * 1.27; dot.scale.z = 0.5; wow.add(rim, white, dot); g.add(wow);
  g.userData.rig = { kind: "eye", r, ball, big, small, lid, fold, lash, wow, dot }; return g;
}
/** A round googly eye that never quite looks where it should. */
export function googly(r, lidColor) {
  const g = new THREE.Group(), white = mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.25 })), [dot, tiny] = [0.44, 0.24].map((a) => new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 24, 6, 0, Math.PI * 2, 0, a).rotateX(Math.PI / 2), dark)), fold = new THREE.Group();
  const lid = mesh(new THREE.SphereGeometry(r * 1.07, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: lidColor, roughness: 0.82, side: THREE.DoubleSide }));
  fold.add(lid); const lash = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, r * 0.07, 6, 24, 2.2).rotateZ(Math.PI / 2 - 1.1).rotateX(Math.PI / 2 + 0.3), dark); g.add(white, dot, tiny, fold, lash); g.scale.z = 0.8;
  g.userData.rig = { kind: "googly", lid, fold, lash, dot, tiny }; return g;
}

/** Something round, turned on a lathe: [how far out, how high] from the bottom to the top. */
const turned = (points, color, roughness = 0.75) => mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 32), new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide }));
/** A top hat, for somebody with a high opinion of itself. `r` is the size of its tube, and its rim lies at 0. */
export function topHat(r) {
  const g = new THREE.Group(), brim = turned([[r * 0.9, 0.004], [r * 1.35, 0], [r * 1.62, r * 0.12], [r * 1.66, r * 0.17], [r * 1.6, r * 0.15], [r * 1.34, r * 0.06], [r * 0.96, r * 0.08]], "#2c2f42", 0.55); brim.scale.z = 1.12;
  g.add(brim, turned([[r * 0.95, 0], [r * 0.93, r * 0.8], [r * 1.06, r * 1.78], [r * 1.04, r * 1.84], [0, r * 1.86]], "#2c2f42", 0.55), turned([[r * 0.985, r * 0.08], [r * 0.975, r * 0.44]], "#d8433b"));
  return g;
}
/** A soft sun hat with a brim that hangs down. */
export const sunHat = (r) => { const g = new THREE.Group(); g.add(turned([[r * 1.34, -r * 0.3], [r * 1.36, -r * 0.27], [r * 0.95, r * 0.05], [r * 0.84, r * 0.66], [r * 0.76, r * 0.76], [0, r * 0.79]], "#4aa9c4"), turned([[r * 0.965, r * 0.07], [r * 0.915, r * 0.3]], "#fff3d6")); return g; };
/** A small gold crown with a jewel. */
export function crown(r) {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: "#f7b916", roughness: 0.22, side: THREE.DoubleSide }), n = 7, at = [], index = [];
  for (let i = 0; i <= n * 2; i++) { const a = (i / n) * Math.PI, wide = i % 2 ? 1.02 : 1.2; at.push(Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r * wide, r * (i % 2 ? 0.55 : 1.15), Math.cos(a) * r * wide); if (i) { const b = i * 2; index.push(b - 2, b, b - 1, b - 1, b, b + 1); } }
  const band = new THREE.BufferGeometry(); band.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); band.setIndex(index); band.computeVertexNormals(); g.add(mesh(band, gold));
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, ball = mesh(new THREE.SphereGeometry(r * 0.15, 10, 8), gold); ball.position.set(Math.sin(a) * r * 1.2, r * 1.2, Math.cos(a) * r * 1.2); g.add(ball); }
  const jewel = mesh(new THREE.SphereGeometry(r * 0.2, 12, 10), new THREE.MeshStandardMaterial({ color: "#e8386d", roughness: 0.15 })); jewel.scale.z = 0.6; jewel.position.set(0, r * 0.34, r * 1.04); g.add(jewel);
  return g;
}
