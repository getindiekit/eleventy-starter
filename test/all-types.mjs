import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import process from "node:process";

import jwt from "jsonwebtoken";

const INDIEKIT = process.env.INDIEKIT_URL || "http://localhost:3000";
const SITE = process.env.PUBLICATION_URL || "http://localhost:8080";
const token = jwt.sign({ me: SITE, scope: "create media" }, process.env.SECRET, {
  expiresIn: "10m",
});

const TYPES = [
  ["article", { name: "An Article", content: "MARKER_article" }],
  ["note", { content: "MARKER_note" }],
  ["bookmark", { "bookmark-of": "https://example.com/x", content: "MARKER_bookmark" }],
  ["like", { "like-of": "https://example.com/y" }],
  ["reply", { "in-reply-to": "https://example.com/z", content: "MARKER_reply" }],
  ["photo", { photo: "https://example.com/p.jpg", content: "MARKER_photo" }],
];

const published = [];
for (const [type, properties] of TYPES) {
  const response = await fetch(`${INDIEKIT}/micropub`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ h: "entry", ...properties }),
  });
  published.push([type, response.headers.get("location")]);
}

rmSync("_site", { recursive: true, force: true });
execFileSync("npx", ["@11ty/eleventy", "--quiet"], { stdio: "ignore" });

let failed = 0;
for (const [type, url] of published) {
  const response = await fetch(url, { redirect: "follow" });
  const ok = response.status === 200;
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${type.padEnd(9)} ${response.status} ${url}`);
}
console.log(`\n${published.length - failed}/${published.length} post types resolve`);

// Media: upload a 1×1 GIF and confirm it resolves where Indiekit says.
const gif = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64",
);
const form = new FormData();
form.append("file", new Blob([gif], { type: "image/gif" }), "pixel.gif");

const upload = await fetch(`${INDIEKIT}/media`, {
  method: "POST",
  headers: { authorization: `Bearer ${token}` },
  body: form,
});
const mediaUrl = upload.headers.get("location");

rmSync("_site", { recursive: true, force: true });
execFileSync("npx", ["@11ty/eleventy", "--quiet"], { stdio: "ignore" });

const mediaResponse = await fetch(mediaUrl, { redirect: "follow" });
const mediaOk = mediaResponse.status === 200;
if (!mediaOk) failed++;
console.log(`${mediaOk ? "ok  " : "FAIL"} media     ${mediaResponse.status} ${mediaUrl}`);
process.exit(failed === 0 ? 0 : 1);
