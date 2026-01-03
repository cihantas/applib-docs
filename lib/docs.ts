import * as fs from "fs";
import * as path from "path";

export interface DocItem {
  title: string;
  path: string;
  slug: string;
  children?: DocItem[];
}

function extractTitle(filePath: string): string {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    // Try to extract title from first H1 heading
    const h1Match = content.match(/^#\s+(.+)$/m);
    if (h1Match) {
      return h1Match[1].trim();
    }
    // Fallback to filename without extension
    return path.basename(filePath, ".md").replace(/_/g, " ");
  } catch {
    return path.basename(filePath, ".md").replace(/_/g, " ");
  }
}

// Helper function to strip numeric prefix (e.g., "1_getting-started" -> "getting-started")
function stripNumericPrefix(name: string): string {
  const match = name.match(/^\d+_(.+)$/);
  return match ? match[1] : name;
}

// Helper function to extract numeric prefix for sorting (returns Infinity if no prefix)
function getNumericPrefix(name: string): number {
  const match = name.match(/^(\d+)_/);
  return match ? parseInt(match[1], 10) : Infinity;
}

function buildNavTree(dir: string, basePath: string = ""): DocItem[] {
  const items: DocItem[] = [];
  
  if (!fs.existsSync(dir)) {
    return items;
  }

  const entries = fs.readdirSync(dir, { withFileTypes: true });

  // Sort entries: directories first, then files
  // Use numeric prefixes for sorting, then alphabetical
  entries.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1;
    if (!a.isDirectory() && b.isDirectory()) return 1;
    
    // Compare by numeric prefix first
    const aPrefix = getNumericPrefix(a.name);
    const bPrefix = getNumericPrefix(b.name);
    
    if (aPrefix !== bPrefix) {
      return aPrefix - bPrefix;
    }
    
    // If same prefix (or both have no prefix), sort alphabetically
    return a.name.localeCompare(b.name);
  });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    // Strip numeric prefix from the name for display and slug
    const displayName = stripNumericPrefix(entry.name);
    const relativePath = basePath ? path.join(basePath, displayName) : displayName;

    if (entry.isDirectory()) {
      const children = buildNavTree(fullPath, relativePath);
      if (children.length > 0) {
        items.push({
          title: displayName.replace(/_/g, " "),
          path: fullPath, // Keep full path for directory (not used for files)
          slug: relativePath,
          children,
        });
      }
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      const slug = relativePath.replace(/\.md$/, "");
      items.push({
        title: extractTitle(fullPath),
        path: fullPath, // Full file path for reading
        slug,
      });
    }
  }

  return items;
}

let cachedNavTree: DocItem[] | null = null;

export function getNavTree(): DocItem[] {
  if (cachedNavTree) {
    return cachedNavTree;
  }

  const docsDir = path.join(process.cwd(), "content", "docs");
  cachedNavTree = buildNavTree(docsDir);
  return cachedNavTree;
}

export function findDocBySlug(slug: string[]): DocItem | null {
  const tree = getNavTree();
  
  function search(items: DocItem[], pathParts: string[]): DocItem | null {
    if (pathParts.length === 0) return null;
    
    const [first, ...rest] = pathParts;
    
    for (const item of items) {
      const itemSlugParts = item.slug.split("/");
      const lastPart = itemSlugParts[itemSlugParts.length - 1];
      
      if (lastPart === first) {
        if (rest.length === 0) {
          return item;
        }
        if (item.children) {
          return search(item.children, rest);
        }
      }
    }
    
    return null;
  }
  
  return search(tree, slug);
}

export function getAllDocPaths(): string[] {
  const tree = getNavTree();
  const paths: string[] = [];
  
  function collectPaths(items: DocItem[]) {
    for (const item of items) {
      if (!item.children) {
        // It's a file, add its slug
        paths.push(item.slug);
      } else {
        // It's a directory, recurse
        collectPaths(item.children);
      }
    }
  }
  
  collectPaths(tree);
  return paths;
}

export function getBreadcrumbs(slug: string[]): DocItem[] {
  const tree = getNavTree();
  const breadcrumbs: DocItem[] = [];
  
  function findPath(items: DocItem[], pathParts: string[], currentPath: DocItem[] = []): DocItem[] | null {
    if (pathParts.length === 0) return null;
    
    const [first, ...rest] = pathParts;
    
    for (const item of items) {
      const itemSlugParts = item.slug.split("/");
      const lastPart = itemSlugParts[itemSlugParts.length - 1];
      
      if (lastPart === first) {
        const newPath = [...currentPath, item];
        
        if (rest.length === 0) {
          // Found the target item
          return newPath;
        }
        
        if (item.children) {
          const result = findPath(item.children, rest, newPath);
          if (result) {
            return result;
          }
        }
      }
    }
    
    return null;
  }
  
  const path = findPath(tree, slug);
  return path || [];
}

