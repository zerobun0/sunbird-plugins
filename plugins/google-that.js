// @description /google, /ddg and /lmgtfy send a search link for your text (port of IllegalCord's GoogleThat)
// @version 1.0.0
// @author zerobun

const engines = {
  google: ["Google it", (q) => `https://www.google.com/search?q=${q}`],
  ddg: ["DuckDuckGo it", (q) => `https://duckduckgo.com/?q=${q}`],
  lmgtfy: ["Let me Google that for you", (q) => `https://letmegooglethat.com/?q=${q}`],
};

// QuickJS has encodeURIComponent; it is plain ECMAScript, not a web API.
for (const [name, [description, url]] of Object.entries(engines)) {
  phoenix.commands.register({
    name,
    description,
    execute(args) {
      const query = args.trim();
      if (!query) return;
      return url(encodeURIComponent(query));
    },
  });
}
