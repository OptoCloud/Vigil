import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {buildN5,fanRPM,radiansPerRPM} from './model.mjs'
window.n5RPM=fanRPM
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let onScreen=false
const viewport=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.target===stage)onScreen=entry.isIntersecting
 schedule()
})
document.addEventListener('visibilitychange',schedule)
motion.addEventListener('change',schedule)
let scene,camera,renderer,parts,observer,stage,ray=new T.Raycaster()
function init(){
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
 parts=buildN5()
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
function spinning(){
 return onScreen&&!document.hidden&&!motion.matches&&!settings.paused&&settings.focus!=='io'&&settings.rpm.some(Boolean)
}
function schedule(){
 if(!stage?.isConnected||animation)return
 if(extension!==Number(settings.explode)||spinning()){
  lastTime=performance.now()
  animation=requestAnimationFrame(move)
 }
}
function move(now){
 animation=null
 if(!stage?.isConnected)return
 const target=settings.explode?1:0
 const elapsed=Math.max(0,now-lastTime)
 const step=motion.matches?1:Math.min(1,elapsed/720)
 if(spinning()){
  for(const {pivot,channel,direction} of parts.rotors){
   const rpm=settings.rpm[channel]??0
   pivot.rotation.z+=direction*rpm*radiansPerRPM*elapsed/1000
  }
 }else if(extension===target)return
 lastTime=now
 extension+=Math.max(-step,Math.min(step,target-extension))
 paint()
 if(extension!==target||spinning())animation=requestAnimationFrame(move)
}
// Project local tray coordinates after camera and shell transforms. Labels
// stay in screen space, so they remain legible while orbiting and zooming.
let lastProjection=''
function annotate(w,h,t){
 const {markers,yaw,pitch,zoom,order}=settings
 const svg=stage.querySelector('.pins')
 if(!svg)return
 const key=[w,h,t,yaw,pitch,zoom].join()
 if(lastProjection===key)return
 lastProjection=key
 const project=p=>{
  p.project(camera)
  return [(1+p.x)*w/2,(1-p.y)*h/2]
 }
 svg.replaceChildren()
 const marker=markers[0]
 if(!marker)return
 const {slot,point,text,tone}=marker
 const tray=slot==null?null:parts.bays[order.indexOf(slot)]
 if(tray&&Math.cos(yaw*Math.PI/180)<.18)return
 const [x,y]=project(tray?tray.localToWorld(new T.Vector3(0,0,5)):new T.Vector3(...point))
 if(x<0||x>w||y<0||y>h)return
 function draw(name,attrs,value){
  const node=document.createElementNS('http://www.w3.org/2000/svg',name)
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
  if(value)node.textContent=value
  svg.append(node)
 }
 const width=Math.min(w-10,18+text.length*7.3)
 const left=Math.max(5,Math.min(w-width-5,x-width/2))
 const top=y<44?y+12:y-38
 const color=tone||'#ffcf88'
 draw('circle',{cx:x,cy:y,r:4,fill:color,stroke:'#151819'})
 draw('rect',{x:left,y:top,width,height:26,rx:6,fill:'#151819',stroke:color})
 draw('text',{x:left+width/2,y:top+17,fill:color,'text-anchor':'middle','font-size':12,'font-family':'monospace'},text)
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
  g.position.z=197+(settings.cover||settings.guide?0:105*t+(selected?26+22*t:0))
 }
 const [x,y,z,radius]=settings.focus==='gpu'?[-33,72,-44,590]:
  settings.focus==='psu'?[-119,-84,-105,490]:
  settings.focus==='io'?[76,20,-190,335]:[0,settings.inside?68:124*t,0,settings.inside?1020:1150+560*t]
 const a=-yaw*Math.PI/180,b=-pitch*Math.PI/180,r=radius/Math.min(1,camera.aspect)/zoom
 camera.position.set(x+Math.sin(a)*Math.cos(b)*r,y+Math.sin(b)*r,z+Math.cos(a)*Math.cos(b)*r)
 camera.lookAt(x,y,z)
 renderer.render(scene,camera)
 annotate(w,h,t)
}
window.updateN5=(el,opts)=>{
 if(!renderer)init()
 if(stage!==el){
  observer.disconnect();stage=el;stage.prepend(renderer.domElement);observer.observe(el)
  viewport.disconnect();onScreen=false;viewport.observe(el)
 }
 settings=opts
 lastProjection=''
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
    o.material.emissive.setHex(d.highlight??(opts.selected===i?0x105378:0))
   }
  }
 })
 const target=opts.explode?1:0
 if(opts.cover||motion.matches)extension=target
 schedule()
 paint()
}
window.pickN5=e=>{
 const box=renderer.domElement.getBoundingClientRect()
 ray.setFromCamera(new T.Vector2((e.clientX-box.left)/box.width*2-1,1-2*(e.clientY-box.top)/box.height),camera)
 const hit=ray.intersectObject(parts.model,true).find(h=>{
  for(let node=h.object;node;node=node.parent)if(!node.visible)return false
  return true
 })
 const parent=hit?.object.parent
 return parent?.userData.slot??(settings.inside?(parent?.name.startsWith('Rotor ')?parent.parent.name:parent?.name):null)
}
