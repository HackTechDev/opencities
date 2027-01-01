import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { bake, MADE, pack } from "../../../site/scripts/art/mascots.mjs";
import { checkMascots, KINDS, mascotsOf as placed, quiet } from "../src/builder/mascots.mjs";
import { ACTS } from "../src/engine/explore/mascot-acts.ts";
import { AT } from "../src/engine/explore/mascot-glitch.ts";
import { mascotIn, mascotOf } from "../src/engine/explore/mascot-shape.ts";
import { MEET, mascotsOf, REST, SEEN, SHOWN } from "../src/engine/explore/mascots.ts";

const fileOf = (kind) => { const b = readFileSync(new URL(`../../../site/public/drive/mascots/${kind}.bin`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const material = new THREE.MeshBasicMaterial();
/** A name's picture needs a page. */
globalThis.document ??= { createElement: () => ({ getContext: () => ({ measureText: (t) => ({ width: t.length * 20 }), beginPath() {}, roundRect() {}, fill() {}, fillText() {} }) }) };

// A street from west to east, a shop north of it and a church farther east. The map counts in half meters, with the north up.
const place = { kind: "city", center: [0, 0], reach: 500, maintainers: ["Builder"], walk: { at: [0, 0], facing: 0 } };
const scene = { buildings: [["w1", 10, -20, 20, 20, 20, 20, 60, -20, 60], ["w2", 20, 200, 20, 240, 20, 240, 60, 200, 60], ["w3", 10, 250, 20, 290, 20, 290, 60, 250, 60]], roads: [[8, -900, 0, 900, 0]], water: [[-200, 20, -100, 20, -100, 200, -200, 200]], inland: true };
const facts = { w1: { use: "retail" }, w2: { use: "church" }, w3: { use: "retail" } }, one = (o) => ({ by: "Builder", kind: "duck", file: "x", ...o });

test("the checks, the jokes and the files know the same guide animals", () => {
  assert.deepEqual(Object.keys(ACTS).sort(), [...KINDS].sort());
  for (const kind of KINDS) assert.ok(mascotIn(fileOf(kind)).nodes.length > 10);
});

test("each file is light, and the same as its script makes", () => {
  for (const kind of KINDS) {
    const file = Buffer.from(fileOf(kind));
    assert.ok(file.length < 300_000, `${kind} has ${file.length} bytes`);
    assert.ok(mascotIn(fileOf(kind)).sizes[1] / 3 < 18_000);
    const now = pack(bake(MADE[kind]())), fresh = mascotIn(now.buffer.slice(now.byteOffset, now.byteOffset + now.length)), old = mascotIn(fileOf(kind));
    // Another computer may round one number differently, so it isn't compared byte by byte.
    assert.ok(Math.abs(fresh.sizes[1] - old.sizes[1]) < old.sizes[1] * 0.02 && JSON.stringify(fresh.parts) === JSON.stringify(old.parts) && fresh.nodes.length === old.nodes.length, `run node site/scripts/art/mascots.mjs, because ${kind}.bin is old`);
  }
});

test("every joke runs from start to end, stays close, and ends as it began", () => {
  for (const kind of KINDS) {
    const b = mascotOf(mascotIn(fileOf(kind)), material), { long, act, walks } = ACTS[kind], most = walks ? Math.hypot(...walks) + 0.1 : 0.75, rest = [];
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
  const b = mascotOf(mascotIn(fileOf("corgi")), material), own = b.mesh.geometry.attributes.position.array, was = own.slice();
  ACTS.corgi.act(b.parts, 0, 3); assert.notDeepEqual(own, was);
  ACTS.corgi.act(b.parts, 0, null); assert.deepEqual(own, was);
  assert.ok(Math.max(...own) < 32767, "a stretched corgi still fits into the numbers");
});

/** An animal at a moment of its joke, with the spots of a joint as they are then. */
function moment(kind) {
  const file = mascotIn(fileOf(kind)), b = mascotOf(file, material), { position, aPlace } = b.mesh.geometry.attributes, { bones } = b.mesh.skeleton;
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
  const b = mascotOf(mascotIn(fileOf("duck")), material), bones = b.mesh.skeleton.bones, size = (o) => Math.hypot(...b.mesh.skeleton.boneMatrices.slice(bones.indexOf(o) * 16, bones.indexOf(o) * 16 + 11));
  ACTS.duck.act(b.parts, 0, null); b.mesh.updateMatrixWorld(true); b.mesh.skeleton.update();
  assert.equal(size(b.parts.kid.head), 0); assert.ok(size(b.parts.head) > 0);
  ACTS.duck.act(b.parts, 0, 4); b.mesh.updateMatrixWorld(true); b.mesh.skeleton.update();
  assert.ok(size(b.parts.kid.head) > 0); assert.equal(size(b.parts.kid.legs[0]), 0);
});

test("an animal stands outside of its own building, off the street, and looks away from the wall", () => {
  const [m] = placed([one({ building: "w1" })], scene, place, facts);
  assert.ok(m.spots.length > 1 && m.spots.length <= 5);
  for (const [x, z] of m.spots) { assert.ok(!(Math.abs(x) < 10 && z < -10 && z > -30), "inside"); assert.ok(Math.abs(z) > 4.5, "on the street"); }
  const [x, z, turn] = m.spots[0];
  assert.ok(Math.abs(z + 8.3) < 0.05 && Math.abs(x) < 10, "in front of the shop"); assert.ok(Math.cos(turn) > 0.99);
});

test("an animal of whoever built the city waits near the start and looks at whoever comes in", () => {
  const [m] = placed([one({})], scene, { ...place, walk: { at: [0.0001, 0], facing: 180 } }, facts), [x, z, turn] = m.spots[0];
  assert.ok(Math.hypot(x, z + 11.13) < 45); assert.ok(Math.sin(turn) * -x + Math.cos(turn) * (-11.13 - z) > 0);
});

test("nobody jokes beside a church, in the water or in a national park", () => {
  for (const s of placed([one({ building: "w3" })], scene, place, facts).flatMap((m) => m.spots)) assert.ok(s[0] > 145, "within 25 m of the church");
  assert.deepEqual(placed([one({ building: "w1" })], scene, { ...place, kind: "park" }, facts), []);
  assert.ok(quiet({ use: "place_of_worship" }) && quiet({ use: "hospital" }) && quiet({ name: "Holocaust Memorial" }) && quiet({ use: "cemetery_chapel" }) && !quiet({ use: "retail", name: "Chapel Street Shops" }) && !quiet());
});

test("everybody has one in a city, beside something that they made", () => {
  const say = (list, p = place) => checkMascots(list, p, facts).map(([, m]) => m).join(" ");
  assert.equal(say([one({ building: "w1" }), one({ by: "Other", building: "w3", kind: "cat" })]), "");
  assert.match(say([one({ building: "w1", kind: "horse" })]), /Choose duck, corgi/);
  assert.match(say([one({ building: "w1" }), one({ by: "builder", building: "w3" })]), /already has a guide animal/);
  assert.match(say([one({ by: "Other" })]), /maintainers/); assert.match(say([one({ by: "two words", building: "w1" })]), /username/);
  assert.match(say([one({ building: "w2" })]), /place of worship/); assert.match(say([one({ building: "w1" })], { ...place, private: ["w1"] }), /private home/);
  assert.match(say([one({ building: "w1" })], { ...place, kind: "park" }), /live in cities/); assert.match(say([], { ...place, mascots: ["duck"] }), /must be like/);
  assert.equal(placed([one({ building: "w1" }), one({ building: "w3" })], scene, place, facts).length, 1);
});

/** Someone who stands at 0, 0 of an empty square, with animals around. */
async function square(list, { still = false, fits = () => true } = {}) {
  const added = [], stage = { add: (...o) => added.push(...o) }, calls = [], camera = new THREE.PerspectiveCamera(50, 1.6), world = { ground: () => 0, floor: () => 0, push: (p) => !fits(p.x) };
  const g = mascotsOf(stage, world, { edge: () => 9 }, { clear: () => true }, {}, list, "", () => true, () => still, async (url) => { calls.push(url); return mascotIn(fileOf(url.slice(0, -4))); });
  const walk = async (seconds, me = { x: 0, y: 0, z: 0 }, speed = 0, seen = () => {}) => { for (let t = 0; t < seconds; t += 0.1) { g.follow(0.1, me, speed, camera); seen(g.shown()); if (t < 1) await new Promise((r) => setImmediate(r)); } };
  return { g, walk, calls, added };
}
const at = (x, z, by = `b${x}`, kind = "duck") => ({ by, kind, spots: [[x, z, 0]] });

test("two never stand in one place, also when the best spot of one is blocked", async () => {
  const { g, walk } = await square([{ by: "a", kind: "duck", spots: [[3, 3, 0], [6, 3, 0]] }, { by: "b", kind: "duck", spots: [[6, 3, 0], [9, 3, 0]] }], { fits: (x) => x !== 3 });
  await walk(2); assert.deepEqual(g.shown().map((o) => o.x).sort(), [6, 9]); g.dispose();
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
  // Nothing fits west of the animal, where its joke would take it while it looks at someone in the south.
  const seen = [], { g, walk, added } = await square([at(0, -4, "c", "corgi")], { fits: (x) => x > -0.9 });
  await walk(4, undefined, 0, (all) => seen.push(...all)); const body = added.find((o) => o.isSkinnedMesh);
  assert.ok(seen.length); assert.ok(Math.abs(body.rotation.y) < 0.01, "it looks straight out, as at home"); g.dispose();
  const none = await square([at(3, 3)], { fits: () => false }); await none.walk(2); assert.deepEqual(none.g.shown(), []);
});
