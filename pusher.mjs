import { checkRoster } from "./roster.mjs";
import { validate } from "./core/src/check.mjs";
import { morningBatch } from "./core/src/delivery.mjs";
import { readRemote, configureSchedule } from "./core/src/preferences.mjs";

const env = process.env;
const mode = ["daily", "holidays"].includes(env.PUSH_MODE) ? env.PUSH_MODE : "off";
const recipients = [["owner", env.YOUR_LINE_USER_ID]];
if (env.SECOND_LINE_USER_ID) recipients.push(["guest", env.SECOND_LINE_USER_ID]);

async function current(slot, uid) {
  const pref = await readRemote(env.MORNING_ORIGIN, env.MORNING_KEY, uid);
  if (pref.slot !== slot || pref.mode !== mode || (!pref.paused && !pref.ready))
    throw Error("schedule mismatch");
  return pref;
}

async function verify() {
  const result = await checkRoster(env);
  if (result !== "ok") {
    console.error("Private roster check failed (" + result + "). No schedule was registered.");
    throw Error("roster");
  }
  console.log("Configured IDs match the expected channel profiles.");
  const status = await validate(env, { fetch }, env.PROBE === "webhook");
  if (status === "validated-reply-only") console.log("Push quota guard active.");
  await configureSchedule(env);
  for (const [slot, uid] of recipients) await current(slot, uid);
  console.log("Signed schedule readback passed. Validation passed without delivery.");
}

async function backup() {
  const send = morningBatch(env);
  for (const [slot, uid] of recipients) {
    if (slot === "guest" && mode !== "daily") continue;
    const pref = await current(slot, uid);
    if (pref.paused || pref.sent) continue;
    await send({ slot, uid, city: pref.city, mode }, async () => {
      const latest = await current(slot, uid);
      return !latest.paused && !latest.sent && latest.city === pref.city;
    });
  }
  console.log("Schedule evaluated.");
}

try {
  if (env.GITHUB_REF !== "refs/heads/main") throw Error("unexpected ref");
  if (env.GITHUB_EVENT_NAME === "workflow_dispatch" && ["validate", "webhook"].includes(env.PROBE))
    await verify();
  else if (env.GITHUB_EVENT_NAME === "schedule" && mode !== "off") await backup();
  else throw Error("not enabled");
} catch {
  console.error("Check the LINE channel, private recipient settings, signed preference lookup and webhook.");
  process.exitCode = 1;
}
