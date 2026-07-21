# WIDP Questions Value Mapping

## Purpose

This document is a Markdown conversion of `Questions Value Mapping.xlsx` for use by Codex and other code-aware tools that cannot read the spreadsheet directly.

The workbook contains scoring metadata for WIDP questionnaire items 1–60. Each mapped item has:

- A Behavior Area: `S`, `L`, or `R`
- A Region: `DEM` or `DES`
- A weight/value of `1`

Questions **31–33 and 58–60** have no Area, Region, or weight in the source workbook and must remain unresolved until an approved WIDP scoring key is provided.

---

## Canonical Codes

| Code | Meaning |
|---|---|
| `S` | Social |
| `L` | Leadership |
| `R` | Relationship |
| `DEM` | Demonstrated |
| `DES` | Desired |

---

## Grouped Mapping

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

### Unresolved Questions

```text
31, 32, 33, 58, 59, 60
```

> Do not infer or assign metadata for these questions from wording alone. The spreadsheet leaves them blank.

---

## Complete Item Mapping

| Question ID | Area Code | Area | Region Code | Region | Weight | Status |
|---:|---|---|---|---|---:|---|
| 1 | `R` | Relationship | `DES` | Desired | 1 | Confirmed |
| 2 | `S` | Social | `DEM` | Demonstrated | 1 | Confirmed |
| 3 | `R` | Relationship | `DEM` | Demonstrated | 1 | Confirmed |
| 4 | `R` | Relationship | `DES` | Desired | 1 | Confirmed |
| 5 | `L` | Leadership | `DEM` | Demonstrated | 1 | Confirmed |
| 6 | `S` | Social | `DEM` | Demonstrated | 1 | Confirmed |
| 7 | `L` | Leadership | `DEM` | Demonstrated | 1 | Confirmed |
| 8 | `R` | Relationship | `DEM` | Demonstrated | 1 | Confirmed |
| 9 | `S` | Social | `DES` | Desired | 1 | Confirmed |
| 10 | `L` | Leadership | `DES` | Desired | 1 | Confirmed |
| 11 | `S` | Social | `DEM` | Demonstrated | 1 | Confirmed |
| 12 | `L` | Leadership | `DEM` | Demonstrated | 1 | Confirmed |
| 13 | `R` | Relationship | `DEM` | Demonstrated | 1 | Confirmed |
| 14 | `R` | Relationship | `DES` | Desired | 1 | Confirmed |
| 15 | `S` | Social | `DEM` | Demonstrated | 1 | Confirmed |
| 16 | `L` | Leadership | `DES` | Desired | 1 | Confirmed |
| 17 | `S` | Social | `DEM` | Demonstrated | 1 | Confirmed |
| 18 | `L` | Leadership | `DEM` | Demonstrated | 1 | Confirmed |
| 19 | `L` | Leadership | `DES` | Desired | 1 | Confirmed |
| 20 | `S` | Social | `DEM` | Demonstrated | 1 | Confirmed |
| 21 | `S` | Social | `DES` | Desired | 1 | Confirmed |
| 22 | `S` | Social | `DEM` | Demonstrated | 1 | Confirmed |
| 23 | `S` | Social | `DES` | Desired | 1 | Confirmed |
| 24 | `S` | Social | `DEM` | Demonstrated | 1 | Confirmed |
| 25 | `L` | Leadership | `DEM` | Demonstrated | 1 | Confirmed |
| 26 | `S` | Social | `DES` | Desired | 1 | Confirmed |
| 27 | `L` | Leadership | `DES` | Desired | 1 | Confirmed |
| 28 | `L` | Leadership | `DEM` | Demonstrated | 1 | Confirmed |
| 29 | `S` | Social | `DEM` | Demonstrated | 1 | Confirmed |
| 30 | `R` | Relationship | `DES` | Desired | 1 | Confirmed |
| 31 |  |  |  |  |  | Unresolved |
| 32 |  |  |  |  |  | Unresolved |
| 33 |  |  |  |  |  | Unresolved |
| 34 | `L` | Leadership | `DEM` | Demonstrated | 1 | Confirmed |
| 35 | `R` | Relationship | `DEM` | Demonstrated | 1 | Confirmed |
| 36 | `L` | Leadership | `DEM` | Demonstrated | 1 | Confirmed |
| 37 | `R` | Relationship | `DEM` | Demonstrated | 1 | Confirmed |
| 38 | `R` | Relationship | `DES` | Desired | 1 | Confirmed |
| 39 | `L` | Leadership | `DES` | Desired | 1 | Confirmed |
| 40 | `R` | Relationship | `DES` | Desired | 1 | Confirmed |
| 41 | `L` | Leadership | `DES` | Desired | 1 | Confirmed |
| 42 | `S` | Social | `DES` | Desired | 1 | Confirmed |
| 43 | `R` | Relationship | `DEM` | Demonstrated | 1 | Confirmed |
| 44 | `R` | Relationship | `DES` | Desired | 1 | Confirmed |
| 45 | `L` | Leadership | `DEM` | Demonstrated | 1 | Confirmed |
| 46 | `L` | Leadership | `DES` | Desired | 1 | Confirmed |
| 47 | `R` | Relationship | `DEM` | Demonstrated | 1 | Confirmed |
| 48 | `R` | Relationship | `DES` | Desired | 1 | Confirmed |
| 49 | `L` | Leadership | `DES` | Desired | 1 | Confirmed |
| 50 | `S` | Social | `DES` | Desired | 1 | Confirmed |
| 51 | `S` | Social | `DES` | Desired | 1 | Confirmed |
| 52 | `L` | Leadership | `DES` | Desired | 1 | Confirmed |
| 53 | `R` | Relationship | `DEM` | Demonstrated | 1 | Confirmed |
| 54 | `R` | Relationship | `DES` | Desired | 1 | Confirmed |
| 55 | `R` | Relationship | `DEM` | Demonstrated | 1 | Confirmed |
| 56 | `S` | Social | `DES` | Desired | 1 | Confirmed |
| 57 | `S` | Social | `DES` | Desired | 1 | Confirmed |
| 58 |  |  |  |  |  | Unresolved |
| 59 |  |  |  |  |  | Unresolved |
| 60 |  |  |  |  |  | Unresolved |

