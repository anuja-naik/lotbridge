// Run with the local API listening on port 8000. Exercises real render functions with minimal DOM stubs.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const elements = {}
const context = {
  document:{ getElementById:id=>elements[id]??={close(){this.open=false},classList:{remove(){},add(){}},showModal(){this.open=true}} },
  localStorage:{},crypto:require('node:crypto'),location:{hash:'',href:'http://localhost:8000'},
  window:{scrollTo(){}},console,alert:e=>{throw Error(e)},setTimeout:()=>0,clearTimeout(){},
  fetch:(url,options)=>fetch('http://127.0.0.1:8000'+url,options).catch(e=>{console.log(e.cause);throw e})
}
const code=fs.readFileSync('web/experience.js','utf8')+'\n'+fs.readFileSync('web/app.js','utf8')
vm.createContext(context)
async function test(){
  await vm.runInContext(code,context)
  assert.match(elements.main.innerHTML,/1,36,000/)
  for(let i=0;i<11;i++)context.go(i)
  await context.mode('Economic',true)
  assert.match(elements.main.innerHTML,/1,23,900/)
  await context.mode('Resilient',true)
  assert.match(elements.main.innerHTML,/1,34,900/)
  await context.mode('Economic',false)
  await context.playCase(0,false)
  assert.match(elements.modal.innerHTML,/cheapest offer/)
  context.lot('A')
  context.register()
  await context.act('pass',{key:'B'},0)
  assert.match(elements.main.innerHTML,/1,19,000/)
  await context.act('toggle',{key:'B'},0)
  assert.match(elements.main.innerHTML,/1,38,000/)
  for(const op of ['quality','buyer','issue'])await context.act(op,{},4)
  assert.equal((await context.api('rfq',{key:'A'})).type,'application/pdf')
  for(const target of ['Dispatched','Received','Accepted','Reused'])await context.act('advance',{key:'A',target},5)
  context.go(6)
  assert.match(elements.main.innerHTML,/6 t/)
  await context.act('reset')
  console.log('UI/API integration passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
