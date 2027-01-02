// Installed beside the mini picker too. Read GitHub through the caller, never run code from the pull request.
import { createHash } from "node:crypto";
import { mergersOf, pullUrl, REPO, same } from "./clearing.mjs";

const repo = `repos/${REPO}`, sha = /^[a-f0-9]{40}$/;
export const speedDescription = (number, body) => `Speed decision for #${number}: ${createHash("sha256").update(body).digest("hex")}`;

export function core(get, login) {
  const page = get(`${repo}/contents/docs/reviewing.md?ref=main`);
  return mergersOf(Buffer.from(page.content, "base64").toString()).get(login?.toLowerCase()) === "all";
}

export function pinsOf(list) {
  const pins = list.map((s) => {
    const [, n, head] = /^([1-9]\d*)@([a-f0-9]{40})$/.exec(s) ?? [];
    return { number: Number(n), head };
  });
  if (!pins.length || pins.some((p) => !Number.isSafeInteger(p.number)) ||
      new Set(pins.map((p) => p.number)).size !== pins.length || new Set(pins.map((p) => p.head)).size !== pins.length) return null;
  return pins;
}

export function current(get, { number, head }, allowMerged = false) {
  const pull = get(`${repo}/pulls/${number}`);
  return pull.number === number && pull.head?.sha === head && pull.base?.ref === "main" &&
    (pull.state === "open" || (allowMerged && pull.merged === true));
}

export function onMain(get, base) {
  return sha.test(base) && get(`${repo}/compare/${base}...main?per_page=1`).merge_base_commit?.sha === base;
}

export const reason = (text) => !!text?.trim() && !/[\p{Cc}\p{Bidi_Control}\u2028\u2029]/u.test(text);

// A status is per commit, not per pull request. Bind it to a specific public comment there and to its unedited contents.
function record(get, { number, head }) {
  const status = get(`${repo}/commits/${head}/statuses?per_page=100`).find((s) => s.context === "speed");
  if (status?.state !== "success" || status.creator?.type !== "User" || !status.creator.login) return null;
  const url = status.target_url, id = /#issuecomment-([1-9]\d*)$/.exec(url)?.[1];
  if (!id || url !== `${pullUrl(number)}#issuecomment-${id}`) return null;
  const comment = get(`${repo}/issues/comments/${id}`);
  if (comment.html_url !== url || comment.user?.type !== "User" || !same(comment.user.login, status.creator.login) ||
      typeof comment.body !== "string" || status.description !== speedDescription(number, comment.body)) return null;
  return { login: status.creator.login, url, body: comment.body };
}

/** Null is no exception. An API error must not be mistaken for permission to skip a test. */
export function verifiedSpeed({ number, head, get }) {
  if (!Number.isSafeInteger(number) || number < 1 || !sha.test(head)) return null;
  const own = record(get, { number, head });
  if (!own || !core(get, own.login) || !current(get, { number, head })) return null;
  const { login, url, body } = own, waiver = `Speed test waived for #${number}@${head}.\n\nReason: `;
  if (body.startsWith(waiver) && reason(body.slice(waiver.length))) return { kind: "waived", login, url };
  const [, base, list, note] = /^Timed together on main ([a-f0-9]{40}): #([^\n]+)\.\n\nNumbers: ([\s\S]+)$/.exec(body) ?? [];
  const pins = list && pinsOf(list.split(", #"));
  if (!pins || pins.length < 2 || !note.trim() || !pins.some((p) => p.number === number && p.head === head) || !onMain(get, base)) return null;
  // A train may already have merged a member. A replacement head or a partial set of marks invalidates the whole comparison.
  for (const pin of pins) {
    if (pin.number === number) continue;
    const other = record(get, pin);
    if (other?.body !== body || !same(other.login, login) || !current(get, pin, true)) return null;
  }
  return { kind: "together", login, url };
}
