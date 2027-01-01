import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkAsset, identity, installation, tool } from "../scripts/mini/worker.mjs";
import { measure, ready } from "../scripts/mini/power.mjs";

const disk = () => ({ bavail: 8e6, bsize: 1000 }), ac = () => true;
const volunteer = identity("cedar", null, false), mini = identity("mac-mini", null, true);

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
  assert.match(check, /PATH=\/custom\/bin:/);
  assert.match(check, /--check/);
  assert.doesNotMatch(check, /StartInterval/);
  assert.match(poll, /StartInterval<\/key><integer>600/);
  assert.doesNotMatch(poll, /--check|RunAtLoad/);
  assert.equal(spawnSync("/bin/bash", [script, "bad&name", "512", "/bin/gh", "poll"]).status, 2);
  for (const path of ["relative", "/opt/node&", "/bin:bad", "/bin/$(bad)"]) assert.throws(() => tool(path));
});

test("reject an HTML response or a truncated avatar before requesting sudo", () => {
  assert.throws(() => checkAsset(Buffer.from("<html>not found</html>")));
  const glb = Buffer.alloc(32);
  glb.write("glTF"); glb.writeUInt32LE(2, 4); glb.writeUInt32LE(32, 8);
  checkAsset(glb);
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
  assert.equal(release("save").status, 0);
  assert.equal(existsSync(join(box, "schedule")), false);
  assert.equal(get("state/done.json"), "[1]");
  put("state/done.json", "[1,2]");
  put("start", "second");
  put("left", "offline");
  assert.equal(release("restore").status, 0);
  assert.equal(get("start"), "first");
  assert.equal(get("schedule"), "timer");
  assert.equal(get("state/done.json"), "[1,2]");
  assert.equal(get("left"), "offline");
});
