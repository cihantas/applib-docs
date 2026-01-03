declare global {
  interface Window {
    pagefind?: {
      search: (query: string) => Promise<{
        results: Array<{
          url: string;
          meta: {
            title?: string;
          };
          excerpt?: string;
        }>;
      }>;
    };
  }
}

export {};

