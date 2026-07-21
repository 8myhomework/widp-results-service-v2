# WIDP Result Assembly Business Rules

## 1. Purpose

This document defines how a completed WIDP assessment is converted into a full result and how the application identifies the correct profile-content assets.

The result-assembly process must preserve the WIDP distinctions defined in the [WIDP Foundation Knowledge](base.md) and [WIDP Glossary of Terms](glossary-of-terms.md):

* A result contains separate Social, Leadership, and Relationship Area Profiles.
* Each Area is classified independently.
* Class A and Class C are alternate presentations of the same assessment result. They do not use different scores.
* Language, Age Group, Gendered Profile Content, and Report Class select content variants. They do not change the scoring rules unless an explicitly versioned business rule says otherwise.
* A person must not be reduced to one Temperament label for the entire assessment.

---

## 2. Inputs to Result Assembly

The result builder requires the following information:

| Input | Canonical values | Purpose |
| --- | --- | --- |
| Language | `English`, `Spanish`, `Portuguese` | Selects the localized profile content. |
| Age Group | `Adult`, `Youth` | Selects age-appropriate profile content. No other Age Group is valid. |
| Gendered content variant | `Male`, `Female` | Selects the legacy pronoun-specific content variant. |
| Report Class | `A`, `C` | Selects the report presentation. It does not change the scores. |
| Assessment answers | Integers `1` through `6` with scoring metadata | Supplies the values used by the Scoring Engine. |
| Questionnaire version | Version identifier | Identifies the questionnaire and question metadata used. |
| Scoring version | Version identifier | Identifies the rules used to calculate and classify scores. |
| Content version | Version identifier | Identifies the profile narratives used in the report. |

The API must reject unsupported or missing controlled values. It must not guess an Age Group, Report Class, Area, or content variant from an arbitrary string.

### Age Group rule

The only valid Age Groups are:

```text
Adult
Youth
```

Terms such as `child`, `teen`, `adolescent`, `minor`, or a numeric age must not be used as an asset selector. Any business process that begins with a numeric age must explicitly map it to either `Adult` or `Youth` before result assembly.

---

## 3. Result-Assembly Process

The result builder performs the following operations in order:

1. Validate the request and every assessment answer.
2. Use the question metadata to group answers by Area and Region.
3. Calculate Demonstrated and Desired scores for Social, Leadership, and Relationship.
4. Preserve all six calculated measurements in the result.
5. Classify each Area's score pair as a Temperament or ordered Temperament blend.
6. Build one canonical content key for each Area.
7. Resolve the matching Social, Leadership, and Relationship profile assets.
8. Resolve the applicable report overview and Area introductions.
9. Assemble the content in the defined report order.
10. Return structured scores, classifications, content, and version metadata.

The normal report order is:

```text
Overview
Social introduction
Social Area Profile
Leadership introduction
Leadership Area Profile
Relationship introduction
Relationship Area Profile
```

An Area-only report may omit unrelated Areas, but it must use the same stored scores, classification, and content version as the Full Profile.

### Scoring and content selection are separate concerns

The Scoring Engine determines the scores and Temperament classifications. The content resolver uses those classifications and the requested report variants to select narrative content.

The content resolver must not:

* Recalculate assessment scores.
* Infer a classification by parsing narrative text.
* Change a classification because an asset is missing.
* Substitute another Age Group, Language, Gendered content variant, Report Class, or Area silently.

If a required asset cannot be found, result assembly must report a deterministic content error containing the unresolved canonical key. It must not return a plausible but incorrect profile.

---

## 4. Canonical Profile Filename

Every Area Profile asset must use one canonical filename code in this order:

```text
Language + Age Group + Gender + Report Class + Area + Temperament
```

The compact grammar is:

```text
<LANG><AGE><GENDER><CLASS><AREA><TEMPERAMENT>.txt
```

The first five components are exactly one character each. The Temperament component contains one or more characters.

### Component codes

| Component | Business value | Code |
| --- | --- | --- |
| Language | English | `E` |
| Language | Spanish | `S` |
| Language | Portuguese | `P` |
| Age Group | Adult | `A` |
| Age Group | Youth | `Y` |
| Gender | Male | `M` |
| Gender | Female | `F` |
| Report Class | Class A | `A` |
| Report Class | Class C | `C` |
| Area | Social | `S` |
| Area | Leadership | `L` |
| Area | Relationship | `R` |

Codes are uppercase in stored filenames. API input may be normalized for comparison, but the canonical stored form is uppercase.

### Temperament codes

The five atomic Temperament codes are:

| Temperament | Code |
| --- | --- |
| Choleric | `C` |
| Sanguine | `S` |
| Introverted Sanguine | `IS` |
| Phlegmatic | `P` |
| Melancholy | `M` |

An ordered blend is encoded by concatenating the primary Temperament code and the secondary Temperament code. Order is significant.

Examples:

| Temperament result | Code |
| --- | --- |
| Choleric–Phlegmatic | `CP` |
| Phlegmatic–Choleric | `PC` |
| Sanguine–Phlegmatic | `SP` |
| Phlegmatic–Sanguine | `PS` |
| Melancholy–Phlegmatic | `MP` |
| Phlegmatic–Melancholy | `PM` |
| Introverted Sanguine–Choleric | `ISC` |
| Introverted Sanguine–Phlegmatic | `ISP` |
| Phlegmatic–Introverted Sanguine | `PIS` |

