// Orthographic factory model. Dimensions are illustrative, independent of order quantities.
function factory(){
 const pt=(x,y,z=0)=>[(x-y)*.866,(x+y)*.5-z].map(n=>+n.toFixed(1)).join(',')
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const poly=(c,...points)=>'<polygon fill="'+c+'" points="'+points.join(' ')+'"/>'
 const path=(p,c,w,attr='')=>'<path fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" '+attr+' d="M'+p.join(' L')+'"/>'
 const iron=['#85979a','#475860','#2b3841'],clay=['#ffb568','#e96126','#aa3515'],ivory=['#fffbeb','#ead8bb','#baa183'],blue=['#aae1da','#348b91','#206270']
 function block(x,y,z,w,d,h,[a,b,c]=ivory){
 let A=pt(x,y,z+h),B=pt(x+w,y,z+h),C=pt(x+w,y+d,z+h),D=pt(x,y+d,z+h),E=pt(x+w,y+d,z)
 return poly(b,D,C,E,pt(x,y+d,z))+poly(c,B,C,E,pt(x+w,y,z))+poly(a,A,B,C,D)
 }
 const ellipse=(x,y,z,r,color)=>'<ellipse transform="translate('+pt(x,y,z)+')" rx="'+r+'" ry="'+r*.5+'" fill="'+color+'"/>'
 function drum(x,y,z,r,h,c='steel'){
 return '<g transform="translate('+pt(x,y,z)+')"><path fill="url(#'+c+')" d="M-'+r+' 0a'+r+' '+r/2+' 0 0 0 '+2*r+' 0v-'+h+'h-'+2*r+'Z"/></g>'+ellipse(x,y,z+h,r,'#fff4dc')+ellipse(x,y,z+h,r-2,'#c6bcaa')
 }
 const pallet=(x,y,z)=>block(x-19,y-19,z,38,38,5,iron)+block(x-17,y-17,z+5,34,34,32,clay)+repeat(2,i=>block(x-11+i*18,y-17,z+37,3,35,1)+block(x-11+i*18,y+17,z+5,3,1,32))
 const pipe=(arr,c)=>path(arr,'#694833',10)+path(arr,c,8)+'<g transform="translate(0 -2)">'+path(arr,'#fff5d5',1.7,'stroke-dasharray="15 14" class="stream"')+'</g>'
 function silo(x,y){
 return repeat(4,i=>block(x-26+i%2*45,y-26+Math.floor(i/2)*45,6,6,6,45,iron))+drum(x,y,35,40,118)+repeat(4,i=>drum(x,y,40+i*32,41,3,'ring').split('<ellipse')[0])+drum(x,y,153,20,8)+drum(x,y,161,11,7,'ring')+repeat(2,i=>block(x-10+i*18,y+40,12,3,3,154,iron))+repeat(16,i=>block(x-10,y+41,15+i*10,21,3,2,iron))
 }
 function shed(x,y,c){
 return block(x,y,4,202,144,100)+repeat(17,i=>block(x+12*i,y+144,4,2,2,99))+block(x+20,y+146,4,86,3,75,iron)+block(x+25,y+150,4,76,2,60,[...iron.slice(0,1),'#30292a','#18191b'])+block(x+14,y+141,78,100,15,7,c)+block(x+120,y+146,39,71,2,35,blue)+repeat(5,i=>block(x+122+i*16,y+148,38,2,2,37))+block(x-4,y-4,104,210,152,8,c)+block(x,y,112,202,144,4)+repeat(2,i=>block(x+115,y+25+i*53,116,48,42,10,iron)+drum(x+139,y+46+i*53,126,17,4)+ellipse(x+139,y+46+i*53,131,14,'#354750')+ellipse(x+139,y+46+i*53,132,5,'#899491'))
 }
 function truck(x,y){
 const wheel=i=>'<g transform="translate('+pt(x+i,y+64,19)+') skewY(30)"><circle r="16" fill="#262832"/><circle r="10" fill="#988d81"/><circle r="6" fill="#f6e1c8"/><circle r="3" fill="#433631"/></g>'
 return block(x,y,15,224,62,13,iron)+block(x,y,28,162,62,76,ivory)+repeat(23,i=>block(x+4+7*i,y+62,28,2,2,75))+block(x,y+64,46,161,2,20,clay)+'<text transform="translate('+pt(x+32,y+67,51)+') skewY(30)" font-family="sans-serif" font-weight="bold" fill="white">LotBridge</text>'+block(x+168,y,28,53,62,55,clay)+block(x+180,y,50,42,63,25,iron)+block(x+184,y,49,3,64,27,clay)+block(x+221,y+9,27,3,44,16,iron)+repeat(2,i=>block(x+222,y+i*54,30,3,7,7))+[22,56,149,198].map(wheel).join('')
 }
 const floor=repeat(21,i=>path([pt(i*50-500,-500),pt(i*50-500,500)],'#bf896637',1)+path([pt(-500,i*50-500),pt(500,i*50-500)],'#bf896637',1))
 const pad=(x,y,w,d)=>'<g filter="url(#shade)">'+block(x,y,0,w,d,6)+'</g>'
 const line=block(-325,68,20,570,58,9,iron)+repeat(58,i=>block(-325+i*10,69,29,6,56,4))+repeat(10,i=>block(-325+i*60,119,0,5,5,23,iron))+
 repeat(9,i=>'<g transform="translate('+pt(-300+i*60,97)+')"><g class="cargo" style="animation-delay:-'+i*.54+'s">'+pallet(0,0,33)+'</g></g>')
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="850" viewBox="-600 -450 1200 850"><defs><linearGradient id="steel"><stop stop-color="#9e8069"/><stop offset=".28" stop-color="#fffaed"/><stop offset=".55" stop-color="#ded9cc"/><stop offset=".81" stop-color="#998e80"/><stop offset="1" stop-color="#655952"/></linearGradient><linearGradient id="ring"><stop stop-color="#ffbc74"/><stop offset="1" stop-color="#bc3a10"/></linearGradient><filter id="shade" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter></defs>'+
 floor+block(-500,-200,0,1000,440,1)+block(-210,-416,0,400,250,1)+
 block(167,-200,1,330,430,2,['#938a81',...iron.slice(1)])+path([pt(178,185,4),pt(490,185,4)],'#fff1c2',3,'stroke-dasharray="26 14"')+
 pad(-425,-150,295,330)+pad(-141,-385,265,252)+pad(-117,-96,245,233)+
 shed(-117,-365,blue)+repeat(3,i=>drum(37+i*24,-175,4,10,26,'ring'))+
 pipe([[54,-207,32],[54,-120,32],[55,-120,120],[55,-33,120]].map(p=>pt(...p)),'#57b1cb')+
 shed(-405,-144,clay)+repeat(6,i=>pallet(-243+i%3*43,35+Math.floor(i/3)*46,4))+
 pipe([pt(-199,-87,33),pt(-51,-87,33),pt(-51,-87,170),pt(-51,-32,170)],'#f4783f')+
 block(-102,-86,0,198,148,8,iron)+silo(-49,-30)+silo(49,-30)+
 pipe([pt(-47,-32,168),pt(-47,-32,195),pt(49,-32,195),pt(49,-32,168)],'#f4783f')+
 drum(0,31,7,32,53)+drum(0,31,60,34,6,'ring')+drum(0,31,66,12,14)+
 line+truck(236,65)+repeat(4,i=>pallet(105+i*45,168,2))+
 repeat(6,i=>block(-157+i*47,215,0,6,6,27,clay)+block(-157+i*47,215,17,6,6,6))+'</svg>'
}

