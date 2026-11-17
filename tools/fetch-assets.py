#!/usr/bin/env python3
"""
Pulls every asset listed in content/assets.json down from the Carbonmade CDN.

Images are fetched straight from the CDN. HLS videos carry audio and video as
separate renditions, so those are muxed into a single MP4 with ffmpeg.
Existing files are skipped, so this is safe to re-run.

Run:  python3 tools/fetch-assets.py [--force]
"""
import json
import os
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORCE = "--force" in sys.argv
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                  "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
    "Accept": "image/webp,image/apng,image/*,*/*;q=0.8",
    "Referer": "https://puckettrand.com/",
}


def out_path(rel):
    return os.path.join(ROOT, rel)


def download(url, dest, tries=3):
    tmp = dest + ".part"
    headers = dict(HEADERS)
    if not dest.endswith(".webp"):
        headers["Accept"] = "image/apng,image/*,*/*;q=0.8"
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=120) as r, open(tmp, "wb") as f:
                while True:
                    chunk = r.read(1 << 16)
                    if not chunk:
                        break
                    f.write(chunk)
            if os.path.getsize(tmp) == 0:
                raise IOError("empty response")
            os.replace(tmp, dest)
            return True
        except Exception as e:
            err = e
    if os.path.exists(tmp):
        os.remove(tmp)
    print("  FAIL %s (%s)" % (os.path.relpath(dest, ROOT), err), file=sys.stderr)
    return False


def mux_hls(url, dest):
    """HLS master playlists list audio and video separately; let ffmpeg join them."""
    tmp = dest + ".part.mp4"
    cmd = ["ffmpeg", "-nostdin", "-loglevel", "error", "-y",
           "-i", url, "-c", "copy", "-movflags", "+faststart", tmp]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode == 0 and os.path.exists(tmp) and os.path.getsize(tmp) > 0:
        os.replace(tmp, dest)
        return True
    if os.path.exists(tmp):
        os.remove(tmp)
    print("  FAIL %s (%s)" % (os.path.relpath(dest, ROOT),
                              (r.stderr or "").strip()[:200]), file=sys.stderr)
    return False


def fetch(asset):
    dest = out_path(asset["path"])
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if not FORCE and os.path.exists(dest) and os.path.getsize(dest) > 0:
        return True
    if "m3u8" in asset["url"]:
        return mux_hls(asset["url"], dest)
    return download(asset["url"], dest)


def main():
    with open(os.path.join(ROOT, "content", "assets.json")) as f:
        assets = json.load(f)
    images = [a for a in assets if a["path"].startswith("assets/img")]
    videos = [a for a in assets if a["path"].startswith("assets/video")]

    print("==> %d images" % len(images))
    with ThreadPoolExecutor(max_workers=8) as pool:
        ok_i = sum(pool.map(fetch, images))

    # ffmpeg is already multi-threaded, so keep video concurrency low
    print("==> %d videos" % len(videos))
    with ThreadPoolExecutor(max_workers=3) as pool:
        ok_v = sum(pool.map(fetch, videos))

    print("\nimages %d/%d   videos %d/%d" % (ok_i, len(images), ok_v, len(videos)))
    total = sum(os.path.getsize(os.path.join(dp, f))
                for dp, _, fs in os.walk(out_path("assets")) for f in fs)
    print("assets on disk: %.1f MB" % (total / 1e6))
    return 0 if ok_i == len(images) and ok_v == len(videos) else 1


if __name__ == "__main__":
    sys.exit(main())
