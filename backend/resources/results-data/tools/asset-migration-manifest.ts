import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as iconv from "iconv-lite";
import {
  AGE_GROUPS,
  AGE_GROUP_CODES,
  AREAS,
  AREA_CODES,
  GENDERS,
  GENDER_CODES,
  LANGUAGES,
  LANGUAGE_CODES,
  REPORT_CLASSES,
  WIDP_CLASSIFICATIONS,
  Area,
  AgeGroup,
  Gender,
  Language,
  ReportClass,
  TemperamentAssetCode,
  buildCanonicalResultKey,
} from "../../../../src/app/data/widp-domain";

export type MigrationStatus =
  | "ready"
  | "duplicate"
  | "conflict"
  | "ambiguous"
  | "invalid";

export type ContentKind =
  | "area-profile"
  | "overview"
  | "area-introduction"
  | "non-content";

export type CatalogDisposition =
  | "selected"
  | "fallback"
  | "redundant"
  | "excluded"
  | "unresolved";

/** One proposed mapping from an immutable source asset to the canonical tree. */
export type AssetMigrationRecord = {
  originalPath: string;
  canonicalPath: string | null;
  canonicalKey: string | null;
  contentKind: ContentKind;
  sourceGender: Gender | "Shared" | null;
  targetGender: Gender | null;
  detectedEncoding: string;
  sourceChecksum: string;
  normalizedContentChecksum: string;
  status: MigrationStatus;
  disposition: CatalogDisposition;
  selectedForCatalog: boolean;
  notes: string[];
};

/** Deterministic report produced by the read-only migration analyzer. */
export type AssetMigrationManifest = {
  schemaVersion: 2;
  sourceRoot: "src/assets";
  canonicalRoot: "generated/content/<version>";
  summary: {
    sourceFileCount: number;
    recordCount: number;
    profileSourceCount: number;
    uniqueCanonicalKeyCount: number;
    statusCounts: Record<MigrationStatus, number>;
    dispositionCounts: Record<CatalogDisposition, number>;
    selectedRecordCount: number;
    unresolvedRecordCount: number;
    candidateKeysByClass: Record<ReportClass, number>;
    uniqueKeysByClass: Record<ReportClass, number>;
    expectedKeysPerClass: 612;
    missingKeysByClass: Record<ReportClass, string[]>;
    languagesObserved: Language[];
  };
  records: AssetMigrationRecord[];
};

type ProfileDimensions = {
  reportClass: ReportClass;
  language: Language;
  ageGroup: AgeGroup;
  area: Area;
  genders: readonly Gender[];
  temperamentCode: TemperamentAssetCode;
  sourceGender: Gender | "Shared";
};

type SupportingDimensions = {
  reportClass: ReportClass;
  language: Language;
  ageGroup: AgeGroup;
  area: Area | null;
  genders: readonly Gender[];
  sourceGender: Gender | "Shared";
  kind: "overview" | "area-introduction";
};

type CandidateResult =
  | { kind: "profile"; dimensions: ProfileDimensions; notes: string[] }
  | { kind: "supporting"; dimensions: SupportingDimensions; notes: string[] }
  | { kind: "invalid"; notes: string[] };

const REPOSITORY_ROOT = path.resolve(process.cwd());
const ASSET_ROOT = path.join(REPOSITORY_ROOT, "src", "assets");
const OUTPUT_DIRECTORY = path.join(REPOSITORY_ROOT, "docs", "baselines");
const MANIFEST_PATH = path.join(OUTPUT_DIRECTORY, "asset-migration-manifest.json");
const REPORT_PATH = path.join(OUTPUT_DIRECTORY, "asset-migration-exceptions.md");
const CHECK_MODE = process.argv.includes("--check");
const STATUS_ORDER: readonly MigrationStatus[] = [
  "ready",
  "duplicate",
  "conflict",
  "ambiguous",
  "invalid",
];
const DISPOSITION_ORDER: readonly CatalogDisposition[] = [
  "selected",
  "fallback",
  "redundant",
  "excluded",
  "unresolved",
];
const TEMPERAMENT_CODES = WIDP_CLASSIFICATIONS.map(
  (classification) => classification.assetCode
).sort((left, right) => right.length - left.length);

