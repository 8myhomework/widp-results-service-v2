import { files } from "../controllers/controllers";
import { results } from "../controllers/results.js";

export const routes = (app) => {
  app.route("/api/content").get(files);
  app.route("/api/generate").post(results);
};
