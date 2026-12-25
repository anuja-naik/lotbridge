// Coordinates are hand-placed on a schematic of the Pune supplier cluster.
const points=[[293,91],[414,258],[96,119],[650,93],[91,351],[268,288],[164,239],[682,360],[532,157],[174,57],[573,308],[387,48],[600,205],[279,387],[480,376]]
const destinations={Economic:'Lowest cost',Resilient:'Diversified',Transport:'Low transport'}
const tonnage=p=>p?Object.entries(p.q).map(([k,n])=>k+' '+n+' t').join(' · '):'No allocation'
function mode(m,split=policy.split){return act('policy',{...policy,mode:m,split},0)}
let paused=false
function network(){
  const dots=Object.keys(state.lots).map((k,i)=>{
    const l=state.lots[k], [x,y]=points[i], active=best?.q[k], eligible=state.status[k][0]==='Eligible'
    const color=active?'#dbff82':!l.online?'#fc8d77':!eligible?'#ffb25e':l.nominal<l.upper?'#e6a9ff':'#8fcebf'
    return `<g transform="translate(${x} ${y})" class="point" tabindex="0" role="button" aria-label="Inspect lot ${k}" onclick="lot('${k}')" onkeydown="if(event.key==='Enter')lot('${k}')">
      <title>${l.name} · ${l.km} km · ${l.qty} t · ${state.status[k][0]}</title>
      ${active?`<circle r="24" fill="${color}" opacity=".12"/><circle r="19" class="pulse" stroke="${color}" fill="none"/>`:''}
      <circle r="14" stroke="${color}" stroke-width="1.6" fill="${active?color:'#103f3d'}"/>
      <text y="5" text-anchor="middle" fill="${active?'#163929':color}" font-size="14" font-weight="bold">${k}</text>
      <text y="33" class="place" text-anchor="middle">${l.city.slice(0,12)}${active?' · '+active+'t':''}</text>
    </g>`
  }).join('')
  const roads=points.map(([x,y],i)=>`<path d="M${x-195} ${y+154}l102 -40 57 -85 36 -29 131 -26 89 -65" stroke="#42706a" opacity=".49" stroke-width="${i%3?1:3}"/>`).join('')
  const routes=(best?.keys||[]).map((k,i)=>{
    const [x,y]=points[k.charCodeAt(0)-65]
    const d=`M${x} ${y} Q${(x+384)/2} ${Math.min(y,173)-50} 384 173`
    return `<path d="${d}" stroke="#9ede67" stroke-width="9" opacity=".12"/><path d="${d}" stroke="#d4ff76" stroke-width="2" stroke-dasharray="5 5" class="moving"/>
    <g class="truck"><rect x="-7" y="-4" width="10" height="8" rx="1" fill="white"/><rect x="4" y="-3" width="4" height="6" fill="#ddfb8a"/><animateMotion dur="${3+i*.63}s" path="${d}" repeatCount="indefinite" rotate="auto"/></g>`
  }).join('')
  const lines=Array.from({length:23},(_,i)=>`<path d="M-60 ${95+i*9} Q30 ${66+i*8} 80 ${8+i*9} T206 ${-86+i*6} M450 ${460+i*5} Q500 ${320+i*6} 630 ${306+i*8} T835 ${224+i*6}" stroke="#75ad93" opacity=".15"/>`).join('')
  return `<div class="network">
    <div class="row maphead"><span><i class="live"></i> PUNE CLUSTER</span><div class="flex">${btn('Road map','roadMap()','','mapbutton')}${btn(paused?'Play routes':'Pause routes','pauseMap(this)','','mapbutton')}</div></div>
    <svg class="${paused?'paused':''}" id="routes" viewBox="0 0 760 440" aria-label="Schematic showing selected routes to Chakan">
    <defs><pattern id="mesh" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".9" fill="#7eafa5" opacity=".27"/></pattern></defs>
    <rect width="760" height="440" fill="url(#mesh)"/>${lines}${roads}
    <path d="M-10 210Q91 194 130 252T275 324T403 350T560 271T790 323" stroke="#3c8385" stroke-width="8" opacity=".65"/>
    <text x="301" y="351" fill="#82b7ac" font-size="19" letter-spacing="6">PUNE</text>
    ${routes}${dots}
    <g transform="translate(384 173)"><circle r="44" fill="#59cfba" opacity=".13"/><circle r="32" stroke="#91edd6" stroke-width="1.5" fill="#0d534a"/>
    <path d="M-19 12V-8L-6 0V-9L6 0 9 -17H15L19 12Z" fill="#b1ffe7"/><path d="M-14 6h6m4 0h6m4 0h6" stroke="#084536" stroke-width="3"/>
    <text text-anchor="middle" class="place" y="52">Chakan plant</text></g>
    </svg>
    <div class="legend"><span>● Selected</span><span>● Available</span><span>● Test range</span><span>● Screened out</span><span>● Offline</span></div>
    <div class="caption">Schematic · estimated distances · select a node to inspect</div></div>`
}
function animateMap(){
  if(typeof matchMedia==='undefined')return
  const svg=$('routes')
  if(svg&&(paused||matchMedia('(prefers-reduced-motion: reduce)').matches))svg.pauseAnimations?.()
}
function pauseMap(b){
  paused=!paused
  const svg=$('routes')
  if(paused)svg.pauseAnimations?.()
  else svg.unpauseAnimations?.()
  svg.classList.toggle('paused',paused)
  b.textContent=paused?'Play routes':'Pause routes'
}
function strategies(s,interactive=true){
  return `<div class="choices">${Object.entries(s.modes).map(([m,p])=>
  `<button ${!interactive||locked?'disabled':''} class="choice ${s.policy.mode===m?'picked':''}" onclick="mode('${m}')">
  <span>${icon(m==='Economic'?'Scale':m==='Transport'?'Truck':'GitBranch')} ${destinations[m]}</span>
  <b>${amount(p)}</b><em>${tonnage(p)}</em>
  ${p?`<em>${pct(p.share)} max share · ${p.tkm} t·km</em>`:''}</button>`).join('')}</div>`
}
function overview(){
  const t=locked?null:state.tests[0]
  return `<div class="nextstep"><div><small>NEXT DECISION</small>
  <h2>${locked?'Follow the issued lots':t?.gain>0?'Testing lot '+t.key+' could save '+money(t.gain):best?'Ready for human review':'No feasible allocation'}</h2>
  <span>${locked?'Record receipt, acceptance and reuse separately.':t?.gain>0?'Favorable result includes the '+money(policy.fee)+' fee. Fallback: '+amount(t.no)+'.':best?'Check the evidence and delivered cost before issuing quotes.':'Review demand, available inventory and budget.'}</span></div>
  ${btn(locked?'View shipments':t?.gain>0?'Compare test outcomes':best?'Check plan':'Edit constraints','go('+(locked?5:t?.gain>0?3:best?4:2)+')','ArrowRight','primary')}</div>
  <div class="stage">${network()}
  <div class="decision">
    <div class="row"><small>${destinations[policy.mode]}</small>${tag(locked?'Issued':best?'Feasible':'No match',best?'':'warn')}</div>
    <div class="price">${amount(best)}</div>
    ${best?row("Budget remaining",money(policy.budget-best.cost))+row("Quality headroom",+(policy.limit-best.upper).toFixed(3)+' percentage points'):""}
    <p>${best?money(Math.round(best.cost/policy.tonnes))+' / t delivered · day '+best.arrival:'Try changing demand or the budget.'}</p>
    ${best?bar(Object.values(best.q))+best.keys.map((k,i)=>`<button class="lotline" onclick="lot('${k}')"><span><i class="dot" style="background:${colors[i%5]}"></i>${state.lots[k].name}</span><b>${best.q[k]} t ›</b></button>`).join('')+
    row('Blend upper bound',pct(best.upper)+' / '+policy.limit+'%'):''}
    ${btn(locked?'Track lots':best?'Review plan':'Change requirement',locked?'go(5)':best?'go(4)':'go(2)','ArrowRight','primary')}
    ${!locked&&t?btn('Explore outcomes','go(3)','FlaskConical','plain'):''}
  </div></div>
  <div class="row bench"><div><h2>Compare strategies</h2><div class="muted">${policy.split?'One-tonne increments · fixed freight per dispatch':'Switch to split lots to explore smaller allocations.'}</div></div>
  ${locked?'':`<div class="switch">${btn('Whole lots',"mode(policy.mode,false)",'',!policy.split?'active':'')}${btn('Split lots',"mode(policy.mode,true)",'',policy.split?'active':'')}</div>`}</div>
  ${strategies(state)}
  <div class="stats">${[
    ['FlaskConical','Test before commit',t&&t.gain>0?money(t.gain)+' potential saving':'Compare report bounds',3],
    ['Activity','Stress lab',state.stress.filter(a=>a.plan).length+' / '+state.stress.length+' disruptions covered',9],
    ['GitBranch','Material rescue',state.rescue.reduce((a,b)=>a+b.qty,0)+' t of alternative demand matched',10]
  ].map(([i,h,l,n])=>`<button class="shortcut" onclick="go(${n})"><span class="icon">${icon(i)}</span><span>${h}<em>${l}</em></span>${icon('ArrowUpRight')}</button>`).join('')}</div>`
}
function testGraphic(t){
  const a=t.candidate
  return `<div class="twin"><small>Decision tree · lot ${t.key}</small>
  <div class="branch"><b>${amount(best)} today</b><span>↙ &nbsp; ${money(policy.fee)} test &nbsp; ↘</span>
  <div class="row"><div>PASS <b>${amount(t.yes)}</b></div><div>FAIL <b>${amount(t.no)}</b></div></div></div>
  ${a?[['Nominal',a.nominal],['Upper bound',a.upper]].map(([label,v])=>{
    const scale=Math.max(a.upper,policy.limit,.01)*1.18
    return `<div class="gauge"><span>${label}</span><div><i style="width:${100*v/scale}%;background:${v>policy.limit?'#ffb478':'#dbfa80'}"></i><u style="left:${100*policy.limit/scale}%"></u></div><b>${pct(v)}</b></div>`
  }).join('')+'<div class="caption">White marker · '+policy.limit+'% buyer limit</div>':''}</div>`
}
function stressLab(){
  const cases=state.stress
  if(!cases.length)return card('Set a feasible baseline first. '+btn('Plan builder','go(2)'))
  const n=cases.filter(c=>c.plan).length
  return `<div class="twin row"><div><small>Independent disruptions</small><div class="price">${n} of ${cases.length} covered</div>
    Each case starts from the current order. This is a scenario count, not a probability.</div>
    <div class="dial" style="--angle:${360*n/cases.length}deg"><b>${Math.round(n/cases.length*100)}%</b></div></div>
    ${scenarioForm()}<div class="row bench"><h2>Recovery plans</h2>${locked?'':btn('Diversify supply',"mode('Resilient',true)",'GitBranch','primary')}</div>
    <div class="grid">${cases.map((c,i)=>`<div class="card reveal" style="--delay:${i*.08}s"><div class="row"><h3>${c.title}</h3>${tag(c.plan?'Covered':'Shortfall',c.plan?'':'bad')}</div>
    <strong>${amount(c.plan)}</strong>${c.plan?bar(Object.values(c.plan.q))+tonnage(c.plan)+'<p>Change in spend '+(c.delta>0?'+':'')+money(c.delta)+' · day '+c.plan.arrival+'</p>':'<p>No combination satisfies every constraint.</p>'}</div>`).join('')}</div>
    <p>Demand shocks change total tonnage. Comparisons show total spend. Issued orders are never modified.</p>`
}
function rescueView(){
  const matches=state.rescue
  return `<div class="twin"><small>Second destinations · joint allocation</small><div class="price">${matches.reduce((a,b)=>a+b.qty,0)} t matched</div>
  Primary allocations stay reserved. Each remaining tonne can go to only one processor.
  ${ribbons(matches)}
  ${matches.map((m,i)=>`<div class="flow reveal" style="--delay:${i*.15}s"><b>Lot ${m.key} · ${state.lots[m.key].upper}%</b><i></i><strong>${m.qty} t</strong><i></i><b>${m.buyer}</b></div>`).join('')}</div>
  <div class="grid">${matches.map(m=>card(`<div class="row">${tag('LB-'+m.key)}${btn('Inspect',`lot('${m.key}')`,'ArrowUpRight','plain')}</div><h2>${m.buyer}</h2><p>${m.reason}</p>
    ${row('Available match',m.qty+' t')}${row('Lot upper / buyer cap',state.lots[m.key].upper+'% / '+m.limit+'%')}${rescueEconomics(m)}`)).join('')}</div>
  <p>Exploratory matches for the same PP stream. Bhosari accepts up to 5 t within 7 days. Talegaon accepts up to 6 t within 9 days. Both use independent caps and modeled lead times. Confirm freight, process compatibility and buyer approval separately. No match counts as reuse.</p>`
}
let draftReport, reportUrl
function reader(){
  return `<div class="row"><p>First page · labeled fields · PDF up to 4 MB · use synthetic documents only</p>
    <div class="flex"><a href="/sample.pdf" download="QC-421.pdf">Download sample</a>
    ${btn('Scan example','scanReport()','FileText','primary')}</div></div>
    <div class="grid"><div class="card"><label>Choose a laboratory report<input type="file" accept="application/pdf" onchange="if(this.files.length)scanReport(this.files[0])"></label>
    <div id="paper"><div class="sheet"><small>Material analysis</small><h2>QC-421</h2><hr/>PP regrind<br/>M1 · Mass fraction<hr/>Lot K<br/>Riverbend Materials Lab</div></div></div>
    <div class="card" id="findings"><h2>Evidence review</h2><p>Scan the built-in report to compare its values with your procurement policy. The next lot is ${String.fromCharCode(65+Object.keys(state.lots).length)}.</p>
    ${row('Expected method','M1')}${row('Expected unit','mass%')}${row('Maximum age',policy.age+' days')}${row('Individual cap','10%')}</div></div>`
}
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
async function scanReport(file){
  const panel=$('findings')
  panel.innerHTML='<h2>Reading page one…</h2><div class="scanner"></div>'
  try{
    if(!file)file=await (await fetch('/sample.pdf')).blob()
    if(file.size>4000000)throw Error('Use a PDF under 4 MB.')
    if(reportUrl)URL.revokeObjectURL(reportUrl)
    reportUrl=URL.createObjectURL(file)
    $('paper').innerHTML=`<object type="application/pdf" data="${reportUrl}" width="100%" height="510"><a href="${reportUrl}">Open PDF</a></object>`
    const response=await fetch('/extract',{method:'POST',body:file})
    const data=await response.json()
    if(!response.ok)throw Error(data.detail)
    const v=data.values
    if(!v.fingerprint)throw Error("Please retry after the report service finishes updating.")
    const next=String.fromCharCode(65+Object.keys(state.lots).length)
    const invalid={linked:v.linked!==next,material:v.material.toLowerCase()!=='pp regrind',method:v.method!=='M1',unit:v.unit!=='mass%',
      date:v.age===''||v.age<0||v.age>policy.age,report:!(/^[A-Z0-9-]{1,20}$/.test(v.report))||Object.values(state.lots).some(l=>l.report===v.report||l.fingerprint===v.fingerprint),
      nominal:!(Number(v.nominal)>=0),upper:!(+v.upper>=+v.nominal&&+v.upper<=10)}
    const flagged=Object.keys(data.labels).filter(k=>!v[k]||invalid[k])
    draftReport=v
    panel.innerHTML=`<div class="row"><h2>Evidence review</h2>${tag(data.source)}</div>
      <p>${flagged.length?flagged.length+' checks need attention. Compare the highlighted fields with the original.':'Fields meet the demo policy. Confirm the original before signing off.'}</p>
      ${Object.entries(data.labels).map(([k,label])=>row(label,tag(safe(v[k]||'Missing'),flagged.includes(k)?'warn':''))).join('')}
      <p>The PDF stays out of storage. Confirm extracted fields manually. Supplier and freight terms are entered separately.</p>
      ${!locked&&!flagged.length?btn('Use reviewed values','register(draftReport)','Check','primary'):btn('Open inventory','go(1)','Boxes')}`
  }catch(e){panel.textContent=e.message}
}
function footprint(){
  if(!best)return '<p>No active procurement plan.</p>'
  return `<div class="twin"><small>Planned freight · tonne kilometres</small><div class="price">${best.tkm} t·km</div>
  ${best.keys.map(k=>`<div class="flow">Lot ${k}<i></i>${best.q[k]} t × ${state.lots[k].km} km<i></i>${best.q[k]*state.lots[k].km} t·km</div>`).join('')}</div>
  <details class="card"><summary>Compare a conventional supply scenario</summary><p>Enter your own assumptions. Leave fields blank to withhold estimates. Compare equal delivered tonnes, using the same boundary for both supply chains.</p>
  <form id="baseline" oninput="impactCalc(this)"><div class="fields">${Object.entries({
    price:'Virgin delivered ₹/t',route:'Virgin supply km',rate:'Freight kg CO₂e/t·km',virgin:'Virgin production kg CO₂e/t',process:'Recovery processing kg CO₂e/t',disposal:'Avoidable disposal ₹/t',ratio:'Displacement fraction (0–1)'
  }).map(([k,label])=>`<label>${label}<input name="${k}" type="number" min="0" max="${k==='ratio'?1:10000000}" step="any"></label>`).join('')}</div></form>
  <div id="estimate"></div><p>Planned emissions difference = tonnes × (virgin production − recovery processing) + (baseline tonne-km − selected tonne-km) × freight factor. This assumes 1:1 functional equivalence. Disposal and displacement estimates use only confirmed reuse. No automatic carbon credit.</p></details>`
}
function impactCalc(form){
  const v=Object.fromEntries(new FormData(form)), q=policy.tonnes
  const used=best.keys.reduce((a,k)=>a+(state.shipment[k]==='Reused'?best.q[k]:0),0)
  if(!form.checkValidity()){$('estimate').textContent='Check the allowed range.';return}
  $('estimate').innerHTML=[
    v.price!==''&&row('Planned procurement difference',money(Math.round(q*v.price-best.cost))),
    v.route!==''&&row('Baseline transport',q*v.route+' t·km'),
    ['rate','route','virgin','process'].every(k=>v[k]!=='')&&row('Modeled difference',(q*(v.virgin-v.process)+(q*v.route-best.tkm)*v.rate).toFixed(2)+' kg CO₂e'),
    v.disposal!==''&&row('Potential avoided disposal',money(used*v.disposal)),
    v.ratio!==''&&row('Potential virgin displacement',(used*v.ratio).toFixed(2)+' t')
  ].filter(Boolean).join('')
}
let story, frame=0, autoPlay=true
async function playCase(index,auto=true){
  autoPlay=auto
  frame=index
  clearTimeout(window.caseTimer)
  if(!story){
    modal('Chakan · 10 tonnes','<p>Calculating the reference case…</p>')
    try{story=await (await fetch('/case')).json()}catch{ $('modal').textContent='Unable to load the example. Press Escape to close.';return }
    if(!$('modal').open)return
  }
  const t=story.test
  const steps=[
    [t.candidate,'The cheapest offer','Six tonnes from A and four from B. The nominal blend looks good at 3.6%.','3.6%','Nominal blend'],
    [t.candidate,'One number changes the order','B could contain 8% additive. At that bound the blend crosses the 4% ceiling.','4.4%','Above the limit'],
    [story.current,'Buy with reviewed evidence','Replacing B with C brings the upper bound down to 3.2%.',amount(story.current),'Without another test'],
    [t.yes,'Test B before committing','A favorable result puts A + B back in scope. The ₹2,000 fee is included.',money(t.gain),'Potential saving'],
    [t.no,'What if B fails?','The order returns to A + C. Testing costs one day and the fee is still payable.',amount(t.no),'Fallback including test']
  ]
  const [plan,title,caption,number,metricText]=steps[index]
  modal('Reference case · '+(index+1)+' / 5',`<div class="scene">
    <div class="chapters">${steps.map((_,i)=>`<i class="${i<=index?'lit':''}"></i>`).join('')}</div>
    <h1>${title}</h1><p>${caption}</p>
    <div class="sceneBody"><div>${plan.keys.map(k=>`<div class="flow"><b>Lot ${k} · ${plan.q[k]} t</b><i></i></div>`).join('')}</div>
      <img src="plant.svg" alt="Chakan plant"></div>
    <div class="row"><div><small>${metricText}</small><div class="price" style="color:${index===1?'#ffc186':'#dcff91'}">${number}</div></div>
    <div>Plan ${names(plan)}<br>${amount(plan)}</div></div></div>
    <div class="row bench">${btn('Back',`playCase(${Math.max(0,index-1)},false)`)}
    ${index<4?btn(auto?'Pause':'Resume',`playCase(${index},${!auto})`)+btn('Next',`playCase(${index+1},${auto})`,'ArrowRight','primary'):btn('Try the workspace',"$('modal').close();go(0)",'ArrowRight','primary')}</div>
    <p>Independent replay · your order remains unchanged.</p>`)
  $('modal').classList.add('cinema')
  if(index<4&&auto)window.caseTimer=setTimeout(()=>{if($('modal').open)playCase(index+1)},5500)
}

