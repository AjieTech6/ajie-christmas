const table=Uint32Array.from({length:256},(_,v)=>{
 for(let i=0;i<8;i++)v=v&1?(v>>>1)^0xedb88320:v>>>1
 return v>>>0
})
const fields=(...numbers)=>{
 const data=new Uint8Array(numbers.length*2)
 numbers.forEach((n,i)=>{data[i*2]=n;data[i*2+1]=n>>>8})
 return data
}
const wide=n=>[n,n>>>16]
// Append media to a trusted, single-disk scene ZIP without changing the renderer.
export async function appendFiles(base,items){
 const end=new DataView(await base.slice(-22).arrayBuffer())
 if(end.getUint32(0,true)!==0x06054b50||end.getUint16(20,true))throw Error('请重新生成场景包')
 const start=end.getUint32(16,true),count=end.getUint16(10,true)+items.length
 let offset=start
 const parts=[base.slice(0,start)],dir=[base.slice(start,-22)]
 for(const [path,blob] of items){
  if(!/^card\/[a-z0-9.-]+$/i.test(path)||path.includes('..'))throw Error('文件名错误')
  const name=new TextEncoder().encode(path)
  let crc=-1
  for(const byte of new Uint8Array(await blob.arrayBuffer()))crc=(crc>>>8)^table[(crc^byte)&255]
  const header=fields(20,0,0,0,33,...wide(~crc),...wide(blob.size),...wide(blob.size),name.length,0)
  parts.push(fields(0x4b50,0x0403),header,name,blob)
  dir.push(fields(0x4b50,0x0201,20),header,fields(0,0,0,0,0,...wide(offset)),name)
  offset+=30+name.length+blob.size
 }
 const center=new Blob(dir)
 return new Blob([...parts,center,fields(0x4b50,0x0605,0,0,count,count,...wide(center.size),...wide(offset),0)],{type:'application/zip'})
}
export async function saveScene({settings,model,photos,music,audio,progress}){
 const assets=[]
 const pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]))
 const card={
  look:pick(settings,['greeting','sender','flakes','flakeSize','demo','frames','tune']),
  gifts:pick(model,['palette','giftCount','gold','notes','giftKinds','giftSeed','customGiftCount']),
  photos:[],song:null
 }
 for(const {blob} of photos.slice(0,12)){
  if(!blob||!/^image\/(webp|png|jpeg)$/.test(blob.type))throw Error('请重新选择照片')
  const path='card/photo'+card.photos.length+'.'+blob.type.split('/')[1]
  card.photos.push(path);assets.push([path,blob])
 }
 const get=async url=>{
  const r=await fetch(url)
  if(!r.ok)throw Error('无法读取本机场景文件，请检查服务')
  return r.blob()
 }
 let song=music?.blob
 if(!song&&audio.src){
  const u=new URL(audio.src)
  if(u.origin!==location.origin||!u.pathname.startsWith('/public/audio/'))throw Error('请选择本机音乐')
  song=await get(u)
 }
 if(song){
  const ext={'audio/mpeg':'mp3','audio/mp4':'m4a','audio/ogg':'ogg','audio/wav':'wav','audio/x-wav':'wav','audio/webm':'webm','audio/aac':'aac'}[song.type.split(';')[0]]
  if(!ext)throw Error('请选用 MP3 音乐')
  card.song='card/music.'+ext
  assets.push([card.song,song])
 }
 assets.push(['card/settings.json',new Blob([JSON.stringify(card)])])
 progress('正在打包原场景、照片和音乐…')
 const zip=await appendFiles(await get(new URL('./scene-pack.zip',import.meta.url)),assets)
 const link=document.createElement('a')
 link.download='Aurora-5257.zip';link.href=URL.createObjectURL(zip)
 document.body.appendChild(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 progress('已请求下载 Aurora-5257.zip（'+(zip.size/1048576).toFixed(1)+' MB）。解压后请通过本地 HTTP 服务预览。请勿公开未授权的源码、模型和音乐。')
}
