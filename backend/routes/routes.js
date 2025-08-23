import {
  files,
  contentHtml,
  contentStructured,
} from "../controllers/controllers";
import { results } from "../controllers/results.js";

export const routes = (app) => {
  app.route("/api/content").get(files);
  app.route("/api/generate").post(results);
  // New endpoints
  app.route("/api/content/html").post(contentHtml);
  app.route("/api/content/structured").post(contentStructured);
};
