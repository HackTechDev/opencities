// The shapes of the guide animals, made only from our own round pieces. They look toward +z, in meters.
// Whatever a joke moves is a group of its own, and explore/mascot-acts.ts moves it. `rig` names the parts of an eye, a wig or an arm for explore/mascot-shape.ts.
import * as THREE from "three";
import { clay, egg, rod } from "./mascot-clay.mjs";

const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), dark = new THREE.MeshStandardMaterial({ color: "#1d1512", roughness: 0.12 }), shine = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
const plastic = new THREE.MeshStandardMaterial({ color: "#ffb80c", roughness: 0.32, side: THREE.DoubleSide }), inside = new THREE.MeshStandardMaterial({ color: "#8a5d10", roughness: 0.9, side: THREE.BackSide });
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mesh = (geometry, material = skin) => new THREE.Mesh(geometry, material);
const joint = (parent, x, y, z, ...parts) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parts.length) g.add(...parts); parent.add(g); return g; };

/** A builder's helmet for a head of about `r`, a good deal too big. Its rim lies at 0. */
function helmet(r) {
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
function eye(r, skinColor = "#fff6e3") {
  const g = new THREE.Group(), ball = mesh(new THREE.SphereGeometry(r, 20, 14), dark), big = new THREE.Mesh(new THREE.SphereGeometry(r * 0.32, 10, 8), shine), small = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 8, 6), shine);
  ball.scale.set(0.86, 1.12, 0.6); g.add(ball, big, small);
  // A lid for a bored look, and a white eye with a tiny pupil for a fright.
  const lid = mesh(new THREE.SphereGeometry(r * 1.1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.82, side: THREE.DoubleSide })), fold = new THREE.Group(); fold.scale.set(0.9, 1.14, 0.72); fold.add(lid); g.add(fold);
  const lash = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, r * 0.09, 6, 24, 2.2).rotateZ(Math.PI / 2 - 1.1).rotateX(Math.PI / 2 + 0.3).scale(0.9, 1.14, 0.74), dark); g.add(lash);
  const wow = new THREE.Group(), rim = new THREE.Mesh(new THREE.SphereGeometry(r * 1.72, 22, 16), dark), white = new THREE.Mesh(new THREE.SphereGeometry(r * 1.6, 22, 16), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3 })), dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 12, 10), dark);
  rim.scale.z = 0.45; white.scale.z = 0.7; white.position.z = r * 0.25; dot.position.z = r * 1.27; dot.scale.z = 0.5; wow.add(rim, white, dot); g.add(wow);
  g.userData.rig = { kind: "eye", r, ball, big, small, lid, fold, lash, wow, dot }; return g;
}

