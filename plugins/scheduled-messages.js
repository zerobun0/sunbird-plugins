// @description /schedule 10m your text sends it later (s, m, h, d). Kept across restarts; sends while Discord is open (port of IllegalCord's ScheduledMessages)
// @version 1.0.0
// @author zerobun
// @permissions discord

const KEY = "queue";
const units = { s: 1e3, m: 60e3, h: 3600e3, d: 86400e3 };

function load() {
  const q = phoenix.storage.get(KEY);
  return Array.isArray(q) ? q : [];
}
function save(q) { phoenix.storage.set(KEY, q); }

let running = true;
phoenix.onUnload(() => { running = false; });

phoenix.commands.register({
  name: "schedule",
  description: "Send a message later: /schedule 1h30m text",
  execute(args, ctx) {
    const m = args.trim().match(/^((?:\d+[smhd])+)\s+([\s\S]+)$/);
    if (!m || !ctx.channelId) {
      ctx.reply("Usage: /schedule 10m text  (units s m h d, can combine: 1h30m)");
      return;
    }
    let ms = 0;
    for (const [, n, u] of m[1].matchAll(/(\d+)([smhd])/g)) ms += Number(n) * units[u];
    const at = Date.now() + ms;
    const q = load();
    q.push({ at, channelId: ctx.channelId, content: m[2] });
    save(q);
    ctx.reply(`Scheduled for ${new Date(at).toLocaleString()} (${q.length} queued). /scheduled to list, /unschedule N to drop.`);
  },
});

phoenix.commands.register({
  name: "scheduled",
  description: "List scheduled messages",
  execute(_args, ctx) {
    const q = load();
    ctx.reply(q.length
      ? q.map((e, i) => `${i + 1}. ${new Date(e.at).toLocaleString()} — ${e.content.slice(0, 60)}`).join("\n")
      : "Nothing scheduled.");
  },
});

phoenix.commands.register({
  name: "unschedule",
  description: "Drop a scheduled message by its number",
  execute(args, ctx) {
    const q = load();
    const i = Number(args.trim()) - 1;
    if (!(i >= 0 && i < q.length)) { ctx.reply("No such number. /scheduled lists them."); return; }
    q.splice(i, 1);
    save(q);
    ctx.reply("Dropped.");
  },
});

// One loop: every 15 s, send whatever is due. Missed ones (Discord was closed) go out on next start.
(async () => {
  while (running) {
    const q = load();
    const now = Date.now();
    const due = q.filter((e) => e.at <= now);
    if (due.length) {
      save(q.filter((e) => e.at > now));
      for (const e of due) {
        try {
          const res = await phoenix.discord.post(`/channels/${e.channelId}/messages`, { content: e.content });
          if (!res.ok) phoenix.log.warn?.(`scheduled send failed: HTTP ${res.status}`);
        } catch (err) {
          phoenix.log.warn?.(`scheduled send failed: ${err}`);
        }
      }
    }
    await phoenix.sleep(15000);
  }
})();
