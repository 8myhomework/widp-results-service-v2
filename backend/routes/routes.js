import { contentHtml, contentStructured } from "../controllers/controllers";
import { getQuestionsAndCategories } from "../controllers/questions/questions-controller.js";

export const routes = (app) => {
  // Current endpoints
  app.route("/api/content/html").post(contentHtml);
  app.route("/api/content/structured").post(contentStructured);
  app.route("/api/questions").get(getQuestionsAndCategories);
};
