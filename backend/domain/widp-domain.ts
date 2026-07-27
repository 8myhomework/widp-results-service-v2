/** Supported languages for questionnaires and result content. */
export const LANGUAGES = ["English", "Spanish", "Portuguese"] as const;
/** Explicit audience selections; an Age Group is never derived from numeric age. */
export const AGE_GROUPS = ["Adult", "Youth"] as const;
/** Supported gender-specific content variants. */
export const GENDERS = ["Male", "Female"] as const;
/** Consumer (A) and authorized professional (C) report classes. */
export const REPORT_CLASSES = ["A", "C"] as const;
/** Canonical result assembly order for the three WIDP Areas. */
export const AREAS = ["Social", "Leadership", "Relationship"] as const;
/** Version of the canonical backend scoring and classification rules. */
export const SCORING_VERSION = "1.0.0";

export type Language = (typeof LANGUAGES)[number];
export type AgeGroup = (typeof AGE_GROUPS)[number];
export type Gender = (typeof GENDERS)[number];
export type ReportClass = (typeof REPORT_CLASSES)[number];
export type Area = (typeof AREAS)[number];

export const LANGUAGE_CODES = {
  English: "E",
  Spanish: "S",
  Portuguese: "P",
} as const satisfies Record<Language, string>;

export const AGE_GROUP_CODES = {
  Adult: "A",
  Youth: "Y",
} as const satisfies Record<AgeGroup, string>;

export const GENDER_CODES = {
  Male: "M",
  Female: "F",
} as const satisfies Record<Gender, string>;

export const REPORT_CLASS_CODES = {
  A: "A",
  C: "C",
} as const satisfies Record<ReportClass, string>;

export const AREA_CODES = {
  Social: "S",
  Leadership: "L",
  Relationship: "R",
} as const satisfies Record<Area, string>;

export type ClassificationType = "base" | "ordered-blend" | "compulsive";

/** Describes one of the 17 score-pair outcomes and its asset compatibility code. */
export type WidpClassification = {
  displayName: string;
  canonicalCode: string;
  assetCode: string;
  type: ClassificationType;
  ranges: readonly number[];
};

/**
 * Canonical classification registry for every bounded score from 00 through 99.
 *
 * `canonicalCode` preserves official WIDP notation while `assetCode` is the
 * normalized filename suffix. Ordered blend codes must not be rearranged.
 */
export const WIDP_CLASSIFICATIONS = [
  { displayName: "Choleric", canonicalCode: "C", assetCode: "C", type: "base", ranges: [63, 73, 83, 93, 62, 72, 82, 92, 61, 71, 81, 60, 70] },
  { displayName: "Sanguine", canonicalCode: "S", assetCode: "S", type: "base", ranges: [69, 79, 68, 78, 88, 67, 77, 87, 97, 66, 76, 86, 96] },
  { displayName: "Introverted Sanguine", canonicalCode: "IS", assetCode: "IS", type: "base", ranges: [29, 39, 18, 28, 38, 7, 17, 27, 37, 6, 16, 26, 36] },
  { displayName: "Melancholy", canonicalCode: "M", assetCode: "M", type: "base", ranges: [3, 13, 23, 33, 2, 12, 22, 32, 11, 21, 31, 20, 30] },
  { displayName: "Phlegmatic", canonicalCode: "P", assetCode: "P", type: "base", ranges: [44, 45, 55, 54] },
  { displayName: "Phlegmatic–Introverted Sanguine", canonicalCode: "P/IS", assetCode: "PIS", type: "ordered-blend", ranges: [49, 48, 47, 46] },
  { displayName: "Sanguine–Phlegmatic", canonicalCode: "S/P", assetCode: "SP", type: "ordered-blend", ranges: [65, 75, 85, 95] },
  { displayName: "Choleric–Phlegmatic", canonicalCode: "C/P", assetCode: "CP", type: "ordered-blend", ranges: [64, 74, 84, 94] },
  { displayName: "Melancholy–Phlegmatic", canonicalCode: "M/P", assetCode: "MP", type: "ordered-blend", ranges: [4, 14, 24, 34] },
  { displayName: "Melancholy Compulsive", canonicalCode: "Mc", assetCode: "MC", type: "compulsive", ranges: [0, 1, 10] },
  { displayName: "Choleric Compulsive", canonicalCode: "Cc", assetCode: "CC", type: "compulsive", ranges: [80, 90, 91] },
  { displayName: "Sanguine Compulsive", canonicalCode: "Sc", assetCode: "SC", type: "compulsive", ranges: [89, 99, 98] },
  { displayName: "Introverted Sanguine Compulsive", canonicalCode: "ISc", assetCode: "ISC", type: "compulsive", ranges: [8, 9, 19] },
  { displayName: "Phlegmatic–Sanguine", canonicalCode: "P/S", assetCode: "PS", type: "ordered-blend", ranges: [59, 58, 57, 56] },
  { displayName: "Phlegmatic–Choleric", canonicalCode: "P/C", assetCode: "PC", type: "ordered-blend", ranges: [52, 53, 51, 50] },
  { displayName: "Phlegmatic–Melancholy", canonicalCode: "P/M", assetCode: "PM", type: "ordered-blend", ranges: [43, 42, 41, 40] },
  { displayName: "Introverted Sanguine–Phlegmatic", canonicalCode: "IS/P", assetCode: "ISP", type: "ordered-blend", ranges: [5, 15, 25, 35] },
] as const satisfies readonly WidpClassification[];

