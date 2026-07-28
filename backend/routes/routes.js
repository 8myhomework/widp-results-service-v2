import {
  contentHtml,
  contentStructured,
  resultsV2,
} from "../controllers/controllers";
import { getQuestionsAndCategories } from "../controllers/questions/questions-controller.js";
import { authTempCheck } from "../middleware/auth-temp-check.js";

export const routes = (app) => {
  // Apply temporary auth to all API endpoints
  app.use("/api", authTempCheck);

  // Current endpoints
  app.route("/api/content/html").post(contentHtml);
  app.route("/api/content/structured").post(contentStructured);
  app.route("/api/v2/results").post(resultsV2);
  app.route("/api/questions").get(getQuestionsAndCategories);
};
