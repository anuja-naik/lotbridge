const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const els={}
function item(){return {setAttribute(){},classList:{toggle(){},contains(){return false}},value:'',style:{},children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},close(){},showModal(){}}}
const ctx={matchMedia:()=>({matches:false}),URLSearchParams,document:{getElementById:id=>els[id]??=item(),createElement:item},window:{addEventListener(){}},sessionStorage:{},requestAnimationFrame:f=>f(),ResizeObserver:class{observe(){}},fetch:(url,options)=>fetch((process.env.BASE||'http://127.0.0.1:8000')+url,options)}
const run=s=>vm.runInNewContext(s,ctx)
run(fs.readFileSync('web/control.js','utf8'))
run(fs.readFileSync('web/mill.js','utf8'))
run(fs.readFileSync('web/studio-v5.js','utf8'))
;(async()=>{
await run("login('Buyer')")
await run("command('Tell me about Aditya Plant')")
assert.match(els.feed.children.at(-1).textContent,/Aditya Plant/)
assert.equal(els.flow.children.length,4)
for(const step of els.flow.children)await step.onclick()
for(const [i,title] of ['Material intake','Test Before Commit','Blend quality','Dispatch bay','PP regrind'].entries()){
 const station=(i+1)%5
 assert.ok(els.world.innerHTML.includes('data-station="'+station+'"'))
 await els.world.onclick({target:{closest:()=>({getAttribute:()=>station})}})
 assert.equal(els.callout.children[0].textContent,title)
}
for(let s of ['10 tonnes, 4%, ₹140000, 4 days','मला १० टन ४% ४ दिवस १४०००० बजेट','10 tonne 1.4 lakh 4 days']){
 await run('command('+JSON.stringify(s)+')')
 assert.match(els.feed.children.at(-1).textContent,/Preview/)
}
for(let [s,re] of [['What is my total cost?',/Freight/],['test',/Test Before Commit/],['I need plastic',/How many/],['12',/Preview/],['supplier unavailable',/Which plant/],['Aditya',/Preview/]]){
 await run('command('+JSON.stringify(s)+')')
 assert.match(els.feed.children.at(-1).textContent,re)
}
await run("login('Quality')")
await run("change('pass',{key:'B'})")
await run("login('Buyer')")
for(let s of ['Aditya cha plant maal pathavnar nahi','Aditya ka plant maal nahi bhej raha','आदित्य माल पाठवणार नाही','Aditya unavailable']){
 await run('command('+JSON.stringify(s)+')')
 assert.match(els.feed.children.at(-1).textContent,/1,38,000/)
}
for(const role of ['Seller','Quality','Operations','Admin']){
 await run('login('+JSON.stringify(role)+')')
 assert.equal(els.network.hidden,role!=='Operations')
 assert.ok(els.metrics.children.length===4)
 assert.equal(els.stations.children.length,5)
 assert.match(els.world.innerHTML,/LotBridge/)
 await els.stations.children[2].onclick()
 assert.equal(els.callout.children[0].textContent,"Test Before Commit")
}
console.log('Studio controller checks passed')
})()
