(() => {
  const {cards, tools, tips, warm, mix} = Z2H;
  const labels = ['🔥 速刷','🌱 暖身','① 散光','② 色覺','③ 遮蓋','④ 眼肌','⑤ 注視與檢影','＋ 視野','🧰 總表'];
  const first = [0,0,1,4,9,12,18,21,22];
  const core = [1,3,4,9,11,14,17,19];
  const group = i => cards.slice(first[i]-1, first[i+1]-1);
  const main = document.querySelector('main'), nav = document.querySelector('nav');
  const bank = window.OptomMockBank?.questions || [];
  let state = {v:1, tab:0, ans:{}};
  try {
    const x = JSON.parse(localStorage.getItem('optom2Z2H'));
    if (x?.v===1 && Number.isInteger(x.tab) && labels[x.tab] && x.ans && typeof x.ans==='object') state=x;
  } catch {}
  function el(parent,tag,text,cls) {
    const node = document.createElement(tag);
    if (text) node.textContent=text;
    if (cls) node.className=cls;
    parent.append(node);
    return node;
  }
  function button(parent,label,click,cls) {
    const b=el(parent,'button',label,cls);
    b.onclick=click;
    return b;
  }
  function save() {
    try {localStorage.setItem('optom2Z2H',JSON.stringify(state));} catch {}
    const ok=bank.filter(q=>q.answer===state.ans[q.n]).map(q=>q.n);
    tabs.forEach((b,i)=>{
      const ids=i>=2 && i<=6 ? group(i).flatMap(c=>c.qs) : [];
      b.textContent=labels[i]+(ids.length?' '+ids.filter(n=>ok.includes(n)).length+'/'+ids.length:'');
      b.setAttribute('aria-pressed',i===state.tab);
    });
    document.querySelector('header small').textContent='精講練習　已答對 '+ok.length+'／25　・　與模考分開記錄';
  }
  function mask(box) {
    const items=[...box.querySelectorAll('mark')].map(m=>[m,m.textContent]);
    let hidden=false;
    const toggle=button(box,'🙈 遮住自測',()=>{
      hidden=!hidden;
      toggle.textContent=hidden?'顯示全部':'🙈 遮住自測';
      items.forEach(([m,t])=>{
        const w=m.getBoundingClientRect().width;
        m.textContent=hidden?'':t;
        if(hidden){
          const b=button(m,'？',()=>m.textContent=t,'z-mask');
          b.style.width=Math.max(34,w)+'px';
          b.setAttribute('aria-label','顯示答案');
        }
      });
    });
    box.prepend(toggle);
  }
  function quiz(parent,n) {
    const d=el(parent,'details','','z-q'), head=el(d,'summary');
    const q=bank.find(x=>x.n===n);
    if(!q){head.textContent='題庫沒有載入，請回列表重新打開。';return;}
    const body=el(d,'div');
    function draw() {
      body.replaceChildren();
      const a=state.ans[n];
      head.textContent='✍️ 馬上寫第 '+n+' 題'+(a===q.answer?'　✅ 這題會了':'');
      el(body,'p',q.stem);
      q.choices.forEach((s,j)=>{
        const l='ABCD'[j];
        const b=button(body,l+'　'+s,()=>{state.ans[n]=l;draw();save();});
        if(!a)return;
        b.disabled=true;
        if(l===q.answer){b.className='right';b.append('　✓ 正解');}
        else if(l===a){b.className='wrong';b.append('　✗ 你的答案');}
      });
      if(a){
        q.explain.forEach(t=>el(body,'p',t));
        button(body,'再寫一次',()=>{delete state.ans[n];draw();save();});
      }
    }
    draw();
  }
  function figure(parent,id) {
    const f=el(parent,'figure','','z-fig');
    const img=el(f,'div');
    const show=k=>{img.dataset.fig=k;img.innerHTML=(FIGS[k]||FIGS2[k])();};
    show(id);
    if(id==='F11a'){
      let i=0;
      const row=el(f,'div','','row');
      const prev=button(row,'上一步',()=>move(-1)), count=el(row,'span'), next=button(row,'下一步',()=>move(1));
      function move(delta){
        i+=delta;
        show('F11'+'abc'[i]);
        prev.disabled=i===0;next.disabled=i===2;count.textContent=(i+1)+'／3';
      }
      move(0);
    }
  }
  function card(c) {
    const n=cards.indexOf(c)+1;
    const box=el(main,'article');box.id='g'+n;
    el(box,'small',c.qs.length?'模考第 '+c.qs.join('、')+' 題':'延伸補充 · 本卷無直接對應題');
    el(box,'h2',c.title);
    el(box,'h3','💡 白話秒懂');
    el(box,'div','','z-plain').innerHTML=c.parts[0];
    const grid=el(box,'div','',c.fig!=='-'?'z-grid':'');
    if(c.fig!=='-')figure(grid,c.fig);
    const why=el(grid,'div');
    el(why,'h3','🧠 原理與圖解');
    el(why,'div').innerHTML=c.parts[1];
    const pair=el(box,'div','','z-pair');
    const note=el(pair,'div','','z-note');
    el(note,'h3','⚡ 30 秒速記口訣');
    const mem=el(note,'div');mem.innerHTML=c.parts[2];mask(mem);
    const pit=el(pair,'div','','z-pit');
    el(pit,'h3','💣 老師最愛挖的坑');
    el(pit,'div').innerHTML=c.parts[3];
    c.qs.forEach(q=>quiz(box,q));
  }
  function start(){
    if(parent===window) location.href='../../index.html';
    else parent.postMessage({type:'optom2-mock-open'},'*');
  }
  function render(i,jump) {
    state.tab=i;save();
    main.replaceChildren();
    const h=el(main,'h1',i===0?'🔥 考前 5 分鐘 · 8 個核心':labels[i]);
    h.tabIndex=-1;
    if(i===0){
      el(main,'p','依 12/16 搶答與課堂重點整理。先遮住答案，自己說一次再核對。預測題不代表實際命中率。');
      const fast=el(main,'div'), list=el(fast,'div','','z-fast');
      core.forEach(n=>{
        const c=cards[n-1], a=el(list,'article');
        el(a,'h2',c.title);
        el(a,'div').innerHTML=c.parts[2];
        button(a,'去學這個考點 →',()=>render(first.findLastIndex(x=>x<=n),n));
      });
      mask(fast);
      el(main,'div').innerHTML=tips;
    } else if(i===1)el(main,'div').innerHTML=warm;
    else if(i===8){
      el(main,'div').innerHTML=mix;
      const table=el(main,'table','','z-tools');
      const row=el(el(table,'thead'),'tr');
      ['工具','✓ 能測','✕ 不能或限制','條件'].forEach(t=>el(row,'th',t));
      const body=el(table,'tbody');
      tools.forEach(r=>{const tr=el(body,'tr');r.forEach(t=>el(tr,'td',t));});
    } else group(i).forEach(card);
    main.querySelectorAll('table').forEach(t=>{
      const names=[...t.querySelectorAll('th')].map(th=>th.textContent);
      if(names.length<4)return;
      t.classList.add('z-wide');
      t.querySelectorAll('tbody tr').forEach(r=>[...r.cells].forEach((td,k)=>td.dataset.label=names[k]));
    });
    const row=el(main,'div','','row');
    if(i)button(row,'← 上一組',()=>render(i-1));
    if(i<8)button(row,labels[i+1]+' →',()=>render(i+1));
    if(parent===window)el(main,'p','回到題庫 → 視光學二期末考 → 期末 25 題高命中預測模考');
    button(main,parent===window?'回到刷題地牢':'🔥 期末 25 題高命中預測模考（限時 30 分鐘）',start,'primary');
    if(parent!==window)button(main,'✔ 看完，回列表',()=>parent.postMessage({type:'lab-close'},'*'));
    tabs[i].scrollIntoView({inline:'center',block:'nearest'});
    h.focus({preventScroll:true});scrollTo(0,0);
    if(jump)document.getElementById('g'+jump).scrollIntoView();
  }
  const tabs=labels.map((name,i)=>button(nav,name,()=>render(i)));
  render(state.tab);
})();
