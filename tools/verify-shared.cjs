// Node 單機對照。只用合成資料，第三參數可加上另一份共用核心路徑。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const root=process.argv[2]||path.resolve(__dirname,'..')
const lock=JSON.parse(fs.readFileSync(path.join(root,'shared/lock.json')))
const local=path.join(root,'shared/game'),legacy=path.join(root,'js')
for(const [file,digest]of Object.entries(lock.files)){
  const b=fs.readFileSync(path.join(local,file))
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),digest)
  if(process.argv[3])assert.deepEqual(fs.readFileSync(path.join(process.argv[3],file)),b)
}
function exercise(dir){
 const ctx=vm.createContext({window:{QB:{subjects:[{id:'test',name:'Unit',theme:'math'}]}},PetArt:{ACC:{}},SP:{MAPS:{}},
 Store:{profile:{classes:{},activeClass:'knight',pets:{},bestiary:{},relicsUnlocked:[]},upg:()=>0,record(){},saveRun(s){this.encoded=JSON.stringify(s)},petXp(){return 0},saveProfile(){}},
 console,setTimeout:()=>{}})
 vm.runInContext('let seed=101;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);Date.now=()=>123456;const U={chance:p=>Math.random()<p,rnd:(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick:a=>a[Math.floor(Math.random()*a.length)],pickN:(a,n)=>a.slice(0,n),shuffle:a=>a.slice().sort(()=>Math.random()-.5)}',ctx)
 for(const n of ['content','content2','monsters','world','run']){
  vm.runInContext(fs.readFileSync(path.join(['content','run'].includes(n)?dir:legacy,n+'.js'),'utf8'),ctx,{filename:n+'.js'})
 }
 return JSON.parse(vm.runInContext('('+function(){
  const data=[]
  for(const c of C.CLASSES){
   const r=Run.create({mode:'free',cls:c.id,subjects:['test'],types:['single']},Array.from({length:20},(_,i)=>'q'+i))
   r.s.floor=1;r.s.phase='battle';r.s.mon={name:'Fixture',hp:400,maxHp:400,atk:10,traits:[],mechs:[],sp:'fixture'}
   r.p.lv=10
   const before=r.skills().map(k=>[k.id,r.skillOK(k)])
   const active=r.skills().find(k=>k.cd&&k.kind!=='elim')
   r.useSkill(active.id)
   const rounds=[]
   for(const ok of [true,false,true,true]){
    const ev=r.resolve({type:'single',id:r.s.queue[r.s.qi]},{ok})
    rounds.push([ev,JSON.parse(Store.encoded)])
   }
   r.s.mon.hp=1
   rounds.push([r.resolve({type:'single',id:r.s.queue[r.s.qi]},{ok:true}),JSON.parse(Store.encoded)])
   const abyss=Run.create({mode:'abyss',cls:c.id,subjects:['test'],types:['single']})
   data.push([c.id,before,rounds,abyss.s.map])
  }
  const a=Run.create({},[]);a.p.xp=17
  return JSON.stringify({data,left:a.xpLeft?.()})
 }.toString()+')()',ctx))
}
const base=exercise(legacy),shared=exercise(local)
assert.deepEqual(shared.data,base.data)
assert.equal(shared.left,23)
assert.equal(shared.data.length,8)
console.log('8 classes, 40 skills, 40 serialized turns, 8 maps and XP remaining OK')
