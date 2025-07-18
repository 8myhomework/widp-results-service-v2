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
    score: any
  ) {
    // Ensure score is a six-digit string
    const scoreStr = score.toString().padStart(6, "0");
    const scoreParts = [
      parseInt(scoreStr.slice(0, 2)),
      parseInt(scoreStr.slice(2, 4)),
      parseInt(scoreStr.slice(4, 6)),
    ];

    let pdfBuildsArr = [];

    let filePatterns = categories.map((category, index) => {
      console.log("categories", category, category[0]);
      let temperament = temperaments.find((temp) =>
        temp.ranges.includes(scoreParts[index])
      );
      let temperamentAbbr = temperament ? temperament.abbreviation : "unknown";
      return `${language[0].toLowerCase()}${age[0].toLowerCase()}${gender[0].toLowerCase()}${classType[0].toLowerCase()}${category[0].toLowerCase()}${temperamentAbbr.toLowerCase()}`;
    });

    filePatterns.forEach((e, i) => {
      let objectBuild = {
        classDirectory: `Class${classType}`,
        languageDirectory: language,
        ageDirectory: age,
        genderDirectory: gender,
        categoryDirectory: categories[i],
        file: e,
      };
      pdfBuildsArr.push(objectBuild);
    });
    console.log(filePatterns);
    console.log(pdfBuildsArr);
    return this.contentFinder.getMatchingContents(pdfBuildsArr);
  }
}
