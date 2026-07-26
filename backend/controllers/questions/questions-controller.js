import {
  questionnaire,
  questionnaireVersion,
} from "../../resources/questions/questionnaire_full.js";
import {
  assessmentOptions,
  SCORING_VERSION,
} from "../../resources/behavior-areas/classifications.js";

export const getQuestions = (_req, res) => {
  try {
    return res.json({
      schemaVersion: 1,
      questionnaireVersion,
      scoringVersion: SCORING_VERSION,
      questions: questionnaire,
      assessmentOptions,
    });
  } catch (err) {
    console.error("getQuestions error:", err);
    return res
      .status(500)
      .json({ message: "Failed to retrieve questions and options" });
  }
};

// Backward-compatible name used by routes
export const getQuestionsAndCategories = getQuestions;
