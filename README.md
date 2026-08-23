# indiekit-eleventy-starter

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

Publish a post in Indiekit and open the URL it gives you.

## URL modes

**Default — dateless.** `indiekit.config.js` sets `path` and `url` to the same shape for
every post type, so `content/notes/hello.md` is reported and served as `/notes/hello`.
Change the shape there and both halves stay in step.

**Dated URLs — opt-in.** If you want `/notes/2026/08/22/hello`, remove the `postTypes`
block so the preset's defaults apply, and add `content/notes/notes.11tydata.js`:

```js
const pad = (n) => String(n).padStart(2, "0");
export default {
  layout: "base.njk",
  eleventyComputed: {
    permalink: (data) => {
      const d = new Date(data.page.date);
      return `notes/${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}/${data.page.fileSlug}/index.html`;
    },
  },
};
```

One file per post type. See [indiekit#902](https://github.com/getindiekit/indiekit/issues/902)
for why this is needed.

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
