"""Builds The-Fells.html: index.html with every script and image inlined, so it opens
offline from a single file (or can be attached to a coding assistant in one piece).
Run from the repo root:  python3 tools/bundle.py"""
import base64,re,pathlib
root=pathlib.Path(__file__).resolve().parent.parent
html=(root/'index.html').read_text()
def script(m):
    return '<script>\n// ===== '+m.group(1)+'.js =====\n'+(root/'js'/(m.group(1)+'.js')).read_text()+'</script>'
html=re.sub(r'<script src="js/(\w+)\.js(?:\?v=[\w.]*)?"></script>',script,html)
def image(m):
    p=root/m.group(1)
    return 'data:image/jpeg;base64,'+base64.b64encode(p.read_bytes()).decode()
html=re.sub(r'(img/[\w-]+\.jpg)',image,html)
# Fonts, icons and sounds from Outdoor Boys, wherever they're named.
MIME={'otf':'font/otf','png':'image/png','mp3':'audio/mpeg'}
def asset(m):
    p=root/m.group(1)
    return 'data:'+MIME[p.suffix[1:]]+';base64,'+base64.b64encode(p.read_bytes()).decode()
html=re.sub(r'((?:fonts|icons|sounds)/[\w/-]+\.(?:otf|png|mp3))',asset,html)
(root/'The-Fells.html').write_text(html)
print('wrote The-Fells.html',len(html)//1024,'KB')
