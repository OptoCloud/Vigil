// Missing counters cannot be inferred from a pool verdict.
const inventoryCSS=`<style>
.inv{min-width:0;display:grid;gap:24px;grid-template-columns:minmax(0,1fr);font-variant-numeric:tabular-nums}
.inv .scroll{overflow-x:auto;max-width:100%}
.inv table{border-collapse:collapse;width:100%;white-space:nowrap;font-size:14px}
.inv th,.inv td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--edge);font-weight:400}
.inv th{color:var(--sub);font-size:12px}
.inv th:first-child,.inv td:first-child{padding-left:0}
.inv th:last-child,.inv td:last-child{padding-right:0}
.inv table .number{text-align:right}
.inv table button{border:0;background:none;padding:0;color:inherit;font:inherit}
.inv td button{font-weight:600;text-decoration:underline;text-decoration-color:var(--edge);text-underline-offset:4px}
.inv tr:hover td{background:color-mix(in srgb,var(--fg) 4%,transparent)}
.inv .scale{display:flex;align-items:center;gap:10px;justify-content:end}
.inv .scale .track{width:64px;margin:0;height:5px}
.inv .figures{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;padding:18px 0;border-block:1px solid var(--edge)}
.inv .figures strong{display:block;font-size:clamp(22px,2.4vw,34px);font-weight:500;letter-spacing:-.04em;margin-top:4px}
.inv .poolHead{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.inv .poolHead .track{flex:1;min-width:60px;margin:0;height:6px}
.inv .poolHead h3{margin:0}
.inv .poolHead small{margin-left:auto}
.inv details{margin-top:12px}
.inv summary{color:var(--sub);cursor:pointer;font-size:13px}
.inv .allocation{padding:12px 0;display:grid;gap:6px}
.inv .allocation .track{height:7px;margin:0}
.inv .allocation .track i{background:var(--blue)}
@media(max-width:660px){.inv .figures{grid-template-columns:repeat(2,1fr)}.inv .poolHead small{width:100%}.inv th,.inv td{padding:10px 8px}.inv .scale .track{display:none}}
</style>`
const inventoryWrap=html=>inventoryCSS+'<div class="inv modules">'+html+'</div>'
const inventoryIndices=()=>Array.from({length:14},(_,i)=>i)
const inventoryNumber=n=>n==null?'—':n.toLocaleString('en-US')
const inventoryMissing=i=>i===8&&s===15
const inventoryTemp=i=>i===4&&s===12?null:drive(i)?.[2]
function inventoryHealth(i){
 if(!drive(i))return tag('Absent','muted')
 if(inventoryMissing(i))return tag('Unknown','muted')
 return i===8&&is(16,17,18)?smart(i):tag('Passed')
}
function inventoryZfs(i){
 if(is(24,25,55))return tag('Unknown','muted')
 if(!drive(i))return tag('Missing','bad')
 if(i===4&&is(7,20,22))return tag('Degraded','warn')
 if(i===10&&s===52)return tag('Unavailable','bad')
 if(i===9&&s===22)return tag('In use','warn')
 return tag(i===9||i===10?'Available':'Online')
}
const inventoryLink=(i,text)=>'<button onclick="pick('+i+')">'+text+'</button>'
const inventoryIdentity=i=>inventoryLink(i,'…'+drive(i)[1])
const inventoryThermometer=i=>{
 const t=inventoryTemp(i)
 return t==null?'—':'<div class="scale">'+t+' °C'+bar(Math.min(100,Math.max(3,(t-20)*2.5)))+'</div>'
}
function inventoryTable(headings,rows){
 return '<div class="scroll" tabindex="0" role="region" aria-label="Drive table"><table><thead><tr>'+headings.map(([name,numeric])=>'<th scope="col" class="'+(numeric?'number':'')+'">'+name+'</th>').join('')+'</tr></thead><tbody>'+rows.map(cells=>'<tr>'+cells.map((value,j)=>'<td class="'+(headings[j][1]?'number':'')+'">'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
let inventoryBay=false,inventorySortKey='location',inventoryDescending=false
function inventorySort(key){
 inventoryDescending=key===inventorySortKey?!inventoryDescending:key!=='location'
 inventorySortKey=key
 render()
}
function inventoryDrives(){
 const ids=inventoryIndices().filter(i=>drive(i))
 const controls=['By drive','By bay'].map((text,i)=>'<button aria-pressed="'+(inventoryBay===!!i)+'" onclick="inventoryBay='+!!i+';render()">'+text+'</button>').join('')
 const heading=(key,title)=>'<button onclick="inventorySort(&#39;'+key+'&#39;)">'+title+(key===inventorySortKey?(inventoryDescending?' ↓':' ↑'):' ↕')+'</button>'
 const names=[['Drive'],[heading('location','Bay')],[heading('temperature','Temperature'),true],['SMART'],['ZFS'],[heading('reallocated','Reallocated'),true],['Pending',true],[heading('hours','Hours'),true],['Model']]
 if(inventoryBay)names.unshift(names.splice(1,1)[0])
 const indices=inventoryBay?inventoryIndices():ids
 function value(i){
  if(inventorySortKey==='location')return i
  if(inventorySortKey==='temperature')return inventoryTemp(i)
  return inventoryMissing(i)?null:drive(i)?.[inventorySortKey==='hours'?3:4]
 }
 indices.sort((a,b)=>{
  const x=value(a),y=value(b)
  if(x==null||y==null)return Number(x==null)-Number(y==null)
  return (inventoryDescending?-1:1)*(x-y)
 })
 const rows=indices.map(i=>{
  const d=drive(i),loc=locationOf(i)
  if(!d)return [loc,i===8&&s===19?inventoryLink(i,'Last known'):'Empty','—','—','—','—','—','—','—']
  const unavailable=inventoryMissing(i)
  const count=n=>unavailable?'—':n?tag(inventoryNumber(n),'warn'):inventoryNumber(n)
  const identity=inventoryIdentity(i)
  return [...(inventoryBay?[loc,identity]:[identity,loc]),inventoryThermometer(i),inventoryHealth(i),
   is(24,25,55)?inventoryZfs(i):poolOf(i)+' · '+inventoryZfs(i),count(d[4]),count(i===8&&s===18?2:d[5]),unavailable?'—':inventoryNumber(d[3]),modelOf(d)]
 })
 return inventoryWrap('<section><div class="row"><h3>'+ids.length+' drives · '+(14-ids.length)+' vacant</h3><div class="tags">'+controls+'</div></div>'+inventoryTable(names,rows)+'</section>')
}
function inventoryDetail(){
 const i=selected,d=drive(i)
 if(!d)return inventoryWrap(panel('Drive absent',i===8?'Last known WWN …e40598 · 1,048 reallocated sectors.':'This bay is empty.',go(1,'Drives')))
 const unknown=inventoryMissing(i),stat=n=>unknown?'—':inventoryNumber(n)
 const title='<div class="row"><h3>'+modelOf(d)+' · …'+d[1]+'</h3><div class="buttons">'+go(1,'Drives')+(i<12?'<button onclick="locate('+i+')">Locate in 3D</button>':'')+'</div></div>'
 const health=panel('Health',row('SMART',unknown?'Unknown':i===8&&s===16?tag('Failed','bad'):tag('Passed'))+
  row('Self-test',unknown?'Unknown':i===8&&s===17?tag('Failed','bad'):tag('Passed'))+
  row('Reallocated sectors',!unknown&&d[4]?tag(stat(d[4]),'warn'):stat(d[4]))+row('Pending sectors',i===8&&s===18?tag('2','warn'):stat(d[5]))+row('Power-on hours',stat(d[3])))
 const placement=panel('ZFS',row('Location',locationOf(i))+row('Pool',poolOf(i))+row('State',inventoryZfs(i))+row('Temperature',inventoryThermometer(i)),go(2,'Storage'))
 return inventoryWrap(title+grid(health,placement)+ioPlots(d[1])+panel('SMART changes',s===53?tag('Could not load SMART history.','warn'):'<small>Only the latest SMART record is included in this capture.</small>'))
}
function inventoryStorage(){
 if(is(24,25,55))return inventoryWrap(panel('ZFS',cases[s][2]))
 const pools=[
  ['void','RAIDZ2 · 8 members',45.4,[0,1,2,3,4,5,6,7,9,10]],
  ['rpool','Mirror',52.7,[12,13]],
  ['scratch','Single disk',.00005,[8]]
 ]
 const sections=pools.map(([name,layout,fill,ids],k)=>{
  const status=k===0&&is(7,20,22)?tag('Degraded','warn'):k===0&&s===23?tag('2 permanent errors','bad'):k===2&&s===19?tag('Unavailable','bad'):tag('Online')
  const rows=ids.map(i=>{
   const d=drive(i)
   return [i===9||i===10?'Spare':'Member',locationOf(i),d?inventoryIdentity(i):'—',inventoryZfs(i),d?inventoryHealth(i):'—',inventoryThermometer(i)]
  })
  const scan=k===0?(is(21,22)?row(s===21?'Scrub in progress':'Resilver in progress','36%')+bar(36):'')+'<small>Last scrub · 13 Dec 04:33 UTC　 '+(is(13,22,52)?'1 spare available':'2 spares available')+'</small>':''
  const header='<div class="poolHead"><h3>'+name+'</h3>'+status+'<small>'+layout+'</small>'+bar(fill)+'<b>'+(fill<.1?'&lt;0.1':fill)+'% used</b></div>'
  return '<section>'+header+scan+'<details open><summary>Devices · '+ids.filter(i=>drive(i)).length+' reporting</summary>'+inventoryTable([['Role'],['Bay'],['Drive'],['ZFS'],['SMART'],['Temperature',true]],rows)+'</details></section>'
 }).join('')
 return inventoryWrap(poolPlots()+'<small>Raw allocation includes parity.</small>'+sections)
}
function inventorySystem(){
 if(s===31)return inventoryWrap(panel('Host metrics','Host reporting unavailable. '+go(3,'Temperature sensors')))
 const reboot=s===54
 const metrics=[['Uptime',reboot?'24 s':'15d 1h'],['CPU busy',reboot?'—':'0.7%'],['Memory used','40.1 GiB'],['Load · 1 min','0.22']]
 const top='<div class="figures">'+metrics.map(([label,value])=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>').join('')+'</div>'
 const memory=panel('Memory',[['Used',40.1],['ZFS ARC',20],['Cached',15.5]].map(([key,val])=>'<div class="allocation"><div class="row">'+key+'<b>'+val.toFixed(1)+' GiB</b></div>'+bar(val/62.7*100)+'</div>').join('')+'<small>Each bar uses 62.7 GiB as its scale. ARC and cache can overlap other figures.</small>')
 const cpu=panel('CPU',row('Logical CPUs','32')+row('Busy',reboot?'—':'0.7%')+row('I/O wait',reboot?'—':'0.16%')+row('Load average · 1 min','0.22'))
 const pressure=panel('I/O pressure',row('Time stalled',reboot?'—':s===32?tag('38%','warn'):'3.86%')+(reboot?'<small>Waiting for a second sample after reboot.</small>':bar(s===32?38:3.86)+'<small>Share of time tasks waited for I/O.</small>'))
 return inventoryWrap(top+hostPlots()+grid(cpu,pressure)+memory)
}
