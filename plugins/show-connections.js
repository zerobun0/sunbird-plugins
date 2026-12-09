// @description Lists a person's connected accounts (Steam, Spotify, GitHub...) on their profile (port of Vencord's ShowConnections)
// @version 1.0.0
// @author zerobun
// @permissions discord

const names = {
  battlenet: "Battle.net", bluesky: "Bluesky", crunchyroll: "Crunchyroll", domain: "Domain", ebay: "eBay",
  epicgames: "Epic Games", facebook: "Facebook", github: "GitHub", instagram: "Instagram", leagueoflegends: "League",
  paypal: "PayPal", playstation: "PlayStation", reddit: "Reddit", riotgames: "Riot", roblox: "Roblox",
  spotify: "Spotify", skype: "Skype", steam: "Steam", tiktok: "TikTok", twitch: "Twitch", twitter: "X",
  xbox: "Xbox", youtube: "YouTube", mastodon: "Mastodon",
};
const cache = new Map();

async function connections(userId) {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < 5 * 60e3) return hit.list;
  const res = await phoenix.discord.get(`/users/${userId}/profile?with_mutual_guilds=false`);
  const list = res.ok ? res.json()?.connected_accounts ?? [] : [];
  cache.set(userId, { list, at: Date.now() });
  return list;
}

phoenix.ui.addProfileSection({
  title: "Connections",
  async render(ctx) {
    if (!ctx.userId) return null;
    const list = await connections(ctx.userId);
    if (!list.length) return null;
    return list.map((c) => `${names[c.type] ?? c.type}: ${c.name}${c.verified ? " ✓" : ""}`).join("\n");
  },
});
