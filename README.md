# MesikaLabs Site

Static central hub for `mesikalabs.com`.

This repo contains:

- `index.html` central app landing page
- `assets/site.css` and `assets/site.js`
- app icon assets used by the homepage
- `robots.txt` and `sitemap.xml`
- `llms.txt` AI-assistant site summary
- SEO and blog strategy documentation under `docs/`
- shared public-site design language under `docs/design-language-system.md`

## Local Smoke Test

```bash
python3 -m http.server 8094 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8094/`.

## Blog Feed Contract

Canonical ownership for all MesikaLabs public site repos is tracked in `docs/site-inventory.md`. Check that file before editing app subdomain sites, support URLs, privacy URLs, SEO files, or domain settings.

The homepage reads these app-owned feeds:

- `https://storagecleaner.mesikalabs.com/blog/feed.json`
- `https://auratv.mesikalabs.com/blog/feed.json`
- `https://pureshot.mesikalabs.com/blog/feed.json`
- `https://brainmarshal.mesikalabs.com/blog/feed.json`

Each feed should return either an array of posts or an object with an `items` array. Required post fields:

- `title`
- `url`
- `date`
- `app`
- `summary`

Optional fields:

- `category`
- `image`
- `imageAlt`

## BrainMarshal routing

The hub uses BrainMarshal in product navigation, metadata, support/privacy links and the blog filter. The canonical destination is `https://brainmarshal.mesikalabs.com/`. Cloudflare redirects the legacy MathWar hostname with paths and query strings preserved. DNS and HTTPS were verified on 2026-09-08.

## Landing pages

GitHub Pages publishes main at the repository root. With .nojekyll the checked-in static tree is the deployable output. Serve the root with the command above. No package install or cross-repository build is needed. Verify / and /he/ and the pages below before rollout. Public store availability must be checked again before publishing.

Keep /he/word-trail/ as the Hebrew product URL and /word-trail/ as its English counterpart. Preserve /he/word-trail/support/ and /he/word-trail/privacy/. Home and Word Trail share the same release. Keep journal fallbacks in the HTML and the four app feeds in assets/site.js.

Shared CSS and local font licenses are in assets/studio. Compare the shared studio.css with its counterparts before a family-wide change. The static HTML owns its own navigation. There is no remote include.
