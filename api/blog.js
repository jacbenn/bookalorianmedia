// Blog posts, read from the Bookalorian Media Blogspot RSS feed.
// Works on Vercel (as /api/blog) and with the local server (npm start).
//
// To change the feed, set BLOG_FEED_URL in Vercel (Settings → Environment
// Variables) or change DEFAULT_FEED_URL below.

const DEFAULT_FEED_URL = 'https://bookalorianmedia.blogspot.com/feeds/posts/default?alt=rss&max-results=100';

const CACHE_MS = 15 * 60 * 1000;
const EXCERPT_LENGTH = 220;
let cache = { at: 0, url: '', data: null };

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

// Decodes one level of entities. The feed escapes each post's HTML once.
function decode(s) {
  return String(s).replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (m, hex, dec, name) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? m;
    const code = hex ? parseInt(hex, 16) : Number(dec);
    return code <= 0x10ffff ? String.fromCodePoint(code) : m;
  });
}

// Text inside a tag, with CDATA unwrapped and entities decoded.
function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  if (!m) return '';
  const cdata = m[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return cdata ? cdata[1].trim() : decode(m[1].trim());
}

function toText(html) {
  return decode(
    String(html)
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>|<\/(p|h\d|li|div|blockquote)>/gi, ' ')
      .replace(/<[^>]+>/g, '')
  ).replace(/\s+/g, ' ').trim();
}

function excerpt(text) {
  if (text.length <= EXCERPT_LENGTH) return text;
  return `${text.slice(0, EXCERPT_LENGTH).replace(/\s+\S*$/, '')}…`;
}

// The first picture in the post, or Blogger's thumbnail. Blogger puts the size
// in the address (/s320/, /w400-h300/, /s72-c/), so ask for a sharper one.
function firstImage(item, html) {
  const src = html.match(/<img\b[^>]*\ssrc=["']([^"']+)["']/i)?.[1]
    || item.match(/<media:thumbnail\b[^>]*\surl=["']([^"']+)["']/i)?.[1]
    || '';
  const url = decode(src);
  if (!url.startsWith('https://')) return '';
  return url.replace(/\/(?:s\d+|w\d+-h\d+)(?:-[a-z0-9-]+)?\/(?=[^/]*$)/i, '/s640/');
}

function parseFeed(xml) {
  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  return items
    .map((item) => {
      const link = tag(item, 'link');
      const html = tag(item, 'content:encoded') || tag(item, 'description');
      const published = new Date(tag(item, 'pubDate'));
      return {
        id: link.split(/[?#]/)[0].split('/').pop().replace(/\.html$/, ''),
        title: tag(item, 'title') || 'Untitled post',
        published: Number.isNaN(published.getTime()) ? null : published.toISOString(),
        link,
        image: firstImage(item, html),
        excerpt: excerpt(toText(html)),
        html, // cleaned in blog.js before it goes on the page
      };
    })
    .filter((post) => post.id && post.link.startsWith('https://'))
    .sort((a, b) => (b.published || '').localeCompare(a.published || ''));
}

async function handle() {
  const url = process.env.BLOG_FEED_URL || DEFAULT_FEED_URL;
  if (cache.data && cache.url === url && Date.now() - cache.at < CACHE_MS) {
    return { status: 200, json: cache.data };
  }
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'BookalorianMedia/1.0 (+https://www.bookalorianmedia.com)' } });
    if (!res.ok) throw new Error(`Feed returned ${res.status}`);
    const xml = await res.text();
    if (!/<rss\b/i.test(xml)) throw new Error('Feed is not RSS');
    const data = { posts: parseFeed(xml) };
    cache = { at: Date.now(), url, data };
    return { status: 200, json: data };
  } catch (err) {
    console.error('Could not load the blog feed:', err);
    if (cache.data) return { status: 200, json: cache.data };
    return { status: 502, json: { error: 'Could not load the blog right now.' } };
  }
}

// Vercel serverless function.
module.exports = async (req, res) => {
  const out = await handle();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (out.status === 200) res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=86400');
  res.status(out.status).send(JSON.stringify(out.json));
};
module.exports.handle = handle;
module.exports.parseFeed = parseFeed;
