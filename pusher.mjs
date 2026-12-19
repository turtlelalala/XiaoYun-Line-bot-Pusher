import { readFileSync } from "node:fs";
import { checkRoster } from "./roster.mjs";
import { validate } from "./core/src/check.mjs";
import { run } from "./core/src/digest.mjs";
import { readRemote, configureSchedule } from "./core/src/preferences.mjs";

const config = JSON.parse(readFileSync(new URL("./config.json", import.meta.url), "utf8"));
const env = { ...process.env, CAT_BIRTHDAY: config.birth_date };

async function sendOrVerify(uid, guest) {
  if (!/^U[a-f0-9]{32}$/i.test(uid || "")) throw Error("recipient");
  const settings = { ...env, YOUR_LINE_USER_ID: uid, WEATHER_ONLY: guest };
  if (env.ACTION === "verify") {
    await validate(settings, { fetch }, env.PROBE === "webhook" && !guest);
    const pref = await readRemote(env.MORNING_ORIGIN, env.MORNING_KEY, uid);
    if (typeof pref.paused !== "boolean") throw Error("preferences");
    return;
  }
  if (
    env.GITHUB_EVENT_NAME !== "schedule" ||
    env.GITHUB_REF !== "refs/heads/main" ||
    env.ACTION !== "scheduled" ||
    (guest && env.PUSH_MODE !== "daily")
  )
    return;
  const pref = await readRemote(env.MORNING_ORIGIN, env.MORNING_KEY, uid);
  if (pref.slot !== (guest ? "guest" : "owner") || pref.mode !== env.PUSH_MODE)
    throw Error("unverified recipient");
  if (pref.paused || pref.sent) return;
  const result = await run(
    { ...settings, CITY: pref.city },
    {
      fetch,
      canSend: async () => {
        const current = await readRemote(env.MORNING_ORIGIN, env.MORNING_KEY, uid);
        return (
          current.slot === pref.slot &&
          current.mode === pref.mode &&
          !current.paused &&
          !current.sent &&
          current.city === pref.city
        );
      },
    },
  );
  if (result === "missing-settings") throw Error("missing settings");
}

try {
  if (env.ACTION === "verify") {
    const result = await checkRoster(env);
    if (result !== "ok") {
      console.error("Private roster check failed (" + result + "). No schedule was registered.");
      throw Error("roster");
    }
    console.log("Configured IDs match the expected channel profiles.");
  }
  await sendOrVerify(env.YOUR_LINE_USER_ID, false);
  const guest = env.SECOND_LINE_USER_ID;
  if (guest && guest !== env.YOUR_LINE_USER_ID) await sendOrVerify(guest, true);
  if (env.ACTION === "verify") {
    await configureSchedule(env);
    for (const [slot, uid] of [
      ["owner", env.YOUR_LINE_USER_ID],
      ["guest", guest],
    ]) {
      if (!uid) continue;
      const pref = await readRemote(env.MORNING_ORIGIN, env.MORNING_KEY, uid);
      const mode = ["daily", "holidays"].includes(env.PUSH_MODE) ? env.PUSH_MODE : "off";
      if (pref.slot !== slot || pref.mode !== mode || (!pref.paused && !pref.ready))
        throw Error("schedule readback");
    }
    console.log("Signed schedule readback passed.");
  }
  console.log(env.ACTION === "verify" ? "Validation passed without delivery." : "Schedule evaluated.");
} catch {
  console.error("Check the LINE channel, private recipient settings, signed preference lookup and webhook.");
  process.exitCode = 1;
}
