import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 await p.goto(new URL('../optocloud-n5.html',import.meta.url).href)
 for(const layout of ['7','8']){
  await p.selectOption('#design',layout)
  for(const width of [390,1280]){
   await p.setViewportSize({width,height:900})
   const overflow=await p.evaluate(()=>{
    const failures=[]
    for(let n=0;n<=9;n++){
     goto(n)
     if(document.documentElement.scrollWidth>innerWidth)failures.push(n)
    }
    return failures
   })
   assert.deepEqual(overflow,[],layout+' / '+width+' overflow on '+overflow)
  }
  const count=await p.evaluate(()=>{
   let count=0
   for(s=0;s<cases.length;s++)for(page=0;page<=9;page++){
    render()
    if(!$('view').textContent.trim())throw Error('Empty page '+page+' scenario '+s)
    count++
   }
   s=0;goto(0)
   return count
  })
  console.log(layout,count,'page/scenario renders')
 }
 const checks=await p.evaluate(()=>{
  let checks=0
  for(period of Object.keys(readings)){
   const verify=(n,count)=>{
    goto(n)
    const plots=document.querySelectorAll('.trend')
    if(plots.length!==count||[...plots].some(el=>!el.querySelector('path[d*="C"]')))throw Error([period,n,selected])
    checks++
   }
   for(const [id] of data.drives){selected=id-1;verify(8,3)}
   for(poolFocus of ['all','void','rpool','scratch'])verify(2,3)
   verify(4,6)
   for(powerTab of [0,1])verify(5,3)
  }
  for(analysisPeriod of ['7d','30d'])for(insightMode of [0,1,2,3])verifyInsights()
  function verifyInsights(){goto(6);if(!document.querySelector('.modules section'))throw Error('Insights');checks++}
  period='1h';poolFocus='all';selected=8;goto(2)
  return checks
 })
 console.log(checks,'history combinations')
 await p.locator('.trend').first().hover()
 assert.equal(await p.locator('.scrubbing').count(),3)
 assert.equal(await p.locator('.trend .gapBand').count(),0)
 const edges=await p.evaluate(()=>{
  period='30d';powerTab=0;goto(5)
  const h=readings[period],span=chartSpan(h)
  const el=document.querySelector('.trend'),rect=el.getBoundingClientRect()
  return [56.99,57,70.99,71,span].map(i=>{
   scrubPlot(el,{type:'pointermove',clientX:rect.left+rect.width*i/span})
   return [bucketAt(h,i/span),document.querySelector('[data-trace="ups.load"]').textContent,document.querySelectorAll('.gapNote:not(:empty)').length]
  })
 })
 assert.deepEqual(edges,[[56,'21.5',0],[57,'—',3],[70,'—',3],[71,'20.9',0],[360,'22.1',0]])
 const band=p.locator('.gapBand').first()
 await band.hover()
 assert.match(await p.locator('.gapNote').first().textContent(),/28h.*22 Nov.*14:00.*23 Nov.*18:00/)
 await p.evaluate(()=>{period='1h';goto(3)})
 await p.getByText('15m',{exact:true}).click()
 await p.locator('.zones button').first().click()
 assert.equal(await p.locator('.plotArea path').count(),1)
 await p.evaluate(()=>goto(7))
 await p.locator('[data-filter="Warning"]').click()
 assert.equal(await p.locator('.hx-event').count(),1)
 await p.evaluate(()=>locate(8))
 assert.equal(await p.locator('canvas').count(),1)
 await p.getByText(/Preview swap/).click()
 await p.getByLabel('Select a bay',{exact:true}).selectOption('3')
 assert.equal(await p.getByText(/Different bay/).count(),1)
 await p.getByLabel('Select a bay',{exact:true}).selectOption('8')
 await p.getByText('Simulate new drive').click()
 assert.equal(await p.getByText(/DEMO-01/).count(),1)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
