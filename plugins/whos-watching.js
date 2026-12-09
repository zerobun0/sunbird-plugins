// @description While you stream: /watching lists who is watching, with an alert when someone joins or leaves (port of Equicord's WhosWatching)
// @version 1.0.0
// @author zerobun
// @permissions gateway discord

const settings = phoenix.settings.define({
  alerts: { type: "switch", title: "Alert when viewers join or leave", default: true },
});

const sigs = ["streamCreate", "streamUpdate", "STREAM_CREATE", "STREAM_UPDATE"].map((n) => phoenix.gateway[n]).filter(Boolean);
const delSig = phoenix.gateway.streamDelete ?? phoenix.gateway.STREAM_DELETE;
let viewers = [];
let myId = null;
const names = new Map();
phoenix.discord.me().then((u) => { myId = u?.id ?? null; }).catch(() => {});

async function nameOf(id) {
  if (names.has(id)) return names.get(id);
  const res = await phoenix.discord.get(`/users/${id}`);
  const u = res.ok ? res.json() : null;
  const n = u?.global_name || u?.username || id;
  names.set(id, n);
  return n;
}

// Stream keys end with the streamer's id: "guild:<g>:<c>:<user>" or "call:<c>:<user>".
const isMine = (key) => !!myId && typeof key === "string" && key.endsWith(`:${myId}`);

for (const sig of sigs) {
  phoenix.on(sig, async (p) => {
    if (!isMine(p?.stream_key) || !Array.isArray(p.viewer_ids)) return;
    const next = p.viewer_ids.filter((id) => id !== myId);
    if (settings.alerts) {
      for (const id of next.filter((v) => !viewers.includes(v))) phoenix.ui.notify({ title: "Watching your stream", body: await nameOf(id) });
      for (const id of viewers.filter((v) => !next.includes(v))) phoenix.ui.notify({ title: "Stopped watching", body: await nameOf(id), durationMs: 3000 });
    }
    viewers = next;
  });
}
if (delSig) phoenix.on(delSig, (p) => { if (isMine(p?.stream_key)) viewers = []; });
if (!sigs.length) phoenix.log.warn("STREAM_CREATE/UPDATE are not in this Phoenix build; WhosWatching stays idle");

phoenix.commands.register({
  name: "watching",
  description: "Who is watching your stream",
  execute(_args, ctx) {
    if (!sigs.length) { ctx.reply("This Phoenix build doesn't report stream viewers to plugins."); return; }
    if (!viewers.length) { ctx.reply("Nobody is watching (or you aren't streaming)."); return; }
    return Promise.all(viewers.map(nameOf)).then((n) => ctx.reply(`Watching (${n.length}): ${n.join(", ")}`));
  },
});
