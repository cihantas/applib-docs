import React from "react";
import { notFound, redirect } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import Link from "next/link";
import { findDocBySlug, getBreadcrumbs } from "@/lib/docs";
import { getDocContent } from "@/lib/github-docs";
import { useMDXComponents } from "@/components/mdx-components";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

interface PageProps {
  params: Promise<{ slug?: string[] }>;
}

export default async function DocsPage({ params }: PageProps) {
  const { slug = [] } = await params;
  
  // Handle root /docs route - redirect to getting started introduction
  if (slug.length === 0) {
    redirect("/docs/getting-started/introduction");
  }
  
  const docItem = findDocBySlug(slug);

  if (!docItem) {
    notFound();
  }

  // Fetch content from GitHub first, fallback to local
  const content = await getDocContent(slug);

  if (!content) {
    notFound();
  }

  const mdxComponents = useMDXComponents({});
  const breadcrumbs = getBreadcrumbs(slug);

  return (
    <>
      <Breadcrumb className="mb-6">
        <BreadcrumbList className="uppercase font-mono text-xs [&>*]:uppercase [&>*]:font-mono">
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/docs" className="uppercase font-mono tracking-wider">DOCS</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          {breadcrumbs.map((item, index) => {
            const isLast = index === breadcrumbs.length - 1;
            const isDirectory = !!item.children;
            const href = `/docs/${item.slug}`;
            
            return (
              <React.Fragment key={item.slug}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {isLast || isDirectory ? (
                    <BreadcrumbPage className="uppercase font-mono tracking-wider">
                      {item.title.toUpperCase()}
                    </BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link href={href} className="uppercase font-mono tracking-wider">
                        {item.title.toUpperCase()}
                      </Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </React.Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <article className="prose prose-stone dark:prose-invert max-w-none">
        <MDXRemote
          source={content}
          options={{
            mdxOptions: {
              remarkPlugins: [remarkGfm],
              rehypePlugins: [rehypeHighlight],
            },
          }}
          components={mdxComponents as any}
        />
      </article>
    </>
  );
}

export async function generateStaticParams() {
  const { getAllDocPaths } = await import("@/lib/docs");
  const paths = getAllDocPaths();
  
  return paths.map((slug) => ({
    slug: slug.split("/"),
  }));
}

