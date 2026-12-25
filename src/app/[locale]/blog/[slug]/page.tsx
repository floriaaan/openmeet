import { MDXRemote } from "next-mdx-remote/rsc";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { findPost } from "@/lib/posts";

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = await findPost((await params).slug);
  if (!post) notFound();
  return (
    <PageShell title={post.title}>
      <article className="prose">
        <MDXRemote source={post.content} />
      </article>
    </PageShell>
  );
}
