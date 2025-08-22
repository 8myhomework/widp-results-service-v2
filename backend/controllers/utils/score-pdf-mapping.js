import { temperaments, categories } from "src/app/data/classifications";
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

  //const areaTotals = { L: 0, S: 0, R: 0 };
  const areaTotals = { S: 0, L: 0, R: 22 };

  //Sum values for each behavior area
  // for (const answer of body.responseArray) {
  //   if (
  //     ["L", "S", "R"].includes(answer.behaviorArea) &&
  //     typeof answer.value === "number"
  //   ) {
  //     areaTotals[answer.behaviorArea] += answer.value;
  //   }
  // }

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
      scores: areaTotals,
      languageDirectory: body.language,
      ageDirectory: body.ageRange,
      genderDirectory: needsGender ? body.gender : null,
      categoryDirectory: category,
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
