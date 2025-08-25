// Enforce normalized (-3) datasets only
import { resultsA as resultsA3 } from "../../resources/results-data/results-a-3.js";
import { resultsC as resultsC3 } from "../../resources/results-data/results-c-3.js";

const norm = (s) => (typeof s === "string" ? s.trim().toLowerCase() : "");

const filenameNoExt = (p) => {
  const base =
    String(p || "")
      .split(/[/\\]/)
      .pop() || "";
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.substring(0, dot) : base;
};

const splitSegs = (p) =>
  String(p || "")
    .split(/[/\\]+/)
    .map((x) => x.toLowerCase())
    .filter(Boolean);

const pathIncludesAll = (entryPath, parts) => {
  const segs = splitSegs(entryPath);
  return parts.every((p) =>
    p ? segs.includes(String(p).toLowerCase()) : true
  );
};

const hasGenderFolder = (records) =>
  records.some((r) => {
    const segs = splitSegs(r.path);
    return segs.includes("female") || segs.includes("male");
  });

async function loadStructuredDataset(classDirectory) {
  const isClassA = norm(classDirectory) === "classa";
  const dataset = isClassA ? resultsA3 : resultsC3;
  return Array.isArray(dataset) ? dataset : [];
}

// Runtime normalization for Portuguese label paragraphs like
// "Sumário de fraquezas POTENCIAIS:" or "Sumário de valores PROVÁVEIS:"
// Merge them into a single block with uppercase headline and attributes from the next block.
function mergePortugueseSummaries(blocks) {
  if (!Array.isArray(blocks)) return blocks;
  const out = [];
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
      i++; // skip merged next
      continue;
    }
    out.push(cur);
  }
  return out;
}

function pathEndsWith(entryPath, suffixRe) {
  const p = String(entryPath || "");
  return suffixRe.test(p);
}

function preferByGender(records, gender) {
  if (!gender) return records;
  const g = String(gender).toLowerCase();
  const filtered = records.filter((r) => splitSegs(r.path).includes(g));
  return filtered.length ? filtered : records;
}

// Detect concatenated dotted profile lines and split into an array
function splitDottedProfilesParagraph(text) {
  if (typeof text !== "string") return null;
  const s = text.replace(/\s+/g, " ").trim();
  // Quick check for many dots and at least two profile labels
  const hasDots = /[\.·…]{5,}/.test(s);
  if (!hasDots) return null;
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
    // Normalize slash spacing like "a/b" -> "a / b"
    desc = desc.replace(/\s*\/\s*/g, " / ").replace(/\s{2,}/g, " ");
    if (!label || !desc) continue;
    let line = `${label}: ${desc}`;
    // Ensure ending period if not present
    if (!/[.!?]$/.test(line)) line += ".";
    items.push(line);
  }
  return items.length >= 1 ? items : null;
}

export async function getOverview({
  classDirectory,
  languageDirectory,
  ageDirectory,
  genderDirectory,
}) {
  const dataset = await loadStructuredDataset(classDirectory);
  // Filter by language and age
  let candidates = dataset.filter(
    (r) =>
      pathIncludesAll(r.path, [languageDirectory, ageDirectory]) &&
      /overview\.txt$/i.test(String(r.path))
  );
  candidates = preferByGender(candidates, genderDirectory);
  const match = candidates[0] || null;
  if (match && Array.isArray(match.contentStructured)) {
    const merged = mergePortugueseSummaries(match.contentStructured);
    // Apply dotted profiles split on any block that matches the pattern
    const transformed = merged.map((b) => {
      if (b && typeof b.paragraph === "string") {
        const arr = splitDottedProfilesParagraph(b.paragraph);
        if (arr) {
          return { ...b, paragraph: arr };
        }
      }
      return b;
    });
    return transformed;
  }
  return "content not found";
}

export async function getCategoryIntroduction({
  classDirectory,
  languageDirectory,
  ageDirectory,
  genderDirectory,
  categoryDirectory,
}) {
  // Introductions exist for Class A and Class C
  if (norm(classDirectory) !== "classa" && norm(classDirectory) !== "classc") {
    return "content not found";
  }
  const dataset = await loadStructuredDataset(classDirectory);
  const cat = String(categoryDirectory || "").toLowerCase();
  const endsMap = {
    social: /social\.txt$/i,
    leadership: /leadership\.txt$/i,
    relationship: /relationship\.txt$/i,
  };
  const endRe = endsMap[cat];
  if (!endRe) return "content not found";
  // Filter by language and age dirs only; match category by filename suffix
  let candidates = dataset.filter(
    (r) =>
      pathIncludesAll(r.path, [languageDirectory, ageDirectory]) &&
      pathEndsWith(r.path, endRe)
  );
  candidates = preferByGender(candidates, genderDirectory);
  const match = candidates[0] || null;
  if (match && Array.isArray(match.contentStructured)) {
    const blocks = mergePortugueseSummaries(match.contentStructured);
    // Extract leading intro paragraphs until the first headline block.
    // Merge them into a single intro item so it appears once at the top.
    const introParas = [];
    for (const b of blocks) {
      const hasHeadline = (b.headline || "").trim().length > 0;
      const para = (b.paragraph || "").trim();
      const hasAttrs = Array.isArray(b.attributes) && b.attributes.length > 0;
      if (hasHeadline || hasAttrs) break;
      if (para) introParas.push(para);
    }
    if (introParas.length) {
      return [{ headline: "", paragraph: introParas.join("\n\n") }];
    }
    return "content not found";
  }
  return "content not found";
}

/**
 * Matches inputs against the structured datasets and returns contentStructured arrays
 * or the string "content not found" when missing. Order is preserved.
 * @param {Array<{classDirectory:string, languageDirectory:string, ageDirectory:string, genderDirectory?:string, categoryDirectory:string, temperamentAbbr?:string, file?:string}>} inputs
 * @returns {Promise<Array<Array|String>>}
 */
export async function getStructuredContents(inputs) {
  const out = [];
  for (const input of inputs) {
    const classKey = norm(input.classDirectory);
    const language = input.languageDirectory;
    const age = input.ageDirectory;
    const category = input.categoryDirectory;
    const gender = input.genderDirectory;
    const catInitial = (category || "").charAt(0).toUpperCase();
    const temperament = (input.temperamentAbbr || "").toUpperCase();

    const dataset = await loadStructuredDataset(classKey);
    // Base candidates by path segments
    const base = dataset.filter((r) =>
      pathIncludesAll(r.path, [language, age, category])
    );
    // Gender filter only if present in dataset paths
    const candidates =
      hasGenderFolder(base) && gender
        ? base.filter((r) =>
            splitSegs(r.path).includes(String(gender).toLowerCase())
          )
        : base;

    // With canonical filenames in both Class A and C (L A G C T Temperament),
    // prefer exact filename match when the generator provides it.
    let match = null;
    if (input.file) {
      const target = input.file.toLowerCase();
      match = candidates.find((r) => r.filename.toLowerCase() === target);
    }
    // Backstop: if pattern is not provided, derive by category initial + temperament suffix
    if (!match && catInitial && temperament) {
      match = candidates.find((r) =>
        filenameNoExt(r.path)
          .toUpperCase()
          .endsWith(catInitial + temperament)
      );
    }

    if (match && Array.isArray(match.contentStructured)) {
      out.push(mergePortugueseSummaries(match.contentStructured));
    } else {
      out.push("content not found");
    }
  }
  return out;
}
