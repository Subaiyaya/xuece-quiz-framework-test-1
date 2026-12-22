// 模考獨立於 Store。離開或重新整理後沿用原截止時間。
window.OptomMock = (() => {
  const { set, questions } = OptomMockBank;
  const letters = 'ABCD';
  function mount(menu) {
    const key = SKEY(set.id + '-final');
    let saved = JSON.parse(localStorage.getItem(key) || '{"wrong":[]}');
    const bar = U.h('<div class="row mt" style="flex-wrap:wrap"></div>');
    menu.append(bar);
    function button(parent, label, fn) {
      const el = document.createElement('button');
      el.className = 'px-btn';
      el.style.cssText = 'white-space:normal;height:auto;line-height:1.6;padding:9px;text-align:left';
      el.textContent = label;
      el.onclick = fn;
      parent.append(el);
      return el;
    }
    function refresh() {
      bar.replaceChildren();
      button(bar, set.name + (saved.run ? '（繼續作答）' : '（限時 30 分鐘）'), () => open(false)).classList.add('gold');
      if (saved.wrong.length) button(bar, '模考錯題複習 · ' + saved.wrong.length, () => open(true));
    }
    function open(review) {
      const dialog = U.h(`<dialog class="panel" style="width:min(650px,94vw);max-height:90dvh;overflow:auto;margin:auto;color:#fff;background:#181c30;padding:16px">
        <div class="row" style="justify-content:space-between"><strong></strong><button class="chip">離開</button></div>
        <main style="line-height:1.7"></main></dialog>`);
      const title = dialog.querySelector('strong'), main = dialog.querySelector('main');
      document.body.append(dialog);
      dialog.querySelector('button').onclick = () => dialog.close();
      const list = review ? questions.filter(q => saved.wrong.includes(q.n)) : questions;
      const run = review ? { answers: [] } : saved.run ||= { end: Date.now() + 1800000, answers: [] };
      const save = () => localStorage.setItem(key, JSON.stringify(saved));
      save();
      let i = run.position || 0, timer, done = false;
      dialog.onclose = () => { clearInterval(timer); dialog.remove(); refresh(); };
      function tick() {
        if (review || done) return;
        const seconds = Math.max(0, Math.ceil((run.end - Date.now()) / 1000));
        title.textContent = '剩餘 ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
        if (!seconds) finish(true);
      }
      function finish(timeout) {
        done = true;
        clearInterval(timer);
        const wrong = new Set(saved.wrong);
        let score = 0;
        list.forEach((q,j) => {
          if (run.answers[j] === q.answer) { score++; wrong.delete(q.n); }
          else wrong.add(q.n);
        });
        saved.wrong = [...wrong];
        if (!review) delete saved.run;
        save();
        title.textContent = (timeout ? '時間到，已交卷' : '完成') + ' · 答對 ' + score + ' / ' + list.length;
        i = 0;
        draw();
      }
      function draw() {
        if (!done && !review) { run.position = i; save(); }
        const q = list[i], answer = run.answers[i];
        main.replaceChildren();
        dialog.scrollTop = 0;
        function line(text, color) {
          const p = document.createElement('p');
          p.textContent = text;
          if (color) p.style.color = color;
          main.append(p);
        }
        line((review ? '錯題複習 ' : '') + (i+1) + ' / ' + list.length + '　原題 ' + q.n, '#ffdb82');
        line(q.stem);
        q.choices.forEach((text,j) => {
          const letter = letters[j];
          const b = button(main, letter + '　' + text, () => {
            tick();
            if (done) return;
            run.answers[i] = letter;
            save();
            draw();
          });
          b.style.display = 'block';
          b.style.width = '100%';
          b.style.marginBottom = '8px';
          b.disabled = done || !!answer;
          b.style.filter = 'none';
          if (letter === answer) b.classList.add('gold');
        });
        const nav = U.h('<div class="row" style="flex-wrap:wrap"></div>');
        main.append(nav);
        if (i) button(nav,'上一題',() => { i--; draw(); });
        if (i+1 < list.length) button(nav,'下一題',() => { i++; draw(); });
        else if (!done) {
          const blank = list.length - run.answers.filter(Boolean).length;
          button(nav,blank ? '交卷（未答 ' + blank + ' 題計錯）' : '交卷',() => finish(false));
        }
        if (done || answer) {
          line('你的答案 ' + (answer || '未答') + '　正解 ' + q.answer, answer === q.answer ? '#8cf2c4' : '#ffac99');
          q.explain.forEach(t => line(t));
          line('B1 分類與目的｜B2 流程排序｜B3 階段與操作｜B4 改條件重推圖像｜B5 基準與數值｜B6 限制與對象｜B7 下一步｜B8 工具與名詞', '#b8bfd7');
          line(set.source, '#b8bfd7');
        }
        if (done && saved.wrong.length) button(main,'複習錯題',() => { dialog.close(); open(true); });
      }
      dialog.showModal();
      draw();
      if (!review) { timer = setInterval(tick, 500); tick(); }
      else title.textContent = '模考錯題複習';
    }
    refresh();
  }
  return { mount };
})();

addEventListener('message', e => {
  if (e.data?.type !== 'optom2-mock-open') return;
  const frame = document.querySelector('.launch-frame[src="lab/optom2/z2h.html"]');
  if (!frame || frame.contentWindow !== e.source || (location.protocol !== 'file:' && e.origin !== location.origin)) return;
  document.querySelector('.launch-x').click();
  const box = document.createElement('div');
  OptomMock.mount(box);
  box.querySelector('button').click();
});
