#!/usr/bin/env python3
"""
One-time scraper: turns the Carbonmade-rendered HTML in tools/raw/ into the
editable content model under content/ plus a manifest of every media asset.

Run:  python3 tools/extract.py
"""
import html
import json
import os
import re
import sys
from collections import OrderedDict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "tools", "raw")
CONTENT = os.path.join(ROOT, "content")

CDN = "https://carbon-media.accelerator.net"
MEDIA_RE = re.compile(r"https://carbon-media\.accelerator\.net/[^\"'\s)]+")

# slug -> local asset path, filled in as we go
ASSETS = OrderedDict()


def strip_tags(s):
    return re.sub(r"<[^>]+>", "", s or "").strip()


def clean(s):
    """Collapse whitespace in a fragment of generated markup."""
    if s is None:
        return None
    return re.sub(r"\s+", " ", s).strip()


def attr(tag, name):
    m = re.search(r'%s\s*=\s*"([^"]*)"' % re.escape(name), tag)
    return html.unescape(m.group(1)) if m else None


# ---------------------------------------------------------------- media names

def media_id(url):
    m = re.search(r"accelerator\.net/[^/]+/([A-Za-z0-9]+)", url)
    return m.group(1) if m else None


def dims_of(url):
    """Best-effort WxH label for a transformed CDN url."""
    tail = url.split("?")[0]
    for m in reversed(re.findall(r"(\d+)x(\d+)", tail)):
        return "%sx%s" % m
    return "orig"


def ext_of(url):
    # the CDN honours ?auto=webp, so that is what actually comes down the wire
    if "auto=webp" in url:
        return "webp"
    m = re.search(r"\.(jpe?g|png|gif|webp|svg)(?:\?|$)", url, re.I)
    return m.group(1).lower() if m else "jpeg"


def register_image(url):
    """Record an image url and return the local path it will be written to."""
    if not url:
        return None
    url = url.strip()
    if not url.startswith(CDN):
        return url
    if url in ASSETS:
        return ASSETS[url]
    mid = media_id(url) or "asset"
    ext = ext_of(url)
    base = "%s-%s" % (mid, dims_of(url))
    # collisions happen when two transforms land on the same dimensions
    existing = {v for v in ASSETS.values()}
    name, n = base, 2
    while "assets/img/%s.%s" % (name, ext) in existing:
        name, n = "%s-%d" % (base, n), n + 1
    path = "assets/img/%s.%s" % (name, ext)
    ASSETS[url] = path
    return path


def register_video(url):
    if not url:
        return None
    url = url.strip()
    if not url.startswith(CDN):
        return url
    if url in ASSETS:
        return ASSETS[url]
    mid = media_id(url) or "video"
    path = "assets/video/%s.mp4" % mid
    existing = {v for v in ASSETS.values()}
    n = 2
    while path in existing:
        path = "assets/video/%s-%d.mp4" % (mid, n)
        n += 1
    ASSETS[url] = path
    return path


def split_srcset(srcset):
    """Split on candidate boundaries only.

    CDN transforms embed commas -- crop(0,62,2000,1000) -- so a plain
    split(",") tears the urls apart. Track paren depth instead.
    """
    parts, depth, buf = [], 0, []
    for ch in srcset:
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        if ch == "," and depth == 0:
            parts.append("".join(buf))
            buf = []
        else:
            buf.append(ch)
    parts.append("".join(buf))
    return [p.strip() for p in parts if p.strip()]


def register_srcset(srcset):
    """Rewrite a srcset attribute, registering each candidate."""
    if not srcset:
        return None
    out = []
    for part in split_srcset(srcset):
        bits = part.split()
        out.append(" ".join([register_image(bits[0])] + bits[1:]))
    return ", ".join(out)


# ------------------------------------------------------------------- fragments

def read(slug):
    with open(os.path.join(RAW, "%s.html" % slug), encoding="utf-8") as f:
        return f.read()


def block(doc, cls):
    """Return the outer HTML of the first <div> carrying `cls`, brace-matched."""
    m = re.search(r'<div[^>]*class="[^"]*\b%s\b[^"]*"' % re.escape(cls), doc)
    if not m:
        return None
    return balanced(doc, m.start(), "div")


