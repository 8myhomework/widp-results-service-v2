export const temperaments = [
  {
    temperament: "Choleric",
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
    temperament: "Choleric/Phlegmatic",
    abbreviation: "cp",
    ranges: [64, 74, 84, 94],
  },
  {
    temperament: "Melancholy/Phlegmatic",
    abbreviation: "mp",
    ranges: [4, 14, 24, 34],
  },
  {
    temperament: "Melancholy/Choleric",
    abbreviation: "mc",
    ranges: [0, 1, 10],
  },
  {
    temperament: "Choleric/Choleric",
    abbreviation: "cc",
    ranges: [80, 90, 91],
  },
  {
    temperament: "Sanguine/Choleric",
    abbreviation: "sc",
    ranges: [89, 99, 98],
  },
  {
    temperament: "Introverted Sanguine/Choleric",
    abbreviation: "isc",
    ranges: [8, 9, 19],
  },
  {
    temperament: "Phlegmatic/Sanguine",
    abbreviation: "ps",
    ranges: [59, 58, 57, 56],
  },
  {
    temperament: "Phlegmatic/Choleric",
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
export const assessmentOptions = {
  genders: ["Male", "Female", "Other"],
  ageRanges: ["Youth", "Adult"],
  languages: ["English", "Spanish", "Portuguese"],
  classTypes: ["A", "C"],
};

// This order determines the sequence in which the categories are processed
export const categories: any = ["Social", "Leadership", "Relationship"];
// TODO: Delete later: Omar - 636146
// TODO: Map answer values to temperament bucket
// TODO: Class C naming conventions: Add gender and class
// Portuguese: take the b out of Pb to flatten and make consistent naming conventions
