# WIDP result-generation normalization findings

## Authoritative project decisions

The initial audit below distinguished source-confirmed rules from unresolved research questions. The following decisions were subsequently supplied by the project owner and are canonical for this implementation. They supersede any later statement in this document that labels the same topic unresolved, inferred, recommended, or blocked.

1. All 60 questions are required and all submitted answers must be retained.
2. Questions `31`, `32`, `33`, `58`, `59`, and `60` are placebo questions. They have no Area, Region, or weight, and contribute zero to scoring.
3. For each Area, sum all non-placebo answers assigned to that Area.
4. Clamp each Area total to the inclusive range `00` through `99`.
5. Format the bounded total as two digits. The first digit is Demonstrated and the second digit is Desired.
6. Example: total `30` becomes Demonstrated `3`, Desired `0`; total `108` becomes `99`.
7. Age Group is selected explicitly as either `Adult` or `Youth`; this service does not derive it from a numeric age.
8. Gendered content is always explicitly `Male` or `Female`. The canonical catalog has no neutral or non-binary content variant.
9. Encoding and malformed HTML may be repaired, but narrative wording must be retained without exception.
10. Original imported content must be preserved and checksummed. Repaired content should be compiled into a separate versioned catalog.
11. The current assembly sequence is canonical: Overview, then Social, Leadership, and Relationship, with each Area introduction preceding its profile.
12. Class A is the regular consumer report. Class C is the professional report for trained WIDP representatives, clinicians, Affiliates, and Associates.
13. Class C Key Characteristics, Probable Strengths, and Potential Weaknesses must be included when available and must not be synthesized when absent.
14. The new structured response will be introduced through `/api/v2`.
15. John Worley is the authority for conflicting or editorial content decisions.

## Executive conclusion

The official WIDP model has **17 valid classification outcomes**:

* 5 base Temperaments
* 8 ordered Phlegmatic blends
* 4 compulsive classifications

The official book uses a slash for blend abbreviations—such as `IS/P`—and a lowercase `c` for compulsive classifications—such as `ISc`. The legacy asset library removes the slash and usually uppercases the compulsive suffix, producing filenames such as `ISP`, `ISC`, `MC`, and `CC`.

For normalization, I recommend preserving three distinct fields:

```ts
type Classification = {
  canonicalCode: "IS/P";      // official WIDP notation
  assetCode: "ISP";           // legacy filename suffix
  displayName: "Introverted Sanguine–Phlegmatic";
};
```

The supplied mapping workbook maps 54 of 60 questions to an Area and leaves questions **31–33 and 58–60** blank. The project owner has confirmed that the six blank items are required placebo questions: retain their answers, assign no Area or Region, and give them zero scoring contribution.

---

# 1. Officially valid classifications and ordered blends

The book explicitly identifies five base Temperaments, eight ordered blends, and four compulsive classifications. It also states that Phlegmatic is the only Temperament that blends with the other four Temperaments. 

## Canonical classification registry

| Canonical display name          | Official WIDP short form | Legacy asset code | Classification type |
| ------------------------------- | -----------------------: | ----------------: | ------------------- |
| Choleric                        |                      `C` |               `C` | Base                |
| Choleric Compulsive             |                     `Cc` |              `CC` | Compulsive          |
| Choleric–Phlegmatic             |                    `C/P` |              `CP` | Ordered blend       |
| Introverted Sanguine            |                     `IS` |              `IS` | Base                |
| Introverted Sanguine Compulsive |                    `ISc` |             `ISC` | Compulsive          |
| Introverted Sanguine–Phlegmatic |                   `IS/P` |             `ISP` | Ordered blend       |
| Melancholy                      |                      `M` |               `M` | Base                |
| Melancholy Compulsive           |                     `Mc` |              `MC` | Compulsive          |
| Melancholy–Phlegmatic           |                    `M/P` |              `MP` | Ordered blend       |
| Phlegmatic                      |                      `P` |               `P` | Base                |
| Phlegmatic–Choleric             |                    `P/C` |              `PC` | Ordered blend       |
| Phlegmatic–Introverted Sanguine |                   `P/IS` |             `PIS` | Ordered blend       |
| Phlegmatic–Melancholy           |                    `P/M` |              `PM` | Ordered blend       |
| Phlegmatic–Sanguine             |                    `P/S` |              `PS` | Ordered blend       |
| Sanguine                        |                      `S` |               `S` | Base                |
| Sanguine Compulsive             |                     `Sc` |      `Sc` or `SC` | Compulsive          |
| Sanguine–Phlegmatic             |                    `S/P` |              `SP` | Ordered blend       |

