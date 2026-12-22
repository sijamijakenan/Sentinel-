"""Screenshots with clearly fictional data. Usage: python3 tests/shots.py OUTDIR"""
import json,os,subprocess,sys,time,datetime as D,urllib.request
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=sys.argv[1]; P=3233; B=f'http://localhost:{P}'
subprocess.run(['rm','-rf','/tmp/shots-db']); srv=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','-p',str(P)],cwd=ROOT,env={**os.environ,'PGLITE_DIR':'/tmp/shots-db','SETUP_TOKEN':'test-token-0123456789abcdef','ALLOW_HTTP':'1'},stdout=subprocess.DEVNULL); time.sleep(4)
T=D.date.today(); d=lambda n:(T-D.timedelta(n)).isoformat(); R=[]; r=lambda c,i,x:R.append({'collection':c,'id':i,'data':x,'updatedAt':int(time.time()*1000),'deleted':False})
fx=json.load(open(ROOT+'/tests/fixture-profile.json'))['records'][0]['data']
sched=[('wake','05:00','Wake up','life'),('warm','05:15','Warm-up and mobility','workout'),('pt','05:30','Assigned physical training','workout'),('recover','06:15','Recovery and breakfast','life'),('study','12:00','15-minute study session','study'),('quiz','18:00','Daily quiz','quiz'),('family','19:00','Family time','family'),('prep','20:30','Gear and tomorrow’s plan','prep'),('wind','21:30','Wind down','life')]
r('profile','me',{**fx,'onboarded':True,'programStart':d(35),'trainingTarget':(T+D.timedelta(35)).isoformat(),'equipment':['bike','routes','pullupbar'],'trackers':['Sleep','Hydration','Reading'],'schedule':[dict(zip(('id','time','label','kind'),x)) for x in sched]})
for n,v in [(34,905),(20,862),(6,828)]: r('perf',f'r{n}',{'event':'run15','value':v,'date':d(n),'kind':'test'})
for e,vs in {'pushups1':[18,22,26],'situps1':[28,31,34],'pullups':[1,2,4],'sprint300':[58.1,55.2,53.0],'pushupsMax':[21,25,29]}.items():
    for n,v in zip((33,19,5),vs): r('perf',e+str(n),{'event':e,'value':v,'date':d(n),'kind':'test'})
r('perf','ag',{'event':'agility','value':121.4,'date':d(8),'kind':'test'})
for n in range(36): r('checkin',d(n),{'weight':round(203+n*.18+((n*7)%5-2)*.35,1),'sleep':6.2+((n*3)%5)*.4,'restingHr':58+n//7+(n%3),'energy':3+(n%3)-(n%2),'soreness':1+(n%4),'stress':2+(n%2),'nutrition':3+(n%3)})
for n in range(1,36):
    dd=T-D.timedelta(n)
    if n%7 in(1,2,4,5) and n!=16: r('workout',f'w{n}',{'planId':'x','day':d(n),'title':['Easy run','400 m repeats','Push-up, sit-up and legs','Concept2 aerobic ride'][n%4],'kind':['run','run','strength','bike'][n%4],'plan':{'id':'x','date':d(n),'kind':'run','title':'x','purpose':'','agencies':['all'],'phase':1,'warmup':[],'items':[],'cooldown':[],'minutes':35,'difficulty':3,'notes':[]},'sets':{},'startedAt':0,'finishedAt':int(time.time()*1000)-n*864*10**5,'activeSec':2100,'rpe':5+n%3,'miles':round(1.4+(36-n)*.03,1) if n%4<2 else None,'bikeMin':30 if n%4==3 else None,'completion':1})
    r('orders',d(n),{'done':{k[0]:True for k in sched} if n not in(16,23) else {},**({'exempt':'illness'} if n==23 else {})})
import re
cats={}; 
for f in('ga','core'):
    for l in open(f'{ROOT}/lib/content/bank.{f}.txt'):
        if l[0]!='#' and '|' in l: cats[l.split('|')[1]]=1
i=0
for c in cats:
    for k in range(6): r('answer',f'a{i}',{'qid':'x','ok':(k%6!=0) if c not in('boat','numer') else k%2==0,'cat':c,'tags':[],'at':i,'day':d(2),'quiz':'x'}); i+=1
for l in ['g-role','p-post','g-boatlaw','g-hunting','g-led','r-deduct','e-math','f-usms']: r('lesson',l,{'done':True})
for n in(9,7,5,3,1): r('studylog','s%d'%n,{'day':d(n),'min':22+n,'topic':'x'}); r('quiz','q%d'%n,{'mode':'daily10','title':'Daily 10','qids':[],'order':[],'answers':{},'flags':[],'i':0,'startedAt':0,'elapsed':300,'study':False,'day':d(n),'finishedAt':int(time.time()*1000)-n*864*10**5,'score':9-n//2,'graded':10})
r('event','e1',{'agency':'gadnr','title':'Recruiter call (fictional)','date':(T+D.timedelta(9)).isoformat(),'time':'09:00','kind':'appointment'})
r('agency','gadnr',{'stages':{'applied':{'state':'done'}},'checks':{'age':True,'citizen':True,'postexam':True,'degree':True},'docs':{'dl':True}})
r('story','s1',{'title':'Fictional audit story','tags':['Integrity'],'s':'x','t':'x','a':'x','r':'x'})
with sync_playwright() as p:
    b=p.chromium.launch()
    try:
        q=b.new_context(); 
        x=q.request.post(B+'/api/setup',headers={'Origin':B},data={'token':'test-token-0123456789abcdef','username':'fixture','password':'fixture-pass-123','records':R[:500]}); assert x.ok,x.text(); st=q.storage_state()
        for nm,w,h,s in [('mobile',390,844,2),('desktop',1440,900,1)]:
            c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=s,storage_state=st,has_touch=nm=='mobile',service_workers='block'); g=c.new_page(); g.goto(B); g.wait_for_selector('text=Agency readiness')
            for i,(k,rt) in enumerate([('command','command'),('train','train'),('program','train/plan'),('study','study'),('lesson','study/g-trout'),('exams','study/exams'),('weak-points','study/weak'),('agency','agencies/gadnr'),('fbi-scoring','agencies/fbi/fitness'),('application','agencies/atf/tracker'),('compare','agencies/compare'),('daily-orders','orders'),('recovery','recovery'),('coach','coach'),('analytics','analytics'),('oral-board','interview'),('interview-question','interview/q/whygw/gadnr'),('settings','settings')]):
                g.goto(f'{B}/#/{rt}'); g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/{nm}-{i+1:02d}-{k}.png')
            g.on('dialog',lambda z:z.accept()); g.goto(B+'/#/live/interval'); g.click('text=Warm-up done'); g.click('button:text-is("Start")'); g.wait_for_timeout(2300); g.screenshot(path=f'{OUT}/{nm}-19-live-workout.png'); g.click('text=Discard')
            g.goto(B+'/#/study/species'); g.click('text=/Start ID drill/'); g.wait_for_selector('figure img'); g.wait_for_timeout(300); g.locator('[role=radio]').first.click(); g.wait_for_timeout(200); g.screenshot(path=f'{OUT}/{nm}-20-quiz.png')
    finally: srv.terminate()
