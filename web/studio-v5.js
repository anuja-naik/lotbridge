const $=id=>document.getElementById(id), money=n=>'₹'+n.toLocaleString('en-IN'), feed=$('feed')
let state,token=sessionStorage.demo||'',busy=false,voice=false,map,photo='',report={},rec,photos=JSON.parse(sessionStorage.photos||'{}')
const btn=(el,label,fn)=>{let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>guard(fn);el.append(b);return b}
async function guard(fn){
 if(busy)return
 busy=true;$('status').textContent='Working…'
 try{await fn()}catch(e){$('error').textContent=e.message;say(e.message);if(e.message.includes('expired')){$('modal').close();$('login').showModal()}}
 finally{busy=false;$('status').textContent='Demo only · PP regrind · Chakan · No real orders'}
}
function say(text,user=false){
 let d=document.createElement('div');d.className=user?'mine':'bubble';d.textContent=text;feed.append(d)
 requestAnimationFrame(()=>feed.scrollTop=feed.scrollHeight)
 if(voice&&!user&&window.speechSynthesis){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.lang=$('lang').value;speechSynthesis.speak(u)}
 return d
}
async function api(action,body={}){
 let r=await fetch('/api/studio/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Demo':token},body:JSON.stringify({version:state?.version,...body})})
 if(r.ok&&action==='rfq')return r.blob()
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
 state=s;token=s.token;sessionStorage.demo=token
 if(action==='reset'||(action==='login'&&!v&&state.version===0&&Object.keys(state.lots).length===10&&!state.events.length&&Object.keys(photos).length)){photos={};sessionStorage.removeItem('photos');feed.replaceChildren();report={};photo=''}
 $('modal').close();$('login').close();render()
 if(action!=='login')say((state.events[0]?.event||'Ready')+'\n'+summary(state))
}
function popup(title){
 let el=$('content');el.replaceChildren();let h=document.createElement('h2');h.textContent=title;el.append(h);$('modal').showModal();return el
}
function row(el,a,b,k){
 let r=document.createElement('div');r.className='row';if(photos[k]){let img=new Image();img.src=photos[k];r.append(img)}
 let span=document.createElement('span'),sm=document.createElement('small');span.textContent=a;sm.textContent=b;span.append(document.createElement('br'),sm);r.append(span);el.append(r);return r
}
function lot(el,k){
 let l=state.lots[k],r=row(el,k+' · '+l.name+(l.online?'':' · Offline'),l.city+' · '+l.qty+' t · '+money(l.price)+'/t · ≤ '+l.upper+'% · '+(l.reviewed?'Reviewed':'Pending'),k)
 if(state.role==='Buyer'&&l.online&&!state.issued)btn(r,'Exclude',()=>{$('modal').close();return change('toggle',{key:k},true)})
 if(state.role==='Quality'&&!l.reviewed)btn(r,'Review '+l.report,()=>change('review',{key:k}))
}
function market(){
 let el=popup('PP marketplace')
 if(state.role==='Seller')btn(el,'＋ New listing',listing)
 Object.keys(state.lots).forEach(k=>lot(el,k))
}
function test(){
 let t=state.tests[0];if(!t)return say('No eligible test in this plan.')
 let cost=t.yes?plan(state)?.cost-t.yes.cost:0
 let d=say('Test Before Commit · '+state.lots[t.key].name+'\nTest fee '+money(state.policy.fee)+' included below.\nPass: '+(t.yes?money(t.yes.cost):'Infeasible')+' · Fail: '+(t.no?money(t.no.cost):'Infeasible')+(cost>0?'\nPotential saving '+money(cost):''))
 if(state.role==='Quality')for(let a of ['pass','fail','inconclusive'])btn(d,'Simulate '+a,()=>change(a,{key:t.key},true))
 else btn(d,'Switch to Quality',()=>login('Quality').then(test))
}
function historyView(){let el=popup('Order history');for(let e of state.events)row(el,e.event,(e.role||'')+' · '+e.time.slice(0,16));if(!state.events.length)el.append('No changes yet.')}
function render(){
 let p=plan(state),r=state.role,q=$('quick'),d=$('detail'),a=state.policy
 $('role').textContent=r+' ↗';q.replaceChildren();d.replaceChildren()
 $('stats').innerHTML='<small>DELIVERED TOTAL &nbsp; / &nbsp; '+a.tonnes+' t PP · CHAKAN</small><div><strong>'+(p?money(p.cost):'No match')+'</strong> &nbsp; '+(p?'Day '+p.arrival+' · ≤ '+p.upper.toFixed(2)+'% impurities':'')+'</div><small>Budget '+money(a.budget)+' &nbsp; / &nbsp; Limit '+a.limit+'% &nbsp; / &nbsp; '+a.days+' days</small>'
 btn(q,'Marketplace',market);btn(q,'Test before commit',test);btn(q,'History',historyView);btn(q,'Sample report',async()=>scanFile('/extract',await (await fetch('/sample.pdf')).blob()))
 if(r==='Buyer'){btn(q,'Supplier delay',()=>command('Aditya ka plant maal nahi bhej raha'));btn(q,'Requirements',()=>editor(a))}
 if(r==='Seller')btn(q,'List material',listing)
 if(r==='Admin')btn(q,'Reset demo',()=>{if(confirm('Clear this sandbox?'))return change('reset')})
 btn(q,'Rescue',rescueView)
 let heading=document.createElement('h3');heading.textContent=p?'Selected lots · '+p.keys.join(' + '):'Adjust requirements';d.append(heading)
 if(p){
 for(let k of p.keys)lot(d,k)
 let n=state.approvals.length
 if(!state.issued){
 let needed=n?'Buyer':'Quality'
 if(r===needed)btn(d,['Approve quality','Approve plan','Issue mock RFQs'][n],()=>change(['quality','buyer','issue'][n]))
 else btn(d,'Continue as '+needed,()=>login(needed))
 }
 }
 for(let [key,status] of Object.entries(state.shipment)){
 let el=row(d,'Lot '+key,status)
 btn(el,'RFQ PDF',async()=>{let url=URL.createObjectURL(await api('rfq',{data:{key}})),a=document.createElement('a');a.href=url;a.download=key+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)})
 let target={Quoted:'Dispatched',Dispatched:'Received',Received:'Accepted',Accepted:'Reused'}[status]
 if(target&&r==='Operations')btn(el,target,()=>change('advance',{key,target}))
 }
 draw()
}
async function login(role){await change('login',{role});if(state.version===0&&!state.events.length&&role==='Buyer')say('Your example order is ready. Try Test before commit, then tell me “Aditya cha plant maal pathavnar nahi”.')}
for(let [r,label] of Object.entries({Buyer:'Plan a purchase',Seller:'Publish PP lots',Quality:'Review evidence',Operations:'Track shipments',Admin:'Reset sandbox'}))btn($('choices'),r+'   /   '+label,()=>login(r))
$('role').onclick=()=>$('login').showModal();$('login').oncancel=e=>{if(!state)e.preventDefault()}
$('close').onclick=()=>$('modal').close();$('theme').onclick=()=>document.body.classList.toggle('dark')
$('sound').onclick=()=>{voice=!voice;$('sound').textContent=voice?'Audio on':'Audio off';window.speechSynthesis?.cancel()}

