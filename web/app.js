const $ = id => document.getElementById(id)
const money = v => '₹'+v.toLocaleString('en-IN')
const pct = v => +v.toFixed(3)+'%'
const icon = name => '<svg aria-hidden="true"><use href="icons.svg#'+name+'"/></svg>'
const btn = (text,action,i='',cls='') => `<button class="${cls}" onclick="${action}">${i?icon(i):''}${text}</button>`
const tag = (text,cls='') => `<span class="tag ${cls}">${text}</span>`
const row = (a,b) => `<div class="row item"><span>${a}</span><b>${b}</b></div>`
const card = text => '<div class="card">'+text+'</div>'
const names = plan => plan ? plan.keys.join(' + ') : 'No feasible plan'
const amount = plan => plan?money(plan.cost):'Unavailable'
const colors = ['#14785f','#92cba6','#eab85c','#7c91be','#a67584']
const bar = values => '<div class="bar">'+values.map((v,i)=>`<i style="width:${100*v/values.reduce((a,b)=>a+b,0)}%;background:${colors[i%5]}"></i>`).join('')+'</div>'
const metric = (label,value,sub,i) => card(`<div class="row"><b class="muted">${label}</b><span class="icon">${icon(i)}</span></div><strong>${value}</strong><p>${sub}</p>`)
const links = [['Overview','LayoutDashboard'],['Lot exchange','Boxes'],['Plan builder','SlidersHorizontal'],['Test before commit','FlaskConical'],['Approval & RFQs','ClipboardCheck'],['Shipments','Truck'],['Impact','ChartNoAxesCombined'],['Activity','History'],['Report reader','FileText'],['Stress lab','Activity'],['Material rescue','GitBranch']]
let state, best, policy, locked, page=0, timer
const key = localStorage.lotbridgeV2 ||= crypto.randomUUID()
function toast(text){
  clearTimeout(timer)
  $('notice').textContent=text
  timer=setTimeout(()=>$('notice').textContent='',4400)
}
async function api(action,data={}){
  const r=await fetch('/api/order/'+action,{method:'POST',signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(75000):undefined,headers:{'X-Workspace':key,'X-Classic':localStorage.classicSecret ||= crypto.randomUUID(),'Content-Type':'application/json'},
    body:JSON.stringify({version:state?.version,data})})
  if(!r.ok){
    const e=await r.json().catch(()=>({}))
    throw Error(typeof e.detail==='string'?e.detail:'Check fields and upper bounds.')
  }
  return action==='rfq'?r.blob():r.json()
}
let working=false
async function act(action,data={},dest=page){
  if(working)return
  const origin=page
  working=true
  if(!state && action==='read' && document.body && !$('main').querySelector?.('progress'))
    $('main').innerHTML='<div class="boot" role="status"><h1>Reconnecting</h1><p>Please wait while the backend starts. Your order will open automatically.</p><progress aria-label="Reconnecting"></progress></div>'
  document.body?.classList.add('working')
  try{
    const before=best
    state=await api(action,data)
    best=state.plans[0]
    policy=state.policy
    locked=Object.keys(state.shipment).length>0
    $('modal').close()
    if(page===origin)go(dest)
    else go(page)
    if(action!=='read') toast(action==='toggle' || ['pass','fail'].includes(action)?
      names(before)+' → '+names(best)+' · '+amount(best):'Workspace updated')
  }catch(e){
    if(!state) $('main').innerHTML='<h1>Workspace unavailable</h1><p>Check your connection or allow the server to start.</p>'+btn('Retry',"act('read')")
    else toast(e.message)
  }
  finally{working=false;document.body?.classList.remove('working')}
}
function modal(title,body){
  clearTimeout(window.caseTimer)
  $('modal').classList.remove('cinema')
  $('modal').innerHTML=`<div class="row"><h2>${title}</h2>${btn('Close',"$('modal').close()",'X','plain')}</div>${body}`
  if(!$('modal').open)$('modal').showModal()
}
function reset(){
  if(confirm('Replace this browser’s demo order, reports and activity with the original sample?')) act('reset',{},0)
}
function go(n){
  page=n
  document.body?.classList.remove('expanded')
  clearTimeout(window.planTimer)
  $('side').innerHTML='<a href="/" class="brand"><span class="mark"><i></i><i></i><i></i></span>LotBridge</a><button class="mobileMenu" onclick="menu()">Menu ☰</button>'+
    [0,1,8,2,3,9,10,4,5,6,7].map(j=>(j===0?'<small>Sourcing</small>':j===2?'<small>Decision tools</small>':j===4?'<small>Operations</small>':'')+btn(links[j][0],'go('+j+')',links[j][1],n===j?'on':'')).join('')+
    '<div class="bottom">'+btn('Demo guide','guide()','CircleHelp')+'<p style="padding:10px">WattIfWeWin · Pune<br>Build to Lead 2026–27</p></div>'
  const actions=['<div class="flex">'+btn('Edit order','go(2)','SlidersHorizontal')+btn('Play case study','playCase(0)','Activity','primary')+'</div>',locked?'':btn('Register lot','register()','Plus','primary')]
  $('main').innerHTML=`<header><div class="flex">${icon('Factory')} Chakan plant · Pune</div>
    <div class="flex"><select aria-label="Demo role" onchange="go(Number(this.value))"><option disabled selected>Demo roles</option><option value="1">Supplier</option><option value="0">Buyer</option><option value="8">Quality</option><option value="5">Logistics</option></select>${tag('Synthetic demo')}${btn('Guide','guide()','','plain')}${btn('Reset','reset()','RotateCcw','plain')}</div></header>
    <section><div class="title"><div><h1>${n===0?'Procurement overview':links[n][0]}</h1>
    <div class="muted">PP regrind &nbsp; · &nbsp; ${policy.tonnes} t required &nbsp; · &nbsp; ${policy.limit}% blend limit &nbsp; · &nbsp; Day ${state.elapsed} of ${policy.days}</div></div>${actions[n]||''}</div>
    ${[overview,exchange,builder,tests,approve,ship,impact,historyView,reader,stressLab,rescueView][n]()}</section>
    <footer>Simulation only · Whole or split lots · Fictional suppliers and evidence · No purchase or dispatch is sent.</footer>`
  window.scrollTo(0,0)
  if(n===0) animateMap()
  $('side').querySelector?.('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
  if(n===2&&!locked) $('policy').oninput=()=>{clearTimeout(window.planTimer);window.planTimer=setTimeout(()=>{if(page===2)preview()},260)}
}
function menu(){
  const open=document.body.classList.toggle('expanded')
  $('side').querySelector('.mobileMenu').textContent=open?'Close ×':'Menu ☰'
}
function guide(){
  modal('Try the 10-tonne order',`<p>Reset for the original case. You can play every role in this private browser workspace.</p>
    ${row('1 · Buyer','Compare A + C with A + B')}
    ${row('2 · Quality','Open Test before commit and pass B')}
    ${row('3 · Buyer','Withdraw B in Lot exchange to recover')}
    ${row('4 · Operations','Approve twice and issue mock RFQs')}
    ${row('5 · Logistics','Receive each lot and record reuse')}
    <p>For a shortage, reset and set demand to 100 t. For evidence review, register a new lot and open its record.</p>
    ${btn('Start at test comparison',"$('modal').close();go(3)",'ArrowRight','primary')}`)
}
function allocation(plan){
  if(!plan) return '<p>No allocation fits these requirements.</p>'
  return bar(plan.keys.map(k=>plan.q[k]))+plan.keys.map((k,i)=>{
    const l=state.lots[k]
    return row(`<span class="dot" style="background:${colors[i%5]}"></span><b>${k} · ${l.name}</b><div class="muted">${l.city} · ${l.upper}% upper bound</div>`,
      plan.q[k]+' t '+btn('View',`lot('${k}')`,'ChevronRight','plain'))
  }).join('')
}
function costs(plan){
  if(!plan)return ''
  return ['material','freight','handling','testing'].map(k=>row(k[0].toUpperCase()+k.slice(1),money(plan[k]))).join('')+
    row('Delivered cost',amount(plan))+row('Per tonne',money(Math.round(plan.cost/policy.tonnes)))
}
function exchange(){
  return card(`<div class="row"><h2>Supplier inventory</h2>${btn("Read a PDF","go(8)","FileText")}<input style="max-width:265px" placeholder="Search lot, location, status…" aria-label="Search" oninput="filterRows(this.value)"></div>
    <p>Whole or split lots · Fixed freight per lot · Open any record to inspect evidence or simulate a withdrawal.</p>
    <div class="scroll"><table><thead><tr><th>LOT</th><th>SUPPLIER</th><th>WEIGHT</th><th>PRICE / T</th><th>UPPER</th><th>SCREENING</th><th>RECORD</th></tr></thead><tbody>
    ${Object.entries(state.lots).map(([k,l])=>`<tr><td><b>LB-${k}</b></td><td>${l.name}<div class="muted">${l.city}</div></td><td>${l.qty} t</td><td>${money(l.price)}</td><td>${l.upper} ${l.unit}</td><td>${tag(state.status[k][0],state.status[k][0]==='Eligible'?'':'warn')}</td><td>${btn('Inspect',`lot('${k}')`,'ChevronRight','plain')}</td></tr>`).join('')}</tbody></table></div>`)
}
function filterRows(q){
  document.querySelectorAll('tbody tr').forEach(r=>r.hidden=!r.innerText.toLowerCase().includes(q.toLowerCase())&&!r.textContent.toLowerCase().includes(q.toLowerCase()))
}
function lot(k){
  const l=state.lots[k], [status,reason]=state.status[k]
  const url=location.href.split('#')[0]+'#lot-'+k
  modal('LB-'+k+' · '+l.name,`<p>${l.city} to Chakan · ${l.qty} tonnes · ${l.days} days</p>
    ${tag(status,status==='Eligible'?'':'warn')} ${reason}
    ${row('Material / t',money(l.price))}${row('Minimum · distance',l.minimum+' t · '+l.km+' km')}${row('Freight at current setting',money(Math.round(l.haul*policy.freight/100)))}
    ${row('Report / linked lot',l.report+' / '+l.linked)}${row('Age / maximum',(l.age+state.elapsed)+' / '+policy.age+' days')}
    ${row('Method '+l.method+' · '+l.unit,l.nominal+' nominal · '+l.upper+' upper')}
    ${l.lab?row('Laboratory',safe(l.lab))+row('Report date',safe(l.date)):''}
    ${l.fingerprint?'<details><summary>Source PDF · SHA-256</summary><code style="overflow-wrap:anywhere">'+safe(l.fingerprint)+'</code></details>':''}
    ${row('Shipment' ,state.shipment[k]||'Unallocated')}
    <p>Demo data only. Changes before RFQ invalidate prior approvals.</p>
    <div class="flex">${locked?'':(!l.reviewed&&l.method==='M1'&&l.unit==='mass%'&&k===l.linked?btn('Confirm evidence',`act('review',{key:'${k}'})`,'Check','primary'):'')+(l.failed?'':btn(l.online?'Withdraw & replan':'Restore supply',`act('toggle',{key:'${k}'},0)`,'GitBranch'))}</div>
    ${k<='J'?`<details><summary>QR · sample passport</summary><img width="160" alt="Sample lot QR" src="/code?url=${encodeURIComponent(url)}"><p>Opens the sample lot in the scanning browser’s own workspace. Private shipment history stays here. Use a hosted URL for mobile scanning.</p></details>`:''}`)
}
const limits={minimum:[1,100],km:[1,5000],tonnes:[1,500],limit:[0,100],budget:[1,1e8],days:[1,90],age:[0,365],fee:[0,1e6],wait:[0,30],freight:[0,300],price:[1,1e6],qty:[1,100],haul:[0,1e6],upper:[0,100],nominal:[0,100]}
function fields(labels,values={}){
  return '<div class="fields">'+Object.entries(labels).map(([k,label])=>{
    const bounds=limits[k]
    return `<label>${label}<input required name="${k}" value="${values[k]??''}" ${bounds?`type="number" min="${k==='age'&&values.age?1:bounds[0]}" max="${bounds[1]}" step="${['limit','upper','nominal'].includes(k)?'0.01':1}"`:'maxlength="28"'}></label>`
  }).join('')+'</div>'
}
async function importReport(input){
  try{
    const file=input.files[0]
    if(!file||file.size>16384)throw Error()
    const data=JSON.parse(await file.text())
    const fields=[...$('entry').querySelectorAll('input')]
    if(!fields.every(f=>['string','number'].includes(typeof data[f.name])))throw Error()
    fields.forEach(f=>f.value=data[f.name])
  }catch{alert('Use the structured record in examples/report.json (maximum 16 KB).')}
}
function register(reportData){
  modal('Register PP regrind',`<p>Supplier entry · Next lot ${String.fromCharCode(65+Object.keys(state.lots).length)} · Import examples/report.json or enter the report below.</p>
  <label>Import structured evidence (.json)<input type="file" accept=".json" onchange="importReport(this)"></label>
  <form id="entry" onsubmit="event.preventDefault();act('add' ,Object.fromEntries(new FormData(this)),1)">
  ${fields({name:'Supplier',city:'Origin',qty:'Available tonnes',minimum:'Minimum order (t)',km:'Distance to plant (km)',price:'Price / t (₹)',haul:'Fixed freight (₹)',days:'Transit days',nominal:'Nominal value',upper:'Upper value',report:'Report ID (A–Z, 0–9, -)',age:'Report age in days',linked:'Report lot (A–O)',method:'Method',unit:'Unit (mass% or ppm)'},{minimum:1,km:30,linked:String.fromCharCode(65+Object.keys(state.lots).length),method:'M1',unit:'mass%'})}
  <p>New records require a separate evidence review.</p><button class="primary">Register for review</button></form>`)
  if(reportData) for(const key of ['lab','date','fingerprint']){
    const f=document.createElement('input')
    f.type='hidden'
    f.name=key
    f.value=reportData[key]||''
    $('entry').append(f)
  }
  if(reportData) for(const f of $('entry').querySelectorAll('input')) if(f.name in reportData) f.value=reportData[f.name]
}
function compare(s){
  const p=s.policy, first=s.plans[0]
  const capacity=Object.keys(s.lots).filter(k=>s.status[k][0]==='Eligible').reduce((a,k)=>a+s.lots[k].qty,0)
  return `<div class="row"><h2>Live comparison</h2>${tag(s.count+' shown')}</div>
    ${strategies(s,false)}<strong>${amount(first)}</strong><p>${first?names(first)+' · '+pct(first.upper)+' conservative blend':'Eligible capacity '+capacity+' t · '+(capacity<p.tonnes?(p.tonnes-capacity)+' t short':s.blocked.length?'Inspect constraints below':'No matching allocation')}</p>
    ${s.plans.map(a=>row(names(a)+' · '+pct(a.upper),amount(a))).join('')}
    <details open><summary>Why other plans failed</summary>
    ${s.blocked.map(a=>row(names(a)+' · '+amount(a),[a.upper>p.limit+1e-9?pct(a.upper)+' exceeds limit':'',a.cost>p.budget?money(a.cost-p.budget)+' over budget':''].filter(Boolean).join(' · '))).join('')||'<p>No blocked exact matches to display.</p>'}</details>
    <p>Whole-lot audit shows up to ten plans for inventories up to 12 lots. Screening excludes late or unreviewed lots first.</p>`
}
function builder(){
  return '<div class="grid">'+card(`<h2>Order constraints</h2><p>Destination Chakan · 1 t increments · ₹300/t handling</p>
    <form id="policy" onsubmit="event.preventDefault();act('policy',Object.fromEntries(new FormData(this)),0)">
    <fieldset style="border:none;margin:0;padding:0" ${locked?'disabled':''}><div class="fields"><label>Allocation<select name="split"><option value="false">Whole lots</option><option value="true" ${policy.split?'selected':''}>Split lots</option></select></label>
    <label>Objective<select name="mode">${Object.keys(state.modes).map(m=>'<option '+(m===policy.mode?'selected':'')+'>'+m+'</option>').join('')}</select></label></div>${fields({tonnes:'Demand (t)',limit:'Blend limit (%)',budget:'Budget (₹)',days:'Deadline (day)',age:'Max report age (days)',fee:'Test fee (₹)',wait:'Test duration (days)',freight:'Freight (% of quote)'},policy)}
    <p>${locked?'Issued order is locked. Reset for another run.':'Preview updates as you type. Applying changes clears approvals.'}</p>
    <button class="primary">Apply requirement</button></fieldset></form>`)+
    '<div class="card" id="preview">'+compare(state)+'</div></div>'
}
let request=0
async function preview(){
  const id=++request, form=$('policy')
  if(!form.checkValidity()) { $('preview').textContent='Complete the highlighted fields to compare plans.'; return }
  try{
    const s=await api('preview',Object.fromEntries(new FormData(form)))
    if(request===id&&$('preview')) $('preview').innerHTML=compare(s)
  }catch{if(request===id&&$('preview')) $('preview').textContent='Check your inputs.'}
}
function tests(){
  if(locked||!state.tests.length)return card('<h2>No open tests</h2><p>Only eligible lots with a range can be tested before issue. Reset to replay the original example.</p>'+btn('Review activity','go(7)','History'))
  return '<p>Ranked by potential savings when both a baseline and a favorable plan exist. Scenarios carry no assigned probability.</p>'+
  state.tests.map(t=>{
    const a=t.candidate, k=t.key
    function branch(good){
      const b=good?t.yes:t.no
      return card(`${tag(good?'Favorable · upper narrows':'Unfavorable · lot withdrawn',good?'':'warn')}
      <strong>${amount(b)}</strong><p>${names(b)} ${b?' · '+pct(b.upper)+' · day '+b.arrival:'· review constraints'}</p>
      ${b?costs(b):''}${btn('Apply simulated '+(good?'pass':'failure'),`act('${good?'pass':'fail'}',{key:'${k}'},0)`,'ArrowRight',good?'primary':'')}`)
    }
    return card(`${assayPanel(t)}<details class="sensitivity"><summary>Record a reviewed upper bound</summary><form onsubmit="event.preventDefault();act('measured',{key:'${k}',value:this.elements.bound.valueAsNumber},0)"><label>Updated mass % for lot ${k}<input type="number" name="bound" step="any" min="${state.lots[k].nominal}" max="${state.lots[k].upper}" required></label><p>Simulated refinement within the existing range. Adds ${money(policy.fee)} and ${policy.wait} day(s). A result outside the range requires separate review.</p><button class="primary">Record and replan</button></form></details>${sensitivity(t)}${testGraphic(t)}<div class="row"><h2>Lot ${k} · ${state.lots[k].name}</h2>${tag(money(policy.fee)+' · '+policy.wait+(policy.wait===1?' day':' days'))}</div>
      <p>Without a test · ${names(best)} · ${amount(best)}</p>
      ${a?`<div class="tint"><b>${names(a)} · ${amount(a)} before testing</b>
      <strong>${pct(a.nominal)} nominal → ${pct(a.upper)} upper</strong>
      <p>${a.keys.map(x=>a.q[x]+' × '+state.lots[x].upper+'%').join(' + ')} divided by ${policy.tonnes} tonnes. Limit ${policy.limit}%.</p>
      ${t.bound>=state.lots[k].nominal-1e-9?'This allocation meets the blend limit if lot '+k+' has a reviewed upper bound at or below '+pct(t.bound)+'.':'Testing this lot alone cannot establish the limit for this allocation.'}</div>`:''}
      ${row('Potential net saving',t.gain>0?money(t.gain):t.gain===null?'No comparable plan':'None')}
      ${t.threshold!==null?row('Break-even favorable probability',t.threshold.toFixed(2)+'%')+'<p>Testing costs less on average above this threshold if the two outcomes cover all cases and the fallback remains available. The actual probability is unknown.</p>':''}
      <div class="grid">${branch(true)}${branch(false)}</div>${t.uncertain!==undefined?card('<h3>Inconclusive · existing bounds retained</h3><p>'+names(t.uncertain)+' · '+amount(t.uncertain)+' after the fee and delay</p>'+btn('Apply inconclusive result',"act('inconclusive',{key:'"+k+"'},0)")):''}<p>Applying a branch spends the fee, advances time and clears approvals. Use Reset to replay.</p>`)
  }).join('')
}
function approve(){
  if(!best)return card('No approvable plan. '+btn('Review constraints','go(2)'))
  const n=state.approvals.length
  return '<div class="grid">'+card('<h2>Procurement plan</h2>'+allocation(best)+row('Upper blend',pct(best.upper))+costs(best))+
    card(`<h2>Release checks</h2><p>Demo roles · Each click represents a separate reviewer.</p>
      ${row('01 · Quality review',n>0?tag('Approved'):tag('Pending','warn'))}
      ${row('02 · Procurement review',n>1?tag('Approved'):tag('Pending','warn'))}
      <p>Issue locks this order. Quote responses are simulated immediately.</p>
      ${locked?best.keys.map(k=>row('Lot '+k,btn('RFQ PDF',`download('${k}')`,'Download'))).join('')+btn('Track shipments','go(5)','Truck','primary'):
      btn(['Approve as quality officer','Approve as buyer','Issue mock RFQs'][n],`act('${['quality','buyer','issue'][n]}')`,'Check','primary')}`)+'</div>'
}
async function download(k){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(await api('rfq',{key:k}))
  a.download='LotBridge-RFQ-'+k+'.pdf'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function ship(){
  if(!locked)return card('No quotes issued yet. '+btn('Review order','go(4)'))
  const steps=['Quoted','Dispatched','Received','Accepted','Reused']
  return Object.entries(state.shipment).map(([k,status])=>{
    const i=steps.indexOf(status)
    const advance=target=>btn('Mark '+target.toLowerCase(),`act('advance',{key:'${k}',target:'${target}'})`,'Check',target==='Rejected'?'':'primary')
    return card(`<div class="delivery"><div style="width:${i<0?50:25*i}%">${icon('Truck')}</div></div><div class="row"><h2>${k} · ${state.lots[k].name} · ${best.q[k]} t</h2>${btn('Lot passport',`lot('${k}')`,'QrCode')}</div>
      <div class="item flex">${steps.map((x,j)=>tag(x,j<=(i<0?2:i)?'':'warn')).join('')}${i<0?tag('Rejected','bad'):''}</div>
      <div class="flex">${i>=0&&i<4?advance(steps[i+1]):'Closed'}${i===2?advance('Rejected'):''}</div>`)
  }).join('')
}
function impact(){
  const sum=fn=>Object.keys(state.lots).reduce((v,k)=>v+(fn(k)?state.lots[k].qty:0),0)+' t'
  const total=(...stages)=>Object.keys(state.shipment).reduce((a,k)=>a+(stages.includes(state.shipment[k])?best.q[k]:0),0)+' t'
  return footprint()+'<div class="stats">'+metric('Listed',sum(()=>true),'All registered stock','Boxes')+
    metric('Eligible',sum(k=>state.status[k][0]==='Eligible'),'Screened inventory','ShieldCheck')+
    metric('Confirmed reuse',total('Reused'),'Recorded by operator','Activity')+'</div><br>'+
    card('<h2>Material movement</h2><p>Cumulative stages overlap. Reuse requires a separate confirmation after receipt.</p>'+
    row('Dispatched',total('Dispatched','Received','Rejected','Accepted','Reused'))+
    row('Received',total('Received','Rejected','Accepted','Reused'))+row('Accepted',total('Accepted','Reused'))+
    row('Rejected',total('Rejected'))+'<p>No emissions or landfill credit is assigned to a listing or quote.</p>')
}
function historyView(){
  return card(btn('Export decision record','exportRecord()')+'<h2>Order history</h2><p>Latest 80 changes · local time</p>'+
    (state.events.map(e=>`<details class="item"><summary>${e.event} · ${amount(e.plan)}</summary>
      <p>${new Date(e.time).toLocaleString()} · ${names(e.plan)} · ${e.policy.tonnes} t · ${e.policy.limit}% limit · ${money(e.policy.budget)} budget</p>
      ${e.plan?row('Upper bound',pct(e.plan.upper))+row('Test spend',money(e.plan.testing)):''}</details>`).join('')||'Changes will appear here.'))
}
act('read').then(()=>{
  const k=location.hash.match(/^#lot-([A-J])$/)?.[1]
  if(!state)return
  if(k)lot(k)
  const path=location.hash.slice(1)
  const target={supplier:1,buyer:2,quality:8,operations:4,test:3,stress:9,rescue:10}
  if(Object.hasOwn(target,path))go(target[path])
  if(path==='case')playCase(0)
})