---

## Machine-Readable TypeScript Mapping

```ts
export type BehaviorArea = "S" | "L" | "R";
export type Region = "DEM" | "DES";

export type QuestionValueMapping = {
  id: number;
  behaviorArea: BehaviorArea | null;
  region: Region | null;
  weight: number | null;
  status: "confirmed" | "unresolved";
};

export const questionValueMappings: QuestionValueMapping[] = [
  { id: 1, behaviorArea: "R", region: "DES", weight: 1, status: "confirmed" },
  { id: 2, behaviorArea: "S", region: "DEM", weight: 1, status: "confirmed" },
  { id: 3, behaviorArea: "R", region: "DEM", weight: 1, status: "confirmed" },
  { id: 4, behaviorArea: "R", region: "DES", weight: 1, status: "confirmed" },
  { id: 5, behaviorArea: "L", region: "DEM", weight: 1, status: "confirmed" },
  { id: 6, behaviorArea: "S", region: "DEM", weight: 1, status: "confirmed" },
  { id: 7, behaviorArea: "L", region: "DEM", weight: 1, status: "confirmed" },
  { id: 8, behaviorArea: "R", region: "DEM", weight: 1, status: "confirmed" },
  { id: 9, behaviorArea: "S", region: "DES", weight: 1, status: "confirmed" },
  { id: 10, behaviorArea: "L", region: "DES", weight: 1, status: "confirmed" },
  { id: 11, behaviorArea: "S", region: "DEM", weight: 1, status: "confirmed" },
  { id: 12, behaviorArea: "L", region: "DEM", weight: 1, status: "confirmed" },
  { id: 13, behaviorArea: "R", region: "DEM", weight: 1, status: "confirmed" },
  { id: 14, behaviorArea: "R", region: "DES", weight: 1, status: "confirmed" },
  { id: 15, behaviorArea: "S", region: "DEM", weight: 1, status: "confirmed" },
  { id: 16, behaviorArea: "L", region: "DES", weight: 1, status: "confirmed" },
  { id: 17, behaviorArea: "S", region: "DEM", weight: 1, status: "confirmed" },
  { id: 18, behaviorArea: "L", region: "DEM", weight: 1, status: "confirmed" },
  { id: 19, behaviorArea: "L", region: "DES", weight: 1, status: "confirmed" },
  { id: 20, behaviorArea: "S", region: "DEM", weight: 1, status: "confirmed" },
  { id: 21, behaviorArea: "S", region: "DES", weight: 1, status: "confirmed" },
  { id: 22, behaviorArea: "S", region: "DEM", weight: 1, status: "confirmed" },
  { id: 23, behaviorArea: "S", region: "DES", weight: 1, status: "confirmed" },
  { id: 24, behaviorArea: "S", region: "DEM", weight: 1, status: "confirmed" },
  { id: 25, behaviorArea: "L", region: "DEM", weight: 1, status: "confirmed" },
  { id: 26, behaviorArea: "S", region: "DES", weight: 1, status: "confirmed" },
  { id: 27, behaviorArea: "L", region: "DES", weight: 1, status: "confirmed" },
  { id: 28, behaviorArea: "L", region: "DEM", weight: 1, status: "confirmed" },
  { id: 29, behaviorArea: "S", region: "DEM", weight: 1, status: "confirmed" },
  { id: 30, behaviorArea: "R", region: "DES", weight: 1, status: "confirmed" },
  { id: 31, behaviorArea: null, region: null, weight: null, status: "unresolved" },
  { id: 32, behaviorArea: null, region: null, weight: null, status: "unresolved" },
  { id: 33, behaviorArea: null, region: null, weight: null, status: "unresolved" },
  { id: 34, behaviorArea: "L", region: "DEM", weight: 1, status: "confirmed" },
  { id: 35, behaviorArea: "R", region: "DEM", weight: 1, status: "confirmed" },
  { id: 36, behaviorArea: "L", region: "DEM", weight: 1, status: "confirmed" },
  { id: 37, behaviorArea: "R", region: "DEM", weight: 1, status: "confirmed" },
  { id: 38, behaviorArea: "R", region: "DES", weight: 1, status: "confirmed" },
  { id: 39, behaviorArea: "L", region: "DES", weight: 1, status: "confirmed" },
  { id: 40, behaviorArea: "R", region: "DES", weight: 1, status: "confirmed" },
  { id: 41, behaviorArea: "L", region: "DES", weight: 1, status: "confirmed" },
  { id: 42, behaviorArea: "S", region: "DES", weight: 1, status: "confirmed" },
  { id: 43, behaviorArea: "R", region: "DEM", weight: 1, status: "confirmed" },
  { id: 44, behaviorArea: "R", region: "DES", weight: 1, status: "confirmed" },
  { id: 45, behaviorArea: "L", region: "DEM", weight: 1, status: "confirmed" },
  { id: 46, behaviorArea: "L", region: "DES", weight: 1, status: "confirmed" },
  { id: 47, behaviorArea: "R", region: "DEM", weight: 1, status: "confirmed" },
  { id: 48, behaviorArea: "R", region: "DES", weight: 1, status: "confirmed" },
  { id: 49, behaviorArea: "L", region: "DES", weight: 1, status: "confirmed" },
  { id: 50, behaviorArea: "S", region: "DES", weight: 1, status: "confirmed" },
  { id: 51, behaviorArea: "S", region: "DES", weight: 1, status: "confirmed" },
  { id: 52, behaviorArea: "L", region: "DES", weight: 1, status: "confirmed" },
  { id: 53, behaviorArea: "R", region: "DEM", weight: 1, status: "confirmed" },
  { id: 54, behaviorArea: "R", region: "DES", weight: 1, status: "confirmed" },
  { id: 55, behaviorArea: "R", region: "DEM", weight: 1, status: "confirmed" },
  { id: 56, behaviorArea: "S", region: "DES", weight: 1, status: "confirmed" },
  { id: 57, behaviorArea: "S", region: "DES", weight: 1, status: "confirmed" },
  { id: 58, behaviorArea: null, region: null, weight: null, status: "unresolved" },
  { id: 59, behaviorArea: null, region: null, weight: null, status: "unresolved" },
  { id: 60, behaviorArea: null, region: null, weight: null, status: "unresolved" },
];
```

