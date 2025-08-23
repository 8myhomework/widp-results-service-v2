import { contentHtml, contentStructured } from "../controllers/controllers";

export const routes = (app) => {
  // Current endpoints
  app.route("/api/content/html").post(contentHtml);
  app.route("/api/content/structured").post(contentStructured);
};