The 17 suffixes present in both Class A and Class C legacy asset families are:

```text
C, CC, CP,
IS, ISC, ISP,
M, MC, MP,
P, PC, PIS, PM, PS,
S, Sc, SP
```

Source inspection: [Class A result assets](sandbox:/mnt/data/results-a.ts) and [Class C result assets](sandbox:/mnt/data/resultsC.txt).

### Recommended normalized enum

Use official semantic notation internally rather than inheriting filename inconsistencies:

```ts
type WidpClassificationCode =
  | "C"
  | "Cc"
  | "C/P"
  | "IS"
  | "ISc"
  | "IS/P"
  | "M"
  | "Mc"
  | "M/P"
  | "P"
  | "P/C"
  | "P/IS"
  | "P/M"
  | "P/S"
  | "S"
  | "Sc"
  | "S/P";
```

Maintain `assetCode` separately for lookup compatibility.

---

# 2. Is Introverted Sanguine–Phlegmatic `ISP` or `IPS`?

**Official WIDP notation:** `IS/P`
**Legacy asset code:** `ISP`
**Not supported as a canonical classification:** `IPS`

The order is Introverted Sanguine first and Phlegmatic second. The book lists:

* Introverted Sanguine / Phlegmatic = `IS/P`
* Phlegmatic / Introverted Sanguine = `P/IS`

The corresponding asset codes are therefore `ISP` and `PIS`.

`IPS` would ambiguously imply an order or tokenization unsupported by the official notation and does not match the legacy classification suffix registry.

**Conclusion:** normalize to `IS/P`; use `ISP` only as the legacy machine/asset suffix.

---

# 3. Meaning of `CC`, `SC`, `MC`, and `ISC`

They are **not same-Temperament blends**.

They are legacy filename encodings of official WIDP **compulsive classifications**:

| Legacy asset code   | Official code | Meaning                         |
| ------------------- | ------------- | ------------------------------- |
| `CC`                | `Cc`          | Choleric Compulsive             |
| `SC` or legacy `Sc` | `Sc`          | Sanguine Compulsive             |
| `MC`                | `Mc`          | Melancholy Compulsive           |
| `ISC`               | `ISc`         | Introverted Sanguine Compulsive |

The official book uses a **lowercase `c`** to indicate compulsive classification and explicitly identifies the score pairs:

| Classification                          | Compulsive score pairs       |
| --------------------------------------- | ---------------------------- |
| Introverted Sanguine Compulsive (`ISc`) | `08`, `09`, `19`             |
| Sanguine Compulsive (`Sc`)              | `89`, `98`, `99`             |
| Melancholy Compulsive (`Mc`)            | `00`, `01`, `10`             |
| Choleric Compulsive (`Cc`)              | `80`, `90`, `91`             |
| Phlegmatic                              | No compulsive classification |

The book explains that “compulsive” in WIDP is not a diagnosis or moral judgment. It describes an extreme concentration of the applicable Temperament need.

### Refactoring implication

Do not parse `CC` as:

```ts
{ primary: "Choleric", secondary: "Choleric" }
```

Parse it as:

```ts
{
  temperament: "Choleric",
  isBlend: false,
  isCompulsive: true,
  canonicalCode: "Cc",
  legacyAssetCode: "CC"
}
```

---

# 4. Authoritative score-pair mapping

## How the two-digit value is formed

Each Area produces two numerical values:

```text
first digit  = Demonstrated
second digit = Desired
```

For example:

```text
27
│└─ Desired = 7
└── Demonstrated = 2
```

The book explicitly states that Demonstrated is always the first number and Desired is always the second. The same convention is used for Social, Leadership, and Relationship. 

The complete six-number result is conventionally ordered:

```text
Social DEM/DES
Leadership DEM/DES
Relationship DEM/DES
```

Example:

```text
27 12 86
```

## Complete 10 × 10 classification matrix

