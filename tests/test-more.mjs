// Loads every plugin against a fake `phoenix` and checks the new ones' behaviour: node test-more.mjs
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

function fake({ responses = {} } = {}) {
  const c = { calls: [], actions: {}, menus: {}, sections: {}, commands: {}, on: {}, sheets: [], toasts: [], copies: [], notes: [], local: [] };
  const store = {};
  const reply = (status, body) => ({ ok: status < 300, status, json: () => body, text: () => JSON.stringify(body) });
  const req = (method) => async (path, body) => {
    c.calls.push([method, path, body]);
    const key = Object.keys(responses).find((k) => `${method} ${path}`.startsWith(k));
    const r = key ? responses[key] : [200, { id: "new1" }];
    return reply(...(typeof r === "function" ? r(path, body) : r));
  };
  const gw = new Proxy({ messageCreate: "messageCreate", messageDelete: "messageDelete", onSend() {} }, { get: (t, k) => t[k] ?? (typeof k === "string" ? k : undefined) });
  const phoenix = {
    settings: { define: (s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.default])) },
    storage: { get: (k) => store[k], set: (k, v) => { store[k] = v; } },
    log: { warn() {}, info() {} },
    sleep: () => new Promise((r) => setTimeout(r, 2)),
    onUnload() {},
    gateway: gw,
    on: (sig, fn) => { c.on[sig] = fn; },
    commands: { register: (o) => { c.commands[o.name] = o; } },
    messages: { onSend: (fn) => { c.onSend = fn; }, deleteLocal: (ch, id) => (c.local.push(["del", ch, id]), true), updateLocal: (m) => (c.local.push(["upd", m]), true) },
    discord: { me: async () => ({ id: "me" }), get: req("GET"), post: req("POST"), patch: req("PATCH"), delete: req("DELETE") },
    fetch: async () => reply(200, {}),
    ui: {
      addMessageAction: (o) => { c.actions[o.label] = o; return () => {}; },
      addMenuAction: (o) => { c.menus[o.label] = o; return () => {}; },
      addProfileSection: (o) => { c.sections[o.title] = o; return () => {}; },
      showSheet: async (o) => { c.sheets.push(o); return 0; },
      choose: async () => 1,
      copy: (t) => c.copies.push(t),
      toast: (t) => c.toasts.push(t),
      notify: (o) => { c.notes.push(o); return () => {}; },
      openUrl: (u) => c.copies.push(`open:${u}`),
    },
  };
  return { phoenix, c, store };
}
const src = (f) => readFileSync(new URL(`../plugins/${f.replace(/^\.\//, "")}`, import.meta.url), "utf8");
const run = (f, p) => new Function("phoenix", src(f))(p);
const tick = () => new Promise((r) => setTimeout(r, 120));
const ctx = (c, extra = {}) => ({ channelId: "c1", currentUserId: "me", reply: (t) => c.toasts.push(`reply:${t}`), ...extra });

// 1. every plugin loads and has a valid header
for (const f of readdirSync(new URL("../plugins/", import.meta.url)).filter((f) => f.endsWith(".js"))) {
  const head = src(f).split("\n").slice(0, 4).join("\n");
  assert.match(head, /^\/\/ @description .+/m, `${f} header`);
  const { phoenix } = fake();
  run(`./${f}`, phoenix);
}
console.log("all plugins load");

