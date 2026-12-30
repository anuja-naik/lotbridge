// World units are pixels in the z9 Mercator atlas, north up.
window.puneXY=(lon,lat)=>[((lon+180)*512/360-360)*256,((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*256-228)*256]
window.puneAtlas=async function(){
 const dem=document.createElement('canvas')
 dem.width=768;dem.height=512
 const dc=dem.getContext('2d')
 const vectors=fetch('pune.json').then(r=>r.json()).catch(()=>[])
 await Promise.all(Array.from({length:6},async(_,i)=>{
   const img=new Image()
   img.src='dem-'+(360+i%3)+'-'+(228+Math.floor(i/3))+'.png'
   await img.decode()
   dc.drawImage(img,(i%3)*256,Math.floor(i/3)*256)
 }))
 const data=dc.getImageData(0,0,768,512).data, heights=new Float32Array(768*512)
 for(let i=0;i<heights.length;i++)heights[i]=data[i*4]*256+data[i*4+1]-32768
 const height=(x,y)=>{
   const i=Math.floor(x)+Math.floor(y)*768,a=x%1,b=y%1
   return (heights[i]*(1-a)+heights[i+1]*a)*(1-b)+(heights[i+768]*(1-a)+heights[i+769]*a)*b
 }
 // Shade slopes with north-west light; use a finer texture for waterways and roads.
 const img=dc.createImageData(768,512)
 const stops=[[0,147,171,139],[495,189,197,151],[590,200,207,165],[680,147,179,136],[820,89,141,109],[1030,63,111,94],[1400,157,161,133],[3000,240,232,205]]
 for(let i=0;i<heights.length;i++){
   const m=Math.max(0,heights[i]),j=Math.max(1,stops.findIndex(r=>r[0]>=m)),lo=stops[j-1],hi=stops[j],f=(m-lo[0])/(hi[0]-lo[0])
   const slope=((heights[i+1]-heights[i-1])*.7+(heights[i+768]-heights[i-768])*.6)||0
   const light=Math.max(.49,Math.min(1.32,1+slope*.004))
   for(let n=0;n<3;n++)img.data[4*i+n]=(lo[n+1]+(hi[n+1]-lo[n+1])*f)*light
   img.data[4*i+3]=255
 }
 dc.putImageData(img,0,0)
 const tex=document.createElement('canvas')
 tex.width=2304;tex.height=1536
 const ctx=tex.getContext('2d')
 ctx.drawImage(dem,0,0,tex.width,tex.height)
 ctx.lineJoin=ctx.lineCap='round'
 const paths=await vectors
 for(const [layer,color,width] of [['landuse','#e6dfd2cc',0],['water','#499bb7',0],['waterway','#509fb8',2],['rail','#8a867e',1],['tertiary','#fff9e6',1.6],['secondary','#f9f8ed',2.5],['primary','#b39259',5],['trunk','#ae8849',6],['motorway','#aa7137',6],['primary','#fff4c5',3],['trunk','#ffdc83',4],['motorway','#ffb95b',4]]){
   ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=width||1
   for(const [kind,line] of paths){
     if(kind!==layer)continue
     ctx.beginPath()
     for(let i=0;i<line.length;i+=2)ctx.lineTo(line[i]*3/16,line[i+1]*3/16)
     if(width)ctx.stroke();else ctx.fill()
   }
 }
 const pixels=new Uint32Array(ctx.getImageData(0,0,2304,1536).data.buffer)
 return {height,roads:paths.length,paint(canvas,{w,h,c,s,tilt,scale,mx,my,rise,dragging}){
   // Sweep the height field front to back, clipping each column at its visible horizon.
   const ratio=dragging?.65:Math.min(1.75,devicePixelRatio,Math.sqrt(2600000/(w*h)))
   const W=canvas.width=Math.round(w*ratio),H=canvas.height=Math.round(h*ratio)
   const context=canvas.getContext('2d'),frame=context.createImageData(W,H),dest=new Uint32Array(frame.data.buffer)
   const inv=1/(scale*ratio)
   for(let u=0;u<W;u++){
     const a=mx+(u-W/2)*inv
     let top=H
     for(let v=H+Math.ceil(80*ratio);v>=0&&top>0;v--){
       const b=my+(v-H/2)*inv/tilt,x=a*c+b*s,y=b*c-a*s
       if(x<1||x>=766||y<1||y>=510)continue
       const py=Math.max(0,Math.round(v-rise(height(x,y))*ratio))
       if(py>=top)continue
       const color=pixels[Math.floor(y*3)*2304+Math.floor(x*3)]
       while(top>py)dest[(--top)*W+u]=color
     }
   }
   context.putImageData(frame,0,0)
 }}
}
