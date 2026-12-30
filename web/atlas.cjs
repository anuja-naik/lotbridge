// Snapshot a bounded Pune region during deployment. No tile requests from visitors.
const fs=require('node:fs'),zlib=require('node:zlib')
const {VectorTile}=require('@mapbox/vector-tile'), Pbf=require('pbf')
async function get(url){
 const res=await fetch(url,{signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error(res.status+' '+url)
 return Buffer.from(await res.arrayBuffer())
}
async function run(){
 const tiles=[]
 for(let y=228;y<=229;y++)for(let x=360;x<=362;x++)tiles.push([x,y])
 const template=get('https://tiles.openfreemap.org/planet').then(buf=>JSON.parse(buf).tiles[0]).catch(e=>{console.log(e.message);return null})
 const roads=[]
 await Promise.all(tiles.map(async([x,y])=>{
   const buf=await get('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/'+x+'/'+y+'.png')
   if(buf.readUInt32BE(0)!==0x89504e47)throw Error('Invalid terrain')
   fs.writeFileSync('dem-'+x+'-'+y+'.png',buf)
 }))
 console.log('Pune DEM complete')
 const url=await template
 if(url)await Promise.all(tiles.map(async([x,y])=>{
   let buf=await get(url.replace('{z}',9).replace('{x}',x).replace('{y}',y))
   if(buf[0]===31)buf=zlib.gunzipSync(buf)
   const tile=new VectorTile(new Pbf(buf))
   for(const name of ['water','waterway','transportation','landuse']){
     const layer=tile.layers[name]
     if(!layer)continue
     for(let i=0;i<layer.length;i++){
       const f=layer.feature(i),kind=name==='transportation'?f.properties.class:name
       if(name==='transportation'&&!['motorway','trunk','primary','secondary','tertiary','rail'].includes(kind))continue
       if(name==='landuse'&&!['residential','industrial','commercial'].includes(f.properties.class))continue
       if(f.type===1)continue
       for(const line of f.loadGeometry()){
         roads.push([kind,line.flatMap(p=>[Math.round((x-360+p.x/f.extent)*4096),Math.round((y-228+p.y/f.extent)*4096)])])
       }
     }
   }
 })).catch(e=>console.log('Vector data unavailable',e.message))
 console.log('Vector paths',roads.length)
 fs.writeFileSync('pune.json',JSON.stringify(roads))
}
run().catch(e=>console.error(e.message))
