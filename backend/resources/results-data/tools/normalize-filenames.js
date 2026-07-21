// Normalize filenames to canonical pattern and strip any HTML tags from strings.
// Canonical: Language, Age, Gender, Class, Type, Temperament
// Example: EAMALC = English, Adult, Male, Class A, Leadership, Choleric

const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..");
const logFile = path.join(outDir, "normalize-run.log");

function flog(msg) {
  try {
    fs.appendFileSync(
      logFile,
      `[${new Date().toISOString()}] ${msg}\n`,
      "utf8"
    );
  } catch (_) {}
}

const LANG_MAP = {
  english: "E",
  spanish: "S",
  portuguese: "P",
};

const AGE_MAP = {
  adult: "A",
  youth: "Y",
};

const TYPE_MAP = {
  social: "S",
  leadership: "L",
  relationship: "R",
};

const stripTags = (s) =>
  typeof s === "string"
    ? s
        .replace(/<[^>]*>/g, "")
        .replace(/\s+/g, " ")
        .trim()
    : s;

// Replace the basename of a path with the provided base (no extension)
function replaceBasename(p, baseNoExt) {
  const segs = String(p || "").split(/[/\\]+/);
  if (!segs.length) return `${baseNoExt}.txt`;
  segs[segs.length - 1] = `${baseNoExt}.txt`;
  return segs.join("\\");
}

function detectLanguageInitial(entry) {
  const segs = String(entry.path || "")
    .toLowerCase()
    .split(/[/\\]+/);
  const lang = segs.find(
    (s) => s === "english" || s === "spanish" || s === "portuguese"
  );
  return LANG_MAP[lang] || "";
}

function detectAgeInitial(entry) {
  const segs = String(entry.path || "")
    .toLowerCase()
    .split(/[/\\]+/);
  const age = segs.find((s) => s === "adult" || s === "youth");
  return AGE_MAP[age] || "";
}

function detectClassInitial(entry) {
  const segs = String(entry.path || "")
    .toLowerCase()
    .split(/[/\\]+/);
  if (segs.includes("classa")) return "A";
  if (segs.includes("classc")) return "C";
  return "";
}

function detectTypeInitial(entry) {
  // Prefer folder segment if present, else infer from existing filename third/fifth char.
  const segs = String(entry.path || "")
    .toLowerCase()
    .split(/[/\\]+/);
  const typeSeg = segs.find(
    (s) => s === "social" || s === "leadership" || s === "relationship"
  );
  if (typeSeg) return TYPE_MAP[typeSeg];
  const fn = (entry.filename || "").toUpperCase();
  // For Class C short codes like EALC, 3rd char is type
  if (fn.length >= 3) return fn.charAt(2);
  // For Class A codes like EAFALC, 5th char is type
  if (fn.length >= 5) return fn.charAt(4);
  return "";
}

function detectTemperamentCode(entry) {
  const fn = (entry.filename || "").toUpperCase().replace(/\s+/g, "");
  const cls = detectClassInitial(entry);
  let suffix = "";
  if (cls === "C") {
    // Pattern likely L=3rd char then temperament from 4th onward
    if (fn.length >= 4) suffix = fn.slice(3);
  } else if (cls === "A") {
    // Pattern: Lang(1) Age(2) Gen(3?) Class(4?) Type(5?) then temperament
    // We'll find the type initial position by looking up the type we detected
    const typeInitial = detectTypeInitial(entry) || "";
    const idx = typeInitial ? fn.indexOf(typeInitial) : -1;
    if (idx >= 0) suffix = fn.slice(idx + 1);
  }
  return suffix || "";
}

function detectGenderInitial(entry) {
  const segs = String(entry.path || "")
    .toLowerCase()
    .split(/[/\\]+/);
  if (segs.includes("female")) return "F";
  if (segs.includes("male")) return "M";
  // Missing gender
  return "";
}

function cleanContentStructured(arr) {
  if (!Array.isArray(arr)) return arr;
  // First pass: strip tags and normalize whitespace
  const cleaned = arr.map((item) => {
    const out = {
      headline: stripTags(item.headline || ""),
      paragraph: stripTags(item.paragraph || ""),
    };
    if (Array.isArray(item.attributes)) {
      out.attributes = item.attributes.map((x) => stripTags(x));
    }
    return out;
  });

  // Second pass: Portuguese fix — merge label paragraph "Sumário de fraquezas POTENCIAIS:" into next attributes block
  let ptMerges = 0;
  const result = [];
  for (let i = 0; i < cleaned.length; i++) {
    const cur = cleaned[i] || {};
    const next = cleaned[i + 1] || null;
    const hasPtSummaryLabel =
      !cur.headline &&
      typeof cur.paragraph === "string" &&
      /sum[áa]rio\s+de\s+(fraquezas\s+potenciais|valores\s+prov[áa]veis)\s*:?/i.test(
        cur.paragraph
      );

    if (hasPtSummaryLabel && next && Array.isArray(next.attributes)) {
      // Build a single normalized block with uppercase headline and attributes from next
      const headline = cur.paragraph
        .replace(/\s*:$/, "")
        .trim()
        .toLocaleUpperCase("pt");
      result.push({ headline, paragraph: "", attributes: next.attributes });
      ptMerges++;
      i++; // skip the next one since we've merged it
      continue;
    }
    result.push(cur);
  }
  if (ptMerges > 0) {
    // Best-effort progress signal when running the normalizer standalone
    try {
      console.log(`Applied Portuguese summary merges: ${ptMerges}`);
    } catch (_) {}
    flog(`Applied Portuguese summary merges: ${ptMerges}`);
  }
  return result;
}

