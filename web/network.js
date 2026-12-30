// A district schematic in local 3D coordinates. Only shipment data supplies distances.
window.supplyScene = function (root, state, plan, inspect, selected) {
  const lots = state.lots, keys = Object.keys(lots), q = plan?.q || {}
  const slots = [[-1,-1],[1,1],[-2,0],[2,-1],[-2,2],[0,2],[-1,1],[2,2],[1,-1],[-2,-2],
                 [0,-2],[2,0],[-3,1],[3,1],[-3,-1]]
  let angle = .34, tilt = .65, zoom = 1, focus = false, paused = matchMedia('(prefers-reduced-motion: reduce)').matches
  let current = selected || keys.find(k=>q[k]) || keys[0]
  root.innerHTML = `<div class="lbTools"><strong>PUNE  /  3D SUPPLY NETWORK</strong>
    <button data-mode>Focus plan</button><button data-play></button><button data-wide>Expand</button></div>
    <div class="lbWorld"><svg aria-hidden="true"></svg><div class="lbPins"></div></div>
    <div class="lbTools"><small>Drag to rotate · Illustrative layout · Quoted distances</small>
    <button aria-label="Rotate left">↶</button><button aria-label="Rotate right">↷</button>
    <button aria-label="Zoom out">−</button><button aria-label="Zoom in">+</button><button>Fit</button></div>
    <div class="lbInfo"><select aria-label="Inspect supplier"></select><div aria-live="polite"></div><button>Lot details ↗</button></div>`
  root.classList.add('lbScene')
  const find = s=>root.querySelector(s), world=find('.lbWorld'), svg=find('svg'), pins=find('.lbPins')
  const list=find('select'), mode=find('[data-mode]'), play=find('[data-play]'), wide=find('[data-wide]')
  for(const k of keys) list.add(new Option(k+' · '+lots[k].name,k))
  function detail(){
    const l=lots[current]
    list.value=current
    find('.lbInfo div').textContent=l ? [
      l.city+' → Chakan',l.km+' km',l.days+' d',l.online===false?'Offline':q[current]?q[current]+' t allocated':l.qty+' t listed',
      state.shipment?.[current]
    ].filter(Boolean).join('   ·   ') : 'No suppliers registered'
    find('.lbInfo button').disabled=!l
  }
  function choose(k){
    current=k
    if(!q[k]) focus=false
    zoom=1
    detail()
    draw()
  }
  list.onchange=()=>choose(list.value)
  find('.lbInfo button').onclick=()=>{expand(false);inspect(current)}
  mode.disabled=!keys.some(k=>q[k])
  mode.onclick=()=>{focus=!focus;choose(focus?keys.find(k=>q[k]):current)}
  function motion(){
    play.textContent=paused?'Play routes':'Pause routes'
    root.classList.toggle('lbStill',paused)
  }
  play.onclick=()=>{paused=!paused;motion()}
  function expand(on){
    root.classList.toggle('lbWide',on)
    wide.textContent=on?'Collapse':'Expand'
    draw()
  }
  wide.onclick=()=>expand(!root.classList.contains('lbWide'))
  root.onkeydown=e=>{if(e.key==='Escape'&&root.classList.contains('lbWide')){e.preventDefault();expand(false)}}
  const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
  const ops=[()=>angle-=.36,()=>angle+=.36,()=>zoom=Math.max(.7,zoom-.2),()=>zoom=Math.min(2,zoom+.2),
    ()=>{angle=.34;tilt=.65;zoom=1}]
  root.querySelectorAll('.lbWorld + div button').forEach((b,i)=>b.onclick=()=>{ops[i]();draw()})
  let drag, frame
  world.onpointerdown=e=>{
    if(e.target.closest('button'))return
    world.setPointerCapture(e.pointerId)
    drag=[e.clientX,e.clientY,angle,tilt]
  }
  world.onlostpointercapture=()=>drag=null
  world.onpointermove=e=>{
    if(!drag)return
    angle=drag[2]+(e.clientX-drag[0])*.009
    tilt=clamp(drag[3]+(e.clientY-drag[1])*.004,.42,.91)
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})
  }
  function draw(){
    const w=world.clientWidth,h=world.clientHeight
    if(!w||!h)return
    mode.textContent=focus?'All sites':'Focus plan'
    const c=Math.cos(angle),s=Math.sin(angle),height=Math.sqrt(1-tilt*tilt)
    const sites=keys.map((k,i)=>({k,pos:slots[i]||[i-15,3]})).filter(o=>!focus||q[o.k])
    sites.push({k:'',pos:[0,0]})
    const turn=([x,y])=>[x*c-y*s,x*s+y*c]
    const range=axis=>sites.map(o=>turn(o.pos)[axis])
    const X=range(0),Y=range(1)
    const span=a=>Math.max(...a)-Math.min(...a),mid=a=>(Math.max(...a)+Math.min(...a))/2
    const scale=zoom*Math.min((w-44)/(span(X)+.94),(h-64)/((span(Y)+1)*tilt+.74),190)
    const mx=mid(X),my=mid(Y)
    function project(x,y,z=0){
      const [u,v]=turn([x,y])
      return [w/2+(u-mx)*scale,h/2+14+((v-my)*tilt-z*height)*scale]
    }
    let out=''
    function shape(points,fill,stroke='none',width=1){
      out+='<polygon points="'+points.map(p=>project(...p).join(',')).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
    }
    function line(a,b,col,width=1,dash=''){
      out+='<path d="M'+project(...a)+' L'+project(...b)+'" fill="none" stroke="'+col+'" stroke-width="'+width+'" stroke-dasharray="'+(dash||'none')+'"/>'
    }
    function box(x,y,z,a,b,d,colors){
      const u=a/2,v=b/2,top=[[x-u,y-v,z+d],[x+u,y-v,z+d],[x+u,y+v,z+d],[x-u,y+v,z+d]]
      for(const i of [s>0?1:3,c>0?2:0]){
        const A=top[i],B=top[(i+1)%4]
        shape([A,B,[B[0],B[1],z],[A[0],A[1],z]],colors[i%2+1])
      }
      shape(top,colors[0])
    }
    for(let i=-8;i<=8;i++){
      for(const swap of [false,true]){
        const path=(offset,col,width,dash)=>line(...[-9,9].map(t=>swap?[t,i+offset]:[i+offset,t]),col,width,dash)
        path(0,'#235154',.8)
        if(Math.abs(i)<=3){path(.5,'#1e4749',scale*.065);path(.5,'#53817c',1,'5 7')}
      }
    }
    const lime=['#dbff87','#78b947','#498852'],metal=['#c7f1e9','#699b9b','#376768'],blue=['#67e4d7','#269c9b','#206268']
    const markers=[]
    for(const {k,pos:[x,y]} of sites.sort((a,b)=>turn(a.pos)[1]-turn(b.pos)[1])){
      const hub=!k, active=hub||!!q[k], color=active?lime:blue
      box(x,y,0,.8,.75,.055,['#225557','#103d41','#0a3237'])
      box(x,y,.055,.77,.72,.014,active?lime:blue)
      box(x,y,.069,.74,.69,.01,['#326865','#204447','#193f43'])
      box(x-.06,y-.06,.08,.49,.34,hub?.34:.21,metal)
      const roof=hub?.42:.29
      box(x-.06,y-.06,roof,.52,.36,.035,color)
      for(let i=-2;i<=2;i++)box(x-.06+i*.09,y-.06,roof+.035,.024,.31,.008,metal)
      for(let i=0;i<(hub?2:1);i++){
        box(x+.26,y-.2+i*.16,.08,.09,.09,.37,metal)
        box(x+.26,y-.2+i*.16,.45,.1,.1,.045,color)
      }
      for(let i=0;i<3;i++)box(x-.21+i*.19,y+.21,.08,.16,.1,.09,i===1?metal:color)
      const [px,py]=project(x,y,.52)
      markers.push({k,px,py,active})
    }
    for(const {k,pos:[x,y]} of sites){
      if(!k||(!q[k]&&k!==current))continue
      const d='M'+project(x,y,.31)+' Q'+project(x/2,y/2,1.28)+' '+project(0,0,.42)
      const col=q[k]?'#d0ff72':'#84e9ff'
      out+='<path d="'+d+'" fill="none" stroke="#072928" stroke-width="5"/><path class="'+(q[k]?'lbFlow':'')+'" d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.8" stroke-dasharray="7 5"/>'
    }
    svg.innerHTML=out
    pins.replaceChildren()
    const used=[]
    for(const {k,px,py,active} of markers.sort((a,b)=>Number(b.active)-Number(a.active))){
      const pin=document.createElement(k?'button':'b')
      pin.className='lbPin'+(active?' lbActive':'')+(k===current?' lbChosen':'')
      pin.textContent=k?(k+(q[k]?' · '+q[k]+'t':'')):'CHAKAN'
      if(k){
        pin.title=k+' · '+lots[k].city+' · '+lots[k].name
        pin.setAttribute('aria-label',pin.title)
        pin.onclick=()=>choose(k)
      }
      pins.append(pin)
      const a=pin.offsetWidth/2,b=pin.offsetHeight/2
      let left=px,top=py-b
      if(zoom<=1){
        left=clamp(left,a+2,w-a-2)
        for(const offset of [0,-1,1,-2,2,-3,3]){
          top=clamp(py-b+offset*(2*b+3),b+2,h-b-2)
          if(!used.some(([x,y,u,v])=>Math.abs(x-left)<a+u+2&&Math.abs(y-top)<b+v+2))break
        }
      }
      used.push([left,top,a,b])
      pin.style.left=left+'px';pin.style.top=top+'px'
    }
  }
  const observer=new ResizeObserver(()=>{if(root.isConnected)draw();else observer.disconnect()})
  observer.observe(world)
  motion();detail();draw()
  return {collapse:()=>expand(false),destroy:()=>{observer.disconnect();cancelAnimationFrame(frame);root.classList.remove('lbWide')}}
}
