// Logic test for the plugins against a fake `phoenix` object: node test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

function fake() {
  const calls = { posts: [], patches: [], replies: [], sends: [], commands: {}, msgListener: null };
  const store = {};
  const phoenix = {
    settings: { define: (s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.default])) },
    sleep: () => new Promise((r) => setTimeout(r, 2)),
    storage: { get: (k) => store[k], set: (k, v) => { store[k] = v; } },
    log: { warn() {} },
    ui: { toast() {} },
    onUnload() {},
    gateway: { messageCreate: "mc" },
    on: (_sig, fn) => { calls.msgListener = fn; },
    messages: { onSend: (fn) => { calls.onSend = fn; } },
    commands: { register: (c) => { calls.commands[c.name] = c; } },
    discord: {
      me: async () => ({ id: "me" }),
      post: async (path, body) => { calls.posts.push([path, body]); return { ok: true, status: 200 }; },
      patch: async (path, body) => { calls.patches.push([path, body]); return { ok: true, status: 200 }; },
    },
  };
  return { phoenix, calls, store };
}
const run = (file, phoenix) => new Function("phoenix", readFileSync(new URL(`../plugins/${file.replace(/^\.\//, "")}`, import.meta.url), "utf8"))(phoenix);
const ctx = (c) => ({ channelId: "c1", reply: (t) => c.replies.push(t) });
const tick = () => new Promise((r) => setTimeout(r, 10));

// split-large-messages
{
  const { phoenix, calls } = fake();
  run("./split-large-messages.js", phoenix);
  assert.equal(calls.onSend("short", ctx(calls)), undefined);
  const long = Array.from({ length: 500 }, (_, i) => `word${i}`).join(" "); // ~3.9k chars
  const first = calls.onSend(long, ctx(calls));
  await tick();
  assert.ok(first.length <= 2000);
  const all = [first, ...calls.posts.map((p) => p[1].content)].join(" ");
  assert.equal(all, long, "parts rejoin to the original");
  console.log("split ok:", 1 + calls.posts.length, "parts");
}

// sed-edit
{
  const { phoenix, calls } = fake();
  run("./sed-edit.js", phoenix);
  await tick();
  calls.msgListener({ author: { id: "me" }, channel_id: "c1", id: "m9", content: "hello wrold" });
  assert.equal(calls.onSend("normal text", ctx(calls)), undefined);
  assert.equal(calls.onSend("s/wrold/world/", ctx(calls)), false);
  await tick();
  assert.deepEqual(calls.patches[0], ["/channels/c1/messages/m9", { content: "hello world" }]);
  assert.equal(calls.onSend("s/zzz/y/", ctx(calls)), false);
  assert.match(calls.replies.at(-1), /no match/);
  assert.equal(calls.onSend("s|o|0|g", ctx(calls)), false);
  await tick();
  assert.equal(calls.patches[1][1].content, "hell0 w0rld");
  console.log("sed ok");
}

// google-that
{
  const { phoenix, calls } = fake();
  run("./google-that.js", phoenix);
  assert.equal(calls.commands.google.execute("cats & dogs", ctx(calls)), "https://www.google.com/search?q=cats%20%26%20dogs");
  assert.equal(calls.commands.ddg.execute("  ", ctx(calls)), undefined);
  console.log("google ok");
}

// scheduled-messages (queue logic only; the send loop is not awaited)
{
  const { phoenix, calls, store } = fake();
  run("./scheduled-messages.js", phoenix);
  calls.commands.schedule.execute("1h30m hi there", ctx(calls));
  assert.equal(store.queue.length, 1);
  const delta = store.queue[0].at - Date.now();
  assert.ok(delta > 5.39e6 && delta <= 5.4e6, "1h30m parsed");
  calls.commands.schedule.execute("bad", ctx(calls));
  assert.match(calls.replies.at(-1), /Usage/);
  calls.commands.unschedule.execute("1", ctx(calls));
  assert.equal(store.queue.length, 0);
  store.queue = [{ at: 0, channelId: "c1", content: "due" }];
  console.log("schedule ok");
}
process.exit(0);
