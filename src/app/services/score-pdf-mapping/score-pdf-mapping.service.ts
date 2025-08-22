import { Injectable } from "@angular/core";
import { temperaments, categories } from "src/app/data/classifications";
import { ContentFinderService } from "../content-finder/content-finder.service";

@Injectable({
  providedIn: "root",
})
export class ScorePdfMappingService {
  constructor(private contentFinder: ContentFinderService) {}

  /**
   * Generates file patterns for PDF mapping based on the provided object.
   * @param body Object containing language, ageRange, gender, class, and responseArray.
   */
  generateFilePattern(body: {
    language: string;
    ageRange: string;
    gender: string;
    class: string;
    responseArray: { value: number; behaviorArea: "L" | "S" | "R" }[];
  }) {
    const areaTotals = { L: 0, S: 0, R: 0 };

    for (const answer of body.responseArray) {
      if (
        ["L", "S", "R"].includes(answer.behaviorArea) &&
        typeof answer.value === "number"
      ) {
        areaTotals[answer.behaviorArea] += answer.value;
      }
    }

    const scoreParts = [areaTotals.L, areaTotals.S, areaTotals.R];

    const langInitial = body.language[0].toLowerCase();
    const ageInitial = body.ageRange[0].toLowerCase();
    const genderInitial = body.gender ? body.gender[0].toLowerCase() : "";
    const classInitial = body.class ? body.class[0].toLowerCase() : "";

    const classTypeLower = body.class?.toLowerCase();
    const languageLower = body.language?.toLowerCase();

    const needsGender = classTypeLower === "a" && languageLower === "english";
    const needsClass = classTypeLower === "a" && languageLower !== "portuguese";

    const pdfBuildsArr = categories.map((category, index) => {
      const temperament = temperaments.find((temp) =>
        temp.ranges.includes(scoreParts[index])
      );
      const temperamentAbbr = temperament
        ? temperament.abbreviation.toLowerCase()
        : "unknown";
      const catInitial = category[0].toLowerCase();

      let pattern = langInitial + ageInitial;
      if (needsGender) pattern += genderInitial;
      if (needsClass) pattern += classInitial;
      pattern += catInitial + temperamentAbbr;

      return {
        classDirectory: `Class${body.class}`,
        languageDirectory: body.language,
        ageDirectory: body.ageRange,
        genderDirectory: needsGender ? body.gender : null,
        categoryDirectory: category,
        file: pattern,
      };
    });

    return this.contentFinder.getMatchingContents(pdfBuildsArr);
  }
}
