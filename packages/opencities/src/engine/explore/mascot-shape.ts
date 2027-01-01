import * as THREE from "three";

/** What a file says about its animal. A part is named by its joint, such as "#3". `site/scripts/art/mascots.mjs` writes it. */
type Said = { unit: number; sizes: [corners: number, points: number]; parts: unknown; nodes: { up: number; at: number[]; turn: number[]; size: number[]; /** Never drawn, like the legs of somebody in a helmet. */ off?: boolean; skin?: [from: number, count: number]; rig?: Record<string, unknown> }[] };
export type MascotFile = Said & { position: Int16Array; normal: Int8Array; color: Uint8Array; index: Uint16Array };

/** Reads an animal's file. */
export function mascotIn(file: ArrayBuffer): MascotFile {
  const long = new DataView(file).getUint32(0, true), said = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))) as Said, [n, points] = said.sizes, at = 4 + long;
  return { ...said, position: new Int16Array(file, at, n * 4), normal: new Int8Array(file, at + n * 8, n * 4), color: new Uint8Array(file, at + n * 12, n * 4), index: new Uint16Array(file, at + n * 16, points) };
}

/** A group that a joke moves. */
export type Joint = THREE.Object3D;
/** An eye with two lights in it. `shut` is from 0 to 1, where 0.5 looks bored. `fright` is the size of the white eye that it has in a fright, and `x` and `y` say where that looks. */
export type Eye = Joint & { mood(shut?: number, fright?: number, x?: number, y?: number): void; look(up?: number): void };
/** A round googly eye that never quite looks where it should. `small` shrinks its pupil. */
export type Googly = Joint & { mood(shut?: number, x?: number, y?: number, small?: number): void };
/** Hair with a parting in the middle, and one curtain on each side. */
export type Wig = Joint & { swing(open: number, lean?: number): void };
/** An arm or a tongue that reaches for a spot, as long as it has to be. */
export type Reacher = Joint & { reach(x: number, y: number, z: number): void };
export type Tool = Joint & { cup: Joint };
/** A skin that a joke can pull. `pull` moves each corner from where it was made, or puts all of them back with null. `tint` colors it, as much as `how` says for each corner, from 0 to 1. */
export type Skin = Joint & { bend(pull: ((p: THREE.Vector3) => void) | null): void; tint(color: [red: number, green: number, blue: number], how: ((p: THREE.Vector3) => number) | null): void };

const way = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), ahead = new THREE.Vector3(0, 0, 1);
const reach = (o: Joint, x: number, y: number, z: number, axis: THREE.Vector3) => { const n = way.set(x, y, z).sub(o.position).length(); o.quaternion.setFromUnitVectors(axis, way.divideScalar(n || 1)); return n; };
type Parts = Record<string, Joint> & { r: number; sides: Joint[] };
/** What the joints of an eye, a wig or an arm can do together. */
const RIGS: Record<string, (p: Parts) => object> = {
  eye: ({ r, ball, big, small, lid, fold, lash, wow, dot }) => ({
    look(up = 0) { const b = 2.2 + up; big.position.set(Math.cos(b) * r * 0.42, Math.sin(b) * r * 0.483, r * 0.5); small.position.set(-Math.cos(b) * r * 0.36, -Math.sin(b) * r * 0.45, r * 0.52); },
    mood(shut = 0, fright = 0, x = 0, y = 0) {
      const wide = fright >= 0.05;
      lid.rotation.x = (shut - 0.5) * 3; fold.visible = shut > 0.02 && !wide; lash.visible = shut >= 0.85 && !wide; ball.visible = big.visible = small.visible = !wide; wow.visible = wide;
      wow.scale.setScalar(Math.max(0.01, fright)); dot.position.set(x * r * 0.75, y * r * 0.75, r * (1.33 - 0.3 * Math.hypot(x, y)));
    },
  }),
  googly: ({ lid, fold, lash, dot, tiny }) => ({
    mood(shut = 0, x = 0, y = 0, small = 1) { fold.visible = shut > 0.02; lash.visible = shut >= 0.85; lid.rotation.x = (shut - 0.5) * 3; for (const d of [dot, tiny]) d.rotation.set(-y * 0.7, x * 0.7, 0); dot.visible = small === 1 && shut < 0.85; tiny.visible = small < 1 && shut < 0.85; },
  }),
  wig: ({ sides }) => ({ swing(open: number, lean = 0) { sides.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * open + lean; }); } }),
  tool: ({ cup }) => ({ cup }),
};

