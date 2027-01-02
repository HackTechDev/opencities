import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { bake, MADE, pack } from "../../../site/scripts/art/pets.mjs";
import { rowsOf } from "../src/engine/explore/bubble.ts";
import { ACTS } from "../src/engine/explore/pet-acts.ts";
import { AT } from "../src/engine/explore/pet-glitch.ts";
import { KINDS, petsHere, quiet } from "../src/engine/explore/pet-rules.ts";
import { petIn, petOf } from "../src/engine/explore/pet-shape.ts";
import { dryOf, spotsOf } from "../src/engine/explore/pet-spots.ts";
import { HEARS, MEET, petsOf, RANGE, REST, SEEN, SHOWN, TALK } from "../src/engine/explore/pets.ts";

const fileOf = (kind) => { const b = readFileSync(new URL(`../../../site/public/drive/pets/${kind}.bin`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const material = new THREE.MeshBasicMaterial();
/** A name's picture needs a page. */
globalThis.document ??= { createElement: () => ({ getContext: () => ({ measureText: (t) => ({ width: t.length * 20 }), beginPath() {}, roundRect() {}, moveTo() {}, lineTo() {}, fill() {}, fillText() {} }) }) };
globalThis.matchMedia ??= () => ({ matches: false });

/** A block between two corners, in meters to the east and the south. */
const block = (id, x0, z0, x1, z1) => ({ id, ring: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => new THREE.Vector2(x, -z)), box: new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, 9, z1)) });
// A street from west to east, a shop north of it, a church farther east and another shop beyond that. In the west is water.
const blocks = [block("w1", -10, -30, 10, -10), block("w2", 100, -30, 120, -10), block("w3", 125, -30, 145, -10)], uses = { w1: "retail", w2: "church", w3: "retail" };
const town = (o = {}) => ({ walls: () => blocks, edge: (x, z) => Math.abs(z) - 4, dry: dryOf({ water: [[-200, 20, -100, 20, -100, 200, -200, 200]], inland: true }), quiet: (id) => quiet({ use: uses[id] }), start: { x: 0, z: 0, facing: 0 }, reach: 500, ...o });

test("the page, the jokes and the files know the same pets", () => {
  assert.deepEqual(Object.keys(ACTS).sort(), [...KINDS].sort());
  for (const kind of KINDS) assert.ok(petIn(fileOf(kind)).nodes.length > 10);
});

test("each file is light, and the same as its script makes", () => {
  for (const kind of KINDS) {
    const file = Buffer.from(fileOf(kind));
    assert.ok(file.length < 300_000, `${kind} has ${file.length} bytes`);
    assert.ok(petIn(fileOf(kind)).sizes[1] / 3 < 18_000);
    const now = pack(bake(MADE[kind]())), fresh = petIn(now.buffer.slice(now.byteOffset, now.byteOffset + now.length)), old = petIn(fileOf(kind));
    // Another computer may round one number differently, so it isn't compared byte by byte.
    assert.ok(Math.abs(fresh.sizes[1] - old.sizes[1]) < old.sizes[1] * 0.02 && JSON.stringify(fresh.parts) === JSON.stringify(old.parts) && fresh.nodes.length === old.nodes.length, `run node site/scripts/art/pets.mjs, because ${kind}.bin is old`);
  }
});

