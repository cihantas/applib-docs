import * as fs from "fs";
import * as path from "path";

// GitHub configuration - can be overridden with environment variables
const GITHUB_REPO = process.env.GITHUB_REPO || "cihantas/applib";
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || "main";
const GITHUB_BASE_URL = `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/docs`;

/**
 * Map a slug part to the actual folder/file name (with numeric prefix if present)
 * This handles the case where folders have numeric prefixes for ordering
 */
function mapSlugToActualPath(docsDir: string, slugParts: string[]): string[] {
  const actualParts: string[] = [];
  let currentDir = docsDir;
  
  for (let i = 0; i < slugParts.length; i++) {
    const slugPart = slugParts[i];
    const isLast = i === slugParts.length - 1;
    
    if (fs.existsSync(currentDir)) {
      const entries = fs.readdirSync(currentDir, { withFileTypes: true });
      
      // Find the actual entry that matches this slug part (with or without prefix)
      const matchingEntry = entries.find((entry) => {
        const nameWithoutPrefix = entry.name.replace(/^\d+_/, "");
        return nameWithoutPrefix === slugPart || entry.name === slugPart;
      });
      
      if (matchingEntry) {
        actualParts.push(matchingEntry.name);
        if (!isLast && matchingEntry.isDirectory()) {
          currentDir = path.join(currentDir, matchingEntry.name);
        }
      } else {
        // Fallback: use slug part as-is
        actualParts.push(slugPart);
        if (!isLast) {
          currentDir = path.join(currentDir, slugPart);
        }
      }
    } else {
      // Directory doesn't exist, use slug part as-is
      actualParts.push(slugPart);
    }
  }
  
  return actualParts;
}

/**
 * Fetch markdown content from GitHub or local files
 * In development: prefers local files, falls back to GitHub
 * In production: prefers GitHub, falls back to local files
 */
export async function getDocContent(slug: string[]): Promise<string | null> {
  const isDevelopment = process.env.NODE_ENV === "development";
  const githubPath = slug.join("/");
  const githubUrl = `${GITHUB_BASE_URL}/${githubPath}.md`;
  
  // Try local file first in development
  if (isDevelopment) {
    try {
      const docsDir = path.join(process.cwd(), "content", "docs");
      const actualPathParts = mapSlugToActualPath(docsDir, slug);
      const localPath = path.join(docsDir, ...actualPathParts) + ".md";
      
      if (fs.existsSync(localPath)) {
        return fs.readFileSync(localPath, "utf-8");
      }
    } catch (error) {
      console.debug(`Failed to read local file for slug: ${slug.join("/")}`, error);
    }
    
    // Fallback to GitHub in development
    try {
      const response = await fetch(githubUrl, {
        cache: "no-store", // No cache in dev
        headers: {
          Accept: "text/plain",
        },
      });

      if (response.ok) {
        const content = await response.text();
        if (content && !content.includes("<!DOCTYPE html>") && content.trim().length > 0) {
          return content;
        }
      }
    } catch (error) {
      console.debug(`Failed to fetch from GitHub: ${githubUrl}`, error);
    }
  } else {
    // Production: Try GitHub first
    try {
      const response = await fetch(githubUrl, {
        next: { revalidate: 3600 }, // Cache for 1 hour
        headers: {
          Accept: "text/plain",
        },
      });

      if (response.ok) {
        const content = await response.text();
        // Verify it's actually markdown content (not an error page)
        if (content && !content.includes("<!DOCTYPE html>") && content.trim().length > 0) {
          return content;
        }
      }
    } catch (error) {
      console.debug(`Failed to fetch from GitHub: ${githubUrl}`, error);
    }

    // Fallback to local file in production
    try {
      const docsDir = path.join(process.cwd(), "content", "docs");
      const actualPathParts = mapSlugToActualPath(docsDir, slug);
      const localPath = path.join(docsDir, ...actualPathParts) + ".md";
      
      if (fs.existsSync(localPath)) {
        return fs.readFileSync(localPath, "utf-8");
      }
    } catch (error) {
      console.error(`Failed to read local file for slug: ${slug.join("/")}`, error);
    }
  }

  return null;
}

/**
 * Get GitHub URL for a doc (useful for "View on GitHub" links)
 */
export function getGitHubUrl(slug: string[]): string {
  const githubPath = slug.join("/");
  return `https://github.com/${GITHUB_REPO}/blob/${GITHUB_BRANCH}/docs/${githubPath}.md`;
}

