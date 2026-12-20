// One instance, Node.js 22+. Keep the data volume outside any public directory.
import {createServer} from 'node:http'
import {readFile,writeFile,readdir,mkdir,rm} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {share} from './worker.mjs'

const base=fileURLToPath(new URL('../assets/',import.meta.url))
const origin=new URL(process.env.CARD_ORIGIN||'http://127.0.0.1:8788').origin
const data=resolve(process.env.CARD_DIR||'.private-cards')
if(!process.env.CARD_DIR&&!origin.startsWith('http://127.0.0.1:'))throw Error('Set CARD_DIR to a persistent private volume')
if(data===resolve(base)||data.startsWith(resolve(base)+'/')||data.startsWith(resolve(base)+'\\'))throw Error('Use a private directory')
await mkdir(data,{recursive:true,mode:0o700})
const files=new Set(['index.html','portable.txt','hands.js','share.js','detect.js','tree.js'])
const file=key=>{
 if(!/^v1\/[A-Za-z0-9+=_-]+$/.test(key))throw Error('Bad key')
 return join(data,key.slice(3))
}
const bucket={
 async put(key,value){
  try{await writeFile(file(key),typeof value==='string'?value:new Uint8Array(value),{flag:'wx',mode:0o600});return true}
  catch(e){if(e.code==='EEXIST')return null;throw e}
 },
 async get(key){try{return {body:await readFile(file(key))}}catch(e){if(e.code==='ENOENT')return null;throw e}},
 async delete(keys){for(const k of [keys].flat())await rm(file(k),{force:true})},
 async list({limit}){return {objects:(await readdir(data)).filter(k=>/^\d{13}-[A-Za-z0-9+=_-]+$/.test(k)).sort().slice(0,limit).map(k=>({key:'v1/'+k}))}}
}
async function cleanup(){
 const now=Date.now()
 const {objects}=await bucket.list({limit:500})
 await bucket.delete(objects.filter(o=>Number(o.key.slice(3,16))<=now).map(o=>o.key))
}
setInterval(()=>cleanup().catch(()=>console.warn('Cleanup failed')),3600000).unref()
await cleanup()
const env={BUCKET:bucket,CARD_ORIGINS:process.env.CARD_ORIGINS||''}
export const server=createServer(async(req,res)=>{
 const end=(status,text='')=>{res.writeHead(status,{'Cache-Control':'no-store'});res.end(text)}
 try{
  const path=new URL(req.url,origin).pathname
  if(path==='/api/cards'||path.startsWith('/api/cards/')){
   const headers=new Headers()
   for(const h of ['origin','content-type','content-length'])if(req.headers[h])headers.set(h,req.headers[h])
   const body=req.method==='POST'?req:undefined
   if(body){
    const n=Number(headers.get('content-length'))
    if(!(n>=48&&n<=12*1024*1024))return end(413)
    const ip=process.env.TRUST_REAL_IP==='1'?req.headers['x-real-ip']:req.socket.remoteAddress
    if(ip)headers.set('CF-Connecting-IP',ip)
   }
   const r=await share(new Request(origin+path,{method:req.method,headers,body,duplex:'half'}),env,{waitUntil:p=>p.catch(()=>{})})
   res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return
  }
  const asset=path==='/'?'index.html':path.slice(1)
  if(!files.has(asset)||!['GET','HEAD'].includes(req.method))return end(404)
  const content=await readFile(join(base,asset))
  res.writeHead(200,{'Content-Type':(asset==='portable.txt'?'text/plain':asset.endsWith('.js')?'text/javascript':'text/html')+'; charset=utf-8','Cache-Control':'no-cache','Referrer-Policy':'no-referrer'})
  res.end(content)
 }catch{end(500)}
})
server.listen(Number(process.env.PORT||8788),process.env.HOST||'127.0.0.1',()=>console.log('Christmas site ready',origin))
