// @description "Copy author ID" and "Copy author's bio" in the message menu, "Copy user ID" / "Copy bio" on people (desktop) (ports of Valenced's Fast Copy User ID and Copy Bios)
// @version 1.0.0
// @author zerobun
// @permissions discord

async function bio(userId) {
  const res = await phoenix.discord.get(`/users/${userId}/profile?with_mutual_guilds=false`);
  const p = res.ok ? res.json() : null;
  return p?.user_profile?.bio || p?.user?.bio || "";
}
function copy(text, what) {
  if (!text) { phoenix.ui.toast(`No ${what}`); return; }
  phoenix.ui.copy(text);
  phoenix.ui.toast(`Copied ${what}`);
}

phoenix.ui.addMessageAction({
  label: "Copy author ID",
  visible: (ctx) => !!ctx.message?.author?.id,
  onPress: (ctx) => copy(ctx.message.author.id, "user ID"),
});
phoenix.ui.addMessageAction({
  label: "Copy author's bio",
  visible: (ctx) => !!ctx.message?.author?.id,
  onPress: (ctx) => { bio(ctx.message.author.id).then((b) => copy(b, "bio")); },
});
phoenix.ui.addMenuAction?.({ target: "user", label: "Copy user ID", onPress: (ctx) => copy(ctx.userId ?? ctx.id, "user ID") });
phoenix.ui.addMenuAction?.({ target: "user", label: "Copy bio", onPress: (ctx) => { bio(ctx.userId ?? ctx.id).then((b) => copy(b, "bio")); } });
