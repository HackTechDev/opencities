// Guide animals: whoever built something in a city can leave one funny animal beside it, with `"mascot": "duck"` in the building's or the model's own file. Whoever built the city itself has `"mascots": { "their-username": "duck" }` in place.json, and theirs waits where people start walking.
// The site works out where each one stands when it prepares a place, so nobody has to choose a spot and nothing else is saved.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { roadsOf } from "../engine/explore/roads.ts";
import { boxOf, insideOf, project } from "./geo.mjs";

export const KINDS = ["duck", "corgi", "chick", "frog", "cat", "turtle", "pig", "capybara"];
const USER = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
/** Nobody jokes beside a place of worship, a memorial, a cemetery or a hospital. */
const QUIET = /worship|church|chapel|cathedral|temple|mosque|synagogue|shrine|pagoda|monaster|relig|catholic|memorial|monument|cemeter|grave|tomb|cremator|funer|mausoleum|hospi|hospice|clinic|prison/i;
const NAMED = /\b(memorial|cemetery|holocaust|genocide|mausoleum|hospital|hospice)\b/i;
/** Meters that a guide animal keeps from such a building, and from the wall of its own one. */
const KEEP = 25, OUT = 1.7;
/** Meters around it that are free of walls and water, so its joke has room. */
const ROOM = 1.3;

