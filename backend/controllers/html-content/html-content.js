import { generateFilePattern } from "../utils/score-pdf-mapping.js";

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