/**
 * Calculates a lowercase hexadecimal SHA-256 checksum.
 *
 * @param content - Bytes or normalized text to fingerprint.
 * @returns Stable SHA-256 digest.
 */
export function sha256(content: Buffer | string): string {
  return crypto.createHash("sha256").update(content).digest("hex");
}

/**
 * Detects the conservative encoding class used by the source baseline.
 *
 * @param content - Original file bytes.
 * @returns BOM-aware Unicode classification or the legacy single-byte marker.
 */
export function detectEncoding(content: Buffer): string {
  if (content.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))) {
    return "utf-8-bom";
  }
  if (content.subarray(0, 2).equals(Buffer.from([0xff, 0xfe]))) {
    return "utf-16le-bom";
  }
  if (content.subarray(0, 2).equals(Buffer.from([0xfe, 0xff]))) {
    return "utf-16be-bom";
  }
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(content);
    return "utf-8";
  } catch (_) {
    return "unknown-single-byte";
  }
}

/**
 * Produces the deterministic text representation used only for comparison.
 *
 * Legacy single-byte files are decoded as Windows-1252, matching the existing
 * asset generators. Unicode is normalized to NFC and line endings to LF. This
 * function does not repair wording or markup.
 *
 * @param content - Original source bytes.
 * @param encoding - Value returned by {@link detectEncoding}.
 * @returns Comparable normalized Unicode text.
 */
export function normalizeSourceContent(
  content: Buffer,
  encoding: string
): string {
  let decoded: string;
  switch (encoding) {
    case "utf-8-bom":
      decoded = content.subarray(3).toString("utf8");
      break;
    case "utf-16le-bom":
      decoded = content.subarray(2).toString("utf16le");
      break;
    case "utf-16be-bom": {
      const bytes = Buffer.from(content.subarray(2));
      bytes.swap16();
      decoded = bytes.toString("utf16le");
      break;
    }
    case "utf-8":
      decoded = content.toString("utf8");
      break;
    case "unknown-single-byte":
      decoded = iconv.decode(content, "windows-1252");
      break;
    default:
      throw new Error(`Unsupported detected encoding: ${encoding}`);
  }
  return decoded.replace(/\r\n?/g, "\n").normalize("NFC");
}

function isControlledValue<T extends string>(
  values: readonly T[],
  value: string | undefined
): value is T {
  return value !== undefined && values.includes(value as T);
}

/**
 * Extracts a complete classification suffix without splitting atomic codes.
 *
 * @param basename - Source filename without extension.
 * @returns Valid canonical asset suffix, or `null` when none is present.
 */
export function extractTemperamentCode(
  basename: string,
  expectedPrefixes: readonly string[] = []
): TemperamentAssetCode | null {
  const uppercase = basename.toUpperCase();
  // IPS is a known legacy transposition of the atomic IS + P code. Reject it
  // before suffix matching so it cannot be misclassified as the shorter PS.
  if (uppercase.endsWith("IPS")) return null;
  for (const prefix of expectedPrefixes) {
    const uppercasePrefix = prefix.toUpperCase();
    if (!uppercase.startsWith(uppercasePrefix)) continue;
    const remainder = uppercase.slice(uppercasePrefix.length);
    if (TEMPERAMENT_CODES.includes(remainder as TemperamentAssetCode)) {
      return remainder as TemperamentAssetCode;
    }
  }
  if (expectedPrefixes.length > 0) return null;
  return (
    TEMPERAMENT_CODES.find((code) => uppercase.endsWith(code)) ?? null
  ) as TemperamentAssetCode | null;
}

/**
 * Derives controlled profile dimensions from directory metadata and a complete
 * classification suffix. Missing-gender sources intentionally produce both
 * canonical gender candidates; later collision analysis decides precedence.
 *
 * @param originalPath - Slash-separated path relative to `src/assets`.
 * @returns Profile dimensions or an explicit supporting/invalid classification.
 */
