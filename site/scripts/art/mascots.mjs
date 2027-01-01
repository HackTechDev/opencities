// Makes the files of the guide animals, from our own code and with nobody else's models: node site/scripts/art/mascots.mjs, or with names such as `pig` for only those.
// Each becomes one light shape with joints, in site/public/drive/mascots/. explore/mascot-shape.ts reads it, and explore/mascot-acts.ts moves the joints.
import { mkdirSync, writeFileSync } from "node:fs";
import { MeshoptSimplifier } from "meshoptimizer";
import * as THREE from "three";
import { pig, turtle } from "./mascot-athletes.mjs";
import { capybara } from "./mascot-glitcher.mjs";
import * as SHAPES from "./mascot-shapes.mjs";

/** What makes each of them. */
export const MADE = { duck: SHAPES.duck, corgi: SHAPES.corgi, chick: SHAPES.star, frog: SHAPES.frog, cat: SHAPES.cat, turtle, pig, capybara };

await MeshoptSimplifier.ready;
const round = (v) => Math.round(v * 1e4) / 1e4;
/** How far a simpler shape may be from the real one, in meters. */
const SLACK = 0.0016;

/** One mesh as plain lists, in the space of the joint that moves it. Its color is as on a screen, and its fourth number says how much it shines. `userData.paint` says how much its pattern matters beside its shape. */
function skinOf(mesh, to) {
  const { material } = mesh, g = mesh.geometry.clone().applyMatrix4(to), n = g.attributes.position.count, position = new Float32Array(g.attributes.position.array), normal = new Float32Array(g.attributes.normal.array), color = new Float32Array(n * 4), c = new THREE.Color();
  if (material.side === THREE.BackSide) normal.forEach((v, i) => { normal[i] = -v; });
  for (let i = 0; i < n; i++) {
    if (material.vertexColors) c.fromBufferAttribute(g.attributes.color, i); else c.copy(material.color);
    c.convertLinearToSRGB().toArray(color, i * 4);
    color[i * 4 + 3] = Math.max(0, 1 - material.roughness - 0.18);
  }
  const extra = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { extra[i * 6 + k] = color[i * 4 + k] * (mesh.userData.paint ?? 0.03); extra[i * 6 + 3 + k] = normal[i * 3 + k] * 0.006; }
  const whole = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i), [index] = MeshoptSimplifier.simplifyWithAttributes(whole, position, 3, extra, 6, [1, 1, 1, 1, 1, 1], null, 0, SLACK, ["ErrorAbsolute"]);
  return { position, normal, color, index, before: whole.length / 3 };
}

/** An animal as one shape. Only the groups that a joke moves stay joints, and everything else is baked into the nearest of them. */
export function bake(animal) {
  const kept = new Set([animal.root]), mark = (v) => { if (v?.isObject3D) { kept.add(v); mark(v.userData.rig); } else if (v && typeof v === "object") Object.values(v).forEach(mark); };
  mark(animal); animal.root.traverse((o) => { if (o.userData.rig) { kept.add(o); mark(o.userData.rig); } });
  // A parent with a turn of its own, between two joints, has to stay one too.
  for (const o of [...kept]) for (let p = o.parent; p; p = p.parent) kept.add(p);
  const joints = []; animal.root.traverse((o) => { if (kept.has(o)) joints.push(o); });
  const out = { position: [], normal: [], color: [], joint: [], index: [], before: 0 }, name = (v) => (v?.isObject3D ? `#${joints.indexOf(v)}` : Array.isArray(v) ? v.map(name) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, o]) => [k, name(o)])) : v);
  const nodes = joints.map((o, at) => {
    const from = out.position.length / 3;
    const add = (m, to) => {
      if (m.isMesh) {
        const s = skinOf(m, to), base = out.position.length / 3, used = new Map(); out.before += s.before;
        for (const v of s.index) { if (!used.has(v)) { used.set(v, base + used.size); out.position.push(...s.position.subarray(v * 3, v * 3 + 3)); out.normal.push(...s.normal.subarray(v * 3, v * 3 + 3)); out.color.push(...s.color.subarray(v * 4, v * 4 + 4)); out.joint.push(at); } out.index.push(used.get(v)); }
      }
      for (const child of m.children) if (!kept.has(child)) { child.updateMatrix(); add(child, to.clone().multiply(child.matrix)); }
    };
    add(o, new THREE.Matrix4());
    const count = out.position.length / 3 - from, { position: p, rotation: r, scale: s } = o;
    return { up: joints.indexOf(o.parent), at: p.toArray().map(round), turn: [r.x, r.y, r.z].map(round), size: s.toArray().map(round), ...(!o.visible && { off: true }), ...(count && { skin: [from, count] }), ...(o.userData.rig && { rig: name(o.userData.rig) }) };
  });
  return { ...out, nodes, parts: name(animal) };
}

/** One file: a few words about the animal, then its corners. */
export function pack({ nodes, parts, position, normal, color, joint, index }) {
  const n = joint.length, unit = 2.4 / 32767, place = new Int16Array(n * 4), out = new Int8Array(n * 4), paint = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { place[i * 4 + k] = Math.round(position[i * 3 + k] / unit); out[i * 4 + k] = Math.round(normal[i * 3 + k] * 127); }
    place[i * 4 + 3] = joint[i];
    for (let k = 0; k < 4; k++) paint[i * 4 + k] = Math.round(Math.min(1, Math.max(0, color[i * 4 + k])) * 255);
  }
  const head = Buffer.from(JSON.stringify({ unit, sizes: [n, index.length], parts, nodes })), fill = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, 32)]), size = Buffer.alloc(4), words = fill(head);
  size.writeUInt32LE(words.length);
  return Buffer.concat([size, words, ...[place, out, paint, new Uint16Array(index)].map((a) => fill(Buffer.from(a.buffer)))]);
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const folder = new URL("../../public/drive/mascots/", import.meta.url).pathname;
  mkdirSync(folder, { recursive: true });
  for (const [file, make] of Object.entries(MADE).filter(([k]) => process.argv.length < 3 || process.argv.includes(k))) {
    const shape = bake(make()), data = pack(shape);
    writeFileSync(`${folder}${file}.bin`, data);
    console.log(`${file}: ${shape.index.length / 3} triangles of ${Math.round(shape.before)}, ${shape.joint.length} corners, ${shape.nodes.length} joints, ${Math.round(data.length / 1000)} KB`);
  }
}
