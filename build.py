from pathlib import Path
base=Path(__file__).parent
def join(*files):
    return '\n'.join((base/f).read_text('utf8') for f in files)
page='''<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Běháček</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath fill='%23ff581e' d='M1 1h30v30H1z'/%3E%3Cpath fill='white' d='M2 2H30L2 30Z'/%3E%3C/svg%3E">
<style>'''+join('style.css','responsive.css')+'''</style>
</head>
<body>
<div id="app"></div>
<dialog aria-labelledby="modalTitle"></dialog>
<div id="toast" role="status"></div>
<noscript>Pro zobrazení výsledků zapni JavaScript.</noscript>
<script>'''+join('art.js','app.js','sync.js','photos.js','forms.js')+'''</script>
</body></html>'''
if (base/'data.js').exists():
    (base/'behacek-qr.pdf').write_bytes((base/'docs/behacek-qr.pdf').read_bytes())
    local=page.replace('<script>', '<script>'+join('data.js').replace('</','<\\/')+'\n',1)
    (base/'index.html').write_text(local,encoding='utf8')
public=page.replace('<script>', '<script id="behacek-config">\n'+join('docs/config.js')+'\n</script>\n<script>const initial=[], endpoint=window.BEHACEK_API||"";\n',1)
(base/'docs').mkdir(exist_ok=True)
(base/'docs/index.html').write_text(public,encoding='utf8')

