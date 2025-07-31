import { Injectable, Type } from "@angular/core";
import { temperaments, categories } from "src/app/data/classifications";
import { ContentFinderService } from "../content-finder/content-finder.service";

interface mappingObject {
  age: string;
  gender: string;
  language: string;
  score: string;
  type?: string;
  class: string;
}

@Injectable({
  providedIn: "root",
})
export class ScorePdfMappingService {
  // What it needs:
  // Take the score (needs to be six digits including zeros)
  // Break up the score into an array of three numbers
  // Match the two digit score from the broken up score array index position to the "Category" based on the score ranges array having this score present.
  // i.e: if the score is a 23, find which "Category" has it in their array taking into account what area the score is for (Social, Leadership, Relationship)
  // Take the gender
  // Take age for range (youth or adult)
  // Take language
  // Final Result String Pattern: Language, Age, Gender, Class, Category, Temperament, Compulsive modifier (compulsive or not. Not all will have it)
  //

  constructor(private contentFinder: ContentFinderService) {}

  generateFilePattern(
    language: string,
    age: string,
    gender: string,
    classType: string,
    answers: { value: number; behaviorArea: "L" | "S" | "R" }[]
  ) {
    const areaTotals = { L: 0, S: 0, R: 0 };

    for (const answer of answers) {
      if (
        ["L", "S", "R"].includes(answer.behaviorArea) &&
        typeof answer.value === "number"
      ) {
        areaTotals[answer.behaviorArea] += answer.value;
      }
    }

    const scoreParts = [areaTotals.L, areaTotals.S, areaTotals.R];

    const langInitial = language[0].toLowerCase();
    const ageInitial = age[0].toLowerCase();
    const genderInitial = gender ? gender[0].toLowerCase() : "";
    const classInitial = classType ? classType[0].toLowerCase() : "";

    const classTypeLower = classType?.toLowerCase();
    const languageLower = language?.toLowerCase();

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
        classDirectory: `Class${classType}`,
        languageDirectory: language,
        ageDirectory: age,
        genderDirectory: needsGender ? gender : null,
        categoryDirectory: category,
        file: pattern,
      };
    });

    console.log(
      "Patterns:",
      pdfBuildsArr.map((p) => p.file),
      pdfBuildsArr
    );
    return this.contentFinder.getMatchingContents(pdfBuildsArr);
  }
}
