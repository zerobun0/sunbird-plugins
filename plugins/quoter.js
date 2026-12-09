// @description "Quote" in the message menu copies the message as a > quote with its author, ready to paste (port of Valenced's Quoter)
// @version 1.0.0
// @author zerobun

function quote(m) {
  const who = m.author?.global_name || m.author?.username || "someone";
  const body = (m.content || "(attachment)").split("\n").map((l) => `> ${l}`).join("\n");
  return `${body}\n— ${who}\n`;
}

phoenix.ui.addMessageAction({
  label: "Quote",
  visible: (ctx) => !!ctx.message,
  onPress(ctx) {
    phoenix.ui.copy(quote(ctx.message));
    phoenix.ui.toast("Quote copied, paste it in the message box");
  },
});
