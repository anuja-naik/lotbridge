const $=id=>document.getElementById(id), money=n=>'₹'+n.toLocaleString('en-IN'), feed=$('feed')
let state,token=sessionStorage.demo||'',busy=false,voice=false,map,photo='',report={},photos=JSON.parse(sessionStorage.photos||'{}')
const btn=(el,label,fn)=>{let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>guard(fn);el.append(b);return b}
async function guard(fn){
 if(busy){if($('login').open)$('error').textContent='Please wait for the current request, then choose a role.';return}
 busy=true;$('assistant').classList.toggle('thinking',true)
 $('signal').textContent='Checking order records…'
 $('status').textContent='Working…'
 try{await fn()}catch(e){$('error').textContent=e.message;if($('modal').open)note($('content'),e.message).scrollIntoView?.({block:'nearest'})
 else if(!$('login').open)say(e.message)
 if(e.message.includes('expired')){$('modal').close();$('login').showModal()}}
 finally{busy=false;$('assistant').classList.toggle('thinking',false);$('signal').textContent='Chakan · PP supply desk';$('status').textContent='Demo only · PP regrind · Chakan · No real orders'}
}
function scrollReply(){
 const last=feed.lastElementChild
 if(last&&last.classList.contains('profile'))feed.scrollTop=last.offsetTop-10
 else feed.scrollTop=feed.scrollHeight
}
function say(text,user=false){
 if(!user)panel()
 let d=document.createElement('div');d.className=user?'mine':'bubble';d.textContent=text;feed.append(d)
 requestAnimationFrame(scrollReply)
 if(voice&&!user&&window.speechSynthesis){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.lang=$('lang').value==='auto'?(/[अ-ह]/.test(text)?$('input').lang:'en-IN'):$('lang').value;speechSynthesis.speak(u)}
 return d
}
async function api(action,body={}){
 let r=await fetch('/api/studio/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Demo':token},signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(!state && ['login','read'].includes(action)?90000:45000):undefined,body:JSON.stringify({version:state?.version,...body})})
 if(r.ok&&action==='rfq')return r.blob()
 if(!r.headers.get('content-type')?.includes('json'))throw Error('Service is starting. Please retry in a moment.')
 let j=await r.json()
 if(!r.ok)throw Error(typeof j.detail==='string'?j.detail:'Check the values or order status.')
 return j
}
const plan=s=>s.plans[0], summary=s=>plan(s)?plan(s).keys.join(' + ')+' · '+money(plan(s).cost)+' · Day '+plan(s).arrival+' · '+plan(s).upper.toFixed(2)+'% max':'No feasible combination. Try more time, a higher budget or split lots.'
async function change(action,data={},preview=false){
 let v=state?.version,s=await api(action,{data,preview,role:data.role})
 if(preview){
 let d=say('Preview · '+summary(s)+'\nCurrent · '+summary(state))
 btn(d,'Apply change',()=>{if(state.version!==v)throw Error('Preview expired. Run it again.');return change(action,data)})
 btn(d,'Discard',()=>d.remove());return
 }
 acceptState(s,action)
}
function acceptState(s,action){
 const v=state?.version
 if(action==='plan'||action==='undo')draft=null
 if(action==='reset'||action==='login'){dictation.reset();lastEngine='Local rules';clearTask();retryPlan=null;feed.replaceChildren()}
 if(action==='select'||action==='reset'||token&&action==='login'&&!s.events.length&&!s.version&&state?.version)draft=null
 if(action==='login'&&s.version===0&&state?.version){feed.replaceChildren();photos={};sessionStorage.removeItem('photos');report={};photo=''}
 state=s;token=s.token;
 $('currentPlan').textContent='Current plan · '+summary(s)
 sessionStorage.demo=token
 if(action==='reset'||(action==='login'&&!v&&state.version===0&&Object.keys(state.lots).length===10&&!state.events.length&&Object.keys(photos).length)){photos={};sessionStorage.removeItem('photos');feed.replaceChildren();report={};photo=''}
 $('modal').close();$('login').close();render()
 if(!['login','read','reset','select','plan','add'].includes(action)){
 const msg=(state.events[0]?.event||'Ready')+' · '+summary(state)
 if(!$('assistant').hidden)say(msg)
 else $('notice').textContent=msg
 }
}
function popup(title){
 $('modal').scrollTop=0
 $('modal').classList.remove('review','gallery')
 let el=$('content');el.replaceChildren();let h=document.createElement('h2');h.textContent=title;el.append(h);$('modal').showModal();return el
}
function row(el,a,b,k){
 let r=document.createElement('div');r.className='row';if(photos[k]){let img=new Image();img.src=photos[k];r.append(img)}
 let span=document.createElement('span'),sm=document.createElement('small');span.textContent=a;sm.textContent=b;span.append(document.createElement('br'),sm);r.append(span);el.append(r);return r
}
function lot(el,k){
 let l=state.lots[k],r=row(el,k+' · '+l.name+(l.online?'':' · Offline'),l.city+' · '+l.qty+' t · '+money(l.price)+'/t · ≤ '+l.upper+'% · '+(l.reviewed?'Reviewed':l.retest?'Retest requested':'Pending'),k)
 if(el===$('content')&&$('modal').classList.contains('gallery')){
 if(!photos[k]){const art=illustration(k);art.textContent='Illustrative PP';r.prepend(art)}
 btn(r,'Details',()=>inspectLot(k))
 pickButton(r,k)
 }
 if(state.role==='Buyer'&&l.online&&!state.issued)btn(r,'Exclude',()=>{$('modal').close();return runPlan({offline:[k]})})
 if(state.role==='Quality'&&!l.reviewed&&!l.retest){
 btn(r,'Review '+l.report,()=>{let parent=popup('Lot '+k+' · '+l.report);row(parent,l.name,l.lab+' · '+l.method+' · '+l.unit);row(parent,'Evidence source',l.fingerprint?'Scanned fields · verify original':'Manual demo fields · unverified');row(parent,'Reported range',l.nominal+'–'+l.upper+'%');btn(parent,'Accept evidence',()=>change('review',{key:k}));btn(parent,'Request retest',()=>change('retest',{key:k}))})
 }
}
function market(){
 let el=popup('PP marketplace')
 $('modal').classList.add('gallery')
 if(state.role==='Seller')btn(el,'＋ New listing',listing)
 Object.keys(state.lots).forEach(k=>lot(el,k))
}
function test(key){
 let t=key?state.tests.find(x=>x.key===key):state.tests[0];if(!t)return say('No eligible test in this plan.')
 let cost=t.yes?plan(state)?.cost-t.yes.cost:0
 let d=say('Test Before Commit · '+state.lots[t.key].name+'\nTest fee '+money(state.policy.fee)+' included below.\nPass: '+(t.yes?money(t.yes.cost):'Infeasible')+' · Fail: '+(t.no?money(t.no.cost):'Infeasible')+(cost>0?'\nPotential saving '+money(cost):''))
 if(state.role==='Quality')for(let a of ['pass','fail','inconclusive'])btn(d,'Simulate '+a,()=>change(a,{key:t.key},true))
 else btn(d,'Switch to Quality',()=>login('Quality').then(()=>test(t.key)))
}
function historyView(){let el=popup('Order history');for(let e of state.events)row(el,e.event,(e.role||'')+' · '+e.time.slice(0,16));if(!state.events.length)el.append('No changes yet.')}
function panel(open=true){
 $('assistant').hidden=!open
 $('veil').hidden=!open
 $('launch').hidden=open
 if(document.body)document.body.classList.toggle('asking',open)
 if(document.querySelector)for(const item of document.querySelectorAll('header,article,#launch'))item.inert=open
 if(!open){dictation.discard();window.speechSynthesis?.cancel()}
 else requestAnimationFrame(scrollReply)
}
$('launch').onsubmit=e=>{
 e.preventDefault()
 if(!state||busy)return
 const x=$('request').value.trim()
 $('request').value='';panel()
 if(x)guard(()=>command(x))
 else $('input').focus()
}

