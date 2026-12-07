import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { catalogPage, documentFile, documentPage, goalFile, goalPage } from "../frontend/templates/strategy.mjs";
import { buildOutput } from "./site-config.mjs";

const data = new URL("./data/", import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(name, data), "utf8"));
const documents = read("strategy-documents.json");
const catalogues = new Map([
  ["pf-21", read("strategy-goals-pf21.json")],
  ["pf-60", read("strategy-goals-pf60.json")],
]);
const goalEvidence = read("strategy-evidence.json");
const output = new URL("strategiya/", buildOutput);

function write(file, html) {
  const target = new URL(file, output);
  mkdirSync(new URL(".", target), { recursive: true });
  writeFileSync(target, html.replace(/^[ \t]+$/gm, ""));
}

for (const document of documents) {
  const data = catalogues.get(document.id);
  write(documentFile(document), documentPage(document, data));
  if (!data) continue;
  if (data.goals.length !== 100 || data.goals.some((goal, index) => goal.number !== index + 1)) {
    throw new Error(`Maqsad raqamlari to‘liq emas: ${document.code}`);
  }
  const directions = new Map(data.groups.map(({ id, title }) => [id, `${id}. ${title}`]));
  const allowedTaskSources = document.id === "pf-21" ? ["PF-22"] : ["PF-60", "PF-27"];
  for (const goal of data.goals) {
    if (!directions.has(goal.direction)) throw new Error(`Yo‘nalish topilmadi: ${document.code}, ${goal.number}`);
    if (goal.tasks.some(({ source }) => !allowedTaskSources.includes(source))) {
      throw new Error(`Maqsadga boshqa strategiyaning dasturi biriktirilgan: ${document.code}, ${goal.number}`);
    }
    write(`${document.id}/${goalFile(goal.number)}`, goalPage(document, goal, directions.get(goal.direction), goalEvidence[document.id]?.[goal.number]));
  }
}
write("index.html", catalogPage(documents, catalogues));
console.log("strategiya/index.html (uz)");
