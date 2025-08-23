// Generator: build a hardcoded structured results-c-2.js from src/assets/ClassC
// It scans all .txt files under src/assets/ClassC and converts their content into
// contentStructured arrays ({headline, paragraph}) and writes the module.

const fs = require("fs");
const path = require("path");
const iconv = require("iconv-lite");

const ASSETS_ROOT = path.resolve(__dirname, "../../../../src/assets/ClassC");
const ASSETS_BASE = path.resolve(__dirname, "../../../../src/assets");
const TARGET = path.resolve(__dirname, "../results-c-2.js");

function parseHtmlProfile(html) {
  if (typeof html !== "string") return [];
  const result = [];
  // Helper: detect a Key Characteristics heading in multiple languages/variants
  function isKeyCharacteristicsLabel(text) {
    if (!text) return false;
    const t = String(text).trim();
    // Match examples:
    //  - KEY CHARACTERISTICS
    //  - CARACTERISTICAS CLAVES ... (Spanish)
    //  - CARCTERISTICAS CLAVES ... (common missing 'A')
    //  - Allow accents in CARACTERÍSTICAS
    //  - CARACTERÍSTICAS CHAVES ... (Portuguese)
    const re =
      /^(KEY\s+CHARACTERISTICS|CAR(A)?CTER[ÍI]?STICAS\s+(CLAVES|CHAVES))/i;
    return re.test(t);
  }
  // Convert numbered paragraphs (1., 2., ...) into arrays for easier frontend use
  function normalizeNumberedParagraph(paragraph) {
    if (!paragraph || typeof paragraph !== "string") return paragraph;
    const lines = paragraph
      .split(/<br\s*\/?\>/i)
      .map((s) => s.replace(/<[^>]+>/g, "").trim())
      .filter(Boolean);
    const numbered = lines.filter((l) => /^\s*\d+\./.test(l));
    if (numbered.length >= 2) {
      return numbered.map((l) => l.replace(/^\s*\d+\.\s*/, "").trim());
    }
    return paragraph;
  }
  // Extract KEY CHARACTERISTICS list from following columns, if present
  function extractKeyCharacteristicsParagraph(fullHtml) {
    try {
      // Find the <p> that contains a Key Characteristics label in any supported language/variant
      const pBlocks = fullHtml.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];
      const pMatch = pBlocks.find((p) =>
        isKeyCharacteristicsLabel(
          p
            .replace(/^<p[^>]*>/i, "")
            .replace(/<\/p>$/i, "")
            .replace(/<[^>]+>/g, "")
            .trim()
        )
      );
      if (!pMatch) return "";
      // Determine the slice after the matched <p> block
      const startIdx = fullHtml.indexOf(pMatch) + pMatch.length;
      const afterP = fullHtml.slice(startIdx);
      // Limit search to content before the next paragraph to avoid over-capturing
      const untilNextP = afterP.split(/<p\b/i)[0] || afterP;
      const cols =
        untilNextP.match(
          /<div[^>]*class=["'][^"']*\bcolumn\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi
        ) || [];
      const lines = [];
      for (const col of cols) {
        const inner = col.replace(/^<div[^>]*>/i, "").replace(/<\/div>$/i, "");
        const parts = inner
          .split(/<br\s*\/?\>/i)
          .map((s) => s.replace(/<[^>]+>/g, "").trim())
          .filter(Boolean);
        lines.push(...parts);
      }
      return lines; // return array of characteristics
    } catch {
      return [];
    }
  }
  const keyCharsList = extractKeyCharacteristicsParagraph(html);
  let paragraphBlocks = html.match(/<p\b[^>]*>(.*?)<\/p>/gis);
  if (!paragraphBlocks) paragraphBlocks = [html];
  for (const block of paragraphBlocks) {
    let inner = block
      .replace(/^<p[^>]*>/i, "")
      .replace(/<\/p>$/i, "")
      .replace(/\r?\n/g, "")
      .trim()
      .replace(/<(?!br\b)[^>]+>/gi, "");
    // If a Summary-label appears mid-paragraph, split into two logical parts
    const midSummary = inner.match(
      /\b((Summary of [^:]{1,100}:)|(Resumen de [^:]{1,100}:)|(Resumo de [^:]{1,100}:))/i
    );
    if (midSummary && midSummary.index > 0) {
      const before = inner.slice(0, midSummary.index).trim();
      const after = inner.slice(midSummary.index).trim();
      if (before) {
        // Try to parse 'before' into a headline + paragraph using the same heuristics
        const beforeParts = before
          .split(/<br\s*\/?\>/i)
          .map((p) => p.trim())
          .filter(Boolean);
        if (beforeParts.length >= 2 && !/^\s*\d+\./.test(beforeParts[0])) {
          const bh = beforeParts[0].replace(/:$/, "").toUpperCase();
          const bp = beforeParts.slice(1).join(" <br /> ").trim();
          if (bp) result.push({ headline: bh, paragraph: bp });
        } else {
          const cidx = before.indexOf(":");
          if (cidx > 0 && cidx < 100) {
            const bh = before
              .slice(0, cidx)
              .trim()
              .replace(/:$/, "")
              .toUpperCase();
            const bp = before.slice(cidx + 1).trim();
            if (bp) result.push({ headline: bh, paragraph: bp });
          } else {
            result.push({ headline: "", paragraph: before });
          }
        }
      }
      inner = after; // continue processing with label at start
    }
    // Detect pure numbered list paragraphs and merge with preceding SUMMARY OF ... when present
    const rawLines = inner
      .split(/<br\s*\/?\>/i)
      .map((s) => s.replace(/<[^>]+>/g, "").trim())
      .filter(Boolean);
    const numberedLines = rawLines.filter((l) => /^\s*\d+\./.test(l));
    const isPureNumberedList =
      rawLines.length >= 2 && rawLines.length === numberedLines.length;
    if (isPureNumberedList) {
      const items = numberedLines.map((l) =>
        l.replace(/^\s*\d+\.\s*/, "").trim()
      );
      const last = result[result.length - 1];
      if (last && /\bSUMMARY OF\b/i.test(last.headline || "")) {
        last.attributes = items;
        last.paragraph = "";
      } else {
        result.push({ headline: "", paragraph: "", attributes: items });
      }
      continue;
    }
    // Special-case: KEY CHARACTERISTICS (multi-language) headline should include the following columns as attributes
    if (isKeyCharacteristicsLabel(inner)) {
      const headline = inner.replace(/:$/, "").toUpperCase();
      const paragraph = Array.isArray(keyCharsList) ? keyCharsList : [];
      result.push({ headline, paragraph: "", attributes: paragraph });
      continue;
    }
    // If paragraph starts with a summary label, move it to headline
    const summaryMatch = inner.match(
      /^\s*((Summary of [^:]{1,100}:)|(Resumen de [^:]{1,100}:)|(Resumo de [^:]{1,100}:))/i
    );
    if (summaryMatch) {
      const rawHeadline = summaryMatch[1].replace(/:$/, "");
      const headline = rawHeadline.toUpperCase();
      const paragraph = normalizeNumberedParagraph(
        inner.slice(summaryMatch[0].length).trim()
      );
      if (Array.isArray(paragraph)) {
        result.push({ headline, paragraph: "", attributes: paragraph });
      } else {
        result.push({ headline, paragraph });
      }
      continue;
    }
    const parts = inner
      .split(/<br\s*\/?\>/i)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      // If the first part is a numbered item, don't treat it as headline
      if (/^\s*\d+\./.test(parts[0])) {
        const paragraph = normalizeNumberedParagraph(
          parts.join(" <br /> ").trim()
        );
        if (
          (Array.isArray(paragraph) && paragraph.length) ||
          (!Array.isArray(paragraph) && paragraph)
        ) {
          if (Array.isArray(paragraph)) {
            result.push({ headline: "", paragraph: "", attributes: paragraph });
          } else {
            result.push({ headline: "", paragraph });
          }
        }
        continue;
      }
      const headline = parts[0].replace(/:$/, "").toUpperCase();
      const paragraph = normalizeNumberedParagraph(
        parts.slice(1).join(" <br /> ").trim()
      );
      if (
        (Array.isArray(paragraph) && paragraph.length) ||
        (!Array.isArray(paragraph) && paragraph)
      ) {
        if (Array.isArray(paragraph)) {
          result.push({ headline, paragraph: "", attributes: paragraph });
        } else {
          result.push({ headline, paragraph });
        }
      }
      continue;
    }
    const colonIdx = inner.indexOf(":");
    if (colonIdx > 0 && colonIdx < 100) {
      const headline = inner
        .slice(0, colonIdx)
        .trim()
        .replace(/:$/, "")
        .toUpperCase();
      const paragraph = normalizeNumberedParagraph(
        inner.slice(colonIdx + 1).trim()
      );
      if (
        (Array.isArray(paragraph) && paragraph.length) ||
        (!Array.isArray(paragraph) && paragraph)
      ) {
        if (Array.isArray(paragraph)) {
          result.push({ headline, paragraph: "", attributes: paragraph });
        } else {
          result.push({ headline, paragraph });
        }
        continue;
      }
    }
    // Treat standalone ALL-CAPS lines as headlines with empty paragraph
    const maybeHeadline = inner.replace(/:$/, "").trim();
    if (
      maybeHeadline &&
      maybeHeadline === maybeHeadline.toUpperCase() &&
      maybeHeadline !== maybeHeadline.toLowerCase()
    ) {
      result.push({ headline: maybeHeadline, paragraph: "" });
      continue;
    }
    if (inner) result.push({ headline: "", paragraph: inner });
  }
  return result;
}

