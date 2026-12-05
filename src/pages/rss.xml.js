import rss from "@astrojs/rss";
import { resumeData } from "../data/resume";
import { siteConfig } from "../site.config";
import { getAllPosts } from "../utils";

export const GET = async () => {
  const posts = await getAllPosts();
  const site = import.meta.env.SITE;
  if (!site) {
    return new Response("Site URL not configured (set SITE_URL)", {
      status: 500,
    });
  }
  const siteUrl = site.endsWith("/") ? site : `${site}/`;
  const { contact } = resumeData;
  const currentYear = new Date().getFullYear();

  return rss({
    title: siteConfig.title,
    description: siteConfig.description,
    site,
    xmlns: {
      atom: "http://www.w3.org/2005/Atom",
      dc: "http://purl.org/dc/elements/1.1/",
    },
    customData: `
      <language>${siteConfig.lang}</language>
      <copyright>Copyright ${currentYear} ${contact.name}</copyright>
      <atom:link href="${siteUrl}rss.xml" rel="self" type="application/rss+xml" />
      <image>
        <url>${siteUrl}avatar.jpg</url>
        <title>${siteConfig.title}</title>
        <link>${siteUrl}</link>
      </image>
    `.trim(),
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.publishDate,
      link: `/blog/${post.id}`,
      categories: post.data.tags,
      // RSS's <author> must be an email; dc:creator carries the name alone.
      customData: `<dc:creator>${contact.name}</dc:creator>`,
    })),
  });
};
