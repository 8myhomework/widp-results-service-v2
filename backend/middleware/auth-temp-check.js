// Simple temporary auth middleware using a shared secret in process.env.TEMP_CHECK
// Requirement: Client must send the secret as the raw value of the Authorization header.
// Example:  Authorization: my-secret
// If TEMP_CHECK is not configured, every protected request fails closed.

export const authTempCheck = (req, res, next) => {
  const expected = (process.env.TEMP_CHECK || "").trim();
  if (!expected) {
    console.error("[auth-temp-check] TEMP_CHECK is not set; blocking request.");
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Extract provided token - exact match against Authorization header only
  const provided =
    typeof req.headers["authorization"] === "string"
      ? req.headers["authorization"].trim()
      : "";

  if (provided && provided === expected) {
    return next();
  }

  if (!provided) {
    console.warn("[auth-temp-check] Authorization header missing");
  } else {
    console.warn(
      "[auth-temp-check] Authorization provided but did not match TEMP_CHECK"
    );
  }
  return res.status(401).json({ message: "Unauthorized" });
};
