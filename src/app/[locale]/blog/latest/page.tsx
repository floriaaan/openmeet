import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { listPosts } from "@/lib/posts";

export default async function LatestPostPage() {
  const [latest] = await listPosts();
  redirect({ href: latest ? `/blog/${latest.slug}` : "/blog", locale: await getLocale() });
}