/** All joints of one animal. What is hidden has no size, and neither has what hangs on it. */
class Joints extends THREE.Skeleton {
  update() {
    super.update();
    const m = this.boneMatrices as Float32Array;
    this.bones.forEach((b, i) => { for (let o: THREE.Object3D | null = b; o && o !== this.bones[0].parent; o = o.parent) if (!o.visible) { m.fill(0, i * 16, i * 16 + 16); break; } });
  }
}

/** One animal from its file: its mesh, and its parts by name, ready for a joke. */
export function mascotOf<Body>(file: MascotFile, material: THREE.Material) {
  const geometry = new THREE.BufferGeometry(), position = file.position.slice(), places = new THREE.BufferAttribute(position, 4), color = file.color.slice(), colors = new THREE.BufferAttribute(color, 4, true), { unit } = file;
  // three.js reads only three numbers of a position. The paint reads the joint from the fourth.
  geometry.setAttribute("position", places); geometry.setAttribute("aPlace", places);
  geometry.setAttribute("normal", new THREE.BufferAttribute(file.normal, 4, true));
  geometry.setAttribute("aColor", colors);
  geometry.setIndex(new THREE.BufferAttribute(file.index, 1));
  const mesh = new THREE.SkinnedMesh(geometry, material), p = new THREE.Vector3();
  const joints = file.nodes.map(({ at, turn, size, off }) => { const o = new THREE.Bone(); o.position.fromArray(at); o.rotation.set(turn[0], turn[1], turn[2]); o.scale.fromArray(size); o.visible = !off; return o; });
  const named = (v: unknown): unknown => (typeof v === "string" && v[0] === "#" ? joints[Number(v.slice(1))] : Array.isArray(v) ? v.map(named) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, o]) => [k, named(o)])) : v);
  file.nodes.forEach(({ up, skin, rig }, i) => {
    const o = joints[i]; (up < 0 ? mesh : joints[up]).add(o);
    if (skin) {
      const [from, count] = skin; let bent = false, tinted = false;
      Object.assign(o, { bend(pull: ((p: THREE.Vector3) => void) | null) {
        if (!pull && !bent) return;
        bent = Boolean(pull);
        if (!pull) position.set(file.position.subarray(from * 4, (from + count) * 4), from * 4);
        else for (let k = from * 4; k < (from + count) * 4; k += 4) { p.fromArray(file.position, k).multiplyScalar(unit); pull(p); position[k] = p.x / unit; position[k + 1] = p.y / unit; position[k + 2] = p.z / unit; }
        places.clearUpdateRanges(); places.addUpdateRange(from * 4, count * 4); places.needsUpdate = true;
      }, tint(to: number[], how: ((p: THREE.Vector3) => number) | null) {
        if (!how && !tinted) return;
        tinted = Boolean(how);
        for (let k = from * 4; k < (from + count) * 4; k += 4) { const much = how ? how(p.fromArray(file.position, k).multiplyScalar(unit)) : 0; for (let n = 0; n < 3; n++) color[k + n] = file.color[k + n] + (to[n] * 255 - file.color[k + n]) * much; }
        colors.clearUpdateRanges(); colors.addUpdateRange(from * 4, count * 4); colors.needsUpdate = true;
      } });
    }
    if (!rig) return;
    const r = named(rig) as Parts & { kind: string };
    if (r.kind === "arm") Object.assign(o, { reach(x: number, y: number, z: number) { const n = reach(o, x, y, z, down); r.limb.scale.y = n; r.hand.position.y = -n; } });
    else if (r.kind === "tongue") Object.assign(o, { reach(x: number, y: number, z: number) { const n = reach(o, x, y, z, ahead); r.strap.scale.z = n; r.tip.position.z = n; } });
    else Object.assign(o, RIGS[r.kind](r));
  });
  // The corners are counted in the file's own unit, so that is the size of the space they start in.
  const start = new THREE.Matrix4().makeScale(unit, unit, unit);
  mesh.bind(new Joints(joints, joints.map(() => start)), new THREE.Matrix4());
  // Nothing of a joke goes farther than this.
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 4);
  return { mesh, parts: named(file.parts) as Body, dispose() { mesh.removeFromParent(); mesh.skeleton.dispose(); geometry.dispose(); } };
}
