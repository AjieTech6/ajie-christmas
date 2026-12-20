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
 $('pop').returnValue='';$('ok').value=kind;$('pop').showModal()
}
$('pop').onclose=()=>{if($('pop').returnValue==='wish'&&$('words').value.trim()){wishAt=performance.now();say('✦ '+$('words').value.trim())}}
$('wish').onclick=()=>box('星光许愿','写下此刻的心愿，只在本页点亮。','wish')
$('help').onclick=()=>box('用手点亮圣诞树','拖动旋转，点拍立得放大，点礼盒收祝福。\n开启手势后，张掌散开，移动手掌控制星云，握拳收回。捏合抓照片或礼物，松手放回。竖起食指约一秒许愿。收起预览仍可识别。\n手势需联网加载模型，画面在浏览器处理。')
$('edit').onclick=()=>$('panel').hidden=false;$('done').onclick=()=>$('panel').hidden=true
$('clip').onclick=async()=>{try{await navigator.clipboard.writeText($('url').value);$('clip').textContent='已复制'}catch{$('url').select();$('clip').textContent='请长按复制'}}
function surface(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
function glow(ctx,x,y,r,color){let p=ctx.createRadialGradient(x,y,0,x,y,r);p.addColorStop(0,color);p.addColorStop(1,color.slice(0,7)+'00');ctx.fillStyle=p;ctx.fillRect(x-r,y-r,2*r,2*r)}
function dot(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.fill()}
let W,H,X,Y,S,bg,portrait,angle=.3,offset=0,targetY=0,phase=0,open=false,last=0,wishAt=-10000,drag,focus=-1,fly=0,lastFocus=-1,held=null,handAt=-1e4
function resize(){
 W=innerWidth;H=innerHeight;const d=Math.min(devicePixelRatio,1.65)
 c.width=W*d;c.height=H*d;c.style.width=W+'px';c.style.height=H+'px';g.setTransform(d,0,0,d,0,0)
 portrait=W<=H;X=W*(portrait?.5:.639);Y=H*(portrait?.489:.497);S=Math.min(H*(portrait?.513:.649),W*(portrait?1.10:.59))
 bg=surface(W*d,H*d);const b=bg.getContext('2d');b.scale(d,d)
 const oldSeed=seed;seed=15236
 const sky=b.createLinearGradient(0,0,0,H)
 for(const [v,c] of [[0,'#030717'],[.41,'#071637'],[.68,'#10245a'],[.73,'#122253'],[1,'#020618']])sky.addColorStop(v,c)
 b.fillStyle=sky;b.fillRect(0,0,W,H)
 b.globalCompositeOperation='lighter'
 for(let i=0;i<1600;i++){
  const x=rand()*W,y=H*rand()*.73
  dot(b,x,y,.12+1.25*rand()**8,'rgba(200,225,255,'+(.18+.75*rand())+')')
  if(i%36===0)glow(b,x,y,4+rand()*10,'#5499f938')
 }
 // Fine filaments grow upward from two continuous luminous ribbons.
 for(let j=0;j<2;j++){
  const wave=u=>H*(j?.377+.108*cos(u*11.56-.45)+.009*sin(25*u):.379-.10*cos(10.68*u-.03)+.006*sin(33*u))
  for(let i=-15;i<W+15;i++){
   const u=i/W,y=wave(u),r=H*(.15+.15*(.5+.5*sin(23*u+4*j))+.09*rand()),q=b.createLinearGradient(i,y-r,i,y+3)
   q.addColorStop(0,'#033fce00');q.addColorStop(.6,'#075bd725');q.addColorStop(.95,'#009aff56');q.addColorStop(1,'#59cdff08')
   b.globalAlpha=(.15+rand()**3*.85)*(.78+.22*sin(i*.15))
   b.fillStyle=q;b.fillRect(i,y-r,1.45,r+4)
  }
  b.globalAlpha=1
  for(const [w,a] of [[55,.022],[28,.035],[16,.055],[8,.11],[4,.21],[1.6,.33]]){
   b.beginPath();for(let i=-20;i<W+20;i+=2)b.lineTo(i,wave(i/W))
   b.strokeStyle='rgba(0,131,255,'+a+')';b.lineWidth=w*H/720;b.stroke()
  }
 }
 b.globalCompositeOperation='source-over'
 function poly(c,...p){b.fillStyle=c;b.beginPath();for(let i=0;i<p.length;i+=2)b.lineTo(p[i]*W,p[i+1]*H);b.closePath();b.fill()}
 function peak(x,y,r){
  y=.46+(y-.46)*.91;r*=portrait?.7:.67;const l=x-r,t=x+r,f=.72,k=x+r*.23
  poly('#162f68',l,f,x,y,t,f)
  poly('#0b2049',x,y,k,y+.097,t,f,x+.17*r,f)
  poly('#3475bd',x,y,x-.53*r,y+(.72-y)*.53,x-.2*r,y+.069,x-.04*r,y+.105,x+.04*r,y+.048,x+.54*r,y+(.72-y)*.54)
 }
 for(const [x,y,r] of [[-.02,.51,.11],[.11,.52,.11],[.24,.525,.13],[.36,.54,.12],[.46,.455,.136],[.56,.52,.14],[.82,.503,.11],[.96,.55,.16],[.067,.555,.093],[.18,.46,.155],[.299,.497,.143],[.363,.566,.09],[.905,.466,.14],[1.02,.53,.09]])peak(x,y,r)
 for(let j=0;j<2;j++)for(let i=0;i<580;i++){
  const x=rand(),y=.71+rand()*.015,l=.032+rand()**2*.087
  for(let k=0;k<4;k++){
   const w=l*(.109+k*.05)*H/W,py=y-l+k*l*.19
   poly(j?'#050c24':'#0b1841',x,py,x-w,py+.45*l,x+w,py+.45*l)
  }
 }
 const air=b.createLinearGradient(0,.626*H,0,H)
 air.addColorStop(0,'#10276a00');air.addColorStop(.29,'#162b62');air.addColorStop(.49,'#0c2050');air.addColorStop(1,'#020511')
 b.fillStyle=air;b.fillRect(0,.626*H,W,H)
 b.save();b.translate(X,Y+S*.48);b.scale(1,portrait?.71:.46)
 glow(b,0,0,S*.63,'#ffb5707a');glow(b,0,0,S*.325,'#ffbd83ee');glow(b,0,0,S*.19,'#fff4ccfe');b.restore()
 for(let i=0;i<5700;i++){
  const x=rand()*W,y=H*(.674+.29*rand()**2)
  b.globalAlpha=(.19+.68*rand())*Math.max(.29,1-Math.abs(x-X)/W*.95)*Math.min(1,(H-y)/H*8)
  dot(b,x,y,.18+.84*rand()**4,'#fff2ba')
 }
 b.globalAlpha=1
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
 const tones=['#144137','#0d5444','#20724b','#379561','#78b885']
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
 const r=(.014+h*(.291))*(.82+.18*rand())*(.93-.075*cos(tier*2*pi))
 return {h,a,r,k,b:rand()*pi*2,v:rand()**.54,light:rand(),size:(.054+.049*k)*(.65+.35*h)}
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
 dot(p,48,54,43,q);dot(p,33,30,7,'#ffffff');dot(p,70,72,4,'#fffddebf')
 return img
})
const presents=['#f8263d','#0b9a5e','#ee3a53','#aa45ba','#ff3945'].map((color,i)=>{
 const img=surface(140,156),p=img.getContext('2d')
 const ribbon=['#ffdda1','#ffd375','#ffdfca','#e5eeee','#fff3cf'][i]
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
 return img
})

