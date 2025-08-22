import { resultsContent } from "../../resources/results-data/result.js";

// Known temperament abbreviations (without category initial)
const TEMPERAMENTS = new Set([
  "C",
  "CC",
  "CP",
  "IS",
  "ISC",
  "ISP",
  "M",
  "MC",
  "MP",
  "P",
  "PC",
  "PIS",
  "PM",
  "PS",
  "S",
  "SC",
  "SP",
]);

// Normalize directory labels to consistent casing for comparisons
const norm = (s) => (typeof s === "string" ? s.trim().toLowerCase() : "");

const filenameNoExt = (p) => {
  const base = p.split(/[/\\]/).pop() || "";
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.substring(0, dot) : base;
};

const pathIncludesAll = (entryPath, parts) => {
  const segs = entryPath.split(/[/\\]/).map((x) => x.toLowerCase());
  return parts.every((p) => (p ? segs.includes(p.toLowerCase()) : true));
};

const deriveTemperamentFromFile = (file, category) => {
  if (!file || !category) return null;
  const f = file.toUpperCase();
  const cat = category[0].toUpperCase();
  for (const t of TEMPERAMENTS) {
    if (f.endsWith(cat + t)) return t;
  }
  return null;
};

/**
 * Finds and returns matching contents for the given input array.
 * Prefers structured matching by path segments and filename suffix
 * (category initial + temperament), with graceful legacy fallbacks.
 *
 * @param {Array<Object>} inputs - Array of input objects with file and directory info.
 * @param {string} inputs[].classDirectory - The class directory (e.g., "ClassA", "ClassC").
 * @param {string} inputs[].file - (Legacy) filename pattern; used as fallback.
 * @param {string} inputs[].ageDirectory - The age directory.
 * @param {string} inputs[].languageDirectory - The language directory.
 * @param {string} inputs[].categoryDirectory - The category directory.
 * @param {string} [inputs[].genderDirectory] - Optional gender directory.
 * @param {string} [inputs[].temperamentAbbr] - Optional temperament code (e.g., C, CC, P, IS, ...).
 * @returns {Array<string>} Array of matched content strings.
 */
export const getMatchingContents = (inputs) => {
  const matchedContents = [];
  const results = resultsContent;

  for (const input of inputs) {
    const classKey = norm(input.classDirectory); // classa or classc
    const category = norm(input.categoryDirectory);
    const catInitial = (input.categoryDirectory || "").charAt(0).toUpperCase();
    const temperamentAbbr = (
      input.temperamentAbbr ||
      deriveTemperamentFromFile(input.file, input.categoryDirectory) ||
      ""
    ).toUpperCase();

    const classArray = results[classKey];
    if (!classArray) {
      console.warn(
        `Unknown class directory: ${input.classDirectory} -> ${classKey}`
      );
      continue;
    }

    // First attempt: structured path match + filename suffix (catInitial + temperament)
    let structuredMatch = null;
    if (category && temperamentAbbr) {
      // Filter by language/age/category first
      const baseCandidates = classArray.filter((r) =>
        pathIncludesAll(r.path, [
          input.languageDirectory,
          input.ageDirectory,
          input.categoryDirectory,
        ])
      );

      // Only filter by gender if dataset paths actually include gender folders
      const hasGenderFolders = baseCandidates.some((r) => {
        const p = r.path.toLowerCase();
        return (
          p.includes("\\female\\") ||
          p.includes("/female/") ||
          p.includes("\\male\\") ||
          p.includes("/male/")
        );
      });

      const candidates =
        hasGenderFolders && input.genderDirectory
          ? baseCandidates.filter((r) =>
              pathIncludesAll(r.path, [input.genderDirectory])
            )
          : baseCandidates;
      structuredMatch = candidates.find((r) =>
        filenameNoExt(r.path)
          .toUpperCase()
          .endsWith(catInitial + temperamentAbbr)
      );
    }

    if (structuredMatch) {
      matchedContents.push(structuredMatch.content);
    } else {
      // Legacy exact filename match (case-insensitive)
      const normalizedFilename = (input.file || "").toLowerCase();
      const legacy = classArray.find(
        (r) => r.filename.toLowerCase() === normalizedFilename
      );
      if (legacy) {
        matchedContents.push(legacy.content);
      } else {
        console.warn(
          `Content not found for: class=${classKey}, cat=${category}, temp=${temperamentAbbr} (file=${input.file})`
        );
      }
    }

    // For classC, also try to match the extra intro/overview content
    if (classKey === "classc") {
      const extraFilename = getClassCKey(input).toLowerCase();
      const extra = classArray.find(
        (r) => r.filename.toLowerCase() === extraFilename
      );
      if (extra) {
        matchedContents.push(extra.content);
      }
    }
  }

  return matchedContents;
};

/**
 * Builds the extra filename for classC content lookup (e.g., "Adult English Leadership").
 */
export const getClassCKey = (input) => {
  return `${input.ageDirectory} ${input.languageDirectory} ${input.categoryDirectory}`;
};
