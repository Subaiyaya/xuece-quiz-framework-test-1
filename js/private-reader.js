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
  const style = `
    :host { display:block; color:#eaf1f7; font:16px/1.5 system-ui,sans-serif; overflow-wrap:anywhere }
    button,select { font:inherit; color:inherit; border:1px solid #61989d; border-radius:8px;
      background:#173b48; padding:9px 13px; cursor:pointer; max-width:100% }
    button:hover {background:#215368} button:disabled {opacity:.46; cursor:default}
    button.card { width:100%; margin:10px 0; text-align:left; color:#b5f4df; font-weight:bold }
    dialog { width:min(930px,94vw); box-sizing:border-box; max-height:93dvh; background:#112334; color:inherit;
      border:1px solid #547681; border-radius:14px; padding:clamp(10px,2vw,22px); overscroll-behavior:contain }
    dialog::backdrop { background:#030b17db }
    nav {display:flex; gap:6px; flex-wrap:wrap; align-items:center} select {flex:1; min-width:100px}
    h2 {font-size:1.15em; margin:14px 0} figure {margin:0; overflow:auto; max-height:52dvh; text-align:center}
    img {max-width:100%; vertical-align:middle; max-height:49dvh; cursor:zoom-in; object-fit:contain}
    img.big {max-width:none; max-height:none; cursor:zoom-out}
    section {display:grid; grid-template-columns:auto 1fr; gap:12px; padding:12px 0; border-bottom:1px solid #395360}
    b {background:#22625f; border-radius:7px; align-self:start; padding:5px 10px}
    strong {font-size:1.1em} small {color:#afc7d5} aside {color:#ffd385; margin-top:5px}
    @media(max-width:530px){button,select{padding:8px} nav select {order:4;flex-basis:100%}}
    @media print { :host,dialog {display:none!important} }
  `;
  customElements.define('remote-lesson', class extends HTMLElement {
    #root = this.attachShadow({mode:'closed'});
    #request; #image; #url; #timer; #blocked = false;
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
    releaseImage() {
      this.#image?.abort();
      if (this.#url) URL.revokeObjectURL(this.#url);
      this.#url = null;
    }
    clear = () => {
      this.#request?.abort();
      clearTimeout(this.#timer);
      this.releaseImage();
      this.#root.querySelector('dialog')?.close();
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
        open.className = 'card';
        this.#root.append(el('style',style), open);
      } catch { if (!signal.aborted) this.clear(); }
    };
    read(lesson) {
      const dialog = el('dialog'), nav = el('nav'), body = el('div'), jump = el('select');
      dialog.setAttribute('aria-label', lesson.title);
      jump.setAttribute('aria-label','選擇圖片');
      let index = 0;
      const back = button('上一張', () => show(index - 1));
      const next = button('下一張', () => show(index + 1));
      lesson.slides.forEach((s,i) => jump.add(new Option((i+1) + ' · ' + s.title,String(i))));
      jump.onchange = () => show(jump.selectedIndex);
      nav.append(back,jump,next,button('關閉', () => dialog.close()));
      dialog.append(nav,body);
      this.#root.append(dialog);
      dialog.onclose = () => { if (dialog.parentNode) { this.releaseImage(); dialog.remove(); } };
      const show = async i => {
        const s = lesson.slides[i];
        if (!s) return;
        this.releaseImage();
        const {signal} = this.#image = new AbortController();
        index = jump.selectedIndex = i;
        back.disabled = i === 0; next.disabled = i === lesson.slides.length - 1;
        const figure = el('figure','讀取中…');
        body.replaceChildren(el('h2',s.title + (s.page ? ' · 第 ' + s.page + ' 頁' : '')),figure);
        dialog.scrollTop = 0;
        try {
          const data = await CLOUD.readLesson('image',signal,s.image);
          if (signal.aborted) return;
          const img = el('img');
          img.src = this.#url = URL.createObjectURL(data);
          img.alt = s.title; img.tabIndex = 0; img.setAttribute('role','button');
          img.title = '放大或縮小';
          img.onclick = () => img.classList.toggle('big');
          img.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.click(); } };
          await img.decode();
          if (signal.aborted) return;
          figure.replaceChildren(img);
          for (const label of s.labels) {
            const row = el('section'), info = el('div');
            info.append(el('strong',label.zh),el('div',label.en),el('small',label.source));
            if (label.note) info.append(el('aside','待確認　' + label.note));
            row.append(el('b',label.no),info);
            body.append(row);
          }
        } catch { if (!signal.aborted) this.clear(); }
      };
      dialog.showModal();
      show(0);
    }
  });
})();
