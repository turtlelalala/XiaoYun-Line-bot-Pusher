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
    ids.some((uid) => !/^U[a-f0-9]{32}$/.test(uid || "")) ||
    new Set(ids).size !== ids.length ||
    (env.GUEST_INVITE && (env.SECOND_LINE_USER_ID || !/^\d{6}$/.test(env.GUEST_INVITE))) ||
    expected.length !== ids.length + (env.GUEST_INVITE ? 1 : 0) ||
    expected.some((n) => !n) ||
    new Set(expected).size !== expected.length
  )
    return "configuration";
  for (const [index, uid] of ids.entries()) {
    const res = await fetcher("https://api.line.me/v2/bot/profile/" + uid, {
      method: "GET",
      headers: { Authorization: "Bearer " + env.LINE_CHANNEL_ACCESS_TOKEN },
      redirect: "manual",
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return res.status === 404 ? "profile-unavailable" : "channel-unavailable";
    const profile = await res.json();
    if (
      profile?.userId !== uid ||
      typeof profile?.displayName !== "string" ||
      profile.displayName.trim().normalize("NFC") !== expected[index]
    )
      return "profile-mismatch";
  }
  return "ok";
}
