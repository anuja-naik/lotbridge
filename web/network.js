// Approximate Pune-area demo locations. Quotes remain independent of the map.
window.supplyScene = function (root, state, plan, inspect, selected) {
  const lots = state.lots, keys = Object.keys(lots), q = plan?.q || {}
  const cities={Chakan:[73.84,18.755],Bhosari:[73.85,18.63],Talegaon:[73.68,18.73],Ranjangaon:[74.23,18.75],Pirangut:[73.68,18.51],Pimpri:[73.8,18.62],Hinjawadi:[73.74,18.59],Kurkumbh:[74.57,18.39],Moshi:[73.86,18.67],Pune:[73.8567,18.52]}
  const coords=k=>k==='J'&&lots[k].city==='Talegaon'?[73.65,18.71]:cities[Object.keys(cities).find(n=>n.toLowerCase()===lots[k].city?.trim().toLowerCase())]
  const startAngle=root.clientWidth<530?-.98:-.09
  let angle = startAngle, tilt = .65, zoom = 1, focus = false, paused = matchMedia('(prefers-reduced-motion: reduce)').matches
  let current = selected || keys.find(k=>q[k]) || keys[0]
  root.innerHTML = `<div class="lbTools"><strong>PUNE  /  3D SUPPLY NETWORK</strong>
    <button data-mode>Focus plan</button><button data-play></button><button data-wide>Expand</button></div>
    <div class="lbWorld"><canvas aria-hidden="true"></canvas><svg aria-hidden="true"></svg><div class="lbPins"></div><a class="lbCredit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">Loading terrain…</a></div>
    <div class="lbTools"><small>Drag to tilt & rotate · Approximate sites · Lines show allocations, not roads</small>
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
      l.city+' → Chakan'+(coords(current)?'':' (location unmapped)'),l.km+' km',l.days+' d',l.online===false?'Offline':q[current]?q[current]+' t allocated':l.qty+' t listed',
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
  const ops=[()=>angle-=.36,()=>angle+=.36,()=>zoom=Math.max(.7,zoom-.4),()=>zoom=Math.min(4,zoom+.4),
    ()=>{angle=startAngle;tilt=.65;zoom=1}]
  root.querySelectorAll('.lbWorld + div button').forEach((b,i)=>b.onclick=()=>{ops[i]();draw()})
  let drag, frame
  world.onpointerdown=e=>{
    if(e.target.closest('button'))return
    world.setPointerCapture(e.pointerId)
    drag=[e.clientX,e.clientY,angle,tilt]
  }
  world.onlostpointercapture=()=>{drag=null;draw()}
  world.onpointermove=e=>{
    if(!drag)return
    angle=drag[2]+(e.clientX-drag[0])*.009
    tilt=clamp(drag[3]+(e.clientY-drag[1])*.004,.42,.91)
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})
  }
  let atlas,disposed=false
  if(window.puneAtlas){
    window.localRelief ||= window.puneAtlas()
    window.localRelief.then(a=>{
      if(disposed)return
      atlas=a
      find('.lbCredit').textContent=(a.roads?'OpenFreeMap · OpenMapTiles · © OpenStreetMap contributors · ':'')+'Elevation © Mapzen'
      draw()
    }).catch(()=>{find('.lbCredit').textContent='Terrain unavailable · location layer only'})
  }
  function draw(){
    const w=world.clientWidth,h=world.clientHeight
    if(!w||!h||disposed)return
    mode.textContent=focus?'All sites':'Focus plan'
    const c=Math.cos(angle),s=Math.sin(angle)
    const turn=([x,y])=>[x*c-y*s,x*s+y*c]
    const sites=keys.filter(k=>(!focus||q[k])&&coords(k)).map(k=>({k,pos:window.puneXY(...coords(k))}))
    sites.unshift({k:'',pos:window.puneXY(73.875,18.782)})
    const range=axis=>sites.map(o=>turn(o.pos)[axis])
    const X=range(0),Y=range(1)
    const span=a=>Math.max(...a)-Math.min(...a),mid=a=>(Math.max(...a)+Math.min(...a))/2
    const scale=zoom*Math.min((w-Math.min(190,w*.29))/Math.max(80,span(X)),(h-145)/Math.max(55,span(Y)*tilt),6)
    const center=turn((sites.find(o=>o.k===current)||sites[0]).pos)
    const bias=Math.min(1,Math.max(0,zoom-1))
    const mx=mid(X)*(1-bias)+center[0]*bias,my=mid(Y)*(1-bias)+center[1]*bias
    const rise=m=>Math.min(72,Math.max(-16,(m-515)*Math.min(3,scale)*.022*Math.sqrt(1-tilt*tilt)))
    function project(pos){
      const [u,v]=turn(pos)
      return [w/2+(u-mx)*scale,h/2+(v-my)*tilt*scale-(atlas?rise(atlas.height(...pos)):0)]
    }
    atlas?.paint(find('canvas'),{w,h,c,s,tilt,scale,mx,my,rise,dragging:!!drag})
    let out=''
    const hub=project(sites[0].pos)
    const used=[[w-32,31,32,31],[w/2,h-8,w/2,10]]
    for(const site of sites){
      const [x,y]=project(site.pos)
      used.push([x,y,6,6])
    }
    pins.replaceChildren()
    for(const {k,pos} of sites){
      if(!k||(!q[k]&&k!==current))continue
      const [x,y]=project(pos)
      const d='M'+x+','+y+' Q'+((x+hub[0])/2)+','+(Math.min(y,hub[1])-Math.min(100,Math.hypot(x-hub[0],y-hub[1])*.4+24))+' '+hub
      out+='<path d="'+d+'" fill="none" stroke="#073e40" stroke-width="5"/><path class="'+(q[k]?'lbFlow':'')+'" d="'+d+'" fill="none" stroke="'+(q[k]?'#d0ff72':'#93ebff')+'" stroke-width="2.8" stroke-dasharray="7 5"/>'
    }
    function fits(x,y,a,b){
      return x>=a+3&&x<=w-a-3&&y>=b+3&&y<=h-b-3&&!used.some(([u,v,i,j])=>Math.abs(u-x)<i+a+4&&Math.abs(v-y)<j+b+5)
    }
    for(const {k,pos} of sites.sort((a,b)=>Number(!b.k||!!q[b.k])-Number(!a.k||!!q[a.k]))){
      const [px,py]=project(pos)
      if(px<0||py<0||px>w||py>h)continue
      const pin=document.createElement(k?'button':'b')
      pin.className='lbPin'+(!k||q[k]?' lbActive':'')+(k===current?' lbChosen':'')
      pin.textContent=k?k+(w>550?' · '+lots[k].city:'')+(q[k]?' '+q[k]+'t':''):'CHAKAN HUB'
      if(k){
        pin.title=k+' · '+lots[k].city+' · '+lots[k].name
        pin.setAttribute('aria-label',pin.title)
        pin.onclick=()=>choose(k)
      }
      pins.append(pin)
      const a=pin.offsetWidth/2,b=pin.offsetHeight/2
      let left=clamp(px,a+4,w-a-4),top=clamp(py-30,b+4,h-b-4)
      search:for(let radius=28;radius<Math.max(w,h);radius+=10){
        for(let n=0;n<32;n++){
          const phi=(n%2?1:-1)*Math.ceil(n/2)*Math.PI/16
          const x=px+radius*Math.sin(phi),y=py-radius*Math.cos(phi)
          if(fits(x,y,a,b)){left=x;top=y;break search}
        }
      }
      used.push([left,top,a,b])
      pin.style.left=left+'px';pin.style.top=top+'px'
      out+='<path d="M'+px+','+py+' L'+left+','+top+'" stroke="#103333" stroke-width="1.5"/><circle cx="'+px+'" cy="'+py+'" r="5" stroke="#103333" stroke-width="2" fill="'+(q[k]?'#ccff73':'white')+'"/>'
    }
    for(const [name,lon,lat] of [['PUNE',73.8567,18.5204],['Lonavala',73.407,18.755],['Daund',74.58,18.464],['Shirur',74.37,18.83],['Rajgurunagar',73.88,18.86],['Saswad',74.03,18.34],['Uruli Kanchan',74.13,18.48],['Wagholi',73.98,18.58],['Mulshi',73.51,18.53],['Jejuri',74.16,18.28],['Patas',74.48,18.43],['Kamshet',73.55,18.76],['Manchar',73.94,19.0],['Shikrapur',74.14,18.695],['Pawna Lake',73.48,18.67]]){
      const [x,y]=project(window.puneXY(lon,lat)),a=name.length*4.6
      if(!fits(x,y,a,10))continue
      used.push([x,y,a,10])
      out+='<text x="'+x+'" y="'+y+'" text-anchor="middle" stroke="#ffffffc9" stroke-width="3" paint-order="stroke" fill="#233d37" font-size="'+(name==='PUNE'?18:13)+'" font-weight="700">'+name+'</text>'
    }
    out+='<g transform="translate('+(w-31)+' 34) rotate('+(angle*180/Math.PI)+')"><circle r="24" fill="#092e30da"/><text y="-9" text-anchor="middle" font-size="11" stroke="none" fill="white">N</text><path d="M0 -6 L7 13 L0 9 L-7 13Z" fill="#ceff78" stroke="none"/></g>'
    svg.innerHTML=out
  }
  const observer=new ResizeObserver(()=>{if(root.isConnected)draw();else observer.disconnect()})
  observer.observe(world)
  motion();detail();draw()
  return {collapse:()=>expand(false),destroy:()=>{disposed=true;observer.disconnect();cancelAnimationFrame(frame);root.classList.remove('lbWide')}}
}
