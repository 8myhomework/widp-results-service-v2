import {
  temperaments,
  categories,
} from "../../resources/behavior-areas/classifications.js";
import { getMatchingContents } from "../utils/content-finder.js";
import { validateScorePdfInput } from "../utils/content-payload-validator.js";
import { parseHtmlProfile } from "../utils/html-parser.js";

/**
 * Generates file patterns for PDF mapping based on the provided input object.
 *
 * @param {Object} body - The input object containing user data and responses.
 * @param {string} body.language - The language (required).
 * @param {string} body.ageRange - The age range (required).
 * @param {string} body.gender - The gender (required).
 * @param {string} body.class - The class (required).
 * @param {Array<{value: number, behaviorArea: "L"|"S"|"R"}>} body.responseArray - Array of response objects (required).
 * @returns {Array|Object} Array of matched contents or error object if validation fails.
 */
export const generateFilePattern = (body) => {
  // Validate input using external validator
  const validationError = validateScorePdfInput(body);
  if (validationError) return validationError;

  // Sum values for each behavior area
  const areaTotals = { L: 63, S: 61, R: 46 }; //TODO: revert this back to zeros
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

  // Determine if gender or class should be included in the pattern
  const needsGender = classTypeLower === "a" && languageLower === "english";
  const needsClass = classTypeLower === "a" && languageLower !== "portuguese";

  /**
   * Build the file pattern and directory structure for each category.
   */
  const pdfBuildsArr = categories.map((category) => {
    // Make score selection independent of categories[] ordering
    const areaKey = category?.[0]?.toUpperCase(); // 'L' | 'S' | 'R'
    const categoryScore = areaTotals[areaKey];
    const temperament = temperaments.find((temp) =>
      temp.ranges.includes(categoryScore)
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
      scores: areaTotals,
      languageDirectory: body.language,
      ageDirectory: body.ageRange,
      // Always pass gender for correct filtering, even if pattern omits it
      genderDirectory: body.gender || null,
      categoryDirectory: category,
      temperamentAbbr: temperament ? temperament.abbreviation : undefined,
      file: pattern,
    };
  });

  // Return the matched contents
  // TODO: needs the scores printed out
  let matchingContent = getMatchingContents(pdfBuildsArr);
  let matchingContentArr = [];
  matchingContent.map((content) => {
    matchingContentArr.push(parseHtmlProfile(content));
  });
  let returnObject = {
    scores: areaTotals,
    pdfContent: getMatchingContents(pdfBuildsArr),
    friendly: matchingContentArr,
  };

  return returnObject;
};