def balanced(doc, start, tag):
    """Walk forward from `start` matching nested <tag> ... </tag>."""
    open_re = re.compile(r"<%s\b" % tag, re.I)
    close_re = re.compile(r"</%s>" % tag, re.I)
    depth, i = 0, start
    while i < len(doc):
        o = open_re.search(doc, i)
        c = close_re.search(doc, i)
        if c is None:
            break
        if o is not None and o.start() < c.start():
            depth += 1
            i = o.end()
        else:
            depth -= 1
            i = c.end()
            if depth == 0:
                return doc[start:i]
    return doc[start:]


def text_of(fragment):
    """Strip Carbonmade's container/item wrappers, keep the prose inside."""
    if not fragment:
        return None
    m = re.search(r'<div[^>]*class="[^"]*\bnested item\b[^"]*"[^>]*>', fragment)
    if m:
        fragment = balanced(fragment, m.start(), "div")
        fragment = re.sub(r"^<div[^>]*>|</div>$", "", fragment.strip())
    return clean(fragment) or None


def inner(fragment, tag):
    m = re.search(r"<%s[^>]*>(.*?)</%s>" % (tag, tag), fragment, re.S)
    return m.group(1).strip() if m else None


# ------------------------------------------------------------ media grid parse

def parse_item(item_html):
    """A single <carbon-item> body -> a media dict."""
    w = re.search(r"width:calc\((\d+)/(\d+) \* 100%\)", item_html)
    width = "%s/%s" % (w.group(1), w.group(2)) if w else "1/1"

    # ---- video (carbon-player)
    if "<carbon-player" in item_html:
        cont = re.search(r"<carbon-container[^>]*>", item_html)
        ar = None
        if cont:
            a = re.search(r"aspect-ratio:([^;\"]+)", cont.group(0))
            ar = a.group(1).strip() if a else None
        vtag = re.search(r"<video[^>]*>", item_html)
        poster = attr(vtag.group(0), "poster") if vtag else None
        src = re.search(r'<source[^>]*src="([^"]+)"', item_html)
        srcurl = html.unescape(src.group(1)) if src else None
        cap = re.search(r'<div class="caption">(.*?)</div>', item_html, re.S)
        return {
            "type": "video",
            "width": width,
            "aspect": ar,
            "poster": register_image(poster),
            "src": register_video(srcurl),
            "caption": clean(cap.group(1)) if cap else None,
        }

    # ---- image (carbon-image)
    if "<carbon-image" in item_html:
        ctag = re.search(r"<carbon-image[^>]*>", item_html).group(0)
        a = re.search(r"aspect-ratio:([^;\"]+)", ctag)
        itag = re.search(r"<img[^>]*>", item_html)
        itag = itag.group(0) if itag else ""
        cap = re.search(r'<div class="caption">(.*?)</div>', item_html, re.S)
        return {
            "type": "image",
            "width": width,
            "aspect": a.group(1).strip() if a else None,
            "src": register_image(attr(itag, "data-src") or attr(itag, "src")),
            "srcset": register_srcset(attr(itag, "data-srcset")),
            "zoom": register_image(attr(ctag, "data-zoom-src")),
            "w": attr(itag, "width"),
            "h": attr(itag, "height"),
            "caption": clean(cap.group(1)) if cap else None,
        }
    return None


def grid_meta(tag):
    gx = re.search(r"--gap-x:(\d+)px", tag)
    gy = re.search(r"--gap-y:(\d+)px", tag)
    cols = re.search(r"--columns:(\d+)", tag)
    return {
        "gapX": int(gx.group(1)) if gx else 0,
        "gapY": int(gy.group(1)) if gy else (int(gx.group(1)) if gx else 0),
        "columns": int(cols.group(1)) if cols else None,
    }


def items_in(scope):
    out = []
    for chunk in re.split(r"<carbon-item\b", scope)[1:]:
        chunk = "<carbon-item " + chunk
        end = chunk.find("</carbon-item>")
        idx = re.search(r'data-index="(\d+)"', chunk)
        it = parse_item(chunk[: end if end != -1 else len(chunk)])
        if it:
            it["index"] = int(idx.group(1)) if idx else len(out)
            out.append(it)
    return out


def parse_grid(grid_html):
    """One <carbon-grid> -> a section dict.

    Carbonmade emits two shapes: `smart` grids of <carbon-row>s whose items
    carry fractional widths, and `masonry` grids that pre-distribute items
    into <carbon-column>s. We keep masonry items in their authored order and
    let CSS columns redistribute them, which reproduces the same visual order.
    """
    tag = re.search(r"<carbon-grid[^>]*>", grid_html).group(0)
    section = grid_meta(tag)
    cls = attr(tag, "class") or ""

    if "<carbon-column" in grid_html:
        items = items_in(grid_html)
        items.sort(key=lambda i: i["index"])
        for i in items:
            i.pop("index", None)
        section.update(layout="masonry", columns=section["columns"] or 2,
                       items=items)
        return section

    rows = []
    for row_html in re.findall(r"<carbon-row>(.*?)</carbon-row>", grid_html, re.S):
        its = items_in(row_html)
        for i in its:
            i.pop("index", None)
        if its:
            rows.append({"items": its})
    section.update(layout="rows", rows=rows)
    section.pop("columns", None)
    return section


