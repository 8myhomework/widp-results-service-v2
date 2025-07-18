import * as fs from "fs";
import * as path from "path";

export const files = (req, res) => {
  const filesData = [];
  const assetsDir = path.join(__dirname, "src", "assets");

  // Function to read files from a directory
  const readFilesFromDirectory = (directory) => {
    try {
      // Read all files and subdirectories in the directory
      const items = fs.readdirSync(directory);

      items.forEach((item) => {
        const itemPath = path.join(directory, item);
        const stats = fs.statSync(itemPath);

        if (stats.isDirectory()) {
          // Recurse into subdirectories if needed
          readFilesFromDirectory(itemPath);
        } else if (stats.isFile() && path.extname(item) === ".txt") {
          // If it's a .txt file, read its content
          const fileContent = fs.readFileSync(itemPath, "utf-8");
          // filesData.push({
          //   filename: item,
          //   path: itemPath,
          //   content: fileContent,
          // });
          filesData.push({
            filename: item.split(".")[0],
            path: itemPath,
            content: fileContent,
          });
        }
      });
    } catch (err) {
      console.error("Error reading files:", err);
      res
        .status(500)
        .json({ message: "Error reading files", error: err.message });
    }
  };

  try {
    // Read files from ClassA and ClassC directories
    readFilesFromDirectory(path.join(assetsDir, "ClassA"));
    readFilesFromDirectory(path.join(assetsDir, "ClassC"));

    // Once the files have been read, send the response
    res.json({
      classA: filesData.filter((file) => file.path.includes("ClassA")),
      classC: filesData.filter((file) => file.path.includes("ClassC")),
    });
  } catch (err) {
    // Handle any unexpected errors
    res
      .status(500)
      .json({ message: "An unexpected error occurred", error: err.message });
  }
};

const xyz = {
  classA: [
    {
      filename: "EAFALC",

      content: "",
    },
  ],
};
