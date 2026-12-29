// Orthographic freight yard. Render repeating ground once, then move the camera.
;(()=>{
const scene=document.querySelector('#yard'),ctx=scene.getContext('2d'),track=document.querySelector('#journey'),frames=[...document.querySelectorAll('.chapter')],motion=matchMedia('(prefers-reduced-motion: reduce)')
let seed=943,rand=()=>((seed=seed*16807%2147483647)/2147483647),paused=motion.matches,dist=0,last=0,raf=0
function layer(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const ground=layer(2200,1800),rig=layer(220,510)
let g=ground.getContext('2d')
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function shade(x,y,w,h,c){let a=g.createLinearGradient(x,y,x+w,y);c.forEach((v,i)=>a.addColorStop(i/(c.length-1),v));rect(x,y,w,h,a)}
function shadow(x,y,w,h){g.save();g.shadowBlur=13;g.shadowColor='#040b10cc';rect(x+19,y+13,w,h,'#0710179a');g.restore()}
function container(x,y,w,h,c){
 shadow(x,y,w,h);rect(x,y,w,h,c)
 for(let j=6;j<h-5;j+=7){rect(x+4,y+j,w-8,2,'#0004');rect(x+4,y+j+2,w-8,1,'#fff4')}
 shade(x,y,w,h,['#fff4','#fff0','#0001','#0006'])
 for(let i of [x+1,x+w-4])rect(i,y,3,h,'#fffa')
 for(let i of [y+2,y+h-5])rect(x,i,w,2,'#0007')
}
rect(0,0,2200,1800,'#56605f')
for(let i=0;i<2200;i+=110)for(let j=0;j<1800;j+=150){
 rect(i,j,109,149,'rgba(240,247,223,'+rand()*.1+')')
}
for(let side of [0,1]){
 g.save();if(side){g.translate(2200,0);g.scale(-1,1)}
 for(let y=0;y<1800;y+=450){
 for(let j=0;j<10;j++){
 rect(52+j*66,y+12,2,400,'#e0dbc270')
 for(let n=0;n<2;n++)if(rand()>.17)container(56+j*66,y+20+n*193,57,178,['#1e6261','#c05c3c','#216073','#b8b9ae','#989348','#833f36','#364555'][Math.floor(rand()*7)])
 }
 rect(743,y,4,410,'#dadbb3')
 for(let k=0;k<14;k++)rect(767,y+30*k,12,5,'#ebede1aa')
 if(y===450||y===1350){shadow(25,y+187,708,36);rect(25,y+187,708,36,'#c56c35');rect(25,y+192,708,5,'#f4b363');rect(25,y+215,708,4,'#713e29');rect(524,y+176,64,60,'#dcd7bd')}
 }
 g.restore()
}
shade(803,0,594,1800,['#242e30','#343c40','#33393c','#30373a','#252f32'])
for(let x of [827,1086,1114,1373])rect(x,0,4,1800,'#e8e5d1')
for(let x of [802,1392,1092]){rect(x,0,12,1800,'#929895');rect(x+11,0,5,1800,'#090e0e99')}
for(let y=0;y<1800;y+=100){
 for(let x of [955,1242])rect(x,y,4,48,'#efecde')
 for(let x of [810,1384])rect(x,y,6,55,'#efb955')
}
for(let i=0;i<160000;i++)rect(rand()*2200,rand()*1800,rand()*3,rand()*3,rand()>.5?'#fff1':'#0002')
function truck(c){
 for(let y of [38,105,125,350,374,398])rect(3,y,98,14,'#121917')
 shadow(6,0,92,432);rect(14,15,78,405,'#131c20')
 shade(6,0,92,105,['#8d9794','#eef0d9','#ffffff','#a8b8b6'])
 rect(10,9,84,25,'#112230');rect(13,12,77,5,'#568b97')
 rect(0,22,104,5,'#14252a');rect(16,42,72,52,'#fffdea');rect(27,54,50,23,'#bac5bc')
 container(6,114,92,318,c);rect(8,430,12,4,'#f63');rect(77,430,12,4,'#f63')
}
g=rig.getContext('2d');g.translate(45,24);truck('#c0ed65')
g.translate(52,273);g.rotate(-Math.PI/2);rect(-100,-23,200,46,'#c6f17e');g.font='bold 34px Arial';g.fillStyle='#123831';g.textAlign='center';g.fillText('LotBridge',0,12)
const other=layer(220,510);g=other.getContext('2d');g.translate(45,24);truck('#cc6845')
const play=document.querySelector('#play')
function render(t){
 raf=0
 let dt=Math.min(50,t-last);last=t
 const w=scene.clientWidth,h=scene.clientHeight,dpr=Math.min(1.7,devicePixelRatio||1)
 if(!w||!h)return
 if(scene.width!==Math.round(w*dpr)||scene.height!==Math.round(h*dpr)){scene.width=Math.round(w*dpr);scene.height=Math.round(h*dpr)}
 const p=Math.min(1,Math.max(0,-track.getBoundingClientRect().top/Math.max(1,track.offsetHeight-h))),idx=p<.32?0:p<.68?1:2
 if(!paused)dist+=dt*.17
 let travel=dist+(motion.matches?0:p*3300)
 const mobile=w<760,s=Math.max(w/1240,h/1460,(mobile?.64:1.04)*(1-.42*p))
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#344244';ctx.fillRect(0,0,w,h)
 ctx.save();ctx.translate(w*(mobile?.77:.745),h*(mobile?.68:.51));ctx.rotate(motion.matches?0:(p-.5)*.23);ctx.scale(s,s)
 ctx.translate(-1021,0)
 for(let j=-2;j<=1;j++)ctx.drawImage(ground,0,travel%1800+j*1800,2200,1801)
 for(let j=-2;j<2;j++){let y=travel*1.65%1480+j*1480;ctx.save();ctx.translate(1190,y);ctx.rotate(Math.PI);ctx.drawImage(other,-97,-242);ctx.restore()}
 ctx.drawImage(rig,924,-242);ctx.restore()
 frames.forEach((f,i)=>{if(f.hidden!==(i!==idx))f.hidden=i!==idx})
 document.getElementById('meter').style.transform='scaleX('+p+')'
 if(!paused&&track.getBoundingClientRect().bottom>0)raf=requestAnimationFrame(render)
}
function wake(){if(!raf)raf=requestAnimationFrame(render)}
function control(){play.textContent=paused?'▶ Motion':'Ⅱ Pause';wake()}
play.onclick=()=>{paused=!paused;control()}
addEventListener('scroll',wake,{passive:true});addEventListener('resize',wake);control()
})()