def parse_media(doc):
    """Every carbon-grid on the page, in document order."""
    out = []
    for m in re.finditer(r"<carbon-grid\b", doc):
        out.append(parse_grid(balanced_el(doc, m.start(), "carbon-grid")))
    return out


def balanced_el(doc, start, tag):
    open_re = re.compile(r"<%s\b" % tag, re.I)
    close_re = re.compile(r"</%s>" % tag, re.I)
    depth, i = 0, start
    while i < len(doc):
        o = open_re.search(doc, i)
        c = close_re.search(doc, i)
        if c is None:
            break
        if o is not None and o.start() < c.start():
            depth += 1
            i = o.end()
        else:
            depth -= 1
            i = c.end()
            if depth == 0:
                return doc[start:i]
    return doc[start:]


# ------------------------------------------------------------------- site meta

def parse_site(doc):
    nav = []
    navblk = re.search(r"<nav[^>]*>(.*?)</nav>", doc, re.S)
    for a in re.findall(r"<a[^>]*>.*?</a>", navblk.group(1), re.S):
        nav.append({"label": strip_tags(a), "href": attr(a, "href")})

    social = []
    ftr = re.search(r'<div class="links">(.*?)</div>', doc, re.S)
    if ftr:
        for a in re.findall(r"<a[^>]*>", ftr.group(1)):
            cls = attr(a, "class") or ""
            net = [c for c in cls.split() if c not in
                   ("social", "icon", "solid", "circle")]
            accent = re.search(r"--accent-color:([^;\"]+)", a)
            social.append({
                "network": net[0] if net else "link",
                "url": attr(a, "href"),
                "color": accent.group(1).strip() if accent else "#000",
            })

    def meta(prop, key="name"):
        m = re.search(r'<meta %s="%s" content="([^"]*)"' % (key, prop), doc)
        return html.unescape(m.group(1)) if m else None

    icon = re.search(r'<link rel="icon"[^>]*href="([^"]+)"', doc)
    return {
        "title": strip_tags(inner(doc, "h1") or "") or "Puckett Research and Design",
        "description": meta("description"),
        "ogTitle": meta("og:title", "property"),
        "ogImage": register_image((meta("og:image", "property") or "")
                                  .split("?")[0]) or None,
        "googleSiteVerification": meta("google-site-verification"),
        "favicon": register_image(html.unescape(icon.group(1))) if icon else None,
        "nav": nav,
        "social": social,
    }


# ---------------------------------------------------------------------- work

def parse_work(doc):
    projects = []
    for chunk in re.split(r'<carbon-item\b', doc)[1:]:
        idx = re.search(r'data-index="(\d+)"', chunk)
        a = re.search(r'<a class="[^"]*\bthumb\b[^"]*"[^>]*>', chunk)
        if not a or not idx:
            continue
        body = chunk[a.start():]
        href = attr(a.group(0), "href")
        title = inner(body, "h3")
        thumb = {}
        vid = re.search(r'<source src="([^"]+)"', body)
        if vid and "<video" in body:
            thumb = {"type": "video", "src": register_video(html.unescape(vid.group(1)))}
        else:
            src = re.search(r'<img[^>]*src="([^"]+)"', body)
            ss = re.search(r'<source[^>]*srcset="([^"]+)"', body)
            thumb = {
                "type": "image",
                "src": register_image(html.unescape(src.group(1))) if src else None,
                "srcset": register_srcset(html.unescape(ss.group(1))) if ss else None,
            }
        ar = re.search(r"aspect-ratio:([^;\"]+)", a.group(0))
        projects.append({
            "index": int(idx.group(1)),
            "slug": (href or "/").strip("/"),
            "title": strip_tags(title or ""),
            "aspect": ar.group(1).strip() if ar else "2/1",
            "thumb": thumb,
        })
    projects.sort(key=lambda p: p["index"])
    for p in projects:
        p.pop("index")
    return projects


# ------------------------------------------------------------------- project

