// Bind a private R2 bucket as BUCKET. Keep media off the public asset path.
const TTL=30*86400000, MAX=12*1024*1024
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Type':'application/octet-stream'}
const reply=(status,body=null,extra={})=>new Response(body,{status,headers:{...headers,...extra}})
async function sweep(bucket,now){
 const {objects}=await bucket.list({prefix:'v1/',limit:64})
 const old=objects.filter(o=>Number(o.key.slice(3,16))<=now)
 if(old.length)await bucket.delete(old.map(o=>o.key))
}
export async function share(request,env,ctx){
 const {pathname,origin}=new URL(request.url),from=request.headers.get('Origin')
 const local=/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(from)
 const allowed=String(env.CARD_ORIGINS||'').split(',').map(v=>v.trim()).filter(v=>v.startsWith('https://'))
 const cross=local||allowed.includes(from)
 if(from&&from!==origin&&!cross)return reply(403)
 const cors=cross?{'Access-Control-Allow-Origin':from,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'}:{}
 if(request.method==='OPTIONS')return reply(204,null,cors)
 const bucket=env.BUCKET,now=Date.now()
 if(!bucket)return reply(503,null,cors)
 if(pathname==='/api/cards'&&request.method==='POST'){
  if(!from||request.headers.get('Content-Type')!=='application/octet-stream')return reply(403)
  const n=Number(request.headers.get('Content-Length'))
  if(!Number.isInteger(n)||n<48||n>MAX)return reply(413,null,cors)
  const ip=request.headers.get('CF-Connecting-IP')
  if(ip){
   const slot=Math.floor(now/10000)
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+'-'+slot))
   const tag=btoa(String.fromCharCode(...new Uint8Array(hash))).replaceAll('/','_')
   const lock=await bucket.put('v1/'+((slot+1)*10000)+'-rate-'+tag,'1',{onlyIf:{etagDoesNotMatch:'*'}})
   if(!lock)return reply(429,null,cors)
  }
  const expires=now+TTL,id=expires+'-'+crypto.randomUUID()
  const data=await request.arrayBuffer()
  if(data.byteLength!==n)return reply(400)
  await bucket.put('v1/'+id,data)
  ctx.waitUntil(sweep(bucket,now).catch(()=>{}))
  return reply(201,JSON.stringify({id,expires}),{...cors,'Content-Type':'application/json'})
 }
 const id=pathname.slice('/api/cards/'.length)
 if(request.method!=='GET'||!/^\d{13}-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))return reply(404)
 const key='v1/'+id
 if(Number(id.slice(0,13))<=now){
  ctx.waitUntil(bucket.delete(key).catch(()=>{}))
  return reply(410,null,cors)
 }
 const item=await bucket.get(key)
 if(!item)return reply(404,null,cors)
 if(Number(id.slice(0,13))<=Date.now())return reply(410,null,cors)
 return reply(200,item.body,cors)
}
export default {fetch(request,env,ctx){
 const path=new URL(request.url).pathname
 if(path==='/api/cards'||path.startsWith('/api/cards/'))return share(request,env,ctx)
 return env.ASSETS.fetch(request)
}}
