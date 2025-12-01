import "zone.js/node";

import { APP_BASE_HREF } from "@angular/common";
import { ngExpressEngine } from "@nguniversal/express-engine";
import * as express from "express";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { AppServerModule } from "./src/main.server";
import * as path from "path";
import { routes } from "./backend/routes/routes"; // Import routes here
import * as dotenv from "dotenv";
import * as cors from "cors";

// Load environment variables from .env (does not override already-set env vars like on EBS)
dotenv.config();

const assetsDir = path.join(__dirname, "src", "assets");

// The Express app is exported so that it can be used by serverless Functions.
export function app(): express.Express {
  const server = express();
  server.use(express.json());
  // CORS for API endpoints (allowlist via env CORS_ALLOWLIST, comma-separated)
  const allowlist = (process.env["CORS_ALLOWLIST"] || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const defaultDevOrigins = ["http://localhost:4200", "http://127.0.0.1:4200"];
  const allowedOrigins = allowlist.length ? allowlist : defaultDevOrigins;
  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // non-browser or same-origin
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    maxAge: 86400,
    optionsSuccessStatus: 204,
  };
  server.use("/api", cors(corsOptions));
  const distFolder = join(process.cwd(), "dist/widp-results-service/browser");
  const indexHtml = existsSync(join(distFolder, "index.original.html"))
    ? "index.original.html"
    : "index";

  // Our Universal express-engine (found @ https://github.com/angular/universal/tree/main/modules/express-engine)
  server.engine(
    "html",
    ngExpressEngine({
      bootstrap: AppServerModule,
    })
  );

  server.set("view engine", "html");
  server.set("views", distFolder);

  // Define your API routes before the Angular Universal routes
  routes(server); // Ensure that the API routes are set up before serving static files

  // Serve static files from the assets folder
  server.use("/assets", express.static(assetsDir));

  // Serve static files from /browser
  server.get(
    "*.*",
    express.static(distFolder, {
      maxAge: "1y",
    })
  );

  // All regular routes use the Universal engine (Angular)
  server.get("*", (req, res) => {
    res.render(indexHtml, {
      req,
      providers: [{ provide: APP_BASE_HREF, useValue: req.baseUrl }],
    });
  });

  return server;
}

function run(): void {
  const port = process.env["PORT"] || 4000;

  // Start up the Node server
  const server = app();
  server.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

// Webpack will replace 'require' with '__webpack_require__'
// '__non_webpack_require__' is a proxy to Node 'require'
// The below code is to ensure that the server is run only when not requiring the bundle.
declare const __non_webpack_require__: NodeRequire;
const mainModule = __non_webpack_require__.main;
const moduleFilename = (mainModule && mainModule.filename) || "";
if (moduleFilename === __filename || moduleFilename.includes("iisnode")) {
  run();
}
