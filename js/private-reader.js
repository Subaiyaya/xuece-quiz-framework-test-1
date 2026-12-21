// 只將遠端資料當成純文字。內容不進入課程索引、存檔、AI 助教或離線快取。
(() => {
  const el = (tag, text) => {
    const node = document.createElement(tag);
    if (typeof text === 'string') node.textContent = text;
    return node;
  };
  const button = (title, fn) => {
    const b = el('button', title);
    b.type = 'button'; b.onclick = fn;
    return b;
  };
  function shuffled(slides, previous) {
    const deck = slides.slice();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (deck.length > 1 && deck[0] === previous) {
      const j = 1 + Math.floor(Math.random() * (deck.length - 1));
      [deck[0], deck[j]] = [deck[j], deck[0]];
    }
    return deck;
  }
  customElements.define('remote-lesson', class extends HTMLElement {
    #root = this.attachShadow({mode:'closed'});
    #request; #release; #timer; #blocked = false;
    connectedCallback() {
      this.translate = false;
      document.addEventListener('cloud-session', this.reload);
      document.addEventListener('visibilitychange', this.reload);
      window.addEventListener('pagehide', this.clear);
      window.addEventListener('pageshow', this.reload);
      window.addEventListener('storage', this.storage);
      this.reload();
    }
    disconnectedCallback() {
      document.removeEventListener('cloud-session', this.reload);
      document.removeEventListener('visibilitychange', this.reload);
      window.removeEventListener('pagehide', this.clear);
      window.removeEventListener('pageshow', this.reload);
      window.removeEventListener('storage', this.storage);
      this.clear();
    }
    storage = event => {
      if ((!event.key || event.key === SKEY('cloud')) && !CLOUD.readerUntil()) {
        this.#blocked = true;
        this.clear();
      }
    };
    clear = () => {
      this.#request?.abort();
      clearTimeout(this.#timer);
      this.#release?.(); this.#release = null;
      this.#root.replaceChildren();
    };
    reload = async () => {
      this.clear();
      if (this.#blocked || !this.isConnected || document.hidden || !CLOUD.readerUntil()) return;
      this.#timer = setTimeout(this.clear, Math.min(2147483647, CLOUD.readerUntil() - Date.now()));
      const {signal} = this.#request = new AbortController();
      try {
        const meta = await CLOUD.readLesson('title', signal);
        if (signal.aborted || typeof meta.title !== 'string' || !meta.title.trim() ||
            !Object.hasOwn(C.SUBJECTS, meta.subject) ||
            (this.filter !== 'all' && this.filter !== meta.subject) ||
            !meta.title.toLowerCase().includes(this.keyword)) return;
        const open = button('🔒 ' + meta.title, async () => {
          open.disabled = true;
          try {
            const lesson = await CLOUD.readLesson('body', signal);
            if (signal.aborted) return;
            if (meta.title !== lesson.title || meta.subject !== lesson.subject ||
                !Array.isArray(lesson.slides) || !lesson.slides.length ||
                !lesson.slides.every(s => s && typeof s.title === 'string' && typeof s.image === 'string' &&
                  Array.isArray(s.labels) && s.labels.every(l => l && ['no','zh','en'].every(k => typeof l[k] === 'string')))) throw Error();
            this.read(lesson);
          } catch { if (!signal.aborted) this.clear(); }
          finally { open.disabled = false; }
        });
        open.className = 'px-btn lpack mt';
        open.style.cssText = 'width:100%;overflow-wrap:anywhere';
        open.style.setProperty('--sc', C.SUBJECTS[meta.subject].color);
        open.replaceChildren(el('b','🔒 ' + meta.title), el('small', C.SUBJECTS[meta.subject].name));
        const sheet = document.querySelector('link[href^="css/style.css"]');
        if (!sheet) throw Error();
        // 沿用原站樣式表，保留封閉的圖文區，避免進入一般課程索引及助教。
        this.#root.append(sheet.cloneNode(), el('style','@media print { :host { display:none!important } }'), open);
      } catch { if (!signal.aborted) this.clear(); }
    };
    read(lesson) {
      const body = this.parentElement, panel = body.parentElement;
      const hidden = [...body.children, panel.querySelector('.tabs')].filter(n => n && n !== this && !n.hidden);
      const top = window.scrollY;
      const card = this.#root.querySelector('.lpack');
      const {signal} = this.#request;
      const urls = new Set();
      const queue = new Map();
      const started = new WeakSet();
      let active = 0;
      // 每張圖以固定位置等候解碼，移出預讀區的未開始工作直接取消。
      const pump = () => {
        while (!signal.aborted && queue.size && active < 2) {
          const [slot, slide] = queue.entries().next().value;
          queue.delete(slot);
          observer?.unobserve(slot);
          started.add(slot);
          active++;
          this.loadImage(slot, slide, signal, urls).catch(() => {
            if (!signal.aborted) this.clear();
          }).finally(() => { active--; pump(); });
        }
      };
      const items = new WeakMap();
      const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
        for (const {target,isIntersecting} of entries) {
          if (isIntersecting && target.isConnected && !started.has(target)) queue.set(target, items.get(target));
          else queue.delete(target);
        }
        pump();
      }, {rootMargin:'480px 0px'});
      const page = el('html');
      page.className = 'learn lp';
      page.style.cssText = 'height:auto;display:block;overflow-wrap:anywhere';
      const head = el('div'); head.className = 'row lp-head';
      const title = el('div'); title.className = 'grow lp-title';
      title.append(el('small', C.SUBJECTS[lesson.subject].name), el('b', lesson.title));
      const exit = button('✕ 離開', () => {
        this.reload();
        window.scrollTo(0,top);
      });
      const mode = button('', () => { LEARN_UI.toggleRead(); syncMode(); });
      const syncMode = () => {
        const light = document.documentElement.classList.contains('read-light');
        page.classList.toggle('read-light', light);
        mode.textContent = light ? '🌙 深色' : '📖 閱讀模式';
      };
      syncMode();
      exit.className = mode.className = 'px-btn small';
      const action = (text, fn) => {
        const b = button(text, fn);
        b.className = 'px-btn';
        b.style.cssText = 'min-height:48px;min-width:0;white-space:normal;padding:8px';
        return b;
      };
      const toggle = action('🎲 隨機出圖', () => {
        if (deck) browse();
        else next();
      });
      head.style.flexWrap = 'wrap';
      toggle.style.flexBasis = '100%';
      toggle.style.order = '6';
      head.append(exit,title,toggle,mode);
      const full = el('div');
      const slots = new Map();
      const observe = slot => {
        if (started.has(slot)) return;
        if (observer) observer.observe(slot);
        else queue.set(slot,items.get(slot));
      };
      for (const slide of lesson.slides) {
        const section = el('section'); section.className = 'lp-body t-card';
        const strip = el('div'); strip.className = 'lp-type-row';
        const type = el('div',slide.page ? '第 ' + slide.page + ' 頁' : '圖解');
        type.className = 'lp-type'; strip.append(type);
        const slot = el('div','讀取圖片中…');
        slot.className = 'dim small-t';
        slot.style.cssText = 'display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;aspect-ratio:1.65;max-height:68vh;width:100%;margin:8px auto';
        section.append(strip,el('h3',slide.title),slot);
        const rows = el('div'); rows.className = 'lp-steps';
        for (const label of slide.labels) {
          const row = el('div'); row.className = 'lp-step';
          const info = el('div');
          info.append(el('strong',label.zh),el('div',label.en));
          if (label.source) {
            const source = el('small',label.source); source.className = 'dim';
            info.append(source);
          }
          if (label.note) info.append(el('aside','待確認　' + label.note));
          row.append(el('b',label.no),info); rows.append(row);
        }
        section.append(rows);
        full.append(section);
        items.set(slot,slide);
        slots.set(slide,{slot,rows});
      }
      const home = button('回到頁首 ↑', () => window.scrollTo(0,0));
      home.className = 'px-btn small mt';
      full.append(home);
      let deck, current, position;
      const resetView = () => {
        observer?.disconnect();
        queue.clear();
        if (current) {
          const {slot,rows} = slots.get(current);
          rows.before(slot);
          slot.removeAttribute('data-quiz');
          if (slot.firstChild instanceof HTMLImageElement) slot.firstChild.alt = current.title;
        }
        window.scrollTo(0,0);
      };
      const browse = () => {
        resetView();
        deck = current = null;
        toggle.textContent = '🎲 隨機出圖';
        page.replaceChildren(head,full);
        for (const {slot} of slots.values()) observe(slot);
        pump();
      };
      const next = () => {
        resetView();
        if (!deck || position === deck.length) {
          deck = shuffled(lesson.slides,current);
          position = 0;
        }
        current = deck[position++];
        toggle.textContent = '📋 返回整頁瀏覽';
        const section = el('section'); section.className = 'lp-body t-card';
        const progress = el('div', '第 ' + position + ' / ' + deck.length + ' 張');
        progress.setAttribute('aria-live','polite');
        const {slot} = slots.get(current);
        slot.dataset.quiz = '';
        if (slot.firstChild instanceof HTMLImageElement) slot.firstChild.alt = '抽考圖片';
        const rows = el('div'); rows.className = 'lp-steps';
        const render = visible => {
          reveal.textContent = visible ? '🙈 隱藏答案' : '👀 看答案';
          reveal.setAttribute('aria-expanded',String(visible));
          rows.replaceChildren();
          for (const label of current.labels) {
            const row = el('div'); row.className = 'lp-step';
            row.append(el('b',label.no));
            if (visible) {
              const info = el('div');
              info.append(el('strong',label.zh),el('div',label.en));
              row.append(info);
            }
            rows.append(row);
          }
        };
        const controls = el('div');
        controls.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
        const reveal = action('', () => render(reveal.getAttribute('aria-expanded') !== 'true'));
        controls.append(reveal,action('🎲 下一張',next));
        render(false);
        section.append(progress,slot,rows,controls);
        page.replaceChildren(head,section);
        observe(slot);
        pump();
      };
      this.#release = () => {
        observer?.disconnect(); queue.clear();
        this.#root.querySelector('dialog')?.close();
        for (const url of urls) URL.revokeObjectURL(url);
        hidden.forEach(n => n.hidden = false);
        body.classList.add('mt');
      };
      hidden.forEach(n => n.hidden = true);
      body.classList.remove('mt');
      card.hidden = true;
      this.#root.append(page);
      browse();
    }
    async loadImage(slot,slide,signal,urls) {
      const data = await CLOUD.readLesson('image',signal,slide.image);
      if (signal.aborted) return;
      const img = el('img');
      const url = URL.createObjectURL(data);
      urls.add(url);
      img.className = 'lp-img';
      img.style.cssText = 'min-height:0;min-width:0;max-height:100%;margin:0;object-fit:contain';
      img.src = url; img.title = '點圖放大'; img.tabIndex = 0;
      img.setAttribute('role','button');
      await img.decode();
      if (signal.aborted) return;
      img.onclick = () => {
        const box = el('dialog');
        box.className = 'img-zoom';
        box.style.cssText = 'margin:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;border:0';
        box.setAttribute('aria-label','放大圖片');
        const close = button('✕', () => box.close());
        close.className = 'px-btn small img-zoom-x'; close.setAttribute('aria-label','關閉');
        const stage = el('div'); stage.className = 'img-zoom-in';
        const large = el('img'); large.src = url; large.alt = img.alt;
        stage.append(large); box.append(close,stage);
        box.onclose = () => { box.remove(); img.focus({preventScroll:true}); };
        stage.onclick = () => box.close();
        this.#root.append(box);
        box.showModal();
      };
      img.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.click(); } };
      if (slot.hasAttribute('data-quiz')) img.alt = '抽考圖片';
      else img.alt = slide.title;
      slot.replaceChildren(img);
    }
  });
})();
