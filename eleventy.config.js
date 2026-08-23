export default function (eleventyConfig) {
  // .gitignore has `content/*` + a negation Eleventy can't honor (no negative
  // pattern support), which would silently exclude every post. Nothing else
  // needs ignoring: `_site` and `node_modules` sit outside `dir.input`.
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
      // Resolved relative to `input`, not the project root: without `../`
      // Eleventy silently stops finding these directories.
      includes: "../_includes",
      data: "../_data",
    },
    markdownTemplateEngine: "njk",
  };
}
