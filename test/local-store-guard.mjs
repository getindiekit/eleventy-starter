import fs from "node:fs";

/** Recursively list every .md file under `dir` (relative paths). */
const listMdFiles = (dir) => {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...listMdFiles(path));
    else if (entry.name.endsWith(".md")) out.push(path);
  }
  return out;
};

/** Snapshot ./content's .md files now; the returned function reports whether
 * a NEW .md file has appeared since. Scheme-independent: works whether `url`
 * and `path` share shape (this repo's default) or diverge (dated URL opt-in),
 * because it never derives a file path from a URL. */
export const captureLocalStore = (dir = "content") => {
  const before = new Set(listMdFiles(dir));
  return () => listMdFiles(dir).some((file) => !before.has(file));
};
