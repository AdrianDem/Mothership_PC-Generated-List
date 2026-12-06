import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const files = [
  ["desktop/package.json", /("version": ")\d+\.\d+\.\d+(")/],
  ["desktop/src-tauri/tauri.conf.json", /("version": ")\d+\.\d+\.\d+(")/],
  ["desktop/src-tauri/Cargo.toml", /^(version = ")\d+\.\d+\.\d+(")/m],
  ["packaging/arch/PKGBUILD", /^(pkgver=)\d+\.\d+\.\d+()/m]
];
const versionUrl = new URL("VERSION", root);
const old = (await readFile(versionUrl, "utf8")).trim();
const arg = process.argv[2];
const verify = arg === "--check";
const version = verify ? old : arg;
if (!/^\d+\.\d+\.\d+$/u.test(version ?? "")) throw new Error("Provide a major.minor.patch version.");
for (const [file, pattern] of files) {
  const url = new URL(file, root);
  const input = await readFile(url, "utf8");
  if (!pattern.test(input)) throw new Error("Version field not found in " + file);
  let updated = input.replace(pattern, (_, prefix, suffix) => prefix + version + suffix);
  if (!verify && version !== old && file.endsWith("PKGBUILD")) updated = updated.replace(/^pkgrel=\d+$/m, "pkgrel=1");
  if (verify && updated !== input) throw new Error("Version differs from VERSION in " + file);
  if (!verify && updated !== input) await writeFile(url, updated, "utf8");
}
if (!verify) await writeFile(versionUrl, version + "\n", "utf8");
console.log((verify ? "Verified " : "Set ") + version);
