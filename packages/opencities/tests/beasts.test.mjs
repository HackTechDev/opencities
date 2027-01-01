import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { checkAnimals } from "../src/check.mjs";
import { DOWN, stride, SWING } from "../src/engine/explore/beast-gait.ts";
import { shapeFrom, shapeIn } from "../src/engine/explore/beast-shape.ts";
import { FEW, MOST, WAYS } from "../src/engine/explore/beast-ways.ts";
import { APART, beastsOf, CLOSE } from "../src/engine/explore/beasts.ts";
import { KINDS } from "../../../site/scripts/art/beast-kinds.mjs";
import { aboutOf } from "../../../site/scripts/art/beast-pack.mjs";

// The same chances in every run.
let seed = Number(process.env.SEED ?? 7);
Math.random = () => { let t = (seed = (seed + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const root = new URL("../../../", import.meta.url).pathname, folder = `${root}site/public/drive/beasts/`, read = (kind) => { const b = gunzipSync(readFileSync(`${folder}${kind}.bin`)); return shapeIn(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const parks = readdirSync(`${root}places`).flatMap((c) => readdirSync(`${root}places/${c}`).map((p) => `${c}/${p}`)).filter((id) => existsSync(`${root}places/${id}/place.json`)).map((id) => [id, JSON.parse(readFileSync(`${root}places/${id}/place.json`, "utf8"))]).filter(([, p]) => p.animals);

// A valley of 3 km with a gentle hill, a street along x = 0, a house, a wood in the west and a lake in the south-east.
const square = (x, z, r) => [x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r].map((v, i) => (i % 2 ? -v * 2 : v * 2));
const ground = (x, z) => 14 * Math.sin(x / 130) * Math.cos(z / 170) + 0.12 * Math.abs(x), house = (x, z, r = 0) => x > 30 - r && x < 60 + r && z > -90 - r && z < -60 + r, lake = (x, z) => Math.abs(x - 170) < 90 && Math.abs(z - 170) < 90;
const world = { ground, bridge: () => -Infinity, fits: (x, y, z, r) => !house(x, z, r) };
const trees = Array.from({ length: 160 }, (_, i) => ({ x: -320 + (i % 16) * 14, z: -160 + Math.floor(i / 16) * 30 }));
const things = { clear: (x, z, half = 0) => trees.every((t) => Math.hypot(t.x - x, t.z - z) > 1.2 + half), treesNear: (x, z, far) => trees.filter((t) => Math.hypot(t.x - x, t.z - z) < far) };
const land = { green: [], water: [square(170, 170, 90)], land: [], islands: [], inland: true };
const uniforms = (night) => Object.fromEntries(["uSun", "uBeam", "uShade", "uHorizon", "uStorm", "uFar", "uNight"].map((k) => [k, { value: k === "uNight" ? night : 1 }]));
async function here(kinds, { night = 0, small = false } = {}) {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 1000), scene = new THREE.Scene(), asked = [], life = beastsOf(scene, world, { edge: (x) => Math.abs(x) - 4 }, things, uniforms(night), land, 1500, small, kinds, "", async (url) => { asked.push(url); return read(url.slice(0, -4)); });
  const me = { x: 12, y: ground(12, 0), z: 0 }, on = () => life.herds.filter((h) => h.on);
  const run = (seconds, each, { speed = 0, others } = {}) => { for (let i = 0; i < seconds * 20; i++) { camera.position.set(me.x, me.y + 2, me.z); camera.updateMatrixWorld(); life.follow(1 / 20, me, speed, camera, others); each?.(on(), i); } return on(); };
  run(0.1);
  // The files are here at once, and each asks for the next.
  for (let i = 0; i < kinds.length * 4 + 4; i++) await new Promise((r) => setImmediate(r));
  return { life, scene, me, run, asked };
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), nearest = (h, p) => Math.min(...h.all.map((b) => gap(b, p)));

test("every animal has a small file that fits what the engine knows", () => {
  const files = readdirSync(folder).map((f) => f.replace(".bin", ""));
  assert.deepEqual(files.sort(), Object.keys(WAYS).sort());
  for (const kind of files) {
    const { build: b, near, far } = read(kind), { position, aMove } = near.attributes;
    assert.ok(b.high > 0.1 && b.high < 2.8, kind); assert.ok(readFileSync(`${folder}${kind}.bin`).length < 60_000, `${kind} is too large`);
    assert.ok(far.index.count < 700 * 3 && near.index.count < 4100 * 3, kind);
    for (const g of [near, far]) { let top = 0; for (const i of g.index.array) top = Math.max(top, i); assert.ok(top < g.attributes.position.count, kind); }
    // A long tail may hang lower, and the shader keeps it above the ground.
    let low = Infinity; for (let i = 0; i < position.count; i++) { const limb = aMove.array[i * 4 + 3]; assert.ok(limb <= 8, kind); if (limb !== 6) low = Math.min(low, position.getY(i) * b.unit); }
    assert.ok(Math.abs(low) < 0.06 * b.high + 0.01, `${kind} doesn't stand on the ground: ${low}`);
  }
});
test("every file was made again after the last change to how animals are built", () => {
  // 51 files once kept older numbers, and those animals grazed with their mouths in the air.
  for (const kind of Object.keys(WAYS)) {
    const now = JSON.parse(JSON.stringify(aboutOf(KINDS[kind]()))), { build: b } = read(kind);
    for (const [k, v] of Object.entries(now)) assert.deepEqual(b[k], v, `${kind} has an old ${k}. Run "node site/scripts/art/beasts.mjs ${kind}"`);
    assert.equal(b.graze.length, 3, kind);
  }
});
test("each park lists at least five kinds that we draw, with a page for each", () => {
  assert.ok(parks.length);
  for (const [id, p] of parks) { assert.deepEqual(checkAnimals(p.animals), [], id); assert.ok(p.animals.length >= 5, id); }
  // Without a bear or a cat, a park still has something that people meet at once.
  for (const [id, p] of parks) assert.ok(p.animals.slice(0, 3).some((a) => !WAYS[a.kind].hunter), id);
});
test("the check names what is wrong with a park's animals", () => {
  const good = { kind: "elk", source: "https://www.nps.gov/yose/", checked: "2026-12-31" };
  const five = ["elk", "moose", "wolf", "marmot", "lynx"].map((kind) => ({ ...good, kind })), others = five.filter((a) => a.kind !== good.kind).slice(0, 4);
  assert.deepEqual(checkAnimals(five), []); assert.equal(checkAnimals(five.slice(1)).length, 1);
  for (const bad of [null, [], [...others, { ...good, kind: "unicorn" }], [...others, { ...good, kind: "toString" }], [...others, good, good], [...others, { ...good, source: "a book" }], [...others, { ...good, checked: "soon" }]]) assert.ok(checkAnimals(bad).length, JSON.stringify(bad));
});
test("cats and rhinos live alone, wolves in packs and gaurs in herds", () => {
  for (const k of ["tiger", "mountain-lion", "snow-leopard", "lynx", "bobcat", "grizzly"]) assert.deepEqual(WAYS[k].many, [1, 1], k);
  for (const k of ["wolf", "dhole"]) assert.ok(WAYS[k].way === "pack" && WAYS[k].many[0] >= 4, k);
  for (const k of ["elk", "gaur", "chital", "reindeer", "chamois"]) assert.ok(WAYS[k].way === "herd" && WAYS[k].many[0] >= 5, k);
});
test("a foot that stands doesn't slide", () => {
  for (const run of [0, 1]) { const back = 2 * Math.sin(SWING[run]) * 0.8; assert.ok(Math.abs(back - stride(0.8, run) * DOWN[run]) < 1e-9); }
});
for (const [id, kinds] of [["us/grand-canyon"], ["np/chitwan-national-park"], ["ca/banff"], ["nz/fiordland"], ["th/khao-yai"], ["gb/exmoor-national-park"], ["jo/petra"]].map(([id]) => [id, parks.find(([p]) => p === id)[1].animals.map((a) => a.kind)])) {
  test(`${id}: groups of the right size, never more than ${MOST}, on open ground and away from each other`, async () => {
    const { run, scene } = await here(kinds), seen = new Set();
    let most = 0;
    run(150, (on, i) => {
      if (i % 5) return;
      const n = on.reduce((s, h) => s + h.all.length, 0); most = Math.max(most, n); assert.ok(n <= MOST, `${n} animals`);
      for (const h of on) {
        seen.add(h.kind); assert.ok(h.all.length <= h.way.many[1], h.kind);
        for (const b of h.all) {
          assert.ok([b.x, b.y, b.z, b.yaw, b.step, b.down, b.look, b.lie, b.sit, b.speed].every(Number.isFinite), h.kind);
          assert.ok(Math.abs(b.x) > 5, `${h.kind} on the street`); assert.ok(!house(b.x, b.z), `${h.kind} in the house`); assert.ok(!lake(b.x, b.z), `${h.kind} in the lake`); assert.ok(Math.abs(b.y - ground(b.x, b.z)) < 0.01);
        }
      }
      for (const h of on) if (h.way.hunter) for (const b of h.all) assert.ok(!house(b.x, b.z, 20), `${h.kind} beside the house`);
      for (const h of on) if (h.way.hunter) for (const o of on) if (!o.way.hunter) for (const b of h.all) assert.ok(nearest(o, b) > 25, `${h.kind} among ${o.kind}`);
    });
    assert.deepEqual([...seen].sort(), [...kinds].sort(), "some kinds never came");
    assert.ok(most > 12);
    let drawn = 0; scene.traverse((o) => { if (o.isInstancedMesh && o.visible) drawn += o.count; }); assert.ok(drawn > 0);
  });
}
test("the first group stands close by, where no ridge hides it", async () => {
  for (let k = 0; k < 6; k++) {
    const { run, me } = await here(["elk"]); let first; for (let i = 0; i < 40 && !first; i++) first = run(0.5)[0];
    const b = first.all[0], eye = me.y + 1.7; assert.ok(gap(first, me) < 110, `${gap(first, me)} m away`);
    for (let t = 0.1; t < 0.95; t += 0.08) assert.ok(ground(me.x + (b.x - me.x) * t, me.z + (b.z - me.z) * t) < eye + (b.y + 1 - eye) * t, "behind a ridge");
  }
});
test("a phone gets fewer", async () => { const { run } = await here(["elk", "chital", "reindeer", "chamois", "gaur"], { small: true }); run(60, (on) => assert.ok(on.reduce((s, h) => s + h.all.length, 0) <= FEW)); });
test("a herd runs from somebody who walks up to it, looks back and eats again", async () => {
  const { run, me } = await here(["elk"]), h = run(20)[0], b = h.all[0];
  Object.assign(me, { x: b.x + 15, z: b.z }); me.y = ground(me.x, me.z);
  let fastest = 0; run(12, () => { for (const o of h.all) fastest = Math.max(fastest, o.speed); }, { speed: 1.5 });
  assert.ok(fastest > 5, `only ${fastest} m/s`); assert.ok(nearest(h, me) > WAYS.elk.shy * 0.8, "still there");
  let eats = false; run(50, () => { eats ||= h.on && h.all.some((o) => o.does === "eat" && o.down > 0.9); }); assert.ok(eats, "nobody eats");
});
test("nobody hunts: a tiger never runs at others, and goes away from them", async () => {
  const { run } = await here(["chital", "tiger"]); let met = false;
  run(400, (on) => { const cat = on.find((h) => h.way.hunter), prey = on.filter((h) => !h.way.hunter); if (!cat) return; assert.ok(cat.all[0].speed <= WAYS.tiger.walk * 1.7, "it runs"); for (const p of prey) { met = true; assert.ok(gap(cat, p) > CLOSE * 0.55); } });
  assert.ok(met && APART > CLOSE);
});
test("marmots vanish into their burrows and come back", async () => {
  const { run, me } = await here(["marmot"]), h = run(20)[0];
  Object.assign(me, { x: h.x + 2, z: h.z }); run(12, null, { speed: 2 });
  assert.ok(h.all.every((b) => b.under >= 1), "some are still out");
  Object.assign(me, { x: h.x + 60, z: h.z }); run(40); assert.ok(h.all.every((b) => b.under === 0), "some never came back");
});
test("animals of the night sleep by day, and the others by night", async () => {
  for (const night of [0, 1]) { const { run } = await here(["macaque", "badger"], { night }); run(140); const on = run(1), rest = (k) => on.filter((h) => h.kind === k).flatMap((h) => h.all).filter((b) => b.does === "rest").length; const [up, down] = night ? ["badger", "macaque"] : ["macaque", "badger"]; assert.ok(rest(down) > 0, `${down} are up`); const all = on.filter((h) => h.kind === up).flatMap((h) => h.all).length; assert.ok(rest(up) < all, `all ${up} sleep`); }
});
test("groups that are left behind turn up farther on", async () => {
  const { run, me } = await here(["elk", "mule-deer", "red-fox"]); run(30);
  Object.assign(me, { x: -800, z: 600 }); me.y = ground(me.x, me.z);
  assert.ok(run(60).length && run(1).every((h) => gap(h, me) < 800));
});
test("nothing is asked for before somebody roams in a park, and switching off hides them all", async () => {
  const { life, scene, run, asked } = await here(["elk", "wolf"]); run(20); assert.deepEqual(asked, ["elk.bin", "wolf.bin"]);
  life.clear(); assert.ok(life.herds.every((h) => !h.on)); scene.traverse((o) => { if (o.isInstancedMesh) assert.ok(!o.visible); });
  life.dispose(); assert.equal(scene.children.length, 0);
});
test("an animal's file is compressed, and read while it arrives", async () => {
  const kept = globalThis.fetch, file = readFileSync(`${folder}elk.bin`);
  try {
    globalThis.fetch = async () => new Response(file); const { build, near } = await shapeFrom("elk.bin"); assert.equal(build.high, read("elk").build.high); assert.ok(near.index.count > 3000);
    globalThis.fetch = async () => new Response("", { status: 404 }); await assert.rejects(shapeFrom("unicorn.bin"), /404/);
  } finally { globalThis.fetch = kept; }
});
test("only the animals in view are drawn", async () => {
  const { life, scene, me, run } = await here(["elk", "chital", "marmot"]); run(40);
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 1000), count = () => { let n = 0; scene.traverse((o) => { if (o.isInstancedMesh && o.instanceColor) n += o.count; }); return n; }, alive = life.herds.filter((h) => h.on).flatMap((h) => h.all).filter((b) => b.under < 1).length;
  camera.position.set(me.x, me.y + 2, me.z);
  const views = [0, 1, 2, 3].map((i) => { camera.rotation.set(0, (i * Math.PI) / 2, 0); camera.updateMatrixWorld(); life.follow(0.001, me, 0, camera); return count(); });
  assert.ok(views.some((n) => n > 0) && views.every((n) => n < alive), `${views} of ${alive}`);
});
