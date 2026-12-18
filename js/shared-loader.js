// 依原載入順序，整頁只載入一套規則。直接開啟檔案也能遊玩。
const StudyCore=(()=>{
  const mode=new URLSearchParams(location.search).get('sharedCore')
  // 舊版未記錄引擎選擇。保留既有進度的原版規則，進行中的筆擊局優先。
  const key=SKEY('combatMode')
  function select(){
    let explicit=mode==='0'||mode==='1'
    try{
      const prev=localStorage.getItem(key)
      if(!explicit&&(prev==='0'||prev==='1'))return prev
      const run=localStorage.getItem(SKEY('run'))
      const legacy=['profile','qstats','wrong','learn','settings'].some(k=>localStorage.getItem(SKEY(k))!==null)
      const choice=explicit?mode:run&&run!=='null'?(JSON.parse(run)?.ink?'1':'0'):legacy?'0':'1'
      try{localStorage.setItem(key,choice)}catch{}
      return choice
    }catch{return explicit?mode:'0'}
  }
  const enabled=select()==='1'
  const versions={
    "battle.js": "c3a91acb713efabf",
    "content.js": "d749b827f6a70b85",
    "pad.js": "89616092d9c8f8e4",
    "run.js": "1854faca1f6846a5"
}
  function load(name){
    const file=name+'.js'
    if(!Object.hasOwn(versions,file))throw Error('未知的遊戲模組')
    const url=(enabled||name==='pad')?'shared/game/'+file+'?v='+versions[file]:'js/'+file+'?v=244'
    document.write('<script src="'+url+'"></script>')
  }
  return Object.freeze({enabled,load,version:enabled?'3.2.1':'v241'})
})()
