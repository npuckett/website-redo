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
 *   tools.json           featured slugs, tool types + the index of tools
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

for (const slug of tools.featured) {
  if (!tools.index.some((t) => t.page === slug)) throw new Error(`tools: no index entry has page "${slug}"`);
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
/** HTML from the content files as plain text, ready to be escaped once. */
const stripTags = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim();
/** What a picture shows, for visitors who can't see it. */
const altText = (item) => item.alt || (item.caption ? stripTags(item.caption) : '');
const playLabel = (item) => `Play video${altText(item) ? `: ${altText(item)}` : ''}`;
/** Pictures open larger in the lightbox, by click or keyboard. */
const zoomButton = (img) => `<button class="zoom" type="button" aria-haspopup="dialog">${img}</button>`;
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

/** A project's looping video or image. `sizes` is its width on the page. */
function thumb(p, depth, sizes) {
  const { type, src } = p.thumb;
  if (type === 'video') {
    return `<video src="${esc(asset(src, depth))}" autoplay loop muted playsinline preload="metadata"></video>`;
  }
  // Widths come from the file names, so large cards get the large file on
  // every screen, not only on high-resolution ones.
  const files = [src, ...(p.thumb.srcset || '').split(',').map((c) => c.trim().split(/\s+/)[0])]
    .map((f) => [f, (/-(\d+)x\d+\.\w+$/.exec(f) || [])[1]])
    .filter(([, w]) => w);
  const set = files.map(([f, w]) => `${asset(f, depth)} ${w}w`).join(', ');
  return `<img src="${esc(asset(src, depth))}"${attr('srcset', set)}${attr('sizes', set && sizes)} alt="" loading="lazy" decoding="async" />`;
}

/** Large thumbnail + always-visible caption, on the Projects page. */
function card(p, depth) {
  return `        <a class="card" href="${esc(link('/' + p.slug, depth))}" data-slug="${esc(p.slug)}">
          <div class="card-media">${thumb(p, depth, '(max-width: 640px) 100vw, (max-width: 900px) 50vw, 600px')}</div>
          <div class="card-text">
            <h3>${esc(p.title)}</h3>
            ${p.with ? `<p class="meta">${esc(p.with)}</p>` : ''}
          </div>
        </a>`;
}

/** Side list that filters the sheet next to it. */
function filterList(label, total, entries) {
  const button = (id, text, count, on) =>
    `<button type="button" data-filter="${esc(id)}" aria-pressed="${on}">${esc(text)} <span>${count}</span></button>`;
  return `      <nav class="side" aria-label="${esc(label)}">
        <ul>
          <li>${button('', 'All', total, true)}</li>
${entries
  .map(
    (e) =>
      `          <li>${button(e.id, e.label, e.count, false)}${e.href ? `<a class="meta" href="${esc(e.href)}">View project →</a>` : ''}</li>`
  )
  .join('\n')}
        </ul>
      </nav>`;
}

/* ---------------------------------------------------------------- gallery */

/** Nothing loads from Vimeo until the visitor presses play. */
const vimeo = (id) => `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`;

let mediaSeen = 0;

function figure(item, depth) {
  const eager = mediaSeen++ < 2;
  const loadAttrs = eager ? ' fetchpriority="high"' : ' loading="lazy"';
  const r = ratio(item.aspect);
  const caption = item.caption ? `\n          <figcaption>${item.caption}</figcaption>` : '';
  const box = ` style="aspect-ratio:${esc(item.aspect)}"`;

  let inner;
  if (item.type === 'vimeo') {
    inner = `<button class="video" type="button" data-embed="${esc(vimeo(item.id))}" data-title="${esc(item.title)}"${box} aria-label="Play ${esc(item.title || 'video')}">
            <img src="${esc(asset(item.poster, depth))}" alt=""${loadAttrs} decoding="async" />
            <span class="play" aria-hidden="true"></span>
          </button>`;
  } else if (item.type === 'video') {
    // Poster + play button; site.js swaps in the <video> on click so pages
    // with several films don't preload them all.
    const poster = asset(item.poster, depth);
    inner = `<button class="video" type="button" data-src="${esc(asset(item.src, depth))}"${box} aria-label="${esc(playLabel(item))}">
            ${poster ? `<img src="${esc(poster)}" alt=""${loadAttrs} decoding="async" />` : ''}
            <span class="play" aria-hidden="true"></span>
          </button>`;
  } else {
    const zoom = item.zoom ? ` class="zoomable" data-zoom="${esc(asset(item.zoom, depth))}"` : '';
    const img = `<img${zoom} src="${esc(asset(item.src, depth))}"${attr('srcset', srcset(item.srcset, depth))}${attr('width', item.w)}${attr('height', item.h)}${box} alt="${esc(altText(item))}"${loadAttrs} decoding="async" />`;
    inner = item.zoom ? zoomButton(img) : img;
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
function tile(item, depth, group) {
  const caption = item.caption ? `\n          <figcaption>${item.caption}</figcaption>` : '';
  let inner;
  if (item.type === 'video') {
    const poster = asset(item.poster, depth);
    inner = `<button class="video" type="button" data-src="${esc(asset(item.src, depth))}" aria-label="${esc(playLabel(item))}">
              ${poster ? `<img src="${esc(poster)}" alt="" loading="lazy" decoding="async" />` : ''}
              <span class="play" aria-hidden="true"></span>
            </button>`;
  } else {
    inner = zoomButton(`<img class="zoomable"${attr('data-zoom', asset(item.zoom, depth))} src="${esc(asset(item.src, depth))}"${attr('srcset', srcset(item.srcset, depth))} alt="${esc(altText(item))}" loading="lazy" decoding="async" />`);
  }
  return `        <figure class="tile"${group ? attr('data-group', group.id) : ''}>
          <div class="tile-media">
            ${inner}
          </div>${caption}${group ? `\n          <p class="tile-label">${group.href ? `<a href="${esc(group.href)}">${esc(group.title)}</a>` : esc(group.title)}</p>` : ''}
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
  return `    <section class="page-block" id="drawings">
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
    <dialog class="lightbox" id="lightbox" aria-label="Enlarged picture">
      <div class="lightbox-bar">
        <p class="lightbox-count" aria-hidden="true"></p>
        <button class="lightbox-size" type="button">Full size</button>
        <button class="lightbox-close" type="button">Close <span aria-hidden="true">×</span></button>
      </div>
      <button class="lightbox-prev" type="button" aria-label="Previous picture"><span aria-hidden="true">←</span></button>
      <div class="lightbox-stage"><img alt="" /></div>
      <button class="lightbox-next" type="button" aria-label="Next picture"><span aria-hidden="true">→</span></button>
      <p class="lightbox-caption"></p>
      <p class="lightbox-status sr-only" aria-live="polite"></p>
    </dialog>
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
    main: () => `    <div class="split">
      <h1 class="sr-only">Projects</h1>
      <nav class="side side--titles" aria-label="All projects">
        <ol>
${work.projects.map((s) => `          <li><a href="${esc(link('/' + s, 0))}" data-for="${esc(s)}">${esc(projects.get(s).title)}</a></li>`).join('\n')}
        </ol>
      </nav>
      <section class="feed" aria-label="Projects">
${work.projects.map((s) => card(projects.get(s), 0)).join('\n')}
      </section>
    </div>`,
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

/* The facts beside a project's text must never be taller than the text, or they
 * push the pictures away. Everything stays there when it fits. When it doesn't,
 * only the groups below stay, in this order and while they fit, and the rest
 * move to the Details section after the pictures.
 *
 * Heights are estimates in px, for the narrowest window that still shows two
 * columns, where the text is shortest compared with the facts. */
const LEAD = ['Client', 'Collaborator', 'Collaborators', 'Support', 'Source', 'Tools'];
const FACT_GAP = 22;

const textLength = (html) => stripTags(String(html)).replace(/&[a-z#0-9]+;/gi, '-').length;

function factHeight(g) {
  const lines = g.entries.flat().filter(Boolean);
  const rows = lines.reduce((n, l) => n + Math.ceil(textLength(l) / 30), 0);
  return 21 + rows * 20.5 + (g.entries.length - 1) * 7;
}

const factsHeight = (groups) =>
  groups.reduce((h, g) => h + factHeight(g), 0) + Math.max(0, groups.length - 1) * FACT_GAP;

const proseHeight = (body) =>
  body.reduce((h, b) => h + Math.ceil(textLength(b) / 82) * 26.5, 0) + Math.max(0, body.length - 1) * 17;

function splitFacts(groups, body) {
  const room = proseHeight(body);
  if (factsHeight(groups) <= room) return { beside: groups, details: [] };
  const lead = LEAD.flatMap((label) => groups.filter((g) => g.label === label));
  const beside = [];
  for (const g of lead.length ? lead : groups.slice(0, 1)) {
    if (beside.length && factsHeight([...beside, g]) > room) break;
    beside.push(g);
  }
  return { beside, details: groups.filter((g) => !beside.includes(g)) };
}

/** Columns a group takes in Details: one per entry, unless it is a plain list of names. */
const detailSpan = (g) => (g.entries.some((e) => e.filter(Boolean).length > 1) ? Math.min(g.entries.length, 3) : 1);

/** Full-width section after the pictures, on the same grid as Drawings. */
function projectDetails(groups) {
  if (!groups.length) return '';
  return `    <section class="page-block" id="details">
      <header>
        <h2>Details</h2>
      </header>
        ${credits(groups, detailSpan)}
    </section>`;
}

function credits(groups, span) {
  if (!groups.length) return '';
  const cls = (g) => (span && span(g) > 1 ? ` class="span-${span(g)}"` : '');
  return `<dl class="credits">
${groups
  .map(
    (g) => `          <div${cls(g)}>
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
  const { beside, details } = splitFacts(groups, p.body);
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
        ${credits(beside)}${details.length ? '\n        <a class="meta" href="#details">More details ↓</a>' : ''}
      </div>
      <div class="prose">
${p.body.map((b) => `        <p>${b}</p>`).join('\n')}
      </div>
    </section>
${gallery(p.media.slice(1), depth)}
${projectDrawings(p, depth)}
${projectDetails(details)}
${pager(p, depth)}`,
  });
}

/** Its own image, else its project page's thumbnail, else nothing. */
function toolMedia(t, depth) {
  const sizes = '(max-width: 640px) 210px, 550px';
  if (!t.image) {
    return t.page ? `<div class="card-media">${thumb(projects.get(t.page), depth, sizes)}</div>` : '';
  }
  const src = esc(asset(t.image.src, depth));
  if (t.image.vimeo) {
    return `<div class="card-media tool-media"><button class="video" type="button" data-embed="${esc(vimeo(t.image.vimeo))}" data-title="${esc(t.name)}" aria-label="Play ${esc(t.name)} film"><img src="${src}" alt="" loading="lazy" decoding="async" /><span class="play" aria-hidden="true"></span></button></div>`;
  }
  const media = /\.mp4$/.test(t.image.src)
    ? `<video src="${src}" autoplay loop muted playsinline preload="metadata"></video>`
    : `<img src="${src}" alt="" loading="lazy" decoding="async" />`;
  return `<div class="card-media${t.image.fit === 'contain' ? ' is-drawing' : ''}">${media}</div>`;
}

function toolCell(t, depth) {
  const outside = ' target="_blank" rel="noopener noreferrer"';
  const pageHref = t.page && link('/' + t.page, depth);
  const href = pageHref || t.link || t.repo;
  const go = (inner, rest = '') =>
    href ? `<a href="${esc(href)}"${pageHref ? '' : outside}${rest}>${inner}</a>` : inner;
  const more = (to, label, mark, rest) =>
    to ? `<a href="${esc(to)}"${rest} aria-label="${esc(`${t.name}: ${label}`)}">${label} ${mark}</a>` : '';

  const media = toolMedia(t, depth);
  const film = t.image && t.image.vimeo;
  const used = (t.usedIn || [])
    .map((s) => `<a href="${esc(link('/' + s, depth))}">${esc(projects.get(s).title)}</a>`)
    .join(', ');
  const lines = [
    [t.stack || (t.kind === 'hardware' ? 'Hardware' : ''), t.year].filter(Boolean).map(esc).join(', '),
    used && `Used in ${used}`,
    ...(t.credits || []).map((c) => `${esc(c.role)}: ${esc(c.name)}`),
    t.image && t.image.credit && esc(t.image.credit),
    [
      more(t.repo, 'Code', '↗', outside),
      more(t.link, 'Site', '↗', outside),
      more(pageHref, 'Page', '→', ''),
    ]
      .filter(Boolean)
      .join(' '),
  ].filter(Boolean);

  return `        <li id="${slugify(t.name)}" class="card tool${t.key ? ' is-key' : ''}${media ? ' has-media' : ''}" data-group="${slugify(t.type)}">
          ${media && !film ? go(media, ' class="tool-media" tabindex="-1" aria-hidden="true"') : media}
          <h3>${go(esc(t.name))}</h3>
          ${t.description ? `<p>${esc(t.description)}</p>` : ''}
          <div class="tool-foot meta">
${lines.map((l) => `            <div>${l}</div>`).join('\n')}
          </div>
        </li>`;
}

function renderTools() {
  const depth = 1;
  for (const t of tools.index) {
    if (!tools.types.includes(t.type)) throw new Error(`tools: "${t.name}" has type "${t.type}", not in types`);
  }

  // Key tools first, then newest. Within each, those with a picture lead.
  const start = (t) => parseInt(t.year, 10) || 0;
  const flag = (f) => (a, b) => Boolean(f(b)) - Boolean(f(a));
  const byKey = flag((t) => t.key);
  const byMedia = flag((t) => t.image || t.page);
  const ordered = [...tools.index].sort((a, b) => byKey(a, b) || byMedia(a, b) || start(b) - start(a));

  return page({
    title: tools.title,
    description: tools.lede,
    bodyClass: 'page-tools',
    depth,
    current: '/tools',
    main: () => `    <div class="split">
      <h1 class="sr-only">Tools</h1>
${filterList(
  'Filter by type',
  tools.index.length,
  tools.types
    .map((type) => ({ id: slugify(type), label: type, count: tools.index.filter((t) => t.type === type).length }))
    .filter((e) => e.count)
)}
      <ol class="sheet sheet--tools">
${ordered.map((t) => toolCell(t, depth)).join('\n')}
      </ol>
    </div>`,
  });
}

function renderDrawings() {
  const depth = 1;
  // In site order, then everything untagged.
  const order = [...new Set([...work.projects, ...tools.featured, ...projects.keys()])];
  const groups = [
    ...order.map((slug) => ({
      id: slug,
      title: projects.get(slug).title,
      href: link('/' + slug, depth),
      items: drawingsFor(slug),
    })),
    { id: 'studio', title: drawings.generalLabel || 'Studio', items: drawingsFor(null) },
  ].filter((g) => g.items.length);

  return page({
    title: drawings.title,
    bodyClass: 'page-drawings',
    depth,
    current: '/drawings',
    main: () => `    <div class="split">
      <h1 class="sr-only">Drawings</h1>
${filterList(
  'Filter by project',
  drawings.items.length,
  groups.map((g) => ({ id: g.id, label: g.title, count: g.items.length, href: g.href }))
)}
      <div class="sheet">
${groups.flatMap((g) => g.items.map((it) => tile(it, depth, g))).join('\n')}
      </div>
    </div>`,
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
      <img src="${esc(asset(about.image, depth))}" alt="${esc(about.imageAlt || '')}" />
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
}

main();
