# Bookalorian Media

Website for Bookalorian Media: books, comedy and bookish merch.

- **Podcast:** Litdulterous, a book comedy podcast (Spotify, Apple Podcasts, Amazon Music)
- **Shop:** Bookalorian Designs on Etsy
- **Slay & Spill:** After the Slay (Betty & Bonny Book Slayers) and After the Book Spill (Spill the Book), on Patreon and Substack
- **Socials:** TikTok, Instagram, Facebook

## Pages

| Address | File | What's on it |
|---|---|---|
| `/` | `index.html` | Short intro, picture tiles for each area, links to Podcasting Production and Submit Your Book, socials |
| `/get-involved` | `get-involved.html` | Get Involved: the two Affair covers (the Author Affair and Bookish Affair covers each link to their own guest sign-up Google Form) and the Submit Your Book image (opens the book submission Google Form), plus the "Am I the Litdulterous?" form. `/podcast` and `/submit-your-book` redirect here (`vercel.json`) |
| `/episodes` | `episodes.html` + `episodes.js` | Every Litdulterous episode with a player, loaded from the RSS feed |
| `/blog` | `blog.html` + `blog.js` | Every post from the Blogspot blog, readable in full on the page, loaded from its RSS feed |
| `/shop` | `shop.html` | Bookalorian Designs and the Etsy link |
| `/podcast-services` | `podcast-services.html` + `services.js` | Podcast coaching & production: Riverside recording, packages, coaching, FAQ and the booking form ("Production" in the menu) |
| `/slay-and-spill` | `slay-and-spill.html` | Book Slayers and Spill the Book, their Patreon and Substack (After the Slay, After the Book Spill), and Slay & Spill Media |
| any other address | `404.html` | Page not found |

Every page has the same header menu and footer. If you change the menu or footer, change it on every page; `npm run check` will tell you if they don't match.

## Home page layout

The home page has the intro and four square picture tiles in a row (two by two on phones). There are no buttons.

| Tile | Image | Links to |
|---|---|---|
| Get Involved (be a guest or submit a book) | `assets/be-a-guest.jpg` | `/get-involved` |
| Slay and Spill the Book | `assets/slay-and-spill-cover.jpg` | `/slay-and-spill` |
| Book Merch | `assets/bookalorian-merch.jpg` | `/shop` |
| Podcast Production | `assets/podcast-production.jpg` | `/podcast-services` |

The tiles are sized from the screen height (`--s` in `styles.css`) so the whole page, footer included, fits on a laptop screen without scrolling. Tile images are 800px square; keep any new ones the same. `assets/be-a-guest.jpg` and `assets/podcast-production.jpg` were made to match the show covers and can be swapped for designed images. The Get Involved page uses the same idea: the image size follows the screen height so it also fits without scrolling. The Spotify, Apple Podcasts and Amazon Music links live on the Listen page (`/episodes`), with the Litdulterous structured data.

The Bookalorian Media name at the top left links to the home page, so there is no separate Home link. The menu has six links (Listen, Blog, Get Involved, Shop, Production, Slay & Spill). Below about 1180px wide it uses smaller text so it stays on one line, and on phones it wraps onto two lines.

## Structure

```
*.html                one file per page (see above)
styles.css            styling shared by every page
episodes.js           loads and shows episodes on /episodes
api/episodes.js       reads the RSS feed (Vercel function at /api/episodes)
blog.js               loads and shows posts on /blog
api/blog.js           reads the Blogspot RSS feed (Vercel function at /api/blog)
server.js             local server for npm start, including /api/episodes
tests/                tests for the feed reader (npm test)
assets/               podcast artwork, favicon and social icons
robots.txt            tells search engines they can crawl the site, and where the sitemap is
sitemap.xml           every page, for Google and other search engines
scripts/check.mjs     site checks: links and files exist, https links, alt text, menu matches on every page
.github/workflows/    CI: runs the checks and an HTML validator on every push and PR
vercel.json           Vercel config (static site, clean URLs so /podcast serves podcast.html)
```

It's plain HTML and CSS with no build step and nothing to install. Links use root paths like `/podcast`, so preview it with `npm start` rather than opening the files directly.

## Changing the podcast feed

