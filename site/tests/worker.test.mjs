import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkAsset, drift, identity, installation, timerStatus } from "../scripts/mini/worker.mjs";
import { tool } from "../scripts/mini/github.mjs";
import { bundle, sha256 } from "../scripts/mini/bundle.mjs";
import { another, recordTurn, retry } from "../scripts/mini/fetch.mjs";
import { measure, ready } from "../scripts/mini/power.mjs";

const disk = () => ({ bavail: 8e6, bsize: 1000 }), ac = () => true;
const volunteer = identity("cedar", null, false), mini = identity("mac-mini", null, true);
const setup = fileURLToPath(new URL("../scripts/mini/setup.sh", import.meta.url));
const helpers = fileURLToPath(new URL("../scripts/mini/release.sh", import.meta.url));
function fixture(code, ...args) {
  return spawnSync("/bin/bash", ["-euc", `source "$1"; source "$2"; shift 2; ${code}`, "fixture", setup, helpers, ...args], { encoding: "utf8" });
}

test("the archive pins the reviewed programs and does not depend on working files after packaging", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "worker-bundle-")), revision = "a".repeat(40);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { digest, blobs, bootstrap } = bundle(dir, revision, (sha, file) => {
    assert.equal(sha, revision);
    return Buffer.from(file === "package-lock.json" ? '{"packages":{"node_modules/playwright-core":{"integrity":"pin"}}}' : file);
  });
  const archive = readFileSync(join(dir, "worker.tar"));
  assert.equal(digest, sha256(archive));
  writeFileSync(join(dir, "mini/bootstrap.sh"), "changed");
  assert.equal(bootstrap.toString(), "site/scripts/mini/bootstrap.sh");
  const unpack = join(dir, "unpacked");
  mkdirSync(unpack);
  execFileSync("tar", ["-xf", join(dir, "worker.tar")], { cwd: unpack });
  assert.equal(readFileSync(join(unpack, "revision"), "utf8").trim(), revision);
  for (const path of ["mini/setup.sh", "mini/bootstrap.sh", "mini/github.mjs", "frames.mjs", "mini/run.mjs"]) {
    assert.ok(blobs[`site/scripts/${path}`]);
    assert.equal(readFileSync(join(unpack, path), "utf8"), `site/scripts/${path}`);
  }
  archive[0] ^= 1;
  assert.notEqual(sha256(archive), digest);
});

test("account accepts the native hidden attribute and a missing authority, not a login or an unrelated system user", () => {
  const check = (hidden, auth, home = "/Library/OpenCitiesSpeed/home", shell = "/usr/bin/false") => fixture(`
    hiddenField=$1; authField=$2; homeField=$3; shellField=$4
    id() { case "$1" in -gn) echo ocspeed ;; *) echo 478 ;; esac; }
    dscl() {
      case "$4" in
        IsHidden) echo "$hiddenField" ;;
        AuthenticationAuthority) echo "$authField" ;;
        NFSHomeDirectory) echo "NFSHomeDirectory: $homeField" ;;
        UserShell) echo "UserShell: $shellField" ;;
        Password) echo "Password: *" ;;
        GroupMembership) return 0 ;;
        *) [[ $2 == -search ]] ;;
      esac
    }
    account`, hidden, auth, home, shell).status;
  const native = "dsAttrTypeNative:IsHidden: 1", absent = "No such key: AuthenticationAuthority";
  assert.equal(check(native, absent), 0);
  assert.equal(check("IsHidden: 1", absent), 0);
  assert.notEqual(check("No such key: IsHidden", "AuthenticationAuthority: ;ShadowHash;", "/Users/operator", "/bin/zsh"), 0);
  assert.notEqual(check(native, "AuthenticationAuthority: ;ShadowHash;"), 0);
  assert.notEqual(check("No such key: IsHidden", absent, "/var/empty"), 0);
  assert.notEqual(check(native, ""), 0);
});