// silent-edit: repost then delete the original
{
  const { phoenix, c } = fake();
  run("./silent-edit.js", phoenix); await tick();
  c.on.messageCreate({ author: { id: "me" }, channel_id: "c1", id: "m1" });
  await c.commands.silentedit.execute("fixed text", ctx(c));
  assert.deepEqual(c.calls.map((x) => x.slice(0, 2)), [["POST", "/channels/c1/messages"], ["DELETE", "/channels/c1/messages/m1"]]);
  assert.equal(c.calls[0][2].content, "fixed text");
  console.log("silent-edit ok");
}
// silent-delete: throwaway post, delete it, delete original; hidden on others' messages
{
  const { phoenix, c } = fake();
  run("./silent-delete.js", phoenix);
  const a = c.actions["Silent delete"];
  assert.equal(a.visible({ message: { author: { id: "x" } }, currentUserId: "me" }), false);
  assert.equal(a.visible({ message: { author: { id: "me" } }, currentUserId: "me" }), true);
  a.onPress({ channelId: "c1", messageId: "m9" }); await tick();
  assert.deepEqual(c.calls.map((x) => `${x[0]} ${x[1]}`), ["POST /channels/c1/messages", "DELETE /channels/c1/messages/new1", "DELETE /channels/c1/messages/m9"]);
  console.log("silent-delete ok");
}
// detect-block: null user_profile => blocked
{
  const { phoenix, c } = fake({ responses: { "GET /users/u1/profile": [200, { user_profile: null }], "GET /users/u2/profile": [200, { user_profile: { bio: "" } }] } });
  run("./detect-block.js", phoenix);
  const s = c.sections["Block check"];
  assert.match((await s.render({ userId: "u1", currentUserId: "me" })).text, /blocked you/);
  assert.equal(await s.render({ userId: "u2", currentUserId: "me" }), null);
  console.log("detect-block ok");
}
// who-reacted
{
  const { phoenix, c } = fake({ responses: { "GET /channels/c1/messages/m1/reactions/": [200, [{ username: "a" }, { global_name: "B" }]] } });
  run("./who-reacted.js", phoenix);
  c.actions["Who reacted"].onPress({ channelId: "c1", messageId: "m1", message: { reactions: [{ emoji: { name: "👍" }, count: 3 }] } });
  await tick();
  assert.match(c.sheets[0].text, /a, B \+ 1 more/);
  console.log("who-reacted ok");
}
// export-messages: oldest first, copied
{
  const page = [{ id: "2", timestamp: "2026-12-09T10:01:00Z", author: { username: "b" }, content: "second" }, { id: "1", timestamp: "2026-12-09T10:00:00Z", author: { username: "a" }, content: "first" }];
  const { phoenix, c } = fake({ responses: { "GET /channels/c1/messages?limit=2": [200, page], "GET /channels/c1/messages?limit=": [200, []] } });
  run("./export-messages.js", phoenix);
  await c.commands.export.execute("2", ctx(c));
  assert.match(c.copies[0], /first[\s\S]*second/);
  console.log("export ok");
}
// local edit: next send replaces locally and is not sent
{
  const { phoenix, c } = fake();
  run("./local-edit-delete.js", phoenix);
  c.actions["Edit locally"].onPress({ channelId: "c1", messageId: "m5", message: {} });
  assert.equal(c.onSend("new words", { channelId: "c1" }), false);
  assert.deepEqual(c.local[0], ["upd", { id: "m5", channel_id: "c1", content: "new words" }]);
  assert.equal(c.onSend("normal", { channelId: "c1" }), undefined);
  console.log("local-edit ok");
}
// timezones
{
  const { phoenix, c, store } = fake();
  run("./timezones.js", phoenix);
  c.commands.tz.execute("set <@123456789012345678> +5:30", ctx(c));
  assert.equal(store.zones["123456789012345678"], 330);
  assert.match(c.sections["Local time"].render({ userId: "123456789012345678" }), /UTC\+5:30/);
  console.log("timezones ok");
}
// hypesquad
{
  const { phoenix, c } = fake();
  run("./hypesquad-switcher.js", phoenix);
  await c.commands.hypesquad.execute("brilliance", ctx(c));
  assert.deepEqual(c.calls[0], ["POST", "/hypesquad/online", { house_id: 2 }]);
  console.log("hypesquad ok");
}
// screenshare-alert: alert only on stream start in my channel
{
  const { phoenix, c } = fake();
  run("./screenshare-alert.js", phoenix); await tick();
  const on = c.on.voiceStateUpdate;
  on({ user_id: "me", channel_id: "v1" });
  on({ user_id: "u1", channel_id: "v1", self_stream: true, member: { user: { username: "pal" } } });
  on({ user_id: "u2", channel_id: "v9", self_stream: true });
  assert.equal(c.notes.length, 1);
  assert.match(c.notes[0].body, /pal started sharing/);
  console.log("screenshare-alert ok");
}
process.exit(0);