export function deriveProfileCandidate(originalPath: string): CandidateResult {
  const segments = originalPath.split("/");
  const filename = segments.at(-1) ?? "";
  const extension = path.posix.extname(filename).toLowerCase();

  if (extension !== ".txt") {
    return { kind: "invalid", notes: ["Source is not a text content asset."] };
  }

  const reportClassSegment = segments[0];
  const languageSegment = segments[1];
  const ageGroupSegment = segments[2];
  if (
    !reportClassSegment?.startsWith("Class") ||
    !isControlledValue(REPORT_CLASSES, reportClassSegment.slice(5)) ||
    !isControlledValue(LANGUAGES, languageSegment) ||
    !isControlledValue(AGE_GROUPS, ageGroupSegment)
  ) {
    return {
      kind: "invalid",
      notes: ["Path does not contain controlled Class, Language, and Age Group values."],
    };
  }

  const reportClass = reportClassSegment.slice(5) as ReportClass;
  const genderSegment = segments[3];
  const hasGender = isControlledValue(GENDERS, genderSegment);
  const areaSegment = segments[hasGender ? 4 : 3];

  if (!isControlledValue(AREAS, areaSegment)) {
    const basename = path.posix.basename(filename, extension);
    const normalizedName = basename.toLowerCase();
    const supportingArea = normalizedName.includes("leadership")
      ? "Leadership"
      : normalizedName.includes("social")
      ? "Social"
      : normalizedName.includes("relationship") ||
        normalizedName.includes("releationship")
      ? "Relationship"
      : null;
    const isOverview = normalizedName.includes("overview") ||
      (normalizedName.includes("intro") && supportingArea === null);
    if (!isOverview && supportingArea === null) {
      return {
        kind: "invalid",
        notes: ["Text asset is neither an Area Profile nor recognized supporting content."],
      };
    }
    return {
      kind: "supporting",
      dimensions: {
        reportClass,
        language: languageSegment,
        ageGroup: ageGroupSegment,
        area: isOverview ? null : supportingArea,
        genders: hasGender ? [genderSegment] : GENDERS,
        sourceGender: hasGender ? genderSegment : "Shared",
        kind: isOverview ? "overview" : "area-introduction",
      },
      notes: [
        hasGender
          ? "Gender-specific supporting content uses explicit catalog metadata."
          : "Shared supporting content expands to explicit Male and Female candidates.",
      ],
    };
  }

  const expectedLength = hasGender ? 6 : 5;
  if (segments.length !== expectedLength) {
    return {
      kind: "invalid",
      notes: ["Area Profile path contains an unexpected directory layout."],
    };
  }

  const basename = path.posix.basename(filename, extension);
  const languageCode = LANGUAGE_CODES[languageSegment];
  const ageGroupCode = AGE_GROUP_CODES[ageGroupSegment];
  const areaCode = AREA_CODES[areaSegment];
  const legacyPrefix =
    reportClass === "A"
      ? `${languageCode}${ageGroupCode}${
          hasGender ? GENDER_CODES[genderSegment] : ""
        }A${areaCode}`
      : `${languageCode}${ageGroupCode}${areaCode}`;
  const canonicalPrefix = `${languageCode}${ageGroupCode}${
    hasGender ? GENDER_CODES[genderSegment] : ""
  }${reportClass}${areaCode}`;
  const expectedPrefixes = [legacyPrefix, canonicalPrefix];
  if (languageSegment === "Portuguese") {
    expectedPrefixes.push(
      ...expectedPrefixes.map((prefix) => `PB${prefix.slice(1)}`)
    );
  }
  const temperamentCode = extractTemperamentCode(basename, expectedPrefixes);
  if (!temperamentCode) {
    return {
      kind: "invalid",
      notes: ["Filename does not end in one of the 17 classification asset codes."],
    };
  }

  const genders = hasGender ? [genderSegment] : GENDERS;
  const notes: string[] = [];
  if (!hasGender) {
    notes.push(
      "Legacy gender-neutral source expands to explicit Male and Female candidates."
    );
  }

  return {
    kind: "profile",
    dimensions: {
      reportClass,
      language: languageSegment,
      ageGroup: ageGroupSegment,
      area: areaSegment,
      genders,
      temperamentCode,
      sourceGender: hasGender ? genderSegment : "Shared",
    },
    notes,
  };
}