$('uploadNow').onclick=()=>{if(state){panel();$('file').click()}}

$('veil').onclick=()=>panel(false)
$('hide').onclick=()=>panel(false)
$('full').onclick=()=>$('assistant').classList.toggle('full')
window.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();panel();$('input').focus()}
 if(e.key==='Escape'&&!$('modal').open&&!$('login').open){panel(false);map?.collapse()}
})
function showMap(force=true,key){
 $('network').hidden=!force
 if(force){draw(key);$('network').scrollIntoView?.({behavior:'smooth',block:'center'})}
}
function title(parent,label){
 let node=document.createElement('h3');node.textContent=label;parent.append(node);return node
}
function render(){
 let p=plan(state),r=state.role,q=$('quick'),d=$('detail'),a=state.policy,entries=Object.entries(state.lots)
 let ready=entries.filter(([k,l])=>l.reviewed&&l.online),waiting=entries.filter(([k,l])=>!l.reviewed),ship=Object.entries(state.shipment)
 let main=$('primary'),aside=$('secondary'),nav=$('actions')
 for(let el of [main,aside,nav,d,q,$('metrics')])el.replaceChildren()
 $('manage').hidden=$('reset').hidden=r!=='Admin'
 $('manage').onclick=()=>guard(adminTools)
 $('reset').onclick=()=>guard(resetDemo)
 $('cancelRole').hidden=false
 refreshPrompt();$('notice').textContent=''
 $('role').textContent=r+' ↗'
 $('subtitle').textContent='CHAKAN  /  '+r.toUpperCase()+'  /  DEMO'
 $('headline').textContent={Buyer:'Procurement overview',Seller:'Inventory & opportunities',Quality:'Evidence review',Operations:'Dispatch centre',Admin:'Workspace oversight'}[r]
 $('network').hidden=r!=='Operations'
 $('detail').hidden=false
 const metric=(name,value)=>{
 let k=document.createElement('div'),label=document.createElement('small'),v=document.createElement('strong')
 label.textContent=name;v.textContent=value;k.append(label,v);$('metrics').append(k)
 }
 const metrics=(...items)=>items.forEach(pair=>metric(...pair))
 const action=(name,fn)=>btn(nav,name,fn)
 const sample=async()=>scanFile('/extract',await (await fetch('/sample.pdf')).blob())
 const upload=()=>$('file').click()
 const bar=(parent,label,value,total,unit)=>{
 let item=row(parent,label,unit)
 let meter=document.createElement('progress');meter.max=Math.max(1,total);meter.value=value;item.append(meter)
 }
 const audit=el=>{for(let e of state.events.slice(0,6))row(el,e.event,(e.role||'')+' · '+e.time.slice(0,16)+' UTC');if(!state.events.length)row(el,'No changes yet','Approved actions will appear here.')}

 if(r==='Buyer'){
 metrics(['Delivered cost',p?money(p.cost):'No match'],['Demand',a.tonnes+' t'],['Max impurity',a.limit+'%'],['Delivery',p?'Day '+p.arrival:'—'])
 action('Requirements',()=>editor(a));action('Marketplace',market);action('3D supply map',()=>showMap($('network').hidden))
 title(main,'Delivered cost breakdown')
 if(p){
 for(let [key,label] of Object.entries({material:'Material',freight:'Transport',handling:'Handling',testing:'Lab fees'}))bar(main,label,p[key],p.cost,money(p[key]))
 row(main,'Remaining budget',money(a.budget-p.cost)+' of '+money(a.budget))
 }else{row(main,'No compatible lots','Review the deadline, cost cap and quantity.');btn(main,'Edit requirements',()=>editor(a))}
 title(aside,'Test Before Commit')
 let t=state.tests[0]
 if(t){
 row(aside,'If '+t.key+' passes',t.yes?money(t.yes.cost):'No match')
 row(aside,'If '+t.key+' fails',t.no?money(t.no.cost):'No match')
 if(t.yes&&p&&p.cost>t.yes.cost)title(aside,money(p.cost-t.yes.cost)+' potential saving')
 btn(aside,'Compare outcomes',test)
 }else row(aside,'No further test available','See the order history for prior decisions.')
 }else if(r==='Seller'){
 let tonnes=entries.reduce((v,[k,l])=>v+(l.online?l.qty:0),0)
 metrics(['Listed lots',entries.length],['Available stock',tonnes+' t'],['Awaiting review',waiting.length],['Reuse matches',state.rescue.length])
 action('Add material',listing);action('Sample report',()=>command('sample report'));action('Buyer matches',rescueView)
 title(main,'PP regrind inventory')
 for(let [k] of entries.reverse())lot(main,k)
 title(aside,'Alternative buyers')
 for(let v of state.rescue)row(aside,v.buyer,'Lot '+v.key+' · '+v.qty+' t · '+v.reason)
 if(!state.rescue.length)row(aside,'No matches yet','Check again after changing the allocation.')
 title(d,'Add stock from a file');btn(d,'Attach photo or certificate',upload)
 }else if(r==='Quality'){
 metrics(['Needs review',waiting.length],['Reviewed',entries.length-waiting.length],['Older than '+a.age+' days',entries.filter(([k,l])=>l.age>a.age).length],['Open tests',state.tests.length])
 action('Upload report',upload);action('Sample report',sample);action('Simulate test',test)
 title(main,'Review queue')
 if(!waiting.length)row(main,'Queue clear','New seller submissions will appear here.')
 for(let [k,l] of waiting){row(main,l.report,l.lab+' · '+l.method+' · '+l.unit+' · '+l.nominal+'–'+l.upper+'%');lot(main,k)}
 title(main,'Evidence register')
 for(let [k,l] of entries)row(main,k+' · '+l.report,l.method+' · '+l.upper+'% upper bound · '+l.age+' days old · '+(l.linked!==k?'Lot mismatch':l.age>a.age?'Expired':l.reviewed?'Reviewed':l.retest?'Retest requested':'Pending'))
 title(aside,'Blend check');row(aside,'Buyer limit',a.limit+'%');row(aside,'Upper bound',p?p.upper.toFixed(2)+'%':'Infeasible');btn(aside,'Review scenarios',test)
 }else if(r==='Operations'){
 metrics(['Shipments',ship.length],['Freight',p?money(p.freight):'—'],['Received',ship.filter(([,s])=>['Received','Accepted','Reused'].includes(s)).length],['Reused',ship.filter(([,s])=>s==='Reused').length])
 action('Route overview',()=>showMap());action('Refresh order',()=>change('read'))
 title(main,'Allocation to Chakan')
 for(let k of p?.keys||[]){let l=state.lots[k];let leg=row(main,l.city+' → Chakan',p.q[k]+' t · '+l.km+' km quoted · '+l.days+' days',k)
 btn(leg,'Locate lot',()=>showMap(true,k))}
 title(aside,'Delivery milestones')
 if(!ship.length)row(aside,'Awaiting mock RFQs','Complete the quality and buyer approvals to start tracking.')
 for(let [key,status] of ship)bar(aside,'Lot '+key,1+['Quoted','Dispatched','Received','Accepted','Reused'].indexOf(status),5,status)
 }else{
 metrics(['Demo roles',5],['Online reviewed lots',ready.length],['Revision',state.version],['Recorded actions',state.events.length])
 action('Inventory',market);action('Requirements',()=>editor(a))
 action('Check service',async()=>{let r=await api('read');say('API connected · revision '+r.version)})
 title(main,'Role permissions')
 for(let [name,scope] of Object.entries({Buyer:'Requirements, allocation and mock RFQs',Seller:'Register stock and evidence',Quality:'Review evidence and approve quality',Operations:'Advance simulated shipments',Admin:'Manage lots, set requirements, review activity and reset the demo'}))row(main,name,scope)
 title(aside,'Recent activity');audit(aside)
 title(d,'Sandbox access');row(d,'Open role switching','Demo accounts share a single simulated order. Use sample information only.')
 }
 action('Activity log',historyView)
 if(['Buyer','Quality','Operations'].includes(r)){
 title(d,state.issued?'Order tracking':'Order approval')
 for(let k of p?.keys||[])lot(d,k)
 if(p&&!state.issued){
 let n=state.approvals.length,needed=n?'Buyer':'Quality'
 if(r===needed)btn(d,['Approve quality','Approve plan','Issue mock RFQs'][n],()=>change(['quality','buyer','issue'][n]))
 else btn(d,'Review as '+needed,async()=>{await login(needed);prepareQuotes()})
 }
 }
 if(['Buyer','Operations'].includes(r))for(let [key,status] of ship){
 let el=row(d,'Lot '+key,status)
 btn(el,'RFQ PDF',()=>downloadQuote(key))
 let target={Quoted:'Dispatched',Dispatched:'Received',Received:'Accepted',Accepted:'Reused'}[status]
 if(target&&r==='Operations')btn(el,target,()=>change('advance',{key,target}))
 }
 if(typeof updateFloor==='function')updateFloor(state)
 if(r==='Operations')draw()
}
async function login(role){
 $('error').textContent='Opening '+role+'…'
 for(const button of $('choices').children)button.disabled=true
 try{await change('login',{role});$('error').textContent=''}
 finally{for(const button of $('choices').children)button.disabled=false}
 if(document.body)window.scrollTo(0,0)
 pending='';panel(false)}
