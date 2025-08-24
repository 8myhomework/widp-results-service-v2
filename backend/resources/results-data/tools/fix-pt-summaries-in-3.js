// Directly fix Portuguese "Sumário de ..." blocks in -3 datasets by merging
// the label paragraph into an uppercase headline with the next block's attributes.
// This script rewrites results-a-3.js and results-c-3.js in place.

const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..");

function parseExportedArray(filePath, exportName) {
  const text = fs.readFileSync(filePath, "utf8");
  const marker = `export const ${exportName} =`;
  const idx = text.indexOf(marker);
  if (idx < 0) throw new Error(`Export ${exportName} not found in ${filePath}`);
  const after = text.slice(idx + marker.length);
  const start = after.indexOf("[");
  if (start < 0) throw new Error(`No array start found for ${exportName}`);
  let i = start + 1;
  let depth = 1;
  while (i < after.length && depth > 0) {
    const ch = after[i];
    if (ch === "[") depth++;
    else if (ch === "]") depth--;
    i++;
  }
  const arrayStr = after.slice(start, i);
  const sanitized = arrayStr.replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(sanitized);
}

function mergePortugueseSummaries(blocks) {
  if (!Array.isArray(blocks)) return blocks;
  const out = [];
  let merges = 0;
  for (let i = 0; i < blocks.length; i++) {
    const cur = blocks[i] || {};
    const next = blocks[i + 1] || null;
    const isLabel =
      !cur.headline &&
      typeof cur.paragraph === "string" &&
      /sum[áa]rio\s+de\s+(fraquezas\s+potenciais|valores\s+prov[áa]veis)\s*:?/i.test(
        cur.paragraph
      );
    if (isLabel && next && Array.isArray(next.attributes)) {
      const headline = cur.paragraph
        .replace(/\s*:$/, "")
        .trim()
        .toLocaleUpperCase("pt");
      out.push({ headline, paragraph: "", attributes: next.attributes });
      merges++;
      i++; // skip merged next
      continue;
    }
    out.push(cur);
  }
  return { blocks: out, merges };
}

function writeOut(filePath, exportName, data) {
  const stamp = new Date().toISOString();
  const header = `// AUTO-GENERATED normalized dataset (-3)\n// Do not edit by hand.\n// Generated at: ${stamp}\n\nexport const ${exportName} = `;
  const json = JSON.stringify(data, null, 2);
  const content = `${header}${json};\n`;
  fs.writeFileSync(filePath, content, "utf8");
}

function runOne(filename, exportName) {
  const filePath = path.join(outDir, filename);
  const arr = parseExportedArray(filePath, exportName);
  let total = 0;
  const fixed = arr.map((entry) => {
    if (entry && Array.isArray(entry.contentStructured)) {
      const { blocks, merges } = mergePortugueseSummaries(
        entry.contentStructured
      );
      total += merges;
      return { ...entry, contentStructured: blocks };
    }
    return entry;
  });
  writeOut(filePath, exportName, fixed);
  console.log(`Fixed ${total} Portuguese summary blocks in ${filename}`);
}

function run() {
  runOne("results-a-3.js", "resultsA");
  runOne("results-c-3.js", "resultsC");
}

run();
