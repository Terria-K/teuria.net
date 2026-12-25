import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getPosts } from '../../../utils/posts';

export const GET: APIRoute = async (context) => {
  const posts = await getPosts();
  const site = context.site ?? new URL(import.meta.env.SITE || 'https://teuria.net');
  const feedUrl = new URL('/subscribe/posts/rss.xml', site).toString();
  const latestDate = posts[0]?.data.date ?? new Date();

  return rss({
    title: 'Teuria — Devlogs & Blogs',
    description: 'Cosmic devlogs on FortRise, game modding, C#/.NET systems, web architecture, and art notes by Teuria.',
    site,
    stylesheet: '/rss/styles.xsl',
    xmlns: {
      atom: 'http://www.w3.org/2005/Atom',
      dc: 'http://purl.org/dc/elements/1.1/'
    },
    customData: [
      '<language>en-us</language>',
      `<copyright>Copyright ${new Date().getFullYear()} Terria Katsura</copyright>`,
      `<lastBuildDate>${latestDate.toUTCString()}</lastBuildDate>`,
      `<atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />`
    ].join('\n'),
    items: posts.map((post) => {
      const slug = post.id.replace(/\.mdx?$/, '');
      return {
        title: post.data.title,
        pubDate: post.data.date,
        description: post.data.description,
        link: `/posts/${slug}/`,
        categories: post.data.tags ?? [],
        customData: '<dc:creator>Terria Katsura</dc:creator>'
      };
    })
  });
};
