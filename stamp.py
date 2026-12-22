"""Run before every publish: python3 stamp.py

Phones keep files from GitHub Pages for ten minutes. One old script beside new ones stops the whole page,
so every script, style sheet and photo address carries the same version, made from the files' contents.
"""
import glob, hashlib, re

CODE = ['index.html', 'service.html', 'style.css', 'config.js', *sorted(glob.glob('js/*.js'))]
MARK = re.compile(r'\?v=[0-9a-f]{8}(?![0-9a-f])')   # eight exactly: longer ones belong to other sites' addresses
text = {f: MARK.sub('', open(f, encoding='utf-8').read()) for f in CODE}

h = hashlib.sha256()
for f in CODE:
    h.update(text[f].encode())
for f in sorted(glob.glob('img/**/*.*', recursive=True)):
    h.update(open(f, 'rb').read())
v = '?v=' + h.hexdigest()[:8]

for f, s in text.items():
    if f.endswith('.html'):
        s = re.sub(r'((?:src|href|srcset)=")((?:js/|img/)?[\w-]+\.(?:js|css|webp))"', rf'\g<1>\g<2>{v}"', s)
    elif f.startswith('js/'):
        s = re.sub(r"((?:from|import) ')(\./[\w-]+\.js)'", rf"\g<1>\g<2>{v}'", s)
    open(f, 'w', encoding='utf-8').write(s)
print('version', v[3:])
