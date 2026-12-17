import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {buildN5} from './model.mjs'
import {writeFileSync} from 'node:fs'
globalThis.FileReader=class{async readAsArrayBuffer(b){this.result=await b.arrayBuffer();this.onloadend()}}
const {model}=buildN5()
model.scale.setScalar(.001)
const bytes=await new GLTFExporter().parseAsync(model,{binary:true})
writeFileSync(new URL('../jonsbo-n5.glb',import.meta.url),new Uint8Array(bytes))
