const assert=require('node:assert/strict')
global.window={}
global.matchMedia=()=>({matches:false})
global.ResizeObserver=class{observe(){}disconnect(){}}
global.Option=class{}
global.cancelAnimationFrame=()=>{}
global.document={createElement:()=>({style:{},setAttribute(){},offsetWidth:44,offsetHeight:30})}
require('../web/relief.js')
require('../web/network.js')
for(const width of [310,1024]){
 const parts={},buttons=[{},{},{},{},{}]
 const root={classList:{add(){},toggle(){},remove(){}},querySelectorAll:()=>buttons,
 querySelector:s=>parts[s]??={add(){},clientWidth:width,clientHeight:410,append(p){this.nodes.push(p)},replaceChildren(){this.nodes=[]}}}
 const lots=Object.fromEntries(Array.from('ABCDEFGHIJKLMNO',k=>[k,{city:k==='A'?'Chakan':k==='C'?'Talegaon':'Pimpri',name:'Plant '+k,km:10,days:2,qty:6}]))
 let clicked
 const scene=window.supplyScene(root,{lots},{q:{A:6,C:4}},k=>clicked=k)
 const pins=()=>parts['.lbPins'].nodes
 assert.equal(pins().length,16)
 assert.equal(parts.svg.innerHTML.match(/lbFlow/g).length,2)
 assert.doesNotMatch(parts.svg.innerHTML,/NaN|Infinity|https?:/)
 for(const p of pins())assert.ok(parseFloat(p.style.left)>0&&parseFloat(p.style.left)<width)
 parts['[data-mode]'].onclick()
 assert.equal(pins().length,3)
 parts.select.value='O'
 parts.select.onchange()
 assert.equal(pins().length,16)
 assert.match(parts['.lbInfo div'].textContent,/Pimpri/)
 parts['.lbInfo button'].onclick()
 assert.equal(clicked,'O')
 const before=parts.svg.innerHTML
 buttons[1].onclick()
 assert.notEqual(before,parts.svg.innerHTML)
 buttons[4].onclick()
 assert.equal(before,parts.svg.innerHTML)
 scene.destroy()
}
console.log('Supply network checks passed')
