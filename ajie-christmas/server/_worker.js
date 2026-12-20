const DAY=86400000,MAX=12*1024*1024
export default {
 async fetch(req,env){
  const {origin,pathname}=new URL(req.url)
  if(!pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
  const from=req.headers.get('Origin')
  const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Type':'application/octet-stream','Vary':'Origin'}
  const reply=(s,b=null,h={})=>new Response(b,{status:s,headers:{...headers,...h}})
  if(from&&from!==origin&&from!=='null')return reply(403)
  if(from==='null')Object.assign(headers,{'Access-Control-Allow-Origin':'null','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'})
  if(req.method==='OPTIONS')return reply(204)
  const store=env.GIFTS
  if(!store)return reply(503)
  try{
   if(req.method==='POST'&&pathname==='/api/cards'){
    if(!from||req.headers.get('content-type')!=='application/octet-stream')return reply(403)
    const n=Number(req.headers.get('content-length'))
    if(!Number.isInteger(n)||n<48||n>MAX)return reply(413)
    const data=await req.arrayBuffer()
    if(data.byteLength!==n)return reply(400)
    const now=Date.now(),ip=req.headers.get('CF-Connecting-IP')
    if(ip){
     const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+'-'+Math.floor(now/10000)))
     const tag='rate:'+btoa(String.fromCharCode(...new Uint8Array(hash)))
     if(await store.get(tag))return reply(429)
     await store.put(tag,'1',{expirationTtl:65})
    }
    const expires=now+30*DAY,id=expires+'-'+crypto.randomUUID()
    await store.put('gift:'+id,data,{expiration:Math.ceil(expires/1000)})
    return reply(201,JSON.stringify({id,expires}),{'Content-Type':'application/json'})
   }
   const match=pathname.match(/^\/api\/cards\/(\d{13}-[a-f0-9-]{36})$/)
   if(match&&req.method==='GET'){
    const id=match[1],expires=Number(id.slice(0,13))
    if(Date.now()>=expires)return reply(410)
    const body=await store.get('gift:'+id,'arrayBuffer')
    if(Date.now()>=expires)return reply(410)
    return body?reply(200,body):reply(404)
   }
   return reply(404)
  }catch{return reply(503)}
 }
}
