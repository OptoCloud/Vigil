const historyKit={older:false,seen:null,seenFilter:null,
 sync(){
  if(this.seen!==s){this.seen=s;this.older=false}
  if(this.seenFilter!==filter){this.seenFilter=filter;this.older=false}
 },
 set(key,value){this[key]=value;render()},
 panel(title,subtitle,body,actions=''){return panel(title,(subtitle?'<p class="hx-sub">'+subtitle+'</p>':'')+body,actions)},
 segmented(label,options,value,attribute){
  return '<div class="tags hx-seg" role="group" aria-label="'+label+'">'+options.map(([key,text])=>'<button aria-pressed="'+(key===value)+'" '+attribute(key)+'>'+text+'</button>').join('')+'</div>'
 },
 empty(text){return "<p>"+text+"</p>"},
 records(){
  let records=[['Info','08 Dec 15:07:33','Mains restored','UPS'],['Warning','08 Dec 15:07:23','UPS switched to battery','UPS'],['Info','07 Dec 18:35:57','UPS readings resumed','UPS']]
  if(s===45)return []
  const [label,target,,color]=cases[s]
  if(s===11)records.unshift(['Info','Simulated · now','Stream restored','Live stream'],['Warning','Simulated','Stream lost','Live stream'])
  // What the scenario simulates is raised here too, as vigil-core would log it.
  else if(target!==7&&(color==='bad'||color==='warn'))records.unshift([color==='bad'?'Critical':'Warning','Simulated · now',label,'Scenario'])
  return records
 },

}
function historyEvents(){
 const kit=historyKit
 kit.sync()
 const all=kit.records(),worse=filter==='Critical'?['Critical']:filter==='Warning'?['Warning','Critical']:null
 const shown=worse?all.filter(r=>worse.includes(r[0])):all
 const count=k=>all.filter(r=>r[0]===k).length
 const tone={Critical:'bad',Warning:'warn',Info:'muted'}
 const log=shown.map(([k,time,message,source])=>'<div class="hx-event'+(k==='Critical'?' hx-critical':'')+'">'+tag(eventIcon(k)+k,tone[k])+'<span><b style="font-weight:550">'+message+'</b>　<small>'+source+'</small></span><small>'+time+'</small></div>').join('')
 const nothing=!all.length?'No events recorded yet.':filter==='Critical'?'No critical events.':'Nothing at warning or worse.'
 const control=!all.length?'':'<div class="hx-bar hx-note" style="border-top:1px solid var(--edge);padding-top:12px">'+
  (s===47?'<button onclick="historyKit.set(\'older\',true)">Older events</button>'+(kit.older?'<span class="warn" role="alert">Older events could not be loaded.</span>':''):
   kit.older?'<span>No older events in this capture.</span>':'<button onclick="historyKit.set(\'older\',true)">Older events</button>')+'</div>'
 return modulePage(kit.panel('Event log',all.length+' records · '+count('Critical')+' critical · '+count('Warning')+' warning · times in UTC',
  (log||kit.empty(nothing))+control,
  kit.segmented('Severity',[['All','All'],['Warning','Warnings and worse'],['Critical','Critical']],filter,k=>'data-filter="'+k+'"')))
}
function eventIcon(level){
 const paths={
  Info:'<circle cx="10" cy="10" r="8"/><path d="M10 9v5M10 6v.3"/>',
  Warning:'<path d="M10 1.5 18.5 10 10 18.5 1.5 10Z M10 6.5v4M10 13.3v.2"/>',
  Critical:'<path d="M6 2h8l4 4v8l-4 4H6l-4-4V6Z M7 7l6 6m0-6-6 6"/>'
 }
 return '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[level]+'</svg>'
}
let powerTab=0
function historyPower(){
 if(s===50)return panel('Power','No UPS configured.')
 const tabs=['Battery','Mains & output']
 const supply=({7:'On battery',33:'On battery',34:'Low battery',35:'Forced shutdown',37:'Unavailable',38:'Bypass',39:'Overload',40:'Replace battery',41:'Charging',48:'Off',51:'Unknown',59:'Low battery'})[s]||'Online'
 const plots=powerTab===0?[
  trend('Estimated runtime','min',[['Runtime','ups.runtime']]),
  trend('Charge and load','%',[['Battery','ups.charge'],['Load','ups.load']],1,[0,100]),
  trend('Battery temperature','°C',[['Battery','ups.batteryTemperature']],1,[20,45])
 ]:[
  trend('Mains voltage','V',[['Input','ups.inputVoltage']]),
  trend('Output frequency','Hz',[['Frequency','ups.outputFrequency']]),
  trend('Output current','A',[['Current','ups.outputCurrent']])
 ]
 const unavailable=is(37,50),low=is(34,35,59)
 const metrics=[['Runtime',unavailable||is(39,41,48,35,59)?'—':low?'7 min':is(7,33)?'32 min':'47 min'],['Charge',unavailable?'—':low?'25%':is(7,33)?'74%':s===41?'88%':'100%'],['Load',unavailable||s===48?'—':s===39?'110%':'19.5%'],['Mains',unavailable?'—':is(7,33,34,35,59)?'0 V':'231.8 V']]
 const pct=unavailable?0:parseFloat(metrics[1][1])
 const primary=panel('APC Smart-UPS 1000',
  '<div class="batteryGauge" aria-hidden="true"><i style="width:'+pct+'%;background:var(--'+(low?'bad':'ok')+')"></i></div>'+
  row('Battery temperature',unavailable?'—':s===42?'42 °C':'30.1 °C')+
  row('Installed',unavailable?'—':'15 Aug 2026')+
  row('Output power',unavailable||is(39,48)?'—':'136.5 W'),
  tag(supply,supply==='Online'?'ok':low||is(39,40,48)?'bad':'warn'))
 return modulePage(figures(metrics)+graphGrid(primary,protection())+windowBar()+controls(tabs,tabs[powerTab],i=>'powerTab='+i)+'<div class="plots three">'+plots.join('')+'</div>')
}
function figures(items){
 return '<div class="metricStrip">'+items.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'
}
function historyInsights(){
 const tabs=['Workload','Cooling','Capacity','Coverage']
 const h=readings[analysisPeriod],values=k=>chartValues(k,analysisPeriod)
 const chart=(name,unit,series,scale=1,limits=null)=>trend(name,unit,series,scale,limits,analysisPeriod)
 const pairs=[
  [['CPU busy','host.cpuBusy','%'],['I/O pressure','host.pressureIo','%'],['Load · 1 min','host.load1',''],['Memory used','host.memoryUsed',' GiB',2**30]],
  [['CPU','temperatures.cpu',' °C'],['GPU','temperatures.gpu',' °C'],['Controller','temperatures.hba',' °C'],['Hottest disk','temperatures.drives:max',' °C']]
 ]
 const head=controls(tabs,tabs[insightMode],i=>'insightMode='+i)+windowBar(true)
 if(is(8,9))return modulePage(head+panel('History',cases[s][2]))
 let content
 if(insightMode<2){
  const metrics=pairs[insightMode]
  const peaks=metrics.map(([label,key,unit,scale=1])=>{
   const a=values(key).filter(v=>v!=null)
   return [label,a.length?chartNumber(Math.max(...a)/scale)+unit:'—']
  })
  const [label,key,unit]=metrics[0],a=values(key),index=a.indexOf(Math.max(...a.filter(v=>v!=null)))
  const context=insightMode?'CPU cooler front':'I/O pressure'
  const other=values(insightMode?'duties.cpu-cooler-front':'host.pressureIo')[index]
  const labelTime=index<0?'No samples':timeLabel(h.start+index*h.step)+' UTC'
  const summary='<div class="row"><h3>Peak readings</h3><small>'+h.step/60000+' min averages</small></div>'+figures(peaks)+
   '<p>Highest '+label+' · '+labelTime+'　'+context+' at that time · '+chartNumber(other)+'%</p>'
  const plots=insightMode?graphGrid(
   chart('Processor and graphics','°C',[['CPU','temperatures.cpu'],['GPU','temperatures.gpu']]),
   chart('Cooler duty','%',[['Front','duties.cpu-cooler-front'],['Rear','duties.cpu-cooler-rear']],1,[0,100]),
   chart('Storage temperatures','°C',[['HBA','temperatures.hba'],['Hottest drive','temperatures.drives:max']]),
   chart('Storage fan duty','%',[['Controller','duties.lsi-cooling'],['Cage','duties.drive-cage']],1,[0,100])):
   graphGrid(chart('CPU activity','%',[['Busy','host.cpuBusy'],['Wait','host.cpuIowait']]),chart('I/O pressure','%',[['Some tasks','host.pressureIo'],['All tasks','host.pressureIoFull']]))
  const days=new Map()
  a.forEach((v,i)=>{
   if(v==null)return
   const day=timeLabel(h.start+i*h.step).slice(0,6)
   if(!days.has(day))days.set(day,[])
   days.get(day).push(v)
  })
  const max=Math.max(...a)
  const daily=[...days].reverse().map(([day,vals])=>{
   const mean=vals.reduce((x,y)=>x+y,0)/vals.length,peak=Math.max(...vals)
   return '<div class="dayLine"><small>'+day+'</small><div><i style="width:'+100*mean/(max||1)+'%"></i><b style="left:'+100*peak/(max||1)+'%"></b></div><span>'+chartNumber(mean)+unit+'</span><span>'+chartNumber(peak)+unit+'</span></div>'
  }).join('')
  content=summary+plots+panel(label+' by day · UTC','<div class="dayLine"><small>Day</small><small>Mean and peak</small><small>Mean</small><small>Peak</small></div>'+daily+'<small>First and last days cover partial intervals.</small>')
 }else if(insightMode===2){
  content=['void','rpool','scratch'].map(name=>{
   const k='poolFill.'+name,a=values(k).filter(v=>v!=null)
   const change=a.at(-1)-a[0]
   return chart(name+' · '+(a.length<2?'Insufficient history':(change>0?'+':'')+chartNumber(change)+' percentage points'),'%',[['Fill',k]])
  }).join('')
 }else{
  const rows=[['CPU sensor','temperatures.cpu'],['Host','host.cpuBusy'],['UPS','ups.load'],['CPU fan','rpms.cpu-cooler-front'],['Pool fill','poolFill.void']].map(([label,key])=>{
   const a=values(key),n=a.filter(v=>v!=null).length
   return '<div class="coverage"><b>'+label+'</b><div>'+a.map((v,i)=>'<i class="'+(v==null?'gap':'')+'" title="'+timeLabel(h.start+i*h.step)+'"></i>').join('')+'</div><span>'+chartNumber(n*100/h.count)+'%</span></div>'
  }).join('')
  content=panel('Sample coverage',rows+'<small>Share of intervals with readings. Gaps are shown in red.</small>')
 }
 return modulePage(head+content)
}
