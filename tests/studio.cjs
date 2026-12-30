const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const els={}
function item(){return {setAttribute(){},classList:{toggle(){},contains(){return false}},value:'',style:{},children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},close(){},showModal(){}}}
const ctx={File:require('node:buffer').File,matchMedia:()=>({matches:false}),URLSearchParams,document:{getElementById:id=>els[id]??=item(),createElement:item},window:{addEventListener(){}},sessionStorage:{},requestAnimationFrame:f=>f(),ResizeObserver:class{observe(){}},fetch:(url,options)=>fetch((process.env.BASE||'http://127.0.0.1:8000')+url,options)}
const run=s=>vm.runInNewContext(s,ctx)
run(fs.readFileSync('web/workflow.js','utf8'))
run(fs.readFileSync('web/control.js','utf8'))
run(fs.readFileSync('web/mill.js','utf8'))
els.lang={...item(),options:['English','Hindi','Marathi','Hinglish','Mixed'].map(textContent=>({textContent}))}
els.input={...item(),focus(){},select(){}}
run(fs.readFileSync('web/voice.js','utf8'))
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
const ask=async text=>{
 await run('command('+JSON.stringify(text)+')')
 return els.feed.children.at(-1).textContent
}
assert.match(await ask('explain nominal and upper impurity'),/3.20%.*0.80 percentage points/)
assert.match(await ask('मला दहा टन माल पाहिजे.'),/Already matches/)
assert.equal(run('state.policy.tonnes'),10)
const beforeTools=run('state.version')
for(const q of ['I need -10 tonnes','I need -4% impurity','−३ टन','10 to 20 tonnes','0 tonnes','do not remove lot A']){
 assert.match(await ask(q),/No changes made/)
 assert.equal(run('state.version'),beforeTools)
}
assert.match(await ask('compare lots A and C'),/Mula Plastics/)
assert.match(await ask('compare modes'),/Resilient/)
assert.match(await ask('stress test'),/Without Deccan Polymers/)
assert.match(await ask('quality issues'),/Expired/)
assert.match(await ask('track lot A'),/Planned only/)
assert.match(await ask('mark lot A received'),/require Operations/)
assert.equal(run('state.version'),beforeTools)
assert.match(await ask('What is my total cost?'),/Freight/)
assert.match(await ask('test'),/Test Before Commit/)
assert.match(await ask('I need plastic'),/How many/)
assert.match(await ask('10'),/Already matches/)
assert.match(await ask('include lot J and deliver in 4 days'),/1,41,400/)
assert.equal(run('state.policy.days'),4)
assert.match(await ask('undo'),/1,36,000/)
assert.match(await ask('select lot B'),/unchanged/)
assert.match(await ask('what if lot A is unavailable'),/Scenario/)
assert.equal(run("state.lots.A.online"),true)
for(let s of ['10 tonnes, 4%, ₹140000, 4 days','मला १० टन ४% ४ दिवस १४०००० बजेट','10 tonne 1.4 lakh 4 days']){
 assert.match(await ask(s),/Plan updated|Already matches/)
}
assert.match(await ask('supplier unavailable'),/Which plant/)
assert.match(await ask('Aditya'),/excluded/)
await ask('undo')
await run("login('Quality')")
await run("change('pass',{key:'B'})")
await run("login('Buyer')")
for(let s of ['Aditya cha plant maal pathavnar nahi','Aditya ka plant maal nahi bhej raha','आदित्य माल पाठवणार नाही','Aditya unavailable']){
 assert.match(await ask(s),/1,38,000/)
 await ask('undo')
}
assert.match(await ask('prepare RFQ'),/Draft RFQ/)
await run("login('Seller')")
assert.match(await ask('list available stock'),/Supplier prices/)
assert.equal(run('sellerDraft'),null)
assert.match(await ask('List 5 tonnes from River Plastics in Pune, price 9000, haul 1500, 20 km, 2 days'),/lab PDF/)
assert.match(await ask('sample report'),/registered for quality review/)
assert.equal(run("state.lots.K.name"),'River Plastics')
assert.equal(run("state.lots.K.reviewed"),false)
for(const role of ['Seller','Quality','Operations','Admin']){
 await run('login('+JSON.stringify(role)+')')
 assert.equal(els.network.hidden,role!=='Operations')
 assert.ok(els.metrics.children.length===4)
 assert.equal(els.stations.children.length,5)
 assert.match(els.world.innerHTML,/LotBridge/)
 await els.stations.children[2].onclick()
 assert.equal(els.callout.children[0].textContent,"Test Before Commit")
}
// Exercise the startup dialog independently of backend response time.
let delayed,finish,attempts=0
Object.assign(ctx,{navigator:{onLine:true},setTimeout:fn=>{delayed=fn;return 1},clearTimeout:()=>{delayed=null}})
els.startup={...item(),showModal(){this.open=true},close(){this.open=false}}
els.startRetry={...item(),focus(){}}
ctx.login=async role=>{
 assert.equal(role,'Buyer')
 if(++attempts===1)throw Error('network')
 await new Promise(resolve=>finish=resolve)
}
await run("startWorkspace('Buyer')")
assert.equal(els.startRetry.hidden,false)
const retry=els.startRetry.onclick()
assert.equal(els.startup.open,true)
assert.equal(els.startRetry.hidden,true)
delayed()
assert.match(els.startMsg.textContent,/Still connecting/)
finish()
await retry
assert.equal(els.startup.open,false)
assert.equal(delayed,null)
assert.equal(attempts,2)
console.log('Studio controller checks passed')
})()
