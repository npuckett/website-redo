#!/usr/bin/env node
/**
 * Renders the JSON content model in content/ into a static site in dist/.
 *
 * No dependencies: plain Node, template literals, and a recursive copy of
 * assets/. Run with `npm run build` or `node tools/build.js`.
 *
 * Content model
 *   site.json            title, nav, social, lede
 *   work.json            ordered slugs shown on the Projects (home) page
 *   tools.json           featured slugs + the software/hardware index
 *   projects/<slug>.json one page each (section: "work" | "tools")
 *   drawings.json        flat list of items, each optionally tagged with a project slug
 *   about.json           bio
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CONTENT = path.join(ROOT, 'content');
const DIST = path.join(ROOT, 'dist');

const read = (p) => JSON.parse(fs.readFileSync(path.join(CONTENT, p), 'utf8'));

const site = read('site.json');
const work = read('work.json');
const tools = read('tools.json');
const about = read('about.json');
const drawings = read('drawings.json');

const projects = new Map(
  fs
    .readdirSync(path.join(CONTENT, 'projects'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => read(`projects/${f}`))
    .map((p) => [p.slug, p])
);

const SECTIONS = {
  work: { label: 'Projects', href: '/', order: work.projects },
  tools: { label: 'Tools', href: '/tools', order: tools.featured },
};

for (const [key, s] of Object.entries(SECTIONS)) {
  for (const slug of s.order) {
    if (!projects.has(slug)) throw new Error(`${key}: no content/projects/${slug}.json`);
  }
}

/* ------------------------------------------------------------------ utils */

const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Depth-aware prefix so the site works at a domain root or in a subfolder. */
const rel = (depth) => (depth ? '../'.repeat(depth) : '');
const asset = (p, depth) => (p ? rel(depth) + p : '');
const link = (href, depth) =>
  href === '/' ? rel(depth) || './' : rel(depth) + href.replace(/^\//, '') + '/';

const srcset = (s, depth) =>
  s
    ? s
        .split(',')
        .map((c) => {
          const bits = c.trim().split(/\s+/);
          return [asset(bits[0], depth), ...bits.slice(1)].join(' ');
        })
        .join(', ')
    : null;

const attr = (name, value) => (value ? ` ${name}="${esc(value)}"` : '');
const stripTags = (s) => String(s).replace(/<[^>]*>/g, '').trim();
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ratio = (aspect) => {
  const m = /^([\d.]+)\s*\/\s*([\d.]+)$/.exec(aspect || '');
  return m ? Number(m[1]) / Number(m[2]) : 1.5;
};

/* ------------------------------------------------------------- components */

function header(depth, current) {
  const links = site.nav
    .map((n) => {
      const active = n.href === current ? ' aria-current="page"' : '';
      return `        <a href="${esc(link(n.href, depth))}"${active}>${esc(n.label)}</a>`;
    })
    .join('\n');

  return `    <header class="site-header">
      <a class="site-title" href="${esc(link('/', depth))}">${esc(site.title)}</a>
      <nav class="site-nav" aria-label="Main">
${links}
      </nav>
    </header>`;
}

function footer() {
  const links = site.social
    .map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`)
    .join('\n          ');
  return `    <footer class="site-footer">
      <nav aria-label="Elsewhere">
          <a href="mailto:${esc(about.email)}">${esc(about.email)}</a>
          ${links}
      </nav>
    </footer>`;
}

/** Thumbnail + always-visible caption. Used on Projects and Tools. */
function card(p, depth, showYear = true) {
  const media =
    p.thumb.type === 'video'
      ? `<video src="${esc(asset(p.thumb.src, depth))}" autoplay loop muted playsinline preload="metadata"></video>`
      : `<img src="${esc(asset(p.thumb.src, depth))}"${attr('srcset', srcset(p.thumb.srcset, depth))} alt="" loading="lazy" decoding="async" />`;
  const meta = [showYear && p.year, p.with].filter(Boolean).map(esc).join(' <i>·</i> ');
  return `        <a class="card" href="${esc(link('/' + p.slug, depth))}">
          <div class="card-media">${media}</div>
          <div class="card-text">
            <h3>${esc(p.title)}</h3>
            ${meta ? `<p class="meta">${meta}</p>` : ''}
          </div>
        </a>`;
}

/* ---------------------------------------------------------------- gallery */

let mediaSeen = 0;

function figure(item, depth) {
  const eager = mediaSeen++ < 2;
  const loadAttrs = eager ? ' fetchpriority="high"' : ' loading="lazy"';
  const r = ratio(item.aspect);
  const caption = item.caption ? `\n          <figcaption>${item.caption}</figcaption>` : '';
  const box = ` style="aspect-ratio:${esc(item.aspect)}"`;

  let inner;
  if (item.type === 'vimeo') {
    // Nothing loads from Vimeo until the visitor presses play.
    const src = `https://player.vimeo.com/video/${item.id}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`;
    inner = `<button class="video" type="button" data-embed="${esc(src)}" data-title="${esc(item.title)}"${box} aria-label="Play ${esc(item.title || 'video')}">
            <img src="${esc(asset(item.poster, depth))}" alt=""${loadAttrs} decoding="async" />
            <span class="play" aria-hidden="true"></span>
          </button>`;
  } else if (item.type === 'video') {
    // Poster + play button; site.js swaps in the <video> on click so pages
    // with several films don't preload them all.
    const poster = asset(item.poster, depth);
    inner = `<button class="video" type="button" data-src="${esc(asset(item.src, depth))}"${box} aria-label="Play video">
            ${poster ? `<img src="${esc(poster)}" alt=""${loadAttrs} decoding="async" />` : ''}
            <span class="play" aria-hidden="true"></span>
          </button>`;
  } else {
    const zoom = item.zoom ? ` class="zoomable" data-zoom="${esc(asset(item.zoom, depth))}"` : '';
    inner = `<img${zoom} src="${esc(asset(item.src, depth))}"${attr('srcset', srcset(item.srcset, depth))}${attr('width', item.w)}${attr('height', item.h)}${box} alt="${esc(item.caption ? stripTags(item.caption) : '')}"${loadAttrs} decoding="async" />`;
  }

  // flex-grow = aspect ratio gives every item in a row the same height.
  return `        <figure style="flex:${r.toFixed(4)} 1 0">
          ${inner}${caption}
        </figure>`;
}

