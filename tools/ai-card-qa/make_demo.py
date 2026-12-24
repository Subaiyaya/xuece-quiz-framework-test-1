"""把正式程式包成一個可離線雙擊開啟的示範頁。用法：python tools/ai-card-qa/make_demo.py <輸出.html>"""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
R = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
def js(p):
    s = R(p); assert '</script' not in s.lower(), p; return f'<script>\n{s}\n</script>'
ex = json.loads(R('docs/a2ui/examples.json'))
items = [{'label': e['label'], 'raw': json.dumps(e['messages'], ensure_ascii=False)} for e in ex['good']] + [{'label': e['label'], 'raw': e['raw']} for e in ex['bad'] if e.get('label')]
data = json.dumps(items, ensure_ascii=False).replace('<', '\\u003c')
html = f'''<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AI 助教互動卡示範</title>
<style>{R('css/font.css')}</style><style>{R('css/style.css')}</style><style>{R('css/a2ui.css')}</style>
<style>html,body{{height:auto;overflow:auto}}main{{max-width:720px;margin:0 auto;padding:12px;box-sizing:border-box}}.tabs{{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}}.tabs .px-btn{{min-height:44px}}.tabs [aria-pressed=true]{{--c:#b8860b}}.ai-bub{{max-width:100%;box-sizing:border-box}}</style></head>
<body><main class="panel"><h2>AI 助教互動卡示範</h2><p>離線示範，內容取自現有教材，沒有連到 AI。只供閱讀，沒有作答或計分。</p>
<div class="tabs" id="tabs"></div><div class="ai-msg bot"><div class="ai-bub" id="view" style="width:100%"></div></div></main>
{js('js/util.js')}{js('js/cards.js')}{js('js/a2ui.js')}
<script>const ITEMS={data};const view=document.getElementById('view'),tabs=document.getElementById('tabs');
function pick(i){{[...tabs.children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));view.innerHTML=U.md('```a2ui\\n'+ITEMS[i].raw+'\\n```',{{scrollTables:true}});CARDS.mount(view)}}
ITEMS.forEach((x,i)=>{{const b=document.createElement('button');b.type='button';b.className='px-btn small';b.textContent=x.label;b.onclick=()=>pick(i);tabs.append(b)}});pick(0)</script></body></html>'''
os.makedirs(os.path.dirname(os.path.abspath(sys.argv[1])), exist_ok=True)
open(sys.argv[1], 'w', encoding='utf-8', newline='\n').write(html); print('示範頁', len(html) // 1024, 'KB')
