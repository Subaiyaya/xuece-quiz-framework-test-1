"""靜音 Edge 驗收精講與模考串接。"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
base = os.getenv('BASE', root.as_uri()+'/')
shots = Path(os.environ['SHOTS'])
shots.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio','--disable-audio-output'])
    for w,h in [(390,844),(1280,800)]:
        page = browser.new_page(viewport=dict(width=w,height=h))
        page.set_default_timeout(20000)
        errors, hits = [], {}
        def route(r):
            url = r.request.url
            if url.startswith((base,'data:','blob:')):
                return r.continue_()
            if 'github.io' in url or '/lab/optom2/' in r.request.frame.url:
                errors.append(url)
            r.fulfill(status=204)
        page.route('**/*',route)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        def response(r):
            hits[r.url.split('?')[0]]=r.status
            if r.status>=400:errors.append(r.url)
        page.on('response',response)
        def snap(name):
            page.screenshot(path=shots/f'{w}-{name}.png')
        page.goto(base+'index.html')
        page.wait_for_selector('#screen .panel')
        page.evaluate("VOL.set('muted',true);App.go('learn',{pack:'optom2-rescue'})")
        page.locator('[data-play="0"]').click()
        f=page.frame_locator('.launch-frame')
        tabs=f.locator('nav button')
        tabs.first.wait_for()
        assert tabs.count()==9
        snap('fast')
        assert not errors,errors
        f.get_by_text('🙈 遮住自測',exact=True).click()
        assert f.locator('mark').first.inner_text()=='？'
        f.locator('mark button').first.click()
        assert f.locator('mark').first.inner_text()!='？'
        ids=[]; figs=[]; cards=[]
        for i in range(1,9):
            tabs.nth(i).click()
            main=f.locator('main')
            assert main.evaluate('m=>document.documentElement.scrollWidth<=document.documentElement.clientWidth'),i
            assert '〔' not in main.inner_text()
            cards+=main.locator('article').evaluate_all('a=>a.map(c=>c.id)')
            if i in (2,4,5,6,7,8):snap('tab'+str(i))
            for fig in main.locator('[data-fig]').all():
                for j in range(3 if fig.get_attribute('data-fig')=='F11a' else 1):
                    if j:f.get_by_text('下一步',exact=True).click()
                    name=fig.get_attribute('data-fig')
                    figs.append(name)
                    issue=fig.evaluate("""el=>{
                      const s=el.querySelector('svg'), box=s.viewBox.baseVal, bad=[];
                      if(/undefined|NaN/.test(s.outerHTML))bad.push('NaN');
                      const texts=[...s.querySelectorAll('text')];
                      texts.forEach((t,i)=>{
                        const b=t.getBBox();
                        if(b.x<-.5||b.y<-.5||b.x+b.width>box.width+.5||b.y+b.height>box.height+.5)bad.push(t.textContent);
                        for(const u of texts.slice(i+1)){
                          const a=u.getBBox();
                          if(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>2&&Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>3)bad.push([t.textContent,u.textContent]);
                        }
                      });return bad}""")
                    assert not issue,(name,issue)
                    fig.evaluate("e=>e.scrollIntoView({block:'center'})")
                    fig.screenshot(path=shots/f'{w}-{name}.png')
            for d in main.locator('.z-q').all():
                d.locator('summary').click()
                n=int(d.locator('summary').inner_text().split('第 ')[1].split(' ')[0])
                ids.append(n)
                q=d.evaluate('(d,n)=>OptomMockBank.questions[n-1]',n)
                assert q['explain'][0] not in d.inner_text()
                opts=d.locator('button')
                assert [s[2:] for s in opts.all_text_contents()]==q['choices']
                opts.nth('ABCD'.index(q['answer'])).click()
                assert '✓ 正解' in d.inner_text()
                d.locator('summary').click()
        assert sorted(ids)==list(range(1,26)) and len(set(figs))==17 and len(cards)==21
        assert f.locator('body').evaluate("()=>!Object.keys(localStorage).some(k=>k.includes('mock25'))")
        main.locator('.primary').click()
        dialog=page.locator('dialog[open]')
        dialog.wait_for()
        dialog.locator('main > button').first.click()
        assert '正解 C' in dialog.inner_text()
        snap('mock')
        if base.startswith('https'):
            for p in ['lab/optom2/z2h.html','data/optom2-mock25.js','js/optom-mock.js']:
                assert hits[base+p]==200
        print(w,len(cards),len(figs),len(ids),errors,flush=True)
        assert not errors
        page.context.close()
    browser.close()