/** `chick` is a small yellow one. */
export function duck(chick = false) {
  const root = new THREE.Group(), white = chick ? "#ffd84a" : "#fff6e3", shade = chick ? "#f2bd2c" : "#e9dfc9", orange = "#f08a24";
  const body = joint(root, 0, 0.1, 0), trunk = mesh(clay([egg([0, 0.12, 0.005], [0.145, 0.13, 0.18], white), egg([0, 0.12, 0.09], [0.125, 0.125, 0.115], white, { melt: 0.06 }), egg([0, 0.17, -0.17], [0.06, 0.035, 0.09], white, { turn: [0.75, 0, 0], melt: 0.07 }), egg([0, 0.235, -0.215], [0.026, 0.02, 0.04], white, { turn: [1.2, 0, 0], melt: 0.03 }), rod([0, 0.18, 0.08], [0, 0.29, 0.1], 0.092, 0.078, white, { melt: 0.08 })], 0.0115, (p, c) => c.lerp(new THREE.Color(shade), 0.7 * smooth(0.06, -0.01, p.y))));
  body.add(trunk);
  const wings = [1, -1].map((s) => { const w = joint(body, s * 0.128, 0.175, 0.045, mesh(clay([egg([s * 0.012, -0.055, -0.045], [0.026, 0.066, 0.1], shade, { turn: [-0.35, 0, 0] }), egg([s * 0.014, -0.045, -0.125], [0.016, 0.03, 0.055], shade, { turn: [0.25, 0, 0], melt: 0.04 })], 0.0105))); return w; });
  const head = joint(body, 0, 0.285, 0.1); head.scale.setScalar(1.17);
  head.add(mesh(clay([egg([0, 0.07, 0.0], [0.122, 0.116, 0.118], white), egg([0.066, 0.035, 0.05], [0.058, 0.052, 0.052], white, { melt: 0.05 }), egg([-0.066, 0.035, 0.05], [0.058, 0.052, 0.052], white, { melt: 0.05 })], 0.0105, (p, c) => { for (const s of [1, -1]) c.lerp(new THREE.Color("#f5b9a0"), 0.55 * smooth(0.036, 0.012, Math.hypot(p.x - s * 0.088, p.y - 0.03, (p.z - 0.085) * 0.8))); })));
  const upper = mesh(clay([egg([0, 0.046, 0.128], [0.05, 0.022, 0.05], orange), egg([0, 0.036, 0.178], [0.054, 0.0135, 0.04], orange, { turn: [-0.1, 0, 0], melt: 0.03 })], 0.0075, (p, c) => { for (const s of [1, -1]) c.lerp(new THREE.Color("#8c4310"), smooth(0.0085, 0.004, Math.hypot(p.x - s * 0.017, p.z - 0.15)) * (p.y > 0.045 ? 1 : 0)); }));
  const lower = joint(head, 0, 0.032, 0.105, mesh(clay([egg([0, -0.004, 0.052], [0.04, 0.009, 0.042], "#d8701a")], 0.0065)));
  head.add(upper);
  const eyes = [1, -1].map((s) => { const e = eye(0.027, white); e.position.set(s * 0.06, 0.088, 0.104); e.rotation.y = s * 0.42; head.add(e); return e; });
  const hat = joint(head, 0, 0.125, -0.005, helmet(0.142));
  // Under its helmet is another one, and another one, and then somebody else.
  const more = chick ? [] : [[0.82, 0.132], [0.68, 0.142]].map(([k, y]) => { const h = joint(head, 0, y, -0.005, helmet(0.142)); h.scale.setScalar(k); return h; }), giant = chick ? null : joint(root, 0, 0.1, 0.02, helmet(0.142)), kid = chick ? null : duck(true);
  if (kid) { kid.root.scale.setScalar(0.45); kid.root.position.set(0, 0.165, 0); kid.legs.forEach((l) => { l.visible = false; }); head.add(kid.root); }
  const legs = [1, -1].map((s) => joint(root, s * 0.062, 0.12, 0.0, mesh(clay([rod([0, 0, 0], [0, -0.095, 0], 0.018, 0.016, orange), egg([0, -0.106, 0.03], [0.036, 0.0135, 0.055], orange, { melt: 0.02 }), egg([0.027, -0.107, 0.062], [0.017, 0.011, 0.026], orange, { melt: 0.014, turn: [0, 0.35, 0] }), egg([-0.027, -0.107, 0.062], [0.017, 0.011, 0.026], orange, { melt: 0.014, turn: [0, -0.35, 0] }), egg([0, -0.107, 0.072], [0.016, 0.011, 0.026], orange, { melt: 0.014 })], 0.0075))));
  return { root, body, head, wings, lower, eyes, hat, more, giant, kid, legs, high: 0.7 };
}

