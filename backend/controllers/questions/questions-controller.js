import {
  questionnaire,
  assessmentOptions,
} from "../../resources/questions/questionnaire_full.js";

export const getQuestions = (_req, res) => {
  try {
    return res.json({ questions: questionnaire, assessmentOptions });
  } catch (err) {
    console.error("getQuestions error:", err);
    return res
      .status(500)
      .json({ message: "Failed to retrieve questions and options" });
  }
};

// Backward-compatible name used by routes
export const getQuestionsAndCategories = getQuestions;
