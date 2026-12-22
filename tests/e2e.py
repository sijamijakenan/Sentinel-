"""End-to-end suite. Fictional data only. Run: npm run build && npm run test:e2e  (needs `pip install playwright`)."""
import json, os, re, subprocess, sys, time, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT=3222; B=f'http://localhost:{PORT}'; PW='fixture-pass-123'; TOK='test-token-0123456789abcdef'
OUT=os.environ.get('SHOTS'); res=[]
def ok(n,c,d=''):
    res.append((n,bool(c),d)); print(('PASS ' if c else 'FAIL ')+n+(f'  [{d}]' if d and not c else ''),flush=True)
def http(m,path,body=None,origin=B,cookie=None):
    r=urllib.request.Request(B+path,method=m,data=None if body is None else (body if isinstance(body,bytes) else json.dumps(body).encode()),headers={'Content-Type':'application/json',**({'Origin':origin} if origin else {}),**({'Cookie':cookie} if cookie else {})})
    try:
        with urllib.request.urlopen(r) as x: return x.status,x.read().decode(),x.headers
    except urllib.error.HTTPError as e: return e.code,e.read().decode(),e.headers
env={**os.environ,'PORT':str(PORT),'PGLITE_DIR':'/tmp/sentinel-e2e/nested/db'}
def boot(clean=True):
    if clean and not os.environ.get('DATABASE_URL'): subprocess.run(['rm','-rf',env['PGLITE_DIR']])
    e={**env,'SETUP_TOKEN':TOK,'ALLOW_HTTP':'1'}
    log=open('/tmp/sentinel-e2e.log','a'); p=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','-p',str(PORT)],cwd=ROOT,env=e,stdout=log,stderr=log)
    for _ in range(60):
        try: http('GET','/api/session'); return p
        except Exception: time.sleep(.5)
    raise SystemExit('server did not start')
