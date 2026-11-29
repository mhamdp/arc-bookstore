import json,os,sys,time,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
CATS={
 "Literary Fiction":["literary fiction","fiction","contemporary fiction"],
 "Classics":["classic literature","classics","english literature"],
 "Science Fiction":["science fiction","dystopian","space opera"],
 "Fantasy":["fantasy","epic fantasy","magic"],
 "Mystery & Detective":["detective and mystery stories","mystery","crime"],
 "Thriller & Suspense":["thriller","suspense","spy stories"],
 "Romance":["romance","love stories","romantic fiction"],
 "Horror":["horror","ghost stories","gothic fiction"],
 "Historical Fiction":["historical fiction","war stories","historical novels"],
 "Children's Books":["children's stories","juvenile fiction","picture books"],
 "Young Adult":["young adult fiction","teenage fiction","coming of age"],
 "Poetry":["poetry","poems","english poetry"],
 "Plays & Drama":["drama","plays","shakespeare"],
 "History":["history","world history","ancient history"],
 "Biography & Memoir":["biography","autobiography","memoirs"],
 "Philosophy":["philosophy","ethics","metaphysics"],
 "Psychology":["psychology","cognitive psychology","personality"],
 "Science":["science","physics","biology","astronomy"],
 "Technology & Computing":["computer science","programming","technology","artificial intelligence"],
 "Mathematics":["mathematics","statistics","algebra"],
 "Business & Economics":["business","economics","management","finance"],
 "Self-Help":["self-help","personal development","motivation","happiness"],
 "Art & Design":["art","design","photography","architecture"],
 "Cooking":["cooking","cookbooks","food"],
 "Travel":["travel","voyages and travels","adventure"],
 "Religion & Spirituality":["religion","spirituality","islam","philosophy of religion"],
 "Health & Fitness":["health","fitness","nutrition","medicine"],
 "Humor":["humor","satire","comedy"],
}
def get(url):
    for i in range(3):
        try:
            r=urllib.request.Request(url,headers={"User-Agent":"ARC-Bookstore-Demo/1.0 (mhamdp)"})
            return json.load(urllib.request.urlopen(r,timeout=25))
        except Exception as e: time.sleep(1.5)
    return None
def job(a):
    cat,sub,page=a; f=f"/tmp/ol/{cat.replace(' ','_').replace('&','and').replace(chr(39),'')}__{sub.replace(' ','_').replace(chr(39),'')}__{page}.json"
    if os.path.exists(f): return
    q=urllib.parse.urlencode({"q":f'subject:"{sub}" language:eng',"sort":"editions","limit":100,"page":page,"fields":"key,title,author_name,cover_i,first_publish_year,isbn,edition_count,first_sentence"})
    d=get("https://openlibrary.org/search.json?"+q)
    if d is not None: json.dump(d.get("docs",[]),open(f,"w"))
jobs=[(c,s,p) for c,subs in CATS.items() for s in subs for p in (1,2)]
t0=time.time()
with ThreadPoolExecutor(3) as ex:
    for _ in ex.map(lambda a: (job(a) if time.time()-t0<95 else None),jobs): pass
print(len(os.listdir("/tmp/ol")),"of",len(jobs))
