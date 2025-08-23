import path from "path";
import { pathToFileURL } from "url";

const norm = (s) => (typeof s === "string" ? s.trim().toLowerCase() : "");

const filenameNoExt = (p) => {
  const base =
    String(p || "")
      .split(/[/\\]/)
      .pop() || "";
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.substring(0, dot) : base;
};

const pathIncludesAll = (entryPath, parts) => {
  const lower = String(entryPath || "").toLowerCase();
  return parts.every((p) =>
    p ? lower.includes(String(p).toLowerCase()) : true
  );
};

const hasGenderFolder = (records) =>
  records.some((r) => {
    const p = String(r.path || "").toLowerCase();
    return (
      p.includes("/female/") ||
      p.includes("/male/") ||
      p.includes("female") ||
      p.includes("male")
    );
  });

async function loadStructuredDataset(classDirectory) {
  // Load per request (prefer dynamic import by file URL), with SSR-friendly fallback
  const isClassA = norm(classDirectory) === "classa";
  try {
    const baseDir = path.resolve(
      path.join(
        path.dirname(new URL(import.meta.url).pathname),
        "../../resources/results-data"
      )
    );
    const file = path.join(
      baseDir,
      isClassA ? "results-a-2.js" : "results-c-2.js"
    );
    const mod = await import(pathToFileURL(file).href);
    return mod.resultsA || mod.resultsC || [];
  } catch (e) {
    // Fallback for bundlers: import by module specifier so assets are included in bundle
    try {
      if (isClassA) {
        const mod = await import("../../resources/results-data/results-a-2.js");
        return mod.resultsA || [];
      } else {
        const mod = await import("../../resources/results-data/results-c-2.js");
        return mod.resultsC || [];
      }
    } catch (inner) {
      console.error("Failed to load structured dataset", e, inner);
      return [];
    }
  }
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
        ? base.filter((r) => pathIncludesAll(r.path, [gender]))
        : base;

    let match = null;
    if (catInitial && temperament) {
      match = candidates.find((r) =>
        filenameNoExt(r.path)
          .toUpperCase()
          .endsWith(catInitial + temperament)
      );
    }
    // Fallback: exact filename pattern if provided
    if (!match && input.file) {
      const target = input.file.toLowerCase();
      match = candidates.find((r) => r.filename.toLowerCase() === target);
    }

    if (match && Array.isArray(match.contentStructured)) {
      out.push(match.contentStructured);
    } else {
      out.push("content not found");
    }
  }
  return out;
}
