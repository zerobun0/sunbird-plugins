// @description Save someone's timezone with /tz set @user +1 and see their local time on their profile and with /tz @user (port of Valenced's Timezones)
// @version 1.0.0
// @author zerobun

const KEY = "zones"; // userId -> offset in minutes from UTC
const load = () => phoenix.storage.get(KEY) ?? {};

function parseOffset(s) {
  const m = s.match(/^(?:utc|gmt)?\s*([+-])(\d{1,2})(?::?(\d{2}))?$/i);
  if (!m) return null;
  const mins = (Number(m[2]) * 60 + Number(m[3] ?? 0)) * (m[1] === "-" ? -1 : 1);
  return Math.abs(mins) <= 14 * 60 ? mins : null;
}
function fmtOffset(mins) {
  const s = mins < 0 ? "-" : "+";
  const a = Math.abs(mins);
  return `UTC${s}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, "0")}` : ""}`;
}
function localTime(mins, now = Date.now()) {
  const d = new Date(now + mins * 60e3);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

phoenix.ui.addProfileSection({
  title: "Local time",
  render(ctx) {
    const off = ctx.userId ? load()[ctx.userId] : undefined;
    return off === undefined ? null : `${localTime(off)} (${fmtOffset(off)})`;
  },
});

phoenix.commands.register({
  name: "tz",
  description: "/tz set @user +1 · /tz @user · /tz clear @user · /tz list",
  execute(args, ctx) {
    const zones = load();
    const id = args.match(/\d{15,21}/)?.[0];
    const words = args.trim().split(/\s+/);
    if (words[0] === "list") {
      const rows = Object.entries(zones).map(([u, o]) => `<@${u}>: ${localTime(o)} (${fmtOffset(o)})`);
      ctx.reply(rows.length ? rows.join("\n") : "No timezones saved.");
      return;
    }
    if (words[0] === "set" && id) {
      const off = parseOffset(words[words.length - 1]);
      if (off === null) { ctx.reply("Offset like +1, -5, +5:30"); return; }
      zones[id] = off; phoenix.storage.set(KEY, zones);
      ctx.reply(`Saved ${fmtOffset(off)}: their time is ${localTime(off)}`);
      return;
    }
    if (words[0] === "clear" && id) { delete zones[id]; phoenix.storage.set(KEY, zones); ctx.reply("Cleared."); return; }
    if (id) {
      ctx.reply(zones[id] === undefined ? "No timezone saved for them. /tz set @user +1" : `Their time: ${localTime(zones[id])} (${fmtOffset(zones[id])})`);
      return;
    }
    ctx.reply("Usage: /tz set @user +1 · /tz @user · /tz clear @user · /tz list");
  },
});
