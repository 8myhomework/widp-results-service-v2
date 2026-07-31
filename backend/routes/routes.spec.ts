import * as assert from "node:assert/strict";
import { test } from "node:test";
import { routes } from "./routes.js";

test("registers only v2 results before the protected API middleware", () => {
  const registrations: string[] = [];
  const app = {
    use(path: string) {
      registrations.push(`use:${path}`);
    },
    route(path: string) {
      return {
        post() {
          registrations.push(`post:${path}`);
        },
        get() {
          registrations.push(`get:${path}`);
        },
      };
    },
  };

  routes(app);

  assert.ok(
    registrations.indexOf("post:/api/v2/results") <
      registrations.indexOf("use:/api")
  );
  assert.ok(
    registrations.indexOf("post:/api/content/structured") >
      registrations.indexOf("use:/api")
  );
  assert.ok(
    registrations.indexOf("get:/api/questions") >
      registrations.indexOf("use:/api")
  );
});
