/**
 * Layout options for the Projects, Drawings and Tools pages, built to
 * dist/options/ from the site's real content. Runs only when tools/build.js is
 * given --options (`npm run serve` does; CI does not). Delete this folder to
 * remove them all.
 *
 * Until content/tools.json has a `type` on any entry, the Tools options show the
 * snapshot in sample-tools.json. OPTIONS_SAMPLE=0 leaves it out.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const PAGES = {
  home: {
    label: 'Projects',
    current: '/',
    options: {
      a: ['Two-up, capped', 'Two large thumbnails per row that stop growing at a fixed size. Cap and alignment can be switched on the page.'],
      b: ['One large, two small', 'Each run of three projects gets one large still and two thumbnails. The large side alternates.'],
      c: ['List beside images', 'Every project title stays on screen at the left while large images scroll at the right.'],
    },
    pick: ['c', 'Your pick'],
  },
  drawings: {
    label: 'Drawings',
    current: '/drawings',
    options: {
      a: ['Packed groups', 'The same uniform tiles, with small projects sharing a row. A line above each group shows which tiles belong to it.'],
      b: ['Contact sheet with filter', 'All drawings in one ruled sheet, with a project list that filters it.'],
      c: ['One frame per project', 'Two large frames per row, one per project. Small thumbnails under a frame switch the drawing in it.'],
    },
    pick: ['b', 'Your pick'],
  },
  tools: {
    label: 'Tools',
    current: '/tools',
    options: {
      d: ['List beside a ruled sheet', 'Built to go with Projects C and Drawings B: tool types at the left filter one ruled sheet, with pictures where the site has them.'],
      a: ['Key cards, lists by type', 'Up to six key tools as cards, then every tool in lists grouped by type.'],
      b: ['Filterable table', 'One table, newest first, with key tools larger at the top and a filter for each type.'],
      c: ['Directory', 'Types set in columns, with links beside every name. Key tools show their details, the rest open on click.'],
    },
    pick: ['d', 'New'],
  },
};

// The three pages that go together. Their menus lead to each other.
const SET = { home: 'c', drawings: 'b', tools: 'd' };

module.exports = function buildOptions(api) {
  const { work, tools, drawings, projects, drawingsFor } = api;
  const { esc, asset, link, srcset, attr, slugify, page, card, tile, write } = api;
  const D = 2; // every option lives at /options/<name>/
  const sample = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample-tools.json'), 'utf8'));
  const useSample = process.env.OPTIONS_SAMPLE !== '0' && !tools.index.some((t) => t.type);
  const toolIndex = useSample ? sample.index : tools.index;

  const url = (slug) => esc(link('/' + slug, D));

  /* ---------------------------------------------------------- preview bar */

  function wrap(html, bar, depth) {
    const up = '../'.repeat(depth);
    return html
      .replace('</head>', `  <meta name="robots" content="noindex" />
    <link rel="stylesheet" href="${up}assets/options.css" />
  </head>`)
      .replace('</body>', `${bar}
    <script src="${up}assets/options.js" defer></script>
  </body>`);
  }

  function bar(kind, key, extra) {
    const p = PAGES[kind];
    const links = Object.keys(p.options)
      .map((k) => `<a href="../${kind}-${k}/"${k === key ? ' aria-current="page"' : ''} title="${esc(p.options[k][0])}">${k.toUpperCase()}</a>`)
      .join('');
    return `    <aside class="opt-bar" aria-label="Layout options">
      <a href="../">All options</a>
      <span class="opt-group"><b>${esc(p.label)}</b>${links}<a href="${esc(link(p.current, D))}">Current</a></span>${extra || ''}
    </aside>`;
  }

  function option(kind, key, cls, main, extra) {
    const p = PAGES[kind];
    const inSet = SET[kind] === key;
    let html = page({
      title: `${p.label} ${key.toUpperCase()}`,
      bodyClass: `opt opt-${kind}-${key}${inSet ? ' opt-set' : ''} ${cls || ''}`.trim(),
      depth: D,
      current: p.current,
      main,
    });
    if (inSet) {
      for (const [k, v] of Object.entries(SET)) {
        const from = `href="${esc(link(PAGES[k].current, D))}"`;
        const [head, ...rest] = html.split('</header>');
        html = [head.split(from).join(`href="../${k}-${v}/"`), ...rest].join('</header>');
      }
    }
    write(`options/${kind}-${key}/index.html`, wrap(html, bar(kind, key, extra), D));
  }

  /* -------------------------------------------------------------- projects */

  const list = work.projects.map((s) => projects.get(s));

  const choice = (name, values, on) =>
    `
      <span class="opt-group" data-choice="${name}"><b>${name === 'cap' ? 'Cap' : 'Align'}</b>${values
        .map(([v, label]) => `<button type="button" value="${v}" aria-pressed="${v === on}">${label}</button>`)
        .join('')}</span>`;

  option(
    'home', 'a', '',
    () => `    <section class="cards two-up">
${list.map((p) => card(p, D, false)).join('\n')}
    </section>`,
    choice('cap', [['640', '640'], ['720', '720'], ['880', '880']], '720') +
      choice('align', [['left', 'Left'], ['center', 'Centre']], 'left')
  );

  // Lead stills too dark to carry the large slot.
  const NOT_BIG = ['expiry-dates'];

  /** Widest still a project has: its lead image, or its thumbnail's 2x file. */
  function bigStill(p) {
    const width = (f) => Number((/-(\d+)x\d+\.\w+$/.exec(f || '') || [])[1] || 0);
    const files = (m) => [m.src, ...(m.srcset || '').split(',').map((c) => c.trim().split(/\s+/)[0])];
    const lead = (p.media[0] || []).find((m) => m.type === 'image');
    return [...(lead ? files(lead) : []), ...(p.thumb.type === 'image' ? files(p.thumb) : [])]
      .map((src) => ({ src, w: width(src) }))
      .sort((x, y) => y.w - x.w)[0] || { w: 0 };
  }

  function bigCard(p) {
    const still = bigStill(p);
    return card({ ...p, thumb: { type: 'image', src: still.src } }, D, false).replace('class="card"', 'class="card card--big"');
  }

  option('home', 'b', '', () => {
    const rows = [];
    for (let i = 0; i < list.length; i += 3) rows.push(list.slice(i, i + 3));
    return rows
      .map((row, i) => {
        // A short last row has nothing to stack, so it stays a plain row.
        if (row.length < 3) {
          return `    <section class="cards trio trio--rest">\n${row.map((p) => card(p, D, false)).join('\n')}\n    </section>`;
        }
        const bright = row.filter((p) => !NOT_BIG.includes(p.slug));
        const fit = bright.length ? bright : row;
        const big = fit.reduce((x, y) => (bigStill(y).w > bigStill(x).w ? y : x));
        return `    <section class="cards trio${i % 2 ? ' trio--flip' : ''}">
${row.map((p) => (p === big ? bigCard(p) : card(p, D, false))).join('\n')}
    </section>`;
      })
      .join('\n');
  });

  option('home', 'c', '', () => `    <div class="split">
      <nav class="split-list" aria-label="Projects">
        <ol>
${list.map((p) => `          <li><a href="${url(p.slug)}" data-for="${esc(p.slug)}">${esc(p.title)}</a></li>`).join('\n')}
        </ol>
      </nav>
      <section class="split-feed">
${list.map((p) => card(p, D, false).replace('class="card"', `class="card" data-slug="${esc(p.slug)}"`)).join('\n')}
      </section>
    </div>`);

  /* -------------------------------------------------------------- drawings */

  // Same grouping and order as the live page.
  const order = [...new Set([...work.projects, ...tools.featured, ...projects.keys()])];
  const groups = order
    .map((slug) => ({ id: slug, title: projects.get(slug).title, href: link('/' + slug, D), items: drawingsFor(slug) }))
    .filter((g) => g.items.length);
  const loose = drawingsFor(null);
  if (loose.length) groups.push({ id: 'studio', title: drawings.generalLabel || 'Studio', items: loose });

  const title = (g) => (g.href ? `<a href="${esc(g.href)}">${esc(g.title)}</a>` : esc(g.title));

  /** First-fit into rows of `cols`, so source order matches what is seen. */
  function pack(gs, cols) {
    const left = [...gs];
    const out = [];
    let free = cols;
    while (left.length) {
      const span = (g) => Math.min(g.items.length, cols);
      let i = left.findIndex((g) => span(g) <= free);
      if (i === -1) {
        free = cols;
        i = 0;
      }
      const [g] = left.splice(i, 1);
      out.push(g);
      free -= span(g);
      if (!free) free = cols;
    }
    return out;
  }

  option('drawings', 'a', '', () => `    <div class="packed">
${pack(groups, 4)
  .map((g) => {
    const n = g.items.length;
    return `      <section id="${esc(g.id)}" style="--n4:${Math.min(n, 4)};--n3:${Math.min(n, 3)};--n2:${Math.min(n, 2)}">
        <h2>${title(g)}</h2>
${g.items.map((it) => tile(it, D)).join('\n')}
      </section>`;
  })
  .join('\n')}
    </div>`);

  option('drawings', 'b', '', () => `    <div class="sheet-page">
      <nav class="sheet-nav" aria-label="Filter by project">
        <button type="button" data-filter="" aria-pressed="true">All <span>${drawings.items.length}</span></button>
${groups.map((g) => `        <button type="button" data-filter="${esc(g.id)}" aria-pressed="false">${esc(g.title)} <span>${g.items.length}</span></button>`).join('\n')}
      </nav>
      <div class="sheet">
${groups
  .flatMap((g) =>
    g.items.map((it) =>
      tile(it, D)
        .replace('class="tile"', `class="tile" data-group="${esc(g.id)}"`)
        .replace('</figure>', `  <p class="sheet-label">${title(g)}</p>\n        </figure>`)
    )
  )
  .join('\n')}
      </div>
    </div>`);

  option('drawings', 'c', '', () => `    <div class="frames">
${groups
  .map((g) => {
    const thumbs = g.items
      .map((it, i) => `<button type="button" aria-label="Drawing ${i + 1} of ${g.items.length}" aria-pressed="${i === 0}"><img src="${esc(asset(it.poster || it.src, D))}" alt="" loading="lazy" decoding="async" /></button>`)
      .join('');
    return `      <section class="frame" id="${esc(g.id)}">
        <div class="frame-stage">
${g.items.map((it, i) => tile(it, D).replace('class="tile"', `class="tile"${i ? ' hidden' : ''}`)).join('\n')}
        </div>
        <header>
          <h2>${title(g)}</h2>
          ${g.items.length > 1 ? `<div class="frame-thumbs">${thumbs}</div>` : ''}
        </header>
      </section>`;
  })
  .join('\n')}
    </div>`);

  /* ----------------------------------------------------------------- tools */

  // Featured pages with no index entry of their own (Kinect) join the list.
  const listed = new Set(toolIndex.map((t) => t.page).filter(Boolean));
  const extra = tools.featured
    .filter((s) => !listed.has(s))
    .map((s) => ({ name: projects.get(s).title, year: projects.get(s).year || '', kind: 'software', page: s }))
    .map((t) => (toolIndex.some((x) => x.type === 'Tracking & Sensing') ? { ...t, type: 'Tracking & Sensing' } : t));
  const all = [...toolIndex, ...extra];

  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : 'Other');
  const typeOf = (t) => t.type || cap(t.kind);
  const found = [...new Set(all.map(typeOf))];
  const types = [...sample.types.filter((t) => found.includes(t)), ...found.filter((t) => !sample.types.includes(t))];

  const start = (t) => parseInt(t.year, 10) || 0;
  const newest = (x, y) => start(y) - start(x);
  const pictured = (x, y) => Boolean(y.page) - Boolean(x.page);
  const flagged = all.filter((t) => t.key);
  const keys = flagged.length ? flagged : all.filter((t) => t.page);
  const isKey = (t) => keys.includes(t);

  const ext = (href, label, name) =>
    `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(`${name}: ${label}`)}">${label} ↗</a>`;
  const links = (t) =>
    [
      t.repo && ext(t.repo, 'Code', t.name),
      t.link && ext(t.link, 'Site', t.name),
      t.page && `<a href="${url(t.page)}" aria-label="${esc(t.name)}: Project page">Page →</a>`,
    ]
      .filter(Boolean)
      .join(' ');
  const used = (t) =>
    (t.usedIn || []).map((s) => `<a href="${url(s)}">${esc(projects.get(s).title)}</a>`).join(', ');
  const usedLine = (t) => (used(t) ? `<span class="t-used">Used in ${used(t)}</span>` : '');
  const target = (t) => (t.page ? link('/' + t.page, D) : t.link || t.repo);

  /** Card-sized: the project page's thumbnail, or the description set large. */
  function keyCard(t) {
    const p = t.page && projects.get(t.page);
    const media = p
      ? /<div class="card-media">(.*?)<\/div>/s.exec(card(p, D))[1]
      : `<p>${esc(t.description)}</p>`;
    const href = target(t);
    const face = `<div class="card-media${p ? '' : ' card-media--text'}">${media}</div>`;
    return `        <div class="card key-card">
          ${href ? `<a href="${esc(href)}" tabindex="-1" aria-hidden="true">${face}</a>` : face}
          <div class="card-text">
            <h3><a href="#${slugify(t.name)}">${esc(t.name)}</a></h3>
            <p class="t-links">${links(t)}</p>
          </div>
        </div>`;
  }

  // At most two rows of cards; any other key tools lead their type below.
  const cards = [...keys].sort((x, y) => pictured(x, y) || newest(x, y)).slice(0, 6);
  const keyFirst = (x, y) => isKey(y) - isKey(x) || newest(x, y);

  option('tools', 'a', '', () => `    <section class="cards key-cards">
${cards.map(keyCard).join('\n')}
    </section>
${types
  .map((type) => {
    const items = all.filter((t) => typeOf(t) === type).sort(keyFirst);
    return `    <section class="t-group">
      <h2>${esc(type)}</h2>
      <ol>
${items
  .map(
    (t) => `        <li id="${slugify(t.name)}">
          <div><h3>${esc(t.name)}</h3><span class="t-stack">${esc(t.stack || (t.kind === 'hardware' ? 'Hardware' : ''))}</span></div>
          <div>${t.description ? `<p>${esc(t.description)}</p>` : ''}${usedLine(t)}</div>
          <p class="t-links">${links(t)}</p>
        </li>`
  )
  .join('\n')}
      </ol>
    </section>`;
  })
  .join('\n')}`);

  option('tools', 'b', '', () => {
    const rows = [...keys].sort(newest).concat(all.filter((t) => !isKey(t)).sort(newest));
    return `    <nav class="t-filter" aria-label="Filter by type">
      <button type="button" data-filter="" aria-pressed="true">All <span>${all.length}</span></button>
${types.map((type) => `      <button type="button" data-filter="${slugify(type)}" aria-pressed="false">${esc(type)} <span>${all.filter((t) => typeOf(t) === type).length}</span></button>`).join('\n')}
    </nav>
    <ol class="t-table">
${rows
  .map(
    (t) => `      <li id="${slugify(t.name)}" class="${isKey(t) ? 'is-key' : ''}" data-group="${slugify(typeOf(t))}">
        <h3>${esc(t.name)}</h3>
        <div>${t.description ? `<p>${esc(t.description)}</p>` : ''}${usedLine(t)}</div>
        <span class="t-stack">${esc(t.stack || (t.kind === 'hardware' ? 'Hardware' : ''))}</span>
        <span class="t-year">${esc(t.year)}</span>
        <p class="t-links">${links(t)}</p>
      </li>`
  )
  .join('\n')}
    </ol>`;
  });

  option('tools', 'c', '', () => `    <section class="cards strip">
${tools.featured.map((s) => card({ ...projects.get(s), with: null }, D, false)).join('\n')}
    </section>
    <div class="directory">
${types
  .map((type) => {
    const items = all
      .filter((t) => typeOf(t) === type)
      .sort(keyFirst);
    return `      <section>
        <h2>${esc(type)}</h2>
${items
  .map(
    (t) => `        <div class="entry${isKey(t) ? ' is-key' : ''}">
          <details id="${slugify(t.name)}"${isKey(t) ? ' open' : ''}>
            <summary>${esc(t.name)}</summary>
            ${t.description ? `<p>${esc(t.description)}</p>` : ''}
            <span class="t-stack">${[t.year, t.stack || (t.kind === 'hardware' && 'Hardware')].filter(Boolean).map(esc).join(' · ')}</span>
            ${usedLine(t)}
          </details>
          <p class="t-links">${links(t)}</p>
        </div>`
  )
  .join('\n')}
      </section>`;
  })
  .join('\n')}
    </div>`);

  const pictures = JSON.parse(fs.readFileSync(path.join(__dirname, 'tool-pictures.json'), 'utf8'));

  function picture(t) {
    const own = pictures[t.name];
    if (own) {
      const src = own.src.startsWith('tool-img/') ? `../${own.src}` : asset(own.src, D);
      const media = src.endsWith('.mp4')
        ? `<video src="${esc(src)}" autoplay loop muted playsinline preload="metadata"></video>`
        : `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" />`;
      return `<div class="card-media${own.fit === 'cover' ? '' : ' is-drawing'}">${media}</div>`;
    }
    const p = t.page && projects.get(t.page);
    return p ? /<div class="card-media">.*?<\/div>/s.exec(card(p, D))[0] : '';
  }

  option('tools', 'd', '', () => {
    // Key tools first, then by date; within each, those with a picture lead.
    const rows = [...all].sort(
      (x, y) => isKey(y) - isKey(x) || Boolean(picture(y)) - Boolean(picture(x)) || newest(x, y)
    );
    return `    <div class="sheet-page">
      <nav class="sheet-nav" aria-label="Filter by type">
        <button type="button" data-filter="" aria-pressed="true">All <span>${all.length}</span></button>
${types.map((type) => `        <button type="button" data-filter="${slugify(type)}" aria-pressed="false">${esc(type)} <span>${all.filter((t) => typeOf(t) === type).length}</span></button>`).join('\n')}
      </nav>
      <ol class="sheet tool-sheet">
${rows
  .map((t) => {
    const pic = picture(t);
    const credit = (pictures[t.name] || {}).credit;
    const href = target(t);
    const out = href && !t.page ? ' target="_blank" rel="noopener noreferrer"' : '';
    const go = (inner, rest) => (href ? `<a href="${esc(href)}"${out}${rest || ''}>${inner}</a>` : inner);
    const facts = [t.stack || (t.kind === 'hardware' && 'Hardware'), t.year].filter(Boolean).map(esc).join(', ');
    return `        <li id="${slugify(t.name)}" class="card${isKey(t) ? ' is-key' : ''}${pic ? ' has-pic' : ''}" data-group="${slugify(typeOf(t))}">
          ${pic ? go(pic, ' tabindex="-1" aria-hidden="true"') : ''}
          <h3>${go(esc(t.name))}</h3>
          ${t.description ? `<p>${esc(t.description)}</p>` : ''}
          <div class="tool-foot">
            ${facts ? `<span class="t-stack">${facts}</span>` : ''}
            ${usedLine(t)}
            ${credit ? `<span class="t-stack">${esc(credit)}</span>` : ''}
            <span class="t-links">${links(t)}</span>
          </div>
        </li>`;
  })
  .join('\n')}
      </ol>
    </div>`;
  });

  /* ----------------------------------------------------------------- index */

  const shot = (name) => {
    const f = `${name}.jpg`;
    return fs.existsSync(path.join(__dirname, 'shots', f)) ? `<img src="shots/${f}" alt="" loading="lazy" />` : '';
  };
  const entry = (href, name, label, text, pick) => `        <a class="opt-entry" href="${esc(href)}">
          <div class="opt-shot">${shot(name)}</div>
          <h3>${label}${pick ? ` <span class="meta">${pick}</span>` : ''}</h3>
          <p>${esc(text)}</p>
        </a>`;
  const index = page({
    title: 'Layout options',
    bodyClass: 'opt opt-index',
    depth: 1,
    current: null,
    main: () =>
      Object.entries(PAGES)
        .map(
          ([kind, p]) => `    <section class="opt-section">
      <h2>${esc(p.label)}</h2>
      <div>
${entry(link(p.current, 1), `${kind}-current`, 'Current', 'The page as it is now, for comparison.')}
${Object.entries(p.options)
  .map(([k, [name, text]]) => entry(`${kind}-${k}/`, `${kind}-${k}`, `${k.toUpperCase()}. ${esc(name)}`, text, k === p.pick[0] && p.pick[1]))
  .join('\n')}
      </div>
    </section>`
        )
        .join('\n'),
  });
  write('options/index.html', wrap(index, '', 1));

  write('assets/options.css', fs.readFileSync(path.join(__dirname, 'options.css'), 'utf8'));
  write('assets/options.js', fs.readFileSync(path.join(__dirname, 'options.js'), 'utf8'));
  for (const dir of ['shots', 'tool-img']) {
    api.copyDir(path.join(__dirname, dir), path.join(__dirname, '..', 'dist', 'options', dir));
  }
  console.log('built layout options -> dist/options/');
};