function gallery(rows, depth, cls) {
  if (!rows.length) return '';
  const html = rows
    .map(
      (row) =>
        `      <div class="row${row.length > 2 ? ' row--many' : ''}">\n${row.map((it) => figure(it, depth)).join('\n')}\n      </div>`
    )
    .join('\n');
  return `    <div class="gallery${cls ? ' ' + cls : ''}">\n${html}\n    </div>`;
}

/* ---------------------------------------------------------------- drawings */

/** Same-size bordered cell; the drawing sits inside it uncropped. */
function tile(item, depth) {
  const caption = item.caption ? `\n          <figcaption>${item.caption}</figcaption>` : '';
  let inner;
  if (item.type === 'video') {
    const poster = asset(item.poster, depth);
    inner = `<button class="video" type="button" data-src="${esc(asset(item.src, depth))}" aria-label="Play video">
              ${poster ? `<img src="${esc(poster)}" alt="" loading="lazy" decoding="async" />` : ''}
              <span class="play" aria-hidden="true"></span>
            </button>`;
  } else {
    inner = `<img class="zoomable"${attr('data-zoom', asset(item.zoom, depth))} src="${esc(asset(item.src, depth))}"${attr('srcset', srcset(item.srcset, depth))} alt="${esc(item.caption ? stripTags(item.caption) : '')}" loading="lazy" decoding="async" />`;
  }
  return `        <figure class="tile">
          <div class="tile-media">
            ${inner}
          </div>${caption}
        </figure>`;
}

const drawingsFor = (slug) => drawings.items.filter((d) => (d.project || null) === slug);

for (const d of drawings.items) {
  if (d.project && !projects.has(d.project)) throw new Error(`drawings: unknown project "${d.project}"`);
}

/** Drawings section on a project page, linking to its group on /drawings. */
function projectDrawings(p, depth) {
  // Skip anything the page already shows in its main gallery.
  const shown = new Set(p.media.flat().map((m) => m.src));
  const items = drawingsFor(p.slug).filter((d) => !shown.has(d.src));
  if (!items.length) return '';
  return `    <section class="drawings-block" id="drawings">
      <header>
        <h2>Drawings</h2>
        <a class="meta" href="${esc(link('/drawings', depth))}#${esc(p.slug)}">All drawings →</a>
      </header>
      <div class="tiles">
${items.map((it) => tile(it, depth)).join('\n')}
      </div>
    </section>`;
}

/* ------------------------------------------------------------------ shell */

