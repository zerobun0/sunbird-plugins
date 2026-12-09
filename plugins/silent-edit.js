// @description /silentedit new text: reposts your last message in this channel with the new text and deletes the original, so there is no (edited) tag and loggers keep nothing (port of IllegalCord's SilentEdit)
// @version 1.0.0
// @author zerobun
// @permissions gateway discord

const settings = phoenix.settings.define({
  deleteOriginal: { type: "switch", title: "Delete the original", description: "Off: the original comes back after a restart", default: true },
  delayMs: { type: "number", title: "Delay before deleting the original (ms)", default: 500 },
  suppress: { type: "switch", title: "Send without notifications", description: "Stops re-pinging anyone mentioned", default: false },
});

const lastOwn = new Map(); // channelId -> { id, reference }
let myId = null;
phoenix.discord.me().then((u) => { myId = u?.id ?? null; }).catch(() => {});

phoenix.on(phoenix.gateway.messageCreate, (m) => {
  if (myId && m.author?.id === myId) lastOwn.set(m.channel_id, { id: m.id, reference: m.message_reference ?? null });
});
phoenix.on(phoenix.gateway.messageDelete, (d) => {
  const last = lastOwn.get(d.channel_id);
  if (last && last.id === d.id) lastOwn.delete(d.channel_id);
});

async function silentEdit(channelId, messageId, content, reference) {
  const body = { content, flags: settings.suppress ? 4096 : 0 };
  if (reference?.message_id) body.message_reference = { channel_id: reference.channel_id, message_id: reference.message_id, guild_id: reference.guild_id };
  const sent = await phoenix.discord.post(`/channels/${channelId}/messages`, body);
  if (!sent.ok) return `send failed (HTTP ${sent.status})`;
  if (settings.deleteOriginal) {
    await phoenix.sleep(Math.max(0, Math.round(settings.delayMs)));
    const del = await phoenix.discord.delete(`/channels/${channelId}/messages/${messageId}`);
    if (!del.ok) return `sent, but deleting the original failed (HTTP ${del.status})`;
  }
  return null;
}

phoenix.commands.register({
  name: "silentedit",
  description: "Replace your last message here without an (edited) tag",
  execute(args, ctx) {
    const text = args.trim();
    if (!text || !ctx.channelId) { ctx.reply("Usage: /silentedit new text"); return; }
    const last = lastOwn.get(ctx.channelId);
    if (!last) { ctx.reply("SilentEdit: no message of yours seen in this channel since start-up"); return; }
    lastOwn.delete(ctx.channelId);
    return silentEdit(ctx.channelId, last.id, text, last.reference).then((err) => { if (err) ctx.reply(`SilentEdit: ${err}`); });
  },
});
