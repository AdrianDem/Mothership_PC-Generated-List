import { mkdir, readFile, writeFile } from "node:fs/promises";

const file = new URL("../Flight Ledger.html", import.meta.url);
const android = process.argv.includes("--android");
const dist = new URL(android ? "../android/build/assets/" : "./dist/", import.meta.url);
const desktopTransport = "const nativeInvoke = (command, args) => window.__TAURI__.core.invoke(command, args);";
const transport = android ? await readFile(new URL("../android/bridge.js", import.meta.url), "utf8") : desktopTransport;
const source = (await readFile(file, "utf8")).replace(/\r\n/g, "\n");

function replaceOnce(text, from, to) {
  const index = text.indexOf(from);
  if (index < 0 || text.indexOf(from, index + from.length) >= 0) {
    throw new Error("Desktop integration point changed: " + from);
  }
  return text.replace(from, () => to);
}

const styles = source.match(/<style>([\s\S]*?)<\/style>/u)?.[1];
const original = source.match(/<script>([\s\S]*?)<\/script>/u)?.[1];
if (!styles || !original) throw new Error("Could not read the bundled Flight Ledger UI");

const bridge = transport + `

async function saveNativeExport(name, value) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += 16384) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 16384)));
  }
  const saved = await nativeInvoke("save_export", {
    filename: name,
    contents: btoa(chunks.join(""))
  });
  if (saved) notify("saved");
}

document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="https://"]');
  if (!link) return;
  event.preventDefault();
  nativeInvoke("open_reference", {url: link.href}).catch(report);
});
`;

let app = replaceOnce(original, 'function download(name,value,mime) {', `function download(name,value,_mime) {
  return saveNativeExport(name,value);
}
function downloadInBrowser(name,value,mime) {`);
const browserDownload = app.match(/function downloadInBrowser\(name,value,mime\) \{[\s\S]*?\n\}/u)?.[0];
if (!browserDownload) throw new Error("Could not replace the browser-only download");
app = replaceOnce(app, browserDownload, "");
app = replaceOnce(app, '  download("flight-ledger-"+(records.length===1?"character":"backup")+".json",',
  '  return download("flight-ledger-"+(records.length===1?"character":"backup")+".json",');
app = replaceOnce(app, 'case "export": backup([current]);break;', 'case "export": await backup([current]);break;');
app = replaceOnce(app, 'case "backup": backup((await readBackup()).filter(visibleCrewMember));break;',
  'case "backup": await backup((await readBackup()).filter(visibleCrewMember));break;');
app = replaceOnce(app, '          download(filename+".pdf",buildCharacterPdf(current),"application/pdf");',
  '          await download(filename+".pdf",buildCharacterPdf(current),"application/pdf");');
app = replaceOnce(app, 'case "downloadCode": download("flight-ledger-map.txt",activeMapCode,"text/plain");break;',
  'case "downloadCode": await download("flight-ledger-map.txt",activeMapCode,"text/plain");break;');
app = replaceOnce(app, 'if(!navigator.clipboard)throw Error("clipboard");\n          await navigator.clipboard.writeText(activeMapCode);',
  'await nativeInvoke("copy_map_code",{code:activeMapCode});');

if (android) app = replaceOnce(app, '${button("print","print")}', "");
const html = replaceOnce(replaceOnce(source, "<style>" + styles + "</style>", '<link rel="stylesheet" href="./app.css">'),
  "<script>" + original + "</script>", '<script defer src="./app.js"></script>');

await mkdir(dist, { recursive: true });
await Promise.all([
  writeFile(new URL("index.html", dist), html),
  writeFile(new URL("app.css", dist), styles),
  writeFile(new URL("app.js", dist), bridge + app)
]);

