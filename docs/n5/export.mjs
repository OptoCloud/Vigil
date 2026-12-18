import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {AnimationClip,QuaternionKeyframeTrack} from 'three'
import {buildN5,fanRPM} from './model.mjs'
import {writeFileSync} from 'node:fs'
globalThis.FileReader=class{async readAsArrayBuffer(b){this.result=await b.arrayBuffer();this.onloadend()}}
const {model,rotors}=buildN5()
model.scale.setScalar(.001)
// One minute gives an integer number of revolutions for each captured RPM.
const tracks=rotors.map(({pivot,channel,direction})=>{
 const turns=fanRPM[channel],times=[],values=[]
 for(let i=0;i<=turns*4;i++){
  const angle=direction*i*Math.PI/4
  times.push(60*i/(turns*4))
  values.push(0,0,Math.sin(angle),Math.cos(angle))
 }
 return new QuaternionKeyframeTrack(pivot.uuid+'.quaternion',times,values)
})
const animations=[new AnimationClip('Orion cooling',60,tracks)]
const bytes=await new GLTFExporter().parseAsync(model,{binary:true,animations})
writeFileSync(new URL('../jonsbo-n5.glb',import.meta.url),new Uint8Array(bytes))