def luminance(hex_color):
    h = hex_color.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if len(h) != 6:
        return 1.0
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def page_colors(doc):
    """Background is authored; Carbonmade picks the text colour at runtime
    for contrast (see body[data-min-contrast]), so derive it the same way."""
    m = re.search(r'<div class="page[^"]*"\s+style="([^"]*)"', doc)
    style = m.group(1) if m else ""
    bg = re.search(r"background:([^;]+)", style)
    background = bg.group(1).strip() if bg else "#fff"
    blk = re.search(r'class="block[^"]*"[^>]*style="[^"]*--color:([^;"]+)', doc)
    declared = blk.group(1).strip() if blk else "#000"
    return {
        "background": background,
        "color": "#000" if luminance(background) > 0.5 else declared,
    }


def parse_project(slug, doc):
    out = {"slug": slug}
    t = re.search(r"<title>(.*?)</title>", doc, re.S)
    out["pageTitle"] = html.unescape(t.group(1)).strip() if t else slug
    out.update(page_colors(doc))

    # the project title lives in the header block's heading item, which is an
    # <h1> on most pages but a plain <p> on a few
    hdr = block(doc, "header") or ""
    m = re.search(r'<div[^>]*class="[^"]*\bheading\b[^"]*"[^>]*>', hdr)
    heading = balanced(hdr, m.start(), "div") if m else hdr
    heading = re.sub(r"<style[^>]*>.*?</style>", "", heading, flags=re.S)
    out["title"] = strip_tags(inner(heading, "h1") or heading)

    # skip the work grid on pages that also render thumbnails
    out["media"] = parse_media(doc)

    det = block(doc, "details")
    out["meta"], out["body"] = None, None
    if det:
        for col, key in (("col-1", "meta"), ("col-2", "body")):
            c = re.search(r'class="[^"]*\b%s\b[^"]*"' % col, det)
            if not c:
                continue
            frag = balanced(det, det.rfind("<div", 0, c.start()), "div")
            out[key] = text_of(frag)

    # prev/next are derived from the order in work.json at build time
    return out


# -------------------------------------------------------------------- about

def parse_about(doc):
    cov = block(doc, "cover")
    bgimg = None
    if cov:
        m = re.search(r"background:url\('([^']+)'\)", cov)
        bgimg = register_image(html.unescape(m.group(1))) if m else None
    op = re.search(r"opacity:([\d.]+)", cov or "")
    texts = []
    intro = block(doc, "intro")
    if intro:
        for c in re.finditer(r'class="[^"]*\bcontainer\b[^"]*"', intro):
            frag = balanced(intro, intro.rfind("<div", 0, c.start()), "div")
            t = text_of(frag)
            if t:
                texts.append(t)
    cover_txt = None
    if cov:
        cover_txt = text_of(cov)
    t = re.search(r"<title>(.*?)</title>", doc, re.S)
    return {
        "pageTitle": html.unescape(t.group(1)).strip() if t else "About",
        "cover": {"image": bgimg, "opacity": op.group(1) if op else "1",
                  "text": cover_txt},
        "heading": texts[0] if texts else None,
        "body": texts[1] if len(texts) > 1 else None,
        **page_colors(doc),
    }


# ------------------------------------------------------------------ drawings

def parse_drawings(doc):
    t = re.search(r"<title>(.*?)</title>", doc, re.S)
    return {
        "pageTitle": html.unescape(t.group(1)).strip() if t else "Drawings",
        "media": parse_media(doc),
        **page_colors(doc),
    }


# ----------------------------------------------------------------------- main

def write(path, data):
    full = os.path.join(CONTENT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def main():
    index = read("index")
    write("site.json", parse_site(index))

    work = parse_work(index)
    write("work.json", {"projects": [
        {k: p[k] for k in ("slug", "title", "aspect", "thumb")} for p in work]})

    for p in work:
        slug = p["slug"]
        if not os.path.exists(os.path.join(RAW, "%s.html" % slug)):
            print("  ! missing raw page for %s" % slug, file=sys.stderr)
            continue
        proj = parse_project(slug, read(slug))
        proj["thumb"] = p["thumb"]
        proj["thumbTitle"] = p["title"]
        write("projects/%s.json" % slug, proj)

    write("about.json", parse_about(read("about")))
    write("drawings.json", parse_drawings(read("drawings")))
    write("assets.json", [{"url": u, "path": p} for u, p in ASSETS.items()])

    print("projects: %d" % len(work))
    print("assets:   %d" % len(ASSETS))


if __name__ == "__main__":
    main()
