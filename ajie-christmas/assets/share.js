const $=id=>document.getElementById(id)
const MAX=12*1024*1024,keys=['txt','gift','snow','bulb']
const encode=a=>btoa(String.fromCharCode(...a)).split('+').join('-').split('/').join('_').split('=').join('')
const bytes=s=>Uint8Array.from(atob(s.split('-').join('+').split('_').join('/')),c=>c.charCodeAt(0))
export async function decodePhoto(blob){
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(blob)}catch{}
 }
 const src=URL.createObjectURL(blob)
 try{return await new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src
 })}finally{URL.revokeObjectURL(src)}
}
const jpeg=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error()),'image/jpeg',.83))
const error=message=>{throw new Error(message)}
async function pack({pictures,music,track}){
 const settings=Object.fromEntries(keys.map(k=>[k,$(k).value]))
 settings.snowSize=$('snowSize').value
 settings.frames=$('frameToggle').checked
 const media=await Promise.all(pictures.map(jpeg))
 let type=''
 if(music){
  const response=await fetch(music)
  if(!response.ok)error('音乐读取失败，请重新选择。')
  const song=await response.blob()
  type=song.type.split(';')[0]
  if(!/^audio\/[a-z0-9.+-]+$/i.test(type)||!song.size)error('请换用 MP3 等浏览器可播放的音频。')
  media.push(song)
 }
 const meta={settings,type,track,sizes:media.map(b=>b.size)}
 const raw=new Blob([JSON.stringify(meta)+'\n',...media])
 if(raw.size+28>MAX)error('照片和音乐合计超过 12 MB，请缩短音乐或减少照片。')
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt'])
 const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,await raw.arrayBuffer())
 return {body:new Blob([iv,sealed],{type:'application/octet-stream'}),secret:encode(new Uint8Array(await crypto.subtle.exportKey('raw',key)))}
}
function endpoints(){
 const {api,site,page}=$('library').dataset
 const current=new URL(location.href)
 current.hash='';current.search=''
 return {api:api||site||location.origin,page:page||(site?site+'/':current.href)}
}
async function timedFetch(url,options={}){
 const c=new AbortController()
 const timer=setTimeout(()=>c.abort(),90000)
 try{return await fetch(url,{...options,signal:c.signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'})}
 finally{clearTimeout(timer)}
}
async function unpack(id,secret){
 if(!/^\d{13}-[a-f0-9-]{36}$/.test(id)||!/^[-_\w]{43}$/.test(secret))error('分享链接不完整，请重新复制。')
 const r=await timedFetch(endpoints().api+'/api/cards/'+id,{cache:'no-store'})
 if(r.status===410)error('这份圣诞礼物的 30 天有效期已结束。')
 if(!r.ok)error('分享不存在或暂时无法访问。')
 const data=new Uint8Array(await r.arrayBuffer())
 if(data.length>MAX)error('分享内容过大。')
 const key=await crypto.subtle.importKey('raw',bytes(secret),'AES-GCM',false,['decrypt'])
 const raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12)))
 const end=raw.indexOf(10)
 if(end<1||end>4096)throw Error()
 const {settings,type,track,sizes}=JSON.parse(new TextDecoder().decode(raw.slice(0,end)))
 if(!Array.isArray(sizes)||sizes.length>12+Number(!!type)||!sizes.every(n=>Number.isSafeInteger(n)&&n>0)||sizes.reduce((a,b)=>a+b,end+1)!==raw.length)throw Error()
 if(type&&!/^audio\/[a-z0-9.+-]+$/i.test(type))throw Error()
 let offset=end+1
 const blobs=sizes.map((n,i)=>new Blob([raw.subarray(offset,offset+=n)],{type:type&&i===sizes.length-1?type:'image/jpeg'}))
 const song=type?blobs.pop():null,pictures=[]
 for(const blob of blobs){
  const img=await decodePhoto(blob)
  const c=document.createElement('canvas');c.width=c.height=768
  c.getContext('2d').drawImage(img,0,0);img.close?.();pictures.push(c)
 }
 for(const k of keys)$(k).value=String(settings[k]).slice(0,$(k).maxLength>0?$(k).maxLength:10)
 $('snowSize').value=String(settings.snowSize??14)
 $('frameToggle').checked=settings.frames!==false
 $('txt').oninput()
 return {pictures,song,track}
}
export function setupShare({box,snapshot,restore}){
 const create=$('generate'),copy=$('clip'),url=$('url')
 const {api,page}=endpoints()
 let busy=false
 $('share').onclick=()=>{
  url.hidden=copy.hidden=true;url.value='';create.hidden=false;copy.textContent='复制链接'
  const {pictures,music}=snapshot()
  box('分享这棵树','将加密上传'+(pictures.length?pictures.length+' 张照片、':'')+(music?'当前音乐、':'')+'祝福和装扮。任何拿到完整链接的人都能查看和转发，30 天后链接失效。请只分享有权使用的内容。心愿和摄像头画面不会上传。','share')
 }
 create.onclick=async()=>{
  if(busy)return
  busy=true;create.disabled=$('ok').disabled=true;$('copy').textContent='正在打包圣诞礼物…'
  try{
   if(!window.crypto?.subtle||location.protocol==='file:')error('请从已发布的 HTTPS 页面打开。')
   if(!page.startsWith('https://')&&!/^http:\/\/(localhost|127\.0\.0\.1):/.test(page))error('没有可分享的网页地址。')
   const {body,secret}=await pack(snapshot())
   const response=await timedFetch(api+'/api/cards',{method:'POST',body})
   if(response.status===429)error('操作较快，请等 10 秒后再试。')
   if(response.status===413)error('文件过大，请减少照片或换一首较短的音乐。')
   if(response.status!==201)error('分享服务不可用，请确认已部署配套的存储服务。')
   const {id,expires}=await response.json()
   if(!/^\d{13}-[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(expires)||Number(id.slice(0,13))!==expires)throw Error()
   url.value=page+'#card='+id+'&key='+secret
   $('copy').textContent='把完整链接发给朋友。有效期至 '+new Date(expires).toLocaleString('zh-CN')+'。打开后点击「音乐」播放。'
   create.hidden=true;copy.hidden=url.hidden=false
  }catch(e){$('copy').textContent=e.message?.startsWith('请')||/[\u4e00-\u9fff]/.test(e.message)?e.message:'无法连接分享服务。请确认已部署接口并允许当前网页访问。'}
  finally{busy=false;create.disabled=$('ok').disabled=false}
 }
 $('pop').oncancel=e=>{if(busy)e.preventDefault()}
 const params=new URLSearchParams(location.hash.slice(1))
 if(!params.has('card'))return
 box('正在拆开圣诞礼物','正在读取照片和音乐…')
 $('ok').disabled=true;busy=true
 unpack(params.get('card'),params.get('key')||'').then(data=>{
  restore(data);$('pop').close();$('sound').textContent='♫ 播放音乐'
  const msg=$('msg')
  msg.textContent='点一下右上角的音符，听这份圣诞祝福'
  msg.hidden=false;setTimeout(()=>{if(msg.textContent.startsWith('点一下右上角'))msg.hidden=true},3600)
 }).catch(e=>{
  $('title').textContent='无法打开礼物'
  $('copy').textContent=/[\u4e00-\u9fff]/.test(e.message)?e.message:'链接不完整或网络异常，请重新打开完整链接。'
  $('ok').textContent='查看示例树'
 }).finally(()=>{busy=false;$('ok').disabled=false})
}
