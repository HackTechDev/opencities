import * as THREE from "three";
import type { Things } from "./bird-seats.ts";
import { fits, labelOf, speechOf } from "./bubble.ts";
import type { World } from "./collide.ts";
import { ACTS } from "./pet-acts.ts";
import { petIn, type PetFile, petOf } from "./pet-shape.ts";
import type { Pet } from "./pet-rules.ts";
import type { Spot } from "./pet-spots.ts";
import type { Roads } from "./roads.ts";

type One = { pet: Pet; /** Where it can stand, or null until that is known. */ spots: Spot[] | null; /** What it says when somebody comes in. */ speech: ReturnType<typeof speechOf> | null; /** Seconds since it began to say so, or null before. */ hello: number | null; /** Its spot, once somebody was near enough to look for one, or null without any. */ at: THREE.Vector3 | null | undefined; home: number; turn: number; far: number; body: ReturnType<typeof petOf<never>> | null; label: ReturnType<typeof labelOf> | null; shade: THREE.Mesh | null; wanted: boolean; coming: boolean; tries: number; own: number; /** Seconds since its joke began, or null while it waits. */ joke: number | null; rest: number; met: boolean };

/** How many are drawn, from how many meters, and how near somebody has to come for a joke and for the name of its owner. */
export const SHOWN = 3, SEEN = 70, MEET = 7, NAMED = 10;
/** Seconds that an animal rests after its joke, while somebody stays. Whoever comes back later gets it again. */
export const REST = 20;
/** Seconds of quiet before the next one begins. */
const PAUSE = 1.5;
/** How near somebody is when the pet at the start welcomes them, in meters, and for how many seconds. */
const GREET = 14, HELLO = 6;
/** They are as tall as the knee of a grown-up, and a little larger than life, so people see what they do. */
const SIZE = 1.3;
const turned = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** How they are lit, like the posts and benches around them, see posts.ts. */
export const paint = (uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, vertexShader: /* glsl */ `
  #include <skinning_pars_vertex>
  attribute vec4 aPlace, aColor; varying vec4 vColor; varying vec3 vOut, vEye; varying float vDist;
  void main() {
    // Each corner belongs to one joint. Its number comes with its place.
    mat4 joint = bindMatrixInverse * getBoneMatrix(aPlace.w);
    vec4 at = modelMatrix * (joint * vec4(aPlace.xyz, 1.0)), mv = viewMatrix * at;
    vColor = aColor; vOut = normalize(mat3(modelMatrix) * (mat3(joint) * normal) + 1e-9); vEye = cameraPosition - at.xyz; vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`, fragmentShader: /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uStorm, uFar, uNight;
  varying vec4 vColor; varying vec3 vOut, vEye; varying float vDist;
  void main() {
    vec3 n = normalize(gl_FrontFacing ? vOut : -vOut), eye = normalize(vEye); float sun = 1.0 - uStorm * 0.75;
    // After dark they get the same warm light as people, see lamp.ts, so nobody misses a joke.
    vec3 lamps = uNight * mix(vec3(0.45, 0.32, 0.2), vec3(0.3, 0.24, 0.12), 0.5 + 0.5 * n.y);
    vec3 c = vColor.rgb * (uShade * (0.72 + 0.16 * n.y) + lamps + uBeam * 0.42 * max(dot(n, uSun), 0.0) * sun);
    // Hats and eyes shine.
    c += vColor.a * (uBeam * 0.5 * sun * pow(max(dot(n, normalize(uSun + eye)), 0.0), 60.0) + uShade * 0.16 * pow(1.0 - max(dot(n, eye), 0.0), 3.0));
    gl_FragColor = vec4(mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), 1.0);
  }` });
/** The soft dark patch under it. */
const patch = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, vertexShader: "varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 vAt; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.34 * smoothstep(1.0, 0.25, length(vAt))); }" });

const fileFrom = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url} answered ${r.status}`); return petIn(await r.arrayBuffer()); };

