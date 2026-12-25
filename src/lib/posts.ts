import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { routing } from "@/i18n/routing";

const POSTS_DIRECTORY = path.join(process.cwd(), "posts");

const frontMatter = z.object({
  title: z.string(),
  description: z.string(),
  author: z.string(),
  date: z.coerce.date(),
});

export type Post = z.infer<typeof frontMatter> & { slug: string; content: string; lang: string };

/** Un article se traduit en ajoutant un fichier à côté : article.mdx et article.fr.mdx. */
export async function listPosts(locale: string): Promise<Post[]> {
  const files = new Set(await readdir(POSTS_DIRECTORY));
  const slugs = [...files].map((file) => /^([^.]+)\.mdx$/.exec(file)?.[1]).filter((slug) => slug !== undefined);
  const posts = await Promise.all(
    slugs.map(async (slug) => {
      const lang = files.has(`${slug}.${locale}.mdx`) ? locale : routing.defaultLocale;
      const file = lang === routing.defaultLocale ? `${slug}.mdx` : `${slug}.${lang}.mdx`;
      const { data, content } = matter(await readFile(path.join(POSTS_DIRECTORY, file), "utf8"));
      return { ...frontMatter.parse(data), slug, content, lang };
    }),
  );
  return posts.sort((a, b) => b.date.getTime() - a.date.getTime());
}

/** Le slug est comparé à la liste des fichiers : il ne sert jamais à construire un chemin. */
export async function findPost(slug: string, locale: string): Promise<Post | undefined> {
  return (await listPosts(locale)).find((post) => post.slug === slug);
}