function normalizeEntries(entry) {
  const L = detectLanguageInitial(entry);
  const A = detectAgeInitial(entry);
  const C = detectClassInitial(entry);
  const T = detectTypeInitial(entry);
  const Temp = detectTemperamentCode(entry);
  const G = detectGenderInitial(entry); // may be ''

  const contentStructured = cleanContentStructured(entry.contentStructured);

  // Keep original filename for non-profile or unknown patterns (no type or temperament)
  if (!T || !Temp) {
    return [
      {
        filename: String(entry.filename || "")
          .replace(/\s+/g, " ")
          .trim(),
        path: entry.path,
        contentStructured,
      },
    ];
  }

  const build = (gender) => {
    const code = `${L}${A}${gender}${C}${T}${Temp}`;
    return {
      filename: code,
      path: replaceBasename(entry.path, code),
      contentStructured,
    };
  };

  if (G) {
    return [build(G)];
  }
  // Gender missing: duplicate both Female and Male
  return [build("F"), build("M")];
}

function writeOut(filename, varName, data) {
  const stamp = new Date().toISOString();
  const header = `// AUTO-GENERATED normalized dataset (-3)\n// Do not edit by hand.\n// Generated at: ${stamp}\n\nexport const ${varName} = `;
  const json = JSON.stringify(data, null, 2);
  const content = `${header}${json};\n`;
  fs.writeFileSync(path.join(outDir, filename), content, "utf8");
  console.log(`Wrote ${data.length} entries to ${filename} at ${stamp}`);
}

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
  try {
    return JSON.parse(arrayStr);
  } catch (e) {
    // Try to sanitize stray trailing commas
    const sanitized = arrayStr.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(sanitized);
  }
}

function run() {
  console.log(
    "Starting normalization to -3 datasets (Portuguese fixes enabled)..."
  );
  flog("START normalizer run");
  const a2Path = path.join(outDir, "results-a-2.js");
  const c2Path = path.join(outDir, "results-c-2.js");
  const resultsA2 = parseExportedArray(a2Path, "resultsA");
  const resultsC2 = parseExportedArray(c2Path, "resultsC");
  const outA = Array.isArray(resultsA2)
    ? resultsA2.flatMap(normalizeEntries)
    : [];
  const outC = Array.isArray(resultsC2)
    ? resultsC2.flatMap(normalizeEntries)
    : [];

  // Final sweep: enforce canonical filename structure strictly
  const enforce = (rec) => {
    const fn = String(rec.filename || "")
      .toUpperCase()
      .replace(/\s+/g, "");
    if (fn.length < 6) return rec; // keep as-is for non-profile entries
    const L = /^(E|S|P)/.test(fn) ? fn[0] : "E";
    const A = fn[1] && /^(A|Y)$/.test(fn[1]) ? fn[1] : "A";
    const G = fn[2] === "M" || fn[2] === "F" ? fn[2] : "F";
    const C = fn[3] && /^(A|C)$/.test(fn[3]) ? fn[3] : "C";
    const T = fn[4] && /^(S|L|R)$/.test(fn[4]) ? fn[4] : "S";
    const Temp = fn.slice(5);
    return { ...rec, filename: `${L}${A}${G}${C}${T}${Temp}` };
  };

  // Only adjust path basenames for canonical six-part filenames (LAGCTTemp)
  const CANON_RE = /^[ESP][AY][MF][AC][SLR][A-Z]+$/;
  const withCanonPath = (rec) => {
    const fn = String(rec.filename || "");
    if (CANON_RE.test(fn)) {
      return { ...rec, path: replaceBasename(rec.path, fn) };
    }
    return rec;
  };

  const outAFinal = outA.map(enforce).map(withCanonPath);
  const outCFinal = outC.map(enforce).map(withCanonPath);

  writeOut("results-a-3.js", "resultsA", outAFinal);
  writeOut("results-c-3.js", "resultsC", outCFinal);
  flog(`DONE write -3 files: A=${outAFinal.length}, C=${outCFinal.length}`);
}

run();
