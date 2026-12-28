import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const files = [
  ["desktop/package.json", /("version": ")\d+\.\d+\.\d+(?:\+\d+)?(")/, true],
  ["desktop/src-tauri/tauri.conf.json", /("version": ")\d+\.\d+\.\d+(?:\+\d+)?(")/, true],
  ["desktop/src-tauri/Cargo.toml", /^(version = ")\d+\.\d+\.\d+(?:\+\d+)?(")/m, true],
  ["desktop/src-tauri/Cargo.lock", /^(name = "flight-ledger"\r?\nversion = ")\d+\.\d+\.\d+(?:\+\d+)?(")/m, true],
  ["packaging/arch/PKGBUILD", /^(pkgver=)\d+\.\d+\.\d+(?:\.\d+)?$/m, false]
];
const versionUrl = new URL("VERSION", root);
const old = (await readFile(versionUrl, "utf8")).trim();
const arg = process.argv[2];
const verify = arg === "--check";
const version = verify ? old : arg;
if (!/^\d+\.\d+\.\d+(?:\.[1-9]\d*)?$/u.test(version ?? "")) {
  throw new Error("Provide major.minor.patch or major.minor.patch.revision.");
}
const parts = version.split(".");
const semver = parts.length === 4 ? parts.slice(0, 3).join(".") + "+" + parts[3] : version;
const androidCodeUrl = new URL("android/VERSION_CODE", root);
const storedCode = Number((await readFile(androidCodeUrl, "utf8")).trim());
const [major, minor, patch] = version.split(".").map(Number);
const minimumCode = major * 1000000 + minor * 1000 + patch;
const androidCode = verify || version === old ? storedCode : Math.max(storedCode + 1, minimumCode);
if (!Number.isSafeInteger(androidCode) || minor > 999 || patch > 999 ||
    androidCode < Math.max(1, minimumCode) || androidCode > 2100000000) {
  throw new Error("Invalid Android VERSION_CODE or version components.");
}
for (const [file, pattern, usesSemver] of files) {
  const url = new URL(file, root);
  const input = await readFile(url, "utf8");
  if (!pattern.test(input)) throw new Error("Version field not found in " + file);
  let updated = input.replace(pattern, (_, prefix, suffix) => prefix + (usesSemver ? semver : version) + (suffix ?? ""));
  if (!verify && version !== old && file.endsWith("PKGBUILD")) updated = updated.replace(/^pkgrel=\d+$/m, "pkgrel=1");
  if (verify && updated !== input) throw new Error("Version differs from VERSION in " + file);
  if (!verify && updated !== input) await writeFile(url, updated, "utf8");
}
if (!verify) {
  if (androidCode !== storedCode) await writeFile(androidCodeUrl, androidCode + "\n", "utf8");
  await writeFile(versionUrl, version + "\n", "utf8");
}
console.log((verify ? "Verified " : "Set ") + version);