function canonicalRelativePath(
  dimensions: Omit<ProfileDimensions, "genders">,
  gender: Gender,
  key: string
): string {
  return [
    `Class${dimensions.reportClass}`,
    dimensions.language,
    dimensions.ageGroup,
    gender,
    dimensions.area,
    `${key}.txt`,
  ].join("/");
}

function supportingContentKey(
  dimensions: SupportingDimensions,
  gender: Gender
): string {
  const base = `${LANGUAGE_CODES[dimensions.language]}${
    AGE_GROUP_CODES[dimensions.ageGroup]
  }${GENDER_CODES[gender]}${dimensions.reportClass}`;
  return dimensions.kind === "overview"
    ? `SUP${base}O`
    : `SUP${base}I${AREA_CODES[dimensions.area as Area]}`;
}

function supportingRelativePath(
  dimensions: SupportingDimensions,
  gender: Gender
): string {
  const filename =
    dimensions.kind === "overview"
      ? "Overview.txt"
      : `${dimensions.area} Introduction.txt`;
  return [
    `Class${dimensions.reportClass}`,
    dimensions.language,
    dimensions.ageGroup,
    gender,
    "Supporting",
    filename,
  ].join("/");
}

/**
 * Builds one or two initial manifest records for a source asset.
 *
 * @param originalPath - Slash-separated path relative to `src/assets`.
 * @param content - Exact source bytes.
 * @returns Candidate records before collision status is applied.
 */
export function createMigrationRecords(
  originalPath: string,
  content: Buffer
): AssetMigrationRecord[] {
  const encoding = detectEncoding(content);
  const sourceChecksum = sha256(content);
  const normalizedContentChecksum = sha256(
    normalizeSourceContent(content, encoding)
  );
  const candidate = deriveProfileCandidate(originalPath);

  if (candidate.kind === "invalid") {
    const isApprovedExclusion = originalPath === ".gitkeep" || originalPath === "index.php";
    return [
      {
        originalPath,
        canonicalPath: null,
        canonicalKey: null,
        contentKind: "non-content",
        sourceGender: null,
        targetGender: null,
        detectedEncoding: encoding,
        sourceChecksum,
        normalizedContentChecksum,
        status: "invalid",
        disposition: isApprovedExclusion ? "excluded" : "unresolved",
        selectedForCatalog: false,
        notes: isApprovedExclusion
          ? [...candidate.notes, "Approved for exclusion from the compiled content catalog."]
          : candidate.notes,
      },
    ];
  }

  if (candidate.kind === "supporting") {
    return candidate.dimensions.genders.map((gender) => ({
      originalPath,
      canonicalPath: supportingRelativePath(candidate.dimensions, gender),
      canonicalKey: supportingContentKey(candidate.dimensions, gender),
      contentKind: candidate.dimensions.kind,
      sourceGender: candidate.dimensions.sourceGender,
      targetGender: gender,
      detectedEncoding: encoding,
      sourceChecksum,
      normalizedContentChecksum,
      status: "ready" as const,
      disposition:
        candidate.dimensions.sourceGender === "Shared"
          ? ("fallback" as const)
          : ("selected" as const),
      selectedForCatalog: true,
      notes: [
        ...candidate.notes,
        ...(originalPath.includes("Releationship")
          ? [
              "Corrected misspelled Relationship filename in canonical metadata and output path.",
            ]
          : []),
      ],
    }));
  }

  return candidate.dimensions.genders.map((gender) => {
    const parts = {
      language: candidate.dimensions.language,
      ageGroup: candidate.dimensions.ageGroup,
      gender,
      reportClass: candidate.dimensions.reportClass,
      area: candidate.dimensions.area,
      temperamentCode: candidate.dimensions.temperamentCode,
    } as const;
    const canonicalKey = buildCanonicalResultKey(parts);
    const basename = path.posix.basename(originalPath, ".txt");
    const notes = [...candidate.notes];
    if (basename !== canonicalKey) {
      notes.push(`Legacy filename differs from canonical key ${canonicalKey}.`);
    }
    return {
      originalPath,
      canonicalPath: canonicalRelativePath(
        candidate.dimensions,
        gender,
        canonicalKey
      ),
      canonicalKey,
      contentKind: "area-profile" as const,
      sourceGender: candidate.dimensions.sourceGender,
      targetGender: gender,
      detectedEncoding: encoding,
      sourceChecksum,
      normalizedContentChecksum,
      status: "ready" as const,
      disposition:
        candidate.dimensions.sourceGender === "Shared"
          ? ("fallback" as const)
          : ("selected" as const),
      selectedForCatalog: true,
      notes,
    };
  });
}

