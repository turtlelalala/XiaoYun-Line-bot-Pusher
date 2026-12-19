import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRoster } from "../roster.mjs";
const ids = ["U" + "a".repeat(32), "U" + "b".repeat(32)];
const names = ["first", "second"];
const env = {
  YOUR_LINE_USER_ID: ids[0],
  SECOND_LINE_USER_ID: ids[1],
  LINE_CHANNEL_ACCESS_TOKEN: "test",
  ROSTER_CHECK: names.join("\n"),
};
function lookup(url, options) {
  assert.equal(options.method, "GET");
  assert.equal(options.redirect, "manual");
  const userId = url.split("/").pop();
  assert.ok(ids.includes(userId));
  return Response.json({ userId, displayName: names[ids.indexOf(userId)] });
}
test("verify strictly matches both profiles without sending a message", async () => {
  assert.equal(await checkRoster(env, lookup), "ok");
  assert.equal(await checkRoster({ ...env, SECOND_LINE_USER_ID: "", ROSTER_CHECK: names[0] }, lookup), "ok");
  assert.equal(await checkRoster({ ...env, SECOND_LINE_USER_ID: ids[0] }, lookup), "configuration");
  assert.equal(await checkRoster({ ...env, ROSTER_CHECK: "second\nfirst" }, lookup), "profile-mismatch");
  assert.equal(await checkRoster({ ...env, ROSTER_CHECK: "first" }, lookup), "configuration");
  assert.equal(await checkRoster({ ...env, SECOND_LINE_USER_ID: "placeholder" }, lookup), "configuration");
  assert.equal(
    await checkRoster(env, () => new Response("private body", { status: 404 })),
    "profile-unavailable",
  );
  assert.equal(
    await checkRoster(env, () => Response.json({ userId: ids[1], displayName: names[0] })),
    "profile-mismatch",
  );
});
test("invitation mode validates the owner, never guesses a recipient, and excludes direct enrolment", async () => {
  const opts = { ...env, SECOND_LINE_USER_ID: "", GUEST_INVITE: "123456" };
  const calls = [];
  assert.equal(
    await checkRoster(opts, (u, o) => {
      calls.push(u);
      return lookup(u, o);
    }),
    "ok",
  );
  assert.equal(calls.length, 1);
  assert.equal(await checkRoster({ ...opts, GUEST_INVITE: "12345" }, lookup), "configuration");
  assert.equal(await checkRoster({ ...env, GUEST_INVITE: "123456" }, lookup), "configuration");
  assert.equal(await checkRoster({ ...opts, ROSTER_CHECK: "first" }, lookup), "configuration");
  assert.equal(await checkRoster({ ...opts, ROSTER_CHECK: "first\nfirst" }, lookup), "configuration");
});