export type TemperamentAssetCode =
  (typeof WIDP_CLASSIFICATIONS)[number]["assetCode"];

/** Controlled dimensions required to identify one canonical Area Profile. */
export type CanonicalResultKeyParts = {
  language: Language;
  ageGroup: AgeGroup;
  gender: Gender;
  reportClass: ReportClass;
  area: Area;
  temperamentCode: TemperamentAssetCode;
};

/** Controlled dimensions used to identify overview or Area introduction content. */
export type SupportingContentKeyParts = {
  language: Language;
  ageGroup: AgeGroup;
  gender: Gender;
  reportClass: ReportClass;
  kind: "overview" | "area-introduction";
  area?: Area;
};

/** Error thrown when a value cannot be represented by the WIDP domain model. */
export class WidpDomainValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WidpDomainValidationError";
  }
}

function hasValue<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && values.includes(value as T);
}

function reverseMap<T extends string>(mapping: Record<T, string>) {
  const entries = Object.entries(mapping) as Array<[T, string]>;
  return new Map(entries.map(([name, code]) => [code, name] as const));
}

const LANGUAGE_BY_CODE = reverseMap(LANGUAGE_CODES);
const AGE_GROUP_BY_CODE = reverseMap(AGE_GROUP_CODES);
const GENDER_BY_CODE = reverseMap(GENDER_CODES);
const REPORT_CLASS_BY_CODE = reverseMap(REPORT_CLASS_CODES);
const AREA_BY_CODE = reverseMap(AREA_CODES);
const CLASSIFICATION_BY_ASSET_CODE = new Map(
  WIDP_CLASSIFICATIONS.map(
    (classification) => [classification.assetCode, classification] as const
  )
);

function requireValue<T extends string>(
  values: readonly T[],
  value: unknown,
  field: string
): T {
  if (!hasValue(values, value)) {
    throw new WidpDomainValidationError(
      `Unsupported ${field}: ${JSON.stringify(value)}`
    );
  }
  return value;
}

function requireCode<T>(mapping: ReadonlyMap<string, T>, code: string, field: string): T {
  const value = mapping.get(code);
  if (value === undefined) {
    throw new WidpDomainValidationError(`Unsupported ${field} code: ${JSON.stringify(code)}`);
  }
  return value;
}

/**
 * Checks whether an unknown value contains only supported canonical dimensions.
 *
 * @param value - Candidate object to validate.
 * @returns Whether the object can be passed safely to the canonical key builder.
 */
export function isCanonicalResultKeyParts(
  value: unknown
): value is CanonicalResultKeyParts {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    hasValue(LANGUAGES, candidate["language"]) &&
    hasValue(AGE_GROUPS, candidate["ageGroup"]) &&
    hasValue(GENDERS, candidate["gender"]) &&
    hasValue(REPORT_CLASSES, candidate["reportClass"]) &&
    hasValue(AREAS, candidate["area"]) &&
    typeof candidate["temperamentCode"] === "string" &&
    CLASSIFICATION_BY_ASSET_CODE.has(
      candidate["temperamentCode"] as TemperamentAssetCode
    )
  );
}

/**
 * Builds an Area Profile key from validated, controlled domain values.
 *
 * @param parts - Language, Age Group, Gender, Report Class, Area, and asset code.
 * @returns An uppercase key in `Language+Age+Gender+Class+Area+Code` order.
 * @throws {WidpDomainValidationError} When any supplied value is unsupported.
 */
export function buildCanonicalResultKey(parts: CanonicalResultKeyParts): string {
  const language = requireValue(LANGUAGES, parts?.language, "language");
  const ageGroup = requireValue(AGE_GROUPS, parts?.ageGroup, "age group");
  const gender = requireValue(GENDERS, parts?.gender, "gender");
  const reportClass = requireValue(REPORT_CLASSES, parts?.reportClass, "report class");
  const area = requireValue(AREAS, parts?.area, "area");
  const temperamentCode = requireCode(
    CLASSIFICATION_BY_ASSET_CODE,
    parts?.temperamentCode,
    "temperament"
  ).assetCode;

  return `${LANGUAGE_CODES[language]}${AGE_GROUP_CODES[ageGroup]}${GENDER_CODES[gender]}${REPORT_CLASS_CODES[reportClass]}${AREA_CODES[area]}${temperamentCode}`;
}