Rows are **Demonstrated** values. Columns are **Desired** values.

| DEM \ DES | 0   | 1   | 2   | 3   | 4   | 5    | 6    | 7    | 8    | 9    |
| --------: | --- | --- | --- | --- | --- | ---- | ---- | ---- | ---- | ---- |
|     **0** | Mc  | Mc  | M   | M   | M/P | IS/P | IS   | IS   | ISc  | ISc  |
|     **1** | Mc  | M   | M   | M   | M/P | IS/P | IS   | IS   | IS   | ISc  |
|     **2** | M   | M   | M   | M   | M/P | IS/P | IS   | IS   | IS   | IS   |
|     **3** | M   | M   | M   | M   | M/P | IS/P | IS   | IS   | IS   | IS   |
|     **4** | P/M | P/M | P/M | P/M | P   | P    | P/IS | P/IS | P/IS | P/IS |
|     **5** | P/C | P/C | P/C | P/C | P   | P    | P/S  | P/S  | P/S  | P/S  |
|     **6** | C   | C   | C   | C   | C/P | S/P  | S    | S    | S    | S    |
|     **7** | C   | C   | C   | C   | C/P | S/P  | S    | S    | S    | S    |
|     **8** | Cc  | C   | C   | C   | C/P | S/P  | S    | S    | S    | Sc   |
|     **9** | Cc  | Cc  | C   | C   | C/P | S/P  | S    | S    | Sc   | Sc   |

This matrix is reconstructed directly from the official WIDP region rules:

* `0–3 / 0–3` = Melancholy
* `0–3 / 4` = Melancholy–Phlegmatic
* `0–3 / 5` = Introverted Sanguine–Phlegmatic
* `0–3 / 6–9` = Introverted Sanguine
* `4 / 0–3` = Phlegmatic–Melancholy
* `4 / 4–5` = Phlegmatic
* `4 / 6–9` = Phlegmatic–Introverted Sanguine
* `5 / 0–3` = Phlegmatic–Choleric
* `5 / 4–5` = Phlegmatic
* `5 / 6–9` = Phlegmatic–Sanguine
* `6–9 / 0–3` = Choleric
* `6–9 / 4` = Choleric–Phlegmatic
* `6–9 / 5` = Sanguine–Phlegmatic
* `6–9 / 6–9` = Sanguine

The compulsive pairs override their containing base classification:

```ts
const compulsiveOverrides = {
  "00": "Mc",
  "01": "Mc",
  "10": "Mc",

  "08": "ISc",
  "09": "ISc",
  "19": "ISc",

  "80": "Cc",
  "90": "Cc",
  "91": "Cc",

  "89": "Sc",
  "98": "Sc",
  "99": "Sc"
} as const;
```

The eight blend regions and compulsive overrides are explicitly identified by the book.

### Safe scoring implementation

```ts
function classifyScorePair(
  demonstrated: number,
  desired: number
): WidpClassificationCode {
  assertDigit(demonstrated);
  assertDigit(desired);

  const pair = `${demonstrated}${desired}`;

  const override = compulsiveOverrides[
    pair as keyof typeof compulsiveOverrides
  ];

  if (override) return override;

  if (demonstrated <= 3) {
    if (desired <= 3) return "M";
    if (desired === 4) return "M/P";
    if (desired === 5) return "IS/P";
    return "IS";
  }

  if (demonstrated === 4) {
    if (desired <= 3) return "P/M";
    if (desired <= 5) return "P";
    return "P/IS";
  }

  if (demonstrated === 5) {
    if (desired <= 3) return "P/C";
    if (desired <= 5) return "P";
    return "P/S";
  }

  if (desired <= 3) return "C";
  if (desired === 4) return "C/P";
  if (desired === 5) return "S/P";
  return "S";
}
```

### Canonical raw-answer calculation

The classification matrix operates on each Area's bounded two-digit total. It does not use separately calculated Demonstrated and Desired subtotals.

```ts
const PLACEBO_QUESTION_IDS = new Set([31, 32, 33, 58, 59, 60]);

function calculateAreaPair(answers, area) {
  const rawTotal = answers
    .filter((answer) => !PLACEBO_QUESTION_IDS.has(answer.questionId))
    .filter((answer) => answer.behaviorArea === area)
    .reduce((sum, answer) => sum + answer.value, 0);

  const boundedTotal = Math.max(0, Math.min(99, rawTotal));
  const pair = Math.trunc(boundedTotal).toString().padStart(2, "0");

  return {
    rawTotal,
    boundedTotal,
    pair,
    demonstrated: Number(pair[0]),
    desired: Number(pair[1]),
  };
}
```

