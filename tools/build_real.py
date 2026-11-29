import json,glob,re,hashlib,collections
exec(open('/downloads/arc/tools/ol.py').read().split("def get(")[0].split("CATS=")[0])  # imports only
src=open('/downloads/arc/tools/ol.py').read(); ns={}; exec(src[src.index('CATS='):src.index('def get(')],ns); CATS=ns['CATS']
PER=118
def norm(t): return re.sub(r'[^a-z0-9]+',' ',t.lower()).strip()
seen=set(); out=[]
def h(s): return int(hashlib.md5(s.encode()).hexdigest()[:8],16)
bad=re.compile(r'(box set|collection|complete works|volumes?\b|anthology|omnibus|selected|works of|bible|study guide|sparknotes|cliffs|workbook|\bvol\b|essentials|series)',re.I)
for cat in CATS:
    cands={}
    key=cat.replace(' ','_').replace('&','and').replace("'",'')
    for f in glob.glob(f'/tmp/ol/{key}__*.json'):
        for d in json.load(open(f)):
            t=(d.get('title') or '').strip(); a=(d.get('author_name') or [None])[0]
            if not t or not a or not d.get('cover_i') or len(t)>78 or len(a)>60 or bad.search(t): continue
            n=norm(t)
            if n in cands and cands[n]['edition_count']>=d.get('edition_count',0): continue
            cands[n]=d
    for n,d in sorted(cands.items(),key=lambda x:-x[1].get('edition_count',0)):
        if n in seen: continue
        if sum(1 for o in out if o['category']==cat)>=PER: break
        seen.add(n)
        t=d['title'].strip(); a=d['author_name'][0]; y=d.get('first_publish_year')
        fs=(d.get('first_sentence') or [''])[0].strip()
        desc=(f'"{fs[:240].rsplit(" ",1)[0]}..." ' if len(fs)>60 else '')+f'{t} by {a}'+(f', first published in {y}.' if y else '.')+f' Listed under {cat}.'
        isb=[i for i in d.get('isbn',[]) if len(i)==13 and i.isdigit()]
        hs=h(t+a)
        stock=0 if hs%100<7 else (1+hs%5 if hs%100<18 else 6+hs%55)
        out.append(dict(title=t,author=a,category=cat,description=desc,cover_image=f"https://covers.openlibrary.org/b/id/{d['cover_i']}-M.jpg",price=round((70+hs%52*10)/5)*5,stock_quantity=stock,isbn=isb[0] if isb else '',publication_date=f"{y}-01-01" if y and 1000<y<2030 else '',ol=d['key']))
# dedupe isbn
si=set()
for b in out:
    if b['isbn'] in si: b['isbn']=''
    si.add(b['isbn'])
json.dump(out,open('/tmp/books_real.json','w'))
c=collections.Counter(b['category'] for b in out); print(len(out)); print(dict(c))
print(json.dumps(out[0])[:500])