for(let [r,label] of Object.entries({Buyer:'Plan a purchase',Seller:'Publish PP lots',Quality:'Review evidence',Operations:'Track shipments',Admin:'Manage demo'}))btn($('choices'),r+'   /   '+label,()=>state?login(r):startWorkspace(r))
$('cancelRole').onclick=()=>$('login').close()
$('role').onclick=()=>{$('error').textContent=busy?'Finishing the previous action…':'';$('login').showModal()}
$('login').oncancel=e=>{if(!state)e.preventDefault()}
$('close').onclick=()=>$('modal').close();$('theme').onclick=()=>document.body.classList.toggle('dark')
$('sound').onclick=()=>{voice=!voice;$('sound').textContent=voice?'Audio on':'Audio off';window.speechSynthesis?.cancel()}

let pending=''
function askFor(field,message){
 pending=field
 say(message)
}
function assist(x){
 let p=plan(state),a=state.policy
 if(/market|suppliers|stock|माल दाखव|विक्रेता/.test(x))return market()
 if(/help|hello|^hi\b|namaste|नमस्ते|नमस्कार|what can you/.test(x)){
 let d=say('I can compare the current order, explain quality limits and check alternatives. Which decision are you working on?')
 btn(d,'Explain cost',()=>assist('cost'));btn(d,'Compare tests',test);btn(d,'Find alternatives',()=>command('supplier unavailable'));return
 }
 if(/sell|listing|बेचना|विकाय/.test(x))return state.role==='Seller'?listing():btn(say('Open the seller workspace to add a new material lot.'),'Switch to Seller',()=>login('Seller').then(listing))
 if(/report|certificate|ocr|document|फाइल/.test(x))return btn(say('Attach a quality report for field extraction or a photo for a listing.'),'Choose file',()=>$('file').click())
 if(/map|location|where|नकाशा/.test(x)){panel(false);return showMap()}
 if(/approv|rfq|shipment|track|dispatch/.test(x)){
 say(state.issued?'Mock quotes issued. Open Operations for shipment updates.':state.approvals.length===0?'Quality review is next.':state.approvals.length===1?'Buyer approval is next.':'The buyer can issue mock RFQs now.')
 return btn(feed.lastElementChild,'Open process step',()=>{panel(false);stage(state.issued?3:state.approvals.length+1)})
 }
 if(/cheaper|save|saving|bach|बचा|सस्ता|स्वस्त|कमी कर/.test(x)&&state.tests.length)return test()
 if(/budget|बजेट|बजट/.test(x)&&!/what|current|how/.test(x))return askFor('budget','What total budget in rupees should I use? Your current cap is '+money(a.budget)+'.')
 if(/quality|impurit|contamin|शुद्ध/.test(x))return say('The order allows '+a.limit+'% impurities. '+(p?'The selected blend reaches '+p.upper.toFixed(2)+'% at the upper bound.':'No qualifying blend yet.'))
 if(/need|want|buy|pahije|chahiye|हवे|चाहिए|पाहिजे|plastic|polypropylene/.test(x))return askFor('tonnes','How many tonnes of PP regrind do you need at Chakan?')
 if(/price|cost|freight|money|budget|किती|कितना|खर्च|why|explain|order|plan|delivery|total|status|show|details/.test(x)){
 if(!p)return say(summary(state))
 return say(p.keys.map(k=>state.lots[k].name+' · '+p.q[k]+' t').join('\n')+'\nMaterial '+money(p.material)+' · Freight '+money(p.freight)+' · Handling '+money(p.handling)+' · Tests '+money(p.testing)+'\nTotal '+money(p.cost)+' · '+money(a.budget-p.cost)+' under budget. Delivery on day '+p.arrival+'.')
 }
 let d=say('I couldn’t identify which part of the order to change. Your plan is unchanged.')
 btn(d,'Edit order',()=>editor(a));btn(d,'View lots',market);btn(d,'Compare tests',test)
}
async function command(text){panel();return automate(text)}
const dictation=installDictation()
function editor(fields){
 let el=popup('Chakan requirements'),inputs={}
 let labels={price:'₹ / tonne',haul:'Haul ₹',qty:'Tonnes',nominal:'Nominal %',upper:'Upper %',age:'Report age (days)',limit:'Max impurity %',days:'Delivery days',budget:'Budget ₹',report:'Report ID',name:'Supplier',city:'Plant city',km:'Distance km',tonnes:'Tonnes',split:'Allow splitting'}
 for(let [k,v] of Object.entries(fields)){
 if(!labels[k])continue
 let l=document.createElement('label'),i=document.createElement('input');l.textContent=labels[k];i.type=k==='split'?'checkbox':['name','city','report'].includes(k)?'text':'number';i.value=v;i.checked=!!v;l.append(i);inputs[k]=i;el.append(l)
 }
 btn(el,'Update plan',async()=>{
 let data={...fields};delete data.material
 for(let [k,i] of Object.entries(inputs)){
 if(i.type!=='checkbox'&&!i.value.trim())return i.focus()
 data[k]=i.type==='checkbox'?i.checked:i.type==='number'?Number(i.value):i.value.trim()
 }
 $('modal').close()
 await runPlan({policy:Object.fromEntries(Object.entries(data).filter(([k])=>['tonnes','limit','days','budget','age','split'].includes(k)))})
 })
}
function listing(){panel();return collectListing()}
$('attach').onclick=()=>$('file').click()
$('file').onchange=()=>guard(async()=>{
 const files=Array.from($('file').files);$('file').value=''
 if(!files.length)return
 panel()
 await handleFiles(files)
})
async function scanFile(url,f){
 let r=await fetch(url,{method:'POST',headers:{'X-Demo':token},body:f}),j=await r.json()
 if(!r.ok)throw Error(j.detail)
 report=j.values
 if(state.role==='Quality'){
 const el=popup('Evidence review'),doc=document.createElement('iframe')
 $('modal').classList.add('review');doc.title='Original report';doc.src=URL.createObjectURL(f)
 $('modal').addEventListener('close',()=>URL.revokeObjectURL(doc.src),{once:true})
 const info=document.createElement('div');el.append(doc,info)
 for(let [k,v] of Object.entries(report))if(k!=='fingerprint')row(info,k,String(v??'')||'Missing')
 if(j.missing?.length)row(info,'Missing fields',j.missing.join(', '))
 if(state.lots[report.linked]?.retest){
 const replacement={key:report.linked,fingerprint:report.fingerprint}
 btn(info,'Replace evidence for '+replacement.key,()=>change('replace',replacement))
 }
 row(info,'Buyer limit',state.policy.limit+'% · Check method and lot ID before approval')
 return
 }
 let d=say('Check report fields before use.\n'+Object.entries(report).filter(([k])=>k!=='fingerprint').map(([k,v])=>k+' · '+(v||'Missing')).join('\n'))
 if(report.upper!=='')say('Report upper bound '+report.upper+'% · Buyer blend limit '+state.policy.limit+'%. Check the full blend and evidence before approval.')
}