const snowflakes=list(140,()=>[rand(),rand(),rand()])
const balls=list(68,i=>({h:Math.sqrt((i+1)/70)*.94,a:i*2.4,r:.015+rand()*.010,color:i%12<9?i%5:5+i%2}))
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

let readingPhotos=false
let photos=samples,hits=[],gifts=[],pin=false,previous,unwrapped=-1,unwrappedAt=-10000
$('frameToggle').onchange=()=>{focus=lastFocus=-1;fly=0}
function spread(v){open=v;$('bloom').textContent=v?'聚拢':'散开'}
$('bloom').onclick=()=>{focus=-1;spread(!open)}
function draw(now){
 const dt=Math.min(.18,(now-last)/1000),t=now/1000;last=now
 if(!drag&&now-handAt>350)angle+=dt*.078
 offset=mix(offset,targetY,1-Math.exp(-dt*22))
 phase=clamp(phase+dt*(open?1/.91:-1/.82));let f=smooth(phase),cy=Y+offset*S
 g.drawImage(bg,0,0,W,H)
 for(let i=0;i<+$('snow').value;i++){const [x,y,k]=snowflakes[i];const xx=W*x+15*sin(t+k*8),yy=H*((y+t*(k+.4)*.026)%1),rr=(.34+k**3*2.02)*$('snowSize').value/14;g.drawImage(flake,xx-rr*4,yy-rr*4,rr*8,rr*8)}
 g.save();g.translate(X,cy);g.scale(S,S)
 if(f<.99){
  g.globalAlpha=1-f;g.fillStyle='#0a4734';g.beginPath();g.moveTo(0,-.49)
  for(let i=-1;i<=1;i+=.025)g.lineTo(i*.226,.398+.04*cos(i*pi/2))
  g.fill()
 }
 for(const {h,r,a,k,b,v,light,size} of foliage){
  const u=a+angle,z=cos(u),x=r*sin(u),y=h*.925-.49+r*z*.081
  if(f<.01&&z<-.15)continue
  if(f<.95&&z>-.15&&b<2.5){
   const tone=clamp(Math.floor(1.05+light*2.4+.76*z-.9*k+.55*sin(69*h+2*sin(9*u))),0,4)
   const spray=needles[tone*11+clamp(Math.round(5-3.9*sin(u)+2.8*(k-.5)),0,10)]
   g.globalAlpha=1-f
   g.drawImage(atlas,spray[0],spray[1],112,112,x-size*.5,y-size*.5,size,size)
  }
  if(f>.01){
   const q=f+.12*sin(pi*f)*(k-.5),w=b+angle+sin(t*.34+a)*.055
   const px=mix(x,cos(w)*v*Math.min(W/S*.52,.68),q),py=mix(y,sin(w)*v*.699,q)
   g.globalAlpha=f*(.76+.24*sin(t*2+a*7));g.fillStyle=['#e2fcff','#ffc578','#73deff','#ffe2f0'][Math.floor(k*4)]
   const d=.0024+.007*k**4;g.fillRect(px-d/2,py-d/2,d,d)
   if(k>.57)g.drawImage(sparks[k>.91?1:0],px-d*1.85,py-d*1.85,d*3.7,d*3.7)
  }
 }
 g.globalAlpha=1
 const color=$('bulb').value
 if(f<.98){
  g.save();g.globalCompositeOperation='screen'
  for(let i=0;i<42;i++){
   const h=.065+.888*i/42, x=sin(i*31+angle)*.19*h
   g.globalAlpha=.32*(1-f);glow(g,x,.916*h-.486,.044+h*.044,i%2?'#e1be8752':'#76c2fb48')
  }
  g.restore()
 }
 g.save();g.globalCompositeOperation='lighter'
 g.lineWidth=.0041;g.strokeStyle=color+'be';g.beginPath()
 for(let i=0;i<720;i++){
  const h=.039+i/771,a=h*46.5+angle,r=branchRadius(h),z=cos(a),x=r*sin(a),y=h*.925-.49+r*.128*z
  if(z<0){g.moveTo(x,y);continue}
  g.lineTo(x,y)
 }
 g.stroke()
 for(let i=0;i<530;i++){
  const h=.039+i/568,a=h*46.5+angle,r=branchRadius(h),z=cos(a)
  if(z<0&&f<.35)continue
  const x=r*sin(a),y=h*.925-.49+r*.128*z+.0021*sin(i*4)
  g.globalAlpha=z<0?f*.6:1
  const pulse=.5+.5*sin(i*72+t*2.6)
  if((h<.23?i%8:i%3)===0)glow(g,x,y,.013+.009*pulse,color+'58')
  dot(g,x,y,(.00265+.00195*pulse)*Math.min(1,.44+h*2.6),i%4?color:'#fffad9')
  if(i%17===0)flare(x,y,.009+.019*pulse,'#fffde5dc')
 }
 g.restore();g.globalAlpha=1
 for(const o of balls){
  let a=o.a+angle,z=cos(a),r=branchRadius(o.h)*.89
  if(z<0&&f<.22)continue
  let x=mix(sin(a)*r,sin(a)*o.h*.677,f),y=mix(o.h*.925-.49+r*z*.081,cos(o.a*14+angle)*o.h*.66,f),d=o.r*(1-.27*f)
  if(o.color<5)g.drawImage(gems[o.color],x-d,y-d*1.13,2*d,2.18*d)
  else g.drawImage(charms[o.color-5],x-d*1.35,y-d*1.52,d*2.7,d*3)
 }
 if(f<.97){
  g.globalCompositeOperation='lighter'
  for(let i=0;i<1490;i++){
   const a=i*2.4+angle,z=cos(a)
   if(z<0)continue
   const h=.04+.94*Math.sqrt(i/1490),r=.008+h*.275,x=r*sin(a),y=h*.925-.49+r*z*.081
   g.globalAlpha=(1-f)*(.51+.42*sin(i*34+t*2))
   dot(g,x,y,i%5?.00145:.0028,i%3?'#ffe8ae':'#fffbe6')
   if(i%5===0)glow(g,x,y,.013,i%3?'#ffe89ec9':'#b7efffb0')
  }
  g.globalAlpha=1;g.globalCompositeOperation='source-over'
 }
 const shine=clamp(1-(now-wishAt)/3000)
 glow(g,0,-.51,.155+shine*.35,'#ffb34563')
 g.save();g.globalCompositeOperation='lighter';g.translate(0,-.51)
 for(let j=0;j<5;j++){
  g.rotate(1.256);const l=.075+.104*(.5+.5*sin(j*57+t*.16))
  const fade=g.createLinearGradient(0,0,0,l);fade.addColorStop(0,'#ffda8c37');fade.addColorStop(1,'#ffcf7000')
  for(let v=1;v<5;v++){g.globalAlpha=.21;g.fillStyle=fade;g.beginPath();g.moveTo(0,0);g.lineTo(-.006*v,l);g.lineTo(.006*v,l);g.fill()}
 }
 g.restore();g.save();g.globalCompositeOperation='lighter'
 glow(g,0,-.51,.082,'#ffbb4480');g.restore()
 glow(g,0,-.51,.067,'#fff3a8ad');g.fillStyle='#fff2ac';g.beginPath();for(let i=0;i<10;i++){const r=(i%2?.024:.058)*(1+shine*.3);g.lineTo(sin(i*pi/5)*r,-.51-cos(i*pi/5)*r)}g.fill()
 if(shine>0)for(let i=0;i<80;i++){let a=i*2.4,r=(1-shine)*.9;dot(g,sin(a)*r,cos(a)*r-.51,.005*shine,'#ffdd8d')}
 gifts=[]
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.31*(1-f)
 glow(g,0,.47,.183,'#ffb26496');glow(g,0,.47,.096,'#ffe3afe2')
 g.restore()
 for(let i=0;i<20;i++){
  const side=i%2?1:-1,j=Math.floor(i/2),a=(1-(j+.51)/10)*pi*.693
  const u=i*2.4+angle*.65,orbit=.32+.52*(.5+.5*cos(i*47))
  const x=mix(side*((portrait?.37:.354)+.039*sin(i*14))*sin(a),sin(u)*orbit,f),y=mix(.475+.136*cos(a)+.018*sin(42*i),cos(i*7.83+angle*.3)*.55,f),d=(.064+.032*(1+sin(i*77))/2)*(1-.34*f)
  g.save();g.translate(x,y);g.scale(1,.19);glow(g,0,0,d*.96,'#100621dd');g.restore()
  const lift=i===unwrapped?sin(pi*clamp((now-unwrappedAt)/1850)):0
  if(lift>0)glow(g,x,y-d,.14*lift,'#fff9a2e6')
  g.save();g.translate(x,y-lift*.07);g.scale(1+lift*.5,1+lift*.5);g.rotate(f*(sin(i*7)*1.5+.4*sin(t)));g.scale(side<0?1:-1,1);g.transform(1,.077*sin(i*17),0,1,0,0);g.drawImage(presents[i%5],-d*.56,-d*1.18,d*1.12,d*1.25);g.restore()
  gifts.push([X+x*S,cy+(y-d/2)*S])
 }
 g.restore()
 hits=(!$('frameToggle').checked&&f<.12?[]:photos).map((p,i)=>{
  const u=2*pi*i/photos.length+angle*.58+.32+sin(i*19)*.16
  const x=clamp(X+sin(u)*Math.min(S*(.447+f*.16),W*.49),23,W-23)
  const y=cy+S*((((i*(photos.length===7?3:7)+1)%photos.length+.5)/photos.length-.5)*.65+.06*cos(u)+.096)
  return [x,y]
 })
 function print(i,x,y,d,spin){
  let p=photos[i],l=Math.min(p.width,p.height)
  g.save();g.translate(x,y);g.rotate(.035*sin(i*5+t*.4)*(1-spin));g.scale(Math.cos(2*pi*spin),1)
  g.fillStyle='#fff2de';g.fillRect(-d*.56,-d*.56,d*1.12,d*1.27)
  if(spin<.25||spin>.75)g.drawImage(p,(p.width-l)/2,(p.height-l)/2,l,l,-d/2,-d/2,d,d)
  g.restore()
 }
 if(focus>=0&&focus!==lastFocus){fly=0;lastFocus=focus}
 fly=clamp(fly+dt*(focus>=0?1/.70:-1/.48))
 if(!fly)lastFocus=-1
 hits.forEach(([x,y],i)=>{if(i!==lastFocus)print(i,x,y,Math.max(21,S*(portrait?.067:.052)*(1+.17*cos(i*17+angle))),0)})
 if(fly&&hits[lastFocus]){
  const [x,y]=hits[lastFocus],k=smooth(fly),d=Math.min(W*.65,H*.43)
  g.fillStyle='rgba(0,5,20,'+k*.4+')';g.fillRect(0,0,W,H)
  print(lastFocus,mix(x,clamp(held?.x??W/2,d*.59,W-d*.59),k),mix(y,clamp(held?.y??H/2,d*.59,H-d*.76),k),mix(Math.max(21,S*(portrait?.067:.052)*(1+.17*cos(i*17+angle))),d,k),k)
 }
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)

