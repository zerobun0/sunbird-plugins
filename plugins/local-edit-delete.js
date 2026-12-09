// @description "Delete locally" and "Edit locally" in the message menu: change what you see on this device only, nothing is sent (port of Valenced's Local Edit Delete)
// @version 1.0.0
// @author zerobun
// @permissions messages

let pending = null; // { channelId, id } waiting for the replacement text

phoenix.ui.addMessageAction({
  label: "Delete locally",
  visible: (ctx) => !!ctx.message,
  onPress(ctx) {
    if (!phoenix.messages.deleteLocal(ctx.channelId, ctx.messageId)) phoenix.ui.toast("Couldn't hide it");
  },
});

phoenix.ui.addMessageAction({
  label: "Edit locally",
  visible: (ctx) => !!ctx.message,
  onPress(ctx) {
    pending = { channelId: ctx.channelId, id: ctx.messageId };
    phoenix.ui.toast("Type the new text and send it: it replaces the message on this device only");
  },
});

phoenix.messages.onSend((text, ctx) => {
  if (!pending || ctx.channelId !== pending.channelId) return;
  const target = pending;
  pending = null;
  phoenix.messages.updateLocal({ id: target.id, channel_id: target.channelId, content: text });
  return false; // never sent
});
