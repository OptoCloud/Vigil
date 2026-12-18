const zoneNames=['CPU','GPU','SAS controller','Hottest drive','Board','Memory']
const zoneParts=['Ryzen 9 5950X','RTX 3060 Gaming OC','LSI SAS3008','', 'ASRock B550 Pro4','ECC · hottest DIMM']
let zone=-1,minutes=60
function zoneList(){
 const values=thermalValues()
 return '<div class="zones">'+zoneNames.map((name,i)=>{
  const trace=is(8,9)?'<small>No history</small>':'<svg aria-hidden="true" viewBox="0 0 500 100" preserveAspectRatio="none">'+plot(i).replace(colors[i],'currentColor')+'</svg>'
  return '<button class="reading" aria-pressed="'+(zone===i)+'" onclick="zone=zone==='+i+'?-1:'+i+';render()"><div><b>'+name+'</b><small>'+(zoneParts[i]||locationOf(s===12?2:4))+'</small></div>'+trace+'<output class="'+(values[i]>=65?'bad':'')+'">'+values[i]+(values[i]==='—'?'':'<span>°C</span>')+'</output></button>'
 }).join('')+'</div>'
}
function thermalChart(){
 const duration=s===10?30:minutes,end=s===10?.5:1,start=end-duration/60
 const stamp=x=>new Date(Date.UTC(2026,11,17,19,22+x*60)).toISOString().slice(11,16)
 const buttons=s===10?'Earlier window':[15,30,60].map(m=>'<button aria-pressed="'+(minutes===m)+'" onclick="minutes='+m+';render()">'+m+'m</button>').join('')
 const title='<div class="row"><h3>'+(zone<0?'Temperatures':zoneNames[zone])+' · °C</h3><div class="buttons">'+buttons+'</div></div>'
 if(is(8,9))return title+'<p class="emptyPlot">'+cases[s][2]+'</p>'
 const h={start:readings['1h'].start+Math.round(start*3600000),step:10000,count:duration*6}
 const sensors=['cpu','gpu','hba','drives:max','board','memory:max'].map((key,i)=>({
  label:zoneNames[i],points:chartValues('temperatures.'+key,'1h').slice(Math.round(start*360),Math.round(end*360))
 }))
 const visible=sensors.filter((_,i)=>zone<0||zone===i)
 const traces=sensors.map(({points},i)=>zone<0||zone===i?points.flatMap((v,j)=>v==null?[]:[[j,v]]):[])
 const v=traces.flat().map(p=>p[1])
 if(!v.length)return title+'<p>No samples</p>'
 const lo=Math.floor((Math.min(...v)-1)/5)*5,hi=lo+Math.ceil((Math.max(...v)+1-lo)/4)*4
 const lines=traces.map((a,i)=>{
  let prev=-1
  let path=''
  for(const [j,y] of a){
   const split=j!==prev+1
   if(split&&prev>=0)path+='H'+(prev+1)*500/h.count
   path+=(!path||split?'M':'L')+(j*500/h.count).toFixed(2)+' '+(100*(hi-y)/(hi-lo)).toFixed(2)
   prev=j
  }
  if(prev>=0)path+='H'+(prev+1)*500/h.count
  return path?'<path d="'+path+'" stroke="'+(zone<0?colors[i]:'var(--ink)')+'" fill="none" stroke-width="1.8" vector-effect="non-scaling-stroke"/>':''
 }).join('')
 const legend=zoneNames.map((n,i)=>'<button aria-pressed="'+(zone===i)+'" onclick="zone=zone==='+i+'?-1:'+i+';render()"><i style="background:'+(zone===i?'var(--ink)':colors[i])+'"></i>'+n+'</button>').join('')
 return title+'<div class="plotArea">'+gapBands(visible,h)+'<output class="gapNote"></output>'+[0,1,2,3,4].map(k=>'<small style="top:'+25*k+'%">'+(hi-k*(hi-lo)/4)+'</small>').join('')+'<svg viewBox="0 0 500 100" preserveAspectRatio="none" role="img" aria-label="Captured temperature history in Celsius">'+lines+'</svg></div><div class="row timeline">'+[start,(start+end)/2,end].map(x=>'<small>'+stamp(x)+'</small>').join('')+'</div><div class="legend">'+legend+'</div>'
}
function coolingDesk(){
 return '<div class="workbench"><section><div class="row"><h3>'+(stale()?'Last known':'Sensor readings')+'</h3><small>Choose a sensor to isolate</small></div>'+zoneList()+'</section><section>'+thermalChart()+'</section></div>'
}
function coolingStudy(){
 const speeds=fanSpeeds()
 const channels=['CPU cooler · front','CPU cooler · rear','CPU intake','GPU / LSI intake','LSI cooling','Drive cage']
 const rows=channels.map((name,i)=>{
  const missing=s===56&&i===5,r=speeds[i],pct=[42,42,38,44,49,61][i]
  const status=missing?'Not reported':r===0?'Stalled':r==null?'No tachometer':i===1&&is(28,29)?s===28?'Auto':'Mode unknown':stale()||s===6?'Last known':'Reporting'
  return '<div class="channel item"><b>'+name+'</b><span class="'+(r===0?'bad':status==='Reporting'?'muted':'warn')+'">'+status+'</span><div>'+(missing?'—':bar(pct)+pct+'%')+'</div><strong>'+(r==null?'—':r.toLocaleString('en-US'))+'</strong></div>'
 }).join('')
 return coolingDesk()+'<div class="below"><div class="row"><h3>Fan channels</h3>'+go(9,'Inspect N5')+'</div>'+(s===57?'<p>No channels reported.</p>':'<div class="channel"><small>Location</small><small>Condition</small><small>Duty</small><small>RPM</small></div>'+rows)+'</div>'
}
function overviewStudy(){
 const count=data.drives.filter(([n])=>drive(n-1)).length
 const title='<div class="machineTitle snapshotTitle"><div><h2>Orion</h2><p>Jonsbo N5 · '+count+' drives · 64 GB ECC</p></div><div>'+(s?'':'<strong>'+tag('No active alerts')+'</strong>')+'<time>17 Dec 2026 · 20:22 UTC</time></div></div>'
 const stats=[['Uptime',s===31?'—':s===54?'24 s':'15d 1h',4],['CPU busy',is(31,54)?'—':'0.7%',4],['Memory used',s===31?'—':'64%',4],['Fullest pool',is(24,25,55)?'—':'52.7%',2]]
 const strip='<div class="hostStrip">'+stats.map(([name,value,n])=>'<button onclick="goto('+n+')">'+name+'<b>'+value+'</b></button>').join('')+'</div>'
 const choice='<div class="viewChoice"><button aria-pressed="'+readingsFirst+'" onclick="readingsFirst=true;render()">Summary</button><button aria-pressed="'+!readingsFirst+'" onclick="readingsFirst=false;render()">Hardware</button><small>'+(stale()?'Last known readings':'Captured readings')+'</small></div>'
 const figure='<figure><div class="stage" tabindex="0" role="group" aria-label="Orbit the N5">'+pins+'</div><figcaption>'+caseControls()+go(9,'Inspect')+'</figcaption></figure>'
 const body=readingsFirst?'<div class="summaryBody">'+overviewMeters()+'</div>':'<div class="cabinet">'+figure+register()+'</div>'
 return title+choice+body+strip+'<div class="lower">'+pools()+driveOverview(count)+(s===50?'':power())+'</div><div class="below">'+(readingsFirst?grid(fans(),events(true)):events(true))+'</div>'
}
function caseControls(){
 const mode=cover?'closed':inside?'inside':explode?'explode':'bays'
 return ['closed','bays','inside','explode'].map((key,i)=>'<button aria-pressed="'+(!closeup&&mode===key)+'" onclick="cabinetMode(&#39;'+key+'&#39;)">'+['Case','Bays','Inside','Explode'][i]+'</button>').join('')
}
function modelDesk(){
 if(guide)return swapGuide()
 const angles=[[0,0,'Front'],[28,-15,'¾'],[180,-10,'Rear']]
 const camera=angles.map(([a,b,n])=>'<button onclick="pose('+a+','+b+')">'+n+'</button>').join('')
 const parts=['gpu','psu','io'].map((key,i)=>'<button data-inspect="'+key+'" aria-pressed="'+(closeup===key)+'">'+['GPU','PSU','Rear I/O'][i]+'</button>').join('')
 const main='<div><div class="row"><div class="buttons">'+caseControls()+'</div><div class="buttons">'+parts+'</div></div>'+
 '<div class="stage" tabindex="0" role="group" aria-label="Jonsbo N5. Drag or use arrow keys to orbit.">'+pins+'</div>'+
 '<div class="row"><div class="buttons">'+camera+'</div>'+fanControl()+'<div class="buttons"><button aria-label="Zoom out" onclick="magnify(-.12)">−</button><button onclick="zoom=1;pose(yaw,pitch)">Reset zoom</button><button aria-label="Zoom in" onclick="magnify(.12)">+</button></div></div></div>'
 const disk=drive(slot)
 const driveInfo='<h3>'+locationOf(slot)+'</h3>'+(disk?'<p>'+modelOf(disk)+' · …'+disk[1]+'</p>'+row('Pool',poolOf(slot))+row('Temperature',reading(slot))+row('SMART',smart(slot))+row('ZFS',inventoryZfs(slot))+goDrive(slot)+(stale()?'':'<div><button onclick="startGuide()">Preview swap · '+locationOf(slot)+'</button></div>'):'<p>'+(issue(slot)||'Empty')+'</p>')
 const componentInfo=closeup==='gpu'?'<h3>Gigabyte RTX 3060</h3><p>Gaming OC · 3 fans</p>'+row('GPU','40.8 °C'):closeup==='psu'?'<h3>Corsair ATX</h3><p>Model and fan speed are approximate.</p>':closeup==='io'?'<h3>ASRock B550 Pro4</h3><p>Rear I/O</p>':'<h3>'+(component||'Inside Orion')+'</h3><p>Select a component on the model for its reading.</p>'+row('CPU','Ryzen 9 5950X')+row('Memory','64 GB ECC')+row('GPU','RTX 3060 Gaming OC')+row('HBA','LSI SAS3008')+row('Cooling','Noctua')+'<div class="buttons">'+[12,13].map(i=>'<button data-slot="'+i+'">SSD '+(i-11)+' · '+reading(i)+'</button>').join('')+'</div>'
 const configs='<details><summary>Bay orientation</summary>'+[4,8].map(n=>'<label><input type="checkbox" id="rev'+n+'" '+((n===4?reverse4:reverse8)?'checked':'')+'> Reverse '+n+'-bay order</label>').join('')+'</details>'
 const info=inside?componentInfo:cover||explode?'<h3>Jonsbo N5</h3><p>Choose Bays to inspect a drive or Inside to select a component.</p>'+row('Front cages','8 + 4 bays')+row('Internal SSDs','2 × 870 EVO'):driveInfo
 return '<section class="viewer modelDesk">'+main+'<div class="sidebar">'+info+(!closeup&&!cover&&!explode?'<button class="link" onclick="toggleTemps()">'+(thermal?'Hide temperatures':'Show temperatures')+'</button>':'')+issueActions()+configs+'<p>1× captured RPM. GPU and PSU speeds are estimates.</p></div></section>'
}