function nearest(x,y,points){
 let dist=Infinity,index=-1
 points.forEach(([u,v],i)=>{let d=Math.hypot(u-x,v-y);if(d<dist){dist=d;index=i}})
 return {index,dist}
}
function tap(x,y,grab=false){
 if(focus>=0&&!grab){focus=-1;return}
 const card=nearest(x,y,hits),gift=nearest(x,y,gifts)
 if(gift.dist<Math.max(23,S*.055)&&gift.dist<card.dist){unwrapped=gift.index;unwrappedAt=performance.now();say('🎁 '+$('gift').value);return}
 if(hits.length&&(card.dist<Math.max(23,S*.05)||grab)){focus=card.index;return}
 if(Math.hypot(x-X,y-Y-offset*S+S*.51)<Math.max(25,S*.07))$('wish').click()
}
c.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle];c.setPointerCapture(e.pointerId)}
c.onpointermove=e=>{if(drag&&focus<0)angle=drag[2]+(e.clientX-drag[0])*5/W}
c.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<7)tap(e.clientX,e.clientY);drag=null}
c.onpointercancel=()=>drag=null
function clear(){focus=lastFocus=-1;fly=0;if(photos!==samples)photos.forEach(p=>p.close?.());photos=samples}
$('reset').onclick=clear
$('files').onchange=async e=>{
 const items=[...e.target.files].slice(0,12);e.target.value=''
 if(!items.length||readingPhotos)return
 readingPhotos=true;$('saveTree').disabled=$('share').disabled=true
 const result=[]
 for(const file of items)try{
  const img=await decodePhoto(file),size=Math.min(img.width,img.height)
  const thumb=surface(768,768);thumb.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,768,768);img.close?.();result.push(thumb)
 }catch{}
 readingPhotos=false;$('saveTree').disabled=$('share').disabled=false
 if(result.length){clear();photos=result;say('已放入 '+result.length+' 张照片')}else say('无法读取，请选择 JPG 或 PNG')
}
{
// 本机曲库随私用预览生成。公共模板只含曲目名称和自编八音盒。
const audio=$('audio'), playlist=$('playlist'), picker=$('tune'), sound=$('sound')
const tracks=['极光初雪 · Mzz','冬夜来信 · 贺卡版','星夜圣诞 · Ikson','平安夜 · 八音盒']
const sources=JSON.parse($('library').textContent)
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
 stopMusic();offset=0;audio.removeAttribute('src');audio.load()
 selected=playlist.value=key
 playMusic()
}
sound.onclick=()=>active?stopMusic():playMusic()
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
 if(p.pose==='point'&&previous?.pose!=='point')$('wish').click()
 previous=p
}
enable($,gesture,say)