Apply the calculation independently to Social, Leadership, and Relationship. The complete six-digit result is the three pairs in that order.

---

# 5. Question-to-Area and Region mapping

The supplied **Questions Value Mapping.xlsx** is the closest project source to an authoritative item-key mapping. It contains an Area and Region assignment for 54 questions and blank metadata for six questions.

Source: [Questions Value Mapping.xlsx](sandbox:/mnt/data/Questions%20Value%20Mapping.xlsx)

## Confirmed mapping

### Social Demonstrated (`S / DEM`)

```text
2, 6, 11, 15, 17, 20, 22, 24, 29
```

### Social Desired (`S / DES`)

```text
9, 21, 23, 26, 42, 50, 51, 56, 57
```

### Leadership Demonstrated (`L / DEM`)

```text
5, 7, 12, 18, 25, 28, 34, 36, 45
```

### Leadership Desired (`L / DES`)

```text
10, 16, 19, 27, 39, 41, 46, 49, 52
```

### Relationship Demonstrated (`R / DEM`)

```text
3, 8, 13, 35, 37, 43, 47, 53, 55
```

### Relationship Desired (`R / DES`)

```text
1, 4, 14, 30, 38, 40, 44, 48, 54
```

### Placebo questions

```text
31, 32, 33, 58, 59, 60
```

Each confirmed scale currently has exactly nine items:

```text
Social DEM       9
Social DES       9
Leadership DEM   9
Leadership DES   9
Relationship DEM 9
Relationship DES 9
```

That strongly suggests the six missing items should contribute one item to each of the six scales.

## Questions 31–33 and 58–60 are required placebo questions

The current prototype questionnaire gives these wordings:

| ID | Prototype wording                                                          |
| -: | -------------------------------------------------------------------------- |
| 31 | How often do you participate in group events?                              |
| 32 | How often do you like having others include you in their social functions? |
| 33 | How often do you participate in group organizations?                       |
| 58 | How often do you prefer to handle things on your own?                      |
| 59 | How often do you look for guidance from others?                            |
| 60 | How often do you like to solve problems independently?                     |

Source: [index.php](sandbox:/mnt/data/index.php)

A superficial semantic assignment would probably place 31–33 in Social and 58–60 in Leadership. That assignment must not be made because:

1. It would add multiple questions to Social and Leadership.
2. It would add none to Relationship.
3. It would destroy the apparent intended ten-items-per-scale design.
4. The prototype wording may not be the official original questionnaire wording.
5. The mapping workbook deliberately leaves these fields blank.

### Required implementation rule

Treat these as explicit zero-weight placebo data, not as an opportunity for semantic assignment:

```ts
const PLACEBO_QUESTION_IDS = new Set([31, 32, 33, 58, 59, 60]);
```

Require and retain answers to these questions, but exclude them from Area totals. Their blank metadata is intentional for this implementation and is not a scoring blocker.

---

# 6. Are scoring rules identical across variants?

## Classification map

**Confirmed:** the 00–99 score-pair classification chart is Area-independent. The same chart is used to interpret Social, Leadership, and Relationship.

The same 17 classification suffixes are present across the inspected Class A and Class C asset families, Adult and Youth folders, gender folders, and supported language folders. This supports one shared classification registry.

## Adult versus Youth

The project decision is to follow the current assembly calculation and approved question mapping for both selected Age Groups.

The assets show the same classification families, but Youth narrative content differs from Adult narrative content. For example, Youth material refers to school/home needs and potential leadership as the youth matures.

Safe conclusion:

* Same 00–99 classification map: **strongly supported**
* Same questionnaire wording: **false**
* Same question-to-Area key: **canonical for this implementation**
* Same raw-score calculation: **canonical for this implementation**

## Languages

The book identifies English, Spanish, and Portuguese questionnaire availability. 

The same classification asset suffix families appear across language directories, strongly indicating that translations should preserve the same scoring semantics. However, there is no supplied formal translation-equivalence or item-key specification.

