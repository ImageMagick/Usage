# ImageMagick Usage

Source for the [Examples of ImageMagick Usage](https://usage.imagemagick.org/) website. It is a [Jekyll](https://jekyllrb.com/) site, published from the `docs` folder.

## Preview locally

```sh
bundle install
bundle exec jekyll serve --source docs --livereload
```

Or open the repository in the included dev container, which serves the site on port 7171.

## Layout

| Path | Purpose |
| --- | --- |
| `docs/<topic>/index.html` | One example page, with the images and text files its commands produce |
| `docs/_layouts/default.html` | Page shell: navigation bar, header, contents panel, footer |
| `docs/_includes/toc.html` | Builds "On this page" from the headings on each page |
| `docs/_data/pages.yml` | Page order, groups, and descriptions for the home page and previous/next links |
| `docs/_data/navigation.yml` | Navigation bar menus, each listing one or more groups from `pages.yml` |
| `docs/search.json` | Search index of page and section titles, generated at build time |
| `docs/assets/` | Theme stylesheet, script, and images |

## Writing a page

Start each page with a title and a description. `sample` is optional, and appears in the page header.

```yaml
---
title: "Resizing and Scaling"
description: "One sentence about the page."
sample: |
  magick dragon_sm.gif -resize 64x64 resize_dragon.gif
---
```

Give each `<h2>` and `<h3>` an `id` as its only attribute. They are then listed in the contents panel and in search automatically. To add a page to the home page, add it to `docs/_data/pages.yml`.

The main building blocks are:

```html
<!-- a command -->
<pre class="im-code"><code>magick rose: rose.png</code></pre>

<!-- a command beside its result -->
<div class="im-example">
<div class="im-example-main">
<pre class="im-code"><code>magick rose: -flip flip.gif</code></pre>
</div>
<figure class="im-output"><a href="flip.gif"><img src="flip.gif" alt="The rose, flipped vertically"></a></figure>
</div>

<!-- text printed by a command -->
<div class="im-textout"><a class="im-textout-src" href="info.txt">info.txt</a><pre><samp>70x46</samp></pre></div>

<!-- notes: im-note-tip, im-note-expert, im-note-warning (older versions) -->
<aside class="im-note im-note-tip" aria-label="Note">
<p>A hint, or extra information.</p>
</aside>
```
