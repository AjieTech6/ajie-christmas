import {setupShare,decodePhoto} from './share.js'
import {enable} from './hands.js'
const $=id=>document.getElementById(id),c=$('sky'),g=c.getContext('2d'),pi=Math.PI,{sin,cos}=Math,clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),smooth=v=>v*v*(3-2*v),mix=(a,b,k)=>a+(b-a)*k
let seed=23801
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i)),cfg=new URLSearchParams(location.hash.slice(1))
for(const [key,initial] of Object.entries({txt:'愿今夜的星光，落在你身旁。',gift:'愿你一直有勇气，也一直有人陪。',bulb:'#ffc45f',snow:'76'})){
 const el=$(key);el.value=(cfg.get(key)??initial).slice(0,el.maxLength>0?el.maxLength:10)
}
$('txt').oninput=()=>$('greet').textContent=$('txt').value
$('txt').oninput()
function countdown(){
 const now=new Date(),holiday=new Date(now.getFullYear(),11,25)
 if(now>holiday)holiday.setFullYear(holiday.getFullYear()+1)
 const n=Math.floor((holiday-now)/1000),pad=v=>String(v).padStart(2,'0')
 $('count').textContent=Math.floor(n/86400)+' 天　'+pad(Math.floor(n/3600)%24)+' 时　'+pad(Math.floor(n/60)%60)+' 分　'+pad(n%60)+' 秒'
}
countdown();setInterval(countdown,1000)
$('clean').onclick=()=>{$('clean').ariaLabel=document.body.classList.toggle('clean')?'显示界面':'隐藏界面'}
$('picture').onclick=()=>$('files').click()
$('giftBtn').onclick=()=>{$('panel').hidden=false;$('gift').focus()}
$('tips').onclick=()=>$('help').click()
new MutationObserver(()=>$('hand').toggleAttribute('data-on',$('hand').textContent!=='手势')).observe($('hand'),{childList:true})
new MutationObserver(()=>{
 const on=$('sound').textContent.includes('暂停')
 $('sound').classList.toggle('playing',on)
 $('sound').ariaLabel=$('sound').title=on?'暂停音乐':'播放音乐'
}).observe($('sound'),{childList:true})
let timer
function say(s){$('msg').textContent=s;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,3200)}
if(typeof $('pop').showModal!=='function'){
 const dialog=$('pop')
 dialog.showModal=()=>{dialog.setAttribute('open','');dialog.open=true}
 dialog.close=()=>{dialog.removeAttribute('open');dialog.open=false;dialog.dispatchEvent(new Event('close'))}
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();dialog.returnValue=$('ok').value;dialog.close()}
}
function box(title,text,kind=''){
 $('title').textContent=title;$('copy').textContent=text;$('words').hidden=kind!=='wish';$('sharebox').hidden=kind!=='share';$('ok').textContent=kind==='wish'?'点亮星星':'关闭'
 $('pop').classList.toggle('writing',kind==='wish')
 $('preSave').hidden=kind!=='wish'||!isMaker
 $('cancelWish').hidden=$('clearWish').hidden=kind!=='wish'
 $('pop').returnValue='';$('ok').value=kind;$('pop').showModal()
}
const savedStar=$('starMessage'),draftKey='ajie.starMessage.v1'
const isMaker=!cfg.has('gift')&&!$('present').textContent.trim()
if(isMaker)try{savedStar.value=(localStorage.getItem(draftKey)||'').slice(0,54)}catch{}
const starHint=()=>savedStar.value?'修改后再点「预保存」并重新分享。点亮星星只预览，不会覆盖已保存的话。':'点亮星星可以预览。点「预保存」后再分享，朋友点星星就能看到这句话。'
$('pop').onclose=()=>{
 if($('pop').returnValue==='wish')lightWish($('words').value.trim()||'愿你平安喜乐')
}
$('clearWish').onclick=()=>{$('words').value='';$('words').focus()}
$('cancelWish').onclick=()=>$('pop').close()
$('preSave').onclick=()=>{
 const text=$('words').value.trim()
 if(!text){$('copy').textContent='先写一句想送给朋友的话，再预保存。';$('words').focus();return}
 savedStar.value=text
 let note='已预保存，点「分享」生成新链接。'
 try{localStorage.setItem(draftKey,text)}catch{note='已存到当前页面，请在关闭前分享。'}
 $('pop').close();say(note)
}
function playStar(){lightWish(savedStar.value.trim()||'愿你平安喜乐')}
$('wish').onclick=()=>{
 if($('pop').open)return
 if(!isMaker)return playStar()
 $('words').value=savedStar.value
 box('星光许愿',isMaker?starHint():'写下此刻的心愿，只在本页点亮。','wish')
 $('words').placeholder='愿你平安喜乐'
 $('words').focus()
}
$('help').onclick=()=>box('用手点亮圣诞树','点树身散开，再点星云聚拢。拖动旋转，点拍立得放大，点礼盒收祝福。点树顶星星直接播放，再点重播。制作时点「圣诞星」按钮编辑文字，预保存后再分享。\n开启手势后，张掌散开，移动手掌控制星云，握拳收回。捏合抓照片或礼物，松手放回。竖起食指约一秒播放星光文字。收起预览仍可识别。\n手势需联网加载模型，画面在浏览器处理。')
$('edit').onclick=()=>$('panel').hidden=false;$('done').onclick=()=>$('panel').hidden=true
$('clip').onclick=async()=>{try{await navigator.clipboard.writeText($('url').value);$('clip').textContent='已复制'}catch{$('url').select();$('clip').textContent='请长按复制'}}
function surface(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
function glow(ctx,x,y,r,color){let p=ctx.createRadialGradient(x,y,0,x,y,r);p.addColorStop(0,color);p.addColorStop(1,color.slice(0,7)+'00');ctx.fillStyle=p;ctx.fillRect(x-r,y-r,2*r,2*r)}
function dot(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.fill()}
let W,H,X,Y,S,bg,portrait,angle=0,offset=0,targetY=0,phase=0,open=false,last=0,wishAt=-10000,drag,focus=-1,fly=0,lastFocus=-1,held=null,handAt=-1e4
function resize(){
 W=innerWidth;H=innerHeight;const d=Math.min(devicePixelRatio,1.65)
 c.width=W*d;c.height=H*d;c.style.width=W+'px';c.style.height=H+'px';g.setTransform(d,0,0,d,0,0)
 portrait=W<=H;X=W*(portrait?.5:.639);Y=H*(portrait?.493:.497);S=Math.min(H*(portrait?.524:.649),W*(portrait?1.14:.59))
 bg=surface(W*d,H*d);const b=bg.getContext('2d');b.scale(d,d)
 const oldSeed=seed;seed=15236
 const sky=b.createLinearGradient(0,0,0,H)
 for(const [v,c] of [[0,'#030512'],[.41,'#06132b'],[.68,'#0c1c43'],[.73,'#112457'],[1,'#05081a']])sky.addColorStop(v,c)
 b.fillStyle=sky;b.fillRect(0,0,W,H)
 b.globalCompositeOperation='lighter'
 for(let i=0;i<(portrait?540:1100);i++){
  const x=rand()*W,y=H*rand()*.73
  dot(b,x,y,.12+1.25*rand()**8,'rgba(200,225,255,'+(.18+.75*rand())+')')
  if(i%36===0)glow(b,x,y,4+rand()*10,'#5499f938')
 }
 // Fine filaments grow upward from two continuous luminous ribbons.
 for(let j=0;j<2;j++){
  const paths=j?[[0,185],[130,188],[192,200],[245,230],[321,300],[369,329],[404,324],[470,263],[546,196],[602,174],[663,176],[751,188],[830,193],[892,219],[1025,307],[1100,334]]:
   [[0,314],[43,319],[113,294],[226,217],[281,194],[315,189],[362,196],[473,263],[561,309],[617,320],[701,292],[801,218],[858,194],[893,189],[950,206],[1043,265],[1100,300]]
  function wave(u){
   const xx=clamp(u,0,.99999)*1100,i=paths.findIndex(v=>v[0]>xx)-1
   const a=paths[Math.max(0,i-1)],p=paths[i],q=paths[i+1],e=paths[Math.min(paths.length-1,i+2)]
   const r=(xx-p[0])/(q[0]-p[0]),l=q[0]-p[0]
   const y=mix(p[1],q[1],smooth(r))+r*(1-r)*l*((1-r)*(q[1]-a[1])/(q[0]-a[0])-r*(e[1]-p[1])/(e[0]-p[0]))
   return H*(portrait?.38+(y/660-.38)*.99:y/660)
  }
  for(let i=-15;i<W+15;i++){
   const u=i/W,y=wave(u),r=H*(.15+.15*(.5+.5*sin(23*u+4*j))+.09*rand()),q=b.createLinearGradient(i,y-r,i,y+3)
   q.addColorStop(0,'#033fce00');q.addColorStop(.6,'#075bd725');q.addColorStop(.95,'#009aff56');q.addColorStop(1,'#59cdff08')
   b.globalAlpha=(.062+rand()**3*.29)*(.82+.26*sin(i*.36))
   b.fillStyle=q;b.fillRect(i,y-r,3.35,r+4)
  }
  b.globalAlpha=1
  const col=b.createLinearGradient(0,0,W,0)
  for(const [u,c] of [[0,'#0074ff'],[.21,'#0089ff'],[.32,'#00bcff'],[.5,'#0088ff'],[.73,'#0096ff'],[.86,'#00c3ff'],[1,'#006aff']])col.addColorStop(u,c)
  for(const [w,a] of [[62,.01],[33,.018],[21,.035],[13,.062],[9,.083],[6,.118],[4,.12],[2,.12]]){
   b.beginPath();for(let i=-20;i<W+20;i+=2)b.lineTo(i,wave(i/W))
   b.strokeStyle=col;b.globalAlpha=a;b.lineWidth=w*H/720;b.stroke();b.globalAlpha=1
  }
 }
 b.globalCompositeOperation='source-over'
 function poly(c,...p){b.fillStyle=c;b.beginPath();for(let i=0;i<p.length;i+=2)b.lineTo(p[i]*W,p[i+1]*H);b.closePath();b.fill()}
 function peak(x,y,r){
  const l=x-r,t=x+r,f=474
  const draw=(color,...a)=>poly(color,...a.map((v,i)=>v/(i%2?660:1100)))
  draw('#122555',l,f,x,y,t,f)
  draw('#0b183c',l,f,x,y,x-r*.18,y+71,x+r*.19,f)
  draw('#182f6c',x,y,x+r*.33,y+70,t,f,x+r*.2,f,x-r*.2,y+68)
  const k=(474-y)*.435
  draw('#3774bb',x,y,x-.47*r,y+1.02*k,x-.19*r,y+.72*k,x+.14*r,y+1.02*k,x+.05*r,y+.54*k,x+.55*r,y+1.16*k)
  draw('#204984',x,y,x+.05*r,y+.54*k,x+.55*r,y+1.16*k)
 }
 for(const row of [[34,348,114],[121,362,83],[203,332,110],[284,327,129],[366,303,139],[352,326,125],[443,387,78],[530,363,120],[611,343,89],[782,302,121],[937,355,96],[1030,355,135],[1128,319,141]])peak(...row)
 for(let j=0;j<3;j++)for(let i=0;i<270;i++){
  const x=rand(),y=.703+rand()*.022,l=.015+rand()**2*.065+.012*j
  for(let k=0;k<3;k++){
   const w=l*(.079+k*.019)*H/W,py=y-l+k*l*.22
   poly(['#162857','#0a1b40','#040d28'][j],x,py,x-w,py+.52*l,x+w,py+.52*l)
  }
 }
 const air=b.createLinearGradient(0,.626*H,0,H)
 air.addColorStop(0,'#10276a00');air.addColorStop(.245,'#0c215bc0');air.addColorStop(.31,'#192c5b');air.addColorStop(.45,'#0f1c42');air.addColorStop(1,'#060812')
 b.fillStyle=air;b.fillRect(0,.626*H,W,H)
 b.save();b.translate(X,Y+S*(portrait?.59:.48));b.scale(portrait?.55:1.2,portrait?.88:.56)
 glow(b,0,0,S*.75,'#ffb5705a');glow(b,0,0,S*.325,'#ffbd83ee');glow(b,0,0,S*.19,'#fff4ccfe');b.restore()
 for(let i=0;i<(portrait?2300:5100);i++){
  const x=rand()*W,y=H*(.686+.31*rand()**1.5)
  b.globalAlpha=(.10+.49*rand())*Math.max(.47,1-Math.abs(x-X)/W*.95)*Math.min(1,(H-y)/H*8)
  dot(b,x,y,.21+.96*rand()**4,'#ffdfa8')
 }
 b.globalAlpha=1
 b.save();b.globalCompositeOperation='lighter'
 for(let i=0;i<(portrait?320:680);i++){
  const x=rand()*W,y=rand()*H
  dot(b,x,y,.2+rand()*.67,'#cce9ff80')
  if(i%8===0)glow(b,x,y,2+rand()*9,i%3?'#fff5db26':'#c3dcff31')
 }
 b.restore()
 const edge=b.createRadialGradient(W*.5,H*.5,0,W*.5,H*.5,Math.hypot(W,H)*.52)
 edge.addColorStop(.58,'#00000000');edge.addColorStop(1,'#01021090');b.fillStyle=edge;b.fillRect(0,0,W,H)
 seed=oldSeed

}
resize();window.addEventListener('resize',resize)
// Cache individual pine sprays at several inclinations and depths.
const atlas=surface(112*11,112*5)
const needles=list(55,i=>{
 const img=surface(112,112),p=img.getContext('2d'),shade=Math.floor(i/11)
 p.translate(56,56);p.rotate((i%11-5)*.23)
 const tones=['#093c30','#105438','#156748','#2b9063','#64ab84']
 function spray(x,y,a,len,width){
  p.save();p.translate(x,y);p.rotate(a)
  p.strokeStyle=tones[shade];p.lineWidth=width;p.beginPath();p.moveTo(0,0);p.lineTo(0,len);p.stroke()
  for(let j=0;j<40;j++){
   const at=rand()*len,side=j%2?1:-1
   p.lineWidth=.8+rand()*1.25
   p.strokeStyle=tones[clamp(shade+(j%5===0?1:j%3===0?-1:0),0,4)]
   if(j%13===0)p.strokeStyle=['#126454','#238461','#52aa78','#7bc09a','#a7dbad'][shade]
   p.beginPath();p.moveTo(0,at);p.lineTo(side*(3+rand()*8)*(1-at/len*.5),at+4+rand()*8);p.stroke()
  }
  p.restore()
 }
 spray(0,-35,0,68,5)
 for(let j=0;j<8;j++)spray(0,-30+j*6,(j%2?1:-1)*(.43+rand()*.63),34-j*1.6,3)
 const sx=i%11*112,sy=shade*112
 atlas.getContext('2d').drawImage(img,sx,sy)
 return [sx,sy]
})
const foliage=list(6100,i=>{
 const h=Math.sqrt(rand()),a=rand()*pi*2,k=rand(),tier=h*11+.13*sin(a*9)+.08*cos(a*17)
 const r=(.015+h*.294)*(.82+.18*rand())*(.93-.075*cos(tier*2*pi))
 return {h,a,r,k,b:rand()*pi*2,v:rand()**.54,light:rand(),size:(.043+.038*k)*(.65+.35*h)}
}).sort((l,r)=>r.h-l.h)
function flare(x,y,r,color){
 g.save();g.translate(x,y)
 for(let j=0;j<8;j++){
  g.rotate(pi/4);g.fillStyle=color;g.beginPath();g.moveTo(-r*.035,0);g.lineTo(0,-r*(j%2?1:.48));g.lineTo(r*.035,0);g.fill()
 }
 g.restore()
}
const gems=['#da1235','#ffa825','#fff2ce','#bf1432','#ed9632'].map((color,i)=>{
 const img=surface(96,104),p=img.getContext('2d')
 p.fillStyle='#ffd687';p.fillRect(39,0,18,16)
 const q=p.createRadialGradient(33,29,2,48,54,43)
 q.addColorStop(0,'#ffffe6');q.addColorStop(.18,['#ff8083','#fffeba','#ffffff','#ffa196','#fff6a2'][i])
 q.addColorStop(.53,color);q.addColorStop(.88,['#690320','#ae520f','#8795aa','#600419','#9e4615'][i]);q.addColorStop(1,'#ffdea0')
 dot(p,48,54,43,q);dot(p,34,29,6,'#ffffff');dot(p,76,73,3,'#fffddebf')
 p.beginPath();p.ellipse(48,53,42,6,0,0,pi*2);p.strokeStyle='#fff8c677';p.lineWidth=1.7;p.stroke()
 for(let n=0;n<120;n++)dot(p,48+cos(42*n)*40*sin(n*.64),54+sin(42*n)*40*sin(n*.64),1,'#fffde3af')
 return img
})
const presents=['#f03947','#178c72','#f05779','#7946c4','#dc162e','#fff6d7','#355db2','#119849'].map((color,i)=>{
 const img=surface(140,156),p=img.getContext('2d')
 const ribbon=['#ffca77','#ffd576','#f7b589','#f998d4','#ffe4b0','#d12942','#00accb','#efa24a'][i]
 function face(points,col){
  p.fillStyle=col;p.beginPath();for(let j=0;j<points.length;j+=2)p.lineTo(points[j],points[j+1]);p.closePath();p.fill()
 }
 p.translate(0,33)
 for(const top of [false,true]){
  const y=top?0:17,d=top?18:77
  p.save();if(top){p.translate(-3,-1);p.scale(1.045,1)}
  p.fillStyle=color;p.fillRect(7,18+y,87,d)
  face([94,18+y,131,y,131,y+d,94,y+d+18],color)
  p.fillStyle=ribbon;p.fillRect(42,y+18,16,d)
  face([109,y+11,117,y+7,117,y+d+7,109,y+d+11],ribbon)
  face([94,18+y,131,y,131,y+d,94,y+d+18],'#130e3266')
  if(!top){
   p.fillStyle='#1c092441';p.fillRect(7,35,87,6)
   for(let j=0;j<16;j++)dot(p,14+j%4*22,48+16*Math.floor(j/4),1.65,'#fff4be94')
  }
  p.restore()
 }
 face([4,17,43,-2,134,-2,95,17],color);face([4,17,43,-2,134,-2,95,17],'#fff6dd44')
 face([42,17,80,-2,97,-2,58,17],ribbon);face([20,10,29,5,120,5,111,10],ribbon)
 p.strokeStyle=ribbon;p.lineWidth=6
 for(const j of [-1,1]){p.beginPath();p.ellipse(69+j*13,0,16,7,j*-.54,0,2*pi);p.stroke()}
 dot(p,69,7,7,ribbon)
 p.globalCompositeOperation='screen';glow(p,35,21,67,'#fff2e372')
 p.lineWidth=2.4
 for(let a=0;a<7;a++){
  p.beginPath();p.ellipse(69+cos(a)*10,3+sin(a)*5,10,5,a,0,pi*2);p.stroke()
 }
 return img
})

const boxLayout=[[583,489,31,4],[563,504,34,5],[832,497,32,4],[844,511,28,2],[535,518,33,3],[567,506,21,0],[851,529,34,3],[552,545,30,0],[572,554,36,2],[610,564,39,5],[626,563,24,1],[647,580,38,0],[560,558,20,1],[787,557,32,0],[809,567,37,1],[851,569,26,6],[824,548,20,1],[748,575,43,7],[760,551,28,2],[710,597,44,0],[643,552,18,2]]
const snowflakes=list(140,()=>[rand(),rand(),rand()])
// Place ornaments on the rotating surface. Coordinates are guides for the front view.
const ornaments=[[705,182,9,5],[730,196,7,0],[690,207,9,0],[727,220,7,2],[740,234,6,1],[744,254,9,5],[690,270,8,1],[735,280,10,0],[761,296,9,0],[708,310,5,6],[670,298,8,0],[739,324,10,2],[660,332,11,0],[771,322,6,1],[716,351,6,1],[667,375,10,6],[766,358,7,0],[791,354,6,1],[643,394,9,1],[703,415,7,0],[766,384,9,0],[648,439,10,6],[771,427,8,2],[807,416,9,1],[616,411,6,2],[606,451,10,2],[741,455,8,1],[657,482,8,1],[770,493,10,0],[595,473,8,1],[821,480,8,0],[688,455,5,1],[613,371,6,1],[756,258,5,2]]
const balls=ornaments.flatMap(([x,y,r,color],i)=>{
 const h=clamp((y-118)/396-.018,.035,.978),radius=.014+.289*h
 const a=Math.asin(clamp((x-703)/(428*radius),-.994,.994))
 return [{h,a,r:r/392,color},{h:h*.976,a:a+pi+.11,r:r/408,color:(i*3)%7}]
})
const samples=list(10,i=>{
 const a=surface(220,220),p=a.getContext('2d')
 const sunset=p.createLinearGradient(0,0,0,200)
 sunset.addColorStop(0,['#0e2343','#372453','#134762','#962a36','#0f3c3f'][i%5]);sunset.addColorStop(.75,['#88aecc','#ffbb85','#71cace','#ffd597','#76d6c9'][i%5]);p.fillStyle=sunset;p.fillRect(0,0,220,220)
 dot(p,50+i*23,52,24,'#ffdda2')
 for(let j=0;j<12;j++){let x=rand()*220,y=rand()*64+70;p.fillStyle='#0b2238';p.beginPath();p.moveTo(x,y);p.lineTo(x-42,200);p.lineTo(x+42,200);p.fill()}
 dot(p,100,522,363,'#d5e8fa')
 const houseX=36+(i*41)%95
 p.fillStyle='#762a26';p.fillRect(houseX,124,73,49)
 p.fillStyle='#fff2e4';p.beginPath();p.moveTo(houseX-10,124);p.lineTo(houseX+39,82);p.lineTo(houseX+79,124);p.fill()
 for(const off of [8,46]){p.fillStyle='#ffda73';p.fillRect(houseX+off,135,16,19);glow(p,houseX+off+8,145,29,'#ffc464ab')}
 for(let j=0;j<60;j++)dot(p,rand()*220,rand()*220,1.3,'white');return a
})
// Estimate the outer needle envelope in height bands, then interpolate between them.
const radii=new Float32Array(28)
for(const p of foliage){
 const i=Math.floor(p.h*28)
 radii[i]=Math.max(radii[i],p.r+p.size*.105)
}
function branchRadius(h){
 const t=clamp(h*28-.5,0,26.999),i=Math.floor(t)
 return mix(radii[i],radii[i+1],t-i)
}
const flake=surface(48,48),fg=flake.getContext('2d')
glow(fg,24,24,24,'#fff3d599');dot(fg,24,24,6,'#ffffffcc')
const sparks=['#77dffff0','#ffc0acef'].map(c=>{
 const im=surface(36,36),p=im.getContext('2d');glow(p,18,18,18,c);dot(p,18,18,3,'#ffffff');return im
})
const charms=list(4,i=>{
 const a=surface(90,100),p=a.getContext('2d')
 const q=p.createLinearGradient(18,0,74,0)
 ;(i===0?['#943804','#ffd65a','#fffad3','#ee9721','#994113']:['#72233d','#f794ad','#ffece6','#d5496e','#99103f']).forEach((v,n)=>q.addColorStop(n*.25,v))
 p.lineCap='round';p.lineWidth=4;p.strokeStyle='#ffe2a0'
 p.beginPath();p.arc(45,14,7,0,pi*2);p.stroke()
 if(i<2){
  dot(p,45,85,9,q);p.fillStyle=q;p.beginPath();p.moveTo(12,80);p.bezierCurveTo(32,65,11,21,45,20);p.bezierCurveTo(78,21,57,65,78,80);p.closePath();p.fill();p.stroke()
 }else if(i===2){
  for(let j=0;j<94;j++){const r=25+sin(j*11)*6;dot(p,45+cos(j*2.4)*r,52+sin(j*2.4)*r,6,j%3?'#208640':'#65b42c')}
  for(let j=0;j<6;j++)dot(p,45+cos(j*pi/3)*25,52+sin(j*pi/3)*25,4,'#ffde7c')
  dot(p,45,28,8,'#ed1b34')
 }else{
  p.lineWidth=12;p.strokeStyle='#fff3d6';p.beginPath();p.moveTo(39,86);p.lineTo(49,42);p.bezierCurveTo(55,10,20,10,18,37);p.stroke()
  p.lineWidth=6;p.strokeStyle='#d31830';for(let j=0;j<4;j++){p.beginPath();p.moveTo(36+j*3,78-j*13);p.lineTo(46+j*3,82-j*13);p.stroke()}
 }
 return a
})

// Session-only preview photos; not part of the public template or share payload.
const preview=document.getElementById('previewCards')
if(preview)JSON.parse(preview.textContent).forEach((data,i)=>{
 const image=new Image();image.onload=()=>{samples[[8,9,6,1,3,4,0,2,7,5][i]]=image};image.src=data
})
const frameGuide=[[819,269,20],[895,375,21],[512,347,21],[594,394,19],[702,242,24],[820,522,23],[532,338,24],[885,435,23],[610,311,22],[772,335,21]]
let readingPhotos=false
let photos=samples,hits=[],gifts=[],pin=false,previous,unwrapped=-1,unwrappedAt=-10000
$('frameToggle').onchange=()=>{focus=lastFocus=-1;fly=0}
let startTreeMusic=()=>{}
function spread(v){open=v;$('bloom').textContent=v?'聚拢':'散开'}
$('bloom').onclick=()=>{focus=-1;spread(!open)}
let drift=0
const ease=v=>smooth(clamp(v))
const lightSprites=['#77dfff','#fff0ce','#ff5b76','#a0beff'].map(col=>{
 const im=surface(48,48),p=im.getContext('2d'),r=p.createRadialGradient(24,24,0,24,24,24)
 ;[[0,'#ffffff'],[.105,'#ffffff'],[.19,col+'f4'],[.32,col+'69'],[.58,col+'1d'],[1,col+'00']].forEach(([a,c])=>r.addColorStop(a,c))
 p.fillStyle=r;p.fillRect(0,0,48,48);return im
})
let inscription,strokeIndex
function lightWish(text){
 focus=lastFocus=-1;fly=0;spread(false)
 wishAt=performance.now()
 inscription={letters:Array.from(text),duration:clamp(Array.from(text).length*620,1800,10500)}
}
function layoutWish(a){
 strokeIndex??=JSON.parse($('wishStrokes')?.textContent||'{}')
 const n=a.letters.length,top=portrait?Math.max(54,H*.065):H*.18
 const left=portrait?W*.055:X+S*.115,right=W*(portrait?.945:.914)
 const width=right-left,height=portrait?Y-S*.59-top:H*.365
 let size=Math.min(portrait?W*.097:H*.068,64,width/(n<=7?n:1)),cols
 while(size>6){
  cols=Math.max(1,Math.floor(width/size+.00001))
  if(Math.ceil(n/cols)*size*1.16<=height)break
  size-=.5
 }
 const rows=Math.ceil(n/cols),y0=top+Math.max(0,height-rows*size*1.16)*(portrait?.66:.21)
 const cells=a.letters.map((ch,i)=>{
  const col=i%cols,row=Math.floor(i/cols),count=Math.min(cols,n-row*cols)
  const x=left+(width-count*size)/2+col*size,y=y0+row*size*1.16
  const bytes=atob(strokeIndex[ch]||''),paths=[]
  for(let k=0;k<bytes.length;){
   const len=bytes.charCodeAt(k++),points=[]
   for(let j=0;j<len;j++)points.push([x+size*bytes.charCodeAt(k++)/256,y+size*bytes.charCodeAt(k++)/256])
   paths.push(points)
  }
  return {x,y,ch,paths}
 })
 Object.assign(a,{cells,size,W,H})
}
function paintWish(now,cy){
 const a=inscription
 if(!a)return
 const elapsed=now-wishAt,fade=clamp((elapsed-760-a.duration-Math.max(3200,a.letters.length*140))/1400)
 document.querySelector('header').style.visibility=portrait&&fade<1?'hidden':''
 if(fade===1){inscription=null;return}
 if(a.W!==W||a.H!==H)layoutWish(a)
 const {cells,size}=a,progress=clamp((elapsed-760)/a.duration)*cells.length
 const first=cells[0].paths[0]?.[0]||[cells[0].x,cells[0].y+size/2]
 const head=[...first],alpha=1-smooth(fade)
 g.save();g.globalAlpha=alpha;g.lineJoin=g.lineCap='round'
 g.lineWidth=Math.max(1,size*.044);g.strokeStyle='#e3f6ff';g.shadowColor='#47a3ff';g.shadowBlur=6
 g.textAlign='center';g.textBaseline='middle';g.font=size*.88+'px serif'
 for(let i=0;i<progress;i++){
  const {paths,ch,x,y}=cells[i],k=clamp(progress-i)
  if(!paths.length){
   g.save();g.beginPath();g.rect(x,y,size*k,size*1.15);g.clip();g.fillStyle='#fff9e5';g.fillText(ch,x+size/2,y+size*.55,size);g.restore()
   head[0]=x+size*k;head[1]=y+size*.5;continue
  }
  g.beginPath()
  for(let j=0;j<k*paths.length;j++){
   const pts=paths[j],u=clamp(k*paths.length-j)*(pts.length-1)
   g.moveTo(...pts[0]);[head[0],head[1]]=pts[0]
   for(let l=1;l<=Math.ceil(u);l++){
    for(let m=0;m<2;m++)head[m]=mix(pts[l-1][m],pts[l][m],clamp(u-l+1))
    g.lineTo(...head)
   }
  }
  g.stroke()
 }
 g.shadowBlur=0
 const t=elapsed*.001,travel=clamp(elapsed/760)
 const arc=u=>[mix(X,first[0],u),mix(cy-.51*S,first[1],u)-Math.sin(u*pi)*Math.min(H*.09,first[1]*.7)]
 if(travel<1)[head[0],head[1]]=arc(travel)
 const power=1-clamp((elapsed-760-a.duration)/660)
 if(power>0){
  g.globalCompositeOperation='lighter'
  for(let i=0;i<68;i++){
   let r=(i*.618+t*1.8)%1,[x,y]=travel<1?arc(Math.max(0,travel-.38*r)):head
   g.globalAlpha=power*(1-r)
   dot(g,x+cos(i*87)*r*size*.65,y+sin(i*43)*r*size*.68+size*r*r*.6,.5+(1-r)*1.15,i%3?'#ffda84':'#b0e7ff')
  }
  g.globalAlpha=power;glow(g,...head,size*.67,'#ffc44ab0')
  for(let j=0;j<2;j++){
   g.save();g.translate(...head);g.rotate(j*pi/2+t*.6);g.scale(1,.095);glow(g,0,0,size*.57,'#fff4ceff');g.restore()
  }
  dot(g,...head,2.2,'#ffffff')
 }
 for(let i=0;i<progress-1;i++){
  const {x,y}=cells[i]
  for(let j=0;j<10;j++){
   g.globalAlpha=alpha*(.5+.49*sin(i+j*34+t*4))
   dot(g,x+size*(.5+.52*sin(j*74+i)),y+size*(.5+.56*cos(j*36-i+t*.23)),j%4?.65:1.1,'#fff4c8')
  }
 }
 g.restore()
}

function draw(now){
 const dt=Math.min(.18,(now-last)/1000),t=now/1000;last=now
 if(!drag&&now-handAt>350&&now>2400)angle+=dt*.056
 offset=mix(offset,targetY,1-Math.exp(-dt*22))
 phase=clamp(phase+dt*(open?1/1.52:-1/1.28));let f=smooth(phase),cy=Y+offset*S
 const cloud=ease((phase-.115)/.855),float=ease(phase/.83)
 drift+=dt*f*.15
 g.drawImage(bg,0,0,W,H)
 for(let i=0;i<+$('snow').value;i++){const [x,y,k]=snowflakes[i];const xx=W*x+15*sin(t+k*8),yy=H*((y+t*(k+.4)*.026)%1),rr=(.34+k**3*1.99)*$('snowSize').value/14;g.globalAlpha=.73;g.drawImage(flake,xx-rr*4,yy-rr*4,rr*8,rr*8)}
 g.globalAlpha=1;g.save();g.translate(X,cy);g.scale(S,S)
 if(f<.99){
  g.globalAlpha=1-ease((phase-.2)/.29);g.fillStyle='#0a4734';g.beginPath();g.moveTo(0,-.49)
  for(let i=-1;i<=1;i+=.025)g.lineTo(i*.226,.398+.04*cos(i*pi/2))
  g.fill()
 }
 for(const {h,r,a,k,b,v,light,size} of foliage){
  const u=a+angle,z=cos(u),x=r*sin(u),y=h*.925-.49+r*z*.135
  if(f<.01&&z<-.15)continue
  if(cloud<.999&&z>-.15&&b<4.5){
   const tone=clamp(Math.floor(1.06+light*2.65+.55*z-.84*k+.55*sin(69*h+2*sin(9*u))),0,4)
   const spray=needles[tone*11+clamp(Math.round(5-3.9*sin(u)+2.8*(k-.5)),0,10)]
   g.globalAlpha=1-ease((phase-.19-.17*k)/.35)
   g.drawImage(atlas,spray[0],spray[1],112,112,x-size*.5,y-size*.5,size,size)
  }
 }
 // Each light follows its own curved path through an ellipsoid.
 if(cloud>0){
  g.save();g.globalCompositeOperation='screen'
  const limit=portrait?.69:.855
  for(const {h,r,a,k,b,v,light} of foliage){
   const q=ease((phase-.12-.20*light)/(.68-.11*k)),arc=q*(1-q)*4
   if(!q)continue
   const u=a+angle,z=cos(u),w=b+angle+drift+.46*arc+.038*sin(t*.75+a)
   const lat=2*k-1,rad=Math.sqrt(1-lat*lat)*v**.83,depth=rad*cos(w)
   const px=mix(r*sin(u),sin(w)*rad*limit,q)+arc*.048*sin(b)
   const py=mix(h*.925-.49+r*z*.135,(portrait?.83:.632)*lat*v-.035+.021*sin(t*.89+b),q)-arc*(.06+.104*light)
   const pulse=.78+.22*sin(t*(1.5+h*2.9)+b*31)
   const size=(portrait?.78:1)*(.009+.0195*light**3)*(.95+.35*depth)*pulse
   const center=1-Math.min(1,Math.abs(px)*3.3)
   g.globalAlpha=q*(.85+.13*depth)*(1-.14*center)*(portrait?1.02:1.06)
   g.drawImage(lightSprites[h<.43?2:h<.64?1:h<.86?0:3],px-size,py-size,size*2,size*2)
  }
  g.restore()
 }
 g.globalAlpha=1
 const color=$('bulb').value
 if(f<.98){
  g.save();g.globalCompositeOperation='screen'
  for(let i=0;i<42;i++){
   const h=.065+.888*i/42, x=sin(i*31+angle)*.21*h
   g.globalAlpha=.23*(1-f);glow(g,x,.916*h-.486,.044+h*.044,i%2?'#f9b9836a':'#9ad4ef70')
  }
  g.restore()
 }
 g.save();g.globalCompositeOperation='lighter'
 // Soft wire with individual warm lamps separated in perspective.
 for(let i=0;i<1430;i++){
  const h=.022+i/1456,a=(h-.093)*2*pi/.124+angle,z=cos(a)
  if(z<0&&cloud===0)continue
  const radius=.018+.29*h,x=sin(a)*radius,y=h*.925-.49+.105*radius*z
  const pulse=.54+.46*sin(i*28.9+t*2.2)
  g.globalAlpha=(.27+.46*h)*(z<0?cloud*.72:1-.08*cloud)
  const size=(.0028+.0014*pulse)*(.55+.45*h)
  if(i%4===0)glow(g,x,y,.018+.004*pulse,color+'46')
  dot(g,x,y,size*(i%3?.75:1.45),i%3?color:'#fffce8')
  if(i%15===0)flare(x,y,.007+.009*pulse,'#fff4c9c0')
 }
 g.restore();g.globalAlpha=1
 for(const o of balls){
  let a=o.a+angle,z=cos(a),r=(.014+o.h*.289)
  if(z<0&&!float)continue
  g.globalAlpha=z<0?float:1
  const q=ease((phase-.08*o.h)/.88),arc=q*(1-q)*4
  const u=a+drift+o.h*18+arc*.38,depth=cos(u)
  let x=mix(sin(a)*r,sin(u)*(.22+.64*o.h)*Math.min(1,W/S*.63),q)
  let y=mix(o.h*.925-.49+r*z*.135,cos(o.a*14+o.h*5)*.48+.05*sin(u+t*.5),q)-.11*arc
  let d=o.r*(1+q*(.23*depth-.24))
  glow(g,x,y,d*1.65,'#ffde9c4a')
  if(o.color<5)g.drawImage(gems[o.color],x-d,y-d*1.13,2*d,2.18*d)
  else g.drawImage(charms[o.color-5],x-d*1.35,y-d*1.52,d*2.7,d*3)
 }
 g.globalAlpha=1
 if(f<.97){
  g.globalCompositeOperation='lighter'
  for(let i=0;i<2400;i++){
   const a=i*2.4+angle,z=cos(a)
   if(z<0)continue
   const h=.04+.94*Math.sqrt(i/2400),r=.008+h*.275,x=r*sin(a),y=h*.925-.49+r*z*.135
   g.globalAlpha=(1-f)*(.29+.21*sin(i*34+t*2))
   dot(g,x,y,i%5?.00145:.0028,i%3?'#ffe8ae':'#fffbe6')
   if(i%5===0)glow(g,x,y,.009,i%3?'#ffe89ec9':'#b7efffb0')
  }
  g.globalAlpha=1;g.globalCompositeOperation='source-over'
 }
 if(f<.95){
  g.save();g.globalCompositeOperation='screen'
  for(let i=0;i<2900;i++){
   const h=Math.sqrt((i+1)/2900),a=angle+2.4*i,z=cos(a)
   if(z<0)continue
   const r=(.008+.306*h)*(.95+.071*sin(321*i)),x=r*sin(a),y=.925*h-.49+.12*r*z
   g.globalAlpha=(1-f)*(.51+.25*sin(i+t))
   dot(g,x,y,.0009+.00124*(1+sin(i*23)),['#ffd89c','#f67b58','#b9fff2','#83a9ff'][i%4])
  }
  g.restore()
 }
 const shine=clamp(1-(now-wishAt)/3000)
 glow(g,0,-.51,.155+shine*.35,'#ffb34563')
 g.save();g.globalCompositeOperation='lighter';g.translate(0,-.51);g.rotate(pi)
 for(let j=0;j<5;j++){
  g.rotate(1.256);const l=.154+.148*(.5+.5*sin(j*57+t*.16))
  const fade=g.createLinearGradient(0,0,0,l);fade.addColorStop(0,'#ffda8c37');fade.addColorStop(1,'#ffcf7000')
  for(let v=1;v<5;v++){g.globalAlpha=.21;g.fillStyle=fade;g.beginPath();g.moveTo(0,0);g.lineTo(-.006*v,l);g.lineTo(.006*v,l);g.fill()}
 }
 g.restore();g.save();g.globalCompositeOperation='lighter'
 glow(g,0,-.51,.082,'#ffbb4480');g.restore()
 glow(g,0,-.51,.067,'#fff3a8ad');g.fillStyle='#fff6b0';g.beginPath();for(let i=0;i<10;i++){const r=(i%2?.024:.058)*(1+shine*.3);g.lineTo(sin(i*pi/5)*r,-.51-cos(i*pi/5)*r)}g.fill()
 if(shine>0)for(let i=0;i<80;i++){let a=i*2.4,r=(1-shine)*.9;dot(g,sin(a)*r,cos(a)*r-.51,.005*shine,'#ffdd8d')}
 gifts=[]
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.31*(1-f)
 glow(g,0,.47,.183,'#ffb26496');glow(g,0,.47,.096,'#ffe3afe2')
 g.restore()
 const tinyGifts=[]
 if(cloud>.001){
  for(let j=0;j<29;j++){
   const u=j*2.4+drift+angle,r=.22+.53*(.5+.5*sin(j*41)),size=.027+.019*(1+cos(j*19))*.5
   const x=sin(u)*r*cloud*(portrait?.71:1)
   const y=mix(.44,(portrait?.69:.47)*sin(j*13.63)+.038*cos(t*.72+j),cloud)
   tinyGifts.push([X+x*S,cy+y*S]);g.save();g.globalAlpha=cloud*.96;g.translate(x,y);g.rotate(j*2.7+t*.23)
   g.drawImage(presents[[0,1,4,4,5,7][j%6]],-size*.5,-size*.52,size,size*1.11);g.restore()
   
  }
 }
 for(let i=0;i<boxLayout.length;i++){
  const [bx,by,sz,kind]=boxLayout[i],side=i%2?1:-1
  const q=ease((phase-.095*(1+sin(i*8)))/.735),arc=q*(1-q)*4
  const u=i*2.4+angle+drift+.43*arc,orbit=(.22+.54*(.5+.5*cos(i*47)))*Math.min(1,W/S*.59)
  const x=mix((bx-703)/428*(portrait?.90:1),sin(u)*orbit,q)
  const rawY=mix((by-328)/428+(portrait?.016:0),(portrait?.65:.41)*sin(i*8.12)+.048*cos(u+t*.61),q)-arc*.12
  const y=rawY+.172*q*ease(1-Math.abs(x)/.16)*ease(1-Math.abs(rawY+.48)/.26)
  const d=sz/428*(1-q*((portrait?.41:.33)+.19*cos(u)))
  g.save();g.translate(x,y);g.globalAlpha=1-q;g.scale(1,.19);glow(g,0,0,d*.96,'#100621dd');g.restore()
  const lift=i===unwrapped?sin(pi*clamp((now-unwrappedAt)/1850)):0
  if(lift>0)glow(g,x,y-d,.14*lift,'#fff9a2e6')
  g.save();g.translate(x,y-lift*.07);g.globalAlpha=by<505?.83+.17*q:1;g.scale(1+lift*.5,1+lift*.5);g.rotate(q*(sin(i*7)*1.23+.38*sin(t*.77+i)));g.scale(side<0?1:-1,1);g.transform(1,.118*sin(i*17),.03*cos(i*7),.91+.13*sin(i*5),0,0);g.drawImage(presents[kind],-d*.56,-d*1.18,d*1.12,d*1.25);g.restore()
  gifts.push([X+x*S,cy+(y-d/2)*S])
 }
 g.restore()
 gifts.push(...tinyGifts)
 hits=(!$('frameToggle').checked&&f<.12?[]:photos).map((p,i)=>{
  const [px,py]=(portrait?[[766,266],[891,374],[509,370],[535,415],[789,240],[879,504],[589,352],[895,448],[696,311],[772,335]]:frameGuide)[i]||[703+182*sin(i*2.4),340+132*cos(i*2.4)]
  const u=photos.length===10?Math.asin(clamp((px-703)/194,-1,1))*(i%2?1:-1)+(i%2?0:pi):2*pi*i/photos.length+.45
  const theta=u+angle*.58+float*(drift+.32*sin(i*4.3))
  const x=clamp(X+sin(theta)*Math.min(S*(.453+f*.16),W*.54),portrait?1:23,W-(portrait?1:23))
  const y=cy+S*(photos.length===10?((py-328)/428+.052*(cos(theta)-cos(u))):(((i*1.618)%1-.5)*.65+.052*cos(theta)+.07))
  const layout=portrait?[[304,277],[349,383],[50,449],[124,251],[215,239],[92,557],[54,329],[326,494],[175,624],[269,591]]:[[760,159],[947,310],[440,314],[600,485],[724,258],[932,445],[621,219],[582,316],[666,383],[800,390]]
  const [ax,ay]=layout[i]||[portrait?195:703,portrait?410:330]
  const orbit=angle*.78+drift*.48
  const rx=(ax-(portrait?195:703))/(portrait?442:428)
  const ry=(ay-(portrait?416:328))/(portrait?442:428)
  const destX=clamp(X+S*(rx*cos(orbit)+.23*sin(orbit)*sin(i*4.21)),23,W-23)
  const destY=cy+S*(ry+.025*sin(t*.76+i))
  const safe=Math.max(26,S*.078)+20
  const avoid=(px,py)=>cy+Math.sign(py-cy||1)*Math.max(Math.abs(py-cy),Math.sqrt(Math.max(0,safe*safe-(px-X)**2)))
  const fx=mix(x,destX,float),fy=mix(avoid(x,y),avoid(destX,destY),float)
  return [fx,fy]
 })
 function print(i,x,y,d,spin){
  let p=photos[i],l=Math.min(p.width,p.height)
  g.save();g.translate(x,y);g.rotate(.014*sin(i*5+t*.4)*(1-spin));g.rotate(-.085*sin(pi*spin))
  g.shadowColor='#01061c9c';g.shadowBlur=5;g.fillStyle='#fff2de';g.fillRect(-d*.56,-d*.56,d*1.12,d*1.27)
  g.shadowBlur=0;g.drawImage(p,(p.width-l)/2,(p.height-l)/2,l,l,-d/2,-d/2,d,d)
  g.restore()
 }
 if(focus>=0&&focus!==lastFocus){fly=0;lastFocus=focus}
 fly=clamp(fly+dt*(focus>=0?1/1.25:-1/.84))
 if(!fly)lastFocus=-1
 hits.forEach(([x,y],i)=>{if(photos.length===10&&i>=8)g.globalAlpha=Math.max(ease((phase-.15)/.36),ease((Math.abs(x-X)/S-.24)/.09));if(i!==lastFocus)print(i,x,y,Math.max(18,S*(portrait?(i===4?.076:.067):((frameGuide[i]?.[2]||22)/428))*(1+.08*sin(angle+i))),0);g.globalAlpha=1})
 if(fly&&hits[lastFocus]){
  const [x,y]=hits[lastFocus],k=smooth(fly),d=Math.min(W*.65,H*.43)
  g.fillStyle='rgba(0,5,20,'+k*.22+')';g.fillRect(0,0,W,H)
  print(lastFocus,mix(x,clamp(held?.x??W/2,d*.59,W-d*.59),k),mix(y,clamp(held?.y??H/2,d*.59,H-d*.76),k),mix(Math.max(18,S*(portrait?(lastFocus===4?.076:.067):((frameGuide[lastFocus]?.[2]||22)/428))*(1+.08*sin(angle+lastFocus))),d,k),k)
 }
 paintWish(now,cy)
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)

function nearest(x,y,points){
 let dist=Infinity,index=-1
 points.forEach(([u,v],i)=>{
  if(points===hits&&photos.length===10&&i>=8&&phase<.31&&Math.abs(u-X)<S*.285)return
  let d=Math.hypot(u-x,v-y);if(d<dist){dist=d;index=i}})
 return {index,dist}
}
function tap(x,y,grab=false){
 const dx=(x-X)/S,dy=(y-Y)/S-offset
 if(!grab&&Math.hypot(dx,dy+.51)<Math.max(25/S,.07)){playStar();return}
 if(focus>=0&&!grab){focus=-1;return}
 if(!grab&&Math.hypot(x-X,y-Y-offset*S)<Math.max(26,S*.078)){
  spread(!open);startTreeMusic();return
 }
 const card=nearest(x,y,hits),gift=nearest(x,y,gifts)
 if(gift.dist<Math.max(23,S*.055)&&gift.dist<card.dist){unwrapped=gift.index;unwrappedAt=performance.now();say('🎁 '+$('gift').value);return}
 if(hits.length&&(card.dist<Math.max(portrait?19:15,S*.04)||grab)){focus=card.index;return}
 const onTree=dy>=-.47&&dy<=.5&&Math.abs(dx)<=.055+.31*(dy+.49)
 const onCloud=(dx/.86)**2+((dy+.03)/.69)**2<=1
 if(!grab&&(onTree||(open||phase>.12)&&onCloud)){
  spread(!open)
  startTreeMusic()
 }
}
c.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle];c.setPointerCapture(e.pointerId)}
c.onpointermove=e=>{if(drag&&focus<0){
 if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>=7)drag[3]=true
 if(drag[3])angle=drag[2]+(e.clientX-drag[0])*5/W
}}
c.onpointerup=e=>{if(drag&&!drag[3]&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<7)tap(e.clientX,e.clientY);drag=null}
c.onpointercancel=()=>drag=null
function clear(){focus=lastFocus=-1;fly=0;if(photos!==samples)photos.forEach(p=>p.close?.());photos=samples}
$('reset').onclick=clear
const pendingPhotos=[]
$('files').onchange=e=>{
 const items=[...e.target.files];e.target.value=''
 if(!items.length)return
 pendingPhotos.push(...items)
 if(!readingPhotos)appendPhotos()
}
async function appendPhotos(){
 readingPhotos=true
 const controls=[$('saveTree'),$('share'),$('reset')]
 controls.forEach(el=>el.disabled=true)
 let added=0,failed=0
 try{
  while(pendingPhotos.length&&(photos===samples||photos.length<12)){
   const file=pendingPhotos.shift()
   let img
   try{
    img=await decodePhoto(file)
    const size=Math.min(img.width,img.height),thumb=surface(768,768)
    thumb.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,768,768)
    if(photos===samples)photos=[]
    photos.push(thumb)
    focus=lastFocus=-1;fly=0;added++
   }catch{failed++}finally{img?.close?.()}
  }
  const count=photos===samples?0:photos.length
  let message=added?'已添加 '+added+' 张，共 '+count+'/12 张':''
  if(failed)message+=(message?'。':'')+failed+' 张无法读取，请换用 JPG 或 PNG'
  if(pendingPhotos.length)message+=(message?'。':'')+'最多 12 张，未添加 '+pendingPhotos.length+' 张'
  say(message)
 }finally{
  pendingPhotos.length=0
  readingPhotos=false
  controls.forEach(el=>el.disabled=false)
 }
}
{
// 本机曲库随私用预览生成。公共模板只含曲目名称和自编八音盒。
const audio=$('audio'), playlist=$('playlist'), picker=$('tune'), sound=$('sound')
const tracks=['极光初雪 · Mzz','冬夜来信 · 贺卡版','星夜圣诞 · Ikson','平安夜 · 八音盒']
const sources=JSON.parse($('library').textContent).map(src=>{
 if(!src?.startsWith('data:audio/mpeg;base64,'))return src
 const bytes=Uint8Array.from(atob(src.split(',')[1]),ch=>ch.charCodeAt(0))
 return URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}))
})
const imports=new Map()
function addTrack(title,url){
 const key=String(playlist.options.length)
 playlist.add(new Option(title,key))
 if(url)imports.set(key,url)
}
tracks.forEach((title,i)=>addTrack('0'+(i+1)+'  '+title+(sources[i]?'':' · 选文件'),sources[i]))
addTrack('平安夜 · 自编八音盒')
playlist.value=imports.has('0')?'0':'4'
let selected=playlist.value,ctx,voice,active=false,request=0,offset=0,started=0,pending
function resting(){active=false;sound.textContent='♫ 音乐'}
function stopMusic(){
 request++
 audio.pause()
 if(voice){offset=(ctx.currentTime-started)%voice.buffer.duration;voice.stop();voice.disconnect();voice=null}
 resting()
}
// 以三拍子分解和弦伴奏，离线渲染一轮，循环时不占用动画计时器。
async function musicBox(){
 const beat=60/78, rate=32000
 const box=new OfflineAudioContext(1,Math.round(72*beat*rate),rate)
 function chime(note,t,gain){
  for(const [ratio,level,decay] of [[1,1,2.6],[2,.26,1.1],[3.01,.09,.55]]){
   const o=box.createOscillator(),v=box.createGain()
   o.frequency.value=440*2**((note-69)/12)*ratio
   v.gain.setValueAtTime(0,t)
   v.gain.linearRampToValueAtTime(gain*level,t+.012)
   v.gain.exponentialRampToValueAtTime(.00001,t+decay)
   o.connect(v).connect(box.destination);o.start(t);o.stop(t+decay)
  }
 }
 const melody=[
 [79,1.5],[81,.5],[79,1],[76,3],[79,1.5],[81,.5],[79,1],[76,3],
 [86,2],[86,1],[83,3],[84,2],[84,1],[79,3],
 ...Array(2).fill([[81,2],[81,1],[84,1.5],[83,.5],[81,1],[79,1.5],[81,.5],[79,1],[76,3]]).flat(),
 [86,2],[86,1],[89,1.5],[86,.5],[83,1],[84,3],[88,3],
 [84,1.5],[79,.5],[76,1],[79,1.5],[77,.5],[74,1],[72,6]]
 let at=0
 for(const [n,d] of melody){chime(n,at*beat,.12);at+=d}
 const chords={C:[48,55,64],F:[53,60,69],G:[43,55,65]}
 ;[...'CCCCGGCCFFCCFFCCGGCCCGCC'].forEach((k,b)=>{
  chords[k].forEach((n,j)=>{if(b<23)chime(n,(3*b+j)*beat,.042)})
 })
 return box.startRendering()
}
let boxBuffer
async function playMusic(){
 const id=++request
 active=true;sound.textContent='Ⅱ 暂停'
 try{
  if(selected==='4'){
   if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)()
   await ctx.resume()
   const buf=await (boxBuffer||(boxBuffer=musicBox()))
   if(id!==request)return
   voice=ctx.createBufferSource();voice.buffer=buf;voice.loop=true
   voice.connect(ctx.destination);started=ctx.currentTime-offset;voice.start(0,offset)
  }else{
   const url=imports.get(selected)
   if(audio.getAttribute('src')!==url)audio.src=url
   await audio.play()
  }
 }catch{if(id===request){stopMusic();say('音乐暂时无法播放，请换一首试试')}}
}
function choose(key){
 firstTreeTap=false
 stopMusic();offset=0;audio.removeAttribute('src');audio.load()
 selected=playlist.value=key
 playMusic()
}
let firstTreeTap=true
startTreeMusic=()=>{if(firstTreeTap&&!active)playMusic();firstTreeTap=false}
sound.onclick=()=>{firstTreeTap=false;active?stopMusic():playMusic()}
playlist.onchange=()=>{
 const key=playlist.value
 if(key==='4'||imports.has(key))return choose(key)
 playlist.value=selected;pending=key;picker.click()
}
$('musicQuick').onclick=()=>$('uploadMusic').click()
$('uploadMusic').onclick=()=>{pending=null;picker.click()}
picker.onchange=()=>{
 const f=picker.files[0];if(!f)return
 const key=pending??String(playlist.options.length)
 if(pending==null)addTrack(f.name)
 else playlist.options[Number(key)].textContent='0'+(Number(key)+1)+'  '+tracks[Number(key)]
 imports.set(key,URL.createObjectURL(f));picker.value='';pending=null;choose(key)
}


