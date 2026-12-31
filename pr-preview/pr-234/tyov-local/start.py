#!/usr/bin/env python3
"""Start the Thousand Year Old Vampire journal on this computer.

    python3 start.py              build the book data if needed, then serve and open the app
    python3 start.py --rebuild    rebuild the book data from ~/Downloads first
    python3 start.py --rebuild --from /some/folder   ... from another folder
    python3 start.py --port 9000 --no-browser

The server listens on 127.0.0.1 only; nothing is reachable from other machines.
"""
import http.server
import json
import os
import subprocess
import sys
import threading
import venv
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
VENV = ROOT / ".venv"
VPY = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def has_pymupdf(py):
    return subprocess.run([str(py), "-c", "import pymupdf"], capture_output=True).returncode == 0 or \
        subprocess.run([str(py), "-c", "import fitz"], capture_output=True).returncode == 0


def build_python():
    """A Python that has PyMuPDF: this one if it already does, else a private .venv."""
    if has_pymupdf(sys.executable):
        return sys.executable
    if not VPY.exists():
        print("Setting up a private Python environment in .venv (first run only) ...")
        venv.EnvBuilder(with_pip=True).create(VENV)
    if not has_pymupdf(VPY):
        print("Installing PyMuPDF into .venv ...")
        subprocess.check_call([str(VPY), "-m", "pip", "install", "--quiet", "pymupdf"])
    return str(VPY)


def build(extra):
    cmd = [build_python(), "-I", str(ROOT / "tools" / "build_book.py")] + extra
    subprocess.check_call(cmd)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def translate_path(self, path):
        # serve only the app and data folders (after resolving any "..")
        full = Path(super().translate_path(path)).resolve()
        if not any(full == d or d in full.parents for d in (ROOT / "app", DATA)):
            return str(ROOT / "app" / "__not_served__")
        return str(full)

    def do_GET(self):
        if self.path.split("?")[0] == "/data/overrides.json" and not (DATA / "overrides.json").exists():
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"{}")
            return
        if self.path in ("/", "/app"):
            self.send_response(302)
            self.send_header("Location", "/app/")
            self.end_headers()
            return
        super().do_GET()

    def end_headers(self):
        if self.path.startswith("/data/book.json") or self.path.startswith("/data/overrides.json"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        # The app saves your page-match corrections here (data/overrides.json).
        if self.path != "/api/overrides":
            self.send_error(404)
            return
        n = int(self.headers.get("Content-Length") or 0)
        if n > 1_000_000:
            self.send_error(413)
            return
        try:
            body = json.loads(self.rfile.read(n))
            assert isinstance(body, dict)
            clean = {str(k)[:40]: [int(x) for x in v][:6] for k, v in body.items()}
        except Exception:
            self.send_error(400)
            return
        DATA.mkdir(exist_ok=True)
        (DATA / "overrides.json").write_text(json.dumps(clean, indent=1))
        self.send_response(204)
        self.end_headers()

    def log_message(self, fmt, *args):
        pass  # keep the terminal quiet

    def log_error(self, fmt, *args):
        super().log_message(fmt, *args)


def main():
    args = sys.argv[1:]
    port, browser, rebuild, extra = 8765, True, False, []
    i = 0
    while i < len(args):
        a = args[i]
        if a == "--port":
            port = int(args[i + 1]); i += 1
        elif a == "--no-browser":
            browser = False
        elif a == "--rebuild":
            rebuild = True
        elif a in ("-h", "--help"):
            print(__doc__); return
        else:
            extra.append(a)
        i += 1

    if rebuild or extra or not (DATA / "book.json").exists():
        build(extra)

    url = f"http://127.0.0.1:{port}/app/"
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"\nThousand Year Old Vampire is running at {url}  (Ctrl+C to stop)")
    if browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
