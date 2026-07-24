import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { AssetMigrationManifest } from "./asset-migration-manifest";
import {
  CONTENT_VERSION,
  buildCatalogPlan,
  resolveContainedPath,
} from "./stage-content-catalog";

const REPOSITORY_ROOT = path.resolve(process.cwd());

test("rejects absolute paths and traversal outside approved roots", () => {
  const root = path.join(REPOSITORY_ROOT, "src", "assets");
  assert.throws(() => resolveContainedPath(root, "../secret.txt"), /escapes/);
  assert.throws(() => resolveContainedPath(root, ""), /Unsafe/);
  assert.throws(() => resolveContainedPath(root, path.resolve("secret.txt")), /Unsafe/);
  assert.equal(
    resolveContainedPath(root, "ClassA/English/example.txt"),
    path.join(root, "ClassA", "English", "example.txt")
  );
});

test("builds the complete approved catalog with provenance", () => {
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(
        REPOSITORY_ROOT,
        "docs",
        "baselines",
        "asset-migration-manifest.json"
      ),
      "utf8"
    )
  ) as AssetMigrationManifest;
  const assetRoot = path.join(REPOSITORY_ROOT, "src", "assets");
  const plan = buildCatalogPlan(manifest, (relativePath) =>
    fs.readFileSync(resolveContainedPath(assetRoot, relativePath))
  );

  assert.equal(plan.contentVersion, CONTENT_VERSION);
  assert.equal(plan.records.length, 1276);
  assert.equal(
    plan.records.filter((record) => record.kind === "area-profile").length,
    1224
  );
  assert.equal(
    plan.records.filter((record) => record.kind !== "area-profile").length,
    52
  );
  assert.equal(new Set(plan.records.map((record) => record.key)).size, 1276);
  assert.equal(new Set(plan.records.map((record) => record.path.toLowerCase())).size, 1276);
  assert.ok(
    plan.records.some(
      (record) =>
        record.path.endsWith("Relationship Introduction.txt") &&
        record.sources.some((source) => source.path.includes("Releationship"))
    )
  );
  assert.ok(
    plan.records.some((record) => record.sources.length === 2)
  );
});

test("fails closed when a selected source checksum changes", () => {
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(
        REPOSITORY_ROOT,
        "docs",
        "baselines",
        "asset-migration-manifest.json"
      ),
      "utf8"
    )
  ) as AssetMigrationManifest;

  assert.throws(
    () => buildCatalogPlan(manifest, () => Buffer.from("changed source")),
    /Source checksum changed/
  );
});

test("refuses a manifest with unresolved records", () => {
  const manifest = {
    schemaVersion: 2,
    summary: { unresolvedRecordCount: 1 },
  } as AssetMigrationManifest;
  assert.throws(
    () => buildCatalogPlan(manifest, () => Buffer.alloc(0)),
    /unresolved records/
  );
});
