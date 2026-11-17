#!/usr/bin/env python3
"""
Downloads the three typefaces the site uses into assets/fonts/ and writes
assets/fonts/fonts.css. Self-hosting keeps the site free of third-party
requests. Run:  python3 tools/fetch-fonts.py
"""
import os
import re
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "fonts")

# woff2 is only served to a UA that advertises support
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")

FAMILIES = [
    ("Open Sans", "wght@400;600;700", False),
    ("Poppins", "wght@400;600", True),
    ("Montserrat", "wght@400;600", False),
]


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def css_url(family, axis, italic):
    fam = urllib.parse.quote(family)
    if italic:
        # ital axis has to come first and every weight needs both styles
        weights = re.search(r"wght@([\d;]+)", axis).group(1).split(";")
        pairs = ";".join("%s,%s" % (i, w) for i in (0, 1) for w in weights)
        spec = "ital,wght@" + pairs
    else:
        spec = axis
    return ("https://fonts.googleapis.com/css2?family=%s:%s&display=swap"
            % (fam, spec))


def main():
    os.makedirs(OUT, exist_ok=True)
    blocks, files = [], 0
    for family, axis, italic in FAMILIES:
        # Google serves one variable file for every weight of some families;
        # collapse those into a single face with a weight range
        seen = {}
        css = get(css_url(family, axis, italic)).decode("utf-8")
        # keep only the latin subset; the site has no other scripts
        chunks = re.split(r"(?=/\*)", css)
        for chunk in chunks:
            if "@font-face" not in chunk:
                continue
            if not re.search(r"/\*\s*latin\s*\*/", chunk):
                continue
            m = re.search(r"url\((https://[^)]+\.woff2)\)", chunk)
            if not m:
                continue
            weight = re.search(r"font-weight:\s*(\d+)", chunk)
            style = re.search(r"font-style:\s*(\w+)", chunk)
            weight = weight.group(1) if weight else "400"
            style = style.group(1) if style else "normal"
            key = (m.group(1), style)
            if key in seen:
                seen[key]["weights"].append(int(weight))
                continue
            seen[key] = {"weights": [int(weight)], "style": style,
                         "url": m.group(1)}
        variable = len({k[0] for k in seen}) < len(seen) or any(
            len(v["weights"]) > 1 for v in seen.values())
        for (url, style), info in seen.items():
            ws = sorted(info["weights"])
            suffix = "-italic" if style == "italic" else ""
            name = "%s%s.woff2" % (family.replace(" ", ""), suffix) \
                if len(ws) > 1 else "%s-%d%s.woff2" % (
                    family.replace(" ", ""), ws[0], suffix)
            dest = os.path.join(OUT, name)
            if not os.path.exists(dest):
                open(dest, "wb").write(get(url))
            files += 1
            wspec = "%d %d" % (ws[0], ws[-1]) if len(ws) > 1 else str(ws[0])
            blocks.append(
                "@font-face {\n"
                "  font-family: '%s';\n"
                "  font-style: %s;\n"
                "  font-weight: %s;\n"
                "  font-display: swap;\n"
                "  src: url('%s') format('woff2');\n"
                "}" % (family, style, wspec, name))
        print("  %s ok" % family)

    header = ("/* Self-hosted webfonts. Regenerate with tools/fetch-fonts.py. */\n\n")
    with open(os.path.join(OUT, "fonts.css"), "w") as f:
        f.write(header + "\n\n".join(blocks) + "\n")
    print("%d faces -> assets/fonts/fonts.css" % files)


if __name__ == "__main__":
    sys.exit(main())
