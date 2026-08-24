# eleventy-starter

A working [Indiekit](https://getindiekit.com) + [Eleventy](https://www.11ty.dev) site.
Click **Use this template**, and you have a site that publishes posts and serves them at
the URLs Indiekit reports.

## Quick start

```sh
npm install
cp .env.example .env      # set SECRET to a long random string
npm start                 # Indiekit on :3000
```

Visit `http://localhost:3000/auth/new-password`, set a password, copy the generated value
into `PASSWORD_SECRET`, and restart. Then in a second terminal:

```sh
npm run build && npm run serve   # your site on :8080
```

Publish a post in Indiekit, then **re-run `npm run build`** and open the URL it gave you.
Nothing watches for you: `npm run build` is one-shot, so a freshly published post 404s
until you rebuild.

When you deploy, set `INDIEKIT_URL` to where Indiekit actually runs before building. The
`authorization_endpoint`, `token_endpoint` and `micropub` `<link rel>` tags are built from
it, and the default is `http://localhost:3000` — which on a public site points every
visitor at their own machine, so IndieAuth works for nobody. Set it in the build
environment, not in `.env`: `.env` is read by Indiekit and the tests, not by Eleventy.

## URL modes

**Default — dateless.** `indiekit.config.js` sets `path` and `url` to the same shape for
every post type, so `content/notes/hello.md` is reported and served as `/notes/hello`.
Change the shape there and both halves stay in step.

**Dated URLs — opt-in.** If you want `/notes/2026/08/22/hello`, change both halves in
`indiekit.config.js` so they stay in step:

```js
const postType = (collection) => ({
  post: {
    path: `${collection}/{yyyy}/{MM}/{dd}/{slug}.md`,
    url: `${collection}/{yyyy}/{MM}/{dd}/{slug}`,
  },
  // media unchanged
});
```

Nothing else to change. Eleventy derives a page's URL from its input path, so writing the
date as directories is all it takes — no per-collection data files, no computed permalinks.

Verified against Eleventy 3.1.6: `content/notes/2026/08/24/hello.md` builds to
`_site/notes/2026/08/24/hello/index.html`.

Do **not** simply delete the `postTypes` block to fall back on the preset's defaults. Those
put the date in the filename while advertising it as path segments, so the URL Indiekit
reports does not resolve — see
[indiekit#902](https://github.com/getindiekit/indiekit/issues/902).

## How the Eleventy starter differs

The starters are the same idea per generator, but Eleventy is not Hugo and this one does
not pretend otherwise. What is genuinely different here:

**Markdown renders with no layout at all.** Delete `content/content.11tydata.js` and every
post is still a page — just a bare `<p>`. Hugo with no `layouts/` emits no HTML whatsoever.
`_includes/base.njk` adds the microformats and the IndieAuth `<link rel>` tags; it is not
what makes pages exist.

**`eleventyConfig.setUseGitIgnore(false)` is mandatory.** Eleventy honours `.gitignore` by
default, and `.gitignore` excludes `content/*` — the user's own posts. Without that one
line Eleventy writes the index and nothing else, and says nothing about it.

**`dir.includes` and `dir.data` resolve relative to `dir.input`**, which is why both use
`../`. Write `data: "_data"` and Eleventy looks for `content/_data`, finds nothing, and
builds every page with an empty `metadata` — blank `<title>`, and IndieAuth tags pointing
at `/auth` instead of at your Indiekit.

**The store points straight at `content/`**, Eleventy's input directory, so uploads land in
`content/media` and a passthrough copy serves them at `/media`. The Hugo sibling's store is
the repository root, because Hugo wants posts in `content/` and uploads in `static/`.

**`npm run build` clears `_site` itself**, because Eleventy has no documented output
cleaner (Hugo has `--cleanDestinationDir`). So deleting a post's Markdown file and
rebuilding unpublishes it. Watch mode is the exception: `eleventy --serve` logs
`File deleted:` and rebuilds, but never prunes the old output — the deleted post keeps
being served until the next clean build.

**`preset-eleventy` needs the `postTypes` block above.** Left to its defaults it writes
`notes/2026-08-23-slug.md` but reports `/notes/2026/08/23/slug`, which Eleventy serves at
`/notes/2026-08-23-slug/` — so the URL Indiekit hands you 404s
([indiekit#902](https://github.com/getindiekit/indiekit/issues/902)). Setting `path` and
`url` to the same dateless shape is what keeps the two halves in step. The Hugo sibling
needs none of this.

**`content/content.11tydata.js` ships with the template** — it is what applies the layout
to everything Indiekit writes. That is why `.gitignore` says `content/*` and then
`!content/content.11tydata.js`: a directory-style `content/` ignore cannot be negated, so
the file has to be exempted this way.

## What this is not

No feeds, pagination, tag pages, 404 page or theming. It is a floor to build on, not a
theme. Add what you need.

## Tests

```sh
npm run smoke        # publish → resolve → marker → index (→ delete → 404 with MONGO_URL)
npm run test:types   # all six default post types render their content, plus media upload
```

Both run against static output on a plain static server, not Eleventy's dev server —
dev servers resolve extension-less paths and hide real breakage.

## Deleting posts needs a database

Indiekit runs happily without MongoDB, and everything above works without one. Deleting a
published post does not: Indiekit needs a database to look a post up, and without one the
request fails ([indiekit#904](https://github.com/getindiekit/indiekit/issues/904)).

`npm run smoke` reflects this — with no `MONGO_URL` set it reports

```
skip deleted post returns 404 — requires MongoDB (upstream: delete needs a posts collection)

5/5 assertions passed, 1 skipped
```

Set `MONGO_URL` and the assertion runs for real. Deleting the Markdown file from `content/`
and rebuilding always works, database or not — `npm run build` clears `_site` first, so the
page stops being served.
