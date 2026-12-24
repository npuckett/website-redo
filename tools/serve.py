"""Serves dist/ for local viewing: python3 tools/serve.py [port]

Same as `python3 -m http.server`, but with a longer connection queue. The
default of 5 drops requests on pages with many images.
"""
import functools
import http.server
import pathlib
import sys

DIST = pathlib.Path(__file__).resolve().parent.parent / 'dist'


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(DIST))
print(f'serving dist/ at http://localhost:{port}', flush=True)
with Server(('', port), handler) as server:
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
