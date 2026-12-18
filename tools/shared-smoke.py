"""Edge 本機回歸。只用暫時 context 與離線題庫，不開啟使用者設定檔。"""
from pathlib import Path as P
import json,sys,traceback
from playwright.sync_api import sync_playwright
root=P(sys.argv[1]).resolve()
shots=P(sys.argv[2]).resolve();shots.mkdir(exist_ok=True,parents=True)
url=(root/'index.html').as_uri()
def shot(n):p.screenshot(path=shots/(n+'.png'))
def press(s):p.locator(s).first.click(timeout=6000)
def close_news():
 for _ in range(5):
  k=p.get_by_role('button',name='知道了',exact=True)
  if not k.count():break
  k.first.click()
def load(mode):
 p.goto(url+'?sharedCore='+str(mode))
 p.wait_for_function("typeof App!=='undefined' && document.querySelector('#camp')")
 assert p.evaluate('StudyCore.enabled')==bool(mode)
 # 事件與營地也使用 QV，但不一定會設定戰鬥專用的 curQ。
 p.evaluate('''()=>{const render=QV.render;QV.render=(box,q,...args)=>{
  box.dataset.smokeQ=q.id;return render(box,q,...args)
 }}''')
 assert p.evaluate('C.GEMS.peglin.quizRight===3 && C.GEMS.peglin.learnRight===3 && C.GEMS.peglin.cooldownH===12')
 p.wait_for_timeout(600);close_news()
def start(mode):
 close_news()
 press('[data-go='+mode+']')
 for _ in range(5):
  if not p.locator('#ft .chip.on:not([data-v=single])').count():break
  press('#ft .chip.on:not([data-v=single])')
 assert p.locator('#ft [data-v=single].on').count()
 if mode=='free':press('#fc [data-v="20"]')
 press('#go')
def play(mode):
 seen=set()
 for t in range(700):
  p.wait_for_timeout(85)
  if err:raise RuntimeError(err[0])
  phase,act,floor,num=p.evaluate('()=>[CUR.s.phase,CUR.s.act,CUR.s.floor,CUR.s.stats.answered]')
  if p.locator('#home').count():
   print('END',mode,phase,act,floor,num,flush=True)
   p.wait_for_timeout(2500);shot(mode+'-end')
   assert phase=='win'
   press('#home');p.wait_for_timeout(650);close_news();return
  if p.locator('.modal button.red').count():press('.modal button.red');continue
  if p.locator('.modal button.gold').count():press('.modal button.gold');continue
  if p.locator('.next-btn').count():press('.next-btn');continue
  if (phase,act) not in seen:
   print('room',mode,phase,act,floor,num,flush=True);seen.add((phase,act))
  if phase=='map':
   nodes=p.evaluate('CUR.availableNodes().map(n=>[n.type,n.id])')
   pref=['battle','camp','treasure','shop','elite','event','boss']
   n=min(nodes,key=lambda v:pref.index(v[0]))
   press('.mnode.avail[data-id="'+str(n[1])+'"]')
  elif p.locator('.opt[data-l]:not(:disabled)').count():
   if p.locator('.pad .calc-x:visible').count():press('.pad .calc-x')
   if p.locator('[data-sk=k_smite]:enabled').count():press('[data-sk=k_smite]:enabled')
   p.evaluate('''()=>{const answer=Realm.answerPaper
     Realm.answerPaper=(r,q,res,ev)=>{
       const debt=r.s.ink.debt,from=r.p.hp,dmg=answer(r,q,res,ev)
       window.refund=[debt,from,r.p.hp,r.p.maxHp,dmg]
       return dmg
     }}''')
   qid=p.locator('.opt[data-l]:not(:disabled)').first.evaluate("el=>el.closest('[data-smoke-q]')?.dataset.smokeQ")
   if phase=='battle':
    assert p.evaluate('CUR.s.curQ')==qid
   key=p.evaluate('id=>Store.Q[id].key',qid)
   press('.opt[data-l="'+key+'"]')
   p.wait_for_selector('.next-btn')
  elif phase=='shop':press('button.big.mt')
  elif phase=='doors':
   press(next((f'.door[data-d={k}]' for k in ['onward','camp','treasure','shop','event','elite'] if p.locator('.door[data-d='+k+']').count()),'.door'))
  elif phase=='rift':press('#rno')
  elif phase in ['choice','bossreward'] or p.locator('.choice-card').count():press('.choice-card')
  elif p.locator('#ech button:not(:disabled)').count():press('#ech button:not(:disabled)')
  elif p.locator('#cc button:not(:disabled)').count():press('#cc button:not(:disabled)')
  elif p.locator('.main button.big:not(:disabled)').count():press('.main button.big:not(:disabled)')
  elif p.locator('button.gold.big').count():press('button.gold.big')
  else:raise RuntimeError((phase,act,floor,num))
 raise RuntimeError('turn limit')
