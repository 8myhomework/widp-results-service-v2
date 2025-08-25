// Convert dotted "Profile........description" paragraphs into arrays in -3 datasets.
// Handles English, Spanish, and Portuguese label variants. Rewrites results-a-3.js and results-c-3.js.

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

function writeOut(filePath, exportName, data) {
  const stamp = new Date().toISOString();
  const header = `// AUTO-GENERATED normalized dataset (-3)\n// Do not edit by hand.\n// Generated at: ${stamp}\n\nexport const ${exportName} = `;
  const json = JSON.stringify(data, null, 2);
  const content = `${header}${json};\n`;
  fs.writeFileSync(filePath, content, "utf8");
}

function splitDottedProfilesParagraph(text) {
  if (typeof text !== "string") return null;
  const s = text.replace(/\s+/g, " ").trim();
  if (!/[\.·…]{5,}/.test(s)) return null;
  const labelGroup =
    "(Social Profile|Leadership Profile|Relationship Profile|" +
    "Perfil Social|Perfil de Lideran[çc]a|Perfil de Relacionamento|" +
    "Perfil de Relaci[oó]n(?:amiento)?)";
  const re = new RegExp(
    labelGroup +
      "\\s*[\\.·…]{3,}\\s*" +
      "([^\\n]+?)" +
      "(?=\\s+" +
      labelGroup +
      "\\s*[\\.·…]{3,}|$)",
    "gi"
  );
  const items = [];
  let m;
  while ((m = re.exec(s))) {
    const label = (m[1] || "").trim();
    let desc = (m[2] || "").trim();
    // Remove any leading dotted/ellipsis separators accidentally captured
    desc = desc.replace(/^[\s\.·…]+/, "");
    desc = desc.replace(/\s*\/\s*/g, " / ").replace(/\s{2,}/g, " ");
    if (!label || !desc) continue;
    let line = `${label}: ${desc}`;
    if (!/[.!?]$/.test(line)) line += ".";
    items.push(line);
  }
  // Convert even if single item found
  return items.length >= 1 ? items : null;
}

function transformEntry(entry) {
  if (!entry || !Array.isArray(entry.contentStructured)) return entry;
  const contentStructured = entry.contentStructured.map((b) => {
    if (b && typeof b.paragraph === "string") {
      const arr = splitDottedProfilesParagraph(b.paragraph);
      if (arr) return { ...b, paragraph: arr };
    }
    return b;
  });
  return { ...entry, contentStructured };
}

function runOne(filename, exportName) {
  const filePath = path.join(outDir, filename);
  const arr = parseExportedArray(filePath, exportName);
  let changes = 0;
  const fixed = arr.map((entry) => {
    const before = JSON.stringify(entry);
    const after = transformEntry(entry);
    if (JSON.stringify(after) !== before) changes++;
    return after;
  });
  writeOut(filePath, exportName, fixed);
  console.log(
    `Applied dotted-profile fixes to ${changes} entries in ${filename}`
  );
}

function run() {
  runOne("results-a-3.js", "resultsA");
  runOne("results-c-3.js", "resultsC");
}

run();