---

## Validation Rules

A normalized implementation should enforce the following:

1. Question IDs must be integers from `1` through `60`.
2. A confirmed question must have exactly one Behavior Area.
3. A confirmed question must have exactly one Region.
4. Every confirmed mapping in this workbook has weight `1`.
5. Questions `31`, `32`, `33`, `58`, `59`, and `60` must not be silently assigned.
6. The current workbook contains nine confirmed questions in each of the six Area/Region groups.
7. The apparent balance suggests one missing question may belong to each group, but that is an inference and must not be implemented without approval.

### Current Confirmed Counts

| Group | Confirmed count |
|---|---:|
| Social Demonstrated | 9 |
| Social Desired | 9 |
| Leadership Demonstrated | 9 |
| Leadership Desired | 9 |
| Relationship Demonstrated | 9 |
| Relationship Desired | 9 |

---

## Additional Legacy Fields Present in the Workbook

After the 60 questionnaire columns, the workbook also contains legacy data-field headers:

```text
PHY, ID, TYPE, DID_LAST, LAST, FIRST, MIDDLE, ADDRESS1, ADDRESS2, CITY, STATE, ZIP, COUNTRY, PHONE, INT, FAX, BIRTHDAY, SEX, RACE, NATIONALITY, EDUCA, TEST_DATE, LOGO, COMPANY, PRINT_STAT, EMAIL
```

These fields appear to describe participant, account, demographic, printing, and contact data rather than question-scoring metadata. They should not be treated as questionnaire items.

---

## Source

Converted from:

```text
Questions Value Mapping.xlsx
Sheet: Sheet1
Source range: A1:CI5
```

No missing Area or Region values were inferred during conversion.