export function corgi() {
  const root = new THREE.Group(), fox = "#d9863c", deep = "#c26f2b", cream = "#fbf1df", pink = "#f0948b";
  const white = new THREE.Color(cream), rose = new THREE.Color("#e9a690");
  // It turns around its hips when it sits.
  const body = joint(root, 0, 0.145, -0.17), trunk = mesh(clay([egg([0, 0.055, 0.0], [0.125, 0.115, 0.135], fox), egg([0, 0.05, 0.17], [0.115, 0.108, 0.2], fox, { melt: 0.06 }), egg([0, 0.065, 0.32], [0.118, 0.125, 0.11], fox, { melt: 0.06 }), egg([0, 0.05, 0.4], [0.078, 0.09, 0.05], cream, { melt: 0.05 }), rod([0, 0.1, 0.33], [0, 0.215, 0.385], 0.09, 0.075, fox, { melt: 0.06 })], 0.0125, (p, c) => {
    c.lerp(white, Math.max(smooth(0.0, -0.035, p.y), smooth(0.03, 0.0, Math.abs(p.x) - 0.045) * smooth(0.36, 0.4, p.z)));
    // The two white cheeks behind, in the shape of a heart.
    for (const s of [1, -1]) c.lerp(white, smooth(0.066, 0.054, Math.hypot((p.x - s * 0.043) * 1.05, (p.y - 0.045 + Math.abs(p.x) * 0.25) * 0.85)) * smooth(-0.06, -0.085, p.z));
  }));
  body.add(trunk);
  const tail = joint(body, 0, 0.12, -0.112, mesh(clay([egg([0, 0.02, -0.018], [0.03, 0.034, 0.036], deep), egg([0, 0.045, -0.036], [0.018, 0.02, 0.02], cream, { melt: 0.024 })], 0.009)));
  const head = joint(body, 0, 0.225, 0.385);
  head.add(mesh(clay([egg([0, 0.075, 0.0], [0.142, 0.122, 0.122], fox), egg([0.076, 0.03, 0.035], [0.074, 0.066, 0.07], fox, { melt: 0.05 }), egg([-0.076, 0.03, 0.035], [0.074, 0.066, 0.07], fox, { melt: 0.05 }), egg([0, 0.03, 0.115], [0.06, 0.044, 0.068], cream, { melt: 0.045 }), egg([0, 0.0, 0.085], [0.05, 0.028, 0.055], cream, { melt: 0.03 })], 0.0105, (p, c) => {
    const blaze = smooth(0.034, 0.02, Math.abs(p.x) - Math.max(0, 0.06 - p.y) * 0.75) * smooth(0.02, 0.05, p.z), jaw = smooth(0.012, -0.012, p.y + Math.abs(p.x) * 0.12 - 0.012) * smooth(-0.02, 0.03, p.z);
    c.lerp(white, Math.max(blaze, jaw));
    for (const s of [1, -1]) c.lerp(new THREE.Color("#fbe3bd"), 0.9 * smooth(0.019, 0.012, Math.hypot(p.x - s * 0.055, (p.y - 0.142) * 1.4)) * smooth(0.03, 0.05, p.z));
  })));
  const nose = mesh(new THREE.SphereGeometry(0.02, 16, 12), dark); nose.scale.set(1.15, 0.8, 0.75); nose.position.set(0, 0.052, 0.182); head.add(nose);
  const mouth = joint(head, 0, 0.006, 0.112, mesh(clay([egg([0, -0.006, 0.03], [0.038, 0.012, 0.038], cream)], 0.0075))), tongue = joint(mouth, 0, 0.006, 0.045, mesh(clay([egg([0, 0, 0.018], [0.019, 0.006, 0.032], pink)], 0.005)));
  const eyes = [1, -1].map((s) => { const e = eye(0.0245, fox); e.position.set(s * 0.062, 0.088, 0.111); e.rotation.y = s * 0.38; head.add(e); return e; });
  /** Its eyes when it is very pleased with itself. */
  const happy = [1, -1].map((s) => { const h = mesh(new THREE.TorusGeometry(0.022, 0.0055, 8, 18, Math.PI * 0.9), dark); h.geometry.rotateZ(Math.PI * 0.05); h.scale.set(1, 0.85, 1); h.position.set(s * 0.064, 0.078, 0.116); h.rotation.set(-0.18, s * 0.42, 0); h.visible = false; head.add(h); return h; });
  const ears = [1, -1].map((s) => joint(head, s * 0.105, 0.115, -0.015, mesh(clay([egg([0, 0.05, 0], [0.05, 0.075, 0.021], fox), egg([0, 0.115, 0], [0.026, 0.05, 0.014], fox, { melt: 0.05 })], 0.0085, (p, c, n) => c.lerp(rose, 0.9 * smooth(0.25, 0.7, n.z) * smooth(0.036, 0.024, Math.abs(p.x) + Math.max(0, p.y - 0.06) * 0.28))))));
  const hat = joint(head, 0, 0.142, -0.005, helmet(0.128));
  /** The same helmet once it has left the head. */
  const spare = joint(body, 0, 0.142, 0, helmet(0.128));
  const leg = () => mesh(clay([rod([0, 0, 0], [0, -0.09, 0], 0.054, 0.04, fox), egg([0, -0.118, 0.016], [0.043, 0.027, 0.055], cream, { melt: 0.03 })], 0.0095, (p, c) => c.lerp(white, smooth(-0.045, -0.064, p.y))));
  const front = [1, -1].map((s) => joint(root, s * 0.068, 0.145, 0.15, leg())), hind = [1, -1].map((s) => joint(root, s * 0.072, 0.145, -0.17, leg()));
  return { root, body, trunk, head, tail, mouth, tongue, eyes, happy, ears, hat, spare, front, hind, high: 0.72 };
}