let currentStation, lastRole, scaleFactor=1
function updateFloor(s){
 const p=plan(s),t=s.tests[0],lots=Object.entries(s.lots),legs=Object.entries(s.shipment)
 const scrollTo=id=>$(id).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
 const count=lots.filter(([,l])=>l.online).length
 const views=[
 ['Overview',0,-15,1,'PP regrind',s.policy.tonnes+' t requested · '+(p?p.keys.join(' + '):'No match'),'View order',()=>scrollTo('actions')],
 ['Intake',-245,-185,1.94,'Material intake',count+' of '+lots.length+' lots online',s.role==='Seller'?'Add material':'Browse lots',s.role==='Seller'?listing:market],
 ['Lab',245,-175,2,'Test Before Commit',t?.yes&&p&&p.cost>t.yes.cost?money(p.cost-t.yes.cost)+' if '+t.key+' passes':s.tests.length+' test options',t?'Compare outcomes':'View review',t?test:()=>scrollTo('actions')],
 ['Blend',0,-45,2.15,'Blend quality',p?p.upper.toFixed(2)+'% max · '+s.policy.limit+'% limit':'No feasible blend',s.role==='Buyer'?'Edit requirements':'See details',s.role==='Buyer'?()=>editor(s.policy):()=>scrollTo('actions')],
 ['Dispatch',210,180,1.96,'Dispatch bay',legs.length?legs.length+' shipments':'Awaiting mock RFQs',['Buyer','Operations'].includes(s.role)?'Supply map':'Order details',['Buyer','Operations'].includes(s.role)?()=>showMap(true):()=>scrollTo('actions')]
 ]
 if(!lastRole){
 $('world').innerHTML=factory()
 const toggle=paused=>{
 $('world').classList.toggle('paused',paused)
 $('motion').textContent=paused?'Play':'Pause'
 }
 toggle(matchMedia('(prefers-reduced-motion:reduce)').matches)
 $('motion').onclick=()=>toggle(!$('world').classList.contains('paused'))
 }
 if(lastRole!==s.role){
 currentStation={Seller:1,Quality:2,Buyer:0,Admin:0,Operations:4}[s.role]
 lastRole=s.role; scaleFactor=1
 }
 const camera=()=>{
 const [,x,y,k]=views[currentStation]
 $('world').style.transform='scale('+(scaleFactor*k)+') translate('+(-x/12)+'%,'+(-y/8.5)+'%)'
 }
 $('zoomIn').onclick=()=>{scaleFactor=Math.min(1.6,scaleFactor+.2);camera()}
 $('zoomOut').onclick=()=>{scaleFactor=Math.max(.6,scaleFactor-.2);camera()}
 $('down').onclick=()=>scrollTo('actions')
 $('stations').replaceChildren()
 function select(i){
 currentStation=i;camera()
 Array.from($('stations').children).forEach((button,j)=>button.setAttribute('aria-pressed',i===j))
 const [,,,,name,info,label,fn]=views[i],c=$('callout')
 c.replaceChildren();title(c,name);c.append(info);btn(c,label+' ↗',fn)
 }
 views.forEach(([name],i)=>btn($('stations'),name,()=>{scaleFactor=1;select(i)}))
 select(currentStation)
 const flow=$('flow'),ledger=$('ledger'),plot=$('plot')
 for(const el of [flow,ledger,plot])el.replaceChildren()
 const add=(el,tag,value)=>{let node=document.createElement(tag);node.textContent=value;el.append(node);return node}
 ;['Plan','Quality','Buyer','RFQ'].forEach((name,i)=>add(flow,'b',name).className=(i===0?!!p:i===3?s.issued:s.approvals.length>=i)?'done':'')
 add(ledger,'small',s.role==='Admin'?'RECENT ACTIVITY':s.role==='Operations'?'SHIPMENT QUEUE':'LOT REGISTER')
 if(s.role==='Admin'){
 for(let e of s.events.slice(0,4))add(ledger,'div',e.event+' · '+e.role)
 if(!s.events.length)add(ledger,'div','No events yet')
 }else{
 for(const [k,l] of lots){
 const status=s.role==='Operations'?(s.shipment[k]||(p?.keys.includes(k)?'Planned':'Idle')):!l.online?'Offline':!l.reviewed?'Review':p?.keys.includes(k)?'Selected':'Listed'
 let b=btn(ledger,'',()=>lot(popup('Lot '+k),k))
 add(b,'b',k);add(b,'span',l.city);add(b,'em',status)
 }}
 const quality=s.role==='Quality',stock=s.role==='Seller',delivery=s.role==='Operations'
 add(plot,'small',quality?'IMPURITY UPPER BOUND':stock?'STOCK BY LOT':delivery?'QUOTED DISTANCE':'DELIVERED COST')
 let data=quality||stock||delivery?lots.map(([k,l])=>[k,quality?l.upper:stock?l.qty:l.km]):[['Plan',p?.cost],['Pass',t?.yes?.cost],['Fail',t?.no?.cost]]
 const max=Math.max(1,...data.map(([,v])=>v||0))
 for(let [k,v] of data){
 const bar=add(plot,'div','')
 add(bar,'b',k);let track=add(bar,'span','')
 add(track,'i','').style.width=(v||0)*100/max+'%'
 add(bar,'strong',v==null?'—':quality?v+'%':stock?v+' t':delivery?v+' km':money(v))
 }
}