function draw(key){
 const root=$('locator')
 if(!state||$('network').hidden||!root.clientWidth)return
 map?.destroy()
 map=window.supplyScene(root,state,plan(state),inspectLot,key)
}
setupDevice()
async function startWorkspace(role){
 const box=$('startup'),retry=$('startRetry'),bar=$('startBar')
 const title=$('startTitle'),message=$('startMsg')
 box.oncancel=e=>e.preventDefault()
 retry.hidden=true
 bar.hidden=false
 title.textContent=role?'Opening '+role+' workspace':'Restoring your workspace'
 message.textContent='Please wait while we connect. After a period of inactivity, the backend may take about a minute to start. This page will open automatically.'
 if(!box.open)box.showModal()
 const slow=setTimeout(()=>{
  message.textContent='Still connecting. The backend may be starting up. Keep this tab open or explore the project overview in a new tab.'
 },12000)
 try{
  if(role)await login(role)
  else await change('read')
  box.close()
 }catch(e){
  if(e.message?.includes('expired')){
   box.close()
   if(!$('login').open)$('login').showModal()
   $('error').textContent='Demo expired. Choose a role again.'
   return
  }
  title.textContent='Could not connect'
  message.textContent=navigator.onLine===false?'You appear to be offline. Reconnect and try again.':'The backend may still be starting. Check your connection and try again in a moment.'
  bar.hidden=true
  retry.hidden=false
  retry.onclick=()=>guard(()=>startWorkspace(role))
  retry.focus()
 }finally{clearTimeout(slow)}
}
const selectedRole=new URLSearchParams(window.location?.search).get('role')
if(['Buyer','Seller','Quality','Operations','Admin'].includes(selectedRole)){
 window.history.replaceState(null,'','studio.html')
 guard(()=>startWorkspace(selectedRole))
}else if(token)guard(()=>startWorkspace())
else $('login').showModal()
function rescueView(){let el=popup('Potential reuse · simulated buyers');state.rescue.forEach(v=>row(el,v.key+' → '+v.buyer,v.qty+' t · '+v.reason))}
