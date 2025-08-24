import { generateFilePattern } from "./utils/score-pdf-mapping.js";
import {
  getStructuredContents,
  getOverview,
  getCategoryIntroduction,
} from "./utils/structured-content-finder.js";
import {
  categories,
  temperaments,
} from "../resources/behavior-areas/classifications.js";

// Returns HTML content array based on the scoring/body payload
export const contentHtml = (req, res) => {
  try {
    const payload = generateFilePattern(req.body);
    // payload.pdfContent is HTML ensured by content-finder
    return res.json({ scores: payload.scores, content: payload.pdfContent });
  } catch (err) {
    console.error("contentHtml error:", err);
    return res.status(500).json({ message: "Failed to generate HTML content" });
  }
};

// Returns parsed, non-HTML iterable objects based on the scoring/body payload
export const contentStructured = async (req, res) => {
  try {
    // Use the same scoring and input-building logic, but fetch from structured datasets
    const payload = generateFilePattern(req.body);
    const inputsFromPayload =
      payload?.pdfContentInputs || payload?.inputs || null;

    let builtInputs = inputsFromPayload;
    if (!builtInputs) {
      // Reconstruct the inputs shape using classifications and computed scores
      const { language, ageRange, gender, class: klass } = req.body || {};
      const langLower = String(language || "").toLowerCase();
      const classLower = String(klass || "").toLowerCase();
      // For canonical naming, include gender when provided and always include class initial
      const includeGender = Boolean(gender);
      const includeClass = true;
      const langInitial = (language || "")[0]?.toLowerCase() || "";
      const ageInitial = (ageRange || "")[0]?.toLowerCase() || "";
      const genderInitial = gender ? String(gender)[0].toLowerCase() : "";
      const classInitial = klass ? String(klass)[0].toLowerCase() : "";

      const areaTotals = payload?.scores || { L: 0, S: 0, R: 0 };

      builtInputs = categories.map((category) => {
        const areaKey = category?.[0]?.toUpperCase();
        const categoryScore = areaTotals[areaKey];
        const temperament = temperaments.find((t) =>
          t.ranges.includes(categoryScore)
        );
        const temperamentAbbr = temperament
          ? temperament.abbreviation.toLowerCase()
          : "unknown";
        const catInitial = category[0].toLowerCase();

        let pattern = langInitial + ageInitial;
        if (includeGender) pattern += genderInitial;
        if (includeClass) pattern += classInitial;
        pattern += catInitial + temperamentAbbr;

        return {
          classDirectory: `Class${klass}`,
          scores: areaTotals,
          languageDirectory: language,
          ageDirectory: ageRange,
          genderDirectory: gender || null,
          categoryDirectory: category,
          temperamentAbbr: temperament ? temperament.abbreviation : undefined,
          file: pattern,
        };
      });
    }

    // Fetch main structured blocks per category
    const structured = await getStructuredContents(builtInputs);

    // Fetch overview (exists for both Class A and Class C)
    const { language, ageRange, gender, class: klass } = req.body || {};
    const overview = await getOverview({
      classDirectory: `Class${klass}`,
      languageDirectory: language,
      ageDirectory: ageRange,
      genderDirectory: gender || null,
    });

    // Map results to named buckets for frontend clarity
    const contentByCategory = {
      social: undefined,
      leadership: undefined,
      relationship: undefined,
    };

    for (let i = 0; i < builtInputs.length; i++) {
      const cat = String(builtInputs[i]?.categoryDirectory || "").toLowerCase();
      if (cat === "social" || cat === "leadership" || cat === "relationship") {
        let blocks = structured[i];
        // Prepend introductions for Class A and C when available
        if (
          (String(klass).toLowerCase() === "a" ||
            String(klass).toLowerCase() === "c") &&
          Array.isArray(blocks)
        ) {
          const intro = await getCategoryIntroduction({
            classDirectory: `Class${klass}`,
            languageDirectory: language,
            ageDirectory: ageRange,
            genderDirectory: gender || null,
            categoryDirectory: cat,
          });
          if (Array.isArray(intro) && intro.length) {
            blocks = [...intro, ...blocks];
          }
        }
        contentByCategory[cat] = blocks;
      }
    }

    // Ensure all keys exist even if a category was missing; default to "content not found"
    for (const key of ["social", "leadership", "relationship"]) {
      if (typeof contentByCategory[key] === "undefined") {
        contentByCategory[key] = "content not found";
      }
    }

    return res.json({
      scores: payload.scores,
      overview,
      content: contentByCategory,
    });
  } catch (err) {
    console.error("contentStructured error:", err);
    return res
      .status(500)
      .json({ message: "Failed to generate structured content" });
  }
};
