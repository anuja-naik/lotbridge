// A draft is local to the tab. Only an approved, feasible preview becomes an order constraint.
let draft=null
const picks=()=>draft??state.required??[]
const manage=()=>['Admin','Buyer'].includes(state.role)
function note(el,text){let p=document.createElement('p');p.textContent=text;el.append(p);return p}
function illustration(k,plant=false){
 const node=document.createElement('div')
 node.className='supplyPic'
 const n=plant?(k==='B'?10:11):(k.charCodeAt(0)-65)%10
 node.style.backgroundImage="url(supply-"+n+".webp)"
 node.setAttribute('role','img')
 node.setAttribute('aria-label',plant?'Illustration of an industrial plant':'Example PP regrind')
 return node
}
function supplierInfo(el,k){
 const l=state.lots[k],pictures=document.createElement('div')
 pictures.className='pair'
 pictures.append(illustration(k,true))
 if(photos[k]){let img=new Image();img.src=photos[k];img.alt='Uploaded lot '+k;pictures.append(img)}
 else pictures.append(illustration(k))
 el.append(pictures)
 note(el,'Illustrative plant · '+(photos[k]?'Uploaded material photo':'Illustrative regrind')+' · Synthetic demo').className='caption'
 row(el,l.name+' · Lot '+k,l.city+' → Chakan · '+l.km+' km · '+l.days+' days')
 row(el,'PP regrind · '+l.qty+' t',money(l.price)+'/t · '+money(l.haul)+' quoted haul')
 row(el,l.report+' · '+l.age+' days old',l.nominal+'–'+l.upper+'% impurity · '+l.method+' · '+l.unit)
 row(el,state.status[k][0],state.status[k][1]+' · '+(plan(state)?.q[k]||0)+' t allocated')
}
function supplierAnswer(x){
 const hits=Object.entries(state.lots).filter(([k,l])=>x.includes(l.name.split(' ')[0].toLowerCase())||new RegExp('\\blot\\s*'+k+'\\b','i').test(x)||k==='B'&&/आदित्य/.test(x))
 if(!hits.length)return false
 for(const [k,l] of hits.slice(0,3)){
 const d=say(l.name+'  /  Supplier profile')
 d.className='bubble profile'
 supplierInfo(d,k)
 btn(d,'Inspect lot '+k,()=>inspectLot(k))
 if(state.tests.some(t=>t.key===k))btn(d,'Compare test',()=>test(k))
 }
 return true
}
function inspectLot(k){
 const el=popup('Lot '+k+' · '+state.lots[k].name)
 supplierInfo(el,k)
 pickButton(el,k)
 if(state.role==='Quality'&&!state.lots[k].reviewed)lot(el,k)
 if(state.role==='Admin'&&!state.issued&&!state.lots[k].failed){
 const online=state.lots[k].online
 btn(el,online?'Withdraw supply':'Restore supply',()=>{ $('modal').close();return change(online?'toggle':'restore',{key:k},true) })
 }
 btn(el,'Marketplace',market)
}
function pickButton(el,k){
 if(state.issued){note(el,'RFQs issued · selection locked');return}
 const yes=picks().includes(k)
 btn(el,yes?'Remove pick '+k:'Select lot '+k,()=>{
 draft=yes?picks().filter(id=>id!==k):[...picks(),k]
 updateFloor(state)
 selection()
 }).className='go'
}
function selection(){
 const el=popup('Your lot selection')
 note(el,'Pick one or more required lots. LotBridge fills the remaining quantity. Your current plan stays in place until you apply a preview.')
 const group=document.createElement('div');group.className='pickGrid';el.append(group)
 for(const [k,l] of Object.entries(state.lots)){
 const yes=picks().includes(k)
 let b=btn(group,(yes?'✓ ':'')+k+' · '+l.qty+' t',()=>{
 draft=yes?picks().filter(id=>id!==k):[...picks(),k]
 updateFloor(state);selection()
 })
 b.setAttribute('aria-pressed',yes)
 }
 note(el,'Picked · '+(picks().join(' + ')||'Automatic')+'   /   Current allocation · '+(plan(state)?.keys.join(' + ')||'None'))
 const issues=picks().filter(k=>state.status[k][0]!=='Eligible')
 for(const k of issues)row(el,k+' · '+state.status[k][0],state.status[k][1])
 btn(el,'Clear picks',()=>{draft=[];updateFloor(state);selection()})
 btn(el,'Discard draft',()=>{draft=null;updateFloor(state);$('modal').close()})
 if(!manage())return btn(el,'Continue as Buyer',async()=>{await login('Buyer');selection()})
 const result=document.createElement('div')
 btn(el,'Preview allocation',async()=>{
 result.replaceChildren();note(result,'Checking quantity, quality and cost…')
 const keys=[...picks()],v=state.version
 const trial=await api('select',{data:{keys},preview:true})
 result.replaceChildren()
 const p=plan(trial)
 if(!p){
 title(result,'No feasible allocation')
 if(!issues.length){
 const blocked=trial.blocked[0]
 note(result,blocked?'Closest blocked blend '+blocked.keys.join(' + ')+' · '+blocked.upper.toFixed(2)+'% vs '+state.policy.limit+'% limit · '+money(blocked.cost)+' vs '+money(state.policy.budget)+' budget.':'No compatible combination for '+state.policy.tonnes+' t. Check minimum quantities, splitting and budget.')
 }else note(result,'Resolve the lot checks above or remove the affected picks.')
 if(keys.includes('B')&&state.tests.some(t=>t.key==='B'))btn(result,'Test B first',()=>{$('modal').close();test('B')})
 btn(result,'Edit requirements',()=>editor(state.policy))
 }else{
 title(result,summary(trial))
 for(const k of p.keys)row(result,trial.lots[k].name,p.q[k]+' t')
 note(result,'Applying clears earlier approvals and keeps these picks mandatory.')
 btn(result,'Apply allocation',async()=>{
 if(v!==state.version)throw Error('Preview expired. Please retry.')
 await change('select',{keys})
 }).className='go'
 }
 result.scrollIntoView?.({block:'nearest'})
 }).className='go'
 el.append(result)
}
function stage(i){
 const el=popup(['Procurement plan','Quality approval','Buyer approval','Mock RFQs'][i])
 const p=plan(state),n=state.approvals.length
 note(el,summary(state))
 for(const k of p?.keys||[])row(el,k+' · '+state.lots[k].name,p.q[k]+' t · ≤ '+state.lots[k].upper+'%')
 if(state.issued){
 note(el,'Order locked · mock quotes issued')
 if(i===3)for(const k of Object.keys(state.shipment))btn(el,'Download RFQ '+k,()=>downloadQuote(k))
 btn(el,'Track shipments',()=>enterDesk('Operations'))
 return
 }
 if(!i||!p){
 btn(el,'Select lots',selection)
 btn(el,'Requirements',()=>manage()?editor(state.policy):enterDesk('Buyer',()=>editor(state.policy)))
 btn(el,'Compare tests',()=>{$('modal').close();test()})
 if(p)btn(el,'Quality review',()=>stage(1))
 return
 }
 if(i<=n){note(el,'Approved for this revision');btn(el,'Continue',()=>stage(n+1));return}
 if(i>n+1){note(el,'Complete '+(n?'buyer':'quality')+' approval first.');btn(el,'Open required step',()=>stage(n+1));return}
 const role=i===1?'Quality':'Buyer'
 if(state.role!==role)return btn(el,'Continue as '+role,()=>enterDesk(role,()=>stage(i)))
 btn(el,['','Approve quality','Approve plan','Issue mock RFQs'][i],async()=>{
 await change(['','quality','buyer','issue'][i]);panel(false);stage(Math.min(3,i+1))
 }).className='go'
}
async function downloadQuote(key){
 const url=URL.createObjectURL(await api('rfq',{data:{key}})),a=document.createElement('a')
 a.href=url;a.download=key+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function enterDesk(role,after){
 await login(role)
 if(after)after()
 else window.scrollTo?.(0,0)
}
function resetDemo(){
 const el=popup('Reset this demo?')
 note(el,'Restore the original ten lots and ₹1,36,000 plan. This clears this sandbox’s changes, approvals, uploads and shipments.')
 btn(el,'Cancel',()=>$('modal').close())
 btn(el,'Reset demo',async()=>{
 await change('reset');pending='';$('input').value='';$('file').value='';panel(false)
 note(popup('Demo restored'),'Ten original lots · A + C · ₹1,36,000')
 btn($('content'),'Open Buyer',()=>enterDesk('Buyer'))
 }).className='go'
}
function adminTools(){
 const el=popup('Demo administration')
 note(el,'Manage this order directly. Sign-offs and dispatch remain with their assigned demo roles.')
 for(const [name,fn] of [['Manage inventory',market],['Add material',listing],['Set requirements',()=>editor(state.policy)],['Select lots',selection],['Quality review',()=>enterDesk('Quality',()=>stage(1))],['Buyer & RFQs',()=>enterDesk('Buyer',()=>stage(3))],['Dispatch',()=>enterDesk('Operations',()=>showMap())],['Audit trail',historyView],['Reset demo',resetDemo]])btn(el,name,fn)
}
