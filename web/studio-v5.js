const $=id=>document.getElementById(id), money=n=>'₹'+n.toLocaleString('en-IN'), feed=$('feed')
let state,token=sessionStorage.demo||'',busy=false,voice=false,map,photo='',report={},rec,photos=JSON.parse(sessionStorage.photos||'{}')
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
 if(voice&&!user&&window.speechSynthesis){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.lang=$('lang').value;speechSynthesis.speak(u)}
 return d
}
async function api(action,body={}){
 let r=await fetch('/api/studio/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Demo':token},signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(45000):undefined,body:JSON.stringify({version:state?.version,...body})})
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
 if(action==='select'||action==='reset'||token&&action==='login'&&!s.events.length&&!s.version&&state?.version)draft=null
 if(action==='login'&&s.version===0&&state?.version){feed.replaceChildren();photos={};sessionStorage.removeItem('photos');report={};photo=''}
 state=s;token=s.token;
 $('currentPlan').textContent='Current plan · '+summary(s)
 sessionStorage.demo=token
 if(action==='reset'||(action==='login'&&!v&&state.version===0&&Object.keys(state.lots).length===10&&!state.events.length&&Object.keys(photos).length)){photos={};sessionStorage.removeItem('photos');feed.replaceChildren();report={};photo=''}
 $('modal').close();$('login').close();render()
 if(!['login','read','reset','select'].includes(action))say((state.events[0]?.event||'Ready')+'\n'+summary(state))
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
 if(state.role==='Buyer'&&l.online&&!state.issued)btn(r,'Exclude',()=>{$('modal').close();return change('toggle',{key:k},true)})
 if(state.role==='Quality'&&!l.reviewed&&!l.retest){
 btn(r,'Review '+l.report,()=>{let parent=popup('Lot '+k+' · '+l.report);row(parent,l.name,l.lab+' · '+l.method+' · '+l.unit);row(parent,'Reported range',l.nominal+'–'+l.upper+'%');btn(parent,'Accept evidence',()=>change('review',{key:k}));btn(parent,'Request retest',()=>change('retest',{key:k}))})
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
 if(document.querySelector)for(const item of document.querySelectorAll('header,article'))item.inert=open
 if(!open){rec?.stop();window.speechSynthesis?.cancel()}
 else requestAnimationFrame(scrollReply)
}
$('launch').onclick=()=>{panel($('assistant').hidden);if(!$('assistant').hidden)$('input').focus()}
$('veil').onclick=()=>panel(false)
$('hide').onclick=()=>panel(false)
$('full').onclick=()=>$('assistant').classList.toggle('full')
window.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();panel();$('input').focus()}
 if(e.key==='Escape'&&!$('modal').open&&!$('login').open){panel(false);$('locator').classList.remove('wide')}
})
function showMap(force=true){
 $('network').hidden=!force
 if(force){draw();$('network').scrollIntoView?.({behavior:'smooth',block:'center'})}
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
 btn(q,'Aditya Plant',()=>command('Tell me about Aditya Plant'));btn(q,'Order cost',()=>assist('cost'));btn(q,'Test outcomes',test);btn(q,'Marketplace',market)
 if(r==='Buyer'){
 metrics(['Delivered cost',p?money(p.cost):'No match'],['Demand',a.tonnes+' t'],['Max impurity',a.limit+'%'],['Delivery',p?'Day '+p.arrival:'—'])
 action('Requirements',()=>editor(a));action('Marketplace',market);action('Supplier delay',()=>command('Aditya unavailable'));action('Supply map',()=>showMap($('network').hidden))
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
 action('Add material',listing);action('Upload photo',upload);action('Scan report',sample);action('Buyer matches',rescueView)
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
 let output=document.createElement('small')
 btn(leg,'Road estimate',()=>routeFor(k,output));main.append(output)}
 title(aside,'Delivery milestones')
 if(!ship.length)row(aside,'Awaiting mock RFQs','Complete the quality and buyer approvals to start tracking.')
 for(let [key,status] of ship)bar(aside,'Lot '+key,1+['Quoted','Dispatched','Received','Accepted','Reused'].indexOf(status),5,status)
 }else{
 metrics(['Demo roles',5],['Online reviewed lots',ready.length],['Revision',state.version],['Recorded actions',state.events.length])
 action('Manage demo',adminTools);action('Inventory',market);action('Requirements',()=>editor(a));action('Reset demo',resetDemo)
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
 else btn(d,'Continue as '+needed,()=>login(needed))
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
 pending='';say(({Buyer:'Ask about pricing, quality or a supplier change. Try “Tell me about Aditya Plant”.',Seller:'Attach a material photograph or quality report to create a listing.',Quality:'Check pending reports in Marketplace or simulate a lab result.',Operations:'Track each shipment after the buyer issues mock RFQs.',Admin:'Review the order history or reset this demonstration.'})[role]);panel(false)}
