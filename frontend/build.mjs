import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const root = new URL("../", import.meta.url);
const read = async url => (await readFile(url, "utf8"))
  .replace(/^\uFEFF/u, "")
  .replace(/\r\n/g, "\n");

const modules = [
  "data.js", "model.js", "render.js", "map.js", "map-drawing.js",
  "rolls.js", "pdf-font.js", "pdf.js", "knowledge.js", "updates.js", "wallpaper.js", "wallpaper-colors.js", "theme.js", "settings.js",
  "gm-tables.js", "gm.js", "terrain.js", "gm-tools.js", "gm-bestiary.js", "gm-loot.js", "portrait-photo.js", "portrait.js", "creation-gear.js", "weapons.js", "implants.js", "quest-patches.js", "playsets.js", "gm-playset-bestiary.js", "playset-rolls.js", "playset-skills.js", "playset-effects.js", "user-skills.js", "app.js"
];
const [shell, styles, license, versionText, ...parts] = await Promise.all([
  read(new URL("shell.html", import.meta.url)),
  read(new URL("desktop-and-map.css", import.meta.url)),
  read(new URL("LICENSE", root)),
  read(new URL("VERSION", root)),
  ...modules.map(name => read(new URL(name, import.meta.url)))
]);
const version = versionText.trim();
if (!/^\d+\.\d+\.\d+(?:\.[1-9]\d*)?$/u.test(version)) throw new Error("Invalid VERSION");
const betaOption = process.argv.indexOf("--beta");
const buildVersion = betaOption === -1 ? version : process.argv[betaOption + 1];
if (betaOption !== -1 && (!/^\d+\.\d+\.\d+\.[1-9]\d*$/u.test(buildVersion ?? "") ||
    !buildVersion.startsWith(version + "."))) {
  throw new Error("--beta must be VERSION followed by a positive build number");
}
const atlas = await Promise.all(["portrait-crew.webp", "portrait-shaved.webp", "portrait-men.webp", "portrait-women.webp", "portrait-faces.webp"].map(async filename =>
  "data:image/webp;base64," + (await readFile(new URL(filename, import.meta.url))).toString("base64")));
const scripts = parts.join("\n\n").replace("/*__PORTRAIT_ATLAS__*/[]", () => JSON.stringify(atlas));
const html = shell
  .replaceAll("/*__VERSION__*/", buildVersion)
  .replace("<!doctype html>", () => "<!doctype html>\n<!--\n" + license.trimEnd() + "\n\n\n-->")
  .replace("</style>", () => styles + "</style>")
  .replace("/*__SCRIPTS__*/", () => scripts)
  .replace(/\n/g, "\r\n");

const hash = createHash("sha256").update(html).digest("hex");
if (process.argv.includes("--check")) {
  const local = await readFile(new URL("Flight Ledger.html", root), "utf8");
  if (local.replace(/\r\n/g, "\n") !== html.replace(/\r\n/g, "\n")) {
    throw new Error("Flight Ledger.html differs from its source files.");
  }
  console.log("Verified Flight Ledger.html from source, SHA-256 " + hash);
} else {
  await writeFile(new URL("Flight Ledger.html", root), html, "utf8");
  console.log("Built Flight Ledger.html, SHA-256 " + hash);
}