test("every joke runs from start to end, stays close, and ends as it began", () => {
  for (const kind of KINDS) {
    const b = petOf(petIn(fileOf(kind)), material), { long, act, reaches = [] } = ACTS[kind], most = Math.max(0.75, ...reaches.map((r) => Math.hypot(...r) + 0.1)), rest = [];
    act(b.parts, 5, null); b.mesh.updateMatrixWorld(true); const pose = b.mesh.skeleton.bones.map((o) => o.matrixWorld.clone());
    for (let t = 0; t < long; t += 1 / 30) {
      act(b.parts, 5 + t, t); b.mesh.updateMatrixWorld(true);
      for (const o of b.mesh.skeleton.bones) assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${kind} at ${t.toFixed(2)}`);
      const p = b.parts.root.position; rest.push(Math.hypot(p.x, p.z));
    }
    assert.ok(Math.max(...rest) <= most, `${kind} goes ${Math.max(...rest)} m`);
    // Its body is back where it was, so nobody sees it jump. Breathing and looking around may go on.
    act(b.parts, 5, long - 1e-4); b.mesh.updateMatrixWorld(true);
    assert.ok(pose[0].elements.slice(12, 15).every((v, i) => Math.abs(v - b.mesh.skeleton.bones[0].matrixWorld.elements[12 + i]) < 0.03), kind);
    b.dispose();
  }
});

test("a skin that was pulled goes back to its shape", () => {
  const b = petOf(petIn(fileOf("corgi")), material), own = b.mesh.geometry.attributes.position.array, was = own.slice();
  ACTS.corgi.act(b.parts, 0, 3); assert.notDeepEqual(own, was);
  ACTS.corgi.act(b.parts, 0, null); assert.deepEqual(own, was);
  assert.ok(Math.max(...own) < 32767, "a stretched corgi still fits into the numbers");
});

/** An animal at a moment of its joke, with the spots of a joint as they are then. */
function moment(kind) {
  const file = petIn(fileOf(kind)), b = petOf(file, material), { position, aPlace } = b.mesh.geometry.attributes, { bones } = b.mesh.skeleton;
  const spots = (joint, beside) => { const k = bones.indexOf(joint), out = [], to = beside.matrixWorld.clone().invert().multiply(joint.matrixWorld); for (let i = 0; i < position.count; i++) if ((aPlace ?? position).getW(i) === k) out.push(new THREE.Vector3(position.array[i * position.itemSize], position.array[i * position.itemSize + 1], position.array[i * position.itemSize + 2]).multiplyScalar(file.unit).applyMatrix4(to)); return out; };
  return { b, p: b.parts, spots, at: (t) => { ACTS[kind].act(b.parts, t ?? 0, t); b.mesh.updateMatrixWorld(true); } };
}

test("the turtle leaves its shell behind, blushes, and gets both back in order", () => {
  const { b, p, at } = moment("turtle"), color = b.mesh.geometry.attributes.aColor.array, was = color.slice(), shell = new THREE.Vector3(), body = new THREE.Vector3();
  const apart = (t) => { at(t); return p.shell.getWorldPosition(shell).distanceTo(p.body.getWorldPosition(body)); };
  assert.ok(apart(null) < 1e-6 && apart(2.5) < 1e-6);
  for (let t = 3.3; t < 9; t += 0.1) { assert.ok(apart(t) > 0.25, `at ${t}`); assert.ok(Math.hypot(shell.x, shell.z) < 1e-6, "the shell stays where it was"); }
  // Its arms come out of the holes of the shell, and sit on its body without it.
  for (const t of [null, 1.2, 2.5, 12]) { at(t); p.arms.forEach((o, i) => assert.ok(Math.abs(o.position.x - (i ? -1 : 1) * 0.134) < 1e-6, `at ${t}`)); } at(6); assert.ok(Math.abs(p.arms[0].position.x - 0.08) < 1e-6);
  at(6); assert.deepEqual(color, was); at(8.8); assert.notDeepEqual(color, was);
  assert.ok(apart(12.5) < 1e-6); assert.deepEqual(color, was);
});

test("the pig gets muscles, loses them over lunch, and its belt never cuts into its belly", () => {
  const { p, at, spots } = moment("pig");
  at(null); assert.ok(p.fat.visible && !p.fit.visible && !p.belt.visible && !p.hotdog.visible && !p.arms[0].big.visible);
  at(8); assert.ok(!p.fat.visible && p.fit.visible && p.belt.visible && p.arms[0].big.visible);
  for (let t = 1.6; t < 12.74; t += 0.1) { at(t); if (!p.fat.visible || p.fit.visible) continue; const { x, z } = p.halves[0].scale; for (const q of spots(p.fat, p.belt)) if (Math.abs(q.y) < 0.028) assert.ok(Math.hypot(q.x / x, q.z / z) < 1, `at ${t.toFixed(1)}`); }
  at(14.7); assert.ok(p.fat.visible && !p.fit.visible && !p.belt.visible && !p.hotdog.visible && !p.arms[0].big.visible);
});

test("everything goes wrong for the capybara, one press of the button after the other, and then it is fine", () => {
  const { p, at, spots } = moment("capybara"), up = (o) => new THREE.Vector3(0, 1, 0).transformDirection(o.matrixWorld).y, high = (o) => o.getWorldPosition(new THREE.Vector3()).y, rests = (t) => { at(t); assert.ok(p.whole.visible && !p.broken.some((o) => o.visible) && !p.ring.visible && p.cap.visible && p.bug.visible && up(p.head) > 0.9 && Math.abs(high(p.body) - 0.09) < 0.01, `at ${t}`); };
  rests(null); rests(0.5);
  for (const t of [AT.pose, AT.sink, AT.blocks, AT.fling, AT.own]) { at(t - 0.5); const was = p.button.position.y; at(t + 0.05); assert.ok(p.button.position.y < was - 0.01, `the bug presses at ${t}`); }
  // Its arms are straight out while it glides, and its feet stay still.
  at(AT.pose + 1); assert.ok(p.root.position.x < -0.1 && Math.abs(p.arms[0].rotation.z - Math.PI / 2) < 1e-6 && Math.abs(p.legs[0].rotation.x) < 1e-6);
  // In the ground only its cap stays out, and its body is below.
  at(AT.sink + 1.6); assert.ok(high(p.cap) > -0.02 && Math.max(...spots(p.trunk, p.stand).map((q) => q.y)) < 0, "a fin and no belly");
  at(AT.blocks + 0.4); assert.ok(!p.whole.visible && p.broken[0].visible && !p.broken[1].visible && p.cap.visible); at(AT.blocks + 1.2); assert.ok(!p.broken[0].visible && p.broken[1].visible);
  at(AT.load - 0.1); assert.ok(up(p.head) < -0.9 && high(p.legs[0]) > 0.1 && high(p.head) < 0, "head first in the ground"); at(AT.load + 0.3); assert.ok(p.ring.visible);
  rests(AT.own - 0.4); at(AT.back - 0.1); assert.ok(!p.bug.visible && p.whole.visible); rests(ACTS.capybara.long - 0.01);
  // The button and its sign never move, whatever the capybara does.
  const stand = new THREE.Vector3(); for (let t = 0; t < ACTS.capybara.long; t += 0.05) { at(t); assert.ok(p.stand.getWorldPosition(stand).length() < 1e-6); }
});

test("what is hidden is never drawn, and neither is what hangs on it", () => {
  const b = petOf(petIn(fileOf("duck")), material), bones = b.mesh.skeleton.bones, size = (o) => Math.hypot(...b.mesh.skeleton.boneMatrices.slice(bones.indexOf(o) * 16, bones.indexOf(o) * 16 + 11));
  ACTS.duck.act(b.parts, 0, null); b.mesh.updateMatrixWorld(true); b.mesh.skeleton.update();
  assert.equal(size(b.parts.kid.head), 0); assert.ok(size(b.parts.head) > 0);
  ACTS.duck.act(b.parts, 0, 4); b.mesh.updateMatrixWorld(true); b.mesh.skeleton.update();
  assert.ok(size(b.parts.kid.head) > 0); assert.equal(size(b.parts.kid.legs[0]), 0);
});

test("a pet stands outside of its own building, off the street, and looks away from the wall", () => {
  const spots = spotsOf("w1", town());
  assert.ok(spots.length > 1 && spots.length <= 5);
  for (const [x, z] of spots) { assert.ok(!(Math.abs(x) < 10 && z < -10 && z > -30), "inside"); assert.ok(Math.abs(z) > 4.5, "on the street"); }
  const [x, z, turn] = spots[0];
  assert.ok(Math.abs(z + 7.5) < 0.05 && Math.abs(x) < 10, "in front of the shop"); assert.ok(Math.cos(turn) > 0.99);
});

test("the pet of whoever added the city waits ahead of whoever comes in, and looks at them", () => {
  const start = { x: 0, z: -6, facing: Math.PI }, [x, z, turn] = spotsOf("start", town({ start }))[0];
  assert.ok(Math.hypot(x, z + 6) < 45); assert.ok(z > -6, "ahead"); assert.ok(Math.sin(turn) * -x + Math.cos(turn) * (-6 - z) > 0);
});

test("a building that isn't loaded yet has no spot yet, and one without room has none", () => {
  assert.equal(spotsOf("w1", town({ walls: () => [blocks[1]] })), null);
  assert.deepEqual(spotsOf("w1", town({ edge: () => 0 })), []); assert.deepEqual(spotsOf("w1", town({ reach: 20 })), []);
  assert.deepEqual(spotsOf("w1", town({ walls: () => [blocks[0], block("w9", -80, -100, 80, 60)] })), [], "deep inside another one");
  // One inside a fort waits outside of it.
  const spots = spotsOf("w1", town({ walls: () => [blocks[0], block("w9", -14, -34, 14, -6)] })); assert.ok(spots.length); for (const [x, z] of spots) assert.ok(Math.abs(x) > 15.9 || z > -4.1 || z < -35.9);
});

test("nobody jokes beside a church or in the water", () => {
  const spots = spotsOf("w3", town()); assert.ok(spots.length); for (const [x] of spots) assert.ok(x > 145, "within 25 m of the church");
  assert.deepEqual(spotsOf("w2", town()), []);
  // The map counts in half meters, with the north up.
  const dry = town().dry; assert.ok(!dry(-75, -50) && dry(-75, 50) && dry(0, 0));
  const isle = dryOf({ water: [[0, 0, 100, 0, 100, 100, 0, 100]], islands: [[40, 40, 60, 40, 60, 60, 40, 60]], land: [[-500, -500, 500, -500, 500, 500, -500, 500]] });
  assert.ok(isle(25, -25) && !isle(5, -5) && isle(-50, 0) && !isle(400, 0));
  assert.ok(quiet({ use: "place_of_worship" }) && quiet({ use: "hospital" }) && quiet({ name: "Holocaust Memorial" }) && quiet({ use: "cemetery_chapel" }) && !quiet({ use: "retail", name: "Chapel Street Shops" }) && !quiet());
  // The map often doesn't say what a building is for.
  for (const name of ["St. Stephen's Basilica", "Goharshad Mosque", "Atomic Bomb Dome", "Shrine of Remembrance", "Christ Church Cathedral", "Akbar's Tomb", "Wat Mahathat", "Taj Mahal", "Haji Ali Dargah", "Iglesia del Carmen", "Église Saint-Paul", "清水寺", "Храм Христа Спасителя"]) assert.ok(quiet({ name }), name);
  assert.ok(quiet({ use: "basilica" }) && quiet({ use: "attraction", name: " / Tomb of Nader Shah" }));
  for (const name of ["Oregon Convention Center", "Palace of Westminster", "Churchill House", "Estadio Monumental", "Tombstone Saloon", "Church Street Station", "Waterloo Station", "Frost Bank Tower"]) assert.ok(!quiet({ name }), name);
});

/** Someone who stands at 0, 0 of an empty square, with animals around. */
async function square(list, { still = false, fits = () => true, edge = () => 9, welcome = "", lines = [], find = (pet) => pet.spots, known, people } = {}) {
  const added = [], stage = { add: (...o) => added.push(...o) }, calls = [], camera = new THREE.PerspectiveCamera(50, 1.6), world = { ground: () => 0, floor: () => 0, push: (p, radius) => !fits(p.x, p.z, radius) };
  const g = petsOf(stage, world, { edge }, { clear: () => true }, {}, list, "", () => true, () => still, find, { welcome, lines }, known, people, async (url) => { calls.push(url); return petIn(fileOf(url.slice(0, -4))); });
  const walk = async (seconds, me = { x: 0, y: 0, z: 0 }, speed = 0, seen = () => {}) => { for (let t = 0; t < seconds; t += 0.1) { g.follow(0.1, me, speed, camera); seen(g.shown()); if (t < 1) await new Promise((r) => setImmediate(r)); } };
  return { g, walk, calls, added };
}
const at = (x, z, by = `b${x}`, kind = "duck") => ({ by, kind, on: "w1", spots: [[x, z, 0]] });

test("two never stand in one place, also when the best spot of one is blocked", async () => {
  const { g, walk } = await square([{ by: "a", kind: "duck", spots: [[3, 3, 0], [8, 3, 0]] }, { by: "b", kind: "duck", spots: [[8, 3, 0], [13, 3, 0]] }], { fits: (x) => x !== 3 });
  await walk(2); assert.deepEqual([8, 13].map((x) => g.shown().filter((o) => Math.hypot(o.x - x, o.z - 3) <= RANGE + 0.01).length), [1, 1]); g.dispose();
});

test("only the nearest few are loaded, and a file only once", async () => {
  const { g, walk, calls } = await square([at(20, 0), at(30, 0), at(40, 0), at(50, 0), at(SEEN + 30, 0, "far", "cat")]);
  await walk(2);
  assert.deepEqual(g.shown().map((o) => o.by), ["b20", "b30", "b40"]); assert.equal(SHOWN, 3); assert.deepEqual(calls, ["duck.bin"]);
  await walk(2, { x: 60, y: 0, z: 0 }); assert.ok(g.shown().some((o) => o.by === "b50") && !g.shown().some((o) => o.by === "b20"));
  g.clear(); assert.deepEqual(g.shown(), []); g.dispose();
});

test("they joke one after another for whoever comes close, and then rest", async () => {
  const { g, walk } = await square([at(3, 3, "near"), at(-4, 3, "next", "cat"), at(0, 30, "away")]), began = [], was = {};
  let most = 0;
  await walk(38, undefined, 0, (all) => { most = Math.max(most, all.filter((o) => o.joke !== null).length); for (const o of all) { if (o.joke !== null && was[o.by] == null) began.push(o.by); was[o.by] = o.joke; } });
  assert.equal(most, 1); assert.deepEqual(began.slice(0, 3), ["near", "next", "near"]); assert.ok(REST >= 15 && MEET < 10);
  g.dispose();
});

test("nobody gets a joke who drives past, or who asked for less motion", async () => {
  const fast = await square([at(3, 3)]); let joked = false;
  await fast.walk(6, undefined, 12, (all) => { joked ||= all.some((o) => o.joke !== null); }); assert.equal(joked, false);
  const calm = await square([at(3, 3)], { still: true });
  await calm.walk(6, undefined, 0, (all) => { joked ||= all.some((o) => o.joke !== null); }); assert.equal(joked, false); assert.equal(calm.g.shown().length, 1);
});

test("a corgi doesn't walk into a wall, and one without a free spot stays away", async () => {
  // A wall in the west, where its joke would take it while it looks at someone in the south.
  const wall = -2.2, { g, walk, added } = await square([at(0, -4, "c", "corgi")], { fits: (x) => x > wall }); let joked = 0;
  for (let i = 0; i < 300; i++) { await walk(0.1, undefined, 0); const [o] = g.shown(), body = added.find((q) => q.isSkinnedMesh); if (o?.joke == null) continue; joked++; body.updateMatrixWorld(true); assert.ok(body.skeleton.bones[0].getWorldPosition(new THREE.Vector3()).x > wall); }
  assert.ok(joked > 50, "it found another way"); g.dispose();
  const none = await square([at(3, 3)], { fits: () => false }); await none.walk(2); assert.deepEqual(none.g.shown(), []);
});

test("the pet at the start welcomes people once, and only then tells its joke", async () => {
  const added = [], { g, walk, added: all } = await square([{ ...at(3, 3, "host"), on: "start" }, at(-3, 3, "other", "cat")], { welcome: "Welcome to Bath!" }), texts = () => all.filter((o) => o.isSprite);
  await walk(2); assert.equal(texts().length, 3, "two names and one welcome"); const said = texts().find((o) => o.visible && o.parent === null && o.scale.x > 0 && o.center.y > 0);
  assert.ok(said); assert.ok(g.shown().every((o) => o.joke === null), "nobody jokes meanwhile");
  await walk(8, undefined, 0, (o) => added.push(...o)); assert.ok(added.some((o) => o.joke !== null), "then they do");
  const before = all.length; await walk(2, { x: 300, y: 0, z: 0 }); assert.deepEqual(g.shown(), []); await walk(2); assert.equal(all.slice(before).filter((o) => o.isSprite).length, 2, "it doesn't say it twice"); g.dispose();
});

test("a pet waits until its building is there, and looks for a spot only a few times a second", async () => {
  let asked = 0, here = false; const { g, walk } = await square([at(3, 3)], { find: (p) => { asked++; return here ? p.spots : null; } });
  await walk(4); assert.deepEqual(g.shown(), []); assert.ok(asked >= 5 && asked <= 12, `${asked} times`);
  here = true; await walk(2); assert.equal(g.shown().length, 1); const was = asked; await walk(2); assert.equal(asked, was); g.dispose();
});

test("every pet hops about near its spot, and looks at the visitor all the time, except in its joke", async () => {
  for (const kind of KINDS) {
    const { g, walk, added } = await square([at(0, 20, "a", kind)]), been = [], me = { x: 0, y: 0, z: 0 }; let high = 0;
    await walk(1, me);
    const body = added.find((o) => o.isSkinnedMesh);
    for (let t = 0; t < 30; t += 0.1) {
      // The visitor walks around it, too far away for a joke.
      me.x = Math.sin(t / 8) * 20; me.z = 20 - Math.cos(t / 8) * 20; await walk(0.1, me);
      const [o] = g.shown(), to = Math.atan2(me.x - o.x, me.z - o.z); been.push(o); high = Math.max(high, body.position.y);
      assert.ok(Math.hypot(o.x, o.z - 20) <= RANGE + 0.01, kind); assert.ok(Math.cos(body.rotation.y - to) > 0.97, `${kind} looks away at ${t.toFixed(1)}`); assert.equal(o.joke, null);
    }
    assert.ok(Math.max(...been.map((o) => o.x)) - Math.min(...been.map((o) => o.x)) > 0.4, `${kind} stays where it is`); assert.ok(high > 0.1); g.dispose();
  }
});

test("a pet never hops onto a street, into a wall, into the visitor or while it jokes", async () => {
  const me = { x: 3, y: 0, z: 1 }, { g, walk } = await square([at(3, 3)], { edge: (x) => x - 2, fits: (x, z) => z < 3.6 }); let was = null, jokes = 0;
  await walk(90, me, 0, ([o]) => { if (!o) return; assert.ok(o.x > 2.7 && o.z < 3.6); assert.ok(Math.hypot(o.x - me.x, o.z - me.z) > 1.4); if (o.joke !== null && was?.joke != null) { jokes++; assert.ok(o.x === was.x && o.z === was.z); } was = o; });
  assert.ok(jokes > 50); g.dispose();
  const calm = await square([at(3, 3)], { still: true }); await calm.walk(20); assert.deepEqual([calm.g.shown()[0].x, calm.g.shown()[0].z], [3, 3]); calm.g.dispose();
});

test("in a city that loads in squares, a pet is settled only once everything around it is there", async () => {
  let here = false, asked = 0; const { g, walk } = await square([at(3, 3)], { find: (p) => { asked++; return here ? [[20, 3, 0]] : p.spots; }, known: () => here });
  await walk(3); assert.deepEqual(g.shown(), []); assert.equal(asked, 1, "nothing to look at yet");
  // Now a church is there, and it goes to the other side.
  here = true; await walk(2); const [o] = g.shown(); assert.ok(Math.hypot(o.x - 20, o.z - 3) <= RANGE + 0.01); assert.equal(asked, 2); g.dispose();
});

test("the second map of a city shows the city's pets, without the one that welcomes people", async () => {
  const asked = [], read = async (city) => { asked.push(city); return { list: [{ by: "a", kind: "duck", on: "start" }, { by: "b", kind: "cat", on: "w1" }], welcome: "Hello" }; };
  assert.deepEqual((await petsHere({ id: "us/san-francisco-ocean-beach", part: "us/san-francisco" }, read)).list.map((p) => p.by), ["b"]);
  assert.equal((await petsHere({ id: "gb/bath" }, read)).list.length, 2); assert.deepEqual(asked, ["us/san-francisco", "gb/bath"]);
});

test("a click makes a pet talk, and then it jokes, but only for somebody within ten meters", async () => {
  const lines = ["One", "Two", "Three"], { g, walk, added } = await square([at(0, 8, "a", "cat")], { lines }), to = (x, y, z) => new THREE.Ray(new THREE.Vector3(0, 2, 0), new THREE.Vector3(x, y - 2, z).normalize());
  await walk(1); const aim = () => { const [o] = g.shown(); return to(o.x, 0.5, o.z); };
  assert.equal(g.tap(to(10, 0.5, 10)), false, "nobody is there"); assert.ok(!g.under(to(10, 0.5, 10)) && g.under(aim()) && !g.shown()[0].talks, "looking isn't clicking"); assert.equal(g.shown()[0].talks, false);
  const before = added.length; assert.equal(g.tap(aim()), true); assert.equal(added.length, before + 1); assert.ok(g.shown()[0].talks);
  await walk(TALK - 0.3, undefined, 0, ([o]) => assert.equal(o.joke, null, "it talks first")); await walk(1.5);
  assert.ok(g.shown()[0].joke !== null && !g.shown()[0].talks); const now = added.length; assert.equal(g.tap(aim()), true); assert.equal(added.length, now, "it isn't interrupted"); g.dispose();
  const far = await square([at(0, HEARS + RANGE + 1)], { lines }); await far.walk(1); const [o] = far.g.shown(); assert.equal(far.g.tap(to(o.x, 0.5, o.z)), false); assert.equal(far.g.shown()[0].talks, false); far.g.dispose();
});

test("a click doesn't go through a wall, and somebody who asked for less motion only gets the words", async () => {
  const wall = await square([at(0, 8)], { lines: ["One"], fits: (x, z) => z < 3 || z > 5 }); await wall.walk(1); const [o] = wall.g.shown();
  assert.equal(wall.g.tap(new THREE.Ray(new THREE.Vector3(0, 1, 0), new THREE.Vector3(o.x, -0.5, o.z).normalize())), false); wall.g.dispose();
  const calm = await square([at(0, 8)], { lines: ["One"], still: true }); await calm.walk(1); assert.ok(calm.g.tap(new THREE.Ray(new THREE.Vector3(0, 1, 0), new THREE.Vector3(calm.g.shown()[0].x, -0.5, calm.g.shown()[0].z).normalize())));
  await calm.walk(1); assert.ok(calm.g.shown()[0].talks); await calm.walk(TALK); assert.deepEqual([calm.g.shown()[0].talks, calm.g.shown()[0].joke], [false, null]); calm.g.dispose();
});

test("long words go into rows, also without spaces, and no row begins with a comma", () => {
  const wide = (t) => t.length * 20;
  assert.deepEqual(rowsOf("Hello!", wide, 520), ["Hello!"]); assert.deepEqual(rowsOf("I run this city. Nobody knows yet.", wide, 520), ["I run this city. Nobody", "knows yet."]);
  const own = Intl.Segmenter; try { Intl.Segmenter = undefined; assert.deepEqual(rowsOf("I run this city. Nobody knows yet.", wide, 520), ["I run this city. Nobody", "knows yet."]); } finally { Intl.Segmenter = own; }
  for (const r of rowsOf("这座城市归我管，只是还没人知道。", wide, 140)) assert.ok(r.length <= 9 && !/^[，。]/.test(r), r);
});

test("a pet stops hopping only where its joke has room, and stands on the ground at each landing", async () => {
  const { g, walk, added } = await square([at(0, 8, "a", "frog")], { fits: (x, z, radius) => z + radius < 10.5 }); let most = 0, was = null, stood = 0;
  await walk(1); const body = added.find((o) => o.isSkinnedMesh);
  for (let i = 0; i < 900; i++) { await walk(0.1, { x: 30, y: 0, z: 8 }); const [o] = g.shown(); if (was && o.x === was.x && o.z === was.z) { stood++; most = Math.max(most, o.z); assert.ok(Math.abs(body.position.y) < 0.25); } was = o; }
  assert.ok(stood > 300 && most <= 8.6 + 0.01, `it stops ${most}`); g.dispose();
});

test("simulated people and pets keep out of each other's way", async () => {
  const who = [{ x: 1, z: 20 }], { g, walk } = await square([at(0, 20)], { people: () => who }); let was = null, hops = 0;
  await walk(2); assert.ok(g.lives(0.5, 20, 0.35) && !g.lives(4, 20, 0.35));
  for (let i = 0; i < 600; i++) { await walk(0.1); const [o] = g.shown(); if (was && (o.x !== was.x || o.z !== was.z)) { hops++; if (i > 50) assert.ok(Math.hypot(o.x - 1, o.z - 20) > 0.9); } was = o; }
  assert.ok(hops > 20); g.dispose();
});

test("a frog jokes only where both of its ends have room", async () => {
  // A wall close behind it, and a visitor beside it along the wall.
  const wall = 9.9, { g, walk, added } = await square([at(0, 8, "a", "frog")], { fits: (x, z, radius) => z + Math.min(radius, 0.6) < wall }); let jokes = 0;
  await walk(1, { x: 6, y: 0, z: 8 }); const body = added.find((o) => o.isSkinnedMesh);
  for (let i = 0; i < 600; i++) { await walk(0.1, { x: 6, y: 0, z: 8 }); const [o] = g.shown(); if (o.joke === null) continue; jokes++; for (const side of [-1, 1.1]) assert.ok(o.z - side * 1.95 * Math.sin(body.rotation.y) < wall, "no end of it is in the wall"); }
  assert.ok(jokes > 50); g.dispose();
});