for(let [r,label] of Object.entries({Buyer:'Plan a purchase',Seller:'Publish PP lots',Quality:'Review evidence',Operations:'Track shipments',Admin:'Manage demo'}))btn($('choices'),r+'   /   '+label,()=>login(r))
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
async function command(text){
 say(text,true)
 let x=text.toLowerCase().replace(/[०-९]/g,c=>c.charCodeAt(0)-2406).replace(/(\d),(?=\d)/g,'$1').replace(/एक लाख|one lakh/g,'1 lakh').replace(/दहा|दस|\bten\b/g,'10').replace(/चार|\bfour\b/g,'4')
 let follow=pending;pending=''
 x=x.replace(/forty thousand|चाळीस हजार|चालीस हजार/g,'40 thousand').replace(/fifteen|पंद्रह|पंधरा/g,'15').replace(/twenty|वीस|बीस/g,'20').replace(/five|पाच|पांच/g,'5').replace(/\btons?\b|टन/g,'tonne').replace(/\b(?:lacs?|lakhs?)\b/g,'lakh')
 if(follow&&/^\d+$/.test(x.trim()))x=follow==='budget'?'budget '+x:x+' tonnes'
 if(/^(?:yes|apply|confirm|करा|हो)$/i.test(x.trim()))return say('Use Apply change on the preview to confirm the exact values.')
 if(follow!=='supplier'&&!/unavailable|cannot|not |nahi|nahin|नाही|नहीं|without|exclude|stop|cancel|drop |withdraw|remove|delay|बंद|test|चाचणी|टेस्ट|tonne|%/.test(x)&&supplierAnswer(x))return
 let a=await api('interpret',{text}).catch(()=>({source:'local'}))
 if(/metal|steel|wood|paper|pet\b|hdpe|mumbai|मुंबई/.test(x))return say('This demo supports PP regrind delivered to Chakan only.')
 if(follow==='supplier'||a.intent==='withdraw'||/cannot supply|not (?:available|providing|sending|delivering|shipping)|isn't (?:available|sending)|stopped|without|drop |backed out|nahi|nahin|नाही|नहीं|unavailable|withdraw|cancel|exclude|remove|delay|बंद/.test(x)){
 let matches=Object.entries(state.lots).filter(([k,l])=>x.includes(l.name.split(' ')[0].toLowerCase())||a.supplier?.toLowerCase()===l.name.toLowerCase()||x.includes('lot '+k.toLowerCase())||k==='B'&&/आदित्य|aditya/.test(x))
 if(matches.length!==1){
 pending='supplier'
 let d=say('Which plant should I exclude from this order?')
 for(let k of plan(state)?.keys||[])btn(d,state.lots[k].name,()=>command('Exclude lot '+k))
 return
 }
 let [key,l]=matches[0];if(!l.online)return say(l.name+' is already unavailable.')
 say('Checking alternatives without '+l.name+' for this order…')
 return change('toggle',{key},true)
 }
 if(a.intent==='test'||/\btest|चाचणी|टेस्ट|बचत/.test(x))return test()
 if(a.intent==='market'||/market|suppliers|stock/.test(x))return market()
 if(a.intent==='history'||/history/.test(x))return historyView()
 if(/rescue|surplus/.test(x))return rescueView()
 let lakh=x.match(/([\d.]+)\s*(?:lakh|lac|लाख)(?:\s*(\d+)\s*(?:thousand|हजार|हज़ार))?/)
 let fields={tonnes:x.match(/(\d+)\s*(?:tons?|tonnes?|टन|टन्|t\b)/)?.[1],limit:x.match(/([\d.]+)\s*(?:%|percent|टक्के|प्रतिशत)/)?.[1],days:x.match(/(\d+)\s*(?:days?|दिवस|दिन)/)?.[1],budget:lakh?Math.round(+lakh[1]*100000+Number(lakh[2]||0)*1000):x.match(/(?:₹|rs.?|budget|बजेट|बजट|inr)\s*(\d{4,})/)?.[1]}
 let values={}
 for(let k in fields)if((fields[k]??a[k])!=null)values[k]=Number(fields[k]??a[k])
 if(/split/.test(x))values.split=true
 if(/whole/.test(x))values.split=false
 if(/tomorrow|उद्या|कल तक/.test(x))values.days=1
 if(!values.budget&&/\b\d{5,8}\b/.test(x))values.budget=Number(x.match(/\b\d{5,8}\b/)[0])
 if(!values.tonnes&&/make it|quantity|increase to|reduce to/.test(x)&&/\b\d{1,3}$/.test(x))values.tonnes=Number(x.match(/\d+$/)[0])
 if(/kg|किलो/.test(x)&&/(\d+)\s*(?:kg|किलो)/.test(x)){
 let kg=Number(x.match(/(\d+)\s*(?:kg|किलो)/)[1])
 if(kg%1000)return say('This demo allocates whole tonnes. Choose a multiple of 1,000 kg.')
 values.tonnes=kg/1000
 }
 if(!Object.keys(values).length)return assist(x)
 if(!manage())return btn(say('A buyer can change order requirements.'),'Continue as Buyer',async()=>{await login('Buyer');await command(text)})
 let p={...state.policy,...values}
 say((a.source==='local'?'Local parser':a.source+' model')+' · '+p.tonnes+' t · '+money(p.budget)+' · '+p.days+' days · ≤ '+p.limit+'%'+(p.split?' · Split lots':' · Whole lots'))
 return change('policy',p,true)
}
$('compose').onsubmit=e=>{e.preventDefault();let x=$('input').value;if(!busy){$('input').value='';guard(()=>command(x))}}
$('input').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('compose').requestSubmit()}}
$('mic').onclick=()=>{
 if(rec)return rec.stop()
 let SR=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!SR)return say('Speech recognition unavailable. Use keyboard dictation or type.')
 rec=new SR();rec.lang=$('lang').value;rec.interimResults=true
 rec.onresult=e=>{let r=e.results[0];$('input').value=r[0].transcript;if(r.isFinal)$('compose').requestSubmit()}
 rec.onerror=()=>say('Could not hear you. Check microphone access or type your request.')
 rec.onend=()=>{rec=null;$('mic').classList.remove('active');$('mic').textContent='◉ Speak'}
 rec.start();$('mic').classList.add('active');$('mic').textContent='■ Listening'
}
function editor(fields,add=false){
 let el=popup(add?'List PP regrind':'Chakan requirements'),inputs={}
 let labels={price:'₹ / tonne',haul:'Haul ₹',qty:'Tonnes',nominal:'Nominal %',upper:'Upper %',age:'Report age (days)',limit:'Max impurity %',days:'Delivery days',budget:'Budget ₹',report:'Report ID',name:'Supplier',city:'Plant city',km:'Distance km',tonnes:'Tonnes',split:'Allow splitting'}
 for(let [k,v] of Object.entries(fields)){
 if(!labels[k])continue
 let l=document.createElement('label'),i=document.createElement('input');l.textContent=labels[k];i.type=k==='split'?'checkbox':['name','city','report'].includes(k)?'text':'number';i.value=v;i.checked=!!v;l.append(i);inputs[k]=i;el.append(l)
 }
 if(add&&photo){let im=new Image();im.src=photo;el.append(im)}
 btn(el,add?'Submit for review':'Preview plan',async()=>{
 let data={...fields};delete data.material
 for(let [k,i] of Object.entries(inputs)){
 if(i.type!=='checkbox'&&!i.value.trim())return i.focus()
 data[k]=i.type==='checkbox'?i.checked:i.type==='number'?Number(i.value):i.value.trim()
 }
 $('modal').close()
 await change(add?'add':'policy',data,!add)
 if(add){if(photo){photos[Object.keys(state.lots).at(-1)]=photo;sessionStorage.photos=JSON.stringify(photos)}photo='';report={};render();market()}
 })
}
function listing(){editor({name:'',city:'',qty:'',price:'',haul:'',days:'',km:'',nominal:'',upper:'',age:'',report:'',...report},true)}
$('attach').onclick=()=>$('file').click()
$('file').onchange=()=>guard(async()=>{
 let f=$('file').files[0];$('file').value='';if(!f)return
 if(f.size>4000000)throw Error('Maximum file size 4 MB')
 if(/\.(txt|csv)$/i.test(f.name))return command((await f.text()).slice(0,1200))
 if(f.type.startsWith('image/')){
 let img=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,600/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.78)
 let d=say('Material photo · visual reference only. Confirm PP grade from evidence.');let im=new Image();im.src=photo;d.append(im);btn(d,'Scan as report',()=>{photo='';return scanFile('/api/studio-image',f)});btn(d,state.role==='Seller'?'Create listing':'Browse PP lots',state.role==='Seller'?listing:market)
 return
 }
 return scanFile('/extract',f)
})
async function scanFile(url,f){
 let r=await fetch(url,{method:'POST',body:f}),j=await r.json()
 if(!r.ok)throw Error(j.detail)
 report=j.values
 if(state.role==='Quality'){
 const el=popup('Evidence review'),doc=document.createElement('iframe')
 $('modal').classList.add('review');doc.title='Original report';doc.src=URL.createObjectURL(f)
 $('modal').addEventListener('close',()=>URL.revokeObjectURL(doc.src),{once:true})
 const info=document.createElement('div');el.append(doc,info)
 for(let [k,v] of Object.entries(report))if(k!=='fingerprint')row(info,k,String(v??'')||'Missing')
 row(info,'Buyer limit',state.policy.limit+'% · Check method and lot ID before approval')
 return
 }
 let d=say('Check report fields before use.\n'+Object.entries(report).filter(([k])=>k!=='fingerprint').map(([k,v])=>k+' · '+(v||'Missing')).join('\n'))
 if(state.role==='Seller'&&/\bPP\b|polypropylene/i.test(report.material))btn(d,'Draft listing',listing)
 else btn(d,'Compare upper bound',()=>say(report.upper&&Number(report.upper)<=state.policy.limit?'Within the individual cap. Review the method, lot and date.':'Missing or above cap. Check blend feasibility.'))
}

