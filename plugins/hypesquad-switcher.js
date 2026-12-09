// @description /hypesquad bravery|brilliance|balance|leave switches your HypeSquad house badge (port of Valenced's HypeSquad Switcher)
// @version 1.0.0
// @author zerobun
// @permissions discord

const houses = { bravery: 1, brilliance: 2, balance: 3 };

phoenix.commands.register({
  name: "hypesquad",
  description: "Switch HypeSquad house: bravery, brilliance, balance or leave",
  execute(args, ctx) {
    const pick = args.trim().toLowerCase();
    if (pick === "leave") {
      return phoenix.discord.delete("/hypesquad/online").then((r) => ctx.reply(r.ok ? "Left HypeSquad" : `Failed (HTTP ${r.status})`));
    }
    const id = houses[pick];
    if (!id) { ctx.reply("Usage: /hypesquad bravery | brilliance | balance | leave"); return; }
    return phoenix.discord.post("/hypesquad/online", { house_id: id }).then((r) => ctx.reply(r.ok ? `Joined ${pick}` : `Failed (HTTP ${r.status})`));
  },
});