Safe conclusion:

* Classification logic should be language-neutral.
* Localized question wording should map to a stable question ID.
* Do not assume a localized file is equivalent solely because its filename resembles the English file.
* Verify translations and item order against an approved locale manifest.

## Male versus Female

The asset families contain Male and Female narrative versions with pronoun and grammatical changes. No source reviewed shows different score boundaries for Male and Female.

**Canonical project rule:** gender is a content-selection dimension, not a scoring dimension.

## Class A versus Class C

Class A and Class C contain the same classification suffix families. Class C adds presentation content; it does not represent a second scoring model.

**Confirmed by asset structure:** Class A/Class C are report-content variants, not separate classifications.

---

# 7. Supported Age Groups

The authoritative book identifies:

* Adult
* Youth, ages **6–16**

It also refers to Adult and Youth as the available questionnaire types. 

## Supported business rule

The user explicitly selects either `Adult` or `Youth`. This service does not infer the selection from a numeric age. Store the selection with the assessment and do not recalculate it later.

---

# 8. Role of gender

## Confirmed from asset structure

Gender is used to select profile content containing gendered:

* Pronouns
* Possessives
* Nouns such as boy/girl or young man/young woman
* Grammatical gender in Spanish and Portuguese

## Not established

No reviewed source demonstrates that gender changes:

* Numerical scoring
* Score-pair classification
* Temperament boundaries
* Compulsive ranges
* Ordered blends

## Questionnaire wording

The questionnaire in the prototype is not gendered, but one prototype does not establish a canonical rule for all approved questionnaires.

**Canonical rule:** gender is modeled as a content/localization selector, not as an input to classification.

```ts
classification = classify(demonstrated, desired); // no gender
content = selectContent({
  classification,
  genderVariant,
  ageGroup,
  locale,
  reportClass,
  area
});
```

---

# 9. Gender-specific assets

The canonical catalog contains only explicit `Male` and `Female` content records. Neutral legacy assets are migration inputs, not runtime variants.

The legacy library contains:

* Neutral overview and Area introduction files in some folders
* Male-specific and Female-specific duplicates
* Minor wording differences among files that appear semantically equivalent

Therefore:

* Assign every canonical content record to `Male` or `Female`.
* Shared narrative may back both explicit records when appropriate.
* Do not merge differing text based only on matching classification code.
* Refer conflicting or editorial authority decisions to John Worley.

The WIDP guidelines state that WIDP materials cannot be altered or changed without prior approval.

### Recommended content registry

```ts
type ContentAuthority = {
  contentId: string;
  status: "approved" | "legacy" | "deprecated" | "pending-review";
  supersedesContentId?: string;
  approvedBy?: string;
  approvedAt?: string;
};
```

---

# 10. Class A and Class C content

## Class A

The Class A asset set generally contains the detailed narrative interpretation for an Area, including prose sections such as:

* Needs and Desires
* Criteria for Relationships or Friendships
* Perception of Self
* Perception by Others
* Perception of Others
* Intellectual Orientation
* Emotional Orientation
* Work Orientation
* Motivation
* Rejection/Acceptance Profile

Class A assets generally do **not** contain the Class C summary blocks.

## Class C

Class C generally contains the same detailed prose and adds:

1. **Key Characteristics**
2. **Summary of Probable Strengths**
3. **Summary of Potential Weaknesses**

The Class C assets show Key Characteristics as short descriptor lists and Strengths/Weaknesses as numbered lists. 

### Important qualification

Asset inspection confirms the report-class distinction: none of the 510 Class A profile assets contain the three Class C lists. Among 510 Class C profile assets, 506 contain Key Characteristics and 508 contain each strengths and weaknesses list. Class C omissions are content-review exceptions.

### Recommended normalized rule

```ts
type ReportContent = {
  proseSections: ProfileSection[];
  keyCharacteristics?: string[];    // Class C
  probableStrengths?: string[];     // Class C
  potentialWeaknesses?: string[];   // Class C
};
```

Include Class C lists whenever available. Do not synthesize missing lists from Class A prose or other content.

---

# 11. Report assembly order

The consistently expressed conceptual order is:

