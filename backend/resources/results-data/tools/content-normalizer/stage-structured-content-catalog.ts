import * as fs from "node:fs";
import * as path from "node:path";
import {
  resolveContainedPath,
  verifyOutputTree,
  writeOutputTree,
} from "../stage-content-catalog-helpers/catalog-files";
import {
  SOURCE_CONTENT_VERSION,
  STRUCTURED_CONTENT_VERSION,
  TextCatalogIndex,
  buildStructuredCatalogPlan,
  buildStructuredOutput,
} from "./structured-catalog-plan";

const REPOSITORY_ROOT = path.resolve(process.cwd());
const CONTENT_PARENT = path.join(REPOSITORY_ROOT, "generated", "content");
const SOURCE_ROOT = path.join(CONTENT_PARENT, SOURCE_CONTENT_VERSION);
const SOURCE_INDEX_PATH = path.join(SOURCE_ROOT, "catalog-index.json");
const OUTPUT_ROOT = path.join(CONTENT_PARENT, STRUCTURED_CONTENT_VERSION);
const STAGING_ROOT = path.join(
  REPOSITORY_ROOT,
  "tmp",
  `structured-content-catalog-${STRUCTURED_CONTENT_VERSION}`
);

/**
 * Builds or verifies the immutable structured JSON catalog.
 *
 * @param checkMode - Verify committed output without creating it.
 */
function run(checkMode: boolean): void {
  const index = JSON.parse(
    fs.readFileSync(SOURCE_INDEX_PATH, "utf8")
  ) as TextCatalogIndex;
  const plan = buildStructuredCatalogPlan(index, (relativePath) =>
    fs.readFileSync(resolveContainedPath(SOURCE_ROOT, relativePath), "utf8")
  );
  const expected = buildStructuredOutput(plan);

  if (checkMode || fs.existsSync(OUTPUT_ROOT)) {
    verifyOutputTree(OUTPUT_ROOT, expected);
    console.log(
      `Verified structured catalog ${STRUCTURED_CONTENT_VERSION}: ${plan.records.length} records (${plan.catalogChecksum}).`
    );
    return;
  }

  const resolvedStaging = path.resolve(STAGING_ROOT);
  const resolvedTmp = path.resolve(REPOSITORY_ROOT, "tmp");
  if (!resolvedStaging.startsWith(`${resolvedTmp}${path.sep}`)) {
    throw new Error("Refusing structured staging outside repository tmp.");
  }
  fs.rmSync(resolvedStaging, { recursive: true, force: true });
  fs.mkdirSync(resolvedStaging, { recursive: true });
  writeOutputTree(resolvedStaging, expected);
  verifyOutputTree(resolvedStaging, expected);

  fs.mkdirSync(CONTENT_PARENT, { recursive: true });
  fs.renameSync(resolvedStaging, OUTPUT_ROOT);
  verifyOutputTree(OUTPUT_ROOT, expected);
  console.log(
    `Staged structured catalog ${STRUCTURED_CONTENT_VERSION}: ${plan.records.length} records (${plan.catalogChecksum}).`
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
