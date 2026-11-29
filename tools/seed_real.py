import json,os,time,urllib.request,random
from concurrent.futures import ThreadPoolExecutor
K='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpocXpja3B2ZGhyY3Fvd3ZmZ2FsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5ODM1MzQsImV4cCI6MjExMTU1OTUzNH0.4zgh9sy_DY07oCDyAJiXTZo0Frq6b3r6f4JMCBoIroA'
U='https://zhqzckpvdhrcqowvfgal.supabase.co'
def req(path,body,tok=None,method='POST'):
    r=urllib.request.Request(U+path,data=json.dumps(body).encode(),method=method,headers={'apikey':K,'content-type':'application/json','Authorization':'Bearer '+(tok or K)})
    try: return json.load(urllib.request.urlopen(r,timeout=30))
    except urllib.error.HTTPError as e: return {'_err':e.read().decode()[:200]}
    except Exception as e: return {'_err':str(e)}
pw=json.load(open('/downloads/arc/creds.json'))['inventory']['pw']
tok=req('/auth/v1/token?grant_type=password',{'email':'inventory@arcbooks.demo','password':pw})['access_token']
rpc=lambda n,b:req('/rest/v1/rpc/'+n,b,tok)
books=json.load(open('/tmp/books_real.json')); random.Random(7).shuffle(books)
DONE='/tmp/seed_done.json'; done=set(json.load(open(DONE))) if os.path.exists(DONE) else set()
cats=rpc('admin_categories',{}); names=list(dict.fromkeys(b['category'] for b in json.load(open('/tmp/books_real.json'))))
cid={c['name']:c['id'] for c in cats}
old=[c for c in cats if c['name'] not in names]
for n in names:
    if n not in cid:
        if old: c=old.pop(0); rpc('admin_category_save',{'p_id':c['id'],'p_name':n}); cid[n]=c['id']
        else: cid[n]=rpc('admin_category_save',{'p_id':None,'p_name':n})
print('cats',len(cid))
existing=[b['id'] for b in json.load(open('/tmp/books.json'))]
t0=time.time()
def save(i):
    if time.time()-t0>95: return 0
    b=books[i]
    if b['ol'] in done: return 0
    p={k:b[k] for k in ('title','author','description','cover_image','price','isbn','publication_date')}
    p['category_id']=cid[b['category']]
    if i<len(existing): p['id']=existing[i]
    else: p['stock_quantity']=b['stock_quantity']
    r=rpc('admin_save_book',{'p':p})
    if isinstance(r,dict) and '_err' in r:
        if 'ISBN' in r['_err']: p['isbn']=''; r=rpc('admin_save_book',{'p':p})
    if isinstance(r,dict) and '_err' in r: print('ERR',b['title'],r['_err'][:80]); return 0
    done.add(b['ol']); return 1
with ThreadPoolExecutor(8) as ex: n=sum(ex.map(save,range(len(books))))
json.dump(list(done),open(DONE,'w')); print('saved',n,'total done',len(done),'of',len(books))