// Fictional site coordinates [longitude, latitude]. No browser geolocation.
const sites=[[73.805,18.764],[73.85,18.63],[73.674,18.737],[74.24,18.76],[73.69,18.51],[73.8,18.63],[73.733,18.59],[74.58,18.4],[73.85,18.67],[73.691,18.72]]
const hub=[73.864,18.755]
function roadMap(){
  modal('Pune · geographic view',`<p>Show synthetic site coordinates on OpenStreetMap. Map tiles are requested from OpenStreetMap. Road estimates use the public OSRM demo service on demand. New lots without coordinates stay on the schematic.</p>
    ${btn('Show geographic map','drawRoads()','MapPin','primary')}`)
}
function drawRoads(){
  modal('Pune · geographic view',`<div id="geo"></div>
    <p>Select a pin to request a road estimate. Straight lines show allocations. Road estimates do not overwrite procurement quotes or lead times.</p>
    <div id="roadstatus">Green pins are selected. White pins are other sample lots.</div>`)
  $('modal').classList.add('cinema')
  const el=$('geo'), w=el.clientWidth,h=el.clientHeight
  const z=w>580?10:9
  function tile([x,y]){
    return [(x+180)/360*2**z,(1-Math.asinh(Math.tan(y*Math.PI/180))/Math.PI)/2*2**z]
  }
  const [cx,cy]=tile(w>580?[74.06,18.62]:[74.09,18.62])
  const left=cx*256-w/2,top=cy*256-h/2
  function xy(point){const [x,y]=tile(point);return [x*256-left,y*256-top]}
  for(let i=Math.floor(left/256);i<=Math.floor((left+w)/256);i++){
    for(let j=Math.floor(top/256);j<=Math.floor((top+h)/256);j++)
      el.insertAdjacentHTML('beforeend',`<img alt="" style="position:absolute;left:${256*i-left}px;top:${256*j-top}px" src="https://tile.openstreetmap.org/${z}/${i}/${j}.png">`)
  }
  const [x,y]=xy(hub)
  let lines='',pins=''
  sites.forEach((site,i)=>{
    const k=String.fromCharCode(65+i),[a,b]=xy(site),selected=best?.q[k]
    if(selected)lines+=`<path stroke="#166054" stroke-width="3" stroke-dasharray="6 4" class="moving" d="M${a} ${b}L${x} ${y}"/>`
    const offset=[[0,-14],[12,0],[-14,0],[0,0],[0,0],[-12,0],[0,15],[0,0],[16,-12],[9,19]][i]
    pins+=`<button class="pin ${selected?'primary':''}" style="left:${a+offset[0]}px;top:${b+offset[1]}px" onclick="roadEstimate(${i})">${k}</button>`
  })
  el.insertAdjacentHTML('beforeend',`<svg style="position:absolute;width:100%;height:100%">${lines}<path stroke="#2363bf" stroke-width="4" id="roadpath"/><circle cx="${x}" cy="${y}" fill="#2462bc" stroke="white" r="7"/></svg>${pins}
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>`)
  el.project=xy
}
let lastRoad=0
async function roadEstimate(i){
  if(Date.now()-lastRoad<1200)return
  lastRoad=Date.now()
  const k=String.fromCharCode(65+i),l=state.lots[k],el=$('geo'),panel=$('roadstatus')
  const label=k+' · '+l.city+' · '+money(Math.round(l.haul*policy.freight/100))+' freight · '
  panel.textContent=label+'Routing…'
  $('roadpath').removeAttribute('d')
  try{
    const url='https://router.project-osrm.org/route/v1/driving/'+sites[i].join(',')+';'+hub.join(',')+'?overview=simplified&geometries=geojson'
    const route=(await (await fetch(url,{signal:AbortSignal.timeout(5500)})).json()).routes[0]
    if(el!==$('geo'))return
    $('roadpath').setAttribute('d','M'+route.geometry.coordinates.map(p=>el.project(p).join(' ')).join('L'))
    panel.textContent=label+(route.distance/1000).toFixed(1)+' km · '+Math.round(route.duration/60)+' min driving · OSRM / OSM'
  }catch{panel.textContent=label+'Routing unavailable. Demo estimate '+l.km+' km · '+l.days+' days including handling.'}
}

