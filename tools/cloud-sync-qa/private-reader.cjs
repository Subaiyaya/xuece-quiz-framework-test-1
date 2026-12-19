// 全部請求皆在測試程序內攔截。讀取網站檔案與合成資料，不連正式服務。
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const base = 'https://test.invalid';
const title = '虛構課程測試字串';
const lesson = { title, subject:'', slides:Array.from('abcdefghijklmnopqrstuvwx',(key,i) => ({
  title:'圖 ' + key, page:String(i+1), image:key+'.png',
  labels:['A','B'].map(letter=>({no:letter, zh:'<b>合成資料</b>', en:'Sample', source:'範例', note:'測試'}))
}))};
async function check(browser,width) {
  const ctx = await browser.newContext({viewport:{width,height:840}, serviceWorkers:'block'});
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => errors.push(e.message));
  let mode='allow', calls=0, late=[];
  await ctx.addInitScript(() => {
    const create = Element.prototype.attachShadow;
    window.inspectReader = new WeakMap();
    Element.prototype.attachShadow = function(opts) {
      const result = create.call(this,opts);
      if (this.localName === 'remote-lesson') inspectReader.set(this,result);
      return result;
    };
    window.inspectNode = sel => inspectReader.get(document.querySelector('remote-lesson'))?.querySelector(sel);
    window.urls = new Set();
    const add = URL.createObjectURL, remove = URL.revokeObjectURL;
    URL.createObjectURL = data => { const url=add(data); urls.add(url); return url; };
    URL.revokeObjectURL = url => { urls.delete(url); remove(url); };
  });
  await ctx.route('**/*', async route => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname;
    const json = (data,status=200) => route.fulfill({json:data,status});
    if (u.origin === base) {
      if (p === '/js/cloud-config.js') return route.fulfill({contentType:'application/javascript',
        body:"window.CLOUD_CFG={url:'https://fake.supabase.co',key:'sb_publishable_dummy'}"});
      const file = path.resolve(root,'.'+decodeURIComponent(p));
      if (file.startsWith(root+path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({path:file});
      return route.abort();
    }
    if (u.hostname !== 'fake.supabase.co') return route.abort();
    if (p.startsWith('/rest/v1/saves')) return json(req.method()==='GET'?[]:[{rev:1}]);
    if (!p.includes('lesson')) return json([]);
    calls++;
    if (req.headers().authorization !== 'Bearer test-session' || req.headers().apikey !== 'sb_publishable_dummy') errors.push('登入狀態不符');
    if (p.startsWith('/storage/')) {
      if (mode==='badImage') return json({},403);
      if (!p.startsWith('/storage/v1/object/authenticated/')) errors.push('圖片路徑錯誤');
      if (mode==='delay') return new Promise(resolve=>{late.push(()=>route.abort().catch(()=>{}).finally(resolve));});
      return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')});
    }
    if(mode==='deny') return json([]);
    if(mode==='probe') return json([{title:null,subject:null}]);
    if(mode==='forbidden') return json({},403);
    return json([u.searchParams.get('select')==='payload'?{payload:lesson}:{title,subject:lesson.subject}]);
  });
  const courses = () => page.evaluate(()=>LEARN_UI.screen({tab:'courses'}));
  const wait = selector => page.waitForFunction(s=>!!inspectNode(s),selector);
  const click = selector => page.evaluate(s=>inspectNode(s).click(),selector);
  const hidden = () => page.waitForFunction(()=>!inspectNode('.lpack') && !inspectNode('dialog') && !urls.size);
  // DOM load 事件可能早於匯入素材及營地啟動完成。等到原站可以操作再進課表。
  const ready = () => page.waitForFunction(()=>!!document.querySelector('#screen .panel') && !!document.querySelector('#btnHome').onclick);
  const signIn = async () => {
    await page.evaluate(()=>localStorage.setItem(SKEY('cloud'),JSON.stringify({sess:{uid:'test',at:'test-session',rt:'fake',email:'test',exp:4e9}})));
    await page.reload(); await ready(); await courses();
  };
  await page.goto(base+'/index.html'); await ready();
  await courses();
  lesson.subject=await page.evaluate(()=>LEARN_UI.packs.find(p=>C.SUBJECTS[p.subject]).subject);
  await hidden(); assert.equal(calls,0);
  const before=await page.evaluate(()=>localStorage.getItem(SKEY('learn')));
  mode='deny'; await signIn();
  for (mode of ['deny','probe','forbidden']) {
    const n=calls;
    await courses(); await page.waitForTimeout(220);
    assert(calls>n); await hidden();
  }
  mode='allow'; await courses(); await wait('.lpack'); await click('.lpack'); await wait('img');
  assert(await page.evaluate(()=>inspectNode('strong').textContent==='<b>合成資料</b>' && !inspectNode('strong b') && !document.body.innerText.includes('虛構課程測試字串')));
  const count = lesson.slides.length;
  assert(await page.evaluate(total=>{
    const list=inspectNode('html');
    return list.querySelectorAll('.lp-body').length===total &&
      list.querySelectorAll('.lp-step').length===total * 2 &&
      !list.querySelector('select,dialog') && urls.size < total &&
      list.scrollWidth <= innerWidth && document.documentElement.scrollWidth <= innerWidth;
  },count));
  for (const light of [false,true]) {
    if (light) await click('.lp-head button:last-child');
    const matches=await page.evaluate(()=>{
      const native=document.createElement('div');
      native.className='panel learn lp';
      native.innerHTML='<section class="lp-body t-card"><h3>示意</h3><div class="lp-step"><b>A</b></div></section>';
      document.querySelector('#screen').append(native);
      const matches=['.lp-body','h3','.lp-step b'].every(sel=>{
        const a=getComputedStyle(native.querySelector(sel)),b=getComputedStyle(inspectNode(sel));
        return ['fontFamily','fontSize','color','backgroundColor','borderTop','borderLeft','boxShadow'].every(k=>a[k]===b[k]);
      });
      native.remove();
      return matches;
    });
    assert(matches, '必須沿用學習頁樣式');
  }
  await click('.lp-head button:last-child');
  await click('.lp-img'); await wait('dialog[open] img');
  await page.keyboard.press('Escape'); await page.waitForFunction(()=>!inspectNode('dialog'));
  for (let i=0; i<count; i++) {
    await page.evaluate(i=>inspectNode('html').querySelectorAll('section')[i].scrollIntoView({block:'center'}),i);
    await page.waitForFunction(i=>inspectNode('html').querySelectorAll('section')[i].querySelector('img')?.naturalWidth>0,i);
  }
  assert(await page.evaluate(n=>urls.size===n && window.scrollY>0,count));
  assert(!await page.evaluate(t=>[JSON.stringify(localStorage),Store.exportAll(),JSON.stringify(LEARN_UI.pageCtx())].join('').includes(t),title));
  assert.equal(await page.evaluate(()=>localStorage.getItem(SKEY('learn'))),before);
  await click('.lp-head button:first-child'); await wait('.lpack'); await page.waitForFunction(()=>!inspectNode('.lp-body') && !urls.size);
  mode='badImage'; await click('.lpack'); await hidden();
  mode='allow'; await courses(); await wait('.lpack'); await click('.lpack'); await wait('img');
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide'))); await hidden();
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow'))); await wait('.lpack');
  await click('.lpack'); await wait('img');
  await page.evaluate(()=>{localStorage.removeItem(SKEY('cloud')); window.dispatchEvent(new StorageEvent('storage',{key:SKEY('cloud')}));});
  await hidden();
  await signIn(); await wait('.lpack'); await click('.lpack'); await wait('img');
  await page.evaluate(()=>{
    const key=SKEY('cloud');
    localStorage.setItem(key, JSON.stringify({sess:{uid:'another',at:'other'}}));
    window.dispatchEvent(new StorageEvent('storage',{key}));
  });
  await hidden();
  await signIn(); await wait('.lpack'); await click('.lpack'); await wait('img');
  await page.evaluate(()=>LEARN_UI.screen({tab:'guide'}));
  await hidden();
  await courses(); await wait('.lpack'); mode='delay'; await click('.lpack');
  for(let i=0;i<40 && !late.length;i++) await page.waitForTimeout(50);
  assert(late.length>0 && late.length<=2);
  await page.evaluate(()=>{U.confirm=async()=>true; const panel=document.createElement('div');document.body.append(panel);CLOUD.panel(panel);panel.querySelector('#ccOut').click()});
  await page.waitForFunction(()=>!CLOUD.signedIn);
  await Promise.all(late.map(f=>f())); await hidden();
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log(width+'px 通過，未登入、空資料、拒絕、允許、連續捲動、延遲載入、深淺樣式、放大、隔離、跨分頁與登出');
}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-background-networking']});
 try {for(const w of [390,1200]) await check(browser,w)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
