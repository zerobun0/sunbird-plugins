// @description "Silent delete" in your messages' menu and /silentpurge N: sends a throwaway "** **", deletes it, then deletes your message, to throw off message loggers (port of IllegalCord's SilentDelete)
// @version 1.0.0
// @author zerobun
// @permissions discord

const settings = phoenix.settings.define({
  replacement: { type: "text", title: "Throwaway text", default: "** **" },
  delayMs: { type: "number", title: "Delay before deleting the throwaway (ms)", default: 200 },
  purgeMs: { type: "number", title: "Delay between messages in /silentpurge (ms)", description: "500-1000 avoids rate limits", default: 600 },
});

async function silentDelete(channelId, messageId) {
  const sent = await phoenix.discord.post(`/channels/${channelId}/messages`, { content: settings.replacement || "** **", flags: 4096 });
  if (sent.ok) {
    const id = sent.json()?.id;
    await phoenix.sleep(Math.max(0, Math.round(settings.delayMs)));
    if (id) await phoenix.discord.delete(`/channels/${channelId}/messages/${id}`);
  }
  await phoenix.sleep(100);
  const del = await phoenix.discord.delete(`/channels/${channelId}/messages/${messageId}`);
  return del.ok;
}

phoenix.ui.addMessageAction({
  label: "Silent delete",
  danger: true,
  visible: (ctx) => !!ctx.message && !!ctx.currentUserId && ctx.message.author?.id === ctx.currentUserId,
  onPress(ctx) {
    silentDelete(ctx.channelId, ctx.messageId).then((ok) => { if (!ok) phoenix.ui.toast("Silent delete failed"); });
  },
});

phoenix.commands.register({
  name: "silentpurge",
  description: "Silently delete your last N messages in this channel (max 100)",
  execute(args, ctx) {
    const n = Math.min(100, Math.max(1, parseInt(args.trim(), 10) || 0));
    if (!ctx.channelId || !args.trim()) { ctx.reply("Usage: /silentpurge 10"); return; }
    return (async () => {
      const me = ctx.currentUserId ?? (await phoenix.discord.me())?.id;
      const mine = [];
      let before = "";
      for (let page = 0; page < 10 && mine.length < n; page++) {
        const res = await phoenix.discord.get(`/channels/${ctx.channelId}/messages?limit=100${before}`);
        const list = res.ok ? res.json() : null;
        if (!Array.isArray(list) || !list.length) break;
        for (const m of list) if (m.author?.id === me && mine.length < n) mine.push(m.id);
        before = `&before=${list[list.length - 1].id}`;
      }
      let done = 0;
      for (const id of mine) {
        if (await silentDelete(ctx.channelId, id)) done++;
        await phoenix.sleep(Math.max(250, Math.round(settings.purgeMs)));
      }
      ctx.reply(`SilentDelete: removed ${done} of ${mine.length}`);
    })();
  },
});
