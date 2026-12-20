// Camera frames stay in this browser. The preview never drives recognition.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export function classify(p){
 const palm=(distance(p[0],p[9])+distance(p[5],p[17]))/2
 const lengths=[5,9,13,17].map(j=>distance(p[j],p[j+3])/palm)
 const fingers=lengths.map((n,i)=>n>.53&&distance(p[8+i*4],p[0])>distance(p[6+i*4],p[0])*1.08)
 const reach=fingers.filter(Boolean).length
 const gap=distance(p[4],p[8])/palm
 const pose=reach===0&&lengths.filter(n=>n<.62).length>=3?'fist':
  gap<.39&&reach>=1?'pinch':reach>=3&&gap>.53?'open':
  reach===1&&fingers[0]&&p[8].y<p[6].y-.035?'point':'neutral'
 const ids=pose==='pinch'?[4,8]:[0,5,9,17]
 const avg=k=>ids.reduce((v,i)=>v+p[i][k],0)/ids.length
 return {pose,x:1-avg('x'),y:avg('y')}
}
export function enable($,emit,say){
 const camera=document.createElement('video'),button=$('hand'),view=$('preview')
 camera.muted=true;camera.playsInline=true
 let session=0,stream,worker,poll,busy=false,active=false,previous='',stable='',since=0,count=0,seen=0,reply,restarts=0
 const preview=()=>{view.srcObject=view.hidden?null:stream;if(view.srcObject)view.play().catch(()=>{})}
 $('hide').onclick=()=>{view.hidden=!view.hidden;$('hide').textContent=view.hidden?'展开':'收起';preview()}
 function stop(){
  session++;clearInterval(poll);worker?.terminate();stream?.getTracks().forEach(t=>t.stop());stream=null
  view.srcObject=camera.srcObject=null;emit(null);busy=active=false;$('cam').hidden=true;button.textContent='手势';previous=stable='';count=0
 }
 function update(p){
  const now=performance.now()
  if(!p){if(now-seen>240){previous=stable='';count=0;emit(null);$('pose').textContent='等待手掌'}return}
  seen=now
  const h=classify(p)
  if(previous!==h.pose){previous=h.pose;since=now;count=0}
  if(++count>=2&&now-since>=(previous==='point'?950:previous==='neutral'?135:15))stable=previous
  $('pose').textContent=({open:'张掌',fist:'握拳',pinch:'捏合',point:'许愿'})[stable]||'已跟踪'
  if(stable==='pinch'&&h.pose!=='pinch')return
  emit({...h,pose:stable})
 }
 function startWorker(key){
  worker?.terminate();busy=true;reply=performance.now()
  const run=worker=new Worker(new URL('./detect.js',import.meta.url))
  run.onerror=()=>{if(session===key&&worker===run){stop();say('无法启动手势，请检查网络，或用触屏操作')}}
  run.onmessage=e=>{
   if(session!==key||worker!==run)return
   if(e.data.error){stop();say('手势模型加载或识别失败，请检查网络后重试');return}
   busy=false;reply=performance.now()
   if(e.data.ready){$('pose').textContent='等待手掌';active=true;return}
   update(e.data.points)
  }
 }
 button.onclick=async()=>{
  if(stream||button.textContent!=='手势'){stop();return}
  const key=++session;button.textContent='取消';restarts=0
  try{
   const s=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:false})
   if(key!==session){s.getTracks().forEach(t=>t.stop());return}
   stream=s;camera.srcObject=s;await camera.play();if(key!==session)return
   preview();$('cam').hidden=false;$('pose').textContent='加载模型…';button.textContent='停止手势'
   startWorker(key)
   poll=setInterval(async()=>{
    if(document.hidden||session!==key)return
    if(performance.now()-reply>(active?3000:35000)){
     if(restarts++>=2){stop();say('手势已中断，请重新开启');return}
     active=false;emit(null);$('pose').textContent='恢复中';startWorker(key);return
    }
    if(!active||busy||camera.readyState<2)return
    busy=true;const current=worker
    try{
     const frame=await createImageBitmap(camera,{resizeWidth:384,resizeHeight:288})
     if(session!==key||worker!==current){frame.close();return}
     current.postMessage(frame,[frame])
    }catch{if(session===key&&worker===current)busy=false}
   },36)
  }catch{if(session===key){stop();say('摄像头不可用，请检查 HTTPS、浏览器授权或设备占用')}}
 }
 document.addEventListener('visibilitychange',()=>{if(stream&&!document.hidden){reply=performance.now();camera.play().catch(()=>{})}})
 window.addEventListener('pagehide',stop)
}
