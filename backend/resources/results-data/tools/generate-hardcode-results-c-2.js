// One-off generator to hardcode structured content into results-c-2.js
// Reads the existing file, extracts filename/path/content, parses HTML into blocks,
// and writes back results-c-2.js with contentStructured arrays and no runtime transforms.

const fs = require("fs");
const path = require("path");

const TARGET = path.resolve(__dirname, "../results-c-2.js");

function parseHtmlProfile(html) {
  if (typeof html !== "string") return [];
  const result = [];
  let paragraphBlocks = html.match(/<p\b[^>]*>(.*?)<\/p>/gis);
  if (!paragraphBlocks) paragraphBlocks = [html];
  for (const block of paragraphBlocks) {
    const inner = block
      .replace(/^<p[^>]*>/i, "")
      .replace(/<\/p>$/i, "")
      .replace(/\\n/g, "")
      .trim()
      .replace(/<(?!br\b)[^>]+>/gi, "");
    const parts = inner
      .split(/<br\s*\/?\>/i)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      const headline = parts[0].replace(/:$/, "");
      const paragraph = parts.slice(1).join(" ").trim();
      if (paragraph)
        result.push({ headline: headline.toUpperCase(), paragraph });
      continue;
    }
    const colonIdx = inner.indexOf(":");
    if (colonIdx > 0 && colonIdx < 100) {
      const headline = inner.slice(0, colonIdx).trim();
      const paragraph = inner.slice(colonIdx + 1).trim();
      if (paragraph) {
        result.push({
          headline: headline.replace(/:$/, "").toUpperCase(),
          paragraph,
        });
        continue;
      }
    }
    // Standalone ALL-CAPS lines should be headlines with empty paragraph
    const maybeHeadline = inner.replace(/:$/, "").trim();
    if (
      maybeHeadline &&
      maybeHeadline === maybeHeadline.toUpperCase() &&
      maybeHeadline !== maybeHeadline.toLowerCase()
    ) {
      result.push({ headline: maybeHeadline, paragraph: "" });
      continue;
    }
    if (inner) {
      result.push({ headline: "", paragraph: inner });
    }
  }
  return result;
}

function unescapeJsString(s) {
  return s
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t")
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, "\\");
}

function extractEntries(text) {
  const lines = text.split(/\r?\n/);
  const entries = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.includes("filename:")) {
      // Parse filename line
      const fnMatch = line.match(/filename:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
      if (!fnMatch) {
        i++;
        continue;
      }
      const filename = fnMatch[1].replace(/\\"/g, '"');

      // path may be on same or next line
      i++;
      let pathLine = lines[i] || "";
      while (!pathLine.includes("path:") && i < lines.length - 1) {
        i++;
        pathLine = lines[i] || "";
      }
      const pMatch = pathLine.match(/path:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
      if (!pMatch) {
        i++;
        continue;
      }
      const pth = pMatch[1].replace(/\\"/g, '"');

      // content starts after path, possibly same or following lines
      i++;
      let contentStartLine = lines[i] || "";
      while (!contentStartLine.includes("content:") && i < lines.length - 1) {
        i++;
        contentStartLine = lines[i] || "";
      }
      const cs = contentStartLine;
      const qMatch = cs.match(/content:\s*(["'])/);
      if (!qMatch) {
        i++;
        continue;
      }
      const quote = qMatch[1];
      // Capture from first quote to closing unescaped quote
      let buf = "";
      let rest = cs.slice(cs.indexOf(quote) + 1);
      buf += rest + "\n";
      let closed = false;
      while (i < lines.length - 1) {
        i++;
        const l = lines[i];
        let j = 0;
        while (j < l.length) {
          if (l[j] === quote) {
            // check if escaped
            let backslashes = 0;
            let k = j - 1;
            while (k >= 0 && l[k] === "\\") {
              backslashes++;
              k--;
            }
            if (backslashes % 2 === 0) {
              // unescaped closing quote
              buf += l.slice(0, j);
              closed = true;
              // advance j to end to break
              j = l.length;
              break;
            }
          }
          j++;
        }
        if (!closed) {
          buf += l + "\n";
        } else {
          break;
        }
      }
      const content = unescapeJsString(buf);
      entries.push({ filename, path: pth, content });
    } else {
      i++;
    }
  }
  return entries;
}

function generateFile(entries) {
  const header = `// AUTO-GENERATED: Hardcoded structured content for Class C (results-c-2)\n// Do not edit by hand. Source was converted from HTML strings to structured arrays.\n\n`;
  const open = "export const resultsC = [\n";
  const parts = entries.map((e) => {
    const blocks = parseHtmlProfile(e.content);
    const blocksLiteral = JSON.stringify(blocks, null, 2)
      .replace(/\n/g, "\n")
      .replace(/\\/g, "\\");
    const obj = `  {\n    filename: ${JSON.stringify(
      e.filename
    )},\n    path: ${JSON.stringify(
      e.path
    )},\n    contentStructured: ${blocksLiteral}\n  }`;
    return obj;
  });
  const close = "\n];\n";
  return header + open + parts.join(",\n") + close;
}

function run() {
  const src = fs.readFileSync(TARGET, "utf8");
  const entries = extractEntries(src);
  if (!entries.length) {
    console.error("No entries found. Aborting.");
    process.exit(1);
  }
  const out = generateFile(entries);
  fs.writeFileSync(TARGET, out, "utf8");
  console.log(
    `Converted ${entries.length} entries to hardcoded structured format.`
  );
}

run();