function assayPanel(t){
  if(!t.candidate || t.bound==null)return ''
  const l=state.lots[t.key]
  return `<div class="assay">
    <div class="row"><h2>What result changes the order?</h2>${tag('Simulation')}</div>
    <p>Move the reviewed upper bound for lot ${t.key}. The allocation stays fixed at ${tonnage(t.candidate)}.</p>
    <label>Lot ${t.key} upper bound
      <input type="range" min="${l.nominal}" max="${l.upper}" step="any" value="${l.upper}" oninput="showBlend(this,'${t.key}')">
    </label>
    <output aria-live="polite">${pct(l.upper)} → ${pct(t.candidate.upper)} blend · exceeds ${policy.limit}%</output>
    <p>Threshold ${pct(t.bound)} · Preview only. No test fee or time spent.</p>
    </div>`
}
function showBlend(input,key){
  const t=state.tests.find(item=>item.key===key)
  const value=Number(input.value)
  const blend=t.candidate.upper+(value-state.lots[key].upper)*t.candidate.q[key]/policy.tonnes
  const out=input.parentElement.nextElementSibling
  const fits=blend<=policy.limit+1e-9
  out.style.color=fits?'#126348':'#963c19'
  out.textContent=pct(value)+' → '+pct(blend)+' blend · '+(fits?'within':'exceeds')+' '+policy.limit+'% limit'
}