The Episodes page reads the feed set in `api/episodes.js` (`DEFAULT_FEED_URL`). It uses the Litdulterous feed on RedCircle. To point it at a different feed, either:

- change `DEFAULT_FEED_URL` in `api/episodes.js`, or
- set `PODCAST_FEED_URL` in Vercel under **Settings → Environment Variables** (and in a local `.env` file, see `.env.example`).

The feed is cached for 15 minutes, so new episodes show up on their own without redeploying.


## Blog

Write and publish posts on Blogspot as normal. The Blog page reads them from the blog's RSS feed (`DEFAULT_FEED_URL` in `api/blog.js`, or set `BLOG_FEED_URL` in Vercel). It shows the newest 100 posts.

- The feed is cached for about 15 minutes, so new posts, edits and deletions show up on their own without redeploying.
- Posts take on the site's own fonts and colours. Text, links, lists, pictures and YouTube videos are kept; Blogger styling, scripts and other embeds are removed.
- To link to one post, use `/blog#post-name`, where the name is the last part of its Blogspot address without `.html`.
- In Blogger, keep **Settings → Site feed → Allow blog feed** on **Full**, or only previews will come through.

## Running locally

```bash
npm start        # serves the site at http://localhost:3000, episodes included
npm test         # tests the feed reader
npm run check    # checks pages, links and the menu
```

## Deploying

The site deploys on Vercel, like slayandspillmedia:

1. Push the repo to GitHub.
2. In Vercel, choose **Add New → Project** and import `bookalorianmedia`. The settings come from `vercel.json`, so nothing needs changing.
3. Every push to `main` deploys to production, and pull requests get preview links.
4. To use a custom domain, add it under **Settings → Domains** in Vercel.

## Booking form (podcast services)

The form at the bottom of `/podcast-services` sends requests to `/api/booking` (`api/booking.js`), which emails them through Resend, the same way as the influencer sign-up on the Slay & Spill Media site. Every "Book…" button on the page jumps to the form with that service already chosen.

Set these in Vercel → Settings → Environment Variables (and in `.env` for `npm start`):

- `RESEND_API_KEY`: a Resend API key
- `RESEND_FROM_EMAIL`: a sender address on a domain verified in Resend
- `CONTACT_EMAIL`: where requests go (optional; defaults to bookalorianmedia@gmail.com)

Until the key is set, the form tells visitors to email bookalorianmedia@gmail.com instead.

## Search engines and link previews

- `sitemap.xml` lists every page and `robots.txt` points search engines to it. **When you add a page, add it to `sitemap.xml`** (`npm run check` will remind you).
- Every page has a canonical address on `https://www.bookalorianmedia.com`, plus Open Graph and Twitter tags so links shared on Facebook, WhatsApp, X etc. show the title, description and artwork.
- The 404 page is marked `noindex` so it never shows up in Google.
- Structured data (schema.org JSON-LD) tells Google who Bookalorian Media is and links its socials (home page), and describes Litdulterous as a podcast with its listen links and RSS feed (podcast page).
- The `google-site-verification` tag in `index.html` proves to Google Search Console that we own the site. Don't remove it, or Search Console loses access.
- Register the site in Google Search Console (search.google.com/search-console) and submit `https://www.bookalorianmedia.com/sitemap.xml` there. That's where you see how the site is doing in Google.

## Analytics

Google Analytics (GA4), set up like the Betty & Bonny site. The measurement ID (G-9QV1QPR8SM, Bookalorian Media property on the Book Slayers Google account) is in `analytics.js` (`GA_ID`). Empty it to stop tracking.

- Page views and visitor sources on every page
- Clicks out to Spotify, Etsy, Patreon and so on (GA4's automatic "outbound clicks")
- Episodes page: `episode_play`, `episode_pause`, `episode_progress` (25/50/75%) and `episode_completed`

## Editing links

All links are in `index.html`. Search for the platform name (e.g. `patreon`) to find each one.

## Icon credits

`assets/amazon-music.svg` is the Amazon icon from Font Awesome Free (https://fontawesome.com, icons licensed CC BY 4.0). Its credit is kept inside the file. The Spotify and Apple Podcasts icons come from Simple Icons (CC0).
