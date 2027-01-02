import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pullUrl, REPO } from "../scripts/clearing.mjs";
import { verifiedSpeed } from "../scripts/speed-mark.mjs";
import { speedOk } from "../scripts/speed-ok.mjs";

const head = "a".repeat(40), second = "b".repeat(40), base = "c".repeat(40);
const waive = [`1@${head}`, "--waive", "Only the tooltip changed."];
const page = "## Who can merge\n\n| **One** (`one`) | Everything. |\n| **Two** (`two`) | Cities and parks |";

function github(login = "One") {
  const user = { type: "User", login }, writes = [], data = {
    "contents/docs/reviewing.md?ref=main": { content: Buffer.from(page).toString("base64") },
    [`compare/${base}...main?per_page=1`]: { merge_base_commit: { sha: base } },
    "pulls?state=open&per_page=100&page=1": [],
  };
  for (const [number, sha] of [[1, head], [2, second]]) {
    data[`pulls/${number}`] = { number, state: "open", head: { sha }, base: { ref: "main" } };
    data[`commits/${sha}/statuses?per_page=100`] = [];
  }
  function api(path, value) {
    if (path === "user") return user;
    assert.ok(path.startsWith(`repos/${REPO}/`));
    const key = path.slice(`repos/${REPO}/`.length);
    if (!value) {
      assert.ok(key in data, key);
      return data[key];
    }
    writes.push(key);
    const [, n] = /^issues\/(\d+)\/comments$/.exec(key) ?? [];
    if (n) return data[`issues/comments/${n}`] = { id: Number(n), user, ...value, html_url: `${pullUrl(n)}#issuecomment-${n}` };
    assert.equal(value.context, "speed");
    data[`commits/${key.split("/")[1]}/statuses?per_page=100`].unshift({ ...value, creator: user });
    return value;
  }
  return { data, writes, api, verify: () => verifiedSpeed({ number: 1, head, get: api }), statuses: data[`commits/${head}/statuses?per_page=100`] };
}

test("only Everything on upstream main can waive, with a reason and a distinct, current, full head", () => {
  for (const login of ["two", "unknown"]) {
    const { api, writes } = github(login);
    assert.throws(() => speedOk(waive, api), /Everything/);
    assert.deepEqual(writes, []);
  }
  const { api, data, writes } = github();
  for (const args of [["1", "--waive", "ok"], [`1@${head}`, "--waive", " "], [`1@${head}`, "--waive", "one\ntwo"], [`1@${second}`, "--waive", "wrong head"], [...waive, "--check"]]) {
    assert.throws(() => speedOk(args, api));
  }
  data["pulls?state=open&per_page=100&page=1"].push({ number: 3, head: { sha: head } });
  assert.throws(() => speedOk(waive, api), /same commit/);
  assert.deepEqual(writes, []);
});

test("check binds the newest status to the core user, this PR, the unedited comment and the exact head", () => {
  for (const change of [
    ({ statuses }) => { statuses[0].creator = { type: "Bot", login: "One" }; },
    ({ statuses, data }) => { statuses[0].creator = data["issues/comments/1"].user = { type: "User", login: "two" }; },
    ({ statuses }) => { statuses[0].target_url = `${pullUrl(2)}#issuecomment-1`; },
    ({ statuses }) => { statuses.unshift({ context: "speed", state: "failure" }); },
    ({ data }) => { data["issues/comments/1"].body += " changed"; },
    ({ data }) => { data["pulls/1"].head.sha = second; },
    ({ data }) => { data["pulls/1"].base.ref = "other"; },
  ]) {
    const gh = github();
    speedOk(waive, gh.api);
    assert.match(speedOk([waive[0], "--check"], gh.api), /waived by One/);
    assert.equal(gh.writes.length, 2);
    change(gh);
    assert.equal(gh.verify(), null);
  }
});

test("a joint test requires a main base, numbers, and matching marks on every pinned member, even after one merges", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "speed-")), file = join(dir, "note");
  t.after(() => rmSync(dir, { recursive: true }));
  const args = ["--together", `1@${head}`, `2@${second}`, "--on", base, "--note", file];
  const { api, data, verify, writes } = github(), other = data["pulls/2"], comparison = data[`compare/${base}...main?per_page=1`];
  writeFileSync(file, " ");
  assert.throws(() => speedOk(args, api), /numbers/);
  writeFileSync(file, "Paris: 1.3 s\nLondon: 1.1 s");
  comparison.merge_base_commit.sha = head;
  assert.throws(() => speedOk(args, api));
  comparison.merge_base_commit.sha = base;
  other.head.sha = base;
  assert.throws(() => speedOk(args, api), /isn't open/);
  assert.deepEqual(writes, []);
  other.head.sha = second;
  speedOk(args, api);
  assert.equal(verify().kind, "together");
  other.head.sha = base;
  assert.equal(verify(), null);
  Object.assign(other, { state: "closed", merged: true, head: { sha: second } });
  assert.equal(verify().kind, "together");
  data[`commits/${second}/statuses?per_page=100`].pop();
  assert.equal(verify(), null);
});

test("a push during posting never marks the new version or reports success", () => {
  const { api, data, writes } = github();
  assert.throws(() => speedOk(waive, (path, value) => {
    const answer = api(path, value);
    if (value?.body) data["pulls/1"].head.sha = second;
    return answer;
  }), /Comments confirmed: #1/);
  assert.deepEqual(writes, ["issues/1/comments"]);
});
