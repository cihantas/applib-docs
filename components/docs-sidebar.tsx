"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus, Minus, Search } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { DocItem } from "@/lib/docs";

interface DocsSidebarProps {
  navTree: DocItem[];
}

// Helper function to check if any descendant is active
function hasActiveDescendant(item: DocItem, pathname: string): boolean {
  if (pathname === `/docs/${item.slug}`) {
    return true;
  }
  if (item.children) {
    return item.children.some((child) => hasActiveDescendant(child, pathname));
  }
  return false;
}

function NavItem({ item, level = 0 }: { item: DocItem; level?: number }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const isActive = pathname === `/docs/${item.slug}`;
  const hasChildren = item.children && item.children.length > 0;

  // Auto-expand if active item is in this branch (only on pathname change)
  useEffect(() => {
    if (hasChildren) {
      const hasActive = hasActiveDescendant(item, pathname);
      if (hasActive) {
        setIsOpen(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (hasChildren) {
    return (
      <div className="my-4">
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CollapsibleTrigger
            className={cn(
              "flex w-full items-center gap-1 rounded-md px-2 py-2.5 text-xs font-normal transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer group",
              level > 0 && "ml-4",
              isActive && "bg-accent text-accent-foreground"
            )}
          >
            <span className="shrink-0 text-left uppercase font-mono tracking-wider whitespace-nowrap">{item.title.toUpperCase()}</span>
            <div className="h-px flex-1 bg-stone-300 dark:bg-stone-500 ml-1 mr-0"></div>
            {isOpen ? (
              <Minus className="h-4 w-4 shrink-0" />
            ) : (
              <Plus className="h-4 w-4 shrink-0" />
            )}
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-1 overflow-hidden">
            <div className="space-y-1">
              {item.children?.map((child) => (
                <NavItem key={child.slug} item={child} level={0} />
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    );
  }

  return (
    <Link
      href={`/docs/${item.slug}`}
      className={cn(
        "block rounded-md px-2 py-1.5 text-sm font-normal transition-colors hover:bg-accent hover:text-accent-foreground",
        level > 0 && "ml-4",
        isActive && "bg-accent text-accent-foreground"
      )}
    >
      {item.title}
    </Link>
  );
}

export function DocsSidebar({ navTree }: DocsSidebarProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    // Pagefind search integration
    if (typeof window !== "undefined" && searchQuery.trim()) {
      // @ts-ignore - Pagefind will be available after build
      if (window.pagefind) {
        window.pagefind
          .search(searchQuery)
          .then((results: any) => {
            setSearchResults(results.results || []);
          })
          .catch(() => {
            setSearchResults([]);
          });
      } else {
        setSearchResults([]);
      }
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleSelect = (url: string) => {
    router.push(url);
    setOpen(false);
    setSearchQuery("");
  };

  return (
    <>
      <div className="flex h-full flex-col border-r border-border bg-sidebar">
        <div className="shrink-0 border-b border-border p-2">
          <button
            onClick={() => setOpen(true)}
            className="flex w-full items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Search className="h-4 w-4 shrink-0" />
            <span className="flex-1 text-left">Search docs...</span>
            <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
              <span className="text-xs">⌘</span>K
            </kbd>
          </button>
        </div>
        <ScrollArea className="flex-1 overflow-hidden">
          <nav className="space-y-1 p-2">
            {navTree.map((item) => (
              <NavItem key={item.slug} item={item} />
            ))}
          </nav>
        </ScrollArea>
      </div>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search docs..."
          value={searchQuery}
          onValueChange={setSearchQuery}
        />
        <CommandList>
          <CommandEmpty>
            {searchQuery.trim() ? "No results found." : "Start typing to search..."}
          </CommandEmpty>
          {searchResults.length > 0 && (
            <CommandGroup heading="Results">
              {searchResults.map((result: any) => (
                <CommandItem
                  key={result.url}
                  onSelect={() => handleSelect(result.url)}
                >
                  <span>{result.meta?.title || result.url}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}

