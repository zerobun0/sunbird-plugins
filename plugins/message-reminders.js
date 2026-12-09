// @description "Remind me" in the message menu: pick 30 min, 1 h, 3 h or tomorrow and get a notification with the message then. Kept across restarts (port of Valenced's Message Reminders)
// @version 1.0.0
// @author zerobun

const KEY = "reminders";
const choices = [["In 30 minutes", 30 * 60e3], ["In 1 hour", 3600e3], ["In 3 hours", 3 * 3600e3], ["Tomorrow", 24 * 3600e3]];
const load = () => { const r = phoenix.storage.get(KEY); return Array.isArray(r) ? r : []; };
const save = (r) => phoenix.storage.set(KEY, r);

function add(ctx, ms) {
  const m = ctx.message;
  const r = load();
  r.push({
    at: Date.now() + ms,
    who: m?.author?.global_name || m?.author?.username || "",
    text: (m?.content || "(attachment)").slice(0, 200),
    link: `https://discord.com/channels/${m?.guild_id ?? "@me"}/${ctx.channelId}/${ctx.messageId}`,
  });
  save(r);
  phoenix.ui.toast("Reminder set");
}

phoenix.ui.addMessageAction({
  label: "Remind me",
  visible: (ctx) => !!ctx.message,
  // Desktop shows these as a submenu; phones ignore `children` and use onPress.
  children: choices.map(([label, ms]) => ({ label, onPress: (ctx) => add(ctx, ms) })),
  onPress(ctx) {
    phoenix.ui.choose({ title: "Remind me", options: choices.map((c) => c[0]) }).then((i) => { if (i >= 0) add(ctx, choices[i][1]); });
  },
});

phoenix.commands.register({
  name: "reminders",
  description: "List your message reminders",
  execute(_a, ctx) {
    const r = load();
    ctx.reply(r.length ? r.map((x, i) => `${i + 1}. ${new Date(x.at).toLocaleString()} — ${x.who}: ${x.text.slice(0, 60)}`).join("\n") : "No reminders.");
  },
});

let running = true;
phoenix.onUnload(() => { running = false; });
(async () => {
  while (running) {
    const r = load();
    const due = r.filter((x) => x.at <= Date.now());
    if (due.length) {
      save(r.filter((x) => x.at > Date.now()));
      for (const x of due) {
        phoenix.ui.notify({ title: `Reminder${x.who ? `: ${x.who}` : ""}`, body: x.text, durationMs: 0, onPress: () => { phoenix.ui.copy(x.link); phoenix.ui.toast("Message link copied"); } });
      }
    }
    await phoenix.sleep(20000);
  }
})();