/**
 * Marks canonical-key collisions as same-content duplicates or conflicts.
 * Case-only target collisions are also reported for cross-platform safety.
 *
 * @param records - Initial records generated from all source files.
 * @returns New records with deterministic collision statuses and notes.
 */
export function classifyCollisions(
  records: readonly AssetMigrationRecord[]
): AssetMigrationRecord[] {
  const output = records.map((record) => ({
    ...record,
    notes: [...record.notes],
  }));
  const byKey = new Map<string, AssetMigrationRecord[]>();

  for (const record of output) {
    if (!record.canonicalKey) continue;
    const group = byKey.get(record.canonicalKey) ?? [];
    group.push(record);
    byKey.set(record.canonicalKey, group);
  }

  for (const group of byKey.values()) {
    if (group.length < 2) continue;
    const hashes = new Set(group.map((record) => record.normalizedContentChecksum));
    const status: MigrationStatus = hashes.size === 1 ? "duplicate" : "conflict";
    const genderSpecific = group.filter(
      (record) =>
        record.sourceGender !== null && record.sourceGender !== "Shared"
    );
    const hasApprovedPrecedence = genderSpecific.length === 1;
    for (const record of group) {
      record.status = status;
      if (hasApprovedPrecedence) {
        const isSelected = record === genderSpecific[0];
        record.disposition = isSelected ? "selected" : "redundant";
        record.selectedForCatalog = isSelected;
      } else {
        record.disposition = "unresolved";
        record.selectedForCatalog = false;
      }
      record.notes.push(
        status === "duplicate"
          ? `Canonical key has ${group.length} sources with identical normalized content.`
          : `Canonical key has ${group.length} sources with different normalized content.`
      );
      record.notes.push(
        hasApprovedPrecedence
          ? record === genderSpecific[0]
            ? "Selected by the approved gender-specific precedence rule."
            : "Retained as provenance but superseded by the gender-specific source."
          : "No approved rule selects one source from this collision."
      );
    }
  }

  const byCaseFoldedPath = new Map<string, AssetMigrationRecord[]>();
  for (const record of output) {
    if (!record.canonicalPath) continue;
    const key = record.canonicalPath.toLowerCase();
    const group = byCaseFoldedPath.get(key) ?? [];
    group.push(record);
    byCaseFoldedPath.set(key, group);
  }
  for (const group of byCaseFoldedPath.values()) {
    const exactPaths = new Set(group.map((record) => record.canonicalPath));
    if (exactPaths.size < 2) continue;
    for (const record of group) {
      record.status = "conflict";
      record.disposition = "unresolved";
      record.selectedForCatalog = false;
      record.notes.push(
        "Canonical paths differ only by case and would collide on a case-insensitive filesystem."
      );
    }
  }

  return output;
}

function listFiles(directory: string): string[] {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name, "en"))
    .flatMap((entry) => {
      const absolutePath = path.join(directory, entry.name);
      return entry.isDirectory() ? listFiles(absolutePath) : [absolutePath];
    });
}

