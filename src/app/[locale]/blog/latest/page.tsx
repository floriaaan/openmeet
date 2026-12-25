import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { listPosts } from "@/lib/posts";

export default async function LatestPostPage() {
  const locale = await getLocale();
  const [latest] = await listPosts(locale);
  redirect({ href: latest ? `/blog/${latest.slug}` : "/blog", locale });
}
