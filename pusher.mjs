import { readFileSync } from "node:fs";
import { validate } from "./core/src/check.mjs";
import { run } from "./core/src/digest.mjs";

const config = JSON.parse(readFileSync(new URL("./config.json", import.meta.url), "utf8"));
const env = { ...process.env, CAT_BIRTHDAY: config.birth_date };
try {
  if (env.ACTION === "verify") {
    await validate(env, { fetch }, env.PROBE === "webhook");
    console.log("Validation passed. No recipient message was sent.");
  } else if (env.GITHUB_EVENT_NAME === "schedule" && env.GITHUB_REF === "refs/heads/main") {
    const status = await run(env);
    if (status === "missing-settings") throw new Error("missing settings");
    console.log("Schedule evaluated.");
  } else {
    console.log("No scheduled action.");
  }
} catch {
  console.error("Check the LINE channel, recipient secret, message format and webhook configuration privately.");
  process.exitCode = 1;
}
