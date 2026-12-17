import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {buildN5} from './model.mjs'
let scene,camera,renderer,parts,observer,stage,ray=new T.Raycaster()
const variants=new Map()
function init(gaming){
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.23
 camera=new T.PerspectiveCamera(30,1,10,5000)
 scene=new T.Scene()
 const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(env,.04).texture
 pm.dispose();env.dispose()
 scene.environmentIntensity=.7
 parts=buildN5(gaming)
 variants.set(gaming,parts)
 scene.add(parts.model)
 for(const [x,y,z,power,color] of [[-500,600,450,2,0xffedd9],[200,250,-450,3,0xc0dafa],[450,100,400,.8,0xe4efff]]){
  const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light)
 }
 const shade=document.createElement('canvas');shade.width=shade.height=128
 const ctx=shade.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#000a');grad.addColorStop(.55,'#0006');grad.addColorStop(1,'#0000')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const shadow=new T.Mesh(new T.PlaneGeometry(730,730),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-176;scene.add(shadow)
 shadow.name='Ground'
 observer=new ResizeObserver(paint)
}
let settings, extension=0, animation, lastTime
function move(now){
 const target=settings.explode?1:0
 const step=Math.min(1,(now-lastTime)/720)
 lastTime=now
 extension+=Math.max(-step,Math.min(step,target-extension))
 paint()
 animation=extension===target?null:requestAnimationFrame(move)
}
function paint(){
 if(!stage?.isConnected||!stage.clientHeight)return
 const {yaw,pitch,zoom}=settings
 const w=stage.clientWidth,h=stage.clientHeight
 if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h)renderer.setSize(w,h)
 camera.aspect=w/h
 camera.updateProjectionMatrix()
 const lift=Math.max(0,(extension-.22)/.78)
 const t=lift*lift*(3-2*lift)
 for(const screws of parts.fasteners){
  screws.position.x=Math.sign(screws.position.x)*(177.5+36*Math.min(1,extension/.22))
  screws.visible=extension<.22&&!settings.inside
 }
 parts.lid.visible=!settings.inside
 parts.lid.position.y=175+258*t
 for(const g of parts.bays){
  const selected=g.userData.slot===settings.selected
  g.position.z=197+(settings.cover?0:105*t+(selected?26+22*t:0))
 }
 const [x,y,z,radius]=settings.focus==='gpu'?[-33,72,settings.gaming?-44:-64,590]:
  settings.focus==='psu'?[-119,-84,-105,490]:
  settings.focus==='io'?[76,20,-190,335]:[0,settings.inside?68:124*t,0,settings.inside?1020:1150+560*t]
 const a=-yaw*Math.PI/180,b=-pitch*Math.PI/180,r=radius/Math.min(1,camera.aspect)/zoom
 camera.position.set(x+Math.sin(a)*Math.cos(b)*r,y+Math.sin(b)*r,z+Math.cos(a)*Math.cos(b)*r)
 camera.lookAt(x,y,z)
 renderer.render(scene,camera)
}
window.updateN5=(el,opts)=>{
 if(!renderer)init(opts.gaming)
 if(stage!==el){
  observer.disconnect();stage=el;stage.prepend(renderer.domElement);observer.observe(el)
 }
 settings=opts
 if(parts!==variants.get(opts.gaming)){
  scene.remove(parts.model)
  if(!variants.has(opts.gaming))variants.set(opts.gaming,buildN5(opts.gaming))
  parts=variants.get(opts.gaming)
  scene.add(parts.model)
 }
 scene.getObjectByName('Ground').visible=!opts.focus
 for(const g of parts.model.children){
  g.visible=!opts.focus||(opts.focus==='gpu'&&g.name.startsWith('Gigabyte'))||
   (opts.focus==='psu'&&/^(Corsair|Power supply)/.test(g.name))||
   (opts.focus==='io'&&g.name==='ASRock B550 Pro4 rear IO')
 }
 parts.door.visible=opts.cover
 parts.bays.forEach((g,index)=>{
  const i=opts.order[index],d=opts.trays[i]
  g.visible=!!d&&!opts.focus
  g.userData.slot=i
  if(!d)return
  for(const o of g.children){
   if(o.material.name.startsWith('Indicator')){
    o.material.color.set(d.color);o.material.emissive.set(d.color).multiplyScalar(.85)
   }
   if(o.material.name==='Elastomer'||o.material.name==='Graphite anodized aluminium'){
    if(!o.userData.own){o.material=o.material.clone();o.userData.own=true}
    o.material.emissive.setHex(opts.selected===i?0x105378:0)
   }
  }
 })
 const target=opts.explode?1:0
 if(opts.cover||matchMedia('(prefers-reduced-motion: reduce)').matches)extension=target
 if(extension!==target&&!animation){
  lastTime=performance.now()
  animation=requestAnimationFrame(move)
 }
 paint()
}
window.pickN5=e=>{
 const box=renderer.domElement.getBoundingClientRect()
 ray.setFromCamera(new T.Vector2((e.clientX-box.left)/box.width*2-1,1-2*(e.clientY-box.top)/box.height),camera)
 const hit=ray.intersectObject(parts.model,true).find(h=>{
  for(let node=h.object;node;node=node.parent)if(!node.visible)return false
  return true
 })
 return hit?.object.parent.userData.slot??(settings.inside?hit?.object.parent.name:null)
}