test("stage and smoke the pinned binary before waiting for the lock, draining or replacing", () => {
  const plan = (kind) => execFileSync("/bin/bash", [setup, "dry-run", kind], { encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(plan("upgrade"), ["stage_files", "inspect_install", "provision", "smoke_node", "take_lock", "drain", "replace", "probe", "finish"]);
  assert.ok(!plan("new").includes("drain"));
  const smoke = (version, arch) => fixture(`
    version=$1; arch=$2
    binary() { if [[ $1 == --version ]]; then echo "$version"; else [[ $1 == -e ]]; echo "$arch"; fi; }
    smoke binary`, version, arch).status;
  assert.equal(smoke("v22.22.0", "arm64"), 0);
  assert.notEqual(smoke("v22.22.0", ""), 0);
  assert.notEqual(smoke("v22.21.0", "arm64"), 0);
});

test("drain waits for an active turn but ignores lingering system helpers", (t) => {
  const box = mkdtempSync(join(tmpdir(), "worker-drain-"));
  t.after(() => rmSync(box, { recursive: true, force: true }));
  const drain = (processes) => fixture(`
    BOX=$1; PLIST=$BOX/plist; processes=$2
    id() { echo 478; }
    ps() { echo "$processes"; }
    launchctl() {
      if [[ $1 == bootout ]]; then [[ -f $BOX/waited ]]; touch "$BOX/stopped"; return; fi
      [[ ! -f $BOX/stopped ]] || return 1
      if [[ ! -f $BOX/waited ]]; then echo " pid = 123"; fi
    }
    sleep() { touch "$BOX/waited"; }
    drain`, box, processes);
  assert.equal(drain("/usr/sbin/distnoted\n/usr/sbin/cfprefsd").status, 0);
  assert.ok(existsSync(join(box, "stopped")));
  assert.notEqual(drain("/Library/OpenCitiesSpeed/node").status, 0);
});

test("interrupted account creation accepts only a missing or matching id", () => {
  for (const field of ["UniqueID", "PrimaryGroupID"]) {
    const matches = (value) => fixture('partial_id "$1" "$2" 478', value, field).status === 0;
    assert.ok(matches(`No such key: ${field}`));
    assert.ok(matches(`${field}: 478`));
    assert.ok(!matches(`${field}: 501`));
    assert.ok(!matches(""));
  }
});

test("interrupted timings consume a start and the third stays done", () => {
  const state = { "starts.json": {}, "done.json": [8] };
  for (let attempt = 1; attempt <= 3; attempt++) {
    const start = another(state["starts.json"], 9), done = state["done.json"];
    state["starts.json"] = start.starts;
    state["done.json"] = [...done, 9];
    retry(start, done, (key, value) => { state[key] = value; });
    assert.equal(state["starts.json"][9], attempt);
    assert.deepEqual(state["done.json"], attempt === 3 ? [8, 9] : [8]);
  }
});

test("only an existing installation with its own timer can migrate to polling", () => {
  const installed = { user: true, group: true, directory: true };
  assert.equal(installation({}), "new");
  for (const partial of [{ user: true }, { group: true }, { daemon: true }, { directory: true }, installed, { ...installed, legacy: true }])
    assert.throws(() => installation(partial), /collision/);
  assert.equal(installation({ ...installed, legacy: true, daemon: true }), "legacy");
  assert.equal(installation({ ...installed, managed: true }), "upgrade");
  assert.throws(() => identity("mac-mini", null, false), /reserved/);
  assert.throws(() => identity("cedar", null, true), /reserved/);
  assert.throws(() => identity("elm", volunteer, false), /Keep/);
  assert.throws(() => identity("cedar", { ...volunteer, poll: true }, false), /Inconsistent/);
  assert.deepEqual(identity("mac-mini", mini, false), mini);
  assert.equal(volunteer.reference, false);
  assert.equal(ready(volunteer, false, ac, disk), false);
  assert.equal(ready({ ...volunteer, poll: true }, false, ac, disk), false);
  assert.equal(ready(mini, false, ac, disk), true);
  assert.equal(ready(mini, true, ac, disk), false);
  assert.equal(ready(mini, false, () => false, disk), false);
  assert.equal(ready(mini, false, ac, () => ({ bavail: 7999999, bsize: 1000 })), false);
});

test("a battery transition stops the current timing and discards its result, even after reconnecting", async () => {
  assert.equal(await measure(assert.fail, assert.fail, () => false), null);
  const idle = () => () => {};
  assert.equal(await measure(() => 42, assert.fail, ac, idle), 42);
  let finish, cancelled = false;
  const result = await measure(() => new Promise((resolve) => { finish = resolve; }), () => finish(42), ac, (interrupt) => {
    queueMicrotask(interrupt);
    return () => { cancelled = true; };
  });
  assert.equal(result, null);
  assert.equal(cancelled, true);
});

test("the check runs once in the discovered operator session, without installing a schedule", () => {
  const script = fileURLToPath(new URL("../scripts/mini/timer.sh", import.meta.url));
  const render = (mode) => execFileSync("/bin/bash", [script, "developer", "512", tool("/custom/bin/gh"), mode], { encoding: "utf8" });
  const check = render("check"), poll = render("poll");
  assert.match(check, /asuser<\/string><string>512/);
  assert.match(check, /<string>developer<\/string>/);
  assert.match(check, /OC_GH=\/custom\/bin\/gh/);
  assert.match(check, /--check/);
  assert.doesNotMatch(check, /StartInterval/);
  assert.match(poll, /StartInterval<\/key><integer>600/);
  assert.doesNotMatch(poll, /--check|RunAtLoad/);
  assert.equal(spawnSync("/bin/bash", [script, "bad&name", "512", "/bin/gh", "poll"]).status, 2);
  for (const path of ["relative", "/opt/node&", "/bin:bad", "/bin/$(bad)"]) assert.throws(() => tool(path));
  assert.equal(tool("/Users/me/Library/Caches/app/gh\n/opt/homebrew/bin/gh"), "/opt/homebrew/bin/gh");
  for (const path of ["/tmp/bin/gh", "/private/var/folders/a/b/gh", "/opt/homebrew/Cellar/gh/2.98/bin/gh"]) assert.throws(() => tool(path));
  assert.match(timerStatus({ status: 0, stdout: "last exit code = 127" }), /failed/);
  assert.match(timerStatus({ status: 0, stdout: "last exit code = 0" }), /Polling/);
});

test("reject an HTML response or a truncated avatar before requesting sudo", () => {
  assert.throws(() => checkAsset(Buffer.from("<html>not found</html>")));
  const glb = Buffer.alloc(32);
  glb.write("glTF"); glb.writeUInt32LE(2, 4); glb.writeUInt32LE(32, 8);
  const expected = createHash("sha256").update(glb).digest("hex");
  checkAsset(glb, expected);
  glb[30] = 1;
  assert.throws(() => checkAsset(glb, expected), /differs/);
  assert.throws(() => checkAsset(glb.subarray(0, 30)));
});

test("backup finishes before replacement; rollback keeps new history and an explicit leave", (t) => {
  const box = mkdtempSync(join(tmpdir(), "worker-release-"));
  t.after(() => rmSync(box, { recursive: true, force: true }));
  const script = fileURLToPath(new URL("../scripts/mini/release.sh", import.meta.url));
  const release = (operation) => spawnSync("/bin/bash", ["-euc", 'source "$1"; BOX=$2; PLIST=$BOX/schedule; "$3"', "test", script, box, operation]);
  const put = (file, data) => writeFileSync(join(box, file), data);
  const get = (file) => readFileSync(join(box, file), "utf8");
  mkdirSync(join(box, "state"));
  put("state/done.json", "[1]");
  put("start", "first");
  put("schedule", "timer");
  assert.notEqual(release("restore").status, 0);
  assert.equal(get("start"), "first");
  assert.equal(release("backup").status, 0);
  assert.equal(release("clear_release").status, 0);
  assert.equal(existsSync(join(box, "schedule")), false);
  assert.equal(get("state/done.json"), "[1]");
  put("state/done.json", "[1,2]");
  put("start", "second");
  put("checked", "");
  assert.equal(release("backup").status, 0);
  assert.equal(release("clear_release").status, 0);
  put("start", "third");
  put("left", "offline");
  assert.equal(release("restore").status, 0);
  assert.equal(get("start"), "first");
  assert.equal(get("schedule"), "timer");
  assert.equal(get("state/done.json"), "[1,2]");
  assert.equal(get("left"), "offline");
});

test("status distinguishes unrelated main commits from worker, harness or browser changes", () => {
  const config = { revision: "before", blobs: { "site/scripts/frames.mjs": "one", "site/scripts/mini/run.mjs": "two" }, playwright: "pin" };
  const compare = (frame, run, integrity) => drift(config, (path) => {
    if (path === "git/ref/heads/main") return { object: { sha: "after" } };
    assert.ok(path.endsWith("?ref=after"));
    if (path.includes("package-lock")) return { content: Buffer.from(JSON.stringify({ packages: { "node_modules/playwright-core": { integrity } } })).toString("base64") };
    return path.includes("/mini") ? [{ path: "site/scripts/mini/run.mjs", sha: run }] : [{ path: "site/scripts/frames.mjs", sha: frame }];
  });
  assert.deepEqual(compare("one", "two", "pin"), { main: "after", changed: false });
  assert.ok(compare("other", "two", "pin").changed);
  assert.ok(compare("one", undefined, "pin").changed);
  assert.ok(compare("one", "two", "new").changed);
});

test("a failed turn is recorded without replacing the error or exposing its details", async () => {
  const states = [], save = (record) => states.push(record.result);
  await recordTurn(() => "Sent", save);
  await assert.rejects(recordTurn(() => { throw new Error("private"); }, save), /private/);
  assert.deepEqual(states, ["Running", "Sent", "Running", "Failed; inspect log.txt"]);
});
