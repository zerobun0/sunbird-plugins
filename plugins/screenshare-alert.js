// @description Notifies you when someone starts sharing their screen or turns their camera on (port of IllegalCord's ScreenShareAlert)
// @version 1.0.1
// @author zerobun
// @permissions gateway discord-read

const settings = phoenix.settings.define({
  stream: { type: "switch", title: "Screen share alerts", default: true },
  video: { type: "switch", title: "Camera alerts", default: true },
  ignoreSelf: { type: "switch", title: "Ignore my own", default: true },
  onlyMyChannel: { type: "switch", title: "Only my voice channel", default: true },
  cooldownS: { type: "number", title: "Seconds before the same person alerts again", default: 30 },
});

const sig = phoenix.gateway.voiceStateUpdate ?? phoenix.gateway.VOICE_STATE_UPDATE;
const states = new Map(); // userId -> { stream, video, channel }
const lastAlert = new Map();
let myId = null;
phoenix.discord?.me?.().then((u) => { myId = u?.id ?? null; }).catch(() => {});

function name(s) {
  const u = s.member?.user;
  return s.member?.nick || u?.global_name || u?.username || `User ${s.user_id}`;
}

function alert(s, kind) {
  const key = `${s.user_id}:${kind}`;
  const now = Date.now();
  if (now - (lastAlert.get(key) ?? 0) < Math.max(0, settings.cooldownS) * 1000) return;
  lastAlert.set(key, now);
  phoenix.ui.notify({
    title: kind === "stream" ? "Screen share started" : "Camera on",
    body: `${name(s)} ${kind === "stream" ? "started sharing their screen" : "turned on their camera"}`,
    accent: kind === "stream" ? 0xff5865f2 : 0xff3ba55c,
  });
}

if (!sig) {
  phoenix.log.warn("VOICE_STATE_UPDATE is not in this Phoenix build; ScreenShareAlert stays idle");
} else {
  phoenix.on(sig, (s) => {
    if (!s?.user_id) return;
    const before = states.get(s.user_id) ?? { stream: false, video: false };
    const now = { stream: !!s.self_stream, video: !!s.self_video, channel: s.channel_id ?? null };
    states.set(s.user_id, now);
    if (!now.channel) return;
    const mine = myId ? states.get(myId)?.channel : null;
    if (s.user_id === myId && settings.ignoreSelf) return;
    if (settings.onlyMyChannel && (!mine || mine !== now.channel)) return;
    if (settings.stream && now.stream && !before.stream) alert(s, "stream");
    if (settings.video && now.video && !before.video) alert(s, "video");
  });
}
