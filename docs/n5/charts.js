let period='1h',analysisPeriod='7d',poolFocus='all',insightMode=0
const earlier=Object.fromEntries(Object.entries(readings['1h']).map(([k,v])=>[k,Array.isArray(v)?v.slice(0,180):v]))
earlier.count=180
const chartWindow=range=>s===10&&page!==6?earlier:readings[range]
const inkSeries=['var(--blue)','#2589bc','#9a79cc']
const graphGrid=(...items)=>'<div class="plots">'+items.join('')+'</div>'
const modulePage=body=>'<div class="modules">'+body+'</div>'
function controls(labels,current,action){
 return '<div class="buttons">'+labels.map((name,i)=>'<button aria-pressed="'+(name===current)+'" onclick="'+action(i)+';render()">'+name+'</button>').join('')+'</div>'
}
function windowBar(insights=false){
 if(s===10&&!insights)return '<small>Captured history · 17 Dec 19:22 – 19:52 UTC</small>'
 const key=insights?'analysisPeriod':'period',current=insights?analysisPeriod:period
 const ranges=insights?['7d','30d']:['1h','6h','24h','7d','30d']
 return '<div class="row rangeBar">'+controls(ranges,current,i=>key+"='"+ranges[i]+"'")+'<small>Captured history · '+timeLabel(readings[current].start)+' – 17 Dec 20:22 UTC'+(s?' · excludes simulated changes':'')+'</small></div>'
}
function timeLabel(t){
 return new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC'})
}
function chartValues(key,range){
 const h=chartWindow(range)
 const raw=h[key]||[]
 return raw.map((v,i)=>{
  // Pool fill is sampled once per minute. Hold it only until the next scheduled sample.
  if(v==null&&key.startsWith('poolFill.')&&h.step<60000){
   const sample=Math.floor(i*h.step/60000)*60000/h.step
   v=raw[sample]
  }
  const t=h.start+h.step*i
  if(is(8,9)||s===43&&t<1797538920000-86400000||s===44&&t>=Date.UTC(2026,11,15)&&t<Date.UTC(2026,11,15,10))return null
  return v
 })
}
function chartNumber(x){
 return x==null?'—':Number(x.toFixed(Math.abs(x)<1?3:2)).toLocaleString('en-GB')
}
// Bucket starts are inclusive. A gap ends at the first valid bucket, never after it.
function chartSpan(h){
 return Math.min(h.count,(readings['1h'].start+3600000-h.start)/h.step)
}
function bucketAt(h,ratio){
 return Math.max(0,Math.min(h.count-1,Math.floor(ratio*chartSpan(h)+1e-9)))
}
function gapBands(lines,h){
 const span=chartSpan(h),gaps=new Map()
 for(const {label,points} of lines){
  for(let i=0;i<points.length;){
   if(points[i]!=null){i++;continue}
   const start=i
   while(i<points.length&&points[i]==null)i++
   // Single missed samples leave a break. Shade sustained gaps and missing tails.
   if(i-start===1&&i<h.count)continue
   const id=start+'-'+i
   if(!gaps.has(id))gaps.set(id,{start,end:i,labels:[]})
   gaps.get(id).labels.push(label)
  }
 }
 return [...gaps.values()].map(({start,end,labels})=>{
  const until=Math.min(span,end)
  const seconds=Math.round((until-start)*h.step/1000)
  const duration=[Math.floor(seconds/3600)+'h',Math.floor(seconds%3600/60)+'m',seconds%60+'s'].filter(x=>x[0]!=='0').join(' ')
  const stamp=i=>new Date(h.start+i*h.step).toLocaleString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:h.step<60000?'2-digit':undefined})
  const who=labels.length===lines.length?'No readings':labels.join(', ')+' missing'
  const text=who+' · '+duration+' · '+stamp(start)+' – '+stamp(until)+' UTC'
  return '<button type="button" class="gapBand'+(end===h.count?' trailing':'')+'" data-start="'+start+'" data-end="'+end+'" style="left:'+100*start/span+'%;width:'+100*(until-start)/span+'%" aria-label="'+text+'" onpointerenter="showGap(this)" onpointerleave="if(event.pointerType!==&quot;touch&quot;)showGap(this,false)" onfocus="showGap(this)" onblur="showGap(this,false)"></button>'
 }).join('')
}
function showGap(band,show=true){
 band.parentElement.querySelector('.gapNote').textContent=show?band.getAttribute('aria-label'):''
}
function scrubPlot(el,event){
 const rect=el.getBoundingClientRect(),h=chartWindow(el.dataset.range)
 if(event.type==='pointerleave'&&event.pointerType==='touch')return
 const n=bucketAt(h,(event.clientX-rect.left)/rect.width)
 document.querySelectorAll('.trend[data-range="'+el.dataset.range+'"]').forEach(plot=>{
  const index=event.type==='pointerleave'?h.count-1:n
  plot.style.setProperty('--cursor',100*index/chartSpan(h)+'%')
  plot.classList.toggle('scrubbing',event.type!=='pointerleave')
  const active=[...plot.querySelectorAll('.gapBand')].find(b=>index>=+b.dataset.start&&index<+b.dataset.end)
  plot.querySelector('.gapNote').textContent=event.type!=='pointerleave'&&active?active.getAttribute('aria-label'):''
  plot.parentElement.querySelectorAll('[data-trace]').forEach(b=>{
   const a=chartValues(b.dataset.trace,el.dataset.range)
   const v=a[index]
   b.textContent=chartNumber(v==null?null:v/Number(b.dataset.scale))
  })
  plot.nextElementSibling.querySelector('span').textContent=event.type==='pointerleave'?'':timeLabel(h.start+index*h.step)
 })
}
function trend(title,unit,series,scale=1,limits=null,range=period){
 const h=chartWindow(range)
 const lines=series.map(([label,key])=>({label,key,points:chartValues(key,range).map(v=>v==null?null:v/scale)}))
 const all=lines.flatMap(l=>l.points).filter(v=>v!=null)
 if(!all.length)return panel(title,'<p>'+(s===8?'History unavailable':'No readings in this window')+'</p>')
 let [lo,hi]=limits||[Math.min(...all),Math.max(...all)]
 if(!limits){
  const pad=Math.max((hi-lo)*.12,Math.abs(hi)*.001,.01)
  lo=Math.max(0,lo-pad);hi+=pad
 }
 const legend=lines.map(({label,key,points},i)=>'<span><i style="background:'+inkSeries[i]+'"></i>'+label+' <b data-trace="'+key+'" data-scale="'+scale+'">'+chartNumber(points.at(-1))+'</b></span>').join('')
 const paths=lines.map(({points},i)=>{
  let d='',last=null
  points.forEach((v,j)=>{
   if(v==null){
    if(last)d+='H'+500*j/chartSpan(h)
    last=null
    return
   }
   const x=+(500*j/chartSpan(h)).toFixed(2),y=+(98-96*(v-lo)/(hi-lo)).toFixed(2)
   // Horizontal tangents keep peaks intact and cannot overshoot adjacent values.
   if(last){const mid=(x+last.x)/2;d+='C'+mid+' '+last.y+' '+mid+' '+y+' '+x+' '+y}
   else d+='M'+x+' '+y
   last={x,y}
  })
  if(last)d+='H500'
  return '<path d="'+d+'" stroke="'+inkSeries[i]+'" stroke-width="1.6" fill="none" vector-effect="non-scaling-stroke"/>'
 }).join('')
 return panel(title,'<div class="keys">'+legend+'</div><div class="trend" data-range="'+range+'" onpointerdown="scrubPlot(this,event)" onpointermove="scrubPlot(this,event)" onpointerleave="scrubPlot(this,event)"><small>'+chartNumber(hi)+'</small><small>'+chartNumber(lo)+'</small>'+gapBands(lines,h)+'<output class="gapNote"></output><svg role="img" aria-label="'+title+' '+unit+'" preserveAspectRatio="none" viewBox="0 0 500 100">'+paths+'</svg></div><div class="row axis"><small>−'+(h===earlier?'30m':range)+'</small><span></span><small>'+(h===earlier?'19:52':'20:22')+'</small></div>','<small>'+unit+'</small>')
}
function ioPlots(id){
 const io='disk:'+id
 return windowBar()+graphGrid(trend('Throughput','MB/s',[['Read','trafficIn.'+io],['Write','trafficOut.'+io]],1e6),trend('Busy','%',[['Active time','busy.'+io]],1,[0,100]))+trend('Disk temperature','°C',[['…'+id,'temperatures.drive:'+id]])
}
function poolPlots(){
 const names=['void','rpool','scratch'],active=poolFocus==='all'?names:[poolFocus]
 const metrics=group=>active.map(name=>[name,group+name])
 const peak=Math.max(0,...['trafficIn.','trafficOut.'].flatMap(g=>metrics(g+'pool:').flatMap(([,key])=>chartValues(key,period))))/1e6
 const domain=[0,Math.max(.001,peak*1.05)]
 return windowBar()+'<div class="row"><h3>Pool activity</h3>'+controls(['all',...names],poolFocus,i=>"poolFocus='"+['all',...names][i]+"'")+'</div>'+
 graphGrid(trend('Pool reads','MB/s',metrics('trafficIn.pool:'),1e6,domain),trend('Pool writes','MB/s',metrics('trafficOut.pool:'),1e6,domain))+
 trend('Pool fill','%',metrics('poolFill.'),1,poolFocus==='all'?[0,100]:null)
}
function hostPlots(){
 const pressure=kind=>['Cpu','Io','Memory'].map((k,i)=>[['CPU','I/O','Memory'][i],'host.pressure'+k+kind])
 return windowBar()+graphGrid(
  trend('CPU','%',[['Busy','host.cpuBusy'],['I/O wait','host.cpuIowait']]),
  trend('Load average','tasks',[['1 min','host.load1'],['5 min','host.load5'],['15 min','host.load15']]),
  trend('Memory','GiB',[['Used','host.memoryUsed'],['ARC','host.arc'],['Cache','host.memoryCached']],2**30),
  trend('Network · vmbr0','MB/s',[['In','trafficIn.net:vmbr0'],['Out','trafficOut.net:vmbr0']],1e6),
  trend('Pressure · some tasks stalled','%',pressure(''),1,[0,100]),
  trend('Pressure · all tasks stalled','%',pressure('Full'),1,[0,100]))
}