const coords={Chakan:[18.755,73.84],Bhosari:[18.63,73.85],Talegaon:[18.73,73.68],Ranjangaon:[18.75,74.23],Pirangut:[18.51,73.68],Pimpri:[18.62,73.8],Hinjawadi:[18.59,73.74],Kurkumbh:[18.39,74.57],Moshi:[18.67,73.86]}
const roads=new Map()
async function routeFor(k,output){
 const point=k==='J'?[18.71,73.65]:coords[state.lots[k].city]
 if(!Array.isArray(point)){output.textContent='Site coordinates unavailable';return}
 output.textContent='Requesting route…'
 try{
 const id=point.join()
 if(!roads.has(id)){
 const r=await fetch('https://router.project-osrm.org/route/v1/driving/'+point[1]+','+point[0]+';73.875,18.782?overview=simplified&geometries=geojson',{signal:AbortSignal.timeout(7000)})
 const route=(await r.json()).routes[0]
 if(!route.geometry.coordinates.length)throw Error()
 roads.set(id,route)
 }
 const road=roads.get(id)
 output.textContent=(road.distance/1000).toFixed(1)+' km · '+Math.round(road.duration/60)+' min drive · OSRM estimate only'
 draw()
 }catch{output.textContent='Routing offline · quoted distance retained'}
}