1. Overview
2. Social introduction
3. Social profile
4. Leadership introduction
5. Leadership profile
6. Relationship introduction
7. Relationship profile

The order Social → Leadership → Relationship is used throughout the book and overview material. Class C asset families also include separate overview and Area introduction assets in this structure.

The project owner confirmed this as the canonical report sequence.

Recommended assembly:

```ts
[
  overview,
  socialIntro,
  socialProfile,
  leadershipIntro,
  leadershipProfile,
  relationshipIntro,
  relationshipProfile
]
```

Any graphs, cover pages, score summaries, disclaimers, or closing pages require a separate approved report-layout specification.

---

# 12. Valid report sections and data representation

## Prose sections

These should be represented as prose blocks:

* Social Needs and Desires
* Leadership Needs and Desires
* Relationship Needs and Desires
* Criteria for Relationships
* Criteria for Friendships
* Perception of Self
* Perception by Others
* Perception of Others
* Intellectual Orientation
* Emotional Orientation
* Work Orientation
* Work and School Orientation
* Motivation
* Rejection/Acceptance Profile

## List sections

These should be represented as ordered or unordered arrays rather than prose:

* Key Characteristics
* Probable Strengths
* Potential Weaknesses

Class C legacy assets frequently encode Key Characteristics as line-separated descriptors and strengths/weaknesses as numbered items. 

## Proposed canonical keys

```ts
type ProfileSectionKey =
  | "needsAndDesires"
  | "criteriaForRelationships"
  | "criteriaForFriendships"
  | "perceptionOfSelf"
  | "perceptionByOthers"
  | "perceptionOfOthers"
  | "intellectualOrientation"
  | "emotionalOrientation"
  | "workOrientation"
  | "workAndSchoolOrientation"
  | "motivation"
  | "rejectionAcceptance";

type ProfileListKey =
  | "keyCharacteristics"
  | "probableStrengths"
  | "potentialWeaknesses";
```

`criteriaForRelationships` and `criteriaForFriendships` should not be silently collapsed until WIDP confirms that they are interchangeable editorial variants.

---

# 13. Localized section names

The legacy assets contain English, Spanish, and Portuguese headings, including equivalents for:

* Needs and Desires
* Perception of Self
* Perception by Others
* Intellectual Orientation
* Emotional Orientation
* Work Orientation
* Motivation
* Rejection/Acceptance Profile

However, the supplied assets contain:

* Encoding loss
* Missing accents
* Inconsistent capitalization
* Different punctuation
* Slightly different terminology
* Male/female grammatical variations

Examples of damaged Portuguese content are visible in the legacy Class A assets.

**Conclusion:** localized headings exist in the assets, but there is no clean, centralized authoritative localized section-name dictionary in the supplied materials.

Do not derive the canonical localization table automatically from damaged profile files. Obtain or approve a controlled localization glossary.

---

# 14. Correcting spelling, punctuation, HTML, and encoding errors

The project owner authorizes encoding repair and malformed-HTML repair, provided narrative wording is retained without exception. Editorial changes remain prohibited without approval.

Permitted transformations include:

* Decoding legacy source bytes correctly and emitting UTF-8.
* Repairing malformed tags and closing tags.
* Removing presentation markup while compiling structured content.
* Restoring characters lost only because the source bytes were decoded with the wrong encoding, when the byte-preserving decode is deterministic.

Changes that require John Worley's approval include:

* Fixing misspellings.
* Changing punctuation.
* Correcting pronouns.
* Guessing characters that are not recoverable from source bytes.
* Replacing “Hypocrites” with “Hippocrates.”
* Any other alteration to narrative wording.

## Safe procedure

1. Preserve the exact imported legacy source.
2. Record a checksum.
3. Compile encoding and markup repairs into a separate structured derivative.
4. Validate that normalized narrative text is unchanged.
5. Assign a content and schema version to the compiled catalog.
6. Preserve both the original and compiled versions.
7. Route any proposed editorial correction to John Worley for approval and a separately versioned errata revision.

---

# 15. Conflicting assets for one classification

No authoritative precedence rule was found.

Filename equivalence is not enough to decide between:

* Neutral versus gendered content
* Class A versus Class C prose differences
* Duplicate Adult or Youth introductions
* Same code with different wording
* English source versus translated source
* One legacy directory versus another

## Required rule

