import { profile, validUid } from "./core/src/line-api.mjs";
// On a manual verification compare an independent, private, ordered list of display
// names with the channel's profile API. Delivery is always addressed by stable ID.
export async function checkRoster(env, fetcher = fetch) {
  const ids = [env.YOUR_LINE_USER_ID];
  if (env.SECOND_LINE_USER_ID) ids.push(env.SECOND_LINE_USER_ID);
  const expected = (env.ROSTER_CHECK || "")
    .trim()
    .split(/\r?\n/)
    .map((n) => n.trim().normalize("NFC"));
  if (
    !env.LINE_CHANNEL_ACCESS_TOKEN ||
    ids.some((uid) => !validUid(uid)) ||
    new Set(ids).size !== ids.length ||
    (env.GUEST_INVITE && (env.SECOND_LINE_USER_ID || !/^\d{6}$/.test(env.GUEST_INVITE))) ||
    expected.length !== ids.length + (env.GUEST_INVITE ? 1 : 0) ||
    expected.some((n) => !n) ||
    new Set(expected).size !== expected.length
  )
    return "configuration";
  for (const [index, uid] of ids.entries()) {
    try {
      if ((await profile(env, fetcher, uid)) !== expected[index]) return "profile-mismatch";
    } catch (error) {
      return error.status === 404 ? "profile-unavailable" : "channel-unavailable";
    }
  }
  return "ok";
}