async function command(text){
 say(text,true)
 let x=text.toLowerCase().replace(/[०-९]/g,c=>c.charCodeAt(0)-2406).replace(/(\d),(?=\d)/g,'$1').replace(/एक लाख|one lakh/g,'1 lakh').replace(/दहा|दस|\bten\b/g,'10').replace(/चार|\bfour\b/g,'4')
 let a=await api('interpret',{text}).catch(()=>({source:'local'}))
 if(/metal|steel|wood|paper|pet\b|hdpe|mumbai|मुंबई/.test(x))return say('This demo supports PP regrind delivered to Chakan only.')
 if(a.intent==='withdraw'||/nahi|nahin|नाही|नहीं|unavailable|withdraw|cancel|exclude|remove|delay|बंद/.test(x)){
 let matches=Object.entries(state.lots).filter(([k,l])=>x.includes(l.name.split(' ')[0].toLowerCase())||a.supplier?.toLowerCase()===l.name.toLowerCase()||x.includes('lot '+k.toLowerCase())||k==='B'&&/आदित्य|aditya/.test(x))
 if(matches.length!==1)return say('Which supplier? Please give one name from Marketplace.')
 let [key,l]=matches[0];say('Checking alternatives without '+l.name+' for this order…')
 return change('toggle',{key},true)
 }
 if(a.intent==='test'||/test|चाचणी|टेस्ट|बचत/.test(x))return test()
 if(a.intent==='market'||/market|suppliers|stock/.test(x))return market()
 if(a.intent==='history'||/history/.test(x))return historyView()
 if(/rescue|surplus/.test(x))return rescueView()
 let lakh=x.match(/([\d.]+)\s*(?:lakh|lac|लाख)(?:\s*(\d+)\s*(?:thousand|हजार|हज़ार))?/)
 let fields={tonnes:x.match(/(\d+)\s*(?:tons?|tonnes?|टन|टन्|t\b)/)?.[1],limit:x.match(/([\d.]+)\s*(?:%|percent|टक्के|प्रतिशत)/)?.[1],days:x.match(/(\d+)\s*(?:days?|दिवस|दिन)/)?.[1],budget:lakh?Math.round(+lakh[1]*100000+Number(lakh[2]||0)*1000):x.match(/(?:₹|rs.?|budget|बजेट|बजट|inr)\s*(\d{4,})/)?.[1]}
 let values={}
 for(let k in fields)if((fields[k]??a[k])!=null)values[k]=Number(fields[k]??a[k])
 if(/split/.test(x))values.split=true
 if(!Object.keys(values).length)return say('Try “10 tonne PP, 4%, ₹140000, 4 days”, “test” or “Aditya unavailable”.')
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
 if(add){if(photo){photos[Object.keys(state.lots).at(-1)]=photo;sessionStorage.photos=JSON.stringify(photos)}photo='';report={};market()}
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
 let d=say('Check report fields before use.\\n'+Object.entries(report).filter(([k])=>k!=='fingerprint').map(([k,v])=>k+' · '+(v||'Missing')).join('\n'))
 if(state.role==='Seller'&&/\bPP\b|polypropylene/i.test(report.material))btn(d,'Draft listing',listing)
 else btn(d,'Compare upper bound',()=>say(report.upper&&Number(report.upper)<=state.policy.limit?'Within the individual cap. Review the method, lot and date.':'Missing or above cap. Check blend feasibility.'))
}