/** The pets of a city around someone who roams. Only the nearest few are loaded and drawn, and each tells its joke when somebody comes close. */
export function petsOf(scene: THREE.Scene, world: Pick<World, "ground" | "floor" | "push">, roads: Pick<Roads, "edge">, things: Pick<Things, "clear">, uniforms: Record<string, THREE.IUniform>, list: Pet[], folder: string, named: () => boolean, still: () => boolean, /** Where a pet can stand, the best spot first, or null while its building isn't there yet. */ find: (pet: Pet) => Spot[] | null, /** What the pet at the start says. */ welcome = "", load: (url: string) => Promise<PetFile> = fileFrom) {
  const all: One[] = list.filter((m) => Object.hasOwn(ACTS, m.kind)).map((pet, i) => ({ pet, spots: null, speech: null, hello: null, at: undefined, home: 0, turn: 0, far: Infinity, body: null, label: null, shade: null, wanted: false, coming: false, tries: 0, own: i * 7.3, joke: null, rest: 0, met: false }));
  /** Whose spot isn't known yet. The one that welcomes people comes first. */
  const lost = [...all].sort((a, b) => Number(b.pet.on === "start") - Number(a.pet.on === "start"));
  const files = new Map<string, Promise<PetFile>>(), material = paint(uniforms), dark = patch(), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), head = new THREE.Vector3();
  let gone = false, since = 1, time = 0, pause = 1;
  const strip = (o: One) => { o.wanted = false; o.body?.dispose(); o.label?.dispose(); o.speech?.dispose(); o.shade?.removeFromParent(); o.body = o.label = o.shade = o.speech = null; o.joke = null; };
  /** Whether it has room here. It asks like a visitor who walks, because the quicker `fits` takes the lawn inside a crescent for the building. */
  const room = (x: number, y: number, z: number, radius: number) => !world.push({ x, y, z }, radius, 1);
  const settle = (o: One) => {
    for (const [x, z, turn] of o.spots!) {
      // Its second choice may be where another one stands.
      if (all.some((q) => q !== o && q.at && Math.hypot(q.at.x - x, q.at.z - z) < 3)) continue;
      const y = world.floor(x, world.ground(x, z) + 0.5, z);
      if (roads.edge(x, z) > 0.4 && things.clear(x, z, 0.3) && room(x, y, z, 0.6)) { o.home = o.turn = turn; return new THREE.Vector3(x, y, z); }
    }
    return null;
  };
  /** Which way it turns: to whoever is near, unless it would then walk into a wall in its joke. */
  const facing = (o: One, me: { x: number; z: number }) => {
    const to = Math.atan2(me.x - o.at!.x, me.z - o.at!.z), walk = ACTS[o.pet.kind].walks;
    if (o.far > NAMED) return o.home;
    if (!walk) return to;
    const s = Math.sin(to) * SIZE, c = Math.cos(to) * SIZE, x = o.at!.x + walk[0] * c + walk[1] * s, z = o.at!.z + walk[1] * c - walk[0] * s;
    return room(x, world.ground(x, z), z, 0.4) && roads.edge(x, z) > 0 ? to : o.home;
  };
  const bring = async (o: One) => {
    o.coming = true;
    try {
      const { kind, by } = o.pet;
      if (!files.has(kind)) files.set(kind, load(`${folder}${kind}.bin`));
      const file = await files.get(kind)!;
      if (gone || !o.wanted || !o.at) return;
      o.body = petOf<never>(file, material);
      o.body.mesh.scale.setScalar(SIZE);
      o.shade = new THREE.Mesh(flat, dark); o.shade.scale.set(0.95, 1, 0.95);
      o.label = labelOf(); o.label.name(by);
      pose(o);
      scene.add(o.body.mesh, o.shade, o.label.sprite);
      if (o.pet.on === "start" && welcome && o.hello === null) { o.speech = speechOf(welcome); scene.add(o.speech.sprite); }
    } catch { files.delete(o.pet.kind); o.tries++; } finally { o.coming = false; }
  };
  const pose = (o: One) => {
    const { mesh, parts } = o.body!, at = o.at!;
    ACTS[o.pet.kind].act(parts, time + o.own, o.joke);
    mesh.position.copy(at); mesh.rotation.y = o.turn;
    // The patch stays under whoever walks away.
    const root = (parts as { root: THREE.Object3D }).root.position, s = Math.sin(o.turn) * SIZE, c = Math.cos(o.turn) * SIZE;
    o.shade!.position.set(at.x + root.x * c + root.z * s, at.y + 0.02, at.z + root.z * c - root.x * s);
  };
  return {
    /** `me` is where the visitor is, and `speed` how fast they go, in meters per second. */
    follow(dt: number, me: { x: number; y: number; z: number }, speed: number, camera: THREE.PerspectiveCamera) {
      const calm = still();
      if (!calm) time += dt;
      if ((since += dt) > 0.4) {
        since = 0;
        // One at a time, because looking for room among many walls takes a moment.
        const next = lost.shift();
        if (next && !(next.spots = find(next.pet))) lost.push(next);
        for (const o of all) {
          if (!o.at && !o.spots?.length) { o.far = Infinity; continue; }
          const [x, z] = o.at ? [o.at.x, o.at.z] : o.spots![0]; o.far = Math.hypot(x - me.x, z - me.z);
          if (o.far < SEEN && o.at === undefined) o.at = settle(o);
        }
        const shown = all.filter((o) => o.at && o.far < SEEN * (o.wanted ? 1.15 : 1)).sort((a, b) => a.far - b.far).slice(0, SHOWN);
        for (const o of all) if (!shown.includes(o)) { if (o.wanted) strip(o); } else { o.wanted = true; if (!o.body && !o.coming && o.tries < 3) void bring(o); }
      }
      let first: One | null = null, greets = false;
      for (const o of all) if (o.speech && o.at) {
        // It welcomes people once, before anybody tells a joke.
        if (o.hello === null && Math.hypot(o.at.x - me.x, o.at.z - me.z) < GREET) o.hello = 0; else if (o.hello !== null) o.hello += dt;
        if (o.hello !== null && o.hello > HELLO) { o.speech.dispose(); o.speech = null; } else if (o.hello !== null) greets = true;
      }
      for (const o of all) if (o.body) { o.far = Math.hypot(o.at!.x - me.x, o.at!.y - me.y, o.at!.z - me.z); if (o.far < MEET && o.rest <= 0 && (!first || o.far < first.far)) first = o; }
      pause = greets || all.some((o) => o.joke !== null) ? PAUSE : pause - dt;
      for (const o of all) {
        if (!o.body) continue;
        const near = o.far < MEET;
        // Whoever left and comes back hears it again sooner.
        if (!near && o.far > MEET * 1.6 && o.met) { o.met = false; o.rest = Math.min(o.rest, 3); }
        if (o.joke === null) {
          o.rest -= dt;
          const by = turned(o.turn, facing(o, me));
          if (!calm) o.turn += by * (1 - Math.exp(-dt * 5));
          // One at a time, and not for somebody who drives past.
          if (o === first && pause <= 0 && !calm && speed < 5 && Math.abs(by) < 0.35) { o.joke = 0; o.met = true; }
        } else if ((o.joke += dt) >= ACTS[o.pet.kind].long) { o.joke = null; o.rest = REST; }
        pose(o);
        head.set(o.at!.x, o.at!.y + ACTS[o.pet.kind].high * SIZE + 0.16, o.at!.z);
        // On a phone the name stays large enough to read.
        o.label!.step(head, camera.position, named() && o.joke === null && !o.speech && o.far < NAMED, Math.max(0.45, fits(camera) * 0.5));
        o.speech?.step(head, camera.position, o.hello, HELLO, fits(camera));
      }
    },
    /** The ones that are drawn now, for tests and for whoever wants to know. */
    shown: () => all.filter((o) => o.body).map((o) => ({ by: o.pet.by, kind: o.pet.kind, x: o.at!.x, y: o.at!.y, z: o.at!.z, far: o.far, joke: o.joke })),
    clear() { for (const o of all) strip(o); since = 1; },
    dispose() { gone = true; for (const o of all) strip(o); material.dispose(); dark.dispose(); flat.dispose(); },
  };
}
