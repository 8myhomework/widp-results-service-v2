import { Injectable, Type } from "@angular/core";
import { typeRanges } from "src/app/data/classifications";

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

  constructor() {}

  generateFilePattern(
    language: string,
    age: string,
    gender: string,
    classType: string,
    score: any
  ) {
    const categoryArray = ["Social", "Leadership", "Relationship"];

    const temperaments = [
      {
        temperament: "Cleric",
        abbreviation: "c",
        ranges: [63, 73, 83, 93, 62, 72, 82, 92, 61, 71, 81, 60, 70],
      },
      {
        temperament: "Sanguine",
        abbreviation: "s",
        ranges: [69, 79, 68, 78, 88, 67, 77, 87, 97, 66, 76, 86, 96],
      },
      {
        temperament: "Introverted Sanguine",
        abbreviation: "is",
        ranges: [29, 39, 18, 28, 38, 7, 17, 27, 37, 6, 16, 26, 36],
      },
      {
        temperament: "Melancholy",
        abbreviation: "m",
        ranges: [3, 13, 23, 33, 2, 12, 22, 32, 11, 21, 31, 20, 30],
      },
      {
        temperament: "Phlegmatic",
        abbreviation: "p",
        ranges: [44, 45, 55, 54],
      },
      {
        temperament: "Phlegmatic/Introverted Sanguine",
        abbreviation: "pis",
        ranges: [49, 48, 47, 46],
      },
      {
        temperament: "Sanguine/Phlegmatic",
        abbreviation: "sp",
        ranges: [65, 75, 85, 95],
      },
      {
        temperament: "Cleric/Phlegmatic",
        abbreviation: "cp",
        ranges: [64, 74, 84, 94],
      },
      {
        temperament: "Melancholy/Phlegmatic",
        abbreviation: "mp",
        ranges: [4, 14, 24, 34],
      },
      {
        temperament: "Melancholy/Cleric",
        abbreviation: "mc",
        ranges: [0, 1, 10],
      },
      {
        temperament: "Cleric/Cleric",
        abbreviation: "cc",
        ranges: [80, 90, 91],
      },
      {
        temperament: "Sanguine/Cleric",
        abbreviation: "sc",
        ranges: [89, 99, 98],
      },
      {
        temperament: "Introverted Sanguine/Cleric",
        abbreviation: "isc",
        ranges: [8, 9, 19],
      },
      {
        temperament: "Phlegmatic/Sanguine",
        abbreviation: "ps",
        ranges: [59, 58, 57, 56],
      },
      {
        temperament: "Phlegmatic/Cleric",
        abbreviation: "pc",
        ranges: [52, 53, 51, 50],
      },
      {
        temperament: "Phlegmatic/Melancholy",
        abbreviation: "pm",
        ranges: [43, 42, 41, 40],
      },
      {
        temperament: "Introverted Sanguine/Phlegmatic",
        abbreviation: "ips",
        ranges: [5, 15, 25, 35],
      },
    ];

    // Ensure score is a six-digit string
    const scoreStr = score.toString().padStart(6, "0");
    const scoreParts = [
      parseInt(scoreStr.slice(0, 2)),
      parseInt(scoreStr.slice(2, 4)),
      parseInt(scoreStr.slice(4, 6)),
    ];

    let pdfBuildsArr = [];

    let filePatterns = categoryArray.map((category, index) => {
      let temperament = temperaments.find((temp) =>
        temp.ranges.includes(scoreParts[index])
      );
      let temperamentAbbr = temperament ? temperament.abbreviation : "unknown";
      return `${language[0].toLowerCase()}${age[0].toLowerCase()}${gender[0].toLowerCase()}${classType[0].toLowerCase()}${category[
        index
      ].toLowerCase()}${temperamentAbbr.toLowerCase()}`;
    });

    filePatterns.forEach((e, i) => {
      let objectBuild = {
        classDirectory: `Class${classType}`,
        languageDirectory: language,
        ageDirectory: age,
        genderDirectory: gender,
        categoryDirectory: categoryArray[i],
        file: e,
      };
      pdfBuildsArr.push(objectBuild);
    });
    console.log(filePatterns);
    console.log(pdfBuildsArr);
    return filePatterns;
  }
}