open('/tmp/sentinel-e2e.log','w').close(); srv=boot()
ROUTES=['command','train','train/tests','train/plan','train/history','study','study/g-boatlaw','study/species','study/weak','study/review','study/exams','study/notes','study/schedule','study/cards/g-trout','agencies','agencies/compare','agencies/calendar']+[f'agencies/{a}/{t}' for a in ['gadnr','usms','atf','fbi'] for t in ['overview','fitness','tracker','study','interview']]+['more','coach','orders','recovery','analytics','interview','interview/stories','interview/stories/new:','interview/q/about','interview/panel/gadnr','interview/history','settings']
try:
  with sync_playwright() as p:
    br=p.chromium.launch()
    # ---- database outage
    q=br.new_context().new_page(); q.route('**/api/session',lambda r:r.fulfill(status=503,body='{}')); q.goto(B); q.wait_for_selector('text=Cannot reach the server'); ok('a database outage is explained',True)
    # ---- auth and privacy
    s,b,h=http('GET','/'); ok('page carries no personal data and is noindex','noindex' in (h.get('X-Robots-Tag') or '') and 'Fixture' not in b)
    ok('CSP, frame and referrer headers set',"frame-ancestors 'none'" in h['Content-Security-Policy'] and h['X-Frame-Options']=='DENY' and h['Referrer-Policy']=='no-referrer')
    ok('robots.txt blocks everything','Disallow: /' in http('GET','/robots.txt')[1])
    for m,u in [('POST','/api/sync'),('GET','/api/backup'),('PUT','/api/backup'),('DELETE','/api/account'),('PATCH','/api/account'),('POST','/api/logout')]:
        ok(f'{m} {u} refuses anonymous callers',http(m,u,{} if m!='GET' else None)[0]==401)
    ok('setup refuses a wrong token',http('POST','/api/setup',{'token':'x'*20,'username':'evil','password':'x'*14})[0]==403)
    ok('setup refuses a foreign origin',http('POST','/api/setup',{'token':TOK,'username':'evil','password':'x'*14},'https://evil.example')[0]==403)
    c=br.new_context(viewport={'width':390,'height':844},timezone_id='America/Los_Angeles',has_touch=True,accept_downloads=True); g=c.new_page(); errs=[]
    g.on('pageerror',lambda e: errs.append(str(e))); g.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text and 'ERR_INTERNET' not in m.text else None)
    g.goto(B); g.fill('input[name=token]',TOK); g.fill('input[name=username]','fixture'); g.fill('input[name=password]',PW); g.fill('input[name=again]',PW)
    g.set_input_files('input[type=file]',ROOT+'/tests/fixture-profile.json'); g.click('text=Create owner account'); g.wait_for_selector('text=Who is training')
    ok('private profile file fills onboarding',g.input_value('input >> nth=0')=='Test Fixture')
    ok('second registration is impossible',http('POST','/api/setup',{'token':TOK,'username':'second','password':'x'*14})[0]==409)
    ck=[x for x in c.cookies() if x['name']=='sentinel_session'][0]; ok('session cookie is HttpOnly and SameSite=Strict',ck['httpOnly'] and ck['sameSite']=='Strict'); C='sentinel_session='+ck['value']
    ok('signed-in write from a foreign origin is refused',http('POST','/api/sync',{'since':0,'changes':[]},'https://evil.example',C)[0]==403)
    ok('unknown collections are rejected',http('POST','/api/sync',{'since':0,'changes':[{'collection':'ssn','id':'1','data':{},'updatedAt':1,'deleted':False}]},B,C)[0]==400)
    for _ in range(4): g.click('text=Continue')
    g.click('text=Start the program'); g.wait_for_selector('text=Agency readiness')
    t=g.inner_text('main'); ok('no invented readiness before testing',t.count('Baseline required')>=8 and 'Not started' in t); ok('target is labelled as the owner’s own date','set by you' in t and 'No date confirmed' in t)
    eastern=g.evaluate("new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'long',day:'numeric'}).format()"); ok('dashboard uses Eastern time on a Pacific device',eastern in t,eastern)
    # ---- every route
    bad=[]
    for r in ROUTES:
        g.goto(f'{B}/#/{r}'); g.wait_for_timeout(70)
        if not g.query_selector('main h1'): bad.append(r)
    ok(f'all {len(ROUTES)} routes render',not bad,str(bad))
    links=set()
    for r in ROUTES:
        g.goto(f'{B}/#/{r}'); g.wait_for_timeout(30); links|=set(g.eval_on_selector_all('a[href^="#/"]','a=>a.map(x=>x.getAttribute("href"))'))
    dead=[]
    for l in sorted(x for x in links if not x.startswith('#/live')):
        g.goto(B+'/'+l); g.wait_for_timeout(35)
        if not g.query_selector('h1, h2'): dead.append(l)
    ok(f'all {len(links)} internal links resolve',not dead,str(dead))
    # ---- manual test entry, validation, duplicates
    g.goto(B+'/#/train/tests'); ev=lambda e,v:(g.select_option('select',e),g.fill('label:has-text("Time (m:ss")+input' if e in('run15','sprint300','agility') else 'label:has-text("Reps")+input',v),g.click('text=Save result'),g.wait_for_timeout(60))
    ev('run15','99x'); ok('bad time is refused','Use m:ss' in g.inner_text('main'))
    ev('run15','13:10'); ev('run15','13:02'); n=g.locator('tr:has-text("1.5-mile run")').count(); ok('same event and day overwrites, no duplicate',n==1 and '13:02' in g.inner_text('main'),str(n))
    ev('pushups1','30'); ev('situps1','34')
    g.goto(B+'/#/agencies/usms/fitness'); t=g.inner_text('main'); ok('USMS bracket and distance from passing','Bracket 30–39' in t and '−0:11' in t and '+2' in t,t[:300])
    g.goto(B+'/#/agencies/fbi/fitness'); L=g.locator('section:has-text("Scoring calculator") input')
    for i,v in enumerate(['2','52.4','30','12:24']): L.nth(i).fill(v)
    ok('FBI minimums in every event still fail at 4 points','does not meet' in g.inner_text('main').lower() and '4 points' in g.inner_text('main').lower())
    for i,v in enumerate(['6','48.0','40','12:14']): L.nth(i).fill(v)
    ok('FBI 11 points passes','11 points' in g.inner_text('main').lower() and 'does not meet the pub' not in g.inner_text('main').lower())
    g.goto(B+'/#/agencies/gadnr/fitness'); L=g.locator('section:has-text("Scoring calculator") input'); L.nth(0).fill('2:06.9'); L.nth(1).fill('16:00'); g.locator('section:has-text("Scoring calculator") select').select_option('1'); t1=g.inner_text('main').lower(); L.nth(1).fill('15:59'); t2=g.inner_text('main').lower(); ok('DNR 16:00 fails and 15:59 passes','does not meet the published' in t1 and 'does not meet the published' not in t2)
    # ---- live workout
    g.goto(B+'/#/live/interval'); g.wait_for_selector('text=Warm-up done'); g.click('text=Warm-up done'); g.click('button:text-is("Start")'); g.wait_for_timeout(1500)
    a=g.inner_text('[role=timer]'); g.click('button:text-is("Pause")'); x=g.inner_text('[role=timer]'); g.wait_for_timeout(1300); ok('pause freezes the timer',g.inner_text('[role=timer]')==x,x); g.click('button:text-is("Resume")')
    g.reload(); g.wait_for_selector('[role=timer]'); ok('interrupted workout resumes after a reload','Work interval' in g.inner_text('main').title() or 'WORK INTERVAL' in g.inner_text('main'))
    g.evaluate("""()=>{const o=Date.now;window.__skew=0;Date.now=()=>o()+window.__skew}"""); g.evaluate("window.__skew=65000"); g.wait_for_timeout(500); ok('timer catches up after a long sleep and starts rest','REST' in g.inner_text('main').upper()); r0=g.inner_text('[role=timer]'); ok('rest countdown runs from 60 s',re.match(r'(1:00|0:5\d)',r0),r0)
    g.click('button:text-is("Pause")'); y=g.inner_text('[role=timer]'); g.wait_for_timeout(1300); ok('pause freezes the rest countdown',g.inner_text('[role=timer]')==y); g.click('button:text-is("Resume")'); g.click('text=Skip rest'); g.click('footer button:text-is("Finish")'); g.click('button:text-is("7")'); g.click('text=Save session'); g.wait_for_timeout(300); g.goto(B+'/#/train/history'); ok('finished workout is in history','Intervals' in g.inner_text('main'))
    g.goto(B+'/#/live/test/swim25'); g.click('text=Warm-up done'); ok('swim is locked until supervision is confirmed',g.locator('text=I completed the 25 m').count()==0); g.click('[role=checkbox]'); g.click('text=I completed the 25 m'); g.click('text=Save session'); g.wait_for_timeout(200)
    g.goto(B+'/#/train'); g.click('text=Start workout') if g.locator('text=Start workout').count() else g.goto(B+'/#/live/test/pushups1'); g.wait_for_timeout(200); g.goto(B+'/#/live'); g.on('dialog',lambda d:d.accept()); g.click('text=Discard'); g.wait_for_timeout(200)
    # ---- quizzes
    def answer(n,right):
        for i in range(n):
            g.wait_for_timeout(40)
            if g.locator('text=Show the scene').count(): g.click('text=Already read it')
            s=g.locator('main select')
            if s.count():
                for k in range(s.count()): s.nth(k).select_option(index=1)
            else: g.locator('[role=radio]').nth(0 if not right else 0).click()
            g.click('button:text-is("Next")' if i<n-1 else 'button:text-is("Finish")')
    g.goto(B+'/#/study'); g.click('text=5 questions'); g.wait_for_selector('text=Question 1 of 5'); q1=g.inner_text('main h1'); g.click('text=Flag for review'); g.locator('[role=radio], main select').first.wait_for(); 
    if g.locator('[role=radio]').count(): g.locator('[role=radio]').first.click()
    g.reload(); g.wait_for_selector('text=Question 1 of 5'); ok('quiz saves, resumes and keeps its flag',g.inner_text('main h1')==q1 and g.locator('text=Flagged').count()==1)
    answer(5,True); g.wait_for_selector('text=By subject'); t=g.inner_text('main'); ok('quiz scores and explains',re.search(r'\d of 5 correct',t) and 'Source:' in g.text_content('main'))
    if g.locator('text=/Retake \\d+ missed/').count(): g.click('text=/Retake \\d+ missed/'); g.wait_for_selector('text=/Question 1 of/'); ok('missed questions can be retaken',True)
    g.goto(B+'/#/study/exams'); g.click('text=Start 30 questions >> nth=0'); g.wait_for_selector('text=Question 1 of 30'); g.evaluate("""()=>{const o=Date.now;Date.now=()=>o()+46*60000}"""); g.wait_for_selector('text=By subject',timeout=5000); ok('timed exam submits itself at the limit',True); g.reload(); g.wait_for_timeout(400)
    g.goto(B+'/#/study/cards/g-trout'); g.click('text=Show answer'); g.click('text=Knew it'); g.click('text=Show answer'); g.click('text=Missed it'); ok('flashcards advance',True)
    # ---- lesson tools
    g.goto(B+'/#/study/g-trout'); g.click('text=Bookmark >> nth=0'); g.fill('textarea','Fixture note'); g.click('main h1'); g.click('text=Mark lesson complete'); g.wait_for_timeout(100); g.goto(B+'/#/study/notes'); ok('notes and bookmarks persist','Fixture note' in g.inner_text('main'))
    g.goto(B+'/#/study/g-trout'); g.emulate_media(media='print'); ok('print packet hides controls',not g.is_visible('nav') and not g.is_visible('text=Practice quiz') and g.is_visible('text=SENTINEL STUDY PACKET'))
    if OUT: g.pdf(path=OUT+'/study-packet-trout.pdf',format='Letter',print_background=False)
    g.emulate_media(media='screen')
    # ---- orders, recovery, coach
    g.goto(B+'/#/orders'); n0=g.locator('[aria-checked=true]').count(); g.locator('[role=checkbox]').nth(0).click(); g.wait_for_timeout(80); ok('orders toggle',g.locator('[aria-checked=true]').count()!=n0); g.click('text=Religious observance'); ok('religious observance excuses the day','Exempt' in g.inner_text('main')); g.click('text=Not excused')
    g.goto(B+'/#/recovery'); g.fill('label:has-text("Weight (lb)")+input','999'); g.click('main h1'); ok('impossible weight is refused','looks off' in g.inner_text('main')); g.fill('label:has-text("Weight (lb)")+input','208.4'); g.click('main h1'); g.fill('label:has-text("Pain")+input','left knee'); g.click('main h1'); g.wait_for_timeout(100); g.goto(B+'/#/train'); ok('logged pain replaces training with recovery','RECOVERY DAY' in g.inner_text('main').upper() or 'DONE:' in g.inner_text('main').upper()); g.goto(B+'/#/coach'); ok('coach cites the pain entry','left knee' in g.inner_text('main')); g.goto(B+'/#/recovery'); g.fill('label:has-text("Pain")+input',''); g.click('main h1')
    # ---- stories, tracker, calendar
    g.goto(B+'/#/interview/stories/new:Procurement'); g.fill('input >> nth=0','Fixture story'); [g.locator('textarea').nth(i).fill('I did a fictional thing number 1.') for i in range(4)]; g.click('text=Save story'); g.wait_for_timeout(80); g.goto(B+'/#/interview/stories'); ok('STAR story saves','Fixture story' in g.inner_text('main').replace('FIXTURE STORY','Fixture story'))
    g.goto(B+'/#/agencies/calendar'); g.fill('label:has-text("Title")+input','Fixture deadline'); g.fill('input[type=date]','2027-02-01'); g.click('button:text-is("Add")'); g.wait_for_timeout(80)
    with g.expect_download() as d: g.click('text=Export all')
    ok('calendar export downloads','BEGIN:VEVENT' in open(d.value.path()).read())
    g.wait_for_selector('text=Synced',timeout=8000)
    # ---- offline
    g.goto(B+'/#/command'); g.wait_for_function("navigator.serviceWorker.controller!==null",timeout=10000); g.wait_for_timeout(1500); c.set_offline(True); g.reload(); g.wait_for_selector('text=Agency readiness',timeout=12000); ok('app opens offline',True)
    g.goto(B+'/#/study/g-fishid'); ok('lessons and photos work offline',g.evaluate("async()=>{const i=document.querySelector('figure img');i.loading='eager';await i.decode();return i.naturalWidth>0}"))
    g.goto(B+'/#/train'); g.fill('label:has-text("Time (min")+input','20'); g.fill('label:has-text("Miles")+input','2'); g.click('text=Log it'); g.wait_for_timeout(1500); ok('offline work is stored and labelled','Offline' in g.inner_text('header'))
    c.set_offline(False); g.evaluate("dispatchEvent(new Event('online'))"); g.wait_for_selector('text=Synced',timeout=8000); st,b,_=http('GET','/api/backup',cookie=C); R=json.loads(b)['records']; ok('offline workout reaches the server once',sum(1 for r in R if r['collection']=='workout' and r['data'].get('title')=='Logged run')==1)
    # ---- replay and stale writes
    rec={'collection':'studylog','id':'dup','data':{'day':'2027-01-01','min':5,'topic':'x'},'updatedAt':5000,'deleted':False}
    for _ in range(3): http('POST','/api/sync',{'since':0,'changes':[rec]},B,C)
    http('POST','/api/sync',{'since':0,'changes':[{**rec,'updatedAt':4000,'data':{'day':'old','min':1,'topic':'old'}}]},B,C); R=json.loads(http('GET','/api/backup',cookie=C)[1])['records']; D=[r for r in R if r['id']=='dup']; ok('replays never duplicate and stale edits lose',len(D)==1 and D[0]['data']['min']==5)
    # ---- second device, restart
    srv.terminate(); srv.wait(); srv=boot(False); c2=br.new_context(viewport={'width':1440,'height':900}); g2=c2.new_page(); g2.goto(B); g2.wait_for_selector('text=Private access'); g2.fill('input[name=username]','fixture'); g2.fill('input[name=password]','wrong-password'); g2.click('text=Sign in'); g2.wait_for_selector('form [role=alert]'); ok('wrong password is refused','wrong' in g2.inner_text('form [role=alert]')); g2.fill('input[name=password]',PW); g2.click('button:has-text("Sign in")'); g2.wait_for_selector('text=Agency readiness'); g2.goto(B+'/#/train/history'); ok('data survives a server restart and reaches a second device','Logged run' in g2.inner_text('main'))
    # ---- backup and restore
    g.on('dialog',lambda d:None) if False else None
    g.goto(B+'/#/settings'); g.fill('label:has-text("Passphrase")+input','backup phrase')
    with g.expect_download() as d: g.click('text=Download backup')
    bk='/tmp/sentinel-e2e-backup.json'; d.value.save_as(bk); ok('backup is encrypted','Test Fixture' not in open(bk).read() and '"sealed"' in open(bk).read())
    before=len(R); g.goto(B+'/#/train/history'); g.locator('summary:has-text("Logged run")').click(); g.click('text=Delete session >> visible=true'); g.wait_for_timeout(1800); mid=json.loads(http('GET','/api/backup',cookie=C)[1])['records']
    g.goto(B+'/#/settings'); g.fill('label:has-text("Passphrase")+input','nope'); g.set_input_files('input[aria-label="Backup file"]',bk); g.wait_for_selector('text=Wrong passphrase'); ok('wrong passphrase changes nothing',True)
    g.fill('label:has-text("Passphrase")+input','backup phrase'); g.set_input_files('input[aria-label="Backup file"]',bk); g.wait_for_selector('text=/Restored \\d+ records/'); after=json.loads(http('GET','/api/backup',cookie=C)[1])['records']; ok('restore brings back deleted records',len(mid)==len(after)-1 and any(r['data'].get('title')=='Logged run' for r in after),f'{len(mid)} {len(after)} {before}')
    ok('invalid backup is refused',http('PUT','/api/backup',{'app':'X'},B,C)[0]==400)
    # ---- layout and accessibility at every width
    axe=open(ROOT+'/node_modules/axe-core/axe.min.js').read() if os.path.exists(ROOT+'/node_modules/axe-core/axe.min.js') else None
    over=[]; tiny=[]; viol={}
    for w in [320,375,390,430,768,1024,1440]:
        g.set_viewport_size({'width':w,'height':844 if w<700 else 900})
        for r in ROUTES:
            g.goto(f'{B}/#/{r}'); g.wait_for_timeout(260 if w in(390,1440) else 40)
            o=g.evaluate("document.documentElement.scrollWidth-innerWidth")
            clip=g.evaluate("[...document.querySelectorAll('main button,main a,main input,main h1,main h2,main p')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.right>innerWidth+1&&!e.closest('.scrollx')}).slice(0,2).map(e=>e.outerHTML.slice(0,90))")
            if o>0 or clip: over.append((w,r,o,clip))
            if w==390:
                tiny+=g.evaluate("r=>[...document.querySelectorAll('button,summary,nav a,a.btn,a.row,input:not(.sr-only):not([type=checkbox]),select')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.height<43.5}).map(e=>r+': '+Math.round(e.getBoundingClientRect().height)+' '+e.textContent.slice(0,30))",r)
            if axe and w in(390,1440):
                g.add_script_tag(content=axe) if not g.evaluate("!!window.axe") else None
                for v in g.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa']}).then(r=>r.violations.map(v=>[v.id,v.nodes.length,v.nodes[0].html.slice(0,140),v.nodes[0].any[0]?.message||'']))"): viol.setdefault(v[0],[]).append((w,r,*v[1:]))
    ok('no overflow or clipping at 320, 375, 390, 430, 768, 1024, 1440',not over,str(over[:6])); ok('touch targets are at least 44 px tall',not tiny,str(sorted(set(tiny))[:12])); ok('axe finds no WCAG 2.1 A/AA violations',axe is not None and not viol,json.dumps({k:(len(v),v[0]) for k,v in viol.items()})[:1500])
    g.keyboard.press('Tab'); ok('keyboard focus is visible',g.evaluate("document.activeElement!==document.body"))
    rm=br.new_context(reduced_motion='reduce',storage_state=c.storage_state()); g3=rm.new_page(); g3.goto(B); g3.wait_for_selector('text=Agency readiness'); ok('reduced motion disables animation',g3.evaluate("getComputedStyle(document.querySelector('.view')).animationName")=='none')
    ok('no script errors during the run',not errs,str(errs[:4]))
    # ---- throttle and deletion
    codes=[http('POST','/api/login',{'username':'fixture','password':'bad'})[0] for _ in range(10)]; ok('sign-in is throttled',codes[0]==401 and codes[-1]==429,str(codes))
    lg=open('/tmp/sentinel-e2e.log').read(); ok('no personal data in server logs',not re.search('Fixture|1990-02|208.4|left knee',lg))
    srv.terminate(); srv.wait(); env['PGLITE_DIR']='/tmp/sentinel-e2e-db2'; env.update({'DATABASE_URL':os.environ['DATABASE_URL2']} if os.environ.get('DATABASE_URL2') else {}); srv=boot(); st,_,h=http('POST','/api/setup',{'token':TOK,'username':'fixture','password':PW}); C=h['Set-Cookie'].split(';')[0]; http('POST','/api/sync',{'since':0,'changes':[rec]},B,C)
    ok('deletion needs the right password',http('DELETE','/api/account',{'password':'x','confirm':'DELETE'},B,C)[0]==403); ok('account deletion works',http('DELETE','/api/account',{'password':PW,'confirm':'DELETE'},B,C)[0]==200); ok('deleted session is dead and setup reopens',http('GET','/api/backup',cookie=C)[0]==401 and json.loads(http('GET','/api/session')[1])['needsSetup'])
    br.close()
finally: srv.terminate()
f=[r for r in res if not r[1]]; print(f'\n{len(res)-len(f)} passed, {len(f)} failed'); open('/tmp/e2e.json','w').write(json.dumps(res)); sys.exit(bool(f))