let zoom=0
function draw(){
 let el=$('map'),p=plan(state),buyer=[18.782,73.875]
 el.replaceChildren()
 if($('network').hidden||!el.clientWidth)return
 let W=el.clientWidth,H=el.clientHeight
 function xy([lat,lon]){
 return [(lon+180)/360,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2]
 }
 let sites=Object.entries(state.lots).map(([k,l])=>({k,l,pos:k==='J'?[18.71,73.65]:coords[l.city]})).filter(v=>Array.isArray(v.pos))
 let shown=zoom?sites.filter(v=>p?.keys.includes(v.k)):sites
 let pts=[buyer,...shown.map(v=>v.pos)].map(xy),xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1])
 let cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2
 let scale=Math.min(2**13*256,(W-72)/(Math.max(...xs)-Math.min(...xs)||.00001),(H-126)/(Math.max(...ys)-Math.min(...ys)||.00001))
 if(scale<=0)return
 let z=Math.floor(Math.log2(scale/256)),size=scale/2**z,left=cx*scale-W/2,top=cy*scale-H/2
 function project(pos){let [a,b]=xy(pos);return [a*scale-left,b*scale-top+6]}
 let loaded=0
 let note=document.createElement('small');note.className='mapnote';note.textContent='Pune district · coordinate view'
 for(let i=Math.floor(left/size);i<=(left+W)/size;i++)for(let j=Math.floor((top-6)/size);j<=(top+H)/size;j++){
 let tile=new Image();tile.alt='';tile.className='tile';tile.style.cssText='left:'+(i*size-left)+'px;top:'+(j*size-top+6)+'px;width:'+(size+1)+'px;height:'+(size+1)+'px'
 tile.onload=()=>{tile.style.opacity='.7';if(++loaded)note.textContent='Pune district · site map'}
 tile.src='https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png';el.append(tile)
 }
 let [bx,by]=project(buyer),paths=''
 function pin(x,y,label,title,color,fn){
 let n=btn(el,label,fn);n.className='pin';n.style.cssText='left:'+x+'px;top:'+y+'px;background:'+color;n.title=title;n.setAttribute('aria-label',title)
 }
 let occupied=[[bx,by]]
 for(let {k,l,pos} of sites.sort((a,b)=>Number(!!p?.keys.includes(b.k))-Number(!!p?.keys.includes(a.k)))){
 let [x,y]=project(pos),selected=p?.keys.includes(k)
 if(x<9||x>W-9||y<12||y>H-10)continue
 let ox=x,oy=y
 for(let n=1;n<=55&&occupied.some(([a,b])=>Math.hypot(x-a,y-b)<31);n++){
 x=Math.max(16,Math.min(W-16,ox+Math.cos(n*2.4)*16*Math.sqrt(n)))
 y=Math.max(46,Math.min(H-45,oy+Math.sin(n*2.4)*16*Math.sqrt(n)))
 }
 occupied.push([x,y])
 if(x!==ox)paths+='<path stroke="#769e8d" d="M'+x+' '+y+'L'+ox+' '+oy+'"/>'
 let route=roads.get(pos.join())
 if(selected&&route){
 let points=route.geometry.coordinates.map(([lon,lat])=>project([lat,lon]).join(',')).join(' ')
 paths+='<polyline class="route" points="'+points+'" stroke="#006349" stroke-width="4" stroke-dasharray="11 4"/>'
 }else if(selected)paths+='<path class="route" stroke="#006349" stroke-width="4" stroke-dasharray="9 5" d="M'+x+' '+y+' Q'+((x+bx)/2)+' '+(y+28)+' '+bx+' '+by+'"/>'
 pin(x,y,k,l.name+' · '+l.city,!l.online?'#b63535':selected?'#006749':'#52656a',()=>lot(popup('Lot '+k),k))
 }
 el.insertAdjacentHTML('beforeend','<svg width="100%" height="100%" fill="none" aria-hidden="true">'+paths+'</svg>')
 pin(bx,by,'◆','Chakan buyer','#443cca',()=>say('Chakan plant · '+summary(state)))
 el.append(note)
}
$('focusMap').onclick=()=>{zoom=1-zoom;$('focusMap').textContent=zoom?'All sites':'Focus plan';draw()}
$('expand').onclick=()=>{let w=$('map').parentNode.classList.toggle('wide');$('expand').textContent=w?'Collapse':'⛶ Expand';draw()}
new ResizeObserver(()=>{if(state)draw()}).observe($('map'))
const selectedRole=new URLSearchParams(window.location?.search).get('role')
if(['Buyer','Seller','Quality','Operations','Admin'].includes(selectedRole)){
 window.history.replaceState(null,'','studio.html')
 guard(async()=>{try{await login(selectedRole)}catch(e){$('login').showModal();throw e}})
}else if(token)guard(async()=>{try{await change('read')}catch{$('login').showModal()}})
else $('login').showModal()
function rescueView(){let el=popup('Potential reuse');state.rescue.forEach(v=>row(el,v.key+' → '+v.buyer,v.qty+' t · '+v.reason))}
