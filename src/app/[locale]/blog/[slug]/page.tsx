import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { MDXRemote } from "next-mdx-remote/rsc";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { Prose } from "@/components/prose";
import { findPost } from "@/lib/posts";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await findPost((await params).slug);
  return { title: post?.title, description: post?.description };
}

export default async function PostPage({ params }: Props) {
  const post = await findPost((await params).slug);
  if (!post) notFound();
  const [t, format] = await Promise.all([getTranslations("blog"), getFormatter()]);
  return (
    <PageShell narrow title={post.title} intro={post.description}>
      <p className="mb-8 text-muted">
        {format.dateTime(post.date, { dateStyle: "long" })}. {t("by", { author: post.author })}
      </p>
      <Prose>
        {/* La page a déjà son grand titre : ceux de l'article descendent d'un niveau. */}
        <MDXRemote source={post.content} components={{ h1: "h2" }} />
      </Prose>
    </PageShell>
  );
}
