// Run from a reviewed checkout of main. Nothing from a pull request is installed.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statfsSync, writeFileSync } from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), repo = "william-wei-zhu/opencities";
const box = "/Library/OpenCitiesSpeed", label = "dev.opencities.speed";
const assets = ["a", "clips/idle", "clips/run", "clips/jump"].map((name) => `avatars/${name}.glb`);
const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: here, encoding: "utf8", timeout: 60_000 }).trim();
const api = (path) => JSON.parse(run("gh", "api", "--hostname", "github.com", `repos/${repo}${path}`));

export function tool(path) {
  // Keep executable paths safe for the launchd property list and PATH.
  if (!/^\/[a-zA-Z0-9_./+@-]+$/.test(path)) throw new Error(`Unsupported executable path: ${path}`);
  return path;
}

export function identity(alias, previous, legacy) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(alias ?? "")) throw new Error("Supply a public alias: 1-40 lowercase letters, digits or hyphens");
  if (previous) {
    if (alias !== previous.machine) throw new Error(`Keep this machine's id: ${previous.machine}`);
    const expected = identity(alias, null, previous.role === "standing");
    if (previous.poll !== expected.poll || previous.role !== expected.role || previous.reference !== expected.reference)
      throw new Error("Inconsistent worker settings");
    return expected;
  }

  if (legacy !== (alias === "mac-mini")) throw new Error("mac-mini is reserved for the existing timer");
  return { machine: alias, role: legacy ? "standing" : "volunteer", reference: legacy, poll: legacy };
}

export function installation({ user, group, directory, daemon, legacy, managed }) {
  if (!directory && !user && !group && !daemon) return "new";
  if (directory && user && group) {
    if (managed) return "upgrade";
    if (daemon && legacy) return "legacy";
  }
  throw new Error("Account or install path collision; do not take it over");
}

export function checkAsset(data) {
  if (data.length < 20 || data.toString("ascii", 0, 4) !== "glTF" || data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length)
    throw new Error("Expected a complete binary glTF avatar");
}

function preflight() {
  if (process.platform !== "darwin" || process.getuid() === 0) throw new Error("Run as the signed-in developer on macOS, without sudo");
  const { username, homedir, uid } = userInfo();
  const failures = [];
  function probe(name, read) {
    try {
      const value = read();
      if (!value) throw new Error("not available");
      console.log(`ok   ${name}: ${value}`);
      return value;
    } catch (error) { failures.push(name); console.error(`FAIL ${name}: ${error.message}`); }
  }
  probe("operator", () => /^[a-z_][a-z0-9_-]*$/i.test(username) && username !== "ocspeed" && uid >= 501 && username);
  probe("AC power", () => run("/usr/bin/pmset", "-g", "batt").startsWith("Now drawing from 'AC Power'"));
  probe("Apple silicon", () => /Apple M/.test(run("/usr/sbin/sysctl", "-n", "machdep.cpu.brand_string")));
  probe("8 GB free", () => { const { bavail, bsize } = statfsSync("/Library"); return bavail * bsize >= 8e9; });
  const node = probe(`Node ${process.version} (22+)`, () => Number(process.versions.node.split(".")[0]) >= 22 && tool(realpathSync(process.execPath)));
  const gh = probe("gh 2+", () => /^gh version ([2-9]|\d{2,})\./.test(run("gh", "--version")) && tool(realpathSync(run("/usr/bin/which", "gh"))));
  probe("writer on github.com", () => api("").permissions?.push === true);
  const revision = probe("clean, current main", () => {
    const sha = run("git", "rev-parse", "HEAD");
    return !run("git", "--no-optional-locks", "status", "--porcelain", "--", "..", "../../../package-lock.json") &&
      api("/git/ref/heads/main").object.sha === sha && sha;
  });
  const installed = probe("account and paths", () => {
    const user = /^ocspeed$/m.test(run("/usr/bin/dscl", ".", "-list", "/Users"));
    const group = /^ocspeed$/m.test(run("/usr/bin/dscl", ".", "-list", "/Groups"));
    const daemon = !!lstatSync(`/Library/LaunchDaemons/${label}.plist`, { throwIfNoEntry: false });
    const root = lstatSync(box, { throwIfNoEntry: false });
    if (!root) return installation({ user, group, daemon });
    if (!root.isDirectory() || root.uid !== 0 || root.mode & 0o022 || !user || !group ||
        !["in", "state"].every((file) => { const stat = lstatSync(`${box}/${file}`); return stat.isDirectory() && stat.uid === uid; }) ||
        run("dscl", ".", "-read", "/Users/ocspeed", "UserShell") !== "UserShell: /usr/bin/false" ||
        run("dscl", ".", "-read", "/Users/ocspeed", "NFSHomeDirectory") !== `NFSHomeDirectory: ${box}/home`) return false;
    return installation({ user, group, daemon, directory: true, managed: existsSync(`${box}/worker.json`),
      legacy: existsSync(`${box}/fetch/mini/fetch.mjs`) && existsSync(join(homedir, "opencities/tools")) });
  });
  for (const file of assets) probe(file, () => run("/usr/bin/curl", "-qfsSIL", "--proto", "=https", "--max-time", "20", `https://opencities.dev/${file}`).includes(" 200"));
  if (failures.length) throw new Error(`Not ready: ${failures.join(", ")}`);
  return { node, gh, revision, installed, username };
}