function scenarioForm(){
  return card(`<h2>Simulate a disruption</h2><p>Combine supplier withdrawals with a delay or a new freight quote. This preview leaves the order unchanged.</p>
    <form onsubmit="event.preventDefault();simulate(this)">
    <fieldset><legend>Withdraw lots</legend><div class="flex">${Object.keys(state.lots).filter(k=>state.status[k][0]==='Eligible').map(k=>`<label class="pick"><input type="checkbox" name="lot" value="${k}"> LB-${k}</label>`).join('')}</div></fieldset>
    ${fields({tonnes:'Demand (t)',freight:'Freight (% of quote)'},policy)}
    <label>Extra delay (days)<input type="number" name="delay" min="0" max="30" value="0" required></label>
    <button class="primary">Find recovery plan</button><div aria-live="polite" class="result"></div></form>`)
}
async function simulate(form){
  const values=new FormData(form), out=form.querySelector('.result')
  const button=form.querySelector('button')
  button.disabled=true
  out.textContent='Checking available supply…'
  try{
    const {plan,advice}=await api('scenario',{...Object.fromEntries(values),unavailable:values.getAll('lot')})
    out.textContent=plan?tonnage(plan)+' · '+amount(plan)+' · day '+plan.arrival+' · '+pct(plan.upper)+' upper blend · '+money(plan.cost-best.cost)+' change in total spend':advice
  }catch(e){out.textContent='Unable to calculate. Try again.'}
  finally{button.disabled=false}
}
function exportRecord(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({synthetic:true,exported:new Date().toISOString(),...state},null,2)],{type:'application/json'}))
  a.download='LotBridge-decision-v'+state.version+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function sensitivity(t){
  if(!best||!t.yes||!t.no)return ''
  return `<details class="sensitivity"><summary>What is the test worth?</summary>
    <p>Assume only pass and failure. Enter your own favorable probability. No probability is predicted.</p>
    <label>Favorable probability (%)<input type="number" min="0" max="100" step="any" placeholder="0–100" oninput="this.parentElement.nextElementSibling.textContent=this.value!==''&&this.checkValidity()?'Expected saving '+money(Math.round(${best.cost}-((this.value/100)*${t.yes.cost}+(1-this.value/100)*${t.no.cost}))):''"></label><output aria-live="polite"></output></details>`
}
function rescueEconomics(m){
  return `<details><summary>Check commercial viability</summary><p>Enter an alternate buyer offer and route costs for these ${m.qty} tonnes.</p>
  <form oninput="margin(this,${m.qty},${state.lots[m.key].price})">
  ${['Buyer offer ₹/t','Processing ₹/t','Total freight ₹'].map(label=>`<label>${label}<input required type="number" min="0" max="10000000"></label>`).join('')}
  <output aria-live="polite"></output></form></details>`
}
function margin(form,q,price){
  const [offer,processing,freight]=Array.from(form.querySelectorAll('input'),x=>+x.value)
  form.querySelector('output').textContent=form.checkValidity()?'Estimated margin after material, processing and freight '+money((offer-processing-price)*q-freight):'Complete all costs'
}