/** A round googly eye that never quite looks where it should. */
function googly(r, lidColor) {
  const g = new THREE.Group(), white = mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.25 })), [dot, tiny] = [0.44, 0.24].map((a) => new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 24, 6, 0, Math.PI * 2, 0, a).rotateX(Math.PI / 2), dark)), fold = new THREE.Group();
  const lid = mesh(new THREE.SphereGeometry(r * 1.07, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: lidColor, roughness: 0.82, side: THREE.DoubleSide }));
  fold.add(lid); const lash = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, r * 0.07, 6, 24, 2.2).rotateZ(Math.PI / 2 - 1.1).rotateX(Math.PI / 2 + 0.3), dark); g.add(white, dot, tiny, fold, lash); g.scale.z = 0.8;
  g.userData.rig = { kind: "googly", lid, fold, lash, dot, tiny }; return g;
}
/** Hair with a parting in the middle, one curtain on each side. Its middle is the middle of the head. */
let locks;
function wig() {
  const g = new THREE.Group(), hair = "#c4c3c6";
  locks ??= [1, -1].map((s) => {
    // A thick shell around the head, cut open at the parting, at the bottom and in front of the face.
    const most = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; }, q = new THREE.Vector3();
    const shell = (p, x, y, z) => { q.set(p.x / x, (p.y > 0 ? p.y : p.y * 0.28) / y, (p.z + 0.004) / z); return (q.length() - 1) * Math.min(x, y, z); };
    const far = (p) => {
      const x = s * p.x, round = Math.atan2(x, p.z), strand = Math.abs(Math.sin(round * 2.6 + 0.35)), low = 0.005 - 0.075 * smooth(0.6, 1.9, round) + 0.02 * (1 - strand), open = 0.012 + 0.092 * smooth(0.165, 0.045, p.y);
      let d = shell(p, 0.206, 0.19, 0.19) + 0.011 * (1 - smooth(0, 0.3, strand)) * smooth(0.19, 0.1, p.y);
      d = most(d, -shell(p, 0.156, 0.142, 0.143), 0.012); d = most(d, 0.003 + 0.02 * smooth(0.15, 0.2, p.y) - x, 0.03); d = most(d, low - p.y, 0.018);
      return most(d, Math.min(open - x, p.z - 0.03), 0.02);
    };
    return clay([{ melt: 0.01, color: new THREE.Color(hair), low: new THREE.Vector3(s > 0 ? 0 : -0.22, -0.09, -0.2), high: new THREE.Vector3(s > 0 ? 0.22 : 0, 0.2, 0.2), far }], 0.009);
  });
  // Each curtain swings from the parting.
  const sides = [1, -1].map((s, i) => { const m = mesh(locks[i], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })), o = joint(g, 0, 0.15, 0, m); m.position.y = -0.15; return o; });
  g.userData.rig = { kind: "wig", sides };
  return g;
}
/** A chick that thinks it is a star, with a basketball that is an even bigger one. */
export function star() {
  const root = new THREE.Group(), yellow = "#f7c52f", knit = "#3a3c42", cloth = "#ebe7de", orange = "#f08a24", light = new THREE.Color(cloth);
  const body = joint(root, 0, 0.085, 0, mesh(clay([egg([0, 0.115, 0], [0.122, 0.13, 0.112], knit), egg([0, 0.055, 0.004], [0.128, 0.082, 0.118], knit, { melt: 0.05 })], 0.0105, (p, c) => { c.lerp(light, smooth(0.07, 0.052, p.y)); })));
  const collar = mesh(new THREE.TorusGeometry(0.083, 0.03, 12, 30), new THREE.MeshStandardMaterial({ color: knit, roughness: 0.9 })); collar.rotation.x = Math.PI / 2; collar.position.y = 0.225; body.add(collar);
  const wings = [1, -1].map((s) => joint(body, s * 0.1, 0.185, 0.01, mesh(clay([rod([0, 0, 0], [s * 0.035, -0.075, 0.008], 0.036, 0.034, knit), egg([s * 0.042, -0.108, 0.012], [0.028, 0.036, 0.03], yellow, { melt: 0.012 })], 0.0085))));
  const head = joint(body, 0, 0.235, 0); head.scale.setScalar(1.12);
  head.add(mesh(clay([egg([0, 0.1, 0], [0.155, 0.14, 0.14], yellow), egg([0.075, 0.06, 0.045], [0.07, 0.06, 0.066], yellow, { melt: 0.05 }), egg([-0.075, 0.06, 0.045], [0.07, 0.06, 0.066], yellow, { melt: 0.05 })], 0.0105, (p, c) => { for (const s of [1, -1]) c.lerp(new THREE.Color("#ee7a5c"), 0.75 * smooth(0.036, 0.018, Math.hypot(p.x - s * 0.112, p.y - 0.058, (p.z - 0.085) * 0.8))); })));
  head.add(mesh(clay([egg([0, 0.07, 0.142], [0.046, 0.02, 0.046], orange)], 0.007))); const lower = joint(head, 0, 0.06, 0.12, mesh(clay([egg([0, -0.004, 0.024], [0.034, 0.011, 0.034], "#d8701a")], 0.006)));
  const eyes = [1, -1].map((s) => { const e = googly(0.045, yellow); e.position.set(s * 0.05, 0.125, 0.112); e.rotation.y = s * 0.2; head.add(e); return e; });
  // What is under the hair: almost nothing.
  const tuft = joint(head, 0, 0.232, 0, mesh(clay([rod([0, 0, 0], [0.004, 0.05, 0.004], 0.007, 0.005, yellow), rod([0, 0, 0], [0.032, 0.036, 0], 0.007, 0.005, yellow), rod([0, 0, 0], [-0.03, 0.038, 0], 0.007, 0.005, yellow)], 0.0045)));
  const hair = wig(), spare = wig(); hair.position.y = 0.1; head.add(hair); root.add(spare);
  const legs = [1, -1].map((s) => joint(root, s * 0.056, 0.1, 0, mesh(clay([rod([0, 0.02, 0], [0, -0.052, 0], 0.046, 0.043, cloth), egg([0, -0.086, 0.024], [0.042, 0.0155, 0.058], orange, { melt: 0.01 }), egg([0.024, -0.087, 0.066], [0.018, 0.012, 0.024], orange, { melt: 0.014 }), egg([-0.024, -0.087, 0.066], [0.018, 0.012, 0.024], orange, { melt: 0.014 })], 0.0085))));
  const ball = joint(root, 0, 0, 0, mesh(new THREE.SphereGeometry(0.085, 32, 22), new THREE.MeshStandardMaterial({ color: "#d9702a", roughness: 0.75 }))), line = new THREE.MeshStandardMaterial({ color: "#2a1a12", roughness: 0.8 });
  const ring = (r, x, turn) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0024, 6, 40), line); m.position.x = x; m.rotation.set(...turn); ball.add(m); };
  ring(0.0852, 0, [0, Math.PI / 2, 0]); ring(0.0852, 0, [Math.PI / 2, 0, 0]); ring(0.0655, 0.0545, [0, Math.PI / 2, 0]); ring(0.0655, -0.0545, [0, Math.PI / 2, 0]);
  const stares = [1, -1].map((s) => { const e = googly(0.033, "#e98a45"); e.position.set(s * 0.034, 0.012, 0.068); e.rotation.y = s * 0.25; ball.add(e); return e; });
  return { root, body, head, wings, lower, eyes, tuft, hair, spare, legs, ball, stares, high: 0.74 };
}

