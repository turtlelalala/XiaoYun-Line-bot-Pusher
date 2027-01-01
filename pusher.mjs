import { checkRoster } from "./roster.mjs";
import { checkVision, checkWeather, validate } from "./core/src/check.mjs";
import { inMorningWindow, morningBatch } from "./core/src/delivery.mjs";
import { readRemote, configureSchedule } from "./core/src/preferences.mjs";

const env = process.env;
const mode = ["daily", "holidays"].includes(env.PUSH_MODE) ? env.PUSH_MODE : "off";
let step = "workflow configuration";
const recipients = [["owner", env.YOUR_LINE_USER_ID]];
if (env.SECOND_LINE_USER_ID) recipients.push(["guest", env.SECOND_LINE_USER_ID]);

async function current(slot, uid) {
  const pref = await readRemote(env.MORNING_ORIGIN, env.MORNING_KEY, uid);
  if (pref.slot !== slot || pref.mode !== mode || (!pref.paused && !pref.ready))
    throw Error("schedule mismatch");
  return pref;
}

async function weather() {
  step = "live Worker weather card and LINE format check";
  const source = await checkWeather(env);
  console.log("Live Worker weather card passed LINE validation without delivery.", source);
}

async function verify() {
  step = "private roster check";
  const result = await checkRoster(env);
  if (result !== "ok") {
    console.error("Private roster check failed (" + result + "). No schedule was registered.");
    throw Error("roster");
  }
  console.log("Configured IDs match the expected channel profiles.");
  step = "LINE quota, message format and webhook verification";
  const status = await validate(env, { fetch }, env.PROBE === "webhook");
  if (status === "validated-reply-only") console.log("Push quota guard active.");
  step = "signed schedule registration";
  await configureSchedule(env);
  step = "schedule readback";
  for (const [slot, uid] of recipients) await current(slot, uid);
  console.log("Signed schedule readback passed. Validation passed without delivery.");
  if (env.PROBE === "webhook") await weather();
}

async function backup() {
  if (!inMorningWindow(new Date())) {
    console.log("Skipped outside the morning window.");
    return;
  }
  const send = morningBatch(env);
  for (const [slot, uid] of recipients) {
    if (slot === "guest" && mode !== "daily") continue;
    step = "signed preferences";
    const pref = await current(slot, uid);
    if (pref.paused || pref.sent) continue;
    step = "quota check and fallback delivery";
    await send({ slot, uid, city: pref.city, mode }, async () => {
      const latest = await current(slot, uid);
      return !latest.paused && !latest.sent && latest.city === pref.city;
    });
  }
  console.log("Schedule evaluated.");
}

try {
  if (env.GITHUB_REF !== "refs/heads/main") throw Error("unexpected ref");
  if (env.GITHUB_EVENT_NAME === "workflow_dispatch" && env.PROBE === "weather") await weather();
  else if (env.GITHUB_EVENT_NAME === "workflow_dispatch" && env.PROBE === "vision") {
    step = "Sol image, context and LINE reply format check";
    await checkVision(env);
    console.log("Live Sol image and conversation passed. LINE validated two bubbles and a sticker without delivery.");
  }
  else if (env.GITHUB_EVENT_NAME === "workflow_dispatch" && ["validate", "webhook"].includes(env.PROBE))
    await verify();
  else if (env.GITHUB_EVENT_NAME === "schedule" && mode !== "off") await backup();
  else throw Error("not enabled");
} catch (error) {
  // Only static labels and numeric status codes can reach public Actions logs.
  const code = Number.isInteger(error?.status) ? " (HTTP " + error.status + ")" : "";
  console.error("Failed during " + step + code + ".");
  process.exitCode = 1;
}
