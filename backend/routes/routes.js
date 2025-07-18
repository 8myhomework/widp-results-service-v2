import { files, simpleHello } from "../controllers/controllers";

export const routes = (app) => {
  app.route("/api/content").get(files);
};
