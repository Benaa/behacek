"""Serve only the local preview and its printable poster on loopback."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import sys
class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        path=self.path.split('?')[0]
        poster=path=='/behacek-qr.pdf'
        if not poster and path not in ('/','/index.html'):
            self.send_error(404)
            return
        data=Path(__file__).with_name('behacek-qr.pdf' if poster else 'index.html').read_bytes()
        self.send_response(200)
        self.send_header('Content-Type','application/pdf' if poster else 'text/html; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)
ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8765),Page).serve_forever()