function expectedKeys(reportClass: ReportClass): string[] {
  const keys: string[] = [];
  for (const language of LANGUAGES) {
    for (const ageGroup of AGE_GROUPS) {
      for (const gender of GENDERS) {
        for (const area of AREAS) {
          for (const classification of WIDP_CLASSIFICATIONS) {
            keys.push(
              buildCanonicalResultKey({
                language,
                ageGroup,
                gender,
                reportClass,
                area,
                temperamentCode: classification.assetCode,
              })
            );
          }
        }
      }
    }
  }
  return keys.sort();
}

/**
 * Reads every current source asset and produces a deterministic in-memory
 * migration manifest. It never writes, renames, or modifies source assets.
 *
 * @returns Complete manifest with explicit exceptions and matrix coverage.
 */
export function buildAssetMigrationManifest(): AssetMigrationManifest {
  if (!fs.existsSync(path.join(REPOSITORY_ROOT, "package.json"))) {
    throw new Error(
      "Run the asset migration manifest command from the repository root."
    );
  }
  if (!fs.existsSync(ASSET_ROOT)) {
    throw new Error(`Asset root does not exist: ${ASSET_ROOT}`);
  }
  const files = listFiles(ASSET_ROOT);
  const initialRecords = files.flatMap((absolutePath) => {
    const originalPath = path
      .relative(ASSET_ROOT, absolutePath)
      .split(path.sep)
      .join("/");
    return createMigrationRecords(originalPath, fs.readFileSync(absolutePath));
  });
  const records = classifyCollisions(initialRecords).sort(
    (left, right) =>
      left.originalPath.localeCompare(right.originalPath, "en") ||
      (left.canonicalKey ?? "").localeCompare(right.canonicalKey ?? "", "en")
  );
  const profileRecords = records.filter(
    (record) => record.contentKind === "area-profile"
  );
  const uniqueKeys = new Set(profileRecords.map((record) => record.canonicalKey as string));
  const statusCounts = Object.fromEntries(
    STATUS_ORDER.map((status) => [
      status,
      records.filter((record) => record.status === status).length,
    ])
  ) as Record<MigrationStatus, number>;
  const dispositionCounts = Object.fromEntries(
    DISPOSITION_ORDER.map((disposition) => [
      disposition,
      records.filter((record) => record.disposition === disposition).length,
    ])
  ) as Record<CatalogDisposition, number>;
  const candidateKeysByClass = { A: 0, C: 0 };
  const uniqueKeysByClass = { A: 0, C: 0 };
  const missingKeysByClass = { A: [] as string[], C: [] as string[] };

  for (const reportClass of REPORT_CLASSES) {
    const classRecords = profileRecords.filter(
      (record) => record.canonicalKey?.[3] === reportClass
    );
    const classKeys = new Set(classRecords.map((record) => record.canonicalKey as string));
    candidateKeysByClass[reportClass] = classRecords.length;
    uniqueKeysByClass[reportClass] = classKeys.size;
    missingKeysByClass[reportClass] = expectedKeys(reportClass).filter(
      (key) => !classKeys.has(key)
    );
  }

  const languagesObserved = LANGUAGES.filter((language) =>
    profileRecords.some((record) => record.canonicalPath?.includes(`/${language}/`))
  );

  return {
    schemaVersion: 2,
    sourceRoot: "src/assets",
    canonicalRoot: "generated/content/<version>",
    summary: {
      sourceFileCount: files.length,
      recordCount: records.length,
      profileSourceCount: new Set(profileRecords.map((record) => record.originalPath)).size,
      uniqueCanonicalKeyCount: uniqueKeys.size,
      statusCounts,
      dispositionCounts,
      selectedRecordCount: records.filter(
        (record) => record.selectedForCatalog
      ).length,
      unresolvedRecordCount: dispositionCounts.unresolved,
      candidateKeysByClass,
      uniqueKeysByClass,
      expectedKeysPerClass: 612,
      missingKeysByClass,
      languagesObserved,
    },
    records,
  };
}

