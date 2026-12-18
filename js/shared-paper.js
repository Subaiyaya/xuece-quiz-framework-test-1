// 只在共用引擎模式載入。保留本站原有題號、儲存鍵與畫紙。
const Realm=(()=>{
  const storage={getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)}
  let active,hudFrame=0
  function releasePaper(){
    const wasBound=!!active
    active=null
    if(wasBound&&typeof PAD!=='undefined'&&PAD.open)PAD.toggle()
  }
  function power(r){
    const {p,s}=r
    return Math.max(1,Math.round(Math.max(1,p.atk-(s.bf.curse||0))*p.atkMul*(s.bf.elixir?1.5:1)*(1+(s.bf.rage||0))*(1+(p.fury||0)*Math.floor((1-p.hp/p.maxHp)*10))*100))/100
  }
  function subtract(mon,damage){mon.hp=Math.max(0,Math.round((mon.hp-damage)*5000)/5000)}
  function bindPaper(r,q,hud,end){
    const s=r.s
    if(!s.ink||s.ink.id!==q.id)s.ink={id:q.id,n:0,debt:0}
    active={r,q,hud,end}
    const id=q.subj||Store.EX[q.exam]?.subj
    // 區域主題會把 physics 轉成 mix，科目判定需保留題庫原始標記。
    const subject=QB.subjects.find(s=>s.id===id)
    const calc=q.calc===true||[id,subject?.theme,C.SUBJECTS[id]?.theme].some(t=>['math','calc','physics'].includes(t))
      || /^(數學|物理)(科|學)?$/.test(subject?.name)
    if(calc&&!PAD.open)PAD.toggle()
    const indicator=document.createElement('button')
    indicator.className='px-btn small';indicator.textContent='📝 計算紙'
    indicator.onclick=()=>PAD.toggle()
    document.querySelector('#qpanel')?.prepend(indicator)
    refresh()
  }
  function refresh(){
    const msg=document.querySelector('.pad-foot')
    if(!active||!msg)return
    const {r}=active,i=r.s.ink
    msg.textContent=i.n+' 筆 · 每筆 '+Number((power(r)/50).toFixed(4))+' · '+(50-i.n%50)+' 筆後反擊 · 答對補 '+i.debt+' HP'
  }
  document.addEventListener('inkstroke',()=>{
    if(!active||!document.querySelector('#qpanel')||!PAD.open)return
    const {r,q,hud,end}=active,{s,p}=r,i=s.ink
    if(!i||s.phase!=='battle'||i.id!==s.curQ||!p.hp)return
    subtract(s.mon,power(r)/50);i.n++
    if(i.n%50===0){
      let hit=Math.max(1,Math.round(r.monAtk()*p.hurtMul)-Math.max(0,p.def-(s.bf.rot||0)))
      const shield=Math.min(s.shield,hit)
      s.shield-=shield;hit=Math.min(p.hp,hit-shield)
      p.hp-=hit;i.debt+=hit;SFX.play('wrong');U.toast('反擊 −'+hit+' HP')
      if(p.hp<=0){
        if(p.revive>0){p.revive--;p.hp=r.has('phoenixheart')?p.maxHp:Math.round(p.maxHp*.5)}
        else if(r.useItemRaw('feather'))p.hp=Math.round(p.maxHp*.4)
        else{s.phase='dead';r.save();releasePaper();return end()}
      }
    }
    r.save()
    // 密集筆畫仍逐筆入帳，畫面只在下一個顯示畫格更新一次。
    if(!hudFrame)hudFrame=requestAnimationFrame(()=>{
      hudFrame=0
      if(active?.r===r && active.q===q){refresh();hud()}
    })
  })
  function answerPaper(r,q,res,ev){
    const {s,p}=r,i=s.ink
    if(!res.ok||!i||i.id!==q.id||!i.n)return 0
    const atk=power(r)
    subtract(s.mon,atk)
    const refund=r.heal(i.debt)
    if(refund)ev.push({t:'heal',v:refund})
    return atk
  }
  return {storage,bindPaper,releasePaper,answerPaper,refresh}
})()
