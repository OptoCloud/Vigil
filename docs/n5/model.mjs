import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

// Six measured channels, then illustrative GPU and PSU speeds.
export const fanRPM=[716,726,616,561,2710,1134,1050,800]
export const radiansPerRPM=2*Math.PI/60
export function buildN5(){
 const rotors=[]
 const model=new T.Group(); model.name='Jonsbo N5'
 const pi=Math.PI,materials={},cache=new Map()
 function mat(name,color,metalness=.48,roughness=.45){
  return materials[name]=new T.MeshStandardMaterial({name,color,metalness,roughness})
 }
 const body=mat('Graphite anodized aluminium',0x424349),dark=mat('Powder coat',0x242529),black=mat('Recess',0x090a0d,.15),rubber=mat('Elastomer',0x161619,.05,.68),mesh=mat('Woven steel',0x4a4a4d),trim=mat('Brushed edge',0x84858a,.8),steel=mat('Steel',0x686a70,.76),fan=mat('Fan blade',0x26282e,.08),blue=mat('USB',0x175495,.05),walnut=mat('Walnut',0x985233,.02,.6)
 function group(name,parent=model,x=0,y=0,z=0){let g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g}
 function part(g,geo,m,x,y,z,rx=0,ry=0,rz=0){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o
 }
 function box(g,m,x,y,z,w,h,d,r=0){
  const key=[w,h,d,r].join()
  if(!cache.has(key))cache.set(key,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d))
  return part(g,cache.get(key),m,x,y,z)
 }
 const disk=(g,m,x,y,z,r,d,n=24)=>part(g,new T.CylinderGeometry(r,r,d,n),m,x,y,z,pi/2)
 // Keep the corner radius independent of sheet thickness.
 function outline(w,h,r,cy=0){
  const shape=new T.Shape(),a=w/2-r,b=h/2-r
  shape.absarc(a,cy+b,r,0,pi/2,false)
  shape.absarc(-a,cy+b,r,pi/2,pi,false)
  shape.absarc(-a,cy-b,r,pi,1.5*pi,false)
  shape.absarc(a,cy-b,r,1.5*pi,2*pi,false)
  shape.closePath()
  return shape
 }
 function plate(g,m,y,z,w,h,d,r,holes=[]){
  const edge=.45
  const shape=outline(w-2*edge,h-2*edge,r-edge)
  shape.holes.push(...holes)
  const geo=new T.ExtrudeGeometry(shape,{depth:d-2*edge,curveSegments:10,
   bevelThickness:edge,bevelSize:edge,bevelSegments:3})
  part(g,geo,m,0,y,z-d/2+edge)
 }
 function screw(g,x,y,z){disk(g,steel,x,y,z,2.6,1.4,12);disk(g,black,x,y,z+.8,1.35,.4,6)}
 const beige=mat('Noctua beige',0xe3cba8,.03),brown=mat('Noctua brown',0x723e31,.06)
 const white=mat('White print',0xfafafa,.05)
 function label(g,text,m,x,y,z,size){
  const glyph={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',I:'72227',L:'44447',O:'25552',R:'65655',S:'34216',T:'72222',Y:'55222'}
  const shapes=[]
  for(let i=0;i<text.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++){
   if(!(Number(glyph[text[i]][j])&(4>>k)))continue
   const u=(i*4+k-text.length*2)*size,v=(2-j)*size
   const shape=new T.Shape()
   shape.moveTo(u,v);shape.lineTo(u+size,v);shape.lineTo(u+size,v+size);shape.lineTo(u,v+size)
   shapes.push(shape)
  }
  return part(g,new T.ShapeGeometry(shapes),m,x,y,z)
 }
 function rotor(g,x,y,z,r,channel,noctua=false,direction=-1){
  if(noctua){
   const w=r*2.09
   box(g,beige,x,y,z+1,w,w,5,2)
   for(const dx of [-1,1])for(const dy of [-1,1]){
    const u=x+dx*r*.88,v=y+dy*r*.88
    box(g,brown,u,v,z+3,r*.31,r*.31,3,1)
    disk(g,black,u,v,z+5,r*.055,1,12)
   }
   part(g,new T.TorusGeometry(r*.97,r*.045,8,56),beige,x,y,z+4)
  }
  disk(g,black,x,y,z+2,r*.96,4,56)
  const pivot=group('Rotor '+rotors.length,model,x,y,z)
  rotors.push({pivot,parent:g,channel,direction})
  const shape=new T.Shape()
  shape.moveTo(.22*r,0)
  shape.bezierCurveTo(.46*r,-.17*r,.8*r,-.22*r,.91*r,-.05*r)
  shape.lineTo(.87*r,.24*r)
  shape.quadraticCurveTo(.58*r,.04*r,.24*r,.17*r)
  shape.closePath()
  const blade=new T.ExtrudeGeometry(shape,{depth:1.2,bevelEnabled:false,curveSegments:8})
  for(let i=0;i<9;i++){
   part(pivot,blade,noctua?brown:fan,0,0,4.4,0,0,i*2*pi/9)
  }
  disk(pivot,noctua?brown:rubber,0,0,6,r*.31,3,40)
  disk(pivot,noctua?brown:steel,0,0,7.5,r*.24,.5,32)
  return pivot
 }
 // A single bent sheet with concentric arcs. Bend radius estimated from
 // the front elevation. Both shells use the same cross-section.
 function wrap(height){
  const r=12,t=2.5,x=177.5-r
  const path=new T.Shape()
  path.moveTo(-177.5,-height)
  path.lineTo(-177.5,-r)
  path.absarc(-x,-r,r,pi,pi/2,true)
  path.lineTo(x,0)
  path.absarc(x,-r,r,pi/2,0,true)
  path.lineTo(177.5,-height)
  path.lineTo(177.5-t,-height)
  path.lineTo(177.5-t,-r)
  path.absarc(x,-r,r-t,0,pi/2,false)
  path.lineTo(-x,-t)
  path.absarc(-x,-r,r-t,pi/2,pi,false)
  path.lineTo(-177.5+t,-height)
  path.closePath()
  const geo=new T.ExtrudeGeometry(path,{depth:385.5,curveSegments:20,bevelEnabled:false})
  geo.translate(0,0,-191.5)
  // Blend the curved surfaces into the flats without rounding the cut edges.
  const {position,normal}=geo.attributes
  for(let i=0;i<position.count;i++){
   const u=position.getX(i),v=position.getY(i)
   if(Math.abs(normal.getZ(i))>.5||Math.abs(u)<x||v< -r)continue
   const n=new T.Vector3(u-Math.sign(u)*x,v+r,0).normalize()
   if(n.x*normal.getX(i)+n.y*normal.getY(i)<0)n.negate()
   normal.setXYZ(i,n.x,n.y,0)
  }
  return geo
 }
 // Millimetres. The front is +Z. Origin includes the 6 mm feet.
 const frame=group('Chassis')
 // Open upper compartment with a supporting lip for the removable lid.
 box(frame,body,0,-6,2,349,10,383,4)
 // Fixed side rails stop at the lower compartment seam.
 for(const x of [-175,175]){
  box(frame,dark,Math.sign(x)*165,27,2,16,4,377,1)
  box(frame,dark,Math.sign(x)*165,165,2,8,7,377,1)
 }
 const pcb=mat('PCB green',0x194833,.12),silver=mat('Pro4 aluminium',0xbec3c9,.65)
 const board=group('ASRock B550 Pro4')
 box(board,dark,0,6,-63,305,3,244,1)
 for(const x of [-145,0,145])for(const z of [-177,50])
  part(board,new T.CylinderGeometry(3,3,2,12),trim,x,9,z)
 box(board,silver,82,25,-161,127,34,43,2)
 for(let j=0;j<12;j++)box(board,steel,130,26,-120+j*7,22,30,4)
 for(const x of [-110,-65,-26])box(board,rubber,x,12,-127,9,10, 90)
 const cpu=group('AMD Ryzen 9 5950X')
 box(cpu,black,55,11,-90,54,7,54)
 box(cpu,silver,55,16,-90,40,4,40,1)
 const ram=group('64 GB ECC - 2 x 32 GB')
 for(let j=0;j<4;j++){
  const z=-6+j*11
  box(ram,black,76,12,z,140,8,7)
  if(j%2===0)continue
  box(ram,pcb,76,30,z,133,31,1.5)
  for(let k=0;k<9;k++)box(ram,rubber,18+k*14,31,z+1.5,11,18,2)
 }
 const cooler=group('CPU cooler - front and rear PWM')
 for(const x of [22,39,71,88])part(cooler,new T.CylinderGeometry(3,3, 30,12),trim,x,30,-90)
 for(let z of [-128,-84]){
  for(let i=0;i<15;i++)box(cooler,steel,55,99,z+i*2.6,110,114,1.4)
  box(cooler,dark,55,157,z+18,112,4,40,2)
  for(let x of [16,94])for(let offset of [9,28])
   part(cooler,new T.CylinderGeometry(3,3,3,16),trim,x,160,z+offset)
 }
 for(const z of [-133,-35]){
  box(cooler,black,55,98,z-3,116,116,5,2)
  rotor(cooler,55,98,z,56,z===-35?0:1,true)
 }
 const length=282,width=117
 const gpu=group('Gigabyte RTX 3060 Gaming OC',model,-13,72,-185+length/2)
 gpu.rotation.y=-pi/2
 plate(gpu,dark,0,2,length,width,4,7)
 box(gpu,black,0,0,15,length-4,width-8,23,2)
 for(let i=8;i<length-6;i+=4)box(gpu,steel,i-length/2,0,15,1,width-5,21)
 plate(gpu,body,0,29,length-2,width,8,8)
 // Faceted cheeks, end vents and an aluminium backplate.
 const graphite=mat('Faceted shroud',0x50525b,.35)
 for(const sign of [-1,1]){
  const x=sign*(length/2-2),y=sign*(width/2-2)
  const cheek=new T.Shape()
  cheek.moveTo(x-sign*8,y)
  cheek.quadraticCurveTo(x,y,x,y-sign*8)
  cheek.lineTo(x,y*.18)
  cheek.lineTo(x-sign*15,y*.72);cheek.lineTo(x-sign*57,y)
  cheek.closePath()
  part(gpu,new T.ExtrudeGeometry(cheek,{depth:2.4,bevelEnabled:false}),silver,0,0,33)
  for(let i=0;i<11;i++)box(gpu,rubber,sign*(length/2-1),i*8-40,16,2,4,17)
  for(let i=0;i<8;i++)disk(gpu,trim,-length/2+13+i*(length-26)/7,sign*(width/2-6),0,1.65,1,10)
 }
 for(let i=0;i<16;i++)box(gpu,black,length/2-26,-38+5*i,-.2,35,3,1)
 label(gpu,'GIGABYTE',white,-15,0,-.6,2.6).rotation.y=pi
 const count=3
 for(let i=0;i<count;i++){
  const x=length*((i+.5)/count-.5)
  const hub=rotor(gpu,x,0,33,42,6,false,i===1?1:-1)
  part(gpu,new T.TorusGeometry(41,1.3,8,64),rubber,x,0,37)
  label(hub,'GIGABYTE',black,0,0,8,.53)
 }
 for(const sign of [-1,1]){
  box(gpu,silver,sign*length*.29,sign*(width/2-7),34,length*.33,6,3,1).rotation.z=-.08
 }
 label(gpu,'GIGABYTE',white,0,width/2-8,35,1.65)
 box(gpu,dark,-40,width/2-1,17,107,3,23,1)
 label(gpu,'GIGABYTE',white,-40,width/2+1,17,2.2).rotation.x=-pi/2
 box(gpu,black,62,width/2,15,22,6,12)
 for(let i=0;i<8;i++)box(gpu,steel,54+5*(i%4),width/2+3,12+5*(i>>2),3,1,3)
 const hba=group('LSI SAS3008 IT mode',model,-111,51,-97)
 hba.rotation.y=-pi/2
 box(hba,pcb,0,0,0,167,73,2)
 for(let i=0;i<14;i++)box(hba,steel,-29+4*i,0,6,2,54,10)
 for(const y of [-18,18])box(hba,trim,65,y,7,35,17,13,1)
 const bracket=group('LSI cooling - ABS mount',model,-124,51,-97)
 bracket.rotation.y=-pi/2
 box(bracket,dark,0,0,0,60,60,4,2)
 rotor(bracket,0,0,3,27,4,true)
 for(const x of [-26,26])for(const y of [-26,26])screw(bracket,x,y,4)
 for(let i=0;i<2;i++){
  const ssd=group('Samsung 870 EVO 500 GB - ATA '+(i+1),model,-161,105,-72+i*111)
  ssd.rotation.y=-pi/2
  box(ssd,black,0,0,0,100,70,7,2)
  box(ssd,steel,0,0,3.7,29,5,.6)
  box(ssd,body,0,-17,3.7,9,9,.6)
  for(const x of [-44,44])for(const y of [-29,29])screw(ssd,x,y,4)
 }
 part(group('Curved lower shell'),wrap(197.8),body,0,-169,2,0,0,pi)
 const psu=group('Corsair ATX power supply')
 box(psu,dark,-119,-84,-105,86,149,158,3)
 const psuFan=group('Power supply intake',model,-162,-84,-105)
 psuFan.rotation.y=-pi/2
 rotor(psuFan,0,0,0,57,7)
 for(let r=14;r<60;r+=5)part(psuFan,new T.TorusGeometry(r,.8,6,48),dark,0,0,9)
 for(let a of [-1,1])box(psuFan,black,0,0,10,121,3,2).rotation.z=a*pi/4
 disk(psuFan,dark,0,0,11,15,2)
 label(psuFan,'CORSAIR',white,0,0,12.2,.82)
 for(const z of [-121,-23,30,141]){
  box(frame,body,-164,97,z,5,134,6)
 }
 for(const y of [66,144])box(frame,body,-165,y,-17,4,7,217)
 box(frame,black,0,-83,36,338,154,2)
 for(let i=0;i<8;i++){
  const x=-43+i*28
  for(const y of [-136,-28])box(frame,dark,x,y,117,27,5,158)
  box(frame,steel,x,-75,40,6,36,5)
  for(const side of [-1,1])box(frame,rubber,x+side*13.55,-82,115,1.2,101,155)
 }
 for(let i=0;i<4;i++){
  const y=-28-36*i
  box(frame,dark,-114,y-16,117,107,4,158)
  box(frame,steel,-110,y,40,40,6,4)
 }
 for(let x of [-139,139])for(let z of [-160,160]){
  part(frame,new T.CylinderGeometry(17,16,4,32),trim,x,-171,z)
  part(frame,new T.CylinderGeometry(15,15,2,32),rubber,x,-174,z)
 }
 const panels=[],fasteners=[]
 for(let side of [-1,1]){
  let wall=group(side===-1?'Left air intake':'Right air intake',model,side*177.5,0,0)
  panels.push(wall)
  wall.rotation.y=side*pi/2
  const lower=side===-1?group('Fixed lower intake',model,-177.5,0,0):null
  if(lower)lower.rotation.y=-pi/2
  const screws=group('Shell screws '+side,model,side*177.5,0,0)
  screws.rotation.y=side*pi/2
  fasteners.push(screws)
  for(let i=0;i<36;i++)for(let j=0;j<2;j++){
   let x=-156+i*9
   box(wall,black,x,72+j*57,.15,4.8,51,.8,.39)
   box(wall,steel,x+2.5,72+j*57,.16,.5,49,.6)
   if(side===-1&&i<17)box(lower,black,x,-103+j*57,.15,4.8,50,.8,.38)
  }
  box(wall,dark,0,29,.1,376,1,.4)
  for(let x of [-181,0,181])screw(screws,x,34,0)
 }
 const lid=group('Removable top cover',model,0,175,2);lid.rotation.x=-pi/2
 part(lid,wrap(146),body,0,0,0,pi/2)
 for(const x of [-154,154])box(lid,dark,x,0,-6.5,3,354,8,1)
 for(let i=0;i<43;i++)for(let j=0;j<43;j++)
  disk(lid,black,(i-21)*6,(j-21)*5.2+(i%2)*2.6,.05,1.72,.22,8)
 const fascia=group('Front bezel')
 plate(fascia,dark,3,192,349,338,6,10,[outline(338,154,6,-86)])
 plate(fascia,black,96,195.5,339,145,1.2,6)
 // Front fan openings and grille have distinct depth layers.
 for(let x of [-78,78]){
  const intake=group(x<0?'GPU and LSI intake':'CPU intake')
  box(intake,dark,x,96,178,138,138,24,3)
  rotor(intake,x,96,192,65,x<0?3:2,true)
 }
 for(let i=-42;i<=42;i++)box(fascia,mesh,i*4,96,200,1.12,145,1.4)
 for(let i=-18;i<=18;i++)box(fascia,mesh,0,96+i*4,200.5,337,1.05,1)
 box(fascia,body,0,9,197,341,26,7,1.3)
 disk(fascia,trim,-19,9,200.6,6.2,1.6,40);disk(fascia,dark,-19,9,201.1,4.95,.8,40)
 box(fascia,trim,-19,11,201.4,.9,4,.2)
 box(fascia,trim,16,9,200.6,15,6,.9);box(fascia,black,16,9,201,14,5,.5);box(fascia,blue,16,8,201.3,12,1.9,.3)
 disk(fascia,trim,39,9,201,3.4,.7);disk(fascia,black,39,9,201.4,2.6,.2)
 box(fascia,steel,59,9,200.6,10,4.5,1.3,.6);box(fascia,black,59,9,201.2,8.6,3.3,.6,.29)
 for(let x=0;x<8;x++)for(let y of [6,12])disk(fascia,black,88+x*9,y,200.8,1.4,.65,12)
 for(const y of [-148,-17])box(fascia,black,55,y,110,224,19,170)
 for(let x of [-169,-59,169])box(fascia,body,x,-83,197,3,156,4)
 const bays=[]
 for(let i=0;i<12;i++){
  const left=i>=8,x=left?-114:-43+(i*28),y=left?-28-(i-8)*36:-82
  const g=group('Bay '+(left?'4-':'8-')+(i%8+1),model,x,y,197);bays.push(g)
  if(left)g.rotation.z=-pi/2
  // Individual HDD housing, steel lid, edge rails and pull strap.
  box(g,dark,0,0,-74,25.4,101.6,147,1.8)
  box(g,steel,-12.6,0,-74,.8,97,141,.35)
  const platter=disk(g,trim,-13,0,-90,43,.5,48);platter.rotation.set(0,0,pi/2)
  const spindle=disk(g,dark,-13.3,0,-90,10,.4,24);spindle.rotation.set(0,0,pi/2)
  for(const y of [-44,44])for(const z of [-137,-74,-15]){
   const fastener=disk(g,black,-13.3,y,z,2.4,.4,12);fastener.rotation.set(0,0,pi/2)
  }
  box(g,rubber,0,0,-1,25,102,3,1)
  for(let sign of [-1,1]){
   box(g,body,0,sign*48,0,24,7,3,1)
   screw(g,0,sign*47,1.5)
   box(g,steel,sign*11,0,.4,1,80,1)
   box(g,black,0,sign*29,1,15,10,2,.8)
  }
  box(g,trim,0,0,1,6,50,1)
  box(g,rubber,0,0,2,5,48,1)
  for(let y=-15;y<=15;y+=3)box(g,dark,0,y,2.6,5,.8,.25)
  disk(g,black,0,37,1.7,3.7,1.5)
  const led=mat('Indicator '+i,0x62c9a0,.05)
  led.emissive.setHex(0x287d52)
  disk(g,led,0,37,2.6,2.3,1)
 }
 const door=group('Removable walnut grille')
 plate(door,dark,-83,198.7,341,154,5,7,[outline(332,146,4)])
 for(let x of [-120,0,120])box(door,black,x,-83,197,4,151,2)
 let seed=114;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const grain=[0x693b28,0xa65e3b,0xb66a44,0x84422a].map((v,i)=>mat('Walnut grain '+i,v,.01,.65))
 for(let j=0;j<8;j++){
  const y=-146+j*18
  box(door,walnut,0,y,197.5,330,10,8,.65)
  for(let k=0;k<64;k++){
   const len=8+rand()*85
   box(door,grain[k%4],(rand()-.5)*(327-len),y+(rand()-.5)*8,201.51,len,.08+rand()*.24,.04).rotation.z=(rand()-.5)*.009
  }
 }
 const rear=group('Rear IO and cooling',model,0,0,-188);rear.rotation.y=pi
 plate(rear,body,3,-.5,349,338,3,10)
 for(const [x,y] of [[-73,104],[-113,-91],[2,-91]]){
  if(y>0)box(rear,black,x,y,2,113,113,1)
  if(y<0){
   rotor(rear,x,y,1,54,5,true,1)
   box(rear,dark,x,y,-14,113,113,24,2)
  }
  for(let i=-6;i<=6;i++)for(let sign of [-1,1])box(rear,body,x+i*8.5,y+sign*29,11,4,55,2)
  for(let a of [-51,51])for(let b of [-51,51])screw(rear,x+a,y+b,5)
 }
 // ASRock B550 Pro4 rear I/O, viewed from outside.
 const io=group('ASRock B550 Pro4 rear IO',model,76,20,-190)
 io.rotation.y=pi
 box(io,silver,0,0,0,158,44,2,1)
 function port(x,y,w,h){
  box(io,trim,x,y,2,w+2,h+2,3,.7)
  box(io,black,x,y,3.6,w,h,1,.45)
 }
 for(const [x,y] of [[-70,-13],[-70,-4],[31,-4],[51,-13],[51,-4]]){
  port(x,y,13,6)
  box(io,blue,x,y-.9,4.4,11,2,1)
 }
 disk(io,steel,-70,8,3,7,3)
 disk(io,mat('PS2',0x62958d),-70,8,5,5.5,1)
 for(let i=0;i<6;i++)disk(io,black,-70+3*Math.cos(i*pi/3),8+3*Math.sin(i*pi/3),5.7,.7,.6,8)
 port(-39,9,19,9)
 for(let i=0;i<15;i++)disk(io,trim,-45+3*(i%5),6.5+2.5*Math.floor(i/5),4.3,.6,.5,8)
 for(const x of [-52,-26])disk(io,steel,x,9,4,2.5,4,6)
 port(-39,-4,17,7);port(-29,-14,14,5)
 for(const y of [-10,9])disk(io,trim,-7,y,1.6,4,1)
 port(31,-14,10,4);port(51,9,15,13)
 for(let i=0;i<8;i++)box(io,walnut,45.75+i*1.5,5,4.3,.75,3,.6)
 for(const [y,c] of [[12,0x55a5ef],[0,0x9ac857],[-12,0xf28098]]){
  disk(io,mat('Audio '+y,c,.08),71,y,3,4.5,4)
  disk(io,black,71,y,5.1,2.5,.6)
 }
 box(rear,steel,27,50,3,38,108,3)
 for(let i=0;i<4;i++){
  const y=16+i*22
  box(rear,black,18,y,5,7,16,2,1)
  box(rear,trim,18,y,6.2,2,i%2?11:14,1)
 }
 for(let i=0;i<12;i++)for(let j=0;j<3;j++)disk(rear,black,27+j*7,10+7.2*i+(j%2)*3.6,5,3.5,1,6)
 for(let i=2;i<8;i++){
  let x=17+i*19.7
  box(rear,black,x,50,2,17.5,106,3)
  for(let y=6;y<98;y+=5)box(rear,body,x,y,4,16,2,1)
  screw(rear,x,108,4)
 }
 for(let i=0;i<18;i++)box(rear,black,10+i*9,135,2,5,26,2)
 box(rear,dark,118,-86,3,91,142,5,2)
 for(let i=0;i<18;i++)for(let j=0;j<11;j++){
  const y=-144+i*6+(j%2)*3
  if(y< -87||y> -50)disk(rear,black,83+j*7,y,6,3.25,1,6)
 }
 box(rear,black,107,-65,8,38,25,6,2)
 for(let x of [97,107,117])box(rear,trim,x,-65,12,2,8,2)
 box(rear,black,141,-65,8,16,24,5,1)
 box(rear,body,141,-65,11,12,18,3).rotation.x=.21
 label(rear,'CORSAIR',white,118,-83,7,.95)
 for(let x of [-160,160])for(let y of [-153,155,-12])screw(rear,x,y,3)
 // Bake geometry per movable part and material to limit the number of draw calls.
 for(const g of model.children){
  const buckets=new Map()
  for(const o of g.children){
   o.updateMatrix()
   const geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   geom.applyMatrix4(o.matrix)
   if(!buckets.has(o.material))buckets.set(o.material,[])
   buckets.get(o.material).push(geom)
  }
  g.clear()
  for(const [m,geos] of buckets){
   const merged=mergeGeometries(geos)
   merged.deleteAttribute('uv')
   const geometry=mergeVertices(merged)
   const indices=geometry.index.array,valid=[]
   for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(a!==b&&b!==c&&a!==c)valid.push(a,b,c)
   }
   geometry.setIndex(valid)
   const o=new T.Mesh(geometry,m)
   o.name=g.name+' / '+m.name
   g.add(o)
  }
 }
 model.updateMatrixWorld(true)
 for(const panel of panels)lid.attach(panel)
 for(const {pivot,parent} of rotors)parent.add(pivot)
 return {model,bays,door,lid,fasteners,rotors}
}