function serializeManifest(manifest: AssetMigrationManifest): string {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

function renderExceptionReport(manifest: AssetMigrationManifest): string {
  const summary = manifest.summary;
  const exceptionRecords = manifest.records.filter(
    (record) => record.status !== "ready"
  );
  const lines = exceptionRecords.map(
    (record) =>
      `| ${record.status} | ${record.disposition} | \`${record.originalPath}\` | ${
        record.canonicalKey ? `\`${record.canonicalKey}\`` : "—"
      } | ${record.notes.join(" ").replaceAll("|", "\\|")} |`
  );
  return `# Asset Migration Dry-Run Report

Generated by \`npm run manifest:assets\`. This report proposes mappings and classifies exceptions; it does not rename, modify, or delete source assets. Canonical paths are relative to the future versioned catalog root \`${manifest.canonicalRoot}\`.

## Summary

| Measure | Value |
| --- | ---: |
| Source files | ${summary.sourceFileCount} |
| Manifest records | ${summary.recordCount} |
| Area Profile sources | ${summary.profileSourceCount} |
| Unique canonical keys | ${summary.uniqueCanonicalKeyCount} |
| Ready records | ${summary.statusCounts.ready} |
| Same-content duplicates | ${summary.statusCounts.duplicate} |
| Conflicts | ${summary.statusCounts.conflict} |
| Ambiguous supporting assets | ${summary.statusCounts.ambiguous} |
| Invalid assets | ${summary.statusCounts.invalid} |
| Selected catalog records | ${summary.selectedRecordCount} |
| Redundant provenance records | ${summary.dispositionCounts.redundant} |
| Excluded non-content records | ${summary.dispositionCounts.excluded} |
| Unresolved records | ${summary.unresolvedRecordCount} |

## Canonical Matrix

| Report Class | Candidates | Unique keys | Expected keys | Missing keys |
| --- | ---: | ---: | ---: | ---: |
| A | ${summary.candidateKeysByClass.A} | ${summary.uniqueKeysByClass.A} | ${summary.expectedKeysPerClass} | ${summary.missingKeysByClass.A.length} |
| C | ${summary.candidateKeysByClass.C} | ${summary.uniqueKeysByClass.C} | ${summary.expectedKeysPerClass} | ${summary.missingKeysByClass.C.length} |

Languages observed: ${summary.languagesObserved.join(", ")}.

## Exceptions

| Status | Disposition | Original path | Canonical key | Notes |
| --- | --- | --- | --- | --- |
${lines.join("\n")}

Run \`npm run manifest:assets:check\` to regenerate the report in memory and fail if the committed outputs differ.
`;
}

function assertMatches(filePath: string, expectedContent: string): void {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Manifest output is missing: ${path.relative(REPOSITORY_ROOT, filePath)}`);
  }
  if (fs.readFileSync(filePath, "utf8") !== expectedContent) {
    throw new Error(
      `Manifest output is stale: ${path.relative(REPOSITORY_ROOT, filePath)}`
    );
  }
}

/**
 * Writes deterministic dry-run reports, or verifies them in `--check` mode.
 * Source assets are always read-only; output is limited to `docs/baselines`.
 */
function main(): void {
  const manifest = buildAssetMigrationManifest();
  const json = serializeManifest(manifest);
  const markdown = renderExceptionReport(manifest);

  if (CHECK_MODE) {
    assertMatches(MANIFEST_PATH, json);
    assertMatches(REPORT_PATH, markdown);
    console.log(
      `Verified ${manifest.summary.recordCount} migration records across ${manifest.summary.uniqueCanonicalKeyCount} canonical keys.`
    );
    return;
  }

  fs.mkdirSync(OUTPUT_DIRECTORY, { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, json, "utf8");
  fs.writeFileSync(REPORT_PATH, markdown, "utf8");
  console.log(
    `Generated ${manifest.summary.recordCount} migration records across ${manifest.summary.uniqueCanonicalKeyCount} canonical keys.`
  );
  console.log(`Wrote ${path.relative(REPOSITORY_ROOT, MANIFEST_PATH)}.`);
  console.log(`Wrote ${path.relative(REPOSITORY_ROOT, REPORT_PATH)}.`);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
