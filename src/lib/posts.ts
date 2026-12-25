import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";

const POSTS_DIRECTORY = path.join(process.cwd(), "posts");

const frontMatter = z.object({
  title: z.string(),
  description: z.string(),
  author: z.string(),
  date: z.coerce.date(),
});

export type Post = z.infer<typeof frontMatter> & { slug: string; content: string };

export async function listPosts(): Promise<Post[]> {
  const files = (await readdir(POSTS_DIRECTORY)).filter((file) => file.endsWith(".mdx"));
  const posts = await Promise.all(
    files.map(async (file) => {
      const { data, content } = matter(await readFile(path.join(POSTS_DIRECTORY, file), "utf8"));
      return { ...frontMatter.parse(data), slug: file.replace(/\.mdx$/, ""), content };
    }),
  );
  return posts.sort((a, b) => b.date.getTime() - a.date.getTime());
}

/** Le slug est comparé à la liste des fichiers : il ne sert jamais à construire un chemin. */
export async function findPost(slug: string): Promise<Post | undefined> {
  return (await listPosts()).find((post) => post.slug === slug);
}
