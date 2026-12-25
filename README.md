# puckettrand.com

Static rebuild of the Puckett Research & Design portfolio, migrated off
Carbonmade. Content lives in editable JSON, a dependency-free Node script
renders it to static HTML, and GitHub Actions publishes the result.

## Quick start

```bash
npm run build        # content/ -> dist/
npm run serve        # build, then serve dist/ at http://localhost:8000
```

There are no dependencies to install. The build needs Node 18+; the asset and
font scripts need Python 3.

## Layout

```
content/            the site's source of truth — edit these
  site.json           title, nav, social links
  work.json           order of the Projects (home) page
  tools.json          tool types + every entry on the Tools page
  projects/*.json     one file per project page
  about.json
  drawings.json
  assets.json         url -> local path manifest (generated)
assets/             images, video, fonts, CSS, JS — copied to dist/ verbatim
tools/
  build.js            renders content/ -> dist/
  extract.py          one-time scraper (see "Provenance")
  fetch-assets.py     downloads everything in assets.json
  fetch-fonts.py      fetched the original Carbonmade fonts (no longer used)
  raw/                the original Carbonmade HTML, kept for reference
dist/                build output — gitignored, rebuilt by CI
```

## URLs

Project pages build to `dist/<slug>/index.html`, so they serve at
`/<slug>` exactly as they did on Carbonmade. Every existing project URL is
preserved:

`/drop-ceiling-v1` `/airbubble` `/rur` `/pulse2` `/responsive-polymers`
`/mai-responsive-broadcast` `/interactive-lidar` `/urban-algae-folly`
`/xiamen-energy-masterplan` `/pulse1` `/metafolly` `/blackbox`
`/expiry-dates` `/stemcloud-1` `/robotic-folding` `/field-condition`
`/cybergardening` `/flip-dot-research` `/fab-nodes` `/partition`

plus `/`, `/about`, and `/drawings`. `/tools` and
`/kinect-research-framework` are new, as are `/dropceiling-controller` and
`/dropceiling-lighting-control`.

## Editing content

**Project files.** Each `content/projects/<slug>.json` has:

- `section` — `"work"` or `"tools"`; sets the nav highlight and breadcrumb.
- `title`, optional `subtitle` — one name everywhere (grid, page, prev/next).
- `year`, `with` — the small line under the thumbnail and above the title.
- `thumb` — the looping video or image used on the grids.
- `credits` — groups of `{ label, entries }`. Each entry is a list of lines;
  the first is the main line, the rest render muted beneath it. They sit beside
  the text when they are no taller than it. Otherwise the client, collaborators,
  support, source and tools stay there, as far as they fit, and the rest move to
  a Details section after the pictures. The build decides this for each page
  (`splitFacts` in `tools/build.js`), so there is nothing to set.
- `body` — a list of paragraphs (inline `<em>`, `<strong>`, `<a>` allowed).
- `media` — a list of rows, each a list of items. Items in a row share a
  height automatically from their `aspect`; the first row is the page's lead.
  Item types are `image`, `video` (self-hosted) and `vimeo` (`id`, `title`,
  `poster`; the player loads only on click).
- `alt` (on a media item or drawing) — one plain sentence on what the picture or
  film shows, for visitors who can't see it. Without it the caption is used.

**Projects.** `work.json` is the ordered list of slugs on the home page.
Prev/next links follow that order.

**Tools.** `tools.json` has `index`, every entry on the Tools page, and
`types`, the filter list in order. An index entry can set:

- `type` — one of `types` (required)
- `key` — `true` puts it first, with a larger name
- `image` — `{ src, fit, credit }`, an image or `.mp4`. `fit: "contain"` shows
  a drawing whole instead of cropping it. Without `image`, an entry uses its
  project page's thumbnail
  Add `vimeo`, a film's id, to play the film in place with `src` as poster
- `page` — slug of its project page
- `usedIn` — slugs of works it ran in; also adds a "Tools" credit to those
  project pages
- `repo`, `link` — shown as Code and Site
- `credits` — list of `{ role, name }`

`featured` lists the tools that have a project page, in prev/next order.

**Drawings.** `drawings.json` is a flat `items` list. Give an item a
`project` slug and it can be filtered by that project on `/drawings` and is
shown in a Drawings section on the project's own page; items without one fall
under `generalLabel`.

**Adding a project.** Add `content/projects/<slug>.json`, then add the slug
to `work.json`, or for a tool, to `featured` in `tools.json` along with an
`index` entry whose `page` is the slug. The build creates `/<slug>`.

## Deploying

Pushing to `main` builds and publishes to GitHub Pages. To point
puckettrand.com at it:

1. Add a `CNAME` file at the repo root containing `puckettrand.com` — the
   build copies it into `dist/`.
2. In the domain's DNS, point the apex at GitHub Pages
   (`185.199.108–111.153`) and `www` at `<user>.github.io`.
3. Set the custom domain under the repo's Pages settings and enable HTTPS.

Do this only once you are ready to cut over from Carbonmade.

## Provenance

`tools/extract.py` scraped the live Carbonmade site into `content/`, and
`tools/fetch-assets.py` pulled all 306 media files local — nothing is served
from Carbonmade's CDN any more. Both are kept for reference; neither needs to
run again. `tools/raw/` holds the original HTML if a detail ever needs
checking.
