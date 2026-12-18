from pathlib import Path
base=Path(__file__).parent
def join(*files):
    return '\n'.join((base/f).read_text('utf8') for f in files)
local_icon="""<link rel="icon" type="image/svg+xml" sizes="any" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='42.5' fill='none' stroke='%23e50020' stroke-width='13'/%3E%3C/svg%3E">"""
published_icon='<link rel="icon" href="./favicon.ico?v=ring1" type="image/x-icon" sizes="16x16 32x32 48x48">\n'+local_icon
page='''<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Běháček</title>
'''+local_icon+'''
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
public=public.replace(local_icon,published_icon,1)
(base/'docs/index.html').write_text(public,encoding='utf8')

