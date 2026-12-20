import {setupShare} from './share.js'
import {enable} from './hands.js'
const $=id=>document.getElementById(id),c=$('sky'),g=c.getContext('2d'),pi=Math.PI,{sin,cos}=Math,clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),smooth=v=>v*v*(3-2*v),mix=(a,b,k)=>a+(b-a)*k
let seed=23801
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i)),cfg=new URLSearchParams(location.hash.slice(1))
for(const [key,initial] of Object.entries({txt:'愿今夜的星光，落在你身旁。',gift:'愿你一直有勇气，也一直有人陪。',bulb:'#ffdb8c',snow:'76'})){
 const el=$(key);el.value=(cfg.get(key)??initial).slice(0,el.maxLength>0?el.maxLength:10)
}
$('txt').oninput=()=>$('greet').textContent=$('txt').value
$('txt').oninput()
let timer
function say(s){$('msg').textContent=s;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,3200)}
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
 portrait=W<=H;X=W*(portrait?.5:.62);Y=H*(portrait?.494:.46);S=Math.min(H*(portrait?.50:.65),W*(portrait?.88:.59))
 bg=surface(W*d,H*d);const b=bg.getContext('2d');b.scale(d,d)
 b.fillStyle='#02071a';b.fillRect(0,0,W,H);glow(b,X,H*.52,W*.62,'#1046a8ad')
 b.globalCompositeOperation='lighter'
 for(let j=0;j<2;j++)for(let i=0;i<W;i+=1.5){
  let u=i/W,y=H*(.345+.10*sin(u*9+j*3)+.058*cos(u*14+j*.7)),r=H*(.07+rand()*.22),q=b.createLinearGradient(i,y-r,i,y+40)
  q.addColorStop(0,'#0058ff00');q.addColorStop(.68,j?'#00beff10':'#3258ff18');q.addColorStop(1-40/(r+40),j?'#05daff75':'#2986ff99');q.addColorStop(1,'#1163ff00')
  b.fillStyle=q;b.fillRect(i,y-r,1.65,r+40)
 }
 for(let i=0;i<480;i++)dot(b,W*rand(),H*rand(),rand()**4*1.4+.2,'#d2eaffaa')
 b.globalCompositeOperation='source-over'
 for(let j=0;j<3;j++)for(let x=-100;x<W+110;){
  const w=60+rand()*W*.12,y=H*(.43+.12*rand()+j*.092),f=H*.84
  for(const side of [-1,1]){b.fillStyle=[['#315990','#122d66'],['#153363','#0a214e'],['#091735','#08112b']][j][side>0?0:1];b.beginPath();b.moveTo(x,y);b.lineTo(x+w*side,f);b.lineTo(x-15,f);b.fill()}
  x+=w*.7
 }
 const floor=b.createLinearGradient(0,H*.69,0,H);floor.addColorStop(0,'#10285300');floor.addColorStop(.4,'#102558');floor.addColorStop(1,'#020719');b.fillStyle=floor;b.fillRect(0,H*.69,W,H)
 b.save();b.translate(X,Y+S*.52);b.scale(1,.215);glow(b,0,0,S*.72,'#ffbf73ce');b.restore()
}
resize();window.addEventListener('resize',resize)
const colors=['#0b493b','#167456','#21815b','#409974','#77b28d','#1b6651']
const foliage=list(6100,i=>{
 const h=Math.sqrt(rand()),a=rand()*pi*2,r=h*.355*(.9+.1*rand())*(.92+.08*cos(132*h))
 return {h,a,r,col:colors[i%6],k:rand(),b:rand()*pi*2,v:rand()**.36}
})
const snowflakes=list(140,()=>[rand(),rand(),rand()])
const balls=list(74,i=>({h:Math.sqrt((i+1)/76)*.95,a:i*2.4,r:.011+rand()*.009,color:['#e11e36','#ffc447','#f5f5ec','#a20423'][i%4]}))
const samples=list(6,i=>{
 const a=surface(220,220),p=a.getContext('2d')
 p.fillStyle=['#1a4576','#813047','#195861'][i%3];p.fillRect(0,0,220,220)
 dot(p,50+i*23,52,24,'#ffdda2')
 for(let j=0;j<12;j++){let x=rand()*220,y=rand()*64+70;p.fillStyle='#0b2238';p.beginPath();p.moveTo(x,y);p.lineTo(x-42,200);p.lineTo(x+42,200);p.fill()}
 dot(p,100,522,363,'#d5e8fa');p.font='60px serif';p.fillText(['⛄','🏠','🦌','🎄','🎁','🛷'][i],75,175)
 for(let j=0;j<60;j++)dot(p,rand()*220,rand()*220,1.3,'white');return a
})
let photos=samples,hits=[],gifts=[],pin=false,previous
function spread(v){open=v;$('bloom').textContent=v?'聚拢':'散开'}
$('bloom').onclick=()=>{focus=-1;spread(!open)}
function draw(now){
 const dt=Math.min(.07,(now-last)/1000),t=now/1000;last=now
 if(!drag&&now-handAt>350)angle+=dt*.115
 offset=mix(offset,targetY,1-Math.exp(-dt*22))
 phase=clamp(phase+dt*(open?1/.91:-1/.82));let f=smooth(phase),cy=Y+offset*S
 g.drawImage(bg,0,0,W,H)
 for(let i=0;i<+$('snow').value;i++){const [x,y,k]=snowflakes[i];dot(g,W*x+15*sin(t+k*8),H*((y+t*(k+.4)*.048)%1),k*1.7+.4,'#e7f8ffb0')}
 g.save();g.translate(X,cy);g.scale(S,S)
 for(const {h,r,a,col,k,b,v} of foliage){
  const u=a+angle,z=cos(u),x=r*sin(u),y=h-.49+r*z*.13
  if(f<.01&&z<-.15)continue
  if(f<.95&&z>-.15){
   g.globalAlpha=1-f;g.fillStyle=col;g.beginPath();g.moveTo(x-.009,y);g.lineTo(x+.01,y-.01);g.lineTo(x+.039*sin(u)+.022*(k-.5),y+.011+.035*k);g.fill()
  }
  if(f>.01){
   const q=f+.12*sin(pi*f)*(k-.5),w=b+angle+sin(t*.34+a)*.055
   const px=mix(x,cos(w)*v*Math.min(W/S*.51,1.12),q),py=mix(y,sin(w)*v*.72,q)
   g.globalAlpha=f*(.6+.39*sin(t*2+a*7));g.fillStyle=['#e2fcff','#ffc578','#73deff','#ffe2f0'][Math.floor(k*4)]
   const d=.002+.009*k**5;g.fillRect(px,py,d,d);if(k>.96)glow(g,px,py,.024,'#a4deff96')
  }
 }
 g.globalAlpha=1
 for(let i=0;i<490;i++){
  const h=.05+i/530,a=h*48+angle,r=h*.374,z=cos(a)
  if(z<0&&f<.35)continue
  const x=r*sin(a),y=h-.49+r*.13*z
  g.globalAlpha=z<0?f*.6:1
  const color=$('bulb').value
  glow(g,x,y,.024,color+'70');dot(g,x,y,.003+.0014*sin(a*12+t*3),i%3?color:'#ffffed')
 }
 g.globalAlpha=1
 for(const o of balls){
  let a=o.a+angle,z=cos(a),r=o.h*.37
  if(z<0&&f<.22)continue
  let x=mix(sin(a)*r,sin(a)*o.h*.79,f),y=mix(o.h-.49+r*z*.13,cos(o.a*14+angle)*o.h*.66,f),d=o.r*(1-.27*f)
  dot(g,x,y,d,o.color);dot(g,x-d*.33,y-d*.42,d*.28,'#fffad4de');dot(g,x,y-d,d*.24,'#ffce72')
 }
 const shine=clamp(1-(now-wishAt)/3000)
 glow(g,0,-.51,.14+shine*.35,'#ffb345d0')
 g.fillStyle='#fff6c0';g.beginPath();for(let i=0;i<10;i++){const r=(i%2?.025:.055)*(1+shine*.3);g.lineTo(sin(i*pi/5)*r,-.51-cos(i*pi/5)*r)}g.fill()
 if(shine>0)for(let i=0;i<80;i++){let a=i*2.4,r=(1-shine)*.9;dot(g,sin(a)*r,cos(a)*r-.51,.005*shine,'#ffdd8d')}
 gifts=[]
 for(let i=0;i<15;i++){
  const a=pi*(i/14-.5),x=.412*sin(a),y=.506+.09*cos(a)+.02*sin(22*i),d=.05+.029*(i%3)/2
  g.fillStyle=['#cc1733','#007766','#90213d'][i%3];g.fillRect(x-d/2,y-d,d,d)
  g.fillStyle='#ffdc91';g.fillRect(x-d*.085,y-d,d*.17,d);g.fillRect(x-d*.54,y-d*.82,d*1.08,.008)
  for(const j of [-1,1])dot(g,x+j*.009,y-d,.009,'#ffd68a')
  gifts.push([X+x*S,cy+(y-d/2)*S])
 }
 g.restore()
 hits=photos.map((p,i)=>{
  const a=2*pi*i/photos.length+angle*.35,b=(i%2?-1:1),x=(portrait?W/2:X)+b*(.28+.155*(.5+.5*sin(a)))*S,y=cy+S*((Math.floor(i/2)+.5)/Math.ceil(photos.length/2)-.5)*.86+S*.04*cos(a)
  return [x,y]
 })
 function print(i,x,y,d,spin){
  let p=photos[i],l=Math.min(p.width,p.height)
  g.save();g.translate(x,y);g.rotate(.08*sin(i*5+t*.4)*(1-spin));g.scale(Math.cos(2*pi*spin),1)
  g.fillStyle='#ffefd8';g.fillRect(-d*.56,-d*.56,d*1.12,d*1.27)
  if(spin<.25||spin>.75)g.drawImage(p,(p.width-l)/2,(p.height-l)/2,l,l,-d/2,-d/2,d,d)
  g.restore()
 }
 if(focus>=0&&focus!==lastFocus){fly=0;lastFocus=focus}
 fly=clamp(fly+dt*(focus>=0?1/.70:-1/.48))
 if(!fly)lastFocus=-1
 hits.forEach(([x,y],i)=>{if(i!==lastFocus)print(i,x,y,Math.max(23,S*.061),0)})
 if(fly&&hits[lastFocus]){
  const [x,y]=hits[lastFocus],k=smooth(fly),d=Math.min(W*.65,H*.43)
  g.fillStyle='rgba(0,5,20,'+k*.4+')';g.fillRect(0,0,W,H)
  print(lastFocus,mix(x,clamp(held?.x??W/2,d*.59,W-d*.59),k),mix(y,clamp(held?.y??H/2,d*.59,H-d*.76),k),mix(Math.max(23,S*.061),d,k),k)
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
 if(gift.dist<Math.max(23,S*.055)&&gift.dist<card.dist){say('🎁 '+$('gift').value);wishAt=performance.now();return}
 if(card.dist<Math.max(23,S*.05)||grab){focus=card.index;return}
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
 if(!items.length)return
 const result=[]
 for(const file of items)try{
  const img=await createImageBitmap(file),size=Math.min(img.width,img.height)
  const thumb=surface(768,768);thumb.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,768,768);img.close();result.push(thumb)
 }catch{}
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
   ctx??=new AudioContext()
   await ctx.resume()
   const buf=await (boxBuffer??=musicBox())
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