Use an explicit content-authority manifest approved by WIDP:

```ts
type ApprovedContentRecord = {
  classification: WidpClassificationCode;
  area: "S" | "L" | "R";
  ageGroup: "ADULT" | "YOUTH";
  locale: "en" | "es" | "pt";
  genderVariant: "male" | "female";
  reportClass: "A" | "C";
  authoritativeAssetId: string;
  contentVersion: string;
};
```

Until that exists, conflicting duplicates must be referred to John Worley rather than deduplicated by automation.

---

# 16. Historical reproducibility requirements

The supplied sources do not define a formal version-retention schema. The following is therefore a systems-design inference required to reproduce a historical report accurately.

Retain at minimum:

## Questionnaire identity

* Questionnaire ID
* Questionnaire version
* Age group
* Locale
* Exact question IDs
* Exact question order
* Exact wording revision
* Answer scale
* Item-to-Area mapping
* Item-to-Region mapping
* Item weight or transformation rule

## Submission data

* Raw responses
* Completion timestamp
* Participant age or date of birth at completion
* Selected age group
* Selected language
* Gender/content variant selection
* Any manually overridden metadata

## Scoring identity

* Scoring algorithm version
* Raw-to-scale transformation version
* Scale totals before normalization
* Final six digits
* Score pairs by Area
* Classification registry version
* Compulsive override version
* Classification output for each Area

## Content identity

* Content version
* Exact asset IDs
* Checksums of selected assets
* Locale
* Age group
* Gender variant
* Report class
* Section schema version
* Localization version

## Assembly identity

* Report template version
* Assembly-order version
* Graph-rendering version
* PDF renderer/version
* Generated timestamp
* Any approved corrections or errata version

The existing system materials do not appear to preserve this full provenance. This is a modernization requirement, not a claim that the legacy system already did so.

---

# Confirmed rules

| Rule                                                       | Status                           | Source                            |
| ---------------------------------------------------------- | -------------------------------- | --------------------------------- |
| Five canonical Temperaments exist                          | Confirmed                        | WIDP book                         |
| Eight ordered blends exist                                 | Confirmed                        | WIDP book                         |
| Only Phlegmatic blends with the other four                 | Confirmed                        | WIDP book                         |
| Four compulsive classifications exist                      | Confirmed                        | WIDP book                         |
| Compulsive notation uses lowercase `c`                     | Confirmed                        | WIDP book                         |
| Compulsive score pairs are explicitly defined              | Confirmed                        | WIDP book                         |
| `IS/P` is the official ordered blend                       | Confirmed                        | WIDP book                         |
| `ISP` is the corresponding legacy asset suffix             | Confirmed                        | Class A/Class C asset inventories |
| `IPS` is not a supported classification suffix             | Confirmed from inspected assets  |                                   |
| Demonstrated is first digit                                | Confirmed                        | WIDP book                         |
| Desired is second digit                                    | Confirmed                        | WIDP book                         |
| The 00–99 map produces 17 classifications                  | Confirmed from book rules        |                                   |
| Same classification families exist in all three Areas      | Confirmed                        |                                   |
| Class A and Class C share classifications                  | Confirmed from asset inventories |                                   |
| Class C normally adds characteristics/strengths/weaknesses | Confirmed from asset contents    |                                   |
| Adult and Youth are the documented age groups              | Confirmed                        | WIDP book and assets              |
| Youth is ages 6–16                                         | Confirmed                        | WIDP book                         |
| English, Spanish, and Portuguese are documented languages  | Confirmed                        | WIDP book                         |
| Existing mapping file leaves 31–33 and 58–60 blank         | Confirmed                        | Questions Value Mapping.xlsx      |
| The other 54 items form nine items in each of six scales   | Confirmed                        | Questions Value Mapping.xlsx      |
| WIDP content may not be altered without approval           | Confirmed                        | WIDP guidelines                   |

---

# Remaining validation and governance work

