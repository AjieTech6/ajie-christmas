import assert from 'node:assert/strict'
import fs from 'node:fs'
const code=fs.readFileSync(new URL('../server/_worker.js',import.meta.url),'utf8')
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
let now=Date.now(),at=now,stored
Date.now=()=>now
const env={GIFTS:{put:async(k,v,opts)=>stored={k,v,opts},get:async k=>stored.k===k?stored.v:null}}
const origin='https://ajietech6-noel.pages.dev',base=origin+'/api/cards'
const r=await worker.fetch(new Request(base,{method:'POST',headers:{origin,'Content-Type':'application/octet-stream','Content-Length':'100'},body:new Uint8Array(100)}),env)
assert.equal(r.status,201)
let {id,expires}=await r.json()
assert.equal(expires-at,2592000000)
assert.equal(stored.opts.expiration,Math.ceil(expires/1000))
for(const [t,expect] of [[-1,200],[0,410],[1,410]]){
 now=expires+t
 const res=await worker.fetch(new Request(base+'/'+id),env)
 assert.equal(res.status,expect);console.log(t,res.status)
}