setupShare({
 box,
 snapshot:()=>({pictures:photos===samples?[]:photos,music:imports.get(selected),track:selected}),
 restore({pictures,song,track}){
  clear()
  if(pictures.length)photos=pictures
  stopMusic();offset=0
  selected='4'
  if(song){
   const url=URL.createObjectURL(song)
   if(typeof track==='string'&&/^[0-3]$/.test(track)){
    selected=track;imports.set(track,url)
    playlist.options[Number(track)].textContent='0'+(Number(track)+1)+'  '+tracks[Number(track)]
   }else{
    selected=String(playlist.options.length);addTrack('朋友分享的音乐',url)
   }
  }
  playlist.value=selected
 }
})

}
function gesture(p){
 const ring=$('ring');ring.hidden=!p
 if(!p){if(pin)focus=-1;pin=false;held=previous=null;targetY=0;return}
 const x=p.x*W,y=p.y*H;handAt=performance.now()
 ring.style.left=x+'px';ring.style.top=y+'px';ring.classList.toggle('grab',p.pose==='pinch')
 if($('pop').open||!$('panel').hidden){previous=null;return}
 if(pin&&p.pose!=='pinch'){focus=-1;pin=false;held=null}
 if(p.pose==='pinch'){if(!pin)tap(x,y,true);pin=true;held={x,y}}
 if(p.pose==='open'){spread(true);if(previous?.pose==='open'){angle+=(p.x-previous.x)*4.9;targetY=clamp(targetY+(p.y-previous.y)*.65,-.105,.105)}}
 if(p.pose==='fist'){focus=-1;targetY=0;spread(false)}
 if(p.pose==='point'&&previous?.pose!=='point')playStar()
 previous=p
}
enable($,gesture,say)


