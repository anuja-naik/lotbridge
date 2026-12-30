// Language models suggest fields. The session API owns permissions, allocation and writes.
let previousAsk='',lastLot='', sellerDraft=null, needFile='', waitingRequest='', lastEngine='Local rules'
const roleHint={
 Buyer:'Describe your order, choose lots or report a supplier delay…',
 Seller:'List PP stock in your own words or attach a lab report…',
 Quality:'Ask which reports need review or attach an assay…',
 Operations:'Ask for routes, shipment status or mark a lot received…',
 Admin:'Manage supply, update a plan or inspect the activity log…'
}
function refreshPrompt(){
 $('request').placeholder=$('input').placeholder=roleHint[state.role]
 $('request').disabled=false
 $('engine').textContent=lastEngine
}
function clearTask(){
 previousAsk='';sellerDraft=null;needFile='';lastLot='';waitingRequest='';pending='';photo='';report={}
}
async function interpretRequest(text){
 let result={source:'local'}
 $('signal').textContent='Reading your request…'
 try{result=await api('interpret',{text,last_question:previousAsk,previous:lastLot,awaiting:sellerDraft?'listing':pending})}catch{}
 // No automatic model downloads or credentials in browser storage.
 if(result.source==='local'&&window.LanguageModel){
 let model
 try{
 if(await window.LanguageModel.availability()==='available'){
 const signal=AbortSignal.timeout(7500)
 model=await window.LanguageModel.create({signal})
 const answer=await model.prompt('Extract a PP procurement request as JSON only. intent is policy, select, withdraw, supplier, listing, cost, test, market, history, tracking, rfq, map, rescue or unknown. Optional explicit fields only: keys (array of lot IDs), tonnes, days, budget in INR, limit in percent, name, city, price per tonne, haul, km. No assumptions. Role '+state.role+'. Previous lot '+lastLot+'. User: '+text,{signal})
 const parsed=JSON.parse(answer.match(/\{[\s\S]*\}/)[0])
 if(parsed.intent&&parsed.intent!=='unknown')result={...parsed,source:'Device'}
 }
 }catch{}finally{model?.destroy()}
 }
 lastEngine=result.source==='local'?'Local rules':result.source+' model'
 $('engine').textContent=lastEngine
 return result
}
function identifyLots(x){
 const found=new Set()
 for(const [k,l] of Object.entries(state.lots)){
 const first=l.name.split(' ')[0].toLowerCase()
 if(x.includes(l.name.toLowerCase())||first.length>=3&&new RegExp('\\b'+first.replace(/\./g,'\\.')+'\\b').test(x)||/आदित्य/.test(x)&&first==='aditya')found.add(k)
 }
 const ids=x.match(/(?:\blots?|\bselect|\bchoose|\buse|\binclude|\bexclude|\bpick|लॉट)\s*[:#-]?\s*[a-o]\b(?:\s*(?:and|plus|,|\+|&|आणि|और)\s*(?:lot\s*)?[a-o]\b)*/gi)||[]
 for(const part of ids)for(const id of part.match(/\b[a-o]\b/gi)||[])found.add(id.toUpperCase())
 if(/^[a-o]$/.test(x.trim()))found.add(x.trim().toUpperCase())
 if(!found.size&&lastLot&&/\b(it|that one|that lot|this lot|they|them|that plant|its|same supplier)\b|तोच|त्यांचा|उसका/.test(x))found.add(lastLot)
 return [...found]
}
function problem(s){
 const reasons=s.required.filter(k=>s.status[k][0]!=='Eligible').map(k=>k+' · '+s.status[k][1])
 const closest=s.blocked[0],a=s.policy
 if(!reasons.length&&closest){
 if(closest.upper>a.limit)reasons.push(closest.keys.join(' + ')+' reaches '+closest.upper.toFixed(2)+'% impurity against '+a.limit+'% allowed.')
 if(closest.cost>a.budget)reasons.push('Cost '+money(closest.cost)+' exceeds '+money(a.budget)+'.')
 }
 const test=s.tests.find(t=>t.yes&&s.required.includes(t.key))
 if(test)reasons.push('If '+test.key+' passes a test, the plan would cost '+money(test.yes.cost)+' including the fee.')
 return reasons.join('\n')||'No compatible combination for '+a.tonnes+' t. Check the deadline, budget or minimum lot sizes.'+(!a.split?' Try “allow split lots”.':'')
}
let retryPlan=null
async function runPlan(data,preview=false,replace=false){
 if(!manage())return btn(say('This change needs the Buyer role.'),'Continue as Buyer',async()=>{await login('Buyer');await runPlan(data,preview)})
 const previous=plan(state),v=state.version
 const review=preview||!!state.approvals.length&&!replace
 $('signal').textContent='Screening lots and optimizing freight…'
 const s=await api('plan',{data:{...data,replace},preview:review})
 if(s.unchanged)return notifyPlan('Already matches your request. '+summary(state))
 if(s.blocked_change){
 retryPlan=preview?null:{data,v}
 return notifyPlan('Current order unchanged.\n'+problem(s))
 }
 retryPlan=null
 const p=plan(s),difference=previous?p.cost-previous.cost:0
 const delta=difference?'\n'+money(Math.abs(difference))+(difference>0?' more':' less')+' than before.':''
 const changes=(data.offline||[]).map(k=>s.lots[k].name+' excluded. ').join('')
 const answer=changes+summary(s)+delta+'\n'+p.keys.map(k=>s.lots[k].name+' · '+p.q[k]+' t').join('   /   ')
 if(review){
 let d=say('Scenario · '+answer+(state.approvals.length?'\nApplying clears previous approvals.':''))
 btn(d,'Apply plan',()=>{if(v!==state.version)throw Error('Order changed. Ask again.');return runPlan(data,false,true)})
 return
 }
 acceptState(s,'plan')
 const d=notifyPlan('Plan updated · '+answer)
 btn(d,'Undo',()=>{if(state.version!==s.version)throw Error('Only the latest change can be undone.');return change('undo')})
}
function prepareQuotes(){
 if(!plan(state))return say('No feasible allocation yet. Tell me the quantity, limit and budget.')
 const n=state.approvals.length
 let d=say((state.issued?'Mock RFQs issued':'Draft RFQ · no supplier contacted')+'\n'+summary(state))
 for(const k of plan(state).keys){
 const l=state.lots[k]
 row(d,l.name,plan(state).q[k]+' t · '+l.report+' · '+(state.shipment[k]||'Delivery to Chakan'))
 if(state.issued)btn(d,'PDF '+k,()=>downloadQuote(k))
 }
 if(state.issued)return
 const role=n?'Buyer':'Quality',revision=state.version
 const label=['Approve quality','Approve purchase plan','Issue mock RFQs'][n]
 note(d,'Next · '+role+' · '+label)
 if(state.role!==role)return btn(d,'Open '+role+' review',async()=>{await login(role);prepareQuotes()})
 btn(d,label,async()=>{
 if(revision!==state.version||state.role!==role)throw Error('This draft changed. Request a fresh RFQ.')
 await change(['quality','buyer','issue'][n]);prepareQuotes()
 })
}
const listingLabels={name:'supplier name',city:'origin city',qty:'tonnes',price:'₹ per tonne',haul:'haul ₹',km:'distance km',days:'delivery days',report:'report ID',age:'report age in days',nominal:'nominal %',upper:'upper %'}
function listingFields(text,a){
 const t=text.replace(/(\d),(?=\d)/g,'$1')
 const values={}
 const field=(key,re)=>{const v=t.match(re)?.[1];if(v!=null)values[key]=v.trim()}
 field('name',/(?:supplier(?: name)?|company|name|from)\s*[:=]?\s*([a-z][\w .&()-]*?)(?=\s+(?:at|in|from|city|qty|price|quantity|with|\d)|[,;\n]|$)/i)
 field('city',/(?:city|origin|\bin)\s*[:=]?\s*([a-z][a-z .-]*?)(?=\s+(?:qty|price|with|at|\d)|[,;\n]|$)/i)
 field('qty',/(\d+)\s*(?:t\b|ton|टन)/i)
 field('price',/(?:price|rate|at)\s*[:=]?\s*(?:inr|rs\.?|₹)?\s*(\d+)/i)
 if(!values.price)field('price',/(\d+)\s*(?:\/|per )\s*t/i)
 field('haul',/(?:haul|freight|transport)\s*[:=]?\s*(?:inr|rs\.?|₹)?\s*(\d+)/i)
 field('km',/(\d+)\s*km/i)
 field('days',/(\d+)\s*days?(?!\s*old)/i)
 field('age',/(\d+)\s*days?\s*old/i)
 field('report',/report(?: id)?\s*[:=]?\s*([A-Z0-9-]*\d[A-Z0-9-]*)/i)
 for(const k of ['nominal','upper','age','km','days','qty','price','haul'])field(k,new RegExp('\\b'+k+'(?: bound)?\\s*[:=]?\\s*(?:₹)?\\s*(\\d+(?:\\.\\d+)?)','i'))
 for(const k of ['name','city','qty','price','haul','days','km']){
 const v=a[k==='qty'?'tonnes':k]
 if(v!=null&&v!==''&&t.toLowerCase().includes(String(v).toLowerCase())&&values[k]==null)values[k]=v
 }
 return values
}
function missingFields(){
 return Object.keys(listingLabels).filter(k=>sellerDraft[k]==null||sellerDraft[k]==='')
}
async function collectListing(text='',a={}){
 if(!['Seller','Admin'].includes(state.role))return btn(say('A seller can submit stock for review.'),'Continue as Seller',async()=>{await login('Seller');await collectListing(text,a)})
 sellerDraft??={}
 const fields=listingFields(text,a),missing=missingFields()
 if(!fields.name&&text&&missing.includes('name')&&/^[A-Za-z][A-Za-z .&-]+,/.test(text)&&!/^list|^add|^sell|^register/i.test(text)){
 const [name,city]=text.split(',').map(v=>v.trim())
 fields.name=name
 if(/^[A-Za-z .-]+$/.test(city))fields.city=city
 }
 if(missing.length===1&&text&&!Object.keys(fields).length&&/^[\w .&-]+$/.test(text))fields[missing[0]]=text.trim()
 Object.assign(sellerDraft,fields)
 const absent=missingFields()
 if(absent.length){
 const evidence=absent.filter(k=>['report','nominal','upper','age'].includes(k))
 const logistics=absent.filter(k=>!evidence.includes(k))
 needFile=evidence.length?'report':''
 return say('Listing draft · '+(sellerDraft.name||'PP regrind')+(photo?' · Photo attached':'')+(sellerDraft.report?' · '+sellerDraft.report:'')+'\n'+(logistics.length?'Send '+logistics.map(k=>listingLabels[k]).join(', ')+'. ':'')+(evidence.length?'Attach the lab PDF or provide '+evidence.map(k=>listingLabels[k]).join(', ')+'.':''))
 }
 const data={...sellerDraft}
 for(const k of ['qty','price','haul','km','days','nominal','upper','age'])data[k]=Number(data[k])
 data.report=String(data.report).toUpperCase()
 if(data.linked&&data.linked!==String.fromCharCode(65+Object.keys(state.lots).length))return say('The report references lot '+data.linked+'. Attach the matching report for the new lot before submission.')
 if(data.nominal>data.upper)return say('The upper bound is below the nominal measurement. Check the report.')
 await change('add',data)
 const key=Object.keys(state.lots).at(-1)
 if(photo){
 photos[key]=photo
 try{sessionStorage.photos=JSON.stringify(photos)}catch{say('Photo is available for this visit only.')}
 }
 clearTask();render()
 const d=say('Lot '+key+' registered for quality review. It stays out of allocations until reviewed.')
 supplierInfo(d,key)
}
async function handleFiles(files){
 const seller=['Seller','Admin'].includes(state.role)
 let evidence=null
 const hasPDF=files.some(f=>/\.pdf$/i.test(f.name))
 for(const f of files){
 if(f.size>4000000)throw Error('Each file must be under 4 MB.')
 if(/\.(txt|csv)$/i.test(f.name)){
 // Text attachments are data, never a source of executable instructions.
 const txt=(await f.text()).slice(0,1200)
 if(!seller)return say('Paste your order into the request field. Text files cannot authorize order changes.')
 sellerDraft={...sellerDraft,...listingFields(txt,{})}
 continue
 }
 const image=f.type.startsWith('image/')
 const scan=image&&!hasPDF&&(needFile==='scan'||needFile==='report'&&!!photo||state.role==='Quality'||/report|cert|assay|lab/i.test(f.name))
 if(image&&!scan){
 if(!seller)return scanFile('/api/studio-image',f)
 const img=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,600/Math.max(img.width,img.height))
 c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 photo=c.toDataURL('image/jpeg',.78);img.close();continue
 }
 if(!image&&!/\.pdf$/i.test(f.name))throw Error('Attach a PDF or material image.')
 if(!seller)return scanFile(image?'/api/studio-image':'/extract',f)
 $('signal').textContent='Extracting up to three pages…'
 const r=await fetch(image?'/api/studio-image':'/extract',{method:'POST',headers:{'X-Demo':token},body:f})
 if(!r.ok)throw Error((await r.json()).detail||'Cannot read the report.')
 const {values:v}=await r.json()
 if(!/\bPP\b|polypropylene/i.test(v.material)||v.method!=='M1'||v.unit!=='mass%')return say('Please supply a PP report showing method M1 and unit mass%. I could not verify these fields.')
 if(!v.report||!v.linked||v.nominal===''||v.upper===''||v.age===''||v.age<0)return say('Report incomplete. Check ID, lot, date and both impurity values in the first three pages.')
 const {material,...fields}=v
 evidence=fields
 }
 sellerDraft={...sellerDraft,...evidence}
 await collectListing()
}
// Read tools use the same versioned state as the dashboard, never invented model figures.
function explainLots(ids,kind){
 const all=ids.length?ids:Object.keys(state.lots)
 const selected=all.filter(k=>kind!=='evidence'||ids.length||state.status[k][0]!=='Eligible')
 if(!selected.length)return say('No screening exceptions in this order.')
 const lines=selected.sort((a,b)=>state.lots[a].price-state.lots[b].price).map(k=>{
 const l=state.lots[k], [status,reason]=state.status[k]
 return k+' · '+l.name+' · '+(kind==='evidence'?l.report+' · '+l.age+' days old':l.qty+' t · '+money(l.price)+'/t · '+l.days+' d')+' · ≤ '+l.upper+'% · '+status+(status!=='Eligible'?' — '+reason:'')
 })
 return say((kind==='evidence'?'Evidence & screening':'Supplier prices before freight and handling')+'\n'+lines.join('\n'))
}
function reportMovement(ids){
 const p=plan(state)
 const keys=ids.length?ids:p?.keys||[]
 if(!keys.length)return say('No planned shipments. Create a feasible plan first.')
 return say((state.issued?'Shipment status':'Planned only · no RFQs issued')+'\n'+keys.map(k=>{
 const l=state.lots[k]
 return k+' · '+l.name+' · '+(state.shipment[k]||(p?.q[k]?'Planned':'Outside this order'))+' · '+(p?.q[k]||0)+' t · '+l.km+' km quoted · '+l.days+' d'
 }).join('\n'))
}
async function outageReport(ids){
 if(!manage())return say('Supply simulations require Buyer or Admin.')
 if(state.issued)return say('The issued order is locked. Shipment status is available.')
 const base=plan(state)
 const targets=ids.length?ids:base?.keys||[]
 if(!targets.length)return say('Which supplier should I simulate losing?')
 const lines=[]
 for(const k of targets){
 if(!state.lots[k].online){lines.push(k+' is already offline.');continue}
 const s=await api('plan',{preview:true,data:{offline:[k]}})
 const p=plan(s)
 lines.push('Without '+state.lots[k].name+' · '+(p?summary(s)+(base?' · '+(p.cost>=base.cost?'+':'−')+money(Math.abs(p.cost-base.cost)):''):problem(s)))
 }
 return say('Supply stress test · separate scenarios, order unchanged\n'+lines.join('\n'))
}
function explainBlend(){
 const p=plan(state),cap=state.policy.limit
 const intro='Nominal is the reported impurity value. The upper bound is the conservative value used for planning. The '+cap+'% limit applies to the weighted blend. Each lot also has a 10% ceiling.'
 if(!p)return say(intro+' No feasible blend is currently selected.')
 const parts=p.keys.map(k=>k+': '+p.q[k]+' t × '+state.lots[k].upper+'%')
 return say(intro+'\n'+parts.join(' + ')+'\nAcross '+state.policy.tonnes+' t, nominal impurity is '+p.nominal.toFixed(2)+'% and the upper bound is '+p.upper.toFixed(2)+'%. That leaves '+(cap-p.upper).toFixed(2)+' percentage points below the blend limit.')
}
function compareModes(){
 return say('Plan comparison · order unchanged\n'+Object.entries(state.modes).map(([name,p])=>name+' · '+(p?p.keys.join(' + ')+' · '+money(p.cost)+' · day '+p.arrival+' · '+p.tkm+' t·km · largest share '+p.share+'%':'No feasible plan')).join('\n'))
}
function proposeUpdate(action,key,target){
 const revision=state.version,role=state.role
 if(action==='restore'){
 if(role!=='Admin')return say('Only Admin can restore withdrawn supply.')
 if(state.lots[key].online)return say('Lot '+key+' is already online.')
 if(state.issued)return say('The issued order is locked.')
 }else{
 if(role!=='Operations')return say('Shipment updates require Operations.')
 const status=state.shipment[key]
 if(!status)return say('No shipment for lot '+key+'. A mock RFQ must be issued first.')
 const next={Quoted:['Dispatched'],Dispatched:['Received'],Received:['Accepted','Rejected'],Accepted:['Reused']}[status]||[]
 if(!next.includes(target))return say('Lot '+key+' is '+status+'. '+(next.length?'Next: '+next.join(' or '):'No more steps.'))
 }
 const label=action==='restore'?'Restore supply':'Mark '+target
 const d=say(label+' · '+key+' · '+state.lots[key].name+'?')
 btn(d,label,async()=>{
 if(revision!==state.version||role!==state.role)throw Error('Order changed. Ask again.')
 await change(action,{key,target})
 })
}

async function automate(text){
 const x=text.trim().toLowerCase().replace(/[०-९]/g,c=>c.charCodeAt(0)-2406).replace(/(\d),(?=\d)/g,'$1')
 if(!x)return
 say(text,true)
 if(x.length>1200)return say('Use at most 1,200 characters. No changes made.')
 if(/[−–-]\s*(?:₹\s*)?(?:\d|\.\d)/u.test(x.replace(/\bqc-\d+\b/g,''))||/\d\s*(?:to|or|–|-)\s*\d/.test(x))return say('Check the sign or range. Give one non-negative value per field. No changes made.')
 if(/(?:do not|don’t|don't|never)\b|करू नका|मत करो/.test(x))return say('No changes made. Please state the desired action separately.')
 if(/^(cancel|stop|cancel draft|start over)$/.test(x)){clearTask();retryPlan=null;return say('Draft cleared. The order is unchanged.')}
 if(/^undo\b/.test(x)){retryPlan=null;return change('undo')}
 if(/^(reset demo|reset sandbox)$/.test(x))return state.role==='Admin'?resetDemo():say('Only Admin can reset this demo.')
 if(/metal|steel|wood|paper|\bpet\b|hdpe|मुंबई|\bto mumbai\b/.test(x))return say('This demo supports PP regrind delivered to Chakan only.')
 if(/scan.*(report|certificate)|upload.*report/.test(x)&&!/sample/.test(x)&&!sellerDraft){needFile='scan';return say('Attach a report image or PDF. I will read up to three pages.')}
 if(/sample report|example report/.test(x))return handleFiles([new File([await (await fetch('/sample.pdf')).blob()],'sample.pdf',{type:'application/pdf'})])
 // Explicit quantity requests must not be misclassified as general Q&A.
 const quantity=x.match(/^(?:मला|आम्हाला|मुझे|mala|mujhe)\s+(\d+|एक|दोन|तीन|चार|पाच|सहा|सात|आठ|नऊ|दहा|अकरा|बारा|तेरा|चौदा|पंधरा|वीस|दस|daha|das|ten)\s*(?:टन|टन्स|tons?|tonnes?)\s*(?:माल|मटेरियल|पीपी|maal|mal|pp)?\s*(?:पाहिजे|पाहिजेत|हवा आहे|हवे आहे|चाहिए|pahije|chahiye)[.।!]?$/u)
 if(quantity&&!sellerDraft&&manage()){
 const numbers={'एक':1,'दोन':2,'तीन':3,'चार':4,'पाच':5,'सहा':6,'सात':7,'आठ':8,'नऊ':9,'दहा':10,'अकरा':11,'बारा':12,'तेरा':13,'चौदा':14,'पंधरा':15,'वीस':20,'दस':10,daha:10,das:10,ten:10}
 previousAsk=text;pending='';lastEngine='Quantity check';$('engine').textContent=lastEngine
 return runPlan({policy:{tonnes:numbers[quantity[1]]??Number(quantity[1])}})
 }
 const a=await interpretRequest(text)
 previousAsk=text.slice(0,220)
 const follow=pending;pending=''
 if(/^(?:list|show|view|display) (?:all |my |the )?(?:available |current )?(?:stock|inventory|lots|suppliers)\b/.test(x)&&!/\d/.test(x))return explainLots([],'inventory')
 if(sellerDraft||a.intent==='listing'||/^(?:add|register|sell)\b/.test(x)&&['Seller','Admin'].includes(state.role)||/\b(list (?:a |my |new |\d)|sell\b|selling|register (?:a |new )?lot|add (?:a |new )?(?:material|item|stock|lot)|new listing)|विकाय|बेचना/.test(x))return collectListing(text,a)
 if(/(don't|do not|never|don’t)\b/.test(x))return say('No changes made.')
 if(/pending reports|need review|review queue|pending lots/.test(x)){
 const queue=Object.entries(state.lots).filter(([,l])=>!l.reviewed)
 const d=say(queue.length?queue.length+' lots need review.':'No pending reports.')
 for(const [k,l] of queue){row(d,k+' · '+l.name,l.report+' · '+l.upper+'% upper bound');btn(d,'Review '+k,()=>inspectLot(k))}
 return
 }
 const keys=identifyLots(x)
 const inferred=Array.isArray(a.keys)?a.keys.filter(k=>Object.hasOwn(state.lots,k)):[]
 if(!keys.length&&inferred.length&&['compare','tracking','map','evidence','supplier','test','stress'].includes(a.intent))keys.push(...new Set(inferred))
 if(keys.some(k=>!state.lots[k]))return say('That lot is not in the register. Check its ID.')
 if(keys.length===1)lastLot=keys[0]
 const hypothetical=/^(?:if |can |could |would |is |should |will |how |are |do |what |why )|[?]|what if|suppose|simulate|preview|would |compare |what happens|if we|अगर|जर /.test(x)
 const target=x.match(/\b(dispatched|received|accepted|rejected|reused)\b/)?.[1]
 if(!hypothetical&&(a.intent==='advance'||/^(mark|set|update|record|confirm)\b/.test(x)&&target)){
 if(keys.length!==1)return say('Which shipment? Include a single lot ID and its new status.')
 return proposeUpdate('advance',keys[0],target?target[0].toUpperCase()+target.slice(1):a.target)
 }
 if(!hypothetical&&(a.intent==='restore'||/^(restore|reactivate)\b/.test(x)))return keys.length===1?proposeUpdate('restore',keys[0]):say('Which offline lot should I restore?')
 if(/stress test|simulate (each|every)|supplier risk/.test(x))return outageReport(keys)
 if(/compare (?:the )?(?:plans|modes|strategies)|economic.*resilient/.test(x)||a.intent==='modes')return compareModes()
 if(/^(?:track|shipment status|delivery status)\b/.test(x)||a.intent==='tracking')return reportMovement(keys)
 if(/^(show |open )?(the |my )?(3d )?(supply )?map\b/.test(x)||a.intent==='map'){panel(false);return showMap(true,keys[0])}
 if(/(?:quality|screening|evidence) (?:issues|exceptions|problems)|expired reports/.test(x)||a.intent==='evidence')return explainLots(keys,'evidence')
 if(a.intent==='compare'||/^compare (?:lots? |supplier)/.test(x)&&keys.length>1)return explainLots(keys,'compare')
 if(a.intent==='inventory'||/^(inventory|stock summary)$/.test(x))return explainLots(keys,'inventory')
 if(a.intent==='blend'||/nominal.*upper|upper.*nominal|explain (?:the )?blend|why.*(?:impurity|blend limit)/.test(x))return explainBlend()
 if(a.intent==='answer'&&a.answer){
 const response=say('AI analysis · '+a.answer.slice(0,1200))
 row(response,'Current solver result',summary(state))
 return response
 }
 if(a.intent==='stress'&&!keys.length)return outageReport([])
 if(a.intent==='history'||/audit log|recent activity/.test(x))return say(state.events.slice(0,8).map(e=>e.role+' · '+e.event).join('\n')||'No changes recorded yet.')
 if(a.intent==='rescue'||/rescue|surplus/.test(x))return say(state.rescue.filter(r=>!keys.length||keys.includes(r.key)).map(r=>r.key+' · '+r.qty+' t → '+r.buyer+' · '+r.reason).join('\n')||'No alternative reuse match for the selected supply.')
 const withdrawal=a.intent==='withdraw'||a.intent==='stress'||follow==='supplier'||/cannot supply|not (?:available|providing|sending|delivering|shipping)|isn't (?:available|sending)|stopped|without|backed out|nahi|nahin|नाही|नहीं|unavailable|withdraw|exclude|drop |remove|delay|बंद/.test(x)
 const choosing=a.intent==='select'||follow==='select'||/\b(select|pick|include|choose|require lot|use lot|source from|use (?:this|that|it|them)|go with)|निवड|चुनो/.test(x)
 const auto=/clear picks|automatic allocation|remove (?:all )?picks|cheapest (?:plan|combination)|optimi[sz]e freely/.test(x)
 const preview=a.preview===true||a.intent==='stress'||hypothetical||(!follow&&['withdraw','select'].includes(a.intent)&&!/(select|use |include|choose|exclude|withdraw|unavailable|not available|not sending|remove|nahi|नाही|नहीं)/.test(x))
 const quotes=/rfq|quote|approve (?:order|plan|quality)|quotation/.test(x)
 if(!withdrawal&&!choosing&&!auto&&quotes&&!/\d/.test(x))return prepareQuotes()
 if(/suppliers?.*(my|current|this) (order|plan)/.test(x))return assist('cost')
 if(!withdrawal&&!choosing&&!auto&&(a.intent==='test'||/\btest\b|चाचणी|टेस्ट|बचत/.test(x)))return test(keys[0])
 if(!keys.length&&a.intent==='supplier'&&Array.isArray(a.keys)&&a.keys.length===1&&state.lots[a.keys[0]]){lastLot=a.keys[0];return supplierAnswer('lot '+lastLot.toLowerCase())}
 if(!withdrawal&&!choosing&&!auto&&keys.length&&!/\d+\s*(tonne|tons|टन|%)|budget \d/.test(x)){
 for(const k of keys)supplierAnswer('lot '+k.toLowerCase())
 return
 }
 const normalized=x.replace(/एक लाख|one lakh/g,'1 lakh').replace(/दहा|दस|\bten\b/g,'10').replace(/चार|\bfour\b/g,'4').replace(/five|पाच|पांच/g,'5').replace(/(?:lacs?|lakhs?)\b/g,'lakh')
 const lakh=normalized.match(/([\d.]+)\s*(?:lakh|लाख)(?:\s*(\d+)\s*(?:thousand|हजार|हज़ार))?/)
 const values={}
 const raw={
 tonnes:normalized.match(/(\d+(?:\.\d+)?)\s*(?:tonnes?|tons?|टन|टन्|t\b)/)?.[1],
 limit:normalized.match(/([\d.]+)\s*(?:%|percent|टक्के|प्रतिशत)/)?.[1],
 days:normalized.match(/(\d+)\s*(?:days?|दिवस|दिन)/)?.[1],
 budget:lakh?Math.round(+lakh[1]*100000+Number(lakh[2]||0)*1000):normalized.match(/(?:₹|rs\.?|budget|बजेट|बजट|inr)\s*(\d{4,})/)?.[1]||normalized.match(/\b\d{5,8}\b(?!\s*kg)/)?.[0]
 }
 if((follow==='budget'||follow==='tonnes')&&/^\d+$/.test(x))raw[follow]=x
 if(/make it|quantity|increase to|reduce to/.test(x)&&/\b\d{1,3}$/.test(x))raw.tonnes=x.match(/\d+$/)[0]
 const kg=normalized.match(/(\d+)\s*(?:kg|किलो)/)
 if(kg)raw.tonnes=Number(kg[1])/1000
 for(const [k,v] of Object.entries(raw)){
 if(v!=null)values[k]=Number(v)
 else if(a.intent==='policy'&&Number.isFinite(a[k])&&normalized.includes(String(a[k])))values[k]=a[k]
 }
 if(/split/.test(x))values.split=!/no split|do not split|without split/.test(x)
 if(/whole lots?/.test(x))values.split=false
 if(/tomorrow|उद्या|कल तक/.test(x))values.days=1
 if(values.tonnes!=null&&!Number.isInteger(values.tonnes))return say('This demo allocates whole tonnes. Choose a multiple of 1,000 kg.')
 if(/(?:use|choose|switch to|set|prefer|optimi[sz]e for) (?:the )?(?:resilient|diversified)/.test(x))values.mode='Resilient'
 else if(/lowest transport|low transport|reduce transport|minimum transport/.test(x))values.mode='Transport'
 else if(/lowest cost|cheapest plan|economic mode/.test(x))values.mode='Economic'
 else if(a.intent==='policy'&&a.mode&&x.includes(a.mode.toLowerCase()))values.mode=a.mode
 if(Object.values(values).some(v=>typeof v==='number'&&!Number.isFinite(v))||values.tonnes<=0||values.days<=0||values.budget<=0||values.limit>100)return say('Check quantity, budget, delivery days and impurity. No changes made.')
 const request={policy:values}
 if(auto)request.keys=[]
 else if(withdrawal&&!/without split/.test(x)||choosing){
 if(!keys.length){
 pending=withdrawal?'supplier':'select';waitingRequest=x
 return say(withdrawal?'Which plant is unavailable?':'Which lot or supplier should I use?')
 }
 if(follow==='supplier'||follow==='select'){
 const prior=waitingRequest;waitingRequest=''
 if(prior&&!/^(supplier unavailable|select lots?)$/.test(prior))return automate(prior+' lot '+keys.join(' + '))
 }
 if(withdrawal&&choosing&&keys.length>1){
 const excluded=x.split(/\band\b|,|;/).filter(v=>/exclude|withdraw|remove|delay|unavailable|without/.test(v)).flatMap(identifyLots)
 if(!excluded.length||excluded.length===keys.length)return say('Please name the unavailable lot and the required lot in separate clauses.')
 request.offline=excluded
 request.keys=keys.filter(k=>!excluded.includes(k))
 }
 else if(withdrawal)request.offline=keys
 else request.keys=keys
 }
 if(Object.keys(values).length||request.keys||request.offline){
 if(retryPlan?.v===state.version&&!request.keys&&!request.offline&&/^(allow|try|increase|raise|split|make it)/.test(x)){
 Object.assign(request,{...retryPlan.data,policy:{...retryPlan.data.policy,...values}})
 }
 const before=state.version
 await runPlan(request,preview)
 if(quotes&&!preview&&state.version!==before)prepareQuotes()
 return
 }
 if(quotes)return prepareQuotes()
 if(a.intent==='withdraw'||a.intent==='select'){
 pending=a.intent==='withdraw'?'supplier':'select'
 return say('Which supplier or lot do you mean?')
 }
 if(a.intent==='supplier'&&typeof a.supplier==='string'&&a.supplier&&supplierAnswer(a.supplier.toLowerCase()))return
 if(a.intent==='rfq')return prepareQuotes()
 if(a.intent==='test')return test()
 if(a.intent==='cost')return assist('cost')
 if(a.intent==='market'||/market|suppliers|stock/.test(x))return market()
 if(a.intent==='history'||/history|audit/.test(x))return historyView()
 if(a.intent==='rescue'||/rescue|surplus/.test(x))return rescueView()
 if(a.intent==='map'||/location|route|map|नकाशा/.test(x)){panel(false);return showMap()}
 if(/track|shipment|dispatch/.test(x))return reportMovement(keys)
 return assist(x)
}

function notifyPlan(message){
 if(!$('assistant').hidden)return say(message)
 const el=$('notice')
 el.textContent=message
 el.scrollIntoView?.({block:'nearest'})
 return el
}
async function setupDevice(){
 if(!window.LanguageModel)return
 try{
 const status=await window.LanguageModel.availability()
 if(status==='available')$('engine').textContent='Device model ready'
 if(status!=='downloadable')return
 const enable=$('enableModel')
 enable.hidden=false
 enable.onclick=async()=>{
 enable.disabled=true
 try{
 const m=await window.LanguageModel.create({monitor:watch=>watch.addEventListener('downloadprogress',e=>enable.textContent='Downloading '+Math.floor(e.loaded*100)+'%')})
 m.destroy();enable.hidden=true;$('engine').textContent='Device model ready'
 }catch{enable.disabled=false;enable.textContent='Retry device download'}
 }
 }catch{}
}
