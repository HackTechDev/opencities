// Soft bodies, like clay: a few round pieces melt into each other, and their colors with them. mascot-shapes.mjs, mascot-athletes.mjs and mascot-glitcher.mjs beside it use it.
import * as THREE from "three";

const v = (a) => new THREE.Vector3(...a);
/** An egg: its middle, half its size, its color, how far it is turned, and how softly it melts into what is there. */
export const egg = (at, size, color, { turn, melt = 0.04 } = {}) => {
  const back = turn && new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).invert(), c = v(at), s = v(size), q = new THREE.Vector3(), w = new THREE.Vector3();
  return { melt, color: new THREE.Color(color), low: c.clone().subScalar(Math.max(...size)), high: c.clone().addScalar(Math.max(...size)), far(p) {
    q.copy(p).sub(c); if (back) q.applyMatrix4(back);
    const a = w.copy(q).divide(s).length(), b = w.divide(s).length(); return b < 1e-6 ? -Math.min(...size) : (a * (a - 1)) / b;
  } };
};
/** A rod from one spot to another, with its own thickness at both ends. */
export const rod = (from, to, r0, r1, color, { melt = 0.03 } = {}) => {
  const a = v(from), b = v(to), ab = b.clone().sub(a), n = ab.lengthSq(), q = new THREE.Vector3(), r = Math.max(r0, r1);
  return { melt, color: new THREE.Color(color), low: a.clone().min(b).subScalar(r), high: a.clone().max(b).addScalar(r), far(p) { const t = Math.min(1, Math.max(0, q.copy(p).sub(a).dot(ab) / n)); return q.copy(p).sub(a).addScaledVector(ab, -t).length() - (r0 + (r1 - r0) * t); } };
};

/** Cuts away wherever `off` is above 0, with a clean edge. */
export const cut = (pieces, off) => pieces.map((o) => ({ ...o, far: (p) => Math.max(o.far(p), off(p)) }));

/** How far a spot is outside of the molten pieces. `into` gets their color there. */
const melted = (pieces) => (p, into) => {
  let d = pieces[0].far(p); into?.copy(pieces[0].color);
  for (let i = 1; i < pieces.length; i++) { const o = pieces[i], e = o.far(p), h = Math.min(1, Math.max(0, 0.5 + (0.5 * (d - e)) / o.melt)); d = d + (e - d) * h - o.melt * h * (1 - h); into?.lerp(o.color, h); }
  return d;
};
/** The spot on the skin of the pieces that somebody reaches from `from`, which lies inside, in the direction `way`. */
export function onSkin(pieces, from, way) {
  const far = melted(pieces), a = v(from), w = v(way).normalize(), p = new THREE.Vector3(); let low = 0, high = 1;
  for (let i = 0; i < 30; i++) { const k = (low + high) / 2; if (far(p.copy(a).addScaledVector(w, k)) < 0) low = k; else high = k; }
  return p.copy(a).addScaledVector(w, low);
}

/** Turns the pieces into one smooth skin. `paint` may change the color of a spot. */
export function clay(pieces, cell = 0.012, paint) {
  const color = new THREE.Color(), far = melted(pieces);
  const low = pieces.reduce((m, o) => m.min(o.low), v([9, 9, 9])).subScalar(cell * 3), high = pieces.reduce((m, o) => m.max(o.high), v([-9, -9, -9])).addScalar(cell * 3);
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((high.getComponent(i) - low.getComponent(i)) / cell) + 1), at = (i, j, k) => i + nx * (j + ny * k), grid = new Float32Array(nx * ny * nz), p = new THREE.Vector3();
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) grid[at(i, j, k)] = far(p.set(low.x + i * cell, low.y + j * cell, low.z + k * cell));
  const spots = [], index = [], made = new Int32Array(nx * ny * nz).fill(-1), corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const g = corners.map(([a, b, c]) => grid[at(i + a, j + b, k + c)]), sum = new THREE.Vector3(); let n = 0;
    for (const [a, b] of edges) if (g[a] < 0 !== g[b] < 0) { const t = g[a] / (g[a] - g[b]), [A, B] = [corners[a], corners[b]]; sum.x += A[0] + (B[0] - A[0]) * t; sum.y += A[1] + (B[1] - A[1]) * t; sum.z += A[2] + (B[2] - A[2]) * t; n++; }
    if (n) { made[at(i, j, k)] = spots.length; spots.push(sum.divideScalar(n).add(p.set(i, j, k)).multiplyScalar(cell).add(low)); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = grid[at(i, j, k)] < 0, quad = (o, a, b, c, d) => { if (inside === o) return; const q = [a, b, c, d]; if (q.includes(-1)) return; inside ? index.push(q[0], q[1], q[2], q[0], q[2], q[3]) : index.push(q[0], q[2], q[1], q[0], q[3], q[2]); };
    quad(grid[at(i + 1, j, k)] < 0, made[at(i, j - 1, k - 1)], made[at(i, j, k - 1)], made[at(i, j, k)], made[at(i, j - 1, k)]);
    quad(grid[at(i, j + 1, k)] < 0, made[at(i - 1, j, k - 1)], made[at(i - 1, j, k)], made[at(i, j, k)], made[at(i, j, k - 1)]);
    quad(grid[at(i, j, k + 1)] < 0, made[at(i - 1, j - 1, k)], made[at(i, j - 1, k)], made[at(i, j, k)], made[at(i - 1, j, k)]);
  }
  const position = [], normal = [], colors = [], n = new THREE.Vector3(), q = new THREE.Vector3(), e = cell * 0.4, X = [v([e, 0, 0]), v([0, e, 0]), v([0, 0, e])];
  for (const s of spots) {
    for (let turn = 0; turn < 2; turn++) { X.forEach((x, i) => n.setComponent(i, far(q.copy(s).add(x)) - far(q.copy(s).sub(x)))); n.normalize(); if (!turn) s.addScaledVector(n, -far(s) * 0.9); }
    far(s, color); paint?.(s, color, n);
    position.push(s.x, s.y, s.z); normal.push(n.x, n.y, n.z); colors.push(color.r, color.g, color.b);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a] of [["position", position], ["normal", normal], ["color", colors]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
  return g.setIndex(index);
}
