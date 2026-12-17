"""Read the original Běháček workbook and check every score before export."""
from pathlib import Path
import openpyxl, json, re
from datetime import datetime

book=openpyxl.load_workbook(Path(__file__).with_name('Běháček.xlsx'),data_only=True)
events=[]
for i,s in enumerate(book.worksheets[:-1]):
    date,_,title=s.title.partition(" ")
    date=datetime.strptime(date,"%d.%m.%Y").date().isoformat()
    title={"Utechvosty":"Útěchvosty","Vlkancice":"Vlkančice","":"Závist"}.get(title,title)
    end=next(c.column for c in s[2] if str(c.value).lower().startswith('bod'))
    rows={int(r[0].value):r[0].row for r in s.rows if isinstance(r[0].value,(float,int))}
    total=[32,34,34,34,35,24][i]
    late=[31,33,33,33,33,None][i]
    runs=[]
    for col in range(2,end):
        get=lambda r,c: s.cell(r,c).value
        hit=[k for k,r in rows.items() if get(r,col)==1]
        assert len(hit)==get(total,col)
        points=sum(end-1-sum(get(rows[k],j) or 0 for j in range(2,end)) for k in hit)
        score=int(get(total,col+end-1))
        deduction=abs(int(get(late,col+end-1) or 0)) if late else 0
        bonus=int(get(34,col+end-1) or 0) if i==4 else 0
        assert points+bonus-deduction==score,(s.title,get(2,col),points,deduction,score)
        minutes=int(re.search(r'\d+',str(get(late,col) or 0))[0]) if i==1 else (None if deduction else 0)
        runs.append(dict(name=get(2,col),hit=hit,minutes=minutes,fixed=deduction,bonus=bonus,note="Náhrobek K. Svobody (+1 bod)" if bonus else ""))
    events.append(dict(id=date,date=date,name=title,controls=list(rows),runs=runs,locked=i!=0))
    print(title,len(runs),len(rows),'OK')
for date,name,winner,note,*_ in book.worksheets[-1].values:
    if isinstance(date,datetime) and not any(e['date']==date.date().isoformat() for e in events):
        key=date.date().isoformat()
        events.append(dict(id=key,date=key,name=name,archive=True,winner=winner if len(winner)<40 else "",note=winner if len(winner)>=40 else (note or ""),locked=True,runs=[],controls=[]))
events.sort(key=lambda e:e['date'],reverse=True)
Path(__file__).with_name('data.js').write_text('const initial = '+json.dumps(events,ensure_ascii=False,indent=1)+';\n',encoding='utf8')

