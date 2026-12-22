'use strict';
const OPT={model:{},unit(key,{title,a,b}){
 const main=document.querySelector('main'),head=document.querySelector('header');
 let db={},mode,alive=[],current=0;
 try{db=JSON.parse(localStorage.optom2Lecture)}catch{}
 if(db?.v!==1||!db.units||typeof db.units!=='object'||Array.isArray(db.units))db={v:1,units:{}};
 const progress=db.units[key]={seen:{...db.units[key]?.seen}};
 const list=()=>mode==='a'?a:b;
 function save(i){
  current=i;progress.last=list()[i].id;progress.seen[progress.last]=1;db.mode=mode;
  try{localStorage.optom2Lecture=JSON.stringify(db)}catch{}
  head.querySelectorAll('nav button').forEach((n,j)=>{n.setAttribute('aria-pressed',j===i);if(j===i&&n.parentNode.scrollWidth>n.parentNode.clientWidth)n.parentNode.scrollLeft=n.offsetLeft});
 }
 const notes={u5:'以講義為主，逐字稿為複習與搶答。',u6:'遺傳比例先圈分母，再數符合條件的格子。',u7:'面對病人，畫面左方是病人右眼 OD。',u8:'12/02 為未校訂轉錄，肌肉名稱依講義。',u9:'反光供初篩，需配合遮蓋測試。'};
 function detail(x,open=true){
  return `<details ${open?'open':''}><summary>${x.title}<small><b class="${x.tag==='老師說'?'gold':x.tag==='講義'?'':'bad'}">${x.tag}</b>　${x.src}</small></summary>${x.body.split('。').filter(Boolean).map((v,i)=>`<p>${i?v:'<strong>'+v+'</strong>'}。</p>`).join('')}${x.example?'<blockquote>自編判讀例｜'+x.example+'</blockquote>':''}</details>`
 }
 function quiz(x,guess,i){
  if(guess)x=x.guess;
  let order=guess?[0,1]:[2,0,1];
  return `<div class="quiz"><b>${guess?'先猜':'考題陷阱【自編】'}</b>　${x.q}<div class="row">${order.map(j=>`<button data-choice="${j}">${x.opts[j]}</button>`).join('')}${guess?'<button data-choice="-1">直接看</button>':''}</div><div role="status"></div></div>`
 }
 function go(i){
  const n=main.querySelectorAll('[data-step]')[i];if(mode==='b')n.open=true;
  n.scrollIntoView();save(i)
 }
 function render(m,at){
  alive.forEach(v=>v.destroy());alive=[];mode=m;
  head.innerHTML=`<div role="tablist" class="bar"><button role="tab" aria-selected="${m==='a'}">⚡ 考前直覺精講</button><button role="tab" aria-selected="${m==='b'}">📖 逐字稿全詳解</button></div><nav>${list().map((x,i)=>`<button aria-label="${x.title||x.take}">${i+1}${m==='b'?' '+x.title:''}</button>`).join('')}</nav>`;
  const tabs=head.querySelectorAll('[role=tab]');
  tabs.forEach((t,i)=>{
   t.onclick=()=>{if((i?'b':'a')===mode)return;
    render(i?'b':'a',i?b.findIndex(x=>x.id===a[current].ref[0]):Math.max(0,a.findIndex(x=>x.ref.includes(b[current].id))))};
   t.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();tabs[1-i].click();head.querySelectorAll('[role=tab]')[1-i].focus({preventScroll:true})}}
  });
  main.innerHTML=`<p><b>0${key[1]}　${title}</b>　<small>${notes[key]} ${m==='b'?'逐字稿依主題整理，可略讀不代表不考。':''}</small></p>`+(m==='a'?a.map((x,i)=>`<article data-step><small>0${i+1}　/　0${a.length}</small><h2>${x.take}</h2>${quiz(x,true,i)}<section hidden><div data-viz="${x.viz}"></div><blockquote>${/^講義|法則 講義|裂孔 1/.test(x.teacher)?'講義':'老師說'} · ${x.teacher}<br>${x.why}</blockquote>${quiz(x,false,i)}<details><summary>📖 展開這段逐字稿</summary>${x.ref.map(id=>detail(b.find(y=>y.id===id))).join('')}</details></section></article>`).join(''):
  `<button id="all">全部展開</button><div class="book"><aside>${b.map((x,i)=>`<button>${i+1} ${x.title}</button>`).join('')}</aside><div>${b.map((x,i)=>detail(x,i<2).replace('<details','<details data-step')).join('')}</div></div><p>這頁用了哪些錄音｜${({u5:'11/04-1、12/16',u6:'11/04-1、11/11-1、11/11-2、12/16',u7:'11/18-1、-2、-4、12/16',u8:'12/02、12/09-2、12/16',u9:'12/09-1、-2、視光學3、12/16'})[key]}。未收 11/04 期中檢討、視野與雙眼平衡，略去缺題幹的零碎作答。</p>`)+
  '<footer><button class="primary">✔ 看完，回列表</button></footer>';
  for(const group of [head.querySelectorAll('nav button'),main.querySelectorAll('aside button')])group.forEach((n,i)=>n.onclick=()=>go(i));
  main.querySelector('footer button').onclick=()=>parent===window?location.assign('../../index.html'):parent.postMessage({type:'lab-close'},'*');
  if(m==='b'){
   const all=main.querySelector('#all');
   all.onclick=()=>{let open=all.textContent==='全部展開';main.querySelectorAll('details').forEach(d=>d.open=open);all.textContent=open?'全部收合':'全部展開'}
  }else main.querySelectorAll('article').forEach((el,i)=>{
   el.querySelectorAll('[data-choice]').forEach(btn=>btn.onclick=()=>{
    const j=+btn.dataset.choice,section=el.querySelector('section');
    const question=btn.closest('.quiz'),test=question===el.querySelector('.quiz')?a[i].guess:a[i];
    question.querySelector('[role=status]').textContent=j<0?'':(j===test.ans?'答對了。':'再想想。')+(test.why||'答案是「'+test.opts[test.ans]+'」。試著用圖驗證。');
    if(section.hidden){section.hidden=false;alive.push(OPT.mount(section.firstElementChild,i))}
   })
  });
  save(at??0);if(at!=null)go(at)
 }
 addEventListener('scroll',()=>{const nodes=[...main.querySelectorAll('[data-step]')];const i=Math.max(0,nodes.findLastIndex(n=>n.getBoundingClientRect().top<=165));if(i!==current)save(i)},{passive:true});
 render(db.mode==='b'?'b':'a')
}};