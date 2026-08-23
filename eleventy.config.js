export default function (eleventyConfig) {
  // .gitignore has `content/*` + a negation Eleventy can't honor (no negative
  // pattern support), which would silently exclude every post. Our own
  // ignores (_site, node_modules) are handled via config below instead.
  eleventyConfig.setUseGitIgnore(false);

  // Indiekit writes uploads to content/media — copy them through untouched.
  eleventyConfig.addPassthroughCopy({ "content/media": "media" });

  eleventyConfig.addTemplate(
    "index.njk",
    `---
layout: false
permalink: /index.html
---
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{{ metadata.title }}</title>
<link rel="authorization_endpoint" href="{{ metadata.indiekit }}/auth">
<link rel="token_endpoint" href="{{ metadata.indiekit }}/auth/token">
<link rel="micropub" href="{{ metadata.indiekit }}/micropub">
</head>
<body>
<h1>{{ metadata.title }}</h1>
<ul>
{%- for post in collections.all | reverse %}
{%- if post.url and post.url != "/" %}
  <li><a href="{{ post.url }}">{{ post.data.title or post.url }}</a></li>
{%- endif %}
{%- endfor %}
</ul>
</body>
</html>`,
  );

  return {
    dir: {
      input: "content",
      output: "_site",
      // `includes` and `data` are resolved relative to `input`, not the
      // project root, so a root-level `_includes`/`_data` dir needs `../`
      // to be found — dropping it wouldn't error, just silently stop
      // reading templates/metadata from these directories.
      includes: "../_includes",
      data: "../_data",
    },
    markdownTemplateEngine: "njk",
  };
}
