import { resultsContent } from "../../resources/results-data/result.js";

/**
 * Finds and returns matching contents for the given input array.
 *
 * @param {Array<Object>} inputs - Array of input objects with file and directory info.
 * @param {string} inputs[].classDirectory - The class directory (e.g., "ClassA", "ClassC").
 * @param {string} inputs[].file - The filename pattern to match.
 * @param {string} inputs[].ageDirectory - The age directory.
 * @param {string} inputs[].languageDirectory - The language directory.
 * @param {string} inputs[].categoryDirectory - The category directory.
 * @returns {Array<string>} Array of matched content strings.
 */
export const getMatchingContents = (inputs) => {
  const matchedContents = [];
  const results = resultsContent; // Assuming res is the data structure containing the content mappings

  for (const input of inputs) {
    const normalizedClassKey = input.classDirectory.toLowerCase(); // classA or classC
    const normalizedFilename = input.file.toLowerCase();

    const classArray = results[normalizedClassKey];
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
      const extraFilename = getClassCKey(input).toLowerCase();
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
};

/**
 * Builds the extra filename for classC content lookup.
 *
 * @param {Object} input - The input object.
 * @param {string} input.ageDirectory - The age directory.
 * @param {string} input.languageDirectory - The language directory.
 * @param {string} input.categoryDirectory - The category directory.
 * @returns {string} The constructed filename key for classC.
 */
export const getClassCKey = (input) => {
  return `${input.ageDirectory} ${input.languageDirectory} ${input.categoryDirectory}`;
};
