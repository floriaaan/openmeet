import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { PageShell } from "@/components/page-shell";
import { Link } from "@/i18n/navigation";
import { listPosts } from "@/lib/posts";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("blog") });

export default async function BlogPage() {
  const [t, format, posts] = await Promise.all([getTranslations(), getFormatter(), getLocale().then(listPosts)]);
  return (
    <PageShell title={t("pages.blog")} intro={t("blog.intro")}>
      <ul className="grid gap-4 md:grid-cols-2">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link href={`/blog/${post.slug}`} className="flex h-full flex-col gap-2 bg-panel p-6 hover:opacity-85">
              <span lang={post.lang} className="title-3">{post.title}</span>
              <span lang={post.lang} className="text-lg">{post.description}</span>
              <span className="mt-auto pt-4 text-muted">{format.dateTime(post.date, { dateStyle: "long" })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