/** A plunger. Its rubber cup opens at 0, and its handle points up. */
function plunger() {
  const g = new THREE.Group(), cup = [[0.064, 0], [0.066, 0.006], [0.06, 0.016], [0.056, 0.034], [0.042, 0.052], [0.022, 0.062], [0.018, 0.078], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y));
  const rubber = mesh(new THREE.LatheGeometry(cup, 30), new THREE.MeshStandardMaterial({ color: "#c8402c", roughness: 0.45, side: THREE.DoubleSide })), stick = mesh(new THREE.CapsuleGeometry(0.0115, 0.36, 6, 14), new THREE.MeshStandardMaterial({ color: "#d9ab6a", roughness: 0.7 }));
  stick.position.y = 0.25; g.add(rubber, stick); g.userData.rig = { kind: "tool", cup: rubber }; return g;
}
/** A tree frog that is a plumber. */
export function frog() {
  const root = new THREE.Group(), green = "#5cc23f", cream = new THREE.Color("#f6f0c4"), orange = "#f58a2c", blue = new THREE.Color("#3f8fd0");
  const body = joint(root, 0, 0, 0), skinOf = mesh(clay([egg([0, 0.15, -0.01], [0.135, 0.115, 0.12], green), egg([0, 0.275, 0.015], [0.172, 0.108, 0.14], green, { melt: 0.06 }), egg([0.09, 0.355, 0.045], [0.054, 0.054, 0.05], green, { melt: 0.03 }), egg([-0.09, 0.355, 0.045], [0.054, 0.054, 0.05], green, { melt: 0.03 })], 0.0105, (p, c) => {
    c.lerp(blue, 0.75 * smooth(0.095, 0.125, Math.abs(p.x)) * smooth(0.215, 0.17, p.y)); c.lerp(cream, smooth(0.02, 0.06, p.z) * smooth(0.246, 0.23, p.y - p.x * p.x * 1.6) * smooth(0.115, 0.09, Math.abs(p.x)));
  })); body.add(skinOf);
  const at = (x, y) => 0.015 + 0.14 * Math.sqrt(Math.max(0, 1 - (x / 0.172) ** 2 - ((y - 0.275) / 0.108) ** 2)), smile = [];
  for (let i = -8; i <= 8; i++) { const x = i * 0.0155, y = 0.242 + 1.6 * x * x; smile.push(new THREE.Vector3(x, y, at(x, y) + 0.002)); }
  const mouth = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smile), 30, 0.0042, 6), dark), mark = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 8, 34), new THREE.MeshStandardMaterial({ color: "#d9473a", roughness: 0.8 })); mark.position.set(0, 0.25, 0.142); mark.rotation.x = 0.12; body.add(mouth, mark);
  const eyes = [1, -1].map((s) => { const e = googly(0.047, green); e.position.set(s * 0.09, 0.362, 0.066); e.rotation.y = s * 0.12; body.add(e); return e; });
  const hat = joint(body, 0, 0.372, -0.052, helmet(0.112)); hat.rotation.x = -0.22;
  const legs = [1, -1].map((s) => joint(body, s * 0.115, 0.075, 0, mesh(clay([egg([s * 0.02, 0.005, 0.0], [0.05, 0.058, 0.085], green, { turn: [0.35, s * 0.35, 0] }), egg([s * 0.035, -0.062, 0.07], [0.032, 0.0135, 0.052], orange, { melt: 0.02 }), ...[-0.032, 0, 0.032].map((x) => egg([s * 0.035 + x, -0.064, 0.118], [0.016, 0.0125, 0.02], orange, { melt: 0.016 }))], 0.0088))));
  const arms = [1, -1].map((s) => { const a = joint(body, s * 0.125, 0.195, 0.045), limb = mesh(new THREE.CylinderGeometry(0.019, 0.016, 1, 14).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: green, roughness: 0.82 })), hand = mesh(clay([egg([0, 0, 0], [0.026, 0.022, 0.026], orange), ...[-0.02, 0, 0.02].map((x) => egg([x, -0.018, 0.008], [0.0105, 0.016, 0.0105], orange, { melt: 0.012 }))], 0.0065)); a.add(limb, hand); a.userData.rig = { kind: "arm", limb, hand }; return a; });
  const tongue = joint(root, 0, 0.25, 0.135), pink = new THREE.MeshStandardMaterial({ color: "#f0708a", roughness: 0.4 }), strap = mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 1, 12).rotateX(Math.PI / 2).translate(0, 0, 0.5), pink), tip = mesh(new THREE.SphereGeometry(0.022, 16, 12), pink); tongue.add(strap, tip); tongue.userData.rig = { kind: "tongue", strap, tip };
  const tool = plunger(), fly = joint(root, 0, 0, 0, mesh(new THREE.SphereGeometry(0.013, 12, 10).scale(1, 0.9, 1.35), dark)); root.add(tool);
  const wings = [1, -1].map((s) => { const w = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8).scale(1.3, 0.12, 0.75).translate(s * 0.017, 0, 0), new THREE.MeshStandardMaterial({ color: "#dfeaf2" })); w.position.y = 0.01; fly.add(w); return w; });
  return { root, body, skin: skinOf, mouth, mark, eyes, hat, legs, arms, tongue, tool, fly, wings, high: 0.55 };
}