function ensureHtml(text) {
  if (!text) return "";
  const looksHtml = /<p\b[^>]*>|<br\s*\/?\>/i.test(text);
  if (looksHtml) return text;
  // Wrap plain text paragraphs split by blank lines
  const paras = String(text)
    .split(/\r?\n\s*\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return paras.map((p) => `<p>${p}</p>`).join("\n");
}

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".txt"))
      out.push(full);
  }
  return out;
}

function toModule(entries) {
  const header = `// AUTO-GENERATED from assets: Hardcoded structured content for Class C (results-c-2)\n// Do not edit by hand.\n\n`;
  const open = "export const resultsC = [\n";
  const body = entries
    .map((e) => {
      const obj = {
        filename: e.filename,
        path: e.path,
        contentStructured: e.contentStructured,
      };
      return "  " + JSON.stringify(obj, null, 2).replace(/\n/g, "\n  ");
    })
    .join(",\n");
  const close = "\n];\n";
  return header + open + body + close;
}

function run() {
  if (!fs.existsSync(ASSETS_ROOT)) {
    console.error("Assets root not found at", ASSETS_ROOT);
    process.exit(1);
  }
  const files = walk(ASSETS_ROOT);
  if (!files.length) {
    console.error("No .txt files found under", ASSETS_ROOT);
    process.exit(1);
  }
  const entries = files.map((f) => {
    const buf = fs.readFileSync(f);
    let raw;
    try {
      raw = iconv.decode(buf, "utf8");
      if (/\uFFFD/.test(raw)) raw = iconv.decode(buf, "win1252");
    } catch {
      raw = buf.toString("utf8");
    }
    const html = ensureHtml(raw);
    const blocks = parseHtmlProfile(html);
    return {
      filename: path.basename(f, ".txt"),
      // store path relative to src/assets to avoid absolute machine paths
      path: path.relative(ASSETS_BASE, f),
      contentStructured: blocks,
    };
  });
  const mod = toModule(entries);
  fs.writeFileSync(TARGET, mod, "utf8");
  console.log(
    `Wrote ${entries.length} entries to ${path.relative(process.cwd(), TARGET)}`
  );
}

run();
