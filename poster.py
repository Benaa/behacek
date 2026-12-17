"""Rebuild the printable A4 poster with Python, qrcode and reportlab."""
import os
from pathlib import Path
import qrcode
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

url = 'https://benaa.github.io/behacek/'
dest = Path(__file__).with_name('docs') / 'behacek-qr.pdf'
dest.parent.mkdir(exist_ok=True)
fonts = Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts'
for key, name, alt in [('Bold','segoeuib.ttf','DejaVuSans-Bold.ttf'), ('Normal','segoeui.ttf','DejaVuSans.ttf')]:
    path = fonts / name
    pdfmetrics.registerFont(TTFont(key, str(path if path.exists() else Path('/usr/share/fonts/truetype/dejavu') / alt)))

qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=0)
qr.add_data(url, optimize=0)
qr.make(fit=True)
matrix = qr.get_matrix()
pdf = canvas.Canvas(str(dest), pagesize=A4, invariant=True)
pdf.setTitle('Běháček – zápis kontrol a průběžné výsledky')
pdf.setAuthor('Běháček')
ink, orange = '#12392f', '#fa541b'
pdf.scale(mm, mm)
def label(text, y, size, weight='Bold', color=ink, x=105):
    pdf.setFillColor(HexColor(color))
    pdf.setFont(weight,size/mm)
    pdf.drawCentredString(x,y,text)

def polygon(points,color):
    path=pdf.beginPath()
    path.moveTo(*points[0])
    for xy in points[1:]:
        path.lineTo(*xy)
    path.close()
    pdf.setFillColor(HexColor(color))
    pdf.drawPath(path,stroke=0,fill=1)

# The same two-panel orienteering flag as in the header.
title_size=72
title_width=pdfmetrics.stringWidth('Běháček','Bold',title_size)/mm
pdf.saveState()
pdf.translate((210-title_width-32)/2,258)
pdf.scale(.72,.72)
polygon([(0,32),(18,27),(36,32),(36,6),(18,0),(0,6)],orange)
polygon([(2,29.3),(17,25),(2,8)],'#ffffff')
polygon([(19,2.5),(19,24),(34,8)],'#ffffff')
pdf.restoreState()
label('Běháček',261,title_size,x=121)

# Vector runs with a clear, white margin of at least four modules.
n=len(matrix)
pitch=145/n
left,bottom=32.5,79
pdf.setFillColorRGB(0,0,0)
for row,line in enumerate(matrix):
    start=None
    for col,dark in enumerate(line+[False]):
        if dark and start is None:
            start=col
        if not dark and start is not None:
            pdf.rect(left+start*pitch,bottom+(n-row-1)*pitch,(col-start)*pitch,pitch,stroke=0,fill=1)
            start=None
pdf.setStrokeColor(HexColor(orange))
pdf.setLineWidth(1.45)
pdf.setLineCap(1)
for x,sx in [(11,1),(199,-1)]:
    for y,sy in [(58,1),(245,-1)]:
        pdf.lines([(x,y,x+sx*10,y),(x,y,x,y+sy*10)])
pdf.linkURL(url,(left,bottom,left+145,bottom+145),relative=1,thickness=0)
label('Zapisování navštívených kontrol,',41,29)
label('průběžné výsledky',28,29)
label('benaa.github.io/behacek',12,16,'Normal')
pdf.linkURL(url,(54,10,156,19),relative=1,thickness=0)
pdf.showPage()
pdf.save()
print(dest,n,'modules')