/** A tutu: three soft layers of tulle around the waist, which is at 0. */
let tulle;
function tutu() {
  const g = new THREE.Group();
  tulle ??= [[0.255, 0.012, 22, 0], [0.235, -0.012, 19, 1.1], [0.205, -0.036, 16, 2.3]].map(([wide, low, waves, shift]) => {
    const rows = 7, n = 132, at = [], index = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, t = j / rows, r = 0.078 + (wide - 0.078) * t; at.push(Math.sin(a) * r, low * t + 0.02 * Math.sin(t * Math.PI) + 0.017 * t * t * Math.sin(a * waves + shift), Math.cos(a) * r); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    const layer = new THREE.BufferGeometry(); layer.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); layer.setIndex(index); layer.computeVertexNormals(); return layer;
  });
  tulle.forEach((layer, i) => g.add(mesh(layer, new THREE.MeshStandardMaterial({ color: ["#ff9dc0", "#ffb3cf", "#ffc9dd"][i], roughness: 0.75, side: THREE.DoubleSide }))));
  return g;
}
/** A chubby cat that takes ballet very seriously. `spin` turns around its middle. */
export function cat() {
  const root = new THREE.Group(), gray = "#8593a6", stripe = new THREE.Color("#5f6c80"), white = new THREE.Color("#f7f3ec"), rose = "#ff8fb6", pink = new THREE.Color("#f2a3a8"), middle = 0.27, spin = joint(root, 0, middle, 0), body = joint(spin, 0, -middle, 0);
  body.add(mesh(clay([egg([0, 0.185, 0], [0.12, 0.115, 0.108], gray), egg([0, 0.285, 0], [0.088, 0.085, 0.08], gray, { melt: 0.06 })], 0.0105, (p, c) => { c.lerp(white, smooth(0.075, 0.055, Math.abs(p.x)) * smooth(0.02, 0.05, p.z) * smooth(0.2, 0.18, p.y)); c.lerp(new THREE.Color(rose), smooth(0.196, 0.206, p.y) * smooth(0.325, 0.312, p.y)); })));
  const head = joint(body, 0, 0.345, 0.005);
  head.add(mesh(clay([egg([0, 0.09, 0], [0.152, 0.12, 0.122], gray), egg([0.08, 0.055, 0.03], [0.074, 0.064, 0.07], gray, { melt: 0.05 }), egg([-0.08, 0.055, 0.03], [0.074, 0.064, 0.07], gray, { melt: 0.05 }), egg([0.026, 0.045, 0.108], [0.036, 0.029, 0.03], "#f7f3ec", { melt: 0.02 }), egg([-0.026, 0.045, 0.108], [0.036, 0.029, 0.03], "#f7f3ec", { melt: 0.02 })], 0.0102, (p, c) => { for (const y of [0.05, 0.085]) c.lerp(stripe, 0.9 * smooth(0.009, 0.004, Math.abs(p.y - y - (Math.abs(p.x) - 0.12) * 0.25)) * smooth(0.112, 0.125, Math.abs(p.x))); c.lerp(white, smooth(0.034, 0.018, p.y) * smooth(0.0, 0.05, p.z)); })));
  const nose = mesh(new THREE.SphereGeometry(0.0115, 14, 10).scale(1.25, 0.8, 0.7), new THREE.MeshStandardMaterial({ color: "#ee7f8e", roughness: 0.4 })); nose.position.set(0, 0.068, 0.139); head.add(nose);
  for (const s of [1, -1]) { const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0135, 0.0026, 6, 16, Math.PI), dark); lip.rotation.z = Math.PI; lip.position.set(s * 0.0135, 0.047, 0.1385); head.add(lip); for (const k of [-1, 0, 1]) { const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.095, 5), shine); hair.position.set(s * 0.112, 0.048 + k * 0.013, 0.104); hair.rotation.set(0, -s * 0.45, Math.PI / 2 + s * k * 0.16); head.add(hair); } }
  const yawn = mesh(new THREE.SphereGeometry(0.02, 16, 12).scale(0.85, 1.15, 0.5), new THREE.MeshStandardMaterial({ color: "#7c2434", roughness: 0.8 })); yawn.position.set(0, 0.026, 0.126); head.add(yawn);
  const eyes = [1, -1].map((s) => { const e = eye(0.0265, gray); e.position.set(s * 0.062, 0.098, 0.108); e.rotation.y = s * 0.4; head.add(e); return e; });
  const ears = [1, -1].map((s) => joint(head, s * 0.108, 0.165, -0.01, mesh(clay([rod([0, -0.02, 0], [s * 0.012, 0.068, 0], 0.042, 0.009, gray, { melt: 0.02 })], 0.0078, (p, c, n) => c.lerp(pink, 0.85 * smooth(0.45, 0.8, n.z) * smooth(0.024, 0.014, Math.abs(p.x - s * 0.004)) * smooth(-0.02, 0, p.y))))));
  const hat = joint(head, 0, 0.158, -0.005, helmet(0.112)), skirt = tutu(); skirt.position.y = 0.2; body.add(skirt);
  const limb = (s, x, y, n, r) => joint(body, s * x, y, 0, mesh(clay([rod([0, 0, 0], [0, -n, 0], r, r * 0.8, gray), egg([0, -n - 0.008, 0.008], [r * 0.95, r * 0.8, r * 1.15], "#f7f3ec", { melt: 0.01 })], 0.0082)));
  const arms = [1, -1].map((s) => limb(s, 0.078, 0.3, 0.125, 0.026)), legs = [1, -1].map((s) => limb(s, 0.055, 0.125, 0.092, 0.034));
  const tail = joint(body, 0, 0.13, -0.09, mesh(clay([[0, 0, 0], [0, 0.0, -0.07], [0, 0.05, -0.12], [0, 0.12, -0.125], [0, 0.17, -0.09]].flatMap((a, i, all) => (i ? [rod(all[i - 1], a, 0.021, 0.02, i % 2 ? gray : "#5f6c80", { melt: 0.012 })] : [])), 0.0082)));
  const loose = tutu(), spare = helmet(0.112); root.add(loose, spare);
  return { root, spin, body, head, eyes, ears, yawn, hat, skirt, arms, legs, tail, loose, spare, middle, high: 0.72 };
}
