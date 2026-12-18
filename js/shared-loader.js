// 依原載入順序，整頁只載入一套規則。直接開啟檔案也能遊玩。
const StudyCore=(()=>{
  const mode=new URLSearchParams(location.search).get('sharedCore')
  const enabled=mode==='1'
  const versions={
    "battle.js": "c3a91acb713efabf",
    "content.js": "d749b827f6a70b85",
    "pad.js": "aded9afab35c0ea6",
    "run.js": "1854faca1f6846a5"
}
  function load(name){
    const file=name+'.js'
    if(!Object.hasOwn(versions,file))throw Error('未知的遊戲模組')
    const url=enabled?'shared/game/'+file+'?v='+versions[file]:'js/'+file+'?v=242'
    document.write('<script src="'+url+'"></script>')
  }
  return Object.freeze({enabled,load,version:enabled?'3.1.1':'v241'})
})()