function page({ title, description, bodyClass, depth, current, main }) {
  const a = (p) => asset(p, depth);
  const full = title ? `${title} — ${site.title}` : site.title;
  mediaSeen = 0;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(full)}</title>
    <meta name="description" content="${esc(description || site.description)}" />
    <meta property="og:title" content="${esc(full)}" />
    <meta property="og:description" content="${esc(description || site.description)}" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta property="og:image" content="${esc(a(site.ogImage))}" />
${site.googleSiteVerification ? `    <meta name="google-site-verification" content="${esc(site.googleSiteVerification)}" />\n` : ''}    <link rel="icon" type="image/png" href="${esc(a(site.favicon))}" sizes="32x32" />
    <link rel="preload" href="${esc(a('assets/fonts/PlexSans.woff2'))}" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="${esc(a('assets/style.css'))}" />
  </head>
  <body class="${esc(bodyClass)}">
${header(depth, current)}
    <main>
${main()}
    </main>
${footer()}
    <div class="lightbox" id="lightbox" hidden>
      <img alt="" />
      <p class="lightbox-caption"></p>
    </div>
    <script src="${esc(a('assets/site.js'))}" defer></script>
  </body>
</html>
`;
}

/* ------------------------------------------------------------------ pages */

function renderWork() {
  return page({
    bodyClass: 'page-work',
    depth: 0,
    current: '/',
    main: () => `    <section class="cards cards--top">
${work.projects.map((s) => card(projects.get(s), 0, false)).join('\n')}
    </section>`,
  });
}

/** Index rows that name this project in `usedIn` become a Tools credit. */
function toolsCredit(slug, depth) {
  const used = tools.index.filter((t) => (t.usedIn || []).includes(slug));
  if (!used.length) return null;
  return {
    label: 'Tools',
    entries: used.map((t) => [
      `<a href="${esc(link('/tools', depth))}#${slugify(t.name)}">${esc(t.name)}</a>`,
      esc(t.stack),
    ]),
  };
}

function credits(groups) {
  if (!groups.length) return '';
  return `<dl class="credits">
${groups
  .map(
    (g) => `          <div>
            <dt>${esc(g.label)}</dt>
${g.entries
  .map(
    (e) =>
      `            <dd>${e[0]}${e
        .slice(1)
        .filter(Boolean)
        .map((l) => `<span>${l}</span>`)
        .join('')}</dd>`
  )
  .join('\n')}
          </div>`
  )
  .join('\n')}
        </dl>`;
}

function pager(p, depth) {
  const order = SECTIONS[p.section].order;
  const i = order.indexOf(p.slug);
  if (i === -1) return '';
  const item = (slug, dir, label) => {
    if (!slug) return '<span></span>';
    const q = projects.get(slug);
    return `<a class="${dir}" href="${esc(link('/' + slug, depth))}"><span class="meta">${label}</span><span class="pager-title">${esc(q.title)}</span></a>`;
  };
  return `    <nav class="pager" aria-label="Projects">
      ${item(order[i - 1], 'prev', '← Previous')}
      ${item(order[i + 1], 'next', 'Next →')}
    </nav>`;
}

function renderProject(p) {
  const depth = 1;
  const section = SECTIONS[p.section];
  const groups = [...p.credits];
  const tc = toolsCredit(p.slug, depth);
  if (tc) groups.push(tc);
  const meta = p.year ? esc(p.year) : '';

  return page({
    title: p.title,
    description: p.body[0] ? stripTags(p.body[0]).slice(0, 200) : null,
    bodyClass: 'page-project',
    depth,
    current: section.href,
    main: () => `    <header class="project-head">
      <p class="meta"><a href="${esc(link(section.href, depth))}">${esc(section.label)}</a>${meta ? ` <i>·</i> ${meta}` : ''}</p>
      <h1>${esc(p.title)}${p.subtitle ? ` <span>${esc(p.subtitle)}</span>` : ''}</h1>
    </header>
${gallery(p.media.slice(0, 1), depth)}
    <section class="project-info">
      <div class="project-credits">
        ${credits(groups)}
      </div>
      <div class="prose">
${p.body.map((b) => `        <p>${b}</p>`).join('\n')}
      </div>
    </section>