export const quiet = ({ use, name } = {}) => QUIET.test(use ?? "") || NAMED.test(name ?? "");
const files = (folder, kind) => (existsSync(join(folder, kind)) ? readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json")).sort().map((f) => [`${kind}/${f}`, JSON.parse(readFileSync(join(folder, kind, f), "utf8"))]) : []);
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

/** Every guide animal that a place's files ask for, with the file that does. */
export function askedIn(folder, place) {
  const mine = Object.entries(place.mascots ?? {}).map(([by, kind]) => ({ by, kind, file: "place.json" }));
  return mine.concat(...["buildings", "models"].map((kind) => files(folder, kind).filter(([, b]) => b.mascot !== undefined).map(([file, b]) => ({ by: b.by, kind: b.mascot, building: b.building ?? b.id, file }))));
}

/** What is wrong with a place's guide animals, as [file, problem]. */
export function checkMascots(asked, place, facts = {}) {
  const bad = [], had = new Map();
  if (place.mascots !== undefined && (!place.mascots || typeof place.mascots !== "object" || Array.isArray(place.mascots))) return [["place.json", "\"mascots\" must be like { \"your-github-username\": \"duck\" }"]];
  for (const { by, kind, building, file } of asked) {
    const say = (m) => bad.push([file, m]), who = String(by).toLowerCase();
    if (!KINDS.includes(kind)) say(`there is no guide animal ${JSON.stringify(kind)}. Choose ${KINDS.join(", ")}`);
    if (!USER.test(by ?? "")) say("a guide animal needs \"by\", the GitHub username of whoever it belongs to");
    if (place.kind === "park") say("guide animals live in cities. A national park has its wild ones");
    if (had.has(who)) say(`${by} already has a guide animal here, in ${had.get(who)}. Everybody has one in a city`);
    had.set(who, file);
    if (!building) { if (!(place.maintainers ?? []).some((m) => same(m, by))) say(`${by} isn't in "maintainers", so put the animal into the file of a building that they made`); continue; }
    if (place.private?.includes(building)) say(`${building} is a private home, so no guide animal stands there`);
    if (quiet(facts[building])) say("no guide animal stands beside a place of worship, a memorial, a cemetery or a hospital. Choose another building");
  }
  return bad;
}

const pairs = (flat) => Array.from({ length: flat.length >> 1 }, (_, i) => [flat[i * 2] / 2, flat[i * 2 + 1] / 2]);
const ringsIn = (list = []) => list.map(pairs).map((r) => [boxOf(r), insideOf(r, 32)]);
const within = (rings, [x, y]) => rings.some(([b, is]) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && is([x, y]));

/**
 * Where each guide animal of a place can stand: up to five spots, the best first, as [east, south, turn] in meters and radians. The viewer takes the first one without a tree or a lamp on it.
 * `scene` is the map as it is drawn, and `facts` says what each building is for.
 */
export function mascotsOf(asked, scene, place, facts = {}) {
  if (place.kind === "park") return [];
  const good = asked.filter(({ by, kind }, i) => KINDS.includes(kind) && USER.test(by ?? "") && asked.findIndex((o) => same(o.by, by)) === i);
  if (!good.length) return [];
  // All of it is in meters to the east and to the north.
  const walls = [...scene.buildings.map((b) => [b[0], b.slice(2)]), ...(scene.parts ?? []).map((p) => [p[9], p.slice(10)])].map(([id, flat]) => [id, pairs(flat)]).filter(([, r]) => r.length > 2), land = scene.inland || !scene.land?.length ? null : ringsIn(scene.land), water = ringsIn(scene.water), islands = ringsIn(scene.islands), roads = roadsOf(scene.roads);
  const boxes = walls.map(([id, ring]) => [id, ring, boxOf(ring)]), taken = [], exact = (at) => project(place.center).exact({ lat: at[0], lon: at[1] }).map((v) => v / 2), edge = ([x, y]) => roads.edge(x, -y);
  const near = ([x, y], far) => boxes.filter(([, , b]) => x > b[0] - far && x < b[2] + far && y > b[1] - far && y < b[3] + far);
  const wall = ([x, y], ring) => Math.min(...ring.map((a, i) => { const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }));
  const free = (p) => {
    if (Math.max(Math.abs(p[0]), Math.abs(p[1])) > place.reach - 15 || edge(p) < 0.5 || ((within(water, p) || (land && !within(land, p))) && !within(islands, p))) return false;
    for (const [id, ring] of near(p, KEEP)) { const far = wall(p, ring); if (far < ROOM || insideOf(ring)(p) || (far < KEEP && quiet(facts[id]))) return false; }
    return true;
  };
  /** The best few, which aren't all in one corner. */
  const best = (spots) => { const out = []; for (const s of spots.sort((a, b) => a.worth - b.worth)) { if (out.length === 5) break; if (taken.every((t) => Math.hypot(t[0] - s.p[0], t[1] - s.p[1]) > 4) && out.every((o) => Math.hypot(o.p[0] - s.p[0], o.p[1] - s.p[1]) > 3) && free(s.p)) out.push(s); } return out; };
  return good.flatMap(({ by, kind, building }) => {
    const spots = [];
    if (building) {
      const own = walls.filter(([id]) => id === building).map(([, r]) => r);
      for (const ring of own) ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.max(1, Math.round(long / 3));
        if (long < 1.5) return;
        for (let k = 0; k < steps; k++) for (const side of [1, -1]) {
          const t = (k + 0.5) / steps, n = [(-side * (b[1] - a[1])) / long, (side * (b[0] - a[0])) / long], p = [a[0] + (b[0] - a[0]) * t + n[0] * OUT, a[1] + (b[1] - a[1]) * t + n[1] * OUT];
          // Where people pass: on the side of a street, and not right at the curb.
          if (!insideOf(ring)(p)) spots.push({ p, turn: Math.atan2(n[0], -n[1]), worth: Math.abs(Math.min(40, edge(p)) - 2) });
        }
      });
    } else {
      // A few steps ahead of someone who comes in, and a little to the side.
      const from = exact(place.walk?.at ?? place.view?.at ?? place.center), way = ((place.walk?.facing ?? place.view?.facing ?? 0) * Math.PI) / 180;
      for (let far = 5; far <= 41; far += 3) for (const off of [0.45, -0.45, 0.8, -0.8, 1.3, -1.3, 2, -2, 2.8]) { const a = way + off, p = [from[0] + Math.sin(a) * far, from[1] + Math.cos(a) * far]; spots.push({ p, turn: Math.atan2(from[0] - p[0], p[1] - from[1]), worth: far + Math.abs(off) * 3 }); }
    }
    const found = best(spots);
    if (!found.length) return [];
    taken.push(found[0].p);
    return [{ by, kind, spots: found.map(({ p, turn }) => [p[0], -p[1], turn].map((v) => Math.round(v * 100) / 100)) }];
  });
}
