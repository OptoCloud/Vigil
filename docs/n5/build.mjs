import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import './export.mjs'

const local = name => new URL(name,import.meta.url)
const bundle = await build({
  entryPoints:[fileURLToPath(local('renderer.mjs'))],
  bundle:true, minify:true, write:false
})
const license = readFileSync(local('node_modules/three/LICENSE'),'utf8')
const template = readFileSync(local('template.html'),'utf8')
  .replace('/* study styles */',()=>readFileSync(local('study.css'),'utf8'))
  .replace('/* study pages */',()=>'const readings='+readFileSync(local('readings.json'),'utf8')+';\n'+['study.js','inventory.js','history.js','charts.js'].map(name=>readFileSync(local(name),'utf8')).join('\n'))
const inline = '<script>\n/*! '+license+' */\n'+bundle.outputFiles[0].text.replace(/[ \t]+$/gm,'')+'\n</script>'
writeFileSync(local('../optocloud-n5.html'),template.replace('<!-- N5 mesh -->',()=>inline))