${gallery(p.media.slice(1), depth)}
${projectDrawings(p, depth)}
${pager(p, depth)}`,
  });
}

function renderTools() {
  const depth = 1;
  const kinds = [
    ['software', 'Software'],
    ['hardware', 'Hardware'],
  ];
  const row = (t) => {
    const name = t.page
      ? `<a href="${esc(link('/' + t.page, depth))}">${esc(t.name)}</a>`
      : esc(t.name);
    const used = (t.usedIn || [])
      .map((s) => `<a href="${esc(link('/' + s, depth))}">${esc(projects.get(s).title)}</a>`)
      .join(', ');
    return `        <li id="${slugify(t.name)}">
          <span class="index-year">${esc(t.year)}</span>
          <span class="index-name">${name}</span>
          <span class="index-desc">${esc(t.description)}</span>
          <span class="index-stack">${esc(t.stack)}</span>
          <span class="index-used">${used ? `<em>Used in</em> ${used}` : ''}</span>
        </li>`;
  };

  return page({
    title: tools.title,
    description: tools.lede,
    bodyClass: 'page-tools',
    depth,
    current: '/tools',
    main: () => `    <section class="lede"><p>${esc(tools.lede)}</p></section>
    <section class="cards">
${tools.featured.map((s) => card(projects.get(s), depth)).join('\n')}
    </section>
${kinds
  .map(([key, label]) => {
    const items = tools.index.filter((t) => t.kind === key);
    return `    <section class="index">
      <h2>${label} <span>${items.length}</span></h2>
      <ol>
${items.map(row).join('\n')}
      </ol>
    </section>`;
  })
  .join('\n')}`,
  });
}

function renderDrawings() {
  const depth = 1;
  // One group per project, in site order, then everything untagged.
  const order = [...work.projects, ...tools.featured];
  const rest = [...projects.keys()].filter((s) => !order.includes(s));
  const groups = [...order, ...rest]
    .map((slug) => ({ p: projects.get(slug), items: drawingsFor(slug) }))
    .filter((g) => g.items.length);
  const general = drawingsFor(null);

  const group = (id, head, items) => `    <section class="drawings-group" id="${esc(id)}">
      <header>
        ${head}
      </header>
      <div class="tiles">
${items.map((it) => tile(it, depth)).join('\n')}
      </div>
    </section>`;

  return page({
    title: drawings.title,
    bodyClass: 'page-drawings',
    depth,
    current: '/drawings',
    main: () =>
      [
        ...groups.map((g) =>
          group(
            g.p.slug,
            `<h2><a href="${esc(link('/' + g.p.slug, depth))}">${esc(g.p.title)}</a></h2>
        <a class="meta" href="${esc(link('/' + g.p.slug, depth))}">View project →</a>`,
            g.items
          )
        ),
        general.length ? group('studio', `<h2>${esc(drawings.generalLabel || 'Studio')}</h2>`, general) : '',
      ].join('\n'),
  });
}

function renderAbout() {
  const depth = 1;
  return page({
    title: about.title,
    bodyClass: 'page-about',
    depth,
    current: '/about',
    main: () => `    <section class="about">
      <img src="${esc(asset(about.image, depth))}" alt="" />
      <div>
        <div class="prose prose--large">
${about.body.map((b) => `          <p>${b}</p>`).join('\n')}
        </div>
        <dl class="credits">
          <div>
            <dt>Contact</dt>
            <dd><a href="mailto:${esc(about.email)}">${esc(about.email)}</a></dd>
          </div>
          <div>
            <dt>Elsewhere</dt>
${site.social.map((s) => `            <dd><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a></dd>`).join('\n')}
          </div>
        </dl>
      </div>
    </section>`,
  });
}

/* ------------------------------------------------------------------ output */

function write(rel_, html) {
  const full = path.join(DIST, rel_);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html);
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

function main() {
  fs.rmSync(DIST, { recursive: true, force: true });

  write('index.html', renderWork());
  for (const p of projects.values()) write(`${p.slug}/index.html`, renderProject(p));
  write('tools/index.html', renderTools());
  write('drawings/index.html', renderDrawings());
  write('about/index.html', renderAbout());

  // GitHub Pages serves this for unknown paths
  write('404.html', renderWork().replace('<title>', '<title>Not found — '));

  copyDir(path.join(ROOT, 'assets'), path.join(DIST, 'assets'));
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

  const cname = path.join(ROOT, 'CNAME');
  if (fs.existsSync(cname)) fs.copyFileSync(cname, path.join(DIST, 'CNAME'));

  console.log(`built ${projects.size + 4} pages -> dist/`);

  // Layout previews at /options/. Local only: CI builds without the flag.
  // To remove them, delete options/, this block and the flag in package.json.
  if (process.argv.includes('--options')) {
    require('../options/build.js')({
      site, work, tools, drawings, projects, drawingsFor,
      esc, asset, link, srcset, attr, slugify, page, card, tile, write, copyDir,
    });
  }
}

main();
