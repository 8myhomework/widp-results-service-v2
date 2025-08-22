/**
 * Validates the input object for required fields.
 * @param {Object} body - The input object to validate.
 * @returns {null|Object} Returns null if valid, or an error object if invalid.
 */
export const validateScorePdfInput = (body) => {
  const requiredFields = [
    "language",
    "ageRange",
    "gender",
    "class",
    "responseArray",
  ];
  for (const field of requiredFields) {
    if (
      body[field] === undefined ||
      body[field] === null ||
      (typeof body[field] === "string" && body[field].trim() === "") ||
      (field === "responseArray" &&
        (!Array.isArray(body.responseArray) || body.responseArray.length === 0))
    ) {
      return { error: `Missing or invalid required field: ${field}` };
    }
  }
  return null;
};