function ribbons(matches){
  if(!matches.length)return '<p>No eligible alternate allocations.</p>'
  const destinations=[...new Set(matches.map(m=>m.buyer))]
  const sorted=[...matches].sort((a,b)=>a.key.localeCompare(b.key))
  const total=matches.reduce((sum,m)=>sum+m.qty,0)
  const height=160+matches.length*20
  const scale=160/total
  const offsets={}
  let right=10
  for(const buyer of destinations){
    offsets[buyer]=right
    right+=matches.filter(m=>m.buyer===buyer).reduce((n,m)=>n+m.qty*scale,0)+20
  }
  let left=10
  return `<svg class="ribbons" viewBox="0 0 600 ${height}" role="img" aria-label="Material flow, ribbon width represents tonnes">${sorted.map(m=>{
    const width=scale*m.qty,y=left+width/2,z=offsets[m.buyer]+width/2
    left+=width+16
    offsets[m.buyer]+=width
    return `<path d="M95 ${y} C240 ${y} 280 ${z} 425 ${z}" stroke="${destinations.indexOf(m.buyer)?'#67cdb4':'#c9f76f'}" stroke-opacity=".75" stroke-width="${width}"/><text x="4" y="${y+5}">${m.key} · ${m.qty} t</text>`
  }).join('')}${destinations.map(b=>{
    const weight=matches.filter(m=>m.buyer===b).reduce((n,m)=>n+m.qty,0)
    return `<text x="436" y="${offsets[b]-weight*scale/2+5}">${b}</text>`
  }).join('')}</svg>`
}
