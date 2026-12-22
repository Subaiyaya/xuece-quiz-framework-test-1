/* z2h 圖解：純函式，回傳 SVG 字串。viewBox 寬固定 340，字 ≥14。畫面左＝病人右眼 OD。 */
const FIG=(()=>{
const c={t:'#eef2ff',d:'#b0bcdf',g:'#ffd166',c:'#6ee7ff',r:'#ff9090',k:'#0b1020',w:'#d4e5f7',i:'#216577'};
const T=(x,y,s,f=c.t,z=15,a='middle')=>`<text x="${x}" y="${y}" style="fill:${f};font-size:${z}px;text-anchor:${a}">${s}</text>`;
const L=(x,y,X,Y,f=c.d,w=2,o=1,dash='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${f}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" ${dash&&`stroke-dasharray="${dash}"`}/>`;
const O=(x,y,r,f='none',s='none',w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const A=(x,y,X,Y,f=c.g)=>{const a=Math.atan2(Y-y,X-x),p=q=>`${(X-10*Math.cos(a+q)).toFixed(1)},${(Y-10*Math.sin(a+q)).toFixed(1)}`;
 return L(x,y,X-6*Math.cos(a),Y-6*Math.sin(a),f,3)+`<polygon points="${X},${Y} ${p(.5)} ${p(-.5)}" fill="${f}"/>`};
const S=(h,b,title)=>`<svg viewBox="0 0 340 ${h}" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg"><title>${title}</title>${b}</svg>`;
/* 鐘面：lv={鐘點:1淡|2中|3最黑}，未列的一律 1 */
function clock(x,y,r,lv,cap,sub){let b=O(x,y,r+3,'#0c1329','#39497d',1);
 for(let h=1;h<=6;h++){const a=h*Math.PI/6,v=lv[h]||1,s=Math.sin(a),k=Math.cos(a);
  b+=L(x+r*s,y-r*k,x-r*s,y+r*k,v===3?c.g:c.t,[0,1.5,3.5,6][v],[0,.35,.7,1][v]);
  b+=T(x+(r+14)*s,y-(r+14)*k+5,h,v>1?c.g:c.d,14)}
 return b+T(x,y+r+40,cap,c.t,15)+T(x,y+r+60,sub,c.g,15)}
const clocks=(list,title)=>S(176,list.map((v,i)=>clock(list.length===2?90+160*i:58+112*i,64,34,v[0],v[1],v[2])).join(''),title);
/* 單列雙眼：s={od:[dx,dy],os:[dx,dy],cover:'od'|'os',arrow:{eye,from,to},dot:{od,os},note} dx 為畫面座標 */
function eyes(y,s){let b='';[['od',95,'右眼 OD'],['os',245,'左眼 OS']].forEach(([k,x,n])=>{
  const [dx,dy]=s[k]||[0,0],big=s.big===k;
  b+=`<ellipse cx="${x}" cy="${y}" rx="46" ry="26" fill="${c.w}"/>`+O(x+dx,y+dy,17,c.i)+O(x+dx,y+dy,big?13:9,'#071327');
  if(s.dot)b+=O(x+s.dot[k],y,4,'#fff',c.g,1.5);
  if(s.lid===k)b+=`<path d="M${x-48} ${y}Q${x} ${y-54} ${x+48} ${y}Q${x} ${y+2} ${x-48} ${y}Z" fill="#b28d88"/>`;
  if(s.cover===k)b+=`<rect x="${x-52}" y="${y-32}" width="104" height="64" rx="10" fill="#4a5578" fill-opacity=".82"/>`+T(x,y+5,'遮住',c.t,15);
  b+=T(x,y+46,n,c.c,14)});
 b+=T(170,y+5,'鼻',c.d,14);
 if(s.arrow){const x=s.arrow.eye==='od'?95:245;b+=A(x+s.arrow.from,y-34,x+s.arrow.to,y-34)}
 return b+(s.note?T(170,y+68,s.note,c.g,15):'')}
const scenes=(list,title)=>S(list.length*124+4,list.map((s,i)=>eyes(48+i*124,s)).join(''),title);
/* 眼肌圖：on=亮的肌肉，ring={肌肉:次數}，off=失去作用 */
const POS={RSR:[42,40],RIO:[138,40],RLR:[30,90],RMR:[150,90],RIR:[42,140],RSO:[138,140],LIO:[202,40],LSR:[298,40],LMR:[190,90],LLR:[310,90],LSO:[202,140],LIR:[298,140]};
function muscles({on=[],ring={},off=[],foot=''},title){let b='';
 [[90,'R'],[250,'L']].forEach(([x,e])=>{b+=O(x,90,20,c.i,'#448fa2');
  Object.entries(POS).filter(([m])=>m[0]===e).forEach(([m,[X,Y]])=>{const q=ring[m]||0,o=off.includes(m),h=on.includes(m)||q===3;
   const a=Math.atan2(Y-90,X-x);b+=L(x+22*Math.cos(a),90+22*Math.sin(a),X-25*Math.cos(a),Y-20*Math.sin(a),h?c.g:c.d,h?4:1.5,o?.3:.8,o?'3 5':'');
   for(let i=0;i<q;i++)b+=`<rect x="${X-20-3*i}" y="${Y-13-3*i}" width="${40+6*i}" height="${26+6*i}" rx="${11+2*i}" fill="none" stroke="${q===3?c.g:c.c}" stroke-width="1.6"/>`;
   b+=T(X,Y+5,o?m.slice(1)+' ✕':m.slice(1),o?c.r:h?c.g:c.t,15)})});
 return S(212,b+T(90,182,'右眼 OD',c.c,14)+T(250,182,'左眼 OS',c.c,14)+T(170,204,foot,c.g,15),title)}
function prism(title){const it=[[13,0,'內偏 Eso','BO',0],[-13,0,'外偏 Exo','BI',180],[0,-9,'偏上 Hyper','BD',-90],[0,9,'偏下 Hypo','BU',90]];
 return S(190,it.map(([dx,dy,n,p,a],i)=>{const x=44+84*i;return `<ellipse cx="${x}" cy="40" rx="34" ry="21" fill="${c.w}"/>`+O(x+dx,40+dy,12,c.i)+O(x+dx,40+dy,6,'#071327')
  +`<polygon points="24,0 -18,-20 -18,20" transform="translate(${x} 98) rotate(${a})" fill="#6ee7ff" fill-opacity=".2" stroke="${c.c}" stroke-width="2"/>`+T(x,146,n,c.t,14)+T(x,170,p,c.g,18)}).join(''),title)}
function cross(title){return S(190,L(170,22,170,158,c.g,4)+L(80,90,260,90,c.c,4)+T(182,34,'090°：−1.00 D',c.g,15,'start')+T(262,80,'180°',c.c,15)+T(262,112,'−3.00 D',c.c,15)
 +T(70,40,'較正',c.g,15)+T(70,60,'球面＋軸',c.g,15)+T(170,182,'相差 2.00 → 柱鏡 −2.00 DC',c.t,15),title)}
function focal(title){return S(170,`<path d="M250 25Q300 80 250 135" fill="none" stroke="${c.r}" stroke-width="5"/>`+T(292,152,'視網膜',c.r)+`<ellipse cx="42" cy="80" rx="13" ry="44" fill="#6ee7ff" fill-opacity=".2" stroke="${c.c}" stroke-width="2"/>`
 +L(55,46,250,106,c.d,1.5,.6)+L(55,114,250,54,c.d,1.5,.6)+L(135,60,135,100,c.t,3,.5)+T(135,124,'焦線 1',c.d)+T(135,144,'離得遠：淡',c.d,14)+L(215,58,215,102,c.g,6)+T(208,30,'焦線 2',c.g)+T(208,48,'離得近：黑',c.g,14)+T(42,146,'霧視',c.c)+T(42,164,'＋正鏡',c.c,14),title)}
function retina(title){const r=(y,n,s,f)=>`<rect x="66" y="${y}" width="264" height="42" rx="10" fill="${f}" fill-opacity=".16" stroke="${f}"/>`+T(78,y+27,n,c.t,15,'start')+T(320,y+27,s,f,15,'end');
 return S(172,A(30,24,30,148,c.t)+T(30,16,'光',c.t)+r(12,'神經節細胞、視神經','紅綠',c.r)+r(65,'（中間各層）','',c.d)+r(118,'感光細胞、RPE','藍黃',c.g)+T(30,168,'外層',c.d,14),title)}
function moon(title){const p=(x,low)=>{const y=62,r=36,R=48,f=low?[0,1]:[1,0];return O(x,y,r,'#a8472f')+`<path d="M${x-r} ${y}A${r} ${r} 0 0 ${f[0]} ${x+r} ${y}A${R} ${R} 0 0 ${f[1]} ${x-r} ${y}Z" fill="${c.g}"/>`};
 return S(172,p(90,1)+p(250,0)+T(90,122,'近視 Myopia')+T(90,146,'亮月牙在下',c.g)+T(250,122,'遠視 Hyperopia')+T(250,146,'亮月牙在上',c.g)+T(170,168,'限 1 公尺以上，太近會相反',c.r,14),title)}
function nul(title){const z=(x,a)=>`<polyline fill="none" stroke="${a<8?c.g:c.d}" stroke-width="3" points="${Array.from({length:9},(_,i)=>`${x-36+9*i},${54+(i%2?-a:a)}`).join(' ')}"/>`;
 return S(160,z(58,4)+z(170,14)+z(282,24)+T(58,104,'向左看')+T(170,104,'正前方')+T(282,104,'向右看')+T(58,126,'抖最小',c.g)+T(170,152,'臉就轉向右，讓眼睛停在左邊',c.g),title)}
return {clocks,scenes,muscles,prism,cross,focal,retina,moon,nul}})();
/* 圖號對照：每張圖就這樣呼叫 */
const FIGS={
F1:()=>FIG.focal('霧視後兩條焦線都在視網膜前，離視網膜較近的那條看起來最黑'),
F2:()=>FIG.clocks([[{6:3},'只有 6 最黑','軸 180°'],[{6:3,1:2},'6 最黑，1 次之','軸約 7°'],[{6:3,1:3},'6、1 一樣黑','軸 15°']],'三種鐘面反應與負柱軸'),
F3:()=>FIG.clocks([[{6:3},'−1.50','還不夠'],[{1:2,2:2,3:2,4:2,5:2,6:2},'−1.75','等黑＝終點'],[{3:3},'−2.00','反轉＝過頭']],'負柱鏡逐步增加時的鐘面變化'),
F4:()=>FIG.cross('裂孔板量到的兩個方向畫成光學十字'),
F5:()=>FIG.retina('Köllner 法則的視網膜位置'),
F6:()=>FIG.scenes([{od:[14,0],note:'① 遮之前：右眼偏向鼻側'},{od:[0,0],cover:'os',arrow:{eye:'od',from:18,to:-22},note:'② 遮左眼：右眼向外回正 → 內斜視'}],'單邊遮蓋看到右眼內斜視'),
F7:()=>FIG.scenes([{od:[-14,0],cover:'od',note:'① 右眼被遮，躲在後面向外飄'},{cover:'os',arrow:{eye:'od',from:-22,to:18},note:'② 遮板換邊：右眼向內回正 → 外偏'}],'交替遮蓋看到外隱斜'),
F8:()=>FIG.prism('四種偏位與中和稜鏡，以右眼為例，三角形尖端指向偏的方向'),
F9:()=>FIG.muscles({foot:'外側是直肌，內側是斜肌，斜肌上下顛倒'},'面對病人的眼外肌位置圖'),
F10:()=>FIG.muscles({on:['RMR','LLR'],foot:'病人向左看：右 MR＋左 LR 一起出力'},'向左看的配偶肌'),
F11a:()=>FIG.muscles({ring:{RSR:1,RIO:1,LIR:1,LSO:1},foot:'① 左眼高：右眼上排＋左眼下排'},'Parks 第一步'),
F11b:()=>FIG.muscles({ring:{RSR:2,RIO:1,LIR:1,LSO:2,RIR:1,LIO:1},foot:'② 向右看較大：各眼的畫面左排'},'Parks 第二步'),
F11c:()=>FIG.muscles({ring:{RSR:2,RIO:2,LIR:1,LSO:3,RIR:2,LIO:1,LSR:1},foot:'③ 頭左歪較大：圈「／」→ 左眼 SO'},'Parks 第三步'),
F12:()=>FIG.scenes([{os:[15,9],lid:'os',big:'os',note:'左眼：眼皮垂、朝外下、瞳孔大'}],'左側第三對腦神經完全麻痺'),
F13:()=>FIG.nul('眼震最小點在左方時的震幅'),
F14:()=>FIG.scenes([{dot:{od:3,os:-3},note:'正常：兩眼都略偏鼻側，而且對稱'},{os:[-15,0],dot:{od:3,os:-3},note:'左眼內斜：光點落在瞳孔的顳側'}],'Hirschberg 正常與左眼內斜的角膜反光'),
F15:()=>FIG.moon('1 公尺以上的瞳孔月牙方向')};
const FIGS2=(()=>{
const c={t:'#eef2ff',d:'#b0bcdf',g:'#ffd166',c:'#6ee7ff',r:'#ff9090',i:'#216577'};
const T=(x,y,s,f=c.t,z=15,a='middle')=>`<text x="${x}" y="${y}" style="fill:${f};font-size:${z}px;text-anchor:${a}">${s}</text>`;
const L=(x,y,X,Y,f=c.d,w=2,dash='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${f}" stroke-width="${w}" stroke-linecap="round" ${dash?`stroke-dasharray="${dash}"`:''}/>`;
const O=(x,y,r,f='none',s='none',w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const S=(h,b,t)=>`<svg viewBox="0 0 340 ${h}" role="img" aria-label="${t}" xmlns="http://www.w3.org/2000/svg"><title>${t}</title>${b}</svg>`;
/* N1：κ 角與 λ 角（角度誇大） */
const N1=()=>S(274,O(235,105,62,'#0c1329','#39497d',2)
 +L(20,105,297,105,c.d,2,'5 5')+L(30,55,293,126,c.g,3)+L(30,55,187,105,c.c,3)
 +L(187,74,187,95,c.i,5)+L(187,115,187,136,c.i,5)
 +O(30,55,6,c.t)+O(187,105,5,c.c)+O(215,105,5,c.g)+O(293,126,6,c.r)
 +T(30,38,'目標')+T(64,126,'瞳孔軸',c.d,14)+T(138,152,'瞳孔中心',c.c,14)+T(228,92,'節點',c.g,14)+T(276,186,'中央窩',c.r,14)+L(284,171,291,136,c.r,1.5)
 +T(170,214,'黃線＋灰線＝κ 角：節點看不到',c.g)+T(170,238,'藍線＋灰線＝λ 角：實際量到的',c.c)+T(170,262,'角度為了看清楚有放大',c.d,14),
 'κ 角用節點，λ 角用瞳孔中心');
/* N2：從頭頂往下看右眼，直肌 23 度、斜肌 51 度 */
const N2=()=>{const p=(x,deg,dir,col,name,main)=>{const a=deg*Math.PI/180,s=Math.sin(a),k=Math.cos(a),y=112;
  const e=dir>0?[x-62*s,y+62*k]:[x-62*s,y-62*k],b=dir>0?[x+34*s,y-34*k]:[x+34*s,y+34*k];
  return O(x,y,40,'#0c1329','#39497d',2)+L(x,48,x,176,c.d,1.5,'4 5')+L(b[0],b[1],e[0],e[1],col,7)+O(b[0],b[1],6,c.t)
   +T(x,40,'前（瞳孔）',c.d,14)+T(x-62,116,'鼻',c.d,14)+T(x+60,116,'顳',c.d,14)+T(x,202,name,col)+T(x,224,main,c.t,14)};
 return S(256,T(170,18,'從頭頂往下看「右眼」',c.t)+p(88,23,1,c.c,'上、下直肌 23°','主要：上下')+p(252,51,-1,c.g,'上、下斜肌 51°','主要：旋轉')
  +T(170,250,'虛線＝視線，白點＝接在眼球的位置',c.d,14),'直肌與視線夾 23 度，斜肌夾 51 度')};
/* N3：右眼 24-2，視野上方鼻側階梯 */
const N3=()=>{const X=x=>170+x*4.6,Y=y=>120-y*3.6;let b=L(X(-31),120,X(26),120,c.d,1)+L(170,Y(25),170,Y(-25),c.d,1);
 [[21,-9,9],[15,-15,15],[9,-21,21],[3,-27,21]].forEach(([y,l,r])=>[y,-y].forEach(v=>{for(let x=l;x<=r;x+=6){
  const bad=v>0&&v<=9&&x<=-15,blind=x===15&&Math.abs(v)===3;
  b+=bad?`<rect x="${X(x)-8}" y="${Y(v)-8}" width="16" height="16" rx="3" fill="${c.r}"/>`:O(X(x),Y(v),blind?7:3.5,blind?c.g:c.t)}}));
 return S(270,T(170,18,'右眼 24-2（病人自己看到的畫面）')+b+T(32,56,'鼻側',c.c)+T(32,76,'到 30°',c.c,14)+T(306,56,'顳側',c.d)+T(306,76,'到 24°',c.d,14)
  +T(170,234,'黃點＝盲點附近，在右邊 → 右眼',c.g)+T(170,258,'紅塊＝上方鼻側階梯 → 下方纖維受損',c.r,14),'右眼 24-2 視野與上方鼻側階梯')};
return {N1,N2,N3}})();
