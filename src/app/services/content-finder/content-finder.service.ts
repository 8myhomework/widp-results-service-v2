import { Injectable } from "@angular/core";
import { res } from "../../home-page/home-page/result";

export interface InputItem {
  classDirectory: string;
  languageDirectory: string;
  ageDirectory: string;
  genderDirectory: string;
  categoryDirectory: string;
  file: string;
}

export interface ResultItem {
  filename: string;
  content: string;
  path?: string;
}

export interface ResultMap {
  [key: string]: ResultItem[]; // classA, classC, etc.
}

@Injectable({
  providedIn: "root",
})
export class ContentFinderService {
  private results: ResultMap = res;

  constructor() {}

  getMatchingContents(inputs: InputItem[]): string[] {
    const matchedContents: string[] = [];

    for (const input of inputs) {
      const normalizedClassKey = input.classDirectory.toLowerCase(); // classA or classC
      const normalizedFilename = input.file.toLowerCase();

      const classArray = this.results[normalizedClassKey];
      if (!classArray) {
        console.warn(
          `Unknown class directory: ${input.classDirectory} (normalized to "${normalizedClassKey}")`
        );
        continue;
      }

      // Match main file using case-insensitive comparison
      const mainResult = classArray.find(
        (r) => r.filename.toLowerCase() === normalizedFilename
      );
      if (mainResult) {
        matchedContents.push(mainResult.content);
      } else {
        console.warn(
          `Main file not found: ${input.file} in ${normalizedClassKey}`
        );
      }

      // For classC, also try to match the extra content
      if (normalizedClassKey === "classc") {
        const extraFilename = this.getClassCKey(input).toLowerCase();
        const extraResult = classArray.find(
          (r) => r.filename.toLowerCase() === extraFilename
        );
        if (extraResult) {
          matchedContents.push(extraResult.content);
        } else {
          console.warn(`ClassC additional content not found: ${extraFilename}`);
        }
      }
    }

    return matchedContents;
  }

  private getClassCKey(input: InputItem): string {
    return `${input.ageDirectory} ${input.languageDirectory} ${input.categoryDirectory}`;
  }
}
