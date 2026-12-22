const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),http=require('http'),{pathToFileURL}=require('url');
const root=path.resolve(__dirname,'../..'),dir=process.env.SHOTS||path.join(root,'output/playwright/optom2-lecture');
fs.mkdirSync(dir,{recursive:true});
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
 if(req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
 if(!f.startsWith(root+path.sep)||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res)
});
async function run(browser,width,height,web){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:width===390,isMobile:width===390,reducedMotion:web?'no-preference':'reduce'});
 const page=await ctx.newPage(),errors=[],external=new Set();
 page.setDefaultTimeout(5500);
 const base='http://127.0.0.1:'+server.address().port;
 await ctx.route(/^https?:/,r=>{
  const req=r.request(),url=req.url();
  if(url.startsWith(base+'/'))return r.continue();
  external.add(new URL(url).host);
  if(req.frame()!==page.mainFrame()||url.includes('github.io')&&!url.startsWith('https://subaiyaya.github.io/'))errors.push(url);
  return r.fulfill({status:204})
 });
 page.on('pageerror',e=>errors.push(e.stack));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text()+' '+m.location().url)});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+r.url())});
 await page.addInitScript(()=>{
  if(!location.pathname.includes('/lab/optom2/'))return;
  for(const key of ['Audio','AudioContext','speechSynthesis'])Object.defineProperty(window,key,{get(){throw Error(key)}});
 });
 const shot=async name=>{if(web&&height!==900)await page.screenshot({path:path.join(dir,width+'-'+name+'.png')})};
 const click=async l=>width===390?l.tap():l.click();
 const entry=web?base+'/index.html':pathToFileURL(path.join(root,'index.html')).href;
 await page.goto(entry);
 await page.waitForFunction(()=>typeof App!=='undefined');
 await page.evaluate(()=>{VOL.set('muted',true);const d=LEARN_UI.exportData();d.les['optom2-rescue/s8']={i:4,run:{ok:0,n:0,sub:0,pk:{},t0:Date.now()}};d.les['optom2-rescue/s6']={done:true};localStorage.setItem(SKEY('learn'),JSON.stringify(d))});
 await page.reload();await page.waitForSelector('#screen .panel');
 await page.evaluate(()=>App.go('learn',{pack:'optom2-rescue'}));
 const play=i=>page.locator('[data-play="'+i+'"]');
 await page.locator('.lles-launch').first().waitFor();assert.equal(await page.locator('.lles-launch').count(),5);
 assert.equal(await page.locator('.lles:not(.lles-launch)').count(),10);
 assert.match(await play(12).innerText(),/繼續/);assert.match(await play(10).innerText(),/重溫/);
 await page.locator('.lles-launch').first().evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-62));await shot('00-list');
 const session=await ctx.newCDPSession(page);
 async function drag(n,fx,fy,tx,ty){
  const b=await n.boundingBox();
  for(let i=0;i<=12;i++){
   const x=b.x+b.width*(fx+(tx-fx)*i/12),y=b.y+b.height*(fy+(ty-fy)*i/12);
   if(width===390)await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]});
   else if(!i){await page.mouse.move(x,y);await page.mouse.down()}else await page.mouse.move(x,y)
  }
  if(width===390)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();
  await page.waitForTimeout(120)
 }
 for(const u of [5,6,7,8,9]){
  console.log(width,height,web,u);
  await click(play(u-5));
  const f=page.frameLocator('.launch-frame'),tab=f.locator('[role=tab]'),cards=f.locator('article');
  await tab.first().waitFor();
  assert.equal(await tab.first().getAttribute('aria-selected'),'true');
  const audit=async()=>assert.deepEqual(await f.locator('body').evaluate(body=>{
   const bad=[],w=document.documentElement.clientWidth;
   if(document.documentElement.scrollWidth>w)bad.push(['width',w,document.documentElement.scrollWidth]);
   for(const n of body.querySelectorAll('button,input,select,summary')){
    const r=n.getBoundingClientRect();if(!r.height||n.closest('details:not([open])')&&n.closest('details:not([open])').querySelector('summary')!==n)continue;
    if(r.height<(w<500?(n.matches("button")?48:44):40)||!n.closest('nav')&&(r.left<0||r.right>w+1))bad.push([n.textContent,r.height,r.left,r.right])
   }
   const taps=[...body.querySelectorAll('main button,main input,main select,main summary')].filter(n=>n.checkVisibility()&&!n.closest('aside')).map(n=>n.getBoundingClientRect()).filter(r=>r.height>0);
   for(let i=0;i<taps.length;i++)for(const b of taps.slice(i+1)){
    const a=taps[i];if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)bad.push(['overlap',a.top,b.top])
   }
   return bad
  }),[]);
  await audit();await shot('0'+u+'-A');
  await tab.first().focus();await page.keyboard.press('Tab');assert(await tab.last().evaluate(n=>n.matches(':focus-visible')));
  await click(cards.first().locator('[data-choice="0"]').first());assert(await cards.first().locator('svg').isVisible());
  await click(cards.first().locator('section .quiz button').first());assert((await cards.first().locator('section [role=status]').innerText()).length>3);
  await click(cards.first().locator('section>details>summary'));assert(await cards.first().locator('details details').first().isVisible());
  await click(cards.first().locator('section>details>summary'));
  for(let j=1;j<await cards.count();j++)await click(cards.nth(j).locator('[data-choice="-1"]'));
  await audit();
  let v;
  const state=()=>v.evaluate(n=>JSON.parse(n.dataset.state)),
  center=async n=>n.evaluate(n=>window.scrollBy(0,n.getBoundingClientRect().top-143)),
  snap=async (name,delay=0)=>{await center(v);if(delay)await page.waitForTimeout(delay);await shot('0'+u+'-'+name)},
  hit=async(k,n)=>{const l=v.locator('button[data-k="'+k+'"][data-v="'+n+'"]').first();await center(l);await click(l);return state()},
  select=async(j,name)=>{v=cards.nth(j).locator('[data-viz]');assert.equal(await v.getAttribute('data-viz'),name);await center(v)},
  svg=()=>v.locator('svg').innerHTML(),
  result=()=>v.locator('output').innerText();
  if(u===5){
   await select(0,'dial');const initial=await svg();
   if(width===390){const top=await v.evaluate(()=>scrollY);await drag(v.locator('svg'),.18,.7,.18,.43);await page.waitForTimeout(300);assert((await v.evaluate(()=>scrollY))>top);await center(v)}
   await drag(v.locator('input').first(),.92,.5,.4,.5);assert.ok((await state()).axis<140);
   for(const a of [30,60,90,120,150,180])assert.deepEqual((await hit('axis',a)).lines,[a/30]);
   let d=await hit('axis',7);assert.deepEqual(d.lines,[6]);assert(d.blur[0]<d.blur[4]);
   assert.deepEqual((await hit('axis',15)).lines,[1,6]);
   d=await hit('axis',142);assert.deepEqual(d.lines,[5]);assert(d.blur[3]<d.blur[5]);assert.notEqual(await svg(),initial);
   await snap('142');await hit('axis',180);
   assert.equal((await hit('plus',1)).axes[0],90);await hit('plus',0);
   const fog=await v.evaluate(()=>[0,1,2,3].map(tick=>OPT.model.dial({axis:180,c:-1.5,ct:0,trial:180,fog:1,plus:0,tick}).lines.join(',')));
   assert(new Set(fog).size>1);
   for(const t of [-.25,-.5,-.75,-1,-1.25,-1.5,-1.75,-2])assert.deepEqual((await hit('ct',t)).lines,t===-1.5?[1,2,3,4,5,6]:t< -1.5?[3]:[6]);
   await snap('reverse');await hit('fog',1);assert.match(await result(),/先霧視/);
   await select(4,'slit');await snap('slit-before');
   for(const j of [0,1]){await hit('sample',j);await hit('mark',0);await hit('turn',0);assert.match(await svg(),/rotate/);assert.equal((await hit('mark',0)).rx,['+1.00 −2.50 ×180','−0.50 −1.50 ×020'][j])}
   await snap('slit-after')
  }
  if(u===6){
   await select(0,'gene');await snap('all');await hit('group',1);assert.match(await svg(),/opacity="0.32"/);await snap('sons');
   for(const [dad,mom,son,girl,carrier,total] of [[0,1,50,0,50,25],[1,0,0,0,100,0],[1,1,50,50,50,50],[0,2,100,0,100,50],[1,2,100,100,0,100]]){
    await hit('dad',dad);await hit('mom',mom);assert.equal((await hit('group',1)).ill,son);const d=await hit('group',2);assert.deepEqual([d.ill,d.carrier],[girl,carrier]);assert.equal((await hit('group',0)).ill,total)
   }
   assert.equal((await hit('mode',1)).ill,50);assert.equal((await hit('mode',2)).ill,25);assert.equal((await state()).carrier,50);
   await select(2,'layer');await snap('layer-before');for(let j=0;j<5;j++)assert.equal((await hit('site',j)).blue,j<2);assert.match(await svg(),/視皮質/);await snap('layer-after')
  }
  if(u===7){
   await select(1,'cover');await snap('RXT-before');
   await drag(v.locator('svg'),.5,.84,.74,.36);assert.equal((await state()).board,1);assert.equal((await state()).dir,'向內');
   if(web){
    await v.evaluate(n=>{n.querySelector('[data-drag]').getAnimations().forEach(a=>a.finish());const moves=n.querySelector('[data-eye]').getAnimations();if(!moves.length)throw Error('沒有回正動畫');for(const a of moves){a.pause();a.currentTime=675}});
    await snap('RXT-moving');await v.evaluate(n=>n.querySelector('[data-eye]').getAnimations().forEach(a=>a.play()))
   }
   await snap('RXT-after',560);
   await hit('pause',1);await hit('move',-1);const held=await hit('move',1);assert.equal(held.hold,true);assert.deepEqual(held.pos,[[-17,0],[0,0]]);assert.deepEqual((await hit('resume',0)).pos,[[0,0],[17,0]]);
   await hit('type',3);assert.deepEqual((await hit('move',1)).pos,[[0,0],[-17,0]]);assert.deepEqual((await hit('move',-1)).pos,[[17,0],[0,0]]);assert.equal((await hit('move',0)).dir,'不動');
   await hit('type',5);await hit('move',1);assert.equal((await hit('move',-1)).fix,0);
   for(let t of [1,2]){await hit('test',0);await hit('type',t);assert.equal((await hit('move',1)).dir,'不動');assert.equal((await hit('move',0)).dir,t===1?'向外':'向內')}
   await hit('test',0);await hit('type',6);const h=await hit('move',1);assert.equal(h.dir,'向下');assert.equal(h.base,'BD');
   await hit('test',2);for(let j of [6,15,17,20])assert.equal((await hit('p',j)).m,17-j);await snap('prism20',950);
   await select(4,'record');assert.equal((await state()).code,'20Δ LET (D)');await snap('record-before');assert.equal((await hit('example',1)).code,'20% 10Δ Alt X(T) (N)');assert.match(await svg(),/Alt X\(T\)/);await snap('record-after');await hit('ph',1);assert.equal(await v.locator('[data-k=side]').count(),0)
  }
  if(u===8){
   await select(0,'gaze');await hit('d',4);await center(v);
   await drag(v.locator('svg'),.5,.081,.18,.055);assert.equal((await state()).d,0);
   const table=['RSR LIO','RSR＋RIO LSR＋LIO','RIO LSR','RLR LMR',' ','RMR LLR','RIR LSO','RIR＋RSO LIR＋LSO','RSO LIR'];
   for(let j=0;j<9;j++)assert.equal((await hit('d',j)).pair.join(' '),table[j]);
   await hit('d',0);await snap('pair',500);await hit('view',1);assert.match(await svg(),/321/);await hit('view',2);assert.match(await result(),/RSR.*RIR/);await snap('antagonist');
   assert.equal((await hit('case',0)).pos[1][1],-13*1.35);assert.deepEqual((await hit('effect',3)).pos[1],[18,12]);
   await select(4,'parks');await hit('reset',0);await snap('parks-before');
   for(let j=0;j<8;j++){await hit('reset',0);await hit('step',j>>2);await hit('step',(j>>1)&1);assert.equal((await hit('step',j&1)).winner,['LIO','RIR','RSO','LSR','RSR','LSO','LIR','RIO'][j]);if(j===2){assert.match(await svg(),/3圈/);await snap('parks-after')}}
  }
  if(u===9){
   await select(0,'light');assert.deepEqual((await state()).reflex,[-1.5,.5]);await snap('eso');
   for(const rate of [15,22]){
    await hit('rate',rate);
    const p=v.locator('[data-range=p]');await center(p);await p.focus();
    for(let k=0;k<2*rate;k++)await p.press('ArrowRight');
    assert.deepEqual((await state()).reflex,[.5,.5])
   }
   await hit('preset',1);assert.deepEqual((await state()).reflex,[2,.5]);assert.match(await svg(),/鼻側 2 mm/);await snap('kappa');
   await hit('preset',0);assert.deepEqual((await hit('mask',2)).reflex,[.5,.5]);await hit('mask',0);
   for(let j=1.5;j>=-2;j-=.5)await hit('od',j);assert.equal((await state()).base,'BI');
   await select(3,'red');await snap('red-before');for(let j=0;j<5;j++)assert.equal((await hit('cause',j)).bright,[true,false,false,false,true][j]);
   await hit('tab',1);assert.equal((await state()).where,'下方');assert.equal((await hit('near',1)).where,'上方');assert.match(await svg(),/rotate\(180/);await snap('red-after');assert.equal((await hit('error',1)).where,'下方');assert.equal((await hit('near',0)).where,'上方');assert.equal((await hit('error',2)).where,'任意方向');
   await select(4,'moh');assert.equal((await state()).net,1.75)
  }
  await audit();await center(cards.nth(1));await page.waitForTimeout(60);await click(tab.last());await click(f.locator('#all'));await audit();
  assert.equal(await f.locator('details[open]').count(),[10,16,13,18,11][u-5]);
  if(u===7){await center(f.locator('details').nth(6));await shot('07-B')}
  if(u===9)assert.match(await f.locator('main').innerText(),/可略讀/);
  await click(f.locator('footer button'));await page.locator('.launch-frame').waitFor({state:'detached'});
  assert.match(await page.locator('.lles-launch').nth(u-5).innerText(),/已看過/);
  await click(play(u-5));await tab.last().waitFor();assert.equal(await tab.last().getAttribute('aria-selected'),'true');
  await tab.last().press('ArrowLeft');await cards.first().waitFor();await click(page.locator('.launch-x'));
  await page.locator('.launch-frame').waitFor({state:'detached'})
 }
 await click(play(12));assert.equal(await page.evaluate(()=>LEARN_UI.curPage().i),4);
 console.log('主站外連（隔離）',[...external],errors);assert.deepEqual(errors,[]);
 await ctx.close()
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-audio-output']});
 try{await Promise.all([[390,844],[1280,800],[1280,900]].flatMap(([w,h])=>[true,false].map(web=>run(browser,w,h,web))))}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
