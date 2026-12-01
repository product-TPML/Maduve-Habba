"""Local preview: serves this folder and proxies the Quintype API.

The API sends no CORS headers, so a browser can only call it from prajavani.net.
Run:  python serve.py   then open http://localhost:8090
Not for production.
"""
import functools
import http.server
import os
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
API_PREFIX = "/maduvehabba/api/v1/collections/"
UPSTREAM = "https://www.prajavani.net"


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if not self.path.startswith(API_PREFIX):
            return super().do_GET()
        request = urllib.request.Request(UPSTREAM + self.path, headers={"User-Agent": "Mozilla/5.0"})
        try:
            with urllib.request.urlopen(request, timeout=15) as upstream:
                status, body = upstream.status, upstream.read()
        except urllib.error.HTTPError as error:
            status, body = error.code, error.read()
        except OSError as error:
            return self.send_error(502, f"API not reachable: {error}")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
    handler = functools.partial(Handler, directory=ROOT)
    print(f"Maduve Habba preview: http://localhost:{port}")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
