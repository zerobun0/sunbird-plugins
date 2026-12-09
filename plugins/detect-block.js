// @description Shows on a profile (and in the user menu on desktop) whether that person has blocked you: Discord returns no profile to people they block (port of IllegalCord's DetectBlock)
// @version 1.0.0
// @author zerobun
// @permissions discord

const cache = new Map(); // userId -> { state, at }
const TTL = { blocked: 5 * 60e3, clear: 2 * 60e3, unknown: 30e3 };

async function check(userId) {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < TTL[hit.state]) return hit.state;
  let state = "unknown";
  try {
    const res = await phoenix.discord.get(`/users/${userId}/profile?with_mutual_guilds=false&with_mutual_friends_count=false`);
    if (res.ok) state = res.json()?.user_profile == null ? "blocked" : "clear";
  } catch {}
  cache.set(userId, { state, at: Date.now() });
  return state;
}

phoenix.ui.addProfileSection({
  title: "Block check",
  async render(ctx) {
    if (!ctx.userId || ctx.userId === ctx.currentUserId) return null;
    const state = await check(ctx.userId);
    if (state === "blocked") return { text: "This person has blocked you", color: 0xffed4245 };
    return null;
  },
});

phoenix.ui.addMenuAction?.({
  target: "user",
  label: "Check if blocked",
  onPress(ctx) {
    check(ctx.userId ?? ctx.id).then((state) => {
      phoenix.ui.toast(state === "blocked" ? "They have blocked you" : state === "clear" ? "Not blocked" : "Couldn't tell (try again)");
    });
  },
});