| Rule or issue | Canonical treatment |
| --- | --- |
| All languages use the same question IDs and Area assignments | Validate through a locale manifest; do not branch scoring by language. |
| Exact mandatory Class A prose-section set | Preserve all available approved Class A sections and report omissions. |
| Missing Class C lists | Include lists when available, report omissions, and never synthesize content. |
| Localized section-name dictionary | Create a controlled localization glossary from approved headings. |
| Encoding and malformed HTML repair | Preserve original checksummed assets and compile repairs into a separately versioned catalog without changing wording. |
| Duplicate conflicting asset precedence | Refer the content decision to John Worley. |
| Historical version schema | Implement explicit questionnaire, scoring, content, and assembly provenance. |

---

# Contradictions and inconsistencies found

## 1. The questionnaire mapping has six missing assignments

The mapping workbook has 54 mapped items—nine per scale—but six blank items. The prototype wording of those six appears concentrated in Social and Leadership, which conflicts with the balanced six-scale structure.

**Resolution:** the six blank items are required placebo questions. Retain their answers and give them zero scoring contribution.

## 2. Official compulsive codes versus legacy filenames

The book uses:

```text
Cc, Sc, Mc, ISc
```

The legacy files use inconsistent filename forms:

```text
CC, Sc/SC, MC, ISC
```

**Impact:** filename codes must not be treated as the canonical domain notation.

## 3. `Sc` casing is inconsistent

Some legacy asset filenames preserve lowercase `c`; other systems may uppercase it to `SC`.

**Impact:** case-insensitive parsing can confuse `SC` with an imagined Sanguine–Choleric blend, which is not valid.

## 4. Neutral and gendered introductions coexist

Some folders contain generic introduction assets while others contain Male/Female copies, and wording is not always identical.

**Impact:** directory structure alone cannot determine authority.

## 5. Class A and Class C are structurally inconsistent

Class C generally adds Key Characteristics and strengths/weaknesses, but markup, ordering, and section presence are not perfectly uniform.

**Impact:** parse into structured sections with validation; do not assume every file is schema-compliant.

## 6. Localization assets contain encoding corruption

Portuguese and Spanish files contain missing accents, damaged characters, and malformed text.

**Impact:** do not use raw legacy extraction as the canonical localization source without review.

## 7. Historical terminology and spelling errors exist

Examples include “Hypocrites” where “Hippocrates” appears intended, duplicated pronouns such as “her/her,” malformed HTML, and inconsistent section titles.

**Impact:** preserve source, propose corrections, and version approved changes.

## 8. The book describes a 60-item assessment, but the supplied item metadata does not fully define one

The book identifies the instrument as a 60-item questionnaire, while the mapping workbook only supplies complete scoring metadata for 54 items. 

**Impact:** this is a release-blocking data-governance gap.

---

# Source index

1. **Primary conceptual authority:**
   [Analysis of the 5 Temperaments Book](sandbox:/mnt/data/Analysis%20of%20the%205%20Temperaments%20Book%20-%20FINAL_.pdf)
   Used for Temperaments, ordered blends, score-pair orientation, numerical ranges, compulsive classifications, languages, and Youth age range.

2. **Question metadata source:**
   [Questions Value Mapping.xlsx](sandbox:/mnt/data/Questions%20Value%20Mapping.xlsx)
   Used for item-to-Area and item-to-Region assignments and identification of the six blank items.

3. **Legacy questionnaire/prototype source:**
   [index.php](sandbox:/mnt/data/index.php)
   Used only to inspect the current wording of questions 31–33 and 58–60. It should not override the approved scoring key.

4. **Class A asset source:**
   [results-a.ts](sandbox:/mnt/data/results-a.ts) and [resultsA.txt](sandbox:/mnt/data/resultsA.txt)
   Used for legacy asset suffixes, locale/age/gender dimensions, and Class A section patterns.

5. **Class C asset source:**
   [resultsC.txt](sandbox:/mnt/data/resultsC.txt)
   Used for Class C suffixes, introductions, Key Characteristics, strengths, weaknesses, and structural differences. 

6. **Content-governance source:**
   [WIDP Guidelines and Pricing Breakdown](sandbox:/mnt/data/WIDP%20Guidelines%20and%20Pricing%20Breakdown%20FINAL07-09-2022.pdf)
   Used for the rule that WIDP content cannot be altered without prior approval. 

The safest immediate refactor is to baseline the existing assets and behavior, normalize the **17-class classification registry and complete 00–99 matrix**, encode the approved Area-total/clamping calculation, and compile the protected narrative sources into a separate versioned structured-content catalog.
