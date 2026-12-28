#!/usr/bin/env python3
"""
RentFlow build script.

Turns the small files in src/ back into the single, self-contained HTML file
that gets deployed.  No dependencies - plain Python 3.

    python3 build.py                 -> dist/RentFlow.html   (the whole app)
    python3 build.py --page portal   -> dist/portal.html     (landlord / caretaker / tenant portal on its own)
    python3 build.py --page reslate  -> dist/reslate.html    (Reslate caretaker + tenant screens, agency-app copy)
    python3 build.py --page reslate-portal -> dist/reslate-portal.html  (the same screens, portal copy)
    python3 build.py --all           -> all four

How it works
------------
src/pages/<page>.manifest lists, in order, every piece of that page:

    html          <file>                 a chunk of ordinary markup
    ws            "<text>"               unusual whitespace between two tags (a plain line break is automatic)
    style         <attrs> <file> [+ ..]  a <style> tag filled from one or more .css files
    script        <attrs> <file> [+ ..]  a <script> tag filled from one or more .js files
    style-inline / script-inline         same, but with no line break after the opening tag

ORDER MATTERS: later CSS overrides earlier CSS, and later scripts wrap earlier ones.
Files that make up one tag are glued together, so a split file behaves exactly like the original.

Pages that are embedded inside others are built first and spliced in where a placeholder sits:
    {{base64:reslate}}          -> the reslate page, base64 encoded       (inside the app's rs-portals script)
    {{base64:reslate-portal}}   -> the portal's copy of reslate            (inside the portal's rs-portals script)
    {{gzip-base64:portal}}      -> the portal page, gzip + base64 encoded  (inside the app, id="rfPortalSrc")
"""
import argparse, ast, base64, gzip, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')
PAGES = ('reslate', 'reslate-portal', 'portal', 'app')   # nested pages first, so the pages that embed them are never stale
OUTPUT_NAME = {'app': 'RentFlow.html', 'portal': 'portal.html', 'reslate': 'reslate.html', 'reslate-portal': 'reslate-portal.html'}
PLACEHOLDER = re.compile(r'\{\{(base64|gzip-base64):([a-z0-9_-]+)\}\}')

_cache = {}

# ---- app / portal switches inside one file -----------------------------------------------------
# Where the agency app and the portal differ, a file holds both versions side by side:
#     //#if app          (CSS:  /*#if app*/     HTML:  <!--#if app-->)
#     ...only the agency app gets these lines...
#     //#else
#     ...only the portal gets these lines...
#     //#endif
# "#if portal" with no "#else" is also fine. The marker lines never reach the built file.
DIRECTIVE = re.compile(r'^[ \t]*(?://|/\*|<!--)#(if app|if portal|else|endif)[ \t]*(?:\*/|-->)?[ \t]*\n?$')


def target_of(page):
    return 'portal' if page in ('portal', 'reslate-portal') else 'app'


def apply_switches(text, target, name):
    if '#if ' not in text:
        return text
    out, keep, depth, want = [], True, 0, None
    for line in text.splitlines(True):
        m = DIRECTIVE.match(line)
        if not m:
            if keep:
                out.append(line)
            continue
        d = m.group(1)
        if d.startswith('if '):
            if depth:
                raise SystemExit('%s: nested #if is not supported' % name)
            depth, want = 1, d[3:]
            keep = (want == target)
        elif d == 'else':
            keep = (want != target)
        else:
            depth, keep = 0, True
    if depth:
        raise SystemExit('%s: #if without #endif' % name)
    return ''.join(out)


def read(rel):
    with open(os.path.join(SRC, rel), encoding='utf-8', newline='') as f:
        return f.read()


def parse_attrs(token):
    if token == '-':
        return ''
    return ''.join(' %s="%s"' % tuple(p.split('=', 1)) for p in token.split(','))


def parse_manifest(page):
    """Yield (kind, attrs, [files]) / ('html', None, [file]) / ('ws', text, None)."""
    entries = []
    for raw in read('pages/%s.manifest' % page).split('\n'):
        line = raw.rstrip()
        if not line or line.lstrip().startswith('#'):
            continue
        if line[0].isspace():                       # continuation:  + more/files.css
            entries[-1][2].append(line.strip().lstrip('+').strip())
            continue
        kind, rest = line.split(None, 1)
        if kind == 'ws':
            entries.append(['ws', ast.literal_eval(rest), None])     # python-style "\n\n"
        elif kind == 'html':
            entries.append(['html', None, [rest.strip()]])
        else:
            attrs, files = rest.split(None, 1)
            entries.append([kind, parse_attrs(attrs), [files.strip()]])
    return entries


def resolve(text, target='app', name=''):
    text = apply_switches(text, target, name)
    def sub(m):
        mode, name = m.groups()
        data = build_page(name).encode('utf-8')
        if mode == 'gzip-base64':
            data = gzip.compress(data, 9, mtime=0)
        return base64.b64encode(data).decode('ascii')
    return PLACEHOLDER.sub(sub, text)


def build_page(page):
    if page in _cache:
        return _cache[page]
    target = target_of(page)
    out = []
    gap = False            # a tag just closed: a plain line break goes before the next tag unless a "ws" line says otherwise
    for kind, attrs, files in parse_manifest(page):
        if kind == 'ws':
            out.append(attrs); gap = False
        elif kind == 'html':
            out.append(resolve(read(files[0]), target, files[0])); gap = False
        else:
            if gap:
                out.append('\n')
            tag = 'style' if kind.startswith('style') else 'script'
            body = ''.join(resolve(read(f), target, f) for f in files if f != '-')
            lead = '' if kind.endswith('-inline') else '\n'
            out.append('<%s%s>%s%s</%s>' % (tag, attrs, lead, body, tag))
            gap = True
    _cache[page] = ''.join(out)
    return _cache[page]


def main():
    ap = argparse.ArgumentParser(description='Build RentFlow from src/')
    ap.add_argument('--page', choices=PAGES, default='app')
    ap.add_argument('--all', action='store_true', help='build every page')
    args = ap.parse_args()
    os.makedirs(DIST, exist_ok=True)
    for page in (PAGES if args.all else (args.page,)):
        path = os.path.join(DIST, OUTPUT_NAME[page])
        with open(path, 'w', encoding='utf-8', newline='') as f:
            f.write(build_page(page))
        if page == 'app':   # Cloudflare serves dist/index.html at the site root, so keep it identical
            with open(os.path.join(DIST, 'index.html'), 'w', encoding='utf-8', newline='') as f:
                f.write(build_page(page))
        print('built %-22s %7.1f KB' % (os.path.relpath(path, ROOT), os.path.getsize(path) / 1024))


if __name__ == '__main__':
    sys.exit(main())
