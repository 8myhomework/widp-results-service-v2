import { generateFilePattern } from "../controllers/utils/score-pdf-mapping.js";

export const results = (req, res) => {
  let resultsPayload = generateFilePattern(req.body);
  res.json(generateFilePattern(req.body));
};
