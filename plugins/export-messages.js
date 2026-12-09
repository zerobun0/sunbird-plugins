// @description /export N shows the last N messages of this channel as text you can copy (port of Equicord's ExportMessages)
// @version 1.0.0
// @author zerobun
// @permissions discord

function line(m) {
  const t = new Date(m.timestamp).toISOString().replace("T", " ").slice(0, 16);
  const who = m.author?.global_name || m.author?.username || "?";
  const files = (m.attachments ?? []).map((a) => ` [${a.filename}] ${a.url}`).join("");
  return `[${t}] ${who}: ${m.content ?? ""}${files}`;
}

phoenix.commands.register({
  name: "export",
  description: "Export the last N messages here (default 100, max 1000)",
  execute(args, ctx) {
    if (!ctx.channelId) return;
    const n = Math.min(1000, Math.max(1, parseInt(args.trim(), 10) || 100));
    return (async () => {
      const all = [];
      let before = "";
      while (all.length < n) {
        const res = await phoenix.discord.get(`/channels/${ctx.channelId}/messages?limit=${Math.min(100, n - all.length)}${before}`);
        const list = res.ok ? res.json() : null;
        if (!Array.isArray(list) || !list.length) break;
        all.push(...list);
        before = `&before=${list[list.length - 1].id}`;
      }
      const text = all.reverse().map(line).join("\n");
      const pick = await phoenix.ui.showSheet({ title: `Export: ${all.length} messages`, text, monospace: true, options: ["Copy all"] });
      if (pick === 0) { phoenix.ui.copy(text); phoenix.ui.toast("Copied"); }
    })();
  },
});
