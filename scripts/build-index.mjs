// Builds dist/: every plugin file plus external.json, the index Sunbird reads when this repo
// is added as `zerobun0/sunbird-plugins` (it fetches the latest release's external.json).
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const src = new URL("../plugins/", import.meta.url);
const out = new URL("../dist/", import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const index = [];
for (const file of readdirSync(src).filter((f) => f.endsWith(".js")).sort()) {
  const body = readFileSync(new URL(file, src));
  const header = Object.fromEntries(
    body.toString("utf8").split("\n").filter((l) => l.startsWith("// @")).map((l) => {
      const [, key, value] = l.match(/^\/\/ @(\S+)\s*(.*)$/);
      return [key, value.trim()];
    }),
  );
  if (!header.description) throw new Error(`${file}: missing // @description`);
  const entry = {
    name: file.replace(/\.js$/, ""),
    description: header.description,
    format: "js",
    url: file,
    sha256: createHash("sha256").update(body).digest("hex"),
  };
  if (header.platform) entry.platform = header.platform.split(",").map((p) => p.trim());
  index.push(entry);
  copyFileSync(new URL(file, src), new URL(file, out));
}
const json = JSON.stringify(index, null, 2) + "\n";
writeFileSync(new URL("external.json", out), json);
writeFileSync(new URL("../docs/external.json", import.meta.url), json); // for the GitHub Pages list
console.log(`dist/: ${index.length} plugins + external.json`);
