import * as fs from "fs";
import * as path from "path";
import { generateFilePattern } from "./utils/score-pdf-mapping.js";
import { getStructuredContents } from "./utils/structured-content-finder.js";
import {
  categories,
  temperaments,
} from "../resources/behavior-areas/classifications.js";

export const files = (req, res) => {
  const filesData = [];
  const assetsDir = path.join(__dirname, "src", "assets");

  // Function to read files from a directory
  const readFilesFromDirectory = (directory) => {
    try {
      // Read all files and subdirectories in the directory
      const items = fs.readdirSync(directory);

      items.forEach((item) => {
        const itemPath = path.join(directory, item);
        const stats = fs.statSync(itemPath);

        if (stats.isDirectory()) {
          // Recurse into subdirectories if needed
          readFilesFromDirectory(itemPath);
        } else if (stats.isFile() && path.extname(item) === ".txt") {
          // If it's a .txt file, read its content
          const fileContent = fs.readFileSync(itemPath, "utf-8");
          // filesData.push({
          //   filename: item,
          //   path: itemPath,
          //   content: fileContent,
          // });
          filesData.push({
            filename: item.split(".")[0],
            path: itemPath,
            content: fileContent,
          });
        }
      });
    } catch (err) {
      console.error("Error reading files:", err);
      res
        .status(500)
        .json({ message: "Error reading files", error: err.message });
    }
  };

  try {
    // Read files from ClassA and ClassC directories
    readFilesFromDirectory(path.join(assetsDir, "ClassA"));
    readFilesFromDirectory(path.join(assetsDir, "ClassC"));

    // Once the files have been read, send the response
    res.json({
      classA: filesData.filter((file) => file.path.includes("ClassA")),
      classC: filesData.filter((file) => file.path.includes("ClassC")),
    });
  } catch (err) {
    // Handle any unexpected errors
    res
      .status(500)
      .json({ message: "An unexpected error occurred", error: err.message });
  }
};

const xyz = {
  classA: [
    {
      filename: "EAFALC",

      content: "",
    },
  ],
};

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
    const inputs = payload?.pdfContentInputs || payload?.inputs || null;

    // If generateFilePattern does not expose inputs, rebuild minimal inputs here
    let builtInputs = inputs;
    if (!builtInputs) {
      // Reconstruct pdfBuildsArr shape from the returned payload, based on body and scores
      // We mirror the logic from generateFilePattern to avoid importing internals
      const { language, ageRange, gender, class: klass } = req.body || {};
      const langLower = String(language || "").toLowerCase();
      const classLower = String(klass || "").toLowerCase();
      const needsGender = classLower === "a" && langLower === "english";
      const needsClass = classLower === "a" && langLower !== "portuguese";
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
        if (needsGender) pattern += genderInitial;
        if (needsClass) pattern += classInitial;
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

    const structured = await getStructuredContents(builtInputs);
    return res.json({ scores: payload.scores, content: structured });
  } catch (err) {
    console.error("contentStructured error:", err);
    return res
      .status(500)
      .json({ message: "Failed to generate structured content" });
  }
};
