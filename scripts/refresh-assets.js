import { createHash } from "node:crypto";
import { readFile, writeFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { refreshReference } from "./reference.js";

const root = resolve(import.meta.dirname, "..");
const modules = (await readdir(resolve(root, "src"))).filter(f => f.endsWith(".js")).sort();
const assets = (await readdir(resolve(root, "assets"))).sort();
const pages = {"index.html":"app.js","catalog.html":"catalog.js"};
const styles = ["style.css", "retro.css", "responsive.css","catalog.css"];
const files = [...Object.keys(pages), ...styles, ...modules.map(f => "src/"+f), ...assets.map(f => "assets/"+f)];
const normalize = text => text.replace(/\s*<script type="importmap" id="asset-versions">[\s\S]*?<\/script>/, "").replace(/\?v=[a-f0-9]{12}/g, "");
const contents = new Map(await Promise.all(files.map(async file => [file, normalize(await readFile(resolve(root,file),"utf8"))])));
const hash = createHash("sha256");
for (const [file,text] of contents) hash.update(file).update("\0").update(text);
const version = hash.digest("hex").slice(0,12);
const imports = Object.fromEntries(modules.map(file => [`./src/${file}`,`./src/${file}?v=${version}`]));
for (const [file,entry] of Object.entries(pages)) {
  const html = contents.get(file)
    .replace(/href="([\w-]+\.css|catalog\.html)"/g, `href="$1?v=${version}"`)
    .replace(`<script type="module" src="src/${entry}"></script>`,
      `<script type="importmap" id="asset-versions">${JSON.stringify({imports})}</script>\n    <script type="module" src="src/${entry}?v=${version}"></script>`);
  if(!html.includes('id="asset-versions"')) throw Error("Missing entry script in "+file);
  await writeFile(resolve(root,file),html);
}
for (const file of ["retro.css","catalog.css"]) {
  const css = contents.get(file).replace(/url\("(assets\/[^"?#]+)"\)/g, `url("$1?v=${version}")`);
  await writeFile(resolve(root,file),css);
}
await refreshReference();
console.log(`Asset version ${version}. Updated game, catalog and card reference.`);
