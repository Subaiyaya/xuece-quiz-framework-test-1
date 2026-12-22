'use strict';
(()=>{
const cyan='#6ee7ff',gold='#ffd166',red='#ff9090',dim='#a3b4dc',
 T=(x,y,t,c=dim)=>`<text x="${x}" y="${y}" style="color:${c}">${t}</text>`,
 C=(x,y,r,f,stroke='none',w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${stroke}" stroke-width="${w}"/>`,
 L=(x,y,X,Y,c=dim,w=2)=>`<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="${w}"/>`,
 D=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(2),
 rad=n=>n*Math.PI/180, side=['右眼 OD','左眼 OS'],centers=[78,222],
 views={},defaults={},M=OPT.model;
function define(name,init,calc,view){defaults[name]=init;M[name]=calc;views[name]=view}
function eyes(pos,extra=()=>'',cn=false){
 return centers.map((x,i)=>{
  const [dx,dy]=pos[i],big=cn&&i;
  return `<ellipse cx="${x}" cy="94" rx="57" ry="35" fill="#d4e5f7"/><g data-eye="${i}" transform="translate(${dx} ${dy})">${C(x,94,24,'#216577','#448fa2')+C(x,94,big?20:14,'#071327')}</g>`+
  (big?`<path d="M165 94Q222 18 279 94Z" fill="#b28d88"/>`:'')+extra(x,i)+T(x,150,side[i],cyan)
 }).join('')+L(150,82,143,108)+L(143,108,157,108)+T(150,128,'鼻')+T(22,47,'耳側')+T(278,47,'耳側')+T(150,178,'面對病人 · 位移已放大')
}
const kind=['正位','EP','XP','RET','RXT','Alt XT','RHT'],test=['單邊遮蓋','交替遮蓋','加稜鏡'];
function pose(s){
 const {type:t,board:b,fix}=s,p=s.test===2?s.p:0,dev=[0,10,-10,17,-17,-17,10][t],m=Math.abs(dev)-p;
 const pos=[0,1].map(i=>((b<0&&t<3)||i===fix)?[0,0]:t===6?[0,(i?1:-1)*m]:[(i?-1:1)*Math.sign(dev)*m,0]);
 return {pos,m,dev}
}
define('cover',i=>({type:[2,4,3,4][i],test:[1,0,0,2][i],board:i===0?0:-1,fix:1,p:0,slow:0,pause:0,seen:0}),s=>{
 const {pos,m,dev}=pose(s),watch=1-s.board,old=s.old||pos;
 const delta=watch>1?0:s.type===6?pos[watch][1]-old[watch][1]:(pos[watch][0]-old[watch][0])*(watch?-1:1);
 const dir=!delta?'不動':s.type===6?delta>0?'向下':'向上':delta>0?'向內':'向外';
 return {pos:s.hold?old:pos,m,dev,dir,watch,base:dev<0?'BI':s.type===6?watch===1?'BU':'BD':dev?'BO':'—'}
},(s,{pick,btn})=>{
 let {board:b,m,dir,base,watch:w,type:t}=s;
 const board=`<g data-drag="board" transform="translate(${b<0?150:centers[b]} ${b<0?226:94})"><rect x="-51" y="-36" width="102" height="72" rx="26" fill="#778399" fill-opacity=".74" stroke="#dce6ff"/>${T(0,6,'拖曳遮板','#fff')}</g>`;
 let msg=b<0?(s.old?t===5?'維持剛才的注視眼。':t<3?'恢復融像。老師說先不管拿開時的回正，只看未遮眼。':'慣用左眼恢復注視，右眼回到偏位。':'先遮一眼，觀察另一眼。'):
 `盯病人${side[w]} · ${dir}${dir==='不動'?'':`回正 → 原在${({向內:'外側 Exo',向外:'內側 Eso',向上:'下方 Hypo',向下:'上方 Hyper'})[dir]} → ${base}`}`;
 if(s.test===0&&b<0&&s.seen===3&&!s.detected)msg+=' 兩側都未見斜視，可能正位或隱斜。';
 if(s.test===1&&b>=0&&dir!=='不動')msg+='，示例總量 '+Math.abs(s.dev)+'Δ。';
 if(s.test===0&&b>=0)msg+=s.detected?'。有斜視。':s.seen===3?'。未見斜視，可能正位或隱斜。':'。拿開後再測另眼。';
 if(s.test===1)msg+=' ⚠ 分不出斜視或隱斜。';
 if(s.test===2)msg=`外斜 17Δ − BI ${s.p}Δ ＝ ${m}Δ。${m<0?'反向，過頭了，退回':m===0?'不動，已中和':m<=2?'幾乎不動，仍稍向內':'還在向內'}。老師估 17～18Δ。`;
 return [T(150,24,kind[t]+' · '+test[s.test],gold)+eyes(s.pos)+board+
 (s.test===2?`<path d="M15 217L65 198V236Z" fill="${cyan}"/>`+T(90,224,'BI'):b>=0&&!s.hold?T(150,223,dir+' '+(dir==='不動'?'':s.type===6?w?'↑':'↓':(dir==='向內')!==!!w?'→':'←'),gold):''),s.hold?'停在回正前，猜它會往哪裡動？':msg,
 pick('test',test)+(s.test===2?pick('p',[0,6,15,17,20],true):pick('type',kind))+
 btn('move',1,'遮左眼')+btn('move',0,'遮右眼')+btn('move',-1,'拿開')+btn('move',b===1?0:1,'快速換邊')+btn('slow',1-s.slow,'慢動作',s.slow)+btn('pause',1-s.pause,'停在回正前',s.pause)+(s.hold?btn('resume',0,'播放回正'):'')+'<small>單邊每次先拿開。快速換邊會切到交替測試。</small>',270]
});
define('record',()=>({rx:0,dist:0,n:20,f:10,side:1,dir:0,ph:0}),s=>{
 const {ph,dir,side:i,f,dist,n}=s,lat=ph&&dir<2?'':['R','L','Alt '][i];
 return {code:`${!ph&&f<10?10*f+'% ':''}${n}Δ ${lat}${['E','X','H','hypo'][dir]}${ph?'P':f<10?'(T)':'T'} (${dist?'N':'D'})`}
},(s,{pick,range,btn})=>[T(150,34,['戴矯正 cc','裸眼 sc'][s.rx])+T(150,79,s.code,gold)+T(150,117,'欄位齊全即可，考試照選項判斷'),
 (s.dist?'近':'遠')+'距離 '+(s.ph?'':s.f===10?'持續':'間歇 '+10*s.f+'% ')+(s.ph&&s.dir<2?'':['右眼','左眼','交替'][s.side])+['內','外','上','下'][s.dir]+(s.ph?'隱斜':'斜視')+s.n+'Δ',
 btn('example',0,'課例一')+btn('example',1,'課例二')+pick('rx',['cc','sc'])+pick('dist',['遠 D','近 N'])+pick('ph',['斜視 T','隱斜 P'])+pick('dir',['內','外','上','下'])+range('n','偏移 Δ',1,40,1)+(s.ph?'<small>隱斜沒有頻率，水平隱斜沒有左右。</small>':range('f','10 次出現幾次',1,10,1))+(s.ph&&s.dir<2?'':pick('side',s.ph?['右','左']:['右','左','交替'])),146]);

const dirs=['病人右上','正上','病人左上','病人右','正前','病人左','病人右下','正下','病人左下'],
 pairs=['RSR LIO','RSR＋RIO LSR＋LIO','RIO LSR','RLR LMR',' ','RMR LLR','RIR LSO','RIR＋RSO LIR＋LSO','RSO LIR'],
 muscles=['SR','IO','MR','IR','SO','LR'],all=['R','L'].flatMap(x=>muscles.map(m=>x+m));
define('gaze',i=>({d:[0,5,1,4][i],view:i===1?1:0,eye:0,bad:0,effect:i===3?3:0}),s=>{
 const pair=pairs[s.d].split(' '),x=s.d%3-1,y=Math.floor(s.d/3)-1;
 const pos=pair.map((p,i)=>{
  const k=p.includes(all[s.bad])?[1,.35,1.35,1][s.effect]:1;
  return s.effect===3&&i?[18,12]:[18*x*(y?1:k),13*y*k]
 });
 return {pair,pos,x,y}
},(s,{pick,btn})=>{
 let g=eyes(s.pos,undefined,s.effect===3),msg=s.pair.join(' ↔ ');
 if(s.d===4)msg='正前方，從這裡開始。';
 if(s.d===1||s.d===7)msg+=' 每眼兩條一起出力，分不出誰壞，所以畫 H 型。';
 centers.forEach((x,i)=>{
  let active=s.pair[i].split('＋').filter(Boolean),anti=active.map(a=>a[0]+muscles[(muscles.indexOf(a.slice(1))+3)%6]);
  if(s.view===2&&s.eye===i&&active.length)msg=active.join('＋')+' 收縮，同眼 '+anti.join('＋')+' 放鬆。';
  const sign=i?-1:1;
  g+=`<g opacity="${s.view===2&&s.eye!==i?.38:1}">`+C(x,254,26,'#213452',dim);
  muscles.forEach((m,j)=>{
   const name=(i?'L':'R')+m,on=active.includes(name)&&s.effect!==3,off=s.view===2&&s.eye===i&&anti.includes(name),
   color=on?cyan:off?red:dim,dx=sign*[0,-38,52,0,38,-52][j],dy=[-48,36,0,48,-36,0][j];
   g+=`<path d="M${x+dx*.76} ${254+dy*.76} ${m==='SO'?`L${x+sign*21} 231 L${x-sign*15} 245`:`L${x+dx*.25} ${254+dy*.25}`}" stroke="${color}" fill="none" stroke-width="${on?5:off?1.5:2}" stroke-dasharray="${off?'4 3':'none'}"/>`+T(x+dx,259+dy,m,color)
  });
  g+=C(x+sign*21,231,4,gold)+'</g>';
  if(s.view===1&&active.length)g+=L(x-42,321,x+42,321,cyan,6)
 });
 if(s.view===1&&s.d!==4)msg+=' 雙眼配偶肌等量支配。';
 if(s.effect===3)msg='左 CN III 完整麻痺示例，剩 LR、SO，外下偏、眼瞼下垂、瞳孔放大。';
 else if(s.effect)msg+=' '+all[s.bad]+(s.effect===1?' 受限':' 過度作用');
 g+=`<g data-drag="lamp">${C(150+118*s.x,29+18*s.y,23,'transparent')+C(150+118*s.x,29+18*s.y,9,gold,'#fff')}</g>`+T(150,346,'金點為滑車 · 上方光球可拖動');
 return [g,msg,`<div class="pad">${dirs.map((v,i)=>btn('d',i,v,i===s.d)).join('')}</div>`+pick('view',['配偶肌','Hering','Sherrington'])+(s.view===2?pick('eye',side):'')+btn('case',0,'課例 · 左 IO 過強')+`<select aria-label="哪條肌肉">${all.map((v,i)=>`<option value="${i}" ${i===s.bad?'selected':''}>${v}</option>`).join('')}</select>`+pick('effect',['正常','受限','過度作用','左 CN III']),358]
});
const sets=[['RIR RSO LSR LIO','LIR LSO RSR RIO'],['RSR RIR LSO LIO','LSR LIR RSO RIO'],['RSR RSO LIR LIO','LSR LSO RIR RIO']];
define('parks',()=>({steps:[0,1,0]}),s=>{
 const count=Object.fromEntries(all.filter(a=>!a.endsWith('MR')&&!a.endsWith('LR')).map(m=>[m,s.steps.filter((v,i)=>sets[i][v].includes(m)).length]));
 return {count,winner:Object.keys(count).find(k=>count[k]===3)||''}
},(s,{btn})=>{
 let g='',n=s.steps.length;
 centers.forEach((x,i)=>{
  g+=T(x,26,side[i])+`<polygon points="${[[-57,0],[-32,-64],[32,-64],[57,0],[32,64],[-32,64]].map(([a,b])=>[a+x,b+110]).join(' ')}" fill="#1b2444" stroke="#8397c7"/>`;
  ['SR','IO','IR','SO'].forEach((m,j)=>{
   const name=(i?'L':'R')+m,num=s.count[name],X=x+(j%2?31:-31)*(i?-1:1),Y=j<2?74:164;
   for(let k=0;k<num;k++)g+=C(X,Y,22+4*k,'none',num===3?gold:cyan);
   g+=T(X,Y+5,name,num===3?gold:dim)+T(X,Y+49,num+'圈')
  })
 });
 return [g,s.winner?'三圈交集 → '+s.winner:['哪眼較高？','看哪邊更偏？','往哪歪頭更偏？'][n],s.steps.map((v,i)=>['高眼','注視','歪頭'][i]+(v?'左':'右')).join(' → ')+'<div class="row">'+(n<3?btn('step',0,'病人右')+btn('step',1,'病人左'):'')+btn('undo',0,'上一步')+btn('reset',0,'重來')+'</div><small>OS hypo 就是 OD hyper。限單一眼外肌麻痺。</small>',227]
});
define('read',()=>({move:0}),s=>({path:['0 0;230 0','0 0;110 0;230 0','230 0;0 48'][s.move]}),(s,{pick})=>[L(35,40,265,40)+L(35,88,265,88)+`<g transform="translate(${s.move===2?0:230} ${s.move===2?48:0})">${C(35,40,10,gold)}<animateTransform attributeName="transform" type="translate" values="${s.path}" dur="1.6s" calcMode="${s.move===1?'discrete':'linear'}"/></g>`,['追視連續跟隨。','掃視在注視點之間跳動。','回掃 ↙ 跳到下一行。'][s.move],pick('move',['滑動','跳動','換行回掃']),126]);

define('dial',i=>({axis:i===2?142:180,c:-1.5,ct:i===3?-2:0,trial:180,fog:i===1?1:0,plus:0,tick:0}),s=>{
 const {axis,c,ct,trial,fog,plus}=s,A=fog?s.tick*.5:0,S=fog?1:-.5;
 const blur=[1,2,3,4,5,6].map(k=>Math.abs(S+c*Math.sin(rad(30*k-axis))**2-ct*Math.sin(rad(30*k-trial))**2-A));
 const best=Math.min(...blur),lines=blur.flatMap((v,i)=>v-best<.02?[i+1]:[]);
 const mid=S-A+(c-ct)/2,r=Math.hypot(c*Math.cos(rad(2*axis))-ct*Math.cos(rad(2*trial)),c*Math.sin(rad(2*axis))-ct*Math.sin(rad(2*trial)))/2;
 return {blur,lines,A,focus:[mid-r,mid+r],axes:lines.map(k=>(k*30+plus*90)%180||180)}
},(s,{pick,range})=>{
 let g=C(150,97,76,'#f6f5ec');
 s.blur.forEach((v,i)=>{
  const a=rad((i+1)*30),x=Math.sin(a),y=-Math.cos(a),d=s.lines.includes(i+1)?0:v-Math.min(...s.blur),l=Math.round(195*d/(d+.42));
  g+=L(150-68*x,97-68*y,150+68*x,97+68*y,`rgb(${l},${l},${l})`,4)+T(150+87*x,102+87*y,i+1)+T(150-87*x,102-87*y,i+7)
 });
 g+=`<ellipse cx="143" cy="248" rx="74" ry="44" fill="#1b2444" stroke="#93a6d1"/>`+L(215,204,215,287,red,3)+T(255,220,'網膜',red);
 s.focus.forEach((f,i)=>{
  let x=215+Math.min(78,24*f);
  g+=L(70,224+i*6,x,248,i?gold:cyan)+L(70,272-i*6,x,248,i?gold:cyan)+L(x,233,x,263,i?gold:cyan,4)+T(83+132*i,311,(i?'後焦':'前焦')+D(f)+' D',i?gold:cyan)
 });
 let msg=s.fog?'還不能定軸，先霧視。調節 '+s.A+' D':s.lines.length===6?'六條一樣黑。':s.lines.map(k=>k+'–'+(k+6)).join('、')+' 最黑。'+(s.lines.length===1?s.lines[0]+' × 30°'+(s.plus?' 再轉 90° → 正':' → 負')+'柱軸 '+s.axes[0]+'°':'等黑，取相鄰方向中點。');
 if(!s.fog&&s.ct===0&&s.lines.length===1&&s.axis%30!==0){
  const k=s.lines[0],near=s.blur[k%6]<s.blur[(k+4)%6]?k%6+1:(k+4)%6+1;
  msg+=' 旁線 '+near+' 較黑，往它微調。'+(s.axis===142?'依三份轉錄推定約 142°。':'')
 }
 if(!s.fog&&s.ct<s.c&&(s.trial-s.axis)%180===0&&s.lines.length===1)msg+=' 反轉！每次退 0.25 DC。';
 return [g,msg,'<small>示意，非驗光計算。鐘面讀的是線索，細軸再比兩旁。</small>'+range('axis','真軸 °',0,180,1)+pick('axis',[7,15,30,60,90,120,142,150,180],true)+range('c','散光 DC',-3,0,.25)+range('ct','試加 DC',-3,0,.25)+range('trial','試鏡軸 °',0,180,1)+pick('fog',['霧視恰當','霧視不足'])+(s.fog&&matchMedia('(prefers-reduced-motion: reduce)').matches?pick('tick',['0 D','0.5 D','1 D','1.5 D']):'')+pick('plus',['負柱軸','正柱軸']),325]
});
define('slit',()=>({sample:0,angle:180,marks:{},error:0}),s=>{
 const [a,p,q]=s.sample?[20,-.5,-2]:[180,1,-1.5],value=p+(q-p)*Math.sin(rad(s.angle-a))**2;
 const entries=Object.entries(s.marks).sort((a,b)=>b[1]-a[1]),[hi,lo]=entries;
 const principal=entries.every(([axis])=>(Number(axis)-a)%90===0);
 return {value,principal,rx:lo&&principal?D(hi[1])+' '+D(lo[1]-hi[1])+' ×'+hi[0].padStart(3,'0'):''}
},(s,{pick,btn,range})=>[C(150,102,80,'#38486a')+`<g transform="rotate(${-s.angle} 150 102)">${L(80,102,220,102,cyan,7)+L(150,32,150,172,dim)}</g>`+T(150,207,'MPMVA '+D(s.value)+' D',gold)+T(150,235,Object.entries(s.marks).map(([a,v])=>a+'° '+D(v)).join(' ｜ ')),!s.principal?'這筆不在主子午線，轉到最清或最差再記。':s.rx||'記下第一條後，轉 90° 再記另一條。',pick('sample',['例一 180°','例二 20°'])+range('angle','窄縫 °',0,180,5)+btn('mark',0,'記到十字')+btn('turn',0,'轉 90°')+pick('error',['正解','忘了相減','軸寫成較負'])+`<p class="${s.error?'bad':''}">${['先找最清與最差兩條主子午線。','柱鏡要算兩方向之差，不能直接抄第二筆。','負柱在軸上沒有柱力，要取較正方向。'][s.error]}</p>`,250]);
define('light',i=>({od:i===1?0:2,os:0,kd:i===1?2:.5,ks:.5,mask:0,rate:15,p:0}),s=>{
 const shift=[s.od,s.os],k=[s.kd,s.ks],i=s.od!==0?0:1,d=shift[i],base=d>0?'BO':d<0?'BI':'';
 const residual=shift.map((v,j)=>s.mask?0:v-(j===i?Math.sign(v)*s.p/s.rate:0));
 const reflex=k.map((v,j)=>v-residual[j]),diff=reflex[1-i]-reflex[i];
 return {i,d,base,residual,reflex,diff,prism:Math.abs(d)*s.rate}
},(s,{pick,range,btn})=>{
 let {i,d,base,residual,reflex,diff}=s;
 let g=eyes(residual.map((v,j)=>[(j?-1:1)*v*8,0]),(x,j)=>s.mask===j+1?C(x,94,39,'#626c83')+T(x,99,'遮住','#fff'):C(x+(j?-1:1)*[s.kd,s.ks][j]*8,94,4,'white',gold)+T(x,30,(reflex[j]>0?'鼻側 ':reflex[j]<0?'顳側 ':'中央 ')+Math.abs(+reflex[j].toFixed(2))+' mm',gold));
 let msg=s.mask?'未遮眼正對光源，只剩 κ。換邊比較。':s.od&&s.os?'雙眼都設了偏移，請先把注視眼設為 0。':!d?(diff?'只有 κ 不對稱，未設定斜視。考慮偏心注視，需配合遮蓋測試。':'反光對稱。'):`${side[i]} ${d>0?'內斜':'外斜'} ${base} · ${Math.abs(d)} mm ≈ ${Math.abs(d)*15}～${Math.abs(d)*22}Δ。${s.prism}Δ 中和眼位。${s.p>s.prism?'已過量。':''}`;
 if(!s.mask)msg+=' 反光差 '+Math.abs(+diff.toFixed(2))+' mm。'+(s.kd!==s.ks?'κ 不等，不能直接換算。':'');
 return [g,msg,btn('preset',0,'右內斜 2 mm')+btn('preset',1,'只有 κ 不等')+pick('mask',['雙眼','遮右眼','遮左眼'])+range('od','右眼 s mm',-3,3,.5)+range('os','左眼 s mm',-3,3,.5)+range('kd','右眼 κ mm',-2,2,.5)+range('ks','左眼 κ mm',-2,2,.5)+pick('rate',[15,22],true)+range('p','稜鏡 Δ · '+base,0,66,1)+'<small>以 Δ/mm 換算。2～3 秒內看完，避免稜鏡適應。</small>',193]
});
define('red',()=>({tab:0,cause:0,near:0,error:0}),s=>({bright:[true,false,false,false,true][s.cause],where:s.error===2?'任意方向':s.error===s.near?'下方':'上方'}),(s,{pick})=>{
 const g=eyes([[0,0],[0,0]],(x,i)=>C(x,94,!i&&!s.tab&&s.cause===2?10:23,i||s.tab?'#bd443a':s.bright?s.cause===4?'#fff8cd':'#ff9966':'#612a31')+(!i&&s.tab?`<path transform="rotate(${s.error===2?90:s.where==='下方'?0:180} ${x} 94)" d="M55 94Q78 120 101 94A23 23 0 0 1 55 94" fill="#ffe5a6"/>`:''));
 return [g,s.tab?'病人右眼月牙在'+s.where:'病人右眼較'+(s.bright?'亮':'暗')+'。'+['光離開黃斑，色素吸收少。','離中和點遠。','進出光少。','介質混濁。','腫瘤反光。'][s.cause],pick('tab',['誰比較亮','月牙在哪'])+(s.tab?pick('error',['近視','遠視','散光'])+pick('near',['≥ 1 m','＜ 1 m'])+(s.near?'<b class="bad">方向相反，會判錯</b>':''):pick('cause',['斜視','度數較高','瞳孔較小','白內障','視網膜母細胞瘤'])),194]
});
define('moh',()=>({raw:3,method:0}),s=>({net:s.raw-[1.25,.75,1][s.method]}),(s,{range,pick})=>[T(150,36,'50 cm → 2.00 D')+T(150,80,D(s.raw)+' − '+[1.25,.75,'1.00'][s.method]+' = '+D(s.net)+' D',gold),s.method?'講義新係數':'原始法扣 2.00 − 0.75 = 1.25 D',range('raw','檢影 D',-5,8,.25)+pick('method',['原始法','嬰兒','兒童']),112]);
define('gene',()=>({mode:0,dad:0,mom:1,group:0,hint:0}),s=>{
 const xr=!s.mode,m=xr?[['X','X'],['X','x'],['x','x']][s.mom]:s.mode===1?['a','a']:['A','a'],f=xr?[s.dad?'x':'X','Y']:['A','a'];
 const cells=m.flatMap(a=>f.map(b=>{const boy=b==='Y',ill=xr?a==='x'&&(boy||b==='x'):s.mode===1?[a,b].includes('A'):a+b==='aa';
 return {boy,ill,code:a+b,carrier:!ill&&(xr?!boy&&[a,b].includes('x'):s.mode===2&&a!==b),inGroup:!xr||!s.group||boy===(s.group===1)}}));
 const pool=cells.filter(x=>x.inGroup),pct=k=>100*pool.filter(x=>x[k]).length/pool.length;
 return {cells,m,f,ill:pct('ill'),carrier:pct('carrier')}
},(s,{pick})=>{
 const symbol=(x,y,boy,ill,carrier)=>`<rect x="${x-13}" y="${y-13}" width="26" height="26" rx="${boy?0:13}" fill="${ill?gold:'#121b36'}" stroke="${cyan}" stroke-width="2"/>`+(carrier?s.mode?`<path d="M${x} ${y-12}v24${boy?'h-12v-24Z':'a12 12 0 0 1 0 -24'}" fill="${cyan}"/>`:C(x,y,5,cyan):'');
 let g=L(95,29,205,29)+L(150,29,150,55)+L(56,55,244,55)+symbol(95,29,true,s.mode===1||!s.mode&&s.dad,s.mode===2)+symbol(205,29,false,!s.mode&&s.mom===2,s.mode===2||!s.mode&&s.mom===1)+T(49,34,'父')+T(250,34,'母');
 s.cells.forEach((c,i)=>{
  let x=114+i%2*104,y=155+Math.floor(i/2)*66;
  g+=`<g opacity="${c.inGroup?1:.32}">${L(56+i*62,55,56+i*62,80)+symbol(56+i*62,80,s.mode?i%2:c.boy,c.ill,c.carrier)}<rect x="${x-50}" y="${y-25}" width="100" height="62" rx="9" fill="#233251"/>${T(x,y,c.code,cyan)+T(x,y+23,c.ill?'患病':c.carrier?'帶因':'正常',c.ill?gold:dim)}</g>`;
  if(i<2)g+=T(x,120,'父 '+s.f[i])+T(34,y+i*66+10,'母 '+s.m[i])
 });
 return [g,`${['全部子代','兒子','女兒'][s.group]} · 患病 ${s.ill}%　帶因 ${s.carrier}%${s.mode?'，男女機率相同。':''}`,pick('mode',['紅綠 XR','藍黃 AD','AR 補充'])+(!s.mode?pick('dad',['正常爸','異常爸'])+pick('mom',['正常媽','帶因媽','異常媽']):s.mode===1?'Aa × aa':'<b>教科書補充</b> · Aa × Aa')+pick('group',['所有小孩','只看兒子','只看女兒'])+'<small>方男圓女，金色患病，點或半填為帶因。小寫 x 代表異常 X。常染色體方格每格皆可為男女。</small>'+pick('hint',['男多隔代','父傳子','代代男女相當','正常雙親生患兒'])+['傾向 XR','確認父傳子可排除 X 連鎖','傾向 AD','男女相當時傾向 AR'][s.hint]+'，小家系不能定論。',270]
});
const sites=['水晶體','感光細胞與 RPE','神經節細胞','視神經','視皮質'];
define('layer',i=>({site:i===2?1:0}),s=>({blue:s.site<2}),(s,{pick})=>{
 const color=i=>i===s.site?gold:dim;
 let g=C(98,93,70,'#172648',dim)+L(166,93,226,93,color(3),13)+C(252,93,26,'#283455',color(4),5)+`<ellipse cx="52" cy="93" rx="13" ry="38" fill="${color(0)}"/>`;
 [1,2].forEach((i)=>g+=`<path d="M120 ${23+i*7}Q${226-20*i} 93 120 ${163-7*i}" stroke="${color(i)}" stroke-width="6" fill="none"/>`);
 [[52,93],[156,58],[141,105],[202,93],[252,93]].forEach(([x,y],i)=>g+=`<g data-k="site" data-v="${i}">${C(x,y,20,'transparent')+C(x,y,11,'#0b1020')+T(x,y+5,i+1,color(i))}</g>`);
 return [g+T(150,191,sites[s.site],gold),s.blue?'藍黃 Tritan · HRR、D-15、City University':'紅綠 · HRR、D-15、City University、Ishihara、Dvorine、CVTME',pick('site',sites.map((v,i)=>i+1+' '+v))+(s.blue?'<small>Ishihara、Dvorine、CVTME 測不到藍黃。</small>':'')+(s.site===0?'水晶體變黃吸藍光，不屬視網膜分層。':'')+'<p>Lantern 用於職業紅綠燈模擬。早期藍黃也可能轉為紅綠。</p>',210]
});
define('sort',()=>({item:0,answer:-1}),s=>({correct:s.item%2}), (s,{pick,btn})=>[T(150,55,['雙眼對稱','突然叫錯顏色','長期穩定','單眼變差','男性明顯較多','藍黃軸較多'][s.item],cyan),s.answer<0?'更像哪一類？':(s.answer===s.correct?'答對了':'再想想')+'，較像'+['先天','後天'][s.correct],pick('answer',['先天','後天'])+btn('item',(s.item+1)%6,'下一題'),90]);
define('cone',()=>({type:0,level:0}),s=>({peaks:[559,531,419].map((v,i)=>i!==s.type?v:s.level===2?null:v+s.level*(i===0?-14:14))}),(s,{pick})=>[s.peaks.map((v,i)=>v?`<polyline fill="none" stroke="${[red,cyan,gold][i]}" stroke-width="3" points="${Array.from({length:265},(_,x)=>[x+18,151-120*Math.exp(-(((x+370-v)/34)**2))]).join(' ')}"/>`+T(58+92*i,178,['L','M','S'][i]+' '+v,[red,cyan,gold][i]):'').join('')+L(18,151,282,151),['正常峰值 nm','色弱 · 峰值偏移量僅示意','二色視 · 缺一類錐功能'][s.level],pick('type',['Protan','Deutan','Tritan'])+pick('level',['正常','色弱','二色視']),192]);

OPT.mount=(el,i)=>{
 const name=el.dataset.viz,init=defaults[name],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let s=init(i),timer,drag;
 const btn=(k,v,t,on)=>`<button data-k="${k}" data-v="${v}" ${on==null?'':'aria-pressed="'+!!on+'"'}>${t}</button>`,
 pick=(k,labels,numeric)=>`<div class="row">${labels.map((t,j)=>btn(k,numeric?t:j,t,s[k]===(numeric?t:j))).join('')}</div>`,
 range=(k,t,min,max,step)=>`<label>${t}　<b>${s[k]}</b></label><div class="row">${btn(k,Math.max(min,s[k]-step),'−')}<input type="range" aria-label="${t}" data-range="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}">${btn(k,Math.min(max,s[k]+step),'＋')}</div>`;
 el.innerHTML='<figure><div></div><output aria-live="polite"></output></figure><div class="controls"></div>';
 const graph=el.querySelector('figure div'),out=el.querySelector('output'),controls=el.lastElementChild;
 function draw(keep=false,animate=false){
  const before=JSON.parse(el.dataset.state||'{}'),state={...s,...M[name](s)};
  el.dataset.state=JSON.stringify(state);
  const [g,msg,html,h]=views[name](state,{btn,pick,range});
  graph.innerHTML=`<svg viewBox="0 0 300 ${h}" role="img" aria-label="${msg}">${g}</svg>`;
  out.textContent=msg;
  if(reduced)graph.querySelectorAll('animateTransform').forEach(n=>n.remove());
  if(!reduced&&animate){
   const speed=s.slow?3:1;
   graph.querySelectorAll('[data-eye]').forEach((n,j)=>{
    const old=(name==='cover'?s.old:before.pos||before.residual?.map((v,j)=>[(j?-1:1)*v*8,0]))?.[j],next=(state.pos||state.residual?.map((v,j)=>[(j?-1:1)*v*8,0]))?.[j];
    if(old&&next)n.animate([old,next].map(([x,y])=>({transform:`translate(${x}px,${y}px)`})),{duration:450*speed,delay:name==='cover'?450*speed:0,fill:'backwards'})
   });
   if(name==='cover'&&before.board!==s.board)graph.querySelector('[data-drag]').animate([before.board,s.board].map(b=>({transform:`translate(${b<0?150:centers[b]}px,${b<0?226:94}px)`})),{duration:200*speed});
  }
  if(!keep)controls.innerHTML=html;
  if(name==='light'&&keep){
   const p=controls.querySelector('[data-range=p]');p.value=s.p;p.parentElement.previousElementSibling.lastElementChild.textContent=s.p
  }
  clearTimeout(timer);
  if(name==='dial'&&s.fog&&!reduced)timer=setTimeout(()=>{s.tick=(s.tick+1)%4;draw(true)},1700)
 }
 function change(k,v,keep=false){
  if(name==='cover'){
   if(k==='test'||k==='type'){s={...init(1),type:k==='test'?(v===2?4:s.type):v,test:k==='test'?v:s.test}}
   else if(k==='move'||k==='p'){
    if(k==='p'){s.p=v;v=s.board===1?0:1}
    if(s.board>=0&&v>=0&&v!==s.board&&!s.test)s.test=1;
    s.old=s.hold?s.old:pose(s).pos;s.board=v;s.fix=v<0?s.type===5?s.fix:1:1-v;
    if(v>=0&&!s.test){s.seen|=1<<v;if(M.cover(s).dir!=='不動')s.detected=true}
    s.hold=s.pause&&v>=0
   }else if(k==='resume')s.hold=false;
   else s[k]=v
  }else if(k==='example')s=v?{...init(i),dist:1,n:10,side:2,dir:1,f:2}:init(i);
  else if(k==='preset')s=init(v);
  else if(k==='case')s={...init(0),bad:7,effect:2};
  else if(k==='step')s.steps.push(v);
  else if(k==='undo')s.steps.pop();
  else if(k==='reset')s.steps=[];
  else if(k==='sample')s={...init(i),sample:v,angle:v?20:180};
  else if(k==='turn')s.angle=(s.angle+90)%180||180;
  else if(k==='mark'){
   const a=s.angle||180,other=(a+90)%180||180;
   if(!(other in s.marks))s.marks={};
   s.marks[a]=M.slit(s).value
  }else{
   s[k]=v;
   if(k==='ph'&&v&&s.side===2)s.side=0;
   if(k==='item')s.answer=-1;
   if(k==='mask'&&v)s.p=0;
   if(['od','os','mask','rate'].includes(k))s.p=0
  }
  draw(keep,['move','resume','p','case','d','effect','od','os','preset'].includes(k))
 }
 el.onclick=e=>{
  const n=e.target.closest('[data-k]');if(!n)return;
  const {k,v}=n.dataset;change(k,+v);
  controls.querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({preventScroll:true})
 };
 el.oninput=e=>{const n=e.target;if(n.dataset.range){change(n.dataset.range,+n.value,true);n.parentElement.previousElementSibling.querySelector('b').textContent=n.value}};
 el.onchange=e=>{if(e.target.matches('select'))change('bad',+e.target.value);else if(e.target.dataset.range){const k=e.target.dataset.range;draw();controls.querySelector(`[data-range="${k}"]`).focus({preventScroll:true})}};
 graph.onpointerdown=e=>{
  const n=e.target.closest('[data-drag]');if(!n)return;
  graph.setPointerCapture(e.pointerId);drag={n,x:e.clientX,y:e.clientY,t:n.getAttribute('transform')||''}
 };
 graph.onpointermove=e=>{if(drag){const scale=300/graph.clientWidth;drag.n.setAttribute('transform',`translate(${(e.clientX-drag.x)*scale} ${(e.clientY-drag.y)*scale}) ${drag.t}`)}};
 graph.onpointercancel=()=>{drag=null;draw()};
 graph.onpointerup=e=>{
  if(!drag)return;drag=null;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(graph.firstChild.getScreenCTM().inverse());
  if(name==='cover')change('move',p.y>165?-1:p.x<150?0:1);
  else change('d',(p.y<55?0:p.y<140?3:6)+(p.x<105?0:p.x<195?1:2))
 };
 draw();
 return {get:()=>JSON.parse(el.dataset.state),set:patch=>{Object.assign(s,patch);draw()},destroy:()=>clearTimeout(timer)}
}
})();