with sync_playwright()as pl:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
 for width in ([int(sys.argv[3])] if len(sys.argv)>3 else [1280,390]):
  ctx=b.new_context(viewport={'width':width,'height':900})
  ctx.route('http://**/*',lambda r:r.abort())
  ctx.route('https://**/*',lambda r:r.abort())
  p=ctx.new_page();p.set_default_timeout(9000)
  err=[];p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url);p.wait_for_selector('#screen .panel')
  assert p.evaluate('StudyCore.enabled')
  initial=p.evaluate('({...localStorage})')
  p.goto(url+'?sharedCore=0');p.wait_for_selector('#screen .panel')
  try:
   assert not p.evaluate('StudyCore.enabled')
   if p.locator('#stp').count():press('.modal .gold')
   p.wait_for_timeout(1000);close_news()
   counts=p.evaluate('[QB.questions.length,QB.exams.length,LEARN.packs.length,Object.keys(Store.Q).length]')
   print('data',width,counts,flush=True)
   assert counts[0]==counts[3] and counts[0]>1000
   # Regression: an automatically opened pad must not steal the boss confirmation.
   load(1)
   assert p.locator('#shared-modal-order').count()==1
   p.evaluate('''()=>{
     const q=QB.questions.find(q=>q.type==='single')
     const r=Run.create({mode:'free',subjects:[Store.EX[q.exam].subj],types:['single']},[q.id,q.id,q.id])
     const old=q.calc
     try{q.calc=true;App.go('run',r)}finally{q.calc=old}
   }''')
   p.wait_for_selector('.modal button.red')
   assert p.evaluate('PAD.open && CUR.s.mon.boss')
   if width<=640:assert p.evaluate("document.querySelector('#padPanel').getBoundingClientRect().top>=innerHeight*.5")
   shot('boss-'+str(width));press('.modal button.red')
   p.wait_for_selector('.pad-paper canvas')
   press('.pad .calc-x');press('#btnHome')
   p.evaluate('Store.saveRun(null)')
   load(0)
   start('free');p.wait_for_selector('.opt[data-l]')
   legacy=p.evaluate('Store.exportAll()')
   current=p.evaluate('CUR.s.curQ');press('#btnHome')
   load(1)
   assert p.evaluate('[QB.questions.length,QB.exams.length,LEARN.packs.length,Object.keys(Store.Q).length]')==counts
   assert p.evaluate('Store.loadRun().curQ')==current
   assert p.evaluate("""txt=>{const d=JSON.parse(txt),old=Store.exportAll();delete d.run.p.xpMul;d.profile.gems=8888
      try{Store.importAll(JSON.stringify(d));return false}catch{
       return Store.profile.gems===JSON.parse(old).profile.gems && Store.loadRun().curQ===JSON.parse(old).run.curQ
      }}""",legacy)
   p.evaluate('s=>Store.importAll(s)',legacy)
   press('[data-go=continue]');p.wait_for_selector('.opt[data-l]')
   assert p.evaluate('CUR.xpLeft()===40 && CUR.s.curQ')==current
   assert '40 XP' in p.locator('[data-xp-left]').first.text_content()
   shot('shared-'+str(width))
   if not p.locator('.pad-paper canvas:visible').count():press('#qpanel button')
   canvas=p.locator('.pad-paper canvas')
   for _ in range(49):canvas.click(position={'x':12,'y':16})
   assert p.evaluate('CUR.s.ink.n===49')
   press('.pad .calc-x');press('#btnHome');load(1);press('[data-go=continue]');p.wait_for_selector('.opt[data-l]')
   if not p.locator('.pad-paper canvas:visible').count():press('#qpanel button')
   canvas.click(position={'x':15,'y':10});shot('paper-'+str(width))
   assert p.evaluate('CUR.s.ink.n===50 && CUR.s.ink.debt>0')
   press('.pad .calc-x')
   p.evaluate('''()=>{const answer=Realm.answerPaper
     Realm.answerPaper=(r,q,res,ev)=>{
       const debt=r.s.ink.debt,from=r.p.hp,dmg=answer(r,q,res,ev)
       window.refund=[debt,from,r.p.hp,r.p.maxHp,dmg]
       return dmg
     }}''')
   key=p.evaluate('Store.Q[CUR.s.curQ].key')
   press('.opt[data-l="'+key+'"]');p.wait_for_selector('.next-btn')
   print('refund',p.evaluate('[window.refund,CUR.p.hp,CUR.s.stats.correct,CUR.s.mon.traits]'),flush=True)
   assert p.evaluate('refund[0]+refund[1]===refund[2] && refund[2]===refund[3] && refund[4]===10 && CUR.s.stats.correct===1')
   play('free')
   start('abyss');play('abyss')
   stats=p.evaluate('Store.profile.stats')
   assert stats['wins']==2 and p.evaluate('Store.profile.abyss.clears')==1
   for mode in [0,1]:
    load(mode)
    assert p.evaluate('Store.profile.stats')==stats and p.evaluate('!Store.loadRun() && Store.profile.abyss.clears===1')
   print(width,stats,'reload + rollback OK',flush=True)
   assert not err,err
  except Exception:
   shot('failure-'+str(width));print('errors',err,flush=True);raise
  finally:
   p.evaluate('data=>{localStorage.clear();for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)}',initial)
   assert p.evaluate('({...localStorage})')==initial
   ctx.close()
 b.close()
