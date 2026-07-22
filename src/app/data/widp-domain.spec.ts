import {
  AGE_GROUPS,
  AREAS,
  GENDERS,
  LANGUAGES,
  REPORT_CLASSES,
  WIDP_CLASSIFICATIONS,
  buildCanonicalResultKey,
  classificationForScore,
  isCanonicalResultKey,
  parseCanonicalResultKey,
} from "./widp-domain";

describe("WIDP canonical result keys", () => {
  it("round-trips the complete canonical matrix", () => {
    const keys = new Set<string>();

    for (const language of LANGUAGES) {
      for (const ageGroup of AGE_GROUPS) {
        for (const gender of GENDERS) {
          for (const reportClass of REPORT_CLASSES) {
            for (const area of AREAS) {
              for (const classification of WIDP_CLASSIFICATIONS) {
                const parts = {
                  language,
                  ageGroup,
                  gender,
                  reportClass,
                  area,
                  temperamentCode: classification.assetCode,
                } as const;
                const key = buildCanonicalResultKey(parts);
                expect(parseCanonicalResultKey(key)).toEqual(parts);
                keys.add(key);
              }
            }
          }
        }
      }
    }

    expect(keys.size).toBe(1224);
  });

  it("preserves ordered Introverted Sanguine and Phlegmatic blends", () => {
    expect(parseCanonicalResultKey("EAFASISP").temperamentCode).toBe("ISP");
    expect(parseCanonicalResultKey("EAFASPIS").temperamentCode).toBe("PIS");
    expect(isCanonicalResultKey("EAFASIPS")).toBeFalse();
  });

  it("rejects unsupported dimensions and malformed keys", () => {
    expect(() =>
      buildCanonicalResultKey({
        language: "French" as never,
        ageGroup: "Adult",
        gender: "Female",
        reportClass: "A",
        area: "Social",
        temperamentCode: "C",
      })
    ).toThrowError(/Unsupported language/);
    expect(isCanonicalResultKey("EANOASIS")).toBeFalse();
    expect(isCanonicalResultKey("eafasisp")).toBeFalse();
  });
});

describe("WIDP classification registry", () => {
  it("contains 17 classifications covering every score from 00 through 99 once", () => {
    expect(WIDP_CLASSIFICATIONS.length).toBe(17);
    const scores: number[] = WIDP_CLASSIFICATIONS.flatMap((item) => [
      ...item.ranges,
    ]).sort((left, right) => left - right);
    expect(scores).toEqual(Array.from({ length: 100 }, (_, index) => index));
  });

  it("maps boundary scores through the canonical registry", () => {
    expect(classificationForScore(0).assetCode).toBe("MC");
    expect(classificationForScore(99).assetCode).toBe("SC");
    expect(() => classificationForScore(100)).toThrowError(/0 through 99/);
  });
});
