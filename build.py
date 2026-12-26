#!/usr/bin/env python3
"""Build the installable app: src/ -> docs/ (served by GitHub Pages). No dependencies."""
import hashlib, json, pathlib, re, shutil
root = pathlib.Path(__file__).parent; src, out = root / 'src', root / 'docs'
shutil.rmtree(out, ignore_errors=True); out.mkdir()
h = (src / 'index.html').read_text('utf8')
def sub(pat, new):
    global h
    h, n = re.subn(pat, lambda m: new, h); assert n == 1, pat
sub(r'<meta name="claude:search"[^>]*>\n', '')
sub(r'<p style="margin-top:12px"><claude-share></claude-share></p>\n', '')
faces = ''
for f in sorted((src / 'fonts').glob('*.woff2')):
    fam, script, w = re.match(r'(.+)-(latin|korean)-(\d+)$', f.stem).groups()
    # latin and korean cuts become separate families, listed one after the other in the CSS
    faces += f"@font-face{{font-family:'{ {'do-hyeon': 'Do Hyeon', 'gothic-a1': 'Gothic A1'}[fam]}{' K' if script == 'korean' else ''}';font-weight:{w};font-display:swap;src:url(fonts/{f.name}) format('woff2')}}\n"
sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n', '''<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="description" content="A swipeable feed for learning tourist Korean, with audio. Works offline.">
<meta name="theme-color" media="(prefers-color-scheme:light)" content="#ffffff"><meta name="theme-color" media="(prefers-color-scheme:dark)" content="#15110f">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="icon" href="icon-192.png">
<style>
''' + faces + '''#upd{position:fixed;left:16px;right:16px;bottom:calc(72px + env(safe-area-inset-bottom));max-width:520px;margin:auto;z-index:8;background:var(--ink);color:var(--bg);border-radius:16px;padding:10px 10px 10px 16px;display:flex;align-items:center;gap:12px}#upd span{flex:1}#upd button{background:var(--red);color:var(--on);border-radius:99px;padding:0 16px;font-weight:600}
</style>
''')
h = h.replace("'Do Hyeon','Gothic A1',", "'Do Hyeon','Do Hyeon K','Gothic A1','Gothic A1 K',").replace("'Gothic A1','Apple", "'Gothic A1','Gothic A1 K','Apple")
sub(r'<script src="read.js"></script>', '<script src="read.js"></script><script src="pwa.js"></script>')
(out / 'index.html').write_text(h, 'utf8')
for f in ['app.js', 'art.js', 'data.js', 'course.js', 'read.js', 'pwa.js', 'audio.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']: shutil.copy(src / f, out / f)
(out / 'art.js').write_text((src / 'art.js').read_text('utf8').replace('font-family="Do Hyeon"', 'font-family="Do Hyeon, Do Hyeon K"'), 'utf8')
shutil.copytree(src / 'fonts', out / 'fonts'); (out / '.nojekyll').touch()
files = sorted(p for p in out.rglob('*') if p.is_file() and p.suffix != '.txt' and p.name != '.nojekyll')
v = hashlib.sha256(b''.join(p.relative_to(out).as_posix().encode() + p.read_bytes() for p in files)).hexdigest()[:12]
sw = (src / 'sw.template.js').read_text('utf8').replace("'__VERSION__'", f"'{v}'").replace('__FILES__', json.dumps(['./'] + ['./' + p.relative_to(out).as_posix() for p in files]))
(out / 'sw.js').write_text(sw, 'utf8')
print('built docs/', v, len(files), 'files', sum(p.stat().st_size for p in files) // 1024, 'KB')
