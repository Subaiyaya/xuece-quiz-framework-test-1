"""在拋棄式 Edge 環境驗證獨立模考與原期末考。"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import random, os

root = Path(__file__).resolve().parents[2]


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(root))

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass  # Edge 可能中止媒體預載

    def log_message(self, *args):
        pass


with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d/' % server.server_port
    browser = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio', '--disable-audio-output'])
    for width, url in [(390, base+'index.html'), (1280, (root/'index.html').as_uri())]:
        if os.getenv('BASE'): base=url=os.environ['BASE']
        page = browser.new_page(viewport={'width': width, 'height': 844 if width==390 else 800})
        page.set_default_timeout(20000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith((base,'file:', 'data:')) else r.fulfill(status=204))
        page.goto(url)
        page.wait_for_selector('#screen .panel')
        page.evaluate("VOL.set('muted', true); App.go('bank')")
        page.click('#optom-final')
        def count(n):
            assert page.evaluate("n=>OptomFinal.scope(['optom-final/'+(n===140?'核心':'全精選')]).size", n) == n
            assert page.inner_text('#cnt') == f'共 {n} 題'
        count(140)
        page.get_by_text('全精選 · 175', exact=True).click()
        count(175)
        launch = page.get_by_text('🔥 期末 25 題高命中預測模考', exact=False).first
        dialog = page.locator('dialog[open]')
        def click(label):
            dialog.get_by_text(label, exact=True).click()
        def stats():
            return page.evaluate("['qstats','wrong','run'].map(k=>localStorage.getItem(SKEY(k)))")
        before = stats()
        launch.click()
        answers = page.evaluate("OptomMockBank.questions.map(q=>q.answer).join('')")
        assert answers == 'CADBCBDACBADBCABDCADCBDAC'
        assert page.evaluate("OptomMockBank.questions.every(q=>q.explain.length>=5)")
        wrong = random.randrange(25)
        for i, a in enumerate(answers):
            dialog.locator('main > button').nth(('ABCD'.index(a)+(i == wrong))%4).click()
            assert '出處' in dialog.inner_text() and '正解 '+a in dialog.inner_text()
            if not i:
                click('離開')
                launch.click()
                assert '正解 C' in dialog.inner_text()
            click('下一題' if i < 24 else '交卷')
        assert '24 / 25' in dialog.inner_text()
        click('複習錯題')
        dialog.locator('main > button').nth('ABCD'.index(answers[wrong])).click()
        click('交卷')
        assert '答對 1 / 1' in dialog.inner_text()
        click('離開')
        launch.click()
        page.evaluate("Date.now = () => new Date().getTime()+1801000")
        dialog.get_by_text('時間到', exact=False).wait_for()
        click('離開')
        count(175)
        assert before == stats()
        assert not errors, errors
        print(width, 'OK', wrong+1)
        page.context.close()
    browser.close()
    server.shutdown()
