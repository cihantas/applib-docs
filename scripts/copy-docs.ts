import * as fs from "fs";
import * as path from "path";

const sourceDir = path.join(__dirname, "..", "..", "applib", "docs");
const targetDir = path.join(__dirname, "..", "content", "docs");

function copyDirectory(src: string, dest: string) {
  // Create destination directory if it doesn't exist
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      // Only copy markdown files
      fs.copyFileSync(srcPath, destPath);
      console.log(`Copied: ${path.relative(sourceDir, srcPath)} -> ${path.relative(targetDir, destPath)}`);
    }
  }
}

// Clear target directory first
if (fs.existsSync(targetDir)) {
  fs.rmSync(targetDir, { recursive: true });
}

// Copy all markdown files
if (!fs.existsSync(sourceDir)) {
  console.error(`Source directory does not exist: ${sourceDir}`);
  process.exit(1);
}

console.log(`Copying docs from ${sourceDir} to ${targetDir}...`);
copyDirectory(sourceDir, targetDir);
console.log("Done!");

