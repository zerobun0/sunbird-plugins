// @description "Who reacted" in the message menu lists everyone behind each reaction (port of Vencord's WhoReacted)
// @version 1.0.0
// @author zerobun
// @permissions discord

function emojiKey(e) {
  return encodeURIComponent(e.id ? `${e.name}:${e.id}` : e.name);
}
const label = (e) => (e.id ? `:${e.name}:` : e.name);

phoenix.ui.addMessageAction({
  label: "Who reacted",
  visible: (ctx) => !!ctx.message?.reactions?.length,
  onPress(ctx) {
    (async () => {
      const lines = [];
      for (const r of ctx.message.reactions) {
        const res = await phoenix.discord.get(`/channels/${ctx.channelId}/messages/${ctx.messageId}/reactions/${emojiKey(r.emoji)}?limit=100`);
        const users = res.ok ? res.json() ?? [] : [];
        const who = users.map((u) => u.global_name || u.username).join(", ");
        lines.push(`${label(r.emoji)}  ${r.count}\n  ${who || "(couldn't load)"}${r.count > users.length ? ` + ${r.count - users.length} more` : ""}`);
      }
      phoenix.ui.showSheet({ title: "Who reacted", text: lines.join("\n\n") });
    })();
  },
});