function prepare(dir) {
  const pin = JSON.parse(readFileSync(join(here, "../../../package-lock.json"))).packages["node_modules/playwright-core"];
  const download = (url) => execFileSync("/usr/bin/curl", ["-qfsSL", "--proto", "=https", "--max-time", "120", url], { maxBuffer: 64 << 20 });
  const tar = download(pin.resolved);
  if (`sha512-${createHash("sha512").update(tar).digest("base64")}` !== pin.integrity) throw new Error("Playwright differs from package-lock.json");
  const core = join(dir, "node_modules/playwright-core");
  mkdirSync(core, { recursive: true });
  execFileSync("/usr/bin/tar", ["-xzf", "-", "--strip-components", "1", "-C", core], { input: tar });
  execFileSync(process.execPath, [join(core, "cli.js"), "install", "--only-shell", "chromium"], {
    stdio: "inherit", env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: join(dir, "browsers") },
  });
  mkdirSync(join(dir, "avatars/clips"), { recursive: true });
  for (const file of assets) {
    const data = download(`https://opencities.dev/${file}`);
    checkAsset(data);
    writeFileSync(join(dir, file), data);
  }
}

function admin(...args) {
  execFileSync("/usr/bin/sudo", ["/bin/bash", join(here, "setup.sh"), ...args], { stdio: "inherit" });
}

function main([command, alias, ...rest]) {
  if (rest.length || (alias && command !== "join")) throw new Error("Only join takes an alias");
  if (command === "preflight") return preflight();
  if (command === "status") {
    if (!existsSync(box)) return console.log("Not installed");
    const config = existsSync(`${box}/worker.json`) ? JSON.parse(readFileSync(`${box}/worker.json`)) : null;
    console.log(config ?? "Legacy installation", run("id", "ocspeed"), run("/usr/bin/pmset", "-g", "batt"));
    const lock = join(config?.role === "volunteer" ? `${box}/state` : join(userInfo().homedir, "opencities/tools"), "lock");
    const timer = spawnSync("/bin/launchctl", ["print", `system/${label}`], { encoding: "utf8" });
    if (existsSync(`${box}/offline`)) console.log("Offline");
    else if (!config) console.log(timer.status === 0 ? "Legacy timer loaded" : "Legacy timer stopped");
    else if (!existsSync(`${box}/checked`)) console.log("Not verified");
    else if (!config.poll) console.log("Standby until shared claims are available");
    else console.log(timer.status === 0 ? "Polling" : "Timer not loaded");
    const { bavail, bsize } = statfsSync("/Library");
    console.log(`Lock: ${lock} (${existsSync(lock) ? "busy" : "free"}). ${bavail * bsize < 8e9 ? "Low disk." : "Disk OK."} No shared queue or lease yet.`);
    if (existsSync(`${box}/state/done.json`)) console.log("Last attempted artifact:", JSON.parse(readFileSync(`${box}/state/done.json`)).at(-1) ?? "none");
    if (existsSync(`${box}/state/sent`)) console.log("Last dispatch:", readFileSync(`${box}/state/sent`, "utf8"));
    return;
  }
  if (command === "leave") return admin("leave");
  if (command !== "join") throw new Error("Use preflight | join PUBLIC-ALIAS | status | leave");
  const { node, gh, revision, installed, username } = preflight();
  const old = installed === "upgrade" ? JSON.parse(readFileSync(`${box}/worker.json`)) : null;
  const config = { ...identity(alias, old, installed === "legacy"), revision, operator: username, capabilities: ["automatic", "walk", "night"] };
  const dir = mkdtempSync(join(tmpdir(), "opencities-speed-"));
  try {
    prepare(dir);
    if (run("git", "rev-parse", "HEAD") !== revision || run("git", "--no-optional-locks", "status", "--porcelain", "--", "..", "../../../package-lock.json"))
      throw new Error("The checkout changed during preparation");
    writeFileSync(join(dir, "worker.json"), JSON.stringify(config));
    admin("install", dir, node, gh, config.role);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
