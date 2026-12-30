const GLYPHS = {"0": [31, 31, 27, 27, 27, 27, 31, 31], "1": [6, 14, 6, 6, 6, 6, 31, 31], "2": [31, 31, 3, 31, 31, 24, 31, 31], "3": [31, 31, 3, 15, 15, 3, 31, 31], "4": [27, 27, 27, 31, 31, 3, 3, 3], "5": [31, 31, 24, 31, 31, 3, 31, 31], "6": [31, 31, 24, 31, 31, 27, 31, 31], "7": [31, 31, 3, 3, 6, 6, 6, 6], "8": [31, 31, 27, 31, 31, 27, 31, 31], "9": [31, 31, 27, 31, 31, 3, 31, 31], "A": [14, 31, 27, 27, 31, 31, 27, 27], "B": [30, 31, 27, 30, 31, 27, 31, 30], "C": [15, 31, 24, 24, 24, 24, 31, 15], "D": [30, 31, 27, 27, 27, 27, 31, 30], "E": [31, 31, 24, 30, 30, 24, 31, 31], "F": [31, 31, 24, 30, 30, 24, 24, 24], "G": [15, 31, 24, 24, 23, 19, 31, 15], "H": [27, 27, 27, 31, 31, 27, 27, 27], "I": [31, 31, 4, 4, 4, 4, 31, 31], "J": [15, 15, 3, 3, 3, 27, 31, 14], "K": [27, 27, 30, 28, 28, 30, 27, 27], "L": [24, 24, 24, 24, 24, 24, 31, 31], "M": [17, 27, 31, 31, 21, 17, 17, 17], "N": [17, 25, 29, 29, 23, 23, 19, 17], "O": [14, 31, 27, 27, 27, 27, 31, 14], "P": [30, 31, 27, 31, 30, 24, 24, 24], "Q": [14, 31, 27, 27, 27, 29, 30, 15], "R": [30, 31, 27, 31, 30, 30, 27, 27], "S": [15, 31, 24, 30, 15, 3, 31, 30], "T": [31, 31, 4, 4, 4, 4, 4, 4], "U": [27, 27, 27, 27, 27, 27, 31, 14], "V": [27, 27, 27, 27, 27, 14, 14, 4], "W": [17, 17, 17, 21, 31, 31, 27, 17], "X": [27, 27, 14, 4, 4, 14, 27, 27], "Y": [27, 27, 27, 14, 4, 4, 4, 4], "Z": [31, 31, 3, 6, 12, 24, 31, 31], " ": [0, 0, 0, 0, 0, 0, 0, 0]}
const RATIOS={'9:16':[[1440,2560],[2160,3840]],'3:4':[[1500,2000],[2400,3200]],'2:3':[[1600,2400],[2560,3840]],'16:9':[[2560,1440],[3840,2160]],'1:1':[[2000,2000],[3000,3000]]}
const resolutions=['2K','4K','8K','16K']
for(const sizes of Object.values(RATIOS)){
 const [w,h]=sizes[1]
 sizes.push([w*2,h*2],[w*4,h*4])
}
const PRESETS=[['暖陶土','#B5562E','#F0D9B5'],['落日玫瑰','#E05A7A','#F6C86E'],['暮海青蓝','#1F6F8B','#99F3BD'],['苔原森绿','#2F6D50','#C9DF9A'],['暮紫霞光','#6D4C9F','#F29F8F'],['黑金胶片','#2B2623','#D8B26E']]
function getExportDimensions(r,res){
 const index=resolutions.indexOf(res)
 if(!Object.hasOwn(RATIOS,r)||index<0)throw Error('不支持的画布比例或分辨率')
 const [width,height]=RATIOS[r][index]
 return {width,height}
}
function mulberry32(seed){
 return ()=>{
 let t=seed+=0x6D2B79F5
 t=Math.imul(t^t>>>15,t|1)
 t^=t+Math.imul(t^t>>>7,t|61)
 return ((t^t>>>14)>>>0)/4294967296
 }
}
function splitTextLines(text,s){
 const str=text.trim().toUpperCase()
 if(!str||/[^A-Z0-9 \n]/.test(str))throw Error('请输入数字或英文字母')
 const [w,h]=RATIOS[s.ratio][0]
 const stack=s.layout==='stack'||(s.layout==='auto'&&w<h)
 if(stack&&/^[^\n]{4}$/.test(str))return [str.slice(0,2),str.slice(2)]
 return str.split('\n')
}
function buildGridMask(text,s){
 const lines=splitTextLines(text,s),[w,h]=RATIOS[s.ratio][0]
 const tw=Math.max(...lines.map(l=>l.length))*7-2,th=lines.length*10-2
 const cols=Math.max(tw+s.density*2,Math.round((th+s.density*2)*w/h))
 const rows=Math.max(th+2,Math.round(cols*h/w))
 const top=Math.floor((rows-th)/2),left=Math.floor((cols-tw)/2)
 const mask=Array.from({length:rows},()=>Array(cols).fill(false))
 lines.forEach((line,i)=>{
 const start=Math.floor((cols-line.length*7+2)/2)
 for(let y=0;y<8;y++){
 const bits=[...line].map(c=>GLYPHS[c][y].toString(2).padStart(5,'0')).join('00')
 mask[top+i*10+y].splice(start,bits.length,...[...bits].map(b=>b==='1'))
 }
 })
 return {mask,cols,rows,top,left,tw,th}
}
function shuffle(list,rng){
 for(let i=list.length-1;i>0;i--){
 const j=Math.floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]]
 }
 return list
}
function assignTileIndices(mask,count,rng){
 if(count<1)throw Error('请先导入照片')
 const g=mask.map(row=>row.map(()=>null)),bag=[]
 function pick(y,x){
 const ok=v=>v!==g[y-1]?.[x]&&v!==g[y][x-1]
 if(!bag.length||count>2&&!bag.some(ok))bag.push(...shuffle(Array.from({length:count},(_,i)=>i),rng))
 return bag.splice(Math.max(0,bag.findIndex(ok)),1)[0]
 }
 mask.forEach((row,y)=>row.forEach((ink,x)=>{if(!ink)g[y][x]=pick(y,x)}))
 return g
}
function fitRow(items,total,{width,y,h}){
 let edge=0
 return items.map(({photo,end})=>{
  const x=edge;edge=Math.round(end/total*width)
  return {photo,x,y,w:edge-x,h}
 })
}
function computeExactJustifiedRows(photos,{width,height}){
 if(!photos.length)return []
 const aspects=photos.map(p=>p.width/p.height)
 let remaining=aspects.reduce((a,b)=>a+b,0),cursor=0,weight=0
 const count=Math.max(1,Math.min(photos.length,Math.round(Math.sqrt(remaining*height/width))))
 const rows=Array.from({length:count},(_,i)=>{
  const left=count-i,target=remaining/left,items=[]
  let total=0
  // Reserve one photo per later row; the final row consumes the remainder.
  do{
   total+=aspects[cursor];items.push({photo:photos[cursor++],end:total})
  }while(cursor<=photos.length-left&&(left===1||total+aspects[cursor]/2<=target))
  remaining-=total;weight+=1/total
  return {items,total,end:weight}
 })
 let edge=0
 return rows.map(({items,total,end})=>{
  const y=edge;edge=Math.round(end/weight*height)
  return fitRow(items,total,{width,y,h:edge-y})
 })
}
function computeJustifiedRows(photos,{width,height,rowCount}){
 let cursor=0
 const target=width*rowCount/height
 return Array.from({length:rowCount},(_,i)=>{
 const items=[];let total=0
 do{
 const photo=photos[cursor++%photos.length],aspect=photo.width/photo.height
 if(items.length&&total+aspect/2>target){cursor--;break}
 total+=aspect;items.push({photo,end:total})
 }while(total<target)
 const y=Math.round(i*height/rowCount),h=Math.round((i+1)*height/rowCount)-y
 return fitRow(items,total,{width,y,h})
 })
}
function surface(width,height){return Object.assign(document.createElement('canvas'),{width,height})}
function gradient(ctx,colors,size=ctx.canvas){
 const g=ctx.createLinearGradient(0,0,size.width,size.height*.6)
 colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
}
function mountain(ctx,rng,depth){
 const {width:w,height:h}=ctx.canvas
 ctx.beginPath();ctx.moveTo(0,h)
 const phase=rng()*7
 for(let x=0;x<=w;x+=2){
 const ridge=Math.sin(x/w*6+phase)*.12+Math.sin(x/w*17+phase)*.045+rng()*.025
 ctx.lineTo(x,h*(.53+depth*.16+ridge))
 }
 ctx.lineTo(w,h);ctx.fillStyle=['#49384c66','#233343a8','#0a1829db'][depth];ctx.fill()
}
function demo(i,rng){
 const palettes=['142d48 68b4bf ffdca0','773044 f28856 ffe1a7','163537 6e9785 e5cf91','2b214a 9a78ae f8a897','234366 81b7e6 fdf5df','802d21 d59b54 fcecc5','212839 576381 ed9665','093845 259299 c9edda']
 const w=320,h=[240,426,180,320][i%4],c=surface(w,h),ctx=c.getContext('2d')
 ctx.fillStyle=gradient(ctx,palettes[i%8].split(' ').map(v=>'#'+v));ctx.fillRect(0,0,w,h)
 ctx.shadowBlur=28;ctx.shadowColor='#ffda8a';ctx.fillStyle='#ffedc6'
 ctx.beginPath();ctx.arc(70+rng()*180,h*(.19+rng()*.3),12+rng()*38,0,7);ctx.fill();ctx.shadowBlur=0
 for(let d=0;d<3;d++)mountain(ctx,rng,d)
 for(let j=0;j<55;j++){
 ctx.fillStyle=`rgba(255,211,150,${rng()*.55})`;ctx.beginPath();ctx.arc(rng()*w,h*(.73+rng()*.27),rng()**4*7+1,0,7);ctx.fill()
 }
 return c
}
function createDemoPhotos(count=24){const rng=mulberry32(312);return Array.from({length:count},(_,i)=>demo(i,rng))}
function cover(ctx,img,{x,y,w,h,gap}){
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 const a=w-gap,b=h-gap
 if(a<=0||b<=0)return
 const scale=Math.max(a/img.width,b/img.height),sw=a/scale,sh=b/scale
 ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x+Math.floor(gap/2),y+Math.floor(gap/2),a,b)
}
let noise
function grain(){
 if(noise)return noise
 noise=surface(256,256);const ctx=noise.getContext('2d'),data=ctx.createImageData(256,256),rng=mulberry32(13)
 for(let i=0;i<data.data.length;i+=4){const v=rng()*255;data.data.set([v,v,v,255],i)}
 ctx.putImageData(data,0,0);return noise
}
function lettering(ctx,{path,x,y,w,h},s){
 // Opaque grid lettering needs no second full-size bitmap.
 const direct=s.mode==='grid-mask'&&s.textOpacity===100
 const layer=direct?ctx.canvas:surface(w,h),p=layer.getContext('2d')
 if(!p)throw Error('文字图层内存不足')
 p.save()
 if(!direct)p.translate(-x,-y)
 p.clip(path);p.fillStyle=gradient(p,[s.start,s.end],ctx.canvas);p.fillRect(x,y,w,h)
 p.globalCompositeOperation='soft-light';p.globalAlpha=s.grain/80
 p.fillStyle=p.createPattern(grain(),'repeat');p.fillRect(x,y,w,h);p.restore()
 if(direct)return
 ctx.save();ctx.globalAlpha=s.textOpacity/100
 if(s.mode==='masonry-overlay'){ctx.shadowColor='#0008';ctx.shadowBlur=ctx.canvas.width*.015}
 ctx.drawImage(layer,x,y);ctx.restore();layer.width=0;layer.height=0
}
const baseCache=new WeakMap()
function paintPhotos(base,photos,{s,grid,overlay}){
 const {width,height}=base,ctx=base.getContext('2d'),rng=mulberry32(s.seed)
 const gap=Math.round(s.gap*Math.min(width,height)/720)
 ctx.fillStyle=s.theme==='dark'?'#111114':'#ffffff';ctx.fillRect(0,0,width,height)
 if(overlay){
  if(!photos.length)return 0
  const rowCount=Math.round((5+s.density*2)*height/Math.min(width,height))
  const layout=s.fillMode==='exact'?computeExactJustifiedRows:computeJustifiedRows
  const boxes=layout(shuffle([...photos],rng),{width,height,rowCount}).flat()
  boxes.forEach(box=>cover(ctx,box.photo,{...box,gap}))
  return boxes.length
 }
 const {mask,cols,rows}=grid,slots=mask.flat().filter(v=>!v).length
 if(!photos.length)return slots
 const ids=assignTileIndices(mask,photos.length,rng)
 const X=x=>Math.round(x*width/cols),Y=y=>Math.round(y*height/rows)
 ids.forEach((row,r)=>row.forEach((id,c)=>{
  if(id===null)return
  const x=X(c),y=Y(r)
  cover(ctx,photos[id],{x,y,w:X(c+1)-x,h:Y(r+1)-y,gap})
 }))
 return slots
}
function photoLayer(canvas,photos,options){
 const {s,overlay}=options,{width,height}=canvas
 if(s.noCache)return paintPhotos(canvas,photos,options)
 const key=[width,height,s.mode,s.fillMode,s.ratio,s.density,s.gap,s.seed,s.theme,s.photosVersion,overlay?'':`${s.text}|${s.layout}`].join('|')
 let entry=baseCache.get(canvas)
 if(entry?.key!==key){
  const base=surface(width,height),slots=paintPhotos(base,photos,options)
  entry={key,base,slots};baseCache.set(canvas,entry)
 }
 canvas.getContext('2d').drawImage(entry.base,0,0)
 return entry.slots
}
function renderCollage(canvas,photos,s){
 const {width,height}=canvas,grid=buildGridMask(s.text,s),overlay=s.mode==='masonry-overlay'
 const slots=photoLayer(canvas,photos,{s,grid,overlay})
 if(!photos.length)return {slots,unique:0}
 const {mask,cols,rows,tw,th,left,top}=grid,path=new Path2D()
 const unit=Math.min(width/tw,height/th)*s.textSize/100
 const X=x=>Math.round(overlay?width/2+(x-left-tw/2)*unit:x*width/cols)
 const Y=y=>Math.round(overlay?height/2+(y-top-th/2)*unit:y*height/rows)
 mask.forEach((row,r)=>row.forEach((ink,c)=>{
  if(ink)path.rect(X(c),Y(r),X(c+1)-X(c),Y(r+1)-Y(r))
 }))
 const x=X(left),y=Y(top)
 lettering(canvas.getContext('2d'),{path,x,y,w:X(left+tw)-x,h:Y(top+th)-y},s)
 return {slots,unique:Math.min(photos.length,slots)}
}
const api={resolutions,GLYPHS,RATIOS,PRESETS,getExportDimensions,mulberry32,splitTextLines,buildGridMask,assignTileIndices,computeJustifiedRows,computeExactJustifiedRows,createDemoPhotos,renderCollage}
if(typeof module==='object')module.exports=api
else window.WallEngine=api
