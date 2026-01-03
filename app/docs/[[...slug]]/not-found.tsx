import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
      <h1 className="text-4xl font-bold mb-4">404</h1>
      <p className="text-muted-foreground mb-8">Documentation page not found.</p>
      <Link
        href="/docs"
        className="text-primary hover:underline"
      >
        Go to documentation home
      </Link>
    </div>
  );
}

