import * as fs from "node:fs";
import * as path from "node:path";
import { AssetMigrationManifest } from "./asset-migration-manifest";
import {
  buildCatalogPlan,
  CONTENT_VERSION,
} from "./stage-content-catalog-helpers/catalog-plan";
import {
  buildExpectedOutput,
  resolveContainedPath,
  verifyOutputTree,
  verifySourceBaseline,
  writeOutputTree,
} from "./stage-content-catalog-helpers/catalog-files";

export { buildCatalogPlan, CONTENT_VERSION, resolveContainedPath };

const REPOSITORY_ROOT = path.resolve(process.cwd());
const ASSET_ROOT = path.join(REPOSITORY_ROOT, "src", "assets");
const MANIFEST_PATH = path.join(
  REPOSITORY_ROOT,
  "docs",
  "baselines",
  "asset-migration-manifest.json"
);
const SOURCE_INVENTORY_PATH = path.join(
  REPOSITORY_ROOT,
  "docs",
  "baselines",
  "source-asset-inventory.json"
);
const CATALOG_PARENT = path.join(REPOSITORY_ROOT, "generated", "content");
const CATALOG_ROOT = path.join(CATALOG_PARENT, CONTENT_VERSION);
const STAGING_ROOT = path.join(
  REPOSITORY_ROOT,
  "tmp",
  `content-catalog-${CONTENT_VERSION}`
);

/**
 * Builds or verifies the immutable versioned catalog.
 *
 * A pre-existing version is never overwritten; divergent output fails and
 * requires a new content version.
 *
 * @param checkMode - Verify the committed catalog without creating it.
 */
function run(checkMode: boolean): void {
  const baselineOptions = {
    repositoryRoot: REPOSITORY_ROOT,
    assetRoot: ASSET_ROOT,
    inventoryPath: SOURCE_INVENTORY_PATH,
  };
  const sourceBaselineChecksum = verifySourceBaseline(baselineOptions);
  const manifest = JSON.parse(
    fs.readFileSync(MANIFEST_PATH, "utf8")
  ) as AssetMigrationManifest;
  const plan = buildCatalogPlan(manifest, (relativePath) =>
    fs.readFileSync(resolveContainedPath(ASSET_ROOT, relativePath))
  );
  const expected = buildExpectedOutput(
    plan,
    manifest,
    sourceBaselineChecksum
  );

  if (checkMode || fs.existsSync(CATALOG_ROOT)) {
    verifyOutputTree(CATALOG_ROOT, expected);
    verifySourceBaseline(baselineOptions);
    console.log(
      `Verified content catalog ${CONTENT_VERSION}: ${plan.records.length} records (${plan.catalogChecksum}).`
    );
    return;
  }

  const resolvedStaging = path.resolve(STAGING_ROOT);
  const resolvedTmp = path.resolve(REPOSITORY_ROOT, "tmp");
  if (!resolvedStaging.startsWith(`${resolvedTmp}${path.sep}`)) {
    throw new Error("Refusing to use a staging directory outside repository tmp.");
  }
  fs.rmSync(resolvedStaging, { recursive: true, force: true });
  fs.mkdirSync(resolvedStaging, { recursive: true });
  writeOutputTree(resolvedStaging, expected);
  verifyOutputTree(resolvedStaging, expected);
  verifySourceBaseline(baselineOptions);

  fs.mkdirSync(CATALOG_PARENT, { recursive: true });
  fs.renameSync(resolvedStaging, CATALOG_ROOT);
  verifyOutputTree(CATALOG_ROOT, expected);
  console.log(
    `Staged content catalog ${CONTENT_VERSION}: ${plan.records.length} records (${plan.catalogChecksum}).`
  );
}

if (require.main === module) {
  try {
    run(process.argv.includes("--check"));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
