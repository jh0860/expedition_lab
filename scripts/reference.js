import { readFile, writeFile } from "node:fs/promises";
import { catalog, sourceName } from "../src/catalog-model.js";

export function reference(doc) {
  for(const status of ["playable","proposed"]) {
    const start="<!-- "+status+"-cards -->", end="<!-- /"+status+"-cards -->";
    const from=doc.indexOf(start),to=doc.indexOf(end);
    if(from<0 || to<=from)throw Error("Missing reference markers for "+status);
    const header="| Source | Name | Copies | Cost | Value | Effect |\n| --- | --- | ---: | ---: | ---: | --- |";
    const rows=catalog.filter(c=>c.status===status).map(c=>{
      const effect=[c.status==="proposed"&&c.slot,c.rules.join(" · ").replaceAll(". · ", ". "),c.note].filter(Boolean).join(" · ").replaceAll(". · ", ". ");
      return "| "+[sourceName(c),c.name,c.copies??"?",c.source==="market"?c.cost??"?":"—",c.slot?"—":c.value??"?",effect]
        .map(value=>String(value).replaceAll("|","\\|")).join(" | ")+" |";
    });
    doc=doc.slice(0,from+start.length)+"\n\n"+[header,...rows].join("\n")+"\n\n"+doc.slice(to);
  }
  return doc;
}
export async function refreshReference(){
  const file=new URL("../DESIGN.md",import.meta.url);
  await writeFile(file,reference(await readFile(file,"utf8")));
}