`IS` is an atomic code. It must remain intact when it participates in a blend. For example, Introverted Sanguine–Phlegmatic is `ISP`, not `IPS`.

The scoring classification table is the authority for which pure, blended, or intensity classifications are valid. The content resolver must use the exact classification code returned by the versioned Scoring Engine rather than reconstructing its meaning from individual letters.

### Filename examples

```text
EAMALC.txt
```

means:

```text
E  English
A  Adult
M  Male
A  Class A
L  Leadership
C  Choleric
```

```text
SYFCRISP.txt
```

means:

```text
S    Spanish
Y    Youth
F    Female
C    Class C
R    Relationship
ISP  Introverted Sanguine–Phlegmatic
```

```text
PAFASPIS.txt
```

means:

```text
P    Portuguese
A    Adult
F    Female
A    Class A
S    Social
PIS  Phlegmatic–Introverted Sanguine
```

The parser must interpret the filename by position for the first five components and treat the entire remaining suffix as the Temperament code. Searching for letters within the filename is not a valid parsing strategy because several components reuse the same letters.

---

## 5. Canonical Directory Convention

Area Profile assets must be stored in a directory that expresses the same dimensions as the filename:

```text
Class{ReportClass}/{Language}/{AgeGroup}/{Gender}/{Area}/{Filename}.txt
```

Example:

```text
ClassA/English/Adult/Male/Leadership/EAMALC.txt
```

The directory and filename must agree. In the example above:

* `ClassA` agrees with the fourth filename code, `A`.
* `English` agrees with `E`.
* `Adult` agrees with the second code, `A`.
* `Male` agrees with `M`.
* `Leadership` agrees with `L`.

A build-time validation process should reject an asset when its path and filename describe different variants.

Gender-neutral source content may be duplicated into the `Male` and `Female` canonical variants during a controlled migration or generation step. Runtime lookup should still resolve one explicit canonical key. It should not search an unbounded set of gendered and non-gendered fallbacks.

---

## 6. Overview and Area-Introduction Assets

Overview and Area-introduction files are report framing content, not classified Area Profile assets. They do not include a Temperament code.

They must be selected using explicit metadata for:

* Report Class
* Language
* Age Group
* Gendered content variant, when the wording is gender-specific
* Content kind: Overview, Social introduction, Leadership introduction, or Relationship introduction

These assets should ultimately use a manifest or another structured identifier rather than relying on loosely formatted descriptive filenames. Until that migration is complete, their legacy filenames are exceptions to the Area Profile filename grammar and must not be parsed as classification codes.

---

## 7. Content Assembly Rules

For each completed assessment, the application must resolve exactly one Area Profile for each requested Area.

The selection tuple is:

```text
(Content Version, Report Class, Language, Age Group, Gender, Area, Temperament Code)
```

This tuple must identify no more than one asset.

* Zero matches is an error.
* More than one match is an ambiguity error.
* Case-insensitive duplicate filenames are duplicates and must fail validation.
* Blend order must be preserved.
* Class A and Class C content must never be mixed in one Area Profile.
* Adult and Youth content must never be substituted for each other.
* Content from one Area must never be used for another Area.
* Result content should be returned as structured sections. Legacy HTML may be retained as a rendering format, but it must not be the domain model.

The final result should retain at least:

```ts
type AssembledAreaResult = {
  area: "Social" | "Leadership" | "Relationship";
  demonstratedScore: number;
  desiredScore: number;
  classificationCode: string;
  primaryTemperament: Temperament;
  secondaryTemperament?: Temperament;
  sections: ProfileSection[];
};
```

The complete result must also retain the questionnaire, scoring, and content versions so the same historical report can be reproduced.

---

## 8. Legacy Normalization Rules

The existing asset collection contains historical inconsistencies. Migration to the canonical convention must be deterministic and auditable.

Normalization should:

1. Read variant information from the known directory path and the legacy filename.
2. Map every dimension to a controlled canonical value.
3. Convert the Area Profile filename to the canonical uppercase grammar.
4. Preserve ordered Temperament and blend meaning.
5. Normalize file encoding without altering approved narrative wording.
6. Record the original path, canonical path, content checksum, and migration result.
7. Detect collisions before writing or replacing files.
8. Validate that every required combination has exactly one asset.

Normalization must not silently:

* Correct or rewrite official profile prose.
* Change a Temperament classification.
* Swap the order of a blend.
* Infer missing business meaning from a spelling coincidence.
* Overwrite two different legacy assets into the same canonical destination.

Any ambiguous legacy asset must be placed in an exception report for business review.

---

## 9. Canonical Key Example

Given this selection:

```json
{
  "language": "English",
  "ageGroup": "Adult",
  "gender": "Female",
  "reportClass": "C",
  "area": "Relationship",
  "temperamentCode": "CP"
}
```

the canonical profile code is:

```text
EAFCRCP
```

and the canonical asset path is:

```text
ClassC/English/Adult/Female/Relationship/EAFCRCP.txt
```

The result builder should be able to derive that path directly from controlled values. It should not need spelling corrections, special cases for a language, omitted component handling, or a search across unrelated directories.

