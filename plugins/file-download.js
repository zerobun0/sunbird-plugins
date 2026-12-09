// @description "Download attachments" and "Download voice message" in the message menu: opens the file in your browser on desktop, copies the link on phones (ports of Vencord's DirectFileDownload and VoiceDownload)
// @version 1.0.0
// @author zerobun
// @permissions http

const isVoice = (m) => ((m.flags ?? 0) & 8192) !== 0 || (m.attachments ?? []).some((a) => (a.content_type ?? "").startsWith("audio/"));

function grab(urls) {
  if (phoenix.ui.openUrl) {
    for (const u of urls) phoenix.ui.openUrl(u);
  } else {
    phoenix.ui.copy(urls.join("\n"));
    phoenix.ui.toast(urls.length > 1 ? `${urls.length} links copied` : "Link copied, paste it in your browser");
  }
}

phoenix.ui.addMessageAction({
  label: "Download voice message",
  visible: (ctx) => !!ctx.message && isVoice(ctx.message),
  onPress: (ctx) => grab(ctx.message.attachments.filter((a) => (a.content_type ?? "").startsWith("audio/") || /\.(ogg|mp3|m4a|wav)$/i.test(a.filename)).map((a) => a.url)),
});

phoenix.ui.addMessageAction({
  label: "Download attachments",
  visible: (ctx) => !!ctx.message?.attachments?.length && !isVoice(ctx.message),
  onPress: (ctx) => grab(ctx.message.attachments.map((a) => a.url)),
});