const coords={Chakan:[18.755,73.84],Bhosari:[18.63,73.85],Talegaon:[18.73,73.68],Ranjangaon:[18.75,74.23],Pirangut:[18.51,73.68],Pimpri:[18.62,73.8],Hinjawadi:[18.59,73.74],Kurkumbh:[18.39,74.57],Moshi:[18.67,73.86]}
function draw(){
 let el=$('map'),p=plan(state),buyer=[18.77,73.875]
 if(map)map.remove()
 el.replaceChildren()
 if(!window.L){
 el.style.padding='26px';el.textContent='Allocation view · map library unavailable'
 for(let k of p?.keys||[])row(el,state.lots[k].name+' → Chakan',p.q[k]+' t · '+state.lots[k].km+' km')
 return
 }
 el.style.padding='0'
 map=L.map(el,{scrollWheelZoom:false})
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:18}).addTo(map)
 let bounds=[buyer]
 for(let [k,l] of Object.entries(state.lots)){
 let pos=k==='J'?[18.71,73.65]:coords[l.city]
 if(!pos)continue
 let selected=p?.keys.includes(k)
 if(selected){L.polyline([pos,buyer],{color:'#047660',weight:4,dashArray:'14 8',className:'route'}).addTo(map);bounds.push(pos)}
 L.circleMarker(pos,{radius:selected?10:7,weight:2,color:'white',fillOpacity:1,fillColor:!l.online?'#d6503f':selected?'#00765c':'#687687'}).bindTooltip(l.name+' · '+l.qty+' t').on('click',()=>lot(popup('Lot '+k),k)).addTo(map)
 }
 L.circleMarker(buyer,{radius:11,color:'white',fillColor:'#4454ee',fillOpacity:1}).addTo(map).bindTooltip('Chakan',{permanent:true})
 map.fitBounds(bounds,{padding:[52,52],maxZoom:11})
}
$('expand').onclick=()=>{let w=$('map').parentNode.classList.toggle('wide');$('expand').textContent=w?'Collapse':'⛶ Expand';draw()}
new ResizeObserver(()=>map?.invalidateSize()).observe($('map'))
window.addEventListener('load',()=>{if(state)draw()})
if(token)guard(async()=>{try{await change('read')}catch{$('login').showModal()}})
else $('login').showModal()

function rescueView(){let el=popup('Potential reuse');state.rescue.forEach(v=>row(el,v.key+' → '+v.buyer,v.qty+' t · '+v.reason))}