/**
 * Builds an exact key for overview or Area introduction content.
 *
 * @param parts - Explicit report dimensions and supporting-content kind.
 * @returns An uppercase supporting-content catalog key.
 * @throws {WidpDomainValidationError} When a dimension is unsupported or an
 * Area introduction omits its Area.
 */
export function buildSupportingContentKey(
  parts: SupportingContentKeyParts
): string {
  const language = requireValue(LANGUAGES, parts?.language, "language");
  const ageGroup = requireValue(AGE_GROUPS, parts?.ageGroup, "age group");
  const gender = requireValue(GENDERS, parts?.gender, "gender");
  const reportClass = requireValue(
    REPORT_CLASSES,
    parts?.reportClass,
    "report class"
  );
  const base = `${LANGUAGE_CODES[language]}${AGE_GROUP_CODES[ageGroup]}${
    GENDER_CODES[gender]
  }${REPORT_CLASS_CODES[reportClass]}`;

  if (parts?.kind === "overview") return `SUP${base}O`;
  if (parts?.kind !== "area-introduction") {
    throw new WidpDomainValidationError(
      `Unsupported supporting content kind: ${JSON.stringify(parts?.kind)}`
    );
  }
  const area = requireValue(AREAS, parts.area, "area");
  return `SUP${base}I${AREA_CODES[area]}`;
}

/**
 * Parses a canonical Area Profile key into validated domain values.
 *
 * Multi-character suffixes are resolved as complete codes so ordered blends
 * such as `ISP` and `PIS` retain different meanings.
 *
 * @param key - Uppercase canonical Area Profile key.
 * @returns The controlled dimensions represented by the key.
 * @throws {WidpDomainValidationError} When a dimension or suffix is invalid.
 */
export function parseCanonicalResultKey(key: string): CanonicalResultKeyParts {
  if (typeof key !== "string" || key !== key.toUpperCase() || key.length < 6) {
    throw new WidpDomainValidationError(`Invalid canonical result key: ${JSON.stringify(key)}`);
  }

  const parts: CanonicalResultKeyParts = {
    language: requireCode(LANGUAGE_BY_CODE, key.slice(0, 1), "language"),
    ageGroup: requireCode(AGE_GROUP_BY_CODE, key.slice(1, 2), "age group"),
    gender: requireCode(GENDER_BY_CODE, key.slice(2, 3), "gender"),
    reportClass: requireCode(REPORT_CLASS_BY_CODE, key.slice(3, 4), "report class"),
    area: requireCode(AREA_BY_CODE, key.slice(4, 5), "area"),
    temperamentCode: requireCode(
      CLASSIFICATION_BY_ASSET_CODE,
      key.slice(5),
      "temperament"
    ).assetCode,
  };

  if (buildCanonicalResultKey(parts) !== key) {
    throw new WidpDomainValidationError(`Invalid canonical result key: ${JSON.stringify(key)}`);
  }
  return parts;
}

/**
 * Checks whether an unknown value is a complete canonical Area Profile key.
 *
 * @param value - Candidate key.
 * @returns Whether parsing and rebuilding the key succeeds exactly.
 */
export function isCanonicalResultKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    parseCanonicalResultKey(value);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Resolves a bounded two-digit Area score through the canonical 17-class map.
 *
 * @param score - Integer from 0 (`00`) through 99.
 * @returns The unique classification covering the score.
 * @throws {WidpDomainValidationError} When the score is outside the domain.
 */
export function classificationForScore(score: number): WidpClassification {
  if (!Number.isInteger(score) || score < 0 || score > 99) {
    throw new WidpDomainValidationError(`Score must be an integer from 0 through 99: ${score}`);
  }
  const classification = WIDP_CLASSIFICATIONS.find((item) =>
    (item.ranges as readonly number[]).includes(score)
  );
  if (!classification) {
    throw new WidpDomainValidationError(`No WIDP classification exists for score ${score}`);
  }
  return classification;
}

// Compatibility views for existing frontend and backend callers. Both are
// derived from the single canonical registry above.
export const temperaments = WIDP_CLASSIFICATIONS.map((classification) => ({
  temperament: classification.displayName,
  abbreviation: classification.assetCode.toLowerCase(),
  ranges: [...classification.ranges] as number[],
}));

export const assessmentOptions = {
  genders: [...GENDERS],
  ageRanges: [...AGE_GROUPS].reverse(),
  languages: [...LANGUAGES],
  classTypes: [...REPORT_CLASSES],
};

export const categories = [...AREAS];
