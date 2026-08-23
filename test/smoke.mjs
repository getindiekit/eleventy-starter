import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import process from "node:process";

import jwt from "jsonwebtoken";

const INDIEKIT = process.env.INDIEKIT_URL || "http://localhost:3000";
const SITE = process.env.PUBLICATION_URL || "http://localhost:8080";
const SECRET = process.env.SECRET;
const MARKER = `SMOKE_${Math.random().toString(36).slice(2, 10)}`;

if (!SECRET) {
  console.error("SECRET is not set. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const token = jwt.sign({ me: SITE, scope: "create delete" }, SECRET, {
  expiresIn: "10m",
});

const build = () => {
  rmSync("_site", { recursive: true, force: true });
  execFileSync("npx", ["@11ty/eleventy", "--quiet"], { stdio: "ignore" });
};

/** Poll a URL until it returns the wanted status, following redirects. */
const poll = async (url, want, timeoutMs = 20_000) => {
  const deadline = Date.now() + timeoutMs;
  let last = 0;
  while (Date.now() < deadline) {
    const response = await fetch(url, { redirect: "follow" });
    last = response.status;
    if (last === want) return response;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${url} never returned ${want} (last was ${last})`);
};

// 1. publish
const created = await fetch(`${INDIEKIT}/micropub`, {
  method: "POST",
  headers: {
    authorization: `Bearer ${token}`,
    "content-type": "application/x-www-form-urlencoded",
  },
  body: new URLSearchParams({ h: "entry", content: `${MARKER} smoke test` }),
});
check("publish returns 202", created.status === 202, `got ${created.status}`);

const location = created.headers.get("location");
check("response carries a Location header", Boolean(location), location || "none");

// 2. the reported URL resolves, following redirects
build();
const page = await poll(location, 200);
check("reported URL resolves to 200", page.status === 200, location);

// 3. the body contains this post's marker
const html = await page.text();
check("page body contains the marker", html.includes(MARKER), MARKER);

// 4. the post is linked from the index
const index = await (await fetch(`${SITE}/`)).text();
const path = new URL(location).pathname;
check("index links the post", index.includes(path), path);

// 5. deleting it unpublishes it
await fetch(`${INDIEKIT}/micropub`, {
  method: "POST",
  headers: {
    authorization: `Bearer ${token}`,
    "content-type": "application/x-www-form-urlencoded",
  },
  body: new URLSearchParams({ action: "delete", url: location }),
});
build();
await poll(location, 404);
check("deleted post returns 404", true, path);

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} assertions passed`);
process.exit(failed === 0 ? 0 : 1);
