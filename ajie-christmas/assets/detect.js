// MediaPipe Tasks Vision, loaded only on demand.
async function init(){
 const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
 const {FilesetResolver,HandLandmarker}=await import(base+'/vision_bundle.mjs')
 const detector=await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(base+'/wasm'),{
  baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},
  runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.42,minHandPresenceConfidence:.42,minTrackingConfidence:.42
 })
 self.onmessage=({data})=>{
  try{
   const result=detector.detectForVideo(data,performance.now())
   self.postMessage({points:result.landmarks[0]})
  }catch{self.postMessage({error:true})}finally{data.close()}
 }
 self.postMessage({ready:true})
}
init().catch(()=>self.postMessage({error:true}))
